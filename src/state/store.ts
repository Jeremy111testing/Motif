import { create } from 'zustand';
import type { DeckTransitionKind, EaseName, Entity, Keyframe, Scene, SoundCue, Track } from '../engine/types';
import { resolveEntity } from '../engine/animate';
import { boundsOf } from '../engine/bounds';
import { deriveEntityCues } from '../engine/autosound';
import { TEMPLATES, cloneScene, type Template } from '../templates';
import { applyLogoToScene, getLogo, setLogo } from '../logo';
import { applyBrandKitToScene, loadBrandKit, saveBrandLogo, type BrandKitProfile } from '../brandKit';
import { PRESETS } from '../engine/presets';
import { DEFAULT_EASE, applyEaseToTrack as applyEaseToTrackData } from '../engine/tracks';
import { chainScenes } from '../engine/sequence';
import { shiftRectIntoSafeArea, textEntityRect } from '../engine/safeArea';
import { applySceneRepair as applySceneRepairToScene, type SceneRepairItem, type SceneRepairResult } from '../engine/sceneRepairs';
import {
  activeDeckSlideAt,
  appendPitchDeckScene,
  carryEntitiesToNextSlide,
  carryEntitiesToRemainingSlides,
  deletePitchDeckSlide,
  linkDeckActors,
  movePitchDeckSlide,
  resizePitchDeckSlide,
  startPitchDeckScene,
  unlinkDeckActors,
} from '../deck';
import { getCurrentProjectId, loadProject, saveProject, setCurrentProjectId } from '../projects';
import { refreshIntakeReceipt, type IntakeDoctorReceipt } from '../export/importReceipt';
import { AUTOSAVE_KEY, recoverAutosave } from './autosave';

/** Sentinel selection id for the scene background pseudo-layer. */
export const BACKGROUND_ID = '__background__';

/** Address of a keyframe: which entity, which track (by property), which index in that track. */
export interface SelectedKf {
  entityId: string;
  property: string;
  index: number;
}

/** Address of a sound cue: which entity, which index in its `sounds` array. */
export interface SelectedCue {
  entityId: string;
  index: number;
}

export function sameKf(a: SelectedKf, b: SelectedKf): boolean {
  return a.entityId === b.entityId && a.property === b.property && a.index === b.index;
}

/** How the loop returns to the start: 'bounce' plays the scene forward then in
 *  reverse for a mirror loop. 'wrap' jumps straight back to 0. Bounce is the default. */
export type LoopMode = 'bounce' | 'wrap';
export type SideTab = 'templates' | 'slides' | 'elements' | 'logo' | 'layers' | 'doctor' | 'assist';

interface MotifState {
  /** 'home' is the template gallery; 'editor' is the workspace */
  view: 'home' | 'editor';
  /** active sidebar tab in the editor */
  sideTab: SideTab;
  scene: Scene;
  selectedId: string | null;
  /** multi-selection (shift-click); selectedId is the primary = last clicked */
  selectedIds: string[];
  /** selected keyframes in the timeline panel (multi-select; [] = none) */
  selectedKfs: SelectedKf[];
  /** selected sound cue in the timeline's sound lane (null = none) */
  selectedCue: SelectedCue | null;
  /** transition used when adding the next pitch deck slide */
  deckAppendTransition: DeckTransitionKind;
  playing: boolean;
  /** current playhead in seconds — updated by the stage's rAF loop via setTime */
  time: number;
  loop: boolean;
  loopMode: LoopMode;
  /** playback direction: 1 forward, -1 during the bounce loop's return pass */
  direction: 1 | -1;

  aiBusy: boolean;
  aiError: string | null;
  /** Latest import/Assist intake receipt for this session; not persisted into scene JSON */
  intakeReceipt: IntakeDoctorReceipt | null;
  /** history for undo/redo (serialized scenes) */
  past: string[];
  future: string[];

  showTemplates: boolean;
  showSettings: boolean;
  showExport: boolean;
  showSafeAreaOverlay: boolean;

  /** template this scene was opened from in the current session; not persisted into scene JSON */
  sourceTemplateId: string | null;
  /** the saved project this scene belongs to (null = not saved yet) */
  projectId: string | null;
  /** flips for a moment after a save so the UI can acknowledge it */
  savedAt: number;
  setView: (v: 'home' | 'editor') => void;
  setSideTab: (t: SideTab) => void;
  /** start a truly blank project at the given canvas size (fresh history, no projectId) */
  newProject: (width: number, height: number) => void;
  /** open a template in the editor (with the current logo applied to its slots) */
  loadTemplate: (tpl: Template) => void;
  /** start the pitch deck workflow from its opener template */
  startDeck: (tpl: Template) => void;
  /** append a template to the current scene with a choreographed crossfade */
  chainTemplate: (tpl: Template) => void;
  /** choose how the next appended or duplicated deck slide enters */
  setDeckAppendTransition: (transition: DeckTransitionKind) => void;
  /** Append a fresh instance of an existing deck slide's source template. */
  duplicateDeckSlide: (slideId: string) => boolean;
  /** Move a pitch deck slide earlier or later without regenerating its edited layers. */
  moveDeckSlide: (slideId: string, dir: -1 | 1) => boolean;
  /** Resize a pitch deck slide and reflow following boundaries without regenerating edited layers. */
  resizeDeckSlide: (slideId: string, duration: number) => boolean;
  /** Delete a pitch deck slide and retime the remaining edited layers. */
  deleteDeckSlide: (slideId: string) => boolean;
  /** Clone selected layers into the next deck slide as the same semantic actor. */
  carrySelectionToNextSlide: (ids?: string[]) => boolean;
  /** Clone selected layers into every later deck slide as the same semantic actor. */
  carrySelectionToRemainingSlides: (ids?: string[]) => boolean;
  /** Link selected top-level deck clips as the same semantic actor. */
  linkSelectionAsActor: (ids?: string[], actorId?: string) => boolean;
  /** Clear actor identity from the selected top-level clips only. */
  unlinkSelectionFromActor: (ids?: string[]) => boolean;
  /** save the working scene as a project (creates one on first save) */
  saveCurrentProject: () => void;
  /** open a saved project in the editor */
  openProject: (id: string) => void;
  /** open imported .motif.json as a fresh unsaved project, so Save cannot overwrite the previous project */
  openImportedScene: (scene: Scene, receipt?: IntakeDoctorReceipt | null) => void;
  /** replace the session-only import/Assist intake receipt */
  setIntakeReceipt: (receipt: IntakeDoctorReceipt | null) => void;
  /** store the uploaded logo and point every slot in the current scene at it */
  applyLogo: (src: string) => void;
  /** Apply the active brand kit to logo slots, scene palette, and text fonts. */
  applyBrandKit: (profile: BrandKitProfile) => void;
  setScene: (s: Scene, recordHistory?: boolean) => void;
  /** mutate scene without pushing history (used mid-drag); call commit() after */
  setSceneLive: (s: Scene) => void;
  commit: () => void;
  updateEntity: (id: string, patch: Partial<Entity>, recordHistory?: boolean) => void;
  /** Set or clear entity clip boundaries, clamped to scene duration and kept ordered. */
  setEntityClipRange: (id: string, patch: { in?: number | null; out?: number | null }, recordHistory?: boolean) => void;
  /** Set one clip boundary to the current playhead in a normal undoable edit. */
  trimEntityToPlayhead: (id: string, edge: 'in' | 'out') => void;
  removeEntity: (id: string) => void;
  /** Delete many layers at once (top-level ids and "group:child" paths; one undo step).
   *  A group whose last child is deleted is dissolved with it. */
  removeEntities: (ids: string[]) => void;
  duplicateEntity: (id: string) => void;
  /** Duplicate the multi-selection (or the given ids) in one undo step; copies are
   *  offset +40/+40 and become the new selection. Children duplicate inside their group. */
  duplicateSelection: (ids?: string[]) => void;
  /** Replace the scene's editor swatches. */
  setPalette: (colors: string[]) => void;
  /** Choose the ease applied to newly-created manual keyframes. */
  setDefaultEase: (ease: EaseName) => void;
  /** Apply an ease to every arrival in one property track. */
  applyEaseToTrack: (entityId: string, property: string, ease?: EaseName) => void;
  /** Swap one color for another EVERYWHERE in the scene — fills, strokes, glows,
   *  gradients, aurora palettes, keyframe color values, background. One undo step. */
  replaceColor: (from: string, to: string) => void;
  /** Line the multi-selected top-level layers up with the primary: 'x'/'y'
   *  align centers, 'left'/'right'/'top'/'bottom' align bounds edges (tracks shift too). */
  alignSelection: (axis: 'x' | 'y' | 'left' | 'right' | 'top' | 'bottom') => void;
  /** Move the selected text/dottext layer just enough to clear the title safe area. */
  fitSelectionToSafeArea: () => boolean;
  /** Apply one deterministic Scene Doctor repair from the intake/Doctor queue. */
  applySceneRepair: (item: SceneRepairItem) => SceneRepairResult;
  /** Space the multi-selected top-level layers evenly between the two outermost (3+ layers). */
  distributeSelection: (axis: 'x' | 'y') => void;
  moveEntity: (id: string, dir: 1 | -1) => void;
  select: (id: string | null) => void;
  /** add/remove one layer from the multi-selection (shift-click) */
  toggleSelect: (id: string) => void;
  /** replace the multi-selection wholesale (marquee select) */
  selectMany: (ids: string[]) => void;
  /** wrap the multi-selected top-level layers into a new group pivoted at their centroid */
  groupSelection: () => void;
  /** dissolve the selected group, baking its base transform into the children */
  ungroupSelection: () => void;
  /** replace the keyframe selection with one keyframe (or clear it) */
  selectKf: (kf: SelectedKf | null) => void;
  /** replace the whole keyframe selection */
  selectKfs: (kfs: SelectedKf[]) => void;
  /** add/remove one keyframe from the selection (shift-click) */
  toggleKf: (kf: SelectedKf) => void;
  selectCue: (cue: SelectedCue | null) => void;
  /** Patch one keyframe. When `t` changes the track is re-sorted by t and the
   *  keyframe's NEW index is returned (selectedKf is updated to follow it).
   *  recordHistory=false routes through setSceneLive — call commit() on pointerup. */
  updateKeyframe: (
    entityId: string,
    property: string,
    index: number,
    patch: { t?: number; value?: number | string; ease?: Keyframe['ease'] },
    recordHistory?: boolean
  ) => number;
  /** Apply a one-click animation preset to a layer (entrances/exits replace the
   *  tracks they own; emphasis presets replace same-kind behaviors), then jump
   *  playback to just before the gesture so it previews immediately. */
  applyPreset: (entityId: string, presetId: string) => void;
  /** Apply a preset to every selected layer, offsetting each layer's playhead
   *  anchor by `stagger` seconds in selection (click) order. One undo step. */
  applyPresetToSelection: (presetId: string, stagger: number) => void;
  /** Remove every keyframe track and behavior from a layer. */
  clearAnimation: (entityId: string) => void;
  /** Key `property` at the current playhead — with `value` when given, else the
   *  resolved on-screen value. Creates the track if missing. */
  addKeyframe: (entityId: string, property: string, value?: number | string) => void;
  /** Remove a keyframe; drops the track (and `animations`) when it becomes empty. */
  deleteKeyframe: (entityId: string, property: string, index: number) => void;
  /** Remove many keyframes at once (one undo step). */
  deleteKeyframes: (refs: SelectedKf[]) => void;
  /** Shift the selected keyframes in time by dt seconds (one undo step). */
  nudgeKeyframes: (dt: number) => void;
  /** Copy the selected keyframes to the key clipboard. Returns the count. */
  copyKeyframes: () => number;
  /** Paste copied keyframes at the playhead (same entities/properties, offsets kept). */
  pasteKeyframes: () => void;
  /** Capture the selected layer's paint/typography/motion. Returns false if nothing selected. */
  copyStyle: () => boolean;
  /** Apply the copied style to every selected layer (type-aware: typography only lands on text). */
  pasteStyle: () => void;
  /** Copy whole layers (the multi-selection). Returns the count. */
  copyEntities: () => number;
  /** Paste copied layers as new top-level layers, offset +40/+40, and select them. */
  pasteEntities: () => void;
  /** Ctrl+V router: pastes whichever Ctrl+C grabbed last (keyframes or layers). */
  pasteClipboard: () => void;
  /** Select every keyframe of an entity (and, for groups, of its children). */
  selectAllKfsOf: (entityId: string) => void;

