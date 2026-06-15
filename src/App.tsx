import { useEffect, useRef, useState } from 'react';
import { BACKGROUND_ID, findEntityByPath, useStore } from './state/store';
import { Home } from './components/Home';
import { Sidebar } from './components/Sidebar';
import { Stage } from './components/Stage';
import { Transport } from './components/Transport';
import { Timeline } from './components/Timeline';
import { Inspector } from './components/Inspector';
import { SettingsModal, ExportModal } from './components/Modals';
import { CommandPalette } from './components/CommandPalette';
import { ShortcutsOverlay } from './components/ShortcutsOverlay';
import { importJSONWithReceipt } from './export';
import { formatIntakeDoctorLine } from './export/importReceipt';
import { entranceEndTime } from './engine/autosound';

function SaveButton() {
  const projectId = useStore((s) => s.projectId);
  const save = useStore((s) => s.saveCurrentProject);
  const [justSaved, setJustSaved] = useState(false);
  const savedTimer = useRef<number | null>(null);
  const onSave = () => {
    save();
    setJustSaved(true);
    if (savedTimer.current) window.clearTimeout(savedTimer.current);
    savedTimer.current = window.setTimeout(() => setJustSaved(false), 1600);
  };
  useEffect(() => () => {
    if (savedTimer.current) window.clearTimeout(savedTimer.current);
  }, []);
  return (
    <button className="btn ghost" onClick={onSave} title="Save project (Ctrl+S)">
      {justSaved ? 'Saved ✓' : projectId ? 'Save' : 'Save project'}
    </button>
  );
}

