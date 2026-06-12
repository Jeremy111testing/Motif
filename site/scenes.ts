import type { Scene } from '../src/engine/types';

/**
 * Scenes composed for the website. Every visual on the page is rendered live
 * by the same engine that powers the studio. The page accent is coral
 * (#D97757) and these scenes keep to it so the site holds one accent.
 */

const ink = '#1F1E1D';
const paper = '#F0EEE6';
const coral = '#D97757';
const offwhite = '#EDEAE3';
const dim = '#34343B';
const faint = '#232329';
const gray = '#8A8A92';

export const heroScene: Scene = {
  name: 'hero',
  width: 1600,
  height: 900,
  duration: 14,
  fps: 60,
  background: '#08080A',
  bgGradient: { type: 'radial', from: '#15151B', to: '#08080A' },
  seed: 41,
  entities: [
    {
      id: 'field',
      type: 'dotgrid',
      x: 980,
      y: 450,
      rows: 9,
      cols: 16,
      spacing: 118,
      dotRadius: 2,
      fill: faint,
      rippleAmp: 0.85,
      rippleSpeed: 0.4,
      opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.6, value: 0.9, ease: 'quintOut' }] }],
    },
    {
      id: 'halo-outer',
      type: 'ring',
      x: 1130,
      y: 430,
      radius: 296,
      strokeWidth: 2,
      stroke: offwhite,
      sweep: 0,
      startAngle: -90,
      opacity: 0.92,
      animations: [{ property: 'sweep', keyframes: [{ t: 0.4, value: 0 }, { t: 2.6, value: 360, ease: 'expoInOut' }] }],
      behaviors: [{ kind: 'spin', speed: 5 }],
    },
    {
      id: 'halo-inner',
      type: 'ring',
      x: 1130,
      y: 430,
      radius: 186,
      strokeWidth: 1.5,
      stroke: dim,
      sweep: 0,
      startAngle: 90,
      animations: [{ property: 'sweep', keyframes: [{ t: 1.0, value: 0 }, { t: 3.2, value: 360, ease: 'expoInOut' }] }],
      behaviors: [{ kind: 'spin', speed: -7 }],
    },
    {
      id: 'core',
      type: 'circle',
      x: 1130,
      y: 430,
      radius: 23,
      fill: offwhite,
      scale: 0,
      animations: [{ property: 'scale', keyframes: [{ t: 1.5, value: 0 }, { t: 2.2, value: 1, ease: 'backOut' }] }],
      behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.07, speed: 1.6 }],
    },
    {
      id: 'runner',
      type: 'circle',
      x: 1130,
      y: 430,
      radius: 7,
      fill: coral,
      glow: 13,
      opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 2.2, value: 0 }, { t: 2.8, value: 1, ease: 'quintOut' }] }],
      behaviors: [{ kind: 'orbit', radius: 296, speed: 0.5, phase: -1.5708 }],
    },
    {
      id: 'sat-1',
      type: 'circle',
      x: 1430,
      y: 240,
      radius: 11,
      fill: coral,
      scale: 0,
      animations: [{ property: 'scale', keyframes: [{ t: 2.6, value: 0 }, { t: 3.2, value: 1, ease: 'backOut' }] }],
      behaviors: [{ kind: 'drift', ampX: 12, ampY: 16, speed: 0.4, phase: 1.1 }],
    },
    {
      id: 'sat-2',
      type: 'circle',
      x: 880,
      y: 700,
      radius: 6,
      fill: gray,
      scale: 0,
      animations: [{ property: 'scale', keyframes: [{ t: 2.9, value: 0 }, { t: 3.5, value: 1, ease: 'backOut' }] }],
      behaviors: [{ kind: 'drift', ampX: 14, ampY: 10, speed: 0.5, phase: 3.8 }],
    },
    {
      id: 'lift',
      type: 'particles',
      x: 1100,
      y: 450,
      count: 60,
      spread: 760,
      sizeMin: 1,
      sizeMax: 2.4,
      speed: 9,
      direction: -90,
      fill: gray,
      opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 0.6, value: 0 }, { t: 2.4, value: 0.5, ease: 'quintOut' }] }],
    },
  ],
};

