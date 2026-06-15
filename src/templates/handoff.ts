import type { Entity, Scene } from '../engine/types';
import type { Template } from './index';
import { getTemplateIntent } from './intent';

export type TemplateHandoffSideTab = 'templates' | 'slides' | 'elements' | 'logo' | 'layers' | 'assist';

export interface TemplateHandoff {
  sideTab: TemplateHandoffSideTab;
  selectedId: string | null;
}

type EntityPredicate = (entity: Entity, path: string) => boolean;
type EntityScorer = (entity: Entity, path: string) => number;

function walkEntities(entities: Entity[], visit: (entity: Entity, path: string) => void, parentPath = '') {
  for (const entity of entities) {
    const path = parentPath ? `${parentPath}:${entity.id}` : entity.id;
    visit(entity, path);
    if (entity.children?.length) walkEntities(entity.children, visit, path);
  }
}

export function findFirstEntityPath(scene: Pick<Scene, 'entities'>, predicate: EntityPredicate): string | null {
  let found: string | null = null;
  walkEntities(scene.entities, (entity, path) => {
    if (found) return;
    if (predicate(entity, path)) found = path;
  });
  return found;
}

function findBestEntityPath(scene: Pick<Scene, 'entities'>, predicate: EntityPredicate, score: EntityScorer): string | null {
  let bestPath: string | null = null;
  let bestScore = -Infinity;
  walkEntities(scene.entities, (entity, path) => {
    if (!predicate(entity, path)) return;
    const nextScore = score(entity, path);
    if (!bestPath || nextScore > bestScore) {
      bestPath = path;
      bestScore = nextScore;
    }
  });
  return bestPath;
}

function editableTextPath(scene: Pick<Scene, 'entities'>): string | null {
  return findBestEntityPath(
    scene,
    (entity) => entity.type === 'text' || entity.type === 'dottext',
    (entity) => {
      const label = `${entity.id} ${entity.name ?? ''} ${entity.text ?? ''}`.toLowerCase();
      let score = entity.fontSize ?? 0;
      if (/headline|title|hero|word/.test(label)) score += 120;
      if (/caption|kicker|eyebrow|meta|subline/.test(label)) score -= 40;
      return score;
    }
  );
}

function productSurfacePath(scene: Pick<Scene, 'entities'>): string | null {
  return (
    findFirstEntityPath(scene, (entity) => entity.type === 'glass') ??
    findFirstEntityPath(scene, (entity) => entity.type === 'rect') ??
    editableTextPath(scene)
  );
}

function firstEditablePath(scene: Pick<Scene, 'entities'>): string | null {
  return (
    editableTextPath(scene) ??
    findFirstEntityPath(scene, (entity) => entity.logoSlot === true) ??
    findFirstEntityPath(scene, (entity) => entity.type !== 'particles' && entity.type !== 'aurora')
  );
}

export function templateHandoffFor(template: Pick<Template, 'id' | 'label' | 'category' | 'scene'>, hasCustomLogo: boolean): TemplateHandoff {
  const intent = getTemplateIntent(template).id;
  const logoSlot = findFirstEntityPath(template.scene, (entity) => entity.logoSlot === true);

  if (intent === 'logo-reveal') {
    return hasCustomLogo && logoSlot
      ? { sideTab: 'layers', selectedId: logoSlot }
      : { sideTab: 'logo', selectedId: null };
  }

  if (intent === 'title-card') {
    return { sideTab: 'layers', selectedId: editableTextPath(template.scene) };
  }

  if (intent === 'product-ui') {
    return { sideTab: 'layers', selectedId: productSurfacePath(template.scene) };
  }

  if (intent === 'explainer') {
    return { sideTab: 'layers', selectedId: editableTextPath(template.scene) ?? productSurfacePath(template.scene) };
  }

  if (intent === 'ambient-loop') {
    return { sideTab: 'layers', selectedId: null };
  }

  return { sideTab: 'layers', selectedId: firstEditablePath(template.scene) };
}
