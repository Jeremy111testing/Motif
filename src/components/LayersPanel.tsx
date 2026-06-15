import { useMemo, useState } from 'react';
import { BACKGROUND_ID, useStore } from '../state/store';
import { activeDeckSlideAt, resolveActorLanes, type ActorLane, type ActorLaneClip } from '../deck';

function formatLaneTime(value: number): string {
  return `${value.toFixed(1)}s`;
}

function formatClipRange(clip: ActorLaneClip): string {
  return `${formatLaneTime(clip.start)}-${formatLaneTime(clip.end)}`;
}

/** The layer list (used by the sidebar's Layers tab). Top of the list = front of the scene. */
export function LayerList() {
  const scene = useStore((s) => s.scene);
  const selectedId = useStore((s) => s.selectedId);
  const selectedIds = useStore((s) => s.selectedIds);
  const time = useStore((s) => s.time);
  const select = useStore((s) => s.select);
  const toggleSelect = useStore((s) => s.toggleSelect);
  const groupSelection = useStore((s) => s.groupSelection);
  const ungroupSelection = useStore((s) => s.ungroupSelection);
  const updateEntity = useStore((s) => s.updateEntity);
  const carrySelectionToNextSlide = useStore((s) => s.carrySelectionToNextSlide);
  const carrySelectionToRemainingSlides = useStore((s) => s.carrySelectionToRemainingSlides);
  const linkSelectionAsActor = useStore((s) => s.linkSelectionAsActor);
  const unlinkSelectionFromActor = useStore((s) => s.unlinkSelectionFromActor);
  const selectMany = useStore((s) => s.selectMany);
  const setTime = useStore((s) => s.setTime);
  const setPlaying = useStore((s) => s.setPlaying);
  const [actorReceipt, setActorReceipt] = useState<string | null>(null);

  const bgSwatch = scene.background === 'transparent' ? 'transparent' : scene.bgGradient
    ? `linear-gradient(135deg, ${scene.bgGradient.from}, ${scene.bgGradient.to})`
    : scene.background;

  const alignSelection = useStore((s) => s.alignSelection);
  const distributeSelection = useStore((s) => s.distributeSelection);

  const selection = selectedIds.length ? selectedIds : selectedId ? [selectedId] : [];
  const topSel = selection.filter((id) => !id.includes(':') && scene.entities.some((e) => e.id === id));
  const groupables = topSel.filter((id) => scene.entities.find((x) => x.id === id)?.type !== 'group');
  const selectedGroup = selectedId && !selectedId.includes(':')
    ? scene.entities.find((e) => e.id === selectedId && e.type === 'group')
    : undefined;
  const deckSlides = scene.deck?.kind === 'pitch' ? scene.deck.slides : [];
  const activeSlide = activeDeckSlideAt(scene, time);
  const activeSlideIndex = activeSlide ? deckSlides.findIndex((slide) => slide.id === activeSlide.id) : -1;
  const nextSlide = activeSlideIndex >= 0 ? deckSlides[activeSlideIndex + 1] : undefined;
  const remainingSlides = activeSlideIndex >= 0 ? deckSlides.slice(activeSlideIndex + 1) : [];
  const canOfferCarry = scene.deck?.kind === 'pitch' && topSel.length > 0;
  const actorLanes = useMemo(() => resolveActorLanes(scene), [scene]);
  const selectedDeckClipIds = topSel.filter((id) => {
    const entity = scene.entities.find((item) => item.id === id);
    return Boolean(entity?.deckSlideId);
  });
  const selectedDeckSlideCount = new Set(
    selectedDeckClipIds
      .map((id) => scene.entities.find((entity) => entity.id === id)?.deckSlideId)
      .filter(Boolean)
  ).size;
  const canOfferLaneLink = scene.deck?.kind === 'pitch' && selectedDeckClipIds.length >= 2;
  const canAttemptLaneLink = canOfferLaneLink && selectedDeckSlideCount === selectedDeckClipIds.length;
  const selectedActorIds = topSel
    .map((id) => scene.entities.find((entity) => entity.id === id)?.actorId?.trim() ?? '')
    .filter(Boolean);
  const selectedActorSet = [...new Set(selectedActorIds)];
  const linkedActorId = selectedActorSet.length === 1 ? selectedActorSet[0] : '';
  const linkedClipCount = linkedActorId
    ? scene.entities.filter((entity) => typeof entity.actorId === 'string' && entity.actorId.trim() === linkedActorId).length
    : selectedActorIds.length;

  function unlinkSelectedActors() {
    if (!unlinkSelectionFromActor(topSel)) return;
    const suffix = linkedActorId ? ` from ${linkedActorId}` : '';
    setActorReceipt(`Unlinked selected clip${topSel.length === 1 ? '' : 's'}${suffix}. Undo with Ctrl+Z.`);
  }

  function linkSelectedLane() {
    if (!canAttemptLaneLink) {
      setActorReceipt('Select top-level clips on different deck slides to link an actor lane.');
      return;
    }
    if (!linkSelectionAsActor(selectedDeckClipIds)) {
      setActorReceipt('Selected clips could not be linked safely.');
      return;
    }
    setActorReceipt(`Linked ${selectedDeckClipIds.length} clips as one actor lane. Undo with Ctrl+Z.`);
  }

  function jumpToActorClip(clip: ActorLaneClip) {
    selectMany([clip.id]);
    setTime(clip.start);
    setPlaying(false);
  }

  function selectActorLane(lane: ActorLane) {
    const ids = lane.clips.map((clip) => clip.id);
    selectMany(ids);
    setTime(lane.clips[0]?.start ?? time);
    setPlaying(false);
  }

  function unlinkActorLane(lane: ActorLane) {
    const ids = lane.clips.map((clip) => clip.id);
    if (!unlinkSelectionFromActor(ids)) {
      setActorReceipt(`${lane.label} could not be unlinked.`);
      return;
    }
    setActorReceipt(`Unlinked ${lane.label} actor lane. Undo with Ctrl+Z.`);
  }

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
      {canOfferCarry && (
        <div className="layer-actions">
          <button
            className="btn ghost"
            disabled={!nextSlide}
            onClick={() => carrySelectionToNextSlide(topSel)}
            title={nextSlide ? 'Clone selected layers into the next slide as the same actor' : 'No next slide'}
          >
            {nextSlide ? (topSel.length === 1 ? 'Carry + link next' : `Carry + link ${topSel.length} next`) : 'No next slide'}
          </button>
          {remainingSlides.length > 1 && (
            <button
              className="btn ghost"
              onClick={() => carrySelectionToRemainingSlides(topSel)}
              title={`Clone selected layers into all ${remainingSlides.length} following slides as the same actor`}
            >
              Carry + link {remainingSlides.length} slides
            </button>
          )}
        </div>
      )}
      {(actorLanes.length > 0 || canOfferLaneLink) && (
        <div className="actor-lanes" aria-label="Actor lanes">
          <div className="actor-lanes-head">
            <span>Actor lanes</span>
            <small>{actorLanes.length ? `${actorLanes.length} active` : 'No linked lanes'}</small>
          </div>
          {canOfferLaneLink && (
            <button
              className="btn ghost actor-link-selected"
              type="button"
              onClick={linkSelectedLane}
              disabled={!canAttemptLaneLink}
              title={canAttemptLaneLink ? 'Link selected top-level clips into one actor lane' : 'Select clips on different deck slides'}
            >
              Link selected lane
            </button>
          )}
          {actorLanes.map((lane) => (
            <div className="actor-lane" key={lane.actorId}>
              <div className="actor-lane-head">
                <button
                  className="actor-lane-main"
                  type="button"
                  onClick={() => selectActorLane(lane)}
                  aria-label={`Select actor lane ${lane.actorId}`}
                >
                  <strong>{lane.label}</strong>
                  <span>
                    {lane.clips.length} clip{lane.clips.length === 1 ? '' : 's'} / {formatLaneTime(lane.start)}-{formatLaneTime(lane.end)}
                  </span>
                </button>
                <button
                  className="actor-lane-action"
                  type="button"
                  onClick={() => unlinkActorLane(lane)}
                  aria-label={`Unlink actor lane ${lane.actorId}`}
                  title="Clear actor identity from every clip in this lane"
                >
                  Unlink
                </button>
              </div>
              <div className="actor-lane-clips">
                {lane.clips.map((clip) => (
                  <button
                    className="actor-lane-clip"
                    type="button"
                    key={clip.id}
                    onClick={() => jumpToActorClip(clip)}
                    aria-label={`Jump to ${clip.name} in ${clip.slideLabel}`}
                    title={`Select ${clip.name} at ${formatClipRange(clip)}`}
                  >
                    <span>{clip.slideLabel}</span>
                    <strong>{clip.name}</strong>
                    <em>{formatClipRange(clip)}</em>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {selectedActorIds.length > 0 && (
        <div className="layer-actor-panel" role="status">
          <span>
            {linkedActorId ? `Linked actor - ${linkedClipCount} clip${linkedClipCount === 1 ? '' : 's'}` : `Linked actors - ${linkedClipCount} selected`}
          </span>
          <button className="btn ghost" type="button" onClick={unlinkSelectedActors}>
            Unlink selected
          </button>
        </div>
      )}
      {actorReceipt && <div className="layer-actor-receipt" role="status">{actorReceipt}</div>}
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
