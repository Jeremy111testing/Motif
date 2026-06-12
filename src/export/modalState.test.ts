import { describe, expect, it } from 'vitest';
import type { Scene } from '../engine/types';
import {
  applyExportPreset,
  artifactPlanForSettings,
  changeExportFormat,
  changeExportFps,
  changeExportLoop,
  changeExportScale,
  initialExportModalSettings,
  markExportSucceeded,
  useCanvasExportSize,
} from './modalState';
import type { ExportDownloadResult } from './plan';

const scene: Scene = {
  name: 'Receipt Test',
  width: 1920,
  height: 1080,
  duration: 7,
  fps: 60,
  background: '#0A0A0B',
  entities: [],
};

describe('export modal state', () => {
  function downloaded(receipt: ReturnType<typeof artifactPlanForSettings>): ExportDownloadResult {
    return { ...receipt, mimeType: 'application/test', size: 2048 };
  }

  it('starts from the first preset without a stale receipt', () => {
    const settings = initialExportModalSettings(scene);

    expect(settings).toMatchObject({
      presetId: 'native-mp4',
      format: 'mp4',
      fps: 30,
      scale: 1,
      loop: false,
      receipt: null,
    });
  });

  it('starts from a preferred template preset when one is provided', () => {
    expect(initialExportModalSettings(scene, 'square-post')).toMatchObject({
      presetId: 'square-post',
      format: 'mp4',
      output: { width: 1080, height: 1080, fit: 'contain' },
      loop: true,
      receipt: null,
    });
  });

  it('falls back safely when a preferred template preset is unknown', () => {
    expect(initialExportModalSettings(scene, 'not-a-preset')).toMatchObject({
      presetId: 'native-mp4',
      format: 'mp4',
      output: undefined,
      loop: false,
      receipt: null,
    });
  });

  it('sets a receipt after success and clears it when a preset changes', () => {
    const settings = initialExportModalSettings(scene);
    const receipt = artifactPlanForSettings(scene, 0, settings);
    const succeeded = markExportSucceeded(settings, downloaded(receipt));

    expect(succeeded.receipt?.filename).toBe('receipt-test.mp4');

    const next = applyExportPreset(scene, succeeded, 'social-vertical');
    expect(next).toMatchObject({
      presetId: 'social-vertical',
      format: 'mp4',
      output: { width: 1080, height: 1920, fit: 'contain' },
      loop: true,
      receipt: null,
    });
  });

  it('clears receipts for every manual export setting change', () => {
    const settings = markExportSucceeded(
      applyExportPreset(scene, initialExportModalSettings(scene), 'social-vertical'),
      downloaded(artifactPlanForSettings(scene, 0, initialExportModalSettings(scene)))
    );

    expect(settings.receipt).not.toBeNull();
    expect(changeExportFormat(settings, 'json')).toMatchObject({ presetId: 'custom', format: 'json', output: undefined, receipt: null });
    expect(changeExportFps(settings, 60)).toMatchObject({ presetId: 'custom', fps: 60, receipt: null });
    expect(changeExportScale(settings, 0.5)).toMatchObject({ presetId: 'custom', scale: 0.5, receipt: null });
    expect(useCanvasExportSize(settings)).toMatchObject({ presetId: 'custom', output: undefined, scale: 1, receipt: null });
    expect(changeExportLoop(settings, false)).toMatchObject({ presetId: 'custom', loop: false, receipt: null });
  });

  it('plans PNG receipts with the current playhead time', () => {
    const settings = changeExportFormat(initialExportModalSettings(scene), 'png');
    const receipt = artifactPlanForSettings(scene, 1.25, settings);

    expect(receipt).toMatchObject({
      filename: 'receipt-test-1.25s.png',
      width: 1920,
      height: 1080,
      kind: 'png',
    });
  });
});
