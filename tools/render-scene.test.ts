import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';

const execFileAsync = promisify(execFile);
const cwd = process.cwd();

function expectPng(bytes: Buffer) {
  expect([...bytes.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
}

describe('motif render CLI', () => {
  it('preflights unsupported video capabilities with actionable errors', async () => {
    const { assertVideoCapabilities } = await import('./render-scene.mjs');

    expect(() =>
      assertVideoCapabilities('mp4', {
        videoEncoder: false,
        h264High: false,
        h264Main: false,
      })
    ).toThrow('Headless MP4 export needs Chromium WebCodecs H.264 support');

    expect(() =>
      assertVideoCapabilities('webm', {
        mediaRecorder: true,
        canvasCaptureStream: false,
        webm: true,
        webmVp8: false,
        webmVp9: false,
      })
    ).toThrow('Headless WebM export needs MediaRecorder with WebM canvas capture support');
  });

  it('classifies and enforces headless video audio truth deterministically', async () => {
    const { assertAudioExpectation, classifyAudioStatus } = await import('./render-scene.mjs');

    const webmWithCues = classifyAudioStatus({ format: 'webm', capabilities: {}, cueCount: 1 });
    expect(webmWithCues).toMatchObject({
      expected: true,
      included: false,
      cueCount: 1,
      reason: 'webm-video-only-v1',
    });
    expect(() => assertAudioExpectation('webm', webmWithCues, 'strict')).toThrow('Pass --video-only');
    expect(assertAudioExpectation('webm', webmWithCues, 'video-only')).toMatchObject({
      policy: 'video-only',
      expected: true,
      included: false,
    });

    const silentMp4 = classifyAudioStatus({ format: 'mp4', capabilities: {}, cueCount: 0 });
    expect(assertAudioExpectation('mp4', silentMp4, 'strict')).toMatchObject({
      expected: false,
      included: false,
      policy: 'strict',
      reason: 'no-effective-cues',
    });

    const missingAac = classifyAudioStatus({
      format: 'mp4',
      capabilities: { audioEncoder: true, aac: false, offlineAudioContext: true },
      cueCount: 2,
    });
    expect(() => assertAudioExpectation('mp4', missingAac, 'strict')).toThrow('could not include AAC audio');

    expect(
      assertAudioExpectation(
        'mp4',
        classifyAudioStatus({
          format: 'mp4',
          capabilities: { audioEncoder: true, aac: true, offlineAudioContext: true },
          cueCount: 2,
          loop: true,
        }),
        'strict'
      )
    ).toMatchObject({
      expected: true,
      included: true,
      codec: 'aac',
      policy: 'strict',
      reason: null,
      loop: true,
    });
  });

  it('rejects MP4 audio claims that are missing from parsed artifact metadata', async () => {
    const { verifyVideoArtifactMetadata } = await import('./render-scene.mjs');

    expect(
      verifyVideoArtifactMetadata(
        'mp4',
        { included: true },
        { container: 'mp4', videoCodec: 'avc1', audioCodec: 'mp4a', width: 160, height: 90, durationSeconds: 0.4 }
      )
    ).toEqual({ videoCodec: 'avc1', audioCodec: 'mp4a', width: 160, height: 90, durationSeconds: 0.4 });

    expect(() =>
      verifyVideoArtifactMetadata(
        'mp4',
        { included: true },
        { container: 'mp4', videoCodec: 'avc1', audioCodec: null, width: 160, height: 90, durationSeconds: 0.4 }
      )
    ).toThrow('expected AAC/mp4a audio');

    expect(
      verifyVideoArtifactMetadata(
        'mp4',
        { included: false, reason: 'no-effective-cues' },
        { container: 'mp4', videoCodec: 'avc1', audioCodec: null, width: 160, height: 90, durationSeconds: 0.4 }
      )
    ).toMatchObject({ audioCodec: null, videoCodec: 'avc1' });
  });

  it('documents headless video formats in help output', async () => {
    const result = await execFileAsync(process.execPath, ['tools/motif.mjs', 'render', '--help'], {
      cwd,
      timeout: 60_000,
    });

    expect(result.stdout).toContain('--format <format>');
    expect(result.stdout).toContain('png-seq (default), webm, or mp4');
    expect(result.stdout).toContain('--video-only');
    expect(result.stdout).toContain('Video output writes a .webm or .mp4 file');
  }, 60_000);

  it('renders PNG frames, a contact sheet, and a manifest without opening the studio UI', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'motif-render-'));
    try {
      const scenePath = path.join(root, 'clip-proof.motif.json');
      const outDir = path.join(root, 'out');
      await writeFile(
        scenePath,
        JSON.stringify({
          name: 'CLI clip proof',
          width: 160,
          height: 90,
          duration: 4,
          fps: 30,
          background: '#101014',
          audio: { auto: false },
          entities: [
            {
              id: 'coral-dot',
              name: 'Coral dot',
              type: 'circle',
              x: 80,
              y: 45,
              radius: 18,
              fill: '#FF3366',
              in: 1,
              out: 2,
              animations: [{ property: 'opacity', keyframes: [{ t: 1.4, value: 1 }] }],
            },
          ],
        })
      );

      const result = await execFileAsync(
        process.execPath,
        ['tools/motif.mjs', 'render', scenePath, '--out', outDir, '--times', '0.5,1.5,2.5', '--sheet-cols', '3'],
        { cwd, timeout: 60_000 }
      );

      expect(result.stdout).toContain('Rendered 3 PNG frames');
      const before = await readFile(path.join(outDir, 'frames', 'frame_00001.png'));
      const during = await readFile(path.join(outDir, 'frames', 'frame_00002.png'));
      const after = await readFile(path.join(outDir, 'frames', 'frame_00003.png'));
      const sheet = await readFile(path.join(outDir, 'contact-sheet.png'));
      const manifest = JSON.parse(await readFile(path.join(outDir, 'manifest.json'), 'utf8'));

      expectPng(before);
      expectPng(during);
      expectPng(after);
      expectPng(sheet);
      expect(before.equals(after)).toBe(true);
      expect(during.equals(before)).toBe(false);
      expect(manifest).toMatchObject({
        schema: 'motif.render.manifest.v1',
        format: 'png-seq',
        kind: 'png-sequence',
        frames: 3,
        frameCount: 3,
        framePattern: 'frames/frame_%05d.png',
        contactSheet: { filename: 'contact-sheet.png' },
        receipt: {
          schema: 'motif.exportReceipt.v1',
          status: 'clean',
          label: 'Doctor check: Clean',
          doctor: { ok: true, summary: { total: 0, errors: 0, warnings: 0, infos: 0 } },
        },
        doctorReport: {
          ok: true,
          summary: { total: 0, errors: 0, warnings: 0, infos: 0 },
        },
        renderer: 'headless-chromium-vite',
      });
      expect(manifest.frameFiles.map((frame: { filename: string; time: number }) => [frame.filename, frame.time])).toEqual([
        ['frames/frame_00001.png', 0.5],
        ['frames/frame_00002.png', 1.5],
        ['frames/frame_00003.png', 2.5],
      ]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 60_000);

  it('rejects non-empty output directories so stale frames cannot pass review', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'motif-render-dirty-'));
    try {
      const scenePath = path.join(root, 'scene.motif.json');
      const outDir = path.join(root, 'out');
      await mkdir(outDir);
      await writeFile(path.join(outDir, 'stale.png'), 'not from this render');
      await writeFile(
        scenePath,
        JSON.stringify({
          name: 'Dirty output guard',
          width: 40,
          height: 40,
          duration: 1,
          background: '#101014',
          entities: [],
        })
      );

      await expect(
        execFileAsync(process.execPath, ['tools/motif.mjs', 'render', scenePath, '--out', outDir, '--frames', '1'], {
          cwd,
          timeout: 60_000,
        })
      ).rejects.toMatchObject({
        stderr: expect.stringContaining('Output directory is not empty'),
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 60_000);

  it('rejects unsupported video formats and png-only sampling options', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'motif-render-format-'));
    try {
      const scenePath = path.join(root, 'scene.motif.json');
      const outDir = path.join(root, 'out');
      await writeFile(
        scenePath,
        JSON.stringify({
          name: 'Format guard',
          width: 40,
          height: 40,
          duration: 1,
          background: '#101014',
          entities: [],
        })
      );

      await expect(
        execFileAsync(process.execPath, ['tools/motif.mjs', 'render', scenePath, '--out', outDir, '--format', 'gif'], {
          cwd,
          timeout: 60_000,
        })
      ).rejects.toMatchObject({
        stderr: expect.stringContaining('--format must be png-seq, webm, or mp4'),
      });

      await expect(
        execFileAsync(
          process.execPath,
          ['tools/motif.mjs', 'render', scenePath, '--out', outDir, '--format', 'webm', '--times', '0,0.5'],
          { cwd, timeout: 60_000 }
        )
      ).rejects.toMatchObject({
        stderr: expect.stringContaining('--times is only supported with --format png-seq'),
      });

      await expect(
        execFileAsync(process.execPath, ['tools/motif.mjs', 'render', scenePath, '--out', outDir, '--video-only'], {
          cwd,
          timeout: 60_000,
        })
      ).rejects.toMatchObject({
        stderr: expect.stringContaining('--video-only is only supported with --format webm or mp4'),
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 60_000);
});
