import { describe, expect, it } from 'vitest';
import { doctorScene } from './sceneDoctor';
import { applySceneRepair, buildSceneRepairQueue } from './sceneRepairs';
import type { Scene } from './types';

const repairScene: Scene = {
  name: 'Repair queue scene',
  width: 160,
  height: 90,
  duration: 3,
  fps: 30,
  background: '#101014',
  entities: [
    {
      id: 'headline',
      name: 'Headline',
      type: 'text',
      x: 8,
      y: 10,
      text: 'LOW',
      fontSize: 16,
      fill: '#FFFFFF',
      animations: [{ property: 'opacity', keyframes: [{ t: 1.4, value: 1 }] }],
    },
  ],
};

const actorRepairScene: Scene = {
  name: 'Actor repair scene',
  width: 1920,
  height: 1080,
  duration: 8,
  fps: 60,
  background: '#101014',
  deck: {
    kind: 'pitch',
    slides: [
      { id: 'product-1', label: 'Product', role: 'Demo beat', templateId: 'gl-hotkey', start: 0, duration: 4 },
      { id: 'proof-2', label: 'Proof', role: 'Proof', templateId: 'gl-card-cascade', start: 4, duration: 4 },
    ],
  },
  entities: [
    { id: 'coral-a', name: 'Coral point', type: 'circle', deckSlideId: 'product-1', x: 80, y: 60, radius: 10, in: 0, out: 4 },
    { id: 'coral-b', name: 'Coral point', type: 'circle', deckSlideId: 'proof-2', x: 82, y: 62, radius: 10, in: 4, out: 8 },
  ],
};

describe('scene repairs', () => {
  it('builds deterministic repair queue items from Scene Doctor diagnostics', () => {
    const queue = buildSceneRepairQueue(repairScene, doctorScene(repairScene));

    expect(queue).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'safe-area.text.fit', entityId: 'headline', label: 'Fit safe area' }),
        expect.objectContaining({ kind: 'leak.opacity-backfill.set-in', entityId: 'headline', label: 'Set in point' }),
      ])
    );
  });

  it('applies safe-area and opacity leak repairs without touching unrelated scene data', () => {
    const queue = buildSceneRepairQueue(repairScene, doctorScene(repairScene));
    const safeArea = queue.find((item) => item.kind === 'safe-area.text.fit')!;
    const leak = queue.find((item) => item.kind === 'leak.opacity-backfill.set-in')!;

    const fitted = applySceneRepair(repairScene, safeArea);
    expect(fitted.changed).toBe(true);
    expect(doctorScene(fitted.scene).diagnostics.some((diagnostic) => diagnostic.code === 'safe-area.text')).toBe(false);

    const clipped = applySceneRepair(fitted.scene, leak);
    expect(clipped.changed).toBe(true);
    expect(clipped.scene.entities[0]).toMatchObject({ id: 'headline', in: 1.4 });
    expect(doctorScene(clipped.scene).diagnostics.some((diagnostic) => diagnostic.code === 'leak.opacity-backfill')).toBe(false);
  });

  it('links top-level repeated deck actors from Doctor repair items', () => {
    const queue = buildSceneRepairQueue(actorRepairScene, doctorScene(actorRepairScene));
    const link = queue.find((item) => item.kind === 'actor.unlinked-repeat.link')!;

    expect(link).toMatchObject({
      label: 'Link repeat',
      entityId: 'coral-a',
      targetEntityId: 'coral-b',
      actorId: 'actor-coral-point',
    });

    const repaired = applySceneRepair(actorRepairScene, link);
    expect(repaired.changed).toBe(true);
    expect(repaired.scene.entities.map((entity) => entity.actorId)).toEqual(['actor-coral-point', 'actor-coral-point']);
    expect(doctorScene(repaired.scene).diagnostics.some((diagnostic) => diagnostic.code === 'actor.unlinked-repeat')).toBe(false);
  });
});
