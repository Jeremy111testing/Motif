import type { DeckSlideBoundary, DeckTransitionKind, Entity, Keyframe, Scene, SoundCue, Track } from './engine/types';
import { chainScenes, chainSceneTiming } from './engine/sequence';
import type { Template } from './templates';
export { validatePitchDeckContinuity } from './engine/deckContinuity';
export type { DeckContinuityIssue } from './engine/deckContinuity';

export interface DeckSlidePreset {
  id: string;
  label: string;
  role: string;
  templateId: string;
  detail: string;
}

export const PITCH_DECK_SLIDES: DeckSlidePreset[] = [
  {
    id: 'opener',
    label: 'Opener',
    role: 'Thesis',
    templateId: 'tc-kicker-headline',
    detail: 'Kinetic headline',
  },
  {
    id: 'problem',
    label: 'Problem',
    role: 'Tension',
    templateId: 'tc-split-reveal',
    detail: 'Split statement',
  },
  {
    id: 'product',
    label: 'Product',
    role: 'Demo beat',
    templateId: 'gl-hotkey',
    detail: 'UI callout',
  },
  {
    id: 'traction',
    label: 'Traction',
    role: 'Proof',
    templateId: 'gl-card-cascade',
    detail: 'Metric cards',
  },
  {
    id: 'close',
    label: 'Close',
    role: 'Ask',
    templateId: 'tc-end-card',
    detail: 'Final card',
  },
];

export const PITCH_DECK_START_TEMPLATE_ID = PITCH_DECK_SLIDES[0].templateId;

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function shiftKeyframe(keyframe: Keyframe, delta: number): Keyframe {
  return { ...keyframe, t: round3(keyframe.t + delta) };
}

function shiftTracks(tracks: Track[] | undefined, delta: number): Track[] | undefined {
  if (!tracks) return undefined;
  return tracks.map((track) => ({
    ...track,
    keyframes: track.keyframes.map((keyframe) => shiftKeyframe(keyframe, delta)),
  }));
}

function shiftSound(sound: SoundCue, delta: number): SoundCue {
  return typeof sound.t === 'number' ? { ...sound, t: round3(sound.t + delta) } : sound;
}

function shiftEntityTiming(entity: Entity, delta: number): Entity {
  const shifted: Entity = {
    ...entity,
    animations: shiftTracks(entity.animations, delta),
    sounds: entity.sounds?.map((sound) => shiftSound(sound, delta)),
  };
  if (typeof entity.in === 'number') shifted.in = round3(entity.in + delta);
  if (typeof entity.out === 'number') shifted.out = round3(entity.out + delta);
  if (entity.children) shifted.children = entity.children.map((child) => shiftEntityTiming(child, delta));
  return shifted;
}

function trimTracks(tracks: Track[] | undefined, duration: number): Track[] | undefined {
  if (!tracks) return undefined;
  const trimmed = tracks
    .map((track) => ({
      ...track,
      keyframes: track.keyframes
        .filter((keyframe) => keyframe.t >= -0.001 && keyframe.t <= duration + 0.001)
        .map((keyframe) => ({ ...keyframe, t: round3(Math.max(0, Math.min(duration, keyframe.t))) })),
    }))
    .filter((track) => track.keyframes.length > 0);
  return trimmed.length ? trimmed : undefined;
}

function trimEntityTiming(entity: Entity, duration: number): Entity {
  const trimmed: Entity = {
    ...entity,
    animations: trimTracks(entity.animations, duration),
    sounds: entity.sounds?.filter((sound) => sound.t === undefined || (sound.t >= -0.001 && sound.t <= duration + 0.001)).map((sound) => (
      typeof sound.t === 'number' ? { ...sound, t: round3(Math.max(0, Math.min(duration, sound.t))) } : sound
    )),
  };
  if (typeof trimmed.in === 'number') trimmed.in = round3(Math.max(0, Math.min(duration, trimmed.in)));
  if (typeof trimmed.out === 'number') trimmed.out = round3(Math.max(0, Math.min(duration, trimmed.out)));
  if (trimmed.in !== undefined && trimmed.out !== undefined && trimmed.out < trimmed.in) trimmed.out = trimmed.in;
  if (entity.children) trimmed.children = entity.children.map((child) => trimEntityTiming(child, duration));
  return trimmed;
}

