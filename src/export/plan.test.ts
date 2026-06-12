import { describe, expect, it } from 'vitest';
import { exportFilename, exportSlug, planFrames, resolveExportArtifactPlan, resolveFitTransform, resolveMp4Size, resolveOutputSize } from './plan';
import type { Scene } from '../engine/types';

const scene: Scene = {
  name: 'Export plan test',
  width: 1920,
  height: 1080,
  duration: 2,
  fps: 60,
  background: '#0A0A0B',
  entities: [],
};

describe('export planning', () => {
  it('plans one-pass exports at deterministic frame times', () => {
    const plan = planFrames(scene, 30, false);

    expect(plan.total).toBe(60);
    expect(plan.timeAt(0)).toBe(0);
    expect(plan.timeAt(30)).toBe(1);
    expect(plan.timeAt(59)).toBeCloseTo(59 / 30);
  });

  it('plans bounce-loop exports forward then backward without stretching time', () => {
    const plan = planFrames(scene, 30, true);

    expect(plan.total).toBe(120);
    expect(plan.timeAt(0)).toBe(0);
    expect(plan.timeAt(60)).toBe(2);
    expect(plan.timeAt(61)).toBeCloseTo(59 / 30);
    expect(plan.timeAt(119)).toBeCloseTo(1 / 30);
  });

  it('resolves scaled native output and fixed destination output', () => {
    expect(resolveOutputSize(scene, 0.5)).toEqual({ width: 960, height: 540 });
    expect(resolveOutputSize(scene, 1, { width: 1080, height: 1920, fit: 'contain' })).toEqual({
      width: 1080,
      height: 1920,
    });
  });

  it('rounds MP4 output down to even dimensions', () => {
    const oddScene = { ...scene, width: 101, height: 57 };

    expect(resolveMp4Size(oddScene, 1)).toEqual({ width: 100, height: 56 });
    expect(resolveMp4Size(scene, 1, { width: 1081, height: 1919, fit: 'contain' })).toEqual({
      width: 1080,
      height: 1918,
    });
  });

  it('computes contain and cover transforms without aspect distortion', () => {
    const contain = resolveFitTransform(scene, 1080, 1920, 'contain');
    const cover = resolveFitTransform(scene, 1080, 1920, 'cover');

    expect(contain).toEqual({ scale: 0.5625, x: 0, y: 656.25 });
    expect(cover.scale).toBeCloseTo(1.7777777778);
    expect(cover.x).toBeCloseTo(-1166.6666667);
    expect(cover.y).toBe(0);
  });

  it('creates artifact plans that match export dimensions and durations', () => {
    expect(resolveExportArtifactPlan({ scene, format: 'mp4', scale: 1, fps: 30, loop: false })).toMatchObject({
      filename: 'export-plan-test.mp4',
      width: 1920,
      height: 1080,
      fps: 30,
      frames: 60,
      duration: 2,
      kind: 'video',
    });
    expect(
      resolveExportArtifactPlan({
        scene,
        format: 'mp4',
        scale: 1,
        fps: 30,
        loop: true,
        output: { width: 1081, height: 1919, fit: 'contain' },
      })
    ).toMatchObject({
      width: 1080,
      height: 1918,
      frames: 120,
      duration: 4,
      loop: true,
      fit: 'contain',
    });
    expect(resolveExportArtifactPlan({ scene, format: 'png-seq', scale: 0.5, fps: 60, loop: true })).toMatchObject({
      filename: 'export-plan-test-frames.zip',
      width: 960,
      height: 540,
      frames: 240,
      duration: 4,
      kind: 'png-sequence',
    });
    expect(resolveExportArtifactPlan({ scene, format: 'png', scale: 1, fps: 30, loop: false, time: 1.25 })).toMatchObject({
      filename: 'export-plan-test-1.25s.png',
      width: 1920,
      height: 1080,
      kind: 'png',
    });
    expect(resolveExportArtifactPlan({ scene, format: 'json', scale: 1, fps: 30, loop: true })).toMatchObject({
      filename: 'export-plan-test.motif.json',
      kind: 'json',
      loop: false,
    });
  });

  it('creates download filenames for every export family', () => {
    expect(exportSlug('  Launch / Reveal!!  ')).toBe('launch-reveal');
    expect(exportFilename(scene, 'png', 1.25)).toBe('export-plan-test-1.25s.png');
    expect(exportFilename(scene, 'json')).toBe('export-plan-test.motif.json');
    expect(exportFilename(scene, 'webm')).toBe('export-plan-test.webm');
  });
});
