/**
 * Motif scene format — the single source of truth for an animation.
 *
 * A Scene is a pure-data document: the renderer is a deterministic function
 * of (scene, time). This is what makes the format AI-native — Claude reads
 * and writes this JSON directly, and the editor manipulates the same object.
 */

export type EaseName =
  | 'linear'
  | 'easeIn'
  | 'easeOut'
  | 'easeInOut'
  | 'quintOut'
  | 'quintInOut'
  | 'expoOut'
  | 'expoInOut'
  | 'backOut'
  | 'backInOut'
  | 'elasticOut'
  | 'bounceOut'
  | 'smooth';

export interface Keyframe {
  /** seconds */
  t: number;
  value: number | string;
  /** easing used to arrive at this keyframe from the previous one.
   *  A name from EaseName, or a custom cubic-bezier [x1, y1, x2, y2]. */
  ease?: EaseName | [number, number, number, number];
}

export interface Track {
  /** property name on the entity, e.g. 'x', 'opacity', 'radius', 'fill' */
  property: string;
  keyframes: Keyframe[];
}

/** Procedural motion layered on top of keyframed values. */
export type Behavior =
  | { kind: 'drift'; ampX?: number; ampY?: number; speed?: number; phase?: number }
  | { kind: 'orbit'; radius?: number; speed?: number; phase?: number }
  | { kind: 'pulse'; property?: 'scale' | 'opacity'; amount?: number; speed?: number; phase?: number }
  | { kind: 'spin'; speed?: number }
  | { kind: 'wobble'; amount?: number; speed?: number; phase?: number };

export type EntityType =
  | 'circle'
  | 'ring'
  | 'rect'
  | 'line'
  | 'polygon'
  | 'star'
  | 'polyline'
  | 'text'
  | 'wave'
  | 'blob'
  | 'dotgrid'
  | 'particles'
  | 'aurora'
  | 'orb'
  | 'glass'
  | 'linegrid'
  | 'dottext'
  | 'image'
  | 'dotimage'
  | 'group';

/**
 * After-Effects-style repeater: draws `count` copies of the entity. Copy i
 * applies the per-copy transform i times (composed sequentially, so a
 * translate + rotate pair sweeps copies along an arc) and is resolved at
 * time t - delay * i, so keyframes and behaviors stagger automatically.
 */
export interface Repeat {
  count: number;
  /** per-copy translation (composed in the rotated/scaled frame) */
  offsetX?: number;
  offsetY?: number;
  /** per-copy rotation in degrees */
  rotate?: number;
  /** per-copy uniform scale multiplier (1 = none) */
  scaleStep?: number;
  /** per-copy opacity multiplier (1 = none) */
  opacityStep?: number;
  /** per-copy time shift in seconds: copy i plays at t - delay * i */
  delay?: number;
}

/** Per-entity gradient fill; overrides `fill` when present. */
export interface FillGradient {
  type?: 'linear' | 'radial';
  from: string;
  to: string;
  /** degrees; 0 = left to right (linear only) */
  angle?: number;
}

/** Synthesized sound effects. Everything is generated, like the visuals. */
export type SoundEffect =
  | 'pop'      // damped knock — entrances, landings
  | 'thud'     // deep knock — big forms
  | 'tick'     // tiny tap — typewriter chars, per-element steps
  | 'chime'    // muted accent — use sparingly, explicit only
  | 'rise'     // low sweep up — assemblies, growth
  | 'whoosh'   // dark air — long draw-ons, arcs, travels
  | 'swipe'    // short motion gesture — quick moves
  | 'grain'    // granular micro-tap cluster — textures, assemblies
  | 'bloom'    // soft low swell — text arrivals, big soft moments
  | 'shimmer'  // dark airy pad — auroras, glows
  | 'hum';     // low breathing drone — orb presence

/**
 * One sound event. When `t` is omitted the cue plays at the entity's
 * entrance (the end of its first keyframed gesture). Cues on entities with
 * a repeater echo per copy automatically.
 */
