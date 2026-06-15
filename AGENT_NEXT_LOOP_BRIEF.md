# Agent Next Loop Brief

This file is the recursive feedback handoff for Motif's multi-agent sprint.
Every new major loop should read this file before spawning scouts, and each
scout prompt should include the current review pressure below.

## Loop Protocol

1. Start every major loop by spawning multiple fresh subagents with disjoint
   roles. Do not begin a new loop with only one agent.
2. Before spawning those agents, close completed or unused prior subagents so
   only active verifiers/workers remain open.
3. Ask those agents to identify high-value feature candidates for Motif's
   mission before recommending a scoped slice.
4. Include the latest slice-verifier risks and latest product-goal verifier
   blockers in those scout prompts.
5. Choose one small shippable slice that directly improves user value or trust.
6. Verify with focused tests, full tests when practical, `npm run lint`,
   `npm run build`, and browser checks at `http://127.0.0.1:5173/` for any
   meaningful UX change.
7. After the slice ships, spawn an independent slice verifier that did not
   implement the work.
8. Before the next loop starts, spawn a separate product-goal verifier asking:
   "Is Motif now world class against the full mission rubric?"
9. Stop recursive loops only if the product-goal verifier returns PASS. If it
   returns CONDITIONAL PASS, the Final Lead must explicitly accept the named
   risks. If it returns FAIL, carry its blockers into the next loop's scout
   prompts and continue.

## Meta-Loop Protocol - Prompt Editing Agent

The loop behavior itself is now editable through a docs-only Prompt Editing
Agent. Use this role when the user or Final Lead asks to improve scout prompts,
verifier prompts, restart prompts, loop rules, or handoff behavior.

1. Scope Prompt Editing Agent changes to `AGENT_NEXT_LOOP_BRIEF.md` and
   `AGENT_LOOP_LEDGER.md` unless the Final Lead explicitly broadens scope.
2. Work evidence-first: inspect the current loop docs, latest verifier state,
   user dogfood notes, `README.md`, and `package.json` before changing process
   behavior. Tie every change to a concrete friction, failure, or user request.
3. Make the smallest reversible docs edit that changes the loop behavior. Avoid
   broad process rewrites when a focused rule, prompt clause, or record format
   would solve the problem.
4. Do not lower verification gates, skip independent verification, weaken
   browser/build/test requirements, or relax product-goal stopping criteria
   without explicit Final Lead acceptance recorded in `AGENT_LOOP_LEDGER.md`.
5. Do not rewrite loop prompts or protocol during active implementation or
   active verification unless the user explicitly redirects the run to
   meta-process work. Otherwise, queue process changes until the current slice
   verifier and product-goal verifier states are recorded, unless the edit is a
   narrow clerical repair required to unblock that verification. If a user
   redirect overlaps an active verifier, record the overlap and resume or close
   that verifier intentionally.
6. Every Prompt Editing Agent proposal or direct docs edit must include:
   rationale, acceptance criteria, and verification impact.
7. The Final Lead decides whether a behavior change is accepted. Accepted
   changes must be recorded in the ledger's Process Behavior Change Record and
   carried forward in this brief before the next loop starts.

## Latest Accepted Slice Risks

From Loop 43 verifier Poincare:

- Verdict: PASS for Actor Lane Review/Controls v1.
- Verified evidence included pure `resolveActorLanes(scene)`, visible Layers
  Actor lanes, lane select, clip jump/select, selected-lane link, selected
  unlink, whole-lane unlink, and read-only Assist actor-lane context.
- Browser evidence included carried-actor Chromium e2e coverage for carry,
  autosave persistence, JSON export, Open reimport, lane review, Doctor clean
  state, Doctor `Link repeat`, lane link, selected unlink, and whole-lane
  unlink.
- Commands reproduced or validated by the Final Lead and verifier:
  - `cmd /c npx tsc -p tsconfig.app.json --noEmit` passed.
  - `cmd /c npm test -- src/deck.test.ts src/ai/context.test.ts src/state/store.test.ts src/engine/sceneDoctor.test.ts src/engine/sceneRepairs.test.ts`
    passed, 5 files / 61 tests.
  - `cmd /c npm run lint` passed.
  - `cmd /c npm run build` passed with the existing non-blocking Vite
    chunk-size warning.
  - `cmd /c npm run doctor -- examples/minimal.motif.json --json` returned
    `ok: true` with 0 diagnostics.
  - `cmd /c npm run test:e2e -- tests/e2e/carried-actors.spec.ts --project=chromium`
    passed, 3 tests.
  - `cmd /c npm test` passed, 32 files / 193 tests.
  - Full `cmd /c npm run test:e2e -- --project=chromium` passed, 25 tests
    with 1 codec-gated MP4/AAC skip.
- Named residual risks:
  - Actor lanes remain top-level semantic review/control. They do not yet
    provide synchronized lane editing, group-child continuity, or morph/carry
    transition authoring.
  - In-app Browser smoke was not available under the managed permission
    profile because the Browser/node runtime hit `EPERM` reading
    `C:\Users\baysi\AppData`; Playwright supplied the browser proof.

## Latest Product-Goal Verdict

Verifier Newton returned FAIL after Loop 43. Do not stop recursive loops yet.

Newton accepted Loop 43 as real: Layers resolves lanes, shows a visible Actor
lanes panel, supports select/jump/link/unlink, and Assist gets actor-lane
context. Motif still falls short of the full product goal:

- Goal 1, Clip Range Editing: pass for the current target.
- Goal 2, Deck V2 rhythm/transitions: pass for the current target.
- Goal 3, Actor Lanes and Carry Workflows: conditional. Actor-lane UI now
  exists for top-level semantic review/control, but synchronized lane editing,
  group-child continuity, and morph/carry transition authoring remain absent.
- Goal 4, Scene Doctor Guided Fixes: pass for guided v1 repairs, including
  `Link repeat`.
- Goal 5, Brand Kit V2/shareable packs: fail. Share packs still carry one
  profile, and the product lacks multiple profiles, asset libraries, custom
  font files, cloud sync, and richer role mapping.

Next loop should continue with fresh scouts. Newton's recommended smallest next
slice is Brand Kit Profile Library v1: multiple local profiles, switch/save/
delete/duplicate, import `.motif-kit.json` into the library, export the active
profile, and prove it with e2e. After that, consider Actor Lane Editing v1 and
Doctor actor-lane receipt hardening.

Fresh verifier check during Prompt Editing Agent setup:

- Verifier Ohm (`019ec2d4-c5f7-7713-95f6-91c9c1d3db5a`) returned
  CONDITIONAL PASS on 2026-06-13 while the user redirected the run to
  meta-process work.
- Evidence: `npm test` passed 28 files / 164 tests, `npm run lint` passed,
  `npm run build` passed, `npm run doctor -- examples/minimal.motif.json
  --json` was clean, `npm run test:e2e -- --project=chromium` passed 15 tests
  with 1 codec-gated skip, `npm run test:ai:live` skipped without gateway env,
  and browser smoke covered Home, templates, Pitch deck, Assist, Brand Kit,
  Export, and clean console logs.
- Conditions carried forward: live gateway generation/refinement is still not
  proven in this environment, headless MP4/AAC proof remains codec-gated, WebM
  is intentionally video-only in the headless path, and deeper brand/deck/actor
  authoring remains v1-level.
- If a new product sprint starts, the next smallest high-value slice from Ohm is
  Live Assist Gateway Proof v1: a reference gateway path plus live checks for
  new-scene generation, selected-object edit, and visible provider receipt while
  preserving the playback fallback.

## User Dogfood Feedback - 2026-06-13

Source: a user built a 43-second world-class film end-to-end in Motif. Their
through-line: Motif's deterministic render half is the crown jewel; the gaps
are authoring safely, verifying output, and automating the render/QA loop. The
AI tab will hit the same footguns human authors hit.

Every future scout prompt must include these ranked priorities:

1. Entity lifetimes / in-out points. Addressed in Loop 26 for v1:
   `Entity.in/out` is sanitized, rendered, exported, hit-tested, sounded,
   documented, prompted for AI authors, and covered by focused unit plus canvas
   e2e proof. Addressed in Loop 35 for authoring: Inspector exposes direct
   `In`/`Out`, `Set in`, `Set out`, and `Clear`, Timeline rows expose draggable
   clip handles, and browser proof covers live preview plus JSON export. Future
   work can migrate to a richer `clip` object only if lifetimes grow segment
   ownership.
