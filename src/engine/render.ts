import type { Entity, Scene } from './types';
import { FONT_STACKS } from './types';
import { resolveEntity, type ResolvedEntity } from './animate';
import { mulberry32, hashString } from './rng';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

function num(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function entitySeed(e: ResolvedEntity, scene: Scene): number {
  return (num(e.seed, 0) || hashString(e.id)) ^ num(scene.seed, 1337);
}

/** '#rgb' | '#rrggbb' | '#rrggbbaa' → 'r, g, b' (alpha ignored); fallback mid-gray. */
function parseColorToRgb(c: string): string {
  if (typeof c === 'string' && c[0] === '#') {
    let h = c.slice(1);
    if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
    if (h.length === 8) h = h.slice(0, 6);
    if (h.length === 6) {
      const n = parseInt(h, 16);
      if (!Number.isNaN(n)) return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
    }
  }
  return '128, 128, 128';
}

function mixRgb(rgb: string, target: number, f: number): string {
  const [r, g, b] = rgb.split(',').map((v) => parseInt(v.trim(), 10));
  const m = (v: number) => Math.round(v + (target - v) * f);
  return `${m(r)}, ${m(g)}, ${m(b)}`;
}
const lightenRgb = (rgb: string, f: number) => mixRgb(rgb, 255, f);
const darkenRgb = (rgb: string, f: number) => mixRgb(rgb, 0, f);

/* ── images ─────────────────────────────────────────────────────────── */

const imageCache = new Map<string, HTMLImageElement | null>();

/** Kick off (or look up) an image load. Returns the element once complete. */
export function getImage(src: string): HTMLImageElement | null {
  const hit = imageCache.get(src);
  if (hit !== undefined) return hit;
  imageCache.set(src, null);
  const img = new Image();
  img.onload = () => imageCache.set(src, img);
  img.onerror = () => imageCache.set(src, null);
  img.src = src;
  return null;
}

/** Await every image referenced by a scene (exports call this before rendering). */
export async function ensureImagesLoaded(scene: Scene): Promise<void> {
  const srcs = new Set<string>();
  const walk = (entities: Entity[]) => {
    for (const e of entities) {
      if (e.src) srcs.add(e.src);
      if (e.children) walk(e.children);
    }
  };
  walk(scene.entities);
  await Promise.all(
    [...srcs].map(
      (src) =>
        new Promise<void>((resolve) => {
          const cached = imageCache.get(src);
          if (cached) return resolve();
          const img = new Image();
          img.onload = () => {
            imageCache.set(src, img);
            resolve();
          };
          img.onerror = () => {
            imageCache.set(src, null);
            resolve();
          };
          img.src = src;
        })
    )
  );
}

interface DotImageSample {
  /** [x, y, bucketIndex] in entity-local coords */
  pts: [number, number, number][];
  /** quantized bucket colors */
  colors: string[];
  height: number;
}

const dotImageCache = new Map<string, DotImageSample>();
const dotImageFailures = new Set<string>();

/**
 * Sample a picture into colored dots over a target width. Pixels with enough
 * alpha become dots; colors quantize into a handful of buckets so the
 * renderer can batch one path per color.
 */
export function sampleImageDots(src: string, targetW: number, step: number): DotImageSample | null {
  const key = `${src.slice(0, 64)}|${src.length}|${Math.round(targetW)}|${Math.round(step)}`;
  if (dotImageFailures.has(key)) return null;
  const hit = dotImageCache.get(key);
  if (hit) return hit;
  const img = getImage(src);
  if (!img || !img.naturalWidth) return null;
  if (dotImageCache.size > 24) dotImageCache.clear();
  const aspect = img.naturalHeight / img.naturalWidth;
  const targetH = targetW * aspect;
  const cols = Math.max(2, Math.floor(targetW / step));
  const rows = Math.max(2, Math.floor(targetH / step));
  const c = document.createElement('canvas');
  c.width = cols;
  c.height = rows;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  let data: Uint8ClampedArray;
  try {
    g.drawImage(img, 0, 0, cols, rows);
    data = g.getImageData(0, 0, cols, rows).data;
  } catch {
    dotImageFailures.add(key);
    return null;
  }
  const colorOf = new Map<string, number>();
  const colors: string[] = [];
  const pts: [number, number, number][] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      if (data[i + 3] < 96) continue;
      // quantize to 3 bits per channel for batching
      const r = data[i] & 0xe0;
      const gC = data[i + 1] & 0xe0;
      const b = data[i + 2] & 0xe0;
      const ck = `${r},${gC},${b}`;
      let bucket = colorOf.get(ck);
      if (bucket === undefined) {
        bucket = colors.length;
        colorOf.set(ck, bucket);
        colors.push(`rgb(${r + 16}, ${gC + 16}, ${b + 16})`);
      }
      pts.push([(x + 0.5) * step - targetW / 2, (y + 0.5) * step - targetH / 2, bucket]);
    }
  }
  const sample = { pts, colors, height: targetH };
  dotImageCache.set(key, sample);
  return sample;
}

