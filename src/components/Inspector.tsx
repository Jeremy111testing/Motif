import { useState } from 'react';
import { BACKGROUND_ID, findEntityByPath, useStore } from '../state/store';
import type { Behavior, EaseName, Entity, EntityType, Keyframe, SoundEffect, Track } from '../engine/types';
import { EFFECT_DEFAULTS } from '../engine/autosound';
import { presetsFor, type PresetKind } from '../engine/presets';
import { resolveEntity } from '../engine/animate';
import { DEFAULT_EASE, EASE_CHOICES, easeLabel } from '../engine/tracks';

type FieldDef =
  | { key: keyof Entity & string; label: string; kind: 'number'; step?: number; min?: number; max?: number }
  | { key: keyof Entity & string; label: string; kind: 'color' }
  | { key: keyof Entity & string; label: string; kind: 'text' }
  | { key: keyof Entity & string; label: string; kind: 'select'; options: string[] };

const COMMON: FieldDef[] = [
  { key: 'x', label: 'X', kind: 'number', step: 10 },
  { key: 'y', label: 'Y', kind: 'number', step: 10 },
  { key: 'rotation', label: 'Rotation', kind: 'number', step: 5 },
  { key: 'scale', label: 'Scale', kind: 'number', step: 0.05 },
  { key: 'opacity', label: 'Opacity', kind: 'number', step: 0.05, min: 0, max: 1 },
];

const PAINT: FieldDef[] = [
  { key: 'fill', label: 'Fill', kind: 'color' },
  { key: 'stroke', label: 'Stroke', kind: 'color' },
  { key: 'strokeWidth', label: 'Stroke width', kind: 'number', step: 0.5, min: 0 },
  { key: 'glow', label: 'Glow', kind: 'number', step: 1, min: 0 },
  { key: 'glowColor', label: 'Glow color', kind: 'color' },
  { key: 'blend', label: 'Blend', kind: 'select', options: ['normal', 'multiply', 'lighter', 'screen', 'overlay'] },
];

/** Paint rows that do nothing for a type are hidden so every visible control works. */
const NO_FILL: EntityType[] = ['ring', 'line', 'wave', 'linegrid', 'image', 'aurora', 'group'];
const NO_STROKE: EntityType[] = ['orb', 'image', 'dotimage', 'dottext', 'aurora', 'glass', 'group'];
const NO_GLOW: EntityType[] = ['aurora', 'image', 'group'];

function paintFieldsFor(type: EntityType): FieldDef[] {
  return PAINT.filter((f) => {
    if (f.key === 'fill' && NO_FILL.includes(type)) return false;
    if ((f.key === 'stroke' || f.key === 'strokeWidth') && NO_STROKE.includes(type)) return false;
    // glass uses strokeWidth for its border weight even though stroke itself is unused
    if (f.key === 'strokeWidth' && type === 'glass') return true;
    if ((f.key === 'glow' || f.key === 'glowColor') && NO_GLOW.includes(type)) return false;
    return true;
  });
}

function clipRangeLabel(entity: Entity): string | null {
  const hasIn = typeof entity.in === 'number';
  const hasOut = typeof entity.out === 'number';
  if (!hasIn && !hasOut) return null;
  if (hasIn && hasOut) return `Clip range ${entity.in!.toFixed(2)}s to ${entity.out!.toFixed(2)}s`;
  if (hasIn) return `Visible from ${entity.in!.toFixed(2)}s`;
  return `Visible until ${entity.out!.toFixed(2)}s`;
}

function ClipSection({ entity, duration, time }: { entity: Entity; duration: number; time: number }) {
  const setEntityClipRange = useStore((s) => s.setEntityClipRange);
  const trimEntityToPlayhead = useStore((s) => s.trimEntityToPlayhead);
  const clipLabel = clipRangeLabel(entity) ?? 'Visible for full scene';

  function update(edge: 'in' | 'out', raw: string) {
    if (raw.trim() === '') {
      setEntityClipRange(entity.id, { [edge]: null });
      return;
    }
    const value = Number.parseFloat(raw);
    if (!Number.isNaN(value)) setEntityClipRange(entity.id, { [edge]: value });
  }

  return (
    <>
      <div className="field-group-title">Clip</div>
      <div className="clip-section" aria-label="Clip range">
        <div className="field">
          <label>In</label>
          <input
            type="number"
            min={0}
            max={duration}
            step={0.05}
            value={entity.in ?? ''}
            placeholder="0"
            onChange={(e) => update('in', e.target.value)}
          />
        </div>
        <div className="field">
          <label>Out</label>
          <input
            type="number"
            min={0}
            max={duration}
            step={0.05}
            value={entity.out ?? ''}
            placeholder={duration.toFixed(2)}
            onChange={(e) => update('out', e.target.value)}
          />
        </div>
        <div className="clip-actions">
          <button className="btn ghost" onClick={() => trimEntityToPlayhead(entity.id, 'in')} title={`Set in to ${time.toFixed(2)}s`}>
            Set in
          </button>
          <button className="btn ghost" onClick={() => trimEntityToPlayhead(entity.id, 'out')} title={`Set out to ${time.toFixed(2)}s`}>
            Set out
          </button>
          <button className="btn ghost" onClick={() => setEntityClipRange(entity.id, { in: null, out: null })}>
            Clear
          </button>
        </div>
        <div className="clip-status">{clipLabel}</div>
      </div>
    </>
  );
}

