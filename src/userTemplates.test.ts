import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { deleteUserTemplate, listUserTemplates, saveUserTemplate } from './userTemplates';
import type { Scene } from './engine/types';

// the suite runs in a node environment: provide a minimal localStorage
beforeAll(() => {
  if (typeof globalThis.localStorage !== 'undefined') return;
  const bag = new Map<string, string>();
  globalThis.localStorage = {
    getItem: (k: string) => bag.get(k) ?? null,
    setItem: (k: string, v: string) => void bag.set(k, String(v)),
    removeItem: (k: string) => void bag.delete(k),
    clear: () => bag.clear(),
    key: (i: number) => [...bag.keys()][i] ?? null,
    get length() {
      return bag.size;
    },
  } as Storage;
});

const scene = (name: string): Scene => ({
  name,
  width: 1920,
  height: 1080,
  duration: 7,
  fps: 60,
  background: '#141210',
  entities: [{ id: 'c', type: 'circle', x: 960, y: 540, radius: 50 }],
});

describe('userTemplates', () => {
  beforeEach(() => localStorage.clear());

  it('saves a scene as a template shaped like the built-ins', () => {
    const tpl = saveUserTemplate(scene('Hero Sting'));
    expect(tpl.id).toBe('user-hero-sting');
    expect(tpl.label).toBe('Hero Sting');
    expect(tpl.category).toBe('Your templates');
    expect(tpl.scene.entities).toHaveLength(1);
    expect(listUserTemplates()).toHaveLength(1);
  });

  it('keeps ids unique across same-name saves', () => {
    saveUserTemplate(scene('Promo'));
    const second = saveUserTemplate(scene('Promo'));
    expect(second.id).toBe('user-promo-2');
    expect(listUserTemplates()).toHaveLength(2);
  });

  it('snapshots the scene (later edits do not leak in)', () => {
    const s = scene('Frozen');
    const tpl = saveUserTemplate(s);
    s.entities[0].x = 0;
    expect(tpl.scene.entities[0].x).toBe(960);
  });

  it('deletes by id', () => {
    const tpl = saveUserTemplate(scene('Gone'));
    deleteUserTemplate(tpl.id);
    expect(listUserTemplates()).toHaveLength(0);
  });

  it('survives malformed storage', () => {
    localStorage.setItem('motif.userTemplates', '{nope');
    expect(listUserTemplates()).toEqual([]);
  });
});
