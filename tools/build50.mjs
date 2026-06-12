// Dogfood driver: builds templates EXACTLY the way a user can — every call here
// corresponds 1:1 to a UI control (Elements tab add, inspector fields, Animate
// preset chips, the ◆ keyframe button at the playhead, Repeat section, group,
// scene settings, Save project). No hand-authored scene JSON.
import { useStore } from '/src/state/store.ts';
import { ELEMENTS } from '/src/components/elements.ts';
import { TEMPLATES } from '/src/templates/index.ts';
import { getLogo } from '/src/logo.ts';

const st = () => useStore.getState();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let uid = 1000;

/** Elements-tab "add" reproduced verbatim (id scheme made collision-proof —
 *  the real one uses Date.now()%100000, which can collide on fast clicks). */
function addElement(type, label) {
  const spec = ELEMENTS.find((el) => el.type === type && (!label || el.label === label));
  if (!spec) throw new Error('no element ' + type);
  const id = `${spec.type}-${++uid}`;
  const entity = { id, name: spec.label, type: spec.type, x: 960, y: 540, ...JSON.parse(JSON.stringify(spec.defaults)) };
  if (entity.logoSlot && !entity.src) entity.src = getLogo();
  st().setScene({ ...st().scene, entities: [...st().scene.entities, entity] });
  st().select(id);
  return id;
}

/** One template, built through user actions only. */
async function build(spec) {
  // user path to a blank canvas: open a template, select-all, delete
  st().loadTemplate(TEMPLATES[0]);
  await wait(20);
  st().setPlaying(false);
  const all = st().scene.entities.map((e) => e.id);
  st().removeEntities(all);
  // scene inspector: name, duration, background, grain, sound theme
  st().setScene({
    ...st().scene,
    name: spec.name,
    duration: spec.dur ?? 7,
    background: spec.bg,
    bgGradient: spec.grad,
    grain: spec.grain ?? 0,
    audio: { theme: spec.audio ?? 'thock' },
  });

  const ids = [];
  for (const it of spec.items) {
    const id = addElement(it.el, it.label);
    ids.push(id);
    if (it.set) st().updateEntity(id, it.set);
    if (it.repeat) st().updateEntity(id, { repeat: it.repeat });
    // entrance presets anchor at the playhead — scrubbing first is the user's stagger tool
    for (const p of it.presets ?? []) {
      st().setTime(p.at ?? 0);
      st().applyPreset(id, p.id);
    }
    for (const k of it.keys ?? []) {
      for (const f of k.frames) {
        st().setTime(f[0]);
        st().addKeyframe(id, k.prop, f[1]);
      }
      if (k.ease) {
        // timeline ease edit on every key of that track
        const ent = st().scene.entities.find((e) => e.id === id);
        const tr = ent?.animations?.find((t) => t.property === k.prop);
        if (tr) tr.keyframes.forEach((_, i) => st().updateKeyframe(id, k.prop, i, { ease: k.ease }));
      }
    }
  }
  if (spec.group) {
    const members = spec.group.map((i) => ids[i]);
    st().select(members[0]);
    for (const m of members.slice(1)) st().toggleSelect(m);
    st().groupSelection();
  }
  st().select(null);
  st().setTime(0);
  st().saveCurrentProject();
  await wait(20);
  return { name: spec.name, layers: st().scene.entities.length, projectId: st().projectId };
}

// ───────────────────────────── palettes ─────────────────────────────
const INK = '#141210', PAPER = '#F4EFE7', SLATE = '#0F1115', CREAM = '#F7F3EA',
  PLUM = '#16121C', SEA = '#0E1514', SAND = '#EFE7D8', COAL = '#101010',
  BLUEPAPER = '#EEF2F7', ROSE = '#1A1216';

