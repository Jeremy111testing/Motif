import { expect, test } from '@playwright/test';
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';

type ReferenceGateway = {
  url: string;
  process: ChildProcessWithoutNullStreams;
};

async function startReferenceGateway(): Promise<ReferenceGateway> {
  const child = spawn(process.execPath, ['tools/reference-ai-gateway.mjs', '--port', '0'], {
    cwd: process.cwd(),
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  return await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      child.kill();
      reject(new Error(`Reference gateway did not start. ${stderr}`));
    }, 10000);

    child.once('exit', (code) => {
      clearTimeout(timeout);
      reject(new Error(`Reference gateway exited before ready with code ${code}. ${stderr}`));
    });

    child.stdout.on('data', (chunk) => {
      for (const line of chunk.toString().split(/\r?\n/)) {
        if (!line.trim()) continue;
        const message = JSON.parse(line) as { type?: string; url?: string };
        if (message.type === 'ready' && message.url) {
          clearTimeout(timeout);
          resolve({ url: message.url, process: child });
        }
      }
    });
  });
}

async function stopReferenceGateway(gateway: ReferenceGateway) {
  if (gateway.process.exitCode !== null) return;
  await new Promise<void>((resolve) => {
    gateway.process.once('exit', () => resolve());
    gateway.process.kill();
    setTimeout(resolve, 2000);
  });
}

test('applies a selected-layer edit through the AI gateway contract without direct provider calls', async ({ page }) => {
  const consoleIssues: string[] = [];
  const gatewayRequests: unknown[] = [];
  const directProviderCalls: string[] = [];

  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      if (message.text().includes('Failed to load resource') && message.text().includes('502')) return;
      consoleIssues.push(message.text());
    }
  });

  await page.addInitScript(() => {
    localStorage.setItem(
      'motif.ai.settings',
      JSON.stringify({ providerMode: 'gateway', gatewayUrl: '/api/motif/ai/scene', model: 'gateway-default' })
    );
  });

  await page.route('https://api.anthropic.com/**', async (route) => {
    directProviderCalls.push(route.request().url());
    await route.abort();
  });

  await page.route('**/api/motif/ai/scene', async (route) => {
    const request = route.request();
    const body = request.postDataJSON();
    gatewayRequests.push(body);
    expect(request.headers()['x-api-key']).toBeUndefined();
    expect(request.headers()['anthropic-dangerous-direct-browser-access']).toBeUndefined();
    expect(body).toMatchObject({
      schema: 'motif.ai.scene.v1',
      model: 'gateway-default',
      metadata: { source: 'motif-web' },
    });
    expect(['new', 'edit']).toContain(body.mode);
    if (body.mode === 'edit') {
      expect(body.message).toContain('CURRENT SCENE');
      expect(body.message).toContain('"selectedIds"');
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        schema: 'motif.ai.scene.response.v1',
        provider: 'mock-gateway',
        requestId: body.mode === 'edit' ? 'e2e-gateway-edit' : 'e2e-gateway-check',
        scene: {
          name: body.mode === 'edit' ? 'Gateway edited' : 'Gateway check',
          width: 1920,
          height: 1080,
          duration: 5,
          fps: 60,
          background: '#0A0A0B',
          palette: ['#0A0A0B', '#D97757', '#F2F2F2'],
          entities: [
            {
              id: 'text-1',
              name: 'Text',
              type: 'text',
              x: 960,
              y: 540,
              text: 'Gateway edited headline',
              font: 'sans',
              fontSize: 72,
              weight: 600,
              fill: '#F2F2F2',
            },
          ],
        },
      }),
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: /Wide 1920/ }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  const settingsModal = page.locator('.modal');
  await expect(settingsModal).toContainText('Gateway configured');
  await expect(settingsModal).toContainText('configured, not verified');
  await settingsModal.getByRole('button', { name: 'Check gateway' }).click();
  await expect(settingsModal).toContainText('Gateway verified: mock-gateway / e2e-gateway-check');
  await settingsModal.getByRole('button', { name: 'Save' }).click();

  await page.getByRole('button', { name: /Elements/ }).click();
  await page.getByRole('button', { name: 'T Text', exact: true }).click();
  await page.getByRole('button', { name: /Assist/ }).click();
  await expect(page.locator('.assist-capsule')).toContainText('Assistant gateway verified');

  await page.locator('.assist-input').fill('Change the selected text to the sharper launch line');
  await page.getByRole('button', { name: 'Apply change' }).click();

  await expect(page.locator('.assist-receipt')).toContainText('Updated selected layer: Text');
  await expect(page.locator('.assist-receipt')).toContainText('Gateway proof: mock-gateway / e2e-gateway-edit');
  await expect(page.locator('.scene-name-input')).toHaveValue('Gateway edited');
  await expect.poll(() => gatewayRequests.length).toBe(2);
  expect(directProviderCalls).toEqual([]);

  await page.getByRole('button', { name: '↩' }).click();
  await expect(page.locator('.scene-name-input')).not.toHaveValue('Gateway edited');
  expect(consoleIssues).toEqual([]);
});