/** Per-dot stagger orders for a dotimage (same seeded sequence the renderer uses). */
export function dotimageDotOrders(
  e: { src?: string; w?: number; spacing?: number; id: string; seed?: number },
  sceneSeed: number
): number[] | null {
  if (!e.src) return null;
  const w = typeof e.w === 'number' ? e.w : 600;
  const step = Math.max(3, typeof e.spacing === 'number' ? e.spacing : Math.max(5, w / 60));
  const sample = sampleImageDots(e.src, w, step);
  if (!sample) return null;
  const seed = ((typeof e.seed === 'number' && e.seed) || hashString(e.id)) ^ (sceneSeed || 1337);
  const rand = mulberry32(seed ^ 0x517c);
  const orders: number[] = [];
  for (let i = 0; i < sample.pts.length; i++) {
    orders.push(rand());
    rand();
    rand();
  }
  return orders;
}

/**
 * The per-dot stagger orders a dottext entity uses while assembling — the
 * exact same seeded sequence the renderer consumes, so sound can land on the
 * exact frame each dot arrives. Returns one rOrder (0..1) per dot.
 */
export function dottextDotOrders(e: { text?: string; font?: string; fontSize?: number; weight?: number; spacing?: number; id: string; seed?: number }, sceneSeed: number): number[] {
  const content = String(e.text ?? 'MOTIF');
  const size = typeof e.fontSize === 'number' ? e.fontSize : 140;
  const step = Math.max(3, typeof e.spacing === 'number' ? e.spacing : Math.max(6, size / 14));
  const weight = typeof e.weight === 'number' ? e.weight : 700;
  const pts = sampleTextDots(content, e.font || 'sans', size, weight, step);
  const seed = ((typeof e.seed === 'number' && e.seed) || hashString(e.id)) ^ (sceneSeed || 1337);
  const rand = mulberry32(seed ^ 0x9e37);
  const orders: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    orders.push(rand()); // rOrder
    rand(); // ang
    rand(); // dist
  }
  return orders;
}

