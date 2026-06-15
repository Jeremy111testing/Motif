import { useMemo, useRef, useState } from 'react';
import { useStore } from '../state/store';
import { TEMPLATES } from '../templates';
import { Thumb } from './Thumb';
import { applyLogoToScene, fileToDataUrl, getLogo, hasCustomLogo, sceneHasLogoSlot } from '../logo';
import { getImage } from '../engine/render';
import { deleteProject, listProjects, loadProject } from '../projects';
import { HOME_GOALS } from './homeGoals';
import { PITCH_DECK_START_TEMPLATE_ID } from '../deck';
import { resetPitchDeckGuideFlags } from '../onboarding/pitchDeckGuide';
import { TEMPLATE_INTENTS, getTemplateIntent, templateMatchesIntent, type TemplateIntentId } from '../templates/intent';
import { templateHandoffFor } from '../templates/handoff';
import type { SideTab } from '../state/store';

function timeAgo(ts: number): string {
  const s = Math.max(1, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

/** Saved work, openable from the gallery. */
function ProjectsShelf() {
  const openProject = useStore((s) => s.openProject);
  const [, setVersion] = useState(0);
  const projects = listProjects();
  if (!projects.length) return null;
  return (
    <div className="projects-shelf">
      <h2>Your projects</h2>
      <div className="projects-row">
        {projects.map((p) => {
          const scene = loadProject(p.id);
          return (
            <div key={p.id} className="project-card">
              <button className="project-open" onClick={() => openProject(p.id)}>
                {scene && <Thumb scene={scene} width={300} />}
                <div className="project-meta">
                  <span className="project-name">{p.name}</span>
                  <span className="project-time">{timeAgo(p.updatedAt)}</span>
                </div>
              </button>
              <button
                className="project-delete"
                title="Delete project"
                onClick={() => {
                  deleteProject(p.id);
                  setVersion((v) => v + 1);
                }}
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const CANVAS_PRESETS = [
  { label: 'Wide', hint: '1920 × 1080', w: 1920, h: 1080 },
  { label: 'Square', hint: '1080 × 1080', w: 1080, h: 1080 },
  { label: 'Vertical', hint: '1080 × 1920', w: 1080, h: 1920 },
  { label: 'Banner', hint: '2520 × 1080', w: 2520, h: 1080 },
];

/** Start-from-nothing entry: pick a canvas size, land in the Elements tab. */
function FreshShelf() {
  const newProject = useStore((s) => s.newProject);
  return (
    <div className="fresh-row">
      {CANVAS_PRESETS.map((p) => (
        <button key={p.label} className="fresh-card" onClick={() => newProject(p.w, p.h)} title={`Blank ${p.hint} canvas`}>
          <span className="fresh-aspect" style={{ aspectRatio: `${p.w} / ${p.h}` }} />
          <span className="fresh-label">{p.label}</span>
          <span className="fresh-hint">{p.hint}</span>
        </button>
      ))}
    </div>
  );
}

function GoalShelf({
  loadGoalTemplate,
  newProject,
}: {
  loadGoalTemplate: (templateId: string, sideTab?: SideTab) => void;
  newProject: (width: number, height: number) => void;
}) {
  return (
    <section className="goal-shelf" aria-labelledby="goal-shelf-title">
      <div className="goal-shelf-head">
        <h2 id="goal-shelf-title">Start with a goal</h2>
        <p>Pick the outcome first. Motif opens the right editable starting point.</p>
      </div>
      <div className="goal-grid">
        {HOME_GOALS.map((goal) => (
          <button
            key={goal.id}
            className="goal-card"
            onClick={() => {
              if (goal.templateId) loadGoalTemplate(goal.templateId, goal.sideTab);
              else if (goal.canvas) newProject(goal.canvas.width, goal.canvas.height);
            }}
          >
            <span className="goal-label">{goal.label}</span>
            <span className="goal-desc">{goal.description}</span>
            <span className="goal-meta">{goal.meta}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/** The goal-first landing: pick an outcome, a blank canvas, or a template. */
export function Home() {
  const loadTemplate = useStore((s) => s.loadTemplate);
  const startDeck = useStore((s) => s.startDeck);
  const select = useStore((s) => s.select);
  const setSideTab = useStore((s) => s.setSideTab);
  const applyLogo = useStore((s) => s.applyLogo);
  const newProject = useStore((s) => s.newProject);
  const [category, setCategory] = useState<string>('All');
  const [intent, setIntent] = useState<TemplateIntentId | 'all'>('all');
  const [logo, setLogoPreview] = useState(() => getLogo());
  const fileRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(() => {
    const seen: string[] = [];
    for (const t of TEMPLATES) if (!seen.includes(t.category)) seen.push(t.category);
    return ['All', ...seen];
  }, []);

  const shown = useMemo(() => {
    const list = TEMPLATES.filter((t) => (category === 'All' || t.category === category) && templateMatchesIntent(t, intent));
    getImage(logo);
    // thumbs preview logo templates with the CURRENT logo in their slots
    return list.map((t) => (sceneHasLogoSlot(t.scene) ? { ...t, scene: applyLogoToScene(t.scene, logo) } : t));
  }, [category, intent, logo]);

  async function onUpload(file: File | undefined) {
    if (!file) return;
    const url = await fileToDataUrl(file);
    getImage(url); // warm the cache so thumbs resolve fast
    applyLogo(url);
    setLogoPreview(url);
  }

  function loadGoalTemplate(templateId: string, sideTab?: SideTab) {
    const template = TEMPLATES.find((t) => t.id === templateId);
    if (template) startTemplateFromHome(template, sideTab);
  }

  function startTemplateFromHome(template: (typeof TEMPLATES)[number], preferredSideTab?: SideTab) {
    const handoff = templateHandoffFor(template, hasCustomLogo());
    if (preferredSideTab === 'slides' && template.id === PITCH_DECK_START_TEMPLATE_ID) {
      startDeck(template);
      resetPitchDeckGuideFlags();
    } else {
      loadTemplate(template);
    }
    setSideTab(preferredSideTab ?? handoff.sideTab);
    select(handoff.selectedId);
  }

  return (
    <div className="home">
      <header className="home-head">
        <div className="brand">
          <span className="brand-mark" />
          Motif
        </div>
        <div className="home-actions">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/svg+xml,image/webp,image/jpeg"
            style={{ display: 'none' }}
            onChange={(e) => onUpload(e.target.files?.[0])}
          />
          <button className="btn" onClick={() => fileRef.current?.click()}>
            <img key={logo} src={logo} alt="" className="logo-chip" />
            {hasCustomLogo() ? 'Change logo' : 'Upload your logo'}
          </button>
          <button className="btn" onClick={() => newProject(1920, 1080)}>
            Blank canvas
          </button>
        </div>
      </header>

      <div className="home-hero">
        <h1>What will you animate?</h1>
        <p>
          Choose a goal, start from a clean canvas, or remix a template. Upload a logo once
          and every logo template resolves into it.
        </p>
      </div>

      <GoalShelf loadGoalTemplate={loadGoalTemplate} newProject={newProject} />
      <FreshShelf />
      <ProjectsShelf />

      <div className="template-filters">
        <div className="filter-strip" aria-label="Filter templates by intent">
          <span className="filter-label">Intent</span>
          <button className={`filter-chip ${intent === 'all' ? 'on' : ''}`} onClick={() => setIntent('all')}>
            All
          </button>
          {TEMPLATE_INTENTS.map((item) => (
            <button
              key={item.id}
              className={`filter-chip ${intent === item.id ? 'on' : ''}`}
              onClick={() => setIntent(item.id)}
              title={item.description}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="filter-strip secondary" aria-label="Filter templates by style">
          <span className="filter-label">Style</span>
          {categories.map((c) => (
            <button
              key={c}
              className={`filter-chip ${c === category ? 'on' : ''}`}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="home-grid">
        {shown.map((tpl) => {
          const templateIntent = getTemplateIntent(tpl);
          return (
            <button key={tpl.id} className="home-card" onClick={() => startTemplateFromHome(tpl)}>
              <Thumb scene={tpl.scene} width={420} />
              <div className="home-card-meta">
                <div className="home-card-title">
                  <span className={`vibe-dot ${tpl.vibe}`} />
                  <span className="home-card-label">{tpl.label}</span>
                  <span className="home-card-cat">{tpl.category}</span>
                </div>
                <span className="home-card-tagline">{tpl.tagline}</span>
                <span className="home-card-intent">{templateIntent.bestFor}</span>
                <span className="home-card-export">Export: {templateIntent.exportHint}</span>
              </div>
            </button>
          );
        })}
        {!shown.length && (
          <div className="home-empty">
            <strong>No templates match those filters.</strong>
            <span>Clear one filter or start from a blank canvas.</span>
          </div>
        )}
      </div>
    </div>
  );
}
