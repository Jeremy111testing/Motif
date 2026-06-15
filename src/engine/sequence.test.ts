import { describe, expect, it } from 'vitest';
import { chainSceneTiming, chainScenes } from './sequence';
import type { Scene } from './types';

function transitionScene(name: string, fill: string, duration: number): Scene {
  return {
    name,
    width: 320,
    height: 180,
    duration,
    fps: 60,
    background: '#000000',
    entities: [
      {
        id: 'solid',
        type: 'rect',
        x: 160,
        y: 90,
        w: 320,
        h: 180,
        fill,
        sounds: [{ effect: 'pop', t: 0.5 }],
        animations: [{ property: 'x', keyframes: [{ t: 1, value: 160 }] }],
      },
      {
        id: 'clipped',
        type: 'circle',
        x: 40,
        y: 40,
        radius: 12,
        fill,
        in: 0.25,
        out: duration - 0.25,
      },
    ],
  };
}

describe('chainScenes transition choices', () => {
  it('keeps wash as the default overlapped handoff', () => {
    const a = transitionScene('A', '#ff0000', 2);
    const b = transitionScene('B', '#00ff00', 3);
    const merged = chainScenes(a, b);

    expect(chainSceneTiming(a, b)).toEqual({ offset: 1, duration: 4, insertedDuration: 3 });
    expect(merged.duration).toBe(4);
    expect(merged.entities.some((entity) => entity.id === 'chain-backdrop')).toBe(true);
    const incoming = merged.entities.find((entity) => entity.id === 'b-solid');
    expect(incoming?.animations?.find((track) => track.property === 'x')?.keyframes[0].t).toBe(2);
    expect(incoming?.sounds?.[0].t).toBe(1.5);
  });

  it('cuts without overlap while shifting clips, keyframes, and sounds', () => {
    const a = transitionScene('A', '#ff0000', 2);
    const b = transitionScene('B', '#00ff00', 3);
    const merged = chainScenes(a, b, { transition: 'cut' });

    expect(chainSceneTiming(a, b, { transition: 'cut' })).toEqual({ offset: 2, duration: 5, insertedDuration: 3 });
    expect(merged.duration).toBe(5);
    expect(merged.entities.some((entity) => entity.id === 'chain-backdrop')).toBe(false);

    const outgoing = merged.entities.find((entity) => entity.id === 'a-solid');
    expect(outgoing?.out).toBe(2);
    const incoming = merged.entities.find((entity) => entity.id === 'b-solid');
    expect(incoming).toEqual(expect.objectContaining({ in: 2 }));
    expect(incoming?.animations?.find((track) => track.property === 'x')?.keyframes[0].t).toBe(3);
    expect(incoming?.sounds?.[0].t).toBe(2.5);

    const clipped = merged.entities.find((entity) => entity.id === 'b-clipped');
    expect(clipped).toEqual(expect.objectContaining({ in: 2.25, out: 4.75 }));
  });
});
