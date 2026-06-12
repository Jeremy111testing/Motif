import { useEffect } from 'react';

const GROUPS: { title: string; rows: [string, string][] }[] = [
  {
    title: 'Playback',
    rows: [
      ['Space', 'Play / pause'],
      ['Ctrl+S', 'Save project'],
    ],
  },
  {
    title: 'Select',
    rows: [
      ['Click', 'Select layer (smallest under pointer wins)'],
      ['Shift+Click', 'Add / remove from selection'],
      ['Drag empty canvas', 'Marquee select (Shift extends)'],
      ['Esc', 'Deselect'],
    ],
  },
  {
    title: 'Edit',
    rows: [
      ['Ctrl+Z / Ctrl+Y', 'Undo / redo'],
      ['Ctrl+D', 'Duplicate selection'],
      ['Delete', 'Remove selection'],
      ['Arrows', 'Nudge selection (Shift = ×5)'],
    ],
  },
  {
    title: 'Arrange',
    rows: [
      ['Ctrl+G', 'Group selection'],
      ['Ctrl+Shift+G', 'Ungroup'],
      ['[ / ]', 'Send back / bring forward'],
      ['Shift while dragging', 'Disable snapping'],
    ],
  },
  {
    title: 'Clipboard',
    rows: [
      ['Ctrl+C / Ctrl+V', 'Copy / paste layers (or timeline keys)'],
      ['Ctrl+Alt+C / Ctrl+Alt+V', 'Copy / paste style + motion'],
    ],
  },
  {
    title: 'Canvas',
    rows: [
      ['Wheel', 'Zoom at 100% · pan when zoomed'],
      ['Ctrl+Wheel', 'Zoom (always)'],
      ['H+Drag / Middle-drag', 'Pan'],
      ['0 / Double-click empty', 'Reset view'],
      ['Double-click text', 'Edit text in place'],
    ],
  },
];

/** The cheat sheet behind `?` — the editor has ~20 shortcuts nothing else teaches. */
export function ShortcutsOverlay({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-overlay" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal shortcuts-modal">
        <div className="modal-head">
          Keyboard &amp; mouse
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-body shortcuts-body">
          {GROUPS.map((g) => (
            <div className="shortcut-group" key={g.title}>
              <div className="shortcut-group-title">{g.title}</div>
              {g.rows.map(([keys, what]) => (
                <div className="shortcut-row" key={keys}>
                  <span className="shortcut-keys">{keys}</span>
                  <span className="shortcut-what">{what}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
