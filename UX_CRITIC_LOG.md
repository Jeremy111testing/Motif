# Motif UX critic log

Each cycle: take a hard look, ship/queue 5 fixes, 5 improvements, and at least 1 high-value feature.

## Cycle 1 — 2026-06-11

**Fixes (5):**
1. SHIPPED — NaN playhead when the transport scrubber collapses to zero width (guarded division + `setTime` refuses non-finite values).
2. SHIPPED — scale handles did nothing on entities whose entrance animates `scale` from 0 (transforms are now keyframe-aware: tracks scale/shift with the base).
3. SHIPPED — dragging entities with x/y keyframes was silently overridden by their own tracks (move now shifts the tracks too).
4. SHIPPED — editor center column could collapse at narrow widths (grid now `minmax(320px, 1fr)` with a shrinking inspector).
5. SHIPPED — inspector edits on animated properties died against the track override (auto-key: edits land as keyframes at the playhead).

**Improvements (5, queued):**
1. Transform handles for group children (today children edit via inspector only).
2. Alignment guides while dragging (canvas center / thirds / edge snapping with visual guide lines).
3. Multi-select (shift-click) with group/ungroup actions.
4. Stage zoom and pan (wheel zoom around the cursor; space-drag pan).
5. Code-split the template library out of the 500 kB main chunk (lazy category modules).

**High-value feature: SHIPPED — per-field keyframing.** Every numeric inspector field has a ◆ key button (accent-lit when the property has a track), `addKeyframe` accepts explicit values and group-child paths, and animated properties auto-key on edit. Combined with the timeline this makes deep multi-property animation a scrub-type-key loop.

**Also shipped this cycle:** Canva-style transform controls on canvas — rotated selection box, corner scale handles, rotate stem with 15° snapping (Shift for free rotation), cursor affordances, one undo step per gesture.

## Cycle 2 — 2026-06-12

Took queued improvements 2, 4, and 5 from cycle 1 and shipped them.

**Shipped:**
1. **Alignment guides while dragging** — moves snap to the scene center and to other layers' x/y (threshold scales with zoom: 7 screen px). Dashed accent guide lines draw on the snapped axes during the drag; Shift disables snapping. Verified: dragging the Blossom accent dot near center landed it at exactly (960, 540) with the guide drawn; Shift-drag landed at the raw (966, 545).
2. **Stage zoom + pan** — wheel zooms around the cursor (25%–800%, applied as a CSS transform so the render loop is untouched), hold **H** + drag (or middle-drag) pans, `0` or double-click on empty space resets, badge shows the current zoom. H instead of Space because Space is play/pause. Verified: two wheel ticks → 125% anchored at the cursor, pan moved exactly with the pointer, reset restored identity.
3. **Template library code-split** — `manualChunks` keeps `src/templates/categories/*` out of the main chunk. Main app chunk 514 kB → 369 kB (gzip 114 kB) + a separately-cached 147 kB template-library chunk; the 500 kB build warning is gone.

**Still queued (next cycles):**
1. Transform handles for group children (children still edit via inspector only).
2. Multi-select (shift-click) with group/ungroup actions.
3. Snap targets for group children and entity *edges* (today: centers of top-level layers only).
4. Zoom-aware guide labels (show the coordinate while snapped).
5. Pan with trackpad two-finger scroll when zoomed (wheel currently always zooms).

## Cycle 3 — 2026-06-12

**Shipped: on-canvas transforms for group children** (queued item 1). Clicking inside a group now selects the child under the pointer (`group:child` path ids — same addressing the store/inspector already used). The selection box, scale handles, and rotate stem compose the group's frame (translate → rotate → scale, matching the renderer), so they draw at the child's true on-screen position and size. Move drags map the pointer into group-local coordinates through the inverse frame; scale and rotate work in scene space (ratios and angle deltas are invariant under the group transform). All three patches stay keyframe-aware. Scene-axis snap guides are intentionally disabled for child moves — axis-aligned snapping doesn't survive a rotated/scaled frame.

