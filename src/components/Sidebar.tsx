import { useEffect, useMemo, useRef, useState } from 'react';
import { findEntityByPath, useStore, type SideTab } from '../state/store';
import { TEMPLATES } from '../templates';
import { ELEMENTS } from './elements';
import { createElementEntity } from './addElement';
import { Thumb } from './Thumb';
import { LayerList } from './LayersPanel';
import { applyLogoToScene, fileToDataUrl, getLogo, hasCustomLogo, sceneHasLogoSlot } from '../logo';
import { getImage } from '../engine/render';
import { AI_MODELS, generateSceneWithReceipt, loadAISettings } from '../ai/client';
import {
  clearAIProviderProof,
  AI_PROVIDER_PROOF_EVENT,
  formatAIProviderProof,
  loadAIProviderProof,
  providerStatusForSettings,
  saveAIProviderProof,
  type AIProviderProof,
} from '../ai/provider';
import { deleteUserTemplate, listUserTemplates, saveUserTemplate } from '../userTemplates';
import { buildAssistContext, buildAssistTrustCapsule, resolveAssistEditSelection, type AssistMode } from '../ai/context';
import { PITCH_DECK_START_TEMPLATE_ID, activeDeckSlideAt, resolveDeckSlideTemplates } from '../deck';
import {
  BRAND_FONT_OPTIONS,
  buildAppliedBrandKitReceipt,
  buildBlockedBrandKitReceipt,
  captureBrandKitFromScene,
  loadBrandKit,
  normalizeBrandHexColor,
  parseBrandKitPack,
  saveBrandKit,
  sanitizeBrandPalette,
  serializeBrandKitPack,
  type BrandFont,
  type BrandKitReceipt,
  type BrandKitProfile,
} from '../brandKit';
import {
  PITCH_DECK_GUIDE_SHOW_EVENT,
  PRODUCT_SLIDE_TEMPLATE_ID,
  dismissPitchDeckGuide,
  isPitchDeckGuideDismissed,
  loadPitchDeckGuideFlags,
  pitchDeckGuideProgress,
  resetPitchDeckGuideFlags,
  savePitchDeckGuideFlags,
  type PitchDeckGuideProgress,
} from '../onboarding/pitchDeckGuide';
import { doctorScene, type SceneDoctorDiagnostic } from '../engine/sceneDoctor';
import { buildSceneRepairQueue, type SceneRepairItem } from '../engine/sceneRepairs';
import { buildIntakeReceipt, formatIntakeDoctorLine } from '../export/importReceipt';

const TABS: { id: SideTab; glyph: string; label: string }[] = [
  { id: 'slides', glyph: 'S', label: 'Slides' },
  { id: 'templates', glyph: '▦', label: 'Templates' },
  { id: 'elements', glyph: '✚', label: 'Elements' },
  { id: 'logo', glyph: 'B', label: 'Brand' },
  { id: 'layers', glyph: '≡', label: 'Layers' },
  { id: 'assist', glyph: '✦', label: 'Assist' },
];
TABS.splice(5, 0, { id: 'doctor', glyph: 'D', label: 'Doctor' });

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

function PitchDeckGuide({
  progress,
  canAddProduct,
  onAddProduct,
  onOpenBrand,
  onOpenAssist,
  onOpenExport,
  onDismiss,
}: {
  progress: PitchDeckGuideProgress;
  canAddProduct: boolean;
  onAddProduct: () => void;
  onOpenBrand: () => void;
  onOpenAssist: () => void;
  onOpenExport: () => void;
  onDismiss: () => void;
}) {
  const donePct = `${Math.round((progress.completeCount / progress.totalCount) * 100)}%`;
  const steps = [
    {
      key: 'product',
      label: 'Product beat',
      done: progress.hasProductSlide,
      action: progress.hasProductSlide ? 'Added' : 'Add Product',
      disabled: progress.hasProductSlide || !canAddProduct,
      onClick: onAddProduct,
    },
    {
      key: 'brand',
      label: 'Brand kit',
      done: progress.hasBrandKit,
      action: progress.hasBrandKit ? 'Open Brand' : 'Open Brand',
      disabled: false,
      onClick: onOpenBrand,
    },
    {
      key: 'assist',
      label: 'Assist context',
      done: progress.assistVisited,
      action: progress.assistVisited ? 'Open Assist' : 'Open Assist',
      disabled: !progress.hasProductSlide,
      onClick: onOpenAssist,
    },
    {
      key: 'export',
      label: 'Export handoff',
      done: progress.exportOpened,
      action: progress.exportOpened ? 'Open Export' : 'Open Export',
      disabled: !progress.hasProductSlide,
      onClick: onOpenExport,
    },
  ];

  return (
    <div className="deck-guide" aria-label="Pitch deck guide">
      <div className="deck-guide-head">
        <div>
          <span className="deck-kicker">First deck</span>
          <strong>Pitch deck guide</strong>
        </div>
        <button className="deck-guide-close" onClick={onDismiss} aria-label="Dismiss pitch deck guide" title="Dismiss">
          ×
        </button>
      </div>
      <div className="deck-guide-progress" aria-label={`${progress.completeCount} of ${progress.totalCount} pitch deck steps complete`}>
        <span style={{ width: donePct }} />
      </div>
      <div className="deck-guide-steps">
        {steps.map((step, index) => (
          <button
            key={step.key}
            className={`deck-guide-step${step.done ? ' done' : ''}`}
            onClick={step.onClick}
            disabled={step.disabled}
          >
            <span>{String(index + 1).padStart(2, '0')}</span>
            <strong>{step.label}</strong>
            <em>{step.done ? 'Ready' : step.action}</em>
          </button>
        ))}
      </div>
    </div>
  );
}

