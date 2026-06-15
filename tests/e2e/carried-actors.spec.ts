import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

function carriedActorScene() {
  return {
    name: 'Carried actor deck',
    width: 1920,
    height: 1080,
    duration: 12,
    fps: 60,
    background: '#101014',
    entities: [
      {
        id: 'product-mark',
        name: 'Product mark',
        type: 'circle',
        deckSlideId: 'product-1',
        x: 860,
        y: 520,
        radius: 34,
        fill: '#7DD3FC',
        in: 0,
        out: 4,
        animations: [{ property: 'x', keyframes: [{ t: 0.2, value: 820 }, { t: 3.2, value: 900 }] }],
        sounds: [{ effect: 'pop', t: 0.5 }],
      },
      {
        id: 'proof-title',
        name: 'Proof title',
        type: 'text',
        deckSlideId: 'proof-2',
        x: 960,
        y: 640,
        text: 'Proof',
        fontSize: 84,
        fill: '#FFFFFF',
        in: 4,
        out: 9,
      },
      {
        id: 'close-title',
        name: 'Close title',
        type: 'text',
        deckSlideId: 'close-3',
        x: 960,
        y: 640,
        text: 'Close',
        fontSize: 84,
        fill: '#FFFFFF',
        in: 9,
        out: 12,
      },
    ],
    deck: {
      kind: 'pitch',
      slides: [
        { id: 'product-1', label: 'Product', role: 'Demo beat', templateId: 'gl-hotkey', start: 0, duration: 4 },
        { id: 'proof-2', label: 'Proof', role: 'Proof', templateId: 'gl-card-cascade', start: 4, duration: 5 },
        { id: 'close-3', label: 'Close', role: 'Ask', templateId: 'tc-end-card', start: 9, duration: 3 },
      ],
    },
  };
}

function unlinkedActorScene() {
  const scene = carriedActorScene();
  return {
    ...scene,
    name: 'Unlinked actor deck',
    entities: [
      scene.entities[0],
      {
        ...scene.entities[0],
        id: 'product-mark-repeat',
        deckSlideId: 'proof-2',
        x: 872,
        y: 528,
        in: 4,
        out: 9,
        animations: [{ property: 'x', keyframes: [{ t: 4.2, value: 832 }, { t: 8.2, value: 912 }] }],
        sounds: [{ effect: 'pop', t: 4.5 }],
      },
      scene.entities[2],
    ],
  };
}

test('carries a selected layer to the next deck slide as a linked actor', async ({ page }) => {
  const consoleIssues: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      if (message.text().includes('AudioContext was not allowed to start')) return;
      consoleIssues.push(message.text());
    }
  });

  await page.goto('/');
  await page.evaluate((scene) => {
    localStorage.clear();
    localStorage.setItem('motif.autosave', JSON.stringify(scene));
  }, carriedActorScene());
  await page.reload();

  await expect(page.locator('.scene-name-input')).toHaveValue('Carried actor deck');
  await page.getByRole('button', { name: 'Layers' }).click();
  await page.locator('.layer-row').filter({ hasText: 'Product mark' }).click();
  await expect(page.getByRole('button', { name: 'Carry + link next' })).toBeEnabled();
  await page.getByRole('button', { name: 'Carry + link next' }).click();

  await expect
    .poll(async () =>
      page.evaluate(() => {
        const scene = JSON.parse(localStorage.getItem('motif.autosave') || '{}');
        const source = scene.entities.find((entity: { id: string }) => entity.id === 'product-mark');
        const clone = scene.entities.find((entity: { id: string }) => entity.id === 'product-mark-carry');
        return {
          sourceActor: source?.actorId,
          cloneActor: clone?.actorId,
          cloneSlide: clone?.deckSlideId,
          cloneIn: clone?.in,
          cloneOut: clone?.out,
          keys: clone?.animations?.[0]?.keyframes.map((keyframe: { t: number }) => keyframe.t),
          sound: clone?.sounds?.[0]?.t,
        };
      })
    )
    .toEqual({
      sourceActor: 'actor-product-mark',
      cloneActor: 'actor-product-mark',
      cloneSlide: 'proof-2',
      cloneIn: 4,
      cloneOut: 8,
      keys: [4.2, 7.2],
      sound: 4.5,
    });

  await page.keyboard.press('Control+Z');
  await expect
    .poll(async () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('motif.autosave') || '{}').entities.some((entity: { id: string }) => entity.id === 'product-mark-carry'))
    )
    .toBe(false);

  await page.keyboard.press('Control+Y');
  await expect
    .poll(async () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('motif.autosave') || '{}').entities.some((entity: { id: string }) => entity.id === 'product-mark-carry'))
    )
    .toBe(true);

  await page.locator('.side-tab[title="Doctor"]').click();
  await expect(page.locator('.doctor-tab')).not.toContainText('actor.');
  expect(consoleIssues).toEqual([]);
});