function trimEntityToWindow(entity: Entity, start: number, end: number): Entity {
  const windowStart = round3(Math.max(0, start));
  const windowEnd = round3(Math.max(windowStart, end));
  const trimmed: Entity = {
    ...entity,
    animations: trimTracks(entity.animations, windowEnd)?.map((track) => ({
      ...track,
      keyframes: track.keyframes.filter((keyframe) => keyframe.t >= windowStart - 0.001 && keyframe.t <= windowEnd + 0.001),
    })).filter((track) => track.keyframes.length > 0),
    sounds: entity.sounds
      ?.filter((sound) => sound.t === undefined || (sound.t >= windowStart - 0.001 && sound.t <= windowEnd + 0.001))
      .map((sound) => (typeof sound.t === 'number' ? { ...sound, t: round3(Math.max(windowStart, Math.min(windowEnd, sound.t))) } : sound)),
  };
  trimmed.in = round3(Math.max(windowStart, Math.min(windowEnd, typeof entity.in === 'number' ? entity.in : windowStart)));
  trimmed.out = round3(Math.max(trimmed.in, Math.min(windowEnd, typeof entity.out === 'number' ? entity.out : windowEnd)));
  if (entity.children) trimmed.children = entity.children.map((child) => trimEntityToWindow(child, windowStart, windowEnd));
  return trimmed;
}

function reflowSlides(slides: DeckSlideBoundary[]): DeckSlideBoundary[] {
  let start = 0;
  return slides.map((slide) => {
    const next = { ...slide, start: round3(start), duration: round3(Math.max(0.1, slide.duration)) };
    start = round3(start + next.duration);
    return next;
  });
}

function setEntityDeckSlide(entity: Entity, slideId: string): Entity {
  const next: Entity = { ...entity, deckSlideId: slideId };
  if (entity.children) next.children = entity.children.map((child) => setEntityDeckSlide(child, slideId));
  return next;
}

function slugId(value: string): string {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'actor';
}

function uniqueId(base: string, taken: Set<string>): string {
  let next = base;
  let index = 2;
  while (taken.has(next)) next = `${base}-${index++}`;
  taken.add(next);
  return next;
}

function uniqueActorId(entity: Entity, taken: Set<string>): string {
  if (typeof entity.actorId === 'string' && entity.actorId.trim()) return entity.actorId.trim();
  return uniqueId(`actor-${slugId(entity.id)}`, taken);
}

function allEntityIds(entities: Entity[]): string[] {
  return entities.flatMap((entity) => [entity.id, ...(entity.children ? allEntityIds(entity.children) : [])]);
}

export interface CarryDeckActorsResult {
  scene: Scene;
  carriedIds: string[];
  targetSlideId: string;
  targetSlideIds: string[];
}

export interface LinkDeckActorsResult {
  scene: Scene;
  actorId: string;
  linkedIds: string[];
  changed: boolean;
}

export interface UnlinkDeckActorsResult {
  scene: Scene;
  unlinkedIds: string[];
}

export interface ActorLaneClip {
  id: string;
  name: string;
  type: Entity['type'];
  actorId: string;
  slideId: string;
  slideLabel: string;
  slideIndex: number;
  start: number;
  end: number;
}

export interface ActorLane {
  actorId: string;
  label: string;
  clips: ActorLaneClip[];
  start: number;
  end: number;
}

