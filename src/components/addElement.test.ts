import { describe, expect, it } from 'vitest';
import type { Scene } from '../engine/types';
import { createElementEntity, findElementSpec } from './addElement';

const scene: Scene = {
  name: 'Test',
  width: 1080,
  height: 1920,
  duration: 5,
  fps: 60,
  background: '#000000',
  entities: [{ id: 'text-1', type: 'text', x: 100, y: 100, text: 'Existing' }],
};

describe('add element factory', () => {
  it('creates collision-proof ids centered on the current scene', () => {
    const spec = findElementSpec('text')!;
    const entity = createElementEntity(spec, scene, 'logo-data');

    expect(entity.id).toBe('text-2');
    expect(entity.name).toBe('Text');
    expect(entity.x).toBe(540);
    expect(entity.y).toBe(960);
  });

  it('shifts absolute endpoint defaults for non-16:9 canvases', () => {
    const spec = findElementSpec('line')!;
    const entity = createElementEntity(spec, scene, 'logo-data');

    expect(entity.x).toBe(540);
    expect(entity.y).toBe(960);
    expect(entity.x2).toBe(790);
    expect(entity.y2).toBe(960);
  });

  it('fills logo slots with the supplied brand source', () => {
    const spec = findElementSpec('image')!;
    const entity = createElementEntity(spec, scene, 'data:image/png;base64,brand');

    expect(entity.logoSlot).toBe(true);
    expect(entity.src).toBe('data:image/png;base64,brand');
  });
});
