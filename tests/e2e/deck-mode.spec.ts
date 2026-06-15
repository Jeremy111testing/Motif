import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

function structuralDeckScene() {
  return {
    name: 'Edited structural deck',
    width: 1920,
    height: 1080,
    duration: 15,
    fps: 60,
    background: '#101014',
    entities: [
      {
        id: 'opener-title',
        type: 'text',
        deckSlideId: 'opener-1',
        x: 960,
        y: 420,
        text: 'Opener',
        fontSize: 92,
        fill: '#FFFFFF',
        in: 0,
        out: 4.8,
        animations: [{ property: 'opacity', keyframes: [{ t: 0.1, value: 0 }, { t: 4.5, value: 1 }] }],
      },
      {
        id: 'product-title',
        type: 'text',
        deckSlideId: 'product-2',
        x: 960,
        y: 540,
        text: 'Edited product copy',
        fontSize: 84,
        fill: '#7DD3FC',
        in: 5,
        out: 9,
        animations: [{ property: 'x', keyframes: [{ t: 5.2, value: 780 }, { t: 8.4, value: 900 }] }],
        sounds: [{ effect: 'pop', t: 5.5 }],
      },
      {
        id: 'proof-title',
        type: 'text',
        deckSlideId: 'proof-3',
        x: 960,
        y: 660,
        text: 'Proof',
        fontSize: 76,
        fill: '#FDE68A',
        in: 9,
        out: 15,
        animations: [{ property: 'opacity', keyframes: [{ t: 9.3, value: 0 }, { t: 14.2, value: 1 }] }],
      },
    ],
    deck: {
      kind: 'pitch',
      slides: [
        { id: 'opener-1', label: 'Opener', role: 'Thesis', templateId: 'tc-kicker-headline', start: 0, duration: 5 },
        { id: 'product-2', label: 'Product', role: 'Demo beat', templateId: 'gl-hotkey', start: 5, duration: 4 },
        { id: 'proof-3', label: 'Proof', role: 'Proof', templateId: 'gl-card-cascade', start: 9, duration: 6 },
      ],
    },
  };
}

