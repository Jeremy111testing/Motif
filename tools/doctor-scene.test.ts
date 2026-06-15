import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';

const execFileAsync = promisify(execFile);
const cwd = process.cwd();

describe('motif doctor CLI', () => {
  it('prints JSON and exits 0 for a clean scene', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'motif-doctor-clean-'));
    try {
      const scenePath = path.join(root, 'clean.motif.json');
      await writeFile(
        scenePath,
        JSON.stringify({
          name: 'Clean CLI Scene',
          width: 160,
          height: 90,
          duration: 4,
          fps: 30,
          background: '#101014',
          entities: [{ id: 'title', name: 'Title', type: 'text', x: 80, y: 45, text: 'OK', fontSize: 24, fill: '#FFFFFF' }],
        })
      );

      const result = await execFileAsync(process.execPath, ['tools/motif.mjs', 'doctor', scenePath, '--json'], {
        cwd,
        timeout: 60_000,
      });
      const report = JSON.parse(result.stdout);

      expect(report).toMatchObject({
        schema: 'motif.sceneDoctor.v1',
        ok: true,
        summary: { total: 0, errors: 0, warnings: 0, infos: 0 },
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 60_000);

  it('exits 1 on doctor errors while preserving machine-readable stdout', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'motif-doctor-errors-'));
    try {
      const scenePath = path.join(root, 'trouble.motif.json');
      await writeFile(
        scenePath,
        JSON.stringify({
          name: 'Trouble CLI Scene',
          width: 160,
          height: 90,
          duration: 2,
          fps: 30,
          background: '#101014',
          entities: [
            {
              id: 'late-title',
              name: 'Late title',
              type: 'text',
              x: 8,
              y: 10,
              text: 'LOW',
              fontSize: 16,
              fill: '#101014',
              animations: [{ property: 'opacity', keyframes: [{ t: 2.5, value: 1 }] }],
              sounds: [{ effect: 'pop', t: 2.4 }],
            },
          ],
        })
      );

      await expect(execFileAsync(process.execPath, ['tools/motif.mjs', 'doctor', scenePath, '--json'], { cwd, timeout: 60_000 })).rejects.toMatchObject({
        stdout: expect.stringContaining('"ok": false'),
      });
      const failed = await execFileAsync(process.execPath, ['tools/motif.mjs', 'doctor', scenePath, '--json'], {
        cwd,
        timeout: 60_000,
      }).catch((error: { stdout: string }) => error);
      const report = JSON.parse(failed.stdout);

      expect(report.diagnostics.map((diagnostic: { code: string }) => diagnostic.code)).toEqual(
        expect.arrayContaining(['keyframe.out-of-range', 'sound.out-of-range', 'contrast.text', 'safe-area.text'])
      );
      expect(await readFile(scenePath, 'utf8')).toContain('Trouble CLI Scene');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 60_000);
});
