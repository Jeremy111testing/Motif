import { describe, expect, it } from 'vitest';
import type { Scene } from './types';
import { doctorScene, formatDoctorReport } from './sceneDoctor';
import { safeAreaRect } from './safeArea';

const cleanScene: Scene = {
  name: 'Clean Doctor Scene',
  width: 160,
  height: 90,
  duration: 4,
  fps: 30,
  background: '#101014',
  entities: [
    {
      id: 'title',
      name: 'Title',
      type: 'text',
      x: 80,
      y: 45,
      text: 'OK',
      fontSize: 24,
      fill: '#FFFFFF',
    },
  ],
};

describe('doctorScene', () => {
  it('passes a readable scene with no doctor diagnostics', () => {
    const report = doctorScene(cleanScene);

    expect(report).toMatchObject({
      schema: 'motif.sceneDoctor.v1',
      ok: true,
      summary: { total: 0, errors: 0, warnings: 0, infos: 0 },
      scene: { name: 'Clean Doctor Scene', width: 160, height: 90, duration: 4 },
    });
    expect(formatDoctorReport(report)).toContain('PASS Clean Doctor Scene');
  });

  it('uses the shared title safe area for text boundary checks', () => {
    const base = {
      name: 'Safe Area Boundary',
      width: 160,
      height: 90,
      duration: 4,
      fps: 30,
      background: '#101014',
    };
    const safe = safeAreaRect(base, 'title');

    const inside = doctorScene({
      ...base,
      entities: [{ id: 'inside', type: 'text', x: safe.x + 10, y: safe.y + 6.25, text: 'A', fontSize: 10, fill: '#FFFFFF' }],
    });
    expect(inside.diagnostics.some((diagnostic) => diagnostic.code === 'safe-area.text')).toBe(false);

    const outside = doctorScene({
      ...base,
      entities: [{ id: 'outside', type: 'text', x: safe.x + 9.99, y: safe.y + 6.25, text: 'A', fontSize: 10, fill: '#FFFFFF' }],
    });
    expect(outside.diagnostics.find((diagnostic) => diagnostic.code === 'safe-area.text')).toMatchObject({
      entityId: 'outside',
      severity: 'warning',
    });

    const dottext = doctorScene({
      ...base,
      entities: [{ id: 'dot', type: 'dottext', x: safe.x + 9.99, y: 45, text: 'A', fontSize: 20, fill: '#FFFFFF' }],
    });
    expect(dottext.diagnostics.find((diagnostic) => diagnostic.code === 'safe-area.text')).toMatchObject({
      entityId: 'dot',
    });
  });

  it('reports leaks, safe-area, contrast, dwell, easing, collisions, duplicate ids, and out-of-range timing', () => {
    const scene: Scene = {
      name: 'Doctor Trouble',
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
          fill: '#101014',
          animations: [
            { property: 'opacity', keyframes: [{ t: 1.4, value: 1 }] },
            {
              property: 'x',
              keyframes: [
                { t: 0, value: 8 },
                { t: 0.2, value: 40, ease: 'linear' },
              ],
            },
          ],
          sounds: [{ effect: 'pop', t: 3.5 }],
        },
        {
          id: 'caption',
          name: 'Caption',
          type: 'text',
          x: 80,
          y: 45,
          text: 'Overlap',
          fontSize: 18,
          fill: '#FFFFFF',
          in: 1,
          out: 1.6,
          animations: [{ property: 'y', keyframes: [{ t: 4, value: 45 }] }],
        },
        {
          id: 'caption-two',
          name: 'Caption two',
          type: 'text',
          x: 80,
          y: 45,
          text: 'Overlap',
          fontSize: 18,
          fill: '#FFFFFF',
          in: 1.1,
          out: 1.8,
        },
        { id: 'dup', name: 'Dot A', type: 'circle', x: 40, y: 40, radius: 10 },
        { id: 'dup', name: 'Dot B', type: 'circle', x: 50, y: 40, radius: 10 },
      ],
    };

    const report = doctorScene(scene);
    const codes = report.diagnostics.map((diagnostic) => diagnostic.code);

    expect(report.ok).toBe(false);
    expect(codes).toEqual(
      expect.arrayContaining([
        'identity.duplicate-id',
        'keyframe.out-of-range',
        'sound.out-of-range',
        'leak.opacity-backfill',
        'safe-area.text',
        'contrast.text',
        'dwell.text-short',
        'ease.linear-motion',
        'collision.text',
      ])
    );
    expect(report.diagnostics.find((diagnostic) => diagnostic.code === 'keyframe.out-of-range')).toMatchObject({
      path: '$.entities[1].animations.y.keyframes[0].t',
      entityId: 'caption',
      severity: 'error',
    });
    expect(formatDoctorReport(report)).toContain('[ERROR] keyframe.out-of-range');
  });

  it('keeps group child selection ids and treats omitted sound cue times as valid', () => {
    const report = doctorScene({
      name: 'Group Scene',
      width: 200,
      height: 120,
      duration: 2,
      background: '#101014',
      entities: [
        {
          id: 'group',
          name: 'Group',
          type: 'group',
          x: 0,
          y: 0,
          children: [
            {
              id: 'child',
              name: 'Child',
              type: 'text',
              x: 4,
              y: 4,
              text: 'Tiny',
              fill: '#101014',
              sounds: [{ effect: 'pop' }],
            },
          ],
        },
      ],
    });

    expect(report.diagnostics.some((diagnostic) => diagnostic.code === 'sound.out-of-range')).toBe(false);
    expect(report.diagnostics.find((diagnostic) => diagnostic.entityName === 'Child')).toMatchObject({
      entityId: 'group:child',
    });
  });

  it('keeps contiguous carried actor clips clean', () => {
    const report = doctorScene({
      name: 'Carried Actor',
      width: 200,
      height: 120,
      duration: 8,
      background: '#101014',
      deck: {
        kind: 'pitch',
        slides: [
          { id: 'product-1', label: 'Product', start: 0, duration: 4 },
          { id: 'proof-2', label: 'Proof', start: 4, duration: 4 },
        ],
      },
      entities: [
        { id: 'mark-a', name: 'Product mark', type: 'circle', actorId: 'product-mark', deckSlideId: 'product-1', x: 80, y: 60, radius: 10, in: 0, out: 4 },
        { id: 'mark-b', name: 'Product mark carry', type: 'circle', actorId: 'product-mark', deckSlideId: 'proof-2', x: 80, y: 60, radius: 10, in: 4, out: 8 },
      ],
    });

    expect(report.diagnostics.filter((diagnostic) => diagnostic.code.startsWith('actor.'))).toEqual([]);
  });

  it('surfaces pitch deck structural continuity problems in Scene Doctor', () => {
    const report = doctorScene({
      name: 'Broken Deck',
      width: 160,
      height: 90,
      duration: 4,
      fps: 30,
      background: '#101014',
      deck: {
        kind: 'pitch',
        slides: [
          { id: 'slide-a', label: 'One', role: 'Thesis', templateId: 'one', start: 0, duration: 2 },
          { id: 'slide-a', label: 'Two', role: 'Proof', templateId: 'two', start: 2.5, duration: 2 },
        ],
      },
      entities: [],
    });

    expect(report.ok).toBe(false);
    expect(report.diagnostics.map((diagnostic) => diagnostic.code)).toEqual([
      'deck.duplicate-slide-id',
      'deck.duration-mismatch',
      'deck.non-contiguous-start',
    ]);
    expect(report.diagnostics[0]).toMatchObject({
      severity: 'error',
      path: '$.deck.slides[0]',
    });
  });

  it('does not double-report keyframe or sound timing as deck continuity diagnostics', () => {
    const report = doctorScene({
      name: 'Timeline Timing',
      width: 160,
      height: 90,
      duration: 2,
      fps: 30,
      background: '#101014',
      deck: {
        kind: 'pitch',
        slides: [{ id: 'slide-a', label: 'One', role: 'Thesis', templateId: 'one', start: 0, duration: 2 }],
      },
      entities: [
        {
          id: 'dot',
          name: 'Dot',
          type: 'circle',
          x: 80,
          y: 45,
          radius: 8,
          animations: [{ property: 'opacity', keyframes: [{ t: 3, value: 1 }] }],
          sounds: [{ effect: 'pop', t: 3 }],
        },
      ],
    });
    const codes = report.diagnostics.map((diagnostic) => diagnostic.code);

    expect(codes).toEqual(expect.arrayContaining(['keyframe.out-of-range', 'sound.out-of-range']));
    expect(codes).not.toContain('deck.keyframe-out-of-bounds');
    expect(codes).not.toContain('deck.sound-out-of-bounds');
  });

  it('reports invalid, overlapping, and unlinked carried actor risks', () => {
    const invalid = doctorScene({
      duration: 4,
      entities: [{ id: 'bad-actor', type: 'circle', actorId: '   ' }],
    });
    expect(invalid.diagnostics.find((diagnostic) => diagnostic.code === 'actor.invalid-id')).toMatchObject({
      severity: 'error',
      path: '$.entities[0].actorId',
    });

    const overlap = doctorScene({
      duration: 6,
      entities: [
        { id: 'mark-a', name: 'Product mark', type: 'circle', actorId: 'product-mark', x: 80, y: 60, radius: 10, in: 0, out: 4 },
        { id: 'mark-b', name: 'Product mark carry', type: 'circle', actorId: 'product-mark', x: 80, y: 60, radius: 10, in: 3.9, out: 6 },
      ],
    });
    expect(overlap.diagnostics.find((diagnostic) => diagnostic.code === 'actor.overlapping-clips')).toMatchObject({
      severity: 'warning',
      entityId: 'mark-a',
    });

    const unlinked = doctorScene({
      duration: 8,
      deck: {
        kind: 'pitch',
        slides: [
          { id: 'product-1', label: 'Product', start: 0, duration: 4 },
          { id: 'proof-2', label: 'Proof', start: 4, duration: 4 },
        ],
      },
      entities: [
        { id: 'coral-a', name: 'Coral point', type: 'circle', deckSlideId: 'product-1', x: 80, y: 60, radius: 10, in: 0, out: 4 },
        { id: 'coral-b', name: 'Coral point', type: 'circle', deckSlideId: 'proof-2', x: 82, y: 62, radius: 10, in: 4, out: 8 },
      ],
    });
    expect(unlinked.diagnostics.find((diagnostic) => diagnostic.code === 'actor.unlinked-repeat')).toMatchObject({
      severity: 'warning',
      entityId: 'coral-a',
      relatedEntityId: 'coral-b',
      suggestedActorId: 'actor-coral-point',
    });
  });
});
