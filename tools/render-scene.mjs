#!/usr/bin/env node

import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { inspectVideoArtifact } from './artifact-inspect.mjs';

const VALID_FORMATS = new Set(['png-seq', 'webm', 'mp4']);

function parseArgs(args) {
  const options = {
    fit: 'contain',
    audioMode: 'strict',
    format: 'png-seq',
    fps: undefined,
    frames: undefined,
    help: false,
    input: '',
    json: false,
    loop: false,
    out: '',
    scale: 1,
    sheetCols: undefined,
    sheetCount: undefined,
    size: undefined,
    thumbWidth: 320,
    times: undefined,
  };
  const positional = [];
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    const next = () => {
      const value = args[++index];
      if (!value) throw new Error(`Missing value for ${arg}`);
      return value;
    };
    if (arg === '--out') options.out = next();
    else if (arg === '--format') options.format = next().toLowerCase();
    else if (arg === '--video-only') options.audioMode = 'video-only';
    else if (arg === '--frames') options.frames = Number(next());
    else if (arg === '--fps') options.fps = Number(next());
    else if (arg === '--fit') options.fit = next();
    else if (arg === '--scale') options.scale = Number(next());
    else if (arg === '--sheet-cols') options.sheetCols = Number(next());
    else if (arg === '--sheet-count') options.sheetCount = Number(next());
    else if (arg === '--size') options.size = parseSize(next());
    else if (arg === '--thumb-width') options.thumbWidth = Number(next());
    else if (arg === '--times') options.times = next().split(',').map((value) => Number(value.trim()));
    else if (arg === '--loop') options.loop = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg.startsWith('--')) throw new Error(`Unknown option ${arg}`);
    else positional.push(arg);
  }
  if (options.help) return options;
  if (positional.length !== 1) throw new Error('Expected one scene JSON file.');
  if (!options.out) throw new Error('Missing required --out directory.');
  if (!VALID_FORMATS.has(options.format)) throw new Error('--format must be png-seq, webm, or mp4.');
  if (!isVideoFormat(options.format) && options.audioMode === 'video-only') throw new Error('--video-only is only supported with --format webm or mp4.');
  if (isVideoFormat(options.format) && options.times) throw new Error('--times is only supported with --format png-seq.');
  if (isVideoFormat(options.format) && options.frames !== undefined) throw new Error('--frames is only supported with --format png-seq.');
  return { ...options, input: positional[0] };
}

function usage() {
  return `Usage:
  npm run render -- <scene.motif.json> --out <directory> [--format <png-seq|webm|mp4>] [--fps <number>]
  npm run render -- <scene.motif.json> --out <directory> --times 0,1.5,3

Options:
  --format <format>     png-seq (default), webm, or mp4.
  --video-only          Allow a video export to omit audio when cues exist.
  --fps <number>         Frames per second. Defaults to the sanitized scene fps.
  --frames <count>      Render an evenly sampled frame count.
  --times <list>        Render exact comma-separated seconds for png-seq output.
  --loop                Render a perfect-loop forward/reverse frame plan.
  --scale <number>      Native canvas scale when --size is not set.
  --size <WxH>          Output size, for example 1080x1920.
  --fit <contain|cover> Fit mode for --size.
  --sheet-count <count> Number of rendered frames to sample in the contact sheet.
  --json                Print the manifest JSON to stdout.

PNG sequence output writes frames/frame_00001.png, contact-sheet.png, and manifest.json.
Video output writes a .webm or .mp4 file, contact-sheet.png, doctor-report.json, and manifest.json.`;
}

function isVideoFormat(format) {
  return format === 'webm' || format === 'mp4';
}

function parseSize(value) {
  const match = /^(\d+)x(\d+)$/i.exec(value.trim());
  if (!match) throw new Error('--size must use WIDTHxHEIGHT, for example 1080x1920.');
  return { width: Number(match[1]), height: Number(match[2]) };
}

function assertPositiveInteger(value, label) {
  if (value !== undefined && (!Number.isInteger(value) || value <= 0)) {
    throw new Error(`${label} must be a positive integer.`);
  }
}

function assertPositiveNumber(value, label) {
  if (value !== undefined && (!Number.isFinite(value) || value <= 0)) {
    throw new Error(`${label} must be a positive number.`);
  }
}