2. Headless render/export API and CLI. Addressed in Loop 27 for v1:
   `npm run render -- scene.motif.json --out output/render` writes PNG frames,
   a contact sheet, and a manifest from a headless Chromium/Vite harness using
   the real renderer. Addressed in Loop 32 for v1 video:
   `--format webm|mp4` writes a real video bundle plus `contact-sheet.png`,
   `doctor-report.json`, and hashed `manifest.json` through the same browser
   exporter path. Addressed in Loop 33 for audio truth:
   cue-bearing videos are strict by default, WebM requires explicit
   `--video-only`, and manifests include parsed artifact codec metadata. Future
   work can add DOM-free rendering, non-skipped MP4/AAC CI, or tighter Scene
   Doctor integration.
3. Deck v2 as a real flagship authoring model. Addressed in Loop 29 for v2A:
   deck composition no longer has the 40s cap, slide ownership is preserved,
   and Slides can safely reorder/delete beats without regenerating edited
   content. Addressed in Loop 36 for v2B: Slides exposes direct per-beat
   duration controls, reflows downstream slide boundaries, retimes owned
   layers, trims shrink cases, supports undo/redo, and proves autosave plus
   export/reopen preservation. Addressed in Loop 37 for v2C: Slides exposes a
   Next transition chooser for future appends/duplicates, preserves stored
   Wash/Cut inbound slide metadata, and proves real append-time cut vs wash
   behavior plus autosave/export/reopen. Future deck loops can add timeline
   boundary drag handles, carry-element transitions, or retroactive
   recomposition.
4. Built-in Scene Doctor. Addressed in Loop 28 for v1: app Doctor tab plus
   `npm run doctor -- scene.motif.json --json` report timing leaks, safe area,
   text contrast, text dwell, easing, text overlap, and out-of-range keyframes
   or sounds. Addressed in Loop 40 for import/Assist intake receipts and repair
   queue routing. Addressed in Loop 42 for an explicit actor-link repair from
   `actor.unlinked-repeat`. Future work can add lane-aware integrity,
   richer geometry, and integration with render proof artifacts.
5. Timeline-aware entities / carried actors. Addressed in Loop 30 for v1:
   selected top-level layers can be carried into the next deck slide with
   shared `actorId`, shifted/clipped timing, undo, browser proof, and Doctor
   actor checks. Addressed in Loop 38 for v1 all-following-slide carry:
   selected top-level layers can carry to every later pitch-deck slide with
   shared `actorId`, shifted/clipped timing, idempotent skips, undo, autosave
   reload, JSON export/reopen, and Doctor-clean proof. Addressed in Loop 42
   for top-level repeated-actor Doctor linking plus Layers unlink/status.
   Addressed in Loop 43 for visible top-level Actor lanes with jump/select,
   safe link/unlink, and read-only Assist actor context. Future model work
   should add group-child carry, synchronized lane editing, and morph/carry
   transitions.

Quick wins to consider only after the ranked priorities are represented in the
loop plan: a `dottext` resolve-to-solid flag for crisp final wordmarks.

Each future loop ledger entry should say which of these items it addressed,
parked, or left for the next loop.

## Loop 26 Scout Synthesis

Four Loop 26 scouts reported before implementation:

- Engine Semantics, Render/Export, and Schema/AI scouts agreed that Motif
  should not change `evalTrack` clamping because held first/last keyframe values
  are relied on by existing scenes and transition helpers.
- Scouts recommended explicit lifetime semantics that act like an active-state
  gate, not a broad opacity fallback.
- Render/Export and Schema/AI scouts warned that repeaters need copy-local
  range behavior, sanitizer must preserve ranges, and sound should not leak for
  invisible clipped entities.
- Product/UX recommended a proof slice: a read-only Inspector cue plus a
  browser canvas test, not editable lifetime handles yet.

## Loop 26 Selected Slice

Loop 26 selected Entity Lifetimes / Clip Range v1 because it directly fixed the
top dogfood correctness footgun with a small runtime/schema/test slice.

Implemented scope:

- Added entity `in` and `out` scene-second fields. `in` is inclusive and `out`
  is exclusive.
- Kept keyframe hold behavior unchanged, while forcing resolved opacity to 0
  outside `[in, out)`.
- Sanitized ranges as dedicated lifetime fields, not animatable track
  properties.
- Proved render, repeaters, canvas hit/snap/marquee, synthesized sound, AI
  prompt guidance, import/export docs, and visible Inspector surfacing.

Verification:

- Focused prompt/engine tests passed: 5 files / 26 tests.
- Focused clip e2e passed: imported a late-keyframed coral dot, scrubbed
  before/in/after the range, and sampled canvas pixels.
- Full stack passed: `npm test` 24 files / 134 tests, `npm run lint`,
  `npm run build`, and full Chromium e2e with 8 tests.
- `npm run test:ai:live` skipped cleanly without live env vars.
- Independent slice verifier Cicero returned PASS.

## Loop 28 Scout Synthesis

Three Loop 28 scouts reported before implementation:

- Core Diagnostics recommended a pure engine-side Scene Doctor module rather
  than extending `tools/validate-scene.mjs`, with diagnostics running on raw
  JSON before sanitizer-style repair.
- Editor UX recommended a `Doctor` sidebar tab after Layers plus command
  palette routing, with issue cards and explicit user-triggered jump actions.
- CLI/Test recommended `npm run doctor -- scene.motif.json --json`, exit `0`
  for clean reports, `1` for diagnostics, `2` for usage/setup failure, and
  focused unit/CLI/browser tests.

## Loop 28 Selected Slice

Loop 28 selected Scene Doctor v1 because product-goal verifier Wegener named it
as the smallest next slice after render automation: the product needed built-in
QA for humans and AI-generated scenes.

Implemented scope:

- Added shared `doctorScene()` and `formatDoctorReport()` in
  `src/engine/sceneDoctor.ts`.
- Added app and CLI diagnostics for duplicate/missing ids, unknown types,
  invalid clip ranges, out-of-range keyframes/sounds, sound outside entity
  clip, opacity leak risk, text safe area, solid-hex contrast, short text
  dwell, suspicious linear easing, and approximate text overlap.
- Added `npm run doctor -- scene.motif.json --json`.
- Added a Doctor sidebar tab and Scene Doctor command-palette entry.
- Added docs and tests for the app/CLI contract.

Verification:

- Focused Scene Doctor tests passed: 2 files / 5 tests.
- Focused Scene Doctor browser e2e passed.
- Full stack passed: `npm test` 27 files / 142 tests, `npm run lint`,
  `npm run build`, and full Chromium e2e with 10 tests.
- `npm run test:ai:live` skipped cleanly without live env vars.
- Independent verifier Archimedes initially failed the slice for stale
  `--strict` usage text; Final Lead fixed it and re-verifier Newton returned
  PASS.

## Loop 29 Scout Synthesis

Three Loop 29 scouts reported before implementation:

- Engine/model Franklin recommended adding editor-only `Entity.deckSlideId`
  ownership, preserving it through sanitization, stamping started/appended deck
  entities, and retiming existing entities rather than regenerating templates.
- Store/UI Arendt recommended small outline controls for move up, move down,
  and delete, plus undoable store actions that clear stale selection and clamp
  playhead to the surviving active slide.
- Verification Schrodinger recommended proof for decks beyond 40s, edited
  Product slide reorder/delete preservation, undo, autosave, and real browser
  outline controls.

## Loop 29 Selected Slice

Loop 29 selected Deck Structural Editor v2A because Helmholtz named deck
structure as the main blocker after Scene Doctor v1.

Implemented scope:

- Removed the pitch-deck composition 40s cap.
- Added `deckSlideId` ownership to entities and preserved it through sanitizer.
- Added ownership stamping for started/appended deck slides and manual
  added/duplicated/pasted layers.
- Added pure `movePitchDeckSlide()` and `deletePitchDeckSlide()` helpers that
  retime edited content instead of regenerating from templates.
- Added undoable store actions and Slides outline Up/Down/Delete controls.
- Added focused unit/store/manual ownership tests and browser e2e proof.

Verification:

- Focused deck/store/manual ownership tests passed: 3 files / 23 tests.
- Focused deck browser e2e passed: 2 Chromium tests.
- Full stack passed: `npm test` 27 files / 145 tests, `npm run lint`,
  `npm run build`, and full Chromium e2e with 11 tests.