function retimeDeckScene(scene: Scene, nextSlides: DeckSlideBoundary[], keptIds: Set<string>, trimToSlideWindows = false): Scene {
  const currentSlides = scene.deck?.kind === 'pitch' ? scene.deck.slides : [];
  const reflowed = reflowSlides(nextSlides);
  const byId = new Map(reflowed.map((slide) => [slide.id, slide]));
  const oldById = new Map(currentSlides.map((slide) => [slide.id, slide]));
  const duration = round3(reflowed.reduce((sum, slide) => sum + slide.duration, 0));
  const entities = scene.entities
    .map((entity) => {
      const owner = entity.deckSlideId;
      if (!owner || !keptIds.has(owner)) return null;
      const oldSlide = oldById.get(owner);
      const nextSlide = byId.get(owner);
      if (!nextSlide) return null;
      const shifted = trimEntityTiming(shiftEntityTiming(entity, nextSlide.start - (oldSlide?.start ?? nextSlide.start)), duration);
      return trimToSlideWindows ? trimEntityToWindow(shifted, nextSlide.start, nextSlide.start + nextSlide.duration) : shifted;
    })
    .filter((entity): entity is Entity => Boolean(entity));
  return {
    ...scene,
    duration,
    entities,
    deck: {
      kind: 'pitch',
      slides: reflowed,
    },
  };
}

function migrateDeckOwnership(scene: Scene): Scene {
  const slides = scene.deck?.kind === 'pitch' ? scene.deck.slides : [];
  if (!slides.length) return scene;
  const entities = scene.entities.map((entity) => {
    if (entity.deckSlideId) return entity;
    let slide = slides[0];
    const times = [
      ...(typeof entity.in === 'number' ? [entity.in] : []),
      ...((entity.animations ?? []).flatMap((track) => track.keyframes.map((keyframe) => keyframe.t))),
      ...((entity.sounds ?? []).flatMap((sound) => (typeof sound.t === 'number' ? [sound.t] : []))),
    ];
    const home = times.length ? Math.min(...times) : 0;
    for (const candidate of slides) {
      if (candidate.start <= home + 0.001) slide = candidate;
    }
    return setEntityDeckSlide(entity, slide.id);
  });
  return { ...scene, entities };
}

function slidePresetForTemplate(templateId: string): DeckSlidePreset | null {
  return PITCH_DECK_SLIDES.find((slide) => slide.templateId === templateId) ?? null;
}

function slideBoundaryId(base: string, index: number): string {
  return `${base}-${index + 1}`;
}

export function deckSlideBoundaryForTemplate(
  template: Template,
  start: number,
  duration: number,
  index: number,
  transition?: DeckTransitionKind
): DeckSlideBoundary {
  const preset = slidePresetForTemplate(template.id);
  const baseId = preset?.id ?? template.id;
  return {
    id: slideBoundaryId(baseId, index),
    label: preset?.label ?? template.label,
    role: preset?.role ?? template.category,
    templateId: template.id,
    ...(transition ? { transition } : {}),
    start: round3(Math.max(0, start)),
    duration: round3(Math.max(0.1, duration)),
  };
}

export function startPitchDeckScene(scene: Scene, template: Template): Scene {
  const slide = deckSlideBoundaryForTemplate(template, 0, scene.duration, 0);
  return {
    ...scene,
    entities: scene.entities.map((entity) => setEntityDeckSlide(entity, slide.id)),
    deck: {
      kind: 'pitch',
      slides: [slide],
    },
  };
}

export function appendPitchDeckScene(
  scene: Scene,
  template: Template,
  incoming: Scene,
  options: { transition?: DeckTransitionKind } = {}
): Scene {
  const transition = options.transition ?? 'wash';
  const timing = chainSceneTiming(scene, incoming, { transition });
  const merged = chainScenes(scene, incoming, { transition });
  const currentSlides = scene.deck?.kind === 'pitch' ? scene.deck.slides : [];
  const slides = currentSlides.map((slide, index) => {
    const isLast = index === currentSlides.length - 1;
    if (!isLast) return slide;
    const nextDuration = timing.offset - slide.start;
    return nextDuration > 0 ? { ...slide, duration: round3(nextDuration) } : slide;
  });
  const slideStart = Math.min(timing.offset, Math.max(0, timing.duration - 0.1));
  const slideDuration = Math.max(0.1, timing.duration - slideStart);
  const newSlide = deckSlideBoundaryForTemplate(template, slideStart, slideDuration, slides.length, transition);
  slides.push(newSlide);

  return {
    ...merged,
    entities: merged.entities.map((entity) => {
      if (scene.entities.some((existing) => `a-${existing.id}` === entity.id)) {
        const source = scene.entities.find((existing) => `a-${existing.id}` === entity.id);
        return { ...entity, deckSlideId: source?.deckSlideId ?? currentSlides.at(-1)?.id };
      }
      if (entity.id === 'chain-backdrop' || entity.id.startsWith('b-')) return setEntityDeckSlide(entity, newSlide.id);
      return entity;
    }),
    deck: {
      kind: 'pitch',
      slides,
    },
  };
}