function frameFilename(index) {
  return `frame_${String(index + 1).padStart(5, '0')}.png`;
}

function pngBufferFromDataUrl(dataUrl) {
  const prefix = 'data:image/png;base64,';
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith(prefix)) {
    throw new Error('Renderer did not return a PNG data URL.');
  }
  return Buffer.from(dataUrl.slice(prefix.length), 'base64');
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function planFrameTimes(scene, options) {
  if (options.times) {
    if (!options.times.length || options.times.some((time) => !Number.isFinite(time))) {
      throw new Error('--times must be a comma-separated list of finite seconds.');
    }
    return options.times.map((time) => Math.max(0, Math.min(scene.duration, time)));
  }
  const fps = options.fps ?? scene.fps ?? 60;
  assertPositiveNumber(fps, '--fps');
  const forward = options.frames ?? Math.max(1, Math.round(scene.duration * fps));
  assertPositiveInteger(forward, '--frames');
  if (!options.loop) return Array.from({ length: forward }, (_, index) => index / fps);
  return Array.from({ length: forward * 2 }, (_, index) => {
    if (index <= forward) return index / fps;
    return (forward * 2 - index) / fps;
  });
}

function outputFor(scene, options) {
  if (options.size) {
    return { width: options.size.width, height: options.size.height, fit: options.fit };
  }
  return {
    width: Math.max(1, Math.round(scene.width * options.scale)),
    height: Math.max(1, Math.round(scene.height * options.scale)),
    fit: 'native',
    scale: options.scale,
  };
}

function contactSheetTimes(times, sheetCount) {
  const count = Math.min(times.length, sheetCount ?? Math.min(12, times.length));
  assertPositiveInteger(count, '--sheet-count');
  if (count >= times.length) return times;
  if (count === 1) return [times[0]];
  return Array.from({ length: count }, (_, index) => times[Math.round((index * (times.length - 1)) / (count - 1))]);
}

async function assertCleanOutputDir(outDir) {
  await mkdir(outDir, { recursive: true });
  const files = await readdir(outDir);
  if (files.length > 0) {
    throw new Error(`Output directory is not empty: ${outDir}`);
  }
}

