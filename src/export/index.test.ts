import { unzipSync, strFromU8 } from 'fflate';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Scene } from '../engine/types';

const scene: Scene = {
  name: 'Export Result',
  width: 640,
  height: 360,
  duration: 2,
  fps: 30,
  background: '#0A0A0B',
  entities: [],
};

describe('parseImportedScene', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => undefined,
      removeItem: () => undefined,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('migrates minimal motif json into a usable scene', async () => {
    const { parseImportedScene } = await import('./index');
    const scene = parseImportedScene(`{
      "entities": [
        { "type": "circle", "radius": 80, "fill": "#D97757" }
      ]
    }`);

    expect(scene.width).toBe(1920);
    expect(scene.height).toBe(1080);
    expect(scene.entities[0]).toMatchObject({ id: 'entity-1', x: 960, y: 540 });
  });

  it('rejects files without a scene entity array', async () => {
    const { parseImportedScene } = await import('./index');
    expect(() => parseImportedScene('{ "name": "Nope" }')).toThrow('Scene has no entities array');
  });

  it('returns actual download metadata for JSON exports', async () => {
    vi.useFakeTimers();
    const clicks: string[] = [];
    const revokeObjectURL = vi.fn();
    let capturedJson: Blob | null = null;
    const createObjectURL = vi.fn((blob: Blob) => {
      capturedJson = blob;
      return 'blob:motif-json';
    });
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    vi.stubGlobal('document', {
      createElement: (tag: string) => {
        expect(tag).toBe('a');
        return {
          href: '',
          download: '',
          click() {
            clicks.push(this.download);
          },
        };
      },
    });

    const { exportJSON, parseImportedScene } = await import('./index');
    const result = exportJSON(scene);

    expect(result).toMatchObject({
      filename: 'export-result.motif.json',
      mimeType: 'application/json',
      format: 'json',
      kind: 'json',
      size: expect.any(Number),
    });
    expect(result.size).toBeGreaterThan(20);
    expect(clicks).toEqual(['export-result.motif.json']);
    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(capturedJson).not.toBeNull();
    const reopened = parseImportedScene(await capturedJson!.text());
    expect(reopened).toMatchObject({
      name: 'Export Result',
      width: 640,
      height: 360,
      duration: 2,
      fps: 30,
      background: '#0A0A0B',
    });
    vi.advanceTimersByTime(5000);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:motif-json');
  });

  it('rejects invalid imported files instead of treating them as cancel', async () => {
    const fileInput: {
      type?: string;
      accept?: string;
      files?: Array<{ text: () => Promise<string> }>;
      onchange?: () => Promise<void> | void;
      click: ReturnType<typeof vi.fn>;
    } = {
      files: [{ text: async () => '{ "name": "Not a scene" }' }],
      click: vi.fn(),
    };
    vi.stubGlobal('document', {
      createElement: (tag: string) => {
        expect(tag).toBe('input');
        return fileInput;
      },
    });

    const { importJSON } = await import('./index');
    const promise = importJSON();
    await fileInput.onchange?.();

    await expect(promise).rejects.toThrow('Could not open Motif JSON: Scene has no entities array');
    expect(fileInput.click).toHaveBeenCalledOnce();
  });

  it('returns actual download metadata for PNG exports', async () => {
    vi.useFakeTimers();
    const clicks: string[] = [];
    const revokeObjectURL = vi.fn();
    const createObjectURL = vi.fn(() => 'blob:motif-png');
    const fillRect = vi.fn();
    const save = vi.fn();
    const restore = vi.fn();
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        save,
        restore,
        fillRect,
        set globalCompositeOperation(_value: string) {},
        set globalAlpha(_value: number) {},
        set shadowBlur(_value: number) {},
        set fillStyle(_value: string) {},
      }),
      toBlob(callback: (blob: Blob | null) => void, type: string) {
        callback(new Blob(['png-bytes'], { type }));
      },
    };
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    vi.stubGlobal('document', {
      createElement: (tag: string) => {
        if (tag === 'canvas') return canvas;
        expect(tag).toBe('a');
        return {
          href: '',
          download: '',
          click() {
            clicks.push(this.download);
          },
        };
      },
    });

    const { exportPNG } = await import('./index');
    const result = await exportPNG(scene, 1.25);

    expect(canvas.width).toBe(640);
    expect(canvas.height).toBe(360);
    expect(result).toMatchObject({
      filename: 'export-result-1.25s.png',
      mimeType: 'image/png',
      format: 'png',
      kind: 'png',
      width: 640,
      height: 360,
      size: 9,
    });
    expect(clicks).toEqual(['export-result-1.25s.png']);
    expect(createObjectURL).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(5000);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:motif-png');
  });

  it('rejects MP4 exports when WebCodecs is unavailable', async () => {
    vi.stubGlobal('VideoEncoder', undefined);

    const { exportMP4 } = await import('./index');

    await expect(
      exportMP4({
        scene,
        scale: 1,
        fps: 30,
        loop: false,
        onProgress: () => undefined,
      })
    ).rejects.toThrow('MP4 export needs a Chromium-based browser');
  });

  it('returns metadata and a manifest for PNG sequence exports', async () => {
    vi.useFakeTimers();
    const clicks: string[] = [];
    const revokeObjectURL = vi.fn();
    let capturedZip: Blob | null = null;
    const createObjectURL = vi.fn((blob: Blob) => {
      capturedZip = blob;
      return 'blob:motif-zip';
    });
    const sequenceContext = {
      save: vi.fn(),
      restore: vi.fn(),
      scale: vi.fn(),
      fillRect: vi.fn(),
      clearRect: vi.fn(),
      set globalCompositeOperation(_value: string) {},
      set globalAlpha(_value: number) {},
      set shadowBlur(_value: number) {},
      set fillStyle(_value: string) {},
    } as Record<string, unknown>;
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => sequenceContext,
      toBlob(callback: (blob: Blob | null) => void, type: string) {
        callback(new Blob(['fake-png'], { type }));
      },
    };
    sequenceContext.canvas = canvas;
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    vi.stubGlobal('document', {
      createElement: (tag: string) => {
        if (tag === 'canvas') return canvas;
        expect(tag).toBe('a');
        return {
          href: '',
          download: '',
          click() {
            clicks.push(this.download);
          },
        };
      },
    });
    const tinyScene = { ...scene, duration: 1 };
    const progress: number[] = [];

    const { exportPNGSequence } = await import('./index');
    const result = await exportPNGSequence({
      scene: tinyScene,
      scale: 0.5,
      fps: 1,
      loop: false,
      onProgress: (value) => progress.push(value),
    });

    expect(result).toMatchObject({
      filename: 'export-result-frames.zip',
      format: 'png-seq',
      kind: 'png-sequence',
      width: 320,
      height: 180,
      fps: 1,
      frames: 1,
      duration: 1,
      mimeType: 'application/zip',
    });
    expect(result.size).toBeGreaterThan(0);
    expect(progress).toEqual([1]);
    expect(clicks).toEqual(['export-result-frames.zip']);
    expect(capturedZip).not.toBeNull();
    const zip = unzipSync(new Uint8Array(await capturedZip!.arrayBuffer()));
    expect(Object.keys(zip).sort()).toEqual(['frame_00001.png', 'manifest.json']);
    const manifest = JSON.parse(strFromU8(zip['manifest.json']));
    expect(manifest).toMatchObject({
      format: 'png-seq',
      kind: 'png-sequence',
      name: 'Export Result',
      filename: 'export-result-frames.zip',
      fps: 1,
      frames: 1,
      width: 320,
      height: 180,
      duration: 1,
      loop: false,
      transparent: false,
      framePattern: 'frame_%05d.png',
      source: {
        width: 640,
        height: 360,
        duration: 1,
        fps: 30,
        background: '#0A0A0B',
      },
      output: {
        width: 320,
        height: 180,
        fit: 'native',
        scale: 0.5,
      },
      receipt: {
        schema: 'motif.exportReceipt.v1',
        status: 'clean',
        label: 'Doctor check: Clean',
        doctor: { ok: true, summary: { total: 0, errors: 0, warnings: 0, infos: 0 } },
      },
    });
    vi.advanceTimersByTime(10000);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:motif-zip');
  });
});
