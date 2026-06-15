import { expect, test } from '@playwright/test';

function doctorSceneFixture() {
  return {
    name: 'Scene Doctor E2E',
    width: 160,
    height: 90,
    duration: 3,
    fps: 30,
    background: '#101014',
    audio: { auto: false },
    entities: [
      {
        id: 'headline',
        name: 'Headline',
        type: 'text',
        x: 8,
        y: 10,
        text: 'LOW',
        fontSize: 16,
        fill: '#101014',
        animations: [
          { property: 'opacity', keyframes: [{ t: 1.4, value: 1 }] },
          {
            property: 'x',
            keyframes: [
              { t: 0, value: 8 },
              { t: 1.4, value: 40, ease: 'linear' },
            ],
          },
        ],
      },
      {
        id: 'caption',
        name: 'Caption',
        type: 'text',
        x: 80,
        y: 45,
        text: 'Overlap',
        fontSize: 18,
        fill: '#FFFFFF',
        in: 1,
        out: 1.6,
      },
      {
        id: 'caption-two',
        name: 'Caption two',
        type: 'text',
        x: 80,
        y: 45,
        text: 'Overlap',
        fontSize: 18,
        fill: '#FFFFFF',
        in: 1.1,
        out: 1.8,
      },
    ],
  };
}

test('shows Scene Doctor diagnostics and jumps to the affected layer', async ({ page }) => {
  const issues: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'warning' || message.type() === 'error') {
      if (message.text().includes('The AudioContext was not allowed to start')) return;
      issues.push(`${message.type()}: ${message.text()}`);
    }
  });

  await page.addInitScript((scene) => {
    localStorage.clear();
    localStorage.setItem('motif.autosave', JSON.stringify(scene));
  }, doctorSceneFixture());
  await page.goto('/');
  await expect(page.locator('.scene-name-input')).toHaveValue('Scene Doctor E2E');

  await page.locator('.side-tab[title="Doctor"]').click();
  await expect(page.locator('.doctor-summary')).toContainText('0 blocking');
  await expect(page.locator('.doctor-summary')).toContainText('warnings');
  await expect(page.locator('.doctor-tab')).toContainText('collision.text');
  await expect(page.locator('.doctor-tab')).toContainText('contrast.text');
  await expect(page.locator('.doctor-tab')).toContainText('dwell.text-short');
  await expect(page.locator('.doctor-tab')).toContainText('leak.opacity-backfill');
  await expect(page.locator('.doctor-tab')).toContainText('safe-area.text');

  const leakIssue = page.locator('.doctor-issue').filter({ hasText: 'leak.opacity-backfill' });
  await leakIssue.getByRole('button', { name: 'Jump' }).click();
  await expect.poll(async () => Number.parseFloat(await page.locator('.transport .time').first().innerText())).toBeGreaterThan(1.35);
  await page.locator('.side-tab[title="Layers"]').click();
  await expect(page.locator('.layer-row.selected')).toContainText('Headline');

  await page.locator('.side-tab[title="Doctor"]').click();
  await expect(leakIssue.getByRole('button', { name: 'Fit safe area' })).toHaveCount(0);
  const safeAreaIssue = page.locator('.doctor-issue').filter({ hasText: 'safe-area.text' });
  await safeAreaIssue.getByRole('button', { name: 'Fit safe area' }).click();
  await expect(page.locator('.doctor-receipt')).toContainText('Moved Headline inside title safe area.');
  await expect(page.locator('.doctor-issue').filter({ hasText: 'safe-area.text' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Export' }).click();
  const modal = page.locator('.modal');
  await expect(modal.locator('.export-doctor')).toContainText('Doctor check:');
  await expect(modal.locator('.export-doctor')).toContainText('Export will continue; review Doctor before sharing.');
  await modal.locator('select').first().selectOption('json');
  const downloadPromise = page.waitForEvent('download');
  await modal.getByRole('button', { name: 'Export' }).click();
  await downloadPromise;
  await expect(modal.getByRole('status')).toContainText('Doctor: 0 blocking');
  expect(issues).toEqual([]);
});
