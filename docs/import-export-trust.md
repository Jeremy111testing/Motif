# Import and Export Trust

Motif scenes are editable `.motif.json` files rendered by the same deterministic
canvas engine used for preview and export. This page documents the current trust
contract for builders sharing files, reopening work, and handing exported frames
to other tools.

## Import Safety

- Imports must contain a scene object with an `entities` array.
- Scene dimensions, duration, frame rate, colors, entity `in`/`out` clip
  ranges, keyframes, behaviors, sounds, repeaters, and group children are
  sanitized before the project opens.
- Imported image sources are constrained to local-safe values: relative paths,
  same-origin `http` or `https` URLs, `blob:` URLs, and base64 `data:image`
  PNG, JPEG, WebP, or GIF payloads.
- Remote cross-origin URLs, executable schemes, protocol-relative URLs, and
  non-image data URLs are removed during import so exports are not tainted by
  accidental network images.
- Invalid imports surface an explicit error instead of looking like the user
  cancelled the file picker.
- Successful imports surface a session-only intake receipt with sanitizer repair
  counts, post-intake Scene Doctor status, and a `Review in Doctor` route.
- Assist-generated scenes use the same intake receipt path. If the sanitized
  candidate still has blocking Doctor errors, Assist preserves the current
  editor scene and reports that the generated result was not applied.
- Intake receipts live beside the editor session state and are not written into
  `.motif.json` export files, autosave, or saved projects.

## Export Guarantees

- JSON export writes the full editable scene and can be imported back through
  Motif's sanitizer.
- Entity clip ranges are preserved in `.motif.json` and honored by preview,
  still export, video export, repeaters, canvas hit testing, and synthesized
  sound cue generation. `in` is inclusive; `out` is exclusive.
- Pitch deck slide boundary metadata is part of the scene JSON and is
  sanitized/reopened with the rest of the project.
- Duplicated deck beats appear as additional slide boundaries that keep their
  source `templateId`, start time, and duration in exported JSON.
- The Export modal shows a Doctor status receipt before download and records
  the Doctor status on successful export, so users can see whether the artifact
  was clean, warned, or blocked at export time.
- Carried deck actors keep their semantic `actorId` metadata in `.motif.json`
  across autosave recovery, JSON export, and Open reimport. The Layers panel
  derives Actor lanes from this metadata for jump/select, safe link, and unlink
  review. This is editor identity metadata, not renderer morphing or
  synchronized lane editing.
- PNG still export renders the current playhead frame at the scene canvas size.
- PNG sequence export writes numbered `frame_00001.png` files plus a
  `manifest.json` that records format, dimensions, fps, frame count, duration,
  loop mode, transparency, source scene metadata, output fit settings, and the
  Doctor export receipt.
- Transparent scenes keep alpha in PNG sequences because the renderer clears
  the frame instead of filling a matte.
- MP4 export uses WebCodecs H.264 in Chromium-based browsers and muxes Motif's
  synthesized soundtrack as AAC when browser audio encoding is available.
- WebM export uses browser `MediaRecorder`; export time is tied to animation
  duration because frames are request-stepped into the recorder.

## Brand Kit Share Packs

Brand Kit share packs are `.motif-kit.json` files, not scene projects. They are
exported and imported from the Brand panel instead of the global Open/Export
scene flow.

- The v1 pack schema is `motif.brandKit.v1`.
- A pack carries one profile: name, palette, heading/body font tokens, and an
  optional embedded logo.
- Palette values are normalized to unique `#RRGGBB` colors and capped at 10.
- Font tokens are limited to Motif's built-in `sans`, `serif`, and `mono`
  choices.
- Portable pack logos are embedded raster data URLs only: PNG, JPEG, WebP, or
  GIF. Remote URLs, `blob:` URLs, relative paths, SVG, and non-image data URLs
  are omitted during pack import.
- Importing a pack saves the sanitized profile as the active local Brand Kit and
  shows a visible receipt. It does not rewrite the current scene until the user
  clicks `Apply kit to scene`.
- Brand pack receipts are session UI state only. They are not written into
  `.motif.json` project exports, autosave, or saved projects.
