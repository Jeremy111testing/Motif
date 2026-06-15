import { useEffect, useRef, useState } from 'react';
import { BACKGROUND_ID, findEntityByPath, useStore } from '../state/store';
import type { Entity } from '../engine/types';
import { renderScene } from '../engine/render';
import { resolveEntity } from '../engine/animate';
import { boundsOf } from '../engine/bounds';
import { safeAreaRect, type Rect } from '../engine/safeArea';
import { audioEngine } from '../engine/audio';

const round3 = (v: number) => Math.round(v * 1000) / 1000;

/** Shift every numeric keyframe of the given properties by per-property deltas. */
function shiftTracks(orig: Entity, deltas: Record<string, number>): Entity['animations'] {
  if (!orig.animations?.some((tr) => tr.property in deltas)) return undefined;
  return orig.animations.map((tr) =>
    tr.property in deltas
      ? {
          ...tr,
          keyframes: tr.keyframes.map((k) =>
            typeof k.value === 'number' ? { ...k, value: round3(k.value + deltas[tr.property]) } : k
          ),
        }
      : tr
  );
}

/**
 * Transform patches that respect animation: bases move AND any keyframe
 * tracks for the same property move with them, so dragging an entity whose
 * position/scale/rotation is animated transforms the whole gesture instead
 * of being silently overridden by its own keyframes.
 */
function movePatch(orig: Entity, nx: number, ny: number): Partial<Entity> {
  const patch: Partial<Entity> = { x: Math.round(nx), y: Math.round(ny) };
  const anims = shiftTracks(orig, { x: nx - orig.x, y: ny - orig.y });
  if (anims) patch.animations = anims;
  return patch;
}

function rotatePatch(orig: Entity, deg: number): Partial<Entity> {
  const base = typeof orig.rotation === 'number' ? orig.rotation : 0;
  const patch: Partial<Entity> = { rotation: Math.round(deg * 10) / 10 };
  const anims = shiftTracks(orig, { rotation: deg - base });
  if (anims) patch.animations = anims;
  return patch;
}

function scalePatch(orig: Entity, factor: number): Partial<Entity> {
  const base = typeof orig.scale === 'number' ? orig.scale : 1;
  const patch: Partial<Entity> = { scale: round3(base * factor) };
  if (orig.animations?.some((tr) => tr.property === 'scale')) {
    patch.animations = orig.animations.map((tr) =>
      tr.property === 'scale'
        ? {
            ...tr,
            keyframes: tr.keyframes.map((k) =>
              typeof k.value === 'number' ? { ...k, value: round3(k.value * factor) } : k
            ),
          }
        : tr
    );
  }
  return patch;
}

/** Map a pointer event to scene coordinates. */
function toSceneCoords(canvas: HTMLCanvasElement, sceneW: number, sceneH: number, ev: { clientX: number; clientY: number }) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * sceneW,
    y: ((ev.clientY - rect.top) / rect.height) * sceneH,
  };
}

/**
 * Test a point against an entity's TRUE bounds: map the pointer into the
 * entity's local frame and check the (padded) box. Returns the box's scene
 * area when hit (Infinity when missed) — among overlapping hits the SMALLEST
 * layer wins, so dots beat grids and thin lines beat full-canvas backdrops.
 */
function hitArea(
  r: ReturnType<typeof resolveEntity>,
  px: number,
  py: number,
  padUnits: number,
  unitScale: number
): number {
  const b = boundsOf(r);
  const s = typeof r.scale === 'number' && r.scale !== 0 ? Math.abs(r.scale) : 1;
  const rot = (Number(r.rotation) || 0) * DEG;
  const cos = Math.cos(-rot);
  const sin = Math.sin(-rot);
  const dx = px - (Number(r.x) || 0);
  const dy = py - (Number(r.y) || 0);
  const lx = (dx * cos - dy * sin) / s;
  const ly = (dx * sin + dy * cos) / s;
  const hw = b.w / 2 + padUnits / s;
  const hh = b.h / 2 + padUnits / s;
  const inside = Math.abs(lx - b.ox) <= hw && Math.abs(ly - b.oy) <= hh;
  return inside ? b.w * b.h * s * s * unitScale * unitScale : Infinity;
}

const DEG = Math.PI / 180;

function drawSafeRect(ctx: CanvasRenderingContext2D, rect: Rect) {
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.stroke();
}

function drawSafeAreaOverlay(ctx: CanvasRenderingContext2D, scene: { width: number; height: number }, unit: number) {
  const action = safeAreaRect(scene, 'action');
  const title = safeAreaRect(scene, 'title');
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.2 * unit;
  ctx.strokeStyle = 'rgba(244,239,231,0.28)';
  ctx.setLineDash([12 * unit, 9 * unit]);
  drawSafeRect(ctx, action);

  ctx.setLineDash([]);
  ctx.lineWidth = 1.6 * unit;
  ctx.strokeStyle = 'rgba(125,211,252,0.9)';
  ctx.fillStyle = 'rgba(125,211,252,0.045)';
  ctx.fillRect(title.x, title.y, title.w, title.h);
  drawSafeRect(ctx, title);
  ctx.restore();
}

