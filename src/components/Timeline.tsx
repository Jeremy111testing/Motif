import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { BACKGROUND_ID, findEntityByPath, retimeKeyframes, sameKf, useStore } from '../state/store';
import type { SelectedCue, SelectedKf } from '../state/store';
import { EASINGS } from '../engine/easing';
import { EFFECT_DEFAULTS, deriveCues, entranceEndTime } from '../engine/autosound';
import { audioEngine } from '../engine/audio';
import type { EaseName, Entity, Keyframe, Scene, SoundEffect, Track } from '../engine/types';
import { activeDeckSlideAt } from '../deck';

const ROW_H = 26; // px per track sub-row (and per collapsed entity row)
const SNAP = 0.05; // seconds — drag snap grid (hold Shift to disable)
const EASE_NAMES = Object.keys(EASINGS) as EaseName[];
const BASE_PROPS = ['x', 'y', 'scale', 'opacity', 'rotation'];
const NON_ANIMATABLE = new Set(['seed', 'in', 'out']);
const EFFECTS = Object.keys(EFFECT_DEFAULTS) as SoundEffect[];

/** Friendly names for the ease picker — the motion vocabulary, not the math. */
const EASE_LABELS: Record<string, string> = {
  linear: 'Linear',
  easeIn: 'Ease in',
  easeOut: 'Ease out',
  easeInOut: 'Smooth',
  quintOut: 'Glide out',
  quintInOut: 'Glide',
  expoOut: 'Snap out',
  expoInOut: 'Snap',
  backOut: 'Overshoot',
  backInOut: 'Overshoot both',
  elasticOut: 'Spring',
  bounceOut: 'Bounce',
  smooth: 'Soft',
};

/** Properties offered by the "+ add key" select: the base transform set, any
 *  numeric property present on the entity, and any already-keyed numeric track. */
function animatableProps(e: Entity): string[] {
  const out = new Set<string>(BASE_PROPS);
  for (const [k, v] of Object.entries(e)) {
    if (typeof v === 'number' && !NON_ANIMATABLE.has(k)) out.add(k);
  }
  for (const tr of e.animations ?? []) {
    if (typeof tr.keyframes[0]?.value === 'number') out.add(tr.property);
  }
  return [...out];
}

/** One timeline sub-row: a track on the entity itself, or on a group child
 *  (addressed by "group:child" path so every keyframe op works on it). */
interface TrackRow {
  entityId: string;
  label: string;
  track: Track;
}

function trackRows(e: Entity): TrackRow[] {
  const own = (e.animations ?? []).map((tr) => ({ entityId: e.id, label: tr.property, track: tr }));
  const kids =
    e.type === 'group'
      ? (e.children ?? []).flatMap((c) =>
          (c.animations ?? []).map((tr) => ({
            entityId: `${e.id}:${c.id}`,
            label: `${c.name || c.id} · ${tr.property}`,
            track: tr,
          }))
        )
      : [];
  return [...own, ...kids];
}

function rowHeight(e: Entity, selected: boolean): number {
  // selected entity: one sub-row per track (incl. group children) + the "+ add key" row
  return selected ? (trackRows(e).length + 1) * ROW_H : ROW_H;
}

function snapT(raw: number, duration: number, snap: boolean): number {
  let t = raw;
  if (snap) t = Math.round(t / SNAP) * SNAP;
  t = Math.max(0, Math.min(duration, t));
  return Math.round(t * 1000) / 1000;
}

function isKfSelected(sel: SelectedKf[], ref: SelectedKf): boolean {
  return sel.some((r) => sameKf(r, ref));
}

function dedupeKfs(refs: SelectedKf[]): SelectedKf[] {
  const out: SelectedKf[] = [];
  for (const r of refs) if (!out.some((o) => sameKf(o, r))) out.push(r);
  return out;
}

/* ── drags ──────────────────────────────────────────────────────────── */

/**
 * Move every selected keyframe by the pointer's delta. The scene is frozen at
 * pointer-down and each move retimes from that base, so positions are absolute
 * — no rounding or clamp drift accumulates across pointermove events.
 */
