# Marketing Deck — Loop Brief & Handoff

Durable feedback handoff for the Motif launch-film loop. The Project Management
agent reads this FIRST every loop: if there is feedback / QC notes / a failed
verification verdict below, start from it; otherwise direct the team toward the
goal.

This is a **deliverable** loop (make a film with Motif), distinct from the
product-dev loops in `AGENT_LOOP_LEDGER.md` / `AGENT_NEXT_LOOP_BRIEF.md`.

## Mission

Produce a **world-class 30–60s animated launch film** built with Motif's **pitch
deck** feature, explaining what Motif is, how it's being built, and its progress
so far. It must look and feel like it came from a frontier lab / hyperscaler
(OpenAI / Anthropic launch-film grade). Everything on screen is rendered by the
Motif engine — the film is itself a proof of the tool.

## What the film must say (narrative pillars)

1. **What Motif is & who it's for.** A motion studio for builders. Product-video-
   grade animation that lets small teams compete with the big labs.
2. **The Fable gift.** Fable made beautiful designs. We wanted to capture that
   power and give it away free — before it left our plans. That happened sooner
   than we thought. (Tone: gracious, a little wistful, generous — not bitter.)
3. **Built with loops.** Motif is built on recursive self-improvement loops.
   Show the accumulating progress across iterative cycles.
4. **Meta payoff.** Even this film was made by recursive loops, in Motif. Land:
   **Coming soon · Open source · A web app · Free forever.**

Viewer should leave motivated, excited, intrigued to see more. This sells the tool.

## Creative guardrails (taste skill — non-negotiable)

