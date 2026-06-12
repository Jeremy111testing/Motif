import { renderScene } from '../src/engine/render';
import type { Scene } from '../src/engine/types';
import {
  heroScene,
  writeScene,
  promptDemos,
  warmStyleScene,
  techStyleScene,
  miniGridScene,
  miniBlobScene,
} from './scenes';

// content renders without JS; this class arms the reveal choreography
document.documentElement.classList.add('js');

const SCENES: Record<string, Scene> = {
  hero: heroScene,
  write: writeScene,
  prompt: promptDemos[0].scene,
  warmStyle: warmStyleScene,
  techStyle: techStyleScene,
  miniGrid: miniGridScene,
  miniBlob: miniBlobScene,
};

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const desktop = window.matchMedia('(min-width: 1024px)');

interface Stage {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  scene: Scene;
  mode: 'loop' | 'scrub';
  fit: 'cover' | 'contain';
  /** scene-space x to keep centered when a portrait cover crop must choose */
  focalX: number | null;
  /** ambient scenes (no entrance keyframes) run on unbounded time so behaviors never snap */
  wraps: boolean;
  scrubRoot: HTMLElement | null;
  active: boolean;
  t0: number | null;
  lastT: number;
}

const stages: Stage[] = [];

function fitForCanvas(c: HTMLCanvasElement): 'cover' | 'contain' {
  return c.closest('.hero-canvas-wrap') || c.closest('.cell-media') ? 'cover' : 'contain';
}

function hasEntrances(scene: Scene): boolean {
  return scene.entities.some((e) => e.animations && e.animations.length > 0);
}

for (const canvas of document.querySelectorAll<HTMLCanvasElement>('canvas[data-scene]')) {
  const name = canvas.dataset.scene!;
  const scene = SCENES[name];
  if (!scene) continue;
  const rootId = canvas.dataset.scrubRoot;
  stages.push({
    canvas,
    ctx: canvas.getContext('2d')!,
    scene,
    mode: (canvas.dataset.mode as 'loop' | 'scrub') || 'loop',
    fit: fitForCanvas(canvas),
    focalX: canvas.dataset.focalX ? parseFloat(canvas.dataset.focalX) : null,
    wraps: hasEntrances(scene),
    scrubRoot: rootId ? document.getElementById(rootId) : null,
    active: false,
    t0: null,
    lastT: -1,
  });
}

/* ── sizing (ResizeObserver + activation only, never per frame) ── */
function resizeStage(s: Stage) {
  const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2);
  const w = Math.max(1, Math.round(s.canvas.clientWidth * dpr));
  const h = Math.max(1, Math.round(s.canvas.clientHeight * dpr));
  if (s.canvas.width !== w || s.canvas.height !== h) {
    s.canvas.width = w;
    s.canvas.height = h;
    s.lastT = -1; // force re-render
  }
}

const ro = new ResizeObserver((entries) => {
  for (const entry of entries) {
    const s = stages.find((st) => st.canvas === entry.target);
    if (s) {
      resizeStage(s);
      if (reduceMotion.matches) renderStage(s, holdTime(s.scene));
    }
  }
});
stages.forEach((s) => ro.observe(s.canvas));

/* ── rendering ── */
function renderStage(s: Stage, t: number) {
  if (Math.abs(t - s.lastT) < 0.0005) return;
  s.lastT = t;
  const { ctx, canvas, scene } = s;
  const cw = canvas.width;
  const ch = canvas.height;
  const scale =
    s.fit === 'cover'
      ? Math.max(cw / scene.width, ch / scene.height)
      : Math.min(cw / scene.width, ch / scene.height);
  let tx = (cw - scene.width * scale) / 2;
  // portrait cover crops keep the composition's focal point in frame
  if (s.fit === 'cover' && s.focalX !== null && cw < ch) {
    const min = cw - scene.width * scale;
    tx = Math.min(0, Math.max(min, cw / 2 - s.focalX * scale));
  }
  const ty = (ch - scene.height * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, tx, ty);
  renderScene(ctx, scene, t);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/** A frame where the composition has fully arrived but still lives. */
function holdTime(scene: Scene): number {
  return Math.min(scene.duration * 0.6, scene.duration);
}

/* ── visibility gating ── */
const visObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      const s = stages.find((st) => st.canvas === entry.target);
      if (!s) continue;
      s.active = entry.isIntersecting;
      if (s.active) {
        if (s.t0 === null) s.t0 = performance.now();
        resizeStage(s);
      }
    }
  },
  { rootMargin: '120px' }
);
stages.forEach((s) => visObserver.observe(s.canvas));

/* ── reveals ── */
const revealEls = document.querySelectorAll<HTMLElement>('.reveal');
revealEls.forEach((el) => {
  const d = el.dataset.revealDelay;
  if (d) el.style.setProperty('--d', d);
});
const revealObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.18 }
);
revealEls.forEach((el) => revealObserver.observe(el));

/* ── nav state via a top sentinel (no scroll listeners) ── */
const nav = document.getElementById('nav')!;
const sentinel = document.createElement('div');
sentinel.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:90px;pointer-events:none;';
document.body.prepend(sentinel);
new IntersectionObserver((entries) => {
  nav.classList.toggle('scrolled', !entries[0].isIntersecting);
}).observe(sentinel);

