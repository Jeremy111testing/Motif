import { describe, expect, it } from 'vitest';
import type { Scene } from '../engine/types';
import type { Template } from '../templates';
import { buildAssistContext, buildAssistTrustCapsule, resolveAssistEditSelection } from './context';

const scene: Scene = {
  name: 'Assist Scene',
  width: 1080,
  height: 1920,
  duration: 4,
  fps: 60,
  background: 'transparent',
  palette: ['#D97757', '#4D9FFF'],
  defaultEase: 'quintOut',
  audio: { theme: 'air', auto: true },
  entities: [{ id: 'headline', name: 'Headline', type: 'text', x: 540, y: 900, text: 'Launch' }],
};

const template: Template = {
  id: 'lg-dot-assembly',
  label: 'Dot Assembly',
  category: 'Logo reveals',
  vibe: 'warm',
  tagline: 'Scattered points sweep in and assemble into the logo',
  scene: {
    ...scene,
    entities: [{ id: 'logo', type: 'image', x: 540, y: 900, logoSlot: true }],
  },
};

describe('buildAssistContext', () => {
  it('keeps source template, selection, timeline, and scene defaults for edit mode', () => {
    const context = buildAssistContext({
      mode: 'edit',
      scene,
      sourceTemplate: template,
      primarySelection: 'headline',
      selectedIds: [],
      selectedKeyframes: [{ entityId: 'headline', property: 'y', index: 1 }],
      selectedCue: null,
      playhead: 1.23456,
      loop: true,
      loopMode: 'bounce',
      brandKit: {
        name: 'Signal Labs',
        palette: ['#111111', '#FF3366'],
        headingFont: 'serif',
        bodyFont: 'mono',
        logo: 'data:image/png;base64,logo',
        updatedAt: 1,
      },
    });

    expect(context.workspace).toMatchObject({ width: 1080, height: 1920, aspectPreset: 'vertical' });
    expect(context.sourceTemplate).toMatchObject({
      id: 'lg-dot-assembly',
      label: 'Dot Assembly',
      intent: 'logo-reveal',
      hasLogoSlot: true,
    });
    expect(context.primarySelection).toBe('headline');
    expect(context.selectedIds).toEqual(['headline']);
    expect(context.selectedKeyframes).toEqual([{ entityId: 'headline', property: 'y', index: 1 }]);
    expect(context.playhead).toBe(1.235);
    expect(context.sceneDefaults).toMatchObject({ palette: ['#D97757', '#4D9FFF'], defaultEase: 'quintOut' });
    expect(context.sceneDefaults.brandKit).toMatchObject({ name: 'Signal Labs', headingFont: 'serif', hasLogo: true });
  });

  it('does not send edit scope or source template for new-scene mode', () => {
    const context = buildAssistContext({
      mode: 'new',
      scene,
      sourceTemplate: template,
      primarySelection: 'headline',
      selectedIds: ['headline'],
      selectedKeyframes: [{ entityId: 'headline', property: 'y', index: 1 }],
      selectedCue: { entityId: 'headline', index: 0 },
      playhead: 2,
      loop: false,
      loopMode: 'wrap',
    });

    expect(context.sourceTemplate).toBeNull();
    expect(context.primarySelection).toBeNull();
    expect(context.selectedIds).toEqual([]);
    expect(context.selectedKeyframes).toEqual([]);
    expect(context.selectedCue).toBeNull();
    expect(context.actorLanes).toBeUndefined();
  });

  it('adds active pitch deck slide context for edit mode', () => {
    const context = buildAssistContext({
      mode: 'edit',
      scene: {
        ...scene,
        duration: 12,
        deck: {
          kind: 'pitch',
          slides: [
            { id: 'opener-1', label: 'Opener', role: 'Thesis', templateId: 'tc-kicker-headline', start: 0, duration: 5 },
            { id: 'product-2', label: 'Product', role: 'Demo beat', templateId: 'gl-hotkey', start: 5, duration: 7 },
          ],
        },
      },
      sourceTemplate: null,
      primarySelection: null,
      selectedIds: [],
      selectedKeyframes: [],
      selectedCue: null,
      playhead: 6.25,
      loop: true,
      loopMode: 'bounce',
    });

    expect(context.deck).toMatchObject({
      kind: 'pitch',
      activeSlideId: 'product-2',
      activeSlide: { label: 'Product', role: 'Demo beat' },
    });
    expect(context.deck?.slides).toHaveLength(2);
  });

  it('adds compact actor lane context for edit mode deck scenes', () => {
    const context = buildAssistContext({
      mode: 'edit',
      scene: {
        ...scene,
        duration: 12,
        deck: {
          kind: 'pitch',
          slides: [
            { id: 'opener-1', label: 'Opener', role: 'Thesis', templateId: 'tc-kicker-headline', start: 0, duration: 5 },
            { id: 'product-2', label: 'Product', role: 'Demo beat', templateId: 'gl-hotkey', start: 5, duration: 7 },
          ],
        },
        entities: [
          { id: 'mark-a', name: 'Product mark', type: 'circle', actorId: 'actor-product-mark', deckSlideId: 'opener-1', x: 40, y: 40, radius: 10, in: 0, out: 5 },
          { id: 'mark-b', name: 'Product mark carry', type: 'circle', actorId: 'actor-product-mark', deckSlideId: 'product-2', x: 44, y: 44, radius: 10, in: 5, out: 12 },
        ],
      },
      sourceTemplate: null,
      primarySelection: 'mark-b',
      selectedIds: [],
      selectedKeyframes: [],
      selectedCue: null,
      playhead: 6.25,
      loop: true,
      loopMode: 'bounce',
    });

    expect(context.actorLanes).toEqual([
      {
        actorId: 'actor-product-mark',
        label: 'Product mark',
        clips: [
          expect.objectContaining({ id: 'mark-a', slideLabel: 'Opener', selected: false, active: false }),
          expect.objectContaining({ id: 'mark-b', slideLabel: 'Product', selected: true, active: true }),
        ],
      },
    ]);
  });
});

