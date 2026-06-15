import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../state/store';
import { TEMPLATES, cloneScene, type Template } from '../templates';
import { renderScene } from '../engine/render';
import { doctorScene } from '../engine/sceneDoctor';
import { AI_MODELS, loadAISettings, saveAISettings } from '../ai/client';
import {
  AI_PROVIDER_MODES,
  DEFAULT_AI_GATEWAY_URL,
  clearAIProviderProof,
  formatAIProviderProof,
  loadAIProviderProof,
  providerProofFromResult,
  providerStatusForSettings,
  requestAIProvider,
  saveAIProviderProof,
} from '../ai/provider';
import { exportPNG, exportJSON, exportWebM, exportMP4, exportPNGSequence } from '../export';
import { EXPORT_PRESETS, type ExportFormat } from '../export/presets';
import { getTemplateIntent } from '../templates/intent';
import {
  applyExportPreset,
  artifactPlanForSettings,
  changeExportFormat,
  changeExportFps,
  changeExportLoop,
  changeExportScale,
  initialExportModalSettings,
  markExportSucceeded,
  useCanvasExportSize,
} from '../export/modalState';
import { buildDoctorExportReceipt, formatDoctorReceiptLine, type ExportDoctorReceipt } from '../export/receipt';

function Modal({ title, onClose, children, foot }: { title: string; onClose: () => void; children: React.ReactNode; foot?: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-overlay" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {foot && <div className="modal-foot">{foot}</div>}
      </div>
    </div>
  );
}

/** Animated mini-preview of a template, rendered by the real engine. */
function TemplateThumb({ tpl }: { tpl: Template }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    canvas.width = 440;
    canvas.height = Math.round((440 * tpl.scene.height) / tpl.scene.width);
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    const start = performance.now();
    const scale = 440 / tpl.scene.width;
    const tick = (now: number) => {
      const t = ((now - start) / 1000) % tpl.scene.duration;
      ctx.save();
      ctx.scale(scale, scale);
      renderScene(ctx, tpl.scene, t);
      ctx.restore();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [tpl]);
  return <canvas ref={ref} />;
}

export function TemplatesModal() {
  const setScene = useStore((s) => s.setScene);
  const setShowTemplates = useStore((s) => s.setShowTemplates);
  const close = () => setShowTemplates(false);
  return (
    <Modal title="Templates" onClose={close}>
      <div className="tpl-grid">
        {TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            className="tpl-card"
            onClick={() => {
              setScene(cloneScene(tpl.scene));
              useStore.getState().setTime(0);
              useStore.getState().setDirection(1);
              useStore.getState().setPlaying(true);
              useStore.getState().select(null);
              close();
            }}
          >
            <TemplateThumb tpl={tpl} />
            <div className="tpl-meta">
              <div className="t">
                <span className={`vibe-dot ${tpl.vibe}`} />
                {tpl.label}
              </div>
              <div className="d">{tpl.tagline}</div>
            </div>
          </button>
        ))}
      </div>
    </Modal>
  );
}