function startMoveDrag(e: ReactPointerEvent, grabbedT: number, pxPerSec: number, duration: number) {
  if (pxPerSec <= 0) return;
  const st = useStore.getState();
  const refs = st.selectedKfs;
  const base = st.scene;
  const startX = e.clientX;
  let moved = false;
  const move = (ev: PointerEvent) => {
    const dx = ev.clientX - startX;
    if (!moved && Math.abs(dx) < 3) return; // click without move = just select
    moved = true;
    const target = snapT(grabbedT + dx / pxPerSec, duration, !ev.shiftKey);
    const dt = target - grabbedT;
    const r = retimeKeyframes(base, refs, (t) => t + dt);
    useStore.getState().setSceneLive(r.scene);
    useStore.getState().selectKfs(r.refs);
  };
  const up = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    if (moved) useStore.getState().commit();
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
}

/** Stretch the selection about its opposite end — the pacing control. */
function startStretchDrag(
  e: ReactPointerEvent,
  side: 'l' | 'r',
  min0: number,
  max0: number,
  pxPerSec: number,
  duration: number
) {
  e.preventDefault();
  e.stopPropagation();
  if (pxPerSec <= 0 || max0 - min0 < 1e-6) return;
  const st = useStore.getState();
  const refs = st.selectedKfs;
  const base = st.scene;
  const startX = e.clientX;
  const pivot = side === 'l' ? max0 : min0;
  const orig = side === 'l' ? min0 : max0;
  const move = (ev: PointerEvent) => {
    const target = snapT(orig + (ev.clientX - startX) / pxPerSec, duration, !ev.shiftKey);
    let factor = (target - pivot) / (orig - pivot);
    factor = Math.max(0.02, Math.min(100, factor)); // never collapse or mirror
    const r = retimeKeyframes(base, refs, (t) => pivot + (t - pivot) * factor);
    useStore.getState().setSceneLive(r.scene);
    useStore.getState().selectKfs(r.refs);
  };
  const up = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    useStore.getState().commit();
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
}

function onDiamondDown(e: ReactPointerEvent, ref: SelectedKf, t: number, pxPerSec: number, duration: number) {
  e.preventDefault();
  e.stopPropagation();
  const st = useStore.getState();
  if (e.shiftKey) {
    st.toggleKf(ref); // build a selection — no drag on shift-click
    return;
  }
  if (!isKfSelected(st.selectedKfs, ref)) st.selectKf(ref);
  startMoveDrag(e, t, pxPerSec, duration);
}

function startCueDrag(
  e: ReactPointerEvent,
  cueRef: SelectedCue,
  startT: number,
  pxPerSec: number,
  duration: number
) {
  e.preventDefault();
  e.stopPropagation();
  useStore.getState().selectCue(cueRef);
  if (pxPerSec <= 0) return;
  const startX = e.clientX;
  let moved = false;
  const move = (ev: PointerEvent) => {
    const dx = ev.clientX - startX;
    if (!moved && Math.abs(dx) < 3) return;
    moved = true;
    const t = snapT(startT + dx / pxPerSec, duration, !ev.shiftKey);
    useStore.getState().updateSoundCue(cueRef.entityId, cueRef.index, { t }, false);
  };
  const up = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    if (moved) useStore.getState().commit();
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
}

/* ── timeline pieces ────────────────────────────────────────────────── */

function Diamond({
  kfRef,
  t,
  accent,
  selected,
  pxPerSec,
  duration,
}: {
  kfRef: SelectedKf;
  t: number;
  accent: boolean;
  selected: boolean;
  pxPerSec: number;
  duration: number;
}) {
  return (
    <div
      className={`tl-kf${accent ? ' acc' : ''}${selected ? ' sel' : ''}`}
      style={{ left: t * pxPerSec }}
      data-ent={kfRef.entityId}
      data-prop={kfRef.property}
      data-idx={kfRef.index}
      title={`${kfRef.property} · ${Math.round(t * 100) / 100}s — drag to retime, Shift+click to multi-select`}
      onPointerDown={(e) => onDiamondDown(e, kfRef, t, pxPerSec, duration)}
    >
      <i />
    </div>
  );
}

