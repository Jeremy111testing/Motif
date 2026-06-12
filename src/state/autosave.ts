import { sanitizeScene } from '../engine/sceneSanitizer';
import type { Scene } from '../engine/types';

export const AUTOSAVE_KEY = 'motif.autosave';

export function recoverAutosave(read: (key: string) => string | null, fallback?: Scene): Scene | null {
  try {
    const saved = read(AUTOSAVE_KEY);
    return saved ? sanitizeScene(JSON.parse(saved), fallback) : null;
  } catch {
    return null;
  }
}
