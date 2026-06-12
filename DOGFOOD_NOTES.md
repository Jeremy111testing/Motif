# Dogfood report — 50 templates built with user tools only

**Date:** 2026-06-12. **Method:** every template was assembled exclusively through actions a user can perform in the UI — Elements-tab adds, inspector field edits, Animate preset chips, ◆ keyframes at the playhead (+ timeline ease edits), the Repeat section, group, scene settings (duration / background / grain / sound theme), and Save project. The driver that replays those actions 1:1 lives in `tools/build50.mjs` (each call maps to a single UI control; no hand-authored scene JSON). All 50 are saved projects on the Home shelf.

**Verification:** all 50 saved with entities + motion + sane durations; rendered spot-checks (8 diverse scenes at native resolution) confirmed visible content and animated entrances; zero console errors.

## The 50

Title cards (10): Slate Intro · Paper Headline · Keynote Stack · Mono Terminal · Editorial Serif · Lower Third · Quote Card · Chapter Number · Two-Tone Split · End Card
Logo stings (6): Dot Logo Assemble · Logo Pop · Logo Orbit · Logo Glass · Logo Rise · Logo Scatter
Point systems (7): Ripple Field · Focus Sweep · Light Grid · Particle Drift · Dot Rain · Constellation · Pulse Grid
Geometry (7): Ring Bloom · Hex Cascade · Star Spin · Bauhaus Bars · Orbit Trio · Soft Squares · Line Sweep
Aurora & mood (6): Aurora Drift · Dawn · Neon Dusk · Sea Glass · Heat Haze · Mist
Glass & UI (5): Panel Reveal · Stat Card · Toast Stack · Search Bar · Window Frame
Blueprint & terminal (5): Blueprint Reveal · Terminal Boot · Schematic Pulse · Measure Up · Wireframe Card
Presence (4): Presence Idle · Listening · Thinking Dots · Halo

15 of the 50 use light backgrounds; sound themes rotate across thock/air/mech/pulse; logo slots, repeaters, groups, custom keyframe tracks (focus sweeps, shine sweeps, ring sweeps, dash marches) and 14 of the 16 presets all get exercised.

## 10 features the build experience demands

Each of these comes from a concrete moment of friction while building the 50:

1. **New blank project (+ canvas presets).** There is no blank-canvas entry — "from scratch" meant loading a template, select-all, delete, every single time. Home needs a "Blank" card with size presets (16:9, 1:1, 9:16, banner).

2. **Click-to-place elements + collision-proof ids.** Every element lands at (960, 540), so every add is followed by a reposition; and element ids come from `Date.now()%100000`, which can collide on fast clicks. Place on click (or at least cascade new elements), and use a counter.

3. **Stagger / cascade across a selection.** Choreographing the six Constellation dots meant scrub → apply preset → scrub → apply, six times. Select N layers, apply one entrance, type a per-layer delay — done. This is the single biggest authoring accelerator.

4. **Default-ease control + whole-track ease editing.** Every ◆ creates an `easeInOut` key; the focus sweep and dash marches needed each key re-eased one diamond at a time in the timeline. A per-scene default ease and an "apply ease to track" action would have saved ~40 edits across the 50.

5. **Scene palette / swatches.** Ten palettes were typed hex-by-hex into individual color fields, repeatedly. Define brand colors once per scene (or globally), pick from chips in every color input, and recolor everything when a swatch changes.

6. **Real bounding boxes (text especially) → edge alignment.** Underlines, badges, and split layouts were positioned by guessing text widths. Per-type bounds would unlock edge/gap snapping, edge align-distribute, and "rule hugs headline" — the precision tools centers alone can't give.

7. **Behaviors section in the inspector.** Drift/pulse/spin/orbit exist only inside preset chips with fixed parameters — Thinking Dots needed phase-offset breathing and the only lever was *when* the preset was applied. Expose behaviors as an editable list (kind, amount, speed, phase).

8. **Repeat presets, on-canvas.** The repeater built the best systematic pieces (Ring Bloom, Line Sweep, Soft Squares) but it's a buried numeric form. Ship one-click repeat recipes — radial burst, row, grid, cascade — with count/spacing/delay editable right on the canvas.

9. **Save as template + import/export packs.** The 50 live only on the Projects shelf. Users should promote a project into the gallery with a category and tagline, and share template packs as JSON — that's how a community library starts.

10. **Copy/paste style (and entities).** Three identical toast panels and five identical dots meant re-entering the same fills, strokes, and animations. Copy a layer's style (paint + font + animation) and paste it onto any other layer; copy/paste whole entities across scenes while we're at it.

Notable smaller papercuts also hit: duplicate-then-restyle is the only "make another one like this" path; the timeline can't shift a whole track later in time as one gesture; and there's no numeric X/Y readout during drags except when a snap guide fires.