/** Isolated so the 60fps time subscription re-renders one tiny div, not the rows. */
function Playhead({ pxPerSec }: { pxPerSec: number }) {
  const time = useStore((s) => s.time);
  return <div className="tl-playhead" style={{ left: time * pxPerSec }} />;
}

/** The retime bar: spans the multi-selection inside the ruler. Drag the bar to
 *  shift the whole selection; drag a handle to stretch its pacing. */
function RetimeBar({ pxPerSec, duration }: { pxPerSec: number; duration: number }) {
  const selectedKfs = useStore((s) => s.selectedKfs);
  const scene = useStore((s) => s.scene);
  if (selectedKfs.length < 2 || pxPerSec <= 0) return null;
  let min = Infinity;
  let max = -Infinity;
  for (const r of selectedKfs) {
    const kf = findEntityByPath(scene, r.entityId)?.animations?.find((tr) => tr.property === r.property)
      ?.keyframes[r.index];
    if (kf) {
      min = Math.min(min, kf.t);
      max = Math.max(max, kf.t);
    }
  }
  if (!Number.isFinite(min) || max - min < 1e-6) return null;
  const span = Math.round((max - min) * 100) / 100;
  return (
    <div
      className="tl-selbar"
      style={{ left: min * pxPerSec, width: Math.max(8, (max - min) * pxPerSec) }}
      title={`${selectedKfs.length} keys over ${span}s — drag to retime, handles to stretch`}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        startMoveDrag(e, min, pxPerSec, duration);
      }}
    >
      <span className="h l" onPointerDown={(e) => startStretchDrag(e, 'l', min, max, pxPerSec, duration)} />
      <span className="h r" onPointerDown={(e) => startStretchDrag(e, 'r', min, max, pxPerSec, duration)} />
    </div>
  );
}

function clipWindow(entity: Entity, duration: number) {
  const start = typeof entity.in === 'number' ? Math.max(0, Math.min(duration, entity.in)) : 0;
  const end = typeof entity.out === 'number' ? Math.max(0, Math.min(duration, entity.out)) : duration;
  return {
    start,
    end: Math.max(start, end),
    custom: typeof entity.in === 'number' || typeof entity.out === 'number',
  };
}

function startClipDrag(e: ReactPointerEvent, entityId: string, edge: 'in' | 'out', startT: number, pxPerSec: number, duration: number) {
  e.preventDefault();
  e.stopPropagation();
  if (pxPerSec <= 0) return;
  const st = useStore.getState();
  st.select(entityId);
  const startX = e.clientX;
  let moved = false;
  const move = (ev: PointerEvent) => {
    const dx = ev.clientX - startX;
    if (!moved && Math.abs(dx) < 3) return;
    moved = true;
    const t = snapT(startT + dx / pxPerSec, duration, !ev.shiftKey);
    useStore.getState().setEntityClipRange(entityId, { [edge]: t }, false);
  };
  const up = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    if (moved) useStore.getState().commit();
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
}

function ClipBar({
  entity,
  duration,
  pxPerSec,
  selected,
}: {
  entity: Entity;
  duration: number;
  pxPerSec: number;
  selected: boolean;
}) {
  if (pxPerSec <= 0) return null;
  const range = clipWindow(entity, duration);
  if (!selected && !range.custom) return null;
  const label = `${entity.name || entity.id} clip ${range.start.toFixed(2)}-${range.end.toFixed(2)}s`;
  return (
    <div
      className={`tl-clip${selected ? ' selected' : ''}${range.custom ? ' custom' : ''}`}
      style={{ left: range.start * pxPerSec, width: Math.max(6, (range.end - range.start) * pxPerSec) }}
      title={selected ? `${label}. Drag handles to trim; hold Shift to disable snapping.` : label}
      onPointerDown={(e) => {
        e.stopPropagation();
        useStore.getState().select(entity.id);
      }}
    >
      <span className="tl-clip-fill" />
      {selected && (
        <>
          <span
            className="tl-clip-handle in"
            aria-label={`Trim ${entity.name || entity.id} in`}
            onPointerDown={(event) => startClipDrag(event, entity.id, 'in', range.start, pxPerSec, duration)}
          />
          <span
            className="tl-clip-handle out"
            aria-label={`Trim ${entity.name || entity.id} out`}
            onPointerDown={(event) => startClipDrag(event, entity.id, 'out', range.end, pxPerSec, duration)}
          />
        </>
      )}
    </div>
  );
}

