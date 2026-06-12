import type { Scene } from './engine/types';
import { sanitizeScene } from './engine/sceneSanitizer';

/**
 * Named projects, persisted locally. The autosave slot guards against
 * crashes; projects are deliberate saves the user can come back to.
 */

export interface ProjectMeta {
  id: string;
  name: string;
  updatedAt: number;
}

const INDEX_KEY = 'motif.projects';
const PREFIX = 'motif.project.';
const CURRENT_KEY = 'motif.currentProject';

function readIndex(): ProjectMeta[] {
  try {
    const raw = localStorage.getItem(INDEX_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as ProjectMeta[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeIndex(list: ProjectMeta[]) {
  localStorage.setItem(INDEX_KEY, JSON.stringify(list));
}

export function listProjects(): ProjectMeta[] {
  return readIndex().sort((a, b) => b.updatedAt - a.updatedAt);
}

export function loadProject(id: string): Scene | null {
  try {
    const raw = localStorage.getItem(PREFIX + id);
    if (!raw) return null;
    return sanitizeScene(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Save (or create) a project. Returns its meta. */
export function saveProject(id: string | null, scene: Scene): ProjectMeta {
  const list = readIndex();
  const meta: ProjectMeta = {
    id: id ?? `p${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`,
    name: scene.name || 'Untitled',
    updatedAt: Date.now(),
  };
  localStorage.setItem(PREFIX + meta.id, JSON.stringify(scene));
  const next = [meta, ...list.filter((p) => p.id !== meta.id)];
  writeIndex(next);
  setCurrentProjectId(meta.id);
  return meta;
}

export function deleteProject(id: string) {
  localStorage.removeItem(PREFIX + id);
  writeIndex(readIndex().filter((p) => p.id !== id));
  if (getCurrentProjectId() === id) setCurrentProjectId(null);
}

export function getCurrentProjectId(): string | null {
  try {
    return localStorage.getItem(CURRENT_KEY);
  } catch {
    return null;
  }
}

export function setCurrentProjectId(id: string | null) {
  try {
    if (id) localStorage.setItem(CURRENT_KEY, id);
    else localStorage.removeItem(CURRENT_KEY);
  } catch {
    /* ignore */
  }
}
