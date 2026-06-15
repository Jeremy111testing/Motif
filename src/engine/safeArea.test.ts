import { describe, expect, it } from 'vitest';
import { rectInsideSafeArea, safeAreaRects, shiftRectIntoSafeArea } from './safeArea';

function expectRectClose(actual: { x: number; y: number; w: number; h: number }, expected: { x: number; y: number; w: number; h: number }) {
  expect(actual.x).toBeCloseTo(expected.x);
  expect(actual.y).toBeCloseTo(expected.y);
  expect(actual.w).toBeCloseTo(expected.w);
  expect(actual.h).toBeCloseTo(expected.h);
}

describe('safe area geometry', () => {
  it('matches the Scene Doctor title-safe geometry on wide canvases', () => {
    expectRectClose(safeAreaRects(1920, 1080).title, { x: 115.2, y: 86.4, w: 1689.6, h: 907.2 });
  });

  it('preserves percentages for vertical and compact canvases', () => {
    expectRectClose(safeAreaRects(1080, 1920).title, { x: 64.8, y: 153.6, w: 950.4, h: 1612.8 });
    expectRectClose(safeAreaRects(160, 90).title, { x: 9.6, y: 7.2, w: 140.8, h: 75.6 });
  });

  it('returns a wider action-safe guide for authoring context', () => {
    expectRectClose(safeAreaRects({ width: 1000, height: 500 }).action, { x: 35, y: 25, w: 930, h: 450 });
  });

  it('treats exact edges as inside and tiny overflow as unsafe', () => {
    const scene = { width: 160, height: 90 };
    expect(rectInsideSafeArea({ x: 9.6, y: 7.2, w: 140.8, h: 75.6 }, scene, 'title')).toBe(true);
    expect(rectInsideSafeArea({ x: 9.599, y: 7.2, w: 140.8, h: 75.6 }, scene, 'title')).toBe(false);
  });

  it('computes the smallest translation that brings a rect inside', () => {
    expect(shiftRectIntoSafeArea({ x: 2, y: 4, w: 20, h: 10 }, { width: 160, height: 90 }, 'title')).toEqual({
      dx: 7.6,
      dy: 3.2,
    });
  });
});