/** The teaching scene. The page prints this exact object as JSON. */
export const writeScene: Scene = {
  name: 'pulse',
  width: 840,
  height: 520,
  duration: 6,
  fps: 60,
  background: '#101014',
  entities: [
    {
      id: 'dot',
      type: 'circle',
      x: 420,
      y: 260,
      radius: 72,
      fill: '#D97757',
      scale: 0,
      animations: [
        {
          property: 'scale',
          keyframes: [
            { t: 0.2, value: 0 },
            { t: 1.4, value: 1, ease: 'quintInOut' },
          ],
        },
      ],
      behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.05, speed: 1.4 }],
    },
    {
      id: 'halo',
      type: 'ring',
      x: 420,
      y: 260,
      radius: 152,
      strokeWidth: 2,
      stroke: '#EDEAE3',
      sweep: 0,
      startAngle: -90,
      animations: [
        {
          property: 'sweep',
          keyframes: [
            { t: 0.6, value: 0 },
            { t: 2.4, value: 360, ease: 'expoInOut' },
          ],
        },
      ],
      behaviors: [{ kind: 'spin', speed: 9 }],
    },
    {
      id: 'moon',
      type: 'circle',
      x: 420,
      y: 260,
      radius: 9,
      fill: '#EDEAE3',
      opacity: 0,
      animations: [
        {
          property: 'opacity',
          keyframes: [
            { t: 2.2, value: 0 },
            { t: 2.8, value: 1, ease: 'quintOut' },
          ],
        },
      ],
      behaviors: [{ kind: 'orbit', radius: 152, speed: 0.9, phase: -1.5708 }],
    },
  ],
};

export interface PromptDemo {
  prompt: string;
  scene: Scene;
}

export const promptDemos: PromptDemo[] = [
  {
    prompt: 'A coral form breathing on warm paper, an ink ring drawing around it',
    scene: {
      name: 'warm-demo',
      width: 1280,
      height: 720,
      duration: 8,
      fps: 60,
      background: paper,
      seed: 9,
      entities: [
        {
          id: 'ring',
          type: 'ring',
          x: 640, y: 360, radius: 252, strokeWidth: 2, stroke: ink, opacity: 0.45, sweep: 0, startAngle: -90,
          animations: [{ property: 'sweep', keyframes: [{ t: 0.5, value: 0 }, { t: 2.3, value: 360, ease: 'expoInOut' }] }],
          behaviors: [{ kind: 'spin', speed: 4 }],
        },
        {
          id: 'form',
          type: 'blob',
          x: 640, y: 360, radius: 168, fill: coral, wobble: 0.08, detail: 9, speed: 0.55, scale: 0,
          animations: [{ property: 'scale', keyframes: [{ t: 0.15, value: 0 }, { t: 1.5, value: 1, ease: 'quintInOut' }] }],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.04, speed: 1.5 }],
        },
        {
          id: 'sat-a',
          type: 'circle',
          x: 950, y: 210, radius: 19, fill: '#7A8B6F', scale: 0,
          animations: [{ property: 'scale', keyframes: [{ t: 1.2, value: 0 }, { t: 1.8, value: 1, ease: 'backOut' }] }],
          behaviors: [{ kind: 'drift', ampX: 9, ampY: 12, speed: 0.5, phase: 1.0 }],
        },
        {
          id: 'sat-b',
          type: 'circle',
          x: 350, y: 500, radius: 10, fill: ink, scale: 0,
          animations: [{ property: 'scale', keyframes: [{ t: 1.4, value: 0 }, { t: 2.0, value: 1, ease: 'backOut' }] }],
          behaviors: [{ kind: 'drift', ampX: 8, ampY: 10, speed: 0.45, phase: 3.2 }],
        },
      ],
    },
  },
  {
    prompt: 'A tight technical reveal: dot grid ripple, arc sweep, one bright node',
    scene: {
      name: 'tech-demo',
      width: 1280,
      height: 720,
      duration: 8,
      fps: 60,
      background: '#0A0A0D',
      bgGradient: { type: 'radial', from: '#15151A', to: '#0A0A0D' },
      seed: 23,
      entities: [
        {
          id: 'grid',
          type: 'dotgrid',
          x: 640, y: 360, rows: 7, cols: 12, spacing: 100, dotRadius: 2, fill: faint, rippleAmp: 0.9, rippleSpeed: 0.5, opacity: 0,
          animations: [{ property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.2, value: 0.95, ease: 'quintOut' }] }],
        },
        {
          id: 'arc',
          type: 'ring',
          x: 640, y: 360, radius: 188, strokeWidth: 2.5, stroke: offwhite, sweep: 0, startAngle: -90,
          animations: [{ property: 'sweep', keyframes: [{ t: 0.4, value: 0 }, { t: 2.0, value: 360, ease: 'expoInOut' }] }],
          behaviors: [{ kind: 'spin', speed: 6 }],
        },
        {
          id: 'core',
          type: 'circle',
          x: 640, y: 360, radius: 26, fill: offwhite, scale: 0,
          animations: [{ property: 'scale', keyframes: [{ t: 1.1, value: 0 }, { t: 1.8, value: 1, ease: 'backOut' }] }],
          behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.06, speed: 1.8 }],
        },
        {
          id: 'node',
          type: 'circle',
          x: 640, y: 360, radius: 7, fill: coral, glow: 13, opacity: 0,
          animations: [{ property: 'opacity', keyframes: [{ t: 1.8, value: 0 }, { t: 2.4, value: 1, ease: 'quintOut' }] }],
          behaviors: [{ kind: 'orbit', radius: 188, speed: 0.85, phase: -1.5708 }],
        },
      ],
    },
  },
  {
    prompt: 'Particles drifting upward through a constellation that draws itself',
    scene: {
      name: 'constellation-demo',
      width: 1280,
      height: 720,
      duration: 9,
      fps: 60,
      background: '#0A0A0D',
      bgGradient: { type: 'radial', from: '#121218', to: '#0A0A0D' },
      seed: 51,
      entities: [
        {
          id: 'dust',
          type: 'particles',
          x: 640, y: 360, count: 70, spread: 600, sizeMin: 1, sizeMax: 2.4, speed: 8, direction: -90, fill: gray, opacity: 0,
          animations: [{ property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.4, value: 0.6, ease: 'quintOut' }] }],
        },
        {
          id: 'path',
          type: 'polyline',
          x: 640, y: 360,
          points: [350, 470, 500, 270, 680, 350, 810, 210, 960, 330, 860, 480],
          stroke: offwhite, strokeWidth: 1.8, opacity: 0.85, progress: 0,
          animations: [{ property: 'progress', keyframes: [{ t: 0.4, value: 0 }, { t: 2.4, value: 1, ease: 'expoInOut' }] }],
        },
        ...[
          [350, 470, 0.4],
          [500, 270, 0.75],
          [680, 350, 1.1],
          [810, 210, 1.45],
          [960, 330, 1.8],
          [860, 480, 2.15],
        ].map(([px, py, d], i) => ({
          id: `star-${i}`,
          type: 'circle' as const,
          x: px, y: py,
          radius: i === 3 ? 7 : 4.5,
          fill: i === 3 ? coral : offwhite,
          glow: i === 3 ? 15 : 7,
          scale: 0,
          animations: [{ property: 'scale', keyframes: [{ t: d, value: 0 }, { t: d + 0.45, value: 1, ease: 'backOut' as const }] }],
          behaviors: [{ kind: 'pulse' as const, property: 'scale' as const, amount: 0.16, speed: 1.3, phase: i * 1.4 }],
        })),
      ],
    },
  },
];

