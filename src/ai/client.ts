import type { Scene } from '../engine/types';
import { sanitizeScene } from '../engine/sceneSanitizer';
import { SCENE_SYSTEM_PROMPT, buildGeneratePrompt, buildEditPrompt, type AssistContext } from './prompts';
import {
  DEFAULT_AI_GATEWAY_URL,
  providerProofFromResult,
  requestAIProvider,
  sanitizeProviderMode,
  type AIProviderProof,
  type AIProviderMode,
  type AIProviderSettings,
} from './provider';

export type AISettings = AIProviderSettings;

export const AI_MODELS = [
  { id: 'gateway-default', label: 'Gateway default' },
  { id: 'claude-fable-5', label: 'Claude Fable 5' },
  { id: 'claude-opus-4-8', label: 'Claude Opus 4.8' },
  { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6' },
  { id: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5' },
];

const STORAGE_KEY = 'motif.ai.settings';

function sanitizeAISettings(value: unknown): AISettings {
  const raw = typeof value === 'object' && value !== null ? (value as Partial<AISettings> & { apiKey?: string }) : {};
  return {
    providerMode: sanitizeProviderMode(raw.providerMode),
    gatewayUrl: typeof raw.gatewayUrl === 'string' ? raw.gatewayUrl : DEFAULT_AI_GATEWAY_URL,
    model: typeof raw.model === 'string' && raw.model.trim() ? raw.model : 'gateway-default',
  };
}

export function loadAISettings(): AISettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitizeAISettings(JSON.parse(raw));
  } catch {
    /* fall through */
  }
  return sanitizeAISettings(null);
}

export function saveAISettings(s: AISettings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizeAISettings(s)));
}

/** Extract the first JSON object from a model response (fenced or raw). */
function extractJson(text: string): string {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) return fence[1].trim();
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start >= 0 && end > start) return text.slice(start, end + 1);
  throw new Error('No JSON found in model response');
}

export interface GenerateSceneResult {
  scene: Scene;
  rawScene: unknown;
  proof: AIProviderProof | null;
  provider?: string;
  requestId?: string;
}

export async function generateSceneWithReceipt(
  settings: AISettings,
  userPrompt: string,
  currentScene: Scene | null,
  context?: AssistContext,
  signal?: AbortSignal
): Promise<GenerateSceneResult> {
  const cleanSettings = sanitizeAISettings(settings);
  const mode = currentScene ? 'edit' : 'new';
  const userMessage = currentScene
    ? buildEditPrompt(userPrompt, JSON.stringify(currentScene), context)
    : buildGeneratePrompt(
        userPrompt,
        context ? { workspace: context.workspace, sceneDefaults: context.sceneDefaults } : undefined
      );

  const providerResult = await requestAIProvider(
    cleanSettings,
    {
      schema: 'motif.ai.scene.v1',
      mode,
      model: cleanSettings.model || 'gateway-default',
      system: SCENE_SYSTEM_PROMPT,
      message: userMessage,
      metadata: { context, source: 'motif-web' },
    },
    currentScene,
    signal,
  );

  const parsed = providerResult.scene ?? JSON.parse(extractJson(providerResult.text ?? ''));
  return {
    scene: sanitizeScene(parsed, currentScene ?? undefined),
    rawScene: parsed,
    proof: providerProofFromResult(cleanSettings, providerResult),
    provider: providerResult.provider,
    requestId: providerResult.requestId,
  };
}

export async function generateScene(
  settings: AISettings,
  userPrompt: string,
  currentScene: Scene | null,
  context?: AssistContext,
  signal?: AbortSignal
): Promise<Scene> {
  return (await generateSceneWithReceipt(settings, userPrompt, currentScene, context, signal)).scene;
}

export type { AIProviderMode };
