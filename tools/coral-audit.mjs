/**
 * Leak audit for the launch film. The engine clamps a track to its FIRST
 * keyframe value before that keyframe (animate.ts evalTrack: `if (t<=kfs[0].t)
 * return kfs[0].value`) and to its LAST value after the last keyframe. So any
 * entity whose first opacity keyframe is > 0 is visible from t=0 (backward
 * leak), and any whose last opacity keyframe is > 0 stays to the end (forward
 * leak). At the two "clean bookends" (opener, close) only that beat's elements
 * should be visible.
 *
 *   node tools/coral-audit.mjs marketing/motif-launch.motif.json
 */
import { readFileSync } from 'fs';
const scene = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const DUR = scene.duration;

function sample(track, t, fallback) {
  if (!track || !track.keyframes || !track.keyframes.length) return fallback;
  const k = track.keyframes;
  if (t <= k[0].t) return k[0].value;            // engine clamps to first
  if (t >= k[k.length - 1].t) return k[k.length - 1].value; // and to last
  for (let i = 0; i < k.length - 1; i++)
    if (t >= k[i].t && t <= k[i + 1].t) {
      const f = (t - k[i].t) / Math.max(1e-6, k[i + 1].t - k[i].t);
      return k[i].value + (k[i + 1].value - k[i].value) * f;
    }
  return fallback;
}
const trackFor = (e, p) => (e.animations || []).find((a) => a.property === p);
const vis = (e, t) => {
  if (sample(trackFor(e, 'opacity'), t, e.opacity ?? 1) <= 0.12) return false;
  if (sample(trackFor(e, 'scale'), t, e.scale ?? 1) <= 0.1) return false;
  // typewriter TEXT renders nothing at progress ~0 (this scene has no cursor);
  // dottext at progress 0 still shows scattered dots, so it stays "visible".
  if (e.type === 'text' && trackFor(e, 'progress') && sample(trackFor(e, 'progress'), t, e.progress ?? 1) < 0.02) return false;
  return true;
};

// 1) bookend visibility — who is on screen at opener (0.5s) and close (42s)?
for (const [label, t, expect] of [['OPENER', 0.5, 'b1-* / hero-1 only'], ['CLOSE', 42.0, 'b6-* / hero-6 only']]) {
  const on = scene.entities.filter((e) => vis(e, t)).map((e) => e.id);
  console.log(`${label} t=${t} (expect ${expect}): ${on.length} -> ${on.join(', ')}`);
}

// 2) structural leak flags
console.log('--- backward leaks (first opacity kf > 0.05 at t > 1.0: visible from t=0) ---');
let bk = 0;
for (const e of scene.entities) {
  const tr = trackFor(e, 'opacity');
  if (tr && tr.keyframes.length && tr.keyframes[0].value > 0.05 && tr.keyframes[0].t > 1.0) {
    console.log(`  ${e.id}: first opacity kf {t:${tr.keyframes[0].t}, v:${tr.keyframes[0].value}}`); bk++;
  }
}
if (!bk) console.log('  none');
console.log('--- forward leaks (last opacity kf > 0.05 before t=' + (DUR - 0.5).toFixed(1) + ': stays to end) ---');
let fw = 0;
for (const e of scene.entities) {
  const tr = trackFor(e, 'opacity');
  if (tr && tr.keyframes.length) {
    const last = tr.keyframes[tr.keyframes.length - 1];
    if (last.value > 0.05 && last.t < DUR - 0.5) { console.log(`  ${e.id}: last opacity kf {t:${last.t}, v:${last.value}}`); fw++; }
  }
}
if (!fw) console.log('  none');
