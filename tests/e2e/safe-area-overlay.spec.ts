import { expect, test } from '@playwright/test';

function unsafeSafeAreaScene() {
  return {
    name: 'Safe area overlay E2E',
    width: 160,
    height: 90,
    duration: 4,
    fps: 30,
    background: '#101014',
    audio: { auto: false },
    entities: [
      {
        id: 'unsafe-title',
        name: 'Unsafe title',
        type: 'text',
        x: 5,
        y: 10,
        text: 'A',
        fontSize: 10,
        fill: '#FFFFFF',
        animations: [{ property: 'x', keyframes: [{ t: 0, value: 5 }, { t: 2, value: 20, ease: 'quintOut' }] }],
      },
    ],
  };
}

test('safe-area overlay helps jump to and fix unsafe text', async ({ page }) => {
  const consoleIssues: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      if (message.text().includes('AudioContext was not allowed to start')) return;
      consoleIssues.push(`${message.type()}: ${message.text()}`);
    }
  });

  await page.addInitScript((scene) => {
    localStorage.clear();
    localStorage.setItem('motif.autosave', JSON.stringify(scene));
  }, unsafeSafeAreaScene());

  await page.goto('/');
  await expect(page.locator('.scene-name-input')).toHaveValue('Safe area overlay E2E');

  const toggle = page.getByTestId('safe-area-toggle');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.stage')).toHaveAttribute('data-safe-area-overlay', 'off');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.stage')).toHaveAttribute('data-safe-area-overlay', 'on');

  await page.getByRole('button', { name: 'Doctor' }).click();
  await expect(page.locator('.doctor-tab')).toContainText('safe-area.text');
  const safeIssue = page.locator('.doctor-issue').filter({ hasText: 'safe-area.text' });
  await safeIssue.getByRole('button', { name: 'Jump' }).click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Fit inside safe area' }).click();
  await expect(page.locator('.doctor-tab')).not.toContainText('safe-area.text');
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const scene = JSON.parse(localStorage.getItem('motif.autosave') || '{}');
        const title = scene.entities?.find((entity: { id: string }) => entity.id === 'unsafe-title');
        return {
          x: Math.round((title?.x ?? 0) * 100) / 100,
          y: Math.round((title?.y ?? 0) * 100) / 100,
          keyX: title?.animations?.[0]?.keyframes?.map((keyframe: { value: number }) => Math.round(keyframe.value * 100) / 100),
        };
      })
    )
    .toEqual({ x: 19.6, y: 13.45, keyX: [19.6, 34.6] });

  expect(consoleIssues).toEqual([]);
});
