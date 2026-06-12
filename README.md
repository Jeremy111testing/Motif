# Motif - AI motion studio

Build beautiful, product-video-grade animations from intent-aware templates - the kind that open OpenAI and Anthropic launch films. Pick from 71 bundled templates across 10 categories, filter by outcomes like logo reveal, product UI, launch, explainer, or ambient loop, drop in your logo, tweak on a real timeline, and export platform-ready motion with synthesized sound. An optional Claude-powered Assist tab handles bigger rewrites in plain language while preserving the selected template intent.

## Run it

```
npm install
npm run dev
```

Open http://localhost:5173.

## How it works

The core idea: an animation is a **declarative JSON scene** — entities (circles, rings, blobs, dot grids, waves, particles, text…), keyframe tracks with curated easing, and procedural behaviors (drift, orbit, pulse) that keep held frames alive. A deterministic canvas renderer draws `(scene, time)`, which makes scrubbing, looping, and frame-accurate export trivial — and makes the format perfect for an LLM to write.

```
prompt ──▶ Claude (Fable 5) ──▶ scene JSON ──▶ deterministic renderer
   ▲                                 │
   └──── "make it slower" ◀──────────┘   (edit mode round-trips the same JSON)
```

## Using it

- **Generate** — type a description in the prompt bar ("a tight technical intro: dot grid ripple, white arc reveal, mono headline"). Requires an Anthropic API key (Settings → stored locally in your browser only; calls go straight to api.anthropic.com).
- **Edit with words** — switch the prompt bar to *Edit scene*: "slower and calmer", "switch to the warm palette", "move the title lower".
- **Edit by hand** — click or drag elements on the canvas, tweak every property in the inspector, reorder/hide/duplicate in Layers. Undo/redo everywhere. No API key needed for any of this.
- **Templates** - 71 bundled scenes across Logo reveals, Title cards, Point systems, Geometry, Aurora, Presence, Glass, Blueprint, Warm editorial, and Tech minimal. Home lets you filter them by user intent first, then by visual style. The AI knows the canonical product-video recipes - Point Field, Northlight, Presence, Glass Launch, and Blueprint - and edit mode receives source-template intent so it can preserve the chosen direction unless you ask otherwise.
- **Sound design** — every scene gets an automatic synthesized soundtrack derived from its choreography, frame-accurately: each individual element sounds at the exact moment it lands (every repeater copy, every dot of dot-matrix type, every grid rule, every typewriter character — cue times are computed by inverting the keyframe easing curves). Anything that moves makes a sound: entrances land with a low felt thock (big forms a deep thud), mid-scene moves get a dark air sweep spanning the motion, exits land soft and low, arc sweeps and draw-ons whoosh, typewriter text ticks per character, dot-matrix type rises, orbs hum, auroras shimmer, and cues echo through repeater cascades (softer and slightly higher per copy). The vocabulary is physical and abstract — knocks, air, granular micro-tap clusters (`grain`), short motion swipes (`swipe`), soft low swells (`bloom`) — with no chimes or dings unless you explicitly ask for one. Four **sound themes** voice the same cues through different libraries — `thock` (a good keyboard: dry, deep, fast-decaying knocks — the default), `air` (breath), `mech` (damped mechanical), `pulse` (soft low synth) — switchable in scene settings. No sample files; everything is generated with Web Audio, deterministically. Mute from the transport (♪), tune per entity in the inspector (effect / volume / pitch / time, or `none`).
- **Perfect loops** — every animation loops by default, and the loop is perfect: playback runs forward, then reverses back through what you just watched, arriving at exactly the first frame — any scene becomes an endless animation with no jump cut. The sound design follows, firing each cue again as its visual event is crossed in reverse. The transport's loop button cycles **⇄ perfect** (default) → **⟳ wrap** (jump back to 0, for scenes authored to tile in time) → off.
- **Export** — MP4 (H.264 via WebCodecs, **with the sound design muxed in as AAC**), WebM, a PNG sequence zip that preserves alpha (set the scene background to `transparent` for compositing-ready frames), PNG still, or the project as `.motif.json` (re-openable via Open). Video renders are frame-stepped and deterministic. All three animated formats offer **Perfect loop** (on by default, following the transport): the file plays forward then in reverse, ending one frame before its first — set it to repeat anywhere (web background, social, signage) and it runs endlessly without a seam; the looped MP4's soundtrack mirrors its cues through the reverse pass and is cut to exactly 2× duration so the loop point stays silent-clean.
- **One-click animation** — select any layer and hit a preset: Pop / Rise / Fade / Drop in, Draw on (rings and paths), Assemble (dot logos and dot text), Typewriter and Track in (text), Breathe / Drift / Orbit / Spin / Wobble emphasis loops, and Fade / Pop / Sink exits. Presets are type-aware, land at the playhead, preview instantly, and re-clicking a different entrance replaces the old one. The auto-soundtrack picks the new motion up automatically.
- **Precision tools** — a timeline panel with draggable keyframes, per-keyframe value and easing editing (including custom cubic-bezier `[x1, y1, x2, y2]`), group entities whose children transform together, gradient fills, and an After-Effects-style **repeater** on any entity: composed per-copy transforms plus per-copy time delay, so radial blossoms, rings, cascades, and echo trails choreograph themselves from a single element.

Shortcuts: `Ctrl/Cmd+K` command palette · `Space` play/pause · `Ctrl/Cmd+S` save · `Ctrl/Cmd+Z` / `Ctrl/Cmd+Shift+Z` undo/redo · `Delete` remove · arrows nudge (Shift = x5) · drag on canvas to move.

Work autosaves to localStorage on every change.

## Website

The project site lives in `site/` and is built by the same Vite build (`npm run dev`, then open http://localhost:5173/site/). Every visual on it is rendered live by the engine in `src/engine/`; the scenes are in [site/scenes.ts](site/scenes.ts) and the social card (`site/assets/og.png`) is an engine render too. Before publishing, replace the placeholder repository URL (`github.com/motif-studio/motif`) in [site/index.html](site/index.html).

## Architecture

| Path | What |
| --- | --- |
| `src/engine/` | Scene types, easing library, keyframe + behavior evaluator, canvas renderer (pure function of scene × time) |
| `src/templates/` | Built-in scenes, written in the same JSON format the AI emits |
| `src/ai/` | System prompt (schema + motion-taste rules + both house-style palettes) and Anthropic API client |
| `src/state/` | Zustand store: scene, selection, playback, undo/redo history, autosave |
| `src/components/` | Stage (render loop + drag), Transport, Layers, Inspector, PromptBar, modals |
| `src/export/` | WebM (CanvasCaptureStream + frame stepping), PNG, JSON |
| `site/` | The open-source landing page: engine-rendered hero, scroll-scrubbed scene demo, prompt gallery |

## License

[MIT](LICENSE).

The motion-taste rules baked into the system prompt (staggered entrances, motivated easing, living holds, restraint in palette and element count) are the same rules the templates follow — so AI output and hand-built scenes feel like they came from the same studio.