function SlidesTab() {
  const scene = useStore((s) => s.scene);
  const time = useStore((s) => s.time);
  const deckAppendTransition = useStore((s) => s.deckAppendTransition);
  const startDeck = useStore((s) => s.startDeck);
  const chainTemplate = useStore((s) => s.chainTemplate);
  const duplicateDeckSlide = useStore((s) => s.duplicateDeckSlide);
  const moveDeckSlide = useStore((s) => s.moveDeckSlide);
  const resizeDeckSlide = useStore((s) => s.resizeDeckSlide);
  const deleteDeckSlide = useStore((s) => s.deleteDeckSlide);
  const setDeckAppendTransition = useStore((s) => s.setDeckAppendTransition);
  const setTime = useStore((s) => s.setTime);
  const setPlaying = useStore((s) => s.setPlaying);
  const setSideTab = useStore((s) => s.setSideTab);
  const setShowExport = useStore((s) => s.setShowExport);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [guideVisible, setGuideVisible] = useState(() => !isPitchDeckGuideDismissed());
  const [guideFlags, setGuideFlags] = useState(loadPitchDeckGuideFlags);
  const slides = useMemo(() => resolveDeckSlideTemplates(TEMPLATES), []);
  const slideTemplatesById = useMemo(() => new Map(slides.flatMap((item) => (item.template ? [[item.slide.templateId, item.template] as const] : []))), [slides]);
  const opener = slides.find((item) => item.slide.templateId === PITCH_DECK_START_TEMPLATE_ID)?.template ?? null;
  const product = slides.find((item) => item.slide.templateId === PRODUCT_SLIDE_TEMPLATE_ID) ?? null;
  const deckSlides = scene.deck?.kind === 'pitch' ? scene.deck.slides : [];
  const activeSlide = activeDeckSlideAt(scene, time);
  const productSlide = deckSlides.find((slide) => slide.templateId === PRODUCT_SLIDE_TEMPLATE_ID) ?? null;
  const brandKit = loadBrandKit();
  const guideProgress = pitchDeckGuideProgress(scene, {
    hasBrandKit: Boolean(brandKit),
    assistVisited: guideFlags.assistVisited,
    exportOpened: guideFlags.exportOpened,
  });

  useEffect(() => {
    const reveal = () => setGuideVisible(true);
    window.addEventListener(PITCH_DECK_GUIDE_SHOW_EVENT, reveal);
    return () => window.removeEventListener(PITCH_DECK_GUIDE_SHOW_EVENT, reveal);
  }, []);

  function updateGuideFlags(next: Partial<typeof guideFlags>) {
    setGuideFlags(savePitchDeckGuideFlags(next));
  }

  return (
    <div className="deck-tab">
      <div className="deck-summary">
        <span className="deck-kicker">Pitch deck timeline</span>
        <strong>{deckSlides.length ? `${deckSlides.length} slide${deckSlides.length === 1 ? '' : 's'}` : `${scene.duration.toFixed(1)}s`}</strong>
        <span>
          {scene.duration.toFixed(1)}s film / {scene.entities.length} editable layers
        </span>
      </div>
      {opener && (
        <button
          className="btn primary deck-start"
          onClick={() => {
            startDeck(opener);
            setGuideFlags(resetPitchDeckGuideFlags());
            setSideTab('slides');
            setAddedId(null);
          }}
        >
          {deckSlides.length ? 'Restart pitch deck' : 'Start pitch deck'}
        </button>
      )}
      {deckSlides.length > 0 && (
        <label className="deck-transition-pick">
          <span>Next transition</span>
          <select
            value={deckAppendTransition}
            onChange={(event) => setDeckAppendTransition(event.currentTarget.value === 'cut' ? 'cut' : 'wash')}
            aria-label="Next deck slide transition"
          >
            <option value="wash">Wash</option>
            <option value="cut">Cut</option>
          </select>
        </label>
      )}
      {guideVisible && guideProgress.isPitchDeck && (
        <PitchDeckGuide
          progress={guideProgress}
          canAddProduct={Boolean(product?.template)}
          onAddProduct={() => {
            if (!product?.template || guideProgress.hasProductSlide) return;
            chainTemplate(product.template);
            setAddedId(product.slide.id);
          }}
          onOpenBrand={() => setSideTab('logo')}
          onOpenAssist={() => {
            if (productSlide) setTime(productSlide.start);
            setPlaying(false);
            updateGuideFlags({ assistVisited: true });
            setSideTab('assist');
          }}
          onOpenExport={() => {
            updateGuideFlags({ exportOpened: true });
            setShowExport(true);
          }}
          onDismiss={() => {
            dismissPitchDeckGuide();
            setGuideVisible(false);
          }}
        />
      )}
      {deckSlides.length > 0 && (
        <div className="deck-outline" aria-label="Deck outline">
          {deckSlides.map((slide, index) => {
            const end = slide.start + slide.duration;
            const active = activeSlide?.id === slide.id;
            const sourceTemplate = slideTemplatesById.get(slide.templateId) ?? null;
            return (
              <div
                key={slide.id}
                className={`deck-outline-item${active ? ' active' : ''}`}
                aria-label={`${slide.label} slide`}
              >
                <button
                  className="deck-outline-jump"
                  onClick={() => {
                    setPlaying(false);
                    setTime(slide.start);
                  }}
                  aria-label={`Jump to ${slide.label} slide`}
                >
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <strong>{slide.label}</strong>
                  <em>{slide.role}</em>
                  <b>
                    {slide.start.toFixed(1)}-{end.toFixed(1)}s
                  </b>
                </button>
                <div className="deck-outline-actions">
                  {index > 0 && <span className="deck-transition-badge">{slide.transition === 'cut' ? 'Cut' : 'Wash'}</span>}
                  <label className="deck-duration">
                    <span>Duration</span>
                    <input
                      type="number"
                      min="0.5"
                      step="0.1"
                      value={slide.duration}
                      onChange={(event) => {
                        const next = Number.parseFloat(event.currentTarget.value);
                        if (Number.isFinite(next)) resizeDeckSlide(slide.id, next);
                      }}
                      aria-label={`${slide.label} duration seconds`}
                    />
                  </label>
                  <button
                    className="deck-outline-action"
                    disabled={index === 0 || deckSlides.length < 2}
                    onClick={() => moveDeckSlide(slide.id, -1)}
                    title="Move this slide earlier"
                    aria-label={`Move slide ${index + 1} ${slide.label} up`}
                  >
                    Up
                  </button>
                  <button
                    className="deck-outline-action"
                    disabled={index === deckSlides.length - 1 || deckSlides.length < 2}
                    onClick={() => moveDeckSlide(slide.id, 1)}
                    title="Move this slide later"
                    aria-label={`Move slide ${index + 1} ${slide.label} down`}
                  >
                    Down
                  </button>
                  <button
                    className="deck-outline-action danger"
                    disabled={deckSlides.length <= 1}
                    onClick={() => deleteDeckSlide(slide.id)}
                    title="Delete this slide and retime the rest of the deck"
                    aria-label={`Delete slide ${index + 1} ${slide.label}`}
                  >
                    Delete
                  </button>
                  <button
                    className="deck-outline-action"
                    disabled={!sourceTemplate}
                    onClick={() => {
                      if (duplicateDeckSlide(slide.id)) setAddedId(null);
                    }}
                    title={
                      sourceTemplate
                        ? `Append a fresh ${slide.label} beat from its source preset`
                        : 'This imported slide has no matching source preset to duplicate'
                    }
                    aria-label={`Duplicate ${slide.label} beat`}
                  >
                    Duplicate beat
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div className="deck-slide-list">
        {slides.map(({ slide, template }) => (
          <div key={slide.id} className="deck-slide-card">
            {template && <Thumb scene={template.scene} width={216} />}
            <div className="deck-slide-copy">
              <span>{slide.role}</span>
              <strong>{slide.label}</strong>
              <em>{slide.detail}</em>
            </div>
            <button
              className="deck-add"
              disabled={!template}
              onClick={() => {
                if (!template) return;
                chainTemplate(template);
                setAddedId(slide.id);
              }}
            >
              {addedId === slide.id ? 'Added' : 'Add slide'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function ElementsTab() {
  function add(spec: (typeof ELEMENTS)[number]) {
    // read live state, not the render closure — fast clicks must not overwrite each other
    const { scene, setScene, select, time } = useStore.getState();
    const entity = createElementEntity(spec, scene, getLogo(), time);
    setScene({ ...scene, entities: [...scene.entities, entity] });
    select(entity.id);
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

function severityLabel(diagnostic: SceneDoctorDiagnostic) {
  if (diagnostic.severity === 'error') return 'Blocking';
  if (diagnostic.severity === 'warning') return 'Warning';
  return 'Note';
}

function groupLabel(code: string) {
  if (code.startsWith('deck.')) return 'Deck';
  if (code.startsWith('leak.')) return 'Leaks';
  if (code.startsWith('safe-area.')) return 'Safe area';
  if (code.startsWith('contrast.')) return 'Contrast';
  if (code.startsWith('dwell.')) return 'Dwell';
  if (code.startsWith('ease.')) return 'Easing';
  if (code.startsWith('collision.')) return 'Collisions';
  if (code.startsWith('sound.')) return 'Sound';
  if (code.startsWith('actor.')) return 'Actors';
  if (code.startsWith('keyframe.') || code.startsWith('clip.')) return 'Timeline';
  return 'Structure';
}

function DoctorTab() {
  const scene = useStore((s) => s.scene);
  const select = useStore((s) => s.select);
  const setPlaying = useStore((s) => s.setPlaying);
  const setTime = useStore((s) => s.setTime);
  const setShowSafeAreaOverlay = useStore((s) => s.setShowSafeAreaOverlay);
  const intakeReceipt = useStore((s) => s.intakeReceipt);
  const applySceneRepair = useStore((s) => s.applySceneRepair);
  const [repairReceipt, setRepairReceipt] = useState<string | null>(null);
  const report = useMemo(() => doctorScene(scene), [scene]);
  const grouped = useMemo(() => {
    const groups: { label: string; items: SceneDoctorDiagnostic[] }[] = [];
    for (const diagnostic of report.diagnostics) {
      const label = groupLabel(diagnostic.code);
      let group = groups.find((item) => item.label === label);
      if (!group) {
        group = { label, items: [] };
        groups.push(group);
      }
      group.items.push(diagnostic);
    }
    return groups;
  }, [report.diagnostics]);

  function jump(diagnostic: SceneDoctorDiagnostic) {
    setPlaying(false);
    if (diagnostic.code === 'safe-area.text') setShowSafeAreaOverlay(true);
    if (typeof diagnostic.time === 'number') setTime(Math.max(0, Math.min(scene.duration, diagnostic.time)));
    if (diagnostic.entityId) select(diagnostic.entityId);
  }

  function canFitSafeArea(diagnostic: SceneDoctorDiagnostic) {
    if (diagnostic.code !== 'safe-area.text' || !diagnostic.entityId) return false;
    const entity = findEntityByPath(scene, diagnostic.entityId);
    return entity?.type === 'text' || entity?.type === 'dottext';
  }

  function actorLinkRepairItem(diagnostic: SceneDoctorDiagnostic): SceneRepairItem | null {
    if (diagnostic.code !== 'actor.unlinked-repeat') return null;
    return buildSceneRepairQueue(scene, { ...report, diagnostics: [diagnostic] }).find((item) => item.kind === 'actor.unlinked-repeat.link') ?? null;
  }

  function safeAreaRepairItem(diagnostic: SceneDoctorDiagnostic): SceneRepairItem {
    return {
      id: `safe-area.text.fit:${diagnostic.entityId}`,
      kind: 'safe-area.text.fit',
      diagnosticId: diagnostic.id,
      diagnosticCode: diagnostic.code,
      entityId: diagnostic.entityId!,
      entityName: diagnostic.entityName,
      label: 'Fit safe area',
      detail: `${diagnostic.entityName ?? 'Layer'} can be moved inside the title safe area.`,
      time: diagnostic.time,
    };
  }

  function runRepair(item: SceneRepairItem) {
    const result = applySceneRepair(item);
    setRepairReceipt(result.message);
  }

  function fitSafeArea(diagnostic: SceneDoctorDiagnostic) {
    jump(diagnostic);
    runRepair(safeAreaRepairItem(diagnostic));
  }

  return (
    <div className="doctor-tab">
      <div className={`doctor-summary${report.ok ? ' ok' : ''}`} aria-label="Scene Doctor summary">
        <span className="deck-kicker">Scene Doctor</span>
        <strong>
          {report.summary.errors} blocking / {report.summary.warnings} warnings
        </strong>
        <span>
          {scene.width} x {scene.height} / {scene.duration.toFixed(1)}s / {scene.entities.length} layers
        </span>
      </div>
      {intakeReceipt && (
        <div className={`intake-card ${intakeReceipt.doctor.status}`} role="status" aria-label="Intake receipt">
          <strong>{intakeReceipt.label}</strong>
          <span>{intakeReceipt.message}</span>
          <small>{formatIntakeDoctorLine(intakeReceipt)}</small>
          {intakeReceipt.sanitizer.changes.length > 0 && (
            <ul className="intake-change-list" aria-label="Sanitizer repairs">
              {intakeReceipt.sanitizer.changes.slice(0, 3).map((change) => (
                <li key={`${change.path}-${change.message}`}>{change.message}</li>
              ))}
              {intakeReceipt.sanitizer.truncated && <li>{intakeReceipt.sanitizer.totalChanges - intakeReceipt.sanitizer.changes.length} more repairs recorded.</li>}
            </ul>
          )}
          {intakeReceipt.repairQueue.length > 0 && (
            <div className="intake-actions" aria-label="Available repairs">
              {intakeReceipt.repairQueue.slice(0, 3).map((item) => (
                <button key={item.id} type="button" onClick={() => runRepair(item)}>
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {repairReceipt && <div className="doctor-receipt" role="status">{repairReceipt}</div>}
      {report.diagnostics.length === 0 ? (
        <div className="doctor-empty">No scene diagnostics.</div>
      ) : (
        <div className="doctor-groups">
          {grouped.map((group) => (
            <section key={group.label} className="doctor-group" aria-label={`${group.label} diagnostics`}>
              <div className="doctor-group-title">
                <strong>{group.label}</strong>
                <span>{group.items.length}</span>
              </div>
              {group.items.map((diagnostic) => (
                <article key={diagnostic.id} className={`doctor-issue ${diagnostic.severity}`}>
                  <div className="doctor-issue-head">
                    <span>{severityLabel(diagnostic)}</span>
                    <code>{diagnostic.code}</code>
                  </div>
                  <p>{diagnostic.message}</p>
                  <div className="doctor-issue-meta">
                    {diagnostic.entityName && <b>{diagnostic.entityName}</b>}
                    {diagnostic.time !== undefined && <span>{diagnostic.time.toFixed(2)}s</span>}
                  </div>
                  <div className="doctor-actions">
                    {(diagnostic.entityId || diagnostic.time !== undefined) && (
                      <button className="doctor-jump" onClick={() => jump(diagnostic)}>
                        Jump
                      </button>
                    )}
                    {canFitSafeArea(diagnostic) && (
                      <button className="doctor-jump" onClick={() => fitSafeArea(diagnostic)}>
                        Fit safe area
                      </button>
                    )}
                    {actorLinkRepairItem(diagnostic) && (
                      <button className="doctor-jump" onClick={() => runRepair(actorLinkRepairItem(diagnostic)!)}>
                        Link repeat
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function LogoTab() {
  const scene = useStore((s) => s.scene);
  const applyLogo = useStore((s) => s.applyLogo);
  const applyBrandKit = useStore((s) => s.applyBrandKit);
  const [version, setVersion] = useState(0);
  const [profile, setProfile] = useState(() => loadBrandKit());
  const [brandName, setBrandName] = useState(() => profile?.name ?? 'My brand');
  const [headingFont, setHeadingFont] = useState<BrandFont>(() => profile?.headingFont ?? 'sans');
  const [bodyFont, setBodyFont] = useState<BrandFont>(() => profile?.bodyFont ?? 'sans');
  const [paletteDraft, setPaletteDraft] = useState(() => (profile?.palette?.length ? profile.palette : scene.palette ?? []).slice(0, 10));
  const [status, setStatus] = useState<string | null>(null);
  const [brandReceipt, setBrandReceipt] = useState<BrandKitReceipt | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const kitFileRef = useRef<HTMLInputElement>(null);
  const hasSlot = sceneHasLogoSlot(scene);
  const previewLogo = profile?.logo ?? getLogo();
  const palettePreview = sanitizeBrandPalette(paletteDraft);
  const hasInvalidPaletteColor = paletteDraft.some((color) => normalizeBrandHexColor(color) === null);
  const canSavePalette = palettePreview.length > 0 && !hasInvalidPaletteColor;

  function syncProfile(next: BrandKitProfile) {
    setProfile(next);
    setBrandName(next.name);
    setHeadingFont(next.headingFont);
    setBodyFont(next.bodyFont);
    setPaletteDraft(next.palette);
  }

  function updatePaletteColor(index: number, value: string) {
    setPaletteDraft((draft) => draft.map((color, colorIndex) => (colorIndex === index ? value : color)));
  }

  function addPaletteColor() {
    if (paletteDraft.length >= 10) return;
    const used = new Set(palettePreview);
    const sceneCandidate = (scene.palette ?? []).map(normalizeBrandHexColor).find((color) => color && !used.has(color));
    const fallback = ['#FF3366', '#D97757', '#5EEAD4', '#EDEAE3', '#0A0A0B'].find((color) => !used.has(color));
    setPaletteDraft((draft) => [...draft, sceneCandidate ?? fallback ?? '#FFFFFF']);
  }

  function removePaletteColor(index: number) {
    if (paletteDraft.length <= 1) return;
    setPaletteDraft((draft) => draft.filter((_, colorIndex) => colorIndex !== index));
  }

  function resetPaletteFromScene() {
    const next = captureBrandKitFromScene(scene, hasCustomLogo() ? getLogo() : profile?.logo, {
      name: brandName,
      headingFont,
      bodyFont,
    });
    setPaletteDraft(next.palette);
    setStatus('Palette reset from scene');
  }

  function saveDraftKit(): BrandKitProfile | null {
    if (!canSavePalette) {
      setStatus('Fix invalid palette colors');
      setBrandReceipt(buildBlockedBrandKitReceipt('Fix invalid palette colors before saving a share pack.'));
      return null;
    }
    const base =
      profile ??
      captureBrandKitFromScene(scene, hasCustomLogo() ? getLogo() : undefined, {
        name: brandName,
        headingFont,
        bodyFont,
      });
    const next = saveBrandKit({ ...base, name: brandName, headingFont, bodyFont, palette: palettePreview });
    syncProfile(next);
    return next;
  }

  function savePaletteDraft() {
    if (saveDraftKit()) {
      setStatus('Brand palette saved');
      setBrandReceipt(null);
    }
  }

  async function onUpload(file: File | undefined) {
    if (!file) return;
    const url = await fileToDataUrl(file);
    getImage(url);
    applyLogo(url);
    const next = loadBrandKit();
    if (next) syncProfile(next);
    setStatus('Logo saved to brand kit');
    setBrandReceipt(null);
    setVersion((v) => v + 1);
  }

  function saveKitFromScene() {
    const next = saveBrandKit(
      captureBrandKitFromScene(scene, hasCustomLogo() ? getLogo() : profile?.logo, {
        name: brandName,
        headingFont,
        bodyFont,
      })
    );
    syncProfile(next);
    setStatus('Brand kit saved');
    setBrandReceipt(null);
  }

  function downloadBrandPack() {
    const next = saveDraftKit();
    if (!next) return;
    const result = serializeBrandKitPack(next);
    const blob = new Blob([result.text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = result.filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setBrandReceipt(result.receipt);
    setStatus(null);
  }

  async function importBrandPack(file: File | undefined) {
    if (!file) return;
    try {
      const text = await file.text();
      const result = parseBrandKitPack(text, { filename: file.name, fileSize: file.size });
      const next = saveBrandKit(result.profile);
      syncProfile(next);
      setBrandReceipt({ ...result.receipt, profile: result.receipt.profile });
      setStatus(null);
      setVersion((v) => v + 1);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setBrandReceipt(buildBlockedBrandKitReceipt(message, { name: file.name, size: file.size }));
      setStatus(null);
    } finally {
      if (kitFileRef.current) kitFileRef.current.value = '';
    }
  }

  function applyKitToScene() {
    const next = saveDraftKit();
    if (!next) return;
    syncProfile(next);
    applyBrandKit(next);
    setBrandReceipt(buildAppliedBrandKitReceipt(next));
    setStatus('Brand kit applied');
    setVersion((v) => v + 1);
  }

  return (
    <div className="logo-tab">
      <div className="logo-preview">
        <img key={`${version}-${previewLogo}`} src={previewLogo} alt="Current logo" />
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/svg+xml,image/webp,image/jpeg"
        style={{ display: 'none' }}
        onChange={(e) => onUpload(e.target.files?.[0])}
      />
      <input
        ref={kitFileRef}
        type="file"
        accept=".motif-kit.json,application/json"
        style={{ display: 'none' }}
        onChange={(e) => importBrandPack(e.target.files?.[0])}
      />
      <button className="btn primary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => fileRef.current?.click()}>
        {hasCustomLogo() ? 'Replace logo' : 'Upload logo (PNG)'}
      </button>
      <div className="brand-kit-card">
        <div className="brand-kit-head">
          <span>Local brand kit</span>
          <strong>{profile ? profile.name : 'Unsaved kit'}</strong>
        </div>
        <label className="brand-field">
          <span>Name</span>
          <input value={brandName} onChange={(e) => setBrandName(e.target.value)} aria-label="Brand name" />
        </label>
        <div className="brand-font-grid">
          <label className="brand-field">
            <span>Heading</span>
            <select value={headingFont} onChange={(e) => setHeadingFont(e.target.value as BrandFont)} aria-label="Heading font">
              {BRAND_FONT_OPTIONS.map((font) => (
                <option key={font} value={font}>{font}</option>
              ))}
            </select>
          </label>
          <label className="brand-field">
            <span>Body</span>
            <select value={bodyFont} onChange={(e) => setBodyFont(e.target.value as BrandFont)} aria-label="Body font">
              {BRAND_FONT_OPTIONS.map((font) => (
                <option key={font} value={font}>{font}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="brand-palette-editor" aria-label="Editable brand colors">
          <div className="brand-palette-head">
            <span>Palette</span>
            <small>{palettePreview.length || 0}/10 colors</small>
          </div>
          <div className="brand-color-list">
            {paletteDraft.map((color, index) => {
              const normalized = normalizeBrandHexColor(color);
              return (
                <div className={`brand-color-row${normalized ? '' : ' invalid'}`} key={`brand-color-${index}`}>
                  <input
                    className="brand-color-picker"
                    type="color"
                    value={normalized ?? '#000000'}
                    aria-label={`Brand color ${index + 1} picker`}
                    onChange={(e) => updatePaletteColor(index, e.target.value)}
                  />
                  <input
                    className="brand-color-text"
                    value={color}
                    maxLength={7}
                    aria-label={`Brand color ${index + 1}`}
                    onChange={(e) => updatePaletteColor(index, e.target.value)}
                    onBlur={() => {
                      const next = normalizeBrandHexColor(color);
                      if (next) updatePaletteColor(index, next);
                    }}
                  />
                  <button
                    className="brand-color-remove"
                    type="button"
                    title="Remove color"
                    aria-label={`Remove brand color ${index + 1}`}
                    disabled={paletteDraft.length <= 1}
                    onClick={() => removePaletteColor(index)}
                  >
                    -
                  </button>
                </div>
              );
            })}
          </div>
          <div className="brand-palette-tools">
            <button className="btn ghost" type="button" disabled={paletteDraft.length >= 10} onClick={addPaletteColor}>
              Add color
            </button>
            <button className="btn ghost" type="button" onClick={resetPaletteFromScene}>
              From scene
            </button>
          </div>
        </div>
        <div className="brand-actions">
          <button className="btn ghost" onClick={savePaletteDraft} disabled={!canSavePalette}>
            Save palette
          </button>
          <button className="btn ghost" onClick={saveKitFromScene}>
            Save kit from scene
          </button>
          <button className="btn primary" onClick={applyKitToScene}>
            Apply kit to scene
          </button>
        </div>
        <div className="brand-share-actions" aria-label="Brand kit share pack">
          <button className="btn ghost" type="button" onClick={() => kitFileRef.current?.click()}>
            Import pack
          </button>
          <button className="btn ghost" type="button" onClick={downloadBrandPack} disabled={!canSavePalette}>
            Export pack
          </button>
        </div>
        {brandReceipt && (
          <div className={`brand-pack-receipt ${brandReceipt.status}`} role={brandReceipt.status === 'blocked' ? 'alert' : 'status'}>
            <strong>{brandReceipt.label}</strong>
            <span>{brandReceipt.message}</span>
            {brandReceipt.filename && <small>{brandReceipt.filename}</small>}
            {brandReceipt.profile && (
              <small>
                {brandReceipt.profile.colorCount} colors · {brandReceipt.profile.headingFont}/{brandReceipt.profile.bodyFont} · logo {brandReceipt.profile.logo}
              </small>
            )}
            {brandReceipt.action === 'import' && brandReceipt.status !== 'blocked' && <span>Scene unchanged until you apply the kit.</span>}
            {brandReceipt.changes.length > 0 && (
              <ul>
                {brandReceipt.changes.map((change) => (
                  <li key={change.kind}>{change.message}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        {status && <div className="brand-status" role="status">{status}</div>}
      </div>
      <div className="empty-hint" style={{ textAlign: 'left' }}>
        {hasSlot
          ? 'This template has a logo slot: your upload lands in it instantly, and dot reveals assemble into it.'
          : 'This scene has no logo slot yet. Add a "Logo / image" or "Dot logo" element, or pick a Logo reveals template.'}
        <br />
        <br />
        Transparent PNGs work best. Brand packs share one local kit as `.motif-kit.json`.
      </div>
    </div>
  );
}

function AssistTab() {
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<AssistMode>('edit');
  const [assistReceipt, setAssistReceipt] = useState<string | null>(null);
  const [providerProof, setProviderProof] = useState<AIProviderProof | null>(() => loadAIProviderProof());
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
  const setIntakeReceipt = useStore((s) => s.setIntakeReceipt);
  const intakeReceipt = useStore((s) => s.intakeReceipt);
  const setSideTab = useStore((s) => s.setSideTab);
  const settings = loadAISettings();
  const brandKit = loadBrandKit();
  const providerStatus = providerStatusForSettings(settings, providerProof);
  const sourceTemplate = useMemo(() => TEMPLATES.find((item) => item.id === sourceTemplateId) ?? null, [sourceTemplateId]);
  const assistContext = useMemo(
    () =>
      buildAssistContext({
        mode,
        scene,
        sourceTemplate,
        primarySelection: selectedId,
        selectedIds,
        selectedKeyframes: selectedKfs,
        selectedCue,
        playhead: time,
        loop,
        loopMode,
        brandKit,
      }),
    [brandKit, loop, loopMode, mode, scene, selectedCue, selectedId, selectedIds, selectedKfs, sourceTemplate, time]
  );
  const modelLabel = AI_MODELS.find((item) => item.id === settings.model)?.label ?? settings.model ?? 'Gateway model';
  const trust = useMemo(
    () => buildAssistTrustCapsule({ context: assistContext, mode, providerStatus, modelLabel }),
    [assistContext, mode, modelLabel, providerStatus]
  );
  const assistIntakeReceipt = intakeReceipt?.source === 'assist-new' || intakeReceipt?.source === 'assist-edit' ? intakeReceipt : null;

  useEffect(() => {
    const refreshProof = () => setProviderProof(loadAIProviderProof());
    window.addEventListener(AI_PROVIDER_PROOF_EVENT, refreshProof);
    return () => window.removeEventListener(AI_PROVIDER_PROOF_EVENT, refreshProof);
  }, []);

  function receiptWithProviderProof(base: string, proof: AIProviderProof | null): string {
    if (settings.providerMode === 'playback') return `${base} Playback demo ran locally; no live provider proof.`;
    return proof ? `${base} Gateway proof: ${formatAIProviderProof(proof)}.` : base;
  }

  async function run() {
    const p = prompt.trim();
    if (!p || aiBusy) return;
    if (!providerStatus.ready) {
      setShowSettings(true);
      setAiError(providerStatus.detail);
      setAssistReceipt(null);
      return;
    }
    setAiBusy(true);
    setAiError(null);
    setAssistReceipt(null);
    try {
      const beforeSelected = mode === 'edit' ? (selectedIds.length ? selectedIds : selectedId ? [selectedId] : []) : [];
      const result = await generateSceneWithReceipt(settings, p, mode === 'edit' ? scene : null, assistContext);
      const next = result.scene;
      const nextProof =
        settings.providerMode === 'gateway' ? (result.proof ? saveAIProviderProof(result.proof) : clearAIProviderProof()) : null;
      if (settings.providerMode === 'gateway') setProviderProof(nextProof);
      const intake = buildIntakeReceipt(result.rawScene ?? next, next, {
        source: mode === 'edit' ? 'assist-edit' : 'assist-new',
      });
      const intakeLine = `${intake.label}. ${formatIntakeDoctorLine(intake)}.`;
      if (intake.doctor.status === 'blocked') {
        setAssistReceipt(receiptWithProviderProof(`${intakeLine} Current scene was not changed.`, nextProof));
        setAiError('Doctor intake found blocking issues; current scene was not changed.');
        return;
      }
      const selection = resolveAssistEditSelection({
        beforeSelected,
        primarySelection: selectedId,
        entityLabel: (id) => {
          const entity = findEntityByPath(next, id);
          return entity ? entity.name ?? entity.id : null;
        },
      });
      setScene(next);
      setIntakeReceipt(intake);
      if (mode === 'edit') {
        if (selection.storeSelectedIds.length > 1) {
          useStore.getState().selectMany(selection.storeSelectedIds);
        } else {
          useStore.getState().select(selection.primaryId);
        }
        setAssistReceipt(receiptWithProviderProof(`${selection.receipt} ${intakeLine}`, nextProof));
      } else {
        useStore.getState().select(null);
        setAssistReceipt(receiptWithProviderProof(`Generated a new editable scene. ${intakeLine}`, nextProof));
      }
      setPrompt('');
      useStore.getState().setTime(0);
      useStore.getState().setPlaying(true);
    } catch (err) {
      if (settings.providerMode === 'gateway') setProviderProof(clearAIProviderProof());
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
      <div className="assist-capsule" role="note" aria-label="Assist context">
        <div className="assist-capsule-head">
          <strong>{trust.status}</strong>
          <span>{trust.detail}</span>
        </div>
        <div className="assist-chip-grid">
          {trust.chips.map((chip) => (
            <span key={`${chip.label}-${chip.value}`} className={`assist-chip ${chip.tone ?? ''}`}>
              <b>{chip.label}</b>
              {chip.value}
            </span>
          ))}
        </div>
        {trust.actions.length > 0 && (
          <div className="assist-actions" aria-label="Suggested Assist prompts">
            {trust.actions.map((action) => (
              <button key={action} className="assist-action-chip" onClick={() => setPrompt(action)} disabled={aiBusy}>
                {action}
              </button>
            ))}
          </div>
        )}
        {!providerStatus.ready && (
          <div className="assist-key-note">
            <span>AI is optional. Configure a gateway when you want generated edits.</span>
            <button className="btn ghost" onClick={() => setShowSettings(true)}>
              Settings
            </button>
          </div>
        )}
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
      {assistReceipt && <div className="assist-receipt">{assistReceipt}</div>}
      {assistIntakeReceipt && (
        <div className={`assist-intake ${assistIntakeReceipt.doctor.status}`} role="status">
          <strong>{assistIntakeReceipt.label}</strong>
          <span>{assistIntakeReceipt.message}</span>
          <button type="button" onClick={() => setSideTab('doctor')}>
            Review in Doctor
          </button>
        </div>
      )}
      {aiError && <div className="ai-error">{aiError}</div>}
      <div className="empty-hint" style={{ textAlign: 'left' }}>
        Optional: a gateway-powered helper for bigger rewrites. Everything it does lands in your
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
        {tab === 'slides' && <SlidesTab />}
        {tab === 'elements' && <ElementsTab />}
        {tab === 'logo' && <LogoTab />}
        {tab === 'layers' && <LayerList />}
        {tab === 'doctor' && <DoctorTab />}
        {tab === 'assist' && <AssistTab />}
      </div>
    </div>
  );
}
