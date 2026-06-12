import type { Scene } from '../engine/types';
import { type ExportArtifactPlan, type ExportDownloadResult, resolveExportArtifactPlan } from './plan';
import { EXPORT_PRESETS, resolveExportPlan, type ExportFormat, type ExportOutput } from './presets';

export const CUSTOM_EXPORT_PRESET_ID = 'custom';

export interface ExportModalSettings {
  presetId: string;
  format: ExportFormat;
  fps: 30 | 60;
  scale: number;
  output: ExportOutput | undefined;
  loop: boolean;
  receipt: ExportDownloadResult | null;
}

export function initialExportModalSettings(scene: Scene, preferredPresetId?: string | null): ExportModalSettings {
  const plan = resolveExportPlan(scene, preferredPresetId ?? EXPORT_PRESETS[0].id);
  return {
    presetId: plan.preset.id,
    format: plan.format,
    fps: plan.fps,
    scale: 1,
    output: plan.output,
    loop: plan.loop,
    receipt: null,
  };
}

export function artifactPlanForSettings(scene: Scene, time: number, settings: ExportModalSettings): ExportArtifactPlan {
  return resolveExportArtifactPlan({
    scene,
    format: settings.format,
    scale: settings.output ? 1 : settings.scale,
    fps: settings.fps,
    output: settings.output,
    loop: settings.loop,
    time,
  });
}

export function applyExportPreset(scene: Scene, _settings: ExportModalSettings, presetId: string): ExportModalSettings {
  const plan = resolveExportPlan(scene, presetId);
  return {
    presetId: plan.preset.id,
    format: plan.format,
    fps: plan.fps,
    scale: 1,
    output: plan.output,
    loop: plan.loop,
    receipt: null,
  };
}

export function changeExportFormat(settings: ExportModalSettings, format: ExportFormat): ExportModalSettings {
  return {
    ...settings,
    presetId: CUSTOM_EXPORT_PRESET_ID,
    format,
    output: format === 'png' || format === 'json' ? undefined : settings.output,
    receipt: null,
  };
}

export function changeExportFps(settings: ExportModalSettings, fps: 30 | 60): ExportModalSettings {
  return { ...settings, presetId: CUSTOM_EXPORT_PRESET_ID, fps, receipt: null };
}

export function changeExportScale(settings: ExportModalSettings, scale: number): ExportModalSettings {
  return { ...settings, presetId: CUSTOM_EXPORT_PRESET_ID, scale, receipt: null };
}

export function useCanvasExportSize(settings: ExportModalSettings): ExportModalSettings {
  return { ...settings, presetId: CUSTOM_EXPORT_PRESET_ID, output: undefined, scale: 1, receipt: null };
}

export function changeExportLoop(settings: ExportModalSettings, loop: boolean): ExportModalSettings {
  return { ...settings, presetId: CUSTOM_EXPORT_PRESET_ID, loop, receipt: null };
}

export function markExportSucceeded(settings: ExportModalSettings, receipt: ExportDownloadResult): ExportModalSettings {
  return { ...settings, receipt };
}
