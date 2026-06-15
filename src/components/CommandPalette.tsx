import { useEffect, useMemo, useRef, useState } from 'react';
import { COMMANDS, filterCommands, type CommandId, type CommandSpec } from '../commands';
import { useStore } from '../state/store';
import { PITCH_DECK_START_TEMPLATE_ID } from '../deck';
import { resetPitchDeckGuideFlags, showPitchDeckGuide } from '../onboarding/pitchDeckGuide';
import { TEMPLATES } from '../templates';
import { createElementEntity, findElementSpec } from './addElement';

interface CommandPaletteProps {
  onClose: () => void;
}

function commandWithState(
  command: CommandSpec,
  playing: boolean,
  canUndo: boolean,
  canRedo: boolean,
  showSafeAreaOverlay: boolean
): CommandSpec {
  if (command.id === 'play-pause') {
    return {
      ...command,
      title: playing ? 'Pause Playback' : 'Play Animation',
    };
  }

  if (command.id === 'undo') {
    return { ...command, disabled: !canUndo };
  }

  if (command.id === 'redo') {
    return { ...command, disabled: !canRedo };
  }

  if (command.id === 'toggle-safe-area') {
    return {
      ...command,
      title: showSafeAreaOverlay ? 'Hide Safe Area' : 'Show Safe Area',
    };
  }

  return command;
}

function addPaletteElement(type: 'text' | 'image') {
  const spec = findElementSpec(type);
  if (!spec) return;
  const state = useStore.getState();
  const entity = createElementEntity(spec, state.scene, undefined, state.time);
  state.setScene({ ...state.scene, entities: [...state.scene.entities, entity] });
  state.select(entity.id);
}

function runCommand(id: CommandId) {
  const state = useStore.getState();

  switch (id) {
    case 'go-home':
      state.setView('home');
      break;
    case 'new-wide':
      state.newProject(1920, 1080);
      break;
    case 'new-square':
      state.newProject(1080, 1080);
      break;
    case 'new-vertical':
      state.newProject(1080, 1920);
      break;
    case 'new-banner':
      state.newProject(1600, 900);
      break;
    case 'add-text':
      state.setView('editor');
      addPaletteElement('text');
      state.setSideTab('layers');
      break;
    case 'add-logo-image':
      state.setView('editor');
      addPaletteElement('image');
      state.setSideTab('layers');
      break;
    case 'open-templates':
      state.setView('editor');
      state.setSideTab('templates');
      break;
    case 'open-slides':
      state.setView('editor');
      state.setSideTab('slides');
      break;
    case 'show-pitch-guide': {
      const hasPitchDeck = state.scene.deck?.kind === 'pitch';
      if (!hasPitchDeck) {
        const opener = TEMPLATES.find((template) => template.id === PITCH_DECK_START_TEMPLATE_ID);
        if (opener) {
          state.startDeck(opener);
          resetPitchDeckGuideFlags();
        } else {
          state.setView('editor');
        }
      } else {
        state.setView('editor');
      }
      state.setSideTab('slides');
      showPitchDeckGuide();
      break;
    }
    case 'open-elements':
      state.setView('editor');
      state.setSideTab('elements');
      break;
    case 'open-logo':
      state.setView('editor');
      state.setSideTab('logo');
      break;
    case 'open-layers':
      state.setView('editor');
      state.setSideTab('layers');
      break;
    case 'open-doctor':
      state.setView('editor');
      state.setSideTab('doctor');
      break;
    case 'toggle-safe-area':
      state.setView('editor');
      state.setShowSafeAreaOverlay(!state.showSafeAreaOverlay);
      break;
    case 'open-assist':
      state.setView('editor');
      state.setSideTab('assist');
      break;
    case 'open-settings':
      state.setShowSettings(true);
      break;
    case 'open-export':
      state.setView('editor');
      state.setShowExport(true);
      break;
    case 'save-project':
      state.saveCurrentProject();
      break;
    case 'play-pause':
      state.setView('editor');
      state.setPlaying(!state.playing);
      break;
    case 'undo':
      if (state.past.length) state.undo();
      break;
    case 'redo':
      if (state.future.length) state.redo();
      break;
  }
}

export function CommandPalette({ onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const playing = useStore((s) => s.playing);
  const pastCount = useStore((s) => s.past.length);
  const futureCount = useStore((s) => s.future.length);
  const showSafeAreaOverlay = useStore((s) => s.showSafeAreaOverlay);

  const commands = useMemo(() => {
    return COMMANDS.map((command) => commandWithState(command, playing, pastCount > 0, futureCount > 0, showSafeAreaOverlay));
  }, [playing, pastCount, futureCount, showSafeAreaOverlay]);
  const visibleCommands = useMemo(() => filterCommands(commands, query), [commands, query]);
  const activeIndex = Math.min(active, Math.max(visibleCommands.length - 1, 0));

  useEffect(() => {
    window.requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const runActive = () => {
    const command = visibleCommands[activeIndex];
    if (!command || command.disabled) return;
    runCommand(command.id);
    onClose();
  };

  return (
    <div
      className="command-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="command-palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <input
          ref={inputRef}
          className="command-input"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              onClose();
            } else if (event.key === 'ArrowDown') {
              event.preventDefault();
              setActive((index) => Math.min(index + 1, Math.max(visibleCommands.length - 1, 0)));
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              setActive((index) => Math.max(index - 1, 0));
            } else if (event.key === 'Enter') {
              event.preventDefault();
              runActive();
            }
          }}
          placeholder="Search commands"
          spellCheck={false}
          aria-activedescendant={visibleCommands[activeIndex] ? `command-${visibleCommands[activeIndex].id}` : undefined}
        />
        <div className="command-list" role="listbox" aria-label="Commands">
          {visibleCommands.map((command, index) => (
            <button
              id={`command-${command.id}`}
              key={command.id}
              className={`command-row ${index === activeIndex ? 'active' : ''}`}
              onMouseEnter={() => setActive(index)}
              onClick={() => {
                if (command.disabled) return;
                runCommand(command.id);
                onClose();
              }}
              disabled={command.disabled}
              role="option"
              aria-selected={index === activeIndex}
            >
              <span className="command-copy">
                <strong>{command.title}</strong>
                <span>{command.detail}</span>
              </span>
              <span className="command-meta">
                <span>{command.group}</span>
                {command.shortcut && <kbd>{command.shortcut}</kbd>}
              </span>
            </button>
          ))}
          {visibleCommands.length === 0 && <div className="command-empty">No commands found</div>}
        </div>
      </div>
    </div>
  );
}
