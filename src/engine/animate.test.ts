import { describe, expect, it } from 'vitest';
import { resolveEntity } from './animate';
import type { Entity } from './types';

const dot: Entity = {
  id: 'late-dot',
  type: 'circle',
  x: 100,
  y: 100,
  radius: 20,
  opacity: 1,
  animations: [{ property: 'opacity', keyframes: [{ t: 3, value: 1 }] }],
};

describe('resolveEntity', () => {
  it('keeps legacy keyframe hold behavior for unclipped entities', () => {
    expect(resolveEntity(dot, 0).opacity).toBe(1);
  });

  it('hides clipped entities before their in point', () => {
    expect(resolveEntity({ ...dot, in: 3 }, 2.99).opacity).toBe(0);
    expect(resolveEntity({ ...dot, in: 3 }, 3).opacity).toBe(1);
  });

  it('hides clipped entities after their out point', () => {
    const fadingDot: Entity = {
      ...dot,
      out: 4,
      animations: [{ property: 'opacity', keyframes: [{ t: 1, value: 0.75 }] }],
    };

    expect(resolveEntity(fadingDot, 3.999).opacity).toBe(0.75);
    expect(resolveEntity(fadingDot, 4).opacity).toBe(0);
  });

  it('keeps clip ranges authoritative over opacity behaviors', () => {
    const pulsingDot: Entity = {
      ...dot,
      in: 1,
      behaviors: [{ kind: 'pulse', property: 'opacity', amount: 0.4, speed: 1 }],
    };

    expect(resolveEntity(pulsingDot, 0.5).opacity).toBe(0);
  });
});