- `npm run test:ai:live` skipped cleanly without live env vars.
- Independent verifier Noether returned PASS.
- Product-goal verifier Rawls returned FAIL and recommended Timeline-Aware
  Carried Actors v1.

## Recommended Next Slice After Loop 29

Start the next major loop with fresh scouts and keep the dogfood feedback in
the prompt. Product-goal verifier Rawls recommended:

- Timeline-Aware Carried Actors v1: persistent `actorId` metadata plus a
  carry-selection action for the next slide/segment, retiming/clipping proof,
  Doctor checks for repeated unlinked actors or overlapping carried clips, and
  unit/store/e2e proof that a logo/product/person can persist across deck beats
  without manual copy-keyframe matching.

Other high-value candidates after that:

- Deck Structural Editor v2B: per-slide duration and transition choices.
- Scene Doctor follow-up: import-time receipts, safe-area overlay, guided
  fixes, and richer carried-actor diagnostics.
- CLI video export follow-up: MP4/WebM/audio command-line output once browser
  codec limits can be represented honestly.
- Quick wins: `dottext` resolve-to-solid and editor safe-area overlay.

## Recommended Next Slice After Loop 28

Start the next major loop with fresh scouts and keep the dogfood feedback in
the prompt. Product-goal verifier Helmholtz recommended:

- Deck Structural Editor v2A: remove the deck composition `40s` cap, add safe
  slide delete/reorder, preserve edited beat content, and prove it with unit
  tests plus a browser flow. Then follow with per-slide duration and transition
  choices.

Other high-value candidates after that:

- Timeline-Aware Actors v1: segment behavior or linked entities for carried
  elements across beats.
- Scene Doctor follow-up: import-time doctor receipts, safe-area overlay, or
  guided fixes.
- CLI video export follow-up: MP4/WebM/audio command-line output once browser
  codec limits can be represented honestly.

## Loop 27 Scout Synthesis

Three Loop 27 scouts reported before implementation:

- Architecture recommended a Playwright/Vite headless harness instead of a
  Node-only renderer because the current engine depends on browser canvas,
  image loading, gradients, text measurement, and PNG encoding.
- Test/Verification recommended committed proof over actual written PNG files,
  using Chromium only to decode and sample pixels, especially for the
  clip-range leak class fixed in Loop 26.
- Product/Docs recommended a directory-output render command and explicit docs
  that v1 is CI/agent proof automation, not video export.

## Loop 27 Selected Slice

Loop 27 selected Headless Render CLI v1 because it directly addressed the
second-ranked dogfood gap and compounds Loop 26: agents can now render scene
JSON into inspectable artifacts without driving the Studio UI.

Implemented scope:

- Added `npm run render -- scene.motif.json --out output/render`.
- Wrote `frames/frame_00001.png`, `contact-sheet.png`, and `manifest.json`.
- Reused Motif's real canvas renderer via shared `src/export/frame.ts`.
- Built manifest metadata from sanitized scene fields and rejected non-empty
  output directories.
- Added unit coverage for CLI artifact output and stale-output rejection.
- Added a Chromium e2e that decodes written PNGs and samples before/in/after
  clip-range frames.
- Updated README and import/export trust docs with honest v1 limits.

Verification:

- Focused CLI tests passed: 2 tests.
- Focused render CLI e2e passed.
- Full stack passed: `npm test` 25 files / 137 tests, `npm run lint`,
  `npm run build`, and full Chromium e2e with 9 tests.
- `npm run test:ai:live` skipped cleanly without live env vars.
- Independent slice verifier Boyle returned PASS.
- Product-goal verifier Wegener returned FAIL and recommended Scene Doctor v1.

## Recommended Next Slice After Loop 27

Start the next major loop with fresh scouts and keep the dogfood feedback in
the prompt. The strongest next slice is:

- Scene Doctor v1: app panel plus CLI command for actionable diagnostics on
  leaks, safe area, contrast, dwell, easing, collisions, and out-of-range
  keyframes/sounds. Use the new render CLI as companion proof where helpful,
  but keep the slice narrow enough to ship with focused fixtures and e2e proof.

Other high-value candidates:

- Scene Doctor v1: app panel plus CLI exit code for leak, safe-area, contrast,
  dwell, ease, collision, and out-of-range checks.
- Deck Structural Editor v2B: safe delete/reorder/replace/recompose,
  per-slide duration, transition choice, edited-slide preservation, and
  composition without the current cap.
- Timeline-Aware Actors v1: segment behavior or linked entities for carried
  elements across beats.
- Clip Range Editing v1: direct Inspector/timeline controls for `in`/`out`.
- Live AI proof: real or local gateway round trip with successful provenance,
  timeout/error UX, and honest no-credential behavior.
- Brand Kit v2: profile import/export, multiple profiles, media palette
  extraction, real font asset handling, or asset library expansion.

## Loop 25 Scout Synthesis

Six Loop 25 scouts reported before implementation:

- Quality/OSS and PM/Journey scouts converged on an OSS/developer trust
  skeleton because the product-goal verifier named it as the cleanest remaining
  credibility blocker.
- AI/Trust and Security perspectives emphasized truthful no-env behavior,
  gateway secrecy boundaries, and avoiding placeholder public repo claims.
- Deck/Editor and Brand/Onboarding perspectives still recommended deeper deck
  structure, live AI proof, and Brand Kit v2, but those were parked because
  developer trust had a smaller, safer surface and could be independently
  verified without changing app behavior.
- Final Lead selected a public-trust slice only after confirming it would not
  overclaim source availability or live provider readiness.

## Loop 25 Selected Slice

Loop 25 selected OSS / Developer Trust Skeleton v1 because Motif needed
credible builder-facing hygiene before broader public or agent-driven work.

Implemented scope:

- Added truthful package metadata: package name, private marker, version,
  description, and MIT license metadata.
- Synced lockfile metadata.
- Added GitHub Actions CI for install, unit tests, lint, build, and Chromium
  e2e with Playwright artifacts on failure.
- Added bug report, feature request, and pull request templates, including
  explicit public-issue warnings against secrets and security-sensitive data.
