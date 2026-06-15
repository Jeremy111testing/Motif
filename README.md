# Motif - AI motion studio

Build beautiful, product-video-grade animations from intent-aware templates - the kind that open OpenAI and Anthropic launch films. Pick from 71 bundled templates across 10 categories, filter by outcomes like logo reveal, product UI, launch, explainer, or ambient loop, drop in your logo, tweak on a real timeline, and export platform-ready motion with synthesized sound. An optional gateway-powered Assist tab handles bigger rewrites in plain language while preserving the selected template intent.

## Run it

```
npm install
npm run dev
```

Open http://localhost:5173.

## Verify it

```
npm test
npm run lint
npm run build
npm run test:e2e -- --project=chromium
npm run test:ai:reference
npm run doctor -- examples/minimal.motif.json --json
npm run render -- examples/minimal.motif.json --out output/render/minimal --fps 12
```

The GitHub Actions workflow in `.github/workflows/verify.yml` mirrors this
stack on pushes and pull requests.

The Playwright e2e suite launches the local app and exercises browser-only
trust paths. It currently covers exporting a real `.motif.json` download,
reopening it through the Open file picker, exporting a real WebM with parsed
video metadata, exporting a real MP4 with H.264 video plus AAC audio metadata,
and the visible MP4 fallback when WebCodecs is unavailable. It also covers the
Pitch deck flow from Home into the Slides panel, persisted slide markers,
marker-based playhead navigation, Brand Kit export state, and the Assist
gateway contract. `npm run test:ai:reference` starts Motif's deterministic
reference gateway and proves the same gateway contract through a real local
HTTP endpoint without provider credentials.

## Builder trust

- Contributing guide: [CONTRIBUTING.md](CONTRIBUTING.md)
- Security policy: [SECURITY.md](SECURITY.md)
- Conduct expectations: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- Import/export proof: [docs/import-export-trust.md](docs/import-export-trust.md)
- Scene Doctor QA: [docs/scene-doctor.md](docs/scene-doctor.md)
- AI gateway proof and limits: [docs/ai-gateway.md](docs/ai-gateway.md)

The package is private and not published to npm. Version `0.0.0` is a local
workspace marker, not a public release marker. The reference gateway proves
Motif's gateway wiring and receipts; live provider proof still requires an
operator-provided gateway. Skipped live smoke tests are not live-provider proof.

## How it works

Entity `in`/`out` clip ranges give beat-local elements explicit lifetimes:
`in` is inclusive, `out` is exclusive, and preview/export/sound all ignore the
entity outside that window instead of relying on keyframe holds to hide it.

The core idea: an animation is a **declarative JSON scene** — entities (circles, rings, blobs, dot grids, waves, particles, text…), keyframe tracks with curated easing, and procedural behaviors (drift, orbit, pulse) that keep held frames alive. A deterministic canvas renderer draws `(scene, time)`, which makes scrubbing, looping, and frame-accurate export trivial — and makes the format perfect for an LLM to write.

```
prompt --> Playback demo or Motif AI gateway --> scene JSON --> deterministic renderer
   ^                                                    |
   `------------- "make it slower" <-------------------'   (edit mode round-trips the same JSON)
