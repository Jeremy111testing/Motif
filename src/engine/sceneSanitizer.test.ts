import { afterEach, describe, expect, it, vi } from 'vitest';
import { sanitizeScene } from './sceneSanitizer';
import type { Scene } from './types';

const baseScene: Scene = {
  name: 'Base',
  width: 1920,
  height: 1080,
  duration: 6,
  fps: 60,
  background: '#101014',
  palette: ['#D97757'],
  defaultEase: 'quintOut',
  audio: { theme: 'air', master: 0.7, auto: false },
  entities: [{ id: 'dot', type: 'circle', x: 960, y: 540, radius: 20 }],
};

describe('sanitizeScene', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('migrates minimal imported scene JSON into a renderable scene', () => {
    const next = sanitizeScene({ entities: [{ type: 'circle' }] });

    expect(next).toMatchObject({
      name: 'Untitled',
      width: 1920,
      height: 1080,
      duration: 6,
      fps: 60,
      background: '#0A0A0B',
    });
    expect(next.entities[0]).toMatchObject({ id: 'entity-1', x: 960, y: 540 });
  });

  it('deduplicates imported entity ids', () => {
    const next = sanitizeScene({
      entities: [
        { id: 'logo', type: 'circle' },
        { id: 'logo', type: 'rect' },
      ],
    });

    expect(next.entities.map((e) => e.id)).toEqual(['logo', 'logo-x']);
  });

  it('preserves brand, motion, and sound defaults from an edit fallback', () => {
    const next = sanitizeScene(
      {
        name: 'Edited',
        width: 1920,
        height: 1080,
        duration: 8,
        fps: 60,
        background: '#111111',
        entities: [{ id: 'dot', type: 'circle', x: 900, y: 500, radius: 24 }],
      },
      baseScene
    );

    expect(next.palette).toEqual(['#D97757']);
    expect(next.defaultEase).toBe('quintOut');
    expect(next.audio).toEqual({ theme: 'air', master: 0.7, auto: false });
  });

  it('validates scene metadata returned by the model or import', () => {
    const next = sanitizeScene({
      ...baseScene,
      palette: ['#d97757', 'bad', '#D97757', '#4D9FFF'],
      defaultEase: 'expoInOut',
      audio: { theme: 'pulse', master: 2, auto: true },
      deck: {
        kind: 'pitch',
        slides: [
          { id: 'opener', label: 'Opener', role: 'Thesis', templateId: 'tc-kicker-headline', transition: 'wipe', start: 0, duration: 4 },
          { id: 'opener', label: 'Product', role: 'Demo beat', templateId: 'gl-hotkey', transition: 'cut', start: 5.9, duration: 20 },
          { id: 'bad', label: 'Bad', role: 'Bad', templateId: 'bad', start: Number.NaN, duration: 1 },
        ],
      },
    });

    expect(next.palette).toEqual(['#D97757', '#4D9FFF']);
    expect(next.defaultEase).toBe('expoInOut');
    expect(next.audio).toEqual({ theme: 'pulse', master: 1, auto: true });
    expect(next.deck).toEqual({
      kind: 'pitch',
      slides: [
        { id: 'opener', label: 'Opener', role: 'Thesis', templateId: 'tc-kicker-headline', transition: 'wash', start: 0, duration: 4 },
        { id: 'opener-x', label: 'Product', role: 'Demo beat', templateId: 'gl-hotkey', transition: 'cut', start: 5.9, duration: 0.1 },
      ],
    });
  });

  it('merges partial audio metadata with the edit fallback', () => {
    const next = sanitizeScene(
      {
        ...baseScene,
        audio: { theme: 'mech' },
      },
      baseScene
    );

    expect(next.audio).toEqual({ theme: 'mech', master: 0.7, auto: false });
  });

  it('preserves deck metadata from the edit fallback when a model omits it', () => {
    const fallback: Scene = {
      ...baseScene,
      deck: {
        kind: 'pitch',
        slides: [{ id: 'opener-1', label: 'Opener', role: 'Thesis', templateId: 'tc-kicker-headline', start: 0, duration: 6 }],
      },
    };

    const next = sanitizeScene(
      {
        ...baseScene,
        name: 'Edited without deck block',
      },
      fallback
    );

    expect(next.deck).toEqual(fallback.deck);
  });

  it('rejects non-finite scene metadata before render or export sees it', () => {
    const next = sanitizeScene({
      name: 'Bad metadata',
      width: Number.NaN,
      height: Infinity,
      duration: -1,
      fps: Number.NaN,
      grain: Number.NaN,
      seed: Infinity,
      bgGradient: { from: 'not-a-color', to: '#FFFFFF' },
      entities: [],
    });

    expect(next).toMatchObject({
      width: 1920,
      height: 1080,
      duration: 6,
      fps: 60,
    });
    expect(next.grain).toBeUndefined();
    expect(next.seed).toBeUndefined();
    expect(next.bgGradient).toBeUndefined();
  });

  it('clamps oversized scene metadata to export-safe bounds', () => {
    const next = sanitizeScene({
      width: 99999,
      height: 1,
      duration: 120,
      fps: 240,
      grain: 2,
      seed: 42.8,
      bgGradient: { type: 'radial', from: '#000000', to: 'rgba(255, 255, 255, 0.5)', angle: 45.4321 },
      entities: [],
    });

    expect(next).toMatchObject({
      width: 7680,
      height: 16,
      duration: 60,
      fps: 60,
      grain: 0.2,
      seed: 43,
      bgGradient: { type: 'radial', from: '#000000', to: 'rgba(255, 255, 255, 0.5)', angle: 45.432 },
    });
  });

  it('drops unknown entity types and sanitizes unsafe imported entity fields', () => {
    const next = sanitizeScene({
      width: 1080,
      height: 1920,
      duration: 3,
      entities: [
        { id: 'bad', type: 'widget', x: 1, y: 2 },
        {
          id: 'motion',
          type: 'circle',
          x: Number.NaN,
          y: Infinity,
          in: -2,
          out: 9,
          opacity: Number.NaN,
          blend: 'copy',
          radius: 40,
          fill: 'definitely-not-a-color',
          stroke: 'none',
          glowColor: 'also-bad',
          colors: ['#112233', 'nope', 'rgba(1, 2, 3, 0.5)'],
          fillGradient: { from: '#000000', to: 'bad-color' },
          repeat: { count: 999, opacityStep: 5, delay: -1 },
          behaviors: [
            { kind: 'drift', ampX: 12, speed: Number.NaN },
            { kind: 'teleport', speed: 1 },
          ],
          sounds: [
            { effect: 'pop', t: 9, volume: 2, pitch: 0 },
            { effect: 'zap', t: 1 },
          ],
          animations: [
            {
              property: 'x',
              keyframes: [
                { t: 2, value: 200, ease: 'expoOut' },
                { t: -1, value: 100, ease: 'not-real' },
                { t: Number.NaN, value: 300 },
                { t: 1, value: Number.NaN },
              ],
            },
            {
              property: 'children',
              keyframes: [
                { t: 0, value: 'not an array' },
                { t: 1, value: 'still not an array' },
              ],
            },
            {
              property: 'fill',
              keyframes: [
                { t: 0, value: '#000' },
                { t: 1, value: 'bad-color' },
                { t: 2, value: 'rgba(255, 255, 255, 0.5)' },
              ],
            },
            {
              property: 'glowColor',
              keyframes: [
                { t: 0, value: 'none' },
                { t: 1, value: '#FFFFFF' },
              ],
            },
          ],
        },
      ],
    });

    expect(next.entities).toHaveLength(1);
    const entity = next.entities[0];
    expect(entity).toMatchObject({ id: 'motion', type: 'circle', x: 540, y: 960, in: 0, out: 3, radius: 40 });
    expect(entity.opacity).toBeUndefined();
    expect(entity.blend).toBeUndefined();
    expect(entity.fill).toBeUndefined();
    expect(entity.stroke).toBe('none');
    expect(entity.glowColor).toBeUndefined();
    expect(entity.colors).toEqual(['#112233', 'rgba(1, 2, 3, 0.5)']);
    expect(entity.fillGradient).toBeUndefined();
    expect(entity.repeat).toEqual({ count: 240, opacityStep: 1, delay: 0 });
    expect(entity.behaviors).toEqual([{ kind: 'drift', ampX: 12 }]);
    expect(entity.sounds).toEqual([{ effect: 'pop', t: 3, volume: 1, pitch: 0.1 }]);
    expect(entity.animations).toEqual([
      {
        property: 'x',
        keyframes: [
          { t: 0, value: 100 },
          { t: 2, value: 200, ease: 'expoOut' },
        ],
      },
      {
        property: 'fill',
        keyframes: [
          { t: 0, value: '#000' },
          { t: 2, value: 'rgba(255, 255, 255, 0.5)' },
        ],
      },
      {
        property: 'glowColor',
        keyframes: [{ t: 1, value: '#FFFFFF' }],
      },
    ]);
  });

  it('preserves valid entity clip ranges and collapses inverted ranges safely', () => {
    const next = sanitizeScene({
      duration: 8,
      entities: [
        { id: 'late', type: 'circle', in: 2.1234, out: 5.9876 },
        { id: 'bad-range', type: 'circle', in: 6, out: 3 },
      ],
    });

    expect(next.entities[0]).toMatchObject({ id: 'late', in: 2.123, out: 5.988 });
    expect(next.entities[1]).toMatchObject({ id: 'bad-range', in: 6, out: 6 });
  });

  it('preserves valid carried actor ids and drops invalid actor metadata', () => {
    const next = sanitizeScene({
      entities: [
        { id: 'carried', type: 'circle', actorId: ' product-mark ' },
        { id: 'blank', type: 'circle', actorId: '   ' },
        { id: 'numeric', type: 'circle', actorId: 123 },
      ],
    });

    expect(next.entities[0]).toMatchObject({ id: 'carried', actorId: 'product-mark' });
    expect(next.entities[1].actorId).toBeUndefined();
    expect(next.entities[2].actorId).toBeUndefined();
  });

  it('keeps safe image sources and drops remote or executable imports', () => {
    vi.stubGlobal('location', { origin: 'http://localhost:5173' });

    const next = sanitizeScene({
      entities: [
        { id: 'relative', type: 'image', src: '/uploads/logo.png' },
        { id: 'same-origin', type: 'image', src: 'http://localhost:5173/assets/logo.png' },
        { id: 'data', type: 'image', src: 'data:image/png;base64,AAAA' },
        { id: 'blob', type: 'dotimage', src: 'blob:http://localhost:5173/asset' },
        { id: 'remote', type: 'image', src: 'https://example.com/logo.png' },
        { id: 'script', type: 'image', src: 'javascript:alert(1)' },
        { id: 'html-data', type: 'image', src: 'data:text/html;base64,AAAA' },
        { id: 'protocol-relative', type: 'image', src: '//example.com/logo.png' },
      ],
    });

    expect(next.entities.map((entity) => [entity.id, entity.src])).toEqual([
      ['relative', '/uploads/logo.png'],
      ['same-origin', 'http://localhost:5173/assets/logo.png'],
      ['data', 'data:image/png;base64,AAAA'],
      ['blob', 'blob:http://localhost:5173/asset'],
      ['remote', undefined],
      ['script', undefined],
      ['html-data', undefined],
      ['protocol-relative', undefined],
    ]);
  });

  it('sanitizes group children in local coordinates and rejects nested groups', () => {
    const next = sanitizeScene({
      entities: [
        {
          id: 'group',
          type: 'group',
          x: 200,
          y: 300,
          children: [
            { id: 'child', type: 'rect', w: 100 },
            { id: 'child', type: 'text', text: 'Safe', x: 20, y: 30 },
            { id: 'nested', type: 'group', children: [{ type: 'circle' }] },
          ],
        },
      ],
    });

    expect(next.entities[0].children).toEqual([
      { id: 'child', type: 'rect', x: 0, y: 0, w: 100 },
      { id: 'child-x', type: 'text', x: 20, y: 30, text: 'Safe' },
    ]);
  });
});
