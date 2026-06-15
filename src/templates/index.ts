import type { Scene } from '../engine/types';
import { pointfieldScene, auroraScene, presenceScene, glassworkScene, blueprintScene } from './styles';
import { POINTS_BLUEPRINT_TEMPLATES } from './categories/points-blueprint';
import { AURORA_GLASS_TEMPLATES } from './categories/aurora-glass';
import { PRESENCE_TECH_TEMPLATES } from './categories/presence-tech';
import { WARM_LOGO_TEMPLATES } from './categories/warm-logo';
import { TITLE_CARD_TEMPLATES } from './categories/title-cards';
import { GEOMETRY_TEMPLATES } from './categories/geometry';
import { PASTEL_POP_TEMPLATES } from './categories/pastel-pop';
import { BOTANICAL_TEMPLATES } from './categories/botanical';
import { CITRUS_TEMPLATES } from './categories/citrus';
import { FROST_TEMPLATES } from './categories/frost';
import { DUSK_TEMPLATES } from './categories/dusk';
import { SUNRISE_TEMPLATES } from './categories/sunrise';
import { STUDIO_GRAY_TEMPLATES } from './categories/studio-gray';
import { INK_PAPER_TEMPLATES } from './categories/ink-paper';
import { TERRAZZO_TEMPLATES } from './categories/terrazzo';
import { NEON_NOIR_TEMPLATES } from './categories/neon-noir';

/**
 * Built-in templates. Two house styles:
 *  - "warm"  (Anthropic-ish): paper #F0EEE6, ink #1F1E1D, coral #D97757, sage, terracotta. Serif accents, soft easing.
 *  - "tech"  (OpenAI-ish): near-black, off-white, restrained electric blue #4D9FFF, mono type, expo easing.
 */

export interface Template {
  id: string;
  label: string;
  vibe: 'warm' | 'tech' | 'aurora' | 'glass' | 'mono';
  /** gallery category, e.g. 'Logo reveals', 'Point systems', 'Aurora' */
  category: string;
  tagline: string;
  scene: Scene;
}

const warm = {
  paper: '#F0EEE6',
  ink: '#1F1E1D',
  coral: '#D97757',
  terracotta: '#C15F3C',
  sage: '#7A8B6F',
  slate: '#7C8EA0',
  sand: '#D9B98A',
  muted: '#8A8578',
};

const tech = {
  void0: '#060607',
  void1: '#131318',
  white: '#F2F2F2',
  gray: '#6E6E73',
  dim: '#2E2E33',
  electric: '#4D9FFF',
};

