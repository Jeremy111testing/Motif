import type { Scene } from '../engine/types';
import type { ExportFit, ExportFormat, ExportOutput } from './presets';

export interface FramePlan {
  total: number;
  timeAt: (frame: number) => number;
}

export interface OutputSize {
  width: number;
  height: number;
}

export interface FitTransform {
  scale: number;
  x: number;
  y: number;
}

export interface ExportArtifactPlan {
  format: ExportFormat;
  filename: string;
  width?: number;
  height?: number;
  fps?: number;
  frames?: number;
  duration: number;
  loop: boolean;
  fit?: ExportFit;
  kind: 'video' | 'png-sequence' | 'png' | 'json';
}

export interface ExportDownloadResult extends ExportArtifactPlan {
  mimeType: string;
  size: number;
}

export function exportSlug(name: string): string {
  return (name || 'animation').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'animation';
}

export function exportFilename(scene: Scene, format: ExportFormat, time = 0): string {
  const base = exportSlug(scene.name);
  switch (format) {
    case 'png':
      return `${base}-${time.toFixed(2)}s.png`;
    case 'json':
      return `${base}.motif.json`;
    case 'png-seq':
      return `${base}-frames.zip`;
    default:
      return `${base}.${format}`;
  }
}

/**
 * A loop export is palindromic: forward to the end, then the same frames in
 * reverse, stopping one frame short of the start.
 */
export function planFrames(scene: Scene, fps: number, loop: boolean | undefined): FramePlan {
  const forward = Math.max(1, Math.round(scene.duration * fps));
  if (!loop) return { total: forward, timeAt: (frame: number) => frame / fps };
  return { total: forward * 2, timeAt: (frame: number) => (frame <= forward ? frame : forward * 2 - frame) / fps };
}

export function resolveOutputSize(scene: Scene, scale: number, output?: ExportOutput): OutputSize {
  return output
    ? { width: output.width, height: output.height }
    : { width: Math.max(1, Math.round(scene.width * scale)), height: Math.max(1, Math.round(scene.height * scale)) };
}

/** Largest even number <= n (H.264 requires even dimensions), never below 2. */
export function evenDown(n: number): number {
  return Math.max(2, 2 * Math.floor(n / 2));
}

export function resolveMp4Size(scene: Scene, scale: number, output?: ExportOutput): OutputSize {
  const size = resolveOutputSize(scene, scale, output);
  return { width: evenDown(size.width), height: evenDown(size.height) };
}

export function resolveFitTransform(scene: Scene, width: number, height: number, fit: ExportFit): FitTransform {
  const scale = fit === 'cover'
    ? Math.max(width / scene.width, height / scene.height)
    : Math.min(width / scene.width, height / scene.height);
  return {
    scale,
    x: (width - scene.width * scale) / 2,
    y: (height - scene.height * scale) / 2,
  };
}

export function resolveExportArtifactPlan(options: {
  scene: Scene;
  format: ExportFormat;
  scale: number;
  fps: number;
  output?: ExportOutput;
  loop: boolean;
  time?: number;
}): ExportArtifactPlan {
  const { scene, format, scale, fps, output, loop, time = 0 } = options;
  if (format === 'json') {
    return { format, filename: exportFilename(scene, format), duration: 0, loop: false, kind: 'json' };
  }
  if (format === 'png') {
    return { format, filename: exportFilename(scene, format, time), width: scene.width, height: scene.height, duration: 0, loop: false, kind: 'png' };
  }
  const size = format === 'mp4' ? resolveMp4Size(scene, scale, output) : resolveOutputSize(scene, scale, output);
  const frames = planFrames(scene, fps, loop);
  return {
    format,
    filename: exportFilename(scene, format),
    width: size.width,
    height: size.height,
    fps,
    frames: frames.total,
    duration: frames.total / fps,
    loop,
    fit: output?.fit,
    kind: format === 'png-seq' ? 'png-sequence' : 'video',
  };
}