export const warmStyleScene: Scene = {
  name: 'warm-style',
  width: 880,
  height: 1000,
  duration: 10,
  fps: 60,
  background: paper,
  seed: 14,
  entities: [
    ...([
      ['c1', 410, 420, 250, coral, 0.1, 0],
      ['c2', 560, 470, 210, '#7A8B6F', 0.5, 2.1],
      ['c3', 450, 640, 195, '#7C8EA0', 0.9, 4.2],
      ['c4', 530, 330, 140, '#D9B98A', 1.3, 1.2],
    ] as [string, number, number, number, string, number, number][]).map(([id, x, y, r, fill, d, phase]) => ({
      id,
      type: 'circle' as const,
      x, y,
      radius: r,
      fill,
      opacity: 0.62,
      blend: 'multiply' as const,
      scale: 0,
      animations: [{ property: 'scale', keyframes: [{ t: d, value: 0 }, { t: d + 1.3, value: 1, ease: 'quintInOut' as const }] }],
      behaviors: [{ kind: 'orbit' as const, radius: 22, speed: 0.32, phase }],
    })),
    {
      id: 'fleck',
      type: 'circle',
      x: 660, y: 760, radius: 8, fill: ink, scale: 0,
      animations: [{ property: 'scale', keyframes: [{ t: 1.9, value: 0 }, { t: 2.4, value: 1, ease: 'backOut' }] }],
      behaviors: [{ kind: 'drift', ampX: 10, ampY: 12, speed: 0.5, phase: 0.7 }],
    },
  ],
};

