import type { Entity, Scene, SoundCue, SoundEffect, Track } from './types';
import { ease } from './easing';
import { isEntityInRange } from './animate';
import { dottextDotOrders, dotimageDotOrders } from './render';

/** Default loudness and length per effect (volumes are pre-master, restrained). */
export const EFFECT_DEFAULTS: Record<SoundEffect, { volume: number; duration: number }> = {
  pop: { volume: 0.5, duration: 0.24 },
  thud: { volume: 0.55, duration: 0.4 },
  tick: { volume: 0.22, duration: 0.03 },
  chime: { volume: 0.28, duration: 0.8 },
  rise: { volume: 0.4, duration: 0.7 },
  whoosh: { volume: 0.34, duration: 0.8 },
  swipe: { volume: 0.3, duration: 0.22 },
  grain: { volume: 0.32, duration: 0.34 },
  bloom: { volume: 0.34, duration: 0.7 },
  shimmer: { volume: 0.2, duration: 2.4 },
  hum: { volume: 0.32, duration: 4 },
};

/**
 * Auto sound design: reads a scene's choreography and derives sound cues that
 * fit it. Deterministic — the same scene always produces the same soundtrack.
 * Explicit entity `sounds` arrays override the derivation per entity
 * (an empty array silences an entity); `scene.audio.auto: false` turns
 * derivation off entirely.
 */

export interface ResolvedCue {
  entityId: string;
  effect: SoundEffect;
  /** absolute scene seconds */
  t: number;
  volume: number;
  pitch: number;
  duration: number;
}

interface Gesture {
  property: string;
  start: number;
  end: number;
  from: number | string;
  to: number | string;
}

/** Every meaningful segment of a track (value actually changes). */
function trackGestures(track: Track): Gesture[] {
  const kfs = track.keyframes;
  const out: Gesture[] = [];
  if (!kfs || kfs.length < 2) return out;
  for (let i = 0; i < kfs.length - 1; i++) {
    if (kfs[i].value !== kfs[i + 1].value) {
      out.push({ property: track.property, start: kfs[i].t, end: kfs[i + 1].t, from: kfs[i].value, to: kfs[i + 1].value });
    }
  }
  return out;
}

/** First gesture per track (the entrance candidates). */
function gestures(e: Entity): Gesture[] {
  return (e.animations ?? [])
    .map((tr) => trackGestures(tr)[0])
    .filter((g): g is Gesture => !!g);
}

/** Every gesture across every track. */
function allGestures(e: Entity): Gesture[] {
  return (e.animations ?? []).flatMap(trackGestures).sort((a, b) => a.start - b.start);
}

/**
 * Invert a numeric track: the exact time its value first reaches `target`.
 * This is what makes granular cues frame-accurate — a dot's sound lands at
 * the moment the eased keyframe curve actually delivers it, not on a guess.
 */
function timeAtValue(track: Track, target: number): number | null {
  const kfs = track.keyframes;
  if (!kfs || kfs.length < 2) return null;
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    if (typeof a.value !== 'number' || typeof b.value !== 'number') continue;
    const lo = Math.min(a.value, b.value);
    const hi = Math.max(a.value, b.value);
    if (target < lo - 1e-9 || target > hi + 1e-9 || a.value === b.value) continue;
    const frac = (target - a.value) / (b.value - a.value); // eased progress needed
    // invert the segment's ease numerically (eases are monotonic in t)
    let loT = 0;
    let hiT = 1;
    for (let it = 0; it < 28; it++) {
      const mid = (loT + hiT) / 2;
      if (ease(b.ease, mid) < frac) loT = mid;
      else hiT = mid;
    }
    return a.t + (b.t - a.t) * ((loT + hiT) / 2);
  }
  return null;
}

/**
 * The perceptual onset of a gesture: the moment the change is actually
 * visible on screen. Fast-out eases deliver most of the change immediately,
 * so anchoring sound at the keyframe's end plays audibly late — instead we
 * fire when the eased value has crossed `frac` of the way to its target.
 */
function onsetOf(e: Entity, g: Gesture, frac = 0.45): number {
  if (typeof g.from === 'number' && typeof g.to === 'number' && g.from !== g.to) {
    const track = (e.animations ?? []).find((tr) => tr.property === g.property);
    if (track) {
      const t = timeAtValue(track, g.from + (g.to - g.from) * frac);
      if (t !== null && t >= g.start - 1e-6 && t <= g.end + 1e-6) return t;
    }
  }
  return g.start + (g.end - g.start) * 0.25;
}