Verified on the System Map template (Blueprint): clicking the INPUT label inside its module group selected `sm-mod-in:sm-in-label`; a +60/+30 scene drag landed the child at exactly local (60, 32); the corner handle at the composed box corner scaled it to exactly 2.0; the rotate knob snapped to exactly 90°; each gesture was one undo step.

**Fixes (2):**
1. Undo/redo no longer drops your selection — it survives whenever the selected entity (or the background) still exists in the restored scene. Verified: child stayed selected through undo.
2. `setPointerCapture`/`releasePointerCapture` are now guarded — a pen or touch pointer that lifts between events could throw mid-gesture and kill the drag handler.

**Still queued:** multi-select with group/ungroup; child/edge snap targets; guide labels; trackpad pan.

## Cycle 4 — 2026-06-12

**Shipped: multi-select with group/ungroup** (queued item 2 — the last big one from cycle 1).

- **Shift-click multi-select** on the canvas and in the Layers panel (`selectedIds` in the store; `selectedId` stays the primary = last clicked). Non-primary members get thin outline boxes on the stage; the primary keeps the full handles.
- **Multi-drag**: dragging any member moves the whole selection by the primary's (snapped) delta — keyframe tracks shift along, one undo step for the whole gesture.
- **Group (Ctrl+G or the ⊞ button in Layers)**: wraps the selected top-level layers into a new group pivoted at their centroid; children's positions *and their x/y keyframe tracks* are rebased into group space, so animations keep playing identically. One nesting level by design (the editor addresses children as `group:child`).
- **Ungroup (Ctrl+Shift+G or ⊟)**: dissolves a group, baking its base translate/rotate/scale into the children (positions, rotations, scales, and x/y tracks; exact when the group isn't rotated — under rotation, keyframes bake against the other axis's base). Ids de-duplicated on conflict.
- **Delete clears the whole selection** in one undo step; arrow-key nudge moves every selected layer (children included) as one undo step.

Verified live: two layers shift-clicked → multi-dragged (+75 applied to both exactly, one undo restored both, selection survived); Ctrl+G produced `group-1` at the exact centroid (545, 675) with children at original-minus-centroid; Ctrl+Shift+G returned them to exactly (885, 410) and (204, 940); Delete removed both, one undo brought both back; Group/Ungroup buttons appear contextually in the Layers tab. Build clean, no console errors.

**Known limitation:** ungrouping drops animations that lived on the group itself (children keep theirs).

**Still queued:** child/edge snap targets; guide labels while snapped; trackpad two-finger pan; child deletion from the Layers panel.

## Cycle 5 — 2026-06-12

Cleared the whole remaining polish queue in one pass.

**Shipped (4):**
1. **Group children can be deleted** — new `removeEntities` store action handles top-level ids and `group:child` paths in one undo step; deleting a group's last child dissolves the group. The Delete key now routes the entire multi-selection (children included) through it. Verified: deleting one child left the group intact, deleting both dissolved it, one undo restored everything each time.
2. **Snap targets now include group children** at their composed scene positions — dragging a layer near a child inside a group snaps to it. Verified: a drag released 9 px off a child's scene x landed at exactly its coordinate (520).
3. **Child drags snap too** when their group isn't rotated (scene targets convert exactly into the group's frame; rotated frames still skip snapping since axis-aligned guides don't survive them). Verified: dragging a label inside its group toward scene center landed at exactly local 440 = center − group origin.
4. **Plain wheel pans when zoomed in; ctrl/cmd+wheel (and trackpad pinch) always zooms** — the queued trackpad behavior. At 100% a plain wheel still zooms, so discovery is unchanged. Verified: ctrl+wheel → 125% anchored, plain wheel → pan moved exactly (−30, −40) with scale untouched, `0` reset.

