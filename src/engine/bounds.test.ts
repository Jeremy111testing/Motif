import { describe, expect, it } from 'vitest';
import { boundsOf } from './bounds';
import type { ResolvedEntity } from './animate';

const make = (e: Record<string, unknown>) => e as unknown as ResolvedEntity;

describe('boundsOf', () => {
  it('measures circles by diameter with no center offset', () => {
    const b = boundsOf(make({ type: 'circle', x: 100, y: 100, radius: 50 }));
    expect(b).toEqual({ w: 100, h: 100, ox: 0, oy: 0 });
  });

  it('includes stroke width in ring extents', () => {
    const b = boundsOf(make({ type: 'ring', x: 0, y: 0, radius: 80, strokeWidth: 4 }));
    expect(b.w).toBe(164);
    expect(b.h).toBe(164);
  });

  it('uses w/h for rects', () => {
    const b = boundsOf(make({ type: 'rect', x: 0, y: 0, w: 220, h: 140 }));
    expect(b.w).toBe(220);
    expect(b.h).toBe(140);
  });

  it('centers a line box at the midpoint between its absolute endpoints', () => {
    const b = boundsOf(make({ type: 'line', x: 100, y: 200, x2: 500, y2: 200, strokeWidth: 2 }));
    expect(b.w).toBe(400);
    expect(b.ox).toBe(200);
    expect(b.oy).toBe(0);
  });

  it('boxes a polyline by its absolute points, offset from the anchor', () => {
    const b = boundsOf(make({ type: 'polyline', x: 0, y: 0, points: [100, 50, 300, 150, 200, 250] }));
    expect(b.w).toBe(200);
    expect(b.h).toBe(200);
    expect(b.ox).toBe(200);
    expect(b.oy).toBe(150);
  });

  it('spans dot grids by (count-1) * spacing', () => {
    const b = boundsOf(make({ type: 'dotgrid', x: 0, y: 0, rows: 5, cols: 9, spacing: 100 }));
    expect(b.w).toBe(800);
    expect(b.h).toBe(400);
  });

  it('gives text a usable box even without canvas metrics (fallback path)', () => {
    const b = boundsOf(make({ type: 'text', x: 0, y: 0, text: 'Headline', fontSize: 80, align: 'center' }));
    expect(b.w).toBeGreaterThan(100);
    expect(b.h).toBeCloseTo(100, 5);
    expect(b.ox).toBe(0);
  });

  it('shifts left-aligned text right by half its width', () => {
    const b = boundsOf(make({ type: 'text', x: 0, y: 0, text: 'Hi', fontSize: 40, align: 'left' }));
    expect(b.ox).toBeCloseTo(b.w / 2, 5);
  });

  it('unions children for group bounds', () => {
    const b = boundsOf(
      make({
        type: 'group',
        x: 0,
        y: 0,
        children: [
          { type: 'circle', x: -100, y: 0, radius: 20 },
          { type: 'circle', x: 100, y: 0, radius: 20 },
        ],
      })
    );
    expect(b.w).toBe(240);
    expect(b.ox).toBe(0);
  });
});