/** Evenly sample up to `cap` items from a list, always keeping first and last. */
function sampleEvenly<T>(items: T[], cap: number): T[] {
  if (items.length <= cap) return items;
  const out: T[] = [];
  for (let i = 0; i < cap; i++) {
    out.push(items[Math.round((i / (cap - 1)) * (items.length - 1))]);
  }
  return out;
}

/** The entrance moment: when the entity's first reveal gesture lands. */
function entrance(e: Entity): Gesture | null {
  const gs = gestures(e);
  if (!gs.length) return null;
  // a reveal (scale/opacity/progress/sweep arriving from 0) is the true entrance,
  // whatever else might already be moving
  const reveals = gs.filter(
    (g) => ['scale', 'opacity', 'progress', 'sweep'].includes(g.property) && g.from === 0
  );
  if (reveals.length) {
    reveals.sort((a, b) => a.start - b.start);
    return reveals[0];
  }
  const priority = ['scale', 'opacity', 'progress', 'sweep', 'y', 'x'];
  const rank = (p: string) => {
    const i = priority.indexOf(p);
    return i < 0 ? 99 : i;
  };
  gs.sort((a, b) => a.start - b.start || rank(a.property) - rank(b.property));
  return gs[0];
}

function cue(
  entityId: string,
  effect: SoundEffect,
  t: number,
  opts: Partial<Omit<ResolvedCue, 'entityId' | 'effect' | 't'>> = {}
): ResolvedCue {
  const d = EFFECT_DEFAULTS[effect];
  return {
    entityId,
    effect,
    t: Math.max(0, t),
    volume: opts.volume ?? d.volume,
    pitch: opts.pitch ?? 1,
    duration: opts.duration ?? d.duration,
  };
}

/** Map an entity size to a pitch: big = low, small = high (kept in a low register). */
function sizePitch(size: number, lo = 24, hi = 320): number {
  const clamped = Math.max(lo, Math.min(hi, size));
  const f = (clamped - lo) / (hi - lo);
  return 1.28 - f * 0.73; // 1.28 .. 0.55
}