  // ── sound cues (the timeline's sound lane) ──
  updateSoundCue: (entityId: string, index: number, patch: Partial<SoundCue>, recordHistory?: boolean) => void;
  /** Add an explicit cue at the playhead. If the entity was on auto sound, its
   *  derived cues are baked in first so nothing audible is lost. */
  addSoundCue: (entityId: string) => void;
  deleteSoundCue: (entityId: string, index: number) => void;
  /** Convert an auto-sound entity's derived cues into editable explicit cues. */
  bakeEntitySound: (entityId: string) => void;
  setPlaying: (p: boolean) => void;
  setTime: (t: number) => void;
  setLoop: (l: boolean) => void;
  setLoopMode: (m: LoopMode) => void;
  setDirection: (d: 1 | -1) => void;
  undo: () => void;
  redo: () => void;
  setAiBusy: (b: boolean) => void;
  setAiError: (e: string | null) => void;
  setShowTemplates: (b: boolean) => void;
  setShowSettings: (b: boolean) => void;
  setShowExport: (b: boolean) => void;
  setShowSafeAreaOverlay: (b: boolean) => void;
  toggleSafeAreaOverlay: () => void;
}

const MAX_HISTORY = 80;
let pendingSnapshot: string | null = null;

/** Fallback keyframe values for properties whose effective default isn't 0. */
const PROP_DEFAULTS: Record<string, number> = { scale: 1, opacity: 1, progress: 1 };

/** Resolve an entity by id, or by "group:child" path. */
export function findEntityByPath(scene: Scene, id: string): Entity | undefined {
  if (!id.includes(':')) return scene.entities.find((e) => e.id === id);
  const [gid, cid] = id.split(':');
  return scene.entities.find((e) => e.id === gid)?.children?.find((c) => c.id === cid);
}

function assignDeckSlide(entity: Entity, slideId: string): Entity {
  const next: Entity = { ...entity, deckSlideId: slideId };
  if (entity.children) next.children = entity.children.map((child) => assignDeckSlide(child, slideId));
  return next;
}

