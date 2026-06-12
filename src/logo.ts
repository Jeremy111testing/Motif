import type { Entity, Scene } from './engine/types';

/**
 * Logo pipeline: the user uploads a PNG once and every template with logo
 * slots adopts it — dot fields assemble into it, reveals resolve to it.
 */

const LOGO_KEY = 'motif.logo';

let defaultLogo: string | null = null;

/** A built-in placeholder mark (coral blossom) used until a logo is uploaded. */
export function getDefaultLogo(): string {
  if (defaultLogo) return defaultLogo;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.translate(256, 256);
  g.fillStyle = '#D97757';
  for (let i = 0; i < 12; i++) {
    g.save();
    g.rotate((i / 12) * Math.PI * 2);
    g.beginPath();
    g.roundRect(-88, -23, 176, 46, 23);
    g.fill();
    g.restore();
  }
  defaultLogo = c.toDataURL('image/png');
  return defaultLogo;
}

export function getLogo(): string {
  try {
    return localStorage.getItem(LOGO_KEY) || getDefaultLogo();
  } catch {
    return getDefaultLogo();
  }
}

export function hasCustomLogo(): boolean {
  try {
    return !!localStorage.getItem(LOGO_KEY);
  } catch {
    return false;
  }
}

export function setLogo(dataUrl: string) {
  try {
    localStorage.setItem(LOGO_KEY, dataUrl);
  } catch {
    /* logo too large for storage — still usable for this session via applyLogo */
  }
}

export function clearLogo() {
  try {
    localStorage.removeItem(LOGO_KEY);
  } catch {
    /* ignore */
  }
}

function applyToEntities(entities: Entity[], src: string): Entity[] {
  return entities.map((e) => ({
    ...e,
    ...(e.logoSlot ? { src } : {}),
    ...(e.children ? { children: applyToEntities(e.children, src) } : {}),
  }));
}

/** Returns a copy of the scene with every logo slot pointed at `src`. */
export function applyLogoToScene(scene: Scene, src: string): Scene {
  return { ...scene, entities: applyToEntities(scene.entities, src) };
}

/** Does this scene contain any logo slot? */
export function sceneHasLogoSlot(scene: Scene): boolean {
  const walk = (entities: Entity[]): boolean =>
    entities.some((e) => e.logoSlot || (e.children ? walk(e.children) : false));
  return walk(scene.entities);
}

/** Read an uploaded file into a data URL. */
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the file'));
    reader.readAsDataURL(file);
  });
}