const TYPE_FIELDS: Record<EntityType, FieldDef[]> = {
  circle: [{ key: 'radius', label: 'Radius', kind: 'number', step: 5, min: 0 }],
  ring: [
    { key: 'radius', label: 'Radius', kind: 'number', step: 5, min: 0 },
    { key: 'sweep', label: 'Sweep °', kind: 'number', step: 10, min: 0, max: 360 },
    { key: 'startAngle', label: 'Start °', kind: 'number', step: 10 },
  ],
  rect: [
    { key: 'w', label: 'Width', kind: 'number', step: 10, min: 0 },
    { key: 'h', label: 'Height', kind: 'number', step: 10, min: 0 },
    { key: 'cornerRadius', label: 'Corner', kind: 'number', step: 2, min: 0 },
  ],
  line: [
    { key: 'x2', label: 'End X', kind: 'number', step: 10 },
    { key: 'y2', label: 'End Y', kind: 'number', step: 10 },
    { key: 'progress', label: 'Progress', kind: 'number', step: 0.05, min: 0, max: 1 },
  ],
  polygon: [
    { key: 'sides', label: 'Sides', kind: 'number', step: 1, min: 3, max: 24 },
    { key: 'radius', label: 'Radius', kind: 'number', step: 5, min: 0 },
  ],
  star: [
    { key: 'sides', label: 'Points', kind: 'number', step: 1, min: 3, max: 24 },
    { key: 'radius', label: 'Outer R', kind: 'number', step: 5, min: 0 },
    { key: 'innerRadius', label: 'Inner R', kind: 'number', step: 5, min: 0 },
  ],
  polyline: [
    { key: 'progress', label: 'Progress', kind: 'number', step: 0.05, min: 0, max: 1 },
  ],
  text: [
    { key: 'text', label: 'Text', kind: 'text' },
    { key: 'font', label: 'Font', kind: 'select', options: ['sans', 'serif', 'mono'] },
    { key: 'fontSize', label: 'Size', kind: 'number', step: 4, min: 4 },
    { key: 'weight', label: 'Weight', kind: 'number', step: 100, min: 100, max: 900 },
    { key: 'letterSpacing', label: 'Tracking', kind: 'number', step: 1 },
    { key: 'align', label: 'Align', kind: 'select', options: ['left', 'center', 'right'] },
  ],
  wave: [
    { key: 'width', label: 'Width', kind: 'number', step: 20, min: 0 },
    { key: 'amplitude', label: 'Amplitude', kind: 'number', step: 4, min: 0 },
    { key: 'frequency', label: 'Frequency', kind: 'number', step: 0.2, min: 0.2 },
    { key: 'speed', label: 'Speed', kind: 'number', step: 0.1 },
  ],
  blob: [
    { key: 'radius', label: 'Radius', kind: 'number', step: 5, min: 0 },
    { key: 'wobble', label: 'Wobble', kind: 'number', step: 0.02, min: 0, max: 0.4 },
    { key: 'detail', label: 'Detail', kind: 'number', step: 1, min: 5, max: 16 },
    { key: 'speed', label: 'Speed', kind: 'number', step: 0.1 },
  ],
  dotgrid: [
    { key: 'rows', label: 'Rows', kind: 'number', step: 1, min: 1 },
    { key: 'cols', label: 'Cols', kind: 'number', step: 1, min: 1 },
    { key: 'spacing', label: 'Spacing', kind: 'number', step: 4, min: 1 },
    { key: 'dotRadius', label: 'Dot size', kind: 'number', step: 0.5, min: 0.2 },
    { key: 'rippleAmp', label: 'Ripple', kind: 'number', step: 0.1, min: 0, max: 2 },
    { key: 'rippleSpeed', label: 'Ripple spd', kind: 'number', step: 0.1 },
  ],
  particles: [
    { key: 'count', label: 'Count', kind: 'number', step: 5, min: 1, max: 600 },
    { key: 'spread', label: 'Spread', kind: 'number', step: 20, min: 10 },
    { key: 'sizeMin', label: 'Size min', kind: 'number', step: 0.5, min: 0.2 },
    { key: 'sizeMax', label: 'Size max', kind: 'number', step: 0.5, min: 0.2 },
    { key: 'speed', label: 'Speed', kind: 'number', step: 2 },
    { key: 'direction', label: 'Direction °', kind: 'number', step: 15 },
  ],
  aurora: [
    { key: 'w', label: 'Width', kind: 'number', step: 40, min: 100 },
    { key: 'h', label: 'Height', kind: 'number', step: 40, min: 100 },
    { key: 'blobs', label: 'Blobs', kind: 'number', step: 1, min: 2, max: 8 },
    { key: 'spread', label: 'Blob size', kind: 'number', step: 20, min: 60 },
    { key: 'speed', label: 'Speed', kind: 'number', step: 0.1 },
  ],
  orb: [
    { key: 'radius', label: 'Radius', kind: 'number', step: 5, min: 1 },
    { key: 'aura', label: 'Aura', kind: 'number', step: 5, min: 0 },
    { key: 'wobble', label: 'Wobble', kind: 'number', step: 0.01, min: 0, max: 0.2 },
    { key: 'detail', label: 'Detail', kind: 'number', step: 1, min: 6, max: 16 },
    { key: 'speed', label: 'Speed', kind: 'number', step: 0.1 },
  ],
  glass: [
    { key: 'w', label: 'Width', kind: 'number', step: 10, min: 0 },
    { key: 'h', label: 'Height', kind: 'number', step: 10, min: 0 },
    { key: 'cornerRadius', label: 'Corner', kind: 'number', step: 2, min: 0 },
    { key: 'borderFrom', label: 'Border A', kind: 'color' },
    { key: 'borderTo', label: 'Border B', kind: 'color' },
    { key: 'shine', label: 'Shine', kind: 'number', step: 0.05 },
    { key: 'shineWidth', label: 'Shine width', kind: 'number', step: 10, min: 10 },
  ],
  linegrid: [
    { key: 'w', label: 'Width', kind: 'number', step: 40, min: 40 },
    { key: 'h', label: 'Height', kind: 'number', step: 40, min: 40 },
    { key: 'spacing', label: 'Spacing', kind: 'number', step: 4, min: 8 },
    { key: 'progress', label: 'Progress', kind: 'number', step: 0.05, min: 0, max: 1 },
    { key: 'dash', label: 'Dash', kind: 'number', step: 1, min: 0 },
    { key: 'gap', label: 'Dash gap', kind: 'number', step: 1, min: 0 },
    { key: 'tickSize', label: 'Tick size', kind: 'number', step: 1, min: 0 },
  ],
  dottext: [
    { key: 'text', label: 'Text', kind: 'text' },
    { key: 'font', label: 'Font', kind: 'select', options: ['sans', 'serif', 'mono'] },
    { key: 'fontSize', label: 'Size', kind: 'number', step: 8, min: 24 },
    { key: 'weight', label: 'Weight', kind: 'number', step: 100, min: 100, max: 900 },
    { key: 'spacing', label: 'Dot pitch', kind: 'number', step: 1, min: 3 },
    { key: 'dotRadius', label: 'Dot size', kind: 'number', step: 0.5, min: 0.5 },
    { key: 'progress', label: 'Progress', kind: 'number', step: 0.05, min: 0, max: 1 },
    { key: 'scatter', label: 'Scatter', kind: 'number', step: 20, min: 0 },
  ],
  image: [
    { key: 'w', label: 'Width', kind: 'number', step: 10, min: 10 },
    { key: 'h', label: 'Height', kind: 'number', step: 10, min: 0 },
  ],
  dotimage: [
    { key: 'w', label: 'Width', kind: 'number', step: 20, min: 60 },
    { key: 'spacing', label: 'Dot pitch', kind: 'number', step: 1, min: 3 },
    { key: 'dotRadius', label: 'Dot size', kind: 'number', step: 0.5, min: 0.5 },
    { key: 'progress', label: 'Progress', kind: 'number', step: 0.05, min: 0, max: 1 },
    { key: 'scatter', label: 'Scatter', kind: 'number', step: 20, min: 0 },
    { key: 'colorMode', label: 'Colors', kind: 'select', options: ['source', 'fill'] },
  ],
  group: [],
};