- Added `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, and
  `.env.example`.
- Updated README, AI gateway docs, and the static site so docs say
  "MIT-licensed" and "Source coming soon" instead of linking to a fake public
  repository.

Verification:

- Static placeholder scan found no fake repo/security/example placeholders.
- `npm run test:ai:live` skipped cleanly without required live env vars.
- `npm test` passed 21 files / 123 tests.
- `npm run lint` passed.
- `npm run build` passed.
- `npm run test:e2e -- --project=chromium` passed 7 Chromium tests.
- `/site/` browser smoke verified MIT copy, no fake GitHub link, visible
  "Source coming soon", three studio links, and clean warning/error logs.
- Initial slice verifier Ampere failed only because the feature request
  template needed a public-issue secrecy warning. After the fix, independent
  verifier Laplace returned PASS.
- Product-goal verifier Avicenna returned CONDITIONAL PASS with the accepted
  risks listed above.

## Recommended Next Slice After Loop 25

Start the next major loop with fresh scouts and include the 2026-06-13
dogfood feedback verbatim or in faithful summary. The strongest next slice is:

- Entity Lifetimes / Clip Range v1: add explicit entity in/out semantics or the
  narrower opacity-before-first-keyframe safeguard, update render/animation
  tests, prove no backward/forward leaks, and document the format behavior for
  human and AI authors.

Other high-value candidates:

- Headless Render CLI v1: Node/headless render path for frames, contact sheet,
  and video export that agents and CI can drive.
- Deck Structural Editor v2B: safe delete/reorder/replace/recompose,
  per-slide duration, transition choice, edited-slide preservation, and
  composition without the current cap.
- Scene Doctor v1: app panel plus CLI exit code for mechanical quality checks.
- Timeline-Aware Actors v1: segment behavior or linked entities for carried
  elements across beats.
- Live AI proof: real or local gateway round trip with successful provenance,
  timeout/error UX, and honest no-credential behavior.
- Brand Kit v2: profile import/export, multiple profiles, media palette
  extraction, real font asset handling, or asset library expansion.

## Loop 24 Scout Synthesis

Six Loop 24 scouts reported before implementation:

- PM/Journey Hypatia, Brand/Onboarding Ohm, and Quality/OSS Jason recommended
  Deck Editor v2 because the product-goal verifier named deck editing as the
  top blocker.
- Deck/Editor UX Carver warned that reorder/delete/middle insert/replace are
  not safe without explicit slide ownership because current decks are flattened
  chained scenes.
- Motion/Data Architecture Russell independently recommended proof-first
  continuity helpers plus append-only duplicate beat as the safest small slice.
- AI/Trust Dewey recommended deck preservation/provenance proof and parked live
  gateway proof until a real endpoint exists.
- Final Lead selected the conservative architecture path: no metadata-only
  reorder/delete, no edited-slide cloning claim, and one visible Duplicate beat
  action backed by export proof.

## Loop 24 Selected Slice

Loop 24 selected Deck Duplicate Beat and Continuity Proof v1 because it improves
the deck authoring workflow without lying about the current flattened deck
model.

Implemented scope:

- Added `validatePitchDeckContinuity()` in `src/deck.ts`.
- Added store action `duplicateDeckSlide(slideId)` that appends a fresh
  brand-aware source preset instance for the selected slide.
- Split Slides outline rows into Jump and Duplicate beat controls, with
  duplicate disabled for unknown/imported source templates.
- Extended unit tests and deck e2e to prove Opener/Product/Product continuity,
  autosave, and exported JSON metadata.
- README and import/export trust docs now describe duplicated beats as fresh
  source-preset instances.

Verification:

- Focused units passed: `npm test -- src\deck.test.ts src\state\store.test.ts
  src\engine\sceneSanitizer.test.ts`, 3 files / 28 tests.
- Focused deck e2e passed: `npm run test:e2e -- --project=chromium
  tests/e2e/deck-mode.spec.ts`, 1 Chromium test.
- Final full stack passed: `npm test` 21 files / 123 tests, `npm run lint`,
  `npm run build`, and `npm run test:e2e -- --project=chromium` with 7
  Chromium tests.
- In-app browser smoke verified the visible duplicate-beat deck flow and clean
  browser warning/error logs.
- Independent slice verifier Euler returned PASS.
- Product-goal verifier Harvey returned FAIL, so recursive loops must continue.

## Recommended Next Slice After Loop 24

Start Loop 25 with fresh scouts and prioritize one of Harvey's remaining
world-class blockers:

- OSS/developer trust skeleton v1: add CI, `.github` issue/PR templates,
  `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, truthful package and
  public repo metadata, and replace or clearly label placeholder repo links.
  Harvey named this the cleanest next blocker to close.
- Deck structural editor v2B: canonical slide ownership or source-scene
  recomposition groundwork before reorder/delete/replace.
- Live AI proof: a real/local gateway round trip with successful provenance,
  timeout/error UX, and honest no-credential behavior.
- Brand Kit v2 beyond palettes: profile import/export, multiple profiles, media
  palette extraction, real font asset handling, or a brand asset library.
- Learn-by-doing beyond Pitch deck: guided product reveal, UI callout, or
  export-ready social flow.

## Loop 23 Scout Synthesis

Six Loop 23 scouts reported before implementation:

- PM/Journey Huygens and AI/Trust Copernicus recommended gateway verification
  and provenance receipts because URL presence was still too easy to mistake
  for live AI readiness.
- Deck/Editor UX Fermat recommended recompose-backed deck structure actions and
  warned that edit-loss risk remains high without a canonical slide model.
- Brand/Craft Lagrange recommended single-profile Brand Kit import/export,
  parked because gateway trust had more urgent product honesty impact.
- Onboarding Pauli recommended a Product UI Callout guide, parked because
  learning breadth should not outrun the core deck editor.
- Quality/OSS Lorentz recommended truthful OSS trust scaffolding, parked for a
  later trust loop.

## Loop 23 Selected Slice

Loop 23 selected Gateway Verification and Provenance Receipts v1 because it
closed a misleading trust gap with a small, testable slice.

Implemented scope:

- Added persisted AI provider proof records with gateway URL, provider, request
  id, model, and verification time.
- Changed provider status so playback is a local no-network demo, gateway URL
  presence is configured but not verified, and only matching proof becomes
  verified.
- Added Settings Check gateway, proof save/clear paths, and Assist receipt
  proof for successful gateway responses.
- Extended focused unit coverage and Assist gateway e2e around configured vs
  verified status, proof persistence, gateway checking, and no direct provider
  calls from the browser.
- Updated AI gateway docs and README wording so skipped live smoke is never
  treated as proof.

Verification:

- Focused AI units passed: `npm test -- src\ai\client.test.ts
  src\ai\context.test.ts src\ai\prompts.test.ts`, 3 files / 20 tests.
- Focused Assist gateway e2e passed: `npm run test:e2e -- --project=chromium
  tests/e2e/assist-gateway.spec.ts`, 1 Chromium test.
- Final full stack passed: `npm test` 21 files / 120 tests, `npm run lint`,
  `npm run build`, and `npm run test:e2e -- --project=chromium` with 7
  Chromium tests.
- `npm run test:ai:live` skipped cleanly without required live env vars.
- In-app browser smoke verified the honest configured/not verified path and
  failed Check gateway copy; the missing no-mock endpoint produced an expected
  404 resource error.
- Independent slice verifier Kierkegaard returned CONDITIONAL PASS, accepted by
  Final Lead.
- Product-goal verifier Bohr returned FAIL, so recursive loops must continue.

## Recommended Next Slice After Loop 23

Start Loop 24 with fresh scouts and prioritize one of Bohr's remaining
world-class blockers:

- Deck Editor v2: slide duplicate/delete/reorder with preservation proof. This
  is the verifier's top recommendation and the clearest path from "motion
  sequence with slide markers" toward a credible storyboard/deck editor.
- Live AI proof: a real or local gateway round trip with successful provenance,
  timeout/error UX, and honest no-credential behavior.
- Brand Kit v2 beyond palettes: profile import/export, multiple profiles, media
  palette extraction, real font asset handling, or a brand asset library.
- Learn-by-doing beyond Pitch deck: guided product reveal, UI callout, or
  export-ready social flow.
- OSS/product trust skeleton: CI, `.github`, issue/PR templates,
  `CONTRIBUTING.md`, `SECURITY.md`, real repo URLs, and public metadata.

## Loop 22 Scout Synthesis

Six Loop 22 scouts reported before implementation:

- PM/Journey Linnaeus and Verification/Architecture Anscombe recommended Brand
  Kit Palette Editor v1 as the highest leverage low-risk product slice because
  palette propagation already existed but saved colors were passive.
- Brand/Craft Bernoulli recommended a larger profile/palette foundation. Final
  Lead accepted only the editable one-profile palette subset.
- Deck/Editor UX Mendel recommended deck repeat/preservation proof and warned
  against false metadata-only reorder/delete while deck scenes remain flattened.
- AI/Trust Epicurus recommended no-env gateway provenance hardening, parked
  because it would still not prove live provider behavior without credentials.
- Quality/OSS Poincare recommended an OSS credibility skeleton, parked to keep
  this loop on a visible product workflow.

## Loop 22 Selected Slice

Loop 22 selected Brand Kit Palette Editor v1 because it closed a named Brand
Kit gap with strong tests and browser proof while avoiding a larger profile or
asset-library migration.

Implemented scope:

- Added `normalizeBrandHexColor()` and `sanitizeBrandPalette()` in
  `src/brandKit.ts`.
- Added editable Brand panel palette rows with color picker, text input, remove,
  Add color, From scene, Save palette, Save kit from scene, and Apply kit to
  scene controls.
- Save/apply now uses the edited draft palette, blocks invalid colors, and
  keeps typed rows stable while editing.
- Extended Brand Kit unit coverage and e2e export proof for edited palette
  inheritance through Pitch deck restart and appended Product slide.
- README now describes editable local palettes.

Verification:

- Focused units passed: `npm test -- src/brandKit.test.ts src/state/store.test.ts
  src/ai/context.test.ts src/ai/prompts.test.ts`, 4 files / 29 tests.
- Focused brand e2e passed: `npm run test:e2e -- --project=chromium
  tests/e2e/brand-kit.spec.ts`, 1 Chromium test.
- Final full stack passed: `npm test` 22 files / 120 tests, `npm run lint`,
  `npm run build`, and `npm run test:e2e -- --project=chromium` with 7
  Chromium tests.