test('starts a pitch deck and appends an animated slide beat', async ({ page }, testInfo) => {
  const consoleIssues: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      if (message.text().includes('AudioContext was not allowed to start')) return;
      consoleIssues.push(message.text());
    }
  });

  await page.goto('/');
  await page.getByRole('button', { name: /^Pitch deck/ }).click();

  await expect(page.locator('.scene-name-input')).toHaveValue(/Kicker Headline/);
  await expect(page.getByRole('button', { name: 'Slides' })).toHaveClass(/on/);
  await expect(page.locator('.deck-summary')).toContainText('Pitch deck timeline');
  await expect(page.locator('.deck-summary strong')).toContainText('1 slide');
  const guide = page.locator('.deck-guide');
  await expect(guide).toContainText('Pitch deck guide');
  await expect(guide).toContainText('Product beat');
  await expect(page.locator('.deck-outline')).toContainText('Opener');
  await expect(page.locator('.tl-deckrow')).toContainText('Opener');

  const durationText = await page.locator('.transport .time').last().innerText();
  const beforeDuration = Number.parseFloat(durationText);
  expect(beforeDuration).toBeGreaterThan(0);

  const productSlide = page.locator('.deck-slide-card').filter({ hasText: 'Product' });
  await guide.locator('.deck-guide-step').filter({ hasText: 'Product beat' }).click();

  await expect(page.locator('.scene-name-input')).toHaveValue(/Kicker Headline \+ Hotkey/);
  await expect(productSlide.getByRole('button')).toHaveText('Added');
  await expect(page.locator('.deck-summary strong')).toContainText('2 slides');
  await expect(guide.locator('.deck-guide-step').filter({ hasText: 'Product beat' })).toContainText('Ready');
  await expect.poll(async () => Number.parseFloat(await page.locator('.transport .time').last().innerText())).toBeGreaterThan(beforeDuration);
  const outline = page.locator('.deck-outline');
  await expect(outline).toContainText('Product');
  await expect(page.locator('.tl-deckrow')).toContainText('Product');

  await page.getByRole('button', { name: 'Duplicate Product beat' }).click();
  await expect(page.locator('.deck-summary strong')).toContainText('3 slides');
  await expect(page.locator('.tl-deckrow')).toContainText('Product');
  await expect
    .poll(async () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('motif.autosave') || '{}').deck?.slides.map((slide: { label: string }) => slide.label))
    )
    .toEqual(['Opener', 'Product', 'Product']);

  await page.getByRole('button', { name: 'Jump to Opener slide' }).click();
  await expect.poll(async () => Number.parseFloat(await page.locator('.transport .time').first().innerText())).toBeLessThan(0.15);
  const productJump = page.getByRole('button', { name: 'Jump to Product slide' }).first();
  const productRange = await productJump.locator('b').innerText();
  const productStart = Number.parseFloat(productRange);
  await productJump.click();
  await expect
    .poll(async () => Math.abs(Number.parseFloat(await page.locator('.transport .time').first().innerText()) - productStart))
    .toBeLessThan(0.15);

  await page.waitForTimeout(500);
  const savedDeck = await page.evaluate(() => JSON.parse(localStorage.getItem('motif.autosave') || '{}').deck);
  expect(savedDeck?.slides.map((slide: { label: string }) => slide.label)).toEqual(['Opener', 'Product', 'Product']);
  expect(savedDeck?.slides.map((slide: { templateId: string }) => slide.templateId)).toEqual([
    'tc-kicker-headline',
    'gl-hotkey',
    'gl-hotkey',
  ]);

  await guide.locator('.deck-guide-step').filter({ hasText: 'Assist context' }).click();
  await expect(page.getByRole('button', { name: 'Assist' })).toHaveClass(/on/);
  await expect(page.locator('.assist-capsule')).toContainText('Deck');
  await expect(page.locator('.assist-capsule')).toContainText('Product');

  await page.getByRole('button', { name: 'Slides' }).click();
  await page.locator('.deck-guide-step').filter({ hasText: 'Export handoff' }).click();
  const modal = page.locator('.modal');
  await expect(modal.getByRole('heading', { name: 'Export' })).toBeVisible();
  await expect(modal).toContainText('HD Product Demo');
  await modal.locator('select').first().selectOption('json');
  const downloadPromise = page.waitForEvent('download');
  await modal.getByRole('button', { name: 'Export' }).click();
  const download = await downloadPromise;
  const downloadPath = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(downloadPath);
  const exported = JSON.parse(await readFile(downloadPath, 'utf8'));
  expect(exported.deck?.slides.map((slide: { label: string }) => slide.label)).toEqual(['Opener', 'Product', 'Product']);
  expect(exported.deck?.slides.map((slide: { id: string }) => slide.id)).toEqual(['opener-1', 'product-2', 'product-3']);

  await expect(page.locator('.timeline')).toBeVisible();
  expect(consoleIssues).toEqual([]);
});

test('chooses a cut deck transition and reopens it through exported JSON', async ({ page }, testInfo) => {
  const consoleIssues: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      if (message.text().includes('AudioContext was not allowed to start')) return;
      consoleIssues.push(message.text());
    }
  });

  await page.goto('/');
  await page.getByRole('button', { name: /^Pitch deck/ }).click();
  await page.getByLabel('Next deck slide transition').selectOption('cut');
  await expect(page.getByLabel('Next deck slide transition')).toHaveValue('cut');

  const guide = page.locator('.deck-guide');
  await guide.locator('.deck-guide-step').filter({ hasText: 'Product beat' }).click();
  const productItem = page.locator('.deck-outline-item').filter({ hasText: 'Product' });
  await expect(productItem).toContainText('Cut');
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const scene = JSON.parse(localStorage.getItem('motif.autosave') || '{}');
        return {
          duration: scene.duration,
          slides: scene.deck?.slides.map((slide: { label: string; start: number; duration: number; transition?: string }) => ({
            label: slide.label,
            start: slide.start,
            duration: slide.duration,
            transition: slide.transition,
          })),
          hasBackdrop: (scene.entities ?? []).some((entity: { id: string }) => entity.id === 'chain-backdrop'),
        };
      })
    )
    .toEqual(
      expect.objectContaining({
        slides: [expect.objectContaining({ label: 'Opener', start: 0 }), expect.objectContaining({ label: 'Product', transition: 'cut' })],
        hasBackdrop: false,
      })
    );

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
  expect(exported.deck?.slides.at(-1)).toMatchObject({ label: 'Product', transition: 'cut' });
  expect(exported.entities.some((entity: { id: string }) => entity.id === 'chain-backdrop')).toBe(false);

  await modal.locator('.modal-close').click();
  await page.locator('.scene-name-input').fill('Mutated after transition export');
  const fileChooserPromise = page.waitForEvent('filechooser');
  await page.locator('.header').getByRole('button', { name: 'Open' }).click();
  const chooser = await fileChooserPromise;
  await chooser.setFiles(downloadPath);

  await expect(page.locator('.scene-name-input')).toHaveValue(exported.name);
  await page.getByRole('button', { name: 'Slides' }).click();
  await expect(page.locator('.deck-outline-item').filter({ hasText: 'Product' })).toContainText('Cut');
  await expect
    .poll(async () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('motif.autosave') || '{}').deck?.slides.at(-1)?.transition)
    )
    .toBe('cut');

  expect(consoleIssues).toEqual([]);
});