const emergence: Scene = {
  name: 'Emergence',
  width: 1920,
  height: 1080,
  duration: 6,
  fps: 60,
  background: warm.paper,
  grain: 0.05,
  seed: 7,
  entities: [
    {
      id: 'halo',
      name: 'Ink halo',
      type: 'ring',
      x: 960,
      y: 460,
      radius: 330,
      strokeWidth: 2,
      stroke: warm.ink,
      opacity: 0.4,
      sweep: 0,
      startAngle: -90,
      animations: [
        { property: 'sweep', keyframes: [{ t: 0.6, value: 0 }, { t: 2.4, value: 360, ease: 'expoInOut' }] },
      ],
      behaviors: [{ kind: 'spin', speed: 4 }],
    },
    {
      id: 'core',
      name: 'Coral form',
      type: 'blob',
      x: 960,
      y: 460,
      radius: 215,
      fill: warm.coral,
      wobble: 0.07,
      detail: 9,
      speed: 0.55,
      scale: 0,
      animations: [
        { property: 'scale', keyframes: [{ t: 0.15, value: 0 }, { t: 1.5, value: 1, ease: 'quintInOut' }] },
      ],
      behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.035, speed: 1.6 }],
    },
    {
      id: 'moon-1',
      name: 'Sage dot',
      type: 'circle',
      x: 1352,
      y: 286,
      radius: 26,
      fill: warm.sage,
      scale: 0,
      animations: [{ property: 'scale', keyframes: [{ t: 1.1, value: 0 }, { t: 1.7, value: 1, ease: 'backOut' }] }],
      behaviors: [{ kind: 'drift', ampX: 10, ampY: 14, speed: 0.5, phase: 1.2 }],
    },
    {
      id: 'moon-2',
      name: 'Ink dot',
      type: 'circle',
      x: 564,
      y: 700,
      radius: 13,
      fill: warm.ink,
      scale: 0,
      animations: [{ property: 'scale', keyframes: [{ t: 1.3, value: 0 }, { t: 1.9, value: 1, ease: 'backOut' }] }],
      behaviors: [{ kind: 'drift', ampX: 9, ampY: 12, speed: 0.42, phase: 4.1 }],
    },
    {
      id: 'moon-3',
      name: 'Terracotta dot',
      type: 'circle',
      x: 1268,
      y: 742,
      radius: 18,
      fill: warm.terracotta,
      scale: 0,
      animations: [{ property: 'scale', keyframes: [{ t: 1.5, value: 0 }, { t: 2.1, value: 1, ease: 'backOut' }] }],
      behaviors: [{ kind: 'drift', ampX: 12, ampY: 9, speed: 0.46, phase: 2.3 }],
    },
    {
      id: 'title',
      name: 'Title',
      type: 'text',
      x: 960,
      y: 860,
      text: 'Emergence',
      font: 'serif',
      fontSize: 92,
      weight: 400,
      fill: warm.ink,
      opacity: 0,
      animations: [
        { property: 'opacity', keyframes: [{ t: 1.9, value: 0 }, { t: 2.7, value: 1, ease: 'quintOut' }] },
        { property: 'y', keyframes: [{ t: 1.9, value: 892 }, { t: 2.7, value: 860, ease: 'quintOut' }] },
      ],
    },
  ],
};

const signal: Scene = {
  name: 'Signal',
  width: 1920,
  height: 1080,
  duration: 6,
  fps: 60,
  background: tech.void0,
  bgGradient: { type: 'radial', from: tech.void1, to: tech.void0 },
  grain: 0.04,
  seed: 11,
  entities: [
    {
      id: 'grid',
      name: 'Dot field',
      type: 'dotgrid',
      x: 960,
      y: 540,
      rows: 9,
      cols: 16,
      spacing: 104,
      dotRadius: 2.2,
      fill: tech.dim,
      rippleAmp: 0.9,
      rippleSpeed: 0.55,
      opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.2, value: 0.9, ease: 'quintOut' }] }],
    },
    {
      id: 'ring',
      name: 'Reveal ring',
      type: 'ring',
      x: 700,
      y: 540,
      radius: 185,
      strokeWidth: 3,
      stroke: tech.white,
      sweep: 0,
      startAngle: -90,
      glow: 10,
      animations: [{ property: 'sweep', keyframes: [{ t: 0.35, value: 0 }, { t: 1.8, value: 360, ease: 'expoInOut' }] }],
    },
    {
      id: 'orbiter',
      name: 'Orbiting node',
      type: 'circle',
      x: 700,
      y: 540,
      radius: 9,
      fill: tech.electric,
      glow: 16,
      opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 1.6, value: 0 }, { t: 2.1, value: 1, ease: 'quintOut' }] }],
      behaviors: [{ kind: 'orbit', radius: 185, speed: 1.1, phase: -1.5708 }],
    },
    {
      id: 'core-dot',
      name: 'Core',
      type: 'circle',
      x: 700,
      y: 540,
      radius: 36,
      fill: tech.white,
      scale: 0,
      animations: [{ property: 'scale', keyframes: [{ t: 1.0, value: 0 }, { t: 1.7, value: 1, ease: 'backOut' }] }],
      behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.06, speed: 2 }],
    },
    {
      id: 'headline',
      name: 'Headline',
      type: 'text',
      x: 1080,
      y: 512,
      text: 'SIGNAL',
      font: 'mono',
      fontSize: 76,
      weight: 600,
      letterSpacing: 18,
      align: 'left',
      fill: tech.white,
      opacity: 0,
      animations: [
        { property: 'opacity', keyframes: [{ t: 1.7, value: 0 }, { t: 2.3, value: 1, ease: 'quintOut' }] },
        { property: 'x', keyframes: [{ t: 1.7, value: 1110 }, { t: 2.3, value: 1080, ease: 'quintOut' }] },
      ],
    },
    {
      id: 'rule',
      name: 'Accent rule',
      type: 'line',
      x: 1084,
      y: 576,
      x2: 1424,
      y2: 576,
      stroke: tech.electric,
      strokeWidth: 2,
      progress: 0,
      animations: [{ property: 'progress', keyframes: [{ t: 2.0, value: 0 }, { t: 2.7, value: 1, ease: 'expoOut' }] }],
    },
    {
      id: 'sub',
      name: 'Subtext',
      type: 'text',
      x: 1084,
      y: 632,
      text: 'intro sequence / 001',
      font: 'mono',
      fontSize: 26,
      weight: 400,
      letterSpacing: 4,
      align: 'left',
      fill: tech.gray,
      opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 2.3, value: 0 }, { t: 2.9, value: 1, ease: 'quintOut' }] }],
    },
  ],
};

