import type { Scene } from '../engine/types';
import type { AssistContext } from './prompts';

export type AIProviderMode = 'playback' | 'gateway';

export interface AIProviderSettings {
  providerMode: AIProviderMode;
  gatewayUrl: string;
  model: string;
}

export interface AIProviderStatus {
  mode: AIProviderMode;
  label: string;
  ready: boolean;
  verified: boolean;
  tone: 'ok' | 'warn';
  detail: string;
}

export interface AIProviderProof {
  mode: 'gateway';
  gatewayUrl: string;
  model: string;
  provider: string;
  requestId: string;
  verifiedAt: number;
}

export interface AIProviderRequest {
  schema: 'motif.ai.scene.v1';
  mode: 'edit' | 'new';
  model: string;
  system: string;
  message: string;
  metadata: {
    context?: AssistContext;
    source: 'motif-web';
  };
}

export interface AIProviderResult {
  text?: string;
  scene?: unknown;
  provider?: string;
  requestId?: string;
}

export const DEFAULT_AI_GATEWAY_URL = '/api/motif/ai/scene';
export const AI_PROVIDER_PROOF_KEY = 'motif.ai.providerProof';
export const AI_PROVIDER_PROOF_EVENT = 'motif.ai.providerProof';
export const AI_PROVIDER_MODES: { value: AIProviderMode; label: string }[] = [
  { value: 'playback', label: 'Playback demo' },
  { value: 'gateway', label: 'Gateway proxy' },
];

export function sanitizeProviderMode(value: unknown): AIProviderMode {
  return value === 'gateway' ? 'gateway' : 'playback';
}

function storageOrNull(storage?: Storage): Storage | null {
  if (storage) return storage;
  try {
    return localStorage;
  } catch {
    return null;
  }
}

function emitProviderProofChanged() {
  try {
    window.dispatchEvent(new Event(AI_PROVIDER_PROOF_EVENT));
  } catch {
    /* no window in tests */
  }
}

function cleanGatewayUrl(value: string): string {
  return value.trim();
}

function cleanModel(value: string): string {
  return value.trim() || 'gateway-default';
}

function cleanProofText(value: unknown, fallback: string, maxLength = 120): string {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, maxLength) : fallback;
}

export function sanitizeAIProviderProof(value: unknown): AIProviderProof | null {
  const raw = typeof value === 'object' && value !== null ? (value as Partial<AIProviderProof>) : {};
  if (raw.mode !== 'gateway') return null;
  const gatewayUrl = typeof raw.gatewayUrl === 'string' ? cleanGatewayUrl(raw.gatewayUrl) : '';
  if (!gatewayUrl) return null;
  const requestId = cleanProofText(raw.requestId, '', 120);
  if (!requestId) return null;
  const verifiedAt = typeof raw.verifiedAt === 'number' && Number.isFinite(raw.verifiedAt) ? raw.verifiedAt : Date.now();
  return {
    mode: 'gateway',
    gatewayUrl,
    model: cleanProofText(raw.model, 'gateway-default', 80),
    provider: cleanProofText(raw.provider, 'gateway', 80),
    requestId,
    verifiedAt,
  };
}

export function loadAIProviderProof(storage?: Storage): AIProviderProof | null {
  const store = storageOrNull(storage);
  if (!store) return null;
  try {
    const text = store.getItem(AI_PROVIDER_PROOF_KEY);
    return text ? sanitizeAIProviderProof(JSON.parse(text)) : null;
  } catch {
    return null;
  }
}

export function saveAIProviderProof(proof: AIProviderProof, storage?: Storage): AIProviderProof {
  const next = sanitizeAIProviderProof(proof) ?? proof;
  const store = storageOrNull(storage);
  if (store) {
    try {
      store.setItem(AI_PROVIDER_PROOF_KEY, JSON.stringify(next));
    } catch {
      // Proof is helpful, not required for generation.
    }
  }
  emitProviderProofChanged();
  return next;
}

export function clearAIProviderProof(storage?: Storage): null {
  const store = storageOrNull(storage);
  if (store) {
    try {
      store.removeItem(AI_PROVIDER_PROOF_KEY);
    } catch {
      /* best effort */
    }
  }
  emitProviderProofChanged();
  return null;
}

export function providerProofMatchesSettings(settings: AIProviderSettings, proof: AIProviderProof | null): proof is AIProviderProof {
  return (
    settings.providerMode === 'gateway' &&
    !!proof &&
    proof.mode === 'gateway' &&
    proof.gatewayUrl === cleanGatewayUrl(settings.gatewayUrl) &&
    proof.model === cleanModel(settings.model)
  );
}

export function providerProofFromResult(settings: AIProviderSettings, result: AIProviderResult): AIProviderProof | null {
  const gatewayUrl = cleanGatewayUrl(settings.gatewayUrl);
  if (settings.providerMode !== 'gateway' || !gatewayUrl) return null;
  const provider = cleanProofText(result.provider, '', 80);
  const requestId = cleanProofText(result.requestId, '', 120);
  if (!provider || !requestId) return null;
  return {
    mode: 'gateway',
    gatewayUrl,
    model: cleanModel(settings.model),
    provider,
    requestId,
    verifiedAt: Date.now(),
  };
}

export function formatAIProviderProof(proof: Pick<AIProviderProof, 'provider' | 'requestId'>): string {
  return `${proof.provider} / ${proof.requestId}`;
}