// ───────────────────────────── 50 specs ─────────────────────────────
export const SPECS = [
  // —— Title cards (10) ——
  { name: 'Slate Intro', bg: SLATE, dur: 7, audio: 'thock', items: [
    { el: 'dottext', set: { text: 'SIGNAL', fill: '#E8ECF2', y: 500 }, presets: [{ id: 'assemble' }] },
    { el: 'line', set: { x: 760, y: 600, x2: 1160, y2: 600, stroke: '#4D9FFF', strokeWidth: 2 }, presets: [{ id: 'draw-on', at: 0.8 }] },
    { el: 'text', set: { text: 'a study in motion', fontSize: 30, weight: 400, fill: '#7C8EA0', y: 660 }, presets: [{ id: 'typewriter', at: 1.2 }] },
  ]},
  { name: 'Paper Headline', bg: PAPER, dur: 6, audio: 'air', items: [
    { el: 'text', set: { text: 'Make it move.', fill: '#1A1916', fontSize: 96, y: 510 }, presets: [{ id: 'rise-in' }] },
    { el: 'line', set: { x: 660, y: 590, x2: 1260, y2: 590, stroke: '#D97757', strokeWidth: 4 }, presets: [{ id: 'draw-on', at: 0.5 }] },
    { el: 'circle', set: { radius: 10, x: 1290, y: 590, fill: '#D97757' }, presets: [{ id: 'pop-in', at: 1.1 }, { id: 'breathe' }] },
  ]},
  { name: 'Keynote Stack', bg: INK, dur: 7, items: [
    { el: 'text', set: { text: 'BUILT FOR', fontSize: 34, letterSpacing: 10, weight: 500, fill: '#8A8A92', y: 460 }, presets: [{ id: 'fade-in' }] },
    { el: 'text', set: { text: 'Makers', fontSize: 130, weight: 700, fill: '#F4EFE7', y: 570 }, presets: [{ id: 'track-in', at: 0.4 }] },
    { el: 'circle', set: { radius: 6, x: 1145, y: 600, fill: '#D97757' }, presets: [{ id: 'pop-in', at: 1.2 }] },
  ]},
  { name: 'Mono Terminal', bg: COAL, dur: 8, audio: 'mech', items: [
    { el: 'linegrid', set: { stroke: '#1C1C1F', spacing: 120 }, presets: [{ id: 'fade-in' }] },
    { el: 'text', set: { text: '> initializing motif', font: 'mono', fontSize: 40, weight: 400, fill: '#9FE8B8', align: 'left', x: 560, y: 500 }, presets: [{ id: 'typewriter' }] },
    { el: 'text', set: { text: '> ready_', font: 'mono', fontSize: 40, weight: 400, fill: '#EDEDED', align: 'left', x: 560, y: 570, cursor: true }, presets: [{ id: 'typewriter', at: 2 }] },
  ]},
  { name: 'Editorial Serif', bg: CREAM, dur: 7, audio: 'air', items: [
    { el: 'text', set: { text: 'Notes on craft', font: 'serif', fontSize: 92, weight: 500, fill: '#2B2722', y: 520 }, presets: [{ id: 'rise-in' }] },
    { el: 'line', set: { x: 860, y: 600, x2: 1060, y2: 600, stroke: '#7A8B6F', strokeWidth: 2 }, presets: [{ id: 'draw-on', at: 0.7 }] },
    { el: 'star', set: { radius: 16, innerRadius: 7, x: 960, y: 660, fill: '#7A8B6F' }, presets: [{ id: 'pop-in', at: 1.1 }, { id: 'wobble' }] },
  ]},
  { name: 'Lower Third', bg: SLATE, dur: 6, items: [
    { el: 'glass', set: { x: 640, y: 880, w: 720, h: 130, cornerRadius: 14 }, presets: [{ id: 'rise-in' }] },
    { el: 'text', set: { text: 'Ada Lovelace', fontSize: 46, align: 'left', x: 380, y: 860, fill: '#F4EFE7' }, presets: [{ id: 'fade-in', at: 0.4 }] },
    { el: 'text', set: { text: 'Analyst, Engine Dept.', fontSize: 26, weight: 400, align: 'left', x: 380, y: 910, fill: '#7C8EA0' }, presets: [{ id: 'fade-in', at: 0.6 }] },
    { el: 'circle', set: { radius: 7, x: 330, y: 882, fill: '#4D9FFF' }, presets: [{ id: 'pop-in', at: 0.5 }, { id: 'breathe' }] },
  ]},
  { name: 'Quote Card', bg: PLUM, grain: 0.06, dur: 8, audio: 'air', items: [
    { el: 'ring', set: { radius: 300, stroke: '#9B5BFF', strokeWidth: 1.5 }, presets: [{ id: 'draw-on' }] },
    { el: 'text', set: { text: '“Simplicity carries weight.”', font: 'serif', fontSize: 56, weight: 400, fill: '#EFE9F6', y: 520 }, presets: [{ id: 'fade-in', at: 0.8 }] },
    { el: 'text', set: { text: '— studio notes', fontSize: 26, weight: 400, fill: '#8A7FA6', y: 600 }, presets: [{ id: 'fade-in', at: 1.4 }] },
  ]},
  { name: 'Chapter Number', bg: PAPER, dur: 6, items: [
    { el: 'circle', set: { radius: 170, fill: '#E8DECF', y: 520 }, presets: [{ id: 'pop-in' }, { id: 'breathe' }] },
    { el: 'text', set: { text: '03', fontSize: 180, weight: 700, fill: '#1A1916', y: 520 }, presets: [{ id: 'drop-in', at: 0.3 }] },
    { el: 'text', set: { text: 'CHAPTER', fontSize: 30, letterSpacing: 12, weight: 500, fill: '#8A8175', y: 700 }, presets: [{ id: 'fade-in', at: 0.9 }] },
  ]},
  { name: 'Two-Tone Split', bg: SAND, dur: 7, items: [
    { el: 'rect', set: { x: 480, y: 540, w: 960, h: 1080, cornerRadius: 0, fill: '#33291C' }, presets: [{ id: 'rise-in' }] },
    { el: 'text', set: { text: 'Contrast', fontSize: 84, fill: '#EFE7D8', x: 480, y: 530 }, presets: [{ id: 'track-in', at: 0.5 }] },
    { el: 'text', set: { text: 'balance', font: 'serif', fontSize: 84, weight: 400, fill: '#33291C', x: 1440, y: 530 }, presets: [{ id: 'track-in', at: 0.8 }] },
  ]},
  { name: 'End Card', bg: INK, dur: 7, items: [
    { el: 'dottext', set: { text: 'THANKS', fill: '#F4EFE7', y: 500 }, presets: [{ id: 'assemble' }, { id: 'fade-out' }] },
    { el: 'text', set: { text: 'motif.studio', fontSize: 32, weight: 400, fill: '#D97757', y: 640 }, presets: [{ id: 'fade-in', at: 1 }, { id: 'fade-out' }] },
  ]},

  // —— Logo stings (6) ——
  { name: 'Dot Logo Assemble', bg: INK, dur: 7, items: [
    { el: 'dotimage', set: { y: 500 }, presets: [{ id: 'assemble' }] },
    { el: 'text', set: { text: 'YOUR BRAND', fontSize: 30, letterSpacing: 10, weight: 500, fill: '#8A8A92', y: 760 }, presets: [{ id: 'fade-in', at: 1.4 }] },
  ]},
  { name: 'Logo Pop', bg: PAPER, dur: 6, items: [
    { el: 'ring', set: { radius: 250, stroke: '#D97757', strokeWidth: 2 }, presets: [{ id: 'pop-in' }] },
    { el: 'image', set: { w: 340, y: 530 }, presets: [{ id: 'pop-in', at: 0.25 }] },
    { el: 'text', set: { text: 'est. 2026', fontSize: 26, weight: 400, fill: '#8A8175', y: 800 }, presets: [{ id: 'fade-in', at: 0.9 }] },
  ]},
  { name: 'Logo Orbit', bg: SLATE, dur: 8, items: [
    { el: 'image', set: { w: 360 }, presets: [{ id: 'fade-in' }] },
    { el: 'circle', set: { radius: 9, x: 960, y: 320, fill: '#4D9FFF' }, presets: [{ id: 'pop-in', at: 0.6 }, { id: 'orbit' }] },
    { el: 'circle', set: { radius: 6, x: 700, y: 700, fill: '#9B5BFF' }, presets: [{ id: 'pop-in', at: 0.8 }, { id: 'orbit' }] },
    { el: 'circle', set: { radius: 4, x: 1240, y: 660, fill: '#F4EFE7' }, presets: [{ id: 'pop-in', at: 1 }, { id: 'orbit' }] },
  ]},
  { name: 'Logo Glass', bg: PLUM, dur: 7, items: [
    { el: 'glass', set: { w: 640, h: 420 }, presets: [{ id: 'rise-in' }], keys: [{ prop: 'shine', frames: [[1.2, -0.2], [2.6, 1.2]], ease: 'quintInOut' }] },
    { el: 'image', set: { w: 300 }, presets: [{ id: 'pop-in', at: 0.5 }] },
  ]},
  { name: 'Logo Rise', bg: CREAM, dur: 6, audio: 'air', items: [
    { el: 'image', set: { w: 380, y: 500 }, presets: [{ id: 'rise-in' }] },
    { el: 'wave', set: { y: 700, width: 520, amplitude: 14, stroke: '#7A8B6F', strokeWidth: 2.5 }, presets: [{ id: 'draw-on', at: 0.6 }] },
  ]},
  { name: 'Logo Scatter', bg: COAL, dur: 8, audio: 'pulse', items: [
    { el: 'particles', set: { fill: '#3A3A40', count: 40, speed: 8 }, presets: [{ id: 'fade-in' }] },
    { el: 'dotimage', set: { spacing: 8 }, presets: [{ id: 'assemble', at: 0.4 }] },
  ]},

  // —— Point systems (7) ——
  { name: 'Ripple Field', bg: INK, dur: 8, items: [
    { el: 'dotgrid', set: { fill: '#3A332C', rows: 9, cols: 15, rippleAmp: 1 }, presets: [{ id: 'fade-in' }] },
    { el: 'text', set: { text: 'wavefront', fontSize: 44, weight: 500, fill: '#F4EFE7', y: 900 }, presets: [{ id: 'rise-in', at: 1 }] },
  ]},
  { name: 'Focus Sweep', bg: SLATE, dur: 8, items: [
    { el: 'dotgrid', set: { fill: '#2A3140', rows: 8, cols: 14, rippleAmp: 0, focusRadius: 260, focusStrength: 26 },
      keys: [{ prop: 'focusX', frames: [[0.5, 360], [6.5, 1560]], ease: 'quintInOut' }, { prop: 'focusY', frames: [[0.5, 540]] }] },
    { el: 'text', set: { text: 'attention', font: 'mono', fontSize: 34, weight: 400, fill: '#4D9FFF', y: 920 }, presets: [{ id: 'typewriter', at: 1 }] },
  ]},
  { name: 'Light Grid', bg: BLUEPAPER, dur: 7, audio: 'air', items: [
    { el: 'dotgrid', set: { fill: '#C5CFDE', rows: 8, cols: 13, rippleAmp: 0.5 }, presets: [{ id: 'fade-in' }] },
    { el: 'ring', set: { radius: 230, stroke: '#3A6FF2', strokeWidth: 2 }, presets: [{ id: 'draw-on', at: 0.5 }] },
    { el: 'text', set: { text: 'structure', fontSize: 40, fill: '#1C2430', y: 540 }, presets: [{ id: 'fade-in', at: 1.4 }] },
  ]},
  { name: 'Particle Drift', bg: COAL, dur: 9, audio: 'air', items: [
    { el: 'particles', set: { count: 70, fill: '#5A5A64', speed: 14 }, presets: [{ id: 'fade-in' }] },
    { el: 'text', set: { text: 'slow ascent', font: 'serif', fontSize: 64, weight: 400, fill: '#EDEDED', y: 530 }, presets: [{ id: 'fade-in', at: 1 }] },
  ]},
  { name: 'Dot Rain', bg: PLUM, dur: 8, items: [
    { el: 'linegrid', set: { stroke: '#221A2C', spacing: 140 }, presets: [{ id: 'fade-in' }] },
    { el: 'particles', set: { count: 50, direction: 90, speed: 20, fill: '#9B5BFF', sizeMin: 1, sizeMax: 2.5 }, presets: [{ id: 'fade-in', at: 0.4 }] },
    { el: 'text', set: { text: 'downpour', fontSize: 48, fill: '#EFE9F6', y: 880 }, presets: [{ id: 'rise-in', at: 1 }] },
  ]},
  { name: 'Constellation', bg: INK, dur: 8, items: [
    { el: 'polyline', set: { points: [600, 640, 800, 460, 1010, 560, 1180, 420, 1330, 520], stroke: '#5A5A64', strokeWidth: 1.5 }, presets: [{ id: 'draw-on' }] },
    { el: 'circle', set: { radius: 7, x: 600, y: 640, fill: '#F4EFE7' }, presets: [{ id: 'pop-in', at: 0.3 }] },
    { el: 'circle', set: { radius: 7, x: 800, y: 460, fill: '#F4EFE7' }, presets: [{ id: 'pop-in', at: 0.7 }] },
    { el: 'circle', set: { radius: 7, x: 1010, y: 560, fill: '#F4EFE7' }, presets: [{ id: 'pop-in', at: 1.1 }] },
    { el: 'star', set: { radius: 18, innerRadius: 8, x: 1180, y: 420, fill: '#D9B98A' }, presets: [{ id: 'pop-in', at: 1.5 }, { id: 'wobble' }] },
    { el: 'circle', set: { radius: 7, x: 1330, y: 520, fill: '#F4EFE7' }, presets: [{ id: 'pop-in', at: 1.9 }] },
  ]},
  { name: 'Pulse Grid', bg: SEA, dur: 8, audio: 'pulse', items: [
    { el: 'orb', set: { radius: 220, aura: 200, fill: '#3FBFA8', y: 520 }, presets: [{ id: 'fade-in' }, { id: 'breathe' }] },
    { el: 'dotgrid', set: { fill: '#1D2B27', rows: 9, cols: 15 }, keys: [{ prop: 'rippleAmp', frames: [[0.5, 0], [3, 1.3]], ease: 'quintInOut' }] },
  ]},

  // —— Geometry (7) ——
  { name: 'Ring Bloom', bg: INK, dur: 7, items: [
    { el: 'ring', set: { radius: 90, stroke: '#D97757', strokeWidth: 2.5 }, repeat: { count: 5, scaleStep: 1.35, opacityStep: 0.72, delay: 0.22 }, keys: [{ prop: 'sweep', frames: [[0.2, 0], [2.2, 360]], ease: 'quintInOut' }] },
    { el: 'circle', set: { radius: 8, fill: '#F4EFE7' }, presets: [{ id: 'pop-in', at: 0.2 }, { id: 'breathe' }] },
  ]},
  { name: 'Hex Cascade', bg: SLATE, dur: 7, audio: 'mech', items: [
    { el: 'polygon', set: { radius: 70, fill: 'none', stroke: '#4D9FFF', strokeWidth: 2, x: 660 }, repeat: { count: 4, offsetX: 200, delay: 0.18 }, presets: [{ id: 'pop-in' }] },
    { el: 'text', set: { text: 'modular', font: 'mono', fontSize: 34, weight: 400, fill: '#7C8EA0', y: 760 }, presets: [{ id: 'typewriter', at: 1.2 }] },
  ]},
  { name: 'Star Spin', bg: SAND, dur: 6, items: [
    { el: 'star', set: { radius: 130, innerRadius: 55, fill: '#C98A3D' }, presets: [{ id: 'pop-in' }, { id: 'spin' }] },
    { el: 'ring', set: { radius: 210, stroke: '#33291C', strokeWidth: 1.5 }, presets: [{ id: 'draw-on', at: 0.4 }, { id: 'breathe' }] },
  ]},
  { name: 'Bauhaus Bars', bg: PAPER, dur: 7, items: [
    { el: 'rect', set: { x: 700, y: 600, w: 110, h: 360, fill: '#D97757', cornerRadius: 4 }, presets: [{ id: 'rise-in' }] },
    { el: 'rect', set: { x: 880, y: 560, w: 110, h: 440, fill: '#1A1916', cornerRadius: 4 }, presets: [{ id: 'rise-in', at: 0.25 }] },
    { el: 'rect', set: { x: 1060, y: 630, w: 110, h: 300, fill: '#7C8EA0', cornerRadius: 4 }, presets: [{ id: 'rise-in', at: 0.5 }] },
    { el: 'circle', set: { radius: 56, x: 1240, y: 740, fill: '#D9B98A' }, presets: [{ id: 'drop-in', at: 0.8 }] },
  ]},
  { name: 'Orbit Trio', bg: COAL, dur: 9, audio: 'pulse', group: [0, 1, 2], items: [
    { el: 'circle', set: { radius: 16, x: 760, y: 540, fill: '#D97757' }, presets: [{ id: 'pop-in' }, { id: 'orbit' }] },
    { el: 'circle', set: { radius: 12, x: 1160, y: 540, fill: '#7C8EA0' }, presets: [{ id: 'pop-in', at: 0.3 }, { id: 'orbit' }] },
    { el: 'circle', set: { radius: 9, x: 960, y: 340, fill: '#D9B98A' }, presets: [{ id: 'pop-in', at: 0.6 }, { id: 'orbit' }] },
    { el: 'circle', set: { radius: 5, fill: '#EDEDED' }, presets: [{ id: 'fade-in', at: 1 }, { id: 'breathe' }] },
  ]},
  { name: 'Soft Squares', bg: CREAM, dur: 7, audio: 'air', items: [
    { el: 'rect', set: { w: 150, h: 150, cornerRadius: 28, fill: 'none', stroke: '#7A8B6F', strokeWidth: 2 }, repeat: { count: 4, scaleStep: 1.5, opacityStep: 0.66, delay: 0.25 }, presets: [{ id: 'pop-in' }] },
    { el: 'text', set: { text: 'soft systems', font: 'serif', fontSize: 40, weight: 400, fill: '#2B2722', y: 840 }, presets: [{ id: 'fade-in', at: 1.2 }] },
  ]},
  { name: 'Line Sweep', bg: INK, dur: 7, items: [
    { el: 'line', set: { x: 560, y: 420, x2: 1360, y2: 420, stroke: '#3A332C', strokeWidth: 2 }, repeat: { count: 5, offsetY: 70, delay: 0.15 }, presets: [{ id: 'draw-on' }] },
    { el: 'text', set: { text: 'rhythm', fontSize: 72, fill: '#F4EFE7', y: 870 }, presets: [{ id: 'track-in', at: 1.2 }] },
  ]},

  // —— Aurora & mood (6) ——
  { name: 'Aurora Drift', bg: INK, grain: 0.07, dur: 9, audio: 'air', items: [
    { el: 'aurora', presets: [{ id: 'fade-in' }] },
    { el: 'text', set: { text: 'night signal', font: 'serif', fontSize: 76, weight: 400, fill: '#F4EFE7', y: 540 }, presets: [{ id: 'fade-in', at: 1.4 }] },
  ]},
  { name: 'Dawn', bg: '#FFF4E8', dur: 8, audio: 'air', items: [
    { el: 'aurora', set: { colors: ['#FFD9A0', '#FFB08A', '#F9F1E6'], blend: 'normal', spread: 520 }, presets: [{ id: 'fade-in' }] },
    { el: 'text', set: { text: 'first light', font: 'serif', fontSize: 84, weight: 400, fill: '#4A382A' }, presets: [{ id: 'track-in', at: 1 }] },
  ]},
  { name: 'Neon Dusk', bg: PLUM, grain: 0.05, dur: 8, audio: 'pulse', items: [
    { el: 'aurora', set: { colors: ['#5B8CFF', '#9B5BFF', '#1A1230'] }, presets: [{ id: 'fade-in' }] },
    { el: 'orb', set: { radius: 110, aura: 160, fill: '#9B5BFF', y: 560 }, presets: [{ id: 'pop-in', at: 0.8 }, { id: 'breathe' }] },
    { el: 'text', set: { text: 'after hours', fontSize: 34, letterSpacing: 8, weight: 500, fill: '#EFE9F6', y: 800 }, presets: [{ id: 'fade-in', at: 1.6 }] },
  ]},
  { name: 'Sea Glass', bg: SEA, dur: 8, items: [
    { el: 'aurora', set: { colors: ['#3FBFA8', '#1E6E60', '#0E1514'], spread: 500 }, presets: [{ id: 'fade-in' }] },
    { el: 'glass', set: { w: 620, h: 360 }, presets: [{ id: 'rise-in', at: 0.7 }] },
    { el: 'text', set: { text: 'Tide Report', fontSize: 54, fill: '#E6F2EE' }, presets: [{ id: 'fade-in', at: 1.2 }] },
  ]},
  { name: 'Heat Haze', bg: ROSE, grain: 0.08, dur: 8, audio: 'pulse', items: [
    { el: 'aurora', set: { colors: ['#FF5B8C', '#FF8A5B', '#2A1218'] }, presets: [{ id: 'fade-in' }] },
    { el: 'dottext', set: { text: 'HEAT', fill: '#FFE9EF', fontSize: 200, y: 540 }, presets: [{ id: 'assemble', at: 0.6 }] },
  ]},
  { name: 'Mist', bg: BLUEPAPER, dur: 8, audio: 'air', items: [
    { el: 'aurora', set: { colors: ['#D7E1EE', '#BFCFE3', '#EEF2F7'], blend: 'normal' }, presets: [{ id: 'fade-in' }] },
    { el: 'line', set: { x: 760, y: 620, x2: 1160, y2: 620, stroke: '#8FA3BD', strokeWidth: 1.5 }, presets: [{ id: 'draw-on', at: 0.8 }] },
    { el: 'text', set: { text: 'quiet weather', font: 'serif', fontSize: 70, weight: 400, fill: '#1C2430', y: 540 }, presets: [{ id: 'fade-in', at: 1 }] },
  ]},

  // —— Glass & UI (5) ——
  { name: 'Panel Reveal', bg: SLATE, dur: 7, items: [
    { el: 'glass', set: { w: 760, h: 440 }, presets: [{ id: 'rise-in' }], keys: [{ prop: 'shine', frames: [[1, -0.2], [2.4, 1.2]], ease: 'quintInOut' }] },
    { el: 'text', set: { text: 'Dashboard', fontSize: 52, y: 430 }, presets: [{ id: 'fade-in', at: 0.5 }] },
    { el: 'rect', set: { w: 160, h: 46, cornerRadius: 23, fill: '#4D9FFF', y: 620 }, presets: [{ id: 'pop-in', at: 0.9 }] },
    { el: 'text', set: { text: 'Open', fontSize: 24, weight: 600, fill: '#0F1115', y: 618 }, presets: [{ id: 'fade-in', at: 1 }] },
  ]},
  { name: 'Stat Card', bg: INK, dur: 7, audio: 'mech', items: [
    { el: 'glass', set: { w: 560, h: 380, borderFrom: '#D97757', borderTo: '#2A2118' }, presets: [{ id: 'rise-in' }] },
    { el: 'text', set: { text: '+248%', fontSize: 110, weight: 700, fill: '#D97757', y: 500 }, presets: [{ id: 'pop-in', at: 0.5 }] },
    { el: 'text', set: { text: 'quarter over quarter', fontSize: 26, weight: 400, fill: '#8A8A92', y: 620 }, presets: [{ id: 'fade-in', at: 1 }] },
  ]},
  { name: 'Toast Stack', bg: COAL, dur: 7, audio: 'mech', items: [
    { el: 'glass', set: { w: 460, h: 90, cornerRadius: 14, y: 420 }, presets: [{ id: 'drop-in' }] },
    { el: 'glass', set: { w: 460, h: 90, cornerRadius: 14, y: 540 }, presets: [{ id: 'drop-in', at: 0.3 }] },
    { el: 'glass', set: { w: 460, h: 90, cornerRadius: 14, y: 660 }, presets: [{ id: 'drop-in', at: 0.6 }] },
    { el: 'text', set: { text: 'deploy complete ✓', font: 'mono', fontSize: 26, weight: 400, fill: '#9FE8B8', y: 538 }, presets: [{ id: 'typewriter', at: 1 }] },
  ]},
  { name: 'Search Bar', bg: PAPER, dur: 7, items: [
    { el: 'rect', set: { w: 760, h: 92, cornerRadius: 46, fill: '#FFFFFF', stroke: '#D8CFC0', strokeWidth: 1.5, y: 520 }, presets: [{ id: 'pop-in' }] },
    { el: 'circle', set: { radius: 11, x: 640, y: 520, fill: 'none', stroke: '#8A8175', strokeWidth: 2.5 }, presets: [{ id: 'fade-in', at: 0.4 }] },
    { el: 'text', set: { text: 'how to animate anything', fontSize: 34, weight: 400, fill: '#1A1916', align: 'left', x: 690, y: 518 }, presets: [{ id: 'typewriter', at: 0.7 }] },
  ]},
  { name: 'Window Frame', bg: PLUM, dur: 7, items: [
    { el: 'glass', set: { w: 880, h: 540 }, presets: [{ id: 'rise-in' }] },
    { el: 'circle', set: { radius: 8, x: 580, y: 320, fill: '#FF5B5B' }, presets: [{ id: 'pop-in', at: 0.5 }] },
    { el: 'circle', set: { radius: 8, x: 610, y: 320, fill: '#FFC14D' }, presets: [{ id: 'pop-in', at: 0.6 }] },
    { el: 'circle', set: { radius: 8, x: 640, y: 320, fill: '#5BD97E' }, presets: [{ id: 'pop-in', at: 0.7 }] },
    { el: 'linegrid', set: { w: 800, h: 420, spacing: 80, stroke: '#2A2136', y: 580 }, presets: [{ id: 'fade-in', at: 0.8 }] },
  ]},

  // —— Blueprint & terminal (5) ——
  { name: 'Blueprint Reveal', bg: '#0B1B2A', dur: 8, audio: 'mech', items: [
    { el: 'linegrid', set: { stroke: '#13283C', spacing: 100 }, presets: [{ id: 'fade-in' }] },
    { el: 'rect', set: { w: 520, h: 320, fill: 'none', stroke: '#7FB4E8', strokeWidth: 1.5, dash: 7, gap: 6 }, presets: [{ id: 'draw-on', at: 0.4 }],
      keys: [{ prop: 'dashOffset', frames: [[0, 0], [8, 60]], ease: 'linear' }] },
    { el: 'text', set: { text: 'FIG. 1 — STAGE', font: 'mono', fontSize: 26, weight: 400, fill: '#7FB4E8', y: 780 }, presets: [{ id: 'typewriter', at: 1.2 }] },
  ]},
  { name: 'Terminal Boot', bg: COAL, dur: 8, audio: 'mech', items: [
    { el: 'text', set: { text: '$ motif --version', font: 'mono', fontSize: 34, weight: 400, fill: '#EDEDED', align: 'left', x: 520, y: 440 }, presets: [{ id: 'typewriter' }] },
    { el: 'text', set: { text: '4.0.0', font: 'mono', fontSize: 34, weight: 400, fill: '#9FE8B8', align: 'left', x: 520, y: 510 }, presets: [{ id: 'typewriter', at: 1.4 }] },
    { el: 'text', set: { text: '$ _', font: 'mono', fontSize: 34, weight: 400, fill: '#EDEDED', align: 'left', x: 520, y: 580, cursor: true }, presets: [{ id: 'typewriter', at: 2.2 }] },
  ]},
  { name: 'Schematic Pulse', bg: INK, dur: 8, audio: 'mech', items: [
    { el: 'linegrid', set: { stroke: '#1F1B17', spacing: 110 }, presets: [{ id: 'fade-in' }] },
    { el: 'polyline', set: { points: [620, 600, 850, 600, 850, 460, 1120, 460, 1120, 600, 1300, 600], smooth: false, stroke: '#D97757', strokeWidth: 2 }, presets: [{ id: 'draw-on', at: 0.4 }] },
    { el: 'circle', set: { radius: 6, x: 620, y: 600, fill: '#F4EFE7' }, presets: [{ id: 'pop-in', at: 0.5 }] },
    { el: 'circle', set: { radius: 6, x: 1300, y: 600, fill: '#F4EFE7' }, presets: [{ id: 'pop-in', at: 2 }, { id: 'breathe' }] },
  ]},
  { name: 'Measure Up', bg: PAPER, dur: 7, audio: 'mech', items: [
    { el: 'line', set: { x: 660, y: 620, x2: 1260, y2: 620, stroke: '#1A1916', strokeWidth: 2 }, presets: [{ id: 'draw-on' }] },
    { el: 'line', set: { x: 660, y: 600, x2: 660, y2: 640, stroke: '#1A1916', strokeWidth: 2 }, presets: [{ id: 'fade-in', at: 0.5 }] },
    { el: 'line', set: { x: 1260, y: 600, x2: 1260, y2: 640, stroke: '#1A1916', strokeWidth: 2 }, presets: [{ id: 'fade-in', at: 0.6 }] },
    { el: 'text', set: { text: '600 px', font: 'mono', fontSize: 28, weight: 400, fill: '#D97757', y: 560 }, presets: [{ id: 'typewriter', at: 0.9 }] },
  ]},
  { name: 'Wireframe Card', bg: SLATE, dur: 7, audio: 'mech', items: [
    { el: 'rect', set: { w: 640, h: 400, fill: 'none', stroke: '#4D9FFF', strokeWidth: 1.5, dash: 6, gap: 7, cornerRadius: 12 }, presets: [{ id: 'draw-on' }] },
    { el: 'ring', set: { radius: 60, stroke: '#7C8EA0', strokeWidth: 1.5, dash: 5, gap: 6, x: 760, y: 470 }, presets: [{ id: 'fade-in', at: 0.7 }, { id: 'spin' }] },
    { el: 'line', set: { x: 880, y: 440, x2: 1220, y2: 440, stroke: '#7C8EA0', strokeWidth: 8 }, presets: [{ id: 'draw-on', at: 0.9 }] },
    { el: 'line', set: { x: 880, y: 500, x2: 1140, y2: 500, stroke: '#3A4254', strokeWidth: 8 }, presets: [{ id: 'draw-on', at: 1.1 }] },
  ]},

  // —— Presence (4) ——
  { name: 'Presence Idle', bg: INK, dur: 9, audio: 'pulse', items: [
    { el: 'orb', presets: [{ id: 'fade-in' }, { id: 'breathe' }] },
    { el: 'text', set: { text: 'listening…', fontSize: 30, weight: 400, fill: '#8A8A92', y: 800 }, presets: [{ id: 'fade-in', at: 1.2 }] },
  ]},
  { name: 'Listening', bg: SEA, dur: 8, audio: 'pulse', items: [
    { el: 'orb', set: { fill: '#3FBFA8', wobble: 0.12, speed: 1.4 }, presets: [{ id: 'pop-in' }] },
    { el: 'ring', set: { radius: 190, stroke: '#3FBFA8', strokeWidth: 1.5 }, keys: [{ prop: 'scale', frames: [[0.5, 0.8], [2.2, 1.5]], ease: 'quintOut' }, { prop: 'opacity', frames: [[0.5, 0.8], [2.2, 0]], ease: 'quintOut' }] },
    { el: 'text', set: { text: 'voice on', fontSize: 28, weight: 500, letterSpacing: 6, fill: '#E6F2EE', y: 820 }, presets: [{ id: 'fade-in', at: 1 }] },
  ]},
  { name: 'Thinking Dots', bg: PAPER, dur: 7, items: [
    { el: 'circle', set: { radius: 22, x: 860, fill: '#D97757' }, presets: [{ id: 'pop-in' }, { id: 'breathe' }] },
    { el: 'circle', set: { radius: 22, x: 960, fill: '#C98A3D' }, presets: [{ id: 'pop-in', at: 0.25 }, { id: 'breathe' }] },
    { el: 'circle', set: { radius: 22, x: 1060, fill: '#7A8B6F' }, presets: [{ id: 'pop-in', at: 0.5 }, { id: 'breathe' }] },
    { el: 'text', set: { text: 'one moment', fontSize: 30, weight: 400, fill: '#8A8175', y: 680 }, presets: [{ id: 'fade-in', at: 1 }] },
  ]},
  { name: 'Halo', bg: PLUM, grain: 0.05, dur: 9, audio: 'pulse', items: [
    { el: 'orb', set: { fill: '#9B5BFF', radius: 110, aura: 190 }, presets: [{ id: 'fade-in' }, { id: 'breathe' }] },
    { el: 'ring', set: { radius: 240, stroke: '#9B5BFF', strokeWidth: 1 }, keys: [{ prop: 'sweep', frames: [[0.5, 0], [3, 360]], ease: 'quintInOut' }] },
    { el: 'particles', set: { count: 30, speed: 6, fill: '#5E4A86', spread: 700 }, presets: [{ id: 'fade-in', at: 1 }] },
  ]},
];

/** Run a batch [from, to) and return compact results. */
export async function run(from, to) {
  const out = [];
  for (let i = from; i < Math.min(to, SPECS.length); i++) {
    try {
      out.push(await build(SPECS[i]));
    } catch (err) {
      out.push({ name: SPECS[i].name, error: String(err && err.message || err) });
    }
  }
  return out;
}
