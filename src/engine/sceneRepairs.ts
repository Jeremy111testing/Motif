import type { Entity, Scene } from './types';
import { shiftRectIntoSafeArea, textEntityRect } from './safeArea';
import type { SceneDoctorDiagnostic, SceneDoctorReport } from './sceneDoctor';
import { linkDeckActors } from '../deck';

export type SceneRepairKind = 'safe-area.text.fit' | 'leak.opacity-backfill.set-in' | 'actor.unlinked-repeat.link';

export interface SceneRepairItem {
  id: string;
  kind: SceneRepairKind;
  diagnosticId: string;
  diagnosticCode: string;
  entityId: string;
  entityName?: string;
  targetEntityId?: string;
  targetEntityName?: string;
  actorId?: string;
  label: string;
  detail: string;
  time?: number;
}

export interface SceneRepairResult {
  scene: Scene;
  changed: boolean;
  message: string;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function findEntityByPath(scene: Scene, id: string): Entity | undefined {
  if (!id.includes(':')) return scene.entities.find((entity) => entity.id === id);
  const [groupId, childId] = id.split(':');
  return scene.entities.find((entity) => entity.id === groupId)?.children?.find((child) => child.id === childId);
}

function replaceEntityByPath(scene: Scene, id: string, next: Entity): Scene {
  if (!id.includes(':')) {
    return { ...scene, entities: scene.entities.map((entity) => (entity.id === id ? next : entity)) };
  }
  const [groupId, childId] = id.split(':');
  return {
    ...scene,
    entities: scene.entities.map((entity) =>
      entity.id === groupId && entity.children
        ? { ...entity, children: entity.children.map((child) => (child.id === childId ? next : child)) }
        : entity
    ),
  };
}

function absolutePositionForPath(scene: Scene, id: string, entity: Entity): { x: number; y: number } {
  if (!id.includes(':')) return { x: entity.x, y: entity.y };
  const [groupId] = id.split(':');
  const group = scene.entities.find((item) => item.id === groupId);
  return { x: (group?.x ?? 0) + entity.x, y: (group?.y ?? 0) + entity.y };
}

function shiftEntityXY(entity: Entity, dx: number, dy: number): Entity {
  return {
    ...entity,
    x: round3(entity.x + dx),
    y: round3(entity.y + dy),
    animations: entity.animations?.map((track) =>
      track.property === 'x' || track.property === 'y'
        ? {
            ...track,
            keyframes: track.keyframes.map((keyframe) =>
              typeof keyframe.value === 'number'
                ? { ...keyframe, value: round3(keyframe.value + (track.property === 'x' ? dx : dy)) }
                : keyframe
            ),
          }
        : track
    ),
  };
}

function canFitSafeArea(scene: Scene, diagnostic: SceneDoctorDiagnostic): boolean {
  if (diagnostic.code !== 'safe-area.text' || !diagnostic.entityId) return false;
  const entity = findEntityByPath(scene, diagnostic.entityId);
  return entity?.type === 'text' || entity?.type === 'dottext';
}

function canSetOpacityBackfill(diagnostic: SceneDoctorDiagnostic): boolean {
  return diagnostic.code === 'leak.opacity-backfill' && Boolean(diagnostic.entityId) && typeof diagnostic.time === 'number';
}

function canLinkActorRepeat(diagnostic: SceneDoctorDiagnostic): boolean {
  return (
    diagnostic.code === 'actor.unlinked-repeat' &&
    Boolean(diagnostic.entityId) &&
    Boolean(diagnostic.relatedEntityId) &&
    !diagnostic.entityId?.includes(':') &&
    !diagnostic.relatedEntityId?.includes(':')
  );
}

export function buildSceneRepairQueue(scene: Scene, report: SceneDoctorReport): SceneRepairItem[] {
  const queue: SceneRepairItem[] = [];
  const seen = new Set<string>();

  for (const diagnostic of report.diagnostics) {
    if (diagnostic.entityId && canFitSafeArea(scene, diagnostic)) {
      const id = `safe-area.text.fit:${diagnostic.entityId}`;
      if (!seen.has(id)) {
        seen.add(id);
        queue.push({
          id,
          kind: 'safe-area.text.fit',
          diagnosticId: diagnostic.id,
          diagnosticCode: diagnostic.code,
          entityId: diagnostic.entityId,
          entityName: diagnostic.entityName,
          label: 'Fit safe area',
          detail: `${diagnostic.entityName ?? 'Layer'} can be moved inside the title safe area.`,
          time: diagnostic.time,
        });
      }
      continue;
    }

    if (diagnostic.entityId && canSetOpacityBackfill(diagnostic)) {
      const id = `leak.opacity-backfill.set-in:${diagnostic.entityId}`;
      if (!seen.has(id)) {
        seen.add(id);
        queue.push({
          id,
          kind: 'leak.opacity-backfill.set-in',
          diagnosticId: diagnostic.id,
          diagnosticCode: diagnostic.code,
          entityId: diagnostic.entityId,
          entityName: diagnostic.entityName,
          label: 'Set in point',
          detail: `${diagnostic.entityName ?? 'Layer'} can start at ${diagnostic.time?.toFixed(2)}s to avoid backward opacity hold.`,
          time: diagnostic.time,
        });
      }
      continue;
    }

    if (diagnostic.entityId && diagnostic.relatedEntityId && canLinkActorRepeat(diagnostic)) {
      const linked = [diagnostic.entityId, diagnostic.relatedEntityId].sort().join('+');
      const id = `actor.unlinked-repeat.link:${linked}`;
      if (!seen.has(id)) {
        seen.add(id);
        queue.push({
          id,
          kind: 'actor.unlinked-repeat.link',
          diagnosticId: diagnostic.id,
          diagnosticCode: diagnostic.code,
          entityId: diagnostic.entityId,
          entityName: diagnostic.entityName,
          targetEntityId: diagnostic.relatedEntityId,
          targetEntityName: diagnostic.relatedEntityName,
          actorId: diagnostic.suggestedActorId,
          label: 'Link repeat',
          detail: `${diagnostic.entityName ?? 'Layer'} and ${diagnostic.relatedEntityName ?? 'another layer'} can share one actor id.`,
          time: diagnostic.time,
        });
      }
    }
  }

  return queue;
}

export function applySceneRepair(scene: Scene, item: SceneRepairItem): SceneRepairResult {
  const entity = findEntityByPath(scene, item.entityId);
  const name = item.entityName ?? entity?.name ?? 'Layer';
  if (!entity) {
    return { scene, changed: false, message: `${name} no longer exists.` };
  }

  if (item.kind === 'safe-area.text.fit') {
    if (entity.type !== 'text' && entity.type !== 'dottext') {
      return { scene, changed: false, message: `${name} is not a text layer.` };
    }
    const position = absolutePositionForPath(scene, item.entityId, entity);
    const rect = textEntityRect(entity, position.x, position.y);
    if (!rect) return { scene, changed: false, message: `${name} has no text bounds to fit.` };

    const { dx, dy } = shiftRectIntoSafeArea(rect, scene, 'title');
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
      return { scene, changed: false, message: `${name} was already inside title safe area.` };
    }
    const nextEntity = shiftEntityXY(entity, dx, dy);
    return {
      scene: replaceEntityByPath(scene, item.entityId, nextEntity),
      changed: true,
      message: `Moved ${name} inside title safe area.`,
    };
  }