describe('buildAssistTrustCapsule', () => {
  it('turns hidden Assist context into visible trust chips and action prompts', () => {
    const context = buildAssistContext({
      mode: 'edit',
      scene,
      sourceTemplate: template,
      primarySelection: 'headline',
      selectedIds: ['headline'],
      selectedKeyframes: [],
      selectedCue: null,
      playhead: 1.2,
      loop: true,
      loopMode: 'bounce',
    });

    const capsule = buildAssistTrustCapsule({
      context,
      mode: 'edit',
      providerStatus: {
        mode: 'playback',
        label: 'Playback demo',
        ready: true,
        verified: false,
        tone: 'warn',
        detail: 'Runs a local replay fixture. No network request, live provider, or provider key is used.',
      },
      modelLabel: 'Fable 5 (best)',
    });

    expect(capsule.status).toBe('Playback demo: no network');
    expect(capsule.detail).toContain('No network request');
    expect(capsule.chips).toEqual(
      expect.arrayContaining([
        { label: 'AI', value: 'Playback demo / Fable 5 (best)', tone: 'warn' },
        { label: 'Template', value: 'Dot Assembly' },
        { label: 'Intent', value: 'logo-reveal' },
        { label: 'Selection', value: '1 layer' },
        { label: 'Canvas', value: '1080x1920 vertical' },
        { label: 'Brand', value: 'No kit' },
      ])
    );
    expect(capsule.actions).toEqual(expect.arrayContaining(['Upload logo', 'Tune reveal timing', 'Use brand palette']));
  });

  it('surfaces deck slide chips and critique actions', () => {
    const context = buildAssistContext({
      mode: 'edit',
      scene: {
        ...scene,
        duration: 12,
        deck: {
          kind: 'pitch',
          slides: [
            { id: 'opener-1', label: 'Opener', role: 'Thesis', templateId: 'tc-kicker-headline', start: 0, duration: 5 },
            { id: 'product-2', label: 'Product', role: 'Demo beat', templateId: 'gl-hotkey', start: 5, duration: 7 },
          ],
        },
      },
      sourceTemplate: null,
      primarySelection: null,
      selectedIds: [],
      selectedKeyframes: [],
      selectedCue: null,
      playhead: 6.25,
      loop: true,
      loopMode: 'bounce',
    });

    const capsule = buildAssistTrustCapsule({
      context,
      mode: 'edit',
      providerStatus: {
        mode: 'playback',
        label: 'Playback demo',
        ready: true,
        verified: false,
        tone: 'warn',
        detail: 'Runs a local replay fixture.',
      },
      modelLabel: 'Fable 5 (best)',
    });

    expect(capsule.chips).toEqual(expect.arrayContaining([{ label: 'Deck', value: '2 slides' }, { label: 'Slide', value: 'Product' }]));
    expect(capsule.actions).toEqual(expect.arrayContaining(['Critique Product slide', 'Tune deck rhythm']));
  });

  it('surfaces actor lane trust chips and review actions', () => {
    const context = {
      ...buildAssistContext({
        mode: 'edit',
        scene,
        sourceTemplate: null,
        primarySelection: null,
        selectedIds: [],
        selectedKeyframes: [],
        selectedCue: null,
        playhead: 1.2,
        loop: true,
        loopMode: 'bounce',
      }),
      actorLanes: [
        {
          actorId: 'actor-product-mark',
          label: 'Product mark',
          clips: [
            { id: 'mark-a', name: 'Product mark', slideId: 'one', slideLabel: 'One', start: 0, end: 2, selected: false, active: true },
            { id: 'mark-b', name: 'Product mark carry', slideId: 'two', slideLabel: 'Two', start: 2, end: 4, selected: false, active: false },
          ],
        },
      ],
    };

    const capsule = buildAssistTrustCapsule({
      context,
      mode: 'edit',
      providerStatus: {
        mode: 'playback',
        label: 'Playback demo',
        ready: true,
        verified: false,
        tone: 'warn',
        detail: 'Runs a local replay fixture.',
      },
      modelLabel: 'Fable 5 (best)',
    });

    expect(capsule.chips).toEqual(expect.arrayContaining([{ label: 'Actors', value: '1 lane / 2 clips' }]));
    expect(capsule.actions).toContain('Review actor continuity');
  });
});