Also: **snap guides now show coordinate labels** (`x 960` / `y 540` in mono next to the guide line) — drawn in the same verified guide pass; label rendering reviewed in code (the headless page can't screenshot).

**Queue is empty.** Next cycle starts a fresh critique pass: take a hard look, find 5 fixes, 5 improvements, and a high-value feature.

## Cycle 6 — 2026-06-12 (fresh critique pass)

Hard look #2: with direct manipulation and multi-select solid, the gaps were precision *placement* (no align tools) and missing editor-standard shortcuts.

**High-value feature: SHIPPED — align & distribute.** With 2+ layers selected, `∥ x` / `＝ y` line the selection up with the primary (last-clicked) layer; with 3+, `⋯ x` / `⋮ y` space them evenly between the outermost pair. All moves are track-aware (x/y keyframes shift with the base, choreography intact) and each action is one undo step. Buttons live in the Layers tab next to Group/Ungroup. Verified: three layers aligned to exactly the primary's x=885; distribute placed the middle layer at exactly the midpoint 675; two undos restored everything with the selection intact.

**Fixes (5, all shipped):**
1. **Ctrl+D duplicates the selection** — previously duplicate existed in code but had no shortcut, ignored children, and used a time-based id. Now: children duplicate *inside their group*, copies land at +40/+40 with deterministic `-copy` ids, the copies become the new selection, and a multi-selection duplicates as one undo step. Verified both top-level and child cases.
2. **Escape deselects.** Verified.
3. **`[` / `]` move the selected layer back / forward** in z-order. Verified index 7→8→6.
4. **Inspector header shows `N selected`** when a multi-selection is active (it silently showed only the primary's name before). Verified "3 selected".
5. **Duplicate ids are deterministic and collision-checked** (`-copy`, `-copy2`, …) instead of `Date.now()%1000` (which could collide and broke scene-JSON reproducibility).

**Queued for next cycles (improvements spotted in this pass):**
1. Double-click a text layer to edit its text inline on the canvas (Canva's core gesture; today text edits live in the inspector).
2. Right-click context menu (duplicate / delete / group / z-order in place).
3. Multi-edit common properties — with several layers selected, fill/opacity edits should apply to all.
4. Entity copy/paste across scenes (Ctrl+C/V currently owns keyframes only).
5. Edge alignment (left/right/top/bottom) — needs real per-type bounds, today only centers align.

## Cycle 7 — 2026-06-12

**Shipped: double-click inline text editing** (queue item 1). Double-clicking a `text` or `dottext` layer — top-level or inside a group — opens an input right at the layer's composed on-screen position, pre-filled and pre-selected, sized to the layer's font scale and tinted its fill color. Enter or clicking away commits (one undo step); Escape cancels; playback pauses while editing so the layer holds still. Double-click on empty canvas still resets the zoom/pan view.

Verified live: double-click on the System Map caption opened the editor showing "system map / rev 4" with playback paused; typing and Enter committed "system map v2"; undo restored the original; Escape after typing discarded the change; editor unmounts cleanly both ways. Build clean, no console errors.

## Cycle 8 — 2026-06-12 (dogfood backlog #1)

**Shipped: stagger presets across a selection** — the top accelerator from the 50-template dogfood (DOGFOOD_NOTES.md idea 3). With 2+ layers selected, the Animate section grows a **Stagger s** field (default 0.15) and every preset chip applies to *all* selected layers, each layer's gesture anchored `stagger` seconds after the previous, in click order. The whole cascade is one undo step, and playback previews from just before the first gesture.

Verified live: pop-in across 3 layers at stagger 0.2 from playhead 0.5 produced scale tracks starting at exactly 0.5 / 0.7 / 0.9 in click order; exactly one undo entry was added; a single undo removed all three gestures with the selection intact; the chip tooltip reads "Pop in across 2 layers, 0.15s apart in click order". Build clean, no console errors.

**Dogfood backlog remaining:** blank project + canvas presets; click-to-place elements; default ease + track ease; scene palette/swatches; bounding boxes → edge alignment; behaviors inspector; repeat recipes; save-as-template/packs; copy-paste style/entities.

## Cycle 9 — 2026-06-12 (dogfood backlog #2)

**Shipped: real blank-project entry with canvas presets** (dogfood idea 1) plus element-placement fixes (half of idea 2).

- **`newProject(w, h)`** — a true clean slate: empty scene, fresh undo history, **no stale projectId**. The old header "Blank canvas" button kept the open project's id, so saving your new blank canvas silently **overwrote the previously open project** — a real data-loss bug, now fixed (verified: open project → blank → save creates a brand-new project).
- **"Start fresh" shelf on Home** — Wide 1920×1080, Square 1080×1080, Vertical 1080×1920, Banner 2520×1080 cards with aspect previews; lands you in the Elements tab, paused at t=0.
- **Elements drop at the center of *your* canvas** (they were hardcoded to (960, 540) — wrong on every non-16:9 size); line endpoints and path points shift relative so they stay composed. Verified on a square canvas: everything lands at (540, 540), path points shifted exactly −420 on x.
- **Collision-proof element ids** (`circle-1`, `circle-2`, …) replace `Date.now()%100000` ids that could collide on fast clicks.
- **Stale-closure hardening** — `add()` read the scene captured at render time, so two adds in the same frame overwrote each other (surfaced by rapid clicking); it now reads live store state. Verified: four instant adds → four entities.

Verified end-to-end on a fresh server; build clean, no console errors.

## Cycle 10 — 2026-06-12 (dogfood backlog #3)

**Shipped: scene palette with recolor-everywhere** (dogfood idea 5).

- **Palette section** in the scene inspector (nothing selected): add/remove up to 10 swatches, or **"from scene"** builds the palette automatically from the colors already used, ordered by frequency (background first).
- **Swatch chips in every color field** — one click applies the brand color; the active chip is outlined.
- **Editing a swatch recolors the whole scene** — `replaceColor(from, to)` swaps the hex everywhere it appears (fills, strokes, glows, gradients, aurora palettes, even keyframe color values) in one undo step.
- The palette is part of the scene JSON, so it travels with saved projects and exports.

Verified live on System Map: "from scene" collected the five real scene colors in frequency order; replacing #F2F2F2 swapped all 7 occurrences (0 left), updated the palette entry, and one undo restored all 7; chips render in entity color fields and clicking one applied it (then undo restored). Build clean, no console errors.

## Cycle 11 — 2026-06-12 (dogfood backlog #4)

**Shipped: one-click repeat recipes** (dogfood idea 8). The repeater — the engine's most powerful systematic tool, previously a bare numeric form behind an "Add repeater" button — now leads with five tuned recipes as chips in the Repeat section: **Row** (copies marching right), **Column**, **Radial** (copies fanned about the anchor — shines on lines, petals, polygons), **Echo** (concentric scaled ripples — shines on rings and circles), and **Cascade** (fading depth stack). One click applies a complete config; the numeric fields stay below for tuning, and Remove still clears it.

Verified live: Echo on a fresh ring set exactly `{count 4, scaleStep 1.3, opacityStep 0.62, delay 0.18}` and the rendered scene's lit pixels jumped 160 → 1446 (ripples on screen); Radial swapped to `{count 8, rotate 45, delay 0.08}`; two undos removed the repeat entirely. Build clean, no console errors.

## Cycle 12 — 2026-06-12 (dogfood backlog #5)

**Shipped: copy/paste for styles AND whole layers** (dogfood idea 10).

- **Copy style / Paste style** (Ctrl+Alt+C / Ctrl+Alt+V, plus inspector buttons): captures a layer's paint (fill, stroke, gradient, glow, opacity, blend, dashes), typography, **and its animation** (tracks, behaviors, repeat), then applies it to every selected layer at once. Type-aware: typography only lands on text layers; corner radius only on panels.
- **Copy/paste whole layers** — Ctrl+C with layers selected copies them (timeline keyframes still win when keys are selected); Ctrl+V pastes whichever was copied last, as new layers offset +40/+40 with collision-proof ids, and selects the copies. Works across template/project switches within the session.

Verified live: a styled circle's fill #FF3366 + glow 30 + pop-in pasted onto a rect and a text simultaneously — both received paint and the entrance, the rect did *not* get fontSize, the text kept its own; Ctrl+C on two layers then Ctrl+V produced `rect-1-2` / `text-1-2` at exactly +40/+40 with the copies selected. Build clean, no console errors.

**Dogfood backlog remaining:** default ease + track ease (#4); bounding boxes → edge alignment (#6); behaviors inspector (#7); save-as-template/packs (#9); click-to-place residual (#2).

## Cycle 14 — 2026-06-12 (dogfood backlog #6 + repo safety)

**Shipped: real per-type bounding boxes** — the deepest structural gap, replacing the radius-style `sizeHint` heuristic everywhere selection geometry lives.

- New `src/engine/bounds.ts`: true content boxes for all 20 entity types — text measured via canvas metrics mirroring the renderer's font construction (family/weight/letterSpacing), lines and paths boxed by their absolute endpoints with the center offset from the anchor, grids by (count−1)·spacing, images by natural aspect, groups by the union of their children. 9 unit tests (75 total in the suite, all green).
- **Selection boxes hug content**: `layoutFor` now produces true w×h boxes (rotated, scale-aware, center-offset for lines/left-aligned text) for top-level layers *and* group children; handles, stems, the multi-select outlines, and the inline text editor anchor all inherit it.
- **Hit testing is rect-true with smallest-wins precedence**: the full width of a headline is clickable (previously only ~radius around its anchor), thin lines are clickable along their whole length, and among overlapping hits the smallest layer wins — dots beat the grid behind them, lines beat full-canvas backdrops, ties go to the topmost.
- **Fix found en route**: `unitsPerPxRef` could stay stale when the canvas mounted without layout, silently shrinking handle hit areas and snap thresholds — geometry helpers now compute units from the live canvas rect.

Verified live on System Map: clicking 180 units into the caption selects it and 600 units out falls through; the link line selects at its quarter-point over the grid; the bus node beats the grid; a 1.7× corner pull on the measured text box scales it to exactly 1.7; moves still land exactly. Build + lint + 75 tests green, no console errors.

**Also this cycle: the folder is now a git repository** (initial snapshot commit `2ee7245`) — three concurrent improvement processes were writing with no provenance or rollback; that risk is closed.

**Unlocked next:** edge snapping and edge alignment (bounds now exist), marquee selection.

## Cycle 15 — 2026-06-12

**Shipped: edge snapping + edge alignment** — the first features built on the new bounds, and the heart of "precise placement."

- **Dragging snaps edges, not just centers**: the dragged layer's left/center/right and top/center/bottom land on other layers' edges and centers, the canvas frame (0 / middle / full), picking the smallest correction among all candidate pairs. Rotated layers fall back to center snapping (axis-aligned edges don't survive rotation). Guides + coordinate labels draw as before.
- **Edge alignment**: ⇤ ⇥ ⤒ ⤓ buttons in the Layers panel align the selection's left/right/top/bottom *bounds edges* to the primary's — sized layers line up flush, not just by centers. Keyframe tracks shift along, one undo step.

Verified live: a 200-wide rect released 4 units shy of a 300-wide rect's right edge landed with edges EXACTLY flush (left edge at 750); dragged toward the canvas edge it parked its left edge at exactly 0; align-left made unequal-width rects' left edges equal and align-bottom their bottoms, anchored on the primary. Tests (75) + lint + build green, no console errors. Committed as `9e4813b`.

## Cycle 16 — 2026-06-12

**Shipped: marquee selection** — the last missing selection gesture. Dragging on empty canvas rubber-bands a dashed accent rectangle that **live-selects** every top-level layer whose (rotation-aware) bounds intersect it; Shift extends the existing selection; a near-zero drag stays what it always was — a deselect click. Selected layers light up with their outline boxes as the marquee sweeps them.

Verified live: a sweep over two of three layers selected exactly those two (mid-drag and after release), a shift-marquee over the third extended to all three, and an empty click cleared. Tests + build green, no console errors. Committed.

With bounds, edge snap/align, and marquee landed, the precision foundation is complete. **Remaining queue:** behaviors inspector (#7), default ease + track ease (#4), save-as-template/packs (#9), shortcut overlay / context menu (discoverability).

## Cycle 17 — 2026-06-12 (dogfood backlog #7)

**Shipped: the behaviors inspector** — a Motion section in the entity panel that exposes continuous motion (drift, orbit, pulse, spin, wobble) as an editable list. Add via a select with tuned defaults, edit every parameter per kind (amplitudes, radius, speed, **phase** — the out-of-sync-breathing control the Thinking Dots dogfood build couldn't reach — and pulse's scale/opacity target), stack several, remove per row. Previously these parameters existed only hardcoded inside preset chips.

Verified live: added pulse (exact defaults landed), edited Amount 0.06 → 0.2, stacked spin alongside, removed pulse leaving spin. Tests + lint + build green, no console errors. Committed.

Note: the parallel sprint session shipped an `engine/tracks` module with default-ease utilities while this cycle ran — backlog #4 may be partially theirs now; next cycle should check before building.

## Cycle 18 — 2026-06-12 (dogfood backlog #8 — the last one)

First, a coordination check: backlog #4 (default ease + whole-track ease) **was fully shipped by the parallel sprint** (`engine/tracks` with `DEFAULT_EASE`/`applyEaseToTrack`/`easeLabel`, wired through the inspector, store, AI prompts, and a scene sanitizer, with tests). Skipped — no duplicate work.

**Shipped: save any project as a template** (dogfood idea 9). The sidebar Templates tab now has **"✦ Save current as template"** — one click promotes the working scene into a local **"Your templates"** category (deep snapshot, de-duplicated slug ids, shaped exactly like built-ins so open and ⛓ Chain work unchanged). User cards get a hover ✕ to remove. 5 unit tests with a node-env localStorage stub; suite is now **80/80**.

Verified live: saved a renamed System Map → stored as `user-my-custom-map` under "Your templates" with all 9 entities; the category appears in the filter; opening the card loads the full scene back as a template (fresh projectId); module delete clears it. Tests + lint + build green, no console errors. Committed.

**The 10-idea dogfood backlog is now fully landed** — 8 shipped by this loop (stagger, blank canvas, palette, repeat recipes, copy/paste style+entities, behaviors inspector, bounds→edge snap/align, save-as-template), placement fixes folded into cycle 9, and #4 shipped by the parallel sprint. Remaining queue is discoverability: shortcut overlay, right-click context menu.

## Cycle 19 — 2026-06-12

**Shipped: the keyboard shortcut overlay.** Press **?** in the editor for a two-column cheat sheet of all 21 bindings across six groups (Playback, Select, Edit, Arrange, Clipboard, Canvas — including the mouse gestures: marquee, edge snap, wheel zoom/pan, double-click text). Closes on ?, Escape, backdrop, or ✕. The editor finally teaches its own power.

**Fix found en route:** the keydown handler's modal-focus check (`target.closest`) threw for non-element event targets, killing *every* keyboard shortcut once such an event fired — now guarded.

Verified live: ? opens (6 groups, 21 rows), ? toggles closed, Escape closes. Tests + lint + build green, no console errors. Committed.

**Next queue:** right-click context menu; then a fresh hard-look critique pass (the standing /goal cadence) — the original queue is empty.
