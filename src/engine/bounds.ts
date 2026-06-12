import type { ResolvedEntity } from './animate';
import { FONT_STACKS } from './types';
import { getImage } from './render';

/**
 * Per-type content bounds in LOCAL units (before the entity's scale and the
 * group frame): `w`/`h` is the unrotated box, `ox`/`oy` is the box center's
 * offset from the entity anchor (x, y) — nonzero for lines, paths, and
 * left/right-aligned text, whose anchor is not their visual center.
 *
 * This is what selection boxes, hit testing, and (eventually) edge snapping
 * measure against, replacing the old radius-style size heuristic.
 */
export interface Bounds {
  w: number;
  h: number;
  ox: number;
  oy: number;
}

const n = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

let measureCtx: CanvasRenderingContext2D | null | undefined;

/** Text width via canvas metrics, mirroring the renderer's font construction. */
function measureText(text: string, size: number, weight: number, fontKey: string, letterSpacing: number): number {
  const fallback = text.length * size * 0.6;
  try {
    if (measureCtx === undefined) measureCtx = document.createElement('canvas').getContext('2d');
    if (!measureCtx) return fallback;
    measureCtx.font = `${weight} ${size}px ${FONT_STACKS[fontKey as keyof typeof FONT_STACKS] || FONT_STACKS.sans}`;
    if ('letterSpacing' in measureCtx) {
      (measureCtx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${letterSpacing}px`;
    }
    const w = measureCtx.measureText(text).width;
    return w > 0 ? w : fallback;
  } catch {
    // no DOM (tests) or canvas unavailable
    return fallback;
  }
}

export function boundsOf(r: ResolvedEntity): Bounds {
  const e = r as unknown as Record<string, unknown>;
  const sw = n(e.strokeWidth, 0);
  switch (r.type) {
    case 'circle':
    case 'blob': {
      const rad = n(e.radius, 60);
      return { w: rad * 2, h: rad * 2, ox: 0, oy: 0 };
    }
    case 'orb': {
      // the aura is glow, not body — selection hugs the core
      const rad = n(e.radius, 130);
      return { w: rad * 2, h: rad * 2, ox: 0, oy: 0 };
    }
    case 'ring': {
      const rad = n(e.radius, 80) + sw / 2;
      return { w: rad * 2, h: rad * 2, ox: 0, oy: 0 };
    }
    case 'polygon':
    case 'star': {
      const rad = n(e.radius, 90);
      return { w: rad * 2, h: rad * 2, ox: 0, oy: 0 };
    }
    case 'rect':
    case 'glass':
      return { w: n(e.w, 220), h: n(e.h, 140), ox: 0, oy: 0 };
    case 'aurora':
      return { w: n(e.w, 1400), h: n(e.h, 800), ox: 0, oy: 0 };
    case 'linegrid':
      return { w: n(e.w, 1200), h: n(e.h, 700), ox: 0, oy: 0 };
    case 'image':
    case 'dotimage': {
      const w = n(e.w, r.type === 'image' ? 400 : 600);
      const img = typeof e.src === 'string' ? getImage(e.src) : null;
      const aspect = img && img.naturalWidth > 0 ? img.naturalHeight / img.naturalWidth : 0.75;
      return { w, h: n(e.h, 0) || w * aspect, ox: 0, oy: 0 };
    }
    case 'line': {
      // endpoints are absolute scene coords; the anchor is the START point
      const dx = n(e.x2, n(e.x) + 200) - n(e.x);
      const dy = n(e.y2, n(e.y)) - n(e.y);
      return { w: Math.max(10, Math.abs(dx)), h: Math.max(10, Math.abs(dy) + sw), ox: dx / 2, oy: dy / 2 };
    }
    case 'polyline': {
      const pts = (e.points as number[]) ?? [];
      if (pts.length < 4) return { w: 60, h: 60, ox: 0, oy: 0 };
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (let i = 0; i + 1 < pts.length; i += 2) {
        minX = Math.min(minX, pts[i]);
        maxX = Math.max(maxX, pts[i]);
        minY = Math.min(minY, pts[i + 1]);
        maxY = Math.max(maxY, pts[i + 1]);
      }
      return {
        w: Math.max(10, maxX - minX),
        h: Math.max(10, maxY - minY),
        ox: (minX + maxX) / 2 - n(e.x),
        oy: (minY + maxY) / 2 - n(e.y),
      };
    }
    case 'wave':
      return { w: n(e.width, 900), h: n(e.amplitude, 40) * 2 + sw, ox: 0, oy: 0 };
    case 'dotgrid': {
      const spacing = n(e.spacing, 90);
      return {
        w: Math.max(20, (n(e.cols, 12) - 1) * spacing),
        h: Math.max(20, (n(e.rows, 8) - 1) * spacing),
        ox: 0,
        oy: 0,
      };
    }
    case 'particles': {
      const spread = n(e.spread, 600);
      return { w: spread, h: spread, ox: 0, oy: 0 };
    }
    case 'text': {
      const size = n(e.fontSize, 72);
      const text = String(e.text ?? 'Text');
      const w = Math.max(20, measureText(text, size, n(e.weight, 500), String(e.font ?? 'sans'), n(e.letterSpacing, 0)));
      const h = size * 1.25;
      const align = String(e.align ?? 'center');
      const ox = align === 'left' ? w / 2 : align === 'right' ? -w / 2 : 0;
      return { w, h, ox, oy: 0 };
    }
    case 'dottext': {
      const size = n(e.fontSize, 160);
      const text = String(e.text ?? 'MOTIF');
      const pad = n(e.dotRadius, 3.4) * 2;
      const w = Math.max(20, measureText(text, size, n(e.weight, 700), String(e.font ?? 'sans'), 0) + pad);
      return { w, h: size * 1.2 + pad, ox: 0, oy: 0 };
    }
    case 'group': {
      // union of the children's (unrotated) boxes around the group origin
      const kids = (e.children as ResolvedEntity[] | undefined) ?? [];
      if (!kids.length) return { w: 120, h: 120, ox: 0, oy: 0 };
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const c of kids) {
        const b = boundsOf(c);
        const s = typeof c.scale === 'number' ? Math.abs(c.scale) : 1;
        const cx = n((c as unknown as Record<string, unknown>).x) + b.ox * s;
        const cy = n((c as unknown as Record<string, unknown>).y) + b.oy * s;
        minX = Math.min(minX, cx - (b.w / 2) * s);
        maxX = Math.max(maxX, cx + (b.w / 2) * s);
        minY = Math.min(minY, cy - (b.h / 2) * s);
        maxY = Math.max(maxY, cy + (b.h / 2) * s);
      }
      return { w: Math.max(20, maxX - minX), h: Math.max(20, maxY - minY), ox: (minX + maxX) / 2, oy: (minY + maxY) / 2 };
    }
    default:
      return { w: 120, h: 120, ox: 0, oy: 0 };
  }
}
