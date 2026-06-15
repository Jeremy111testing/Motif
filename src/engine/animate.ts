import type { Entity, Keyframe, Track } from './types';
import { ease } from './easing';

/** Parse '#rgb', '#rrggbb', '#rrggbbaa' into [r,g,b,a]. Returns null for anything else. */
function parseHex(c: string): [number, number, number, number] | null {
  if (!c || c[0] !== '#') return null;
  let h = c.slice(1);
  if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
  if (h.length === 6) h += 'ff';
  if (h.length !== 8) return null;
  const n = parseInt(h, 16);
  if (Number.isNaN(n)) return null;
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, (n & 255) / 255];
}

function lerpColor(a: string, b: string, t: number): string {
  const ca = parseHex(a);
  const cb = parseHex(b);
  if (!ca || !cb) return t < 0.5 ? a : b;
  const m = (i: number) => Math.round(ca[i] + (cb[i] - ca[i]) * t);
  const alpha = ca[3] + (cb[3] - ca[3]) * t;
  return `rgba(${m(0)}, ${m(1)}, ${m(2)}, ${alpha.toFixed(3)})`;
}

function evalTrack(keyframes: Keyframe[], t: number): number | string | undefined {
  if (!keyframes || keyframes.length === 0) return undefined;
  const kfs = keyframes;
  if (t <= kfs[0].t) return kfs[0].value;
  const last = kfs[kfs.length - 1];
  if (t >= last.t) return last.value;
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    if (t >= a.t && t <= b.t) {
      const span = b.t - a.t || 1e-6;
      const p = ease(b.ease, (t - a.t) / span);
      if (typeof a.value === 'number' && typeof b.value === 'number') {
        return a.value + (b.value - a.value) * p;
      }
      const av = String(a.value);
      const bv = String(b.value);
      // hex colors crossfade; other strings (text content) hold until the
      // keyframe's exact time, then step — predictable for text swaps
      if (av.startsWith('#') && bv.startsWith('#')) return lerpColor(av, bv, p);
      return t < b.t ? a.value : b.value;
    }
  }
  return last.value;
}

export interface ResolvedEntity extends Entity {
  [key: string]: unknown;
}

const TAU = Math.PI * 2;

export function isEntityInRange(entity: Pick<Entity, 'in' | 'out'>, t: number): boolean {
  if (typeof entity.in === 'number' && t < entity.in) return false;
  if (typeof entity.out === 'number' && t >= entity.out) return false;
  return true;
}

/**
 * Resolve an entity's animated state at time t:
 * base props → keyframe tracks → procedural behaviors.
 */
export function resolveEntity(entity: Entity, t: number): ResolvedEntity {
  const e: ResolvedEntity = { ...entity };

  if (entity.animations) {
    for (const track of entity.animations as Track[]) {
      const v = evalTrack(track.keyframes, t);
      if (v !== undefined) (e as Record<string, unknown>)[track.property] = v;
    }
  }

  if (entity.behaviors) {
    for (const b of entity.behaviors) {
      const speed = b.kind === 'orbit' || b.kind === 'drift' || b.kind === 'pulse' || b.kind === 'wobble' ? (b.speed ?? 1) : 0;
      const phase = 'phase' in b ? (b.phase ?? 0) : 0;
      switch (b.kind) {
        case 'drift': {
          const ax = b.ampX ?? 20;
          const ay = b.ampY ?? 20;
          // two incommensurate frequencies → organic wander, still deterministic
          e.x = (e.x as number) + Math.sin(t * speed * 0.9 + phase) * ax + Math.sin(t * speed * 0.41 + phase * 2.7) * ax * 0.4;
          e.y = (e.y as number) + Math.cos(t * speed * 0.7 + phase * 1.3) * ay + Math.cos(t * speed * 0.53 + phase) * ay * 0.35;
          break;
        }
        case 'orbit': {
          const r = b.radius ?? 60;
          e.x = (e.x as number) + Math.cos(t * speed + phase) * r;
          e.y = (e.y as number) + Math.sin(t * speed + phase) * r;
          break;
        }
        case 'pulse': {
          const amt = b.amount ?? 0.12;
          const wavePulse = (Math.sin(t * speed * TAU * 0.25 + phase) + 1) / 2;
          if ((b.property ?? 'scale') === 'opacity') {
            e.opacity = Math.max(0, Math.min(1, (e.opacity ?? 1) * (1 - amt * wavePulse)));
          } else {
            e.scale = (e.scale ?? 1) * (1 + amt * (wavePulse - 0.5) * 2);
          }
          break;
        }
        case 'spin': {
          e.rotation = (e.rotation ?? 0) + t * (b.speed ?? 45);
          break;
        }
        case 'wobble': {
          e.rotation = (e.rotation ?? 0) + Math.sin(t * speed * 2 + phase) * (b.amount ?? 6);
          break;
        }
      }
    }
  }

  if (!isEntityInRange(entity, t)) e.opacity = 0;
  return e;
}