test('carries a selected actor to all later slides through autosave and JSON reopen', async ({ page }, testInfo) => {
  const consoleIssues: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      if (message.text().includes('AudioContext was not allowed to start')) return;
      consoleIssues.push(message.text());
    }
  });

  await page.goto('/');
  await page.evaluate((scene) => {
    localStorage.clear();
    localStorage.setItem('motif.autosave', JSON.stringify(scene));
  }, carriedActorScene());
  await page.reload();

  await expect(page.locator('.scene-name-input')).toHaveValue('Carried actor deck');
  await page.getByRole('button', { name: 'Layers' }).click();
  await page.locator('.layer-row').filter({ hasText: 'Product mark' }).click();
  await expect(page.getByRole('button', { name: 'Carry + link 2 slides' })).toBeEnabled();
  await page.getByRole('button', { name: 'Carry + link 2 slides' }).click();

  await expect
    .poll(async () =>
      page.evaluate(() => {
        const scene = JSON.parse(localStorage.getItem('motif.autosave') || '{}');
        const clips = (scene.entities ?? [])
          .filter((entity: { actorId?: string }) => entity.actorId === 'actor-product-mark')
          .map((entity: { id: string; deckSlideId?: string; in?: number; out?: number; animations?: { keyframes: { t: number }[] }[]; sounds?: { t?: number }[] }) => ({
            id: entity.id,
            slide: entity.deckSlideId,
            in: entity.in,
            out: entity.out,
            keys: entity.animations?.[0]?.keyframes.map((keyframe) => keyframe.t),
            sound: entity.sounds?.[0]?.t,
          }));
        return clips;
      })
    )
    .toEqual([
      { id: 'product-mark', slide: 'product-1', in: 0, out: 4, keys: [0.2, 3.2], sound: 0.5 },
      { id: 'product-mark-carry', slide: 'proof-2', in: 4, out: 8, keys: [4.2, 7.2], sound: 4.5 },
      { id: 'product-mark-carry-2', slide: 'close-3', in: 9, out: 12, keys: [9.2], sound: 9.5 },
    ]);
  await page.waitForTimeout(700);
  await expect
    .poll(async () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('motif.autosave') || '{}').entities.filter((entity: { actorId?: string }) => entity.actorId === 'actor-product-mark').length)
    )
    .toBe(3);

  await page.reload();
  await expect(page.locator('.scene-name-input')).toHaveValue('Carried actor deck');
  await expect
    .poll(async () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('motif.autosave') || '{}').entities.filter((entity: { actorId?: string }) => entity.actorId === 'actor-product-mark').length)
    )
    .toBe(3);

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
  expect(
    exported.entities
      .filter((entity: { actorId?: string }) => entity.actorId === 'actor-product-mark')
      .map((entity: { id: string; deckSlideId?: string; in?: number; out?: number }) => ({
        id: entity.id,
        slide: entity.deckSlideId,
        in: entity.in,
        out: entity.out,
      }))
  ).toEqual([
    { id: 'product-mark', slide: 'product-1', in: 0, out: 4 },
    { id: 'product-mark-carry', slide: 'proof-2', in: 4, out: 8 },
    { id: 'product-mark-carry-2', slide: 'close-3', in: 9, out: 12 },
  ]);

  await modal.locator('.modal-close').click();
  await page.locator('.scene-name-input').fill('Mutated after actor carry export');
  await expect(page.locator('.scene-name-input')).toHaveValue('Mutated after actor carry export');
  const fileChooserPromise = page.waitForEvent('filechooser');
  await page.locator('.header').getByRole('button', { name: 'Open' }).click();
  const chooser = await fileChooserPromise;
  await chooser.setFiles(downloadPath);

  await expect(page.locator('.scene-name-input')).toHaveValue(exported.name);
  await expect
    .poll(async () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('motif.autosave') || '{}').entities.filter((entity: { actorId?: string }) => entity.actorId === 'actor-product-mark').length)
    )
    .toBe(3);
  await page.locator('.side-tab[title="Layers"]').click();
  await expect(page.getByRole('button', { name: 'Select actor lane actor-product-mark' })).toBeVisible();
  await expect(page.locator('.actor-lanes')).toContainText('3 clips');
  await page.locator('.side-tab[title="Doctor"]').click();
  await expect(page.locator('.doctor-tab')).not.toContainText('actor.');
  expect(consoleIssues).toEqual([]);
});

