import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

function flattenEntities(entities: Array<Record<string, unknown>>): Array<Record<string, unknown>> {
  return entities.flatMap((entity) => [
    entity,
    ...flattenEntities(Array.isArray(entity.children) ? (entity.children as Array<Record<string, unknown>>) : []),
  ]);
}

test('saves and carries a local brand kit into pitch deck starts and appended slides', async ({ page }, testInfo) => {
  const consoleIssues: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      consoleIssues.push(message.text());
    }
  });

  await page.goto('/');
  await page.getByRole('button', { name: /^Pitch deck/ }).click();
  await expect(page.locator('.scene-name-input')).toHaveValue(/Kicker Headline/);

  await page.locator('.side-tab[title="Brand"]').click();
  await page.getByLabel('Brand name').fill('DeckCo');
  await page.getByLabel('Heading font').selectOption('serif');
  await page.getByLabel('Body font').selectOption('mono');
  await page.getByRole('button', { name: 'Save kit from scene' }).click();
  await expect(page.locator('.brand-status')).toContainText('Brand kit saved');
  await expect(page.locator('.brand-kit-head')).toContainText('DeckCo');
  await page.getByLabel('Brand color 1', { exact: true }).fill('#0A0A0B');
  await page.getByLabel('Brand color 2', { exact: true }).fill('#FF3366');
  await page.getByRole('button', { name: 'Save palette' }).click();
  await expect(page.locator('.brand-status')).toContainText('Brand palette saved');

  const saved = await page.evaluate(() => localStorage.getItem('motif.brandKit'));
  expect(saved).toContain('DeckCo');
  expect(saved).toContain('"headingFont":"serif"');
  expect(saved).toContain('"bodyFont":"mono"');
  const savedKit = JSON.parse(saved ?? '{}');
  expect(savedKit.palette.slice(0, 2)).toEqual(['#0A0A0B', '#FF3366']);

  await page.locator('.side-tab[title="Slides"]').click();
  await page.getByRole('button', { name: 'Restart pitch deck' }).click();
  await expect(page.locator('.deck-summary strong')).toContainText('1 slide');

  const productSlide = page.locator('.deck-slide-card').filter({ hasText: 'Product' });
  await productSlide.getByRole('button', { name: 'Add slide' }).click();
  await expect(page.locator('.deck-summary strong')).toContainText('2 slides');
  await expect(page.locator('.deck-outline')).toContainText('Product');
  await expect(page.locator('.timeline')).toBeVisible();

  await page.locator('.header').getByRole('button', { name: 'Export' }).click();
  const modal = page.locator('.modal');
  await expect(modal.getByRole('heading', { name: 'Export' })).toBeVisible();
  await modal.locator('select').first().selectOption('json');
  const downloadPromise = page.waitForEvent('download');
  await modal.getByRole('button', { name: 'Export' }).click();
  const download = await downloadPromise;
  const downloadPath = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(downloadPath);
  const exported = JSON.parse(await readFile(downloadPath, 'utf8'));
  const exportedEntities = flattenEntities(exported.entities);
  const textEntities = exportedEntities.filter((entity) => entity.type === 'text' || entity.type === 'dottext');
  const appendedTextEntities = textEntities.filter((entity) => typeof entity.id === 'string' && entity.id.startsWith('b-'));

  expect(exported.deck?.slides.map((slide: { label: string }) => slide.label)).toEqual(['Opener', 'Product']);
  expect(exported.palette).toEqual(savedKit.palette);
  expect(exported.background).toBe(savedKit.palette[0]);
  expect(textEntities.some((entity) => entity.font === 'serif')).toBe(true);
  expect(textEntities.some((entity) => entity.font === 'mono')).toBe(true);
  expect(appendedTextEntities.length).toBeGreaterThan(0);
  expect(appendedTextEntities.every((entity) => entity.font === 'serif' || entity.font === 'mono')).toBe(true);
  expect(appendedTextEntities.some((entity) => entity.font === 'serif')).toBe(true);
  expect(appendedTextEntities.some((entity) => entity.font === 'mono')).toBe(true);

  expect(consoleIssues).toEqual([]);
});

