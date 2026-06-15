import { describe, expect, it, vi } from 'vitest';
import type { Scene } from './engine/types';
import {
  BRAND_KIT_PACK_SCHEMA,
  BRAND_KIT_KEY,
  applyBrandKitToScene,
  brandKitFilename,
  captureBrandKitFromScene,
  loadBrandKit,
  normalizeBrandHexColor,
  parseBrandKitPack,
  saveBrandKit,
  saveBrandLogo,
  sanitizeBrandPalette,
  sanitizeBrandKitProfile,
  serializeBrandKitPack,
} from './brandKit';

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
    clear: () => data.clear(),
    dump: () => Object.fromEntries(data),
  };
}

const scene: Scene = {
  name: 'Brand scene',
  width: 1920,
  height: 1080,
  duration: 6,
  fps: 60,
  background: '#111111',
  palette: ['#111111', '#D97757', '#F2F2F2'],
  entities: [
    { id: 'logo', name: 'Logo', type: 'image', x: 100, y: 100, w: 160, logoSlot: true, src: 'old-logo' },
    { id: 'headline', name: 'Headline', type: 'text', x: 960, y: 420, text: 'Launch', font: 'sans', fontSize: 84, weight: 700, fill: '#F2F2F2' },
    {
      id: 'group',
      name: 'Caption group',
      type: 'group',
      x: 960,
      y: 640,
      children: [
        { id: 'caption', name: 'Caption', type: 'text', x: 0, y: 0, text: 'Proof point', font: 'sans', fontSize: 28, fill: '#D97757' },
      ],
    },
  ],
};

describe('brand palette helpers', () => {
  it('normalizes typed hex colors for brand palette editing', () => {
    expect(normalizeBrandHexColor(' ff3366 ')).toBe('#FF3366');
    expect(normalizeBrandHexColor('#0a0a0b')).toBe('#0A0A0B');
    expect(normalizeBrandHexColor('#BADHEX')).toBeNull();
  });

  it('dedupes, caps, and falls back to a valid brand palette', () => {
    const colors = sanitizeBrandPalette(
      ['#ff3366', 'ff3366', '#0a0a0b', '#111111', '#222222', '#333333', '#444444', '#555555', '#666666', '#777777', '#888888'],
      ['#FFFFFF']
    );

    expect(colors).toEqual(['#FF3366', '#0A0A0B', '#111111', '#222222', '#333333', '#444444', '#555555', '#666666', '#777777', '#888888']);
    expect(sanitizeBrandPalette(['nope'], ['ededed'])).toEqual(['#EDEDED']);
  });
});

describe('brand kit persistence', () => {
  it('saves, loads, and sanitizes one local profile', () => {
    const storage = mockStorage();
    const saved = saveBrandKit(
      sanitizeBrandKitProfile({
        name: '  Signal Labs  ',
        logo: 'data:image/png;base64,logo',
        palette: ['#ff3366', '#BADHEX', '#ff3366', '#0a0a0b'],
        headingFont: 'serif',
        bodyFont: 'nope',
      }),
      storage
    );

    expect(saved).toMatchObject({
      name: 'Signal Labs',
      logo: 'data:image/png;base64,logo',
      palette: ['#FF3366', '#0A0A0B'],
      headingFont: 'serif',
      bodyFont: 'sans',
    });
    expect(loadBrandKit(storage)).toMatchObject(saved);
  });

  it('keeps Home logo uploads synced with the local brand profile', () => {
    const storage = mockStorage({
      [BRAND_KIT_KEY]: JSON.stringify({
        name: 'Signal Labs',
        palette: ['#111111'],
        headingFont: 'mono',
        bodyFont: 'sans',
        updatedAt: 1,
      }),
    });

    const saved = saveBrandLogo('data:image/png;base64,next', storage);

    expect(saved.logo).toBe('data:image/png;base64,next');
    expect(loadBrandKit(storage)?.logo).toBe('data:image/png;base64,next');
  });

  it('captures palette, logo, and font tokens from the current scene', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-13T00:00:00Z'));
    const profile = captureBrandKitFromScene(scene, 'data:image/png;base64,logo', {
      name: 'DeckCo',
      headingFont: 'serif',
      bodyFont: 'mono',
    });

    expect(profile).toMatchObject({
      name: 'DeckCo',
      logo: 'data:image/png;base64,logo',
      palette: ['#111111', '#D97757', '#F2F2F2'],
      headingFont: 'serif',
      bodyFont: 'mono',
    });
    vi.useRealTimers();
  });
});

