import { useMemo, useRef, useState } from 'react';
import { useStore } from '../state/store';
import { TEMPLATES } from '../templates';
import { ELEMENTS } from './elements';
import { Thumb } from './Thumb';
import { LayerList } from './LayersPanel';
import { applyLogoToScene, fileToDataUrl, getLogo, hasCustomLogo, sceneHasLogoSlot } from '../logo';
import { getImage } from '../engine/render';
import { generateScene, loadAISettings } from '../ai/client';
import { workspaceContextForScene } from '../ai/prompts';
import type { Entity } from '../engine/types';
import { getTemplateIntent } from '../templates/intent';
import { deleteUserTemplate, listUserTemplates, saveUserTemplate } from '../userTemplates';

const TABS: { id: 'templates' | 'elements' | 'logo' | 'layers' | 'assist'; glyph: string; label: string }[] = [
  { id: 'templates', glyph: '▦', label: 'Templates' },
  { id: 'elements', glyph: '✚', label: 'Elements' },
  { id: 'logo', glyph: '◐', label: 'Logo' },
  { id: 'layers', glyph: '≡', label: 'Layers' },
  { id: 'assist', glyph: '✦', label: 'Assist' },
];

function TemplatesTab() {
  const loadTemplate = useStore((s) => s.loadTemplate);
  const chainTemplate = useStore((s) => s.chainTemplate);
  const [category, setCategory] = useState('All');
  const [mine, setMine] = useState(listUserTemplates);
  const [justSaved, setJustSaved] = useState(false);
  const categories = useMemo(() => {
    const seen: string[] = [];
    for (const t of TEMPLATES) if (!seen.includes(t.category)) seen.push(t.category);
    return [...(mine.length ? ['All', 'Your templates'] : ['All']), ...seen];
  }, [mine.length]);
  const shown = useMemo(() => {
    const all = [...mine, ...TEMPLATES];
    const list = category === 'All' ? all : all.filter((t) => t.category === category);
    const logo = getLogo();
    return list.map((t) => (sceneHasLogoSlot(t.scene) ? { ...t, scene: applyLogoToScene(t.scene, logo) } : t));
  }, [category, mine]);

  function saveCurrent() {
    saveUserTemplate(useStore.getState().scene);
    setMine(listUserTemplates());
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1600);
  }

  return (
    <>
      <button
        className="btn ghost side-save-tpl"
        onClick={saveCurrent}
        title="Add the current scene to your template library (reusable from any project)"
      >
        {justSaved ? 'Saved to templates ✓' : '✦ Save current as template'}
      </button>
      <select className="side-select" value={category} onChange={(e) => setCategory(e.target.value)}>
        {categories.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <div className="side-tpl-list">
        {shown.map((tpl) => (
          <div key={tpl.id} className="side-tpl-card" title={tpl.tagline}>
            <button className="side-tpl-open" onClick={() => loadTemplate(tpl)}>
              <Thumb scene={tpl.scene} width={216} />
              <span>{tpl.label}</span>
            </button>
            <button
              className="side-tpl-chain"
              title="Chain after the current scene with a crossfade"
              onClick={() => chainTemplate(tpl)}
            >
              ⛓ Chain
            </button>
            {tpl.id.startsWith('user-') && (
              <button
                className="side-tpl-delete"
                title="Remove from your templates"
                onClick={() => {
                  deleteUserTemplate(tpl.id);
                  setMine(listUserTemplates());
                }}
              >
                ✕
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

function ElementsTab() {
  function add(spec: (typeof ELEMENTS)[number]) {
    // read live state, not the render closure — fast clicks must not overwrite each other
    const { scene, setScene, select } = useStore.getState();
    // collision-proof id (Date-based ids could collide on fast clicks)
    const taken = new Set(scene.entities.flatMap((e) => [e.id, ...(e.children ?? []).map((c) => c.id)]));
    let n = 1;
    let id = `${spec.type}-${n}`;
    while (taken.has(id)) id = `${spec.type}-${++n}`;
    // drop at the center of THIS canvas (catalog defaults are tuned for 1920x1080)
    const cx = Math.round(scene.width / 2);
    const cy = Math.round(scene.height / 2);
    const entity: Entity = { id, name: spec.label, type: spec.type, x: cx, y: cy, ...JSON.parse(JSON.stringify(spec.defaults)) };
    const dx = cx - 960;
    const dy = cy - 540;
    if (typeof entity.x2 === 'number') entity.x2 += dx;
    if (typeof entity.y2 === 'number') entity.y2 += dy;
    if (entity.points) entity.points = entity.points.map((v, i) => v + (i % 2 === 0 ? dx : dy));
    if (entity.logoSlot && !entity.src) entity.src = getLogo();
    setScene({ ...scene, entities: [...scene.entities, entity] });
    select(id);
  }
  return (
    <div className="elements-grid">
      {ELEMENTS.map((el) => (
        <button key={el.type + el.label} className="element-card" onClick={() => add(el)}>
          <span className="element-glyph">{el.glyph}</span>
          {el.label}
        </button>
      ))}
    </div>
  );
}

function LogoTab() {
  const scene = useStore((s) => s.scene);
  const applyLogo = useStore((s) => s.applyLogo);
  const [version, setVersion] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const hasSlot = sceneHasLogoSlot(scene);

  async function onUpload(file: File | undefined) {
    if (!file) return;
    const url = await fileToDataUrl(file);
    getImage(url);
    applyLogo(url);
    setVersion((v) => v + 1);
  }

  return (
    <div className="logo-tab">
      <div className="logo-preview">
        <img key={version} src={getLogo()} alt="Current logo" />
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/svg+xml,image/webp,image/jpeg"
        style={{ display: 'none' }}
        onChange={(e) => onUpload(e.target.files?.[0])}
      />
      <button className="btn primary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => fileRef.current?.click()}>
        {hasCustomLogo() ? 'Replace logo' : 'Upload logo (PNG)'}
      </button>
      <div className="empty-hint" style={{ textAlign: 'left' }}>
        {hasSlot
          ? 'This template has a logo slot: your upload lands in it instantly, and dot reveals assemble into it.'
          : 'This scene has no logo slot yet. Add a "Logo / image" or "Dot logo" element, or pick a Logo reveals template.'}
        <br />
        <br />
        Transparent PNGs work best. Your logo stays on this device.
      </div>
    </div>
  );
}

function AssistTab() {
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<'edit' | 'new'>('edit');
  const scene = useStore((s) => s.scene);
  const setScene = useStore((s) => s.setScene);
  const selectedId = useStore((s) => s.selectedId);
  const selectedIds = useStore((s) => s.selectedIds);
  const selectedKfs = useStore((s) => s.selectedKfs);
  const selectedCue = useStore((s) => s.selectedCue);
  const time = useStore((s) => s.time);
  const loop = useStore((s) => s.loop);
  const loopMode = useStore((s) => s.loopMode);
  const sourceTemplateId = useStore((s) => s.sourceTemplateId);
  const aiBusy = useStore((s) => s.aiBusy);
  const aiError = useStore((s) => s.aiError);
  const setAiBusy = useStore((s) => s.setAiBusy);
  const setAiError = useStore((s) => s.setAiError);
  const setShowSettings = useStore((s) => s.setShowSettings);

  async function run() {
    const p = prompt.trim();
    if (!p || aiBusy) return;
    const settings = loadAISettings();
    if (!settings.apiKey) {
      setShowSettings(true);
      setAiError('Add an Anthropic API key in Settings to enable the assistant.');
      return;
    }
    setAiBusy(true);
    setAiError(null);
    try {
      const context = {
        workspace: workspaceContextForScene(scene, loop, loopMode),
        sourceTemplate:
          mode === 'edit'
            ? (() => {
                const template = TEMPLATES.find((item) => item.id === sourceTemplateId);
                if (!template) return null;
                const intent = getTemplateIntent(template);
                return {
                  id: template.id,
                  label: template.label,
                  category: template.category,
                  vibe: template.vibe,
                  tagline: template.tagline,
                  intent: intent.id,
                  bestFor: intent.bestFor,
                  editFocus: intent.editFocus,
                  recommendedExportPresetId: intent.recommendedExportPresetId,
                  hasLogoSlot: sceneHasLogoSlot(template.scene),
                };
              })()
            : null,
        primarySelection: mode === 'edit' ? selectedId : null,
        selectedIds: mode === 'edit' ? (selectedIds.length ? selectedIds : selectedId ? [selectedId] : []) : [],
        selectedKeyframes: mode === 'edit' ? selectedKfs : [],
        selectedCue: mode === 'edit' ? selectedCue : null,
        playhead: Math.round(time * 1000) / 1000,
        loop,
        loopMode,
        sceneDefaults: {
          palette: scene.palette,
          defaultEase: scene.defaultEase,
          audio: scene.audio,
        },
      };
      const next = await generateScene(settings, p, mode === 'edit' ? scene : null, context);
      setScene(next);
      setPrompt('');
      useStore.getState().setTime(0);
      useStore.getState().setPlaying(true);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : String(err));
    } finally {
      setAiBusy(false);
    }
  }

  return (
    <div className="assist-tab">
      <div className="mode-toggle" style={{ alignSelf: 'stretch' }}>
        <button className={mode === 'edit' ? 'on' : ''} onClick={() => setMode('edit')} style={{ flex: 1 }}>
          Edit scene
        </button>
        <button className={mode === 'new' ? 'on' : ''} onClick={() => setMode('new')} style={{ flex: 1 }}>
          New scene
        </button>
      </div>
      <textarea
        className="assist-input"
        rows={4}
        placeholder={mode === 'edit' ? 'Describe a change… "slower, warmer, move the title up"' : 'Describe a scene to generate…'}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) run();
        }}
        disabled={aiBusy}
      />
      <button className="btn primary" style={{ width: '100%', justifyContent: 'center' }} onClick={run} disabled={aiBusy || !prompt.trim()}>
        {aiBusy ? 'Working…' : mode === 'edit' ? 'Apply change' : 'Generate'}
      </button>
      {aiError && <div className="ai-error">{aiError}</div>}
      <div className="empty-hint" style={{ textAlign: 'left' }}>
        Optional: a Claude-powered helper for bigger rewrites. Everything it does lands in your
        undo history.
      </div>
    </div>
  );
}

export function Sidebar() {
  const tab = useStore((s) => s.sideTab);
  const setTab = useStore((s) => s.setSideTab);
  return (
    <div className="sidebar">
      <div className="side-rail">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`side-tab ${tab === t.id ? 'on' : ''}`}
            onClick={() => setTab(t.id)}
            title={t.label}
          >
            <span className="side-tab-glyph">{t.glyph}</span>
            {t.label}
          </button>
        ))}
      </div>
      <div className="side-panel">
        {tab === 'templates' && <TemplatesTab />}
        {tab === 'elements' && <ElementsTab />}
        {tab === 'logo' && <LogoTab />}
        {tab === 'layers' && <LayerList />}
        {tab === 'assist' && <AssistTab />}
      </div>
    </div>
  );
}