async function createRendererServer(root) {
  const server = await createServer({
    appType: 'custom',
    configFile: false,
    logLevel: 'silent',
    root,
    server: { host: '127.0.0.1', port: 0, strictPort: false },
    plugins: [
      {
        name: 'motif-headless-renderer',
        configureServer(viteServer) {
          viteServer.middlewares.use('/__motif_renderer__', (_req, res) => {
            res.setHeader('content-type', 'text/html; charset=utf-8');
            res.end(`<!doctype html>
<html>
  <body>
    <canvas id="frame"></canvas>
    <canvas id="sheet"></canvas>
    <script type="module">
      import { ensureImagesLoaded } from '/src/engine/render.ts';
      import { sanitizeScene } from '/src/engine/sceneSanitizer.ts';
      import { doctorScene } from '/src/engine/sceneDoctor.ts';
      import { effectiveCues } from '/src/engine/autosound.ts';
      import { exportMP4, exportWebM } from '/src/export/index.ts';
      import { renderFrame } from '/src/export/frame.ts';
      import { buildDoctorExportReceipt } from '/src/export/receipt.ts';

      let loadedScene = null;
      const AAC_CONFIG = { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 };

      function outputFor(scene, options) {
        if (options && options.width && options.height && options.fit !== 'native') {
          return { width: options.width, height: options.height, fit: options.fit || 'contain' };
        }
        return {
          width: Math.max(1, Math.round(scene.width * (options?.scale || 1))),
          height: Math.max(1, Math.round(scene.height * (options?.scale || 1))),
        };
      }

      function sceneSummary(scene) {
        return {
          name: scene.name,
          width: scene.width,
          height: scene.height,
          duration: scene.duration,
          fps: scene.fps,
          background: scene.background,
        };
      }

      async function isVideoConfigSupported(config) {
        if (typeof VideoEncoder === 'undefined') return false;
        try {
          const result = await VideoEncoder.isConfigSupported(config);
          return !!result.supported;
        } catch {
          return false;
        }
      }

      async function isAudioConfigSupported(config) {
        if (typeof AudioEncoder === 'undefined') return false;
        try {
          const result = await AudioEncoder.isConfigSupported(config);
          return !!result.supported;
        } catch {
          return false;
        }
      }

      function evenDown(value) {
        return Math.max(2, 2 * Math.floor(value / 2));
      }

      function renderLoadedFrame(time, options) {
        if (!loadedScene) throw new Error('No Motif scene loaded.');
        const canvas = document.getElementById('frame');
        const output = outputFor(loadedScene, options);
        canvas.width = output.width;
        canvas.height = output.height;
        renderFrame(canvas.getContext('2d'), loadedScene, time, output.fit ? output : undefined);
        return canvas.toDataURL('image/png');
      }

      window.loadMotifScene = async (rawScene) => {
        loadedScene = sanitizeScene(rawScene);
        await ensureImagesLoaded(loadedScene);
        return sceneSummary(loadedScene);
      };

      window.renderMotifFrame = async (time, options) => renderLoadedFrame(time, options);

      window.renderMotifContactSheet = async (times, options) => {
        if (!loadedScene) throw new Error('No Motif scene loaded.');
        const cols = Math.max(1, Math.floor(options.cols || Math.ceil(Math.sqrt(times.length))));
        const rows = Math.max(1, Math.ceil(times.length / cols));
        const thumbWidth = Math.max(24, Math.floor(options.thumbWidth || 320));
        const thumbHeight = Math.max(24, Math.round((thumbWidth * loadedScene.height) / loadedScene.width));
        const gutter = 12;
        const labelHeight = 22;
        const frame = document.getElementById('frame');
        const sheet = document.getElementById('sheet');
        sheet.width = cols * thumbWidth + (cols + 1) * gutter;
        sheet.height = rows * (thumbHeight + labelHeight) + (rows + 1) * gutter;
        const ctx = sheet.getContext('2d');
        ctx.fillStyle = '#101014';
        ctx.fillRect(0, 0, sheet.width, sheet.height);
        ctx.font = '12px system-ui, sans-serif';
        ctx.textBaseline = 'top';
        for (let index = 0; index < times.length; index++) {
          renderLoadedFrame(times[index], options.output);
          const col = index % cols;
          const row = Math.floor(index / cols);
          const x = gutter + col * (thumbWidth + gutter);
          const y = gutter + row * (thumbHeight + labelHeight + gutter);
          ctx.drawImage(frame, x, y, thumbWidth, thumbHeight);
          ctx.fillStyle = '#EDEAE3';
          ctx.fillText(String(index + 1).padStart(2, '0') + '  ' + times[index].toFixed(3) + 's', x, y + thumbHeight + 6);
        }
        return sheet.toDataURL('image/png');
      };

      window.doctorMotifScene = (rawScene) => doctorScene(rawScene);
      window.buildMotifExportReceipt = (report) => buildDoctorExportReceipt(report);

      window.motifVideoCapabilities = async ({ format, width, height, fps }) => {
        const h264Width = format === 'mp4' ? evenDown(width) : width;
        const h264Height = format === 'mp4' ? evenDown(height) : height;
        const bitrate = Math.min(25000000, Math.round(h264Width * h264Height * fps * 0.12));
        const mediaRecorder = typeof MediaRecorder !== 'undefined';
        return {
          userAgent: navigator.userAgent,
          videoEncoder: typeof VideoEncoder !== 'undefined',
          audioEncoder: typeof AudioEncoder !== 'undefined',
          offlineAudioContext: typeof OfflineAudioContext !== 'undefined',
          mediaRecorder,
          canvasCaptureStream: typeof HTMLCanvasElement !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function',
          h264High: await isVideoConfigSupported({ codec: 'avc1.640028', width: h264Width, height: h264Height, bitrate, framerate: fps }),
          h264Main: await isVideoConfigSupported({ codec: 'avc1.4d0028', width: h264Width, height: h264Height, bitrate, framerate: fps }),
          aac: await isAudioConfigSupported(AAC_CONFIG),
          webmVp9: mediaRecorder ? MediaRecorder.isTypeSupported('video/webm;codecs=vp9') : false,
          webmVp8: mediaRecorder ? MediaRecorder.isTypeSupported('video/webm;codecs=vp8') : false,
          webm: mediaRecorder ? MediaRecorder.isTypeSupported('video/webm') : false,
        };
      };

      window.motifAudioCueCount = () => {
        if (!loadedScene) throw new Error('No Motif scene loaded.');
        return effectiveCues(loadedScene).length;
      };

      window.exportMotifVideo = async ({ format, scale, fps, output, loop }) => {
        if (!loadedScene) throw new Error('No Motif scene loaded.');
        const exporter = format === 'mp4' ? exportMP4 : exportWebM;
        return exporter({
          scene: loadedScene,
          scale,
          fps,
          output,
          loop,
          onProgress: () => {},
        });
      };
    </script>
  </body>
</html>`);
          });
        },
      },
    ],
  });
  await server.listen();
  const address = server.httpServer?.address();
  if (!address || typeof address !== 'object') throw new Error('Could not start render server.');
  return { server, url: `http://127.0.0.1:${address.port}/__motif_renderer__` };
}

