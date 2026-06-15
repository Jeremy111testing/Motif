import { validatePitchDeckContinuity } from './deckContinuity';
import type { DeckContinuityIssue } from './deckContinuity';
import type { Entity, Keyframe, Scene, SoundCue, Track } from './types';
import { rectInsideSafeArea, textEntityRect, type Rect } from './safeArea';

export type DoctorSeverity = 'error' | 'warning' | 'info';

export interface SceneDoctorDiagnostic {
  id: string;
  code: string;
  severity: DoctorSeverity;
  message: string;
  entityId?: string;
  entityName?: string;
  relatedEntityId?: string;
  relatedEntityName?: string;
  suggestedActorId?: string;
  path?: string;
  time?: number;
  property?: string;
}

export interface SceneDoctorReport {
  schema: 'motif.sceneDoctor.v1';
  ok: boolean;
  scene: {
    name: string;
    width: number;
    height: number;
    duration: number;
    entities: number;
  };
  summary: {
    total: number;
    errors: number;
    warnings: number;
    infos: number;
  };
  diagnostics: SceneDoctorDiagnostic[];
}

interface EntityRef {
  entity: Partial<Entity> & Record<string, unknown>;
  jsonPath: string;
  selectionId?: string;
  id?: string;
  name?: string;
  absoluteX: number;
  absoluteY: number;
}

const ENTITY_TYPES = new Set([
  'circle',
  'ring',
  'rect',
  'line',
  'polygon',
  'star',
  'polyline',
  'text',
  'wave',
  'blob',
  'dotgrid',
  'particles',
  'aurora',
  'orb',
  'glass',
  'linegrid',
  'dottext',
  'image',
  'dotimage',
  'group',
]);
const SOUND_EFFECTS = new Set(['pop', 'thud', 'tick', 'chime', 'rise', 'whoosh', 'swipe', 'grain', 'bloom', 'shimmer', 'hum']);
const TEXT_TYPES = new Set(['text', 'dottext']);
const LINEAR_ALLOWED = new Set(['progress', 'dashOffset', 'dash', 'gap']);
const SEVERITY_ORDER: Record<DoctorSeverity, number> = { error: 0, warning: 1, info: 2 };
const DECK_DOCTOR_CODES = new Set<DeckContinuityIssue['code']>([
  'duplicate-slide-id',
  'non-positive-duration',
  'non-contiguous-start',
  'duration-mismatch',
]);

const finite = (value: unknown): number | undefined => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);
const numberOr = (value: unknown, fallback: number): number => finite(value) ?? fallback;
const stringOr = (value: unknown, fallback: string): string => (typeof value === 'string' ? value : fallback);

