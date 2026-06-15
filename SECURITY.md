# Security Policy

Motif is currently a local-first project and does not publish an official security contact or response SLA. Until a public repository and private advisory channel exist, report security-sensitive issues through the private channel by which you received access to the project.

Do not post provider keys, private project files, exploit details, or user data in public issues or PRs.

## Scope

Security-sensitive areas include:

- `.motif.json` import sanitization and unsafe image/source handling.
- Export paths that read images, audio, canvas frames, or generated files.
- AI gateway configuration, provider proof, and any code that could expose server-side provider credentials.
- LocalStorage data such as autosave, Brand Kit, provider settings, and project shelves.
- Build, CI, and dependency configuration.

## AI Provider Secrets

Motif's browser client must not hold direct provider keys. Provider credentials belong on a gateway controlled by the operator. The browser sends scene context and prompts to the configured gateway and records returned `provider` / `requestId` proof after successful responses.

If you run a gateway, redact provider keys, prompt payloads, and project data from logs before sharing diagnostics.

## Reporting Guidance

When reporting privately, include:

- A short impact summary.
- Reproduction steps.
- Browser/OS/runtime details.
- A minimal safe `.motif.json` or patch when useful.
- Whether the issue affects local-only use, imported files, exported artifacts, or a configured gateway.

Avoid destructive proof-of-concept steps unless explicitly requested by the maintainer.