async function writeContactSheet(page, scene, options, outDir, times, renderOutput) {
  const sheetTimes = contactSheetTimes(times, options.sheetCount);
  const sheetCols = options.sheetCols ?? Math.ceil(Math.sqrt(sheetTimes.length));
  const sheetUrl = await page.evaluate(
    ({ renderTimes, sheetOptions }) => window.renderMotifContactSheet(renderTimes, sheetOptions),
    {
      renderTimes: sheetTimes,
      sheetOptions: { cols: sheetCols, thumbWidth: options.thumbWidth, output: renderOutput },
    }
  );
  await writeFile(path.join(outDir, 'contact-sheet.png'), pngBufferFromDataUrl(sheetUrl));
  return {
    filename: 'contact-sheet.png',
    cols: sheetCols,
    samples: sheetTimes.map((time) => Number(time.toFixed(6))),
    thumbWidth: options.thumbWidth,
    source: {
      width: scene.width,
      height: scene.height,
    },
  };
}

export function assertVideoCapabilities(format, capabilities) {
  if (format === 'webm') {
    if (!capabilities.mediaRecorder || !capabilities.canvasCaptureStream || (!capabilities.webmVp9 && !capabilities.webmVp8 && !capabilities.webm)) {
      throw new Error('Headless WebM export needs MediaRecorder with WebM canvas capture support.');
    }
    return;
  }
  if (format === 'mp4' && (!capabilities.videoEncoder || (!capabilities.h264High && !capabilities.h264Main))) {
    throw new Error('Headless MP4 export needs Chromium WebCodecs H.264 support. Try --format webm or use Studio export in a codec-capable Chromium build.');
  }
}

export function classifyAudioStatus({ format, capabilities, cueCount, loop = false }) {
  const expected = cueCount > 0;
  if (format === 'webm') {
    return { expected, included: false, cueCount, reason: 'webm-video-only-v1', loop: !!loop };
  }
  if (cueCount === 0) return { expected: false, included: false, cueCount, reason: 'no-effective-cues', loop: !!loop };
  if (!capabilities.audioEncoder) return { expected: true, included: false, cueCount, reason: 'audio-encoder-unavailable', loop: !!loop };
  if (!capabilities.aac) return { expected: true, included: false, cueCount, reason: 'aac-unsupported', loop: !!loop };
  if (!capabilities.offlineAudioContext) return { expected: true, included: false, cueCount, reason: 'offline-audio-unavailable', loop: !!loop };
  return { expected: true, included: true, cueCount, reason: null, codec: 'aac', loop: !!loop };
}

export function assertAudioExpectation(format, audio, audioMode = 'strict') {
  const normalized = {
    ...audio,
    expected: Boolean(audio.expected ?? audio.cueCount > 0),
    policy: audioMode,
  };
  if (audioMode === 'video-only') return normalized;
  if (!normalized.expected || normalized.included) return normalized;

  if (format === 'webm') {
    throw new Error('Headless WebM export would omit soundtrack cues. Pass --video-only to acknowledge video-only WebM output.');
  }
  throw new Error(`Headless MP4 export expected soundtrack cues but could not include AAC audio (${normalized.reason}). Pass --video-only to render without audio.`);
}

