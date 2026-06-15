import { readFile, writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { inspectMp4, inspectWebM } from './artifactInspect';

async function startWideBlank(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /Wide 1920/ }).click();
  await expect(page.locator('.scene-name-input')).toBeVisible();
}

function tinyExportScene(name: string) {
  return {
    name,
    width: 160,
    height: 90,
    duration: 0.2,
    fps: 30,
    background: 'transparent',
    palette: ['#101014', '#FF3366', '#F2F2F2'],
    audio: { auto: true, theme: 'thock', master: 0.8 },
    entities: [
      {
        id: 'proof-dot',
        name: 'Proof dot',
        type: 'circle',
        x: 80,
        y: 45,
        radius: 22,
        fill: '#FF3366',
        sounds: [{ effect: 'pop', t: 0.05, volume: 0.85, duration: 0.08 }],
        animations: [
          {
            property: 'scale',
            keyframes: [
              { t: 0, value: 0 },
              { t: 0.12, value: 1, ease: 'quintOut' },
            ],
          },
          {
            property: 'opacity',
            keyframes: [
              { t: 0, value: 0 },
              { t: 0.1, value: 1, ease: 'quintOut' },
            ],
          },
        ],
      },
    ],
  };
}

async function openAutosavedScene(page: import('@playwright/test').Page, scene: { name: string }) {
  await page.addInitScript((payload) => {
    localStorage.clear();
    localStorage.setItem('motif.autosave', JSON.stringify(payload));
  }, scene);
  await page.goto('/');
  await expect(page.locator('.scene-name-input')).toHaveValue(scene.name);
}

function clipProofScene() {
  return {
    name: 'Clip range proof',
    width: 160,
    height: 90,
    duration: 4,
    fps: 30,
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
  };
}

async function scrubTo(page: import('@playwright/test').Page, fraction: number) {
  const box = await page.locator('.scrubber').boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.click(box!.x + box!.width * fraction, box!.y + box!.height / 2);
  await page.waitForTimeout(60);
}

async function centerPixel(page: import('@playwright/test').Page) {
  return page.locator('.stage canvas').evaluate((canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d')!;
    return Array.from(ctx.getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data);
  });
}

function collectConsoleIssues(page: import('@playwright/test').Page) {
  const issues: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'warning' || message.type() === 'error') {
      if (message.text().includes('The AudioContext was not allowed to start')) return;
      if (message.text().includes('Multiple readback operations using getImageData')) return;
      issues.push(`${message.type()}: ${message.text()}`);
    }
  });
  page.on('pageerror', (error) => {
    issues.push(`pageerror: ${error.message}`);
  });
  return issues;
}