export function movePitchDeckSlide(scene: Scene, slideId: string, dir: -1 | 1): Scene | null {
  const ownedScene = migrateDeckOwnership(scene);
  const slides = ownedScene.deck?.kind === 'pitch' ? ownedScene.deck.slides : [];
  const index = slides.findIndex((slide) => slide.id === slideId);
  const to = index + dir;
  if (index < 0 || to < 0 || to >= slides.length) return null;
  const nextSlides = [...slides];
  const [slide] = nextSlides.splice(index, 1);
  nextSlides.splice(to, 0, slide);
  return retimeDeckScene(ownedScene, nextSlides, new Set(nextSlides.map((item) => item.id)));
}

export function resizePitchDeckSlide(scene: Scene, slideId: string, duration: number): Scene | null {
  if (!Number.isFinite(duration)) return null;
  const ownedScene = migrateDeckOwnership(scene);
  const slides = ownedScene.deck?.kind === 'pitch' ? ownedScene.deck.slides : [];
  if (!slides.some((slide) => slide.id === slideId)) return null;
  const nextSlides = slides.map((slide) => (slide.id === slideId ? { ...slide, duration: round3(Math.max(0.5, duration)) } : slide));
  return retimeDeckScene(ownedScene, nextSlides, new Set(nextSlides.map((item) => item.id)), true);
}

export function deletePitchDeckSlide(scene: Scene, slideId: string): Scene | null {
  const ownedScene = migrateDeckOwnership(scene);
  const slides = ownedScene.deck?.kind === 'pitch' ? ownedScene.deck.slides : [];
  if (slides.length <= 1) return null;
  const nextSlides = slides.filter((slide) => slide.id !== slideId);
  if (nextSlides.length === slides.length) return null;
  return retimeDeckScene(ownedScene, nextSlides, new Set(nextSlides.map((item) => item.id)));
}

function actorSlideKey(actorId: string, slideId: string): string {
  return `${actorId}::${slideId}`;
}

function selectedTopLevelDeckEntities(scene: Scene, ids: string[]): Entity[] {
  const requested = new Set(ids.filter((id) => id && !id.includes(':')));
  if (!requested.size || scene.deck?.kind !== 'pitch') return [];
  return scene.entities.filter((entity) => requested.has(entity.id) && typeof entity.deckSlideId === 'string' && entity.deckSlideId.trim());
}

function firstActorId(entities: Entity[]): string {
  return entities.map((entity) => (typeof entity.actorId === 'string' ? entity.actorId.trim() : '')).find(Boolean) ?? '';
}

function actorIdCollidesOnSelectedSlides(scene: Scene, selectedIds: Set<string>, actorId: string, slideIds: Set<string>): boolean {
  return scene.entities.some(
    (entity) =>
      !selectedIds.has(entity.id) &&
      typeof entity.actorId === 'string' &&
      entity.actorId.trim() === actorId &&
      typeof entity.deckSlideId === 'string' &&
      slideIds.has(entity.deckSlideId)
  );
}

function actorLaneLabel(entity: Entity, actorId: string): string {
  const name = (entity.name || entity.id)
    .replace(/\s+carry(?:-\d+)?$/i, '')
    .trim();
  return name || actorId;
}

function actorClipStart(entity: Entity, slide: DeckSlideBoundary): number {
  return round3(typeof entity.in === 'number' ? entity.in : slide.start);
}

function actorClipEnd(entity: Entity, slide: DeckSlideBoundary): number {
  return round3(typeof entity.out === 'number' ? entity.out : slide.start + slide.duration);
}

