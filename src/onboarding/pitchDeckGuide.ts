import type { Scene } from '../engine/types';

export const PITCH_DECK_GUIDE_DISMISSED_KEY = 'motif.pitchDeckGuide.dismissed';
export const PITCH_DECK_GUIDE_PROGRESS_KEY = 'motif.pitchDeckGuide.progress';
export const PITCH_DECK_GUIDE_SHOW_EVENT = 'motif:pitch-deck-guide-show';
export const PRODUCT_SLIDE_TEMPLATE_ID = 'gl-hotkey';

export interface PitchDeckGuideFlags {
  assistVisited: boolean;
  exportOpened: boolean;
}

export interface PitchDeckGuideProgress {
  isPitchDeck: boolean;
  hasProductSlide: boolean;
  hasBrandKit: boolean;
  assistVisited: boolean;
  exportOpened: boolean;
  completeCount: number;
  totalCount: number;
}

function storageOrNull(storage?: Storage): Storage | null {
  if (storage) return storage;
  try {
    return localStorage;
  } catch {
    return null;
  }
}

export function pitchDeckGuideProgress(
  scene: Pick<Scene, 'deck'>,
  options: { hasBrandKit?: boolean; assistVisited?: boolean; exportOpened?: boolean } = {}
): PitchDeckGuideProgress {
  const slides = scene.deck?.kind === 'pitch' ? scene.deck.slides : [];
  const progress = {
    isPitchDeck: slides.length > 0,
    hasProductSlide: slides.some((slide) => slide.templateId === PRODUCT_SLIDE_TEMPLATE_ID),
    hasBrandKit: Boolean(options.hasBrandKit),
    assistVisited: Boolean(options.assistVisited),
    exportOpened: Boolean(options.exportOpened),
  };
  const completeCount = [
    progress.hasProductSlide,
    progress.hasBrandKit,
    progress.assistVisited,
    progress.exportOpened,
  ].filter(Boolean).length;

  return {
    ...progress,
    completeCount,
    totalCount: 4,
  };
}

export function isPitchDeckGuideDismissed(storage?: Storage): boolean {
  return storageOrNull(storage)?.getItem(PITCH_DECK_GUIDE_DISMISSED_KEY) === '1';
}

export function dismissPitchDeckGuide(storage?: Storage): void {
  storageOrNull(storage)?.setItem(PITCH_DECK_GUIDE_DISMISSED_KEY, '1');
}

export function showPitchDeckGuide(storage?: Storage): void {
  storageOrNull(storage)?.removeItem(PITCH_DECK_GUIDE_DISMISSED_KEY);
  try {
    window.dispatchEvent(new Event(PITCH_DECK_GUIDE_SHOW_EVENT));
  } catch {
    // Non-browser tests can still clear the persisted dismissal.
  }
}

export function loadPitchDeckGuideFlags(storage?: Storage): PitchDeckGuideFlags {
  const store = storageOrNull(storage);
  if (!store) return { assistVisited: false, exportOpened: false };
  try {
    const raw = JSON.parse(store.getItem(PITCH_DECK_GUIDE_PROGRESS_KEY) ?? '{}') as Partial<PitchDeckGuideFlags>;
    return {
      assistVisited: raw.assistVisited === true,
      exportOpened: raw.exportOpened === true,
    };
  } catch {
    return { assistVisited: false, exportOpened: false };
  }
}

export function savePitchDeckGuideFlags(flags: Partial<PitchDeckGuideFlags>, storage?: Storage): PitchDeckGuideFlags {
  const store = storageOrNull(storage);
  const next = { ...loadPitchDeckGuideFlags(storage), ...flags };
  if (store) store.setItem(PITCH_DECK_GUIDE_PROGRESS_KEY, JSON.stringify(next));
  return next;
}

export function resetPitchDeckGuideFlags(storage?: Storage): PitchDeckGuideFlags {
  const store = storageOrNull(storage);
  const next = { assistVisited: false, exportOpened: false };
  if (store) store.setItem(PITCH_DECK_GUIDE_PROGRESS_KEY, JSON.stringify(next));
  return next;
}
