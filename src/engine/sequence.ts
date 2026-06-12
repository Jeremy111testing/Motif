import type { Entity, Keyframe, Scene, Track } from './types';
import { resolveEntity } from './animate';

/**
 * Chain two scenes into one: A plays, then hands off to B through a
 * choreographed crossfade. A's layers exit staggered while B's background
 * washes in and B's entrances replay shifted in time — the templates
 * transition into each other as one continuous film.
 */

const OVERLAP = 1.0;
const MAX_DURATION = 40;

function shiftTracks(tracks: Track[] | undefined, offset: number): Track[] | undefined {
  if (!tracks) return undefined;
  return tracks.map((tr) => ({
    ...tr,
    keyframes: tr.keyframes.map((k) => ({ ...k, t: k.t + offset })),
  }));
}

function shiftEntity(e: Entity, offset: number): Entity {
  const shifted: Entity = { ...e, animations: shiftTracks(e.animations, offset) };
  if (e.children) shifted.children = e.children.map((c) => shiftEntity(c, offset));
  return shifted;
}

/** Does this entity start hidden (its first gesture begins at scale/opacity/progress 0)? */
function startsHidden(e: Entity): boolean {
  for (const tr of e.animations ?? []) {
    if (!['scale', 'opacity', 'progress'].includes(tr.property)) continue;
    const first = tr.keyframes[0];
    if (first && first.value === 0) return true;
  }
  if (e.children?.length) return e.children.every((c) => startsHidden(c));
  return false;
}

export function chainScenes(a: Scene, b: Scene, overlap = OVERLAP): Scene {
  const offset = Math.max(0.5, a.duration - overlap);
  const duration = Math.min(MAX_DURATION, offset + b.duration);

  // A's layers: staggered exits across the overlap window
  const exitStartBase = offset - 0.15;
  const aEntities = a.entities.map((e, i) => {
    const exitStart = Math.max(0.2, exitStartBase + (i % 5) * 0.07);
    const exitEnd = Math.min(duration - 0.05, exitStart + 0.55);
    const atExit = resolveEntity(e, exitStart);
    const opacityNow = typeof atExit.opacity === 'number' ? atExit.opacity : 1;
    const keep = (e.animations ?? []).filter((tr) => tr.property !== 'opacity');
    const existing = (e.animations ?? []).find((tr) => tr.property === 'opacity');
    const exitKfs: Keyframe[] = [
      { t: exitStart, value: opacityNow },
      { t: exitEnd, value: 0, ease: 'quintOut' },
    ];
    const opacityTrack: Track = existing
      ? { property: 'opacity', keyframes: [...existing.keyframes.filter((k) => k.t < exitStart), ...exitKfs] }
      : { property: 'opacity', keyframes: exitKfs };
    return { ...e, id: `a-${e.id}`, animations: [...keep, opacityTrack] };
  });

  // B's backdrop washes in over A during the overlap
  const backdrop: Entity = {
    id: 'chain-backdrop',
    name: 'Transition wash',
    type: 'rect',
    x: a.width / 2,
    y: a.height / 2,
    w: a.width + 4,
    h: a.height + 4,
    fill: b.background === 'transparent' ? a.background : b.background,
    opacity: 0,
    sounds: [],
    animations: [
      {
        property: 'opacity',
        keyframes: [
          { t: Math.max(0, offset - overlap * 0.7), value: 0 },
          { t: offset + 0.25, value: 1, ease: 'quintInOut' },
        ],
      },
    ],
  };

  // B's layers: everything shifts by the offset; anything that would sit
  // visible before its cue gets held invisible until the handoff
  const bEntities = b.entities.map((e) => {
    const shifted = shiftEntity({ ...e, id: `b-${e.id}` }, offset);
    if (!startsHidden(e)) {
      const base = typeof e.opacity === 'number' ? e.opacity : 1;
      const keep = (shifted.animations ?? []).filter((tr) => tr.property !== 'opacity');
      const existing = (shifted.animations ?? []).find((tr) => tr.property === 'opacity');
      const hold: Keyframe[] = [
        { t: 0, value: 0 },
        { t: Math.max(0.01, offset - 0.05), value: 0 },
        { t: offset + 0.55, value: base, ease: 'quintOut' },
      ];
      const opacityTrack: Track = existing
        ? { property: 'opacity', keyframes: [...hold.slice(0, 2), ...existing.keyframes.filter((k) => k.t > offset)] }
        : { property: 'opacity', keyframes: hold };
      shifted.animations = [...keep, opacityTrack];
    }
    return shifted;
  });

  return {
    ...a,
    name: `${a.name} + ${b.name}`,
    duration,
    audio: a.audio ?? b.audio,
    entities: [...aEntities, backdrop, ...bEntities],
  };
}
