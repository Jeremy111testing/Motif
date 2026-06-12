import { describe, expect, it } from 'vitest';
import { AUTOSAVE_KEY, recoverAutosave } from './autosave';
import type { Scene } from '../engine/types';

const fallbackScene: Scene = {
  name: 'Fallback',
  width: 1280,
  height: 720,
  duration: 5,
  fps: 60,
  background: '#101014',
  palette: ['#4D9FFF'],
  defaultEase: 'quintOut',
  audio: { theme: 'air', master: 0.5, auto: true },
  entities: [{ id: 'fallback-dot', type: 'circle', x: 640, y: 360, radius: 24 }],
};

describe('recoverAutosave', () => {
  it('migrates a minimal legacy autosave through the scene sanitizer', () => {
    const recovered = recoverAutosave(
      (key) => (key === AUTOSAVE_KEY ? JSON.stringify({ entities: [{ type: 'circle' }] }) : null),
      fallbackScene
    );

    expect(recovered).toMatchObject({
      name: 'Untitled',
      width: 1920,
      height: 1080,
      duration: 6,
      fps: 60,
      palette: ['#4D9FFF'],
      defaultEase: 'quintOut',
      audio: { theme: 'air', master: 0.5, auto: true },
    });
    expect(recovered?.entities[0]).toMatchObject({ id: 'entity-1', type: 'circle', x: 960, y: 540 });
  });

  it('ignores missing, malformed, or non-scene autosave data', () => {
    expect(recoverAutosave(() => null, fallbackScene)).toBeNull();
    expect(recoverAutosave(() => '{bad json', fallbackScene)).toBeNull();
    expect(recoverAutosave(() => JSON.stringify({ name: 'No entities' }), fallbackScene)).toBeNull();
  });
});