export function resolveActorLanes(scene: Scene): ActorLane[] {
  const slides = scene.deck?.kind === 'pitch' ? scene.deck.slides : [];
  if (!slides.length) return [];
  const slideById = new Map(slides.map((slide, index) => [slide.id, { slide, index }]));
  const lanes = new Map<string, ActorLane>();

  for (const entity of scene.entities) {
    const actorId = typeof entity.actorId === 'string' ? entity.actorId.trim() : '';
    const owner = typeof entity.deckSlideId === 'string' ? slideById.get(entity.deckSlideId) : undefined;
    if (!actorId || !owner) continue;
    const start = actorClipStart(entity, owner.slide);
    const end = actorClipEnd(entity, owner.slide);
    const clip: ActorLaneClip = {
      id: entity.id,
      name: entity.name || entity.id,
      type: entity.type,
      actorId,
      slideId: owner.slide.id,
      slideLabel: owner.slide.label,
      slideIndex: owner.index,
      start,
      end,
    };
    let lane = lanes.get(actorId);
    if (!lane) {
      lane = { actorId, label: actorLaneLabel(entity, actorId), clips: [], start, end };
      lanes.set(actorId, lane);
    }
    lane.clips.push(clip);
    lane.start = Math.min(lane.start, start);
    lane.end = Math.max(lane.end, end);
  }

  return [...lanes.values()]
    .map((lane) => ({
      ...lane,
      start: round3(lane.start),
      end: round3(lane.end),
      clips: lane.clips.sort((a, b) => a.slideIndex - b.slideIndex || a.start - b.start || a.id.localeCompare(b.id)),
    }))
    .sort((a, b) => a.start - b.start || a.label.localeCompare(b.label) || a.actorId.localeCompare(b.actorId));
}

export function linkDeckActors(scene: Scene, ids: string[], actorIdHint?: string): LinkDeckActorsResult | null {
  const entities = selectedTopLevelDeckEntities(scene, ids);
  if (entities.length < 2) return null;
  const slideIds = new Set(entities.map((entity) => entity.deckSlideId!));
  if (slideIds.size !== entities.length) return null;

  const selectedIds = new Set(entities.map((entity) => entity.id));
  const takenActorIds = new Set(
    scene.entities
      .filter((entity) => !selectedIds.has(entity.id))
      .map((entity) => (typeof entity.actorId === 'string' ? entity.actorId.trim() : ''))
      .filter(Boolean)
  );
  const hinted = typeof actorIdHint === 'string' ? actorIdHint.trim() : '';
  const existing = firstActorId(entities);
  let actorId = hinted || existing || `actor-${slugId(entities[0].id)}`;
  if (!existing && takenActorIds.has(actorId)) actorId = uniqueId(actorId, takenActorIds);
  if (actorIdCollidesOnSelectedSlides(scene, selectedIds, actorId, slideIds)) return null;

  let changed = false;
  const nextEntities = scene.entities.map((entity) => {
    if (!selectedIds.has(entity.id)) return entity;
    if (entity.actorId === actorId) return entity;
    changed = true;
    return { ...entity, actorId };
  });
  return {
    scene: changed ? { ...scene, entities: nextEntities } : scene,
    actorId,
    linkedIds: entities.map((entity) => entity.id),
    changed,
  };
}

export function unlinkDeckActors(scene: Scene, ids: string[]): UnlinkDeckActorsResult | null {
  const requested = new Set(ids.filter((id) => id && !id.includes(':')));
  if (!requested.size) return null;
  const unlinkedIds: string[] = [];
  const nextEntities = scene.entities.map((entity) => {
    if (!requested.has(entity.id) || typeof entity.actorId !== 'string' || !entity.actorId.trim()) return entity;
    const next = { ...entity };
    delete next.actorId;
    unlinkedIds.push(entity.id);
    return next;
  });
  return unlinkedIds.length ? { scene: { ...scene, entities: nextEntities }, unlinkedIds } : null;
}

