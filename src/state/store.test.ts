import { describe, expect, it, vi } from 'vitest';
import { doctorScene } from '../engine/sceneDoctor';
import { buildSceneRepairQueue } from '../engine/sceneRepairs';
import type { Scene } from '../engine/types';
import type { Template } from '../templates';
import type { IntakeDoctorReceipt } from '../export/importReceipt';

type MockStorage = Storage & { dump: () => Record<string, string> };

function mockStorage(initial: Record<string, string> = {}): MockStorage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    key: (index: number) => Array.from(data.keys())[index] ?? null,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, String(value));
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
    clear: () => {
      data.clear();
    },
    dump: () => Object.fromEntries(data),
  };
}

async function freshStore(storage = mockStorage()) {
  vi.resetModules();
  vi.stubGlobal('localStorage', storage);
  const store = await import('./store');
  return { ...store, storage };
}

const oldScene: Scene = {
  name: 'Old saved project',
  width: 1920,
  height: 1080,
  duration: 6,
  fps: 60,
  background: '#0A0A0B',
  entities: [{ id: 'old-dot', type: 'circle', x: 960, y: 540, radius: 20 }],
};

const importedScene: Scene = {
  name: 'Imported storyboard',
  width: 1080,
  height: 1080,
  duration: 4,
  fps: 60,
  background: '#FFFFFF',
  defaultEase: 'quintOut',
  entities: [{ id: 'logo', type: 'rect', x: 540, y: 540, w: 320, h: 160, fill: '#111111' }],
};

function structuralDeckScene(): Scene {
  return {
    name: 'Edited structural deck',
    width: 1920,
    height: 1080,
    duration: 15,
    fps: 60,
    background: '#101014',
    entities: [
      {
        id: 'opener-title',
        type: 'text',
        deckSlideId: 'opener-1',
        x: 960,
        y: 420,
        text: 'Opener',
        fontSize: 92,
        fill: '#FFFFFF',
        in: 0,
        out: 4.8,
        animations: [{ property: 'opacity', keyframes: [{ t: 0.1, value: 0 }, { t: 4.5, value: 1 }] }],
      },
      {
        id: 'product-title',
        type: 'text',
        deckSlideId: 'product-2',
        x: 960,
        y: 540,
        text: 'Edited product copy',
        fontSize: 84,
        fill: '#7DD3FC',
        in: 5,
        out: 9,
        animations: [{ property: 'x', keyframes: [{ t: 5.2, value: 780 }, { t: 8.4, value: 900 }] }],
        sounds: [{ effect: 'pop', t: 5.5 }],
      },
      {
        id: 'proof-title',
        type: 'text',
        deckSlideId: 'proof-3',
        x: 960,
        y: 660,
        text: 'Proof',
        fontSize: 76,
        fill: '#FDE68A',
        in: 9,
        out: 15,
        animations: [{ property: 'opacity', keyframes: [{ t: 9.3, value: 0 }, { t: 14.2, value: 1 }] }],
      },
    ],
    deck: {
      kind: 'pitch',
      slides: [
        { id: 'opener-1', label: 'Opener', role: 'Thesis', templateId: 'tc-kicker-headline', start: 0, duration: 5 },
        { id: 'product-2', label: 'Product', role: 'Demo beat', templateId: 'gl-hotkey', start: 5, duration: 4 },
        { id: 'proof-3', label: 'Proof', role: 'Proof', templateId: 'gl-card-cascade', start: 9, duration: 6 },
      ],
    },
  };
}

