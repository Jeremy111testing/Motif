import type { Behavior, Entity, EntityType, Track } from './types';

/**
 * One-click animation presets: tasteful keyframes and behaviors applied to a
 * layer. 'in' and 'out' presets own specific properties (applying one
 * replaces previous tracks for those properties); 'emphasis' presets are
 * behaviors layered on top.
 */

export type PresetKind = 'in' | 'emphasis' | 'out';

export interface AnimPreset {
  id: string;
  label: string;
  glyph: string;
  kind: PresetKind;
  /** entity types this preset makes sense for; undefined = everything */
  types?: EntityType[];
  /** properties whose tracks this preset replaces */
  owns: string[];
  /** keyframe tracks to add; start = gesture start seconds */
  build: (e: Entity, start: number, sceneDuration: number) => { tracks?: Track[]; behaviors?: Behavior[]; base?: Partial<Entity> };
}

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** Types where "draw on" maps to a progress track. */
const PROGRESS_TYPES: EntityType[] = ['line', 'polyline', 'linegrid'];
const DOT_TYPES: EntityType[] = ['dottext', 'dotimage'];
const TEXTY: EntityType[] = ['text'];

export const PRESETS: AnimPreset[] = [
  /* ── entrances ── */
  {
    id: 'pop-in',
    label: 'Pop in',
    glyph: '◎',
    kind: 'in',
    owns: ['scale'],
    build: (e, start) => ({
      tracks: [
        {
          property: 'scale',
          keyframes: [
            { t: start, value: 0 },
            { t: start + 0.9, value: num(e.scale, 1) || 1, ease: 'backOut' },
          ],
        },
      ],
      base: { scale: 0 },
    }),
  },
  {
    id: 'rise-in',
    label: 'Rise in',
    glyph: '↥',
    kind: 'in',
    owns: ['opacity', 'y'],
    build: (e, start) => ({
      tracks: [
        {
          property: 'opacity',
          keyframes: [
            { t: start, value: 0 },
            { t: start + 0.8, value: num(e.opacity, 1) || 1, ease: 'quintOut' },
          ],
        },
        {
          property: 'y',
          keyframes: [
            { t: start, value: e.y + 36 },
            { t: start + 0.85, value: e.y, ease: 'quintOut' },
          ],
        },
      ],
      base: { opacity: 0 },
    }),
  },
  {
    id: 'fade-in',
    label: 'Fade in',
    glyph: '◐',
    kind: 'in',
    owns: ['opacity'],
    build: (e, start) => ({
      tracks: [
        {
          property: 'opacity',
          keyframes: [
            { t: start, value: 0 },
            { t: start + 0.9, value: num(e.opacity, 1) || 1, ease: 'quintOut' },
          ],
        },
      ],
      base: { opacity: 0 },
    }),
  },
  {
    id: 'drop-in',
    label: 'Drop in',
    glyph: '⊻',
    kind: 'in',
    owns: ['scale', 'opacity'],
    build: (e, start) => ({
      tracks: [
        {
          property: 'scale',
          keyframes: [
            { t: start, value: (num(e.scale, 1) || 1) * 1.45 },
            { t: start + 0.7, value: num(e.scale, 1) || 1, ease: 'backOut' },
          ],
        },
        {
          property: 'opacity',
          keyframes: [
            { t: start, value: 0 },
            { t: start + 0.3, value: num(e.opacity, 1) || 1, ease: 'quintOut' },
          ],
        },
      ],
    }),
  },
  {
    id: 'draw-on',
    label: 'Draw on',
    glyph: '✎',
    kind: 'in',
    types: [...PROGRESS_TYPES, 'ring'],
    owns: ['progress', 'sweep'],
    build: (e, start) => {
      if (e.type === 'ring') {
        return {
          tracks: [
            {
              property: 'sweep',
              keyframes: [
                { t: start, value: 0 },
                { t: start + 1.6, value: num(e.sweep, 360) || 360, ease: 'expoInOut' },
              ],
            },
          ],
          base: { sweep: 0 },
        };
      }
      return {
        tracks: [
          {
            property: 'progress',
            keyframes: [
              { t: start, value: 0 },
              { t: start + 1.6, value: 1, ease: 'expoInOut' },
            ],
          },
        ],
        base: { progress: 0 },
      };
    },
  },
  {
    id: 'assemble',
    label: 'Assemble',
    glyph: '⠿',
    kind: 'in',
    types: DOT_TYPES,
    owns: ['progress'],
    build: (_e, start) => ({
      tracks: [
        {
          property: 'progress',
          keyframes: [
            { t: start, value: 0 },
            { t: start + 2.2, value: 1, ease: 'expoInOut' },
          ],
        },
      ],
      base: { progress: 0 },
    }),
  },
  {
    id: 'typewriter',
    label: 'Typewriter',
    glyph: '⌶',
    kind: 'in',
    types: TEXTY,
    owns: ['progress'],
    build: (e, start) => ({
      tracks: [
        {
          property: 'progress',
          keyframes: [
            { t: start, value: 0 },
            { t: start + Math.min(2.4, Math.max(0.8, String(e.text ?? '').length * 0.09)), value: 1, ease: 'linear' },
          ],
        },
      ],
      base: { progress: 0, cursor: true },
    }),
  },
  {
    id: 'track-in',
    label: 'Track in',
    glyph: '⇤⇥',
    kind: 'in',
    types: TEXTY,
    owns: ['opacity', 'letterSpacing'],
    build: (e, start) => ({
      tracks: [
        {
          property: 'opacity',
          keyframes: [
            { t: start, value: 0 },
            { t: start + 0.8, value: num(e.opacity, 1) || 1, ease: 'quintOut' },
          ],
        },
        {
          property: 'letterSpacing',
          keyframes: [
            { t: start, value: num(e.letterSpacing, 0) + 14 },
            { t: start + 1.1, value: num(e.letterSpacing, 0), ease: [0.16, 1, 0.3, 1] },
          ],
        },
      ],
      base: { opacity: 0 },
    }),
  },

  /* ── emphasis (behaviors; layered, replace same-kind) ── */
  {
    id: 'breathe',
    label: 'Breathe',
    glyph: '〜',
    kind: 'emphasis',
    owns: [],
    build: () => ({ behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.06, speed: 1.2, phase: 0.4 }] }),
  },
  {
    id: 'drift',
    label: 'Drift',
    glyph: '≋',
    kind: 'emphasis',
    owns: [],
    build: () => ({ behaviors: [{ kind: 'drift', ampX: 10, ampY: 12, speed: 0.5, phase: 1.3 }] }),
  },
  {
    id: 'orbit',
    label: 'Orbit',
    glyph: '◌',
    kind: 'emphasis',
    owns: [],
    build: () => ({ behaviors: [{ kind: 'orbit', radius: 36, speed: 0.6, phase: 0.8 }] }),
  },
  {
    id: 'spin',
    label: 'Spin',
    glyph: '↻',
    kind: 'emphasis',
    owns: [],
    build: () => ({ behaviors: [{ kind: 'spin', speed: 24 }] }),
  },
  {
    id: 'wobble',
    label: 'Wobble',
    glyph: '∿',
    kind: 'emphasis',
    owns: [],
    build: () => ({ behaviors: [{ kind: 'wobble', amount: 5, speed: 1.4, phase: 0.6 }] }),
  },

  /* ── exits ── */
  {
    id: 'fade-out',
    label: 'Fade out',
    glyph: '◑',
    kind: 'out',
    owns: ['opacity'],
    build: (e, start, dur) => {
      const end = Math.min(dur - 0.05, start + 0.8);
      return {
        tracks: [
          {
            property: 'opacity',
            keyframes: [
              { t: end - 0.8, value: num(e.opacity, 1) || 1 },
              { t: end, value: 0, ease: 'quintOut' },
            ],
          },
        ],
      };
    },
  },
  {
    id: 'pop-out',
    label: 'Pop out',
    glyph: '⊙',
    kind: 'out',
    owns: ['scale'],
    build: (e, start, dur) => {
      const end = Math.min(dur - 0.05, start + 0.7);
      return {
        tracks: [
          {
            property: 'scale',
            keyframes: [
              { t: end - 0.7, value: num(e.scale, 1) || 1 },
              { t: end, value: 0, ease: 'easeIn' },
            ],
          },
        ],
      };
    },
  },
  {
    id: 'sink-out',
    label: 'Sink out',
    glyph: '↧',
    kind: 'out',
    owns: ['opacity', 'y'],
    build: (e, start, dur) => {
      const end = Math.min(dur - 0.05, start + 0.8);
      return {
        tracks: [
          {
            property: 'opacity',
            keyframes: [
              { t: end - 0.8, value: num(e.opacity, 1) || 1 },
              { t: end, value: 0, ease: 'quintOut' },
            ],
          },
          {
            property: 'y',
            keyframes: [
              { t: end - 0.8, value: e.y },
              { t: end, value: e.y + 34, ease: 'quintOut' },
            ],
          },
        ],
      };
    },
  },
];

/** Presets that make sense for this entity type. */
export function presetsFor(e: Entity): AnimPreset[] {
  return PRESETS.filter((p) => !p.types || p.types.includes(e.type));
}
