import type { Scene } from '../engine/types';
import { doctorScene, type SceneDoctorDiagnostic, type SceneDoctorReport } from '../engine/sceneDoctor';
import { buildSceneRepairQueue, type SceneRepairItem } from '../engine/sceneRepairs';
import { doctorStatusForSummary, formatDoctorSummary, type ExportDoctorStatus } from './receipt';

export type IntakeSource = 'open' | 'assist-new' | 'assist-edit';
export type SanitizerChangeKind = 'default' | 'clamp' | 'drop' | 'rewrite';

export interface SanitizerChange {
  kind: SanitizerChangeKind;
  path: string;
  message: string;
}

export interface SanitizerReceipt {
  schema: 'motif.sanitizerReceipt.v1';
  status: 'unchanged' | 'repaired';
  summary: {
    defaults: number;
    clamps: number;
    drops: number;
    rewrites: number;
  };
  changes: SanitizerChange[];
  totalChanges: number;
  truncated: boolean;
}

export interface IntakeDoctorReceipt {
  schema: 'motif.intakeReceipt.v1';
  source: IntakeSource;
  file?: {
    name: string;
    size: number;
  };
  sceneName: string;
  importedAt: number;
  label: string;
  message: string;
  sanitizer: SanitizerReceipt;
  rawDoctor: {
    ok: boolean;
    summary: SceneDoctorReport['summary'];
  };
  doctor: {
    status: ExportDoctorStatus;
    ok: boolean;
    summary: SceneDoctorReport['summary'];
    diagnostics: SceneDoctorDiagnostic[];
  };
  repairQueue: SceneRepairItem[];
}

export interface IntakeReceiptOptions {
  source: IntakeSource;
  file?: {
    name: string;
    size: number;
  };
  importedAt?: number;
}

