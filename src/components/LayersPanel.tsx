import { BACKGROUND_ID, useStore } from '../state/store';

/** The layer list (used by the sidebar's Layers tab). Top of the list = front of the scene. */
export function LayerList() {
  const scene = useStore((s) => s.scene);
  const selectedId = useStore((s) => s.selectedId);
  const selectedIds = useStore((s) => s.selectedIds);
  const select = useStore((s) => s.select);
  const toggleSelect = useStore((s) => s.toggleSelect);
  const groupSelection = useStore((s) => s.groupSelection);
  const ungroupSelection = useStore((s) => s.ungroupSelection);
  const updateEntity = useStore((s) => s.updateEntity);

  const bgSwatch = scene.background === 'transparent' ? 'transparent' : scene.bgGradient
    ? `linear-gradient(135deg, ${scene.bgGradient.from}, ${scene.bgGradient.to})`
    : scene.background;

  const alignSelection = useStore((s) => s.alignSelection);
  const distributeSelection = useStore((s) => s.distributeSelection);

  const topSel = selectedIds.filter((id) => !id.includes(':') && scene.entities.some((e) => e.id === id));
  const groupables = topSel.filter((id) => scene.entities.find((x) => x.id === id)?.type !== 'group');
  const selectedGroup = selectedId && !selectedId.includes(':')
    ? scene.entities.find((e) => e.id === selectedId && e.type === 'group')
    : undefined;

  return (
    <div className="layer-list">
      {(groupables.length >= 2 || selectedGroup) && (
        <div className="layer-actions">
          {groupables.length >= 2 && (
            <button className="btn ghost" onClick={groupSelection} title="Group the selected layers (Ctrl+G)">
              ⊞ Group {groupables.length}
            </button>
          )}
          {selectedGroup && (
            <button className="btn ghost" onClick={ungroupSelection} title="Dissolve the group (Ctrl+Shift+G)">
              ⊟ Ungroup
            </button>
          )}
        </div>
      )}
      {topSel.length >= 2 && (
        <>
          <div className="layer-actions">
            <button className="btn ghost" onClick={() => alignSelection('x')} title="Align centers to the primary's x">
              ∥ x
            </button>
            <button className="btn ghost" onClick={() => alignSelection('y')} title="Align centers to the primary's y">
              ＝ y
            </button>
            {topSel.length >= 3 && (
              <>
                <button className="btn ghost" onClick={() => distributeSelection('x')} title="Space evenly across x">
                  ⋯ x
                </button>
                <button className="btn ghost" onClick={() => distributeSelection('y')} title="Space evenly down y">
                  ⋮ y
                </button>
              </>
            )}
          </div>
          <div className="layer-actions">
            <button className="btn ghost" onClick={() => alignSelection('left')} title="Align left edges to the primary's left edge">
              ⇤
            </button>
            <button className="btn ghost" onClick={() => alignSelection('right')} title="Align right edges to the primary's right edge">
              ⇥
            </button>
            <button className="btn ghost" onClick={() => alignSelection('top')} title="Align top edges to the primary's top edge">
              ⤒
            </button>
            <button className="btn ghost" onClick={() => alignSelection('bottom')} title="Align bottom edges to the primary's bottom edge">
              ⤓
            </button>
          </div>
        </>
      )}
      {scene.entities.length === 0 && (
        <div className="empty-hint">
          No elements yet.
          <br />
          Add elements from the Elements tab, or start from a template.
        </div>
      )}
      {[...scene.entities].reverse().map((e) => (
        <div key={e.id}>
          <div
            className={`layer-row ${selectedId === e.id || selectedIds.includes(e.id) ? 'selected' : ''}`}
            onClick={(ev) => (ev.shiftKey ? toggleSelect(e.id) : select(e.id === selectedId ? null : e.id))}
          >
            <span className="layer-type">{e.type}</span>
            <span className="layer-name">{e.name || e.id}</span>
            <button
              className={`layer-eye ${e.visible === false ? 'off' : ''}`}
              title="Toggle visibility"
              onClick={(ev) => {
                ev.stopPropagation();
                updateEntity(e.id, { visible: e.visible === false ? undefined : false });
              }}
            >
              {e.visible === false ? '◌' : '👁'}
            </button>
          </div>
          {e.type === 'group' &&
            (e.children ?? []).map((c) => {
              const path = `${e.id}:${c.id}`;
              return (
                <div
                  key={path}
                  className={`layer-row layer-child ${selectedId === path ? 'selected' : ''}`}
                  onClick={() => select(path === selectedId ? null : path)}
                >
                  <span className="layer-type">{c.type}</span>
                  <span className="layer-name">{c.name || c.id}</span>
                  <button
                    className={`layer-eye ${c.visible === false ? 'off' : ''}`}
                    title="Toggle visibility"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      updateEntity(path, { visible: c.visible === false ? undefined : false });
                    }}
                  >
                    {c.visible === false ? '◌' : '👁'}
                  </button>
                </div>
              );
            })}
        </div>
      ))}
      <div
        className={`layer-row layer-bg ${selectedId === BACKGROUND_ID ? 'selected' : ''}`}
        onClick={() => select(selectedId === BACKGROUND_ID ? null : BACKGROUND_ID)}
        title="Scene background — click to edit color, gradient, or transparency"
      >
        <span className="layer-bg-swatch" style={{ background: bgSwatch }} />
        <span className="layer-name">Background</span>
        <span className="layer-type">{scene.background === 'transparent' ? 'alpha' : scene.bgGradient ? 'gradient' : 'solid'}</span>
      </div>
    </div>
  );
}
