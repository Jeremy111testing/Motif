import { describe, expect, it, vi } from 'vitest';
import { sanitizeScene } from '../engine/sceneSanitizer';
import { buildIntakeReceipt } from './importReceipt';

describe('import intake receipts', () => {
  it('reports meaningful sanitizer repairs and post-intake Doctor status', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-14T18:30:00Z'));
    const dirty = {
      name: 'Dirty import',
      width: 99999,
      height: 90,
      duration: 3,
      fps: 120,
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
          sounds: [{ effect: 'pop', t: 9, volume: 2 }],
          animations: [{ property: 'x', keyframes: [{ t: 4, value: 40 }, { t: 1, value: 10 }] }],
        },
        { id: 'headline', name: 'Unsafe image', type: 'image', x: 20, y: 20, src: 'https://example.com/remote.png' },
      ],
    };

    const scene = sanitizeScene(dirty);
    const receipt = buildIntakeReceipt(dirty, scene, {
      source: 'open',
      file: { name: 'dirty.motif.json', size: 1234 },
    });

    expect(scene).toMatchObject({ name: 'Dirty import', width: 7680, fps: 60 });
    expect(scene.entities.map((entity) => entity.id)).toEqual(['headline', 'headline-x']);
    expect(scene.entities[0].sounds).toEqual([{ effect: 'pop', t: 3, volume: 1 }]);
    expect(receipt).toMatchObject({
      schema: 'motif.intakeReceipt.v1',
      source: 'open',
      file: { name: 'dirty.motif.json', size: 1234 },
      sanitizer: { status: 'repaired' },
      rawDoctor: { ok: false },
      doctor: { status: 'warned' },
    });
    expect(receipt.sanitizer.totalChanges).toBeGreaterThan(0);
    expect(receipt.sanitizer.changes.map((change) => change.message)).toEqual(
      expect.arrayContaining([
        'Scene width was clamped to export-safe bounds.',
        'Frame rate was clamped to export-safe bounds.',
        'Sound cue time was clamped to the scene duration.',
      ])
    );
    expect(receipt.label).toContain('Intake check:');
    expect(receipt.repairQueue.some((item) => item.kind === 'safe-area.text.fit')).toBe(true);
    vi.useRealTimers();
  });

  it('keeps a fully specified clean scene receipt quiet', () => {
    const clean = {
      name: 'Clean import',
      width: 160,
      height: 90,
      duration: 3,
      fps: 30,
      background: '#101014',
      entities: [{ id: 'dot', type: 'circle', x: 80, y: 45, radius: 10 }],
    };

    const receipt = buildIntakeReceipt(clean, sanitizeScene(clean), { source: 'open', importedAt: 42 });

    expect(receipt).toMatchObject({
      label: 'Intake check: Clean',
      sanitizer: { status: 'unchanged', totalChanges: 0 },
      doctor: { status: 'clean', ok: true, summary: { total: 0 } },
      repairQueue: [],
      importedAt: 42,
    });
  });
});