```

## Using it

- **Generate** — type a description in the prompt bar ("a tight technical intro: dot grid ripple, white arc reveal, mono headline"). Settings supports a no-network Playback demo or a Motif AI gateway endpoint; provider keys belong on the gateway, not in the browser, and gateway proof appears only after a successful check or Assist response.
- **Edit with words** — switch the prompt bar to *Edit scene*: "slower and calmer", "switch to the warm palette", "move the title lower".
- **Edit by hand** — click or drag elements on the canvas, tweak every property in the inspector, reorder/hide/duplicate in Layers. Undo/redo everywhere. No API key needed for any of this.
- **Templates** - 71 bundled scenes across Logo reveals, Title cards, Point systems, Geometry, Aurora, Presence, Glass, Blueprint, Warm editorial, and Tech minimal. Home lets you filter them by user intent first, then by visual style. The AI knows the canonical product-video recipes - Point Field, Northlight, Presence, Glass Launch, and Blueprint - and edit mode receives source-template intent so it can preserve the chosen direction unless you ask otherwise.
- **Pitch decks** - start from the Pitch deck Home goal, then use the Slides panel to add animated opener, problem, product, traction, and closing beats. A compact first-run guide moves the deck through Product, Assist context, and Export handoff. Motif stores slide boundary metadata in the scene, shows an outline and timeline marker lane, and lets you jump the playhead by slide. The outline can duplicate a beat by appending a fresh instance of that slide's source preset, choose Wash or Cut for the next inbound slide transition, or edit a beat's duration directly while downstream slides and owned layers retime. Layers can carry a selected top-level actor into the next slide or every later slide with shared `actorId` metadata, then show Actor lanes that group those recurring clips by slide for jump/select, safe link, and unlink review.
- **Sound design** — every scene gets an automatic synthesized soundtrack derived from its choreography, frame-accurately: each individual element sounds at the exact moment it lands (every repeater copy, every dot of dot-matrix type, every grid rule, every typewriter character — cue times are computed by inverting the keyframe easing curves). Anything that moves makes a sound: entrances land with a low felt thock (big forms a deep thud), mid-scene moves get a dark air sweep spanning the motion, exits land soft and low, arc sweeps and draw-ons whoosh, typewriter text ticks per character, dot-matrix type rises, orbs hum, auroras shimmer, and cues echo through repeater cascades (softer and slightly higher per copy). The vocabulary is physical and abstract — knocks, air, granular micro-tap clusters (`grain`), short motion swipes (`swipe`), soft low swells (`bloom`) — with no chimes or dings unless you explicitly ask for one. Four **sound themes** voice the same cues through different libraries — `thock` (a good keyboard: dry, deep, fast-decaying knocks — the default), `air` (breath), `mech` (damped mechanical), `pulse` (soft low synth) — switchable in scene settings. No sample files; everything is generated with Web Audio, deterministically. Mute from the transport (♪), tune per entity in the inspector (effect / volume / pitch / time, or `none`).
- **Perfect loops** — every animation loops by default, and the loop is perfect: playback runs forward, then reverses back through what you just watched, arriving at exactly the first frame — any scene becomes an endless animation with no jump cut. The sound design follows, firing each cue again as its visual event is crossed in reverse. The transport's loop button cycles **⇄ perfect** (default) → **⟳ wrap** (jump back to 0, for scenes authored to tile in time) → off.
- **Export** — MP4 (H.264 via WebCodecs, **with the sound design muxed in as AAC**), WebM, a PNG sequence zip that preserves alpha (set the scene background to `transparent` for compositing-ready frames), PNG still, or the project as `.motif.json` (re-openable via Open). Video renders are frame-stepped and deterministic. All three animated formats offer **Perfect loop** (on by default, following the transport): the file plays forward then in reverse, ending one frame before its first — set it to repeat anywhere (web background, social, signage) and it runs endlessly without a seam; the looped MP4's soundtrack mirrors its cues through the reverse pass and is cut to exactly 2× duration so the loop point stays silent-clean.
- **One-click animation** — select any layer and hit a preset: Pop / Rise / Fade / Drop in, Draw on (rings and paths), Assemble (dot logos and dot text), Typewriter and Track in (text), Breathe / Drift / Orbit / Spin / Wobble emphasis loops, and Fade / Pop / Sink exits. Presets are type-aware, land at the playhead, preview instantly, and re-clicking a different entrance replaces the old one. The auto-soundtrack picks the new motion up automatically.
- **Precision tools** — a timeline panel with draggable keyframes, direct in/out clip-range trims, per-keyframe value and easing editing (including custom cubic-bezier `[x1, y1, x2, y2]`), group entities whose children transform together, gradient fills, and an After-Effects-style **repeater** on any entity: composed per-copy transforms plus per-copy time delay, so radial blossoms, rings, cascades, and echo trails choreograph themselves from a single element.

Shortcuts: `Ctrl/Cmd+K` command palette · `Space` play/pause · `Ctrl/Cmd+S` save · `Ctrl/Cmd+Z` / `Ctrl/Cmd+Shift+Z` undo/redo · `Delete` remove · arrows nudge (Shift = x5) · drag on canvas to move.

Work autosaves to localStorage on every change.

Brand kits can stay local or travel as a single-profile `.motif-kit.json` share pack from the Brand panel. Save a name, editable palette, logo, and heading/body font pair; export the pack for handoff, import it back into Brand, then explicitly apply it to the current scene. New template starts, Pitch deck restarts, and appended slide beats inherit the active kit automatically, so a deck stays on-brand as it grows.

## Import/export trust

Motif project files are `.motif.json` scenes. Imports are sanitized before they
open: scene metadata is clamped, unknown entity fields are dropped, unsafe image
URLs are removed, and invalid files show an explicit error instead of failing
silently. Successful Open and Assist-generated scenes now show a session-only
intake receipt with sanitizer repairs, Doctor status, and a route to the Doctor
tab; receipts are not written into exported project JSON. Safe imported image
sources are relative or same-origin URLs, `blob:` URLs, and base64
PNG/JPEG/WebP/GIF data URLs.

Brand Kit share packs are separate `.motif-kit.json` files imported from the
Brand panel. They carry one sanitized profile: name, palette, heading/body font
tokens, and an optional embedded PNG/JPEG/WebP/GIF logo. Importing a pack saves
it as the active local kit and shows a receipt, but the current scene changes
only when you click Apply kit to scene.

PNG sequence exports include numbered frames plus a `manifest.json` with frame
count, duration, fps, output size, transparency, source scene metadata, fit
settings, and the Doctor export receipt. The browser e2e suite also inspects
real WebM and MP4 downloads for video dimensions/codecs and AAC audio in MP4. See
[docs/import-export-trust.md](docs/import-export-trust.md) and try
[examples/minimal.motif.json](examples/minimal.motif.json) through Open.

For CI and agent review loops, `npm run render -- scene.motif.json --out out`
runs Motif's real canvas renderer inside a headless Chromium harness. By
default it writes `frames/frame_00001.png`, `contact-sheet.png`, and
`manifest.json`; pass `--format webm` or `--format mp4` to write a shareable
video bundle with the video file, `contact-sheet.png`, `doctor-report.json`,
and a hashed manifest with parsed artifact codec metadata. Video renders are
sound-strict by default: if the scene has effective sound cues and the selected
headless format would omit them, the command fails before writing artifacts.
Pass `--video-only` to deliberately create a silent video. WebM is video-only
in the headless path; MP4 uses the same WebCodecs H.264/AAC exporter as the
Studio when the headless Chromium build reports codec support.

Scene Doctor adds a shared app/CLI QA pass for authoring risks:
`npm run doctor -- scene.motif.json --json` reports stable diagnostics for
timing leaks, safe area, contrast, dwell, easing, collisions, and out-of-range
keyframes or sounds, plus pitch-deck structural continuity. The editor exposes
the same report in the Doctor sidebar tab with jump-to-layer actions and a safe
`safe-area.text` fix. Intake receipts expose a small repair queue in Doctor, and
Export surfaces the Doctor status before download and in the success receipt.

For AI gateway integration work, `npm run test:ai:reference` starts
`tools/reference-ai-gateway.mjs` and runs a three-step smoke against it:
Settings-style check, new-scene generation, and selected-object edit. Use
`MOTIF_LIVE_AI=1 MOTIF_AI_GATEWAY_URL=https://... npm run test:ai:live` only
for a gateway you control; that command requires provider and request-id proof
from the gateway response.