- In-app browser smoke at `http://127.0.0.1:5173/` verified palette edit,
  apply status, and clean browser logs.
- Independent slice verifier Pascal returned PASS.
- Product-goal verifier Bacon returned FAIL, so recursive loops must continue.

## Recommended Next Slice After Loop 22

Start Loop 23 with fresh scouts and prioritize one of Bacon's remaining
world-class blockers:

- Deck editor v2: safest next step toward reorder/delete/duplicate/replace or
  recomposition proof without lying about flattened chained scenes.
- Live AI proof: real or locally hosted gateway round trip, provenance receipt,
  timeout/error UX, and honest behavior when no credentials/endpoint are
  configured.
- Brand Kit v2 beyond palettes: multiple local profiles, profile import/export,
  media palette extraction, real font asset handling, or brand asset library.
- Learn-by-doing beyond Pitch deck: guided product reveal, logo reveal, UI
  callout, or export-ready social flow.
- OSS/product trust skeleton: CI, `.github`, issue/PR templates,
  `CONTRIBUTING.md`, `SECURITY.md`, real repo URLs, and public metadata.

## Loop 21 Scout Synthesis

Six Loop 21 scouts reported before implementation:

- PM/Journey Darwin and Onboarding Meitner converged on Guided Pitch Deck First
  Run as the highest user-journey slice because it composes the recent deck,
  brand, Assist, and export work into a first successful path.
- Deck/Editor UX Kepler recommended metadata-only slide editing as the safest
  deck slice and warned reorder/delete/recomposition remain unsafe without a
  canonical slide-to-entity model.
- Brand/Craft Socrates recommended Editable Brand Palette v1 as the smallest
  Brand Kit v2 step, parked because the guide had broader first-run leverage.
- AI/Trust Turing recommended a no-env gateway contract smoke, parked because
  it would still not prove live-provider behavior without credentials.
- Quality/OSS Ramanujan recommended an OSS credibility skeleton, parked because
  product journey depth was selected for this loop.

## Loop 21 Selected Slice

Loop 21 selected Guided Pitch Deck First Run v1 because it improved the most
visible first-run workflow without touching fragile deck recomposition.

Implemented scope:

- Added `src/onboarding/pitchDeckGuide.ts` for local-only guide dismissal and
  progress state.
- Added a compact Slides-panel guide for Pitch deck scenes with Product beat,
  Brand kit, Assist context, and Export handoff steps.
- Routed Product through existing `chainTemplate()`/deck chaining.
- Routed Assist to the Product slide and Export to the existing modal so
  existing context and recommended preset logic are reused.
- Added a command-palette `First Run Guide` command that can reveal the guide
  and start a Pitch deck when needed.
- Reset guide progress on fresh Home/command/restart deck starts while
  preserving explicit dismissal.
- Extended focused unit tests, deck e2e, brand-kit selector scoping, styles,
  and README wording.

Verification:

- Focused units passed: `npm test -- src/onboarding/pitchDeckGuide.test.ts
  src/commands.test.ts src/components/homeGoals.test.ts src/deck.test.ts
  src/ai/context.test.ts`, 5 files / 26 tests.
- Focused deck e2e passed: `npm run test:e2e -- --project=chromium
  tests/e2e/deck-mode.spec.ts`, 1 Chromium test.
- Final full stack passed: `npm test` 21 files / 115 tests, `npm run lint`,
  `npm run build`, and `npm run test:e2e -- --project=chromium` with 7
  Chromium tests.
- In-app browser smoke at `http://127.0.0.1:5173/` verified guide Product ->
  Assist -> Export, Product/Deck Assist chips, HD Product Demo export
  recommendation, progress reset on a fresh deck, and clean browser logs.
- Independent slice verifier Aristotle returned PASS after the reset fix.
- Product-goal verifier Averroes returned FAIL, so recursive loops must
  continue.

## Recommended Next Slice After Loop 21

Start Loop 22 with fresh scouts and prioritize one of Averroes' remaining
world-class blockers:

- Deck editor v2: reorder/delete/duplicate/replace/recompose slide beats with
  metadata/export preservation.
- Brand Kit v2: multiple profiles, editable palettes, real font/assets
  workflow, extraction/import, and apply/reset proof.
- Live AI proof: actual gateway/provider round trip, provenance, timeout/error
  UX, or an honest no-env contract smoke if real credentials remain unavailable.
- OSS/product trust skeleton: `.github`, CI, `CONTRIBUTING.md`, `SECURITY.md`,
  issue/PR templates, real repo URLs, and public metadata.

## Loop 20 Scout Synthesis

Six Loop 20 scouts reported before implementation:

- PM/Journey Mencius recommended Brand Kit profiles plus palette extraction,
  but called Brand Kit the highest-impact current blocker.
- Brand/Craft Confucius recommended active Brand Kit inheritance for template
  starts and deck appends as the smallest visible brand-value slice.
- Deck/Editor UX Halley warned that reorder/delete/recomposition needs a deeper
  canonical deck model and suggested preserving the 40s budget for now.
- Onboarding Hilbert recommended a stateful pitch-deck coach, parked because
  brand propagation compounded the existing deck work more directly.
- AI/Trust Pasteur found no live Motif AI env vars and recommended live-gateway
  hardening only when credentials or a deployable target exist.
- Quality/OSS Euclid confirmed OSS readiness gaps, but release posture was
  parked to avoid mixing public repo cleanup with product workflow changes.

## Loop 20 Selected Slice

Loop 20 selected Brand-aware Template and Deck Starts v1 because it was the
smallest user-visible Brand Kit improvement that compounded Loop 19 decks while
avoiding a larger profile/palette/media migration.

Implemented scope:

- Added `templateSceneWithBrand()` so active Brand Kit state is loaded once per
  incoming template scene.
- Routed normal `loadTemplate()`, `startDeck()`, and `chainTemplate()` through
  that helper.
- Preserved existing deck scenes while applying the active kit only to incoming
  appended slides.
- Avoided the Node-only placeholder-logo canvas path when the saved Brand Kit
  already contains a logo.
- Extended store tests for active-kit propagation through `loadTemplate()`,
  `startDeck()`, and deck-aware `chainTemplate()`.
- Reworked the brand-kit browser e2e to save a kit, restart Pitch, append
  Product, export JSON, and assert palette/background/font/deck labels.
- Documented automatic active-kit inheritance for templates and decks.

Verification:

- Focused units passed: `npm test -- src/state/store.test.ts
  src/brandKit.test.ts`, 2 files / 15 tests.
- Focused brand e2e passed: `npm run test:e2e -- --project=chromium
  tests/e2e/brand-kit.spec.ts`, 1 Chromium test.
- Final full stack passed: `npm test` 20 files / 109 tests, `npm run lint`,
  `npm run build`, and `npm run test:e2e -- --project=chromium` with 7
  Chromium tests.
- In-app browser smoke at `http://127.0.0.1:5173/` verified DeckCo Browser kit
  save, serif/mono controls, Slides restart, Product add, 2 slide markers,
  `Kicker Headline + Hotkey`, and clean browser logs.
- Independent slice verifier Kuhn returned PASS.
- Product-goal verifier Volta returned FAIL, so recursive loops must continue.

## Recommended Next Slice After Loop 20

Start Loop 21 with fresh scouts and prioritize one of Volta's remaining
world-class blockers:

- Pitch deck editor v2: reorder, delete, duplicate, replace/recompose slide
  beats, and clean slide metadata preservation/export.
- Brand Kit v2: multiple profiles, editable palettes, real font names/assets,
  brand asset slots, and extraction/import from uploaded brand files.
- Live AI proof: runnable gateway example, live smoke evidence, error/timeout
  handling, and one verified real generation/edit path if credentials are
  available.
- OSS credibility skeleton: CI, issue/PR templates, `CONTRIBUTING.md`,
  `SECURITY.md`, real repo URLs, and package/public metadata.
- Guided first-run learning around logo reveal, pitch deck, product UI callout,
  and export handoff.

## Loop 19 Scout Synthesis

Six Loop 19 scouts reported before implementation:

- PM/Journey Faraday, Deck/Editor UX Herschel, and AI/Taste Ptolemy converged
  on deck boundary metadata, marker lanes, and slide navigation as the strongest
  next product slice.
- Brand/Craft Feynman recommended Brand Kit v1 profiles/palette/assets, parked
  for a brand-focused loop.