describe('Motif store project safety', () => {
  it('starts blank canvases as fresh unsaved project boundaries before save', async () => {
    const storage = mockStorage({
      'motif.currentProject': 'project-old',
      'motif.project.project-old': JSON.stringify(oldScene),
    });
    const { useStore } = await freshStore(storage);

    useStore.setState({
      view: 'editor',
      projectId: 'project-old',
      scene: oldScene,
      sourceTemplateId: 'lg-dot-assembly',
      selectedId: 'old-dot',
      selectedIds: ['old-dot'],
      past: [JSON.stringify({ ...oldScene, name: 'previous' })],
      future: [JSON.stringify({ ...oldScene, name: 'future' })],
    });

    useStore.getState().newProject(1080, 1920);

    expect(useStore.getState()).toMatchObject({
      view: 'editor',
      sideTab: 'elements',
      projectId: null,
      past: [],
      future: [],
      selectedId: null,
      selectedIds: [],
      sourceTemplateId: null,
      time: 0,
      playing: false,
    });
    expect(useStore.getState().scene).toMatchObject({ name: 'Untitled', width: 1080, height: 1920 });
    expect(storage.getItem('motif.currentProject')).toBeNull();

    useStore.getState().saveCurrentProject();

    const newId = useStore.getState().projectId;
    expect(newId).toBeTruthy();
    expect(newId).not.toBe('project-old');
    expect(JSON.parse(storage.getItem('motif.project.project-old')!)).toMatchObject({ name: 'Old saved project' });
    expect(JSON.parse(storage.getItem(`motif.project.${newId}`)!)).toMatchObject({
      name: 'Untitled',
      width: 1080,
      height: 1920,
    });
  });

  it('opens templates as fresh unsaved project boundaries before save', async () => {
    const storage = mockStorage({
      'motif.currentProject': 'project-old',
      'motif.project.project-old': JSON.stringify(oldScene),
      'motif.logo': 'data:image/png;base64,test-logo',
    });
    const { useStore } = await freshStore(storage);
    const { TEMPLATES } = await import('../templates');
    const template = TEMPLATES[0];

    useStore.setState({
      view: 'editor',
      projectId: 'project-old',
      scene: oldScene,
      selectedId: 'old-dot',
      selectedIds: ['old-dot'],
      past: [JSON.stringify({ ...oldScene, name: 'previous' })],
      future: [JSON.stringify({ ...oldScene, name: 'future' })],
    });

    useStore.getState().loadTemplate(template);

    expect(useStore.getState()).toMatchObject({
      view: 'editor',
      sideTab: 'layers',
      projectId: null,
      past: [],
      future: [],
      selectedId: null,
      selectedIds: [],
      sourceTemplateId: template.id,
      time: 0,
      playing: true,
    });
    expect(useStore.getState().scene.name).toBe(template.scene.name);
    expect(storage.getItem('motif.currentProject')).toBeNull();

    useStore.getState().saveCurrentProject();

    const newId = useStore.getState().projectId;
    expect(newId).toBeTruthy();
    expect(newId).not.toBe('project-old');
    expect(JSON.parse(storage.getItem('motif.project.project-old')!)).toMatchObject({ name: 'Old saved project' });
    expect(JSON.parse(storage.getItem(`motif.project.${newId}`)!)).toMatchObject({ name: template.scene.name });
  });

  it('opens saved projects as clean project boundaries before undo and save', async () => {
    const secondScene: Scene = {
      name: 'Second saved project',
      width: 1080,
      height: 1080,
      duration: 5,
      fps: 60,
      background: '#222222',
      entities: [{ id: 'new-dot', type: 'circle', x: 540, y: 540, radius: 30 }],
    };
    const storage = mockStorage({
      'motif.currentProject': 'project-old',
      'motif.project.project-old': JSON.stringify(oldScene),
      'motif.project.project-second': JSON.stringify(secondScene),
    });
    const { useStore } = await freshStore(storage);

    useStore.setState({
      view: 'editor',
      projectId: 'project-old',
      scene: oldScene,
      selectedId: 'old-dot',
      selectedIds: ['old-dot'],
      selectedKfs: [{ entityId: 'old-dot', property: 'x', index: 0 }],
      selectedCue: { entityId: 'old-dot', index: 0 },
      past: [JSON.stringify({ ...oldScene, name: 'previous edit' })],
      future: [JSON.stringify({ ...oldScene, name: 'future edit' })],
    });

    useStore.getState().openProject('project-second');

    expect(useStore.getState()).toMatchObject({
      view: 'editor',
      projectId: 'project-second',
      scene: secondScene,
      past: [],
      future: [],
      selectedId: null,
      selectedIds: [],
      selectedKfs: [],
      selectedCue: null,
      sourceTemplateId: null,
    });
    expect(storage.getItem('motif.currentProject')).toBe('project-second');

    useStore.getState().undo();
    expect(useStore.getState().scene.name).toBe('Second saved project');

    useStore.getState().saveCurrentProject();
    expect(JSON.parse(storage.getItem('motif.project.project-old')!)).toMatchObject({ name: 'Old saved project' });
    expect(JSON.parse(storage.getItem('motif.project.project-second')!)).toMatchObject({ name: 'Second saved project' });
  });

  it('opens imported motif JSON as a fresh unsaved project before save', async () => {
    const storage = mockStorage({
      'motif.currentProject': 'project-old',
      'motif.project.project-old': JSON.stringify(oldScene),
    });
    const { useStore } = await freshStore(storage);

    useStore.setState({
      view: 'editor',
      projectId: 'project-old',
      scene: oldScene,
      selectedId: 'old-dot',
      selectedIds: ['old-dot'],
      past: [JSON.stringify({ ...oldScene, name: 'previous' })],
      future: [JSON.stringify({ ...oldScene, name: 'future' })],
    });

    useStore.getState().openImportedScene(importedScene);

    expect(useStore.getState()).toMatchObject({
      view: 'editor',
      sideTab: 'layers',
      projectId: null,
      past: [],
      future: [],
      selectedId: null,
      selectedIds: [],
    });
    expect(storage.getItem('motif.currentProject')).toBeNull();

    useStore.getState().saveCurrentProject();

    const newId = useStore.getState().projectId;
    expect(newId).toBeTruthy();
    expect(newId).not.toBe('project-old');
    expect(JSON.parse(storage.getItem('motif.project.project-old')!)).toMatchObject({ name: 'Old saved project' });
    expect(JSON.parse(storage.getItem(`motif.project.${newId}`)!)).toMatchObject({ name: 'Imported storyboard' });
  });

  it('keeps intake receipts session-only and clears them on fresh project boundaries', async () => {
    const { useStore } = await freshStore(mockStorage());
    const receipt: IntakeDoctorReceipt = {
      schema: 'motif.intakeReceipt.v1',
      source: 'open',
      sceneName: importedScene.name,
      importedAt: 42,
      label: 'Intake check: 1 repaired / clean',
      message: 'Opened Imported storyboard. Motif normalized 1 import issue. Doctor is clean after intake.',
      sanitizer: {
        schema: 'motif.sanitizerReceipt.v1',
        status: 'repaired',
        summary: { defaults: 0, clamps: 1, drops: 0, rewrites: 0 },
        changes: [{ kind: 'clamp', path: '$.fps', message: 'Frame rate was clamped.' }],
        totalChanges: 1,
        truncated: false,
      },
      rawDoctor: { ok: false, summary: { total: 1, errors: 0, warnings: 1, infos: 0 } },
      doctor: { status: 'clean', ok: true, summary: { total: 0, errors: 0, warnings: 0, infos: 0 }, diagnostics: [] },
      repairQueue: [],
    };

    useStore.getState().openImportedScene(importedScene, receipt);

    expect(useStore.getState().intakeReceipt?.label).toBe('Intake check: 1 repaired / clean');
    expect(useStore.getState().projectId).toBeNull();

    useStore.getState().newProject(160, 90);

    expect(useStore.getState().intakeReceipt).toBeNull();
  });

  it('applies queued intake repairs and refreshes the receipt', async () => {
    const { useStore } = await freshStore(mockStorage());
    const { buildIntakeReceipt } = await import('../export/importReceipt');
    const scene: Scene = {
      name: 'Repairable intake',
      width: 160,
      height: 90,
      duration: 3,
      fps: 30,
      background: '#101014',
      entities: [
        {
          id: 'headline',
          name: 'Headline',
          type: 'text',
          x: 8,
          y: 10,
          text: 'LOW',
          fontSize: 16,
          fill: '#FFFFFF',
          animations: [{ property: 'opacity', keyframes: [{ t: 1.4, value: 1 }] }],
        },
      ],
    };
    const receipt = buildIntakeReceipt(scene, scene, { source: 'open', importedAt: 42 });

    useStore.getState().openImportedScene(scene, receipt);
    const repair = useStore.getState().intakeReceipt!.repairQueue.find((item) => item.kind === 'safe-area.text.fit')!;
    const result = useStore.getState().applySceneRepair(repair);

    expect(result.changed).toBe(true);
    expect(result.message).toBe('Moved Headline inside title safe area.');
    expect(useStore.getState().selectedId).toBe('headline');
    expect(useStore.getState().sideTab).toBe('doctor');
    expect(useStore.getState().intakeReceipt!.repairQueue.some((item) => item.kind === 'safe-area.text.fit')).toBe(false);
    expect(doctorScene(useStore.getState().scene).diagnostics.some((diagnostic) => diagnostic.code === 'safe-area.text')).toBe(false);
  });
});