function deriveForEntity(e: Entity, scene: Scene, out: ResolvedCue[]) {
  const ent = entrance(e);
  const gs = gestures(e);
  const find = (prop: string) => gs.find((g) => g.property === prop);

  switch (e.type) {
    case 'circle':
    case 'rect':
    case 'polygon':
    case 'star':
    case 'blob': {
      if (!ent) break;
      const size = e.radius ?? (Math.max(e.w ?? 0, e.h ?? 0) / 2 || 60);
      const effect: SoundEffect = size > 170 ? 'thud' : 'pop';
      out.push(cue(e.id, effect, onsetOf(e, ent), { pitch: sizePitch(size) }));
      break;
    }
    case 'ring': {
      const sweep = find('sweep');
      if (sweep) {
        out.push(cue(e.id, 'whoosh', sweep.start, { duration: Math.max(0.3, sweep.end - sweep.start), pitch: 0.95 }));
      } else if (ent) {
        out.push(cue(e.id, 'pop', onsetOf(e, ent), { volume: 0.3, pitch: 1.05 }));
      }
      break;
    }
    case 'line':
    case 'polyline': {
      const prog = find('progress');
      if (prog) {
        out.push(
          cue(e.id, 'whoosh', prog.start, {
            duration: Math.max(0.25, prog.end - prog.start),
            pitch: 1.05,
            volume: 0.24,
          })
        );
      }
      break;
    }
    case 'linegrid': {
      const progTrack = (e.animations ?? []).find((tr) => tr.property === 'progress');
      const prog = find('progress');
      if (progTrack && prog) {
        out.push(cue(e.id, 'whoosh', prog.start, { duration: Math.max(0.25, prog.end - prog.start), pitch: 0.75, volume: 0.22 }));
        // each rule ticks at the exact frame it finishes drawing — the renderer
        // staggers line i across progress as local = progress*total - i
        const gap = Math.max(8, e.spacing ?? 80);
        const colsN = Math.floor((e.w ?? 900) / gap);
        const rowsN = Math.floor((e.h ?? 560) / gap);
        const total = colsN + rowsN + 2;
        const indices = sampleEvenly(Array.from({ length: total }, (_, i) => i), 22);
        for (const i of indices) {
          // tick mid-draw of each rule, when its stroke is unmistakably there
          const t = timeAtValue(progTrack, Math.min(1, (i + 0.5) / total));
          if (t !== null) out.push(cue(e.id, 'tick', t, { volume: 0.13, pitch: 0.72 + (i % 4) * 0.05 }));
        }
      }
      break;
    }
    case 'text': {
      const progTrack = (e.animations ?? []).find((tr) => tr.property === 'progress');
      const prog = find('progress');
      if (progTrack && prog && e.text) {
        // typewriter: each character ticks at the exact frame it appears,
        // inverted through the track's easing
        const len = String(e.text).length;
        const indices = sampleEvenly(Array.from({ length: len }, (_, i) => i), 24);
        for (const i of indices) {
          const t = timeAtValue(progTrack, Math.min(1, (i + 1) / len));
          if (t !== null) out.push(cue(e.id, 'tick', t, { pitch: 1 + (i % 3) * 0.06 }));
        }
      } else if (ent) {
        // text arrives on a soft low bloom, never a ding
        out.push(cue(e.id, 'bloom', onsetOf(e, ent), { pitch: (e.fontSize ?? 72) > 90 ? 0.8 : 1.05 }));
      }
      break;
    }
    case 'dottext': {
      const progTrack = (e.animations ?? []).find((tr) => tr.property === 'progress');
      const prog = find('progress');
      if (progTrack && prog) {
        const span = Math.max(0.3, prog.end - prog.start);
        // granular texture under the assembly instead of a tonal sweep
        out.push(cue(e.id, 'grain', prog.start, { duration: span, volume: 0.26, pitch: 0.9 }));
        // each sampled dot ticks at the exact frame it lands: the renderer's
        // stagger is local = (progress*1.6 - rOrder*0.6), landing at local = 1
        const orders = [...dottextDotOrders(e, scene.seed ?? 1337)].sort((a, b) => a - b);
        for (const r of sampleEvenly(orders, 26)) {
          // a dot reads as "appeared" once its inner cubic-out ease has
          // delivered half its growth (local ≈ 0.21), not at full settle
          const appearProg = Math.min(1, (0.21 + 0.6 * r) / 1.6);
          const t = timeAtValue(progTrack, appearProg);
          if (t !== null) out.push(cue(e.id, 'tick', t, { volume: 0.13, pitch: 0.9 + r * 0.3 }));
        }
      }
      break;
    }
    case 'image': {
      if (ent) out.push(cue(e.id, 'bloom', onsetOf(e, ent), { pitch: 0.85, volume: 0.3 }));
      break;
    }
    case 'dotimage': {
      const progTrack = (e.animations ?? []).find((tr) => tr.property === 'progress');
      const prog = find('progress');
      if (progTrack && prog) {
        const span = Math.max(0.3, prog.end - prog.start);
        out.push(cue(e.id, 'grain', prog.start, { duration: span, volume: 0.26, pitch: 0.85 }));
        // per-dot ticks once the image is sampled (first play may be grain-only)
        const orders = dotimageDotOrders(e, scene.seed ?? 1337);
        if (orders) {
          const sorted = [...orders].sort((a, b) => a - b);
          for (const r of sampleEvenly(sorted, 26)) {
            const appearProg = Math.min(1, (0.21 + 0.6 * r) / 1.6);
            const t = timeAtValue(progTrack, appearProg);
            if (t !== null) out.push(cue(e.id, 'tick', t, { volume: 0.12, pitch: 0.85 + r * 0.3 }));
          }
        }
        out.push(cue(e.id, 'thud', prog.end, { volume: 0.3, pitch: 0.9 }));
      } else if (ent) {
        out.push(cue(e.id, 'bloom', onsetOf(e, ent), { pitch: 0.8 }));
      }
      break;
    }
    case 'orb': {
      const start = ent ? onsetOf(e, ent) : 0;
      out.push(cue(e.id, 'pop', start, { pitch: 0.8, volume: 0.4 }));
      out.push(cue(e.id, 'hum', start, { duration: Math.max(1, scene.duration - start - 0.2), pitch: 1 }));
      break;
    }
    case 'aurora': {
      const start = ent ? ent.start : 0;
      out.push(cue(e.id, 'shimmer', start, { duration: Math.min(5, Math.max(2, scene.duration * 0.5)) }));
      break;
    }
    case 'glass': {
      // a sweep cue for each shine pass
      const shineTrack = (e.animations ?? []).find((tr) => tr.property === 'shine');
      if (shineTrack) {
        const kfs = shineTrack.keyframes;
        for (let i = 0; i < kfs.length - 1; i++) {
          const a = kfs[i];
          const b = kfs[i + 1];
          if (typeof a.value === 'number' && typeof b.value === 'number' && b.value > a.value && b.value - a.value > 0.8) {
            out.push(cue(e.id, 'whoosh', a.t, { duration: Math.max(0.4, b.t - a.t), volume: 0.22, pitch: 1.15 }));
          }
        }
      }
      if (ent && ent.property !== 'shine') {
        out.push(cue(e.id, 'pop', onsetOf(e, ent), { volume: 0.26, pitch: 0.9 }));
      }
      break;
    }
    case 'dotgrid': {
      // only audible when it has a real entrance; fields are texture, not events
      if (ent && (ent.property === 'opacity' || ent.property === 'scale')) {
        out.push(cue(e.id, 'shimmer', ent.start, { duration: Math.max(1.2, ent.end - ent.start + 0.8), volume: 0.14, pitch: 0.8 }));
      }
      break;
    }
    case 'group': {
      for (const child of e.children ?? []) {
        const childEntity = child as Entity;
        const childCues: ResolvedCue[] = [];
        deriveForEntity(childEntity, scene, childCues);
        out.push(...filterEntityCues(childEntity, childCues));
      }
      break;
    }
    // particles & wave entrances stay silent: they read as texture
    default:
      break;
  }

  // anything that moves mid-scene makes a sound, whatever its type
  motionCues(e, out, ent);
}

