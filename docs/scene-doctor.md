# Scene Doctor

Scene Doctor is Motif's shared QA pass for app and agent review loops. It runs
on scene JSON and reports stable diagnostics for structural timing issues and
common visual risks.

## Command

```bash
npm run doctor -- scene.motif.json --json
```

The command exits `0` when the scene has no diagnostics, `1` when diagnostics
are found, and `2` for usage, unreadable files, invalid JSON, or setup errors.
Use `--json` for agent-friendly output.

## V1 Checks

- Duplicate or missing ids, unknown entity types, and invalid clip ranges.
- Keyframes outside scene duration, unsorted keyframes, and invalid custom
  easing values.
- Sound cues outside scene duration or outside an entity `in`/`out` range.
- Pitch deck structural continuity: duplicate slide ids, non-positive slide
  durations, non-contiguous starts, and scene-duration mismatches.
- Opacity keyframe hold risks that can leak a layer before or after its beat.
- Carried actor metadata risks: invalid `actorId`, overlapping clips for the
  same actor, and likely repeated deck actors that are not linked.
- Text safe-area, contrast, short dwell, suspicious linear easing, and
  approximate text overlap warnings.

Visual checks are deliberately conservative. Contrast only runs for solid hex
text over a solid hex background, and collision checks are approximate text
AABB overlap, not renderer-perfect shape analysis.

## App Panel

Open the `Doctor` sidebar tab to see the same report in the editor. Issue
buttons pause playback, move the playhead when a diagnostic has a time, and
select the affected layer. Jumping to a `safe-area.text` warning also turns on
the editor safe-area overlay so the title/action bounds are visible on the
Stage. Selected text and dottext layers expose `Fit inside safe area` in the
Inspector, which applies one undoable move to bring the text back inside the
same title-safe rectangle used by Scene Doctor.

`safe-area.text` issue cards also expose `Fit safe area`, the same deterministic
one-step repair, and show a small receipt after the move. Eligible
`actor.unlinked-repeat` cards expose `Link repeat`, which assigns one shared
`actorId` to the two top-level clips so the Layers Actor lane can review them
together. Other diagnostics stay diagnostic-only until they have equally safe
targeted repairs.

Import and Assist intake receipts also appear in the Doctor tab for the current
session. They summarize sanitizer repairs, the post-intake Doctor status, and a
small queue of deterministic repairs such as fitting text into the safe area or
setting an opacity-leak `in` point. Intake receipts are editor session state;
they are not saved into `.motif.json` exports.
