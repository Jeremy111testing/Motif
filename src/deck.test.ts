import { describe, expect, it } from 'vitest';
import {
  PITCH_DECK_SLIDES,
  PITCH_DECK_START_TEMPLATE_ID,
  appendPitchDeckScene,
  carryEntitiesToNextSlide,
  carryEntitiesToRemainingSlides,
  deletePitchDeckSlide,
  linkDeckActors,
  movePitchDeckSlide,
  resolveActorLanes,
  resolveDeckSlideTemplates,
  resizePitchDeckSlide,
  startPitchDeckScene,
  unlinkDeckActors,
  validatePitchDeckContinuity,
} from './deck';
import type { Scene } from './engine/types';
import { TEMPLATES } from './templates';

function structuralDeckScene(): Scene {
  return {
    name: 'Edited structural deck',
    width: 1920,
    height: 1080,
    duration: 15,
    fps: 60,
    background: '#101014',
    entities: [
      {
        id: 'opener-title',
        type: 'text',
        deckSlideId: 'opener-1',
        x: 960,
        y: 420,
        text: 'Opener',
        fontSize: 92,
        fill: '#FFFFFF',
        in: 0,
        out: 4.8,
        animations: [{ property: 'opacity', keyframes: [{ t: 0.1, value: 0 }, { t: 4.5, value: 1 }] }],
      },
      {
        id: 'product-title',
        type: 'text',
        deckSlideId: 'product-2',
        x: 960,
        y: 540,
        text: 'Edited product copy',
        fontSize: 84,
        fill: '#7DD3FC',
        in: 5,
        out: 9,
        animations: [{ property: 'x', keyframes: [{ t: 5.2, value: 780 }, { t: 8.4, value: 900 }] }],
        sounds: [{ effect: 'pop', t: 5.5 }],
      },
      {
        id: 'proof-title',
        type: 'text',
        deckSlideId: 'proof-3',
        x: 960,
        y: 660,
        text: 'Proof',
        fontSize: 76,
        fill: '#FDE68A',
        in: 9,
        out: 15,
        animations: [{ property: 'opacity', keyframes: [{ t: 9.3, value: 0 }, { t: 14.2, value: 1 }] }],
      },
    ],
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

describe('pitch deck slide presets', () => {
  it('points every slide beat at a bundled animated template', () => {
    const resolved = resolveDeckSlideTemplates(TEMPLATES);

    expect(resolved).toHaveLength(PITCH_DECK_SLIDES.length);
    expect(resolved.every((item) => item.template)).toBe(true);
    expect(resolved.every((item) => item.template!.scene.entities.length > 0)).toBe(true);
  });

  it('starts decks from the opener beat', () => {
    expect(PITCH_DECK_START_TEMPLATE_ID).toBe(PITCH_DECK_SLIDES[0].templateId);
    expect(PITCH_DECK_SLIDES.map((slide) => slide.role)).toEqual(['Thesis', 'Tension', 'Demo beat', 'Proof', 'Ask']);
  });

  it('stamps deck metadata on a started pitch deck and appends slide boundaries from sequence timing', () => {
    const opener = TEMPLATES.find((template) => template.id === PITCH_DECK_START_TEMPLATE_ID)!;
    const product = TEMPLATES.find((template) => template.id === 'gl-hotkey')!;
    const started = startPitchDeckScene(opener.scene, opener);

    expect(started.deck).toEqual({
      kind: 'pitch',
      slides: [
        {
          id: 'opener-1',
          label: 'Opener',
          role: 'Thesis',
          templateId: opener.id,
          start: 0,
          duration: opener.scene.duration,
        },
      ],
    });

    const appended = appendPitchDeckScene(started, product, product.scene);

    expect(appended.deck?.slides).toEqual([
      expect.objectContaining({ id: 'opener-1', start: 0, duration: opener.scene.duration - 1 }),
      expect.objectContaining({
        id: 'product-2',
        label: 'Product',
        role: 'Demo beat',
        templateId: product.id,
        transition: 'wash',
        start: opener.scene.duration - 1,
      }),
    ]);
    expect(appended.entities.some((entity) => entity.id === 'chain-backdrop')).toBe(true);
    expect(appended.deck?.slides[1].duration).toBeCloseTo(appended.duration - (opener.scene.duration - 1));
    expect(validatePitchDeckContinuity(appended)).toEqual([]);
  });

  it('appends a pitch deck slide with a cut transition and no wash overlap', () => {
    const opener = TEMPLATES.find((template) => template.id === PITCH_DECK_START_TEMPLATE_ID)!;
    const product = TEMPLATES.find((template) => template.id === 'gl-hotkey')!;
    const started = startPitchDeckScene(opener.scene, opener);
    const appended = appendPitchDeckScene(started, product, product.scene, { transition: 'cut' });

    expect(appended.duration).toBeCloseTo(opener.scene.duration + product.scene.duration);
    expect(appended.deck?.slides).toEqual([
      expect.objectContaining({ id: 'opener-1', start: 0, duration: opener.scene.duration }),
      expect.objectContaining({
        id: 'product-2',
        label: 'Product',
        transition: 'cut',
        start: opener.scene.duration,
        duration: product.scene.duration,
      }),
    ]);
    expect(appended.entities.some((entity) => entity.id === 'chain-backdrop')).toBe(false);
    expect(appended.entities.find((entity) => entity.id === `a-${started.entities[0].id}`)?.out).toBe(opener.scene.duration);
    expect(validatePitchDeckContinuity(appended)).toEqual([]);
  });

  it('keeps deck boundaries continuous when appending a repeated beat preset', () => {
    const opener = TEMPLATES.find((template) => template.id === PITCH_DECK_START_TEMPLATE_ID)!;
    const product = TEMPLATES.find((template) => template.id === 'gl-hotkey')!;
    const started = startPitchDeckScene(opener.scene, opener);
    const appended = appendPitchDeckScene(started, product, product.scene);
    const duplicated = appendPitchDeckScene(appended, product, product.scene);

    expect(duplicated.deck?.slides.map((slide) => slide.id)).toEqual(['opener-1', 'product-2', 'product-3']);
    expect(duplicated.deck?.slides.map((slide) => slide.label)).toEqual(['Opener', 'Product', 'Product']);
    expect(duplicated.deck?.slides.at(-1)?.templateId).toBe(product.id);
    expect(validatePitchDeckContinuity(duplicated)).toEqual([]);
  });

  it('allows repeated deck appends beyond forty seconds without truncating the film', () => {
    const opener = TEMPLATES.find((template) => template.id === PITCH_DECK_START_TEMPLATE_ID)!;
    const product = TEMPLATES.find((template) => template.id === 'gl-hotkey')!;
    let scene = startPitchDeckScene(opener.scene, opener);

    for (let i = 0; i < 6; i += 1) {
      scene = appendPitchDeckScene(scene, product, product.scene);
    }

    expect(scene.duration).toBe(43.5);
    expect(scene.deck?.slides.map((slide) => slide.start)).toEqual([0, 6.5, 12.5, 18.5, 24.5, 30.5, 36.5]);
    expect(scene.deck?.slides.map((slide) => slide.duration)).toEqual([6.5, 6, 6, 6, 6, 6, 7]);
    expect(validatePitchDeckContinuity(scene)).toEqual([]);
  });

  it('reorders a deck slide by retiming its edited entities instead of regenerating them', () => {
    const moved = movePitchDeckSlide(structuralDeckScene(), 'product-2', -1);
    expect(moved).toBeTruthy();

    expect(moved!.deck?.slides.map((slide) => `${slide.id}:${slide.start}-${slide.duration}`)).toEqual([
      'product-2:0-4',
      'opener-1:4-5',
      'proof-3:9-6',
    ]);
    const product = moved!.entities.find((entity) => entity.id === 'product-title');
    expect(product).toEqual(
      expect.objectContaining({
        text: 'Edited product copy',
        in: 0,
        out: 4,
        deckSlideId: 'product-2',
      })
    );
    expect(product?.animations?.[0].keyframes.map((keyframe) => keyframe.t)).toEqual([0.2, 3.4]);
    expect(product?.sounds?.[0].t).toBe(0.5);
    expect(validatePitchDeckContinuity(moved!)).toEqual([]);
  });

  it('deletes a deck slide and shifts the remaining edited content left', () => {
    const deleted = deletePitchDeckSlide(structuralDeckScene(), 'product-2');
    expect(deleted).toBeTruthy();

    expect(deleted!.duration).toBe(11);
    expect(deleted!.deck?.slides.map((slide) => `${slide.id}:${slide.start}-${slide.duration}`)).toEqual([
      'opener-1:0-5',
      'proof-3:5-6',
    ]);
    expect(deleted!.entities.some((entity) => entity.id === 'product-title')).toBe(false);
    const proof = deleted!.entities.find((entity) => entity.id === 'proof-title');
    expect(proof).toEqual(expect.objectContaining({ in: 5, out: 11, deckSlideId: 'proof-3' }));
    expect(proof?.animations?.[0].keyframes.map((keyframe) => keyframe.t)).toEqual([5.3, 10.2]);
    expect(validatePitchDeckContinuity(deleted!)).toEqual([]);
  });

  it('resizes a deck slide by reflowing boundaries and preserving edited content', () => {
    const grown = resizePitchDeckSlide(structuralDeckScene(), 'product-2', 5.5);
    expect(grown).toBeTruthy();

    expect(grown!.duration).toBe(16.5);
    expect(grown!.deck?.slides.map((slide) => `${slide.id}:${slide.start}-${slide.duration}`)).toEqual([
      'opener-1:0-5',
      'product-2:5-5.5',
      'proof-3:10.5-6',
    ]);
    const grownProduct = grown!.entities.find((entity) => entity.id === 'product-title');
    expect(grownProduct).toEqual(expect.objectContaining({ text: 'Edited product copy', in: 5, out: 9, deckSlideId: 'product-2' }));
    expect(grownProduct?.animations?.[0].keyframes.map((keyframe) => keyframe.t)).toEqual([5.2, 8.4]);
    expect(grownProduct?.sounds?.[0].t).toBe(5.5);
    const grownProof = grown!.entities.find((entity) => entity.id === 'proof-title');
    expect(grownProof).toEqual(expect.objectContaining({ in: 10.5, out: 16.5, deckSlideId: 'proof-3' }));
    expect(grownProof?.animations?.[0].keyframes.map((keyframe) => keyframe.t)).toEqual([10.8, 15.7]);
    expect(validatePitchDeckContinuity(grown!)).toEqual([]);

    const shrunk = resizePitchDeckSlide(structuralDeckScene(), 'product-2', 2.5);
    expect(shrunk).toBeTruthy();
    expect(shrunk!.duration).toBe(13.5);
    expect(shrunk!.deck?.slides.map((slide) => `${slide.id}:${slide.start}-${slide.duration}`)).toEqual([
      'opener-1:0-5',
      'product-2:5-2.5',
      'proof-3:7.5-6',
    ]);
    const shrunkProduct = shrunk!.entities.find((entity) => entity.id === 'product-title');
    expect(shrunkProduct).toEqual(expect.objectContaining({ in: 5, out: 7.5, deckSlideId: 'product-2' }));
    expect(shrunkProduct?.animations?.[0].keyframes.map((keyframe) => keyframe.t)).toEqual([5.2]);
    expect(shrunkProduct?.sounds?.[0].t).toBe(5.5);
    const shrunkProof = shrunk!.entities.find((entity) => entity.id === 'proof-title');
    expect(shrunkProof).toEqual(expect.objectContaining({ in: 7.5, out: 13.5, deckSlideId: 'proof-3' }));
    expect(shrunkProof?.animations?.[0].keyframes.map((keyframe) => keyframe.t)).toEqual([7.8, 12.7]);
    expect(validatePitchDeckContinuity(shrunk!)).toEqual([]);
  });

  it('carries an edited actor clone into the next slide with shifted timing', () => {
    const carried = carryEntitiesToNextSlide(structuralDeckScene(), ['product-title'], 5.4);
    expect(carried).toBeTruthy();

    const source = carried!.scene.entities.find((entity) => entity.id === 'product-title');
    const clone = carried!.scene.entities.find((entity) => entity.id === 'product-title-carry');

    expect(carried!.targetSlideId).toBe('proof-3');
    expect(carried!.carriedIds).toEqual(['product-title-carry']);
    expect(source).toEqual(expect.objectContaining({ actorId: 'actor-product-title', deckSlideId: 'product-2', in: 5, out: 9 }));
    expect(source?.animations?.[0].keyframes.map((keyframe) => keyframe.t)).toEqual([5.2, 8.4]);
    expect(clone).toEqual(
      expect.objectContaining({
        id: 'product-title-carry',
        name: 'product-title carry',
        text: 'Edited product copy',
        actorId: 'actor-product-title',
        deckSlideId: 'proof-3',
        in: 9,
        out: 13,
      })
    );
    expect(clone?.animations?.[0].keyframes.map((keyframe) => keyframe.t)).toEqual([9.2, 12.4]);
    expect(clone?.sounds?.[0].t).toBe(9.5);
    expect(carried!.scene.entities.find((entity) => entity.id === 'proof-title')?.text).toBe('Proof');
  });

  it('carries an edited actor through all remaining slides without duplicating covered slides', () => {
    const scene: Scene = {
      ...structuralDeckScene(),
      duration: 18,
      deck: {
        kind: 'pitch',
        slides: [
          ...structuralDeckScene().deck!.slides,
          { id: 'close-4', label: 'Close', role: 'Ask', templateId: 'tc-end-card', start: 15, duration: 3 },
        ],
      },
      entities: [
        ...structuralDeckScene().entities,
        {
          id: 'close-title',
          type: 'text',
          deckSlideId: 'close-4',
          x: 960,
          y: 540,
          text: 'Close',
          fontSize: 80,
          fill: '#FFFFFF',
          in: 15,
          out: 18,
        },
      ],
    };
    const carried = carryEntitiesToRemainingSlides(scene, ['product-title'], 5.4);
    expect(carried).toBeTruthy();

    const source = carried!.scene.entities.find((entity) => entity.id === 'product-title');
    const proofClone = carried!.scene.entities.find((entity) => entity.id === 'product-title-carry');
    const closeClone = carried!.scene.entities.find((entity) => entity.id === 'product-title-carry-2');

    expect(carried!.targetSlideId).toBe('proof-3');
    expect(carried!.targetSlideIds).toEqual(['proof-3', 'close-4']);
    expect(carried!.carriedIds).toEqual(['product-title-carry', 'product-title-carry-2']);
    expect(source).toEqual(expect.objectContaining({ actorId: 'actor-product-title', deckSlideId: 'product-2', in: 5, out: 9 }));
    expect(proofClone).toEqual(expect.objectContaining({ actorId: 'actor-product-title', deckSlideId: 'proof-3', in: 9, out: 13 }));
    expect(proofClone?.animations?.[0].keyframes.map((keyframe) => keyframe.t)).toEqual([9.2, 12.4]);
    expect(proofClone?.sounds?.[0].t).toBe(9.5);
    expect(closeClone).toEqual(expect.objectContaining({ actorId: 'actor-product-title', deckSlideId: 'close-4', in: 15, out: 18 }));
    expect(closeClone?.animations?.[0].keyframes.map((keyframe) => keyframe.t)).toEqual([15.2]);
    expect(closeClone?.sounds?.[0].t).toBe(15.5);

    const duplicate = carryEntitiesToRemainingSlides(carried!.scene, ['product-title'], 5.4);
    expect(duplicate).toBeNull();
  });

  it('links and unlinks existing top-level deck clips without cloning or retiming them', () => {
    const scene: Scene = {
      ...structuralDeckScene(),
      entities: structuralDeckScene().entities.map((entity) =>
        entity.id === 'proof-title' ? { ...entity, name: 'product-title', x: 972, y: 430 } : entity
      ),
    };

    const linked = linkDeckActors(scene, ['product-title', 'proof-title'], 'actor-product-title');
    expect(linked).toBeTruthy();
    expect(linked?.actorId).toBe('actor-product-title');
    expect(linked?.linkedIds).toEqual(['product-title', 'proof-title']);
    expect(linked?.scene.entities).toHaveLength(scene.entities.length);
    expect(linked?.scene.entities.find((entity) => entity.id === 'product-title')).toEqual(
      expect.objectContaining({ actorId: 'actor-product-title', deckSlideId: 'product-2', in: 5, out: 9 })
    );
    expect(linked?.scene.entities.find((entity) => entity.id === 'proof-title')).toEqual(
      expect.objectContaining({ actorId: 'actor-product-title', deckSlideId: 'proof-3', in: 9, out: 15 })
    );

    const unlinked = unlinkDeckActors(linked!.scene, ['proof-title']);
    expect(unlinked).toBeTruthy();
    expect(unlinked?.unlinkedIds).toEqual(['proof-title']);
    expect(unlinked?.scene.entities.find((entity) => entity.id === 'product-title')?.actorId).toBe('actor-product-title');
    expect(unlinked?.scene.entities.find((entity) => entity.id === 'proof-title')?.actorId).toBeUndefined();

    expect(linkDeckActors(scene, ['group:child', 'proof-title'], 'actor-child')).toBeNull();
  });

  it('resolves top-level actor lanes from existing deck clips', () => {
    const base = structuralDeckScene();
    const scene: Scene = {
      ...base,
      entities: [
        { ...base.entities[0], actorId: 'actor-opener' },
        { ...base.entities[1], actorId: 'actor-product-title' },
        { ...base.entities[2], name: 'Product title carry', actorId: 'actor-product-title', out: undefined },
        {
          id: 'group-with-child-actor',
          type: 'group',
          x: 0,
          y: 0,
          deckSlideId: 'proof-3',
          children: [{ id: 'child-logo', type: 'circle', actorId: 'actor-child', x: 10, y: 10, radius: 4 }],
        },
      ],
    };

    expect(resolveActorLanes(scene)).toEqual([
      {
        actorId: 'actor-opener',
        label: 'opener-title',
        start: 0,
        end: 4.8,
        clips: [
          expect.objectContaining({
            id: 'opener-title',
            slideLabel: 'Opener',
            start: 0,
            end: 4.8,
          }),
        ],
      },
      {
        actorId: 'actor-product-title',
        label: 'product-title',
        start: 5,
        end: 15,
        clips: [
          expect.objectContaining({
            id: 'product-title',
            slideId: 'product-2',
            slideLabel: 'Product',
            start: 5,
            end: 9,
          }),
          expect.objectContaining({
            id: 'proof-title',
            name: 'Product title carry',
            slideId: 'proof-3',
            slideLabel: 'Proof',
            start: 9,
            end: 15,
          }),
        ],
      },
    ]);
  });

  it('reports continuity issues before destructive deck editing is allowed', () => {
    const opener = TEMPLATES.find((template) => template.id === PITCH_DECK_START_TEMPLATE_ID)!;
    const started = startPitchDeckScene(opener.scene, opener);
    const broken = {
      ...started,
      duration: 6,
      deck: {
        kind: 'pitch' as const,
        slides: [
          { id: 'slide-1', label: 'One', role: 'Thesis', templateId: opener.id, start: 0, duration: 2 },
          { id: 'slide-1', label: 'Two', role: 'Proof', templateId: opener.id, start: 3, duration: 1 },
        ],
      },
      entities: [
        {
          id: 'group',
          type: 'group' as const,
          x: 0,
          y: 0,
          children: [
            {
              id: 'child',
              type: 'circle' as const,
              x: 10,
              y: 10,
              radius: 8,
              sounds: [{ effect: 'pop' as const, t: 6.4 }],
              animations: [{ property: 'opacity', keyframes: [{ t: 6.3, value: 1 }] }],
            },
          ],
        },
      ],
    };

    expect(validatePitchDeckContinuity(broken).map((issue) => issue.code)).toEqual([
      'duplicate-slide-id',
      'non-contiguous-start',
      'duration-mismatch',
      'keyframe-out-of-bounds',
      'sound-out-of-bounds',
    ]);
  });
});