/** Properties whose mid-scene gestures read as audible motion, with a rough px-equivalent scale. */
const MOTION_PROPS: Record<string, number> = {
  x: 1,
  y: 1,
  rotation: 2.2,
  scale: 320,
  radius: 1.4,
  w: 0.8,
  h: 0.8,
  letterSpacing: 11,
  focusX: 1,
  focusY: 1,
  amplitude: 2,
};

/**
 * Motion pass: anything that moves makes a sound. Mid-scene gestures get a
 * dark air sweep spanning the motion; fades/scales to zero get a low exit
 * thock when they land. The entrance window is excluded (typed cues own it).
 */
function motionCues(e: Entity, out: ResolvedCue[], ent: Gesture | null) {
  let count = 0;
  let lastMoveT = -Infinity;
  const entEnd = ent ? ent.end : -1;
  for (const g of allGestures(e)) {
    if (count >= 4) break;
    if (typeof g.from !== 'number' || typeof g.to !== 'number') continue;
    // the entrance gesture itself is voiced by the typed cues
    if (ent && g.property === ent.property && Math.abs(g.start - ent.start) < 0.01) continue;
    // exit: a form leaving the frame sounds as it visibly goes (half faded),
    // not at the invisible end of its track
    if ((g.property === 'opacity' || g.property === 'scale') && g.to === 0 && g.from > 0) {
      out.push(cue(e.id, 'pop', onsetOf(e, g, 0.55), { volume: 0.26, pitch: 0.6, duration: 0.32 }));
      count++;
      continue;
    }
    // gestures fully inside the entrance window belong to the entrance
    if (g.end <= entEnd + 0.05) continue;
    const scale = MOTION_PROPS[g.property];
    if (!scale) continue;
    const magnitude = Math.abs(g.to - g.from) * scale;
    if (magnitude < 48) continue;
    // one move cue per moment (x and y of the same glide share keyframe times)
    if (Math.abs(g.start - lastMoveT) < 0.08) continue;
    lastMoveT = g.start;
    const raw = g.end - g.start;
    const vol = Math.min(0.3, 0.13 + magnitude * 0.00022);
    // quick gestures get a short swipe; sustained travels get long dark air
    if (raw < 0.45) {
      out.push(cue(e.id, 'swipe', g.start, { duration: Math.max(0.12, raw), volume: vol, pitch: 0.9 }));
    } else {
      out.push(cue(e.id, 'whoosh', g.start, { duration: Math.min(1.7, raw), volume: vol, pitch: 0.85 }));
    }
    count++;
  }
}

/**
 * Echo cues through a repeater: every copy sounds at its exact time shift
 * (copy i renders at t - delay*i, so its sound is at cue.t + delay*i).
 * Dense systems sample copies evenly and normalize level so the cluster
 * reads as a precise ripple, not a wall.
 */
function applyRepeat(e: Entity, cues: ResolvedCue[]): ResolvedCue[] {
  const rep = e.repeat;
  if (!rep || !rep.delay || rep.delay < 0.03 || rep.count < 2) return cues;
  const copies = sampleEvenly(
    Array.from({ length: Math.floor(rep.count) }, (_, i) => i),
    28
  );
  const fade = Math.max(0.6, Math.min(1, rep.opacityStep ?? 0.86));
  // keep the cluster's energy near a single cue's level
  const level = copies.length > 8 ? Math.sqrt(8 / copies.length) : 1;
  const result: ResolvedCue[] = [];
  for (const c of cues) {
    for (const i of copies) {
      result.push({
        ...c,
        t: c.t + rep.delay * i,
        volume: c.volume * level * Math.pow(fade, i),
        pitch: c.pitch * Math.pow(1.018, i),
      });
    }
  }
  return result;
}