function Ruler({ duration, pxPerSec }: { duration: number; pxPerSec: number }) {
  const ref = useRef<HTMLDivElement>(null);

  function onDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (pxPerSec <= 0) return;
    e.preventDefault();
    const st = useStore.getState();
    const wasPlaying = st.playing;
    st.setPlaying(false); // pause while scrubbing, like Transport
    const rect = ref.current!.getBoundingClientRect();
    const toT = (cx: number) => Math.max(0, Math.min(duration, (cx - rect.left) / pxPerSec));
    st.setTime(toT(e.clientX));
    const move = (ev: PointerEvent) => useStore.getState().setTime(toT(ev.clientX));
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      if (wasPlaying) useStore.getState().setPlaying(true);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  const ticks: ReactNode[] = [];
  const n = Math.floor(duration / 0.5 + 1e-6);
  for (let i = 0; i <= n; i++) {
    const t = i * 0.5;
    const x = t * pxPerSec;
    const major = i % 2 === 0; // whole seconds
    ticks.push(<div key={`t${i}`} className={`tl-tick${major ? ' major' : ''}`} style={{ left: x }} />);
    if (major) {
      ticks.push(
        <span key={`l${i}`} className="tl-tick-label" style={{ left: x }}>
          {t}s
        </span>
      );
    }
  }

  return (
    <div className="tl-ruler" ref={ref} onPointerDown={onDown}>
      {ticks}
      <RetimeBar pxPerSec={pxPerSec} duration={duration} />
    </div>
  );
}

/* ── sound lane ─────────────────────────────────────────────────────── */

/** Click on an auto (ghost) cue: bake its entity's derived cues into editable
 *  explicit ones, then select the cue the user actually clicked. */