export const techStyleScene: Scene = {
  name: 'tech-style',
  width: 880,
  height: 1000,
  duration: 10,
  fps: 60,
  background: '#0A0A0D',
  bgGradient: { type: 'radial', from: '#14141A', to: '#0A0A0D' },
  seed: 27,
  entities: [
    {
      id: 'grid',
      type: 'dotgrid',
      x: 440, y: 500, rows: 10, cols: 8, spacing: 104, dotRadius: 1.8, fill: faint, rippleAmp: 0.85, rippleSpeed: 0.45, opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 0, value: 0 }, { t: 1.4, value: 0.95, ease: 'quintOut' }] }],
    },
    {
      id: 'arc',
      type: 'ring',
      x: 440, y: 460, radius: 218, strokeWidth: 2, stroke: offwhite, sweep: 0, startAngle: -90,
      animations: [{ property: 'sweep', keyframes: [{ t: 0.4, value: 0 }, { t: 2.2, value: 360, ease: 'expoInOut' }] }],
      behaviors: [{ kind: 'spin', speed: 5 }],
    },
    {
      id: 'wave',
      type: 'wave',
      x: 440, y: 790, width: 620, amplitude: 22, frequency: 2.4, speed: 0.6, stroke: dim, strokeWidth: 2, opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 1.4, value: 0 }, { t: 2.4, value: 0.8, ease: 'quintOut' }] }],
    },
    {
      id: 'node',
      type: 'circle',
      x: 440, y: 460, radius: 6.5, fill: coral, glow: 12, opacity: 0,
      animations: [{ property: 'opacity', keyframes: [{ t: 1.9, value: 0 }, { t: 2.5, value: 1, ease: 'quintOut' }] }],
      behaviors: [{ kind: 'orbit', radius: 218, speed: 0.7, phase: -1.5708 }],
    },
    {
      id: 'core',
      type: 'circle',
      x: 440, y: 460, radius: 19, fill: offwhite, scale: 0,
      animations: [{ property: 'scale', keyframes: [{ t: 1.2, value: 0 }, { t: 1.9, value: 1, ease: 'backOut' }] }],
      behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.06, speed: 1.7 }],
    },
  ],
};

export const miniGridScene: Scene = {
  name: 'mini-grid',
  width: 640,
  height: 420,
  duration: 8,
  fps: 60,
  background: '#101014',
  seed: 3,
  entities: [
    {
      id: 'g',
      type: 'dotgrid',
      x: 320, y: 210, rows: 6, cols: 9, spacing: 62, dotRadius: 2.4, fill: '#3A3A42', rippleAmp: 1.1, rippleSpeed: 0.5,
    },
    {
      id: 'n',
      type: 'circle',
      x: 320, y: 210, radius: 5, fill: coral, glow: 10,
      behaviors: [{ kind: 'orbit', radius: 120, speed: 0.6, phase: 0.6 }],
    },
  ],
};

export const miniBlobScene: Scene = {
  name: 'mini-blob',
  width: 640,
  height: 420,
  duration: 8,
  fps: 60,
  background: '#101014',
  seed: 8,
  entities: [
    {
      id: 'b',
      type: 'blob',
      x: 320, y: 210, radius: 120, fill: coral, wobble: 0.12, detail: 9, speed: 0.7,
      behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.05, speed: 1.2 }],
    },
    {
      id: 'ring',
      type: 'ring',
      x: 320, y: 210, radius: 168, strokeWidth: 1.5, stroke: dim, sweep: 360,
      behaviors: [{ kind: 'spin', speed: 10 }],
    },
  ],
};

/** Social card. Rendered to PNG at build time by the asset script. */
export const ogScene: Scene = {
  name: 'og',
  width: 1200,
  height: 630,
  duration: 4,
  fps: 60,
  background: '#0A0A0D',
  bgGradient: { type: 'radial', from: '#16161C', to: '#0A0A0D' },
  grain: 0.05,
  seed: 77,
  entities: [
    {
      id: 'grid',
      type: 'dotgrid',
      x: 600, y: 315, rows: 6, cols: 11, spacing: 110, dotRadius: 2, fill: faint, rippleAmp: 0.7, rippleSpeed: 0.5, opacity: 0.9,
    },
    { id: 'arc', type: 'ring', x: 880, y: 315, radius: 200, strokeWidth: 2, stroke: offwhite, sweep: 360, startAngle: -90 },
    { id: 'arc2', type: 'ring', x: 880, y: 315, radius: 128, strokeWidth: 1.5, stroke: dim, sweep: 360 },
    {
      id: 'form',
      type: 'blob',
      x: 880, y: 315, radius: 86, fill: coral, wobble: 0.09, detail: 9, speed: 0.6,
    },
    { id: 'node', type: 'circle', x: 880, y: 115, radius: 7, fill: coral, glow: 14 },
    {
      id: 'word',
      type: 'text',
      x: 150, y: 285, text: 'Motif', font: 'sans', fontSize: 124, weight: 700, align: 'left', fill: offwhite, letterSpacing: -2,
    },
    {
      id: 'tag',
      type: 'text',
      x: 154, y: 392, text: 'Animation you can write', font: 'mono', fontSize: 30, weight: 400, align: 'left', fill: gray, letterSpacing: 2,
    },
  ],
};