- V1 intentionally does not include multiple profiles, asset libraries, custom
  font files, cloud sync, or role mapping.

## Browser Support

- Best supported for full export: current Chrome or Edge.
- MP4 requires WebCodecs H.264 support.
- WebM requires `MediaRecorder`, canvas capture, and `requestFrame`.
- PNG, PNG sequence, and JSON are the most portable export paths.

## Headless Render Automation

Motif can render a `.motif.json` scene from the command line for CI and agent
review loops:

```bash
npm run render -- scene.motif.json --out output/render
npm run render -- scene.motif.json --out output/video --format webm
```

The default PNG-sequence renderer writes:

```text
output/render/
  frames/frame_00001.png
  frames/frame_00002.png
  ...
  contact-sheet.png
  manifest.json
```

The manifest records the sanitized source scene, output dimensions, fps, frame
count, loop setting, transparency, frame pattern, contact-sheet samples, Doctor
summary, Doctor export receipt, and the headless renderer used. The CLI
intentionally runs Motif's real canvas renderer inside headless Chromium so
generated proof frames match preview/export behavior without opening the Studio
UI.

For shareable video artifacts, pass `--format webm` or `--format mp4`:

```text
output/video/
  headless-render.webm
  contact-sheet.png
  doctor-report.json
  manifest.json
```

Video manifests include the source hash, output file hash and byte count,
container, parsed artifact codecs/dimensions/duration, fps, frame count,
duration, Chromium capability checks, Scene Doctor summary, and audio status.
By default, video renders are strict about sound: if the sanitized scene has
effective sound cues and the selected headless format would omit them, the
command fails before writing artifacts. Pass `--video-only` to explicitly
acknowledge a silent video artifact. WebM is video-only in this headless v1 path
and records `audio.reason: "webm-video-only-v1"`. MP4 uses the same WebCodecs
H.264 + AAC exporter as the Studio when headless Chromium reports codec
support; the manifest records parsed `video.parsed.audioCodec` so AAC claims
are checked against the actual file.

Pair render proof with Scene Doctor when reviewing generated scenes:

```bash
npm run doctor -- scene.motif.json --json
```

Scene Doctor reports stable diagnostics for pitch deck structural continuity,
timing leaks, safe area, contrast, dwell, easing, collision, and out-of-range
keyframes or sounds before a scene is rendered into artifacts. The Studio Export
modal and render manifests record the Doctor status at export time.

The command still depends on headless Chromium and Motif's browser renderer; it
does not provide DOM-free Node rendering or browser-independent GPU results.

## Regression Checks

Run `npm run test:e2e -- --project=chromium` to exercise browser-only import
and export behavior. The committed Playwright suite now verifies these real
browser download paths:

- `.motif.json` export, then reopen through Motif's Open file picker.
- Pitch deck Home flow with persisted Opener/Product slide markers, duplicate
  beat export proof, and marker-based playhead navigation.
- WebM export, saved to disk and parsed for video codec, dimensions, duration
  when present, and nonzero bytes.
- MP4 export, saved to disk and parsed for H.264 video, AAC audio, dimensions,
  duration, and nonzero bytes when WebCodecs H.264 and AAC are available.
- MP4 fallback copy when WebCodecs is unavailable.
- Headless render CLI output, including PNG files sampled from disk to prove
  entity clip ranges are honored in written frames.
- Scene Doctor guided safe-area repair plus the Export modal Doctor status and
  successful-export receipt line.
- Open/import intake receipts, Doctor routing, a deterministic repair queue, and
  Assist blocking of generated scenes that still have post-sanitize Doctor
  errors.

The WebM and MP4 tests attach parsed metadata JSON into the Playwright output
directory so verifiers can inspect the artifact evidence without opening the
binary files by hand. If a browser lacks the required MP4 codecs, the MP4 proof
skips explicitly with the detected capability report instead of silently
pretending the path was proven.

## Example

Open `examples/minimal.motif.json` from Motif's `Open` button to verify a tiny
editable scene, then export JSON or a Transparent PNG Sequence and inspect the
receipt plus manifest.
