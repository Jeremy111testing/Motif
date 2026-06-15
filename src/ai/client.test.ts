import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Scene } from '../engine/types';
import { DEFAULT_AI_GATEWAY_URL, providerProofFromResult, providerStatusForSettings, saveAIProviderProof } from './provider';
import { generateScene, generateSceneWithReceipt, loadAISettings, saveAISettings, type AISettings } from './client';
import { buildAssistContext } from './context';

const currentScene: Scene = {
  name: 'Current',
  width: 640,
  height: 360,
  duration: 2,
  fps: 60,
  background: '#101014',
  palette: ['#D97757'],
  entities: [{ id: 'headline', name: 'Headline', type: 'text', x: 320, y: 180, text: 'Launch' }],
};

const gatewaySettings: AISettings = {
  providerMode: 'gateway',
  gatewayUrl: DEFAULT_AI_GATEWAY_URL,
  model: 'claude-test',
};

function okResponse(payload: unknown): Response {
  return {
    ok: true,
    json: async () => payload,
  } as Response;
}

function errorResponse(status: number, message: string): Response {
  return {
    ok: false,
    status,
    json: async () => ({ error: { message } }),
  } as Response;
}

function context(mode: 'edit' | 'new' = 'edit') {
  return buildAssistContext({
    mode,
    scene: currentScene,
    sourceTemplate: {
      id: 'lg-dot-assembly',
      label: 'Dot Assembly',
      category: 'Logo reveals',
      vibe: 'warm',
      tagline: 'Scattered points sweep in and assemble into the logo',
      scene: currentScene,
    },
    primarySelection: 'headline',
    selectedIds: ['headline'],
    selectedKeyframes: [{ entityId: 'headline', property: 'y', index: 1 }],
    selectedCue: null,
    playhead: 1.25,
    loop: true,
    loopMode: 'bounce',
    brandKit: {
      name: 'DeckCo',
      logo: 'data:image/png;base64,logo',
      palette: ['#0A0A0B', '#FF3366'],
      headingFont: 'serif',
      bodyFont: 'mono',
      updatedAt: 1,
    },
  });
}

describe('AI settings', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('defaults to playback and ignores legacy browser API keys', () => {
    const store: Record<string, string> = {
      'motif.ai.settings': JSON.stringify({ apiKey: 'sk-legacy', model: 'claude-test' }),
    };
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store[key] ?? null,
      setItem: (key: string, value: string) => {
        store[key] = value;
      },
      removeItem: (key: string) => {
        delete store[key];
      },
    });

    expect(loadAISettings()).toEqual({
      providerMode: 'playback',
      gatewayUrl: DEFAULT_AI_GATEWAY_URL,
      model: 'claude-test',
    });

    saveAISettings({ providerMode: 'gateway', gatewayUrl: '/api/custom', model: 'gateway-default' });
    expect(JSON.parse(store['motif.ai.settings'])).toEqual({
      providerMode: 'gateway',
      gatewayUrl: '/api/custom',
      model: 'gateway-default',
    });
  });

  it('treats gateway URLs as configured until a matching response proves them', () => {
    const configured = providerStatusForSettings(gatewaySettings, null);
    expect(configured).toMatchObject({
      mode: 'gateway',
      label: 'Gateway configured',
      ready: true,
      verified: false,
      tone: 'warn',
    });
    expect(configured.detail).toContain('configured, not verified');

    const proof = providerProofFromResult(gatewaySettings, { provider: 'mock-gateway', requestId: 'req_123', scene: currentScene })!;
    const verified = providerStatusForSettings(gatewaySettings, proof);
    expect(verified).toMatchObject({
      label: 'Gateway verified',
      verified: true,
      tone: 'ok',
    });
    expect(verified.detail).toContain('mock-gateway / req_123');

    expect(providerStatusForSettings({ ...gatewaySettings, gatewayUrl: '/api/other' }, proof)).toMatchObject({
      label: 'Gateway configured',
      verified: false,
    });
  });

  it('persists sanitized gateway proof separately from settings', () => {
    const store: Record<string, string> = {};
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store[key] ?? null,
      setItem: (key: string, value: string) => {
        store[key] = value;
      },
      removeItem: (key: string) => {
        delete store[key];
      },
    });

    const proof = saveAIProviderProof({
      mode: 'gateway',
      gatewayUrl: DEFAULT_AI_GATEWAY_URL,
      model: 'gateway-default',
      provider: '  mock-gateway  ',
      requestId: '  req_123  ',
      verifiedAt: 1,
    });

    expect(proof).toMatchObject({ provider: 'mock-gateway', requestId: 'req_123' });
    expect(JSON.parse(store['motif.ai.providerProof'])).toMatchObject({ provider: 'mock-gateway', requestId: 'req_123' });
  });

  it('does not verify gateway responses without provider and request id proof', () => {
    expect(providerProofFromResult(gatewaySettings, { scene: currentScene })).toBeNull();
    expect(providerProofFromResult(gatewaySettings, { provider: 'mock-gateway', scene: currentScene })).toBeNull();
    expect(providerProofFromResult(gatewaySettings, { requestId: 'req_123', scene: currentScene })).toBeNull();
  });
});

