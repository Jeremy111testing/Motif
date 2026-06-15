import type { Entity, EntityType, Scene } from '../engine/types';
import { getLogo } from '../logo';
import { activeDeckSlideAt } from '../deck';
import { ELEMENTS } from './elements';

export type ElementSpec = (typeof ELEMENTS)[number];

function cloneDefaults(defaults: Partial<Entity>): Partial<Entity> {
  return JSON.parse(JSON.stringify(defaults)) as Partial<Entity>;
}

export function findElementSpec(type: EntityType): ElementSpec | undefined {
  return ELEMENTS.find((spec) => spec.type === type);
}

export function createElementEntity(spec: ElementSpec, scene: Scene, logoSrc?: string, time = 0): Entity {
  const taken = new Set(scene.entities.flatMap((entity) => [entity.id, ...(entity.children ?? []).map((child) => child.id)]));
  let n = 1;
  let id = `${spec.type}-${n}`;
  while (taken.has(id)) id = `${spec.type}-${++n}`;

  const cx = Math.round(scene.width / 2);
  const cy = Math.round(scene.height / 2);
  const entity: Entity = { id, name: spec.label, type: spec.type, x: cx, y: cy, ...cloneDefaults(spec.defaults) };
  const dx = cx - 960;
  const dy = cy - 540;

  if (typeof entity.x2 === 'number') entity.x2 += dx;
  if (typeof entity.y2 === 'number') entity.y2 += dy;
  if (entity.points) entity.points = entity.points.map((value, index) => value + (index % 2 === 0 ? dx : dy));
  if (entity.logoSlot && !entity.src) entity.src = logoSrc ?? getLogo();
  const activeSlide = scene.deck?.kind === 'pitch' ? activeDeckSlideAt(scene, time) : null;
  if (activeSlide) entity.deckSlideId = activeSlide.id;

  return entity;
}