test('edits deck slide duration and preserves the paced deck through autosave and export', async ({ page }, testInfo) => {
  const consoleIssues: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      if (message.text().includes('AudioContext was not allowed to start')) return;
      consoleIssues.push(message.text());
    }
  });

  await page.addInitScript((scene) => {
    localStorage.clear();
    localStorage.setItem('motif.autosave', JSON.stringify(scene));
  }, structuralDeckScene());

  await page.goto('/');
  await expect(page.locator('.scene-name-input')).toHaveValue('Edited structural deck');
  await page.getByRole('button', { name: 'Slides' }).click();
  const productItem = page.locator('.deck-outline-item').filter({ hasText: 'Product' });
  const productDuration = productItem.getByRole('spinbutton', { name: 'Product duration seconds' });
  await expect(productDuration).toHaveValue('4');

  await productDuration.fill('5.5');

  await expect(productDuration).toHaveValue('5.5');
  await expect(productItem.locator('.deck-outline-jump b')).toContainText('5.0-10.5s');
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const scene = JSON.parse(localStorage.getItem('motif.autosave') || '{}');
        const product = scene.entities.find((entity: { id: string }) => entity.id === 'product-title');
        const proof = scene.entities.find((entity: { id: string }) => entity.id === 'proof-title');
        return {
          duration: scene.duration,
          slides: scene.deck?.slides.map((slide: { id: string; start: number; duration: number }) => `${slide.id}:${slide.start}-${slide.duration}`),
          product: {
            in: product?.in,
            out: product?.out,
            keys: product?.animations?.[0]?.keyframes.map((keyframe: { t: number }) => keyframe.t),
            sound: product?.sounds?.[0]?.t,
          },
          proof: {
            in: proof?.in,
            out: proof?.out,
            keys: proof?.animations?.[0]?.keyframes.map((keyframe: { t: number }) => keyframe.t),
          },
        };
      })
    )
    .toEqual({
      duration: 16.5,
      slides: ['opener-1:0-5', 'product-2:5-5.5', 'proof-3:10.5-6'],
      product: { in: 5, out: 9, keys: [5.2, 8.4], sound: 5.5 },
      proof: { in: 10.5, out: 16.5, keys: [10.8, 15.7] },
    });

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

  expect(exported.duration).toBe(16.5);
  expect(exported.deck?.slides.map((slide: { id: string; start: number; duration: number }) => `${slide.id}:${slide.start}-${slide.duration}`)).toEqual([
    'opener-1:0-5',
    'product-2:5-5.5',
    'proof-3:10.5-6',
  ]);
  const exportedProduct = exported.entities.find((entity: { id: string }) => entity.id === 'product-title');
  const exportedProof = exported.entities.find((entity: { id: string }) => entity.id === 'proof-title');
  expect({
    product: {
      in: exportedProduct?.in,
      out: exportedProduct?.out,
      keys: exportedProduct?.animations?.[0]?.keyframes.map((keyframe: { t: number }) => keyframe.t),
      sound: exportedProduct?.sounds?.[0]?.t,
    },
    proof: {
      in: exportedProof?.in,
      out: exportedProof?.out,
      keys: exportedProof?.animations?.[0]?.keyframes.map((keyframe: { t: number }) => keyframe.t),
    },
  }).toEqual({
    product: { in: 5, out: 9, keys: [5.2, 8.4], sound: 5.5 },
    proof: { in: 10.5, out: 16.5, keys: [10.8, 15.7] },
  });

  await modal.locator('.modal-close').click();
  await page.locator('.scene-name-input').fill('Mutated after deck export');
  await expect(page.locator('.scene-name-input')).toHaveValue('Mutated after deck export');
  const fileChooserPromise = page.waitForEvent('filechooser');
  await page.locator('.header').getByRole('button', { name: 'Open' }).click();
  const chooser = await fileChooserPromise;
  await chooser.setFiles(downloadPath);

  await expect(page.locator('.scene-name-input')).toHaveValue('Edited structural deck');
  await page.getByRole('button', { name: 'Slides' }).click();
  await expect(page.locator('.deck-outline-item').filter({ hasText: 'Product' }).locator('.deck-outline-jump b')).toContainText('5.0-10.5s');
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const scene = JSON.parse(localStorage.getItem('motif.autosave') || '{}');
        const proof = scene.entities.find((entity: { id: string }) => entity.id === 'proof-title');
        return {
          duration: scene.duration,
          slides: scene.deck?.slides.map((slide: { id: string; start: number; duration: number }) => `${slide.id}:${slide.start}-${slide.duration}`),
          proof: {
            in: proof?.in,
            out: proof?.out,
            keys: proof?.animations?.[0]?.keyframes.map((keyframe: { t: number }) => keyframe.t),
          },
        };
      })
    )
    .toEqual({
      duration: 16.5,
      slides: ['opener-1:0-5', 'product-2:5-5.5', 'proof-3:10.5-6'],
      proof: { in: 10.5, out: 16.5, keys: [10.8, 15.7] },
    });

  expect(consoleIssues).toEqual([]);
});

