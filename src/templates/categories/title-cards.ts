import type { Template } from '../index';

/**
 * Title cards template pack.
 *
 * Eight text-forward openers and lower thirds people actually need: a
 * broadcast lower third, a chapter card, a typewriter kicker, a split
 * reveal, an annotation pin, a pull quote, a film-leader countdown and a
 * closing card. Palettes rotate across paper and void so the gallery row
 * reads as a set, never a repeat: each scene keeps one restrained accent.
 */

export const TITLE_CARD_TEMPLATES: Template[] = [
  // ──────────────────────────────────────────────────────────────────────────
  // 1 — Lower Third: broadcast bar stack growing from the left edge,
  // name rising, role following, one status dot. Anchored lower-left.
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'tc-lower-third',
    label: 'Lower Third',
    vibe: 'tech',
    category: 'Title cards',
    tagline: 'Broadcast bar stack, name and role rising over a left-anchored slab',
    scene: {
      name: 'Lower Third',
      width: 1920,
      height: 1080,
      duration: 7,
      fps: 60,
      background: '#07080A',
      grain: 0.04,
      seed: 71,
      entities: [
        {
          id: 'tc-lt-dust',
          name: 'Studio dust',
          type: 'particles',
          x: 960, y: 540, count: 45, spread: 900, sizeMin: 1, sizeMax: 2,
          speed: 7, direction: -90, fill: '#8A8F98', opacity: 0, seed: 4,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.4, value: 0.22, ease: 'quintOut' }] },
          ],
        },
        {
          id: 'tc-lt-tab',
          name: 'Accent tab',
          type: 'rect',
          x: 181, y: 879, w: 10, h: 126, fill: '#4D9FFF',
          animations: [
            { property: 'h', keyframes: [{ t: 0.2, value: 0 }, { t: 0.85, value: 126, ease: 'quintInOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.06, speed: 0.6, phase: 4.1 }],
        },
        {
          id: 'tc-lt-bar-name',
          name: 'Name bar',
          type: 'rect',
          x: 520, y: 854, w: 660, h: 76, cornerRadius: 2, fill: '#15171C', opacity: 0.96,
          animations: [
            { property: 'w', keyframes: [{ t: 0.45, value: 0 }, { t: 1.35, value: 660, ease: [0.16, 1, 0.3, 1] }] },
            { property: 'x', keyframes: [{ t: 0.45, value: 190 }, { t: 1.35, value: 520, ease: [0.16, 1, 0.3, 1] }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.03, speed: 0.5, phase: 1.8 }],
        },
        {
          id: 'tc-lt-bar-role',
          name: 'Role bar',
          type: 'rect',
          x: 425, y: 920, w: 470, h: 44, cornerRadius: 2, fill: '#15171C', opacity: 0.8,
          animations: [
            { property: 'w', keyframes: [{ t: 0.8, value: 0 }, { t: 1.7, value: 470, ease: [0.16, 1, 0.3, 1] }] },
            { property: 'x', keyframes: [{ t: 0.8, value: 190 }, { t: 1.7, value: 425, ease: [0.16, 1, 0.3, 1] }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.6, phase: 3.2 }],
        },
        {
          id: 'tc-lt-name',
          name: 'Name',
          type: 'text',
          x: 240, y: 854, text: 'Maya Lindqvist', font: 'sans', fontSize: 42, weight: 600,
          align: 'left', fill: '#F2F2F2', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 1.1, value: 0 }, { t: 1.7, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 1.1, value: 866 }, { t: 1.7, value: 854, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.03, speed: 0.45, phase: 2.4 }],
        },
        {
          id: 'tc-lt-role',
          name: 'Role',
          type: 'text',
          x: 240, y: 921, text: 'CREATIVE DIRECTOR', font: 'mono', fontSize: 21, weight: 500,
          letterSpacing: 4, align: 'left', fill: '#8A8F98', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 1.45, value: 0 }, { t: 2.0, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 1.45, value: 930 }, { t: 2.0, value: 921, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.55, phase: 0.9 }],
        },
        {
          id: 'tc-lt-dot',
          name: 'Status dot',
          type: 'circle',
          x: 878, y: 854, radius: 5, fill: '#4D9FFF', glow: 10, glowColor: '#4D9FFF', scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 1.9, value: 0 }, { t: 2.35, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.14, speed: 1.4, phase: 0.7 }],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // 2 — Chapter Card: centered serif roman numeral, thin rule drawing,
  // title tracking into place on warm paper.
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'tc-chapter',
    label: 'Chapter Card',
    vibe: 'warm',
    category: 'Title cards',
    tagline: 'Serif numeral on paper, a thin rule draws and the title tracks in',
    scene: {
      name: 'Chapter Card',
      width: 1920,
      height: 1080,
      duration: 7,
      fps: 60,
      background: '#F0EEE6',
      grain: 0.05,
      seed: 23,
      entities: [
        {
          id: 'tc-ch-wash-a',
          name: 'Sage wash high',
          type: 'circle',
          x: 1420, y: 260, radius: 170, fill: '#7A8B6F', blend: 'multiply',
          opacity: 0, scale: 0.9,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0.1, value: 0 }, { t: 1.5, value: 0.14, ease: 'quintOut' }] },
            { property: 'scale', keyframes: [{ t: 0.1, value: 0.9 }, { t: 1.6, value: 1, ease: 'quintInOut' }] },
          ],
          behaviors: [{ kind: 'orbit', radius: 18, speed: 0.22, phase: 0.8 }],
        },
        {
          id: 'tc-ch-wash-b',
          name: 'Sage wash low',
          type: 'circle',
          x: 470, y: 840, radius: 130, fill: '#7A8B6F', blend: 'multiply',
          opacity: 0, scale: 0.9,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0.45, value: 0 }, { t: 1.8, value: 0.1, ease: 'quintOut' }] },
            { property: 'scale', keyframes: [{ t: 0.45, value: 0.9 }, { t: 1.9, value: 1, ease: 'quintInOut' }] },
          ],
          behaviors: [{ kind: 'orbit', radius: 14, speed: 0.18, phase: 3.5 }],
        },
        {
          id: 'tc-ch-numeral',
          name: 'Roman numeral',
          type: 'text',
          x: 960, y: 392, text: 'II', font: 'serif', fontSize: 230, weight: 400,
          letterSpacing: 6, align: 'center', fill: '#1F1E1D', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0.75, value: 0 }, { t: 1.6, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 0.75, value: 416 }, { t: 1.6, value: 392, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'drift', ampX: 0, ampY: 2, speed: 0.2, phase: 1.2 }],
        },
        {
          id: 'tc-ch-rule',
          name: 'Thin rule',
          type: 'line',
          x: 810, y: 540, x2: 1110, y2: 540, stroke: '#1F1E1D', strokeWidth: 1.5, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 1.15, value: 0 }, { t: 1.95, value: 1, ease: 'expoInOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.5, phase: 2.6 }],
        },
        {
          id: 'tc-ch-dot',
          name: 'Coral midpoint',
          type: 'circle',
          x: 960, y: 540, radius: 7, fill: '#D97757', scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 1.65, value: 0 }, { t: 2.1, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.12, speed: 1.1, phase: 0.4 }],
        },
        {
          id: 'tc-ch-title',
          name: 'Chapter title',
          type: 'text',
          x: 960, y: 668, text: 'The Turning Point', font: 'serif', fontSize: 86, weight: 400,
          letterSpacing: 16, align: 'center', fill: '#1F1E1D', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.0, value: 0 }, { t: 2.85, value: 1, ease: 'quintOut' }] },
            { property: 'letterSpacing', keyframes: [{ t: 2.0, value: 16 }, { t: 3.0, value: 1, ease: [0.16, 1, 0.3, 1] }] },
            { property: 'y', keyframes: [{ t: 2.0, value: 690 }, { t: 2.85, value: 668, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.03, speed: 0.4, phase: 3.0 }],
        },
        {
          id: 'tc-ch-caption',
          name: 'Caption',
          type: 'text',
          x: 960, y: 766, text: 'the practice deepens', font: 'sans', fontSize: 24, weight: 400,
          letterSpacing: 3, align: 'center', fill: '#8A8578', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.4, value: 0 }, { t: 3.05, value: 0.95, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.55, phase: 4.7 }],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // 3 — Kicker Headline: a mono kicker types itself out over a dashed grid,
  // then the headline rises underneath. Left-set, terminal calm.
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'tc-kicker-headline',
    label: 'Kicker Headline',
    vibe: 'mono',
    category: 'Title cards',
    tagline: 'A kicker types out with a live cursor, the headline rises beneath it',
    scene: {
      name: 'Kicker Headline',
      width: 1920,
      height: 1080,
      duration: 7.5,
      fps: 60,
      background: '#0A0A0B',
      grain: 0.04,
      seed: 47,
      audio: { theme: 'mech' },
      entities: [
        {
          id: 'tc-kh-grid',
          name: 'Dashed grid',
          type: 'linegrid',
          x: 960, y: 540, w: 1920, h: 1080, spacing: 120, stroke: '#1A1A1F',
          strokeWidth: 1, dash: 3, gap: 9, opacity: 0.85, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 0, value: 0 }, { t: 1.6, value: 1, ease: 'expoInOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.06, speed: 0.3, phase: 1.1 }],
        },
        {
          id: 'tc-kh-kicker',
          name: 'Typewriter kicker',
          type: 'text',
          x: 204, y: 352, text: 'FIELD NOTES / 07', font: 'mono', fontSize: 27, weight: 500,
          letterSpacing: 6, align: 'left', fill: '#6E6E73', opacity: 0,
          progress: 0, cursor: true,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0.35, value: 0 }, { t: 0.55, value: 1, ease: 'quintOut' }] },
            { property: 'progress', keyframes: [{ t: 0.55, value: 0 }, { t: 1.75, value: 1, ease: 'linear' }] },
          ],
        },
        {
          id: 'tc-kh-headline',
          name: 'Headline',
          type: 'text',
          x: 204, y: 496, text: 'What the data wants', font: 'sans', fontSize: 108, weight: 700,
          align: 'left', fill: '#F2F2F2', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.05, value: 0 }, { t: 2.9, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 2.05, value: 538 }, { t: 2.9, value: 496, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'drift', ampX: 0, ampY: 2.2, speed: 0.18, phase: 0.9 }],
        },
        {
          id: 'tc-kh-rule',
          name: 'Amber rule',
          type: 'line',
          x: 208, y: 596, x2: 560, y2: 596, stroke: '#D2A24C', strokeWidth: 2, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 2.45, value: 0 }, { t: 3.15, value: 1, ease: 'expoOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.07, speed: 0.5, phase: 2.0 }],
        },
        {
          id: 'tc-kh-dot',
          name: 'Rule end dot',
          type: 'circle',
          x: 560, y: 596, radius: 6, fill: '#D2A24C', glow: 12, glowColor: '#D2A24C', scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 2.95, value: 0 }, { t: 3.4, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.12, speed: 1.3, phase: 0.5 }],
        },
        {
          id: 'tc-kh-caption',
          name: 'Caption',
          type: 'text',
          x: 208, y: 664, text: 'observations from the field', font: 'mono', fontSize: 24,
          weight: 400, letterSpacing: 4, align: 'left', fill: '#6E6E73', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 3.3, value: 0 }, { t: 3.95, value: 0.9, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.6, phase: 3.9 }],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // 4 — Split Reveal: a vertical rule draws first, then FORM and FUNCTION
  // slide in from opposite sides of it. Ink on paper, one sage diamond.
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'tc-split-reveal',
    label: 'Split Reveal',
    vibe: 'mono',
    category: 'Title cards',
    tagline: 'A center rule draws on, two halves of the headline slide to meet it',
    scene: {
      name: 'Split Reveal',
      width: 1920,
      height: 1080,
      duration: 7,
      fps: 60,
      background: '#F2F1ED',
      grain: 0.05,
      seed: 58,
      entities: [
        {
          id: 'tc-sr-field',
          name: 'Paper dot field',
          type: 'dotgrid',
          x: 960, y: 540, rows: 7, cols: 13, spacing: 130, dotRadius: 2,
          fill: '#D8D4C8', rippleAmp: 0.3, rippleSpeed: 0.3, opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.2, value: 0.8, ease: 'quintOut' }] },
          ],
        },
        {
          id: 'tc-sr-rule',
          name: 'Vertical rule',
          type: 'line',
          x: 960, y: 360, x2: 960, y2: 720, stroke: '#18171A', strokeWidth: 2, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 0.35, value: 0 }, { t: 1.3, value: 1, ease: 'expoInOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.45, phase: 1.7 }],
        },
        {
          id: 'tc-sr-left',
          name: 'Left half',
          type: 'text',
          x: 900, y: 540, text: 'FORM', font: 'sans', fontSize: 92, weight: 700,
          align: 'right', fill: '#18171A', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 1.15, value: 0 }, { t: 1.95, value: 1, ease: 'quintOut' }] },
            { property: 'x', keyframes: [{ t: 1.15, value: 826 }, { t: 2.05, value: 900, ease: [0.16, 1, 0.3, 1] }] },
          ],
          behaviors: [{ kind: 'drift', ampX: 1.5, ampY: 0, speed: 0.3, phase: 0.6 }],
        },
        {
          id: 'tc-sr-right',
          name: 'Right half',
          type: 'text',
          x: 1020, y: 540, text: 'FUNCTION', font: 'sans', fontSize: 92, weight: 700,
          align: 'left', fill: '#18171A', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 1.45, value: 0 }, { t: 2.25, value: 1, ease: 'quintOut' }] },
            { property: 'x', keyframes: [{ t: 1.45, value: 1094 }, { t: 2.35, value: 1020, ease: [0.16, 1, 0.3, 1] }] },
          ],
          behaviors: [{ kind: 'drift', ampX: 1.5, ampY: 0, speed: 0.3, phase: 3.8 }],
        },
        {
          id: 'tc-sr-diamond',
          name: 'Sage diamond',
          type: 'rect',
          x: 960, y: 300, w: 14, h: 14, rotation: 45, fill: '#7A8B6F', scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 1.95, value: 0 }, { t: 2.4, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'wobble', amount: 6, speed: 0.5, phase: 0.9 }],
        },
        {
          id: 'tc-sr-caption',
          name: 'Caption',
          type: 'text',
          x: 960, y: 790, text: 'two halves of the same craft', font: 'mono', fontSize: 22,
          weight: 400, letterSpacing: 4, align: 'center', fill: '#8E8B83', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.45, value: 0 }, { t: 3.05, value: 0.95, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 2.45, value: 804 }, { t: 3.05, value: 790, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.5, phase: 4.3 }],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // 5 — Caption Pin: a pin pops on the subject's edge, a leader line elbows
  // up to the caption, and a ping ring echoes twice. Annotation energy.
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'tc-caption-pin',
    label: 'Caption Pin',
    vibe: 'tech',
    category: 'Title cards',
    tagline: 'A pin pops, a leader line draws to the caption, soft pings echo',
    scene: {
      name: 'Caption Pin',
      width: 1920,
      height: 1080,
      duration: 7,
      fps: 60,
      background: '#090B0D',
      bgGradient: { type: 'radial', from: '#10141A', to: '#090B0D' },
      grain: 0.04,
      seed: 83,
      entities: [
        {
          id: 'tc-cp-dust',
          name: 'Field dust',
          type: 'particles',
          x: 960, y: 540, count: 40, spread: 880, sizeMin: 1, sizeMax: 2,
          speed: 6, direction: -90, fill: '#767D86', opacity: 0, seed: 19,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.3, value: 0.2, ease: 'quintOut' }] },
          ],
        },
        {
          id: 'tc-cp-subject',
          name: 'Subject ring',
          type: 'ring',
          x: 640, y: 660, radius: 185, strokeWidth: 1.5, stroke: '#767D86',
          fill: 'none', opacity: 0.4, sweep: 0, startAngle: -90,
          animations: [
            { property: 'sweep', keyframes: [{ t: 0.3, value: 0 }, { t: 1.7, value: 360, ease: 'expoInOut' }] },
          ],
          behaviors: [{ kind: 'spin', speed: 4 }],
        },
        {
          id: 'tc-cp-core',
          name: 'Subject core',
          type: 'circle',
          x: 640, y: 660, radius: 56, fill: 'none', stroke: '#EDEFF2',
          strokeWidth: 1.5, scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 0.75, value: 0 }, { t: 1.35, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.06, speed: 0.9, phase: 1.4 }],
        },
        {
          id: 'tc-cp-pin',
          name: 'Pin dot',
          type: 'circle',
          x: 771, y: 529, radius: 7, fill: '#57A88F', glow: 11, glowColor: '#57A88F', scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 1.55, value: 0 }, { t: 1.95, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.15, speed: 1.6, phase: 0.3 }],
        },
        {
          id: 'tc-cp-leader',
          name: 'Leader line',
          type: 'polyline',
          x: 1100, y: 440, points: [771, 529, 1152, 348, 1452, 348],
          stroke: '#EDEFF2', strokeWidth: 1.5, opacity: 0.85, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 1.95, value: 0 }, { t: 2.75, value: 1, ease: 'expoInOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.06, speed: 0.5, phase: 2.2 }],
        },
        {
          id: 'tc-cp-ping',
          name: 'Ping ring',
          type: 'ring',
          x: 771, y: 529, radius: 10, strokeWidth: 1.5, stroke: '#57A88F',
          fill: 'none', sweep: 360, startAngle: -90, opacity: 0,
          repeat: { count: 2, delay: 2.4 },
          animations: [
            { property: 'radius', keyframes: [{ t: 2.15, value: 10 }, { t: 3.35, value: 46, ease: 'quintOut' }] },
            {
              property: 'opacity',
              keyframes: [
                { t: 2.15, value: 0 },
                { t: 2.45, value: 0.55, ease: 'quintOut' },
                { t: 3.35, value: 0, ease: 'quintOut' },
              ],
            },
          ],
        },
        {
          id: 'tc-cp-caption',
          name: 'Caption',
          type: 'text',
          x: 1170, y: 312, text: 'the load-bearing detail', font: 'sans', fontSize: 32,
          weight: 500, align: 'left', fill: '#EDEFF2', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.65, value: 0 }, { t: 3.25, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 2.65, value: 324 }, { t: 3.25, value: 312, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'drift', ampX: 0, ampY: 1.5, speed: 0.25, phase: 0.7 }],
        },
        {
          id: 'tc-cp-label',
          name: 'Figure label',
          type: 'text',
          x: 1172, y: 384, text: 'FIG. 03', font: 'mono', fontSize: 20, weight: 400,
          letterSpacing: 5, align: 'left', fill: '#767D86', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 3.0, value: 0 }, { t: 3.6, value: 0.9, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.06, speed: 0.55, phase: 5.0 }],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // 6 — Pull Quote: a big serif quotation glyph, two lines fading up in
  // stagger, attribution sliding in behind a short ember dash. Deep warm.
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'tc-quote',
    label: 'Pull Quote',
    vibe: 'warm',
    category: 'Title cards',
    tagline: 'A serif quote settles in two breaths, attribution slides in after',
    scene: {
      name: 'Pull Quote',
      width: 1920,
      height: 1080,
      duration: 8,
      fps: 60,
      background: '#18100B',
      bgGradient: { type: 'radial', from: '#241710', to: '#18100B' },
      grain: 0.05,
      seed: 36,
      entities: [
        {
          id: 'tc-qt-motes',
          name: 'Warm motes',
          type: 'particles',
          x: 960, y: 560, count: 40, spread: 900, sizeMin: 1, sizeMax: 2.2,
          speed: 7, direction: -90, fill: '#A08B76', opacity: 0, seed: 11,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.4, value: 0.18, ease: 'quintOut' }] },
          ],
        },
        {
          id: 'tc-qt-glyph',
          name: 'Quotation glyph',
          type: 'text',
          x: 330, y: 330, text: '“', font: 'serif', fontSize: 300, weight: 400,
          align: 'center', fill: '#DD7A52', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0.3, value: 0 }, { t: 1.15, value: 0.95, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 0.3, value: 302 }, { t: 1.15, value: 330, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'drift', ampX: 0, ampY: 2.5, speed: 0.2, phase: 1.0 }],
        },
        {
          id: 'tc-qt-line-1',
          name: 'Quote line one',
          type: 'text',
          x: 470, y: 430, text: 'Good motion is felt,', font: 'serif', fontSize: 72,
          weight: 400, align: 'left', fill: '#EFE3D3', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0.8, value: 0 }, { t: 1.65, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 0.8, value: 454 }, { t: 1.65, value: 430, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.03, speed: 0.4, phase: 2.1 }],
        },
        {
          id: 'tc-qt-line-2',
          name: 'Quote line two',
          type: 'text',
          x: 470, y: 525, text: 'not noticed.', font: 'serif', fontSize: 72,
          weight: 400, align: 'left', fill: '#EFE3D3', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 1.2, value: 0 }, { t: 2.05, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 1.2, value: 549 }, { t: 2.05, value: 525, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.03, speed: 0.4, phase: 4.6 }],
        },
        {
          id: 'tc-qt-dash',
          name: 'Attribution dash',
          type: 'line',
          x: 474, y: 642, x2: 530, y2: 642, stroke: '#DD7A52', strokeWidth: 2, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 1.65, value: 0 }, { t: 2.2, value: 1, ease: 'expoOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.07, speed: 0.5, phase: 0.8 }],
        },
        {
          id: 'tc-qt-attr',
          name: 'Attribution',
          type: 'text',
          x: 552, y: 642, text: 'E. Okafor, Studio Lead', font: 'sans', fontSize: 26,
          weight: 500, align: 'left', fill: '#A08B76', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 1.95, value: 0 }, { t: 2.6, value: 1, ease: 'quintOut' }] },
            { property: 'x', keyframes: [{ t: 1.95, value: 536 }, { t: 2.6, value: 552, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.5, phase: 3.3 }],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // 7 — Countdown: film-leader 3, 2, 1. The numeral steps via string
  // keyframes with a scale pop on every swap, a ring sweeps each second and
  // a terracotta tick orbits exactly one revolution per second.
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'tc-countdown',
    label: 'Countdown',
    vibe: 'mono',
    category: 'Title cards',
    tagline: 'Film leader on paper, numerals swap on the second with a felt thock',
    scene: {
      name: 'Countdown',
      width: 1920,
      height: 1080,
      duration: 8.5,
      fps: 60,
      background: '#EDEBE4',
      grain: 0.05,
      seed: 92,
      entities: [
        {
          id: 'tc-cd-cross-h',
          name: 'Crosshair horizontal',
          type: 'line',
          x: 70, y: 540, x2: 1850, y2: 540, stroke: '#CFCABD', strokeWidth: 1,
          opacity: 0.55, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 0.2, value: 0 }, { t: 1.3, value: 1, ease: 'expoInOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.06, speed: 0.4, phase: 0.5 }],
        },
        {
          id: 'tc-cd-cross-v',
          name: 'Crosshair vertical',
          type: 'line',
          x: 960, y: 70, x2: 960, y2: 1010, stroke: '#CFCABD', strokeWidth: 1,
          opacity: 0.55, progress: 0,
          animations: [
            { property: 'progress', keyframes: [{ t: 0.4, value: 0 }, { t: 1.5, value: 1, ease: 'expoInOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.06, speed: 0.4, phase: 2.9 }],
        },
        {
          id: 'tc-cd-numeral',
          name: 'Countdown numeral',
          type: 'text',
          x: 960, y: 510, text: '3', font: 'mono', fontSize: 340, weight: 700,
          align: 'center', fill: '#232220', opacity: 0, scale: 0,
          animations: [
            {
              property: 'text',
              keyframes: [
                { t: 0, value: '3' },
                { t: 2.0, value: '2' },
                { t: 3.0, value: '1' },
              ],
            },
            {
              property: 'scale',
              keyframes: [
                { t: 0.6, value: 0 },
                { t: 1.0, value: 1, ease: 'quintInOut' },
                { t: 1.97, value: 1 },
                { t: 2.07, value: 1.07, ease: 'quintOut' },
                { t: 2.5, value: 1, ease: 'quintOut' },
                { t: 2.97, value: 1 },
                { t: 3.07, value: 1.07, ease: 'quintOut' },
                { t: 3.5, value: 1, ease: 'quintOut' },
              ],
            },
            { property: 'opacity', keyframes: [{ t: 0.6, value: 0 }, { t: 1.0, value: 1, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.015, speed: 0.45, phase: 0.8 }],
          sounds: [
            { effect: 'thud', t: 2.0, volume: 0.5, pitch: 1.0 },
            { effect: 'thud', t: 3.0, volume: 0.5, pitch: 0.9 },
            { effect: 'thud', t: 4.0, volume: 0.55, pitch: 0.8 },
          ],
        },
        {
          id: 'tc-cd-track',
          name: 'Track ring',
          type: 'ring',
          x: 960, y: 510, radius: 312, strokeWidth: 1.5, stroke: '#CFCABD',
          fill: 'none', sweep: 360, startAngle: -90, opacity: 0, scale: 0.96,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0.8, value: 0 }, { t: 1.4, value: 0.7, ease: 'quintOut' }] },
            { property: 'scale', keyframes: [{ t: 0.8, value: 0.96 }, { t: 1.5, value: 1, ease: 'quintInOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.35, phase: 1.6 }],
        },
        {
          id: 'tc-cd-sweep',
          name: 'Second sweep',
          type: 'ring',
          x: 960, y: 510, radius: 312, strokeWidth: 3.5, stroke: '#232220',
          fill: 'none', sweep: 0, startAngle: -90, opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0.95, value: 0 }, { t: 1.2, value: 0.95, ease: 'quintOut' }] },
            {
              property: 'sweep',
              keyframes: [
                { t: 1.0, value: 0 },
                { t: 2.0, value: 360, ease: [0.35, 0.05, 0.65, 0.95] },
                { t: 2.01, value: 0 },
                { t: 3.0, value: 360, ease: [0.35, 0.05, 0.65, 0.95] },
                { t: 3.01, value: 0 },
                { t: 4.0, value: 360, ease: [0.35, 0.05, 0.65, 0.95] },
              ],
            },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.04, speed: 0.4, phase: 3.4 }],
        },
        {
          id: 'tc-cd-tick',
          name: 'Orbiting tick',
          type: 'circle',
          x: 960, y: 510, radius: 8, fill: '#C15F3C', scale: 0, opacity: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 1.0, value: 0 }, { t: 1.3, value: 1, ease: 'backOut' }] },
            {
              property: 'opacity',
              keyframes: [
                { t: 1.0, value: 0 },
                { t: 1.2, value: 1, ease: 'quintOut' },
                { t: 4.0, value: 1 },
                { t: 4.5, value: 0.45, ease: 'quintOut' },
              ],
            },
          ],
          behaviors: [{ kind: 'orbit', radius: 312, speed: 6.2832, phase: -1.5708 }],
        },
        {
          id: 'tc-cd-caption',
          name: 'Leader caption',
          type: 'text',
          x: 960, y: 906, text: 'PICTURE START', font: 'mono', fontSize: 26, weight: 500,
          letterSpacing: 8, align: 'center', fill: '#8B8884', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 4.3, value: 0 }, { t: 4.9, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 4.3, value: 920 }, { t: 4.9, value: 906, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.5, phase: 3.7 }],
        },
      ],
    },
  },

  // ──────────────────────────────────────────────────────────────────────────
  // 8 — End Card: the sign-off word floats up inside a faint halo, a sand
  // dot row cascades beneath it, one quiet caption closes the loop.
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: 'tc-end-card',
    label: 'End Card',
    vibe: 'tech',
    category: 'Title cards',
    tagline: 'A closing word, a cascading dot row, one quiet line under it all',
    scene: {
      name: 'End Card',
      width: 1920,
      height: 1080,
      duration: 7,
      fps: 60,
      background: '#08090C',
      bgGradient: { type: 'radial', from: '#10131B', to: '#08090C' },
      grain: 0.04,
      seed: 64,
      entities: [
        {
          id: 'tc-ec-motes',
          name: 'Rising motes',
          type: 'particles',
          x: 960, y: 600, count: 50, spread: 880, sizeMin: 1, sizeMax: 2.2,
          speed: 12, direction: -90, fill: '#7A8088', opacity: 0, seed: 28,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.5, value: 0.3, ease: 'quintOut' }] },
          ],
        },
        {
          id: 'tc-ec-halo',
          name: 'Faint halo',
          type: 'ring',
          x: 960, y: 520, radius: 430, strokeWidth: 1, stroke: '#7A8088',
          fill: 'none', opacity: 0.2, sweep: 0, startAngle: -90,
          animations: [
            { property: 'sweep', keyframes: [{ t: 0.2, value: 0 }, { t: 2.1, value: 360, ease: 'expoInOut' }] },
          ],
          behaviors: [{ kind: 'spin', speed: 3 }],
        },
        {
          id: 'tc-ec-word',
          name: 'Sign-off word',
          type: 'text',
          x: 960, y: 462, text: 'Until next time', font: 'sans', fontSize: 100, weight: 600,
          align: 'center', fill: '#F2F2F2', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 0.5, value: 0 }, { t: 1.4, value: 1, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 0.5, value: 496 }, { t: 1.4, value: 462, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'drift', ampX: 0, ampY: 2.5, speed: 0.2, phase: 0.5 }],
        },
        {
          id: 'tc-ec-dots',
          name: 'Sand dot row',
          type: 'circle',
          x: 816, y: 580, radius: 4.5, fill: '#D9B98A', scale: 0,
          repeat: { count: 9, offsetX: 36, delay: 0.07 },
          animations: [
            { property: 'scale', keyframes: [{ t: 1.55, value: 0 }, { t: 2.1, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.16, speed: 1.2, phase: 0 }],
        },
        {
          id: 'tc-ec-caption',
          name: 'Caption',
          type: 'text',
          x: 960, y: 668, text: 'new work every week', font: 'mono', fontSize: 24, weight: 400,
          letterSpacing: 4, align: 'center', fill: '#7A8088', opacity: 0,
          animations: [
            { property: 'opacity', keyframes: [{ t: 2.45, value: 0 }, { t: 3.05, value: 0.95, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 2.45, value: 680 }, { t: 3.05, value: 668, ease: 'quintOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.05, speed: 0.55, phase: 2.7 }],
        },
      ],
    },
  },
];