const REPEAT_FIELDS: { key: keyof import('../engine/types').Repeat; label: string; step: number; min?: number; max?: number }[] = [
  { key: 'count', label: 'Count', step: 1, min: 1, max: 240 },
  { key: 'offsetX', label: 'Offset X', step: 5 },
  { key: 'offsetY', label: 'Offset Y', step: 5 },
  { key: 'rotate', label: 'Rotate °', step: 5 },
  { key: 'scaleStep', label: 'Scale step', step: 0.02, min: 0.05 },
  { key: 'opacityStep', label: 'Opacity step', step: 0.05, min: 0, max: 1 },
  { key: 'delay', label: 'Delay s', step: 0.05 },
];

/** One-click repeater setups — the systematic-choreography tool, surfaced.
 *  Radial spins copies about the anchor (shines on lines, petals, polygons);
 *  Echo scales concentric ghosts (shines on rings and circles). */
const REPEAT_RECIPES: { id: string; label: string; glyph: string; hint: string; rep: NonNullable<Entity['repeat']> }[] = [
  { id: 'row', label: 'Row', glyph: '⋯', hint: 'copies marching right', rep: { count: 5, offsetX: 140, delay: 0.12 } },
  { id: 'column', label: 'Column', glyph: '⋮', hint: 'copies stepping down', rep: { count: 4, offsetY: 130, delay: 0.12 } },
  { id: 'radial', label: 'Radial', glyph: '✳', hint: 'copies fanned around the anchor', rep: { count: 8, rotate: 45, delay: 0.08 } },
  { id: 'echo', label: 'Echo', glyph: '◎', hint: 'concentric ripples growing outward', rep: { count: 4, scaleStep: 1.3, opacityStep: 0.62, delay: 0.18 } },
  { id: 'cascade', label: 'Cascade', glyph: '❏', hint: 'a fading depth stack', rep: { count: 4, offsetX: 90, offsetY: 70, scaleStep: 0.92, opacityStep: 0.78, delay: 0.15 } },
];

function RepeatSection({ entity }: { entity: Entity }) {
  const updateEntity = useStore((s) => s.updateEntity);
  const rep = entity.repeat;
  return (
    <>
      <div className="field-group-title">Repeat</div>
      <div className="preset-grid" style={{ marginBottom: rep ? 8 : 2 }}>
        {REPEAT_RECIPES.map((r) => (
          <button
            key={r.id}
            className="preset-chip"
            onClick={() => updateEntity(entity.id, { repeat: { ...r.rep } })}
            title={`${r.label}: ${r.hint} (tune below)`}
          >
            <span className="preset-glyph">{r.glyph}</span>
            {r.label}
          </button>
        ))}
      </div>
      {!rep ? null : (
        <>
          {REPEAT_FIELDS.map((f) => (
            <div className="field" key={f.key}>
              <label>{f.label}</label>
              <input
                type="number"
                value={typeof rep[f.key] === 'number' ? (rep[f.key] as number) : ''}
                placeholder={f.key === 'count' ? '6' : f.key === 'scaleStep' || f.key === 'opacityStep' ? '1' : '0'}
                step={f.step}
                min={f.min}
                max={f.max}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v)) updateEntity(entity.id, { repeat: { ...rep, [f.key]: v } });
                }}
              />
            </div>
          ))}
          <div className="inspector-actions" style={{ paddingTop: 2 }}>
            <button
              className="btn"
              style={{ color: 'var(--danger)' }}
              onClick={() => updateEntity(entity.id, { repeat: undefined })}
            >
              Remove repeater
            </button>
          </div>
        </>
      )}
    </>
  );
}