export function providerStatusForSettings(settings: AIProviderSettings, proof: AIProviderProof | null = loadAIProviderProof()): AIProviderStatus {
  if (settings.providerMode === 'playback') {
    return {
      mode: 'playback',
      label: 'Playback demo',
      ready: true,
      verified: false,
      tone: 'warn',
      detail: 'Runs a local replay fixture. No network request, live provider, or provider key is used.',
    };
  }

  const gatewayUrl = cleanGatewayUrl(settings.gatewayUrl);
  const verified = providerProofMatchesSettings(settings, proof);
  return {
    mode: 'gateway',
    label: gatewayUrl ? (verified ? 'Gateway verified' : 'Gateway configured') : 'Gateway missing',
    ready: Boolean(gatewayUrl),
    verified,
    tone: verified ? 'ok' : 'warn',
    detail: !gatewayUrl
      ? 'Add a Motif AI gateway endpoint before running generated edits.'
      : verified
        ? `Last verified via ${formatAIProviderProof(proof)}. Provider keys stay on the gateway.`
        : `Requests will post to ${gatewayUrl}. This endpoint is configured, not verified, until a gateway response succeeds.`,
  };
}

function cloneScene(scene: Scene): Scene {
  return JSON.parse(JSON.stringify(scene)) as Scene;
}

function mapEntities(scene: Scene, map: (entity: Scene['entities'][number]) => Scene['entities'][number]): Scene {
  const walk = (entities: Scene['entities']): Scene['entities'] =>
    entities.map((entity) => {
      const next = map({ ...entity });
      return next.children ? { ...next, children: walk(next.children) } : next;
    });
  return { ...scene, entities: walk(scene.entities) };
}

function playbackEditScene(scene: Scene, context?: AssistContext): Scene {
  const selected = context?.selectedIds[0] ?? context?.primarySelection ?? null;
  let editedSelected = false;
  const next = mapEntities(cloneScene(scene), (entity) => {
    if (selected && entity.id !== selected) return entity;
    if (selected && (entity.type === 'text' || entity.type === 'dottext')) {
      editedSelected = true;
      return { ...entity, text: 'Playback edit', name: entity.name ?? 'Text' };
    }
    return entity;
  });

  return {
    ...next,
    name: editedSelected ? `${scene.name} + Playback edit` : `${scene.name} + Playback pass`,
  };
}

function playbackNewScene(context?: AssistContext): Scene {
  const workspace = context?.workspace;
  const brandKit = context?.sceneDefaults.brandKit;
  const palette = brandKit?.palette?.length ? brandKit.palette : context?.sceneDefaults.palette?.length ? context.sceneDefaults.palette : ['#0A0A0B', '#D97757', '#F2F2F2'];
  const width = workspace?.width ?? 1920;
  const height = workspace?.height ?? 1080;
  return {
    name: 'Playback Product Reveal',
    width,
    height,
    duration: 5,
    fps: workspace?.fps ?? 60,
    background: palette[0] ?? '#0A0A0B',
    palette,
    defaultEase: (context?.sceneDefaults.defaultEase as Scene['defaultEase']) ?? 'quintOut',
    audio: context?.sceneDefaults.audio ?? { theme: 'thock' },
    entities: [
      {
        id: 'playback-headline',
        name: 'Playback headline',
        type: 'text',
        x: Math.round(width / 2),
        y: Math.round(height / 2),
        text: brandKit ? `${brandKit.name} reveal` : 'Product reveal',
        font: brandKit?.headingFont ?? 'sans',
        fontSize: Math.round(Math.min(width, height) * 0.08),
        weight: 700,
        fill: palette[2] ?? '#F2F2F2',
      },
    ],
  };
}

function playbackProvider(request: AIProviderRequest, currentScene: Scene | null): AIProviderResult {
  return {
    provider: 'playback',
    requestId: 'playback-demo',
    scene: request.mode === 'edit' && currentScene ? playbackEditScene(currentScene, request.metadata.context) : playbackNewScene(request.metadata.context),
  };
}

export async function requestAIProvider(
  settings: AIProviderSettings,
  request: AIProviderRequest,
  currentScene: Scene | null,
  signal?: AbortSignal
): Promise<AIProviderResult> {
  if (settings.providerMode === 'playback') return playbackProvider(request, currentScene);

  const gatewayUrl = cleanGatewayUrl(settings.gatewayUrl);
  if (!gatewayUrl) throw new Error('No Motif AI gateway configured. Open Settings to add an endpoint or switch to Playback demo.');

  let res: Response;
  try {
    res = await fetch(gatewayUrl, {
      method: 'POST',
      signal,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(request),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('AI gateway request was aborted or timed out.', { cause: error });
    }
    throw error;
  }

  let payload: { scene?: unknown; text?: string; error?: { message?: string } | string; message?: string; provider?: string; requestId?: string } | null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const detail =
      typeof payload?.error === 'string'
        ? payload.error
        : payload?.error?.message ?? (payload && 'message' in payload ? String(payload.message) : `${res.status}`);
    throw new Error(`AI gateway error: ${detail}`);
  }

  if (payload?.scene) return { scene: payload.scene, provider: payload.provider, requestId: payload.requestId };
  if (typeof payload?.text === 'string') return { text: payload.text, provider: payload.provider, requestId: payload.requestId };
  throw new Error('AI gateway response did not include scene or text.');
}