const bloomCircle = (
  id: string,
  x: number,
  y: number,
  radius: number,
  fill: string,
  delay: number,
  phase: number
) => ({
  id,
  name: id,
  type: 'circle' as const,
  x,
  y,
  radius,
  fill,
  opacity: 0.62,
  blend: 'multiply' as const,
  scale: 0,
  animations: [
    { property: 'scale', keyframes: [{ t: delay, value: 0 }, { t: delay + 1.3, value: 1, ease: 'quintInOut' as const }] },
  ],
  behaviors: [{ kind: 'orbit' as const, radius: 26, speed: 0.35, phase }],
});

const bloom: Scene = {
  name: 'Bloom',
  width: 1920,
  height: 1080,
  duration: 8,
  fps: 60,
  background: warm.paper,
  grain: 0.05,
  seed: 21,
  entities: [
    bloomCircle('bloom-coral', 830, 470, 285, warm.coral, 0.1, 0),
    bloomCircle('bloom-sage', 1110, 480, 250, warm.sage, 0.45, 2.1),
    bloomCircle('bloom-slate', 950, 690, 235, warm.slate, 0.8, 4.2),
    bloomCircle('bloom-sand', 1020, 380, 170, warm.sand, 1.15, 1.1),
    bloomCircle('bloom-terra', 790, 660, 150, warm.terracotta, 1.5, 3.3),
    {
      id: 'seed-1',
      name: 'Ink fleck 1',
      type: 'circle',
      x: 1330, y: 300, radius: 9, fill: warm.ink, scale: 0,
      animations: [{ property: 'scale', keyframes: [{ t: 2.0, value: 0 }, { t: 2.5, value: 1, ease: 'backOut' }] }],
      behaviors: [{ kind: 'drift', ampX: 12, ampY: 10, speed: 0.5, phase: 0.4 }],
    },
    {
      id: 'seed-2',
      name: 'Ink fleck 2',
      type: 'circle',
      x: 580, y: 360, radius: 6, fill: warm.ink, scale: 0,
      animations: [{ property: 'scale', keyframes: [{ t: 2.2, value: 0 }, { t: 2.7, value: 1, ease: 'backOut' }] }],
      behaviors: [{ kind: 'drift', ampX: 10, ampY: 13, speed: 0.44, phase: 2.8 }],
    },
    {
      id: 'seed-3',
      name: 'Ink fleck 3',
      type: 'circle',
      x: 1240, y: 830, radius: 7, fill: warm.ink, scale: 0,
      animations: [{ property: 'scale', keyframes: [{ t: 2.4, value: 0 }, { t: 2.9, value: 1, ease: 'backOut' }] }],
      behaviors: [{ kind: 'drift', ampX: 11, ampY: 9, speed: 0.52, phase: 5.0 }],
    },
  ],
};

