import { describe, expect, it } from 'vitest';
import { TEMPLATES } from './index';
import { TEMPLATE_INTENTS, getTemplateIntent, templateMatchesIntent } from './intent';
import { EXPORT_PRESETS } from '../export/presets';

describe('template intent metadata', () => {
  it('assigns every bundled template to a user-facing intent', () => {
    const intentIds = new Set(TEMPLATE_INTENTS.map((intent) => intent.id));
    const missing = TEMPLATES.filter((template) => !intentIds.has(getTemplateIntent(template).id));

    expect(missing).toEqual([]);
  });

  it('keeps every intent filter populated', () => {
    const counts = Object.fromEntries(
      TEMPLATE_INTENTS.map((intent) => [
        intent.id,
        TEMPLATES.filter((template) => templateMatchesIntent(template, intent.id)).length,
      ])
    );

    expect(counts).toMatchObject({
      'logo-reveal': expect.any(Number),
      'title-card': expect.any(Number),
      'product-ui': expect.any(Number),
      launch: expect.any(Number),
      explainer: expect.any(Number),
      'ambient-loop': expect.any(Number),
    });
    expect(Object.values(counts).every((count) => count > 0)).toBe(true);
  });

  it('maps mission-critical starters to the expected outcome', () => {
    const byId = new Map(TEMPLATES.map((template) => [template.id, template]));

    expect(getTemplateIntent(byId.get('lg-dot-assembly')!).id).toBe('logo-reveal');
    expect(getTemplateIntent(byId.get('tc-kicker-headline')!).id).toBe('title-card');
    expect(getTemplateIntent(byId.get('gl-hotkey')!).id).toBe('product-ui');
    expect(getTemplateIntent(byId.get('bp-system-map')!).id).toBe('explainer');
    expect(getTemplateIntent(byId.get('presence')!).id).toBe('ambient-loop');
  });

  it('exposes edit guidance and export hints for each template', () => {
    const incomplete = TEMPLATES.filter((template) => {
      const intent = getTemplateIntent(template);
      return !intent.bestFor || !intent.exportHint || !intent.recommendedExportPresetId || intent.editFocus.length < 2;
    });

    expect(incomplete).toEqual([]);
  });

  it('points every recommended export preset at a real export preset', () => {
    const presetIds = new Set(EXPORT_PRESETS.map((preset) => preset.id));
    const missing = TEMPLATES.filter((template) => !presetIds.has(getTemplateIntent(template).recommendedExportPresetId));

    expect(missing).toEqual([]);
  });
});