export interface SoundCue {
  effect: SoundEffect;
  /** absolute scene seconds; omit for the entity's entrance moment */
  t?: number;
  /** 0..1, default per-effect */
  volume?: number;
  /** playback pitch multiplier, 1 = native */
  pitch?: number;
  /** seconds; pads and sweeps stretch to this */
  duration?: number;
}

/**
 * Sound themes: the same derived cues voiced through different libraries.
 * thock = deep, felt, physical (default). air = breath and air movement.
 * mech = damped mechanical taps. pulse = soft synth, transposed low.
 */
export type SoundTheme = 'thock' | 'air' | 'mech' | 'pulse';

export interface SceneAudio {
  /** master volume 0..1 (default 0.8) */
  master?: number;
  /** derive cues automatically from the choreography when an entity has no explicit sounds (default true) */
  auto?: boolean;
  /** sound library used to voice the cues (default 'thock') */
  theme?: SoundTheme;
}

export type BlendMode = 'normal' | 'lighter' | 'multiply' | 'screen' | 'overlay';

export interface Entity {
  id: string;
  type: EntityType;
  /** display name in the layers panel */
  name?: string;
  visible?: boolean;

  // ---- common transform / paint (all animatable) ----
  x: number;
  y: number;
  rotation?: number; // degrees
  scale?: number;
  opacity?: number; // 0..1
  /** seconds; entity is not drawn before this scene time */
  in?: number;
  /** seconds; entity is not drawn at or after this scene time */
  out?: number;
  /** editor-only pitch deck ownership; preserves edited beats during deck structure changes */
  deckSlideId?: string;
  /** editor semantic identity for carried actors across deck beats */
  actorId?: string;
  fill?: string; // css color or 'none'
  stroke?: string; // css color or 'none'
  strokeWidth?: number;
  /** soft glow radius in px (0 = none) */
  glow?: number;
  glowColor?: string;
  blend?: BlendMode;

  // ---- type-specific (all numeric ones animatable) ----
  /** circle/ring/polygon/star/blob */
  radius?: number;
  /** ring: arc sweep in degrees (0..360) — animate for arc reveals */
  sweep?: number;
  /** ring: arc start angle in degrees */
  startAngle?: number;
  /** rect */
  w?: number;
  h?: number;
  cornerRadius?: number;
  /** line: endpoint */
  x2?: number;
  y2?: number;
  /** line/polyline draw-on progress 0..1 */
  progress?: number;
  /** polygon sides / star points */
  sides?: number;
  /** star inner radius */
  innerRadius?: number;
  /** polyline: flat list [x1,y1,x2,y2,...] in scene coords */
  points?: number[];
  /** polyline: smooth with catmull-rom */
  smooth?: boolean;
  closed?: boolean;
  /** text */
  text?: string;
  fontSize?: number;
  /** 'sans' | 'serif' | 'mono' */
  font?: string;
  weight?: number;
  letterSpacing?: number;
  align?: 'left' | 'center' | 'right';
  /** wave: horizontal extent, amplitude, cycles across extent, scroll speed */
  width?: number;
  amplitude?: number;
  frequency?: number;
  speed?: number;
  /** blob: organic wobble amount 0..1 and segment count */
  wobble?: number;
  detail?: number;
  /** dotgrid */
  rows?: number;
  cols?: number;
  spacing?: number;
  dotRadius?: number;
  /** dotgrid ripple: dots scale/offset in a radial wave */
  rippleAmp?: number;
  rippleSpeed?: number;
  /** dotgrid flow field: organic drift of the whole field */
  flowAmp?: number;
  flowSpeed?: number;
  flowScale?: number;
  /** dotgrid focal point (scene coords, animatable): nearby dots displace and brighten.
   *  Positive focusStrength repels, negative attracts. */
  focusX?: number;
  focusY?: number;
  focusRadius?: number;
  focusStrength?: number;
  /** aurora: soft drifting color blobs. colors = 2-5 css colors */
  colors?: string[];
  blobs?: number;
  /** orb: halo size in px beyond radius; rim undulation uses wobble/detail/speed */
  aura?: number;
  /** glass panel: gradient border colors and moving light sweep */
  borderFrom?: string;
  borderTo?: string;
  /** light sweep position 0..1 across the panel (animatable; <0 or >1 hides it) */
  shine?: number;
  shineWidth?: number;
  /** linegrid: blueprint line grid over w x h; ticks draws + marks at intersections */
  ticks?: boolean;
  tickSize?: number;
  /** dashed strokes (line, polyline, ring, wave, linegrid, rect):
   *  dash length, gap length, offset (animate dashOffset for marching lines) */
  dash?: number;
  gap?: number;
  dashOffset?: number;
  /** dottext: dot-matrix type. progress 0..1 assembles dots from scatter */
  scatter?: number;
  /** text: typewriter cursor block when progress < 1 */
  cursor?: boolean;
  /** image / dotimage: data URL or path of the source picture */
  src?: string;
  /** marks this entity as a logo slot: uploading a logo replaces its src */
  logoSlot?: boolean;
  /** dotimage: 'source' colors dots from the picture's pixels, 'fill' uses the fill color */
  colorMode?: 'source' | 'fill';
  /** particles */
  count?: number;
  /** particles: spawn area radius */
  spread?: number;
  sizeMin?: number;
  sizeMax?: number;
  /** particles: drift direction in degrees */
  direction?: number;
  /** per-entity random seed */
  seed?: number;

