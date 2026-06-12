import type { Template } from '../index';

/**
 * Presence + Tech minimal template pack.
 *
 * Five AI-presence orb studies (category 'Presence') and six tight technical
 * intro/outro compositions (category 'Tech minimal'), all on the TECH palette
 * family: near-black voids, off-white ink, restrained electric blue, mono type.
 * Authored against the v3 engine (repeat stagger, behaviors, dash marches).
 */

export const PRESENCE_TECH_TEMPLATES: Template[] = [
  // ──────────────────────────────────────────────────────────────────────────
  // PRESENCE 1 — Halo: the classic centered blue orb + ring + one quiet word.
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'pr-halo',
    label: 'Halo',
    vibe: 'tech',
    category: 'Presence',
    tagline: 'The classic voice orb, centered with a swept ring and one greeting',
    scene: {
      name: 'Halo',
      width: 1920,
      height: 1080,
      duration: 7,
      fps: 60,
      background: '#060607',
      bgGradient: { type: 'radial', from: '#10121A', to: '#060607' },
      grain: 0.04,
      seed: 31,
      audio: { theme: 'air' },
      entities: [
        {
          id: 'pr-halo-motes',
          name: 'Rising motes',
          type: 'particles',
          x: 960, y: 560, count: 60, spread: 880, sizeMin: 1, sizeMax: 2.2,
          speed: 9, direction: -90, fill: '#8A8F98', opacity: 0, seed: 8,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.4, value: 0.35, ease: 'quintOut' }] },
          ],
        },
        {
          id: 'pr-halo-orb',
          name: 'Voice orb',
          type: 'orb',
          x: 960, y: 510, radius: 128, fill: '#4D9FFF', glowColor: '#A9CDFF',
          aura: 135, wobble: 0.05, detail: 10, speed: 0.6, scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 0.2, value: 0 }, { t: 1.6, value: 1, ease: 'quintInOut' }] },
          ],
          behaviors: [
            { kind: 'pulse', property: 'scale', amount: 0.07, speed: 1.15, phase: 0.4 },
            { kind: 'drift', ampX: 3, ampY: 4, speed: 0.3, phase: 2.1 },
          ],
        },
        {
          id: 'pr-halo-arc',
          name: 'Swept ring',
          type: 'ring',
          x: 960, y: 510, radius: 206, strokeWidth: 1.5, stroke: '#6E6E73',
          fill: 'none', opacity: 0.55, sweep: 0, startAngle: -90,
          animations: [
            { property: 'sweep', keyframes: [{ t: 0.5, value: 0 }, { t: 2.3, value: 360, ease: 'expoInOut' }] },
          ],
          behaviors: [{ kind: 'spin', speed: 5 }],
        },
        {
          id: 'pr-halo-outer',
          name: 'Faint outer halo',
          type: 'ring',
          x: 960, y: 510, radius: 318, strokeWidth: 1, stroke: '#6E6E73',
          fill: 'none', sweep: 360, startAngle: -90, opacity: 0, scale: 0.95,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0.9, value: 0 }, { t: 2.0, value: 0.22, ease: 'quintOut' }] },
            { property: 'scale', keyframes: [{ t: 0.9, value: 0.95 }, { t: 2.1, value: 1, ease: 'quintInOut' }] },
          ],
          behaviors: [{ kind: 'spin', speed: -3 }],
        },
        {
          id: 'pr-halo-spark',
          name: 'Ring spark',
          type: 'circle',
          x: 960, y: 510, radius: 5, fill: '#A9CDFF', glow: 12, glowColor: '#A9CDFF', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.2, value: 0 }, { t: 2.7, value: 1, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'orbit', radius: 206, speed: 0.6, phase: -1.5708 }],
        },
        {
          id: 'pr-halo-word',
          name: 'Greeting word',
          type: 'text',
          x: 960, y: 868, text: 'HELLO', font: 'mono', fontSize: 32, weight: 500,
          letterSpacing: 14, align: 'center', fill: '#8A8F98', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.6, value: 0 }, { t: 3.3, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 2.6, value: 890 }, { t: 3.3, value: 868, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.8, phase: 3.4 }],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // PRESENCE 2 — Ember: a warm coral orb breathing on deep brown.
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'pr-ember',
    label: 'Ember',
    vibe: 'tech',
    category: 'Presence',
    tagline: 'A coral presence orb glowing low on deep brown, serif counterpoint',
    scene: {
      name: 'Ember',
      width: 1920,
      height: 1080,
      duration: 8,
      fps: 60,
      background: '#170F0A',
      bgGradient: { type: 'radial', from: '#261812', to: '#170F0A' },
      grain: 0.05,
      seed: 9,
      audio: { theme: 'air' },
      entities: [
        {
          id: 'pr-ember-motes',
          name: 'Warm motes',
          type: 'particles',
          x: 960, y: 560, count: 55, spread: 900, sizeMin: 1, sizeMax: 2.4,
          speed: 8, direction: -90, fill: '#A98D74', opacity: 0, seed: 14,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.5, value: 0.28, ease: 'quintOut' }] },
          ],
        },
        {
          id: 'pr-ember-orb',
          name: 'Ember orb',
          type: 'orb',
          x: 720, y: 520, radius: 148, fill: '#E07A52', glowColor: '#F4B193',
          aura: 150, wobble: 0.06, detail: 10, speed: 0.5, scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 0.2, value: 0 }, { t: 1.7, value: 1, ease: 'quintInOut' }] },
          ],
          behaviors: [
            { kind: 'pulse', property: 'scale', amount: 0.06, speed: 1.0, phase: 0.9 },
            { kind: 'drift', ampX: 3, ampY: 5, speed: 0.26, phase: 4.0 },
          ],
        },
        {
          id: 'pr-ember-ring',
          name: 'Hearth ring',
          type: 'ring',
          x: 720, y: 520, radius: 224, strokeWidth: 1.5, stroke: '#6B5546',
          fill: 'none', opacity: 0.6, sweep: 0, startAngle: -90,
          animations: [
            { property: 'sweep', keyframes: [{ t: 0.7, value: 0 }, { t: 2.5, value: 360, ease: 'expoInOut' }] },
          ],
          behaviors: [{ kind: 'spin', speed: 4 }],
        },
        {
          id: 'pr-ember-spark',
          name: 'Orbiting ember',
          type: 'circle',
          x: 720, y: 520, radius: 5, fill: '#F4B193', glow: 11, glowColor: '#F4B193', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.3, value: 0 }, { t: 2.8, value: 0.9, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'orbit', radius: 224, speed: 0.55, phase: 1.2 }],
        },
        {
          id: 'pr-ember-word',
          name: 'Serif title',
          type: 'text',
          x: 1156, y: 508, text: 'Ember', font: 'serif', fontSize: 96, weight: 400,
          align: 'left', fill: '#E9DCCB', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.6, value: 0 }, { t: 3.4, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 2.6, value: 536 }, { t: 3.4, value: 508, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'drift', ampX: 0, ampY: 2.5, speed: 0.2, phase: 1.6 }],
        },
        {
          id: 'pr-ember-sub',
          name: 'Subline',
          type: 'text',
          x: 1160, y: 580, text: 'a softer kind of signal', font: 'mono', fontSize: 24,
          weight: 400, letterSpacing: 4, align: 'left', fill: '#A98D74', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 3.0, value: 0 }, { t: 3.7, value: 0.9, ease: 'quintOut' }] },
          ],
        },
        {
          id: 'pr-ember-rule',
          name: 'Coral rule',
          type: 'line',
          x: 1160, y: 636, x2: 1430, y2: 636, stroke: '#E07A52', strokeWidth: 2, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 3.3, value: 0 }, { t: 4.0, value: 1, ease: 'expoOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.07, speed: 0.5, phase: 2.8 }],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // PRESENCE 3 — Duet: two orbs in conversation, breathing in counter-phase.
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'pr-duet',
    label: 'Duet',
    vibe: 'tech',
    category: 'Presence',
    tagline: 'Twin orbs trading breath across a thin thread, a pulse passing between',
    scene: {
      name: 'Duet',
      width: 1920,
      height: 1080,
      duration: 8,
      fps: 60,
      background: '#060608',
      bgGradient: { type: 'radial', from: '#0D1016', to: '#060608' },
      grain: 0.04,
      seed: 17,
      audio: { theme: 'air' },
      entities: [
        {
          id: 'pr-duet-motes',
          name: 'Quiet motes',
          type: 'particles',
          x: 960, y: 540, count: 60, spread: 920, sizeMin: 1, sizeMax: 2.2,
          speed: 8, direction: -90, fill: '#8A8F98', opacity: 0, seed: 22,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.4, value: 0.3, ease: 'quintOut' }] },
          ],
        },
        {
          id: 'pr-duet-orb-a',
          name: 'Speaking orb',
          type: 'orb',
          x: 620, y: 540, radius: 118, fill: '#4D9FFF', glowColor: '#A9CDFF',
          aura: 125, wobble: 0.05, detail: 10, speed: 0.6, scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 0.2, value: 0 }, { t: 1.5, value: 1, ease: 'quintInOut' }] },
          ],
          behaviors: [
            { kind: 'pulse', property: 'scale', amount: 0.08, speed: 0.85, phase: 0 },
            { kind: 'drift', ampX: 3, ampY: 4, speed: 0.28, phase: 1.1 },
          ],
        },
        {
          id: 'pr-duet-orb-b',
          name: 'Answering orb',
          type: 'orb',
          x: 1300, y: 540, radius: 96, fill: '#A9CDFF', glowColor: '#A9CDFF',
          aura: 105, wobble: 0.05, detail: 10, speed: 0.55, scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 0.55, value: 0 }, { t: 1.85, value: 1, ease: 'quintInOut' }] },
          ],
          behaviors: [
            { kind: 'pulse', property: 'scale', amount: 0.08, speed: 0.85, phase: 3.1416 },
            { kind: 'drift', ampX: 3, ampY: 4, speed: 0.28, phase: 4.2 },
          ],
        },
        {
          id: 'pr-duet-thread',
          name: 'Conversation thread',
          type: 'line',
          x: 760, y: 540, x2: 1160, y2: 540, stroke: '#3C4048', strokeWidth: 1.5,
          dash: 3, gap: 7, dashOffset: 0, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 1.6, value: 0 }, { t: 2.6, value: 1, ease: 'expoInOut' }] },
            { property: 'dashOffset', keyframes: [{ t: 0, value: 0 }, { t: 8, value: -120, ease: 'linear' }] },
          ],
        },
        {
          id: 'pr-duet-pulse',
          name: 'Passing pulse',
          type: 'circle',
          x: 760, y: 540, radius: 6, fill: '#A9CDFF', glow: 12, glowColor: '#A9CDFF', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.6, value: 0 }, { t: 3.0, value: 0.9, ease: 'quintOut' }] },
            {
              property: 'x',
              keyframes: [
                { t: 2.6, value: 760 },
                { t: 3.9, value: 1160, ease: 'smooth' },
                { t: 5.2, value: 760, ease: 'smooth' },
                { t: 6.5, value: 1160, ease: 'smooth' },
                { t: 7.8, value: 760, ease: 'smooth' },
              ],
            },
          ],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.12, speed: 1.7, phase: 0.5 }],
        },
        {
          id: 'pr-duet-word',
          name: 'Status word',
          type: 'text',
          x: 960, y: 872, text: 'DIALOGUE', font: 'mono', fontSize: 30, weight: 500,
          letterSpacing: 12, align: 'center', fill: '#8A8F98', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 3.0, value: 0 }, { t: 3.7, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 3.0, value: 894 }, { t: 3.7, value: 872, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.8, phase: 2.4 }],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // PRESENCE 4 — Beacon: the orb lands, then emits an expanding ring every ~2s
  // (one keyframed ring, staggered through a repeat delay).
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'pr-beacon',
    label: 'Beacon',
    vibe: 'tech',
    category: 'Presence',
    tagline: 'An orb that pings, an expanding ring rolling out every two seconds',
    scene: {
      name: 'Beacon',
      width: 1920,
      height: 1080,
      duration: 8,
      fps: 60,
      background: '#060607',
      bgGradient: { type: 'radial', from: '#0F1118', to: '#060607' },
      grain: 0.04,
      seed: 27,
      audio: { theme: 'air' },
      entities: [
        {
          id: 'pr-beacon-field',
          name: 'Receiver field',
          type: 'dotgrid',
          x: 960, y: 540, rows: 9, cols: 17, spacing: 104, dotRadius: 2,
          fill: '#26262B', rippleAmp: 0.5, rippleSpeed: 0.4, opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.3, value: 0.8, ease: 'quintOut' }] },
          ],
        },
        {
          id: 'pr-beacon-orb',
          name: 'Beacon orb',
          type: 'orb',
          x: 960, y: 520, radius: 118, fill: '#4D9FFF', glowColor: '#A9CDFF',
          aura: 130, wobble: 0.05, detail: 10, speed: 0.6, scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 0.25, value: 0 }, { t: 1.55, value: 1, ease: 'quintInOut' }] },
          ],
          behaviors: [
            { kind: 'pulse', property: 'scale', amount: 0.07, speed: 1.05, phase: 0.6 },
            { kind: 'drift', ampX: 3, ampY: 4, speed: 0.3, phase: 2.0 },
          ],
        },
        {
          id: 'pr-beacon-wave',
          name: 'Emitted ring',
          type: 'ring',
          x: 960, y: 520, radius: 130, strokeWidth: 2, stroke: '#4D9FFF',
          fill: 'none', sweep: 360, startAngle: -90, opacity: 0,
          repeat: { count: 3, delay: 2.05 },
          animations: [
            { property: 'radius', keyframes: [{ t: 1.4, value: 130 }, { t: 3.4, value: 430, ease: 'quintOut' }] },
            {
              property: 'opacity',
              keyframes: [
                { t: 1.4, value: 0 },
                { t: 1.7, value: 0.5, ease: 'quintOut' },
                { t: 3.4, value: 0, ease: 'quintOut' },
              ],
            },
          ],
        },
        {
          id: 'pr-beacon-spark',
          name: 'Listening spark',
          type: 'circle',
          x: 960, y: 520, radius: 4.5, fill: '#A9CDFF', glow: 10, glowColor: '#A9CDFF', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.4, value: 0 }, { t: 2.9, value: 0.9, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'orbit', radius: 188, speed: 0.7, phase: 1.6 }],
        },
        {
          id: 'pr-beacon-word',
          name: 'Status word',
          type: 'text',
          x: 960, y: 872, text: 'BEACON', font: 'mono', fontSize: 30, weight: 500,
          letterSpacing: 12, align: 'center', fill: '#8A8F98', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.8, value: 0 }, { t: 3.5, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 2.8, value: 894 }, { t: 3.5, value: 872, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.75, phase: 4.6 }],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // PRESENCE 5 — Listening: orb plus four small bars bobbing in offset phases
  // (one rect, repeated; the repeat delay staggers entrance AND pulse phase).
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'pr-listen',
    label: 'Listening',
    vibe: 'tech',
    category: 'Presence',
    tagline: 'Minimal voice meter, an orb and four bars breathing out of phase',
    scene: {
      name: 'Listening',
      width: 1920,
      height: 1080,
      duration: 7,
      fps: 60,
      background: '#060607',
      bgGradient: { type: 'radial', from: '#0E1116', to: '#060607' },
      grain: 0.04,
      seed: 12,
      audio: { theme: 'air' },
      entities: [
        {
          id: 'pr-listen-base',
          name: 'Baseline',
          type: 'line',
          x: 640, y: 706, x2: 1260, y2: 706, stroke: '#2E2E33', strokeWidth: 1.5,
          opacity: 0.8, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 0.4, value: 0 }, { t: 1.5, value: 1, ease: 'expoInOut' }] },
          ],
        },
        {
          id: 'pr-listen-orb',
          name: 'Listening orb',
          type: 'orb',
          x: 800, y: 520, radius: 122, fill: '#4D9FFF', glowColor: '#A9CDFF',
          aura: 130, wobble: 0.05, detail: 10, speed: 0.65, scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 0.2, value: 0 }, { t: 1.5, value: 1, ease: 'quintInOut' }] },
          ],
          behaviors: [
            { kind: 'pulse', property: 'scale', amount: 0.07, speed: 1.1, phase: 0.5 },
            { kind: 'drift', ampX: 3, ampY: 4, speed: 0.3, phase: 2.3 },
          ],
        },
        {
          id: 'pr-listen-bars',
          name: 'Voice bars',
          type: 'rect',
          x: 1020, y: 520, w: 13, h: 58, cornerRadius: 6.5, fill: '#DCE4EE', scale: 0,
          repeat: { count: 4, offsetX: 46, delay: 0.3 },
          animations: [
            { property: 'scale', keyframes: [{ t: 1.5, value: 0 }, { t: 2.1, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.18, speed: 2.2, phase: 0 }],
        },
        {
          id: 'pr-listen-tick',
          name: 'Status dot',
          type: 'circle',
          x: 1089, y: 420, radius: 4, fill: '#4D9FFF', glow: 10, glowColor: '#4D9FFF', scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 2.6, value: 0 }, { t: 3.0, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.15, speed: 1.8, phase: 1.2 }],
        },
        {
          id: 'pr-listen-word',
          name: 'Status word',
          type: 'text',
          x: 1089, y: 644, text: 'listening', font: 'mono', fontSize: 26, weight: 400,
          letterSpacing: 8, align: 'center', fill: '#8A8F98', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.9, value: 0 }, { t: 3.5, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 2.9, value: 662 }, { t: 3.5, value: 644, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.85, phase: 3.8 }],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // TECH MINIMAL 1 — Meridian: open arc reveal top-right, headline anchored
  // bottom-left (a deliberate inversion of the Signal layout).
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'tm-meridian',
    label: 'Meridian',
    vibe: 'tech',
    category: 'Tech minimal',
    tagline: 'Open arc sweeping top-right, mono headline grounded bottom-left',
    scene: {
      name: 'Meridian',
      width: 1920,
      height: 1080,
      duration: 7,
      fps: 60,
      background: '#060607',
      bgGradient: { type: 'radial', from: '#12131A', to: '#060607' },
      grain: 0.04,
      seed: 29,
      entities: [
        {
          id: 'tm-meridian-dust',
          name: 'Drifting dust',
          type: 'particles',
          x: 960, y: 540, count: 70, spread: 900, sizeMin: 1, sizeMax: 2.2,
          speed: 6, direction: -90, fill: '#7A7A82', opacity: 0, seed: 5,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.5, value: 0.4, ease: 'quintOut' }] },
          ],
        },
        {
          id: 'tm-meridian-arc',
          name: 'Meridian arc',
          type: 'ring',
          x: 1290, y: 420, radius: 238, strokeWidth: 2.5, stroke: '#F2F2F2',
          fill: 'none', opacity: 0.9, sweep: 0, startAngle: -90,
          animations: [
            { property: 'sweep', keyframes: [{ t: 0.4, value: 0 }, { t: 2.0, value: 272, ease: 'expoInOut' }] },
          ],
          behaviors: [{ kind: 'spin', speed: 9 }],
        },
        {
          id: 'tm-meridian-core',
          name: 'Core disc',
          type: 'circle',
          x: 1290, y: 420, radius: 30, fill: '#F2F2F2', scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 1.1, value: 0 }, { t: 1.7, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.06, speed: 1.7, phase: 0.8 }],
        },
        {
          id: 'tm-meridian-node',
          name: 'Orbiting node',
          type: 'circle',
          x: 1290, y: 420, radius: 7, fill: '#4D9FFF', glow: 14, glowColor: '#4D9FFF', scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 1.9, value: 0 }, { t: 2.4, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'orbit', radius: 238, speed: 0.55, phase: 0.9 }],
        },
        {
          id: 'tm-meridian-eyebrow',
          name: 'Eyebrow caption',
          type: 'text',
          x: 204, y: 668, text: 'ORBITAL STUDY / 004', font: 'mono', fontSize: 24,
          weight: 400, letterSpacing: 5, align: 'left', fill: '#6E6E73', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 1.6, value: 0 }, { t: 2.2, value: 1, ease: 'quintOut' }] },
            { property: 'x', keyframes: [{ t: 1.6, value: 188 }, { t: 2.2, value: 204, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.6, phase: 3.2 }],
        },
        {
          id: 'tm-meridian-headline',
          name: 'Headline',
          type: 'text',
          x: 204, y: 760, text: 'MERIDIAN', font: 'mono', fontSize: 92, weight: 600,
          letterSpacing: 16, align: 'left', fill: '#F2F2F2', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 1.9, value: 0 }, { t: 2.5, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 1.9, value: 786 }, { t: 2.5, value: 760, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'drift', ampX: 0, ampY: 2.5, speed: 0.2, phase: 1.4 }],
        },
        {
          id: 'tm-meridian-rule',
          name: 'Base rule',
          type: 'line',
          x: 208, y: 824, x2: 600, y2: 824, stroke: '#6E6E73', strokeWidth: 2, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 2.3, value: 0 }, { t: 3.0, value: 1, ease: 'expoOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.06, speed: 0.5, phase: 5.1 }],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // TECH MINIMAL 2 — Chapter One: a huge mono numeral tracking in, a rule,
  // and a quiet index scale on the right edge.
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'tm-chapter',
    label: 'Chapter One',
    vibe: 'tech',
    category: 'Tech minimal',
    tagline: 'A huge mono numeral tracks into place, rule and index scale follow',
    scene: {
      name: 'Chapter One',
      width: 1920,
      height: 1080,
      duration: 7,
      fps: 60,
      background: '#08080A',
      bgGradient: { type: 'radial', from: '#121217', to: '#08080A' },
      grain: 0.04,
      seed: 43,
      entities: [
        {
          id: 'tm-chapter-scale',
          name: 'Index scale',
          type: 'rect',
          x: 1716, y: 380, w: 22, h: 2, fill: '#3A3A40', scale: 0,
          repeat: { count: 8, offsetY: 44, delay: 0.07 },
          animations: [
            { property: 'scale', keyframes: [{ t: 0.3, value: 0 }, { t: 0.8, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.1, speed: 0.7, phase: 0.5 }],
        },
        {
          id: 'tm-chapter-eyebrow',
          name: 'Eyebrow',
          type: 'text',
          x: 700, y: 348, text: 'CHAPTER', font: 'mono', fontSize: 26, weight: 500,
          letterSpacing: 10, align: 'center', fill: '#6E6E73', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0.6, value: 0 }, { t: 1.2, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 0.6, value: 366 }, { t: 1.2, value: 348, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.55, phase: 2.2 }],
        },
        {
          id: 'tm-chapter-number',
          name: 'Numeral',
          type: 'text',
          x: 700, y: 560, text: '01', font: 'mono', fontSize: 330, weight: 700,
          letterSpacing: 64, align: 'center', fill: '#F2F2F2', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0.9, value: 0 }, { t: 1.7, value: 1, ease: 'quintOut' }] },
            { property: 'letterSpacing', keyframes: [{ t: 0.9, value: 64 }, { t: 2.2, value: 8, ease: [0.16, 1, 0.3, 1] }] },
          ],
          behaviors: [
            { kind: 'pulse', property: 'opacity', amount: 0.03, speed: 0.5, phase: 1.5 },
            { kind: 'drift', ampX: 0, ampY: 2, speed: 0.18, phase: 3.0 },
          ],
        },
        {
          id: 'tm-chapter-rule',
          name: 'Base rule',
          type: 'line',
          x: 430, y: 766, x2: 970, y2: 766, stroke: '#3A3A40', strokeWidth: 2, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 1.6, value: 0 }, { t: 2.4, value: 1, ease: 'expoOut' }] },
          ],
        },
        {
          id: 'tm-chapter-dot',
          name: 'Accent dot',
          type: 'circle',
          x: 970, y: 766, radius: 7, fill: '#4D9FFF', glow: 12, glowColor: '#4D9FFF', scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 2.3, value: 0 }, { t: 2.8, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.12, speed: 1.5, phase: 0.3 }],
        },
        {
          id: 'tm-chapter-caption',
          name: 'Caption',
          type: 'text',
          x: 700, y: 836, text: 'the work begins', font: 'mono', fontSize: 24, weight: 400,
          letterSpacing: 4, align: 'center', fill: '#6E6E73', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.6, value: 0 }, { t: 3.2, value: 1, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.6, phase: 4.4 }],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // TECH MINIMAL 3 — Afterglow: a Thanks end-card with the halo pushed
  // top-right and the words in a left column (fresh take on the outro).
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'tm-afterglow',
    label: 'Afterglow',
    vibe: 'tech',
    category: 'Tech minimal',
    tagline: 'End card with an offset double halo, rising motes, left-set thanks',
    scene: {
      name: 'Afterglow',
      width: 1920,
      height: 1080,
      duration: 7,
      fps: 60,
      background: '#060607',
      bgGradient: { type: 'radial', from: '#111118', to: '#060607' },
      grain: 0.04,
      seed: 13,
      entities: [
        {
          id: 'tm-after-motes',
          name: 'Rising motes',
          type: 'particles',
          x: 960, y: 620, count: 60, spread: 900, sizeMin: 1, sizeMax: 2.4,
          speed: 14, direction: -90, fill: '#7A7A82', opacity: 0, seed: 35,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.5, value: 0.45, ease: 'quintOut' }] },
          ],
        },
        {
          id: 'tm-after-halo',
          name: 'Halo ring',
          type: 'ring',
          x: 1408, y: 340, radius: 360, strokeWidth: 1.5, stroke: '#6E6E73',
          fill: 'none', opacity: 0.5, sweep: 0, startAngle: -90,
          animations: [
            { property: 'sweep', keyframes: [{ t: 0.4, value: 0 }, { t: 2.3, value: 360, ease: 'expoInOut' }] },
          ],
          behaviors: [{ kind: 'spin', speed: 5 }],
        },
        {
          id: 'tm-after-halo-inner',
          name: 'Inner halo',
          type: 'ring',
          x: 1408, y: 340, radius: 290, strokeWidth: 1, stroke: '#6E6E73',
          fill: 'none', opacity: 0.25, sweep: 0, startAngle: 90,
          animations: [
            { property: 'sweep', keyframes: [{ t: 0.8, value: 0 }, { t: 2.7, value: 360, ease: 'expoInOut' }] },
          ],
          behaviors: [{ kind: 'spin', speed: -4 }],
        },
        {
          id: 'tm-after-spark',
          name: 'Halo spark',
          type: 'circle',
          x: 1408, y: 340, radius: 6, fill: '#4D9FFF', glow: 14, glowColor: '#4D9FFF', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.2, value: 0 }, { t: 2.7, value: 1, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'orbit', radius: 360, speed: 0.5, phase: -1.5708 }],
        },
        {
          id: 'tm-after-thanks',
          name: 'Thanks headline',
          type: 'text',
          x: 204, y: 660, text: 'Thanks for watching', font: 'sans', fontSize: 92,
          weight: 600, align: 'left', fill: '#F2F2F2', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0.9, value: 0 }, { t: 1.8, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 0.9, value: 692 }, { t: 1.8, value: 660, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'drift', ampX: 0, ampY: 2.5, speed: 0.2, phase: 1.0 }],
        },
        {
          id: 'tm-after-sub',
          name: 'Subline',
          type: 'text',
          x: 206, y: 740, text: 'new episodes weekly', font: 'mono', fontSize: 26,
          weight: 400, letterSpacing: 4, align: 'left', fill: '#6E6E73', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 1.5, value: 0 }, { t: 2.2, value: 1, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.55, phase: 3.6 }],
        },
        {
          id: 'tm-after-rule',
          name: 'Sign-off rule',
          type: 'line',
          x: 206, y: 800, x2: 470, y2: 800, stroke: '#3A3A40', strokeWidth: 2, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 1.9, value: 0 }, { t: 2.6, value: 1, ease: 'expoOut' }] },
          ],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // TECH MINIMAL 4 — Calibration: a loading meditation. Dashed rings march,
  // a tick grid settles underneath, one word types itself out.
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'tm-vigil',
    label: 'Calibration',
    vibe: 'tech',
    category: 'Tech minimal',
    tagline: 'Loading as meditation, marching dash rings over a quiet tick grid',
    scene: {
      name: 'Calibration',
      width: 1920,
      height: 1080,
      duration: 8,
      fps: 60,
      background: '#0A0A0B',
      grain: 0.04,
      seed: 37,
      audio: { theme: 'mech' },
      entities: [
        {
          id: 'tm-vigil-grid',
          name: 'Tick grid',
          type: 'linegrid',
          x: 960, y: 540, w: 1920, h: 1080, spacing: 120, stroke: '#1F1F24',
          strokeWidth: 1, dash: 3, gap: 9, ticks: true, tickSize: 4,
          opacity: 0.9, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 0, value: 0 }, { t: 1.9, value: 1, ease: 'expoInOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.3, phase: 1.9 }],
        },
        {
          id: 'tm-vigil-ring-outer',
          name: 'Outer dash ring',
          type: 'ring',
          x: 960, y: 500, radius: 236, strokeWidth: 1, stroke: '#4A4A52',
          fill: 'none', sweep: 360, startAngle: -90, dash: 4, gap: 8,
          dashOffset: 0, opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 1.0, value: 0 }, { t: 1.9, value: 0.4, ease: 'quintOut' }] },
            { property: 'dashOffset', keyframes: [{ t: 0, value: 0 }, { t: 8, value: -160, ease: 'linear' }] },
          ],
          behaviors: [{ kind: 'spin', speed: -3 }],
        },
        {
          id: 'tm-vigil-ring',
          name: 'Sweep dash ring',
          type: 'ring',
          x: 960, y: 500, radius: 172, strokeWidth: 2, stroke: '#F2F2F2',
          fill: 'none', sweep: 0, startAngle: -90, dash: 6, gap: 8,
          dashOffset: 0, opacity: 0.9,
          animations: [
            { property: 'sweep', keyframes: [{ t: 0.6, value: 0 }, { t: 2.2, value: 360, ease: 'expoInOut' }] },
            { property: 'dashOffset', keyframes: [{ t: 0, value: 0 }, { t: 8, value: 200, ease: 'linear' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.02, speed: 0.5, phase: 0.7 }],
        },
        {
          id: 'tm-vigil-core',
          name: 'Instrument core',
          type: 'circle',
          x: 960, y: 500, radius: 22, fill: 'none', stroke: '#F2F2F2',
          strokeWidth: 1.5, scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 1.6, value: 0 }, { t: 2.2, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.08, speed: 1.3, phase: 0.6 }],
        },
        {
          id: 'tm-vigil-node',
          name: 'Progress node',
          type: 'circle',
          x: 960, y: 500, radius: 6, fill: '#4D9FFF', glow: 12, glowColor: '#4D9FFF', scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 2.1, value: 0 }, { t: 2.6, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'orbit', radius: 172, speed: 0.8, phase: -1.5708 }],
        },
        {
          id: 'tm-vigil-word',
          name: 'Typewriter word',
          type: 'text',
          x: 960, y: 826, text: 'calibrating', font: 'mono', fontSize: 30, weight: 400,
          letterSpacing: 6, align: 'center', fill: '#8A8F98', opacity: 0,
          progress: 0, cursor: true,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.4, value: 0 }, { t: 2.6, value: 1, ease: 'quintOut' }] },
            { property: 'progress', keyframes: [{ t: 2.6, value: 0 }, { t: 3.9, value: 1, ease: 'linear' }] },
          ],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // TECH MINIMAL 5 — Counterpoint: split frame. A rippling dot field holds the
  // left, a text stack holds the right, one thin divider between.
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'tm-counterpoint',
    label: 'Counterpoint',
    vibe: 'tech',
    category: 'Tech minimal',
    tagline: 'Split frame, dot field rippling left against a right-hand text stack',
    scene: {
      name: 'Counterpoint',
      width: 1920,
      height: 1080,
      duration: 7,
      fps: 60,
      background: '#060607',
      bgGradient: { type: 'radial', from: '#101015', to: '#060607' },
      grain: 0.04,
      seed: 53,
      entities: [
        {
          id: 'tm-counter-field',
          name: 'Ripple field',
          type: 'dotgrid',
          x: 470, y: 540, rows: 11, cols: 8, spacing: 96, dotRadius: 2.4,
          fill: '#2E2E33', rippleAmp: 0.85, rippleSpeed: 0.5, opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.2, value: 0.95, ease: 'quintOut' }] },
          ],
        },
        {
          id: 'tm-counter-pin',
          name: 'Ripple pin',
          type: 'circle',
          x: 470, y: 540, radius: 6, fill: '#4D9FFF', glow: 12, glowColor: '#4D9FFF', scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 1.0, value: 0 }, { t: 1.5, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.14, speed: 1.5, phase: 0.9 }],
        },
        {
          id: 'tm-counter-divider',
          name: 'Divider',
          type: 'line',
          x: 950, y: 250, x2: 950, y2: 830, stroke: '#2E2E33', strokeWidth: 1.5, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 0.5, value: 0 }, { t: 1.7, value: 1, ease: 'expoInOut' }] },
          ],
        },
        {
          id: 'tm-counter-eyebrow',
          name: 'Eyebrow caption',
          type: 'text',
          x: 1080, y: 420, text: 'COUNTERPOINT / 005', font: 'mono', fontSize: 24,
          weight: 400, letterSpacing: 5, align: 'left', fill: '#6E6E73', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 1.4, value: 0 }, { t: 2.0, value: 1, ease: 'quintOut' }] },
            { property: 'x', keyframes: [{ t: 1.4, value: 1064 }, { t: 2.0, value: 1080, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.6, phase: 2.7 }],
        },
        {
          id: 'tm-counter-headline',
          name: 'Headline',
          type: 'text',
          x: 1080, y: 510, text: 'Order in motion', font: 'sans', fontSize: 78,
          weight: 600, align: 'left', fill: '#F2F2F2', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 1.7, value: 0 }, { t: 2.4, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 1.7, value: 538 }, { t: 2.4, value: 510, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'drift', ampX: 0, ampY: 2.5, speed: 0.2, phase: 2.6 }],
        },
        {
          id: 'tm-counter-rule',
          name: 'Stack rule',
          type: 'line',
          x: 1084, y: 580, x2: 1424, y2: 580, stroke: '#6E6E73', strokeWidth: 2, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 2.0, value: 0 }, { t: 2.7, value: 1, ease: 'expoOut' }] },
          ],
        },
        {
          id: 'tm-counter-caption',
          name: 'Caption',
          type: 'text',
          x: 1084, y: 636, text: 'grid meets gesture', font: 'mono', fontSize: 24,
          weight: 400, letterSpacing: 4, align: 'left', fill: '#6E6E73', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.3, value: 0 }, { t: 2.9, value: 1, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.55, phase: 4.8 }],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // TECH MINIMAL 6 — Undertow: three dark currents and one electric buoy.
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'tm-undertow',
    label: 'Undertow',
    vibe: 'tech',
    category: 'Tech minimal',
    tagline: 'Three dark sine currents, one electric buoy riding the surface',
    scene: {
      name: 'Undertow',
      width: 1920,
      height: 1080,
      duration: 8,
      fps: 60,
      background: '#05060A',
      bgGradient: { type: 'linear', from: '#0B0E16', to: '#05060A', angle: 90 },
      grain: 0.04,
      seed: 61,
      entities: [
        {
          id: 'tm-under-wave-back',
          name: 'Deep current',
          type: 'wave',
          x: 960, y: 612, width: 1640, amplitude: 58, frequency: 1.6, speed: 0.32,
          stroke: '#23262E', strokeWidth: 3, opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0.2, value: 0 }, { t: 1.4, value: 0.7, ease: 'quintOut' }] },
          ],
        },
        {
          id: 'tm-under-wave-mid',
          name: 'Middle current',
          type: 'wave',
          x: 960, y: 576, width: 1640, amplitude: 40, frequency: 2.2, speed: 0.52,
          stroke: '#3A4150', strokeWidth: 3, opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0.6, value: 0 }, { t: 1.8, value: 0.8, ease: 'quintOut' }] },
          ],
        },
        {
          id: 'tm-under-wave-front',
          name: 'Surface current',
          type: 'wave',
          x: 960, y: 550, width: 1640, amplitude: 24, frequency: 3.1, speed: 0.8,
          stroke: '#8A92A6', strokeWidth: 2.5, opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 1.0, value: 0 }, { t: 2.2, value: 0.95, ease: 'quintOut' }] },
          ],
        },
        {
          id: 'tm-under-headline',
          name: 'Headline',
          type: 'text',
          x: 204, y: 296, text: 'UNDERTOW', font: 'mono', fontSize: 80, weight: 600,
          letterSpacing: 14, align: 'left', fill: '#EDEFF4', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 1.4, value: 0 }, { t: 2.1, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 1.4, value: 322 }, { t: 2.1, value: 296, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'drift', ampX: 0, ampY: 2.5, speed: 0.2, phase: 0.6 }],
        },
        {
          id: 'tm-under-caption',
          name: 'Caption',
          type: 'text',
          x: 206, y: 366, text: 'the current beneath', font: 'mono', fontSize: 24,
          weight: 400, letterSpacing: 4, align: 'left', fill: '#8A92A6', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 1.9, value: 0 }, { t: 2.5, value: 0.9, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.55, phase: 3.1 }],
        },
        {
          id: 'tm-under-buoy',
          name: 'Electric buoy',
          type: 'circle',
          x: 1356, y: 488, radius: 10, fill: '#4D9FFF', glow: 14, glowColor: '#4D9FFF', scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 2.0, value: 0 }, { t: 2.6, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'drift', ampX: 6, ampY: 16, speed: 0.55, phase: 0.8 }],
        },
        {
          id: 'tm-under-fleck',
          name: 'Gray fleck',
          type: 'circle',
          x: 560, y: 668, radius: 5, fill: '#8A92A6', scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 2.4, value: 0 }, { t: 2.9, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'drift', ampX: 7, ampY: 13, speed: 0.5, phase: 3.7 }],
        },
      ],
    },
  },
];