test('exports Motif JSON and reopens it through the real Open flow', async ({ page }, testInfo) => {
  const exportedName = `E2E JSON Round Trip ${Date.now()}`;
  const mutatedName = 'Mutated after export';

  await startWideBlank(page);
  await page.locator('.scene-name-input').fill(exportedName);
  await page.getByRole('button', { name: /Circle/ }).click();

  await page.getByRole('button', { name: 'Export' }).click();
  const modal = page.locator('.modal');
  await expect(modal.getByRole('heading', { name: 'Export' })).toBeVisible();
  await modal.locator('select').first().selectOption('json');
  await expect(modal.locator('.export-summary')).toContainText('Project file');

  const downloadPromise = page.waitForEvent('download');
  await modal.getByRole('button', { name: 'Export' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(`${exportedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.motif.json`);

  const downloadPath = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(downloadPath);
  const exported = JSON.parse(await readFile(downloadPath, 'utf8'));
  expect(exported).toMatchObject({
    name: exportedName,
    width: 1920,
    height: 1080,
    entities: [expect.objectContaining({ type: 'circle' })],
  });

  await expect(modal.getByRole('status')).toContainText('Download requested');
  await modal.locator('.modal-close').click();
  await page.locator('.scene-name-input').fill(mutatedName);
  await expect(page.locator('.scene-name-input')).toHaveValue(mutatedName);

  const fileChooserPromise = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Open' }).click();
  const chooser = await fileChooserPromise;
  await chooser.setFiles(downloadPath);

  await expect(page.locator('.scene-name-input')).toHaveValue(exportedName);
  await expect(page.locator('.header-alert[role="alert"]')).toHaveCount(0);
  await expect(page.locator('.header-alert.intake')).toContainText('Intake check: Clean');
  await expect(page.locator('.layer-name', { hasText: 'Circle' })).toBeVisible();
});

test('opens dirty Motif JSON with an intake receipt and Doctor repair route', async ({ page }, testInfo) => {
  const issues = collectConsoleIssues(page);
  const dirtyPath = testInfo.outputPath('dirty-intake.motif.json');
  await writeFile(
    dirtyPath,
    JSON.stringify({
      name: 'Dirty Intake',
      width: 160,
      height: 90,
      duration: 3,
      fps: 120,
      background: '#101014',
      entities: [
        {
          id: 'headline',
          name: 'Headline',
          type: 'text',
          x: 8,
          y: 10,
          text: 'LOW',
          fontSize: 16,
          fill: '#FFFFFF',
          sounds: [{ effect: 'pop', t: 9 }],
          animations: [{ property: 'opacity', keyframes: [{ t: 1.4, value: 1 }] }],
        },
      ],
    })
  );

  await startWideBlank(page);
  const fileChooserPromise = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Open' }).click();
  const chooser = await fileChooserPromise;
  await chooser.setFiles(dirtyPath);

  await expect(page.locator('.scene-name-input')).toHaveValue('Dirty Intake');
  const receipt = page.locator('.header-alert.intake');
  await expect(receipt).toContainText('Intake check:');
  await expect(receipt).toContainText('Doctor intake:');
  await receipt.getByRole('button', { name: 'Review in Doctor' }).click();
  await expect(page.locator('.doctor-tab')).toContainText('Intake check:');
  await expect(page.locator('.intake-card')).toContainText('Sound cue time was clamped');
  await expect(page.locator('.intake-card')).toContainText('Fit safe area');

  await page.locator('.intake-card').getByRole('button', { name: 'Fit safe area' }).click();
  await expect(page.locator('.doctor-receipt')).toContainText('Moved Headline inside title safe area.');
  await expect(page.locator('.doctor-issue').filter({ hasText: 'safe-area.text' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Export' }).click();
  const modal = page.locator('.modal');
  await modal.locator('select').first().selectOption('json');
  const downloadPromise = page.waitForEvent('download');
  await modal.getByRole('button', { name: 'Export' }).click();
  const download = await downloadPromise;
  const downloadPath = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(downloadPath);
  const exported = JSON.parse(await readFile(downloadPath, 'utf8'));
  expect(JSON.stringify(exported)).not.toContain('motif.intakeReceipt.v1');
  expect(issues).toEqual([]);
});

test('edits and exports entity clip ranges from the live canvas', async ({ page }, testInfo) => {
  const issues = collectConsoleIssues(page);
  const scene = clipProofScene();

  await openAutosavedScene(page, scene);
  await page.locator('.transport-btn').first().click();
  await page.locator('.side-tab[title="Layers"]').click();
  await page.locator('.layer-name', { hasText: 'Coral dot' }).click();
  const inspector = page.locator('.panel.right');
  const clipSection = inspector.locator('.clip-section');
  await expect(clipSection).toContainText('Clip range 1.00s to 2.00s');
  await expect(page.locator('.tl-clip.selected')).toBeVisible();

  await scrubTo(page, 0.125);
  expect((await centerPixel(page))[0]).toBeLessThan(80);
  await clipSection.getByRole('button', { name: 'Set in' }).click();
  await expect(clipSection).toContainText('Clip range 0.50s to 2.00s');
  await page.waitForTimeout(60);
  expect((await centerPixel(page))[0]).toBeGreaterThan(200);

  await scrubTo(page, 0.375);
  expect((await centerPixel(page))[0]).toBeGreaterThan(200);

  await clipSection.locator('input').nth(1).fill('3');
  await expect(clipSection).toContainText('Clip range 0.50s to 3.00s');
  const outHandle = page.locator('.tl-clip-handle.out');
  const handleBox = await outHandle.boundingBox();
  const areaBox = await page.locator('.tl-area-in').boundingBox();
  expect(handleBox).not.toBeNull();
  expect(areaBox).not.toBeNull();
  await page.mouse.move(handleBox!.x + handleBox!.width / 2, handleBox!.y + handleBox!.height / 2);
  await page.mouse.down();
  await page.mouse.move(handleBox!.x + handleBox!.width / 2 - areaBox!.width / 8, handleBox!.y + handleBox!.height / 2);
  await page.mouse.up();
  await expect(clipSection).toContainText('Clip range 0.50s to 2.50s');

  await scrubTo(page, 0.625);
  expect((await centerPixel(page))[0]).toBeLessThan(80);
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const scene = JSON.parse(localStorage.getItem('motif.autosave') || '{}');
        const dot = scene.entities?.find((entity: { id: string }) => entity.id === 'coral-dot');
        return { in: dot?.in, out: dot?.out };
      })
    )
    .toEqual({ in: 0.5, out: 2.5 });

  await page.getByRole('button', { name: 'Export' }).click();
  const modal = page.locator('.modal');
  await modal.locator('select').first().selectOption('json');
  const downloadPromise = page.waitForEvent('download');
  await modal.getByRole('button', { name: 'Export' }).click();
  const download = await downloadPromise;
  const downloadPath = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(downloadPath);
  const exported = JSON.parse(await readFile(downloadPath, 'utf8'));
  const exportedDot = exported.entities.find((entity: { id: string }) => entity.id === 'coral-dot');
  expect(exportedDot).toMatchObject({ in: 0.5, out: 2.5 });

  expect(issues).toEqual([]);
});

test('exports a real WebM download with inspectable video metadata', async ({ page }, testInfo) => {
  const issues = collectConsoleIssues(page);
  const scene = tinyExportScene('WebM artifact proof');

  await openAutosavedScene(page, scene);
  await page.getByRole('button', { name: 'Export' }).click();
  const modal = page.locator('.modal');
  await expect(modal.getByRole('heading', { name: 'Export' })).toBeVisible();
  await modal.locator('select').first().selectOption('webm');
  await expect(modal.locator('.export-summary')).toContainText('WebM video');

  const downloadPromise = page.waitForEvent('download');
  await modal.getByRole('button', { name: 'Export' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('webm-artifact-proof.webm');

  const downloadPath = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(downloadPath);
  const metadata = inspectWebM(await readFile(downloadPath));
  const metadataPath = testInfo.outputPath('webm-metadata.json');
  await writeFile(metadataPath, JSON.stringify(metadata, null, 2));
  await testInfo.attach('webm-metadata.json', {
    path: metadataPath,
    contentType: 'application/json',
  });

  expect(metadata.bytes).toBeGreaterThan(1000);
  expect(metadata.videoCodec).toMatch(/^V_VP[89]$/);
  expect(metadata.width).toBe(scene.width);
  expect(metadata.height).toBe(scene.height);
  if (metadata.durationSeconds !== null) {
    expect(metadata.durationSeconds).toBeGreaterThan(0.1);
    expect(metadata.durationSeconds).toBeLessThan(1);
  }
  await expect(modal.getByRole('status')).toContainText('Download requested');
  await expect(modal.getByRole('status')).toContainText('WEBM');
  expect(issues).toEqual([]);
});

test('exports a real MP4 download with H.264 video and AAC audio metadata', async ({ page }, testInfo) => {
  const issues = collectConsoleIssues(page);
  const scene = tinyExportScene('MP4 AAC artifact proof');

  await openAutosavedScene(page, scene);
  const support = await page.evaluate(async () => ({
    videoEncoder: typeof VideoEncoder !== 'undefined',
    audioEncoder: typeof AudioEncoder !== 'undefined',
    h264: typeof VideoEncoder !== 'undefined'
      ? (await VideoEncoder.isConfigSupported({ codec: 'avc1.640028', width: 160, height: 90, bitrate: 500_000, framerate: 30 })).supported
      : false,
    aac: typeof AudioEncoder !== 'undefined'
      ? (await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: 48_000, numberOfChannels: 2, bitrate: 192_000 })).supported
      : false,
  }));
  test.skip(!support.videoEncoder || !support.audioEncoder || !support.h264 || !support.aac, `MP4/AAC proof requires WebCodecs H.264 + AAC support: ${JSON.stringify(support)}`);

  await page.getByRole('button', { name: 'Export' }).click();
  const modal = page.locator('.modal');
  await expect(modal.getByRole('heading', { name: 'Export' })).toBeVisible();
  await expect(modal.locator('.export-summary')).toContainText('MP4 video');

  const downloadPromise = page.waitForEvent('download');
  await modal.getByRole('button', { name: 'Export' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('mp4-aac-artifact-proof.mp4');

  const downloadPath = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(downloadPath);
  const metadata = inspectMp4(await readFile(downloadPath));
  const metadataPath = testInfo.outputPath('mp4-metadata.json');
  await writeFile(metadataPath, JSON.stringify({ support, metadata }, null, 2));
  await testInfo.attach('mp4-metadata.json', {
    path: metadataPath,
    contentType: 'application/json',
  });

  expect(metadata.bytes).toBeGreaterThan(1000);
  expect(metadata.videoCodec).toMatch(/^avc/);
  expect(metadata.audioCodec).toBe('mp4a');
  expect(metadata.width).toBe(scene.width);
  expect(metadata.height).toBe(scene.height);
  expect(metadata.durationSeconds).not.toBeNull();
  expect(metadata.durationSeconds ?? 0).toBeGreaterThan(0.1);
  expect(metadata.durationSeconds ?? 0).toBeLessThan(1);
  await expect(modal.getByRole('status')).toContainText('Download requested');
  await expect(modal.getByRole('status')).toContainText('MP4');
  expect(issues).toEqual([]);
});

test('shows the MP4 fallback error when WebCodecs is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'VideoEncoder', { configurable: true, value: undefined });
  });

  await startWideBlank(page);
  await page.locator('.scene-name-input').fill('MP4 fallback smoke');
  await page.getByRole('button', { name: 'Export' }).click();
  const modal = page.locator('.modal');
  await expect(modal.getByRole('heading', { name: 'Export' })).toBeVisible();
  await modal.getByRole('button', { name: 'Export' }).click();

  await expect(modal.locator('.ai-error')).toContainText('MP4 export needs a Chromium-based browser');
});