export default function App() {
  const view = useStore((s) => s.view);
  const scene = useStore((s) => s.scene);
  const setScene = useStore((s) => s.setScene);
  const setView = useStore((s) => s.setView);
  const openImportedScene = useStore((s) => s.openImportedScene);
  const intakeReceipt = useStore((s) => s.intakeReceipt);
  const showSettings = useStore((s) => s.showSettings);
  const showExport = useStore((s) => s.showExport);
  const showSafeAreaOverlay = useStore((s) => s.showSafeAreaOverlay);
  const setShowSettings = useStore((s) => s.setShowSettings);
  const setShowExport = useStore((s) => s.setShowExport);
  const setShowSafeAreaOverlay = useStore((s) => s.setShowSafeAreaOverlay);
  const setSideTab = useStore((s) => s.setSideTab);
  const past = useStore((s) => s.past);
  const future = useStore((s) => s.future);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing =
        target.isContentEditable || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT';
      const modalFocus = Boolean(typeof target?.closest === 'function' && target.closest('.modal, .command-palette'));
      const st = useStore.getState();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !typing && !modalFocus) {
        e.preventDefault();
        setShowCommandPalette(true);
        return;
      }
      if (st.view !== 'editor') return;
      if (e.key === '?' && !typing && !modalFocus) {
        e.preventDefault();
        setShowShortcuts((v) => !v);
      } else if (e.key === ' ' && !typing) {
        e.preventDefault();
        st.setPlaying(!st.playing);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) {
        e.preventDefault();
        if (e.shiftKey) st.redo();
        else st.undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !typing) {
        e.preventDefault();
        st.redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        st.saveCurrentProject();
      } else if ((e.ctrlKey || e.metaKey) && e.altKey && e.key.toLowerCase() === 'c' && !typing && st.selectedId) {
        e.preventDefault();
        st.copyStyle();
      } else if ((e.ctrlKey || e.metaKey) && e.altKey && e.key.toLowerCase() === 'v' && !typing) {
        e.preventDefault();
        st.pasteStyle();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && !typing && (st.selectedKfs.length || st.selectedId)) {
        e.preventDefault();
        // timeline keys win; otherwise copy the selected layers
        if (st.selectedKfs.length) st.copyKeyframes();
        else st.copyEntities();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && !typing) {
        st.pasteClipboard(); // routes to keyframes or layers, whichever was copied last
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'g' && !typing) {
        e.preventDefault();
        if (e.shiftKey) st.ungroupSelection();
        else st.groupSelection();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && !typing && st.selectedId) {
        e.preventDefault();
        st.duplicateSelection();
      } else if (e.key === 'Escape' && !typing && (st.selectedId || st.selectedIds.length)) {
        st.select(null);
      } else if ((e.key === '[' || e.key === ']') && !typing && st.selectedId && !st.selectedId.includes(':') && st.selectedId !== BACKGROUND_ID) {
        e.preventDefault();
        st.moveEntity(st.selectedId, e.key === ']' ? 1 : -1);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && !typing && (st.selectedKfs.length || st.selectedCue || st.selectedId)) {
        e.preventDefault();
        // timeline selections take priority over the selected entity
        if (st.selectedKfs.length) {
          st.deleteKeyframes(st.selectedKfs);
        } else if (st.selectedCue) {
          st.deleteSoundCue(st.selectedCue.entityId, st.selectedCue.index);
        } else if (st.selectedId && st.selectedId !== BACKGROUND_ID) {
          // delete the whole multi-selection (children included) in one undo step
          st.removeEntities(st.selectedIds.length ? st.selectedIds : [st.selectedId]);
        }
      } else if (!typing && st.selectedKfs.length && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        // nudge the selected keys in time; the entity stays put
        e.preventDefault();
        const dt = (e.shiftKey ? 0.25 : 0.05) * (e.key === 'ArrowLeft' ? -1 : 1);
        st.nudgeKeyframes(dt);
      } else if (!typing && st.selectedCue && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        const dt = (e.shiftKey ? 0.25 : 0.05) * (e.key === 'ArrowLeft' ? -1 : 1);
        const cue = st.selectedCue;
        const ent = st.scene.entities.find((en) => en.id === cue.entityId);
        const c = ent?.sounds?.[cue.index];
        if (c) {
          const cur = c.t ?? (ent ? entranceEndTime(ent) : 0);
          const t = Math.max(0, Math.min(st.scene.duration, cur + dt));
          st.updateSoundCue(cue.entityId, cue.index, { t: Math.round(t * 1000) / 1000 });
        }
      } else if (!typing && st.selectedId && e.key.startsWith('Arrow')) {
        e.preventDefault();
        const step = e.shiftKey ? 25 : 5;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        // nudge the whole selection (children included) as one undo step
        const ids = (st.selectedIds.length ? st.selectedIds : [st.selectedId]).filter((id) => id !== BACKGROUND_ID);
        let moved = false;
        for (const id of ids) {
          const ent = findEntityByPath(st.scene, id);
          if (ent) {
            st.updateEntity(id, { x: ent.x + dx, y: ent.y + dy }, false);
            moved = true;
          }
        }
        if (moved) st.commit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (view === 'home') {
    return (
      <>
        <Home />
        {showSettings && <SettingsModal />}
        {showCommandPalette && <CommandPalette onClose={() => setShowCommandPalette(false)} />}
      </>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <button className="btn ghost" onClick={() => setView('home')} title="Back to templates">
          ← Templates
        </button>
        <div className="brand compact">
          <span className="brand-mark" />
        </div>
        <input
          className="scene-name-input"
          value={scene.name}
          onChange={(e) => setScene({ ...scene, name: e.target.value }, false)}
          spellCheck={false}
        />
        <button
          className="btn ghost"
          onClick={async () => {
            setImportError(null);
            try {
              const result = await importJSONWithReceipt();
              if (result) {
                openImportedScene(result.scene, result.receipt);
              }
            } catch (error) {
              setImportError(error instanceof Error ? error.message : String(error));
            }
          }}
        >
          Open
        </button>
        {importError && <div className="header-alert" role="alert">{importError}</div>}
        {!importError && intakeReceipt?.source === 'open' && (
          <div className={`header-alert intake ${intakeReceipt.doctor.status}`} role="status">
            <span title={intakeReceipt.message}>
              {intakeReceipt.label} · {formatIntakeDoctorLine(intakeReceipt)}
            </span>
            <button type="button" onClick={() => setSideTab('doctor')}>
              Review in Doctor
            </button>
          </div>
        )}
        <SaveButton />
        <button className="btn ghost command-button" onClick={() => setShowCommandPalette(true)} title="Command palette (Ctrl/Cmd+K)">
          Command
        </button>
        <button
          className={`btn ghost safe-area-button${showSafeAreaOverlay ? ' on' : ''}`}
          onClick={() => setShowSafeAreaOverlay(!showSafeAreaOverlay)}
          aria-pressed={showSafeAreaOverlay}
          aria-label={showSafeAreaOverlay ? 'Hide safe area overlay' : 'Show safe area overlay'}
          title="Toggle safe area overlay"
          data-testid="safe-area-toggle"
        >
          Safe area
        </button>
        <div className="header-spacer" />
        <button className="btn ghost icon" title="Undo (Ctrl+Z)" onClick={() => useStore.getState().undo()} disabled={!past.length}>
          ↩
        </button>
        <button className="btn ghost icon" title="Redo (Ctrl+Shift+Z)" onClick={() => useStore.getState().redo()} disabled={!future.length}>
          ↪
        </button>
        <button className="btn ghost" onClick={() => setShowSettings(true)}>
          Settings
        </button>
        <button className="btn primary" onClick={() => setShowExport(true)}>
          Export
        </button>
      </header>

      <div className="main editor-main">
        <Sidebar />
        <div className="stage-wrap">
          <Stage />
          <Transport />
          <Timeline />
        </div>
        <Inspector />
      </div>

      {showSettings && <SettingsModal />}
      {showExport && <ExportModal />}
      {showCommandPalette && <CommandPalette onClose={() => setShowCommandPalette(false)} />}
      {showShortcuts && <ShortcutsOverlay onClose={() => setShowShortcuts(false)} />}
    </div>
  );
}
