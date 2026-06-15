import { describe, expect, it } from 'vitest';
import { deriveCues, effectiveCues } from './autosound';
import type { Scene } from './types';

const baseScene: Scene = {
  name: 'Sound clip proof',
  width: 320,
  height: 180,
  duration: 4,
  fps: 60,
  background: '#101014',
  audio: { auto: false },
  entities: [],
};

describe('entity clip ranges in autosound', () => {
  it('drops explicit cues outside an entity clip range', () => {
    const cues = effectiveCues({
      ...baseScene,
      entities: [
        {
          id: 'blip',
          type: 'circle',
          x: 160,
          y: 90,
          radius: 12,
          in: 1,
          out: 2,
          sounds: [
            { effect: 'pop', t: 0.5 },
            { effect: 'pop', t: 1.5 },
            { effect: 'pop', t: 2 },
          ],
        },
      ],
    });

    expect(cues.map((cue) => cue.t)).toEqual([1.5]);
  });

  it('drops auto-derived cues whose visual gesture is outside the clip range', () => {
    const cues = deriveCues({
      ...baseScene,
      audio: { auto: true },
      entities: [
        {
          id: 'late-dot',
          type: 'circle',
          x: 160,
          y: 90,
          radius: 12,
          in: 2,
          out: 3,
          animations: [
            {
              property: 'opacity',
              keyframes: [
                { t: 0, value: 0 },
                { t: 1, value: 1, ease: 'quintOut' },
              ],
            },
          ],
        },
      ],
    });

    expect(cues).toEqual([]);
  });

  it('keeps repeater echoes when the source cue is inside the copy-local range', () => {
    const cues = effectiveCues({
      ...baseScene,
      entities: [
        {
          id: 'echo',
          type: 'circle',
          x: 160,
          y: 90,
          radius: 12,
          in: 1,
          out: 2,
          repeat: { count: 2, delay: 1, opacityStep: 1 },
          sounds: [{ effect: 'pop', t: 1.5 }],
        },
      ],
    });

    expect(cues.map((cue) => cue.t)).toEqual([1.5, 2.5]);
  });
});