describe('resolveAssistEditSelection', () => {
  const labels = new Map([
    ['headline', 'Headline'],
    ['logo', 'Logo'],
  ]);
  const entityLabel = (id: string) => labels.get(id) ?? null;

  it('keeps the primary selected layer when the AI response preserves it', () => {
    expect(
      resolveAssistEditSelection({
        beforeSelected: ['logo', 'headline'],
        primarySelection: 'logo',
        entityLabel,
      })
    ).toEqual({
      survivingIds: ['logo', 'headline'],
      storeSelectedIds: ['headline', 'logo'],
      primaryId: 'logo',
      receipt: 'Updated selected layer: Logo',
    });
  });

  it('falls back to the last surviving layer when the primary is removed', () => {
    expect(
      resolveAssistEditSelection({
        beforeSelected: ['missing', 'headline'],
        primarySelection: 'missing',
        entityLabel,
      })
    ).toEqual({
      survivingIds: ['headline'],
      storeSelectedIds: ['headline'],
      primaryId: 'headline',
      receipt: 'Updated selected layer: Headline',
    });
  });

  it('reports when the previous selection was removed', () => {
    expect(
      resolveAssistEditSelection({
        beforeSelected: ['missing'],
        primarySelection: 'missing',
        entityLabel,
      })
    ).toEqual({
      survivingIds: [],
      storeSelectedIds: [],
      primaryId: null,
      receipt: 'Scene updated; previous selection was removed.',
    });
  });

  it('keeps whole-scene edit receipts plain when nothing was selected', () => {
    expect(
      resolveAssistEditSelection({
        beforeSelected: [],
        primarySelection: null,
        entityLabel,
      })
    ).toEqual({
      survivingIds: [],
      storeSelectedIds: [],
      primaryId: null,
      receipt: 'Scene updated.',
    });
  });
});