test('links repeated actors from Doctor and unlinks selected actor clips from Layers', async ({ page }) => {
  const consoleIssues: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      if (message.text().includes('AudioContext was not allowed to start')) return;
      consoleIssues.push(message.text());
    }
  });

  await page.goto('/');
  await page.evaluate((scene) => {
    localStorage.clear();
    localStorage.setItem('motif.autosave', JSON.stringify(scene));
  }, unlinkedActorScene());
  await page.reload();

  await expect(page.locator('.scene-name-input')).toHaveValue('Unlinked actor deck');
  await page.locator('.side-tab[title="Doctor"]').click();
  await expect(page.locator('.doctor-tab')).toContainText('actor.unlinked-repeat');
  await page.getByRole('button', { name: 'Link repeat' }).click();
  await expect(page.locator('.doctor-receipt')).toContainText('Linked Product mark');
  await expect(page.locator('.doctor-tab')).not.toContainText('actor.unlinked-repeat');
  await expect
    .poll(async () =>
      page.evaluate(() =>
        JSON.parse(localStorage.getItem('motif.autosave') || '{}').entities
          .filter((entity: { id: string }) => entity.id === 'product-mark' || entity.id === 'product-mark-repeat')
          .map((entity: { actorId?: string }) => entity.actorId)
      )
    )
    .toEqual(['actor-product-mark', 'actor-product-mark']);

  await page.locator('.side-tab[title="Layers"]').click();
  await expect(page.locator('.actor-lanes')).toContainText('Actor lanes');
  await expect(page.getByRole('button', { name: 'Select actor lane actor-product-mark' })).toBeVisible();
  await page.getByRole('button', { name: 'Jump to Product mark in Proof' }).click();
  await expect(page.locator('.transport .time').first()).toHaveText('4.00s');
  await expect(page.locator('.layer-row.selected').filter({ hasText: 'Product mark' })).toHaveCount(1);
  await page.getByRole('button', { name: 'Select actor lane actor-product-mark' }).click();
  await expect(page.locator('.layer-row.selected').filter({ hasText: 'Product mark' })).toHaveCount(2);

  await page.locator('.side-tab[title="Doctor"]').click();
  await page.keyboard.press('Control+Z');
  await expect(page.locator('.doctor-tab')).toContainText('actor.unlinked-repeat');
  await page.keyboard.press('Control+Y');
  await expect(page.locator('.doctor-tab')).not.toContainText('actor.unlinked-repeat');

  await page.locator('.side-tab[title="Layers"]').click();
  await expect(page.locator('.layer-actor-panel')).toContainText('Linked actor');
  await page.getByRole('button', { name: 'Unlink selected' }).click();
  await expect(page.locator('.layer-actor-receipt')).toContainText('Unlinked selected clips');
  await page.locator('.side-tab[title="Doctor"]').click();
  await expect(page.locator('.doctor-tab')).toContainText('actor.unlinked-repeat');
  await expect
    .poll(async () =>
      page.evaluate(() =>
        JSON.parse(localStorage.getItem('motif.autosave') || '{}').entities
          .filter((entity: { id: string }) => entity.id === 'product-mark' || entity.id === 'product-mark-repeat')
          .map((entity: { actorId?: string }) => entity.actorId ?? null)
      )
    )
    .toEqual([null, null]);

  await page.locator('.side-tab[title="Layers"]').click();
  await expect(page.getByRole('button', { name: 'Link selected lane' })).toBeEnabled();
  await page.getByRole('button', { name: 'Link selected lane' }).click();
  await expect(page.locator('.layer-actor-receipt')).toContainText('Linked 2 clips as one actor lane');
  await expect(page.getByRole('button', { name: 'Select actor lane actor-product-mark' })).toBeVisible();
  await expect
    .poll(async () =>
      page.evaluate(() =>
        JSON.parse(localStorage.getItem('motif.autosave') || '{}').entities
          .filter((entity: { id: string }) => entity.id === 'product-mark' || entity.id === 'product-mark-repeat')
          .map((entity: { actorId?: string }) => entity.actorId)
      )
    )
    .toEqual(['actor-product-mark', 'actor-product-mark']);
  await page.getByRole('button', { name: 'Unlink actor lane actor-product-mark' }).click();
  await expect(page.locator('.layer-actor-receipt')).toContainText('Unlinked Product mark actor lane');
  await expect
    .poll(async () =>
      page.evaluate(() =>
        JSON.parse(localStorage.getItem('motif.autosave') || '{}').entities
          .filter((entity: { id: string }) => entity.id === 'product-mark' || entity.id === 'product-mark-repeat')
          .map((entity: { actorId?: string }) => entity.actorId ?? null)
      )
    )
    .toEqual([null, null]);

  expect(consoleIssues).toEqual([]);
});