test('proves new-scene and selected-object edit through a real reference gateway', async ({ page }) => {
  const gateway = await startReferenceGateway();
  const consoleIssues: string[] = [];
  const externalRequests: string[] = [];

  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      if (message.text().includes('Failed to load resource') && message.text().includes('502')) return;
      consoleIssues.push(message.text());
    }
  });
  page.on('request', (request) => {
    const url = new URL(request.url());
    if ((url.protocol === 'http:' || url.protocol === 'https:') && url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
      externalRequests.push(request.url());
    }
  });

  try {
    await page.addInitScript((gatewayUrl) => {
      localStorage.setItem(
        'motif.ai.settings',
        JSON.stringify({ providerMode: 'gateway', gatewayUrl, model: 'gateway-default' })
      );
    }, gateway.url);

    await page.goto('/');
    await page.getByRole('button', { name: /Wide 1920/ }).click();
    await page.getByRole('button', { name: 'Settings' }).click();
    const settingsModal = page.locator('.modal');
    await expect(settingsModal).toContainText('Gateway configured');
    await settingsModal.getByRole('button', { name: 'Check gateway' }).click();
    await expect(settingsModal).toContainText(/Gateway verified: reference-gateway \/ ref-check-\d+/);
    await settingsModal.getByRole('button', { name: 'Save' }).click();

    await page.getByRole('button', { name: /Assist/ }).click();
    await expect(page.locator('.assist-capsule')).toContainText('Assistant gateway verified');
    await page.getByRole('button', { name: 'New scene' }).click();
    await page.locator('.assist-input').fill('Generate a reference proof scene.');
    await page.getByRole('button', { name: 'Generate' }).click();
    await expect(page.locator('.assist-receipt')).toContainText('Generated a new editable scene.');
    await expect(page.locator('.assist-receipt')).toContainText(/Gateway proof: reference-gateway \/ ref-new-\d+/);
    await expect(page.locator('.scene-name-input')).toHaveValue('Reference Gateway New');

    await page.getByRole('button', { name: 'Layers' }).click();
    await page.locator('.layer-row').filter({ hasText: 'Reference headline' }).click();
    await expect(page.locator('.layer-row.selected')).toContainText('Reference headline');

    await page.getByRole('button', { name: /Assist/ }).click();
    await page.getByRole('button', { name: 'Edit scene' }).click();
    await page.locator('.assist-input').fill('Change the selected text to the edited reference line.');
    await page.getByRole('button', { name: 'Apply change' }).click();
    await expect(page.locator('.assist-receipt')).toContainText('Updated selected layer: Reference headline');
    await expect(page.locator('.assist-receipt')).toContainText(/Gateway proof: reference-gateway \/ ref-edit-\d+/);
    await expect(page.locator('.scene-name-input')).toHaveValue('Reference Gateway Edit');
    await page.getByRole('button', { name: 'Layers' }).click();
    await expect(page.locator('.layer-row').filter({ hasText: 'Reference headline' })).toContainText('Reference headline');

    expect(externalRequests).toEqual([]);
    expect(consoleIssues).toEqual([]);
  } finally {
    await stopReferenceGateway(gateway);
  }
});

test('blocks Assist generated scenes with Doctor intake errors before replacing current work', async ({ page }) => {
  const consoleIssues: string[] = [];
  const directProviderCalls: string[] = [];

  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      consoleIssues.push(message.text());
    }
  });

  await page.addInitScript(() => {
    localStorage.setItem(
      'motif.ai.settings',
      JSON.stringify({ providerMode: 'gateway', gatewayUrl: '/api/motif/ai/scene', model: 'gateway-default' })
    );
  });

  await page.route('https://api.anthropic.com/**', async (route) => {
    directProviderCalls.push(route.request().url());
    await route.abort();
  });
  await page.route('**/api/motif/ai/scene', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        schema: 'motif.ai.scene.response.v1',
        provider: 'mock-gateway',
        requestId: 'blocked-intake',
        scene: {
          name: 'Blocked Intake Candidate',
          width: 160,
          height: 90,
          duration: 3,
          fps: 30,
          background: '#101014',
          deck: {
            kind: 'pitch',
            slides: [
              { id: 'one', label: 'One', role: 'Thesis', templateId: 'tc-kicker-headline', start: 0, duration: 1 },
              { id: 'two', label: 'Two', role: 'Proof', templateId: 'gl-hotkey', start: 2, duration: 1 },
            ],
          },
          entities: [],
        },
      }),
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: /Wide 1920/ }).click();
  await page.locator('.scene-name-input').fill('Protected current scene');
  await page.getByRole('button', { name: /Assist/ }).click();
  await page.getByRole('button', { name: 'New scene' }).click();
  await page.locator('.assist-input').fill('Generate a broken deck scene.');
  await page.getByRole('button', { name: 'Generate' }).click();

  await expect(page.locator('.scene-name-input')).toHaveValue('Protected current scene');
  await expect(page.locator('.ai-error')).toContainText('Doctor intake found blocking issues; current scene was not changed.');
  await expect(page.locator('.assist-receipt')).toContainText('Current scene was not changed.');
  await expect(page.locator('.assist-receipt')).toContainText('Gateway proof: mock-gateway / blocked-intake');
  await expect(page.locator('.assist-intake')).toHaveCount(0);
  expect(directProviderCalls).toEqual([]);
  expect(consoleIssues).toEqual([]);
});

