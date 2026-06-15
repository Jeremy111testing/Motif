import type { DeckTransitionKind, Entity, Keyframe, Scene, SoundCue, Track } from './types';
import { resolveEntity } from './animate';

/**
 * Chain two scenes into one: A plays, then hands off to B through a
 * choreographed crossfade. A's layers exit staggered while B's background
 * washes in and B's entrances replay shifted in time — the templates
 * transition into each other as one continuous film.
 */

const OVERLAP = 1.0;

type ChainSceneOptions = { transition?: DeckTransitionKind; overlap?: number };

function normalizeOptions(options: ChainSceneOptions | number | undefined): Required<ChainSceneOptions> {
  if (typeof options === 'number') return { transition: 'wash', overlap: options };
  return {
    transition: options?.transition ?? 'wash',
    overlap: options?.overlap ?? OVERLAP,
  };
}

export function chainSceneTiming(a: Pick<Scene, 'duration'>, b: Pick<Scene, 'duration'>, options?: ChainSceneOptions | number) {
  const { transition, overlap } = normalizeOptions(options);
  const offset = transition === 'cut' ? a.duration : Math.max(0.5, a.duration - overlap);
  const duration = offset + b.duration;
  return {
    offset,
    duration,
    insertedDuration: Math.max(0, duration - offset),
  };
}

function shiftCue(cue: SoundCue, offset: number): SoundCue {
  return typeof cue.t === 'number' ? { ...cue, t: cue.t + offset } : cue;
}

function shiftTracks(tracks: Track[] | undefined, offset: number): Track[] | undefined {
  if (!tracks) return undefined;
  return tracks.map((tr) => ({
    ...tr,
    keyframes: tr.keyframes.map((k) => ({ ...k, t: k.t + offset })),
  }));
}

function shiftEntity(e: Entity, offset: number): Entity {
  const shifted: Entity = {
    ...e,
    in: typeof e.in === 'number' ? e.in + offset : e.in,
    out: typeof e.out === 'number' ? e.out + offset : e.out,
    sounds: e.sounds?.map((cue) => shiftCue(cue, offset)),
    animations: shiftTracks(e.animations, offset),
  };
  if (e.children) shifted.children = e.children.map((c) => shiftEntity(c, offset));
  return shifted;
}

function clipEntityOut(e: Entity, boundary: number): Entity {
  const out = typeof e.out === 'number' ? Math.min(e.out, boundary) : boundary;
  const clipped: Entity = { ...e, out };
  if (e.children) clipped.children = e.children.map((child) => clipEntityOut(child, boundary));
  return clipped;
}

function ensureEntityStartsAt(e: Entity, start: number): Entity {
  const next: Entity = { ...e, in: typeof e.in === 'number' ? e.in : start };
  if (e.children) next.children = e.children.map((child) => ensureEntityStartsAt(child, start));
  return next;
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

export function chainScenes(a: Scene, b: Scene, options?: ChainSceneOptions | number): Scene {
  const { transition, overlap } = normalizeOptions(options);
  const { offset, duration } = chainSceneTiming(a, b, { transition, overlap });

  if (transition === 'cut') {
    return {
      ...a,
      name: `${a.name} + ${b.name}`,
      duration,
      audio: a.audio ?? b.audio,
      entities: [
        ...a.entities.map((e) => ({ ...clipEntityOut(e, offset), id: `a-${e.id}` })),
        ...b.entities.map((e) => ensureEntityStartsAt(shiftEntity({ ...e, id: `b-${e.id}` }, offset), offset)),
      ],
    };
  }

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