const constellation: Scene = {
  name: 'Constellation',
  width: 1920,
  height: 1080,
  duration: 8,
  fps: 60,
  background: tech.void0,
  bgGradient: { type: 'radial', from: '#101016', to: tech.void0 },
  grain: 0.04,
  seed: 33,
  entities: [
    {
      id: 'dust',
      name: 'Star dust',
      type: 'particles',
      x: 960,
      y: 540,
      count: 90,
      spread: 880,
      sizeMin: 1,
      sizeMax: 2.6,
      speed: 7,
      direction: -90,
      fill: '#8A8A92',
      opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.5, value: 0.65, ease: 'quintOut' }] }],
    },
    {
      id: 'lines',
      name: 'Constellation path',
      type: 'polyline',
      x: 960,
      y: 540,
      points: [620, 660, 800, 420, 1020, 520, 1180, 330, 1370, 480, 1240, 690, 980, 740],
      stroke: tech.white,
      strokeWidth: 2,
      opacity: 0.85,
      progress: 0,
      animations: [{ property: 'progress', keyframes: [{ t: 0.5, value: 0 }, { t: 2.6, value: 1, ease: 'expoInOut' }] }],
    },
    ...[
      [620, 660, 0.5],
      [800, 420, 0.85],
      [1020, 520, 1.2],
      [1180, 330, 1.55],
      [1370, 480, 1.9],
      [1240, 690, 2.25],
      [980, 740, 2.6],
    ].map(([px, py, d], i) => ({
      id: `node-${i}`,
      name: `Node ${i + 1}`,
      type: 'circle' as const,
      x: px,
      y: py,
      radius: i === 3 ? 8 : 5,
      fill: i === 3 ? tech.electric : tech.white,
      glow: i === 3 ? 18 : 8,
      scale: 0,
      animations: [
        { property: 'scale', keyframes: [{ t: d, value: 0 }, { t: d + 0.45, value: 1, ease: 'backOut' as const }] },
      ],
      behaviors: [{ kind: 'pulse' as const, property: 'scale' as const, amount: 0.18, speed: 1.4, phase: i * 1.3 }],
    })),
    {
      id: 'tag',
      name: 'Caption',
      type: 'text',
      x: 180,
      y: 960,
      text: 'constellation — 002',
      font: 'mono',
      fontSize: 24,
      weight: 400,
      letterSpacing: 4,
      align: 'left',
      fill: tech.gray,
      opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 2.8, value: 0 }, { t: 3.4, value: 1, ease: 'quintOut' }] }],
    },
  ],
};

const currents: Scene = {
  name: 'Currents',
  width: 1920,
  height: 1080,
  duration: 8,
  fps: 60,
  background: warm.paper,
  grain: 0.05,
  seed: 5,
  entities: [
    {
      id: 'wave-back',
      name: 'Slate current',
      type: 'wave',
      x: 960, y: 560, width: 1560, amplitude: 64, frequency: 1.6, speed: 0.4,
      stroke: warm.slate, strokeWidth: 3, opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 0.2, value: 0 }, { t: 1.4, value: 0.55, ease: 'quintOut' }] }],
    },
    {
      id: 'wave-mid',
      name: 'Sage current',
      type: 'wave',
      x: 960, y: 540, width: 1560, amplitude: 44, frequency: 2.2, speed: 0.62,
      stroke: warm.sage, strokeWidth: 3, opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 0.6, value: 0 }, { t: 1.8, value: 0.7, ease: 'quintOut' }] }],
    },
    {
      id: 'wave-front',
      name: 'Coral current',
      type: 'wave',
      x: 960, y: 524, width: 1560, amplitude: 26, frequency: 3.1, speed: 0.9,
      stroke: warm.coral, strokeWidth: 4, opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 1.0, value: 0 }, { t: 2.2, value: 0.95, ease: 'quintOut' }] }],
    },
    {
      id: 'buoy',
      name: 'Coral buoy',
      type: 'circle',
      x: 1430, y: 470, radius: 17, fill: warm.coral, scale: 0,
      animations: [{ property: 'scale', keyframes: [{ t: 2.0, value: 0 }, { t: 2.6, value: 1, ease: 'backOut' }] }],
      behaviors: [{ kind: 'drift', ampX: 8, ampY: 18, speed: 0.6, phase: 1.0 }],
    },
    {
      id: 'pebble',
      name: 'Ink pebble',
      type: 'circle',
      x: 530, y: 640, radius: 9, fill: warm.ink, scale: 0,
      animations: [{ property: 'scale', keyframes: [{ t: 2.3, value: 0 }, { t: 2.9, value: 1, ease: 'backOut' }] }],
      behaviors: [{ kind: 'drift', ampX: 7, ampY: 14, speed: 0.5, phase: 3.9 }],
    },
    {
      id: 'caption',
      name: 'Caption',
      type: 'text',
      x: 960, y: 830, text: 'currents', font: 'serif', fontSize: 64, weight: 400,
      fill: warm.ink, opacity: 0, letterSpacing: 2,
      animations: [
        { property: 'opacity', keyframes: [{ t: 2.6, value: 0 }, { t: 3.4, value: 1, ease: 'quintOut' }] },
        { property: 'y', keyframes: [{ t: 2.6, value: 856 }, { t: 3.4, value: 830, ease: 'quintOut' }] },
      ],
    },
  ],
};