export function verifyVideoArtifactMetadata(format, audio, parsed) {
  if (parsed.container !== format) {
    throw new Error(`Rendered ${format} artifact parsed as ${parsed.container}.`);
  }
  if (format === 'mp4' && audio.included && parsed.audioCodec !== 'mp4a') {
    throw new Error('Rendered MP4 manifest expected AAC/mp4a audio, but the artifact has no mp4a audio track.');
  }
  return {
    videoCodec: parsed.videoCodec,
    audioCodec: parsed.audioCodec,
    width: parsed.width,
    height: parsed.height,
    durationSeconds: parsed.durationSeconds,
  };
}

async function renderVideoFile(page, rawScene, scene, absoluteInput, sourceSha256, options, outDir) {
  const output = outputFor(scene, options);
  const renderOutput = output.fit === 'native'
    ? undefined
    : { width: output.width, height: output.height, fit: output.fit };
  const fps = options.fps ?? scene.fps;
  assertPositiveNumber(fps, '--fps');

  const capabilities = await page.evaluate(
    (capabilityOptions) => window.motifVideoCapabilities(capabilityOptions),
    { format: options.format, width: output.width, height: output.height, fps }
  );
  assertVideoCapabilities(options.format, capabilities);
  const cueCount = await page.evaluate(() => window.motifAudioCueCount());
  const audio = assertAudioExpectation(
    options.format,
    classifyAudioStatus({ format: options.format, capabilities, cueCount, loop: !!options.loop }),
    options.audioMode
  );

  const times = planFrameTimes(scene, options);
  const contactSheet = await writeContactSheet(
    page,
    scene,
    options,
    outDir,
    times,
    output.fit === 'native' ? { scale: options.scale } : renderOutput
  );

  const doctorReport = await page.evaluate((inputScene) => window.doctorMotifScene(inputScene), rawScene);
  const receipt = await page.evaluate((report) => window.buildMotifExportReceipt(report), doctorReport);
  await writeFile(path.join(outDir, 'doctor-report.json'), `${JSON.stringify(doctorReport, null, 2)}\n`);

  const downloadPromise = page.waitForEvent('download', { timeout: 180_000 });
  const exportPromise = page.evaluate(
    (exportOptions) => window.exportMotifVideo(exportOptions),
    {
      format: options.format,
      scale: options.scale,
      fps,
      output: renderOutput,
      loop: !!options.loop,
    }
  );
  const [download, exportResult] = await Promise.all([downloadPromise, exportPromise]);
  const videoFilename = exportResult.filename || download.suggestedFilename();
  const videoPath = path.join(outDir, videoFilename);
  await download.saveAs(videoPath);

  const videoBuffer = await readFile(videoPath);
  const videoSha256 = sha256(videoBuffer);
  const parsedVideo = verifyVideoArtifactMetadata(options.format, audio, inspectVideoArtifact(options.format, videoBuffer));
  const manifest = {
    schema: 'motif.render.manifest.v1',
    format: options.format,
    kind: 'video',
    name: scene.name,
    source: {
      file: pathToFileURL(absoluteInput).href,
      sha256: sourceSha256,
      width: scene.width,
      height: scene.height,
      duration: scene.duration,
      fps: scene.fps,
      background: scene.background,
    },
    output: {
      width: exportResult.width,
      height: exportResult.height,
      fit: output.fit,
      scale: output.scale,
    },
    fps,
    frames: exportResult.frames,
    frameCount: exportResult.frames,
    duration: exportResult.duration,
    loop: !!options.loop,
    transparent: scene.background === 'transparent',
    video: {
      filename: videoFilename,
      container: options.format,
      mimeType: exportResult.mimeType,
      bytes: videoBuffer.length,
      sha256: videoSha256,
      parsed: parsedVideo,
    },
    audio,
    capabilities,
    receipt,
    doctorReport: {
      filename: 'doctor-report.json',
      ok: doctorReport.ok,
      summary: doctorReport.summary,
    },
    contactSheet,
    renderer: 'headless-chromium-vite',
  };
  await writeFile(path.join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

export async function renderSceneFile(inputPath, options) {
  if (options.fit !== 'contain' && options.fit !== 'cover') throw new Error('--fit must be contain or cover.');
  assertPositiveInteger(options.sheetCols, '--sheet-cols');
  assertPositiveInteger(options.sheetCount, '--sheet-count');
  assertPositiveInteger(options.thumbWidth, '--thumb-width');
  assertPositiveNumber(options.scale, '--scale');
  if (options.size) {
    assertPositiveInteger(options.size.width, '--size width');
    assertPositiveInteger(options.size.height, '--size height');
  }

  const absoluteInput = path.resolve(inputPath);
  const rawSceneText = await readFile(absoluteInput, 'utf8');
  const rawScene = JSON.parse(rawSceneText);
  const sourceSha256 = sha256(rawSceneText);
  const outDir = path.resolve(options.out);
  await assertCleanOutputDir(outDir);

  const { server, url } = await createRendererServer(process.cwd());
  const browser = await chromium.launch({ headless: true });
  let context;
  try {
    context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();
    await page.goto(url);
    const scene = await page.evaluate((inputScene) => window.loadMotifScene(inputScene), rawScene);
    if (isVideoFormat(options.format)) {
      return await renderVideoFile(page, rawScene, scene, absoluteInput, sourceSha256, options, outDir);
    }

    const framesDir = path.join(outDir, 'frames');
    await mkdir(framesDir, { recursive: true });
    const times = planFrameTimes(scene, options);
    const output = outputFor(scene, options);
    const renderOutput = output.fit === 'native'
      ? { scale: options.scale }
      : { width: output.width, height: output.height, fit: output.fit };

    const frames = [];
    for (let index = 0; index < times.length; index++) {
      const dataUrl = await page.evaluate(({ time, renderOptions }) => window.renderMotifFrame(time, renderOptions), {
        time: times[index],
        renderOptions: renderOutput,
      });
      const filename = frameFilename(index);
      await writeFile(path.join(framesDir, filename), pngBufferFromDataUrl(dataUrl));
      frames.push({ index, filename: `frames/${filename}`, time: Number(times[index].toFixed(6)) });
    }

    const contactSheet = await writeContactSheet(page, scene, options, outDir, times, renderOutput);
    const doctorReport = await page.evaluate((inputScene) => window.doctorMotifScene(inputScene), rawScene);
    const receipt = await page.evaluate((report) => window.buildMotifExportReceipt(report), doctorReport);

    const fps = options.fps ?? scene.fps;
    const manifest = {
      schema: 'motif.render.manifest.v1',
      format: 'png-seq',
      kind: 'png-sequence',
      name: scene.name,
      source: {
        file: pathToFileURL(absoluteInput).href,
        sha256: sourceSha256,
        width: scene.width,
        height: scene.height,
        duration: scene.duration,
        fps: scene.fps,
        background: scene.background,
      },
      output: {
        width: output.width,
        height: output.height,
        fit: output.fit,
        scale: output.scale,
      },
      fps,
      frames: frames.length,
      frameCount: frames.length,
      duration: frames.length / fps,
      loop: !!options.loop,
      transparent: scene.background === 'transparent',
      framePattern: 'frames/frame_%05d.png',
      frameFiles: frames,
      contactSheet,
      receipt,
      doctorReport: {
        ok: doctorReport.ok,
        summary: doctorReport.summary,
      },
      renderer: 'headless-chromium-vite',
    };
    await writeFile(path.join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    return manifest;
  } finally {
    await context?.close().catch(() => undefined);
    await browser.close().catch(() => undefined);
    await server.close().catch(() => undefined);
  }
}

export async function main(args = process.argv.slice(2)) {
  try {
    const options = parseArgs(args);
    if (options.help) {
      console.log(usage());
      return;
    }
    const manifest = await renderSceneFile(options.input, options);
    if (options.json) {
      console.log(JSON.stringify(manifest, null, 2));
      return;
    }
    if (manifest.kind === 'video') {
      console.log(`Rendered ${manifest.format.toUpperCase()} video to ${path.join(path.resolve(options.out), manifest.video.filename)}`);
      console.log(`Manifest: ${path.join(path.resolve(options.out), 'manifest.json')}`);
      return;
    }
    console.log(`Rendered ${manifest.frames} PNG frame${manifest.frames === 1 ? '' : 's'} to ${path.resolve(options.out)}`);
    console.log(`Contact sheet: ${path.join(path.resolve(options.out), manifest.contactSheet.filename)}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(usage());
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
