import { execFile } from 'node:child_process';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { expect, test } from '@playwright/test';
import { inspectMp4, inspectWebM } from './artifactInspect';

const execFileAsync = promisify(execFile);
const cwd = process.cwd();

async function writeVideoProofScene(scenePath: string, options: { withSound: boolean; name?: string }) {
  const { withSound, name = withSound ? 'Headless Sound Proof' : 'Headless WebM Proof' } = options;
  await writeFile(
    scenePath,
    JSON.stringify({
      name,
      width: 160,
      height: 90,
      duration: 0.4,
      fps: 10,
      background: '#101014',
      audio: { auto: false },
      entities: [
        {
          id: 'hero-dot',
          name: 'Hero dot',
          type: 'circle',
          x: 80,
          y: 45,
          radius: 20,
          fill: '#FF3366',
          ...(withSound ? { sounds: [{ effect: 'pop', t: 0.05 }] } : { sounds: [] }),
          animations: [
            {
              property: 'scale',
              keyframes: [
                { t: 0, value: 0 },
                { t: 0.2, value: 1, ease: 'quintOut' },
              ],
            },
          ],
        },
      ],
    })
  );
}

async function probeMp4Support(page: import('@playwright/test').Page) {
  return page.evaluate(async () => {
    const h264 = typeof VideoEncoder !== 'undefined'
      && (await VideoEncoder.isConfigSupported({
        codec: 'avc1.640028',
        width: 160,
        height: 90,
        bitrate: 172800,
        framerate: 10,
      })).supported;
    const aac = typeof AudioEncoder !== 'undefined'
      && (await AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        sampleRate: 48000,
        numberOfChannels: 2,
        bitrate: 192000,
      })).supported;
    return {
      h264,
      aac,
      offlineAudioContext: typeof OfflineAudioContext !== 'undefined',
    };
  });
}

test('renders an inspectable WebM from the headless CLI', async ({ page }, testInfo) => {
  expect(page.isClosed()).toBe(false);
  const root = testInfo.outputPath('headless-webm-cli');
  await mkdir(root, { recursive: true });
  const scenePath = path.join(root, 'webm-proof.motif.json');
  const outDir = path.join(root, 'out');
  await writeVideoProofScene(scenePath, { withSound: false, name: 'Headless WebM Proof' });

  const result = await execFileAsync(
    process.execPath,
    ['tools/motif.mjs', 'render', scenePath, '--out', outDir, '--format', 'webm', '--fps', '10', '--json'],
    { cwd, timeout: 120_000, maxBuffer: 10_000_000 }
  );
  const manifestFromStdout = JSON.parse(result.stdout);
  const files = (await readdir(outDir)).sort();

  expect(files).toEqual(['contact-sheet.png', 'doctor-report.json', 'headless-webm-proof.webm', 'manifest.json']);
  const manifest = JSON.parse(await readFile(path.join(outDir, 'manifest.json'), 'utf8'));
  expect(manifestFromStdout).toMatchObject({ format: 'webm', kind: 'video', frameCount: 4 });
  expect(manifest).toMatchObject({
    schema: 'motif.render.manifest.v1',
    format: 'webm',
    kind: 'video',
    fps: 10,
    frames: 4,
    frameCount: 4,
    duration: 0.4,
    output: { width: 160, height: 90, fit: 'native', scale: 1 },
    video: { filename: 'headless-webm-proof.webm', container: 'webm', mimeType: 'video/webm' },
    audio: { expected: false, included: false, cueCount: 0, reason: 'webm-video-only-v1', policy: 'strict' },
    doctorReport: { filename: 'doctor-report.json', ok: true },
    contactSheet: { filename: 'contact-sheet.png' },
    renderer: 'headless-chromium-vite',
  });
  expect(manifest.video.bytes).toBeGreaterThan(1000);
  expect(manifest.video.sha256).toMatch(/^[a-f0-9]{64}$/);
  expect(manifest.source.sha256).toMatch(/^[a-f0-9]{64}$/);
  expect(manifest.capabilities.mediaRecorder).toBe(true);
  expect(manifest.capabilities.canvasCaptureStream).toBe(true);

  const webm = inspectWebM(await readFile(path.join(outDir, manifest.video.filename)));
  expect(webm.container).toBe('webm');
  expect(webm.bytes).toBe(manifest.video.bytes);
  expect(webm.videoCodec).toMatch(/^V_VP[89]$/);
  expect(webm.width).toBe(160);
  expect(webm.height).toBe(90);
  if (webm.durationSeconds !== null) expect(webm.durationSeconds).toBeGreaterThan(0);
  expect(manifest.video.parsed).toEqual({
    videoCodec: webm.videoCodec,
    audioCodec: webm.audioCodec,
    width: webm.width,
    height: webm.height,
    durationSeconds: webm.durationSeconds,
  });
});

