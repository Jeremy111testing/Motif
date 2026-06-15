import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { Zip, ZipPassThrough } from 'fflate';
import type { Scene } from '../engine/types';
import { ensureImagesLoaded, renderScene } from '../engine/render';
import { renderSoundtrack } from '../engine/audio';
import { sanitizeScene } from '../engine/sceneSanitizer';
import { doctorScene } from '../engine/sceneDoctor';
import type { ExportOutput } from './presets';
import { renderFrame } from './frame';
import { buildDoctorExportReceipt } from './receipt';
import { buildIntakeReceipt, type IntakeDoctorReceipt, type IntakeSource } from './importReceipt';
import {
  type ExportArtifactPlan,
  type ExportDownloadResult,
  planFrames,
  resolveExportArtifactPlan,
  resolveMp4Size,
  resolveOutputSize,
} from './plan';

function download(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
}

function downloadBlob(blob: Blob, plan: ExportArtifactPlan, revokeAfterMs: number): ExportDownloadResult {
  const url = URL.createObjectURL(blob);
  download(url, plan.filename);
  setTimeout(() => URL.revokeObjectURL(url), revokeAfterMs);
  return { ...plan, mimeType: blob.type, size: blob.size };
}

export function exportPNG(scene: Scene, time: number): Promise<ExportDownloadResult> {
  const c = document.createElement('canvas');
  c.width = scene.width;
  c.height = scene.height;
  renderScene(c.getContext('2d')!, scene, time);
  const plan = resolveExportArtifactPlan({ scene, format: 'png', scale: 1, fps: scene.fps, loop: false, time });
  return new Promise((resolve, reject) => {
    c.toBlob((blob) => {
      if (!blob) {
        reject(new Error('PNG encoding failed'));
        return;
      }
      resolve(downloadBlob(blob, plan, 5000));
    }, 'image/png');
  });
}

export function exportJSON(scene: Scene): ExportDownloadResult {
  const blob = new Blob([JSON.stringify(scene, null, 2)], { type: 'application/json' });
  const plan = resolveExportArtifactPlan({ scene, format: 'json', scale: 1, fps: scene.fps, loop: false });
  return downloadBlob(blob, plan, 5000);
}

export function parseImportedScene(text: string): Scene {
  return parseImportedSceneWithReceipt(text).scene;
}

export interface ImportSceneResult {
  scene: Scene;
  receipt: IntakeDoctorReceipt;
}

export function parseImportedSceneWithReceipt(
  text: string,
  options: { source?: IntakeSource; file?: { name: string; size: number }; importedAt?: number } = {}
): ImportSceneResult {
  const raw = JSON.parse(text);
  const scene = sanitizeScene(raw);
  return {
    scene,
    receipt: buildIntakeReceipt(raw, scene, {
      source: options.source ?? 'open',
      file: options.file,
      importedAt: options.importedAt,
    }),
  };
}

export async function importJSON(): Promise<Scene | null> {
  const result = await importJSONWithReceipt();
  return result?.scene ?? null;
}

export async function importJSONWithReceipt(): Promise<ImportSceneResult | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      try {
        const text = await file.text();
        resolve(parseImportedSceneWithReceipt(text, { source: 'open', file: { name: file.name, size: file.size } }));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        reject(new Error(`Could not open Motif JSON: ${message}`));
      }
    };
    input.click();
  });
}

export interface VideoExportOptions {
  scene: Scene;
  /** render scale: 1 = native scene resolution */
  scale: number;
  fps: number;
  /** optional destination canvas. Uses a uniform fit/crop transform. */
  output?: ExportOutput;
  /** mirror loop: play the scene forward, then in reverse, ending one frame
   *  before the first frame so repeating the file continues the bounce */
  loop?: boolean;
  onProgress: (frac: number) => void;
}

/**
 * Encoder backpressure: while the WebCodecs queue is deeper than `max`, wait
 * for a 'dequeue' event (with a short timeout fallback so we never deadlock
 * on engines that don't fire it).
 */
async function drainEncoderQueue(encoder: VideoEncoder, max: number): Promise<void> {
  while (encoder.encodeQueueSize > max) {
    await new Promise<void>((resolve) => {
      let settled = false;
      const settle = () => {
        if (settled) return;
        settled = true;
        encoder.removeEventListener('dequeue', settle);
        resolve();
      };
      encoder.addEventListener('dequeue', settle, { once: true });
      setTimeout(settle, 50);
    });
  }
}

// H.264 High@L4.0 first (1080p-class), Main@L4.0 fallback, then High@L5.1/L5.2 for 4K.
const H264_CODECS = ['avc1.640028', 'avc1.4d0028', 'avc1.640033', 'avc1.640034'];

const AAC = { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 192_000 };