function bakeAndSelect(scene: Scene, entityId: string, ghostT: number) {
  const st = useStore.getState();
  // ghosts inside groups carry the child's id — bake the top-level owner
  const top = scene.entities.find((e) => e.id === entityId || (e.children ?? []).some((c) => c.id === entityId));
  if (!top) return;
  st.bakeEntitySound(top.id);
  const baked = useStore.getState().scene.entities.find((e) => e.id === top.id);
  if (!baked?.sounds?.length) return;
  let best = 0;
  let bd = Infinity;
  baked.sounds.forEach((c, i) => {
    const d = Math.abs((c.t ?? 0) - ghostT);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  st.selectCue({ entityId: top.id, index: best });
}

function DeckMarkerLane({ scene, pxPerSec }: { scene: Scene; pxPerSec: number }) {
  const time = useStore((s) => s.time);
  const slides = scene.deck?.kind === 'pitch' ? scene.deck.slides : [];
  const active = activeDeckSlideAt(scene, time);
  if (!slides.length) return null;

  return (
    <div className="tl-deckrow" aria-label="Deck slide markers">
      {slides.map((slide) => {
        const left = slide.start * pxPerSec;
        const end = Math.min(scene.duration, slide.start + slide.duration);
        const width = Math.max(20, (end - slide.start) * pxPerSec);
        return (
          <button
            key={slide.id}
            className={`tl-deck-marker${active?.id === slide.id ? ' active' : ''}`}
            style={{ left, width }}
            title={`${slide.label} / ${slide.role} / ${slide.start.toFixed(1)}-${end.toFixed(1)}s`}
            onClick={() => {
              useStore.getState().setPlaying(false);
              useStore.getState().setTime(slide.start);
            }}
          >
            <span>{slide.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function SoundLane({ scene, pxPerSec, duration }: { scene: Scene; pxPerSec: number; duration: number }) {
  const selectedCue = useStore((s) => s.selectedCue);
  // auto-derived cues for entities still on auto sound (deterministic per scene)
  const ghosts = useMemo(() => (scene.audio?.auto !== false ? deriveCues(scene) : []), [scene]);

  return (
    <div className="tl-soundrow">
      {ghosts.map((c, i) => (
        <div
          key={`g${i}`}
          className="tl-ghost"
          style={{ left: c.t * pxPerSec }}
          title={`${c.effect} · auto (${Math.round(c.t * 100) / 100}s) — click to make editable`}
          onClick={() => bakeAndSelect(scene, c.entityId, c.t)}
        />
      ))}
      {scene.entities.flatMap((e) =>
        (e.sounds ?? []).map((c, i) => {
          const t = c.t ?? entranceEndTime(e);
          const sel = !!selectedCue && selectedCue.entityId === e.id && selectedCue.index === i;
          return (
            <div
              key={`${e.id}:${i}`}
              className={`tl-cue${sel ? ' sel' : ''}`}
              style={{ left: t * pxPerSec }}
              title={`${e.name || e.id} · ${c.effect} @ ${Math.round(t * 100) / 100}s — drag to retime`}
              onPointerDown={(ev) => startCueDrag(ev, { entityId: e.id, index: i }, t, pxPerSec, duration)}
            >
              <i />
            </div>
          );
        })
      )}
    </div>
  );
}

/* ── header editors ─────────────────────────────────────────────────── */

function KfEditor({ sel, kf, label, duration }: { sel: SelectedKf; kf: Keyframe; label: string; duration: number }) {
  const updateKeyframe = useStore((s) => s.updateKeyframe);
  const deleteKeyframe = useStore((s) => s.deleteKeyframe);
  const easeValue = Array.isArray(kf.ease) ? 'custom' : kf.ease ?? 'easeInOut';
  const numeric = typeof kf.value === 'number';

  return (
    <div className="tl-kf-editor">
      <span className="tl-kf-name" title={label}>{label}</span>
      <label>t</label>
      <input
        type="number"
        step={SNAP}
        min={0}
        max={duration}
        value={Math.round(kf.t * 1000) / 1000}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          if (!Number.isNaN(v)) {
            updateKeyframe(sel.entityId, sel.property, sel.index, { t: Math.max(0, Math.min(duration, v)) });
          }
        }}
      />
      <label>value</label>
      {numeric ? (
        <input
          type="number"
          step={Math.abs(kf.value as number) < 3 ? 0.05 : 1}
          value={Math.round((kf.value as number) * 1000) / 1000}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            if (!Number.isNaN(v)) updateKeyframe(sel.entityId, sel.property, sel.index, { value: v });
          }}
        />
      ) : (
        <input
          type="text"
          className="txt"
          value={String(kf.value)}
          onChange={(e) => updateKeyframe(sel.entityId, sel.property, sel.index, { value: e.target.value })}
        />
      )}
      <label>ease</label>
      <select
        value={easeValue}
        onChange={(e) => {
          const v = e.target.value;
          updateKeyframe(sel.entityId, sel.property, sel.index, {
            ease: v === 'custom' ? [0.42, 0, 0.58, 1] : (v as EaseName),
          });
        }}
      >
        {EASE_NAMES.map((name) => (
          <option key={name} value={name}>
            {EASE_LABELS[name] ?? name}
          </option>
        ))}
        <option value="custom">Custom curve…</option>
      </select>
      {Array.isArray(kf.ease) &&
        kf.ease.map((b, i) => (
          <input
            key={i}
            type="number"
            className="bez"
            step={0.01}
            min={i % 2 === 0 ? 0 : undefined}
            max={i % 2 === 0 ? 1 : undefined}
            title={['x1', 'y1', 'x2', 'y2'][i]}
            value={Math.round(b * 100) / 100}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              if (Number.isNaN(v)) return;
              const arr = [...(kf.ease as [number, number, number, number])] as [number, number, number, number];
              arr[i] = i % 2 === 0 ? Math.max(0, Math.min(1, v)) : v; // x clamped, y free
              updateKeyframe(sel.entityId, sel.property, sel.index, { ease: arr });
            }}
          />
        ))}
      <button className="tl-del" onClick={() => deleteKeyframe(sel.entityId, sel.property, sel.index)}>
        Delete key
      </button>
    </div>
  );
}

function MultiKfEditor({ count }: { count: number }) {
  return (
    <div className="tl-kf-editor">
      <span className="tl-kf-name">{count} keys</span>
      <span className="tl-hint">drag the bar to retime · handles stretch pacing · ←/→ nudge</span>
      <button className="tl-addbtn" onClick={() => useStore.getState().copyKeyframes()} title="Copy keys (Ctrl+C); paste at the playhead with Ctrl+V">
        Copy
      </button>
      <button className="tl-del" onClick={() => useStore.getState().deleteKeyframes(useStore.getState().selectedKfs)}>
        Delete keys
      </button>
    </div>
  );
}

function CueEditor({ sel, duration }: { sel: SelectedCue; duration: number }) {
  const scene = useStore((s) => s.scene);
  const updateSoundCue = useStore((s) => s.updateSoundCue);
  const deleteSoundCue = useStore((s) => s.deleteSoundCue);
  const entity = findEntityByPath(scene, sel.entityId);
  const cue = entity?.sounds?.[sel.index];
  if (!entity || !cue) return null;
  const theme = scene.audio?.theme ?? 'thock';
  const t = cue.t ?? entranceEndTime(entity);
  const d = EFFECT_DEFAULTS[cue.effect];

  return (
    <div className="tl-kf-editor">
      <span className="tl-kf-name" title={`${entity.name || entity.id} · sound`}>
        {entity.name || entity.id} · sound
      </span>
      <select
        value={cue.effect}
        onChange={(e) => {
          const effect = e.target.value as SoundEffect;
          updateSoundCue(sel.entityId, sel.index, { effect });
          audioEngine.preview(effect, theme, { volume: cue.volume, pitch: cue.pitch });
        }}
      >
        {EFFECTS.map((fx) => (
          <option key={fx} value={fx}>
            {fx}
          </option>
        ))}
      </select>
      <label>t</label>
      <input
        type="number"
        step={SNAP}
        min={0}
        max={duration}
        value={Math.round(t * 1000) / 1000}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          if (!Number.isNaN(v)) updateSoundCue(sel.entityId, sel.index, { t: Math.max(0, Math.min(duration, v)) });
        }}
      />
      <label>vol</label>
      <input
        type="number"
        step={0.05}
        min={0}
        max={1}
        value={cue.volume ?? d.volume}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          if (!Number.isNaN(v)) updateSoundCue(sel.entityId, sel.index, { volume: Math.max(0, Math.min(1, v)) });
        }}
      />
      <label>pitch</label>
      <input
        type="number"
        step={0.05}
        min={0.4}
        max={2.5}
        value={cue.pitch ?? 1}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          if (!Number.isNaN(v)) updateSoundCue(sel.entityId, sel.index, { pitch: v });
        }}
      />
      <label>dur</label>
      <input
        type="number"
        step={0.05}
        min={0.02}
        value={cue.duration ?? d.duration}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          if (!Number.isNaN(v)) updateSoundCue(sel.entityId, sel.index, { duration: Math.max(0.02, v) });
        }}
      />
      <button
        className="tl-addbtn"
        title="Preview this sound"
        onClick={() => audioEngine.preview(cue.effect, theme, { volume: cue.volume, pitch: cue.pitch, duration: cue.duration })}
      >
        ▶
      </button>
      <button className="tl-del" onClick={() => deleteSoundCue(sel.entityId, sel.index)}>
        Delete cue
      </button>
    </div>
  );
}