/** Sample text into dot positions (centered coords). Cached per text/font/size/weight/step. */
const dotTextCache = new Map<string, [number, number][]>();
function sampleTextDots(text: string, fontKey: string, size: number, weight: number, step: number): [number, number][] {
  const key = `${text}|${fontKey}|${Math.round(size)}|${weight}|${Math.round(step)}`;
  const hit = dotTextCache.get(key);
  if (hit) return hit;
  if (dotTextCache.size > 48) dotTextCache.clear();
  const family = FONT_STACKS[fontKey] || FONT_STACKS.sans;
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  g.font = `${weight} ${size}px ${family}`;
  const metrics = g.measureText(text);
  const w = Math.min(4096, Math.ceil(metrics.width) + 24);
  const h = Math.ceil(size * 1.5);
  c.width = w;
  c.height = h;
  g.font = `${weight} ${size}px ${family}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fff';
  g.fillText(text, w / 2, h / 2);
  const data = g.getImageData(0, 0, w, h).data;
  const pts: [number, number][] = [];
  for (let y = Math.floor(step / 2); y < h; y += step) {
    for (let x = Math.floor(step / 2); x < w; x += step) {
      if (data[(y * w + x) * 4 + 3] > 120) pts.push([x - w / 2, y - h / 2]);
    }
  }
  dotTextCache.set(key, pts);
  return pts;
}

/** Catmull-Rom through points → bezier path. */
function smoothPath(ctx: CanvasRenderingContext2D, pts: [number, number][], closed: boolean) {
  if (pts.length < 3) {
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
    return;
  }
  const P = closed ? [...pts, pts[0], pts[1], pts[2]] : pts;
  ctx.moveTo(P[0][0], P[0][1]);
  const n = closed ? P.length - 2 : P.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = P[Math.max(0, i - 1)];
    const p1 = P[i];
    const p2 = P[Math.min(P.length - 1, i + 1)];
    const p3 = P[Math.min(P.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0], p2[1]);
  }
}

function hasFill(e: ResolvedEntity): boolean {
  return !!e.fillGradient || ((e.fill ?? 'none') !== 'none');
}

function setPaint(ctx: CanvasRenderingContext2D, e: ResolvedEntity) {
  const fill = (e.fill as string) ?? 'none';
  const stroke = (e.stroke as string) ?? 'none';
  if (e.fillGradient) {
    // gradient in entity-local space, sized to a generous extent hint
    const g = e.fillGradient;
    const ext = Math.max(
      num(e.radius, 0),
      num(e.w, 0) / 2,
      num(e.h, 0) / 2,
      num(e.fontSize, 0),
      num(e.width, 0) / 2,
      60
    );
    let grad: CanvasGradient;
    if (g.type === 'radial') {
      grad = ctx.createRadialGradient(0, 0, 0, 0, 0, ext);
    } else {
      const a = ((g.angle ?? 0) * Math.PI) / 180;
      const dx = Math.cos(a) * ext;
      const dy = Math.sin(a) * ext;
      grad = ctx.createLinearGradient(-dx, -dy, dx, dy);
    }
    grad.addColorStop(0, g.from);
    grad.addColorStop(1, g.to);
    ctx.fillStyle = grad;
  } else if (fill !== 'none') {
    ctx.fillStyle = fill;
  }
  if (stroke !== 'none') {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = num(e.strokeWidth, 2);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }
  const dash = num(e.dash, 0);
  if (dash > 0) {
    ctx.setLineDash([dash, num(e.gap, dash)]);
    ctx.lineDashOffset = num(e.dashOffset, 0);
    ctx.lineCap = 'butt';
  }
  const glow = num(e.glow, 0);
  if (glow > 0) {
    ctx.shadowBlur = glow;
    ctx.shadowColor = (e.glowColor as string) || (fill !== 'none' ? fill : stroke);
  }
}

function paintPath(ctx: CanvasRenderingContext2D, e: ResolvedEntity) {
  if (hasFill(e)) ctx.fill();
  if ((e.stroke ?? 'none') !== 'none') ctx.stroke();
}

function drawEntity(
  ctx: CanvasRenderingContext2D,
  e: ResolvedEntity,
  scene: Scene,
  t: number,
  parentAlpha = 1,
  depth = 0
) {
  const opacity = Math.max(0, Math.min(1, num(e.opacity, 1))) * parentAlpha;
  if (opacity <= 0) return;

  ctx.save();
  ctx.globalAlpha = opacity;
  const blend = (e.blend as string) ?? 'normal';
  ctx.globalCompositeOperation = blend === 'normal' ? 'source-over' : (blend as GlobalCompositeOperation);
  ctx.translate(num(e.x, 0), num(e.y, 0));
  ctx.rotate(num(e.rotation, 0) * DEG);
  const s = num(e.scale, 1);
  ctx.scale(s, s);
  setPaint(ctx, e);

  switch (e.type) {
    case 'circle': {
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0, num(e.radius, 60)), 0, TAU);
      paintPath(ctx, e);
      break;
    }
    case 'ring': {
      const r = Math.max(0, num(e.radius, 80));
      const sweep = num(e.sweep, 360);
      const start = num(e.startAngle, -90) * DEG;
      ctx.beginPath();
      ctx.arc(0, 0, r, start, start + Math.max(0, Math.min(360, sweep)) * DEG);
      if ((e.stroke ?? 'none') === 'none') {
        ctx.strokeStyle = (e.fill as string) || '#fff';
        ctx.lineWidth = num(e.strokeWidth, 6);
        ctx.lineCap = 'round';
      }
      ctx.stroke();
      break;
    }
    case 'rect': {
      const w = num(e.w, 160);
      const h = num(e.h, 100);
      const cr = Math.min(num(e.cornerRadius, 0), w / 2, h / 2);
      ctx.beginPath();
      if (cr > 0) ctx.roundRect(-w / 2, -h / 2, w, h, cr);
      else ctx.rect(-w / 2, -h / 2, w, h);
      paintPath(ctx, e);
      break;
    }
    case 'line': {
      // drawn in scene coords relative to (x,y) origin after transform
      const dx = num(e.x2, 200) - num(e.x, 0);
      const dy = num(e.y2, 0) - num(e.y, 0);
      const p = Math.max(0, Math.min(1, num(e.progress, 1)));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(dx * p, dy * p);
      if ((e.stroke ?? 'none') === 'none') {
        ctx.strokeStyle = (e.fill as string) || '#fff';
        ctx.lineWidth = num(e.strokeWidth, 3);
      }
      ctx.stroke();
      break;
    }
    case 'polygon': {
      const sides = Math.max(3, Math.round(num(e.sides, 6)));
      const r = num(e.radius, 70);
      ctx.beginPath();
      for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * TAU - Math.PI / 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      paintPath(ctx, e);
      break;
    }
    case 'star': {
      const points = Math.max(3, Math.round(num(e.sides, 5)));
      const outer = num(e.radius, 70);
      const inner = num(e.innerRadius, outer * 0.45);
      ctx.beginPath();
      for (let i = 0; i <= points * 2; i++) {
        const r = i % 2 === 0 ? outer : inner;
        const a = (i / (points * 2)) * TAU - Math.PI / 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      paintPath(ctx, e);
      break;
    }
    case 'polyline': {
      const flat = (e.points as number[]) || [];
      if (flat.length < 4) break;
      let pts: [number, number][] = [];
      for (let i = 0; i + 1 < flat.length; i += 2) pts.push([flat[i] - num(e.x, 0), flat[i + 1] - num(e.y, 0)]);
      const prog = Math.max(0, Math.min(1, num(e.progress, 1)));
      if (prog < 1 && !e.closed) {
        // monotonic segment trim: zero-length at 0, full path exactly at 1
        const segs = pts.length - 1;
        const fracIdx = segs * prog;
        const keep = Math.min(pts.length, Math.floor(fracIdx) + 2);
        pts = pts.slice(0, keep);
        const f = Math.min(1, Math.max(0, fracIdx - (keep - 2)));
        const a = pts[keep - 2];
        const b = pts[keep - 1];
        pts[keep - 1] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      }
      ctx.beginPath();
      if (e.smooth) smoothPath(ctx, pts, !!e.closed && prog >= 1);
      else {
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
        if (e.closed && prog >= 1) ctx.closePath();
      }
      paintPath(ctx, e);
      break;
    }
    case 'text': {
      const size = num(e.fontSize, 72);
      const family = FONT_STACKS[(e.font as string) || 'sans'] || FONT_STACKS.sans;
      const weight = num(e.weight, 500);
      ctx.font = `${weight} ${size}px ${family}`;
      ctx.textAlign = ((e.align as CanvasTextAlign) || 'center') as CanvasTextAlign;
      ctx.textBaseline = 'middle';
      const ls = num(e.letterSpacing, 0);
      let content = String(e.text ?? 'Text');
      if (ls !== 0 && 'letterSpacing' in ctx) {
        (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${ls}px`;
      }
      // typewriter reveal: progress 0..1 exposes characters left to right
      const tp = num(e.progress, 1);
      const typing = tp < 1;
      if (typing) content = content.slice(0, Math.floor(Math.max(0, tp) * content.length));
      if ((e.fill ?? 'none') !== 'none') ctx.fillText(content, 0, 0);
      if ((e.stroke ?? 'none') !== 'none') ctx.strokeText(content, 0, 0);
      if (e.cursor && (typing || Math.floor(t * 2) % 2 === 0)) {
        const metrics = ctx.measureText(content);
        const align = (e.align as string) || 'center';
        const left = align === 'left' ? 0 : align === 'right' ? -metrics.width : -metrics.width / 2;
        const cw = size * 0.52;
        ctx.fillRect(left + metrics.width + size * 0.12, -size * 0.42, cw, size * 0.84);
      }
      break;
    }
    case 'wave': {
      const w = num(e.width, 600);
      const amp = num(e.amplitude, 40);
      const freq = num(e.frequency, 2);
      const speed = num(e.speed, 1);
      const steps = Math.max(32, Math.floor(w / 8));
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const px = -w / 2 + (i / steps) * w;
        const py = Math.sin((i / steps) * freq * TAU + t * speed * TAU * 0.35) * amp;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      if ((e.stroke ?? 'none') === 'none') {
        ctx.strokeStyle = (e.fill as string) || '#fff';
        ctx.lineWidth = num(e.strokeWidth, 3);
      }
      ctx.stroke();
      break;
    }
    case 'blob': {
      const r = num(e.radius, 100);
      const wob = num(e.wobble, 0.18);
      const detail = Math.max(5, Math.round(num(e.detail, 8)));
      const speed = num(e.speed, 1);
      const rand = mulberry32(entitySeed(e, scene));
      const phases: number[] = [];
      const freqs: number[] = [];
      for (let i = 0; i < detail; i++) {
        phases.push(rand() * TAU);
        freqs.push(0.5 + rand() * 1.2);
      }
      const pts: [number, number][] = [];
      for (let i = 0; i < detail; i++) {
        const a = (i / detail) * TAU;
        const off = Math.sin(t * speed * freqs[i] + phases[i]) * wob * r;
        const rr = r + off;
        pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
      }
      ctx.beginPath();
      smoothPath(ctx, pts, true);
      ctx.closePath();
      paintPath(ctx, e);
      break;
    }
    case 'dotgrid': {
      const rows = Math.max(1, Math.round(num(e.rows, 8)));
      const cols = Math.max(1, Math.round(num(e.cols, 12)));
      const gap = num(e.spacing, 48);
      const dr = num(e.dotRadius, 4);
      const rippleAmp = num(e.rippleAmp, 0);
      const rippleSpeed = num(e.rippleSpeed, 1.2);
      const flowAmp = num(e.flowAmp, 0);
      const flowSpeed = num(e.flowSpeed, 0.5);
      const flowScale = num(e.flowScale, 0.008);
      const hasFocus = e.focusX !== undefined || e.focusY !== undefined;
      // focus point arrives in scene coords; dots live relative to entity center
      const fx = num(e.focusX, 0) - num(e.x, 0);
      const fy = num(e.focusY, 0) - num(e.y, 0);
      const fRadius = Math.max(1, num(e.focusRadius, 220));
      const fStrength = num(e.focusStrength, 40);
      const w = (cols - 1) * gap;
      const h = (rows - 1) * gap;
      const maxDist = Math.hypot(w / 2, h / 2) || 1;
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          let px = -w / 2 + c * gap;
          let py = -h / 2 + r * gap;
          let rad = dr;
          if (rippleAmp > 0) {
            const d = Math.hypot(px, py) / maxDist;
            const wavePhase = Math.sin(t * rippleSpeed * TAU * 0.3 - d * TAU * 1.25);
            rad = Math.max(0.2, dr * (1 + rippleAmp * wavePhase));
          }
          if (flowAmp > 0) {
            // two incommensurate sine fields approximate organic flow
            px += Math.sin(py * flowScale * TAU * 10 + t * flowSpeed) * flowAmp;
            py += Math.sin(px * flowScale * TAU * 7.3 + t * flowSpeed * 0.8 + 1.7) * flowAmp * 0.8;
          }
          if (hasFocus) {
            const dx = px - fx;
            const dy = py - fy;
            const d = Math.hypot(dx, dy) || 1;
            const influence = Math.exp(-(d * d) / (fRadius * fRadius));
            px += (dx / d) * fStrength * influence;
            py += (dy / d) * fStrength * influence;
            rad *= 1 + influence * 0.9;
          }
          ctx.moveTo(px + rad, py);
          ctx.arc(px, py, rad, 0, TAU);
        }
      }
      paintPath(ctx, e);
      break;
    }
    case 'particles': {
      const count = Math.max(1, Math.min(600, Math.round(num(e.count, 40))));
      const spread = num(e.spread, 400);
      const sMin = num(e.sizeMin, 1.5);
      const sMax = num(e.sizeMax, 4);
      const speed = num(e.speed, 30);
      const dir = num(e.direction, -90) * DEG;
      const rand = mulberry32(entitySeed(e, scene));
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const baseA = rand() * TAU;
        const baseR = Math.sqrt(rand()) * spread;
        const size = sMin + rand() * (sMax - sMin);
        const vel = speed * (0.5 + rand());
        const wobblePhase = rand() * TAU;
        let px = Math.cos(baseA) * baseR + Math.cos(dir) * vel * t;
        let py = Math.sin(baseA) * baseR + Math.sin(dir) * vel * t;
        px += Math.sin(t * 0.7 + wobblePhase) * 14;
        py += Math.cos(t * 0.5 + wobblePhase * 1.7) * 14;
        // wrap within a 2.4*spread box; the box extends past the spread so
        // the seam sits outside typical compositions
        const box = spread * 2.4;
        px = ((px % box) + box * 1.5) % box - box / 2;
        py = ((py % box) + box * 1.5) % box - box / 2;
        ctx.moveTo(px + size, py);
        ctx.arc(px, py, size, 0, TAU);
      }
      paintPath(ctx, e);
      break;
    }
    case 'aurora': {
      // flowing mesh-gradient field: large soft color blobs drifting in a w x h region
      const aw = num(e.w, 1200);
      const ah = num(e.h, 700);
      const palette = (Array.isArray(e.colors) && e.colors.length ? e.colors : ['#5B8CFF', '#B05BFF', '#FF5B8C']) as string[];
      const count = Math.max(2, Math.min(8, Math.round(num(e.blobs, palette.length + 1))));
      const speed = num(e.speed, 0.5);
      const spread = num(e.spread, Math.min(aw, ah) * 0.55);
      const rand = mulberry32(entitySeed(e, scene));
      ctx.beginPath();
      ctx.rect(-aw / 2, -ah / 2, aw, ah);
      ctx.clip();
      for (let i = 0; i < count; i++) {
        const color = palette[i % palette.length];
        const baseX = (rand() - 0.5) * aw * 0.8;
        const baseY = (rand() - 0.5) * ah * 0.8;
        const phase = rand() * TAU;
        const freqA = 0.35 + rand() * 0.4;
        const freqB = 0.22 + rand() * 0.35;
        const r = spread * (0.7 + rand() * 0.6);
        const bx = baseX + Math.sin(t * speed * freqA + phase) * aw * 0.22;
        const by = baseY + Math.cos(t * speed * freqB + phase * 1.6) * ah * 0.22;
        const grad = ctx.createRadialGradient(bx, by, 0, bx, by, r);
        const rgba = parseColorToRgb(color);
        grad.addColorStop(0, `rgba(${rgba}, 0.85)`);
        grad.addColorStop(0.55, `rgba(${rgba}, 0.32)`);
        grad.addColorStop(1, `rgba(${rgba}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, TAU);
        ctx.fill();
      }
      break;
    }
    case 'orb': {
      // AI presence orb: soft halo, gradient core with a gently undulating rim
      const r = Math.max(1, num(e.radius, 120));
      const aura = num(e.aura, r * 0.9);
      const base = (e.fill as string) || '#4D9FFF';
      const rgb = parseColorToRgb(base);
      const haloColor = (e.glowColor as string) || base;
      const haloRgb = parseColorToRgb(haloColor);
      // halo
      const halo = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r + aura);
      halo.addColorStop(0, `rgba(${haloRgb}, 0.5)`);
      halo.addColorStop(0.6, `rgba(${haloRgb}, 0.16)`);
      halo.addColorStop(1, `rgba(${haloRgb}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r + aura, 0, TAU);
      ctx.fill();
      // undulating core rim (smooth, low-amplitude blob path)
      const wob = num(e.wobble, 0.05);
      const detail = Math.max(6, Math.round(num(e.detail, 10)));
      const speed = num(e.speed, 0.9);
      const rand = mulberry32(entitySeed(e, scene));
      const pts: [number, number][] = [];
      for (let i = 0; i < detail; i++) {
        const a = (i / detail) * TAU;
        const ph = rand() * TAU;
        const fq = 0.6 + rand() * 1.1;
        const rr = r * (1 + Math.sin(t * speed * fq + ph) * wob);
        pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
      }
      const core = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 1.05);
      core.addColorStop(0, `rgba(${lightenRgb(rgb, 0.55)}, 1)`);
      core.addColorStop(0.55, `rgba(${rgb}, 0.95)`);
      core.addColorStop(1, `rgba(${darkenRgb(rgb, 0.45)}, 0.9)`);
      ctx.fillStyle = core;
      ctx.beginPath();
      smoothPath(ctx, pts, true);
      ctx.closePath();
      ctx.fill();
      // top-light highlight arc
      ctx.strokeStyle = `rgba(${lightenRgb(rgb, 0.8)}, 0.5)`;
      ctx.lineWidth = Math.max(1.5, r * 0.02);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, -Math.PI * 0.85, -Math.PI * 0.25);
      ctx.stroke();
      break;
    }
    case 'glass': {
      // dark-glass panel: translucent fill, gradient border, moving light sweep
      const w = num(e.w, 520);
      const h = num(e.h, 320);
      const cr = Math.min(num(e.cornerRadius, 18), w / 2, h / 2);
      const tint = (e.fill as string) && e.fill !== 'none' ? (e.fill as string) : 'rgba(255,255,255,0.055)';
      const path = () => {
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, cr);
      };
      path();
      ctx.fillStyle = tint;
      ctx.fill();
      // light sweep clipped inside the panel
      const shine = num(e.shine, -1);
      if (shine >= -0.5 && shine <= 1.5) {
        ctx.save();
        path();
        ctx.clip();
        // shineWidth accepts px (>= 4) or a fraction of panel width (< 4)
        const swRaw = num(e.shineWidth, 0);
        const band = swRaw >= 4 ? swRaw : w * (swRaw > 0 ? swRaw : 0.28);
        const cx = -w / 2 - band + shine * (w + band * 2);
        const grad = ctx.createLinearGradient(cx - band, 0, cx + band, 0);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.5, 'rgba(255,255,255,0.14)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.save();
        ctx.rotate(-0.25);
        ctx.fillRect(-w, -h, w * 2, h * 2);
        ctx.restore();
        ctx.restore();
      }
      // gradient border
      const bFrom = (e.borderFrom as string) || 'rgba(255,255,255,0.38)';
      const bTo = (e.borderTo as string) || 'rgba(255,255,255,0.06)';
      const bg = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      bg.addColorStop(0, bFrom);
      bg.addColorStop(1, bTo);
      ctx.strokeStyle = bg;
      ctx.lineWidth = num(e.strokeWidth, 1.25);
      path();
      ctx.stroke();
      // inner top highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.10)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-w / 2 + cr, -h / 2 + 1.5);
      ctx.lineTo(w / 2 - cr, -h / 2 + 1.5);
      ctx.stroke();
      break;
    }
    case 'linegrid': {
      // blueprint grid: ruled lines over a w x h region, optional intersection ticks
      const w = num(e.w, 900);
      const h = num(e.h, 560);
      const gap = Math.max(8, num(e.spacing, 80));
      const prog = Math.max(0, Math.min(1, num(e.progress, 1)));
      const stroke = (e.stroke as string) || '#3A3A42';
      ctx.strokeStyle = stroke;
      ctx.lineWidth = num(e.strokeWidth, 1);
      ctx.lineCap = 'butt';
      const dash = num(e.dash, 0);
      if (dash > 0) {
        ctx.setLineDash([dash, num(e.gap, dash)]);
        ctx.lineDashOffset = num(e.dashOffset, 0);
      }
      const colsN = Math.floor(w / gap);
      const rowsN = Math.floor(h / gap);
      const gw = colsN * gap;
      const gh = rowsN * gap;
      const total = colsN + rowsN + 2;
      let idx = 0;
      ctx.beginPath();
      for (let c = 0; c <= colsN; c++, idx++) {
        const local = Math.max(0, Math.min(1, prog * total - idx));
        if (local <= 0) continue;
        const px = -gw / 2 + c * gap;
        ctx.moveTo(px, -gh / 2);
        ctx.lineTo(px, -gh / 2 + gh * local);
      }
      for (let r2 = 0; r2 <= rowsN; r2++, idx++) {
        const local = Math.max(0, Math.min(1, prog * total - idx));
        if (local <= 0) continue;
        const py = -gh / 2 + r2 * gap;
        ctx.moveTo(-gw / 2, py);
        ctx.lineTo(-gw / 2 + gw * local, py);
      }
      ctx.stroke();
      if (e.ticks && prog >= 1) {
        const ts = num(e.tickSize, 5);
        ctx.setLineDash([]);
        ctx.beginPath();
        for (let c = 0; c <= colsN; c++) {
          for (let r2 = 0; r2 <= rowsN; r2++) {
            const px = -gw / 2 + c * gap;
            const py = -gh / 2 + r2 * gap;
            ctx.moveTo(px - ts, py);
            ctx.lineTo(px + ts, py);
            ctx.moveTo(px, py - ts);
            ctx.lineTo(px, py + ts);
          }
        }
        ctx.stroke();
      }
      break;
    }
    case 'dottext': {
      // dot-matrix typography that assembles from scatter
      const content = String(e.text ?? 'MOTIF');
      const size = num(e.fontSize, 140);
      const weight = num(e.weight, 700);
      const fontKey = (e.font as string) || 'sans';
      const step = Math.max(3, num(e.spacing, Math.max(6, size / 14)));
      const pts = sampleTextDots(content, fontKey, size, weight, step);
      const dr = num(e.dotRadius, step * 0.32);
      const prog = Math.max(0, Math.min(1, num(e.progress, 1)));
      const scatterDist = num(e.scatter, size * 1.6);
      const rand = mulberry32(entitySeed(e, scene) ^ 0x9e37);
      ctx.beginPath();
      for (const [tx, ty] of pts) {
        const rOrder = rand();
        const ang = rand() * TAU;
        const dist = (0.35 + rand() * 0.65) * scatterDist;
        // staggered per-dot assembly
        const local = Math.max(0, Math.min(1, (prog * 1.6 - rOrder * 0.6) / 1.0));
        const ease = 1 - Math.pow(1 - local, 3);
        const px = tx + Math.cos(ang) * dist * (1 - ease);
        const py = ty + Math.sin(ang) * dist * (1 - ease);
        const rad = dr * (0.25 + 0.75 * ease);
        if (ease <= 0.01) continue;
        ctx.moveTo(px + rad, py);
        ctx.arc(px, py, rad, 0, TAU);
      }
      paintPath(ctx, e);
      break;
    }
    case 'image': {
      if (!e.src) break;
      const img = getImage(e.src as string);
      if (!img) break;
      const aspect = img.naturalHeight / img.naturalWidth;
      const w = num(e.w, 400);
      const h = num(e.h, w * aspect);
      try {
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
      } catch {
        // Bad imported image handles should not take down preview or export.
      }
      break;
    }
    case 'dotimage': {
      if (!e.src) break;
      const w = num(e.w, 600);
      const step = Math.max(3, num(e.spacing, Math.max(5, w / 60)));
      const sample = sampleImageDots(e.src as string, w, step);
      if (!sample) break;
      const dr = num(e.dotRadius, step * 0.34);
      const prog = Math.max(0, Math.min(1, num(e.progress, 1)));
      const scatterDist = num(e.scatter, w * 0.5);
      const rand = mulberry32(entitySeed(e, scene) ^ 0x517c);
      const useSource = (e.colorMode ?? 'source') === 'source' && (e.fill ?? 'none') !== 'none' ? false : (e.colorMode ?? 'source') === 'source';
      const paths: Path2D[] = sample.colors.map(() => new Path2D());
      const single = new Path2D();
      for (const [tx, ty, bucket] of sample.pts) {
        const rOrder = rand();
        const ang = rand() * TAU;
        const dist = (0.35 + rand() * 0.65) * scatterDist;
        const local = Math.max(0, Math.min(1, (prog * 1.6 - rOrder * 0.6) / 1.0));
        const easeV = 1 - Math.pow(1 - local, 3);
        if (easeV <= 0.01) continue;
        const px = tx + Math.cos(ang) * dist * (1 - easeV);
        const py = ty + Math.sin(ang) * dist * (1 - easeV);
        const rad = dr * (0.25 + 0.75 * easeV);
        const target = useSource ? paths[bucket] : single;
        target.moveTo(px + rad, py);
        target.arc(px, py, rad, 0, TAU);
      }
      if (useSource) {
        for (let i = 0; i < paths.length; i++) {
          ctx.fillStyle = sample.colors[i];
          ctx.fill(paths[i]);
        }
      } else {
        ctx.fillStyle = (e.fill as string) && e.fill !== 'none' ? (e.fill as string) : '#F2F2F2';
        ctx.fill(single);
      }
      break;
    }
    case 'group': {
      if (depth < 5) {
        for (const child of (e.children as Entity[]) ?? []) {
          if (child.visible === false) continue;
          drawResolved(ctx, child, scene, t, opacity, depth + 1);
        }
      }
      break;
    }
  }
  ctx.restore();
}

