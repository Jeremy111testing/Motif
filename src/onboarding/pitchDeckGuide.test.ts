import { describe, expect, it } from 'vitest';
import type { Scene } from '../engine/types';
import {
  PITCH_DECK_GUIDE_DISMISSED_KEY,
  PITCH_DECK_GUIDE_PROGRESS_KEY,
  dismissPitchDeckGuide,
  isPitchDeckGuideDismissed,
  loadPitchDeckGuideFlags,
  pitchDeckGuideProgress,
  resetPitchDeckGuideFlags,
  savePitchDeckGuideFlags,
  showPitchDeckGuide,
} from './pitchDeckGuide';

type MockStorage = Storage & { dump: () => Record<string, string> };

function mockStorage(initial: Record<string, string> = {}): MockStorage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    key: (index: number) => Array.from(data.keys())[index] ?? null,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, String(value));
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
    clear: () => data.clear(),
    dump: () => Object.fromEntries(data),
  };
}

const scene: Scene = {
  name: 'Pitch',
  width: 1920,
  height: 1080,
  duration: 12,
  fps: 60,
  background: '#111111',
  entities: [],
  deck: {
    kind: 'pitch',
    slides: [
      { id: 'opener-1', label: 'Opener', role: 'Thesis', templateId: 'tc-kicker-headline', start: 0, duration: 5 },
      { id: 'product-2', label: 'Product', role: 'Demo beat', templateId: 'gl-hotkey', start: 5, duration: 7 },
    ],
  },
};

describe('pitchDeckGuideProgress', () => {
  it('tracks the pitch deck finish steps from scene and local state', () => {
    expect(
      pitchDeckGuideProgress(scene, {
        hasBrandKit: true,
        assistVisited: true,
      })
    ).toMatchObject({
      isPitchDeck: true,
      hasProductSlide: true,
      hasBrandKit: true,
      assistVisited: true,
      exportOpened: false,
      completeCount: 3,
      totalCount: 4,
    });
  });

  it('does not show progress for non-deck scenes', () => {
    expect(pitchDeckGuideProgress({ deck: undefined })).toMatchObject({
      isPitchDeck: false,
      hasProductSlide: false,
      completeCount: 0,
    });
  });
});

describe('pitch deck guide dismissal', () => {
  it('persists dismissal and lets the command palette reveal the guide again', () => {
    const storage = mockStorage();

    expect(isPitchDeckGuideDismissed(storage)).toBe(false);
    dismissPitchDeckGuide(storage);
    expect(isPitchDeckGuideDismissed(storage)).toBe(true);
    expect(storage.dump()[PITCH_DECK_GUIDE_DISMISSED_KEY]).toBe('1');

    showPitchDeckGuide(storage);
    expect(isPitchDeckGuideDismissed(storage)).toBe(false);
  });
});

describe('pitch deck guide progress flags', () => {
  it('stores lightweight progress outside the scene', () => {
    const storage = mockStorage();

    expect(loadPitchDeckGuideFlags(storage)).toEqual({ assistVisited: false, exportOpened: false });
    expect(savePitchDeckGuideFlags({ assistVisited: true }, storage)).toEqual({ assistVisited: true, exportOpened: false });
    expect(savePitchDeckGuideFlags({ exportOpened: true }, storage)).toEqual({ assistVisited: true, exportOpened: true });
    expect(JSON.parse(storage.dump()[PITCH_DECK_GUIDE_PROGRESS_KEY])).toEqual({ assistVisited: true, exportOpened: true });
  });

  it('falls back when progress storage is corrupt', () => {
    const storage = mockStorage({ [PITCH_DECK_GUIDE_PROGRESS_KEY]: '{nope' });

    expect(loadPitchDeckGuideFlags(storage)).toEqual({ assistVisited: false, exportOpened: false });
  });

  it('resets progress for a fresh pitch deck without dismissing the guide', () => {
    const storage = mockStorage({
      [PITCH_DECK_GUIDE_DISMISSED_KEY]: '1',
      [PITCH_DECK_GUIDE_PROGRESS_KEY]: JSON.stringify({ assistVisited: true, exportOpened: true }),
    });

    expect(resetPitchDeckGuideFlags(storage)).toEqual({ assistVisited: false, exportOpened: false });
    expect(isPitchDeckGuideDismissed(storage)).toBe(true);
  });
});