describe('brand kit share packs', () => {
  it('serializes a sanitized single-profile .motif-kit.json pack', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-14T12:00:00Z'));

    const result = serializeBrandKitPack({
      name: 'Signal Labs',
      logo: 'data:image/png;base64,ZmFrZQ==',
      palette: ['#ff3366', '#0a0a0b'],
      headingFont: 'serif',
      bodyFont: 'mono',
      updatedAt: 1,
    });

    expect(brandKitFilename(result.profile)).toBe('signal-labs.motif-kit.json');
    expect(result.filename).toBe('signal-labs.motif-kit.json');
    expect(result.pack).toMatchObject({
      schema: BRAND_KIT_PACK_SCHEMA,
      exportedAt: Date.parse('2026-06-14T12:00:00Z'),
      profile: {
        name: 'Signal Labs',
        palette: ['#FF3366', '#0A0A0B'],
        headingFont: 'serif',
        bodyFont: 'mono',
        logo: { kind: 'data-image', mimeType: 'image/png' },
      },
    });
    expect(JSON.parse(result.text)).toEqual(result.pack);
    expect(result.receipt).toMatchObject({
      action: 'export',
      status: 'clean',
      filename: 'signal-labs.motif-kit.json',
      profile: { colorCount: 2, logo: 'included' },
    });

    vi.useRealTimers();
  });

  it('imports a pack with capped repairs and strict portable logo rules', () => {
    const result = parseBrandKitPack(
      JSON.stringify({
        schema: BRAND_KIT_PACK_SCHEMA,
        profile: {
          name: '  ShareCo  ',
          palette: ['ff3366', '#ff3366', 'bad', '#0a0a0b'],
          fonts: { heading: 'display', body: 'mono' },
          logo: { kind: 'data-image', mimeType: 'image/svg+xml', src: 'data:image/svg+xml;base64,PHN2Zz4=' },
          unknown: true,
        },
      }),
      { filename: 'shareco.motif-kit.json', fileSize: 2048, importedAt: 42 }
    );

    expect(result.profile).toMatchObject({
      name: 'ShareCo',
      palette: ['#FF3366', '#0A0A0B'],
      headingFont: 'sans',
      bodyFont: 'mono',
      updatedAt: 42,
    });
    expect(result.profile.logo).toBeUndefined();
    expect(result.receipt).toMatchObject({
      action: 'import',
      status: 'repaired',
      filename: 'shareco.motif-kit.json',
      fileSize: 2048,
      profile: { colorCount: 2, headingFont: 'sans', bodyFont: 'mono', logo: 'omitted' },
    });
    expect(result.receipt.changes.map((change) => change.kind)).toContain('logo.import-omitted');
  });

  it('rejects non-kit JSON and packs without a usable palette', () => {
    expect(() => parseBrandKitPack(JSON.stringify(scene))).toThrow(/not a Motif Brand Kit/);
    expect(() =>
      parseBrandKitPack(
        JSON.stringify({
          schema: BRAND_KIT_PACK_SCHEMA,
          profile: { name: 'Empty', palette: ['nope'], headingFont: 'serif', bodyFont: 'mono' },
        })
      )
    ).toThrow(/at least one valid palette color/);
  });
});

describe('applyBrandKitToScene', () => {
  it('applies logo slots, palette remap, and heading/body fonts without a deck schema rewrite', () => {
    const next = applyBrandKitToScene(scene, {
      name: 'Signal Labs',
      logo: 'data:image/png;base64,new-logo',
      palette: ['#0A0A0B', '#FF3366', '#EDEAE3'],
      headingFont: 'serif',
      bodyFont: 'mono',
      updatedAt: 1,
    });

    expect(next.palette).toEqual(['#0A0A0B', '#FF3366', '#EDEAE3']);
    expect(next.background).toBe('#0A0A0B');
    expect(next.entities[0]).toMatchObject({ src: 'data:image/png;base64,new-logo' });
    expect(next.entities[1]).toMatchObject({ font: 'serif', fill: '#EDEAE3' });
    expect(next.entities[2].children?.[0]).toMatchObject({ font: 'mono', fill: '#FF3366' });
  });
});