- Onboarding/Learn-by-doing Beauvoir recommended guided pitch-deck/product
  reveal coaching, parked until the deck markers existed.
- Quality/OSS Singer recommended OSS credibility skeleton, public metadata, and
  PNG sequence alpha proof follow-ups, parked to avoid mixing release posture
  with the product workflow slice.

## Loop 19 Selected Slice

Loop 19 selected Deck Boundaries and Navigation v1 because it directly reduced
the most visible Deck v0 blocker without attempting unsafe structural slide
recomposition.

Implemented scope:

- Added optional `scene.deck` pitch slide metadata to the scene schema.
- Added deck helpers for starting and appending pitch deck slides using the
  existing `chainScenes` timing.
- Added `startDeck` and deck-aware `chainTemplate` store paths.
- Added Slides outline, slide count, jump-to-slide buttons, and Timeline slide
  markers.
- Added Assist deck/active-slide context and critique prompt actions.
- Added sanitizer coverage for deck metadata and fallback preservation.
- Extended deck/store/sanitizer/Assist unit tests and deck e2e.
- Updated README and import/export trust docs with honest marker/navigation
  claims.

Verification:

- Focused units passed: `npm test -- src/deck.test.ts src/state/store.test.ts
  src/engine/sceneSanitizer.test.ts src/ai/context.test.ts`, 4 files / 33
  tests.
- Focused deck e2e passed: `npm run test:e2e -- --project=chromium
  tests/e2e/deck-mode.spec.ts`, 1 test.
- Final full stack passed: `npm test`, `npm run lint`, `npm run build`, and
  `npm run test:e2e -- --project=chromium` with 7 Chromium tests.
- In-app browser smoke at `http://127.0.0.1:5173/` verified Home -> Pitch deck
  -> Product add, Opener/Product outline entries and Timeline markers, slide
  ranges, and clean browser logs.
- Independent slice verifier Plato returned PASS.

## Recommended Next Slice After Loop 19

If the post-Loop-19 product-goal verifier returns FAIL, start Loop 20 with fresh
scouts and prioritize the remaining top blockers:

- Brand Kit v1: multiple profiles, palette extraction, asset library, custom
  font/import path, richer brand slots, and better template/deck-wide
  application.
- Deck editor v2: canonical slide list/recomposition model before
  reorder/delete/duplicate, then per-slide timing and structural edits.
- Learn-by-doing onboarding: guided first product reveal or guided pitch-deck
  completion path with state-based prompts and export handoff.
- OSS credibility skeleton: CI, `.github`, issue/PR templates,
  `CONTRIBUTING.md`, `SECURITY.md`, real repo URLs, and package/public metadata.
- AI trust follow-up: live gateway provenance/release gate if real credentials
  or a deployable gateway target are available.

## Loop 18 Scout Synthesis

Six Loop 18 scouts reported before implementation:

- PM/Journey Raman, Export/Interop Banach, and Quality/OSS Gauss converged on
  Export Artifact Proof v1 as the strongest immediate product-trust slice.
- Export/Interop Banach recommended WebM real-download metadata, successful
  MP4/AAC artifact proof, a truthful receipt/docs path, and a reusable artifact
  inspector helper.
- Editor UX / Deck Gibbs recommended deck boundary metadata and marker lanes,
  but that was parked to avoid a second workflow/schema slice in the same loop.
- Brand/Craft Nietzsche recommended Brand Kit profiles, palette extraction,
  and auto-branding deck chains, also parked for a later brand-focused loop.
- AI/Taste Goodall recommended live gateway provenance and taste guard work,
  parked because export proof was the clearest product-goal blocker with a
  deterministic verification path.

## Loop 18 Selected Slice

Loop 18 selected Export Artifact Proof v1 because it directly closed
Descartes' top export blocker without touching app schema or broad product UI.

Implemented scope:

- Added `tests/e2e/artifactInspect.ts` to parse WebM and MP4 metadata needed by
  browser artifact tests.
- Extended `tests/e2e/export-import.spec.ts` with a tiny autosaved scene and
  real browser downloads for WebM and MP4.
- WebM proof saves the `.webm`, parses codec/dimensions/duration/bytes, and
  verifies the receipt.
- MP4 proof saves the `.mp4`, checks WebCodecs H.264/AAC support, parses
  `avc1` video plus `mp4a` audio metadata, and verifies the receipt.
- Parsed metadata JSON is written beside the artifacts in `test-results/e2e`.
- README and `docs/import-export-trust.md` now describe the expanded proof and
  current gateway/playback architecture.

Verification:

- Focused export e2e passed: `npm run test:e2e -- --project=chromium
  tests/e2e/export-import.spec.ts`, 4 tests.
- Final full stack passed: `npm test`, `npm run lint`, `npm run build`, and
  `npm run test:e2e -- --project=chromium` with 7 Chromium tests.
- In-app browser smoke at `http://127.0.0.1:5173/` verified Home goal shelf,
  Pitch deck, Blank canvas, logo upload, and clean browser logs.
- Independent slice verifier Kant returned PASS.

## Recommended Next Slice After Loop 18

If the post-Loop-18 product-goal verifier returns FAIL, start Loop 19 with
fresh scouts and prioritize the remaining top blockers:

- Deck v1: slide boundary metadata/markers first, then reorder/delete/duplicate
  and per-slide timing.
- Brand Kit v1: multiple profiles, palette extraction, asset library, custom
  font/import path, and better template-wide application.
- Learn-by-doing onboarding: guided first product reveal or guided pitch-deck
  flow with state-based prompts and an export handoff.
- OSS credibility skeleton: CI, `.github`, issue/PR templates,
  `CONTRIBUTING.md`, `SECURITY.md`, real repo URLs, and package/public metadata.
- AI trust follow-up: live gateway provenance/release gate if real credentials
  or a deployable gateway target are available.

## Loop 17 Scout Synthesis

Five Loop 17 scouts were spawned before implementation:

- PM/Journey Banach and AI/Trust Archimedes independently recommended AI
  Provider Gateway + Playback v0 as the highest-value trust slice.
- Export/Quality Dalton recommended Export Artifact Proof v1 as the strongest
  runner-up, focused on successful WebM metadata and MP4/AAC artifact proof.
- OSS/Docs Gibbs recommended OSS Credibility Skeleton v0 as a clean external
  trust slice, while acknowledging AI Gateway was the larger product blocker.
- Deck/Editor UX Aquinas did not return usable consensus after the prior
  interruption, so Deck v1 remains a carried product-goal blocker rather than a
  Loop 17 scout consensus item.

## Loop 17 Selected Slice

Loop 17 selected AI Provider Gateway + Playback v0 because it directly closed
the direct-browser-provider-key blocker while keeping the default app usable
without network credentials.

Implemented scope:

- Added `src/ai/provider.ts` with `playback` and `gateway` provider modes.
- Replaced direct browser provider transport with a gateway contract carrying
  scene schema, mode, model, system prompt, user/editor message, and metadata.
- Migrated/ignored legacy `apiKey` settings and removed browser provider-key UI.
- Updated Settings and Assist trust/status copy for playback, gateway ready,
  and gateway missing states.
- Added a committed Playwright gateway e2e proving selected-object edit,
  undo, and no direct provider calls.
- Added `tools/ai-gateway-smoke.mjs` as an opt-in live gateway smoke.
- Documented the gateway contract in `docs/ai-gateway.md`.

Verification:

- Focused AI units: `npm test -- src/ai/client.test.ts src/ai/context.test.ts
  src/ai/prompts.test.ts` passed, 3 files / 15 tests.
- Full units: `npm test` passed, 20 files / 104 tests.
- `npm run lint`: passed.
- `npm run build`: passed.
- E2E: `npm run test:e2e -- --project=chromium` passed, 5 Chromium tests.
- Live gateway smoke skipped cleanly by default.
- In-app browser check showed Settings provider/gateway/model controls, Assist
  `Playback demo ready`, no old key copy, and no browser warning/error logs.
- Independent slice verifier James returned PASS after the hidden stale API-key
  input was removed.

## Recommended Next Slice After Loop 17

Start Loop 18 with fresh scouts and prioritize Descartes' top remaining
blockers:

- Export Artifact Proof v1: successful WebM real-download metadata and
  successful MP4/AAC artifact checks, ideally through committed e2e or a
  deterministic artifact harness.