describe('generateScene', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('runs playback edits without network or provider secrets', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);

    const result = await generateScene(
      { providerMode: 'playback', gatewayUrl: DEFAULT_AI_GATEWAY_URL, model: 'gateway-default' },
      'make the selected text clearer',
      currentScene,
      context('edit')
    );

    expect(fetch).not.toHaveBeenCalled();
    expect(result.name).toContain('Playback edit');
    expect(result.entities[0]).toMatchObject({ id: 'headline', text: 'Playback edit' });
  });

  it('posts the gateway contract without browser API keys or dangerous direct-provider headers', async () => {
    const nextScene = {
      ...currentScene,
      name: 'Edited',
      width: 99999,
      entities: [{ id: 'headline', name: 'Headline', type: 'text', x: 320, y: 180, text: 'Launch slower' }],
    };
    const fetch = vi.fn(async () => okResponse({ schema: 'motif.ai.scene.response.v1', provider: 'test', text: JSON.stringify(nextScene) }));
    vi.stubGlobal('fetch', fetch);

    const result = await generateScene(gatewaySettings, 'make this slower', currentScene, context('edit'));

    expect(result.name).toBe('Edited');
    expect(result.width).toBe(7680);
    expect(fetch).toHaveBeenCalledOnce();
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(DEFAULT_AI_GATEWAY_URL);
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ 'content-type': 'application/json' });
    const serialized = JSON.stringify(init);
    expect(serialized).not.toContain('x-api-key');
    expect(serialized).not.toContain('anthropic-dangerous-direct-browser-access');
    expect(serialized).not.toContain('sk-');

    const body = JSON.parse(String(init.body));
    expect(body).toMatchObject({
      schema: 'motif.ai.scene.v1',
      mode: 'edit',
      model: 'claude-test',
      metadata: { source: 'motif-web' },
    });
    expect(body.message).toContain('EDITOR CONTEXT');
    expect(body.message).toContain('"primarySelection": "headline"');
    expect(body.message).toContain('"sourceTemplate"');
  });

  it('returns gateway proof with the sanitized scene when a request succeeds', async () => {
    const fetch = vi.fn(async () =>
      okResponse({
        schema: 'motif.ai.scene.response.v1',
        provider: 'mock-gateway',
        requestId: 'req_scene_1',
        scene: { name: 'Proof edit', width: 640, height: 360, duration: 2, fps: 60, background: '#101014', entities: [] },
      })
    );
    vi.stubGlobal('fetch', fetch);

    const result = await generateSceneWithReceipt(gatewaySettings, 'prove it', currentScene, context('edit'));

    expect(result.scene.name).toBe('Proof edit');
    expect(result.proof).toMatchObject({
      mode: 'gateway',
      gatewayUrl: DEFAULT_AI_GATEWAY_URL,
      model: 'claude-test',
      provider: 'mock-gateway',
      requestId: 'req_scene_1',
    });
  });

  it('sends brand defaults but no edit scope when generating a new scene through the gateway', async () => {
    const fetch = vi.fn(async () =>
      okResponse({ scene: { name: 'Generated', width: 640, height: 360, duration: 2, fps: 60, background: '#101014', entities: [] } })
    );
    vi.stubGlobal('fetch', fetch);

    await generateScene(gatewaySettings, 'make a new scene', null, context('new'));

    const body = JSON.parse(String((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(body.mode).toBe('new');
    expect(body.message).toContain('WORKSPACE CONTEXT');
    expect(body.message).toContain('"brandKit"');
    expect(body.message).toContain('"name": "DeckCo"');
    expect(body.message).not.toContain('EDITOR CONTEXT');
    expect(body.message).not.toContain('primarySelection');
    expect(body.message).not.toContain('sourceTemplate');
  });

  it('surfaces gateway errors with their message', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => errorResponse(502, 'gateway unavailable')));

    await expect(generateScene(gatewaySettings, 'try', currentScene)).rejects.toThrow('AI gateway error: gateway unavailable');
  });
});