test('clears stale gateway proof after failed check and failed Assist request', async ({ page }) => {
  const consoleIssues: string[] = [];
  const directProviderCalls: string[] = [];

  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      if (message.text().includes('Failed to load resource') && message.text().includes('502')) return;
      consoleIssues.push(message.text());
    }
  });

  await page.addInitScript(() => {
    localStorage.setItem(
      'motif.ai.settings',
      JSON.stringify({ providerMode: 'gateway', gatewayUrl: '/api/motif/ai/scene', model: 'gateway-default' })
    );
    localStorage.setItem(
      'motif.ai.providerProof',
      JSON.stringify({
        mode: 'gateway',
        gatewayUrl: '/api/motif/ai/scene',
        model: 'gateway-default',
        provider: 'stale-gateway',
        requestId: 'stale-proof',
        verifiedAt: Date.now(),
      })
    );
  });

  await page.route('https://api.anthropic.com/**', async (route) => {
    directProviderCalls.push(route.request().url());
    await route.abort();
  });
  await page.route('**/api/motif/ai/scene', async (route) => {
    await route.fulfill({
      status: 502,
      contentType: 'application/json',
      body: JSON.stringify({ error: { message: 'reference gateway unavailable' } }),
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: /Wide 1920/ }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  const settingsModal = page.locator('.modal');
  await expect(settingsModal).toContainText('Gateway verified');
  await settingsModal.getByRole('button', { name: 'Check gateway' }).click();
  await expect(settingsModal).toContainText('Gateway not verified: AI gateway error: reference gateway unavailable');
  await expect
    .poll(async () => page.evaluate(() => localStorage.getItem('motif.ai.providerProof')))
    .toBeNull();
  await settingsModal.getByRole('button', { name: 'Save' }).click();

  await page.getByRole('button', { name: /Assist/ }).click();
  await expect(page.locator('.assist-capsule')).toContainText('Assistant gateway configured');
  await page.locator('.assist-input').fill('Try a gateway edit after stale proof cleared.');
  await page.getByRole('button', { name: 'Apply change' }).click();
  await expect(page.locator('.ai-error')).toContainText('AI gateway error: reference gateway unavailable');
  await expect
    .poll(async () => page.evaluate(() => localStorage.getItem('motif.ai.providerProof')))
    .toBeNull();

  expect(directProviderCalls).toEqual([]);
  expect(consoleIssues).toEqual([]);
});

test('clears stale gateway proof after a successful response without proof metadata', async ({ page }) => {
  const consoleIssues: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      consoleIssues.push(message.text());
    }
  });

  await page.addInitScript(() => {
    localStorage.setItem(
      'motif.ai.settings',
      JSON.stringify({ providerMode: 'gateway', gatewayUrl: '/api/motif/ai/scene', model: 'gateway-default' })
    );
    localStorage.setItem(
      'motif.ai.providerProof',
      JSON.stringify({
        mode: 'gateway',
        gatewayUrl: '/api/motif/ai/scene',
        model: 'gateway-default',
        provider: 'stale-gateway',
        requestId: 'stale-proof',
        verifiedAt: Date.now(),
      })
    );
  });

  await page.route('**/api/motif/ai/scene', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        schema: 'motif.ai.scene.response.v1',
        scene: {
          name: 'Unproven gateway success',
          width: 1920,
          height: 1080,
          duration: 4,
          fps: 60,
          background: '#0A0A0B',
          entities: [
            {
              id: 'text-1',
              name: 'Text',
              type: 'text',
              x: 960,
              y: 540,
              text: 'Edited without proof',
              font: 'sans',
              fontSize: 72,
              fill: '#F2F2F2',
            },
          ],
        },
      }),
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: /Wide 1920/ }).click();
  await page.getByRole('button', { name: /Elements/ }).click();
  await page.getByRole('button', { name: 'T Text', exact: true }).click();
  await page.getByRole('button', { name: /Assist/ }).click();
  await expect(page.locator('.assist-capsule')).toContainText('Assistant gateway verified');
  await page.locator('.assist-input').fill('Return a valid scene but no proof metadata.');
  await page.getByRole('button', { name: 'Apply change' }).click();

  await expect(page.locator('.scene-name-input')).toHaveValue('Unproven gateway success');
  await expect(page.locator('.assist-receipt')).toContainText('Updated selected layer: Text');
  await expect(page.locator('.assist-receipt')).not.toContainText('Gateway proof:');
  await expect
    .poll(async () => page.evaluate(() => localStorage.getItem('motif.ai.providerProof')))
    .toBeNull();
  await expect(page.locator('.assist-capsule')).toContainText('Assistant gateway configured');

  expect(consoleIssues).toEqual([]);
});
