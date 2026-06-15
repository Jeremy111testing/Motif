import { execFile } from 'node:child_process';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { expect, test, type Page } from '@playwright/test';

const execFileAsync = promisify(execFile);
const cwd = process.cwd();

async function samplePng(page: Page, bytes: Buffer, x: number, y: number) {
  const dataUrl = `data:image/png;base64,${bytes.toString('base64')}`;
  return page.evaluate(
    async ({ dataUrl: url, x: sampleX, y: sampleY }) => {
      const image = new Image();
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error('Could not decode PNG'));
        image.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not create canvas context');
      ctx.drawImage(image, 0, 0);
      const [r, g, b, a] = Array.from(ctx.getImageData(sampleX, sampleY, 1, 1).data);
      return { width: canvas.width, height: canvas.height, r, g, b, a };
    },
    { dataUrl, x, y }
  );
}

test('renders clip ranges into PNG frames from the CLI', async ({ page }, testInfo) => {
  const root = testInfo.outputPath('render-cli');
  await mkdir(root, { recursive: true });
  const scenePath = path.join(root, 'clip-proof.motif.json');
  const outDir = path.join(root, 'out');
  await writeFile(
    scenePath,
    JSON.stringify({
      name: 'CLI Clip Range Proof',
      width: 160,
      height: 90,
      duration: 4,
      fps: 1,
      background: '#101014',
      audio: { auto: false },
      entities: [
        {
          id: 'coral-dot',
          name: 'Coral dot',
          type: 'circle',
          x: 80,
          y: 45,
          radius: 18,
          fill: '#FF3366',
          in: 1,
          out: 2,
          animations: [{ property: 'opacity', keyframes: [{ t: 1.4, value: 1 }] }],
        },
      ],
    })
  );

  const result = await execFileAsync(
    process.execPath,
    ['tools/motif.mjs', 'render', scenePath, '--out', outDir, '--fps', '1', '--json'],
    { cwd, timeout: 60_000, maxBuffer: 5_000_000 }
  );
  const manifestFromStdout = JSON.parse(result.stdout);

  expect((await readdir(outDir)).sort()).toEqual(['contact-sheet.png', 'frames', 'manifest.json']);
  expect((await readdir(path.join(outDir, 'frames'))).sort()).toEqual([
    'frame_00001.png',
    'frame_00002.png',
    'frame_00003.png',
    'frame_00004.png',
  ]);

  const manifest = JSON.parse(await readFile(path.join(outDir, 'manifest.json'), 'utf8'));
  expect(manifestFromStdout).toMatchObject({ frames: 4, output: { width: 160, height: 90 }, fps: 1 });
  expect(manifest).toMatchObject({
    format: 'png-seq',
    kind: 'png-sequence',
    frames: 4,
    frameCount: 4,
    fps: 1,
    duration: 4,
    framePattern: 'frames/frame_%05d.png',
    source: { width: 160, height: 90, duration: 4, fps: 12 },
    output: { width: 160, height: 90, fit: 'native', scale: 1 },
    contactSheet: { filename: 'contact-sheet.png' },
  });

  const samples = await Promise.all(
    ['frame_00001.png', 'frame_00002.png', 'frame_00003.png', 'frame_00004.png'].map(async (filename) => {
      const bytes = await readFile(path.join(outDir, 'frames', filename));
      return samplePng(page, bytes, 80, 45);
    })
  );

  for (const sample of samples) {
    expect(sample.width).toBe(160);
    expect(sample.height).toBe(90);
    expect(sample.a).toBe(255);
  }
  expect(samples[0].r).toBeLessThan(80);
  expect(samples[1].r).toBeGreaterThan(220);
  expect(samples[1].g).toBeGreaterThanOrEqual(30);
  expect(samples[1].g).toBeLessThanOrEqual(90);
  expect(samples[1].b).toBeGreaterThanOrEqual(80);
  expect(samples[1].b).toBeLessThanOrEqual(150);
  expect(samples[2].r).toBeLessThan(80);
  expect(samples[3].r).toBeLessThan(80);
});