function filterEntityCues(e: Entity, cues: ResolvedCue[]): ResolvedCue[] {
  return cues.filter((c) => isEntityInRange(e, c.t));
}

const MAX_CUES = 120;
const MAX_PADS = 2;
const PADS: SoundEffect[] = ['hum', 'shimmer'];

/** Derive the automatic soundtrack for a scene (without explicit overrides). */
export function deriveCues(scene: Scene): ResolvedCue[] {
  const out: ResolvedCue[] = [];
  for (const e of scene.entities) {
    if (e.visible === false) continue;
    if (e.sounds) continue; // explicit config handled in effectiveCues
    const mine: ResolvedCue[] = [];
    deriveForEntity(e, scene, mine);
    out.push(...applyRepeat(e, filterEntityCues(e, mine)));
  }
  return restrain(out, scene);
}

/** Taste pass: cap pads, dedupe near-simultaneous identical effects, cap total. */
function restrain(cues: ResolvedCue[], scene: Scene): ResolvedCue[] {
  let result = cues.filter((c) => c.t <= scene.duration + 0.01);
  // keep at most MAX_PADS pads (the loudest)
  const pads = result.filter((c) => PADS.includes(c.effect)).sort((a, b) => b.volume - a.volume);
  if (pads.length > MAX_PADS) {
    const keep = new Set(pads.slice(0, MAX_PADS));
    result = result.filter((c) => !PADS.includes(c.effect) || keep.has(c));
  }
  // collapse only sub-frame duplicates WITHIN one entity (under 12ms = the
  // same 60fps frame). Distinct visual events always keep their own sound:
  // two systems landing interleaved is the texture, not a collision.
  result.sort((a, b) => a.t - b.t || b.volume - a.volume);
  const lastByKey = new Map<string, number>();
  const deduped: ResolvedCue[] = [];
  for (const c of result) {
    const key = `${c.entityId}|${c.effect}`;
    const prev = lastByKey.get(key);
    if (prev !== undefined && Math.abs(prev - c.t) < 0.012) continue;
    lastByKey.set(key, c.t);
    deduped.push(c);
  }
  // cap total, preferring louder cues, then restore time order
  if (deduped.length > MAX_CUES) {
    deduped.sort((a, b) => b.volume - a.volume);
    deduped.length = MAX_CUES;
    deduped.sort((a, b) => a.t - b.t);
  }
  return deduped;
}

/** Resolve an explicit cue: fill timing from the entity's entrance, defaults from the palette. */
function resolveExplicit(e: Entity, c: SoundCue): ResolvedCue {
  const d = EFFECT_DEFAULTS[c.effect];
  const ent = entrance(e);
  return {
    entityId: e.id,
    effect: c.effect,
    t: Math.max(0, c.t ?? (ent ? ent.end : 0)),
    volume: c.volume ?? d.volume,
    pitch: c.pitch ?? 1,
    duration: c.duration ?? d.duration,
  };
}

/**
 * One entity's derived cues BEFORE the repeater echo — the editable form.
 * Baking these into `entity.sounds` keeps playback identical: effectiveCues
 * applies the repeater echo to explicit cues too, and auto derivation skips
 * any entity that has an explicit `sounds` array.
 */
export function deriveEntityCues(e: Entity, scene: Scene): ResolvedCue[] {
  const out: ResolvedCue[] = [];
  deriveForEntity(e, scene, out);
  return filterEntityCues(e, out).sort((a, b) => a.t - b.t);
}

/** Where a cue with no explicit `t` plays: the end of the entity's entrance gesture. */
export function entranceEndTime(e: Entity): number {
  const ent = entrance(e);
  return ent ? ent.end : 0;
}

/** The scene's full soundtrack: explicit cues + auto-derived for the rest. */
export function effectiveCues(scene: Scene): ResolvedCue[] {
  const auto = scene.audio?.auto !== false;
  const out: ResolvedCue[] = [];
  for (const e of scene.entities) {
    if (e.visible === false) continue;
    if (e.sounds) {
      out.push(...applyRepeat(e, filterEntityCues(e, e.sounds.map((c) => resolveExplicit(e, c)))));
    }
  }
  if (auto) {
    out.push(...deriveCues(scene));
  }
  return restrain(out, scene);
}