function isInteractableAtPlayhead(entity: ReturnType<typeof resolveEntity>): boolean {
  return typeof entity.opacity !== 'number' || entity.opacity > 0;
}

/** Pointer capture that tolerates already-released pointers (pen/touch lift between events). */
function capturePointer(el: Element, pointerId: number) {
  try {
    el.setPointerCapture(pointerId);
  } catch {
    /* pointer already gone — drag still tracks via move events */
  }
}

function releasePointer(el: Element | null, pointerId: number) {
  try {
    el?.releasePointerCapture(pointerId);
  } catch {
    /* never captured */
  }
}

/**
 * Scene-space frame of a group at time t. Children live in group-local
 * coordinates (the renderer translates → rotates → scales the group before
 * drawing them), so on-canvas child editing maps through this frame.
 */
function groupFrame(group: Entity, t: number) {
  const g = resolveEntity(group, t);
  const gx = Number(g.x) || 0;
  const gy = Number(g.y) || 0;
  const rot = (Number(g.rotation) || 0) * DEG;
  const scale = typeof g.scale === 'number' ? g.scale : 1;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const safe = Math.abs(scale) < 1e-6 ? 1e-6 : scale;
  return {
    rot,
    scale,
    toScene(p: { x: number; y: number }) {
      const sx = p.x * scale;
      const sy = p.y * scale;
      return { x: gx + sx * cos - sy * sin, y: gy + sx * sin + sy * cos };
    },
    toLocal(p: { x: number; y: number }) {
      const dx = p.x - gx;
      const dy = p.y - gy;
      return { x: (dx * cos + dy * sin) / safe, y: (-dx * sin + dy * cos) / safe };
    },
  };
}

type DragState =
  | {
      kind: 'move';
      id: string;
      orig: Entity;
      offX: number;
      offY: number;
      /** set for group children: the group frame at drag start */
      frame?: ReturnType<typeof groupFrame>;
      /** other multi-selected top-level layers that ride along with the drag */
      extras?: { id: string; orig: Entity }[];
    }
  | { kind: 'scale'; id: string; orig: Entity; cx: number; cy: number; startDist: number }
  | { kind: 'rotate'; id: string; orig: Entity; cx: number; cy: number; startAngle: number };

interface HandleLayout {
  cx: number;
  cy: number;
  /** half-extents of the true content box (scene units, scale applied) */
  hw: number;
  hh: number;
  rot: number; // radians
  corners: [number, number][];
  rotate: [number, number];
}

/**
 * The stage: live render loop, click-to-select, and Canva-style transform
 * controls — drag to move, corner handles to scale, the stem handle to
 * rotate (snapping near 15° increments).
 */
