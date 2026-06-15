# Contributing to Motif

Motif is a local-first motion studio built with Vite, React, TypeScript, a deterministic canvas renderer, and JSON scene documents. Keep changes small, verifiable, and honest about what is proven.

## Setup

```sh
npm install
npm run dev
```

Open `http://localhost:5173`.

## Verification

Run the focused tests for the area you touched, then use the full stack before opening a PR:

```sh
npm test
npm run lint
npm run build
npm run test:e2e -- --project=chromium
```

Useful focused routes:

- Scene schema, sanitizer, renderer, or import/export: `npm test -- src/engine/sceneSanitizer.test.ts src/export/index.test.ts`
- Deck workflows: `npm test -- src/deck.test.ts src/state/store.test.ts` and `npm run test:e2e -- --project=chromium tests/e2e/deck-mode.spec.ts`
- AI gateway and Assist: `npm test -- src/ai/client.test.ts src/ai/context.test.ts src/ai/prompts.test.ts` and `npm run test:e2e -- --project=chromium tests/e2e/assist-gateway.spec.ts`
- Brand Kit: `npm test -- src/brandKit.test.ts src/state/store.test.ts` and `npm run test:e2e -- --project=chromium tests/e2e/brand-kit.spec.ts`

The live AI smoke is opt-in:

```sh
npm run test:ai:live
```

Without `MOTIF_LIVE_AI=1` and `MOTIF_AI_GATEWAY_URL`, it should skip cleanly. A skipped live smoke is not live-provider proof.

## Architecture Map

- `src/engine/`: scene types, sanitizer, renderer, animation, audio, sequence composition, and export-time geometry.
- `src/state/`: Zustand editor state, undo/redo, autosave, project boundaries, and user actions.
- `src/templates/`: bundled templates and template intent metadata.
- `src/components/`: editor UI, Home, Sidebar tabs, Timeline, modals, and canvas interaction.
- `src/ai/`: prompt construction, gateway/playback provider contract, Assist context, and provider proof.
- `src/export/`: JSON, PNG, PNG sequence, WebM, MP4, artifact planning, and export presets.
- `tests/e2e/`: browser-only trust flows for export/import, decks, Brand Kit, and AI gateway.
- `docs/`: trust contracts for AI gateway and import/export behavior.

## PR Expectations

- Prefer scoped slices over broad rewrites.
- Use the existing scene schema and store actions before adding new abstractions.
- Preserve user data boundaries: no provider keys in the browser, no committed autosave data, and no private assets.
- Update docs when user-facing behavior, trust claims, setup, or verification changes.
- Include exported `.motif.json`, screenshots, or artifact metadata when they make a bug or trust path easier to inspect.

## Generated Files

Do not commit `dist/`, `output/`, `playwright-report/`, `test-results/`, local logs, or `.env` files. `.env.example` is allowed for documented non-secret variables.