const VALID_COLOR = /^(#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|rgba?\([^)]+\)|none)$/;

/**
 * Color editor that never half-applies: the text field keeps a local draft
 * while you type and only commits complete colors, so the canvas never sees
 * an invalid value mid-keystroke.
 */
function ColorInput({ value, onChange, bare }: { value: string; onChange: (v: string) => void; bare?: boolean }) {
  const [edit, setEdit] = useState<{ source: string; value: string } | null>(null);
  const palette = useStore((s) => s.scene.palette);
  const draft = edit?.source === value ? edit.value : value;
  const isHex = /^#[0-9a-fA-F]{6}$/.test(value);
  return (
    <div className="color-field">
      <input
        type="color"
        value={isHex ? value : '#888888'}
        onChange={(e) => {
          setEdit({ source: e.target.value, value: e.target.value });
          onChange(e.target.value);
        }}
      />
      <input
        type="text"
        value={draft}
        placeholder="none"
        onChange={(e) => {
          const v = e.target.value.trim();
          setEdit({ source: value, value: e.target.value });
          if (VALID_COLOR.test(v) || v === '') onChange(v || 'none');
        }}
        onBlur={() => setEdit(null)}
      />
      {!bare && !!palette?.length && (
        <div className="palette-chips">
          {palette.map((c) => (
            <button
              key={c}
              className={`palette-chip ${c.toLowerCase() === value.toLowerCase() ? 'on' : ''}`}
              style={{ background: c }}
              title={c}
              onClick={() => onChange(c)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Field({ def, entity }: { def: FieldDef; entity: Entity }) {
  const updateEntity = useStore((s) => s.updateEntity);
  const raw = entity[def.key as keyof Entity];

  if (def.kind === 'color') {
    return (
      <div className="field">
        <label>{def.label}</label>
        <ColorInput
          value={typeof raw === 'string' ? raw : 'none'}
          onChange={(v) => {
            const patch: Partial<Entity> = { [def.key]: v };
            // picking a fill on a dot logo means "use my color", not the picture's
            if (entity.type === 'dotimage' && def.key === 'fill' && v !== 'none') patch.colorMode = 'fill';
            updateEntity(entity.id, patch);
          }}
        />
      </div>
    );
  }
  if (def.kind === 'select') {
    return (
      <div className="field">
        <label>{def.label}</label>
        <select
          value={String(raw ?? def.options[0])}
          onChange={(e) => updateEntity(entity.id, { [def.key]: e.target.value } as Partial<Entity>)}
        >
          {def.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </div>
    );
  }
  if (def.kind === 'text') {
    return (
      <div className="field">
        <label>{def.label}</label>
        <input
          type="text"
          value={String(raw ?? '')}
          onChange={(e) => updateEntity(entity.id, { [def.key]: e.target.value } as Partial<Entity>)}
        />
      </div>
    );
  }
  const hasTrack = entity.animations?.some((tr) => tr.property === def.key);
  return (
    <div className="field">
      <label>{def.label}</label>
      <div className="field-with-key">
        <input
          type="number"
          value={typeof raw === 'number' ? Math.round(raw * 1000) / 1000 : ''}
          step={def.step ?? 1}
          min={def.min}
          max={def.max}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            if (Number.isNaN(v)) return;
            // animated properties auto-key: the edit lands as a keyframe at the
            // playhead instead of dying against the track's override
            if (hasTrack) useStore.getState().addKeyframe(entity.id, def.key, v);
            else updateEntity(entity.id, { [def.key]: v } as Partial<Entity>);
          }}
        />
        <button
          className={`key-btn ${hasTrack ? 'keyed' : ''}`}
          title={`Keyframe ${def.label} at the playhead — scrub, set a value, key it, repeat`}
          onClick={() => useStore.getState().addKeyframe(entity.id, def.key)}
        >
          ◆
        </button>
      </div>
    </div>
  );
}

const PRESET_GROUPS: { kind: PresetKind; title: string }[] = [
  { kind: 'in', title: 'Enter' },
  { kind: 'emphasis', title: 'Emphasis' },
  { kind: 'out', title: 'Exit' },
];

/** One-click animation: pick a gesture, it lands at the playhead and previews. */
function AnimateSection({ entity }: { entity: Entity }) {
  const applyPreset = useStore((s) => s.applyPreset);
  const applyPresetToSelection = useStore((s) => s.applyPresetToSelection);
  const clearAnimation = useStore((s) => s.clearAnimation);
  const multi = useStore((s) => (s.selectedIds.length > 1 ? s.selectedIds.length : 0));
  const [stagger, setStagger] = useState(0.15);
  const available = presetsFor(entity);
  const hasAnim = (entity.animations?.length ?? 0) > 0 || (entity.behaviors?.length ?? 0) > 0;
  return (
    <>
      <div className="field-group-title">
        Animate
        {hasAnim && (
          <button className="preset-clear" onClick={() => clearAnimation(entity.id)} title="Remove all animation from this layer">
            clear
          </button>
        )}
      </div>
      {multi > 0 && (
        <div className="field">
          <label>Stagger s</label>
          <input
            type="number"
            step={0.05}
            min={0}
            max={3}
            value={stagger}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              if (!Number.isNaN(v) && v >= 0) setStagger(v);
            }}
            title={`Presets apply to all ${multi} selected layers, each starting ${stagger}s after the previous (click order)`}
          />
        </div>
      )}
      {PRESET_GROUPS.map((g) => {
        const list = available.filter((p) => p.kind === g.kind);
        if (!list.length) return null;
        return (
          <div key={g.kind} className="preset-group">
            <div className="preset-group-label">{g.title}</div>
            <div className="preset-grid">
              {list.map((p) => (
                <button
                  key={p.id}
                  className="preset-chip"
                  onClick={() => (multi ? applyPresetToSelection(p.id, stagger) : applyPreset(entity.id, p.id))}
                  title={
                    multi
                      ? `${p.label} across ${multi} layers, ${stagger}s apart in click order`
                      : `${p.label} (starts at the playhead)`
                  }
                >
                  <span className="preset-glyph">{p.glyph}</span>
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

/** Sensible starting parameters for each continuous-motion kind. */
const BEHAVIOR_DEFAULTS: Record<string, Behavior> = {
  drift: { kind: 'drift', ampX: 8, ampY: 8, speed: 0.5, phase: 0 },
  orbit: { kind: 'orbit', radius: 40, speed: 0.6, phase: 0 },
  pulse: { kind: 'pulse', property: 'scale', amount: 0.06, speed: 1.2, phase: 0 },
  spin: { kind: 'spin', speed: 8 },
  wobble: { kind: 'wobble', amount: 0.08, speed: 1.5, phase: 0 },
};

const BEHAVIOR_PARAMS: Record<string, { key: string; label: string; step: number }[]> = {
  drift: [
    { key: 'ampX', label: 'Amp x', step: 1 },
    { key: 'ampY', label: 'Amp y', step: 1 },
    { key: 'speed', label: 'Speed', step: 0.1 },
    { key: 'phase', label: 'Phase', step: 0.1 },
  ],
  orbit: [
    { key: 'radius', label: 'Radius', step: 1 },
    { key: 'speed', label: 'Speed', step: 0.1 },
    { key: 'phase', label: 'Phase', step: 0.1 },
  ],
  pulse: [
    { key: 'amount', label: 'Amount', step: 0.01 },
    { key: 'speed', label: 'Speed', step: 0.1 },
    { key: 'phase', label: 'Phase', step: 0.1 },
  ],
  spin: [{ key: 'speed', label: 'Speed', step: 0.5 }],
  wobble: [
    { key: 'amount', label: 'Amount', step: 0.01 },
    { key: 'speed', label: 'Speed', step: 0.1 },
    { key: 'phase', label: 'Phase', step: 0.1 },
  ],
};

/** Continuous motion (drift/orbit/pulse/spin/wobble) as an editable list —
 *  the parameters presets could only hardcode. Phase offsets are how several
 *  layers breathe out of sync. */
function BehaviorsSection({ entity }: { entity: Entity }) {
  const updateEntity = useStore((s) => s.updateEntity);
  const list = entity.behaviors ?? [];
  const setList = (next: Behavior[]) => updateEntity(entity.id, { behaviors: next.length ? next : undefined });
  return (
    <>
      <div className="field-group-title">
        Motion
        <select
          className="behavior-add"
          value=""
          title="Add continuous motion on top of any keyframes"
          onChange={(e) => {
            const k = e.target.value;
            if (k) setList([...list, JSON.parse(JSON.stringify(BEHAVIOR_DEFAULTS[k])) as Behavior]);
          }}
        >
          <option value="">+ add</option>
          {Object.keys(BEHAVIOR_DEFAULTS).map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </div>
      {list.map((b, i) => {
        const vals = b as unknown as Record<string, number | string | undefined>;
        return (
          <div className="behavior-row" key={`${b.kind}-${i}`}>
            <div className="behavior-head">
              <span className="behavior-kind">{b.kind}</span>
              {b.kind === 'pulse' && (
                <select
                  value={(vals.property as string) ?? 'scale'}
                  onChange={(e) =>
                    setList(list.map((x, j) => (j === i ? ({ ...x, property: e.target.value } as Behavior) : x)))
                  }
                >
                  <option value="scale">scale</option>
                  <option value="opacity">opacity</option>
                </select>
              )}
              <button className="preset-clear" title="Remove this motion" onClick={() => setList(list.filter((_, j) => j !== i))}>
                ✕
              </button>
            </div>
            {BEHAVIOR_PARAMS[b.kind].map((p) => (
              <div className="field" key={p.key}>
                <label>{p.label}</label>
                <input
                  type="number"
                  step={p.step}
                  value={typeof vals[p.key] === 'number' ? (vals[p.key] as number) : ''}
                  placeholder={String((BEHAVIOR_DEFAULTS[b.kind] as unknown as Record<string, unknown>)[p.key] ?? 0)}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v)) setList(list.map((x, j) => (j === i ? ({ ...x, [p.key]: v } as Behavior) : x)));
                  }}
                />
              </div>
            ))}
          </div>
        );
      })}
    </>
  );
}

/** Aurora palettes are arrays — give them real per-swatch editing. */
function AuroraColors({ entity }: { entity: Entity }) {
  const updateEntity = useStore((s) => s.updateEntity);
  const colors = entity.colors ?? ['#5B8CFF', '#9B5BFF', '#FF5B8C'];
  const setAt = (i: number, v: string) => {
    const next = colors.map((c, j) => (j === i ? v : c));
    updateEntity(entity.id, { colors: next });
  };
  return (
    <>
      <div className="field-group-title">Palette</div>
      {colors.map((c, i) => (
        <div className="field" key={i}>
          <label>Color {i + 1}</label>
          <div style={{ display: 'flex', gap: 6 }}>
            <ColorInput value={c} onChange={(v) => v !== 'none' && setAt(i, v)} />
            {colors.length > 2 && (
              <button
                className="btn ghost icon"
                title="Remove color"
                onClick={() => updateEntity(entity.id, { colors: colors.filter((_, j) => j !== i) })}
              >
                ✕
              </button>
            )}
          </div>
        </div>
      ))}
      {colors.length < 5 && (
        <div className="inspector-actions" style={{ paddingTop: 2 }}>
          <button className="btn" onClick={() => updateEntity(entity.id, { colors: [...colors, '#7C8EA0'] })}>
            Add color
          </button>
        </div>
      )}
    </>
  );
}

/**
 * Text-to-text transition: type the next line, pick a style, and keyframes
 * land at the playhead — the text steps at the right moment while opacity
 * (Crossfade) or typewriter progress (Retype) carries the change.
 */
function TextTransition({ entity }: { entity: Entity }) {
  const [next, setNext] = useState('');
  const [style, setStyle] = useState<'crossfade' | 'retype'>('crossfade');
  const scene = useStore((s) => s.scene);
  const time = useStore((s) => s.time);
  const setScene = useStore((s) => s.setScene);

  function apply() {
    const target = next.trim();
    if (!target) return;
    const start = Math.max(0, Math.min(scene.duration - 1.1, Math.round(time * 20) / 20));
    const e = scene.entities.find((en) => en.id === entity.id);
    if (!e) return;
    // what the layer actually shows at the playhead, so the dip starts from
    // the truth and entrances elsewhere in the timeline survive
    const atStart = resolveEntity(e, start);
    const current = String(atStart.text ?? e.text ?? '');
    const visibleOpacity = typeof atStart.opacity === 'number' && atStart.opacity > 0.05 ? atStart.opacity : 1;

    /** merge: keep a property's keyframes outside the transition window */
    const merge = (property: string, kfs: { t: number; value: number | string; ease?: Keyframe['ease'] }[]): Track => {
      const existing = (e.animations ?? []).find((tr) => tr.property === property);
      const windowEnd = kfs[kfs.length - 1].t;
      const before = existing ? existing.keyframes.filter((k) => k.t < start - 0.01) : [];
      const after = existing ? existing.keyframes.filter((k) => k.t > windowEnd + 0.01) : [];
      return { property, keyframes: [...before, ...kfs, ...after] };
    };

    const owned = style === 'crossfade' ? ['opacity', 'text'] : ['progress', 'text'];
    const keep = (e.animations ?? []).filter((tr) => !owned.includes(tr.property));
    const tracks = [...keep];
    if (style === 'crossfade') {
      tracks.push(
        merge('opacity', [
          { t: start, value: visibleOpacity },
          { t: start + 0.32, value: 0, ease: 'quintOut' },
          { t: start + 0.42, value: 0 },
          { t: start + 0.85, value: visibleOpacity, ease: 'quintOut' },
        ]),
        merge('text', [
          { t: start, value: current },
          { t: start + 0.37, value: target },
        ])
      );
    } else {
      tracks.push(
        merge('progress', [
          { t: start, value: 1 },
          { t: start + 0.45, value: 0, ease: 'linear' },
          { t: start + 0.55, value: 0 },
          { t: start + 0.55 + Math.min(1.6, Math.max(0.5, target.length * 0.07)), value: 1, ease: 'linear' },
        ]),
        merge('text', [
          { t: start, value: current },
          { t: start + 0.5, value: target },
        ])
      );
    }
    const nextEntity: Entity = { ...e, animations: tracks, ...(style === 'retype' ? { cursor: true } : {}) };
    setScene({ ...scene, entities: scene.entities.map((en) => (en.id === entity.id ? nextEntity : en)) });
    useStore.getState().setTime(Math.max(0, start - 0.15));
    useStore.getState().setDirection(1);
    useStore.getState().setPlaying(true);
    setNext('');
  }

  return (
    <>
      <div className="field-group-title">Text transition</div>
      <div className="field">
        <label>Next text</label>
        <input type="text" value={next} placeholder="What it becomes…" onChange={(e) => setNext(e.target.value)} />
      </div>
      <div className="field">
        <label>Style</label>
        <select value={style} onChange={(e) => setStyle(e.target.value as 'crossfade' | 'retype')}>
          <option value="crossfade">Crossfade</option>
          <option value="retype">Retype (typewriter)</option>
        </select>
      </div>
      <div className="inspector-actions" style={{ paddingTop: 2 }}>
        <button className="btn" onClick={apply} disabled={!next.trim()}>
          Add transition at playhead
        </button>
      </div>
    </>
  );
}

const SOUND_MODES = ['auto', 'none', ...(Object.keys(EFFECT_DEFAULTS) as SoundEffect[])];

/** Per-entity sound: auto (derived from motion), none, or one explicit cue.
 *  Multi-cue setups built in the timeline's sound lane are shown read-only
 *  here so a select change can't silently flatten them. */
function SoundSection({ entity }: { entity: Entity }) {
  const updateEntity = useStore((s) => s.updateEntity);
  const multi = (entity.sounds?.length ?? 0) > 1;
  const cue = !multi ? entity.sounds?.[0] : undefined;
  const mode =
    entity.sounds === undefined ? 'auto' : entity.sounds.length === 0 ? 'none' : multi ? 'multi' : cue!.effect;

  function setMode(m: string) {
    if (m === 'multi') return;
    if (m === 'auto') updateEntity(entity.id, { sounds: undefined });
    else if (m === 'none') updateEntity(entity.id, { sounds: [] });
    else updateEntity(entity.id, { sounds: [{ ...(cue ?? {}), effect: m as SoundEffect }] });
  }

  return (
    <>
      <div className="field-group-title">Sound</div>
      <div className="field">
        <label>Effect</label>
        <select value={mode} onChange={(e) => setMode(e.target.value)}>
          {multi && <option value="multi">{entity.sounds!.length} cues (edit in timeline)</option>}
          {SOUND_MODES.map((m) => (
            <option key={m} value={m}>
              {m === 'auto' ? 'auto (from motion)' : m}
            </option>
          ))}
        </select>
      </div>
      {cue && (
        <>
          <div className="field">
            <label>Volume</label>
            <input
              type="number"
              value={cue.volume ?? EFFECT_DEFAULTS[cue.effect].volume}
              step={0.05}
              min={0}
              max={1}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!Number.isNaN(v)) updateEntity(entity.id, { sounds: [{ ...cue, volume: Math.max(0, Math.min(1, v)) }] });
              }}
            />
          </div>
          <div className="field">
            <label>Pitch</label>
            <input
              type="number"
              value={cue.pitch ?? 1}
              step={0.05}
              min={0.4}
              max={2.5}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!Number.isNaN(v)) updateEntity(entity.id, { sounds: [{ ...cue, pitch: v }] });
              }}
            />
          </div>
          <div className="field">
            <label>Time</label>
            <input
              type="number"
              value={cue.t ?? ''}
              placeholder="auto"
              step={0.05}
              min={0}
              onChange={(e) => {
                const raw = e.target.value.trim();
                if (raw === '') updateEntity(entity.id, { sounds: [{ ...cue, t: undefined }] });
                else {
                  const v = parseFloat(raw);
                  if (!Number.isNaN(v)) updateEntity(entity.id, { sounds: [{ ...cue, t: Math.max(0, v) }] });
                }
              }}
            />
          </div>
        </>
      )}
    </>
  );
}

/**
 * Background controls that always take effect: the mode select makes the
 * solid-vs-gradient choice explicit, so editing a color is never silently
 * overridden by a gradient you cannot see in the panel.
 */
function BackgroundSection() {
  const scene = useStore((s) => s.scene);
  const setScene = useStore((s) => s.setScene);
  const mode = scene.background === 'transparent' ? 'transparent' : scene.bgGradient ? 'gradient' : 'solid';

  function setMode(m: string) {
    if (m === 'transparent') {
      setScene({ ...scene, background: 'transparent', bgGradient: undefined });
    } else if (m === 'gradient') {
      const base = scene.background === 'transparent' ? '#101014' : scene.background;
      setScene({
        ...scene,
        background: base,
        bgGradient: scene.bgGradient ?? { type: 'radial', from: '#1A1A22', to: base },
      });
    } else {
      const solid = scene.bgGradient?.to ?? (scene.background === 'transparent' ? '#101014' : scene.background);
      setScene({ ...scene, background: solid, bgGradient: undefined });
    }
  }

  return (
    <>
      <div className="field-group-title">Background</div>
      <div className="field">
        <label>Mode</label>
        <select value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="solid">Solid color</option>
          <option value="gradient">Gradient</option>
          <option value="transparent">Transparent</option>
        </select>
      </div>
      {mode === 'solid' && (
        <div className="field">
          <label>Color</label>
          <ColorInput
            value={scene.background}
            onChange={(v) => v !== 'none' && setScene({ ...scene, background: v, bgGradient: undefined })}
          />
        </div>
      )}
      {mode === 'gradient' && scene.bgGradient && (
        <>
          <div className="field">
            <label>From</label>
            <ColorInput
              value={scene.bgGradient.from}
              onChange={(v) => v !== 'none' && setScene({ ...scene, bgGradient: { ...scene.bgGradient!, from: v } })}
            />
          </div>
          <div className="field">
            <label>To</label>
            <ColorInput
              value={scene.bgGradient.to}
              onChange={(v) =>
                v !== 'none' && setScene({ ...scene, background: v, bgGradient: { ...scene.bgGradient!, to: v } })
              }
            />
          </div>
          <div className="field">
            <label>Shape</label>
            <select
              value={scene.bgGradient.type ?? 'linear'}
              onChange={(e) => setScene({ ...scene, bgGradient: { ...scene.bgGradient!, type: e.target.value as 'linear' | 'radial' } })}
            >
              <option value="radial">Radial</option>
              <option value="linear">Linear</option>
            </select>
          </div>
          {(scene.bgGradient.type ?? 'linear') === 'linear' && (
            <div className="field">
              <label>Angle °</label>
              <input
                type="number"
                value={scene.bgGradient.angle ?? 90}
                step={15}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v)) setScene({ ...scene, bgGradient: { ...scene.bgGradient!, angle: v } });
                }}
              />
            </div>
          )}
        </>
      )}
      {mode === 'transparent' && (
        <div className="empty-hint" style={{ textAlign: 'left', padding: '4px 6px' }}>
          Renders with alpha — export a PNG sequence for compositing-ready frames.
        </div>
      )}
    </>
  );
}

/** Brand swatches: offered in every color field; editing one recolors the scene. */
function PaletteSection() {
  const scene = useStore((s) => s.scene);
  const setPalette = useStore((s) => s.setPalette);
  const replaceColor = useStore((s) => s.replaceColor);
  const palette = scene.palette ?? [];

  const collect = () => {
    const counts = new Map<string, number>();
    for (const m of JSON.stringify(scene.entities).matchAll(/"(#[0-9a-fA-F]{6})"/g)) {
      const c = m[1].toUpperCase();
      counts.set(c, (counts.get(c) ?? 0) + 1);
    }
    const bg = /^#[0-9a-fA-F]{6}$/.test(scene.background) ? [scene.background.toUpperCase()] : [];
    const top = [...new Set([...bg, ...[...counts.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0])])].slice(0, 8);
    setPalette(top);
  };

  return (
    <>
      <div className="field-group-title">
        Palette
        <button className="preset-clear" onClick={collect} title="Build the palette from the colors already in this scene">
          from scene
        </button>
      </div>
      {palette.map((c, i) => (
        <div className="field" key={`${c}-${i}`}>
          <label>Swatch {i + 1}</label>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <ColorInput bare value={c} onChange={(v) => v.startsWith('#') && replaceColor(c, v)} />
            <button
              className="preset-clear"
              title="Remove this swatch (colors in the scene stay)"
              onClick={() => setPalette(palette.filter((_, j) => j !== i))}
            >
              ✕
            </button>
          </div>
        </div>
      ))}
      <div className="field">
        <label />
        <button
          className="btn ghost"
          onClick={() => setPalette([...palette, '#D97757'])}
          title="Add a swatch"
          disabled={palette.length >= 10}
        >
          + swatch
        </button>
      </div>
    </>
  );
}

function TrackEaseList({ entity }: { entity: Entity }) {
  const scene = useStore((s) => s.scene);
  const applyEaseToTrack = useStore((s) => s.applyEaseToTrack);
  const defaultEase = scene.defaultEase ?? DEFAULT_EASE;

  return (
    <div className="empty-hint" style={{ textAlign: 'left', padding: '4px 6px' }}>
      {entity.animations?.map((track) => {
        const arrivals = track.keyframes.slice(1).map((k) => k.ease);
        const firstArrival = arrivals[0];
        const uniform = arrivals.length > 0 && arrivals.every((ease) => JSON.stringify(ease) === JSON.stringify(firstArrival));
        const current = uniform && typeof firstArrival === 'string' ? firstArrival : defaultEase;
        const status = arrivals.length === 0 ? 'No arrivals' : uniform ? easeLabel(firstArrival) : 'Mixed';
        return (
          <div key={track.property} style={{ display: 'grid', gap: 6, marginBottom: 10 }}>
            <div>
              <span style={{ color: 'var(--accent)' }}>{track.property}</span>
              {' - '}
              {track.keyframes.length} keys ({track.keyframes[0]?.t}s{' -> '}
              {track.keyframes[track.keyframes.length - 1]?.t}s), {status}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: 6 }}>
              <select
                value={current}
                onChange={(e) => applyEaseToTrack(entity.id, track.property, e.target.value as EaseName)}
                title="Apply this ease to every arrival in the track"
                disabled={track.keyframes.length < 2}
              >
                {EASE_CHOICES.map((ease) => (
                  <option key={ease.value} value={ease.value}>
                    {ease.label}
                  </option>
                ))}
              </select>
              <button
                className="preset-clear"
                onClick={() => applyEaseToTrack(entity.id, track.property, defaultEase)}
                title="Apply the scene default ease to this track"
                disabled={track.keyframes.length < 2}
              >
                default
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SceneInspector() {
  const scene = useStore((s) => s.scene);
  const setScene = useStore((s) => s.setScene);
  const setDefaultEase = useStore((s) => s.setDefaultEase);
  return (
    <>
      <div className="field-group-title">Scene</div>
      <div className="field">
        <label>Duration s</label>
        <input
          type="number"
          value={scene.duration}
          min={1}
          max={60}
          step={0.5}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            if (!Number.isNaN(v) && v > 0) setScene({ ...scene, duration: Math.min(60, v) });
          }}
        />
      </div>
      <div className="field">
        <label>Default ease</label>
        <select
          value={scene.defaultEase ?? DEFAULT_EASE}
          onChange={(e) => setDefaultEase(e.target.value as EaseName)}
          title="New manual keyframes use this arrival curve"
        >
          {EASE_CHOICES.map((ease) => (
            <option key={ease.value} value={ease.value}>
              {ease.label}
            </option>
          ))}
        </select>
      </div>
      <BackgroundSection />
      <PaletteSection />
      <div className="field">
        <label>Grain</label>
        <input
          type="number"
          value={scene.grain ?? 0}
          min={0}
          max={0.2}
          step={0.01}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            if (!Number.isNaN(v)) setScene({ ...scene, grain: v });
          }}
        />
      </div>
      <div className="field-group-title">Sound</div>
      <div className="field">
        <label>Theme</label>
        <select
          value={scene.audio?.theme ?? 'thock'}
          onChange={(e) =>
            setScene({ ...scene, audio: { ...scene.audio, theme: e.target.value as NonNullable<typeof scene.audio>['theme'] } })
          }
        >
          <option value="thock">thock — deep, felt, physical</option>
          <option value="air">air — breath and movement</option>
          <option value="mech">mech — damped mechanical</option>
          <option value="pulse">pulse — soft synth, low</option>
        </select>
      </div>
      <div className="field">
        <label>Master</label>
        <input
          type="number"
          value={scene.audio?.master ?? 0.8}
          min={0}
          max={1}
          step={0.05}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            if (!Number.isNaN(v)) setScene({ ...scene, audio: { ...scene.audio, master: Math.max(0, Math.min(1, v)) } });
          }}
        />
      </div>
      <div className="field">
        <label>Auto sounds</label>
        <select
          value={scene.audio?.auto === false ? 'off' : 'on'}
          onChange={(e) => setScene({ ...scene, audio: { ...scene.audio, auto: e.target.value === 'on' } })}
        >
          <option value="on">on (from motion)</option>
          <option value="off">off</option>
        </select>
      </div>
      <div className="empty-hint" style={{ textAlign: 'left', paddingTop: 24 }}>
        Select an element on the canvas or in Layers to edit it.
        <br />
        <br />
        <kbd>Ctrl/Cmd K</kbd> commands · <kbd>Space</kbd> play · <kbd>Ctrl Z</kbd> undo · <kbd>Del</kbd> remove · drag elements on canvas.
      </div>
    </>
  );
}