test('renders a WebM with sound cues only as an explicit video-only artifact', async ({ page }, testInfo) => {
  expect(page.isClosed()).toBe(false);
  const root = testInfo.outputPath('headless-webm-video-only');
  await mkdir(root, { recursive: true });
  const scenePath = path.join(root, 'webm-sound-proof.motif.json');
  await writeVideoProofScene(scenePath, { withSound: true, name: 'Headless WebM Sound Proof' });

  const failedOutDir = path.join(root, 'fail-out');
  await expect(
    execFileAsync(
      process.execPath,
      ['tools/motif.mjs', 'render', scenePath, '--out', failedOutDir, '--format', 'webm', '--fps', '10', '--json'],
      { cwd, timeout: 120_000, maxBuffer: 10_000_000 }
    )
  ).rejects.toMatchObject({
    stderr: expect.stringContaining('Headless WebM export would omit soundtrack cues'),
  });
  expect(await readdir(failedOutDir)).toEqual([]);

  const outDir = path.join(root, 'out');
  const result = await execFileAsync(
    process.execPath,
    ['tools/motif.mjs', 'render', scenePath, '--out', outDir, '--format', 'webm', '--video-only', '--fps', '10', '--json'],
    { cwd, timeout: 120_000, maxBuffer: 10_000_000 }
  );
  const manifest = JSON.parse(result.stdout);
  expect((await readdir(outDir)).sort()).toEqual([
    'contact-sheet.png',
    'doctor-report.json',
    'headless-webm-sound-proof.webm',
    'manifest.json',
  ]);
  expect(manifest).toMatchObject({
    format: 'webm',
    kind: 'video',
    audio: {
      expected: true,
      included: false,
      cueCount: 1,
      reason: 'webm-video-only-v1',
      policy: 'video-only',
    },
    video: {
      filename: 'headless-webm-sound-proof.webm',
      parsed: { audioCodec: null, width: 160, height: 90 },
    },
  });
  const webm = inspectWebM(await readFile(path.join(outDir, manifest.video.filename)));
  expect(webm.audioCodec).toBeNull();
  expect(webm.videoCodec).toMatch(/^V_VP[89]$/);
  expect(webm.bytes).toBe(manifest.video.bytes);
  expect(manifest.video.parsed).toEqual({
    videoCodec: webm.videoCodec,
    audioCodec: webm.audioCodec,
    width: webm.width,
    height: webm.height,
    durationSeconds: webm.durationSeconds,
  });
});

test('renders an MP4 with AAC when headless Chromium supports it', async ({ page }, testInfo) => {
  const support = await probeMp4Support(page);
  test.skip(!support.h264 || !support.aac || !support.offlineAudioContext, 'Headless Chromium cannot encode H.264/AAC here');

  const root = testInfo.outputPath('headless-mp4-cli');
  await mkdir(root, { recursive: true });
  const scenePath = path.join(root, 'mp4-proof.motif.json');
  const outDir = path.join(root, 'out');
  await writeVideoProofScene(scenePath, { withSound: true, name: 'Headless MP4 Sound Proof' });

  const result = await execFileAsync(
    process.execPath,
    ['tools/motif.mjs', 'render', scenePath, '--out', outDir, '--format', 'mp4', '--fps', '10', '--json'],
    { cwd, timeout: 120_000, maxBuffer: 10_000_000 }
  );
  const manifest = JSON.parse(result.stdout);
  expect((await readdir(outDir)).sort()).toEqual([
    'contact-sheet.png',
    'doctor-report.json',
    'headless-mp4-sound-proof.mp4',
    'manifest.json',
  ]);
  expect(manifest).toMatchObject({
    format: 'mp4',
    kind: 'video',
    fps: 10,
    frames: 4,
    frameCount: 4,
    output: { width: 160, height: 90, fit: 'native', scale: 1 },
    video: { filename: 'headless-mp4-sound-proof.mp4', container: 'mp4', mimeType: 'video/mp4' },
    audio: { expected: true, included: true, cueCount: 1, reason: null, codec: 'aac', policy: 'strict' },
  });
  expect(manifest.video.bytes).toBeGreaterThan(1000);

  const mp4 = inspectMp4(await readFile(path.join(outDir, manifest.video.filename)));
  expect(mp4.container).toBe('mp4');
  expect(mp4.bytes).toBe(manifest.video.bytes);
  expect(mp4.videoCodec).toMatch(/^avc/);
  expect(mp4.audioCodec).toBe('mp4a');
  expect(mp4.width).toBe(160);
  expect(mp4.height).toBe(90);
  expect(mp4.durationSeconds).toBeGreaterThan(0);
  expect(manifest.video.parsed).toEqual({
    videoCodec: mp4.videoCodec,
    audioCodec: mp4.audioCodec,
    width: mp4.width,
    height: mp4.height,
    durationSeconds: mp4.durationSeconds,
  });
});
