import type {
  Behavior,
  BlendMode,
  DeckSlideBoundary,
  EaseName,
  Entity,
  EntityType,
  FillGradient,
  Keyframe,
  Repeat,
  Scene,
  SceneAudio,
  SceneDeckMetadata,
  SceneGradient,
  SoundCue,
  SoundEffect,
  SoundTheme,
  Track,
} from './types';
import { EASE_CHOICES } from './tracks';

const EASE_NAMES = new Set<EaseName>(EASE_CHOICES.map((e) => e.value));
const SOUND_THEMES = new Set<SoundTheme>(['thock', 'air', 'mech', 'pulse']);
const SOUND_EFFECTS = new Set<SoundEffect>([
  'pop',
  'thud',
  'tick',
  'chime',
  'rise',
  'whoosh',
  'swipe',
  'grain',
  'bloom',
  'shimmer',
  'hum',
]);
const ENTITY_TYPES = new Set<EntityType>([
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
const BLEND_MODES = new Set<BlendMode>(['normal', 'lighter', 'multiply', 'screen', 'overlay']);
const ALIGNMENTS = new Set<Entity['align']>(['left', 'center', 'right']);
const COLOR_MODES = new Set<Entity['colorMode']>(['source', 'fill']);
const GRADIENT_TYPES = new Set<NonNullable<FillGradient['type']>>(['linear', 'radial']);
const BEHAVIOR_KINDS = new Set<Behavior['kind']>(['drift', 'orbit', 'pulse', 'spin', 'wobble']);
const CSS_COLOR = /^(#[0-9a-fA-F]{3}|#[0-9a-fA-F]{4}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|rgba?\([^)]+\)|hsla?\([^)]+\)|transparent)$/;

const NUMERIC_ENTITY_KEYS: (keyof Entity & string)[] = [
  'rotation',
  'scale',
  'opacity',
  'strokeWidth',
  'glow',
  'radius',
  'sweep',
  'startAngle',
  'w',
  'h',
  'cornerRadius',
  'x2',
  'y2',
  'progress',
  'sides',
  'innerRadius',
  'fontSize',
  'weight',
  'letterSpacing',
  'width',
  'amplitude',
  'frequency',
  'speed',
  'wobble',
  'detail',
  'rows',
  'cols',
  'spacing',
  'dotRadius',
  'rippleAmp',
  'rippleSpeed',
  'flowAmp',
  'flowSpeed',
  'flowScale',
  'focusX',
  'focusY',
  'focusRadius',
  'focusStrength',
  'blobs',
  'aura',
  'shine',
  'shineWidth',
  'tickSize',
  'dash',
  'gap',
  'dashOffset',
  'scatter',
  'count',
  'spread',
  'sizeMin',
  'sizeMax',
  'direction',
  'seed',
];

const STRING_ENTITY_KEYS: (keyof Entity & string)[] = ['name', 'text', 'font'];
const COLOR_ENTITY_KEYS: (keyof Entity & string)[] = ['fill', 'stroke', 'glowColor', 'borderFrom', 'borderTo'];
const BOOLEAN_ENTITY_KEYS: (keyof Entity & string)[] = ['visible', 'smooth', 'closed', 'cursor', 'logoSlot', 'ticks'];
const NUMERIC_TRACK_PROPERTIES = new Set<string>(['x', 'y', ...NUMERIC_ENTITY_KEYS]);
const COLOR_TRACK_PROPERTIES = new Set<string>(COLOR_ENTITY_KEYS);
const TEXT_TRACK_PROPERTIES = new Set<string>(['text']);

function sanitizePalette(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const colors = value
    .filter((c): c is string => typeof c === 'string')
    .map((c) => c.trim().toUpperCase())
    .filter((c) => /^#[0-9A-F]{6}$/.test(c));
  return colors.length ? [...new Set(colors)].slice(0, 10) : undefined;
}

function sanitizeDefaultEase(value: unknown): EaseName | undefined {
  return typeof value === 'string' && EASE_NAMES.has(value as EaseName) ? (value as EaseName) : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function finite(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function sanitizeCssColor(value: unknown, allowNone = false): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (allowNone && trimmed === 'none') return trimmed;
  return CSS_COLOR.test(trimmed) ? trimmed : undefined;
}

function hasControlCharacter(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 31 || code === 127) return true;
  }
  return false;
}

export function sanitizeImageSrc(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const src = value.trim();
  if (!src || src.includes('\\') || hasControlCharacter(src) || src.startsWith('//')) return undefined;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(src)) return src;
  if (src.startsWith('blob:')) return src;
  if (!/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(src)) return src;
  if (!/^https?:\/\//i.test(src)) return undefined;
  const origin = typeof globalThis.location?.origin === 'string' ? globalThis.location.origin : undefined;
  if (!origin) return undefined;
  try {
    return new URL(src).origin === origin ? src : undefined;
  } catch {
    return undefined;
  }
}

function sanitizeAudio(value: unknown, fallback?: SceneAudio): SceneAudio | undefined {
  if (typeof value !== 'object' || value === null) return fallback;
  const raw = value as Partial<SceneAudio>;
  const audio: SceneAudio = {};
  if (typeof raw.master === 'number' && Number.isFinite(raw.master)) audio.master = Math.max(0, Math.min(1, raw.master));
  if (typeof raw.auto === 'boolean') audio.auto = raw.auto;
  if (typeof raw.theme === 'string' && SOUND_THEMES.has(raw.theme as SoundTheme)) audio.theme = raw.theme as SoundTheme;
  return Object.keys(audio).length ? { ...fallback, ...audio } : fallback;
}

function sanitizeDeckString(value: unknown, fallback: string, maxLength: number): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed || hasControlCharacter(trimmed)) return fallback;
  return trimmed.slice(0, maxLength);
}

function sanitizeDeckTransition(value: unknown, fallback?: DeckSlideBoundary['transition']): DeckSlideBoundary['transition'] {
  if (value === 'wash' || value === 'cut') return value;
  if (value !== undefined) return 'wash';
  return fallback;
}

function sanitizeDeck(value: unknown, duration: number, fallback?: SceneDeckMetadata): SceneDeckMetadata | undefined {
  if (!isRecord(value)) return fallback;
  if (value.kind !== 'pitch' || !Array.isArray(value.slides)) return fallback;
  const slides: DeckSlideBoundary[] = [];
  const seen = new Set<string>();
  for (let index = 0; index < value.slides.length && slides.length < 80; index++) {
    const raw = value.slides[index];
    if (!isRecord(raw)) continue;
    const start = finite(raw.start);
    const slideDuration = finite(raw.duration);
    if (start === undefined || slideDuration === undefined || slideDuration <= 0) continue;
    const safeStart = round3(clamp(start, 0, Math.max(0, duration - 0.1)));
    const safeDuration = round3(clamp(slideDuration, 0.1, Math.max(0.1, duration - safeStart)));
    const fallbackId = `slide-${slides.length + 1}`;
    let id = sanitizeDeckString(raw.id, fallbackId, 64).replace(/\s+/g, '-');
    while (seen.has(id)) id = `${id}-x`;
    seen.add(id);
    const fallbackTransition = fallback?.slides.find((slide) => slide.id === id)?.transition;
    const transition = sanitizeDeckTransition(raw.transition, fallbackTransition);
    slides.push({
      id,
      label: sanitizeDeckString(raw.label, `Slide ${slides.length + 1}`, 48),
      role: sanitizeDeckString(raw.role, 'Beat', 48),
      templateId: sanitizeDeckString(raw.templateId, 'unknown', 96),
      ...(transition ? { transition } : {}),
      start: safeStart,
      duration: safeDuration,
    });
  }
  return slides.length ? { kind: 'pitch', slides } : fallback;
}

function sanitizeEase(value: unknown): Keyframe['ease'] | undefined {
  const named = sanitizeDefaultEase(value);
  if (named) return named;
  if (!Array.isArray(value) || value.length !== 4) return undefined;
  const nums = value.map(finite);
  if (nums.some((n) => n === undefined)) return undefined;
  return [
    clamp(nums[0]!, 0, 1),
    clamp(nums[1]!, -2, 2),
    clamp(nums[2]!, 0, 1),
    clamp(nums[3]!, -2, 2),
  ];
}

function sanitizeKeyframe(value: unknown, duration: number, property: string): Keyframe | null {
  if (!isRecord(value)) return null;
  const t = finite(value.t);
  const rawValue = value.value;
  if (t === undefined) return null;
  let sanitizedValue: Keyframe['value'];
  if (NUMERIC_TRACK_PROPERTIES.has(property)) {
    const numberValue = finite(rawValue);
    if (numberValue === undefined) return null;
    sanitizedValue = round3(numberValue);
  } else if (COLOR_TRACK_PROPERTIES.has(property)) {
    const color = sanitizeCssColor(rawValue, property === 'fill' || property === 'stroke');
    if (!color) return null;
    sanitizedValue = color;
  } else if (TEXT_TRACK_PROPERTIES.has(property) && typeof rawValue === 'string') {
    sanitizedValue = rawValue;
  } else {
    return null;
  }
  const keyframe: Keyframe = {
    t: round3(clamp(t, 0, duration)),
    value: sanitizedValue,
  };
  const ease = sanitizeEase(value.ease);
  if (ease) keyframe.ease = ease;
  return keyframe;
}

function sanitizeTracks(value: unknown, duration: number): Track[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const tracks: Track[] = [];
  const seen = new Set<string>();
  for (const raw of value) {
    if (!isRecord(raw) || typeof raw.property !== 'string') continue;
    const property = raw.property.trim();
    if (
      !property ||
      seen.has(property) ||
      (!NUMERIC_TRACK_PROPERTIES.has(property) && !COLOR_TRACK_PROPERTIES.has(property) && !TEXT_TRACK_PROPERTIES.has(property))
    ) {
      continue;
    }
    if (!Array.isArray(raw.keyframes)) continue;
    const keyframes = raw.keyframes
      .map((kf) => sanitizeKeyframe(kf, duration, property))
      .filter((kf): kf is Keyframe => !!kf)
      .sort((a, b) => a.t - b.t);
    if (!keyframes.length) continue;
    seen.add(property);
    tracks.push({ property, keyframes });
  }
  return tracks.length ? tracks : undefined;
}

function sanitizeGradient(value: unknown): FillGradient | undefined {
  if (
    !isRecord(value) ||
    typeof value.from !== 'string' ||
    typeof value.to !== 'string' ||
    !sanitizeCssColor(value.from) ||
    !sanitizeCssColor(value.to)
  ) {
    return undefined;
  }
  const gradient: FillGradient = { from: sanitizeCssColor(value.from)!, to: sanitizeCssColor(value.to)! };
  if (typeof value.type === 'string' && GRADIENT_TYPES.has(value.type as NonNullable<FillGradient['type']>)) {
    gradient.type = value.type as NonNullable<FillGradient['type']>;
  }
  const angle = finite(value.angle);
  if (angle !== undefined) gradient.angle = round3(angle);
  return gradient;
}

function sanitizeSceneGradient(value: unknown): SceneGradient | undefined {
  const gradient = sanitizeGradient(value);
  if (!gradient) return undefined;
  return { ...gradient, type: gradient.type };
}

function sanitizeRepeat(value: unknown): Repeat | undefined {
  if (!isRecord(value)) return undefined;
  const rawCount = finite(value.count);
  if (rawCount === undefined) return undefined;
  const repeat: Repeat = { count: Math.floor(clamp(rawCount, 1, 240)) };
  const offsetX = finite(value.offsetX);
  const offsetY = finite(value.offsetY);
  const rotate = finite(value.rotate);
  const scaleStep = finite(value.scaleStep);
  const opacityStep = finite(value.opacityStep);
  const delay = finite(value.delay);
  if (offsetX !== undefined) repeat.offsetX = round3(offsetX);
  if (offsetY !== undefined) repeat.offsetY = round3(offsetY);
  if (rotate !== undefined) repeat.rotate = round3(rotate);
  if (scaleStep !== undefined) repeat.scaleStep = round3(Math.max(0.05, scaleStep));
  if (opacityStep !== undefined) repeat.opacityStep = round3(clamp(opacityStep, 0, 1));
  if (delay !== undefined) repeat.delay = round3(Math.max(0, delay));
  return repeat;
}

function sanitizeBehavior(value: unknown): Behavior | null {
  if (!isRecord(value) || typeof value.kind !== 'string' || !BEHAVIOR_KINDS.has(value.kind as Behavior['kind'])) return null;
  const opt = (key: string) => {
    const n = finite(value[key]);
    return n === undefined ? undefined : round3(n);
  };
  switch (value.kind) {
    case 'drift': {
      const behavior: Behavior = { kind: 'drift' };
      const ampX = opt('ampX');
      const ampY = opt('ampY');
      const speed = opt('speed');
      const phase = opt('phase');
      if (ampX !== undefined) behavior.ampX = ampX;
      if (ampY !== undefined) behavior.ampY = ampY;
      if (speed !== undefined) behavior.speed = speed;
      if (phase !== undefined) behavior.phase = phase;
      return behavior;
    }
    case 'orbit': {
      const behavior: Behavior = { kind: 'orbit' };
      const radius = opt('radius');
      const speed = opt('speed');
      const phase = opt('phase');
      if (radius !== undefined) behavior.radius = radius;
      if (speed !== undefined) behavior.speed = speed;
      if (phase !== undefined) behavior.phase = phase;
      return behavior;
    }
    case 'pulse': {
      const behavior: Behavior = { kind: 'pulse' };
      const property = value.property === 'opacity' ? 'opacity' : value.property === 'scale' ? 'scale' : undefined;
      const amount = opt('amount');
      const speed = opt('speed');
      const phase = opt('phase');
      if (property !== undefined) behavior.property = property;
      if (amount !== undefined) behavior.amount = amount;
      if (speed !== undefined) behavior.speed = speed;
      if (phase !== undefined) behavior.phase = phase;
      return behavior;
    }
    case 'spin': {
      const behavior: Behavior = { kind: 'spin' };
      const speed = opt('speed');
      if (speed !== undefined) behavior.speed = speed;
      return behavior;
    }
    case 'wobble': {
      const behavior: Behavior = { kind: 'wobble' };
      const amount = opt('amount');
      const speed = opt('speed');
      const phase = opt('phase');
      if (amount !== undefined) behavior.amount = amount;
      if (speed !== undefined) behavior.speed = speed;
      if (phase !== undefined) behavior.phase = phase;
      return behavior;
    }
    default:
      return null;
  }
}

function sanitizeBehaviors(value: unknown): Behavior[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const behaviors = value.map(sanitizeBehavior).filter((b): b is Behavior => !!b);
  return behaviors.length ? behaviors : undefined;
}

function sanitizeSounds(value: unknown, duration: number): SoundCue[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const sounds: SoundCue[] = [];
  for (const raw of value) {
    if (!isRecord(raw) || typeof raw.effect !== 'string' || !SOUND_EFFECTS.has(raw.effect as SoundEffect)) continue;
    const cue: SoundCue = { effect: raw.effect as SoundEffect };
    const t = finite(raw.t);
    const volume = finite(raw.volume);
    const pitch = finite(raw.pitch);
    const cueDuration = finite(raw.duration);
    if (t !== undefined) cue.t = round3(clamp(t, 0, duration));
    if (volume !== undefined) cue.volume = round3(clamp(volume, 0, 1));
    if (pitch !== undefined) cue.pitch = round3(clamp(pitch, 0.1, 4));
    if (cueDuration !== undefined) cue.duration = round3(clamp(cueDuration, 0, 30));
    sounds.push(cue);
  }
  return sounds.length || value.length === 0 ? sounds : undefined;
}

function sanitizePoints(value: unknown): number[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const points = value.map(finite).filter((n): n is number => n !== undefined).map(round3);
  return points.length >= 4 ? points : undefined;
}

function sanitizeColors(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const colors = value
    .map((c) => sanitizeCssColor(c))
    .filter((c): c is string => !!c)
    .slice(0, 8);
  return colors.length ? colors : undefined;
}

function uniqueId(raw: unknown, fallback: string, seen: Set<string>): string {
  let id = typeof raw === 'string' && raw.trim() ? raw.trim() : fallback;
  while (seen.has(id)) id = `${id}-x`;
  seen.add(id);
  return id;
}

function sanitizeEntity(
  raw: unknown,
  scene: Pick<Scene, 'width' | 'height' | 'duration'>,
  seen: Set<string>,
  index: number,
  allowGroup: boolean,
  fallbackX: number,
  fallbackY: number
): Entity | null {
  if (!isRecord(raw) || typeof raw.type !== 'string' || !ENTITY_TYPES.has(raw.type as EntityType)) return null;
  const type = raw.type as EntityType;
  if (type === 'group' && !allowGroup) return null;

  const id = uniqueId(raw.id, `entity-${index + 1}`, seen);
  const entity: Entity = {
    id,
    type,
    x: round3(finite(raw.x) ?? fallbackX),
    y: round3(finite(raw.y) ?? fallbackY),
  };
  const out = entity as unknown as Record<string, unknown>;

  for (const key of STRING_ENTITY_KEYS) {
    if (typeof raw[key] === 'string') out[key] = raw[key];
  }
  const src = sanitizeImageSrc(raw.src);
  if (src) entity.src = src;
  for (const key of COLOR_ENTITY_KEYS) {
    const color = sanitizeCssColor(raw[key], key === 'fill' || key === 'stroke');
    if (color) out[key] = color;
  }
  for (const key of BOOLEAN_ENTITY_KEYS) {
    if (typeof raw[key] === 'boolean') out[key] = raw[key];
  }
  for (const key of NUMERIC_ENTITY_KEYS) {
    const n = finite(raw[key]);
    if (n !== undefined) out[key] = round3(n);
  }
  const inTime = finite(raw.in);
  const outTime = finite(raw.out);
  if (inTime !== undefined) entity.in = round3(clamp(inTime, 0, scene.duration));
  if (outTime !== undefined) entity.out = round3(clamp(outTime, 0, scene.duration));
  if (typeof entity.in === 'number' && typeof entity.out === 'number' && entity.out < entity.in) {
    entity.out = entity.in;
  }
  if (typeof raw.deckSlideId === 'string' && raw.deckSlideId.trim()) {
    entity.deckSlideId = raw.deckSlideId.trim();
  }
  if (typeof raw.actorId === 'string' && raw.actorId.trim()) {
    entity.actorId = raw.actorId.trim();
  }
  if (typeof raw.blend === 'string' && BLEND_MODES.has(raw.blend as BlendMode)) entity.blend = raw.blend as BlendMode;
  if (typeof raw.align === 'string' && ALIGNMENTS.has(raw.align as Entity['align'])) entity.align = raw.align as Entity['align'];
  if (typeof raw.colorMode === 'string' && COLOR_MODES.has(raw.colorMode as Entity['colorMode'])) {
    entity.colorMode = raw.colorMode as Entity['colorMode'];
  }

  const points = sanitizePoints(raw.points);
  if (points) entity.points = points;
  const colors = sanitizeColors(raw.colors);
  if (colors) entity.colors = colors;
  const fillGradient = sanitizeGradient(raw.fillGradient);
  if (fillGradient) entity.fillGradient = fillGradient;
  const repeat = sanitizeRepeat(raw.repeat);
  if (repeat) entity.repeat = repeat;
  const animations = sanitizeTracks(raw.animations, scene.duration);
  if (animations) entity.animations = animations;
  const behaviors = sanitizeBehaviors(raw.behaviors);
  if (behaviors) entity.behaviors = behaviors;
  const sounds = sanitizeSounds(raw.sounds, scene.duration);
  if (sounds) entity.sounds = sounds;

  if (type === 'group') {
    const childSeen = new Set<string>();
    const children = Array.isArray(raw.children)
      ? raw.children
          .map((child, childIndex) => sanitizeEntity(child, scene, childSeen, childIndex, false, 0, 0))
          .filter((child): child is Entity => !!child)
      : [];
    entity.children = children;
  }

  return entity;
}

export function sanitizeScene(raw: unknown, fallback?: Scene): Scene {
  if (typeof raw !== 'object' || raw === null) throw new Error('Scene is not an object');
  const s = raw as Partial<Scene>;
  if (!Array.isArray(s.entities)) throw new Error('Scene has no entities array');
  const width = finite(s.width);
  const height = finite(s.height);
  const duration = finite(s.duration);
  const fps = finite(s.fps);
  const scene: Scene = {
    name: typeof s.name === 'string' ? s.name : 'Untitled',
    width: width !== undefined ? Math.round(clamp(width, 16, 7680)) : 1920,
    height: height !== undefined ? Math.round(clamp(height, 16, 7680)) : 1080,
    duration: duration !== undefined && duration > 0 ? round3(clamp(duration, 0.1, 60)) : 6,
    fps: fps !== undefined ? Math.round(clamp(fps, 12, 60)) : 60,
    background: sanitizeCssColor(s.background) ?? '#0A0A0B',
    entities: [],
  };
  scene.bgGradient = sanitizeSceneGradient(s.bgGradient);
  scene.palette = sanitizePalette(s.palette) ?? fallback?.palette;
  scene.defaultEase = sanitizeDefaultEase(s.defaultEase) ?? fallback?.defaultEase;
  scene.audio = sanitizeAudio(s.audio, fallback?.audio);
  scene.deck = sanitizeDeck(s.deck, scene.duration, fallback?.deck);
  const grain = finite(s.grain);
  const seed = finite(s.seed);
  if (grain !== undefined) scene.grain = round3(clamp(grain, 0, 0.2));
  if (seed !== undefined) scene.seed = Math.round(seed);

  const seen = new Set<string>();
  for (const [index, entity] of s.entities.entries()) {
    const sanitized = sanitizeEntity(entity, scene, seen, index, true, scene.width / 2, scene.height / 2);
    if (sanitized) scene.entities.push(sanitized);
  }
  return scene;
}