- House style: **TECH** (OpenAI/Anthropic launch-film) as the spine — near-black
  `#060607`→`#131318` radial bg, off-white `#F2F2F2`, ONE warm accent **coral
  `#D97757`** (Motif's signature). A WARM beat is allowed for the Fable pillar.
- Anti-slop hard bans: no purple-on-dark cliche, no neon, no pure #000/#fff, no
  em/en-dashes in on-screen text, no placeholder slop / fake stats / version labels.
- Motion taste: staggered motivated entrances (0.2–0.5s), no linear on entrances,
  resolve by ~55% then living hold (drift/pulse/orbit on resting elements),
  4–9 entities per beat, generous negative space, one focal element per beat.
- Type: `sans` (Inter) for headlines, `mono` for technical captions/labels.

## Deliverable & tooling

- Scene file (the deliverable): `marketing/motif-launch.motif.json` — a single
  Motif `Scene` with `deck` slide-boundary metadata. Authored as native Motif
  JSON (the tool's document format), validated through the real engine/sanitizer.
- Duration target: ~35–45s. NOTE: `chainScenes` auto-chaining caps at 40s, so the
  film is hand-authored on one timeline (full control) while carrying `scene.deck`
  pitch metadata for the deck feature.
- Render/verify pipeline (orchestrator-run):
  - `tools/frame-saver.mjs` (port 9009) bridges browser→disk.
  - A `preview_eval` filmstrip fetches the scene, renders M timestamps through
    `renderScene`, tiles a **contact sheet**, and POSTs the PNG to
    `marketing/frames/contact-sheet-loopN.png`.
  - QC + verification agents `Read` the contact sheet + scene JSON to judge.

## Loop protocol (per the marketing-manager spec)

1. **PM**: read this file. Feedback present → start there. Else direct toward goal.
2. **Creative design** (taste skill): turn direction into a vivid beat-by-beat vision.
3. **Animation creation**: author the `.motif.json` using ONLY Motif primitives.
4. **Render** (orchestrator): contact sheet to `marketing/frames/`.
5. **QC**: readability / craft / correctness. Pass → verify. Fail → notes below.
6. **Loop verification**: strict world-class rubric. Pass → done. Fail → notes below.

## World-class rubric (verification agent — be brutally strict)

A PASS requires ALL of:
- **Narrative**: all 4 pillars land clearly and in a motivated order; a viewer with
  no context understands what Motif is and why it matters by the end.
- **Legibility**: every word is readable at its moment — safe margins, contrast,
  dwell time (no headline on screen < ~1.2s), no overlap/collision.
- **Craft**: staggered motivated motion, no frozen holds, coherent palette (one
  accent), no slop tells, deliberate negative space, frontier-lab polish.
- **Deck integrity**: `scene.deck` slides map to real timeline ranges; beats read
  as distinct slides with clean transitions.
- **Pacing**: every beat earns its time; resolves then breathes; clean loop point.
- **Proof-of-tool**: the film visibly demonstrates Motif's range (not one trick).

If ANY fails → FAIL with specific, actionable notes. "Looks nice" is not a pass.

---

## Loop history & current feedback

### Loop 1 — status: COMPLETE → FAIL (proceed to Loop 2)
- PM direction: First pass to the full mission; TECH spine + WARM Fable beat; ~40s.
- Built: `motif-launch.motif.json`, 42 entities, 6 deck slides, 40s. Validated
  (0 errors), sanitizer 0 drops, 400 frames render clean. Contact sheets:
  `frames/contact-sheet-loop1.jpg`, `frames/legibility-loop1.jpg`.
- **QC verdict: FAIL.** **Verification verdict: FAIL.** Both independent.
- Architecture APPROVED by both (do not re-vision). Failures are execution.

**PRESERVE (do not regress):** the coral protagonist through-line (hero-1..hero-6);
Beat 3 paper world (coral blob + sage/slate multiply satellites + serif headline);
Beat 4 loop-ladder; all crisp sans headlines; palette/anti-slop discipline; living
holds; clean deck metadata. Three beats are already shippable (B3, B4, the through-line).

### Loop 2 — status: QUEUED. Vision approved; execute these fixes (priority order)

P0 — **Wordmark (Beats 1 & 6).** The resting `dottext` "Motif" reads dotty/loading-
state — disqualifying (it's the brand). Keep dottext for the ASSEMBLE (progress
0→1), then crossfade into a crisp `text` "Motif" (sans, weight 700, fill #F2F2F2,
same x/y/size) for the hold. Dots resolve INTO the solid mark.

P0 — **Caption legibility (dark-bg only).** b1/b2/b4/b5 captions + b6-promise are
#6E6E73 at 28–30px = sub-threshold. Bump fills to ~#9AA0A8 (~5:1) and sizes +~20%
(→34). The promise line is the CTA: brightest (#E6E6EA or coral keywords), size →34,
lift off the floor, and stage the 4 promises as a 0.15s staggered cascade (4 entities),
not one typed run-on. DO NOT touch b3-caption (dark-on-paper, already correct).

P0 — **Pacing/dwell.** Every caption gets ≥1.5s of FULLY-typed hold before its beat
starts exiting. Re-time exits so no beat fades while its primary copy is mid-animation
(esp. b3-caption "free, before it left our plans"; b5-caption "this film included").

P1 — **Beat 1 hierarchy.** Wordmark must be the hero of the hold: lift it (y~560–600),
full crisp weight; make the ring/core supporting (radius 290→~210, opacity 0.92→~0.6)
so there's one center of gravity — brand first, system framing it. (hero-6 also must
not float mid-glyph in B6: rest the coral accent clear of the letters, or make it the
deliberate dot on the "i".)

P1 — **Beat 5 ghosts.** Kill the muddy brown: drop b5-ghost-blob opacity 0.3→~0.14 and
shrink, or cut b5-ghost-blob + b5-ghost-ring entirely; keep only a faint dotgrid + one
giant as texture so the center ring/core/hero is the sole focal point. Ghosts = memory.

P1 — **Fable gift gesture (pillar 2 lands as a claim, not a gift).** Make "giving away"
VISUAL: as "free, before it left our plans" types, the coral blob releases a small coral
point that drifts up and out of frame, and the sage/slate satellites gently part. Hold
the paper beat ~1s longer — it's the emotional center.

P2 — **Loops accumulation (pillar 3 implies, doesn't show).** Make progress visibly
accumulate: rings build one-per-~0.4s with a coral node lighting on each ring's
completion (hero deposits a node as it climbs) so "each cycle ships the next" is shown.

P2 — **Clean loop.** End on a composition that rhymes with the opening (hero contracts
toward the opening point) so a wrap/replay doesn't hard-jump.

Duration may grow to ~42–44s with the added holds; update deck slide ranges to match.

### Loop 2 — status: COMPLETE → **PASS** (goal met; loop ended)
- Built on the approved vision; 43s, 49 entities, 6 deck slides. All Loop 1 craft
  blockers resolved (crisp wordmark crossfade, brighter captions, staged promise
  cascade, Beat 1 hierarchy, ghosts cut, Fable gift gesture, loop-ladder accumulation).
- Final-Lead fixes after independent review caught a stray-coral defect CLASS
  (never-fading protagonist relay + engine first-keyframe backward-leak):
  faded hero-2/hero-3-point/hero-3-blob/hero-4/hero-5 at their handoffs; added
  leading opacity-0 keyframes to hero-3-point, b1-title, b6-title. Proven clean by
  `tools/coral-audit.mjs` (one coral accent per hold; clean opener + close) and by
  render. Polished the Fable emotional line (b3-caption 26→30px).
- **Independent QC: PASS. Independent Loop Verification: PASS** — "could ship today
  as a real frontier-lab launch film," all 6 rubric items pass, all 4 pillars land.
- Deliverable: `marketing/motif-launch.motif.json`. Proof: `frames/FINAL-contact-sheet.jpg`.
- Remaining notes are OPTIONAL/non-blocking (close-row optical centering; hero-6
  rest position) — explicitly not gated.

### Loop 3 — Clarity pass (first-time-viewer comprehension) — status: IN PROGRESS
- New user goal: the film must make **complete sense to someone seeing it for the
  first time**, with zero insider context. Craft/visuals already PASSED — this is a
  COPY/narrative pass ONLY. Do not regress visuals/motion/palette/timing/exports.
- **User decision on Beat 3 (Fable): DROP Fable entirely.** Remove "Fable" and
  "before it left our plans." Tell only the universal truth: world-class design
  capability, given away free to everyone. Keep the warm paper beat's look + the
  coral gift-point gesture.
- Confusing lines to rewrite for cold legibility (others stay):
  - B2 line 2 "product video grade, without the lab" -> self-explanatory (studio-
    grade / launch-grade motion without needing a studio or big team).
  - B3 all lines -> drop Fable; the "free gift / generosity" beat in plain warm words.
  - B4 "Built on loops" / "each cycle ships the next" -> make the "Motif improves
    itself, every cycle" (recursive self-improvement) meaning unmistakable.
  - Keep B1 ("Motif" / "a motion studio for builders"), B5, B6 (already clear).
- Target self-contained narrative a cold viewer should be able to retell:
  (1) Motif is a motion studio for builders -> (2) studio-grade motion for small
  teams -> (3) world-class design, free for everyone -> (4) and it improves itself
  every cycle -> (5) everything you just saw was Motif, this film included ->
  (6) Motif. Coming soon. Open source. Free forever.
- Verification = COLD READ: an agent given NO backstory must narrate the film and
  confirm every line makes sense; FAIL on any line needing outside context.

**Loop 3 outcome — PASS (goal met).** Final copy (all cold-legible, no insider refs):
B1 "Motif / a motion studio for builders"; B2 "Made for small teams / studio-grade
video, no studio needed"; B3 "World-class design / yours to make / free, and open to
all"; B4 "Motif improves itself / version after version"; B5 "Everything you just saw
was Motif / this film included"; B6 "Motif / Coming soon . Open source . A web app .
Free forever".
- Fixed across the loop: dropped Fable + "the lab" + ambiguous "loops"; B4 names the
  subject ("Motif", not "It") and the headline trimmed to 74px to clear the ladder;
  B3 text shifted to x1075 to clear the ring/satellites; close separators raised to
  the mid-line so they read as dividers not periods.
- 3 cold-read passes: first two FAILed (Fable residue, "It"/contradiction, B3 overlap);
  final scoped cold read PASSED — every line CLEAR, message unambiguous, "could explain
  it to a friend without hedging."
- Re-exported video with new copy: motif-launch-1080p.mp4 / -720p.mp4 (Motif's own
  exportMP4, H.264 + AAC). Deliverable + brief updated.
- Open user choice (not blocking): "for builders" — two cold readers found it slightly
  insider; kept as deliberate brand voice (clarified by "small teams" next beat).

### Loop 4 — Agent-loop centerpiece + sound + meta fix — status: COMPLETE → PASS
Three user asks:
1. **B5 meta line was circular** ("Everything you just saw was Motif / this film
   included" — the film is all they saw). FIXED -> "Made with Motif / by the same
   loop": non-circular proof that ties to the new agent-loop beat. Cold-read confirmed.
2. **Sound — typing was silent.** The auto-soundtrack DOES derive per-character ticks,
   but the film overflows `MAX_CUES=120` (282 cues pre-cap) and `restrain()` kept the
   loudest, dropping all caption ticks but b1's. FIXED via `tools/sound-pass.mjs`: baked
   explicit ticks (12/caption @ vol 0.34) onto all 5 typewriter captions; verified all
   60 survive `effectiveCues`. Every typing reveal now ticks. (Levels tunable on a listen.)
3. **Beat 4 rebuilt into the AGENT-LOOP centerpiece** (~22.4-32.4s, lightly labeled per
   user choice): orchestrator core fans out 5 spokes -> ring of 5 labeled nodes
   (plan/build/review/verify/ship) -> coral "prompt" token hops node-to-node with
   per-node flashes (agents prompting agents) -> pentagon loop trail -> 3 accelerating
   laps with core accumulation. Headline "A loop of agents" / caption "each lap ships an
   improvement". A concrete example of looping agents + shows the app always improving.
- Film 43s -> 47.4s; B5/B6 retimed (+2.9/+3.5s); deck slides updated (B4 "Agent loop",
  B5 "Proof"). Independent verification PASS (required headline/label overlap fix and the
  name-"agents" improvement both applied post-review).
- Re-exported motif-launch-1080p.mp4 (8.1MB) / -720p.mp4 (5.5MB), 47.4s, with the
  typing soundtrack. Build helpers: tools/sound-pass.mjs, tools/coral-audit.mjs.

### Loop 5 — Agent-loop story + meta decouple (copy pass)
User clarified the intent. Applied via `tools/apply-copy.mjs`:
- Beat 4 thesis now tells the real story: headline (two lines) "Write loops, / not
  prompts" + caption "Motif's agents, building 24/7" (Motif began as / runs on a loop
  of agents iterating nonstop; "write loops not prompts" is the philosophy the visual
  exemplifies). The agent-loop visual is unchanged.
- Beat 5 DECOUPLED from the loop: the reveal is the TOOL made the film, not the agent
  loop ("by the same loop" was a false connection — the loop builds Motif, the film was
  made WITH Motif). Caption "by the same loop" -> "every frame" ("Made with Motif /
  every frame"). Re-baked b5-caption ticks (now "every frame").
- Re-validated (0 errors, 47.4s, 62 entities), re-exported both MP4s.
