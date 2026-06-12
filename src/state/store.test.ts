import { describe, expect, it, vi } from 'vitest';
import type { Scene } from '../engine/types';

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
});

describe('Motif store live edit history', () => {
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
