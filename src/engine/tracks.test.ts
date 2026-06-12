import { describe, expect, it } from 'vitest';
import { applyEaseToTrack } from './tracks';
import type { Track } from './types';

describe('applyEaseToTrack', () => {
  it('applies the ease to arrivals without changing the first hold keyframe', () => {
    const track: Track = {
      property: 'x',
      keyframes: [
        { t: 0, value: 0, ease: 'linear' },
        { t: 1, value: 100, ease: 'easeInOut' },
        { t: 2, value: 200 },
      ],
    };

    const next = applyEaseToTrack(track, 'quintOut');

    expect(next).not.toBe(track);
    expect(next.keyframes[0]).toEqual({ t: 0, value: 0, ease: 'linear' });
    expect(next.keyframes[1].ease).toBe('quintOut');
    expect(next.keyframes[2].ease).toBe('quintOut');
    expect(track.keyframes[1].ease).toBe('easeInOut');
  });
});
