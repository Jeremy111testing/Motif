import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderScene } from './render';
import type { Scene } from './types';

function fakeContext(): CanvasRenderingContext2D {
  const ctx = {
    save: vi.fn(),
    restore: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    rect: vi.fn(),
    roundRect: vi.fn(),
    setLineDash: vi.fn(),
  };
  return ctx as unknown as CanvasRenderingContext2D;
}

const scene: Scene = {
  name: 'Clip proof',
  width: 320,
  height: 180,
  duration: 4,
  fps: 60,
  background: '#101014',
  entities: [
    {
      id: 'late-dot',
      type: 'circle',
      x: 160,
      y: 90,
      radius: 12,
      fill: '#D97757',
      in: 1,
      out: 2,
      animations: [{ property: 'opacity', keyframes: [{ t: 1.4, value: 1 }] }],
    },
  ],
};

describe('renderScene entity clip ranges', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not draw an entity before its in point despite keyframe clamping', () => {
    const ctx = fakeContext();
    renderScene(ctx, scene, 0.5);

    expect(ctx.arc).not.toHaveBeenCalled();
  });

  it('draws an entity inside its clip range and hides it at the out point', () => {
    const visible = fakeContext();
    renderScene(visible, scene, 1.5);
    expect(visible.arc).toHaveBeenCalledTimes(1);

    const atOut = fakeContext();
    renderScene(atOut, scene, 2);
    expect(atOut.arc).not.toHaveBeenCalled();
  });

  it('applies clip ranges to each repeater copy using copy-local time', () => {
    const repeated: Scene = {
      ...scene,
      entities: [{ ...scene.entities[0], repeat: { count: 2, delay: 1, opacityStep: 1 } }],
    };

    const ctx = fakeContext();
    renderScene(ctx, repeated, 2.25);

    expect(ctx.arc).toHaveBeenCalledTimes(1);
  });
});
