import { describe, expect, it } from 'vitest';
import { EXPORT_PRESETS, resolveExportPlan } from './presets';
import type { Scene } from '../engine/types';

const scene: Scene = {
  name: 'Preset test',
  width: 1440,
  height: 900,
  duration: 4,
  fps: 60,
  background: '#0A0A0B',
  entities: [],
};

describe('export presets', () => {
  it('keeps preset ids unique', () => {
    const ids = EXPORT_PRESETS.map((preset) => preset.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('resolves native presets to the current scene dimensions', () => {
    expect(resolveExportPlan(scene, 'native-mp4')).toMatchObject({
      format: 'mp4',
      fps: 30,
      loop: false,
      output: undefined,
      width: 1440,
      height: 900,
    });
    expect(resolveExportPlan(scene, 'web-loop')).toMatchObject({
      format: 'webm',
      fps: 60,
      loop: true,
      output: undefined,
      width: 1440,
      height: 900,
    });
  });

  it('resolves platform presets to destination-ready dimensions', () => {
    expect(resolveExportPlan(scene, 'social-vertical')).toMatchObject({
      format: 'mp4',
      fps: 30,
      loop: true,
      output: { width: 1080, height: 1920, fit: 'contain' },
      width: 1080,
      height: 1920,
    });
    expect(resolveExportPlan(scene, 'square-post')).toMatchObject({
      output: { width: 1080, height: 1080, fit: 'contain' },
      width: 1080,
      height: 1080,
    });
    expect(resolveExportPlan(scene, 'hd-product')).toMatchObject({
      loop: false,
      output: { width: 1920, height: 1080, fit: 'contain' },
      width: 1920,
      height: 1080,
    });
  });

  it('keeps MP4 fixed-size presets on even dimensions', () => {
    const fixedMp4 = EXPORT_PRESETS.filter((preset) => preset.format === 'mp4' && preset.output !== 'native');
    expect(fixedMp4.length).toBeGreaterThan(0);
    for (const preset of fixedMp4) {
      if (preset.output === 'native') continue;
      expect(preset.output.width % 2).toBe(0);
      expect(preset.output.height % 2).toBe(0);
    }
  });

  it('falls back safely for unknown preset ids', () => {
    const plan = resolveExportPlan(scene, 'not-a-preset');
    expect(plan.preset.id).toBe('native-mp4');
    expect(plan.width).toBe(scene.width);
    expect(plan.height).toBe(scene.height);
  });
});
