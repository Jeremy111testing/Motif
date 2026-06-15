import type { Scene } from '../engine/types';

export type ExportFormat = 'mp4' | 'webm' | 'png-seq' | 'png' | 'json';
export type ExportFit = 'contain' | 'cover';

export interface ExportOutput {
  width: number;
  height: number;
  fit: ExportFit;
}

export interface ExportPreset {
  id: string;
  label: string;
  detail: string;
  format: ExportFormat;
  fps: 30 | 60;
  loop: boolean;
  output: 'native' | ExportOutput;
}

export interface ExportPlan {
  preset: ExportPreset;
  format: ExportFormat;
  fps: 30 | 60;
  loop: boolean;
  output: ExportOutput | undefined;
  width: number;
  height: number;
}

export const EXPORT_PRESETS: ExportPreset[] = [
  {
    id: 'native-mp4',
    label: 'Native MP4',
    detail: 'Match the current canvas for a clean product reveal or deck embed.',
    format: 'mp4',
    fps: 30,
    loop: false,
    output: 'native',
  },
  {
    id: 'social-vertical',
    label: 'Social Vertical',
    detail: '1080x1920 MP4 for Reels, Shorts, TikTok, and phone-first launches.',
    format: 'mp4',
    fps: 30,
    loop: true,
    output: { width: 1080, height: 1920, fit: 'contain' },
  },
  {
    id: 'square-post',
    label: 'Square Post',
    detail: '1080x1080 looping MP4 for feeds and announcement posts.',
    format: 'mp4',
    fps: 30,
    loop: true,
    output: { width: 1080, height: 1080, fit: 'contain' },
  },
  {
    id: 'hd-product',
    label: 'HD Product Demo',
    detail: '1920x1080 MP4 for websites, launch decks, and investor updates.',
    format: 'mp4',
    fps: 30,
    loop: false,
    output: { width: 1920, height: 1080, fit: 'contain' },
  },
  {
    id: 'qhd-1440',
    label: '1440p QHD',
    detail: '2560x1440 MP4, a crisp middle ground between 1080p and 4K.',
    format: 'mp4',
    fps: 30,
    loop: false,
    output: { width: 2560, height: 1440, fit: 'contain' },
  },
  {
    id: 'uhd-4k',
    label: '4K Master',
    detail: '3840x2160 MP4 for high-resolution launches, hero embeds, and archival masters.',
    format: 'mp4',
    fps: 30,
    loop: false,
    output: { width: 3840, height: 2160, fit: 'contain' },
  },
  {
    id: 'web-loop',
    label: 'Web Loop',
    detail: 'Native WebM at 60 fps for lightweight website motion.',
    format: 'webm',
    fps: 60,
    loop: true,
    output: 'native',
  },
  {
    id: 'alpha-frames',
    label: 'Transparent PNG Sequence',
    detail: 'Native PNG sequence for compositing; transparent scenes keep alpha.',
    format: 'png-seq',
    fps: 60,
    loop: false,
    output: 'native',
  },
];

export function presetById(id: string): ExportPreset {
  return EXPORT_PRESETS.find((preset) => preset.id === id) ?? EXPORT_PRESETS[0];
}

export function resolveExportPlan(scene: Scene, presetId: string): ExportPlan {
  const preset = presetById(presetId);
  const output = preset.output === 'native' ? undefined : preset.output;
  return {
    preset,
    format: preset.format,
    fps: preset.fps,
    loop: preset.loop,
    output,
    width: output?.width ?? scene.width,
    height: output?.height ?? scene.height,
  };
}