  /** group: child entities in coordinates relative to the group's x,y.
   *  The group's transform and opacity apply to all children. */
  children?: Entity[];

  /** gradient fill (overrides fill when present) */
  fillGradient?: FillGradient;

  /** repeater: systematic copies with composed transforms and time stagger */
  repeat?: Repeat;

  /** explicit sound cues; [] silences this entity even when scene audio.auto is on */
  sounds?: SoundCue[];

  animations?: Track[];
  behaviors?: Behavior[];
}

export interface SceneGradient {
  from: string;
  to: string;
  /** degrees; 0 = left→right, 90 = top→bottom */
  angle?: number;
  type?: 'linear' | 'radial';
}

export type DeckTransitionKind = 'wash' | 'cut';

export interface DeckSlideBoundary {
  id: string;
  label: string;
  role: string;
  templateId: string;
  /** inbound transition from the previous slide; omitted for the first slide */
  transition?: DeckTransitionKind;
  /** seconds from the start of the composed scene */
  start: number;
  /** seconds until the next slide boundary or scene end */
  duration: number;
}

export interface SceneDeckMetadata {
  kind: 'pitch';
  slides: DeckSlideBoundary[];
}

export interface Scene {
  name: string;
  width: number;
  height: number;
  /** seconds */
  duration: number;
  fps: number;
  background: string;
  bgGradient?: SceneGradient;
  /** editor swatches: brand colors offered in every color field (renderer ignores) */
  palette?: string[];
  /** editor default for new manually-added keyframes */
  defaultEase?: EaseName;
  /** subtle film grain 0..1 */
  grain?: number;
  seed?: number;
  /** sound design settings; omit for defaults (auto sound on, master 0.8) */
  audio?: SceneAudio;
  /** editor deck metadata; renderer ignores it */
  deck?: SceneDeckMetadata;
  entities: Entity[];
}

export const FONT_STACKS: Record<string, string> = {
  sans: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
  serif: "Georgia, 'Times New Roman', 'Iowan Old Style', serif",
  mono: "'Cascadia Code', 'SF Mono', 'JetBrains Mono', Consolas, monospace",
};

export function defaultScene(): Scene {
  return {
    name: 'Untitled',
    width: 1920,
    height: 1080,
    duration: 6,
    fps: 60,
    background: '#0A0A0B',
    entities: [],
  };
}