  if (item.kind === 'leak.opacity-backfill.set-in') {
    const nextIn = round3(Math.max(0, Math.min(scene.duration, item.time ?? 0)));
    if (Math.abs((entity.in ?? Number.NaN) - nextIn) < 0.001) {
      return { scene, changed: false, message: `${name} already starts at ${nextIn.toFixed(2)}s.` };
    }
    const nextEntity = { ...entity, in: nextIn };
    return {
      scene: replaceEntityByPath(scene, item.entityId, nextEntity),
      changed: true,
      message: `Set ${name} in point to ${nextIn.toFixed(2)}s.`,
    };
  }

  if (item.kind === 'actor.unlinked-repeat.link') {
    if (!item.targetEntityId) {
      return { scene, changed: false, message: `${name} has no repeat pair to link.` };
    }
    const target = findEntityByPath(scene, item.targetEntityId);
    if (!target) {
      return { scene, changed: false, message: `${item.targetEntityName ?? 'Repeat layer'} no longer exists.` };
    }
    const result = linkDeckActors(scene, [item.entityId, item.targetEntityId], item.actorId);
    if (!result) {
      return { scene, changed: false, message: `${name} can no longer be safely linked as an actor.` };
    }
    if (!result.changed) {
      return { scene, changed: false, message: `${name} is already linked as ${result.actorId}.` };
    }
    return {
      scene: result.scene,
      changed: true,
      message: `Linked ${name} and ${item.targetEntityName ?? target.name ?? 'repeat'} as ${result.actorId}.`,
    };
  }

  return { scene, changed: false, message: `${name} has no available repair.` };
}