const outro: Scene = {
  name: 'Outro Card',
  width: 1920,
  height: 1080,
  duration: 6,
  fps: 60,
  background: tech.void0,
  bgGradient: { type: 'radial', from: '#111116', to: tech.void0 },
  grain: 0.04,
  seed: 17,
  entities: [
    {
      id: 'lift',
      name: 'Rising motes',
      type: 'particles',
      x: 960, y: 540, count: 50, spread: 860, sizeMin: 1, sizeMax: 2.2,
      speed: 16, direction: -90, fill: '#7A7A82', opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.6, value: 0.5, ease: 'quintOut' }] }],
    },
    {
      id: 'halo',
      name: 'Halo ring',
      type: 'ring',
      x: 960, y: 520, radius: 300, strokeWidth: 1.5, stroke: tech.gray,
      sweep: 0, startAngle: -90, opacity: 0.5,
      animations: [{ property: 'sweep', keyframes: [{ t: 0.3, value: 0 }, { t: 2.2, value: 360, ease: 'expoInOut' }] }],
      behaviors: [{ kind: 'spin', speed: 6 }],
    },
    {
      id: 'spark',
      name: 'Halo spark',
      type: 'circle',
      x: 960, y: 520, radius: 6, fill: tech.electric, glow: 14, opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 2.0, value: 0 }, { t: 2.5, value: 1, ease: 'quintOut' }] }],
      behaviors: [{ kind: 'orbit', radius: 300, speed: 0.6, phase: -1.5708 }],
    },
    {
      id: 'thanks',
      name: 'Headline',
      type: 'text',
      x: 960, y: 496, text: 'Thanks for watching', font: 'sans', fontSize: 86, weight: 600,
      letterSpacing: 0, fill: tech.white, opacity: 0, scale: 0.94,
      animations: [
        { property: 'opacity', keyframes: [{ t: 0.5, value: 0 }, { t: 1.4, value: 1, ease: 'quintOut' }] },
        { property: 'scale', keyframes: [{ t: 0.5, value: 0.94 }, { t: 1.5, value: 1, ease: 'quintOut' }] },
      ],
    },
    {
      id: 'handle',
      name: 'Handle',
      type: 'text',
      x: 960, y: 590, text: 'subscribe for the next one', font: 'mono', fontSize: 27, weight: 400,
      letterSpacing: 3, fill: tech.gray, opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 1.2, value: 0 }, { t: 2.0, value: 1, ease: 'quintOut' }] }],
    },
  ],
};

/**
 * Flagship: Studio-Dumbar-style systematic choreography (the OpenAI "Refreshed"
 * film vibe): a blossom built from one repeated petal, a staggered dot ring,
 * typographic tracking ease, and a quiet cascade. Engine v3 showcase
 * (repeat, group, custom bezier, precise alignment).
 */
