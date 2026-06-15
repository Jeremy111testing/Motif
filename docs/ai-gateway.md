# AI Gateway Trust Contract

Motif's browser client does not send provider API keys or direct-provider
headers. Assist uses one of two modes:

- `playback`: a local deterministic demo provider for no-network editing and
  regression tests.
- `gateway`: a Motif AI gateway endpoint. The browser posts the scene prompt,
  system prompt, model id, mode, and context metadata. Provider credentials live
  on that gateway.

## Request

`POST /api/motif/ai/scene`

```json
{
  "schema": "motif.ai.scene.v1",
  "mode": "edit",
  "model": "gateway-default",
  "system": "...",
  "message": "CURRENT SCENE...",
  "metadata": {
    "source": "motif-web",
    "context": {}
  }
}
```

## Response

The gateway may return a scene directly:

```json
{
  "schema": "motif.ai.scene.response.v1",
  "provider": "example",
  "requestId": "req_123",
  "scene": {}
}
```

Or model text containing fenced or raw scene JSON:

```json
{
  "schema": "motif.ai.scene.response.v1",
  "provider": "example",
  "requestId": "req_123",
  "text": "```json\n{}\n```"
}
```

Motif sanitizes either response before it reaches the editor.

## In-app proof

A configured gateway URL is not treated as live-provider proof by itself. Until
Motif receives a successful gateway response, Settings and Assist label the
endpoint as configured but not verified.

Two paths can verify the current browser session:

- Settings -> Check gateway posts a tiny connection-test request to the
  configured endpoint.
- A successful Assist generation or edit records the returned `provider` and
  `requestId` in the visible receipt.

Playback mode is intentionally labeled as local and no-network. It is useful
for demos and regression tests, but it is not live AI proof.

## Verification

- `npm test -- src/ai/client.test.ts src/ai/context.test.ts src/ai/prompts.test.ts`
- `npm run test:e2e -- --project=chromium tests/e2e/assist-gateway.spec.ts`
- `npm run test:ai:reference` starts the deterministic reference gateway and
  proves the Motif gateway contract through a real local HTTP endpoint.
- `npm run test:ai:live` skips by default. Set `MOTIF_LIVE_AI=1` and
  `MOTIF_AI_GATEWAY_URL` to run a controlled live gateway smoke. A skipped live
  smoke is not live-provider proof.

`npm run test:ai:reference` is the no-credential proof path for CI and agent
review loops. It starts `tools/reference-ai-gateway.mjs`, then runs the same
smoke command against `http://127.0.0.1:<port>/api/motif/ai/scene`. The smoke
posts three requests: a Settings-style connection check, a new-scene generation
request, and a selected-object edit request. Each response must include
`provider`, `requestId`, and a usable scene or JSON scene text.

To run the reference gateway manually:

```sh
node tools/reference-ai-gateway.mjs --port 8787
```

Then configure Motif Settings with:

```text
http://127.0.0.1:8787/api/motif/ai/scene
```

Proof categories are intentionally separate:

- Playback mode proves the no-network local demo path only.
- The Playwright gateway test proves browser UI wiring and direct-provider
  request blocking.
- The reference gateway proves the full Motif gateway contract over real local
  HTTP without provider credentials.
- `test:ai:live` proves a controlled external gateway only when
  `MOTIF_LIVE_AI=1` and `MOTIF_AI_GATEWAY_URL` are set and the gateway returns
  non-empty `provider` and `requestId` values.

## Security Notes

- Do not put direct provider API keys in the browser, `.motif.json` files,
  screenshots, bug reports, or exported artifacts.
- Gateway operators are responsible for server-side provider credentials,
  provider request logging, rate limits, and redaction.
- Log `provider`, `requestId`, status, and timing when useful, but redact scene
  text, private assets, provider keys, and user project data before sharing
  diagnostics.
- `MOTIF_LIVE_AI=1` should only be used when `MOTIF_AI_GATEWAY_URL` points at a
  gateway you control. The optional `MOTIF_AI_MODEL` selects the model id sent
  to that gateway.
- Playback mode and skipped live smoke runs are deterministic/local proof only,
  not evidence that a hosted provider is available.
