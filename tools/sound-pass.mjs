/**
 * Sound pass for the launch film: guarantee audible typewriter ticks.
 *
 * The auto-soundtrack DOES derive a per-character tick for typewriter text, but
 * this motion-dense film overflows MAX_CUES (120) and restrain() keeps the
 * loudest, dropping the quiet (0.22) caption ticks for all but the first.
 * Fix: bake EXPLICIT ticks (slightly louder, sensibly spaced) onto each
 * typewriter caption so they survive the cap and read as crisp typing. An
 * entity with an explicit `sounds` array is skipped by auto-derivation.
 *
 *   node tools/sound-pass.mjs marketing/motif-launch.motif.json
 */
import { readFileSync, writeFileSync } from 'fs';

const path = process.argv[2];
const scene = JSON.parse(readFileSync(path, 'utf8'));
const byId = Object.fromEntries(scene.entities.map((e) => [e.id, e]));

const CAPTIONS = ['b1-caption', 'b2-caption', 'b3-caption', 'b4-caption', 'b5-caption'];
const MAX_TICKS = 12; // a crisp typing rhythm, not one-per-char machine-gun
const VOL = 0.34;

function progressRange(e) {
  const tr = (e.animations || []).find((a) => a.property === 'progress');
  if (!tr || !tr.keyframes || tr.keyframes.length < 2) return null;
  const k = tr.keyframes;
  return [k[0].t, k[k.length - 1].t];
}

const report = [];
for (const id of CAPTIONS) {
  const e = byId[id];
  if (!e) { report.push(`${id}: MISSING`); continue; }
  const r = progressRange(e);
  if (!r) { report.push(`${id}: no progress track`); continue; }
  const [t0, t1] = r;
  const n = Math.min((e.text || '').length, MAX_TICKS);
  const cues = [];
  for (let i = 0; i < n; i++) {
    const f = n === 1 ? 0 : i / (n - 1);
    cues.push({
      effect: 'tick',
      t: Math.round((t0 + (t1 - t0) * f) * 1000) / 1000,
      volume: VOL,
      pitch: Math.round((1 + (i % 3) * 0.05) * 100) / 100,
    });
  }
  e.sounds = cues;
  report.push(`${id}: ${n} ticks ${t0}->${t1}s @vol ${VOL}`);
}

writeFileSync(path, JSON.stringify(scene, null, 2));
console.log(report.join('\n'));