const blossom: Scene = {
  name: 'Blossom',
  width: 1920,
  height: 1080,
  duration: 8,
  fps: 60,
  background: '#F2F1ED',
  grain: 0.04,
  seed: 61,
  entities: [
    {
      id: 'petals',
      name: 'Blossom petals',
      type: 'rect',
      x: 640,
      y: 470,
      w: 176,
      h: 46,
      cornerRadius: 23,
      fill: '#18171A',
      scale: 0,
      repeat: { count: 12, rotate: 30, delay: 0.07 },
      animations: [
        { property: 'scale', keyframes: [{ t: 0.2, value: 0 }, { t: 1.35, value: 1, ease: [0.16, 1, 0.3, 1] }] },
      ],
      behaviors: [{ kind: 'spin', speed: 8 }],
    },
    {
      id: 'dot-ring',
      name: 'Dot ring',
      type: 'group',
      x: 640,
      y: 470,
      repeat: { count: 18, rotate: 20, delay: 0.045 },
      children: [
        {
          id: 'ring-dot',
          type: 'circle',
          x: 0,
          y: -296,
          radius: 7,
          fill: '#18171A',
          scale: 0,
          animations: [
            { property: 'scale', keyframes: [{ t: 1.0, value: 0 }, { t: 1.55, value: 1, ease: 'backOut' }] },
          ],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.1, speed: 1.1 }],
        },
      ],
      behaviors: [{ kind: 'spin', speed: -5 }],
    },
    {
      id: 'headline',
      name: 'Headline',
      type: 'text',
      x: 1120,
      y: 420,
      text: 'Refreshed.',
      font: 'sans',
      fontSize: 118,
      weight: 700,
      letterSpacing: 14,
      align: 'left',
      fill: '#18171A',
      opacity: 0,
      animations: [
        { property: 'opacity', keyframes: [{ t: 1.6, value: 0 }, { t: 2.4, value: 1, ease: 'quintOut' }] },
        { property: 'letterSpacing', keyframes: [{ t: 1.6, value: 14 }, { t: 2.7, value: 0, ease: [0.16, 1, 0.3, 1] }] },
        { property: 'y', keyframes: [{ t: 1.6, value: 446 }, { t: 2.5, value: 420, ease: 'quintOut' }] },
      ],
    },
    {
      id: 'sub',
      name: 'Subline',
      type: 'text',
      x: 1124,
      y: 502,
      text: 'a systematic motion identity',
      font: 'mono',
      fontSize: 26,
      weight: 400,
      letterSpacing: 3,
      align: 'left',
      fill: '#8E8B83',
      opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 2.0, value: 0 }, { t: 2.7, value: 1, ease: 'quintOut' }] }],
    },
    {
      id: 'rule',
      name: 'Rule',
      type: 'line',
      x: 1124,
      y: 564,
      x2: 1544,
      y2: 564,
      stroke: '#18171A',
      strokeWidth: 2.5,
      progress: 0,
      animations: [{ property: 'progress', keyframes: [{ t: 2.2, value: 0 }, { t: 3.0, value: 1, ease: 'expoOut' }] }],
    },
    {
      id: 'rule-dot',
      name: 'Accent dot',
      type: 'circle',
      x: 1544,
      y: 564,
      radius: 9,
      fill: '#3A6FF2',
      scale: 0,
      animations: [{ property: 'scale', keyframes: [{ t: 2.8, value: 0 }, { t: 3.3, value: 1, ease: 'backOut' }] }],
      behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.08, speed: 1.4, phase: 0.6 }],
    },
    {
      id: 'cascade',
      name: 'Cascade',
      type: 'circle',
      x: 252,
      y: 924,
      radius: 5,
      fill: '#8E8B83',
      scale: 0,
      repeat: { count: 10, offsetX: 56, delay: 0.06, opacityStep: 0.94 },
      animations: [{ property: 'scale', keyframes: [{ t: 2.6, value: 0 }, { t: 3.2, value: 1, ease: 'quintInOut' }] }],
      behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.12, speed: 0.9 }],
    },
  ],
};