const CHANGE_LIMIT = 8;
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function finite(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function summaryKey(kind: SanitizerChangeKind): keyof SanitizerReceipt['summary'] {
  if (kind === 'default') return 'defaults';
  if (kind === 'clamp') return 'clamps';
  if (kind === 'drop') return 'drops';
  return 'rewrites';
}

function rawEntities(raw: unknown): Record<string, unknown>[] {
  if (!isRecord(raw) || !Array.isArray(raw.entities)) return [];
  return raw.entities.filter(isRecord);
}

function walkRawEntities(
  entities: Record<string, unknown>[],
  visit: (entity: Record<string, unknown>, path: string) => void,
  parentPath = '$.entities'
) {
  entities.forEach((entity, index) => {
    const path = `${parentPath}[${index}]`;
    visit(entity, path);
    if (Array.isArray(entity.children)) walkRawEntities(entity.children.filter(isRecord), visit, `${path}.children`);
  });
}

function buildSanitizerReceipt(raw: unknown, scene: Scene): SanitizerReceipt {
  const summary: SanitizerReceipt['summary'] = { defaults: 0, clamps: 0, drops: 0, rewrites: 0 };
  const changes: SanitizerChange[] = [];
  let totalChanges = 0;

  function add(kind: SanitizerChangeKind, path: string, message: string) {
    summary[summaryKey(kind)] += 1;
    totalChanges += 1;
    if (changes.length < CHANGE_LIMIT) changes.push({ kind, path, message });
  }

  if (!isRecord(raw)) {
    add('drop', '$', 'Import was not a scene object.');
  } else {
    if (typeof raw.name !== 'string') add('default', '$.name', 'Missing scene name defaulted to Untitled.');

    const width = finite(raw.width);
    const height = finite(raw.height);
    const duration = finite(raw.duration);
    const fps = finite(raw.fps);
    if (width === undefined) add('default', '$.width', 'Missing or invalid width defaulted.');
    else if (Math.round(width) !== scene.width) add('clamp', '$.width', 'Scene width was clamped to export-safe bounds.');
    if (height === undefined) add('default', '$.height', 'Missing or invalid height defaulted.');
    else if (Math.round(height) !== scene.height) add('clamp', '$.height', 'Scene height was clamped to export-safe bounds.');
    if (duration === undefined || duration <= 0) add('default', '$.duration', 'Missing or invalid duration defaulted.');
    else if (Math.round(duration * 1000) / 1000 !== scene.duration) add('clamp', '$.duration', 'Scene duration was clamped to export-safe bounds.');
    if (fps === undefined) add('default', '$.fps', 'Missing or invalid frame rate defaulted.');
    else if (Math.round(fps) !== scene.fps) add('clamp', '$.fps', 'Frame rate was clamped to export-safe bounds.');
    if (typeof raw.background !== 'string') add('default', '$.background', 'Missing or invalid background defaulted.');
  }

  const entities = rawEntities(raw);
  const unsupported = entities.filter((entity) => typeof entity.type !== 'string' || !ENTITY_TYPES.has(entity.type)).length;
  if (unsupported) add('drop', '$.entities', `${unsupported} unsupported layer${unsupported === 1 ? '' : 's'} removed.`);
  if (entities.length > scene.entities.length) {
    const dropped = entities.length - scene.entities.length;
    if (dropped > unsupported) add('drop', '$.entities', `${dropped - unsupported} invalid layer${dropped - unsupported === 1 ? '' : 's'} removed.`);
  }

  const ids = new Map<string, number>();
  for (const entity of entities) {
    if (typeof entity.id !== 'string' || !entity.id.trim()) {
      add('default', '$.entities[].id', 'Missing layer id was generated.');
    } else {
      ids.set(entity.id, (ids.get(entity.id) ?? 0) + 1);
    }
  }
  const duplicateIds = [...ids.values()].filter((count) => count > 1).length;
  if (duplicateIds) add('rewrite', '$.entities[].id', `${duplicateIds} duplicate layer id${duplicateIds === 1 ? '' : 's'} rewritten.`);

  walkRawEntities(entities, (entity, path) => {
    if ((entity.type === 'image' || entity.type === 'dotimage') && typeof entity.src === 'string') {
      const matching = scene.entities.find((candidate) => candidate.id === entity.id);
      if (!matching || matching.src !== entity.src) add('drop', `${path}.src`, 'Unsafe or unsupported image source was removed.');
    }

    const inTime = finite(entity.in);
    const outTime = finite(entity.out);
    if (inTime !== undefined && (inTime < 0 || inTime > scene.duration)) add('clamp', `${path}.in`, 'Layer in point was clamped to the scene duration.');
    if (outTime !== undefined && (outTime < 0 || outTime > scene.duration)) add('clamp', `${path}.out`, 'Layer out point was clamped to the scene duration.');
    if (inTime !== undefined && outTime !== undefined && inTime > outTime) add('rewrite', `${path}.out`, 'Inverted layer range was collapsed for safety.');

    if (Array.isArray(entity.sounds)) {
      entity.sounds.forEach((sound, index) => {
        if (!isRecord(sound) || typeof sound.effect !== 'string' || !SOUND_EFFECTS.has(sound.effect)) {
          add('drop', `${path}.sounds[${index}]`, 'Unsupported sound cue was removed.');
          return;
        }
        const t = finite(sound.t);
        if (t !== undefined && (t < 0 || t > scene.duration)) add('clamp', `${path}.sounds[${index}].t`, 'Sound cue time was clamped to the scene duration.');
        const volume = finite(sound.volume);
        if (volume !== undefined && (volume < 0 || volume > 1)) add('clamp', `${path}.sounds[${index}].volume`, 'Sound cue volume was clamped.');
        const pitch = finite(sound.pitch);
        if (pitch !== undefined && (pitch < 0.1 || pitch > 4)) add('clamp', `${path}.sounds[${index}].pitch`, 'Sound cue pitch was clamped.');
      });
    }

    if (Array.isArray(entity.animations)) {
      entity.animations.forEach((track, trackIndex) => {
        if (!isRecord(track) || typeof track.property !== 'string' || !Array.isArray(track.keyframes)) return;
        let previousTime = -Infinity;
        let unsorted = false;
        track.keyframes.forEach((keyframe, keyIndex) => {
          if (!isRecord(keyframe)) {
            add('drop', `${path}.animations[${trackIndex}].keyframes[${keyIndex}]`, 'Invalid keyframe was removed.');
            return;
          }
          const t = finite(keyframe.t);
          if (t === undefined) add('drop', `${path}.animations[${trackIndex}].keyframes[${keyIndex}]`, 'Keyframe without a valid time was removed.');
          else {
            if (t < previousTime) unsorted = true;
            previousTime = t;
            if (t < 0 || t > scene.duration) add('clamp', `${path}.animations[${trackIndex}].keyframes[${keyIndex}].t`, 'Keyframe time was clamped to the scene duration.');
          }
        });
        if (unsorted) add('rewrite', `${path}.animations[${trackIndex}].keyframes`, 'Keyframes were sorted by time.');
      });
    }
  });

  return {
    schema: 'motif.sanitizerReceipt.v1',
    status: totalChanges > 0 ? 'repaired' : 'unchanged',
    summary,
    changes,
    totalChanges,
    truncated: totalChanges > changes.length,
  };
}

function doctorBlock(report: SceneDoctorReport) {
  return {
    status: doctorStatusForSummary(report.summary),
    ok: report.ok,
    summary: { ...report.summary },
    diagnostics: report.diagnostics,
  };
}

function sourceVerb(source: IntakeSource): string {
  if (source === 'assist-new') return 'Generated';
  if (source === 'assist-edit') return 'Applied edit to';
  return 'Opened';
}

function buildLabel(sanitizer: SanitizerReceipt, status: ExportDoctorStatus, summary: SceneDoctorReport['summary']): string {
  if (sanitizer.totalChanges === 0 && status === 'clean') return 'Intake check: Clean';
  const repaired = sanitizer.totalChanges === 1 ? '1 repaired' : `${sanitizer.totalChanges} repaired`;
  if (status === 'clean') return `Intake check: ${repaired} / clean`;
  return `Intake check: ${repaired} / ${summary.total} to review`;
}

function buildMessage(source: IntakeSource, scene: Scene, sanitizer: SanitizerReceipt, status: ExportDoctorStatus, summary: SceneDoctorReport['summary']): string {
  const repairText =
    sanitizer.totalChanges > 0
      ? `Motif normalized ${sanitizer.totalChanges} import issue${sanitizer.totalChanges === 1 ? '' : 's'}.`
      : 'No sanitizer repairs were needed.';
  const doctorText =
    status === 'clean'
      ? 'Doctor is clean after intake.'
      : `Doctor has ${formatDoctorSummary(summary)} after intake. Review before sharing.`;
  return `${sourceVerb(source)} ${scene.name}. ${repairText} ${doctorText}`;
}

export function buildIntakeReceipt(raw: unknown, scene: Scene, options: IntakeReceiptOptions): IntakeDoctorReceipt {
  const rawDoctor = doctorScene(raw);
  const doctorReport = doctorScene(scene);
  const sanitizer = buildSanitizerReceipt(raw, scene);
  const doctor = doctorBlock(doctorReport);
  return {
    schema: 'motif.intakeReceipt.v1',
    source: options.source,
    ...(options.file ? { file: options.file } : {}),
    sceneName: scene.name,
    importedAt: options.importedAt ?? Date.now(),
    label: buildLabel(sanitizer, doctor.status, doctor.summary),
    message: buildMessage(options.source, scene, sanitizer, doctor.status, doctor.summary),
    sanitizer,
    rawDoctor: { ok: rawDoctor.ok, summary: { ...rawDoctor.summary } },
    doctor,
    repairQueue: buildSceneRepairQueue(scene, doctorReport),
  };
}

export function refreshIntakeReceipt(receipt: IntakeDoctorReceipt, scene: Scene): IntakeDoctorReceipt {
  const doctorReport = doctorScene(scene);
  const doctor = doctorBlock(doctorReport);
  return {
    ...receipt,
    sceneName: scene.name,
    label: buildLabel(receipt.sanitizer, doctor.status, doctor.summary),
    message: buildMessage(receipt.source, scene, receipt.sanitizer, doctor.status, doctor.summary),
    doctor,
    repairQueue: buildSceneRepairQueue(scene, doctorReport),
  };
}

export function formatIntakeDoctorLine(receipt: IntakeDoctorReceipt): string {
  return receipt.doctor.status === 'clean'
    ? 'Doctor intake: clean'
    : `Doctor intake: ${formatDoctorSummary(receipt.doctor.summary)}`;
}