describe('Motif store motion defaults', () => {
  it('uses the scene default ease for newly created manual keyframes', async () => {
    const { useStore } = await freshStore();
    useStore.setState({ scene: importedScene, time: 1.25, past: [], future: [] });

    useStore.getState().addKeyframe('logo', 'x');

    const track = useStore.getState().scene.entities[0].animations?.find((tr) => tr.property === 'x');
    expect(track?.keyframes).toEqual([{ t: 1.25, value: 540, ease: 'quintOut' }]);
    expect(useStore.getState().selectedKfs).toEqual([{ entityId: 'logo', property: 'x', index: 0 }]);
  });

  it('applies track-wide easing through group-child paths', async () => {
    const { useStore } = await freshStore();
    useStore.setState({
      scene: {
        ...importedScene,
        entities: [
          {
            id: 'group',
            type: 'group',
            x: 500,
            y: 500,
            children: [
              {
                id: 'child',
                type: 'circle',
                x: 0,
                y: 0,
                radius: 24,
                animations: [
                  {
                    property: 'x',
                    keyframes: [
                      { t: 0, value: 0, ease: 'linear' },
                      { t: 1, value: 100, ease: 'easeInOut' },
                      { t: 2, value: 200 },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      past: [],
      future: [],
    });

    useStore.getState().applyEaseToTrack('group:child', 'x', 'expoInOut');

    const child = useStore.getState().scene.entities[0].children?.[0];
    expect(child?.animations?.[0].keyframes).toEqual([
      { t: 0, value: 0, ease: 'linear' },
      { t: 1, value: 100, ease: 'expoInOut' },
      { t: 2, value: 200, ease: 'expoInOut' },
    ]);
  });
});

describe('Motif store template source context', () => {
  it('records the source template for Assist and clears it for blank projects', async () => {
    const { useStore } = await freshStore(mockStorage({ 'motif.logo': 'data:image/png;base64,test-logo' }));
    const { TEMPLATES } = await import('../templates');

    useStore.getState().loadTemplate(TEMPLATES[0]);
    expect(useStore.getState().sourceTemplateId).toBe(TEMPLATES[0].id);

    useStore.getState().newProject(1080, 1920);
    expect(useStore.getState().sourceTemplateId).toBeNull();
  });

  it('chains a deck slide as one editable timeline handoff with persisted boundaries', async () => {
    const { useStore } = await freshStore(mockStorage({ 'motif.logo': 'data:image/png;base64,test-logo' }));
    const { TEMPLATES } = await import('../templates');
    const opener = TEMPLATES.find((template) => template.id === 'tc-kicker-headline');
    const product = TEMPLATES.find((template) => template.id === 'gl-hotkey');
    expect(opener).toBeTruthy();
    expect(product).toBeTruthy();

    useStore.getState().startDeck(opener!);
    const before = useStore.getState().scene;
    expect(before.deck?.slides).toEqual([
      expect.objectContaining({ label: 'Opener', role: 'Thesis', start: 0, duration: before.duration }),
    ]);
    useStore.setState({
      selectedId: before.entities[0].id,
      selectedIds: [before.entities[0].id],
      selectedKfs: [{ entityId: before.entities[0].id, property: 'opacity', index: 0 }],
    });

    useStore.getState().chainTemplate(product!);

    const state = useStore.getState();
    expect(state.scene.duration).toBeGreaterThan(before.duration);
    expect(state.scene.name).toBe(`${before.name} + ${product!.scene.name}`);
    expect(state.scene.entities.some((entity) => entity.id.startsWith('b-'))).toBe(true);
    expect(state.scene.deck?.slides).toEqual([
      expect.objectContaining({ label: 'Opener', role: 'Thesis', start: 0, duration: before.duration - 1 }),
      expect.objectContaining({ label: 'Product', role: 'Demo beat', templateId: product!.id, start: before.duration - 1 }),
    ]);
    expect(state.past).toHaveLength(1);
    expect(state.selectedId).toBeNull();
    expect(state.selectedIds).toEqual([]);
    expect(state.selectedKfs).toEqual([]);
    expect(state.time).toBeCloseTo(Math.max(0, before.duration - 1.6));
    expect(state.playing).toBe(true);
    expect(state.sourceTemplateId).toBe(product!.id);
  });

  it('chains a deck slide with the selected cut transition', async () => {
    const { useStore } = await freshStore(mockStorage({ 'motif.logo': 'data:image/png;base64,test-logo' }));
    const { TEMPLATES } = await import('../templates');
    const { validatePitchDeckContinuity } = await import('../deck');
    const opener = TEMPLATES.find((template) => template.id === 'tc-kicker-headline');
    const product = TEMPLATES.find((template) => template.id === 'gl-hotkey');
    expect(opener).toBeTruthy();
    expect(product).toBeTruthy();

    useStore.getState().startDeck(opener!);
    useStore.getState().setDeckAppendTransition('cut');
    const before = useStore.getState().scene;
    useStore.getState().chainTemplate(product!);

    const state = useStore.getState();
    expect(state.scene.duration).toBeCloseTo(before.duration + product!.scene.duration);
    expect(state.scene.deck?.slides).toEqual([
      expect.objectContaining({ label: 'Opener', start: 0, duration: before.duration }),
      expect.objectContaining({ label: 'Product', transition: 'cut', start: before.duration, duration: product!.scene.duration }),
    ]);
    expect(state.scene.entities.some((entity) => entity.id === 'chain-backdrop')).toBe(false);
    expect(validatePitchDeckContinuity(state.scene)).toEqual([]);
    expect(state.time).toBeCloseTo(Math.max(0, before.duration - 0.2));
    expect(state.deckAppendTransition).toBe('cut');
  });

  it('duplicates a deck slide beat by appending its source preset through the deck flow', async () => {
    const { useStore } = await freshStore(mockStorage({ 'motif.logo': 'data:image/png;base64,test-logo' }));
    const { TEMPLATES } = await import('../templates');
    const { validatePitchDeckContinuity } = await import('../deck');
    const opener = TEMPLATES.find((template) => template.id === 'tc-kicker-headline');
    const product = TEMPLATES.find((template) => template.id === 'gl-hotkey');
    expect(opener).toBeTruthy();
    expect(product).toBeTruthy();

    useStore.getState().startDeck(opener!);
    useStore.getState().chainTemplate(product!);
    const beforeDuplicate = useStore.getState().scene;
    const productSlide = beforeDuplicate.deck?.slides.find((slide) => slide.templateId === product!.id);
    expect(productSlide).toBeTruthy();

    useStore.getState().setDeckAppendTransition('cut');
    expect(useStore.getState().duplicateDeckSlide(productSlide!.id)).toBe(true);

    const state = useStore.getState();
    expect(state.scene.deck?.slides.map((slide) => slide.label)).toEqual(['Opener', 'Product', 'Product']);
    expect(state.scene.deck?.slides.map((slide) => slide.templateId)).toEqual([opener!.id, product!.id, product!.id]);
    expect(state.scene.deck?.slides.at(-1)?.id).toBe('product-3');
    expect(state.scene.deck?.slides.at(-1)?.transition).toBe('cut');
    expect(state.scene.entities.some((entity) => entity.id === 'chain-backdrop')).toBe(false);
    expect(validatePitchDeckContinuity(state.scene)).toEqual([]);
    expect(state.past).toHaveLength(2);
    expect(state.selectedId).toBeNull();
    expect(state.selectedIds).toEqual([]);
    expect(state.time).toBeCloseTo(Math.max(0, beforeDuplicate.duration - 0.2));
    expect(state.playing).toBe(true);
    expect(state.sourceTemplateId).toBe(product!.id);

    useStore.getState().undo();
    expect(useStore.getState().scene.deck?.slides.map((slide) => slide.label)).toEqual(['Opener', 'Product']);
  });

  it('moves and deletes deck slides as undoable edits while preserving changed layers', async () => {
    const { useStore } = await freshStore();

    useStore.getState().openImportedScene(structuralDeckScene());
    useStore.setState({
      time: 5.3,
      selectedId: 'product-title',
      selectedIds: ['product-title'],
      selectedKfs: [{ entityId: 'product-title', property: 'x', index: 0 }],
      selectedCue: { entityId: 'product-title', index: 0 },
      playing: true,
    });

    expect(useStore.getState().moveDeckSlide('product-2', -1)).toBe(true);

    let state = useStore.getState();
    expect(state.scene.deck?.slides.map((slide) => slide.id)).toEqual(['product-2', 'opener-1', 'proof-3']);
    expect(state.scene.deck?.slides.map((slide) => slide.start)).toEqual([0, 4, 9]);
    const product = state.scene.entities.find((entity) => entity.id === 'product-title');
    expect(product).toEqual(expect.objectContaining({ text: 'Edited product copy', in: 0, out: 4, deckSlideId: 'product-2' }));
    expect(product?.animations?.[0].keyframes.map((keyframe) => keyframe.t)).toEqual([0.2, 3.4]);
    expect(product?.sounds?.[0].t).toBe(0.5);
    expect(state.time).toBeCloseTo(0.3);
    expect(state.playing).toBe(false);
    expect(state.selectedId).toBeNull();
    expect(state.selectedIds).toEqual([]);
    expect(state.selectedKfs).toEqual([]);
    expect(state.selectedCue).toBeNull();
    expect(state.past).toHaveLength(1);

    useStore.getState().undo();
    expect(useStore.getState().scene.deck?.slides.map((slide) => slide.id)).toEqual(['opener-1', 'product-2', 'proof-3']);
    useStore.getState().redo();
    expect(useStore.getState().scene.deck?.slides.map((slide) => slide.id)).toEqual(['product-2', 'opener-1', 'proof-3']);

    expect(useStore.getState().deleteDeckSlide('opener-1')).toBe(true);

    state = useStore.getState();
    expect(state.scene.duration).toBe(10);
    expect(state.scene.deck?.slides.map((slide) => `${slide.id}:${slide.start}-${slide.duration}`)).toEqual([
      'product-2:0-4',
      'proof-3:4-6',
    ]);
    expect(state.scene.entities.some((entity) => entity.id === 'opener-title')).toBe(false);
    expect(state.scene.entities.find((entity) => entity.id === 'product-title')?.text).toBe('Edited product copy');
    expect(state.time).toBeCloseTo(0.3);
    expect(state.past).toHaveLength(2);

    useStore.getState().undo();
    expect(useStore.getState().scene.deck?.slides.map((slide) => slide.id)).toEqual(['product-2', 'opener-1', 'proof-3']);
  });

  it('resizes deck slides as undoable edits while preserving changed layers', async () => {
    const { useStore } = await freshStore();
    const { validatePitchDeckContinuity } = await import('../deck');

    useStore.getState().openImportedScene(structuralDeckScene());
    useStore.setState({
      time: 9.3,
      selectedId: 'proof-title',
      selectedIds: ['proof-title'],
      selectedKfs: [{ entityId: 'proof-title', property: 'opacity', index: 0 }],
      selectedCue: { entityId: 'product-title', index: 0 },
      playing: true,
    });

    expect(useStore.getState().resizeDeckSlide('product-2', 5.5)).toBe(true);

    let state = useStore.getState();
    expect(state.scene.duration).toBe(16.5);
    expect(state.scene.deck?.slides.map((slide) => `${slide.id}:${slide.start}-${slide.duration}`)).toEqual([
      'opener-1:0-5',
      'product-2:5-5.5',
      'proof-3:10.5-6',
    ]);
    const product = state.scene.entities.find((entity) => entity.id === 'product-title');
    expect(product).toEqual(expect.objectContaining({ text: 'Edited product copy', in: 5, out: 9, deckSlideId: 'product-2' }));
    expect(product?.animations?.[0].keyframes.map((keyframe) => keyframe.t)).toEqual([5.2, 8.4]);
    expect(product?.sounds?.[0].t).toBe(5.5);
    const proof = state.scene.entities.find((entity) => entity.id === 'proof-title');
    expect(proof).toEqual(expect.objectContaining({ text: 'Proof', in: 10.5, out: 16.5, deckSlideId: 'proof-3' }));
    expect(proof?.animations?.[0].keyframes.map((keyframe) => keyframe.t)).toEqual([10.8, 15.7]);
    expect(validatePitchDeckContinuity(state.scene)).toEqual([]);
    expect(state.time).toBeCloseTo(10.8);
    expect(state.playing).toBe(false);
    expect(state.sideTab).toBe('slides');
    expect(state.selectedId).toBeNull();
    expect(state.selectedIds).toEqual([]);
    expect(state.selectedKfs).toEqual([]);
    expect(state.selectedCue).toBeNull();
    expect(state.past).toHaveLength(1);

    useStore.getState().undo();
    state = useStore.getState();
    expect(state.scene.duration).toBe(15);
    expect(state.scene.deck?.slides.map((slide) => `${slide.id}:${slide.start}-${slide.duration}`)).toEqual([
      'opener-1:0-5',
      'product-2:5-4',
      'proof-3:9-6',
    ]);

    useStore.getState().redo();
    expect(useStore.getState().scene.deck?.slides.map((slide) => `${slide.id}:${slide.start}-${slide.duration}`)).toEqual([
      'opener-1:0-5',
      'product-2:5-5.5',
      'proof-3:10.5-6',
    ]);
    expect(useStore.getState().resizeDeckSlide('missing-slide', 4)).toBe(false);
    expect(useStore.getState().resizeDeckSlide('product-2', Number.NaN)).toBe(false);
  });

  it('assigns duplicated and pasted manual layers to the active deck slide', async () => {
    const { useStore } = await freshStore();

    useStore.getState().openImportedScene(structuralDeckScene());
    useStore.setState({ time: 5.3, selectedId: 'product-title', selectedIds: ['product-title'] });
    useStore.getState().duplicateSelection();

    let state = useStore.getState();
    const duplicate = state.scene.entities.find((entity) => entity.id === 'product-title-copy');
    expect(duplicate).toEqual(expect.objectContaining({ deckSlideId: 'product-2', text: 'Edited product copy' }));

    expect(useStore.getState().copyEntities()).toBe(1);
    useStore.setState({ time: 9.2 });
    useStore.getState().pasteEntities();

    state = useStore.getState();
    const pasted = state.scene.entities.find((entity) => entity.id === 'product-title-copy-2');
    expect(pasted).toEqual(expect.objectContaining({ deckSlideId: 'proof-3', text: 'Edited product copy' }));
  });

  it('carries selected layers to the next slide as undoable linked actors', async () => {
    const { useStore } = await freshStore();

    useStore.getState().openImportedScene(structuralDeckScene());
    useStore.setState({ time: 5.3, selectedId: 'product-title', selectedIds: ['product-title'], selectedKfs: [{ entityId: 'product-title', property: 'x', index: 0 }] });

    expect(useStore.getState().carrySelectionToNextSlide()).toBe(true);

    let state = useStore.getState();
    const source = state.scene.entities.find((entity) => entity.id === 'product-title');
    const clone = state.scene.entities.find((entity) => entity.id === 'product-title-carry');
    expect(source).toEqual(expect.objectContaining({ actorId: 'actor-product-title', deckSlideId: 'product-2', in: 5, out: 9 }));
    expect(clone).toEqual(expect.objectContaining({ actorId: 'actor-product-title', deckSlideId: 'proof-3', in: 9, out: 13 }));
    expect(clone?.animations?.[0].keyframes.map((keyframe) => keyframe.t)).toEqual([9.2, 12.4]);
    expect(clone?.sounds?.[0].t).toBe(9.5);
    expect(state.selectedId).toBe('product-title-carry');
    expect(state.selectedIds).toEqual(['product-title-carry']);
    expect(state.selectedKfs).toEqual([]);
    expect(state.time).toBeCloseTo(9.3);
    expect(state.playing).toBe(false);
    expect(state.past).toHaveLength(1);

    useStore.getState().undo();
    state = useStore.getState();
    expect(state.scene.entities.some((entity) => entity.id === 'product-title-carry')).toBe(false);
    expect(state.scene.entities.find((entity) => entity.id === 'product-title')?.actorId).toBeUndefined();

    useStore.getState().redo();
    expect(useStore.getState().scene.entities.find((entity) => entity.id === 'product-title-carry')?.actorId).toBe('actor-product-title');
  });

  it('carries a multi-selection to the next slide in one edit', async () => {
    const { useStore } = await freshStore();
    const scene = structuralDeckScene();
    scene.entities.push({
      id: 'product-logo',
      name: 'Product logo',
      type: 'circle',
      deckSlideId: 'product-2',
      x: 860,
      y: 520,
      radius: 28,
      fill: '#FFFFFF',
      in: 5,
      out: 9,
      animations: [{ property: 'scale', keyframes: [{ t: 5.1, value: 0 }, { t: 8.8, value: 1 }] }],
    });

    useStore.getState().openImportedScene(scene);
    useStore.setState({ time: 5.3, selectedId: 'product-logo', selectedIds: ['product-title', 'product-logo'] });

    expect(useStore.getState().carrySelectionToNextSlide()).toBe(true);

    const state = useStore.getState();
    expect(state.selectedIds).toEqual(['product-title-carry', 'product-logo-carry']);
    expect(state.scene.entities.find((entity) => entity.id === 'product-title-carry')).toEqual(
      expect.objectContaining({ actorId: 'actor-product-title', deckSlideId: 'proof-3' })
    );
    expect(state.scene.entities.find((entity) => entity.id === 'product-logo-carry')).toEqual(
      expect.objectContaining({ actorId: 'actor-product-logo', deckSlideId: 'proof-3', in: 9, out: 13 })
    );
    expect(state.past).toHaveLength(1);
  });

  it('carries selected layers to all remaining slides as one undoable actor edit', async () => {
    const { useStore } = await freshStore();
    const scene = structuralDeckScene();
    scene.duration = 18;
    scene.deck!.slides.push({ id: 'close-4', label: 'Close', role: 'Ask', templateId: 'tc-end-card', start: 15, duration: 3 });
    scene.entities.push({
      id: 'close-title',
      type: 'text',
      deckSlideId: 'close-4',
      x: 960,
      y: 540,
      text: 'Close',
      fontSize: 80,
      fill: '#FFFFFF',
      in: 15,
      out: 18,
    });

    useStore.getState().openImportedScene(scene);
    useStore.setState({ time: 5.3, selectedId: 'product-title', selectedIds: ['product-title'], selectedKfs: [{ entityId: 'product-title', property: 'x', index: 0 }] });

    expect(useStore.getState().carrySelectionToRemainingSlides()).toBe(true);

    let state = useStore.getState();
    const source = state.scene.entities.find((entity) => entity.id === 'product-title');
    const proofClone = state.scene.entities.find((entity) => entity.id === 'product-title-carry');
    const closeClone = state.scene.entities.find((entity) => entity.id === 'product-title-carry-2');
    expect(source).toEqual(expect.objectContaining({ actorId: 'actor-product-title', deckSlideId: 'product-2', in: 5, out: 9 }));
    expect(proofClone).toEqual(expect.objectContaining({ actorId: 'actor-product-title', deckSlideId: 'proof-3', in: 9, out: 13 }));
    expect(closeClone).toEqual(expect.objectContaining({ actorId: 'actor-product-title', deckSlideId: 'close-4', in: 15, out: 18 }));
    expect(closeClone?.animations?.[0].keyframes.map((keyframe) => keyframe.t)).toEqual([15.2]);
    expect(closeClone?.sounds?.[0].t).toBe(15.5);
    expect(state.selectedId).toBe('product-title-carry-2');
    expect(state.selectedIds).toEqual(['product-title-carry', 'product-title-carry-2']);
    expect(state.selectedKfs).toEqual([]);
    expect(state.time).toBeCloseTo(9.3);
    expect(state.playing).toBe(false);
    expect(state.sideTab).toBe('layers');
    expect(state.past).toHaveLength(1);
    expect(doctorScene(state.scene).diagnostics.filter((diagnostic) => diagnostic.code.startsWith('actor.'))).toEqual([]);

    useStore.getState().undo();
    state = useStore.getState();
    expect(state.scene.entities.some((entity) => entity.id === 'product-title-carry')).toBe(false);
    expect(state.scene.entities.some((entity) => entity.id === 'product-title-carry-2')).toBe(false);

    useStore.getState().redo();
    state = useStore.getState();
    expect(state.scene.entities.find((entity) => entity.id === 'product-title-carry-2')?.actorId).toBe('actor-product-title');

    useStore.setState({ time: 5.3, selectedId: 'product-title', selectedIds: ['product-title'] });
    expect(useStore.getState().carrySelectionToRemainingSlides()).toBe(false);
    const actorClips = useStore.getState().scene.entities.filter((entity) => entity.actorId === 'actor-product-title');
    expect(actorClips.map((entity) => entity.deckSlideId)).toEqual(['product-2', 'proof-3', 'close-4']);
  });

  it('links Doctor-detected repeated actors and unlinks only the selected clips', async () => {
    const { useStore } = await freshStore();
    const scene: Scene = {
      ...structuralDeckScene(),
      entities: structuralDeckScene().entities.map((entity) =>
        entity.id === 'proof-title' ? { ...entity, name: 'product-title', x: 972, y: 548 } : entity
      ),
    };
    useStore.setState({ scene, time: 5.3, selectedId: null, selectedIds: [] });

    const before = doctorScene(useStore.getState().scene);
    const repeat = before.diagnostics.find((diagnostic) => diagnostic.code === 'actor.unlinked-repeat');
    expect(repeat).toMatchObject({ entityId: 'product-title', relatedEntityId: 'proof-title', suggestedActorId: 'actor-product-title' });

    const linkRepair = buildSceneRepairQueue(scene, before).find((item) => item.kind === 'actor.unlinked-repeat.link')!;
    const result = useStore.getState().applySceneRepair(linkRepair);
    expect(result.changed).toBe(true);
    let state = useStore.getState();
    expect(state.selectedIds).toEqual(['product-title', 'proof-title']);
    expect(state.scene.entities.find((entity) => entity.id === 'product-title')?.actorId).toBe('actor-product-title');
    expect(state.scene.entities.find((entity) => entity.id === 'proof-title')?.actorId).toBe('actor-product-title');
    expect(doctorScene(state.scene).diagnostics.some((diagnostic) => diagnostic.code === 'actor.unlinked-repeat')).toBe(false);

    useStore.getState().undo();
    state = useStore.getState();
    expect(state.scene.entities.find((entity) => entity.id === 'product-title')?.actorId).toBeUndefined();
    expect(doctorScene(state.scene).diagnostics.some((diagnostic) => diagnostic.code === 'actor.unlinked-repeat')).toBe(true);

    useStore.getState().redo();
    expect(useStore.getState().scene.entities.find((entity) => entity.id === 'proof-title')?.actorId).toBe('actor-product-title');

    useStore.setState({ selectedId: 'proof-title', selectedIds: ['proof-title'] });
    expect(useStore.getState().unlinkSelectionFromActor()).toBe(true);
    state = useStore.getState();
    expect(state.scene.entities.find((entity) => entity.id === 'product-title')?.actorId).toBe('actor-product-title');
    expect(state.scene.entities.find((entity) => entity.id === 'proof-title')?.actorId).toBeUndefined();
    expect(doctorScene(state.scene).diagnostics.some((diagnostic) => diagnostic.code === 'actor.unlinked-repeat')).toBe(false);
  });

  it('toggles the safe area overlay as UI-only state', async () => {
    const { useStore } = await freshStore();

    expect(useStore.getState().showSafeAreaOverlay).toBe(false);
    useStore.getState().setShowSafeAreaOverlay(true);
    expect(useStore.getState().showSafeAreaOverlay).toBe(true);
    expect(JSON.stringify(useStore.getState().scene)).not.toContain('showSafeAreaOverlay');

    useStore.getState().toggleSafeAreaOverlay();
    expect(useStore.getState().showSafeAreaOverlay).toBe(false);
  });

  it('fits selected text inside the title safe area as one undoable scene edit', async () => {
    const { useStore } = await freshStore();
    const scene: Scene = {
      name: 'Unsafe title',
      width: 160,
      height: 90,
      duration: 4,
      fps: 30,
      background: '#101014',
      entities: [
        {
          id: 'unsafe',
          type: 'text',
          x: 5,
          y: 10,
          text: 'A',
          fontSize: 10,
          fill: '#FFFFFF',
          animations: [
            { property: 'x', keyframes: [{ t: 0, value: 5 }, { t: 2, value: 20, ease: 'quintOut' }] },
            { property: 'y', keyframes: [{ t: 0, value: 10 }] },
          ],
        },
      ],
    };

    useStore.getState().openImportedScene(scene);
    useStore.setState({ selectedId: 'unsafe', selectedIds: ['unsafe'], selectedKfs: [{ entityId: 'unsafe', property: 'x', index: 0 }] });
    expect(doctorScene(useStore.getState().scene).diagnostics.some((diagnostic) => diagnostic.code === 'safe-area.text')).toBe(true);

    expect(useStore.getState().fitSelectionToSafeArea()).toBe(true);

    let state = useStore.getState();
    const fitted = state.scene.entities.find((entity) => entity.id === 'unsafe');
    expect(fitted?.x).toBeCloseTo(19.6);
    expect(fitted?.y).toBeCloseTo(13.45);
    expect(fitted?.animations?.find((track) => track.property === 'x')?.keyframes.map((keyframe) => keyframe.value)).toEqual([19.6, 34.6]);
    expect(fitted?.animations?.find((track) => track.property === 'y')?.keyframes.map((keyframe) => keyframe.value)).toEqual([13.45]);
    expect(state.selectedId).toBe('unsafe');
    expect(state.selectedIds).toEqual(['unsafe']);
    expect(state.selectedKfs).toEqual([]);
    expect(state.showSafeAreaOverlay).toBe(true);
    expect(state.past).toHaveLength(1);
    expect(doctorScene(state.scene).diagnostics.some((diagnostic) => diagnostic.code === 'safe-area.text')).toBe(false);

    useStore.getState().undo();
    state = useStore.getState();
    expect(state.scene.entities.find((entity) => entity.id === 'unsafe')).toMatchObject({ x: 5, y: 10 });
    expect(state.showSafeAreaOverlay).toBe(true);
  });
});

describe('Motif store brand kit application', () => {
  const brandedScene = (name: string, idPrefix: string): Scene => ({
    name,
    width: 1920,
    height: 1080,
    duration: 6,
    fps: 60,
    background: '#111111',
    palette: ['#111111', '#D97757'],
    entities: [
      { id: `${idPrefix}-logo`, type: 'image', x: 960, y: 320, w: 180, logoSlot: true, src: 'old-logo' },
      {
        id: `${idPrefix}-headline`,
        type: 'text',
        x: 960,
        y: 560,
        text: name,
        font: 'sans',
        fontSize: 84,
        weight: 700,
        fill: '#D97757',
      },
    ],
  });

  const brandedTemplate = (id: string, label: string): Template => ({
    id,
    label,
    vibe: 'warm',
    category: 'Title cards',
    tagline: label,
    scene: brandedScene(label, id),
  });

  it('applies the active brand kit to template starts, deck starts, and appended deck slides', async () => {
    const storage = mockStorage({
      'motif.brandKit': JSON.stringify({
        name: 'DeckCo',
        logo: 'data:image/png;base64,brand-logo',
        palette: ['#0A0A0B', '#FF3366'],
        headingFont: 'serif',
        bodyFont: 'mono',
        updatedAt: 1,
      }),
    });
    const { useStore } = await freshStore(storage);
    const standalone = brandedTemplate('brand-template', 'Brand Template');
    const opener = brandedTemplate('brand-opener', 'Brand Opener');
    const product = brandedTemplate('brand-product', 'Brand Product');

    useStore.getState().loadTemplate(standalone);

    let scene = useStore.getState().scene;
    expect(scene).toMatchObject({ background: '#0A0A0B', palette: ['#0A0A0B', '#FF3366'] });
    expect(scene.entities[0]).toMatchObject({ src: 'data:image/png;base64,brand-logo' });
    expect(scene.entities[1]).toMatchObject({ font: 'serif', fill: '#FF3366' });
    expect(scene.deck).toBeUndefined();
    expect(useStore.getState().sourceTemplateId).toBe(standalone.id);

    useStore.getState().startDeck(opener);

    scene = useStore.getState().scene;
    expect(scene).toMatchObject({ background: '#0A0A0B', palette: ['#0A0A0B', '#FF3366'] });
    expect(scene.entities[0]).toMatchObject({ src: 'data:image/png;base64,brand-logo' });
    expect(scene.entities[1]).toMatchObject({ font: 'serif', fill: '#FF3366' });
    expect(scene.deck?.slides).toEqual([
      expect.objectContaining({ label: opener.label, templateId: opener.id, start: 0 }),
    ]);

    useStore.getState().chainTemplate(product);

    scene = useStore.getState().scene;
    const appendedLogo = scene.entities.find((entity) => entity.id === 'b-brand-product-logo');
    const appendedHeadline = scene.entities.find((entity) => entity.id === 'b-brand-product-headline');
    expect(appendedLogo).toMatchObject({ src: 'data:image/png;base64,brand-logo' });
    expect(appendedHeadline).toMatchObject({ font: 'serif', fill: '#FF3366' });
    expect(scene.deck?.slides).toEqual([
      expect.objectContaining({ label: opener.label, templateId: opener.id }),
      expect.objectContaining({ label: product.label, templateId: product.id }),
    ]);
  });

  it('applies a brand kit as one undoable scene edit without changing the global logo', async () => {
    const storage = mockStorage();
    const { useStore } = await freshStore(storage);
    const scene: Scene = {
      name: 'Brand apply',
      width: 1920,
      height: 1080,
      duration: 6,
      fps: 60,
      background: '#111111',
      palette: ['#111111', '#D97757'],
      entities: [
        { id: 'mark', type: 'image', x: 960, y: 360, w: 180, logoSlot: true, src: 'old-logo' },
        { id: 'headline', type: 'text', x: 960, y: 560, text: 'Launch', font: 'sans', fontSize: 96, weight: 700, fill: '#D97757' },
      ],
    };
    useStore.setState({ scene, past: [], future: [], time: 0 });

    useStore.getState().applyBrandKit({
      name: 'Signal Labs',
      logo: 'data:image/png;base64,new-logo',
      palette: ['#0A0A0B', '#FF3366'],
      headingFont: 'serif',
      bodyFont: 'mono',
      updatedAt: 1,
    });

    expect(useStore.getState().past).toHaveLength(1);
    expect(useStore.getState().scene).toMatchObject({
      background: '#0A0A0B',
      palette: ['#0A0A0B', '#FF3366'],
    });
    expect(useStore.getState().scene.entities[0]).toMatchObject({ src: 'data:image/png;base64,new-logo' });
    expect(useStore.getState().scene.entities[1]).toMatchObject({ font: 'serif', fill: '#FF3366' });
    expect(storage.getItem('motif.logo')).toBeNull();

    useStore.getState().undo();
    expect(useStore.getState().scene).toEqual(scene);
  });
});

describe('Motif store live edit history', () => {
  it('sets and trims entity clip ranges with clamping and undo history', async () => {
    const { useStore } = await freshStore();
    const scene: Scene = {
      name: 'Clip edit',
      width: 1920,
      height: 1080,
      duration: 5,
      fps: 60,
      background: '#101014',
      entities: [{ id: 'bug', type: 'rect', x: 960, y: 540, w: 260, h: 140, fill: '#D97757' }],
    };
    useStore.setState({
      scene,
      selectedId: 'bug',
      selectedIds: ['bug'],
      past: [],
      future: [],
      time: 0,
    });

    useStore.getState().setEntityClipRange('bug', { in: 1.2345, out: 4.9876 });

    let entity = useStore.getState().scene.entities[0];
    expect(entity).toMatchObject({ in: 1.235, out: 4.988 });
    expect(useStore.getState().past).toHaveLength(1);

    useStore.getState().setEntityClipRange('bug', { out: 0.5 });

    entity = useStore.getState().scene.entities[0];
    expect(entity).toMatchObject({ in: 0.5, out: 0.5 });

    useStore.getState().setEntityClipRange('bug', { in: null, out: null });
    entity = useStore.getState().scene.entities[0];
    expect(entity.in).toBeUndefined();
    expect(entity.out).toBeUndefined();

    useStore.setState({ time: 2.25 });
    useStore.getState().trimEntityToPlayhead('bug', 'in');
    useStore.setState({ time: 4.1 });
    useStore.getState().trimEntityToPlayhead('bug', 'out');

    entity = useStore.getState().scene.entities[0];
    expect(entity).toMatchObject({ in: 2.25, out: 4.1 });

    useStore.getState().undo();
    entity = useStore.getState().scene.entities[0];
    expect(entity).toMatchObject({ in: 2.25 });
    expect(entity.out).toBeUndefined();

    useStore.getState().redo();
    expect(useStore.getState().scene.entities[0]).toMatchObject({ in: 2.25, out: 4.1 });
  });

  it('commits a live drag as one undo step and restores it through redo', async () => {
    const { useStore } = await freshStore();
    const scene: Scene = {
      name: 'Drag history',
      width: 1920,
      height: 1080,
      duration: 6,
      fps: 60,
      background: '#101014',
      entities: [{ id: 'card', type: 'rect', x: 100, y: 120, w: 240, h: 120 }],
    };
    useStore.setState({
      scene,
      selectedId: 'card',
      selectedIds: ['card'],
      past: [],
      future: [],
    });

    useStore.getState().setSceneLive({
      ...scene,
      entities: [{ ...scene.entities[0], x: 140, y: 160 }],
    });
    useStore.getState().setSceneLive({
      ...scene,
      entities: [{ ...scene.entities[0], x: 220, y: 260 }],
    });
    useStore.getState().commit();

    expect(useStore.getState().past).toHaveLength(1);
    expect(useStore.getState().scene.entities[0]).toMatchObject({ x: 220, y: 260 });

    useStore.getState().undo();

    expect(useStore.getState().scene.entities[0]).toMatchObject({ x: 100, y: 120 });
    expect(useStore.getState().future).toHaveLength(1);
    expect(useStore.getState().selectedId).toBe('card');
    expect(useStore.getState().selectedIds).toEqual(['card']);

    useStore.getState().redo();

    expect(useStore.getState().scene.entities[0]).toMatchObject({ x: 220, y: 260 });
    expect(useStore.getState().past).toHaveLength(1);
    expect(useStore.getState().future).toHaveLength(0);
    expect(useStore.getState().selectedId).toBe('card');
    expect(useStore.getState().selectedIds).toEqual(['card']);
  });
});