/* ── JSON panel (the literal scene object, token-tinted) ── */
function highlightJson(json: string): string {
  return json
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/("(?:[^"\\]|\\.)*")(\s*:)?|(-?\d+\.?\d*)|([{}[\],:])/g, (m, str, colon, num, punc) => {
      if (str) return colon ? `<span class="j-key">${str}</span>${colon}` : `<span class="j-str">${str}</span>`;
      if (num) return `<span class="j-num">${num}</span>`;
      if (punc) return `<span class="j-punc">${punc}</span>`;
      return m;
    });
}
const codeEl = document.querySelector('[data-scene-json]');
if (codeEl) codeEl.innerHTML = highlightJson(JSON.stringify(writeScene, null, 2));

/* ── prompt demo buttons ── */
const chipWrap = document.querySelector<HTMLElement>('.prompt-chips');
const promptCanvasStage = stages.find((s) => s.canvas.dataset.scene === 'prompt');
const promptLive = document.querySelector<HTMLElement>('[data-prompt-live]');
if (chipWrap && promptCanvasStage) {
  promptCanvasStage.canvas.setAttribute('role', 'img');
  promptCanvasStage.canvas.setAttribute('aria-label', `Animation: ${promptDemos[0].prompt}`);
  let swapTimer: number | undefined;
  promptDemos.forEach((demo, i) => {
    const btn = document.createElement('button');
    btn.className = 'prompt-chip';
    btn.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
    btn.textContent = `"${demo.prompt}"`;
    btn.addEventListener('click', () => {
      if (btn.getAttribute('aria-pressed') === 'true') return;
      chipWrap.querySelectorAll('.prompt-chip').forEach((c) => c.setAttribute('aria-pressed', 'false'));
      btn.setAttribute('aria-pressed', 'true');
      const swap = () => {
        promptCanvasStage.scene = demo.scene;
        promptCanvasStage.wraps = hasEntrances(demo.scene);
        promptCanvasStage.t0 = performance.now();
        promptCanvasStage.lastT = -1;
        promptCanvasStage.canvas.setAttribute('aria-label', `Animation: ${demo.prompt}`);
        if (promptLive) promptLive.textContent = `Showing: ${demo.prompt}`;
        if (reduceMotion.matches) renderStage(promptCanvasStage, holdTime(demo.scene));
      };
      window.clearTimeout(swapTimer);
      if (reduceMotion.matches) {
        swap();
      } else {
        promptCanvasStage.canvas.classList.add('swapping');
        swapTimer = window.setTimeout(() => {
          swap();
          promptCanvasStage.canvas.classList.remove('swapping');
        }, 320);
      }
    });
    chipWrap.appendChild(btn);
  });
}

/* ── scroll conductor: one rAF drives canvases, parallax, playhead ── */
const parallaxEls = [...document.querySelectorAll<HTMLElement>('[data-parallax]')].map((el) => ({
  el,
  factor: parseFloat(el.dataset.parallax || '0'),
  // the hero canvas wrap only has 8% vertical overdraw to spend
  maxShift: el.classList.contains('hero-canvas-wrap') ? 0.08 : Infinity,
}));
const playheadEl = document.querySelector<HTMLElement>('[data-playhead]');

let rafId = 0;
let lastScrollY = -1;
let lastPlayhead = '';

function frame(now: number) {
  rafId = requestAnimationFrame(frame);
  const scrollY = window.scrollY;
  const vh = window.innerHeight;

  if (scrollY !== lastScrollY) {
    lastScrollY = scrollY;
    if (scrollY < vh * 1.2) {
      for (const p of parallaxEls) {
        const cap = p.maxShift * vh;
        const shift = Math.max(-cap, Math.min(cap, scrollY * p.factor));
        p.el.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
      }
    }
  }

  for (const s of stages) {
    if (!s.active) continue;
    let t: number;
    if (s.mode === 'scrub' && s.scrubRoot) {
      let progress: number;
      if (desktop.matches) {
        // sticky section: scroll distance through the tall section is the timeline
        const rect = s.scrubRoot.getBoundingClientRect();
        const span = rect.height - vh;
        progress = span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : 0;
      } else {
        // stacked section: the canvas transiting the viewport is the timeline
        const rect = s.canvas.getBoundingClientRect();
        progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
      }
      t = progress * s.scene.duration;
      if (playheadEl) {
        const label = `t = ${t.toFixed(2)}s`;
        if (label !== lastPlayhead) {
          lastPlayhead = label;
          playheadEl.textContent = label;
        }
      }
    } else {
      const elapsed = (now - (s.t0 ?? now)) / 1000;
      t = s.wraps ? elapsed % s.scene.duration : elapsed;
    }
    renderStage(s, t);
  }
}

function startMotion() {
  stages.forEach((s) => {
    s.t0 = s.active ? performance.now() : null;
    s.lastT = -1;
  });
  lastScrollY = -1;
  rafId = requestAnimationFrame(frame);
}

function stopMotion() {
  cancelAnimationFrame(rafId);
  for (const p of parallaxEls) p.el.style.transform = '';
  stages.forEach((s) => {
    resizeStage(s);
    renderStage(s, holdTime(s.scene));
  });
  if (playheadEl) playheadEl.textContent = `t = ${holdTime(writeScene).toFixed(2)}s`;
}

if (reduceMotion.matches) stopMotion();
else startMotion();

// honor mid-session OS toggles of the reduced-motion preference
reduceMotion.addEventListener('change', () => {
  if (reduceMotion.matches) stopMotion();
  else startMotion();
});