test('exports, imports, and applies a portable brand kit share pack', async ({ page }, testInfo) => {
  const consoleIssues: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      consoleIssues.push(message.text());
    }
  });

  await page.goto('/');
  await page.locator('.goal-card').filter({ hasText: 'Logo reveal' }).click();
  await page.locator('.side-tab[title="Brand"]').click();

  await page
    .locator('input[accept="image/png,image/svg+xml,image/webp,image/jpeg"]')
    .setInputFiles({
      name: 'shareco-logo.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lL3N3wAAAABJRU5ErkJggg==',
        'base64'
      ),
    });
  await expect(page.locator('.brand-status')).toContainText('Logo saved to brand kit');
  await page.getByLabel('Brand name').fill('ShareCo');
  await page.getByLabel('Heading font').selectOption('serif');
  await page.getByLabel('Body font').selectOption('mono');
  await page.getByRole('button', { name: 'Save kit from scene' }).click();
  await expect(page.locator('.brand-status')).toContainText('Brand kit saved');
  await page.getByLabel('Brand color 1', { exact: true }).fill('#0A0A0B');
  await page.getByLabel('Brand color 2', { exact: true }).fill('#FF3366');

  const packDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export pack' }).click();
  const packDownload = await packDownloadPromise;
  expect(packDownload.suggestedFilename()).toBe('shareco.motif-kit.json');
  const packPath = testInfo.outputPath(packDownload.suggestedFilename());
  await packDownload.saveAs(packPath);
  const packText = await readFile(packPath, 'utf8');
  const pack = JSON.parse(packText);
  expect(pack).toMatchObject({
    schema: 'motif.brandKit.v1',
    profile: {
      name: 'ShareCo',
      headingFont: 'serif',
      bodyFont: 'mono',
      logo: { kind: 'data-image', mimeType: 'image/png' },
    },
  });
  expect(pack.profile.palette.slice(0, 2)).toEqual(['#0A0A0B', '#FF3366']);
  await expect(page.locator('.brand-pack-receipt')).toContainText('Kit exported');
  await expect(page.locator('.brand-pack-receipt')).toContainText('shareco.motif-kit.json');

  await page.getByLabel('Brand name').fill('TempCo');
  await page.getByLabel('Heading font').selectOption('sans');
  await page.getByLabel('Body font').selectOption('sans');
  await page.getByLabel('Brand color 1', { exact: true }).fill('#222222');
  await page.getByRole('button', { name: 'Save palette' }).click();
  await expect(page.locator('.brand-kit-head')).toContainText('TempCo');

  await page.locator('input[accept=".motif-kit.json,application/json"]').setInputFiles(packPath);
  await expect(page.locator('.brand-pack-receipt')).toContainText('Kit imported');
  await expect(page.locator('.brand-pack-receipt')).toContainText('Scene unchanged until you apply the kit');
  await expect(page.getByLabel('Brand name')).toHaveValue('ShareCo');
  const importedKit = await page.evaluate(() => localStorage.getItem('motif.brandKit'));
  expect(importedKit).toContain('ShareCo');
  expect(importedKit).toContain('"headingFont":"serif"');

  await page.getByRole('button', { name: 'Apply kit to scene' }).click();
  await expect(page.locator('.brand-pack-receipt')).toContainText('Kit applied');

  await page.locator('.header').getByRole('button', { name: 'Export' }).click();
  const modal = page.locator('.modal');
  await modal.locator('select').first().selectOption('json');
  const sceneDownloadPromise = page.waitForEvent('download');
  await modal.getByRole('button', { name: 'Export' }).click();
  const sceneDownload = await sceneDownloadPromise;
  const scenePath = testInfo.outputPath(sceneDownload.suggestedFilename());
  await sceneDownload.saveAs(scenePath);
  const sceneText = await readFile(scenePath, 'utf8');
  const exported = JSON.parse(sceneText);
  const exportedEntities = flattenEntities(exported.entities);
  const logoEntities = exportedEntities.filter((entity) => entity.logoSlot === true);

  expect(exported.palette.slice(0, 2)).toEqual(['#0A0A0B', '#FF3366']);
  expect(logoEntities.some((entity) => typeof entity.src === 'string' && entity.src.startsWith('data:image/png;base64,'))).toBe(true);
  expect(sceneText).not.toContain('motif.brandKitReceipt');
  expect(sceneText).not.toContain('motif-kit');
  expect(consoleIssues).toEqual([]);
});
