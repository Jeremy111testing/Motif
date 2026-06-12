import type { Scene } from '../engine/types';
import { sanitizeScene } from '../engine/sceneSanitizer';
import { SCENE_SYSTEM_PROMPT, buildGeneratePrompt, buildEditPrompt, type AssistContext } from './prompts';

export interface AISettings {
  apiKey: string;
  model: string;
}

export const AI_MODELS = [
  { id: 'claude-fable-5', label: 'Fable 5 (best)' },
  { id: 'claude-opus-4-8', label: 'Opus 4.8' },
  { id: 'claude-sonnet-4-6', label: 'Sonnet 4.6' },
  { id: 'claude-haiku-4-5-20251001', label: 'Haiku 4.5 (fastest)' },
];

const STORAGE_KEY = 'motif.ai.settings';

export function loadAISettings(): AISettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { model: 'claude-fable-5', ...JSON.parse(raw) };
  } catch {
    /* fall through */
  }
  return { apiKey: '', model: 'claude-fable-5' };
}

export function saveAISettings(s: AISettings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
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

export async function generateScene(
  settings: AISettings,
  userPrompt: string,
  currentScene: Scene | null,
  context?: AssistContext,
  signal?: AbortSignal
): Promise<Scene> {
  if (!settings.apiKey) throw new Error('No API key set. Open Settings to add your Anthropic API key.');

  const userMessage = currentScene
    ? buildEditPrompt(userPrompt, JSON.stringify(currentScene), context)
    : buildGeneratePrompt(userPrompt, context?.workspace);

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal,
    headers: {
      'content-type': 'application/json',
      'x-api-key': settings.apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: settings.model || 'claude-fable-5',
      max_tokens: 16000,
      system: SCENE_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }],
    }),
  });

  if (!res.ok) {
    let detail = `${res.status}`;
    try {
      const err = await res.json();
      detail = err?.error?.message || detail;
    } catch {
      /* keep status */
    }
    throw new Error(`API error: ${detail}`);
  }

  const data = await res.json();
  const text = (data.content || [])
    .filter((b: { type: string }) => b.type === 'text')
    .map((b: { text: string }) => b.text)
    .join('\n');

  const parsed = JSON.parse(extractJson(text));
  return sanitizeScene(parsed, currentScene ?? undefined);
}