/**
 * Resolve and draw an entity, expanding its repeater if present. Copy i is
 * resolved at t - delay*i (keyframes and behaviors stagger per copy) and its
 * per-copy transform composes i times around the copy's own anchor.
 */
function drawResolved(
  ctx: CanvasRenderingContext2D,
  entity: Entity,
  scene: Scene,
  t: number,
  parentAlpha = 1,
  depth = 0
) {
  const rep = entity.repeat;
  if (rep && rep.count > 1) {
    const n = Math.min(240, Math.floor(rep.count));
    const offX = rep.offsetX ?? 0;
    const offY = rep.offsetY ?? 0;
    const rot = (rep.rotate ?? 0) * DEG;
    const sc = rep.scaleStep ?? 1;
    const opStep = rep.opacityStep ?? 1;
    const delay = rep.delay ?? 0;
    for (let i = 0; i < n; i++) {
      const ti = t - delay * i;
      const r = resolveEntity(entity, ti);
      const ax = num(r.x, 0);
      const ay = num(r.y, 0);
      ctx.save();
      ctx.translate(ax, ay);
      for (let j = 0; j < i; j++) {
        ctx.translate(offX, offY);
        ctx.rotate(rot);
        if (sc !== 1) ctx.scale(sc, sc);
      }
      ctx.translate(-ax, -ay);
      drawEntity(ctx, r, scene, ti, parentAlpha * Math.pow(opStep, i), depth);
      ctx.restore();
    }
  } else {
    drawEntity(ctx, resolveEntity(entity, t), scene, t, parentAlpha, depth);
  }
}