export function Stage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  /** scene units per CSS pixel — keeps handles a constant on-screen size */
  const unitsPerPxRef = useRef(2.4);
  /** stage view transform: zoom about the canvas center plus a pan offset */
  const viewRef = useRef({ z: 1, panX: 0, panY: 0 });
  /** snap guides active during a move drag (scene coords) */
  const guideRef = useRef<{ x: number | null; y: number | null }>({ x: null, y: null });
  const spaceHeld = useRef(false);
  const panDrag = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(null);
  /** marquee selection in progress (scene coords); base = selection to extend (shift) */
  const marqueeRef = useRef<{ x0: number; y0: number; x1: number; y1: number; base: string[] } | null>(null);

  const scene = useStore((s) => s.scene);
  const showSafeAreaOverlay = useStore((s) => s.showSafeAreaOverlay);
  const select = useStore((s) => s.select);
  /** inline text editor opened by double-clicking a text/dottext layer */
  const [textEdit, setTextEdit] = useState<{
    id: string;
    value: string;
    left: number;
    top: number;
    px: number;
    color: string;
  } | null>(null);

  function openTextEditor(id: string) {
    const st = useStore.getState();
    const ent = findEntityByPath(st.scene, id);
    if (!ent || (ent.type !== 'text' && ent.type !== 'dottext')) return;
    const box = layoutFor(id);
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!box || !canvas || !stage) return;
    const cRect = canvas.getBoundingClientRect();
    const sRect = stage.getBoundingClientRect();
    if (cRect.width < 1) return;
    const fontScene = typeof ent.fontSize === 'number' ? ent.fontSize : 96;
    st.setPlaying(false);
    setTextEdit({
      id,
      value: String(ent.text ?? ''),
      left: cRect.left - sRect.left + (box.cx / st.scene.width) * cRect.width,
      top: cRect.top - sRect.top + (box.cy / st.scene.height) * cRect.height,
      px: Math.max(12, (fontScene / st.scene.width) * cRect.width),
      color: typeof ent.fill === 'string' && ent.fill !== 'none' ? ent.fill : '#F4EFE7',
    });
  }

  function commitTextEdit(next: typeof textEdit) {
    if (next) useStore.getState().updateEntity(next.id, { text: next.value });
    setTextEdit(null);
  }

  function applyView() {
    const c = canvasRef.current;
    if (!c) return;
    const { z, panX, panY } = viewRef.current;
    c.style.transform = `translate(${panX}px, ${panY}px) scale(${z})`;
    const badge = stageRef.current?.querySelector('.stage-zoom');
    if (badge) badge.textContent = z === 1 && !panX && !panY ? '' : `${Math.round(z * 100)}% · 0 to reset`;
    const rect = c.getBoundingClientRect();
    if (rect.width > 0) unitsPerPxRef.current = useStore.getState().scene.width / rect.width;
  }

  function resetView() {
    viewRef.current = { z: 1, panX: 0, panY: 0 };
    applyView();
  }

  /** Scene units per CSS pixel, computed from the live canvas rect — the
   *  cached ref can be stale when the canvas mounted without layout. */
  function unitsPerPx(): number {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect && rect.width > 0) {
      unitsPerPxRef.current = useStore.getState().scene.width / rect.width;
    }
    return unitsPerPxRef.current;
  }

  /** Selection box for the selected entity — top-level or a group child. */
  function handleLayout(): HandleLayout | null {
    const id = useStore.getState().selectedId;
    return id ? layoutFor(id) : null;
  }

  function layoutFor(id: string): HandleLayout | null {
    const st = useStore.getState();
    if (!id || id === BACKGROUND_ID) return null;
    const pad = 8 * unitsPerPx();
    let cx: number;
    let cy: number;
    let hw: number;
    let hh: number;
    let rot: number;
    if (id.includes(':')) {
      const group = st.scene.entities.find((e) => e.id === id.split(':')[0]);
      const child = findEntityByPath(st.scene, id);
      if (!group || !child) return null;
      const frame = groupFrame(group, st.time);
      const rc = resolveEntity(child, st.time);
      const b = boundsOf(rc);
      const cs = typeof rc.scale === 'number' && rc.scale !== 0 ? Math.abs(rc.scale) : 1;
      const childRot = (Number(rc.rotation) || 0) * DEG;
      // the box center offset lives in the child's own frame
      const offX = b.ox * cs;
      const offY = b.oy * cs;
      const gx = (Number(rc.x) || 0) + offX * Math.cos(childRot) - offY * Math.sin(childRot);
      const gy = (Number(rc.y) || 0) + offX * Math.sin(childRot) + offY * Math.cos(childRot);
      const center = frame.toScene({ x: gx, y: gy });
      const k = Math.abs(frame.scale) || 1;
      cx = center.x;
      cy = center.y;
      hw = (b.w / 2) * cs * k + pad;
      hh = (b.h / 2) * cs * k + pad;
      rot = frame.rot + childRot;
    } else {
      const ent = st.scene.entities.find((e) => e.id === id);
      if (!ent) return null;
      const r = resolveEntity(ent, st.time);
      const b = boundsOf(r);
      const s = typeof r.scale === 'number' && r.scale !== 0 ? Math.abs(r.scale) : 1;
      rot = (Number(r.rotation) || 0) * DEG;
      const offX = b.ox * s;
      const offY = b.oy * s;
      cx = (Number(r.x) || 0) + offX * Math.cos(rot) - offY * Math.sin(rot);
      cy = (Number(r.y) || 0) + offX * Math.sin(rot) + offY * Math.cos(rot);
      hw = (b.w / 2) * s + pad;
      hh = (b.h / 2) * s + pad;
    }
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const local: [number, number][] = [
      [-hw, -hh],
      [hw, -hh],
      [hw, hh],
      [-hw, hh],
    ];
    const corners = local.map(([lx, ly]) => [cx + lx * cos - ly * sin, cy + lx * sin + ly * cos] as [number, number]);
    const stem = hh + 40 * unitsPerPxRef.current * 0.45;
    const rotate: [number, number] = [cx + stem * sin, cy - stem * cos];
    return { cx, cy, hw, hh, rot, corners, rotate };
  }

  // imperative render loop — reads store directly to avoid re-render churn
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    let last = performance.now();
    // soundtrack sync state: start on play, stop on pause, resync on wrap/jump/turnaround
    let audioWasPlaying = false;
    let audioLastT = 0;
    let audioDir: 1 | -1 = 1;

    const ro = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0) unitsPerPxRef.current = useStore.getState().scene.width / rect.width;
    });
    ro.observe(canvas);

    const tick = (now: number) => {
      const st = useStore.getState();
      const sc = st.scene;
      if (canvas.width !== sc.width || canvas.height !== sc.height) {
        canvas.width = sc.width;
        canvas.height = sc.height;
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0) unitsPerPxRef.current = sc.width / rect.width;
      }
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      let t = st.time;
      let dir = st.direction;
      if (st.playing) {
        const bounce = st.loop && st.loopMode === 'bounce';
        if (!bounce && dir < 0) dir = 1;
        t += dt * dir;
        if (bounce) {
          // mirror loop: reflect at both ends, 0 -> duration -> 0 -> ...
          // so repeat playback continues through the bounce
          if (dir > 0 && t >= sc.duration) {
            t = Math.max(0, sc.duration * 2 - t);
            dir = -1;
          } else if (dir < 0 && t <= 0) {
            t = Math.min(sc.duration, -t);
            dir = 1;
          }
        } else if (t >= sc.duration) {
          t = st.loop ? t % sc.duration : sc.duration;
        }
        st.setTime(t);
        if (dir !== st.direction) st.setDirection(dir);
      }

      if (st.playing && !audioWasPlaying) {
        audioEngine.playFrom(sc, t, dir);
      } else if (!st.playing && audioWasPlaying) {
        audioEngine.stop();
      } else if (st.playing && dir !== audioDir) {
        // bounce turnaround: reschedule mirrored, skipping the cue that just hit
        audioEngine.playFrom(sc, t, dir, 0.06);
      } else if (st.playing && Math.abs(t - audioLastT) > 0.35) {
        // loop wrap or a jump (template load, undo, AI replace)
        audioEngine.playFrom(sc, t, dir);
      }
      audioWasPlaying = st.playing;
      audioLastT = t;
      audioDir = dir;

      renderScene(ctx, sc, t, { checker: true });
      if (st.showSafeAreaOverlay) drawSafeAreaOverlay(ctx, sc, unitsPerPxRef.current);

      // alignment guides while dragging
      const guides = guideRef.current;
      if (guides.x !== null || guides.y !== null) {
        ctx.save();
        ctx.strokeStyle = 'rgba(217,119,87,0.85)';
        ctx.lineWidth = 1.2 * unitsPerPxRef.current;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        if (guides.x !== null) {
          ctx.moveTo(guides.x, 0);
          ctx.lineTo(guides.x, sc.height);
        }
        if (guides.y !== null) {
          ctx.moveTo(0, guides.y);
          ctx.lineTo(sc.width, guides.y);
        }
        ctx.stroke();
        // coordinate labels so precise placement reads at a glance
        const u = unitsPerPxRef.current;
        ctx.setLineDash([]);
        ctx.font = `${11 * u}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.fillStyle = 'rgba(217,119,87,0.95)';
        if (guides.x !== null) ctx.fillText(`x ${Math.round(guides.x)}`, guides.x + 6 * u, 16 * u);
        if (guides.y !== null) ctx.fillText(`y ${Math.round(guides.y)}`, 8 * u, guides.y - 6 * u);
        ctx.restore();
      }

      // marquee rectangle while rubber-band selecting
      const mq = marqueeRef.current;
      if (mq) {
        const u2 = unitsPerPxRef.current;
        ctx.save();
        ctx.fillStyle = 'rgba(217,119,87,0.08)';
        ctx.strokeStyle = 'rgba(217,119,87,0.8)';
        ctx.lineWidth = 1 * u2;
        ctx.setLineDash([6 * u2, 5 * u2]);
        const rx = Math.min(mq.x0, mq.x1);
        const ry = Math.min(mq.y0, mq.y1);
        ctx.fillRect(rx, ry, Math.abs(mq.x1 - mq.x0), Math.abs(mq.y1 - mq.y0));
        ctx.strokeRect(rx, ry, Math.abs(mq.x1 - mq.x0), Math.abs(mq.y1 - mq.y0));
        ctx.restore();
      }

      // thin outlines for the rest of the multi-selection (primary gets handles)
      const sel = useStore.getState();
      if (sel.selectedIds.length > 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(217,119,87,0.55)';
        ctx.lineWidth = 1.1 * unitsPerPxRef.current;
        for (const sid of sel.selectedIds) {
          if (sid === sel.selectedId) continue;
          const b = layoutFor(sid);
          if (!b) continue;
          ctx.beginPath();
          ctx.moveTo(b.corners[0][0], b.corners[0][1]);
          for (let i = 1; i < 4; i++) ctx.lineTo(b.corners[i][0], b.corners[i][1]);
          ctx.closePath();
          ctx.stroke();
        }
        ctx.restore();
      }

      // transform controls for the selection
      const box = handleLayout();
      if (box) {
        const u = unitsPerPxRef.current;
        const lw = 1.4 * u;
        const handleR = 5 * u;
        ctx.save();
        ctx.strokeStyle = 'rgba(217,119,87,0.95)';
        ctx.fillStyle = '#F4EFE7';
        ctx.lineWidth = lw;
        // box
        ctx.beginPath();
        ctx.moveTo(box.corners[0][0], box.corners[0][1]);
        for (let i = 1; i < 4; i++) ctx.lineTo(box.corners[i][0], box.corners[i][1]);
        ctx.closePath();
        ctx.stroke();
        // rotate stem + knob
        const topMid = [
          (box.corners[0][0] + box.corners[1][0]) / 2,
          (box.corners[0][1] + box.corners[1][1]) / 2,
        ];
        ctx.beginPath();
        ctx.moveTo(topMid[0], topMid[1]);
        ctx.lineTo(box.rotate[0], box.rotate[1]);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(box.rotate[0], box.rotate[1], handleR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // corner handles
        for (const [hx, hy] of box.corners) {
          ctx.beginPath();
          ctx.rect(hx - handleR, hy - handleR, handleR * 2, handleR * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function hitTest(sx: number, sy: number): string | null {
    const st = useStore.getState();
    const t = st.time;
    let best: string | null = null;
    let bestDist = Infinity;
    // iterate top-most first; among everything under the pointer the smallest
    // layer wins (ties go to the entity drawn on top via the strict <)
    const PAD = 12;
    for (let i = st.scene.entities.length - 1; i >= 0; i--) {
      const ent = st.scene.entities[i];
      if (ent.visible === false) continue;
      const r = resolveEntity(ent, t);
      if (!isInteractableAtPlayhead(r)) continue;
      const area = hitArea(r, sx, sy, PAD, 1);
      if (area < bestDist) {
        best = ent.id;
        bestDist = area;
      }
      // descend one level into groups: children are selectable as "group:child"
      if (ent.type === 'group' && ent.children?.length) {
        const frame = groupFrame(ent, t);
        const lp = frame.toLocal({ x: sx, y: sy });
        const k = Math.abs(frame.scale) || 1;
        for (let j = ent.children.length - 1; j >= 0; j--) {
          const child = ent.children[j];
          if (child.visible === false) continue;
          const rc = resolveEntity(child, t);
          if (!isInteractableAtPlayhead(rc)) continue;
          const cArea = hitArea(rc, lp.x, lp.y, PAD / k, k);
          if (cArea < bestDist) {
            best = `${ent.id}:${child.id}`;
            bestDist = cArea;
          }
        }
      }
    }
    return best;
  }

  /** Which handle (if any) is under the pointer, in scene coords. */
  function hitHandle(p: { x: number; y: number }): 'rotate' | number | null {
    const box = handleLayout();
    if (!box) return null;
    const hitR = 11 * unitsPerPx();
    if (Math.hypot(p.x - box.rotate[0], p.y - box.rotate[1]) < hitR) return 'rotate';
    for (let i = 0; i < 4; i++) {
      if (Math.hypot(p.x - box.corners[i][0], p.y - box.corners[i][1]) < hitR) return i;
    }
    return null;
  }

  /** Snap a move so the dragged layer's CENTER OR EDGES land on other layers'
   *  centers/edges, the canvas edges, or the scene center. Rotated layers
   *  snap by center only (axis-aligned edges don't survive rotation). */
  function snapMove(id: string, nx: number, ny: number, disable: boolean): { x: number; y: number } {
    guideRef.current = { x: null, y: null };
    if (disable) return { x: nx, y: ny };
    const st = useStore.getState();
    const thr = 7 * unitsPerPx();

    // the dragged layer's own snap points, as offsets from its anchor
    let ownX = [0];
    let ownY = [0];
    const dragged = findEntityByPath(st.scene, id);
    if (dragged && !id.includes(':')) {
      const dr = resolveEntity(dragged, st.time);
      if (!(Number(dr.rotation) || 0)) {
        const b = boundsOf(dr);
        const s = typeof dr.scale === 'number' && dr.scale !== 0 ? Math.abs(dr.scale) : 1;
        ownX = [b.ox * s, (b.ox - b.w / 2) * s, (b.ox + b.w / 2) * s];
        ownY = [b.oy * s, (b.oy - b.h / 2) * s, (b.oy + b.h / 2) * s];
      }
    }

    // targets: canvas frame + every other layer's center and (unrotated) edges
    const xT = [0, st.scene.width / 2, st.scene.width];
    const yT = [0, st.scene.height / 2, st.scene.height];
    for (const e of st.scene.entities) {
      if (e.visible === false) continue;
      if (e.id !== id) {
        const r = resolveEntity(e, st.time);
        if (!isInteractableAtPlayhead(r)) continue;
        const rx = Number(r.x) || 0;
        const ry = Number(r.y) || 0;
        if (!(Number(r.rotation) || 0)) {
          const b = boundsOf(r);
          const s = typeof r.scale === 'number' && r.scale !== 0 ? Math.abs(r.scale) : 1;
          xT.push(rx + (b.ox - b.w / 2) * s, rx + b.ox * s, rx + (b.ox + b.w / 2) * s);
          yT.push(ry + (b.oy - b.h / 2) * s, ry + b.oy * s, ry + (b.oy + b.h / 2) * s);
        } else {
          xT.push(rx);
          yT.push(ry);
        }
      }
      if (e.type === 'group' && e.children?.length) {
        const frame = groupFrame(e, st.time);
        for (const c of e.children) {
          if (c.visible === false || `${e.id}:${c.id}` === id) continue;
          const rc = resolveEntity(c, st.time);
          if (!isInteractableAtPlayhead(rc)) continue;
          const sp = frame.toScene({ x: c.x, y: c.y });
          xT.push(Math.round(sp.x));
          yT.push(Math.round(sp.y));
        }
      }
    }

    // best (smallest) correction across own-point x target combinations
    let dx = Infinity;
    let gx: number | null = null;
    for (const o of ownX) {
      for (const t of xT) {
        const d = t - (nx + o);
        if (Math.abs(d) < thr && Math.abs(d) < Math.abs(dx)) {
          dx = d;
          gx = t;
        }
      }
    }
    let dy = Infinity;
    let gy: number | null = null;
    for (const o of ownY) {
      for (const t of yT) {
        const d = t - (ny + o);
        if (Math.abs(d) < thr && Math.abs(d) < Math.abs(dy)) {
          dy = d;
          gy = t;
        }
      }
    }
    guideRef.current = { x: gx, y: gy };
    return { x: Number.isFinite(dx) ? nx + dx : nx, y: Number.isFinite(dy) ? ny + dy : ny };
  }

  function onWheel(ev: React.WheelEvent<HTMLDivElement>) {
    ev.preventDefault();
    const stage = stageRef.current!;
    const rect = stage.getBoundingClientRect();
    const view = viewRef.current;
    // when zoomed in, a plain wheel/two-finger scroll pans the view;
    // ctrl/cmd+wheel (and trackpad pinch, which sets ctrlKey) always zooms
    if (!ev.ctrlKey && !ev.metaKey && view.z > 1) {
      view.panX -= ev.deltaX;
      view.panY -= ev.deltaY;
      applyView();
      return;
    }
    const factor = ev.deltaY < 0 ? 1.12 : 1 / 1.12;
    const nz = Math.max(0.25, Math.min(8, view.z * factor));
    const applied = nz / view.z;
    // keep the point under the cursor fixed while zooming
    const ox = ev.clientX - (rect.left + rect.width / 2);
    const oy = ev.clientY - (rect.top + rect.height / 2);
    view.panX = ox - (ox - view.panX) * applied;
    view.panY = oy - (oy - view.panY) * applied;
    view.z = nz;
    applyView();
  }

  function onPointerDown(ev: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const st = useStore.getState();

    // space (or middle button) drags the view
    if (spaceHeld.current || ev.button === 1) {
      panDrag.current = { startX: ev.clientX, startY: ev.clientY, panX: viewRef.current.panX, panY: viewRef.current.panY };
      capturePointer(canvas, ev.pointerId);
      canvas.style.cursor = 'grabbing';
      return;
    }

    const p = toSceneCoords(canvas, st.scene.width, st.scene.height, ev);

    // handles first: they belong to the current selection
    const handle = hitHandle(p);
    if (handle !== null && st.selectedId) {
      const ent = findEntityByPath(st.scene, st.selectedId);
      const box = handleLayout();
      if (ent && box) {
        const orig = JSON.parse(JSON.stringify(ent)) as Entity;
        if (handle === 'rotate') {
          dragRef.current = {
            kind: 'rotate',
            id: st.selectedId,
            orig,
            cx: box.cx,
            cy: box.cy,
            startAngle: Math.atan2(p.y - box.cy, p.x - box.cx),
          };
        } else {
          dragRef.current = {
            kind: 'scale',
            id: st.selectedId,
            orig,
            cx: box.cx,
            cy: box.cy,
            startDist: Math.max(2, Math.hypot(p.x - box.cx, p.y - box.cy)),
          };
        }
        capturePointer(canvas, ev.pointerId);
        canvas.style.cursor = handle === 'rotate' ? 'grabbing' : 'nwse-resize';
        return;
      }
    }

    const id = hitTest(p.x, p.y);

    // shift-click curates the multi-selection instead of starting a drag
    if (ev.shiftKey && id && !id.includes(':')) {
      useStore.getState().toggleSelect(id);
      return;
    }

    // empty space: start a marquee (deselect happens on release if it stays a click)
    if (!id) {
      marqueeRef.current = { x0: p.x, y0: p.y, x1: p.x, y1: p.y, base: ev.shiftKey ? [...st.selectedIds] : [] };
      capturePointer(canvas, ev.pointerId);
      return;
    }

    // clicking a member of a multi-selection keeps the group of layers selected
    const keepMulti = st.selectedIds.length > 1 && st.selectedIds.includes(id);
    if (!keepMulti) select(id);

    if (id) {
      const ent = findEntityByPath(st.scene, id);
      if (!ent) return;
      const orig = JSON.parse(JSON.stringify(ent)) as Entity;
      if (id.includes(':')) {
        // child coordinates live in group space: map the pointer through the frame
        const group = st.scene.entities.find((e) => e.id === id.split(':')[0])!;
        const frame = groupFrame(group, st.time);
        const lp = frame.toLocal(p);
        dragRef.current = { kind: 'move', id, orig, offX: ent.x - lp.x, offY: ent.y - lp.y, frame };
      } else {
        const extras = keepMulti
          ? st.selectedIds
              .filter((s) => s !== id && s !== BACKGROUND_ID && !s.includes(':'))
              .map((s) => {
                const e = st.scene.entities.find((x) => x.id === s);
                return e ? { id: s, orig: JSON.parse(JSON.stringify(e)) as Entity } : null;
              })
              .filter((x): x is { id: string; orig: Entity } => x !== null)
          : undefined;
        dragRef.current = { kind: 'move', id, orig, offX: ent.x - p.x, offY: ent.y - p.y, extras };
      }
      capturePointer(canvas, ev.pointerId);
      canvas.style.cursor = 'grabbing';
    }
  }

  function onPointerMove(ev: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const st = useStore.getState();

    if (panDrag.current) {
      const pd = panDrag.current;
      viewRef.current.panX = pd.panX + (ev.clientX - pd.startX);
      viewRef.current.panY = pd.panY + (ev.clientY - pd.startY);
      applyView();
      return;
    }

    const p = toSceneCoords(canvas, st.scene.width, st.scene.height, ev);

    // marquee: live-select every top-level layer whose box intersects the rect
    if (marqueeRef.current) {
      const m = marqueeRef.current;
      m.x1 = p.x;
      m.y1 = p.y;
      const minX = Math.min(m.x0, m.x1);
      const maxX = Math.max(m.x0, m.x1);
      const minY = Math.min(m.y0, m.y1);
      const maxY = Math.max(m.y0, m.y1);
      const hits: string[] = [];
      for (const e of st.scene.entities) {
        if (e.visible === false) continue;
        const r = resolveEntity(e, st.time);
        if (!isInteractableAtPlayhead(r)) continue;
        const b = boundsOf(r);
        const s = typeof r.scale === 'number' && r.scale !== 0 ? Math.abs(r.scale) : 1;
        const rot = (Number(r.rotation) || 0) * DEG;
        const cos = Math.cos(rot);
        const sin = Math.sin(rot);
        const cx = (Number(r.x) || 0) + (b.ox * cos - b.oy * sin) * s;
        const cy = (Number(r.y) || 0) + (b.ox * sin + b.oy * cos) * s;
        // axis-aligned box of the rotated bounds
        const halfX = ((b.w / 2) * Math.abs(cos) + (b.h / 2) * Math.abs(sin)) * s;
        const halfY = ((b.w / 2) * Math.abs(sin) + (b.h / 2) * Math.abs(cos)) * s;
        if (cx + halfX >= minX && cx - halfX <= maxX && cy + halfY >= minY && cy - halfY <= maxY) {
          hits.push(e.id);
        }
      }
      st.selectMany([...new Set([...m.base, ...hits])]);
      return;
    }

    const drag = dragRef.current;

    if (drag) {
      if (drag.kind === 'move') {
        if (drag.frame) {
          // group child: drag in group-local coordinates
          const lp = drag.frame.toLocal(p);
          let nx = lp.x + drag.offX;
          let ny = lp.y + drag.offY;
          if (Math.abs(drag.frame.rot) < 1e-6) {
            // unrotated frame: scene-axis snapping survives, so snap there
            const sp = drag.frame.toScene({ x: nx, y: ny });
            const snapped = snapMove(drag.id, sp.x, sp.y, ev.shiftKey);
            const back = drag.frame.toLocal(snapped);
            nx = back.x;
            ny = back.y;
          } else {
            guideRef.current = { x: null, y: null };
          }
          st.updateEntity(drag.id, movePatch(drag.orig, nx, ny), false);
        } else {
          const snapped = snapMove(drag.id, p.x + drag.offX, p.y + drag.offY, ev.shiftKey);
          st.updateEntity(drag.id, movePatch(drag.orig, snapped.x, snapped.y), false);
          // the rest of the multi-selection rides along with the primary's delta
          const dx = snapped.x - drag.orig.x;
          const dy = snapped.y - drag.orig.y;
          for (const ex of drag.extras ?? []) {
            st.updateEntity(ex.id, movePatch(ex.orig, ex.orig.x + dx, ex.orig.y + dy), false);
          }
        }
      } else if (drag.kind === 'scale') {
        const factor = Math.max(0.02, Math.hypot(p.x - drag.cx, p.y - drag.cy) / drag.startDist);
        st.updateEntity(drag.id, scalePatch(drag.orig, factor), false);
      } else {
        const a = Math.atan2(p.y - drag.cy, p.x - drag.cx);
        const baseRot = typeof drag.orig.rotation === 'number' ? drag.orig.rotation : 0;
        let deg = baseRot + (a - drag.startAngle) / DEG;
        // settle onto 15° increments when close (hold Shift for free rotation)
        if (!ev.shiftKey) {
          const snapped = Math.round(deg / 15) * 15;
          if (Math.abs(deg - snapped) < 4) deg = snapped;
        }
        st.updateEntity(drag.id, rotatePatch(drag.orig, deg), false);
      }
      return;
    }

    // hover affordances
    const handle = hitHandle(p);
    if (handle === 'rotate') canvas.style.cursor = 'crosshair';
    else if (handle !== null) canvas.style.cursor = handle % 2 === 0 ? 'nwse-resize' : 'nesw-resize';
    else canvas.style.cursor = hitTest(p.x, p.y) ? 'grab' : 'default';
  }

  function onPointerUp(ev: React.PointerEvent<HTMLCanvasElement>) {
    if (panDrag.current) {
      panDrag.current = null;
      releasePointer(canvasRef.current, ev.pointerId);
      if (canvasRef.current) canvasRef.current.style.cursor = spaceHeld.current ? 'grab' : 'default';
      return;
    }
    if (marqueeRef.current) {
      const m = marqueeRef.current;
      marqueeRef.current = null;
      releasePointer(canvasRef.current, ev.pointerId);
      // a near-zero marquee was just a click on empty space: deselect
      if (Math.hypot(m.x1 - m.x0, m.y1 - m.y0) < 4 * unitsPerPx()) {
        useStore.getState().select(null);
      }
      return;
    }
    if (dragRef.current) {
      useStore.getState().commit();
      dragRef.current = null;
      guideRef.current = { x: null, y: null };
      releasePointer(canvasRef.current, ev.pointerId);
      if (canvasRef.current) canvasRef.current.style.cursor = 'default';
    }
  }

  // hold H = pan mode (Space stays play/pause), 0 = reset view
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT';
      if (typing) return;
      if (e.key.toLowerCase() === 'h') {
        spaceHeld.current = true;
        if (canvasRef.current && !dragRef.current) canvasRef.current.style.cursor = 'grab';
      }
      if (e.key === '0') resetView();
    };
    const up = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'h') {
        spaceHeld.current = false;
        if (canvasRef.current && !panDrag.current) canvasRef.current.style.cursor = 'default';
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="stage" ref={stageRef} onWheel={onWheel} data-safe-area-overlay={showSafeAreaOverlay ? 'on' : 'off'}>
      <canvas
        ref={canvasRef}
        style={{ aspectRatio: `${scene.width} / ${scene.height}` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onDoubleClick={(ev) => {
          const st = useStore.getState();
          const p = toSceneCoords(canvasRef.current!, st.scene.width, st.scene.height, ev);
          const id = hitTest(p.x, p.y);
          if (id) {
            // double-click on a text layer edits it in place
            const ent = findEntityByPath(st.scene, id);
            if (ent && (ent.type === 'text' || ent.type === 'dottext')) {
              select(id);
              openTextEditor(id);
            }
            return;
          }
          // double-click on empty space resets the view
          if (hitHandle(p) === null) resetView();
        }}
      />
      {textEdit && (
        <input
          className="stage-text-editor"
          style={{ left: textEdit.left, top: textEdit.top, fontSize: textEdit.px, color: textEdit.color }}
          value={textEdit.value}
          autoFocus
          spellCheck={false}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setTextEdit(textEdit ? { ...textEdit, value: e.target.value } : null)}
          onBlur={() => commitTextEdit(textEdit)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') commitTextEdit(textEdit);
            if (e.key === 'Escape') setTextEdit(null);
          }}
        />
      )}
      <div className="stage-badge">
        {scene.width}×{scene.height} · {scene.fps}fps <span className="stage-zoom" />
      </div>
    </div>
  );
}