export function SettingsModal() {
  const setShowSettings = useStore((s) => s.setShowSettings);
  const [settings, setSettings] = useState(loadAISettings);
  const [providerProof, setProviderProof] = useState(loadAIProviderProof);
  const [gatewayCheck, setGatewayCheck] = useState<{ busy: boolean; message: string | null; ok: boolean }>({
    busy: false,
    message: null,
    ok: false,
  });
  const providerStatus = providerStatusForSettings(settings, providerProof);
  const close = () => setShowSettings(false);

  async function checkGateway() {
    setGatewayCheck({ busy: true, message: null, ok: false });
    try {
      const result = await requestAIProvider(
        settings,
        {
          schema: 'motif.ai.scene.v1',
          mode: 'new',
          model: settings.model || 'gateway-default',
          system: 'Return only a tiny valid Motif scene JSON object.',
          message: 'Connection test: return a tiny 320x180 Motif scene with one text layer that says Gateway verified.',
          metadata: { source: 'motif-web' },
        },
        null
      );
      const proof = providerProofFromResult(settings, result);
      if (!proof) throw new Error('Gateway response did not include usable proof.');
      const saved = saveAIProviderProof(proof);
      setProviderProof(saved);
      setGatewayCheck({ busy: false, message: `Gateway verified: ${formatAIProviderProof(saved)}`, ok: true });
    } catch (error) {
      setProviderProof(clearAIProviderProof());
      setGatewayCheck({
        busy: false,
        message: `Gateway not verified: ${error instanceof Error ? error.message : String(error)}`,
        ok: false,
      });
    }
  }

  return (
    <Modal
      title="Settings"
      onClose={close}
      foot={
        <>
          <button className="btn" onClick={close}>
            Cancel
          </button>
          <button
            className="btn primary"
            onClick={() => {
              saveAISettings(settings);
              useStore.getState().setAiError(null);
              close();
            }}
          >
            Save
          </button>
        </>
      }
    >
      <div className="form-row">
        <label>AI provider</label>
        <select
          value={settings.providerMode}
          onChange={(e) => {
            const providerMode = e.target.value === 'gateway' ? 'gateway' : 'playback';
            setSettings({
              ...settings,
              providerMode,
              gatewayUrl: settings.gatewayUrl || DEFAULT_AI_GATEWAY_URL,
            });
          }}
        >
          {AI_PROVIDER_MODES.map((mode) => (
            <option key={mode.value} value={mode.value}>
              {mode.label}
            </option>
          ))}
        </select>
        <div className="form-hint">
          <strong>{providerStatus.label}</strong> - {providerStatus.detail}
        </div>
      </div>
      <div className="form-row">
        <label>Gateway endpoint</label>
        <input
          type="url"
          placeholder={DEFAULT_AI_GATEWAY_URL}
          value={settings.gatewayUrl}
          onChange={(e) => setSettings({ ...settings, gatewayUrl: e.target.value.trim() })}
        />
        <div className="form-hint">
          Motif posts scene prompts to this endpoint. Provider secrets stay on your gateway, not in this browser.
          Switch to Playback demo to run a local replay without network.
        </div>
        <button
          type="button"
          className="btn ghost"
          onClick={checkGateway}
          disabled={settings.providerMode !== 'gateway' || !settings.gatewayUrl.trim() || gatewayCheck.busy}
        >
          {gatewayCheck.busy ? 'Checking gateway...' : 'Check gateway'}
        </button>
        {gatewayCheck.message && <div className={gatewayCheck.ok ? 'form-hint ok' : 'ai-error'}>{gatewayCheck.message}</div>}
      </div>
      <div className="form-row">
        <label>Gateway model</label>
        <select value={settings.model} onChange={(e) => setSettings({ ...settings, model: e.target.value })}>
          {AI_MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
      </div>
    </Modal>
  );
}

const EXPORT_FORMATS: { value: ExportFormat; label: string }[] = [
  { value: 'mp4', label: 'MP4 video (.mp4)' },
  { value: 'webm', label: 'WebM video (.webm)' },
  { value: 'png-seq', label: 'PNG sequence (.zip)' },
  { value: 'png', label: 'Current frame (.png)' },
  { value: 'json', label: 'Project file (.json)' },
];

export function ExportModal() {
  const scene = useStore((s) => s.scene);
  const time = useStore((s) => s.time);
  const sourceTemplateId = useStore((s) => s.sourceTemplateId);
  const setShowExport = useStore((s) => s.setShowExport);
  const exportRecommendation = useMemo(() => {
    const template = TEMPLATES.find((item) => item.id === sourceTemplateId);
    if (!template) return null;
    const intent = getTemplateIntent(template);
    const preset = EXPORT_PRESETS.find((item) => item.id === intent.recommendedExportPresetId);
    return preset ? { template, intent, preset } : null;
  }, [sourceTemplateId]);
  const [settings, setSettings] = useState(() => initialExportModalSettings(scene, exportRecommendation?.preset.id));
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [receiptDoctor, setReceiptDoctor] = useState<ExportDoctorReceipt | null>(null);
  const { presetId, format, fps, scale, output, loop, receipt } = settings;

  const exporting = progress !== null;
  const animated = format === 'mp4' || format === 'webm' || format === 'png-seq';
  const selectedPreset = EXPORT_PRESETS.find((preset) => preset.id === presetId);
  const artifactPlan = artifactPlanForSettings(scene, time, settings);
  const doctorReport = useMemo(() => doctorScene(scene), [scene]);
  const doctorReceipt = useMemo(() => buildDoctorExportReceipt(doctorReport), [doctorReport]);
  const targetWidth = artifactPlan.width ?? scene.width;
  const targetHeight = artifactPlan.height ?? scene.height;
  const formatLabel = EXPORT_FORMATS.find((option) => option.value === format)?.label ?? format;
  const summarySize = format === 'json' ? 'Scene JSON' : `${targetWidth}x${targetHeight}`;
  const summaryFps = artifactPlan.fps ? `${artifactPlan.fps} fps` : format === 'png' ? `Frame ${time.toFixed(2)}s` : 'Editable JSON';
  const summaryLoop = animated
    ? artifactPlan.loop
      ? `Forward + reverse, ${artifactPlan.duration.toFixed(1)}s`
      : `One pass, ${artifactPlan.duration.toFixed(1)}s`
    : format === 'png'
      ? 'Still frame'
      : 'Not rendered';
  const summaryFit =
    format === 'json'
      ? 'No rasterization'
      : animated
        ? output
          ? output.fit === 'contain'
            ? 'Contain (may pad)'
            : 'Cover (may crop)'
          : scale === 1
            ? 'Canvas'
            : 'Half canvas'
        : 'Canvas frame';
  const receiptType = receipt
    ? receipt.format === 'png-seq'
      ? 'PNG sequence ZIP'
      : receipt.format === 'json'
        ? 'JSON'
        : receipt.format.toUpperCase()
    : '';
  const receiptSize = receipt
    ? receipt.size >= 1024 * 1024
      ? `${(receipt.size / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.ceil(receipt.size / 1024))} KB`
    : '';
  const close = () => {
    if (!exporting) setShowExport(false);
  };

  function applyPreset(id: string) {
    setSettings((current) => applyExportPreset(scene, current, id));
  }

  async function runExport() {
    const doctorSnapshot = doctorReceipt;
    setError(null);
    setReceiptDoctor(null);
    setSettings((current) => ({ ...current, receipt: null }));
    try {
      if (format === 'png') {
        const result = await exportPNG(scene, time);
        setSettings((current) => markExportSucceeded(current, result));
        setReceiptDoctor(doctorSnapshot);
        return;
      }
      if (format === 'json') {
        const result = exportJSON(scene);
        setSettings((current) => markExportSucceeded(current, result));
        setReceiptDoctor(doctorSnapshot);
        return;
      }
      setProgress(0);
      const opts = { scene, scale: output ? 1 : scale, fps, output, loop, onProgress: setProgress };
      const result = format === 'mp4'
        ? await exportMP4(opts)
        : format === 'webm'
          ? await exportWebM(opts)
          : await exportPNGSequence(opts);
      setSettings((current) => markExportSucceeded(current, result));
      setReceiptDoctor(doctorSnapshot);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setProgress(null);
    }
  }

  const hint =
    format === 'mp4'
      ? "H.264 MP4 with the scene's sound design muxed in as AAC. Frame-stepped for deterministic quality; needs a Chromium-based browser (Chrome or Edge)."
      : format === 'webm'
        ? `VP9 WebM, frame-stepped — the export takes about as long as the animation (${(scene.duration * (loop ? 2 : 1)).toFixed(1)}s).`
        : format === 'png-seq'
          ? "Every frame as a numbered PNG in a ZIP, plus a manifest.json. Preserves transparency when the scene background is 'transparent'."
          : format === 'png'
            ? `Saves the frame at the current playhead (${time.toFixed(2)}s) as a PNG.`
            : 'The full scene as Motif JSON — import it back any time, or hand it to Claude.';

  return (
    <Modal title="Export" onClose={close}>
      <div className="form-row">
        <label>Preset</label>
        {exportRecommendation && (
          <div className="export-recommendation" role="note">
            <strong>Recommended for {exportRecommendation.template.label}</strong>
            <span>{exportRecommendation.preset.label} - {exportRecommendation.intent.exportHint}</span>
          </div>
        )}
        <div className="export-preset-grid">
          {EXPORT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`export-preset-chip ${preset.id === presetId ? 'active' : ''}`}
              onClick={() => applyPreset(preset.id)}
              disabled={exporting}
              title={preset.detail}
            >
              <span>
                {preset.label}
                {exportRecommendation?.preset.id === preset.id && <em className="preset-recommended">Recommended</em>}
              </span>
              <small>
                {preset.output === 'native' ? `${scene.width}x${scene.height}` : `${preset.output.width}x${preset.output.height}`}
              </small>
            </button>
          ))}
        </div>
        <div className="form-hint">{selectedPreset?.detail ?? 'Custom export settings.'}</div>
      </div>
      <div className="export-summary" aria-label="Export summary">
        <div>
          <span>Format</span>
          <strong>{formatLabel}</strong>
        </div>
        <div>
          <span>Dimensions</span>
          <strong>{summarySize}</strong>
        </div>
        <div>
          <span>FPS</span>
          <strong>{summaryFps}</strong>
        </div>
        <div>
          <span>Loop</span>
          <strong>{summaryLoop}</strong>
        </div>
        <div>
          <span>Fit</span>
          <strong>{summaryFit}</strong>
        </div>
      </div>
      <div className={`export-doctor ${doctorReceipt.status}`} aria-label="Doctor export status">
        <strong>{doctorReceipt.label}</strong>
        <span>{doctorReceipt.message}</span>
      </div>
      <div className="form-row">
        <label>Format</label>
        <select
          value={format}
          onChange={(e) => {
            const nextFormat = e.target.value as ExportFormat;
            setSettings((current) => changeExportFormat(current, nextFormat));
          }}
          disabled={exporting}
        >
          {EXPORT_FORMATS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <div className="form-hint">{hint}</div>
      </div>
      {animated && (
        <>
          <div className="form-row">
            <label>Frame rate</label>
            <select
              value={fps}
              onChange={(e) => {
                setSettings((current) => changeExportFps(current, e.target.value === '60' ? 60 : 30));
              }}
              disabled={exporting}
            >
              <option value={30}>30 fps</option>
              <option value={60}>60 fps</option>
            </select>
          </div>
          <div className="form-row">
            <label>Resolution</label>
            {output ? (
              <div className="export-target">
                <strong>{targetWidth}x{targetHeight}</strong>
                <span>{output.fit === 'contain' ? 'safe fit, no crop' : 'cover crop'}</span>
                <button
                  type="button"
                  className="preset-clear"
                  onClick={() => {
                    setSettings(useCanvasExportSize);
                  }}
                  disabled={exporting}
                >
                  Use canvas size
                </button>
              </div>
            ) : (
            <select
              value={scale}
              onChange={(e) => {
                setSettings((current) => changeExportScale(current, parseFloat(e.target.value)));
              }}
              disabled={exporting}
            >
              <option value={1}>{scene.width}×{scene.height} (native)</option>
              <option value={0.5}>{Math.round(scene.width / 2)}×{Math.round(scene.height / 2)} (half)</option>
            </select>
            )}
          </div>
          <div className="form-row">
            <label>Loop</label>
            <label className="check-row">
              <input
                type="checkbox"
                checked={loop}
                onChange={(e) => {
                  setSettings((current) => changeExportLoop(current, e.target.checked));
                }}
                disabled={exporting}
              />
              <span>Forward + reverse loop</span>
            </label>
            <div className="form-hint">
              {loop
                ? `Plays forward, then backward (${artifactPlan.duration.toFixed(1)}s total). Repeating the file continues the mirror loop.`
                : 'One pass, first frame to last.'}
            </div>
          </div>
        </>
      )}
      {error && <div className="ai-error">{error}</div>}
      {receipt && !error && (
        <div className="export-receipt" role="status">
          <strong>Download requested</strong>
          <span>{receipt.filename}</span>
          <small>{formatDoctorReceiptLine(receiptDoctor ?? doctorReceipt)}</small>
          <small title={receipt.mimeType}>{receiptType} · {receiptSize}</small>
        </div>
      )}
      {progress !== null && (
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      )}
      <div className="inspector-actions" style={{ padding: '6px 0 8px' }}>
        <button className="btn primary" onClick={runExport} disabled={exporting}>
          {progress !== null ? `Exporting ${Math.round(progress * 100)}%` : 'Export'}
        </button>
      </div>
    </Modal>
  );
}