export function Inspector() {
  const scene = useStore((s) => s.scene);
  const time = useStore((s) => s.time);
  const selectedId = useStore((s) => s.selectedId);
  const multiCount = useStore((s) => s.selectedIds.length);
  const removeEntity = useStore((s) => s.removeEntity);
  const duplicateEntity = useStore((s) => s.duplicateEntity);
  const moveEntity = useStore((s) => s.moveEntity);
  const updateEntity = useStore((s) => s.updateEntity);
  const copyStyle = useStore((s) => s.copyStyle);
  const pasteStyle = useStore((s) => s.pasteStyle);
  const fitSelectionToSafeArea = useStore((s) => s.fitSelectionToSafeArea);

  // resolves top-level ids and "group:child" paths; the view-entity carries
  // the path as its id so every existing field handler routes correctly
  const resolved = selectedId ? findEntityByPath(scene, selectedId) : undefined;
  const entity = resolved && selectedId ? { ...resolved, id: selectedId } : undefined;

  if (selectedId === BACKGROUND_ID) {
    return (
      <div className="panel right">
        <div className="panel-head">Background</div>
        <div className="panel-body">
          <BackgroundSection />
        </div>
      </div>
    );
  }

  return (
    <div className="panel right">
      <div className="panel-head">
        {entity ? entity.name || entity.id.split(':').pop() : 'Inspector'}
        {multiCount > 1 && <span className="multi-tag">{multiCount} selected</span>}
      </div>
      <div className="panel-body">
        {!entity ? (
          <SceneInspector />
        ) : (
          <>
            <div className="field">
              <label>Name</label>
              <input
                type="text"
                value={entity.name ?? ''}
                onChange={(e) => updateEntity(entity.id, { name: e.target.value })}
              />
            </div>
            <AnimateSection entity={entity} />
            <ClipSection entity={entity} duration={scene.duration} time={time} />
            {(entity.type === 'text' || entity.type === 'dottext') && (
              <div className="inspector-actions safe-area-actions">
                <button className="btn" onClick={() => fitSelectionToSafeArea()} title="Move this text layer into the title safe area">
                  Fit inside safe area
                </button>
              </div>
            )}
            <BehaviorsSection entity={entity} />
            <div className="field-group-title">Transform</div>
            {COMMON.map((f) => (
              <Field key={f.key} def={f} entity={entity} />
            ))}
            <div className="field-group-title">{entity.type}</div>
            {entity.type === 'group' && (
              <div className="empty-hint" style={{ textAlign: 'left', padding: '4px 6px' }}>
                {(entity.children?.length ?? 0)} children move with this group. Edit children via the
                prompt bar or project JSON.
              </div>
            )}
            {(TYPE_FIELDS[entity.type] || []).map((f) => (
              <Field key={f.key} def={f} entity={entity} />
            ))}
            {entity.type === 'aurora' && <AuroraColors entity={entity} />}
            {entity.type === 'text' && <TextTransition entity={entity} />}
            <RepeatSection entity={entity} />
            <SoundSection entity={entity} />
            <div className="field-group-title">Paint</div>
            {paintFieldsFor(entity.type).map((f) => (
              <Field key={f.key} def={f} entity={entity} />
            ))}
            {entity.animations && entity.animations.length > 0 && (
              <>
                <div className="field-group-title">Animation</div>
                <div className="empty-hint" style={{ textAlign: 'left', padding: '4px 6px' }}>
                  {entity.animations.map((a) => (
                    <div key={a.property} style={{ marginBottom: 4 }}>
                      <span style={{ color: 'var(--accent)' }}>{a.property}</span>
                      {' · '}
                      {a.keyframes.length} keys ({a.keyframes[0]?.t}s → {a.keyframes[a.keyframes.length - 1]?.t}s)
                    </div>
                  ))}
                  Use the track controls below to change motion curves.
                </div>
                <TrackEaseList entity={entity} />
              </>
            )}
            <div className="inspector-actions">
              <button className="btn" onClick={() => duplicateEntity(entity.id)}>
                Duplicate
              </button>
              <button className="btn" onClick={() => copyStyle()} title="Copy this layer's paint, type, and motion (Ctrl+Alt+C)">
                Copy style
              </button>
              <button className="btn" onClick={() => pasteStyle()} title="Apply the copied style to the selection (Ctrl+Alt+V)">
                Paste style
              </button>
              <button className="btn" onClick={() => moveEntity(entity.id, 1)}>
                Raise
              </button>
              <button className="btn" onClick={() => moveEntity(entity.id, -1)}>
                Lower
              </button>
              <button
                className="btn"
                style={{ color: 'var(--danger)' }}
                onClick={() => removeEntity(entity.id)}
              >
                Delete
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