## Website

The project site lives in `site/` and is built by the same Vite build (`npm run dev`, then open http://localhost:5173/site/). Every visual on it is rendered live by the engine in `src/engine/`; the scenes are in [site/scenes.ts](site/scenes.ts) and the social card (`site/assets/og.png`) is an engine render too. The public repository is [Jeremy111testing/Motif](https://github.com/Jeremy111testing/Motif).

## Architecture

| Path | What |
| --- | --- |
| `src/engine/` | Scene types, easing library, keyframe + behavior evaluator, canvas renderer (pure function of scene × time) |
| `src/templates/` | Built-in scenes, written in the same JSON format the AI emits |
| `src/ai/` | System prompt (schema + motion-taste rules + both house-style palettes), provider gateway contract, and playback demo transport |
| `src/state/` | Zustand store: scene, selection, playback, undo/redo history, autosave |
| `src/components/` | Stage (render loop + drag), Transport, Layers, Inspector, PromptBar, modals |
| `src/export/` | MP4, WebM, PNG stills, PNG sequences, JSON, artifact plans, and export presets |
| `site/` | The MIT-licensed project site: engine-rendered hero, scroll-scrubbed scene demo, prompt gallery |

## License

[MIT](LICENSE).

The motion-taste rules baked into the system prompt (staggered entrances, motivated easing, living holds, restraint in palette and element count) are the same rules the templates follow, so AI output and hand-built scenes feel like they came from the same studio.