- Deck v1: real slide boundaries/markers, thumbnails, reorder/delete/duplicate,
  per-slide timing, and a deck critique surface without rewriting the whole
  scene schema unless scouts prove it is necessary.
- Brand Kit v1: multiple profiles, palette extraction, imported/custom font
  assets, asset library, and better template-wide brand application.
- Learn-by-doing onboarding: guided first product reveal or pitch-deck flow
  that teaches by doing without exposing JSON.
- OSS credibility skeleton: CI, `.github`, issue/PR templates,
  `CONTRIBUTING.md`, `SECURITY.md`, real repo URLs, and package/public metadata.

## Loop 16 Scout Synthesis

Five Loop 16 scouts reported before implementation:

- PM/Journey Zeno: recommended Brand Kit v0 as the strongest complement to
  Pitch Deck mode and the best user-visible slice.
- Brand/Craft Averroes: independently recommended one reusable local Brand Kit
  profile with save/apply and undoable scene application.
- AI/Taste Fermat: said AI Provider Gateway remains a top trust blocker, but
  Brand Kit creates valuable context for later AI edits.
- Export/Quality Leibniz: said export-depth is a strong trust slice, but Brand
  Kit is more user-visible after decks.
- OSS/Docs Parfit: said OSS readiness is a real blocker, but Brand Kit should
  beat a docs-only pass for product value.

## Loop 16 Selected Slice

Loop 16 selected Brand Kit v0 because it compounds pitch decks and closes one
named world-class gap without a schema rewrite.

Implemented scope:

- Added `src/brandKit.ts` for profile sanitization, local persistence, logo
  sync, scene capture, and scene application.
- Expanded the old Logo tab into Brand, with name, heading/body font controls,
  saved palette swatches, Save kit from scene, and Apply kit to scene.
- Applying a kit updates scene palette, logo slots, and text fonts as one
  undoable scene edit without changing the global uploaded logo.
- Home/Brand logo upload syncs into the saved local kit.
- Assist context and trust capsule include saved Brand Kit state.
- New-scene AI prompts receive brand defaults without edit-only selection or
  source-template scope.
- Added unit/store/context/command tests and a committed Brand Kit E2E that
  exports JSON after apply and checks actual scene palette/font state.

Verification:

- Focused units: `npm test -- src/brandKit.test.ts src/state/store.test.ts
  src/ai/context.test.ts src/ai/client.test.ts src/ai/prompts.test.ts
  src/commands.test.ts` passed, 6 files / 32 tests.
- Full units: `npm test` passed, 20 files / 103 tests.
- `npm run lint`: passed.
- `npm run build`: passed.
- E2E: `npm run test:e2e -- --project=chromium` passed, 4 Chromium tests.
- In-app browser check at `http://localhost:5173/`: Brand tab save/apply
  showed `Brand kit applied`, saved kit name visible, Timeline visible, and no
  browser warnings/errors.
- Screenshot evidence: `output/playwright/motif-loop16-brand-kit.png`.
- Independent slice verifier Einstein returned PASS after re-checking the
  conditional fixes.

## Recommended Next Slice After Loop 16

Start Loop 17 with fresh scouts and prioritize one of Boyle's top blockers:

- AI Provider Gateway v0: replace direct browser-only Anthropic calls with a
  provider transport layer, gateway/proxy contract, playback mode, honest
  trust labels, and a live/gated provider harness.
- Export success proof: WebM real-download metadata and successful MP4/AAC mux
  artifact checks.
- Deck v1: real multi-slide document model with thumbnails,
  reorder/delete/duplicate, markers, per-slide timing, and deck critique.
- OSS credibility: CI, `.github`, issue/PR templates, `CONTRIBUTING.md`,
  `SECURITY.md`, real repo URLs, and public package/site metadata.
- Brand Kit v1: multiple profiles, palette extraction, custom/uploaded fonts,
  asset library, and better template mapping.
- Learn-by-doing onboarding: guided first product reveal and contextual
  coaching without exposing JSON.

## Loop 12 Scout Synthesis

Four Loop 12 scouts reported before implementation:

- Export/Interop Aristotle: highest-value trust slice is a PNG sequence
  manifest/alpha/receipt E2E, followed by JSON export -> reopen E2E and WebM /
  MP4 metadata checks.
- Quality/OSS Euler: highest-value trust slice is import/export hardening plus
  docs, especially imported image-source safety, visible invalid-import errors,
  JSON round-trip tests, and import/export trust documentation.
- Brand/AI Lorentz: highest-value AI slice is an Assist trust capsule with
  visible context/action chips and no-key onboarding.
- Manual Craft Popper: highest-value craft slice is a Behavior Inspector for
  drift, orbit, pulse, spin, and wobble parameters.

PM/Journey Kepler was closed during the rate-limit pause before returning a
report. Do not invent a PM consensus; spawn a fresh PM/Journey scout at the next
loop start.

## Loop 12 Selected Slice

Loop 12 selected export/import trust because it maps directly to Locke's top
product-goal blocker and had convergence from Export/Interop plus Quality/OSS.

Implemented scope:

- Imported image sources are sanitized before render/export sees them.
- Renderer image/dotimage paths guard against bad image handles.
- Invalid imports reject with an explicit error that the app can show.
- JSON export tests reopen the actual Blob with `parseImportedScene`.
- PNG sequence manifests now include format, kind, filename, transparency,
  frame pattern, source scene metadata, and output fit/scale.
- Added `docs/import-export-trust.md` and `examples/minimal.motif.json`.

## Loop 13 Scout Synthesis

Five Loop 13 scouts reported before implementation:

- PM/Journey Ramanujan: recommended Assist Trust Capsule plus Provider-Flow
  Harness as the best small AI trust slice.
- AI/Taste Hilbert: independently recommended the same slice, with shared
  context helper, visible chips, no-key state, and mocked provider tests.
- Export/Quality Pascal: recommended a committed Playwright export/import
  harness for JSON reopen, WebM, and MP4 fallback.
- Brand/Craft Mencius: recommended Brand Kit v1 with logo, palette, font, and
  template-wide application.
- OSS/Docs Carver: recommended an OSS launch credibility kit with CI,
  contributor docs, issue templates, and placeholder cleanup.

## Loop 13 Selected Slice

Loop 13 selected Assist trust because it maps directly to Huygens' top AI trust
blocker and had convergence from PM/Journey plus AI/Taste.

Implemented scope:

- Assist context creation moved into `src/ai/context.ts`.
- Assist tab now exposes a trust capsule with AI/key status, canvas, template,
  intent, selection, playhead, palette, default ease, sound, recommended export,
  suggested action chips, and a no-key Settings CTA.
- No-key Assist apply opens Settings, shows an inline key error, and does not
  call the provider.
- Mocked provider tests cover no-key preflight, request URL/headers/body/model,
  edit context, new-scene scope stripping, fenced JSON extraction, sanitizer
  handoff, and API error surfacing.
- Selected-object receipts and surviving selection preservation are covered,
  including primary-preserving multi-selection.

Verification:

- Focused tests: `npm test -- src/ai/client.test.ts src/ai/context.test.ts src/ai/prompts.test.ts src/templates/intent.test.ts src/state/store.test.ts` passed, 5 files / 26 tests.
- Full tests: `npm test` passed, 18 files / 93 tests.
- `npm run lint`: passed.
- `npm run build`: passed.
- Browser checks at `http://127.0.0.1:5173/` verified the Assist capsule,
  no-key Settings flow, zero console warnings/errors, and screenshot
  `output/playwright/motif-loop13-assist-trust.png`.

## Recommended Next Slice After Loop 13

Unless the Loop 13 verifier or product-goal verifier finds a sharper blocker,
start the next loop with fresh scouts and prioritize one of these:

- Committed browser export/import E2E harness for JSON reopen through UI, WebM,
  and MP4 fallback, from Pascal.
- Brand Kit v1 with local logo, palette, font, and template-wide application,
  from Mencius.
- OSS launch credibility kit with `.github`, CI, contributor docs, issue
  templates, and placeholder cleanup, from Carver.
- Real hosted/multi-provider AI architecture remains out of scope for Loop 13
  but is still a product-goal blocker unless explicitly deprioritized.

## Loop 14 Scout Synthesis

Five Loop 14 scouts reported before implementation:

- PM/Journey Hegel: ranked a committed browser export/open E2E harness first.
- Export/Quality Dewey: independently ranked the same harness first and
  recommended starting with JSON export -> real download -> real Open import.