/** Render the scene's synthesized soundtrack and check the browser can encode it. */
async function prepareAudio(scene: Scene, loop: boolean | undefined): Promise<AudioBuffer | null> {
  if (typeof AudioEncoder === 'undefined') return null;
  try {
    const { supported } = await AudioEncoder.isConfigSupported(AAC);
    if (!supported) return null;
    return await renderSoundtrack(scene, AAC.sampleRate, !!loop);
  } catch {
    return null;
  }
}

/** Feed an AudioBuffer through an AAC AudioEncoder into the muxer, in ~1s planar chunks. */
async function encodeAudio(buffer: AudioBuffer, muxer: Muxer<ArrayBufferTarget>): Promise<void> {
  let audioError: Error | null = null;
  const encoder = new AudioEncoder({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    error: (e) => {
      audioError = e instanceof Error ? e : new Error(String(e));
    },
  });
  try {
    encoder.configure(AAC);
    const channels = Math.min(2, buffer.numberOfChannels);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(channels > 1 ? 1 : 0);
    const step = AAC.sampleRate; // 1 second per AudioData
    for (let offset = 0; offset < buffer.length; offset += step) {
      if (audioError) throw audioError;
      const frames = Math.min(step, buffer.length - offset);
      const data = new Float32Array(frames * 2);
      data.set(left.subarray(offset, offset + frames), 0);
      data.set(right.subarray(offset, offset + frames), frames);
      encoder.encode(
        new AudioData({
          format: 'f32-planar',
          sampleRate: AAC.sampleRate,
          numberOfFrames: frames,
          numberOfChannels: 2,
          timestamp: Math.round((offset / AAC.sampleRate) * 1e6),
          data,
        })
      );
    }
    if (audioError) throw audioError;
    await encoder.flush();
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
  if (audioError) throw audioError;
}

/**
 * Frame-stepped MP4 (H.264) export via WebCodecs + mp4-muxer, with the scene's
 * synthesized sound design muxed in as AAC when the browser supports it.
 * Deterministic: every frame is rendered at exactly f/fps regardless of
 * machine speed. Chromium-only (WebCodecs).
 */
export async function exportMP4({ scene, scale, fps, output, loop, onProgress }: VideoExportOptions): Promise<ExportDownloadResult> {
  if (typeof VideoEncoder === 'undefined') {
    throw new Error('MP4 export needs a Chromium-based browser (WebCodecs)');
  }
  await ensureImagesLoaded(scene);

  // H.264 requires even dimensions — round down to even.
  const { width, height } = resolveMp4Size(scene, scale, output);

  // ~0.12 bits per pixel per frame (1080p30 ~ 7.5 Mbps, 4K30 ~ 30 Mbps), capped at 45 Mbps for 4K headroom.
  const bitrate = Math.min(45_000_000, Math.round(width * height * fps * 0.12));

  let codec: string | null = null;
  for (const candidate of H264_CODECS) {
    const { supported } = await VideoEncoder.isConfigSupported({ codec: candidate, width, height, bitrate, framerate: fps });
    if (supported) {
      codec = candidate;
      break;
    }
  }
  if (!codec) {
    throw new Error('This browser cannot encode H.264 at this resolution — try the WebM export instead.');
  }

  // the soundtrack must exist before the muxer is configured
  const soundtrack = await prepareAudio(scene, loop);

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: { codec: 'avc', width, height, frameRate: fps },
    ...(soundtrack
      ? { audio: { codec: 'aac' as const, sampleRate: AAC.sampleRate, numberOfChannels: 2 } }
      : {}),
    fastStart: 'in-memory',
  });

  let encodeError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => {
      encodeError = e instanceof Error ? e : new Error(String(e));
    },
  });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const { total: totalFrames, timeAt } = planFrames(scene, fps, loop);
  const frameDuration = 1e6 / fps; // microseconds

  try {
    encoder.configure({ codec, width, height, bitrate, framerate: fps });

    for (let f = 0; f < totalFrames; f++) {
      if (encodeError) throw encodeError;
      renderFrame(ctx, scene, timeAt(f), output);

      const frame = new VideoFrame(canvas, {
        timestamp: Math.round(f * frameDuration),
        duration: Math.round(frameDuration),
      });
      // Keyframe every 2 seconds.
      encoder.encode(frame, { keyFrame: f % (fps * 2) === 0 });
      frame.close();

      await drainEncoderQueue(encoder, 4);
      onProgress((f + 1) / totalFrames);
      // Yield a macrotask now and then so progress can paint even when the encoder keeps up.
      if (f % 8 === 7) await new Promise((r) => setTimeout(r, 0));
    }

    if (encodeError) throw encodeError;
    await encoder.flush();
  } finally {
    if (encoder.state !== 'closed') encoder.close();
  }
  if (encodeError) throw encodeError;

  if (soundtrack) await encodeAudio(soundtrack, muxer);

  muxer.finalize();
  const blob = new Blob([target.buffer], { type: 'video/mp4' });
  const plan = resolveExportArtifactPlan({ scene, format: 'mp4', scale, fps, output, loop: !!loop });
  return downloadBlob(blob, plan, 10000);
}