function sceneNumber(scene: Record<string, unknown>, key: string, fallback: number): number {
  const value = finite(scene[key]);
  return value !== undefined && value > 0 ? value : fallback;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function tracksOf(ref: EntityRef): Track[] {
  return Array.isArray(ref.entity.animations) ? (ref.entity.animations as Track[]) : [];
}

function soundsOf(ref: EntityRef): SoundCue[] {
  return Array.isArray(ref.entity.sounds) ? (ref.entity.sounds as SoundCue[]) : [];
}

function keyframesOf(track: Track): Keyframe[] {
  return Array.isArray(track.keyframes) ? track.keyframes : [];
}

function entityWindow(ref: EntityRef, duration: number): { start: number; end: number } {
  const start = finite(ref.entity.in) ?? 0;
  const end = finite(ref.entity.out) ?? duration;
  return { start, end };
}

function flattenEntities(input: unknown, offsetX = 0, offsetY = 0, jsonPath = '$.entities', selectionPrefix = ''): EntityRef[] {
  if (!Array.isArray(input)) return [];
  const out: EntityRef[] = [];
  input.forEach((value, index) => {
    if (!value || typeof value !== 'object') return;
    const entity = value as Partial<Entity> & Record<string, unknown>;
    const id = typeof entity.id === 'string' ? entity.id : undefined;
    const selectionId = selectionPrefix ? `${selectionPrefix}:${id ?? `child-${index + 1}`}` : id;
    const absoluteX = offsetX + numberOr(entity.x, 0);
    const absoluteY = offsetY + numberOr(entity.y, 0);
    const childJsonPath = `${jsonPath}[${index}]`;
    out.push({
      entity,
      jsonPath: childJsonPath,
      selectionId,
      id,
      name: typeof entity.name === 'string' ? entity.name : id,
      absoluteX,
      absoluteY,
    });
    out.push(...flattenEntities(entity.children, absoluteX, absoluteY, `${childJsonPath}.children`, selectionId ?? selectionPrefix));
  });
  return out;
}

function entityRect(ref: EntityRef): Rect | null {
  const entity = ref.entity;
  const scale = Math.abs(numberOr(entity.scale, 1));
  const type = stringOr(entity.type, '');
  let w: number;
  let h: number;
  if (type === 'text' || type === 'dottext') {
    return textEntityRect(entity, ref.absoluteX, ref.absoluteY);
  } else if (type === 'rect' || type === 'glass' || type === 'image' || type === 'dotimage') {
    w = numberOr(entity.w, type === 'image' || type === 'dotimage' ? 400 : 220);
    h = numberOr(entity.h, type === 'image' || type === 'dotimage' ? w * 0.75 : 140);
  } else if (type === 'circle' || type === 'ring' || type === 'blob' || type === 'orb' || type === 'polygon' || type === 'star') {
    const radius = numberOr(entity.radius, type === 'orb' ? 130 : 80);
    w = radius * 2;
    h = radius * 2;
  } else {
    return null;
  }
  const boxW = w * scale;
  const boxH = h * scale;
  return {
    x: ref.absoluteX - boxW / 2,
    y: ref.absoluteY - boxH / 2,
    w: boxW,
    h: boxH,
  };
}

function intersects(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function overlapArea(a: Rect, b: Rect): number {
  const w = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const h = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  return w * h;
}

function actorIdOf(ref: EntityRef): string | null {
  return typeof ref.entity.actorId === 'string' && ref.entity.actorId.trim() ? ref.entity.actorId.trim() : null;
}

function deckSlideIdOf(ref: EntityRef): string | null {
  return typeof ref.entity.deckSlideId === 'string' && ref.entity.deckSlideId.trim() ? ref.entity.deckSlideId.trim() : null;
}

function actorRepeatName(ref: EntityRef): string {
  return stringOr(ref.entity.name, ref.id ?? '')
    .toLowerCase()
    .replace(/\s+(copy|carry)(-\d+)?$/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function actorIdSuggestion(ref: EntityRef): string {
  const slug =
    actorRepeatName(ref)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') ||
    String(ref.id ?? 'actor')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') ||
    'actor';
  return `actor-${slug}`;
}

function clipOverlap(a: { start: number; end: number }, b: { start: number; end: number }): number {
  return Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));
}

function hexToRgb(value: unknown): [number, number, number] | null {
  if (typeof value !== 'string') return null;
  const match = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.exec(value.trim());
  if (!match) return null;
  let hex = match[1];
  if (hex.length === 3) hex = hex.split('').map((char) => char + char).join('');
  if (hex.length === 8) hex = hex.slice(0, 6);
  const int = Number.parseInt(hex, 16);
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const channel = (value: number) => {
    const scaled = value / 255;
    return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(a: [number, number, number], b: [number, number, number]): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (light + 0.05) / (dark + 0.05);
}

function addDiagnostic(diagnostics: SceneDoctorDiagnostic[], diagnostic: Omit<SceneDoctorDiagnostic, 'id'>) {
  diagnostics.push({ ...diagnostic, id: `${diagnostic.code}-${diagnostics.length + 1}` });
}

function diagnosticEntity(ref: EntityRef, path = ref.jsonPath) {
  return { entityId: ref.selectionId, entityName: ref.name, path };
}

function deckDiagnosticPath(slides: Record<string, unknown>[], slideId: string | undefined): string {
  if (!slideId) return '$.deck';
  const index = slides.findIndex((slide) => slide.id === slideId);
  return index >= 0 ? `$.deck.slides[${index}]` : '$.deck.slides';
}

export function doctorScene(input: unknown): SceneDoctorReport {
  const raw = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const width = sceneNumber(raw, 'width', 1920);
  const height = sceneNumber(raw, 'height', 1080);
  const duration = sceneNumber(raw, 'duration', 6);
  const name = stringOr(raw.name, 'Untitled');
  const refs = flattenEntities(raw.entities);
  const rawDeck = raw.deck && typeof raw.deck === 'object' ? (raw.deck as Record<string, unknown>) : null;
  const deckSlides = rawDeck?.kind === 'pitch' && Array.isArray(rawDeck.slides)
    ? (rawDeck.slides as Record<string, unknown>[])
    : [];
  const deckSlideOrder = new Map(
    deckSlides
      .map((slide, index) => [typeof slide.id === 'string' ? slide.id : '', index] as const)
      .filter(([id]) => Boolean(id))
  );
  const diagnostics: SceneDoctorDiagnostic[] = [];

  if (rawDeck?.kind === 'pitch') {
    for (const issue of validatePitchDeckContinuity({
      deck: raw.deck as Scene['deck'],
      duration,
      entities: Array.isArray(raw.entities) ? (raw.entities as Entity[]) : [],
    })) {
      if (!DECK_DOCTOR_CODES.has(issue.code)) continue;
      addDiagnostic(diagnostics, {
        code: `deck.${issue.code}`,
        severity: 'error',
        message: issue.message,
        path: deckDiagnosticPath(deckSlides, issue.slideId),
      });
    }
  }

  if (!Array.isArray(raw.entities)) {
    addDiagnostic(diagnostics, {
      code: 'scene.entities-missing',
      severity: 'error',
      message: 'Scene must contain an entities array.',
      path: '$.entities',
    });
  }

  const ids = new Map<string, EntityRef>();
  for (const ref of refs) {
    if (!ref.id) {
      addDiagnostic(diagnostics, {
        code: 'identity.missing-id',
        severity: 'error',
        message: `Layer at ${ref.jsonPath} has no stable id.`,
        ...diagnosticEntity(ref),
      });
    } else {
      const existing = ids.get(ref.id);
      if (existing) {
        addDiagnostic(diagnostics, {
          code: 'identity.duplicate-id',
          severity: 'error',
          message: `Layer id "${ref.id}" is used by both ${existing.jsonPath} and ${ref.jsonPath}.`,
          ...diagnosticEntity(ref),
        });
      } else {
        ids.set(ref.id, ref);
      }
    }

    const type = stringOr(ref.entity.type, '');
    if (!ENTITY_TYPES.has(type)) {
      addDiagnostic(diagnostics, {
        code: 'identity.unknown-type',
        severity: 'error',
        message: `${ref.name ?? ref.jsonPath} has unknown type "${type || 'missing'}".`,
        ...diagnosticEntity(ref, `${ref.jsonPath}.type`),
      });
    }

    const range = entityWindow(ref, duration);
    if (range.start < 0 || range.start > duration || range.end < 0 || range.end > duration || range.end < range.start) {
      addDiagnostic(diagnostics, {
        code: 'clip.invalid-range',
        severity: 'error',
        message: `${ref.name ?? ref.jsonPath} has an invalid in/out range.`,
        time: round3(Math.max(0, range.start)),
        ...diagnosticEntity(ref),
      });
    }

    if (
      Object.prototype.hasOwnProperty.call(ref.entity, 'actorId') &&
      (typeof ref.entity.actorId !== 'string' || !ref.entity.actorId.trim())
    ) {
      addDiagnostic(diagnostics, {
        code: 'actor.invalid-id',
        severity: 'error',
        message: `${ref.name ?? ref.jsonPath} has an invalid actor id.`,
        ...diagnosticEntity(ref, `${ref.jsonPath}.actorId`),
      });
    }
  }

  for (const ref of refs) {
    const tracks = tracksOf(ref);
    for (const track of tracks) {
      const property = stringOr(track.property, 'unknown');
      let previous = -Infinity;
      for (const [index, keyframe] of keyframesOf(track).entries()) {
        const keyPath = `${ref.jsonPath}.animations.${property}.keyframes[${index}]`;
        const t = finite(keyframe.t);
        if (t === undefined) {
          addDiagnostic(diagnostics, {
            code: 'keyframe.invalid-time',
            severity: 'error',
            message: `${ref.name ?? ref.jsonPath} has a ${property} keyframe without a finite time.`,
            property,
            ...diagnosticEntity(ref, `${keyPath}.t`),
          });
          continue;
        }
        if (t < 0 || t > duration) {
          addDiagnostic(diagnostics, {
            code: 'keyframe.out-of-range',
            severity: 'error',
            message: `${ref.name ?? ref.jsonPath} has a ${property} keyframe at ${round3(t)}s outside the ${round3(duration)}s scene.`,
            time: round3(t),
            property,
            ...diagnosticEntity(ref, `${keyPath}.t`),
          });
        }
        if (t < previous) {
          addDiagnostic(diagnostics, {
            code: 'keyframe.unsorted',
            severity: 'warning',
            message: `${ref.name ?? ref.jsonPath} has unsorted ${property} keyframes.`,
            time: round3(t),
            property,
            ...diagnosticEntity(ref, `${keyPath}.t`),
          });
        }
        previous = t;
        if (Array.isArray(keyframe.ease) && keyframe.ease.some((value) => typeof value !== 'number' || !Number.isFinite(value))) {
          addDiagnostic(diagnostics, {
            code: 'ease.invalid-bezier',
            severity: 'error',
            message: `${ref.name ?? ref.jsonPath} has a non-finite custom easing value on ${property}.`,
            time: round3(t),
            property,
            ...diagnosticEntity(ref, `${keyPath}.ease`),
          });
        }
        if (keyframe.ease === 'linear' && index > 0 && !LINEAR_ALLOWED.has(property)) {
          addDiagnostic(diagnostics, {
            code: 'ease.linear-motion',
            severity: 'info',
            message: `${ref.name ?? ref.jsonPath} uses linear easing on ${property}; check that the motion is intentional.`,
            time: round3(t),
            property,
            ...diagnosticEntity(ref, `${keyPath}.ease`),
          });
        }
      }
    }

    const opacityTrack = tracks.find((track) => track.property === 'opacity');
    if (opacityTrack) {
      const opacityKeys = keyframesOf(opacityTrack)
        .filter((keyframe) => finite(keyframe.t) !== undefined)
        .sort((a, b) => (finite(a.t) ?? 0) - (finite(b.t) ?? 0));
      const first = opacityKeys[0];
      const last = opacityKeys[opacityKeys.length - 1];
      if (first && (finite(first.t) ?? 0) > 0.05 && numberOr(first.value, 0) > 0.01 && finite(ref.entity.in) === undefined) {
        addDiagnostic(diagnostics, {
          code: 'leak.opacity-backfill',
          severity: 'warning',
          message: `${ref.name ?? ref.jsonPath} first becomes visible at ${round3(finite(first.t) ?? 0)}s but has no in point; keyframe holds can leak it backward.`,
          time: round3(finite(first.t) ?? 0),
          property: 'opacity',
          ...diagnosticEntity(ref),
        });
      }
      if (last && (finite(last.t) ?? duration) < duration - 0.05 && numberOr(last.value, 0) > 0.01 && finite(ref.entity.out) === undefined) {
        addDiagnostic(diagnostics, {
          code: 'leak.opacity-hold',
          severity: 'info',
          message: `${ref.name ?? ref.jsonPath} stays visible after its last opacity keyframe; add out if this belongs to a short beat.`,
          time: round3(finite(last.t) ?? 0),
          property: 'opacity',
          ...diagnosticEntity(ref),
        });
      }
    }

    const range = entityWindow(ref, duration);
    for (const [index, sound] of soundsOf(ref).entries()) {
      if (!SOUND_EFFECTS.has(stringOr(sound.effect, ''))) {
        addDiagnostic(diagnostics, {
          code: 'sound.unknown-effect',
          severity: 'error',
          message: `${ref.name ?? ref.jsonPath} has an unknown sound effect.`,
          ...diagnosticEntity(ref, `${ref.jsonPath}.sounds[${index}].effect`),
        });
      }
      const t = finite(sound.t);
      if (t === undefined) continue;
      const cueDuration = finite(sound.duration) ?? 0;
      if (t < 0 || t > duration) {
        addDiagnostic(diagnostics, {
          code: 'sound.out-of-range',
          severity: 'error',
          message: `${ref.name ?? ref.jsonPath} has a sound cue at ${round3(t)}s outside the ${round3(duration)}s scene.`,
          time: round3(t),
          ...diagnosticEntity(ref, `${ref.jsonPath}.sounds[${index}].t`),
        });
      } else if (t < range.start || t >= range.end) {
        addDiagnostic(diagnostics, {
          code: 'sound.outside-clip',
          severity: 'warning',
          message: `${ref.name ?? ref.jsonPath} has a sound cue outside its in/out range.`,
          time: round3(t),
          ...diagnosticEntity(ref, `${ref.jsonPath}.sounds[${index}].t`),
        });
      } else if (cueDuration > 0 && t + cueDuration > duration + 0.05) {
        addDiagnostic(diagnostics, {
          code: 'sound.overruns-scene',
          severity: 'warning',
          message: `${ref.name ?? ref.jsonPath} has a sound cue that extends past the scene end.`,
          time: round3(t),
          ...diagnosticEntity(ref, `${ref.jsonPath}.sounds[${index}].duration`),
        });
      }
    }

    if (TEXT_TYPES.has(stringOr(ref.entity.type, ''))) {
      const rect = entityRect(ref);
      if (rect) {
        if (!rectInsideSafeArea(rect, { width, height }, 'title')) {
          addDiagnostic(diagnostics, {
            code: 'safe-area.text',
            severity: 'warning',
            message: `${ref.name ?? ref.jsonPath} sits outside the text safe area.`,
            ...diagnosticEntity(ref),
          });
        }
      }

      const foreground = hexToRgb(ref.entity.fill ?? '#EDEAE3');
      const background = hexToRgb(raw.background);
      if (foreground && background) {
        const ratio = contrastRatio(foreground, background);
        const threshold = numberOr(ref.entity.fontSize, 72) >= 24 ? 3 : 4.5;
        if (ratio < threshold) {
          addDiagnostic(diagnostics, {
            code: 'contrast.text',
            severity: 'warning',
            message: `${ref.name ?? ref.jsonPath} text contrast is ${ratio.toFixed(1)}:1; target at least ${threshold}:1.`,
            ...diagnosticEntity(ref),
          });
        }
      }

      const text = stringOr(ref.entity.text, '');
      const visible = entityWindow(ref, duration);
      const dwellTarget = Math.max(0.8, text.length * 0.04);
      if (visible.end > visible.start && visible.end - visible.start < dwellTarget) {
        addDiagnostic(diagnostics, {
          code: 'dwell.text-short',
          severity: 'warning',
          message: `${ref.name ?? ref.jsonPath} is visible for only ${round3(visible.end - visible.start)}s.`,
          time: round3(visible.start),
          ...diagnosticEntity(ref),
        });
      }
    }
  }

  const textRefs = refs
    .filter((ref) => TEXT_TYPES.has(stringOr(ref.entity.type, '')))
    .map((ref) => ({ ref, rect: entityRect(ref), window: entityWindow(ref, duration) }))
    .filter((item): item is { ref: EntityRef; rect: Rect; window: { start: number; end: number } } => Boolean(item.rect));
  for (let i = 0; i < textRefs.length; i++) {
    for (let j = i + 1; j < textRefs.length; j++) {
      const a = textRefs[i];
      const b = textRefs[j];
      if (a.window.start >= b.window.end || b.window.start >= a.window.end) continue;
      if (!intersects(a.rect, b.rect)) continue;
      const overlap = overlapArea(a.rect, b.rect);
      const smaller = Math.min(a.rect.w * a.rect.h, b.rect.w * b.rect.h);
      if (smaller > 0 && overlap / smaller > 0.2) {
        addDiagnostic(diagnostics, {
          code: 'collision.text',
          severity: 'warning',
          message: `${a.ref.name ?? a.ref.jsonPath} overlaps ${b.ref.name ?? b.ref.jsonPath}.`,
          ...diagnosticEntity(a.ref),
        });
      }
    }
  }

  const actorRefs = refs
    .map((ref) => ({ ref, actorId: actorIdOf(ref), window: entityWindow(ref, duration) }))
    .filter((item): item is { ref: EntityRef; actorId: string; window: { start: number; end: number } } => Boolean(item.actorId));
  for (let i = 0; i < actorRefs.length; i++) {
    for (let j = i + 1; j < actorRefs.length; j++) {
      const a = actorRefs[i];
      const b = actorRefs[j];
      if (a.actorId !== b.actorId) continue;
      if (clipOverlap(a.window, b.window) <= 0.05) continue;
      addDiagnostic(diagnostics, {
        code: 'actor.overlapping-clips',
        severity: 'warning',
        message: `${a.ref.name ?? a.ref.jsonPath} overlaps another clip for actor "${a.actorId}".`,
        time: round3(Math.max(a.window.start, b.window.start)),
        ...diagnosticEntity(a.ref),
      });
    }
  }

  if (deckSlideOrder.size > 1) {
    const unlinked = refs.filter(
      (ref) => !ref.selectionId?.includes(':') && !actorIdOf(ref) && deckSlideIdOf(ref) && actorRepeatName(ref)
    );
    const reported = new Set<string>();
    for (let i = 0; i < unlinked.length; i++) {
      for (let j = i + 1; j < unlinked.length; j++) {
        const a = unlinked[i];
        const b = unlinked[j];
        const aSlide = deckSlideIdOf(a);
        const bSlide = deckSlideIdOf(b);
        if (!aSlide || !bSlide || aSlide === bSlide) continue;
        if (stringOr(a.entity.type, '') !== stringOr(b.entity.type, '')) continue;
        if (actorRepeatName(a) !== actorRepeatName(b)) continue;
        if (Math.abs(a.absoluteX - b.absoluteX) > 120 || Math.abs(a.absoluteY - b.absoluteY) > 120) continue;
        const aIndex = deckSlideOrder.get(aSlide);
        const bIndex = deckSlideOrder.get(bSlide);
        if (aIndex === undefined || bIndex === undefined || Math.abs(aIndex - bIndex) > 1) continue;
        const key = `${actorRepeatName(a)}:${stringOr(a.entity.type, '')}:${aSlide}:${bSlide}`;
        if (reported.has(key)) continue;
        reported.add(key);
        addDiagnostic(diagnostics, {
          code: 'actor.unlinked-repeat',
          severity: 'warning',
          message: `${a.name ?? a.jsonPath} repeats across deck slides without a shared actor id.`,
          relatedEntityId: b.selectionId,
          relatedEntityName: b.name,
          suggestedActorId: actorIdSuggestion(a),
          ...diagnosticEntity(a),
        });
      }
    }
  }

  diagnostics.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || a.code.localeCompare(b.code));
  const errors = diagnostics.filter((diagnostic) => diagnostic.severity === 'error').length;
  const warnings = diagnostics.filter((diagnostic) => diagnostic.severity === 'warning').length;
  const infos = diagnostics.filter((diagnostic) => diagnostic.severity === 'info').length;
  return {
    schema: 'motif.sceneDoctor.v1',
    ok: diagnostics.length === 0,
    scene: {
      name,
      width,
      height,
      duration,
      entities: refs.length,
    },
    summary: {
      total: diagnostics.length,
      errors,
      warnings,
      infos,
    },
    diagnostics,
  };
}

export function formatDoctorReport(report: SceneDoctorReport): string {
  const status = report.ok ? 'PASS' : 'FAIL';
  const lines = [
    `${status} ${report.scene.name}: ${report.summary.errors} error(s), ${report.summary.warnings} warning(s), ${report.summary.infos} info.`,
  ];
  for (const diagnostic of report.diagnostics) {
    const where = diagnostic.path ? ` ${diagnostic.path}` : '';
    const time = diagnostic.time !== undefined ? ` @ ${diagnostic.time.toFixed(3)}s` : '';
    lines.push(`[${diagnostic.severity.toUpperCase()}] ${diagnostic.code}${where}${time}: ${diagnostic.message}`);
  }
  return lines.join('\n');
}