- Brand/Craft Wegener: recommended Brand Kit v0 with one active local profile.
- OSS/Docs Confucius: recommended an OSS readiness skeleton with `.github`,
  CI, contributor docs, security guidance, issue templates, and placeholder URL
  cleanup.
- AI/Taste Volta: recommended AI Provider Gateway v0 with direct/proxy/playback
  adapters and a gated live-provider smoke.

## Loop 14 Selected Slice

Loop 14 selected the export/open browser harness because it directly addresses
Carson's export/open trust blocker and had convergence from PM/Journey plus
Export/Quality.

Implemented scope:

- Added `@playwright/test`, `test:e2e`, `test:e2e:ui`, and
  `playwright.config.ts`.
- Added `tests/e2e/export-import.spec.ts`.
- The e2e suite exports a real `.motif.json` download through the Export modal,
  reopens it through the Open file chooser, verifies scene/layer restoration,
  and checks the MP4 fallback error when WebCodecs is unavailable.
- Vitest now excludes `tests/e2e/**`.
- Generated Playwright/local output artifacts are ignored.
- README and import/export trust docs include the new e2e command.

Verification:

- `npx playwright install chromium`: completed.
- `npm run test:e2e -- --project=chromium`: passed, 2 tests.
- `npm test -- src/export/index.test.ts src/export/modalState.test.ts src/state/store.test.ts`: passed, 3 files / 21 tests.
- `npm test`: passed, 18 files / 93 tests.
- `npm run lint`: passed.
- `npm run build`: passed.

## Recommended Next Slice After Loop 14

Unless the Loop 14 verifier or product-goal verifier finds a sharper blocker,
start the next loop with fresh scouts and prioritize one of these:

- AI Provider Gateway v0: direct/proxy/playback transport abstraction, honest
  trust labels, and a gated live-provider smoke, from Volta and Harvey.
- Brand Kit v0/v1: one active local profile with logo, palette, heading/body
  font, apply-to-scene/template, and undo coverage, from Wegener and Harvey.
- Extend the committed Playwright harness to WebM real-download metadata and
  successful MP4 audio/AAC capability checks, from Dewey and Harvey.
- OSS readiness skeleton: `.github`, CI, contributor docs, security guidance,
  issue templates, PR template, and placeholder URL cleanup, from Confucius and
  Harvey.

## Loop 15 Scout Synthesis

Five Loop 15 scouts reported before implementation:

- PM/Journey Anscombe: recommended Deck Mode v0 / Pitch Deck Builder as the
  highest user-excitement slice after the user's deck-mode request.
- Editor UX Sagan: recommended a Home Pitch deck goal plus first-class Slides
  sidebar tab, explicitly labeling it as timeline sequencing.
- Motion Engine/Export Nietzsche: confirmed the current single `Scene` plus
  `chainTemplate()` / `chainScenes()` architecture can support v0 without a
  schema rewrite, while warning about the 40s cap and cue-shift depth.
- AI/Taste Ampere: recommended deterministic deck metadata and curated pitch
  roles, with later Deck Coach / AI critique ideas.
- Quality/OSS Lovelace: recommended browser E2E for the visible deck journey
  and tests for deck template IDs, goal routing, and chain behavior.

## Loop 15 Selected Slice

Loop 15 selected Pitch Deck / Slides v0 because it directly answered the user's
new product idea and all scouts agreed it was feasible using existing Motif
primitives.

Implemented scope:

- Added `src/deck.ts` deterministic slide metadata for Opener, Problem,
  Product, Traction, and Close using existing animated templates.
- Added a Pitch deck Home goal that opens the Kicker Headline opener and lands
  in the Slides workspace.
- Added a first-class Slides sidebar tab with a duration/layer receipt, Start
  pitch deck action, and Add slide buttons wired to `chainTemplate()`.
- Added command-palette discovery for deck/pitch/presentation keywords.
- Added focused tests for deck metadata, Home goal routing, command search, and
  store-level slide chaining.
- Added `tests/e2e/deck-mode.spec.ts` covering Home -> Pitch deck -> Add
  Product slide -> duration growth.
- Documented Pitch decks and the expanded e2e coverage in README.

Verification:

- Focused units: `npm test -- src/deck.test.ts src/components/homeGoals.test.ts
  src/commands.test.ts src/state/store.test.ts` passed, 4 files / 19 tests.
- Full units: `npm test` passed, 19 files / 97 tests.
- `npm run lint`: passed.
- `npm run build`: passed.
- E2E: `npm run test:e2e -- --project=chromium` passed, 3 Chromium tests.
- In-app browser check at `http://localhost:5173/`: Home Pitch deck opened
  Slides, adding Product changed duration 7.5s -> 13.5s, scene name became
  `Kicker Headline + Hotkey`, Product showed `Added`, Timeline stayed visible,
  and browser logs had no warnings/errors.
- Screenshot evidence: `output/playwright/motif-loop15-deck-mode.png`.
- Independent slice verifier Kant returned PASS.

## Recommended Next Slice After Loop 15

Unless the Loop 15 product-goal verifier finds a sharper blocker, start the
next loop with fresh scouts and prioritize one of these:

- Brand Kit v0/v1: strongest complement to pitch decks, with one active local
  profile, logo, palette, heading/body fonts, apply-to-scene/template, and undo
  coverage.
- AI Provider Gateway v0: direct/proxy/playback transport abstraction, honest
  trust labels, and a gated live-provider smoke.
- Extend committed export E2E to WebM real-download metadata and successful MP4
  audio/AAC capability checks.
- OSS readiness skeleton: `.github`, CI, contributor docs, security guidance,
  issue templates, PR template, and placeholder URL cleanup.
- Deck v1 only after core blockers are weighed: slide markers/navigator,
  per-slide boundaries, reorder/delete, deck critique, and export/share
  affordances.

## Prior Recommendation Now Implemented

The previous recommendation was an export/import trust slice:

- Add JSON export -> `parseImportedScene` round-trip tests that inspect the
  actual Blob produced by `exportJSON`.
- Add store-level import/open/save boundary coverage for reopened Motif JSON.
- Strengthen PNG sequence manifest metadata and tests so exported frame
  archives are easier to verify and integrate.
- Browser-check the Export modal behavior again after changes.

This slice maps directly to Locke's top stop blocker and is small enough to
ship with strong evidence.

## Loop 12 State

Loop 12 resumed after the rate-limit pause and implemented the selected
export/import trust slice. Raman returned CONDITIONAL PASS for the slice, which
Final Lead accepted after adding a stronger Playwright real-download
PNG-sequence ZIP/alpha/manifest smoke. Huygens then returned product-goal FAIL,
which drove Loop 13.

Spawned Loop 12 scouts:

- PM/Journey Kepler (`019ebdc8-8d3e-7d90-9252-31c20a8e1f5a`)
- Export/Interop Aristotle (`019ebdc8-9006-7292-92a3-4d6a85bedc58`)
- Brand/AI Lorentz (`019ebdc8-90a3-7383-81bf-7a4fa7ac19e5`)
- Manual Craft Popper (`019ebdc8-9125-7301-8a5f-d3a4595102c1`)
- Quality/OSS Euler (`019ebdc8-927f-7bc1-84e0-b0d32b29bec9`)

## Loop 13 State

Loop 13 implemented the Assist trust capsule and mocked provider-flow harness.
Hypatia returned PASS after Final Lead fixed the primary-selection edge case.
Carson then returned product-goal FAIL, so Loop 14 must continue later.

## Loop 14 State

Loop 14 implemented the committed export/open browser E2E harness. Darwin
returned CONDITIONAL PASS, then Final Lead fixed the artifact-hygiene risk by
ignoring `output/` and rerunning the full gates. Darwin re-checked and returned
PASS. Harvey then returned product-goal FAIL, so Loop 15 must continue later.

## Loop 15 State

Loop 15 implemented Pitch Deck / Slides v0. Kant returned PASS for the scoped
slice. Cicero returned product-goal FAIL, so Loop 16 must continue with fresh
scouts.

## Loop 16 State

Loop 16 implemented Brand Kit v0. Einstein returned PASS for the scoped slice
after Final Lead fixed the initial conditional risks. Boyle returned
product-goal FAIL, so Loop 17 must continue with fresh scouts.

On the next loop, spawn a fresh multi-agent scout set and include this brief in
their prompts.
