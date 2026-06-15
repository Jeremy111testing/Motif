import { describe, expect, it } from 'vitest';
import type { Scene } from '../engine/types';
import { createElementEntity, findElementSpec } from './addElement';

function deckScene(): Scene {
  return {
    name: 'Deck',
    width: 1920,
    height: 1080,
    duration: 15,
    fps: 60,
    background: '#101014',
    entities: [],
    deck: {
      kind: 'pitch',
      slides: [
        { id: 'opener-1', label: 'Opener', role: 'Thesis', templateId: 'tc-kicker-headline', start: 0, duration: 5 },
        { id: 'product-2', label: 'Product', role: 'Demo beat', templateId: 'gl-hotkey', start: 5, duration: 4 },
        { id: 'proof-3', label: 'Proof', role: 'Proof', templateId: 'gl-card-cascade', start: 9, duration: 6 },
      ],
    },
  };
}

describe('createElementEntity', () => {
  it('assigns new manual layers to the active deck slide', () => {
    const spec = findElementSpec('text');
    expect(spec).toBeTruthy();

    const entity = createElementEntity(spec!, deckScene(), undefined, 5.5);

    expect(entity).toEqual(expect.objectContaining({ id: 'text-1', type: 'text', deckSlideId: 'product-2' }));
  });
});