export const TEMPLATES: Template[] = [
  { id: 'blossom', category: 'Point systems', label: 'Blossom', vibe: 'mono', tagline: 'Systematic kinetic identity — radial repeats, staggered cascades', scene: blossom },
  { id: 'pointfield', category: 'Point systems', label: 'Point Field', vibe: 'tech', tagline: 'OpenAI-style dot system — a living point energizes the field', scene: pointfieldScene },
  { id: 'aurora', category: 'Aurora', label: 'Northlight', vibe: 'aurora', tagline: 'Stripe-style flowing mesh gradient', scene: auroraScene },
  { id: 'presence', category: 'Presence', label: 'Presence', vibe: 'tech', tagline: 'AI voice orb — halo, breath, one quiet word', scene: presenceScene },
  { id: 'glasswork', category: 'Glass', label: 'Glass Launch', vibe: 'glass', tagline: 'Linear-style glass panels with light sweeps', scene: glassworkScene },
  { id: 'blueprint', category: 'Blueprint', label: 'Blueprint', vibe: 'mono', tagline: 'Wireframe minimalism — dashed grid, typewriter, marching lines', scene: blueprintScene },
  { id: 'emergence', category: 'Warm editorial', label: 'Emergence', vibe: 'warm', tagline: 'Warm intro — coral form, ink halo, serif title', scene: emergence },
  { id: 'signal', category: 'Tech minimal', label: 'Signal', vibe: 'tech', tagline: 'Technical intro — dot field, arc reveal, mono type', scene: signal },
  { id: 'bloom', category: 'Warm editorial', label: 'Bloom', vibe: 'warm', tagline: 'Abstract overlap — translucent circles on paper', scene: bloom },
  { id: 'constellation', category: 'Tech minimal', label: 'Constellation', vibe: 'tech', tagline: 'Drawing path, glowing nodes, drifting dust', scene: constellation },
  { id: 'currents', category: 'Warm editorial', label: 'Currents', vibe: 'warm', tagline: 'Layered sine waves in warm tones', scene: currents },
  { id: 'outro', category: 'Tech minimal', label: 'Outro Card', vibe: 'tech', tagline: 'End card — halo ring, rising motes', scene: outro },
  ...POINTS_BLUEPRINT_TEMPLATES,
  ...AURORA_GLASS_TEMPLATES,
  ...PRESENCE_TECH_TEMPLATES,
  ...WARM_LOGO_TEMPLATES,
  ...TITLE_CARD_TEMPLATES,
  ...GEOMETRY_TEMPLATES,
  ...PASTEL_POP_TEMPLATES,
  ...BOTANICAL_TEMPLATES,
  ...CITRUS_TEMPLATES,
  ...FROST_TEMPLATES,
  ...DUSK_TEMPLATES,
  ...SUNRISE_TEMPLATES,
  ...STUDIO_GRAY_TEMPLATES,
  ...INK_PAPER_TEMPLATES,
  ...TERRAZZO_TEMPLATES,
  ...NEON_NOIR_TEMPLATES,
];

/** Gallery ordering: logo reveals lead, then the systematic looks. */
const CATEGORY_ORDER = [
  'Logo reveals',
  'Title cards',
  'Point systems',
  'Geometry',
  'Pastel pop',
  'Botanical',
  'Citrus',
  'Frost',
  'Dusk',
  'Sunrise',
  'Studio gray',
  'Ink and paper',
  'Terrazzo',
  'Neon noir',
  'Aurora',
  'Presence',
  'Glass',
  'Blueprint',
  'Warm editorial',
  'Tech minimal',
];

TEMPLATES.sort((a, b) => {
  const ca = CATEGORY_ORDER.indexOf(a.category);
  const cb = CATEGORY_ORDER.indexOf(b.category);
  if (ca !== cb) return (ca < 0 ? 99 : ca) - (cb < 0 ? 99 : cb);
  return 0;
});

export function cloneScene(s: Scene): Scene {
  return JSON.parse(JSON.stringify(s)) as Scene;
}