/**
 * Frame-stepped PNG sequence export, streamed into a ZIP. Each frame is
 * encoded to PNG and pushed into the archive as it is produced (stored, not
 * recompressed — PNG is already deflated), so peak memory stays around the
 * size of the final zip rather than zip + all frames. Transparent scenes keep
 * their alpha channel: the renderer clears instead of filling the background.
 */
export async function exportPNGSequence({ scene, scale, fps, output, loop, onProgress }: VideoExportOptions): Promise<ExportDownloadResult> {
  await ensureImagesLoaded(scene);
  const canvas = document.createElement('canvas');
  const size = resolveOutputSize(scene, scale, output);
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext('2d')!;

  const { total: totalFrames, timeAt } = planFrames(scene, fps, loop);

  const zipChunks: Uint8Array[] = [];
  let zipResolve!: () => void;
  let zipReject!: (e: Error) => void;
  const zipDone = new Promise<void>((resolve, reject) => {
    zipResolve = resolve;
    zipReject = reject;
  });
  // Mark handled immediately: a zip error can fire mid-loop, before the final await attaches.
  zipDone.catch(() => {});
  const zip = new Zip((err, chunk, final) => {
    if (err) {
      zipReject(err);
      return;
    }
    zipChunks.push(chunk);
    if (final) zipResolve();
  });

  const addEntry = (name: string, data: Uint8Array) => {
    const entry = new ZipPassThrough(name);
    zip.add(entry);
    entry.push(data, true);
  };

  for (let f = 0; f < totalFrames; f++) {
    renderFrame(ctx, scene, timeAt(f), output);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encoding failed'))), 'image/png');
    });
    addEntry(`frame_${String(f + 1).padStart(5, '0')}.png`, new Uint8Array(await blob.arrayBuffer()));
    onProgress((f + 1) / totalFrames);
  }

  const plan = resolveExportArtifactPlan({ scene, scale, fps, output, loop: !!loop, format: 'png-seq' });
  const doctorReport = doctorScene(scene);
  const manifest = {
    format: 'png-seq',
    kind: 'png-sequence',
    name: scene.name,
    filename: plan.filename,
    fps,
    frames: totalFrames,
    width: canvas.width,
    height: canvas.height,
    duration: plan.duration,
    loop: !!loop,
    transparent: scene.background === 'transparent',
    framePattern: 'frame_%05d.png',
    source: {
      width: scene.width,
      height: scene.height,
      duration: scene.duration,
      fps: scene.fps,
      background: scene.background,
    },
    output: output ? { ...output } : { width: canvas.width, height: canvas.height, fit: 'native', scale },
    receipt: buildDoctorExportReceipt(doctorReport),
  };
  addEntry('manifest.json', new TextEncoder().encode(JSON.stringify(manifest, null, 2)));

  zip.end();
  await zipDone;

  // fflate's chunks are plain ArrayBuffer-backed Uint8Arrays; its types just predate TS's generic typed arrays.
  const blob = new Blob(zipChunks as BlobPart[], { type: 'application/zip' });
  return downloadBlob(blob, plan, 10000);
}

/**
 * Frame-stepped WebM export: renders every frame deterministically and feeds
 * a CanvasCaptureMediaStreamTrack via requestFrame(), so export quality does
 * not depend on realtime playback performance. Accepts fps up to 60.
 */
export async function exportWebM({ scene, scale, fps, output, loop, onProgress }: VideoExportOptions): Promise<ExportDownloadResult> {
  await ensureImagesLoaded(scene);
  const canvas = document.createElement('canvas');
  const size = resolveOutputSize(scene, scale, output);
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext('2d')!;

  const stream = canvas.captureStream(0);
  const track = stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack;

  const mimeCandidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 14_000_000,
  });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  recorder.start();

  const { total: totalFrames, timeAt } = planFrames(scene, fps, loop);
  for (let f = 0; f < totalFrames; f++) {
    renderFrame(ctx, scene, timeAt(f), output);
    track.requestFrame();
    onProgress((f + 1) / totalFrames);
    // pace frames so MediaRecorder timestamps them ~realtime (frame-accurate content,
    // wall-clock pacing). Slightly under frame interval to be safe.
    await new Promise((r) => setTimeout(r, 1000 / fps));
  }

  recorder.stop();
  await done;

  const blob = new Blob(chunks, { type: 'video/webm' });
  const plan = resolveExportArtifactPlan({ scene, format: 'webm', scale, fps, output, loop: !!loop });
  return downloadBlob(blob, plan, 10000);
}