function roundSceneTime(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function clampSceneTime(value: number, duration: number): number {
  return roundSceneTime(Math.max(0, Math.min(duration, Number.isFinite(value) ? value : 0)));
}

function entityClipPatch(
  entity: Entity,
  patch: { in?: number | null; out?: number | null },
  duration: number
): Pick<Entity, 'in' | 'out'> {
  let start = typeof entity.in === 'number' ? clampSceneTime(entity.in, duration) : undefined;
  let end = typeof entity.out === 'number' ? clampSceneTime(entity.out, duration) : undefined;
  const touchesIn = Object.prototype.hasOwnProperty.call(patch, 'in');
  const touchesOut = Object.prototype.hasOwnProperty.call(patch, 'out');

  if (touchesIn) start = patch.in === null || patch.in === undefined ? undefined : clampSceneTime(patch.in, duration);
  if (touchesOut) end = patch.out === null || patch.out === undefined ? undefined : clampSceneTime(patch.out, duration);

  if (start !== undefined && end !== undefined && end < start) {
    if (touchesIn && !touchesOut) end = start;
    else start = end;
  }

  return { in: start, out: end };
}

function slideTime(slide: { start: number; duration: number }, offset = 0): number {
  const max = slide.start + Math.max(0, slide.duration - 0.001);
  return Math.max(slide.start, Math.min(max, slide.start + Math.max(0, offset)));
}

/** Shift an entity's base x/y AND its x/y keyframe tracks by (dx, dy), so
 *  moves keep animated entities' choreography intact. */
function shiftEntityXY(e: Entity, dx: number, dy: number): Entity {
  return {
    ...e,
    x: e.x + dx,
    y: e.y + dy,
    animations: e.animations?.map((tr) =>
      tr.property === 'x' || tr.property === 'y'
        ? {
            ...tr,
            keyframes: tr.keyframes.map((k) =>
              typeof k.value === 'number'
                ? { ...k, value: Math.round((k.value + (tr.property === 'x' ? dx : dy)) * 1000) / 1000 }
                : k
            ),
          }
        : tr
    ),
  };
}

/** Replace an entity (top-level or "group:child") immutably. */
export function replaceEntityByPath(scene: Scene, id: string, next: Entity): Scene {
  if (!id.includes(':')) {
    return { ...scene, entities: scene.entities.map((e) => (e.id === id ? next : e)) };
  }
  const [gid, cid] = id.split(':');
  return {
    ...scene,
    entities: scene.entities.map((e) =>
      e.id === gid && e.children ? { ...e, children: e.children.map((c) => (c.id === cid ? next : c)) } : e
    ),
  };
}

function absolutePositionForPath(scene: Scene, id: string, entity: Entity): { x: number; y: number } {
  if (!id.includes(':')) return { x: entity.x, y: entity.y };
  const [groupId] = id.split(':');
  const group = scene.entities.find((item) => item.id === groupId);
  return { x: (group?.x ?? 0) + entity.x, y: (group?.y ?? 0) + entity.y };
}

/**
 * Pure retiming: map the `t` of every referenced keyframe through `map`,
 * clamped to the scene, with tracks re-sorted. Returns the new scene plus the
 * refs at their post-sort indices. Drag interactions call this against a
 * scene frozen at pointer-down, so moves are absolute and never accumulate
 * rounding or clamp drift across pointermove events.
 */
export function retimeKeyframes(
  scene: Scene,
  refs: SelectedKf[],
  map: (t: number) => number
): { scene: Scene; refs: SelectedKf[] } {
  const byEntity = new Map<string, Map<string, Set<number>>>();
  for (const r of refs) {
    let props = byEntity.get(r.entityId);
    if (!props) byEntity.set(r.entityId, (props = new Map()));
    let idxs = props.get(r.property);
    if (!idxs) props.set(r.property, (idxs = new Set()));
    idxs.add(r.index);
  }
  let next = scene;
  const outRefs: SelectedKf[] = [];
  for (const [entityId, props] of byEntity) {
    const entity = findEntityByPath(next, entityId);
    if (!entity?.animations) continue;
    const animations = entity.animations.map((tr) => {
      const idxs = props.get(tr.property);
      if (!idxs) return tr;
      const moved = new Set<Keyframe>();
      const keyframes = tr.keyframes.map((k, i) => {
        if (!idxs.has(i)) return k;
        const t = Math.round(Math.max(0, Math.min(scene.duration, map(k.t))) * 1000) / 1000;
        const nk = { ...k, t };
        moved.add(nk);
        return nk;
      });
      keyframes.sort((a, b) => a.t - b.t);
      keyframes.forEach((k, i) => {
        if (moved.has(k)) outRefs.push({ entityId, property: tr.property, index: i });
      });
      return { ...tr, keyframes };
    });
    next = replaceEntityByPath(next, entityId, { ...entity, animations });
  }
  return { scene: next, refs: outRefs };
}

/** Key clipboard: offsets are relative to the earliest copied key. */
let kfClipboard: { entityId: string; property: string; dt: number; value: number | string; ease?: Keyframe['ease'] }[] = [];

/** Style clipboard: paint/typography/motion captured from one layer. */
let styleClipboard: Partial<Entity> | null = null;
/** Entity clipboard: deep copies of whole layers. */
let entityClipboard: Entity[] | null = null;
/** What Ctrl+C grabbed last, so Ctrl+V routes to the matching paste. */
let lastCopied: 'kf' | 'ent' | null = null;

/** Properties that travel with "copy style", grouped by how they apply. */
const STYLE_KEYS: (keyof Entity)[] = [
  'fill', 'stroke', 'strokeWidth', 'fillGradient', 'glow', 'glowColor', 'opacity', 'blend',
  'dash', 'gap', 'dashOffset', 'font', 'fontSize', 'weight', 'letterSpacing', 'align',
  'cornerRadius', 'animations', 'behaviors', 'repeat',
];
const TYPOGRAPHY_KEYS = new Set<string>(['font', 'fontSize', 'weight', 'letterSpacing', 'align']);

const fallbackScene = cloneScene(TEMPLATES[0].scene);
const recoveredAutosave = recoverAutosave((key) => localStorage.getItem(key), fallbackScene);

function templateSceneWithBrand(tpl: Template): Scene {
  const brandKit = loadBrandKit();
  if (brandKit?.logo) return applyBrandKitToScene(cloneScene(tpl.scene), brandKit);
  const scene = applyLogoToScene(cloneScene(tpl.scene), getLogo());
  return brandKit ? applyBrandKitToScene(scene, brandKit) : scene;
}

export const useStore = create<MotifState>((set, get) => ({
  view: recoveredAutosave ? 'editor' : 'home',
  sideTab: 'templates',
  projectId: getCurrentProjectId(),
  savedAt: 0,
  scene: recoveredAutosave ?? fallbackScene,
  selectedId: null,
  selectedIds: [],
  selectedKfs: [], selectedCue: null,
  deckAppendTransition: 'wash',
  playing: true,
  time: 0,
  loop: true,
  loopMode: 'bounce',
  direction: 1,

  aiBusy: false,
  aiError: null,
  intakeReceipt: null,
  past: [],
  future: [],

  showTemplates: false,
  showSettings: false,
  showExport: false,
  showSafeAreaOverlay: false,
  sourceTemplateId: recoveredAutosave ? null : TEMPLATES[0].id,

  setView: (v) => set({ view: v }),
  setSideTab: (t) => set({ sideTab: t }),
  setDeckAppendTransition: (transition) => set({ deckAppendTransition: transition }),

  newProject: (width, height) => {
    setCurrentProjectId(null);
    set({
      scene: { name: 'Untitled', width, height, duration: 7, fps: 60, background: '#141210', defaultEase: DEFAULT_EASE, entities: [] },
      // a new project is a clean slate: no cross-project undo, no stale save target
      past: [],
      future: [],
      view: 'editor',
      sideTab: 'elements',
      selectedId: null,
      selectedIds: [],
      selectedKfs: [],
      selectedCue: null,
      showSafeAreaOverlay: false,
      time: 0,
      direction: 1,
      playing: false,
      projectId: null,
      sourceTemplateId: null,
      intakeReceipt: null,
    });
  },

  loadTemplate: (tpl) => {
    const scene = templateSceneWithBrand(tpl);
    get().setScene(scene, false);
    setCurrentProjectId(null);
    set({
      view: 'editor',
      sideTab: 'layers',
      selectedId: null,
      selectedIds: [],
      selectedKfs: [],
      selectedCue: null,
      showSafeAreaOverlay: false,
      past: [],
      future: [],
      time: 0,
      direction: 1,
      playing: true,
      projectId: null,
      sourceTemplateId: tpl.id,
      intakeReceipt: null,
    });
  },

  startDeck: (tpl) => {
    const scene = startPitchDeckScene(templateSceneWithBrand(tpl), tpl);
    get().setScene(scene, false);
    setCurrentProjectId(null);
    set({
      view: 'editor',
      sideTab: 'slides',
      selectedId: null,
      selectedIds: [],
      selectedKfs: [],
      selectedCue: null,
      showSafeAreaOverlay: false,
      past: [],
      future: [],
      time: 0,
      direction: 1,
      playing: true,
      projectId: null,
      sourceTemplateId: tpl.id,
      intakeReceipt: null,
    });
  },

  chainTemplate: (tpl) => {
    const { scene, deckAppendTransition } = get();
    const incoming = templateSceneWithBrand(tpl);
    const transition = scene.deck?.kind === 'pitch' ? deckAppendTransition : undefined;
    const merged = scene.deck?.kind === 'pitch' ? appendPitchDeckScene(scene, tpl, incoming, { transition }) : chainScenes(scene, incoming);
    get().setScene(merged);
    // park the playhead just before the handoff so the transition previews
    const handoff = Math.max(0, scene.duration - (transition === 'cut' ? 0.2 : 1.6));
    set({ selectedId: null, selectedIds: [], selectedKfs: [], selectedCue: null, time: handoff, direction: 1, playing: true, sourceTemplateId: tpl.id });
  },

  duplicateDeckSlide: (slideId) => {
    const { scene, deckAppendTransition } = get();
    const slide = scene.deck?.kind === 'pitch' ? scene.deck.slides.find((item) => item.id === slideId) : null;
    if (!slide) return false;
    const template = TEMPLATES.find((item) => item.id === slide.templateId);
    if (!template) return false;
    const incoming = templateSceneWithBrand(template);
    const merged = appendPitchDeckScene(scene, template, incoming, { transition: deckAppendTransition });
    get().setScene(merged);
    const handoff = Math.max(0, scene.duration - (deckAppendTransition === 'cut' ? 0.2 : 1.6));
    set({
      selectedId: null,
      selectedIds: [],
      selectedKfs: [],
      selectedCue: null,
      time: handoff,
      direction: 1,
      playing: true,
      sourceTemplateId: template.id,
    });
    return true;
  },

  moveDeckSlide: (slideId, dir) => {
    const { scene, time } = get();
    const activeBefore = activeDeckSlideAt(scene, time);
    const activeOffset = activeBefore ? time - activeBefore.start : 0;
    const next = movePitchDeckSlide(scene, slideId, dir);
    if (!next) return false;

    get().setScene(next);
    const nextSlides = next.deck?.kind === 'pitch' ? next.deck.slides : [];
    const moved = nextSlides.find((slide) => slide.id === slideId);
    const target = (activeBefore && nextSlides.find((slide) => slide.id === activeBefore.id)) ?? moved ?? nextSlides[0] ?? null;
    set({
      selectedId: null,
      selectedIds: [],
      selectedKfs: [],
      selectedCue: null,
      time: target ? slideTime(target, activeOffset) : 0,
      direction: 1,
      playing: false,
      sideTab: 'slides',
    });
    return true;
  },

  resizeDeckSlide: (slideId, duration) => {
    const { scene, time } = get();
    const activeBefore = activeDeckSlideAt(scene, time);
    const activeOffset = activeBefore ? time - activeBefore.start : 0;
    const next = resizePitchDeckSlide(scene, slideId, duration);
    if (!next) return false;

    get().setScene(next);
    const nextSlides = next.deck?.kind === 'pitch' ? next.deck.slides : [];
    const resized = nextSlides.find((slide) => slide.id === slideId);
    const target = (activeBefore && nextSlides.find((slide) => slide.id === activeBefore.id)) ?? resized ?? nextSlides[0] ?? null;
    set({
      selectedId: null,
      selectedIds: [],
      selectedKfs: [],
      selectedCue: null,
      time: target ? slideTime(target, activeOffset) : 0,
      direction: 1,
      playing: false,
      sideTab: 'slides',
    });
    return true;
  },

  deleteDeckSlide: (slideId) => {
    const { scene, time } = get();
    const slides = scene.deck?.kind === 'pitch' ? scene.deck.slides : [];
    const deletedIndex = slides.findIndex((slide) => slide.id === slideId);
    const activeBefore = activeDeckSlideAt(scene, time);
    const activeOffset = activeBefore ? time - activeBefore.start : 0;
    const next = deletePitchDeckSlide(scene, slideId);
    if (!next) return false;

    get().setScene(next);
    const nextSlides = next.deck?.kind === 'pitch' ? next.deck.slides : [];
    const keptActive = activeBefore?.id !== slideId ? nextSlides.find((slide) => slide.id === activeBefore?.id) : null;
    const fallback = nextSlides[Math.min(Math.max(deletedIndex, 0), nextSlides.length - 1)] ?? nextSlides.at(-1) ?? null;
    const target = keptActive ?? fallback;
    set({
      selectedId: null,
      selectedIds: [],
      selectedKfs: [],
      selectedCue: null,
      time: target ? slideTime(target, keptActive ? activeOffset : 0) : 0,
      direction: 1,
      playing: false,
      sideTab: 'slides',
    });
    return true;
  },

  carrySelectionToNextSlide: (idsArg) => {
    const { scene, time, selectedIds, selectedId } = get();
    const ids = (idsArg ?? (selectedIds.length ? selectedIds : selectedId ? [selectedId] : [])).filter(
      (id) => id !== BACKGROUND_ID && !id.includes(':')
    );
    if (!ids.length) return false;

    const activeBefore = activeDeckSlideAt(scene, time);
    const activeOffset = activeBefore ? time - activeBefore.start : 0;
    const result = carryEntitiesToNextSlide(scene, ids, time);
    if (!result?.carriedIds.length) return false;

    get().setScene(result.scene);
    const targetSlide =
      result.scene.deck?.kind === 'pitch'
        ? result.scene.deck.slides.find((slide) => slide.id === result.targetSlideId)
        : undefined;
    set({
      selectedId: result.carriedIds.at(-1) ?? null,
      selectedIds: result.carriedIds,
      selectedKfs: [],
      selectedCue: null,
      time: targetSlide ? slideTime(targetSlide, activeOffset) : time,
      direction: 1,
      playing: false,
      sideTab: 'layers',
    });
    return true;
  },

  carrySelectionToRemainingSlides: (idsArg) => {
    const { scene, time, selectedIds, selectedId } = get();
    const ids = (idsArg ?? (selectedIds.length ? selectedIds : selectedId ? [selectedId] : [])).filter(
      (id) => id !== BACKGROUND_ID && !id.includes(':')
    );
    if (!ids.length) return false;

    const activeBefore = activeDeckSlideAt(scene, time);
    const activeOffset = activeBefore ? time - activeBefore.start : 0;
    const result = carryEntitiesToRemainingSlides(scene, ids, time);
    if (!result?.carriedIds.length) return false;

    get().setScene(result.scene);
    const targetSlide =
      result.scene.deck?.kind === 'pitch'
        ? result.scene.deck.slides.find((slide) => slide.id === result.targetSlideId)
        : undefined;
    set({
      selectedId: result.carriedIds.at(-1) ?? null,
      selectedIds: result.carriedIds,
      selectedKfs: [],
      selectedCue: null,
      time: targetSlide ? slideTime(targetSlide, activeOffset) : time,
      direction: 1,
      playing: false,
      sideTab: 'layers',
    });
    return true;
  },

  linkSelectionAsActor: (idsArg, actorId) => {
    const { scene, selectedIds, selectedId } = get();
    const ids = (idsArg ?? (selectedIds.length ? selectedIds : selectedId ? [selectedId] : [])).filter(
      (id) => id !== BACKGROUND_ID && !id.includes(':')
    );
    const result = linkDeckActors(scene, ids, actorId);
    if (!result) return false;

    if (result.changed) get().setScene(result.scene);
    set({
      selectedId: result.linkedIds[0] ?? null,
      selectedIds: result.linkedIds,
      selectedKfs: [],
      selectedCue: null,
      playing: false,
      sideTab: 'layers',
    });
    return true;
  },

  unlinkSelectionFromActor: (idsArg) => {
    const { scene, selectedIds, selectedId } = get();
    const ids = (idsArg ?? (selectedIds.length ? selectedIds : selectedId ? [selectedId] : [])).filter(
      (id) => id !== BACKGROUND_ID && !id.includes(':')
    );
    const result = unlinkDeckActors(scene, ids);
    if (!result) return false;

    get().setScene(result.scene);
    set({
      selectedId: result.unlinkedIds[0] ?? null,
      selectedIds: result.unlinkedIds,
      selectedKfs: [],
      selectedCue: null,
      playing: false,
      sideTab: 'layers',
    });
    return true;
  },

  saveCurrentProject: () => {
    const { scene, projectId } = get();
    const meta = saveProject(projectId, scene);
    set({ projectId: meta.id, savedAt: Date.now() });
  },

  openProject: (id) => {
    const scene = loadProject(id);
    if (!scene) return;
    get().setScene(scene, false);
    setCurrentProjectId(id);
    set({
      view: 'editor',
      sideTab: 'layers',
      selectedId: null,
      selectedIds: [],
      selectedKfs: [],
      selectedCue: null,
      showSafeAreaOverlay: false,
      past: [],
      future: [],
      time: 0,
      direction: 1,
      playing: true,
      projectId: id,
      sourceTemplateId: null,
      intakeReceipt: null,
    });
  },

  openImportedScene: (scene, receipt = null) => {
    pendingSnapshot = null;
    setCurrentProjectId(null);
    set({
      scene,
      past: [],
      future: [],
      view: 'editor',
      sideTab: receipt?.doctor.status === 'blocked' ? 'doctor' : 'layers',
      selectedId: null,
      selectedIds: [],
      selectedKfs: [],
      selectedCue: null,
      showSafeAreaOverlay: false,
      time: 0,
      direction: 1,
      playing: true,
      projectId: null,
      sourceTemplateId: null,
      intakeReceipt: receipt,
    });
  },

  setIntakeReceipt: (receipt) => set({ intakeReceipt: receipt }),

  applyLogo: (src) => {
    setLogo(src);
    saveBrandLogo(src);
    get().setScene(applyLogoToScene(get().scene, src));
  },

  applyBrandKit: (profile) => {
    get().setScene(applyBrandKitToScene(get().scene, profile));
  },

  setScene: (s, recordHistory = true) => {
    const { scene, past } = get();
    set({
      scene: s,
      past: recordHistory ? [...past.slice(-MAX_HISTORY), JSON.stringify(scene)] : past,
      future: recordHistory ? [] : get().future,
      time: Math.min(get().time, s.duration),
      selectedKfs: [], selectedCue: null,
    });
  },

  setSceneLive: (s) => {
    if (pendingSnapshot === null) pendingSnapshot = JSON.stringify(get().scene);
    set({ scene: s });
  },

  commit: () => {
    if (pendingSnapshot !== null) {
      const snap = pendingSnapshot;
      pendingSnapshot = null;
      set({ past: [...get().past.slice(-MAX_HISTORY), snap], future: [] });
    }
  },

  updateEntity: (id, patch, recordHistory = true) => {
    const { scene } = get();
    // ids of the form "group:child" address an entity inside a group
    const [gid, cid] = id.includes(':') ? id.split(':') : [null, null];
    const next: Scene = {
      ...scene,
      entities: scene.entities.map((e) => {
        if (gid && cid) {
          if (e.id !== gid || !e.children) return e;
          return { ...e, children: e.children.map((c) => (c.id === cid ? { ...c, ...patch } : c)) };
        }
        return e.id === id ? { ...e, ...patch } : e;
      }),
    };
    if (recordHistory) get().setScene(next);
    else get().setSceneLive(next);
  },

  setEntityClipRange: (id, patch, recordHistory = true) => {
    const { scene } = get();
    const entity = findEntityByPath(scene, id);
    if (!entity) return;
    get().updateEntity(id, entityClipPatch(entity, patch, scene.duration), recordHistory);
  },

  trimEntityToPlayhead: (id, edge) => {
    const { time } = get();
    get().setEntityClipRange(id, { [edge]: time });
  },

  removeEntity: (id) => get().removeEntities([id]),

  removeEntities: (ids) => {
    const { scene, selectedId, selectedIds } = get();
    const top = new Set(ids.filter((i) => !i.includes(':') && i !== BACKGROUND_ID));
    const byGroup = new Map<string, Set<string>>();
    for (const i of ids) {
      if (!i.includes(':')) continue;
      const [gid, cid] = i.split(':');
      if (!byGroup.has(gid)) byGroup.set(gid, new Set());
      byGroup.get(gid)!.add(cid);
    }
    if (!top.size && !byGroup.size) return;
    const gone = new Set(ids);
    const entities = scene.entities
      .filter((e) => !top.has(e.id))
      .flatMap((e) => {
        const drop = byGroup.get(e.id);
        if (!drop || !e.children) return [e];
        const children = e.children.filter((c) => !drop.has(c.id));
        // deleting the last child dissolves the now-empty group
        if (!children.length) gone.add(e.id);
        return children.length ? [{ ...e, children }] : [];
      });
    get().setScene({ ...scene, entities });
    set({
      selectedId: selectedId && !gone.has(selectedId) ? selectedId : null,
      selectedIds: selectedIds.filter((s) => !gone.has(s)),
    });
  },

  duplicateEntity: (id) => get().duplicateSelection([id]),

  duplicateSelection: (idsArg) => {
    const { scene, selectedIds, selectedId, time } = get();
    const ids = (idsArg ?? (selectedIds.length ? selectedIds : selectedId ? [selectedId] : [])).filter(
      (i) => i !== BACKGROUND_ID
    );
    if (!ids.length) return;
    const activeSlideId = scene.deck?.kind === 'pitch' ? activeDeckSlideAt(scene, time)?.id : null;
    const uniq = (base: string, taken: Set<string>) => {
      let next = `${base}-copy`;
      let n = 2;
      while (taken.has(next)) next = `${base}-copy${n++}`;
      return next;
    };
    const entities = [...scene.entities];
    const newSel: string[] = [];
    for (const id of ids) {
      if (id.includes(':')) {
        const [gid, cid] = id.split(':');
        const gi = entities.findIndex((e) => e.id === gid);
        const g = entities[gi];
        const ci = g?.children?.findIndex((c) => c.id === cid) ?? -1;
        if (!g?.children || ci < 0) continue;
        const src = g.children[ci];
        const copy = JSON.parse(JSON.stringify(src)) as Entity;
        copy.id = uniq(src.id, new Set(g.children.map((c) => c.id)));
        copy.name = `${src.name || src.id} copy`;
        copy.x += 40;
        copy.y += 40;
        const ownedCopy = activeSlideId ? assignDeckSlide(copy, activeSlideId) : copy;
        const children = [...g.children];
        children.splice(ci + 1, 0, ownedCopy);
        entities[gi] = { ...g, children };
        newSel.push(`${gid}:${ownedCopy.id}`);
      } else {
        const idx = entities.findIndex((e) => e.id === id);
        if (idx < 0) continue;
        const src = entities[idx];
        const copy = JSON.parse(JSON.stringify(src)) as Entity;
        copy.id = uniq(src.id, new Set(entities.map((e) => e.id)));
        copy.name = `${src.name || src.id} copy`;
        copy.x += 40;
        copy.y += 40;
        const ownedCopy = activeSlideId ? assignDeckSlide(copy, activeSlideId) : copy;
        entities.splice(idx + 1, 0, ownedCopy);
        newSel.push(ownedCopy.id);
      }
    }
    if (!newSel.length) return;
    get().setScene({ ...scene, entities });
    set({ selectedId: newSel[newSel.length - 1], selectedIds: newSel });
  },

  moveEntity: (id, dir) => {
    const { scene } = get();
    const idx = scene.entities.findIndex((e) => e.id === id);
    const to = idx + dir;
    if (idx < 0 || to < 0 || to >= scene.entities.length) return;
    const entities = [...scene.entities];
    const [e] = entities.splice(idx, 1);
    entities.splice(to, 0, e);
    get().setScene({ ...scene, entities });
  },

  select: (id) => set({ selectedId: id, selectedIds: id ? [id] : [], selectedKfs: [], selectedCue: null }),

  setPalette: (colors) => {
    const { scene } = get();
    get().setScene({ ...scene, palette: colors.length ? colors : undefined });
  },

  setDefaultEase: (ease) => {
    get().setScene({ ...get().scene, defaultEase: ease });
  },

  applyEaseToTrack: (entityId, property, ease) => {
    const { scene, selectedKfs } = get();
    const entity = findEntityByPath(scene, entityId);
    const animations = entity?.animations;
    const ti = (animations ?? []).findIndex((tr) => tr.property === property);
    if (!entity || !animations || ti < 0) return;
    const nextTrack = applyEaseToTrackData(animations[ti], ease ?? scene.defaultEase ?? DEFAULT_EASE);
    const next = replaceEntityByPath(scene, entityId, {
      ...entity,
      animations: animations.map((tr, i) => (i === ti ? nextTrack : tr)),
    });
    get().setScene(next);
    set({ selectedKfs, selectedCue: null });
  },

  replaceColor: (from, to) => {
    if (!/^#[0-9a-fA-F]{3,8}$/.test(from) || !/^#[0-9a-fA-F]{3,8}$/.test(to) || from.toLowerCase() === to.toLowerCase()) return;
    const { scene } = get();
    // colors live in many nested places (fills, strokes, gradients, aurora
    // palettes, keyframe values) — swap the quoted hex token everywhere at once
    const json = JSON.stringify(scene);
    const swapped = json.replace(new RegExp('"' + from + '"', 'gi'), '"' + to + '"');
    if (swapped === json) return;
    const next = JSON.parse(swapped) as Scene;
    next.palette = (next.palette ?? []).map((c) => (c.toLowerCase() === from.toLowerCase() ? to : c));
    get().setScene(next);
  },

  alignSelection: (axis) => {
    const { scene, selectedIds, selectedId } = get();
    const ids = selectedIds.filter((id) => !id.includes(':') && id !== BACKGROUND_ID);
    if (ids.length < 2) return;
    // the primary (last clicked) is the anchor everything else lines up with
    const anchorId = selectedId && ids.includes(selectedId) ? selectedId : ids[ids.length - 1];
    const anchor = scene.entities.find((e) => e.id === anchorId);
    if (!anchor) return;
    const horizontal = axis === 'x' || axis === 'left' || axis === 'right';
    // measure the requested feature (center or bounds edge) on the BASE layout
    const featureOf = (e: Entity): number => {
      const b = boundsOf(e as unknown as Parameters<typeof boundsOf>[0]);
      const s = typeof e.scale === 'number' && e.scale !== 0 ? Math.abs(e.scale) : 1;
      switch (axis) {
        case 'x': return e.x + b.ox * s;
        case 'left': return e.x + (b.ox - b.w / 2) * s;
        case 'right': return e.x + (b.ox + b.w / 2) * s;
        case 'y': return e.y + b.oy * s;
        case 'top': return e.y + (b.oy - b.h / 2) * s;
        default: return e.y + (b.oy + b.h / 2) * s; // bottom
      }
    };
    const target = featureOf(anchor);
    const entities = scene.entities.map((e) => {
      if (!ids.includes(e.id) || e.id === anchor.id) return e;
      const d = target - featureOf(e);
      if (!d) return e;
      return shiftEntityXY(e, horizontal ? d : 0, horizontal ? 0 : d);
    });
    get().setScene({ ...scene, entities });
  },

  fitSelectionToSafeArea: () => {
    const { scene, selectedId, selectedIds } = get();
    const id = selectedId && selectedId !== BACKGROUND_ID ? selectedId : selectedIds.find((item) => item !== BACKGROUND_ID);
    if (!id) return false;
    const entity = findEntityByPath(scene, id);
    if (!entity || (entity.type !== 'text' && entity.type !== 'dottext')) return false;
    const pos = absolutePositionForPath(scene, id, entity);
    const rect = textEntityRect(entity, pos.x, pos.y);
    if (!rect) return false;

    const { dx, dy } = shiftRectIntoSafeArea(rect, scene, 'title');
    set({ showSafeAreaOverlay: true });
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return false;

    const nextEntity = shiftEntityXY(entity, Math.round(dx * 1000) / 1000, Math.round(dy * 1000) / 1000);
    get().setScene(replaceEntityByPath(scene, id, nextEntity));
    set({
      selectedId: id,
      selectedIds: selectedIds.length ? selectedIds : [id],
      selectedKfs: [],
      selectedCue: null,
      showSafeAreaOverlay: true,
    });
    return true;
  },

  applySceneRepair: (item) => {
    const { scene, intakeReceipt } = get();
    const result = applySceneRepairToScene(scene, item);
    if (!result.changed) return result;

    get().setScene(result.scene);
    const selectedRepairIds =
      item.kind === 'actor.unlinked-repeat.link' && item.targetEntityId ? [item.entityId, item.targetEntityId] : [item.entityId];
    set({
      selectedId: item.entityId,
      selectedIds: selectedRepairIds,
      selectedKfs: [],
      selectedCue: null,
      sideTab: 'doctor',
      playing: false,
      time: typeof item.time === 'number' ? Math.max(0, Math.min(result.scene.duration, item.time)) : get().time,
      showSafeAreaOverlay: item.kind === 'safe-area.text.fit' ? true : get().showSafeAreaOverlay,
      intakeReceipt: intakeReceipt ? refreshIntakeReceipt(intakeReceipt, result.scene) : null,
    });
    return result;
  },

  distributeSelection: (axis) => {
    const { scene, selectedIds } = get();
    const ids = selectedIds.filter((id) => !id.includes(':') && id !== BACKGROUND_ID);
    const members = scene.entities.filter((e) => ids.includes(e.id));
    if (members.length < 3) return;
    const sorted = [...members].sort((a, b) => (axis === 'x' ? a.x - b.x : a.y - b.y));
    const first = axis === 'x' ? sorted[0].x : sorted[0].y;
    const last = axis === 'x' ? sorted[sorted.length - 1].x : sorted[sorted.length - 1].y;
    const gap = (last - first) / (sorted.length - 1);
    const targets = new Map(sorted.map((e, i) => [e.id, Math.round(first + gap * i)]));
    const entities = scene.entities.map((e) => {
      const t = targets.get(e.id);
      if (t === undefined) return e;
      const dx = axis === 'x' ? t - e.x : 0;
      const dy = axis === 'y' ? t - e.y : 0;
      return dx || dy ? shiftEntityXY(e, dx, dy) : e;
    });
    get().setScene({ ...scene, entities });
  },

  selectMany: (ids) =>
    set({
      selectedIds: ids,
      selectedId: ids.length ? ids[ids.length - 1] : null,
      selectedKfs: [],
      selectedCue: null,
    }),

  toggleSelect: (id) => {
    if (id === BACKGROUND_ID) return get().select(id);
    const cur = get().selectedIds.filter((s) => s !== BACKGROUND_ID);
    const without = cur.filter((s) => s !== id);
    const next = without.length === cur.length ? [...cur, id] : without;
    set({
      selectedIds: next,
      selectedId: next.length ? next[next.length - 1] : null,
      selectedKfs: [],
      selectedCue: null,
    });
  },

  groupSelection: () => {
    const { scene, selectedIds } = get();
    const ids = selectedIds.filter((id) => !id.includes(':') && id !== BACKGROUND_ID);
    const members = scene.entities.filter((e) => ids.includes(e.id));
    // one nesting level: the editor addresses children as "group:child"
    if (members.length < 2 || members.some((e) => e.type === 'group')) return;
    const cx = Math.round(members.reduce((s, e) => s + e.x, 0) / members.length);
    const cy = Math.round(members.reduce((s, e) => s + e.y, 0) / members.length);
    let n = 1;
    while (scene.entities.some((e) => e.id === `group-${n}`)) n++;
    const children = members.map((e) => shiftEntityXY(JSON.parse(JSON.stringify(e)) as Entity, -cx, -cy));
    const firstIdx = scene.entities.findIndex((e) => ids.includes(e.id));
    const rest = scene.entities.filter((e) => !ids.includes(e.id));
    const group = { id: `group-${n}`, name: `Group ${n}`, type: 'group', x: cx, y: cy, children } as Entity;
    const entities = [...rest];
    entities.splice(Math.min(firstIdx, rest.length), 0, group);
    get().setScene({ ...scene, entities });
    set({ selectedId: group.id, selectedIds: [group.id] });
  },

  ungroupSelection: () => {
    const { scene, selectedId } = get();
    if (!selectedId || selectedId.includes(':')) return;
    const g = scene.entities.find((e) => e.id === selectedId);
    if (!g || g.type !== 'group' || !g.children?.length) return;
    const gRot = typeof g.rotation === 'number' ? g.rotation : 0;
    const sc = typeof g.scale === 'number' ? g.scale : 1;
    const rad = gRot * (Math.PI / 180);
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const used = new Set(scene.entities.map((e) => e.id));
    const out = g.children.map((c0) => {
      const c = JSON.parse(JSON.stringify(c0)) as Entity;
      const bx = c.x;
      const by = c.y;
      c.x = Math.round(g.x + (bx * cos - by * sin) * sc);
      c.y = Math.round(g.y + (bx * sin + by * cos) * sc);
      if (gRot !== 0) c.rotation = (typeof c.rotation === 'number' ? c.rotation : 0) + gRot;
      if (sc !== 1) c.scale = Math.round((typeof c.scale === 'number' ? c.scale : 1) * sc * 1000) / 1000;
      // bake x/y tracks: exact when the group isn't rotated; under rotation the
      // axes mix, so each keyframe transforms against the other axis's base
      c.animations = c.animations?.map((tr) => {
        if (tr.property !== 'x' && tr.property !== 'y') return tr;
        return {
          ...tr,
          keyframes: tr.keyframes.map((k) => {
            if (typeof k.value !== 'number') return k;
            const vx = tr.property === 'x' ? k.value : bx;
            const vy = tr.property === 'y' ? k.value : by;
            const nv = tr.property === 'x' ? g.x + (vx * cos - vy * sin) * sc : g.y + (vx * sin + vy * cos) * sc;
            return { ...k, value: Math.round(nv * 1000) / 1000 };
          }),
        };
      });
      while (used.has(c.id)) c.id = `${c.id}-u`;
      used.add(c.id);
      return c;
    });
    const idx = scene.entities.findIndex((e) => e.id === g.id);
    const entities = [...scene.entities];
    entities.splice(idx, 1, ...out);
    get().setScene({ ...scene, entities });
    set({ selectedId: out[0]?.id ?? null, selectedIds: out.map((e) => e.id) });
  },
  selectKf: (kf) => set({ selectedKfs: kf ? [kf] : [], selectedCue: null }),
  selectKfs: (kfs) => set({ selectedKfs: kfs, selectedCue: kfs.length ? null : get().selectedCue }),
  toggleKf: (kf) => {
    const cur = get().selectedKfs;
    const without = cur.filter((r) => !sameKf(r, kf));
    set({ selectedKfs: without.length === cur.length ? [...cur, kf] : without, selectedCue: null });
  },
  selectCue: (cue) => set({ selectedCue: cue, selectedKfs: cue ? [] : get().selectedKfs }),

  updateKeyframe: (entityId, property, index, patch, recordHistory = true) => {
    const { scene } = get();
    const p = { ...patch };
    if (p.t !== undefined) p.t = Math.max(0, Math.min(scene.duration, p.t));
    const entity = findEntityByPath(scene, entityId);
    const ti = (entity?.animations ?? []).findIndex((tr) => tr.property === property);
    if (!entity?.animations || ti < 0) return index;
    const track = entity.animations[ti];
    if (index < 0 || index >= track.keyframes.length) return index;
    const moved: Keyframe = { ...track.keyframes[index], ...p };
    const keyframes = track.keyframes.map((k, i) => (i === index ? moved : k));
    let newIndex = index;
    if (p.t !== undefined) {
      keyframes.sort((a, b) => a.t - b.t);
      newIndex = keyframes.indexOf(moved); // identity survives the sort
    }
    const next = replaceEntityByPath(scene, entityId, {
      ...entity,
      animations: entity.animations.map((tr, i) => (i === ti ? { ...tr, keyframes } : tr)),
    });
    const sel = get().selectedKfs;
    if (recordHistory) get().setScene(next); // setScene clears the selection — restored below
    else get().setSceneLive(next);
    const target: SelectedKf = { entityId, property, index };
    if (sel.some((r) => sameKf(r, target))) {
      set({
        selectedKfs: sel.map((r) => (sameKf(r, target) ? { entityId, property, index: newIndex } : r)),
      });
    }
    return newIndex;
  },

  applyPreset: (entityId, presetId) => {
    const { scene, time } = get();
    const preset = PRESETS.find((p) => p.id === presetId);
    const entity = findEntityByPath(scene, entityId);
    if (!preset || !entity) return;

    // entrances start at the playhead (clamped so the gesture fits); exits too
    const start = Math.max(0, Math.min(scene.duration - 0.6, Math.round(time * 20) / 20));
    const built = preset.build(entity, start, scene.duration);

    const next: Entity = { ...entity, ...(built.base ?? {}) };
    if (built.tracks) {
      const kept = (entity.animations ?? []).filter((tr) => !preset.owns.includes(tr.property));
      next.animations = [...kept, ...built.tracks];
    }
    if (built.behaviors) {
      const newKinds = new Set(built.behaviors.map((b) => b.kind));
      const kept = (entity.behaviors ?? []).filter((b) => !newKinds.has(b.kind));
      next.behaviors = [...kept, ...built.behaviors];
    }

    get().setScene(replaceEntityByPath(scene, entityId, next));
    // preview the gesture immediately
    set({ time: Math.max(0, start - 0.15), direction: 1, playing: true });
  },

  applyPresetToSelection: (presetId, stagger) => {
    const { selectedIds, selectedId, time, past } = get();
    const ids = (selectedIds.length ? selectedIds : selectedId ? [selectedId] : []).filter((i) => i !== BACKGROUND_ID);
    if (!ids.length) return;
    const preSnapshot = JSON.stringify(get().scene);
    const prevPast = past;
    const base = time;
    ids.forEach((id, i) => {
      set({ time: Math.min(get().scene.duration, base + Math.max(0, stagger) * i) });
      get().applyPreset(id, presetId);
    });
    // collapse the per-layer history entries into a single undo step
    set({ past: [...prevPast.slice(-MAX_HISTORY), preSnapshot], future: [] });
    // preview from just before the first layer's gesture
    set({ time: Math.max(0, base - 0.15), direction: 1, playing: true });
  },

  clearAnimation: (entityId) => {
    const { scene } = get();
    const entity = findEntityByPath(scene, entityId);
    if (!entity) return;
    const next = { ...entity };
    delete next.animations;
    delete next.behaviors;
    get().setScene(replaceEntityByPath(scene, entityId, next));
  },

  addKeyframe: (entityId, property, explicit) => {
    const { scene, time } = get();
    const entity = findEntityByPath(scene, entityId);
    if (!entity) return;
    const t = Math.round(Math.max(0, Math.min(scene.duration, time)) * 1000) / 1000;
    // explicit value (auto-key from the inspector) wins; otherwise capture
    // what's on screen right now: base props -> tracks -> behaviors
    const resolved = resolveEntity(entity, t) as Record<string, unknown>;
    const rv = resolved[property];
    const base = (entity as unknown as Record<string, unknown>)[property];
    const value: number | string =
      explicit !== undefined
        ? explicit
        : typeof rv === 'number'
          ? Math.round(rv * 1000) / 1000
          : typeof base === 'number' || typeof base === 'string'
            ? (base as number | string)
            : PROP_DEFAULTS[property] ?? 0;

    let newIndex: number;
    const animations: Track[] = (entity.animations ?? []).map((tr) => ({ ...tr, keyframes: [...tr.keyframes] }));
    let track = animations.find((tr) => tr.property === property);
    if (!track) {
      track = { property, keyframes: [] };
      animations.push(track);
    }
    const existing = track.keyframes.findIndex((k) => Math.abs(k.t - t) < 1e-6);
    if (existing >= 0) {
      // re-keying the same instant just retimes the value
      track.keyframes[existing] = { ...track.keyframes[existing], value };
      newIndex = existing;
    } else {
      let at = track.keyframes.findIndex((k) => k.t > t);
      if (at < 0) at = track.keyframes.length;
      track.keyframes.splice(at, 0, { t, value, ease: scene.defaultEase ?? DEFAULT_EASE });
      newIndex = at;
    }
    get().setScene(replaceEntityByPath(scene, entityId, { ...entity, animations }));
    set({ selectedKfs: [{ entityId, property, index: newIndex }], selectedCue: null });
  },

  deleteKeyframe: (entityId, property, index) => {
    get().deleteKeyframes([{ entityId, property, index }]);
  },

  deleteKeyframes: (refs) => {
    if (!refs.length) return;
    const { scene } = get();
    const byEntity = new Map<string, Map<string, Set<number>>>();
    for (const r of refs) {
      let props = byEntity.get(r.entityId);
      if (!props) byEntity.set(r.entityId, (props = new Map()));
      let idxs = props.get(r.property);
      if (!idxs) props.set(r.property, (idxs = new Set()));
      idxs.add(r.index);
    }
    let next = scene;
    let found = false;
    for (const [entityId, props] of byEntity) {
      const entity = findEntityByPath(next, entityId);
      if (!entity?.animations) continue;
      const animations = entity.animations
        .map((tr) => {
          const idxs = props.get(tr.property);
          if (!idxs) return tr;
          found = true;
          return { ...tr, keyframes: tr.keyframes.filter((_, i) => !idxs.has(i)) };
        })
        .filter((tr) => tr.keyframes.length > 0);
      next = replaceEntityByPath(next, entityId, {
        ...entity,
        animations: animations.length ? animations : undefined,
      });
    }
    if (!found) return;
    get().setScene(next);
    set({ selectedKfs: [], selectedCue: null });
  },

  nudgeKeyframes: (dt) => {
    const { scene, selectedKfs } = get();
    if (!selectedKfs.length) return;
    const r = retimeKeyframes(scene, selectedKfs, (t) => t + dt);
    get().setScene(r.scene);
    set({ selectedKfs: r.refs });
  },

  copyKeyframes: () => {
    const { scene, selectedKfs } = get();
    const items: typeof kfClipboard = [];
    let minT = Infinity;
    for (const r of selectedKfs) {
      const kf = findEntityByPath(scene, r.entityId)?.animations?.find((tr) => tr.property === r.property)
        ?.keyframes[r.index];
      if (!kf) continue;
      items.push({ entityId: r.entityId, property: r.property, dt: kf.t, value: kf.value, ease: kf.ease });
      minT = Math.min(minT, kf.t);
    }
    for (const it of items) it.dt -= minT;
    if (items.length) {
      kfClipboard = items;
      lastCopied = 'kf';
    }
    return items.length;
  },

  copyStyle: () => {
    const { scene, selectedId } = get();
    const e = selectedId ? findEntityByPath(scene, selectedId) : undefined;
    if (!e) return false;
    const grabbed: Partial<Entity> = {};
    for (const k of STYLE_KEYS) {
      const v = e[k];
      if (v !== undefined) (grabbed as Record<string, unknown>)[k] = JSON.parse(JSON.stringify(v));
    }
    styleClipboard = grabbed;
    return true;
  },

  pasteStyle: () => {
    const { scene, selectedIds, selectedId } = get();
    if (!styleClipboard) return;
    const ids = (selectedIds.length ? selectedIds : selectedId ? [selectedId] : []).filter((i) => i !== BACKGROUND_ID);
    if (!ids.length) return;
    let next = scene;
    for (const id of ids) {
      const target = findEntityByPath(next, id);
      if (!target) continue;
      const patch: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(styleClipboard)) {
        // typography only lands on type, corner radius only on panels
        if (TYPOGRAPHY_KEYS.has(k) && target.type !== 'text' && target.type !== 'dottext') continue;
        if (k === 'cornerRadius' && target.type !== 'rect' && target.type !== 'glass') continue;
        patch[k] = JSON.parse(JSON.stringify(v));
      }
      next = replaceEntityByPath(next, id, { ...target, ...patch } as Entity);
    }
    get().setScene(next);
  },

  copyEntities: () => {
    const { scene, selectedIds, selectedId } = get();
    const ids = (selectedIds.length ? selectedIds : selectedId ? [selectedId] : []).filter((i) => i !== BACKGROUND_ID);
    const list = ids
      .map((id) => findEntityByPath(scene, id))
      .filter((e): e is Entity => !!e)
      .map((e) => JSON.parse(JSON.stringify(e)) as Entity);
    if (list.length) {
      entityClipboard = list;
      lastCopied = 'ent';
    }
    return list.length;
  },

  pasteEntities: () => {
    const { scene, time } = get();
    if (!entityClipboard?.length) return;
    const taken = new Set(scene.entities.flatMap((e) => [e.id, ...(e.children ?? []).map((c) => c.id)]));
    const activeSlideId = scene.deck?.kind === 'pitch' ? activeDeckSlideAt(scene, time)?.id : null;
    const uniq = (base: string) => {
      let id = base;
      let n = 2;
      while (taken.has(id)) id = `${base}-${n++}`;
      taken.add(id);
      return id;
    };
    const copies = entityClipboard.map((src) => {
      const c = JSON.parse(JSON.stringify(src)) as Entity;
      c.id = uniq(c.id);
      c.x += 40;
      c.y += 40;
      return activeSlideId ? assignDeckSlide(c, activeSlideId) : c;
    });
    get().setScene({ ...scene, entities: [...scene.entities, ...copies] });
    set({ selectedIds: copies.map((c) => c.id), selectedId: copies[copies.length - 1].id });
  },

  pasteClipboard: () => {
    if (lastCopied === 'ent') get().pasteEntities();
    else get().pasteKeyframes();
  },

  pasteKeyframes: () => {
    const { scene, time } = get();
    if (!kfClipboard.length) return;
    const start = Math.max(0, Math.min(scene.duration, time));
    // group by entity+property so each track is rebuilt once
    const byTrack = new Map<string, typeof kfClipboard>();
    for (const it of kfClipboard) {
      const key = JSON.stringify([it.entityId, it.property]);
      byTrack.set(key, [...(byTrack.get(key) ?? []), it]);
    }
    let next = scene;
    const pasted: SelectedKf[] = [];
    for (const [key, items] of byTrack) {
      const [entityId, property] = JSON.parse(key) as [string, string];
      const entity = findEntityByPath(next, entityId);
      if (!entity) continue; // the copied entity is gone — skip its keys
      const animations: Track[] = (entity.animations ?? []).map((tr) => ({ ...tr, keyframes: [...tr.keyframes] }));
      let track = animations.find((tr) => tr.property === property);
      if (!track) {
        track = { property, keyframes: [] };
        animations.push(track);
      }
      const added: Keyframe[] = [];
      for (const it of items) {
        const t = Math.round(Math.max(0, Math.min(scene.duration, start + it.dt)) * 1000) / 1000;
        const kf: Keyframe = { t, value: it.value, ease: it.ease };
        const existing = track.keyframes.findIndex((k) => Math.abs(k.t - t) < 1e-6);
        if (existing >= 0) track.keyframes[existing] = kf;
        else track.keyframes.push(kf);
        added.push(kf);
      }
      track.keyframes.sort((a, b) => a.t - b.t);
      track.keyframes.forEach((k, i) => {
        if (added.includes(k)) pasted.push({ entityId, property, index: i });
      });
      next = replaceEntityByPath(next, entityId, { ...entity, animations });
    }
    if (!pasted.length) return;
    get().setScene(next);
    set({ selectedKfs: pasted, selectedCue: null });
  },

  selectAllKfsOf: (entityId) => {
    const { scene } = get();
    const refs: SelectedKf[] = [];
    const collect = (id: string, e: Entity | undefined) => {
      for (const tr of e?.animations ?? []) {
        tr.keyframes.forEach((_, i) => refs.push({ entityId: id, property: tr.property, index: i }));
      }
    };
    const entity = findEntityByPath(scene, entityId);
    collect(entityId, entity);
    if (entity?.type === 'group') {
      for (const c of entity.children ?? []) collect(`${entityId}:${c.id}`, c);
    }
    set({ selectedKfs: refs, selectedCue: null });
  },

  updateSoundCue: (entityId, index, patch, recordHistory = true) => {
    const { scene } = get();
    const entity = findEntityByPath(scene, entityId);
    if (!entity?.sounds || index < 0 || index >= entity.sounds.length) return;
    const sounds = entity.sounds.map((c, i) => (i === index ? { ...c, ...patch } : c));
    const next = replaceEntityByPath(scene, entityId, { ...entity, sounds });
    if (recordHistory) get().setScene(next); // clears selection — restored below
    else get().setSceneLive(next);
    set({ selectedCue: { entityId, index }, selectedKfs: [] });
  },

  addSoundCue: (entityId) => {
    const { scene, time } = get();
    const entity = findEntityByPath(scene, entityId);
    if (!entity) return;
    // an explicit `sounds` array silences auto derivation for this entity, so
    // adding the first cue bakes the derived ones in — nothing audible is lost
    const base: SoundCue[] =
      entity.sounds ??
      (scene.audio?.auto !== false
        ? deriveEntityCues(entity, scene).map((c) => ({
            effect: c.effect,
            t: Math.round(c.t * 1000) / 1000,
            volume: Math.round(c.volume * 100) / 100,
            pitch: Math.round(c.pitch * 100) / 100,
            duration: Math.round(c.duration * 100) / 100,
          }))
        : []);
    const t = Math.round(Math.max(0, Math.min(scene.duration, time)) * 1000) / 1000;
    const sounds = [...base, { effect: 'pop' as const, t }];
    get().setScene(replaceEntityByPath(scene, entityId, { ...entity, sounds }));
    set({ selectedCue: { entityId, index: sounds.length - 1 }, selectedKfs: [] });
  },

  deleteSoundCue: (entityId, index) => {
    const { scene } = get();
    const entity = findEntityByPath(scene, entityId);
    if (!entity?.sounds || index < 0 || index >= entity.sounds.length) return;
    // an empty array means "explicitly silent" — that's what deleting the last cue should do
    const sounds = entity.sounds.filter((_, i) => i !== index);
    get().setScene(replaceEntityByPath(scene, entityId, { ...entity, sounds }));
    set({ selectedCue: null });
  },

  bakeEntitySound: (entityId) => {
    const { scene } = get();
    const entity = findEntityByPath(scene, entityId);
    if (!entity || entity.sounds) return;
    const sounds: SoundCue[] = deriveEntityCues(entity, scene).map((c) => ({
      effect: c.effect,
      t: Math.round(c.t * 1000) / 1000,
      volume: Math.round(c.volume * 100) / 100,
      pitch: Math.round(c.pitch * 100) / 100,
      duration: Math.round(c.duration * 100) / 100,
    }));
    get().setScene(replaceEntityByPath(scene, entityId, { ...entity, sounds }));
  },

  setPlaying: (p) => set({ playing: p }),
  // a NaN here would freeze the transport and poison the render loop — refuse it
  setTime: (t) => set({ time: Number.isFinite(t) ? t : 0 }),
  setLoop: (l) => set({ loop: l }),
  setLoopMode: (m) => set({ loopMode: m }),
  setDirection: (d) => set({ direction: d }),

  undo: () => {
    const { past, scene, future, selectedId, selectedIds } = get();
    if (!past.length) return;
    const restored = JSON.parse(past[past.length - 1]) as Scene;
    set({
      scene: restored,
      past: past.slice(0, -1),
      future: [JSON.stringify(scene), ...future].slice(0, MAX_HISTORY),
      // keep the selection when the entity survives the undo
      selectedId: selectedId && (selectedId === BACKGROUND_ID || findEntityByPath(restored, selectedId)) ? selectedId : null,
      selectedIds: selectedIds.filter((s) => s === BACKGROUND_ID || findEntityByPath(restored, s)),
      selectedKfs: [], selectedCue: null,
    });
  },

  redo: () => {
    const { future, scene, past, selectedId, selectedIds } = get();
    if (!future.length) return;
    const restored = JSON.parse(future[0]) as Scene;
    set({
      scene: restored,
      future: future.slice(1),
      past: [...past, JSON.stringify(scene)].slice(-MAX_HISTORY),
      selectedId: selectedId && (selectedId === BACKGROUND_ID || findEntityByPath(restored, selectedId)) ? selectedId : null,
      selectedIds: selectedIds.filter((s) => s === BACKGROUND_ID || findEntityByPath(restored, s)),
      selectedKfs: [], selectedCue: null,
    });
  },

  setAiBusy: (b) => set({ aiBusy: b }),
  setAiError: (e) => set({ aiError: e }),
  setShowTemplates: (b) => set({ showTemplates: b }),
  setShowSettings: (b) => set({ showSettings: b }),
  setShowExport: (b) => set({ showExport: b }),
  setShowSafeAreaOverlay: (b) => set({ showSafeAreaOverlay: b }),
  toggleSafeAreaOverlay: () => set({ showSafeAreaOverlay: !get().showSafeAreaOverlay }),
}));

// In dev, a hot-update of this module would leave the Stage's render loop
// bound to the old store instance — edits would silently stop appearing on
// canvas. Force a full reload instead; state survives via the autosave.
if (import.meta.hot) {
  import.meta.hot.accept(() => {
    window.location.reload();
  });
}

// debounced autosave so a refresh never loses work
let saveTimer: ReturnType<typeof setTimeout> | undefined;
useStore.subscribe((state, prev) => {
  if (state.scene !== prev.scene) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(state.scene));
      } catch {
        /* storage full or unavailable — skip */
      }
    }, 400);
  }
});