let grainCanvas: HTMLCanvasElement | null = null;
function getGrain(): HTMLCanvasElement {
  if (grainCanvas) return grainCanvas;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  const img = g.createImageData(256, 256);
  const rand = mulberry32(42);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(rand() * 255);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 26;
  }
  g.putImageData(img, 0, 0);
  grainCanvas = c;
  return c;
}

let checkerPattern: CanvasPattern | null = null;
function getChecker(ctx: CanvasRenderingContext2D): CanvasPattern {
  if (checkerPattern) return checkerPattern;
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const g = c.getContext('2d')!;
  g.fillStyle = '#222127';
  g.fillRect(0, 0, 32, 32);
  g.fillStyle = '#2B2A31';
  g.fillRect(0, 0, 16, 16);
  g.fillRect(16, 16, 16, 16);
  checkerPattern = ctx.createPattern(c, 'repeat')!;
  return checkerPattern;
}

export interface RenderOptions {
  /** editor-only: draw a checkerboard behind transparent scenes */
  checker?: boolean;
}

/** Render scene at time t into a 2D context. Pure w.r.t. (scene, t). */
export function renderScene(ctx: CanvasRenderingContext2D, scene: Scene, t: number, opts?: RenderOptions) {
  const { width, height } = scene;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;

  if (scene.background === 'transparent') {
    ctx.clearRect(0, 0, width, height);
    if (opts?.checker) {
      ctx.fillStyle = getChecker(ctx);
      ctx.fillRect(0, 0, width, height);
    }
  } else {
    if (scene.bgGradient) {
      const g = scene.bgGradient;
      let grad: CanvasGradient;
      if (g.type === 'radial') {
        grad = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, Math.max(width, height) * 0.75);
      } else {
        const a = (g.angle ?? 90) * DEG;
        const cx = width / 2;
        const cy = height / 2;
        const len = (Math.abs(Math.cos(a)) * width + Math.abs(Math.sin(a)) * height) / 2;
        grad = ctx.createLinearGradient(cx - Math.cos(a) * len, cy - Math.sin(a) * len, cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      }
      grad.addColorStop(0, g.from);
      grad.addColorStop(1, g.to);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = scene.background || '#000';
    }
    ctx.fillRect(0, 0, width, height);
  }

  for (const entity of scene.entities) {
    if (entity.visible === false) continue;
    drawResolved(ctx, entity as Entity, scene, t);
  }

  const grain = scene.grain ?? 0;
  if (grain > 0) {
    ctx.globalAlpha = Math.min(1, grain);
    ctx.globalCompositeOperation = 'overlay';
    const tile = getGrain();
    for (let gy = 0; gy < height; gy += 256) {
      for (let gx = 0; gx < width; gx += 256) {
        ctx.drawImage(tile, gx, gy);
      }
    }
  }
  ctx.restore();
}