test('reorders and deletes deck slides without losing edited scene content', async ({ page }) => {
  const consoleIssues: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      if (message.text().includes('AudioContext was not allowed to start')) return;
      consoleIssues.push(message.text());
    }
  });

  await page.addInitScript((scene) => {
    localStorage.clear();
    localStorage.setItem('motif.autosave', JSON.stringify(scene));
  }, structuralDeckScene());

  await page.goto('/');
  await expect(page.locator('.scene-name-input')).toHaveValue('Edited structural deck');
  await page.getByRole('button', { name: 'Slides' }).click();
  await expect(page.locator('.deck-summary strong')).toContainText('3 slides');
  await expect(page.locator('.deck-outline')).toContainText('Product');
  await expect(page.getByRole('button', { name: 'Move slide 1 Opener up' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Move slide 3 Proof down' })).toBeDisabled();

  await page.getByRole('button', { name: 'Move slide 2 Product up' }).click();

  await expect
    .poll(async () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('motif.autosave') || '{}').deck?.slides.map((slide: { id: string }) => slide.id))
    )
    .toEqual(['product-2', 'opener-1', 'proof-3']);
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const product = JSON.parse(localStorage.getItem('motif.autosave') || '{}').entities.find((entity: { id: string }) => entity.id === 'product-title');
        return {
          text: product?.text,
          in: product?.in,
          out: product?.out,
          keys: product?.animations?.[0]?.keyframes.map((keyframe: { t: number }) => keyframe.t),
          sound: product?.sounds?.[0]?.t,
        };
      })
    )
    .toEqual({ text: 'Edited product copy', in: 0, out: 4, keys: [0.2, 3.4], sound: 0.5 });

  await page.getByRole('button', { name: 'Delete slide 2 Opener' }).click();

  await expect
    .poll(async () =>
      page.evaluate(() => {
        const scene = JSON.parse(localStorage.getItem('motif.autosave') || '{}');
        return {
          duration: scene.duration,
          slides: scene.deck?.slides.map((slide: { id: string; start: number; duration: number }) => `${slide.id}:${slide.start}-${slide.duration}`),
          hasOpener: scene.entities.some((entity: { id: string }) => entity.id === 'opener-title'),
          productText: scene.entities.find((entity: { id: string; text?: string }) => entity.id === 'product-title')?.text,
        };
      })
    )
    .toEqual({
      duration: 10,
      slides: ['product-2:0-4', 'proof-3:4-6'],
      hasOpener: false,
      productText: 'Edited product copy',
    });

  expect(consoleIssues).toEqual([]);
});