function carryEntitiesToSlides(scene: Scene, ids: string[], time: number, targetSlides: DeckSlideBoundary[]): CarryDeckActorsResult | null {
  const activeSlide = activeDeckSlideAt(scene, time);
  if (!activeSlide || !targetSlides.length) return null;

  const requested = new Set(ids.filter((id) => id && !id.includes(':')));
  if (!requested.size) return null;

  const takenIds = new Set(allEntityIds(scene.entities));
  const takenActorIds = new Set(
    scene.entities
      .map((entity) => (typeof entity.actorId === 'string' ? entity.actorId.trim() : ''))
      .filter(Boolean)
  );
  const coveredActorSlides = new Set<string>();
  scene.entities.forEach((entity) => {
    const actorId = typeof entity.actorId === 'string' ? entity.actorId.trim() : '';
    if (actorId && entity.deckSlideId) coveredActorSlides.add(actorSlideKey(actorId, entity.deckSlideId));
  });
  const activeEnd = round3(activeSlide.start + activeSlide.duration);
  const carried: Entity[] = [];
  const carriedIds: string[] = [];
  const targetSlideIds: string[] = [];

  const entities = scene.entities.map((entity) => {
    if (!requested.has(entity.id)) return entity;
    if (entity.deckSlideId && entity.deckSlideId !== activeSlide.id) return entity;

    const actorId = uniqueActorId(entity, takenActorIds);
    const source = trimEntityToWindow({ ...setEntityDeckSlide(entity, activeSlide.id), actorId }, activeSlide.start, activeEnd);
    const clones: Entity[] = [];
    targetSlides.forEach((targetSlide) => {
      const key = actorSlideKey(actorId, targetSlide.id);
      if (coveredActorSlides.has(key)) return;
      const delta = round3(targetSlide.start - activeSlide.start);
      const targetEnd = round3(targetSlide.start + targetSlide.duration);
      const shifted = trimEntityToWindow(shiftEntityTiming(source, delta), targetSlide.start, targetEnd);
      const carriedEntity: Entity = {
        ...setEntityDeckSlide(shifted, targetSlide.id),
        id: uniqueId(`${entity.id}-carry`, takenIds),
        name: `${entity.name || entity.id} carry`,
        actorId,
      };
      clones.push(carriedEntity);
      carriedIds.push(carriedEntity.id);
      if (!targetSlideIds.includes(targetSlide.id)) targetSlideIds.push(targetSlide.id);
      coveredActorSlides.add(key);
    });
    if (!clones.length) return entity;
    carried.push(...clones);
    return source;
  });

  if (!carriedIds.length) return null;
  return {
    scene: {
      ...scene,
      entities: [...entities, ...carried],
    },
    carriedIds,
    targetSlideId: targetSlideIds[0],
    targetSlideIds,
  };
}

export function carryEntitiesToNextSlide(scene: Scene, ids: string[], time: number): CarryDeckActorsResult | null {
  const slides = scene.deck?.kind === 'pitch' ? scene.deck.slides : [];
  const activeSlide = activeDeckSlideAt(scene, time);
  const activeIndex = activeSlide ? slides.findIndex((slide) => slide.id === activeSlide.id) : -1;
  const targetSlide = activeIndex >= 0 ? slides[activeIndex + 1] : undefined;
  return targetSlide ? carryEntitiesToSlides(scene, ids, time, [targetSlide]) : null;
}

export function carryEntitiesToRemainingSlides(scene: Scene, ids: string[], time: number): CarryDeckActorsResult | null {
  const slides = scene.deck?.kind === 'pitch' ? scene.deck.slides : [];
  const activeSlide = activeDeckSlideAt(scene, time);
  const activeIndex = activeSlide ? slides.findIndex((slide) => slide.id === activeSlide.id) : -1;
  return activeIndex >= 0 ? carryEntitiesToSlides(scene, ids, time, slides.slice(activeIndex + 1)) : null;
}

export function activeDeckSlideAt(scene: Pick<Scene, 'deck'>, time: number): DeckSlideBoundary | null {
  const slides = scene.deck?.kind === 'pitch' ? scene.deck.slides : [];
  if (!slides.length) return null;
  let active = slides[0];
  for (const slide of slides) {
    if (slide.start <= time + 0.001) active = slide;
  }
  return active;
}

export function resolveDeckSlideTemplates(templates: Template[]) {
  const templatesById = new Map(templates.map((template) => [template.id, template]));
  return PITCH_DECK_SLIDES.map((slide) => ({
    slide,
    template: templatesById.get(slide.templateId) ?? null,
  }));
}
