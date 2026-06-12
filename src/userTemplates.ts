import type { Scene } from './engine/types';
import type { Template } from './templates';

/**
 * User-made templates: any project promoted into the template library.
 * Stored locally (same trust model as projects); shaped exactly like the
 * built-in Template so loadTemplate/chainTemplate work unchanged.
 */
const KEY = 'motif.userTemplates';

export function listUserTemplates(): Template[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as Template[];
    return Array.isArray(list) ? list.filter((t) => t && t.id && t.scene) : [];
  } catch {
    return [];
  }
}

function persist(list: Template[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
}

/** Promote a scene into the user template library. Returns the new template. */
export function saveUserTemplate(scene: Scene, label?: string): Template {
  const list = listUserTemplates();
  const name = (label ?? scene.name ?? 'Untitled').trim() || 'Untitled';
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'template';
  let id = `user-${slug}`;
  let n = 2;
  while (list.some((t) => t.id === id)) id = `user-${slug}-${n++}`;
  const tpl: Template = {
    id,
    label: name,
    vibe: 'warm',
    category: 'Your templates',
    tagline: 'Saved from your project',
    scene: JSON.parse(JSON.stringify(scene)) as Scene,
  };
  persist([tpl, ...list]);
  return tpl;
}

export function deleteUserTemplate(id: string): void {
  persist(listUserTemplates().filter((t) => t.id !== id));
}
