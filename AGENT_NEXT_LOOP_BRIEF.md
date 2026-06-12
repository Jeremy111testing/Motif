# Agent Next Loop Brief

This file is the recursive feedback handoff for Motif's multi-agent sprint.
Every new major loop should read this file before spawning scouts, and each
scout prompt should include the current review pressure below.

## Loop Protocol

1. Start every major loop by spawning multiple fresh subagents with disjoint
   roles. Do not begin a new loop with only one agent.
2. Ask those agents to identify high-value feature candidates for Motif's
   mission before recommending a scoped slice.
3. Include the latest slice-verifier risks and latest product-goal verifier
   blockers in those scout prompts.
4. Choose one small shippable slice that directly improves user value or trust.
5. Verify with focused tests, full tests when practical, `npm run lint`,
   `npm run build`, and browser checks at `http://127.0.0.1:5173/` for any
   meaningful UX change.
6. After the slice ships, spawn an independent slice verifier that did not
   implement the work.
7. Before the next loop starts, spawn a separate product-goal verifier asking:
   "Is Motif now world class against the full mission rubric?"
8. Stop recursive loops only if the product-goal verifier returns PASS. If it
   returns CONDITIONAL PASS, the Final Lead must explicitly accept the named
   risks. If it returns FAIL, carry its blockers into the next loop's scout
   prompts and continue.

## Latest Accepted Slice Risks

From Loop 11 verifier Turing:

- This folder is not a Git repository, so exact diff/provenance proof is weak.
- Saved template-derived scenes retain `sourceTemplateId` in the current
  session after Save; reopened saved projects clear it.
- Dead `TemplatesModal` code still uses direct `setScene`, though it is not
  rendered or reachable from `App`.

## Latest Product-Goal Verdict

Verifier Locke returned FAIL after Loop 11. Motif is not yet world class.

Checks that passed:

- `npm test`
- `npm run lint`
- `npm run build`
- Browser smoke for Home, Product UI handoff, Export recommendation, Assist
  tab, and console health

Stop blockers to carry into the next scouts:

- Export trust: add real browser export E2E checks for MP4 audio, WebM, PNG
  sequence alpha/manifest, JSON reopen, artifact metadata, and fallback
  behavior.
- Brand system: move beyond logo plus palette into brand kits, fonts, media
  slots, and template-wide brand application.
- AI trust: prove provider/model behavior with mocked or live-safe regression
  tests, visible Assist affordances, and no-key onboarding clarity.
- Manual craft: close gaps around behavior inspection, bounds/edge alignment,
  click-to-place, multi-edit common properties, and template packs.
- OSS readiness: add contributor docs, examples, browser-support notes, and
  placeholder cleanup.

## Recommended Next Slice

Unless fresh scouts find a sharper blocker, prefer an export/import trust slice:

- Add JSON export -> `parseImportedScene` round-trip tests that inspect the
  actual Blob produced by `exportJSON`.
- Add store-level import/open/save boundary coverage for reopened Motif JSON.
- Strengthen PNG sequence manifest metadata and tests so exported frame
  archives are easier to verify and integrate.
- Browser-check the Export modal behavior again after changes.

This slice maps directly to Locke's top stop blocker and is small enough to
ship with strong evidence.

## Loop 12 State

Loop 12 was started but paused before implementation because the scout agents
had not reported before the rate-limit stop window.

Spawned Loop 12 scouts:

- PM/Journey Kepler (`019ebdc8-8d3e-7d90-9252-31c20a8e1f5a`)
- Export/Interop Aristotle (`019ebdc8-9006-7292-92a3-4d6a85bedc58`)
- Brand/AI Lorentz (`019ebdc8-90a3-7383-81bf-7a4fa7ac19e5`)
- Manual Craft Popper (`019ebdc8-9125-7301-8a5f-d3a4595102c1`)
- Quality/OSS Euler (`019ebdc8-927f-7bc1-84e0-b0d32b29bec9`)

On resume, first try collecting these reports. If they are unavailable or stale,
spawn a fresh multi-agent scout set and include this brief in their prompts.