function AddKeyRow({ entity }: { entity: Entity }) {
  const addKeyframe = useStore((s) => s.addKeyframe);
  const props = animatableProps(entity);
  const [prop, setProp] = useState(props[0] ?? 'x');
  const cur = props.includes(prop) ? prop : props[0] ?? 'x';
  return (
    <div className="tl-addrow">
      <select value={cur} onChange={(e) => setProp(e.target.value)}>
        {props.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
      <button className="tl-addbtn" title="Key this property at the playhead" onClick={() => addKeyframe(entity.id, cur)}>
        + add key
      </button>
    </div>
  );
}

/* ── main ───────────────────────────────────────────────────────────── */

export function Timeline() {
  const entities = useStore((s) => s.scene.entities);
  const scene = useStore((s) => s.scene);
  const duration = useStore((s) => s.scene.duration);
  const selectedId = useStore((s) => s.selectedId);
  const selectedKfs = useStore((s) => s.selectedKfs);
  const selectedCue = useStore((s) => s.selectedCue);
  const select = useStore((s) => s.select);
  const [open, setOpen] = useState(true);
  const areaRef = useRef<HTMLDivElement>(null);
  const [areaW, setAreaW] = useState(0);
  const [marquee, setMarquee] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const el = areaRef.current;
    if (!el) return;
    const measure = () => setAreaW(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);

  const pxPerSec = duration > 0 && areaW > 0 ? areaW / duration : 0;

  // resolve the selected keyframe to its live object (skip editor if stale)
  let selKf: Keyframe | null = null;
  let selLabel = '';
  if (selectedKfs.length === 1) {
    const ref = selectedKfs[0];
    const ent = findEntityByPath(scene, ref.entityId);
    const tr = ent?.animations?.find((a) => a.property === ref.property);
    selKf = tr?.keyframes[ref.index] ?? null;
    selLabel = `${ent?.name || ref.entityId} · ${ref.property}`;
  }

  const rows = [...entities].reverse(); // match LayersPanel order (topmost first)
  const deckSlides = scene.deck?.kind === 'pitch' ? scene.deck.slides : [];

  // the entity that "+ cue" targets: the selected layer (group children resolve to their group)
  const cueTargetId = selectedId && selectedId !== BACKGROUND_ID ? selectedId.split(':')[0] : null;
  const cueTarget = cueTargetId ? entities.find((e) => e.id === cueTargetId) : null;

  /** Marquee select: drag on empty timeline space sweeps up keyframes. */
  function onAreaDown(e: ReactPointerEvent<HTMLDivElement>) {
    const tgt = e.target as HTMLElement;
    if (tgt.closest('.tl-kf, .tl-cue, .tl-ghost, .tl-clip, .tl-ruler, .tl-deck-marker, .tl-addrow, .tl-selbar, select, button, input')) return;
    if (pxPerSec <= 0) return;
    e.preventDefault();
    const area = areaRef.current;
    if (!area) return;
    const aRect = area.getBoundingClientRect();
    const x0 = e.clientX;
    const y0 = e.clientY;
    const additive = e.shiftKey;
    const baseSel = useStore.getState().selectedKfs;
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
      moved = true;
      const x1 = Math.min(x0, ev.clientX);
      const x2 = Math.max(x0, ev.clientX);
      const y1 = Math.min(y0, ev.clientY);
      const y2 = Math.max(y0, ev.clientY);
      setMarquee({ left: x1 - aRect.left, top: y1 - aRect.top, width: x2 - x1, height: y2 - y1 });
      const hits: SelectedKf[] = [];
      area.querySelectorAll<HTMLElement>('.tl-kf').forEach((el) => {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        if (cx >= x1 && cx <= x2 && cy >= y1 && cy <= y2) {
          hits.push({ entityId: el.dataset.ent!, property: el.dataset.prop!, index: Number(el.dataset.idx) });
        }
      });
      useStore.getState().selectKfs(additive ? dedupeKfs([...baseSel, ...hits]) : hits);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      setMarquee(null);
      if (!moved) {
        // plain click on empty space clears the timeline selection
        useStore.getState().selectKfs([]);
        useStore.getState().selectCue(null);
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  return (
    <div className="timeline">
      <div className="tl-head">
        <button className="tl-caret" title={open ? 'Collapse timeline' : 'Expand timeline'} onClick={() => setOpen(!open)}>
          {open ? '▾' : '▸'}
        </button>
        <span className="tl-title">Timeline</span>
        {selectedCue && <CueEditor sel={selectedCue} duration={duration} />}
        {!selectedCue && selectedKfs.length === 1 && selKf && (
          <KfEditor sel={selectedKfs[0]} kf={selKf} label={selLabel} duration={duration} />
        )}
        {!selectedCue && selectedKfs.length > 1 && <MultiKfEditor count={selectedKfs.length} />}
      </div>

      {open && (
        <div className="tl-body">
          <div className="tl-rail">
            <div className="tl-rail-spacer" />
            {deckSlides.length > 0 && (
              <div className="tl-rail-row deck">
                <span className="tl-rail-name">Slides</span>
              </div>
            )}
            {entities.length > 0 && (
              <div className="tl-rail-row sound">
                <span className="tl-rail-name">Sound</span>
                <button
                  className="tl-addbtn"
                  disabled={!cueTarget}
                  title={
                    cueTarget
                      ? `Add a sound cue to “${cueTarget.name || cueTarget.id}” at the playhead`
                      : 'Select a layer to add a sound cue'
                  }
                  onClick={() => cueTarget && useStore.getState().addSoundCue(cueTarget.id)}
                >
                  + cue
                </button>
              </div>
            )}
            {rows.map((e) => (
              <div
                key={e.id}
                className={`tl-rail-row${selectedId === e.id ? ' selected' : ''}`}
                style={{ height: rowHeight(e, selectedId === e.id) }}
                title="Click to expand tracks · double-click to select every key"
                onClick={() => select(e.id === selectedId ? null : e.id)}
                onDoubleClick={() => useStore.getState().selectAllKfsOf(e.id)}
              >
                <span className="tl-rail-name">{e.name || e.id}</span>
              </div>
            ))}
          </div>

          <div className="tl-area">
            <div className="tl-area-in" ref={areaRef} onPointerDown={onAreaDown}>
              <Ruler duration={duration} pxPerSec={pxPerSec} />
              <DeckMarkerLane scene={scene} pxPerSec={pxPerSec} />
              {entities.length > 0 && <SoundLane scene={scene} pxPerSec={pxPerSec} duration={duration} />}
              {entities.length === 0 && (
                <div className="tl-empty">No elements yet — add layers or describe an animation; keyframes appear here.</div>
              )}
              {rows.map((e) => {
                const isSel = selectedId === e.id;
                const tracks = trackRows(e);
                return (
                  <div key={e.id} className="tl-row" style={{ height: rowHeight(e, isSel) }}>
                    <ClipBar entity={e} duration={duration} pxPerSec={pxPerSec} selected={isSel} />
                    {!isSel ? (
                      // consolidated row: every keyframe of every track (incl. group children)
                      <div className="tl-subrow">
                        {tracks.map((row) =>
                          row.track.keyframes.map((k, i) => {
                            const ref = { entityId: row.entityId, property: row.track.property, index: i };
                            return (
                              <Diamond
                                key={`${row.entityId}:${row.track.property}:${i}`}
                                kfRef={ref}
                                t={k.t}
                                accent={false}
                                selected={isKfSelected(selectedKfs, ref)}
                                pxPerSec={pxPerSec}
                                duration={duration}
                              />
                            );
                          })
                        )}
                      </div>
                    ) : (
                      <>
                        {tracks.map((row) => (
                          <div key={`${row.entityId}:${row.track.property}`} className="tl-subrow">
                            <span className="tl-subrow-label">{row.label}</span>
                            {row.track.keyframes.map((k, i) => {
                              const ref = { entityId: row.entityId, property: row.track.property, index: i };
                              return (
                                <Diamond
                                  key={i}
                                  kfRef={ref}
                                  t={k.t}
                                  accent
                                  selected={isKfSelected(selectedKfs, ref)}
                                  pxPerSec={pxPerSec}
                                  duration={duration}
                                />
                              );
                            })}
                          </div>
                        ))}
                        <AddKeyRow entity={e} />
                      </>
                    )}
                  </div>
                );
              })}
              {marquee && <div className="tl-marquee" style={marquee} />}
              <Playhead pxPerSec={pxPerSec} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
