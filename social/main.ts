import { renderScene } from '../src/engine/render';
import type { Scene, Entity } from '../src/engine/types';

/**
 * Social cards for motif.global. The visual is not an illustration of the
 * product, it IS the product: the flagship Blossom build rendered by the
 * engine in the brand palette, frozen mid-assembly so the staggered
 * choreography reads in a still frame.
 */

const coral = '#D97757';
const offwhite = '#EDEAE3';
const dim = '#34343B';
const faint = '#232329';

interface CardConfig {
  w: number;
  h: number;
  /** blossom center + scale in scene space */
  cx: number;
  cy: number;
  s: number;
  /** freeze time */
  t: number;
  grid?: { x: number; y: number; rows: number; cols: number; spacing: number };
}

const CARDS: Record<string, CardConfig> = {
  og: { w: 1200, h: 630, cx: 950, cy: 305, s: 0.82, t: 1.62, grid: { x: 930, y: 310, rows: 7, cols: 9, spacing: 104 } },
  sq: { w: 1080, h: 1080, cx: 780, cy: 380, s: 1.0, t: 1.62, grid: { x: 740, y: 400, rows: 9, cols: 9, spacing: 110 } },
  banner: { w: 1500, h: 500, cx: 1170, cy: 250, s: 0.9, t: 1.62, grid: { x: 1150, y: 250, rows: 5, cols: 9, spacing: 118 } },
  story: { w: 1080, h: 1920, cx: 680, cy: 640, s: 1.28, t: 1.62, grid: { x: 640, y: 660, rows: 11, cols: 9, spacing: 118 } },
  // profile picture: mark only, centered, sized for a circular crop
  pfp: { w: 1024, h: 1024, cx: 512, cy: 512, s: 1.38, t: 1.7 },
  // X/Twitter pfp: halo ring lands just inside the inscribed crop circle (radius 512)
  pfpx: { w: 1024, h: 1024, cx: 512, cy: 512, s: 1.54, t: 1.7 },
};

/** scale a card config so the scene renders supersampled at k× */
function scaled(c: CardConfig, k: number): CardConfig {
  return {
    ...c,
    w: c.w * k,
    h: c.h * k,
    cx: c.cx * k,
    cy: c.cy * k,
    s: c.s * k,
    grid: c.grid ? { ...c.grid, x: c.grid.x * k, y: c.grid.y * k, spacing: c.grid.spacing * k } : undefined,
  };
}

function blossomScene(c: CardConfig, k: number): Scene {
  const entities: Entity[] = [];

  if (c.grid) {
    entities.push({
      id: 'field',
      type: 'dotgrid',
      x: c.grid.x,
      y: c.grid.y,
      rows: c.grid.rows,
      cols: c.grid.cols,
      spacing: c.grid.spacing,
      dotRadius: 2 * k,
      fill: faint,
      rippleAmp: 0.85,
      rippleSpeed: 0.4,
      opacity: 0.9,
    } as unknown as Entity);
  }

  entities.push({
    id: 'mark',
    type: 'group',
    x: c.cx,
    y: c.cy,
    scale: c.s,
    children: [
      // sweep ring, mid-draw
      {
        id: 'halo',
        type: 'ring',
        x: 0,
        y: 0,
        radius: 322,
        strokeWidth: 2,
        stroke: dim,
        sweep: 0,
        startAngle: -90,
        opacity: 0.95,
        animations: [{ property: 'sweep', keyframes: [{ t: 0.3, value: 0 }, { t: 2.4, value: 360, ease: 'expoInOut' }] }],
        behaviors: [{ kind: 'spin', speed: 5 }],
      },
      // eight petals from one rect, radial stagger
      {
        id: 'petals',
        type: 'rect',
        x: 0,
        y: 0,
        w: 224,
        h: 52,
        cornerRadius: 26,
        fill: coral,
        scale: 0,
        repeat: { count: 8, rotate: 45, delay: 0.11 },
        animations: [
          { property: 'scale', keyframes: [{ t: 0.2, value: 0 }, { t: 1.35, value: 1, ease: [0.16, 1, 0.3, 1] }] },
        ],
        behaviors: [{ kind: 'spin', speed: 8 }],
      },
      // staggered dot ring, popping in around the petals
      {
        id: 'dot-ring',
        type: 'group',
        x: 0,
        y: 0,
        repeat: { count: 18, rotate: 20, delay: 0.055 },
        children: [
          {
            id: 'ring-dot',
            type: 'circle',
            x: 0,
            y: -252,
            radius: 8,
            fill: offwhite,
            scale: 0,
            animations: [
              { property: 'scale', keyframes: [{ t: 1.0, value: 0 }, { t: 1.55, value: 1, ease: 'backOut' }] },
            ],
            behaviors: [{ kind: 'pulse', property: 'scale', amount: 0.1, speed: 1.1 }],
          },
        ],
        behaviors: [{ kind: 'spin', speed: -5 }],
      },
    ],
  } as unknown as Entity);

  return {
    name: 'social',
    width: c.w,
    height: c.h,
    duration: 8,
    fps: 60,
    background: '#0B0A0C',
    bgGradient: { type: 'radial', from: '#16141A', to: '#0B0A0C' },
    grain: 0.05,
    seed: 61,
    entities,
  } as Scene;
}

const params = new URLSearchParams(location.search);
const id = params.get('card') || 'og';
const cfg = CARDS[id];
document.getElementById(id)!.classList.add('active');

// supersample the canvas to the device pixel ratio so exports are not upscaled
const k = window.devicePixelRatio || 1;
const canvas = document.querySelector<HTMLCanvasElement>(`#${id} canvas`)!;
canvas.width = cfg.w * k;
canvas.height = cfg.h * k;
canvas.style.width = `${cfg.w}px`;
canvas.style.height = `${cfg.h}px`;
const ctx = canvas.getContext('2d')!;
const t = params.has('t') ? parseFloat(params.get('t')!) : cfg.t;

document.fonts.ready.then(() => {
  renderScene(ctx, blossomScene(scaled(cfg, k), k), t);
  document.body.dataset.ready = '1';
});
