import type { Scene, SoundEffect, SoundTheme } from './types';
import { mulberry32 } from './rng';
import { EFFECT_DEFAULTS, effectiveCues, type ResolvedCue } from './autosound';

/**
 * Synthesized sound design. Every effect is generated with Web Audio
 * primitives (no samples), parameterized by pitch/volume/duration, and
 * scheduled deterministically — the same scene renders the same soundtrack
 * in realtime playback and in offline export.
 *
 * Voicing lives in THEMES: the analyzer decides WHAT sounds (cues with
 * effects), the theme decides HOW it sounds. The default voice is 'thock':
 * deep, damped, physical — a felt knock, not a beep.
 */

const NOISE_SECONDS = 2;
const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();

function getNoise(ctx: BaseAudioContext): AudioBuffer {
  const hit = noiseCache.get(ctx);
  if (hit) return hit;
  const buf = ctx.createBuffer(1, ctx.sampleRate * NOISE_SECONDS, ctx.sampleRate);
  const data = buf.getChannelData(0);
  const rand = mulberry32(0xa11d10);
  for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
  noiseCache.set(ctx, buf);
  return buf;
}

interface CueParams {
  /** context time at which the cue starts */
  when: number;
  volume: number;
  pitch: number;
  duration: number;
  /** deterministic per-cue seed (derived from scene time) for granular voices */
  seed: number;
}

type Sources = AudioScheduledSourceNode[];
type Voice = (ctx: BaseAudioContext, out: AudioNode, p: CueParams) => Sources;

/* ── primitives ─────────────────────────────────────────────────────── */

function envelope(
  ctx: BaseAudioContext,
  out: AudioNode,
  when: number,
  peak: number,
  attack: number,
  release: number,
  hold = 0
): { node: GainNode; stopAt: number } {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), when + attack);
  const releaseStart = when + attack + hold;
  g.gain.setValueAtTime(Math.max(0.0001, peak), releaseStart);
  g.gain.exponentialRampToValueAtTime(0.0001, releaseStart + release);
  g.connect(out);
  return { node: g, stopAt: releaseStart + release + 0.05 };
}

function osc(ctx: BaseAudioContext, type: OscillatorType, freq: number, when: number): OscillatorNode {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(20, freq), when);
  return o;
}

function filt(ctx: BaseAudioContext, type: BiquadFilterType, freq: number, when: number, q = 1): BiquadFilter {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(Math.max(20, freq), when);
  f.Q.value = q;
  return f;
}
type BiquadFilter = BiquadFilterNode;

/**
 * Damped knock: short noise contact + low sine body falling in pitch,
 * lowpassed. `dropFrac` controls how fast the pitch falls — a good keyboard
 * thock drops almost immediately and never rings.
 */
function knock(
  ctx: BaseAudioContext,
  out: AudioNode,
  p: CueParams,
  o: { f0: number; f1: number; bodyDur: number; lp: number; transLp: number; transGain: number; transDur?: number; dropFrac?: number }
): Sources {
  const { when, volume, pitch } = p;
  const sources: Sources = [];
  // contact transient
  if (o.transGain > 0) {
    const env = envelope(ctx, out, when, volume * o.transGain, 0.001, o.transDur ?? 0.012);
    const n = ctx.createBufferSource();
    n.buffer = getNoise(ctx);
    const f = filt(ctx, 'lowpass', o.transLp * Math.sqrt(pitch), when, 0.8);
    n.connect(f);
    f.connect(env.node);
    n.start(when, 0.13, 0.08);
    sources.push(n);
  }
  // resonant body
  const env = envelope(ctx, out, when, volume, 0.0025, o.bodyDur);
  const body = osc(ctx, 'sine', o.f0 * pitch, when);
  body.frequency.exponentialRampToValueAtTime(Math.max(24, o.f1 * pitch), when + o.bodyDur * (o.dropFrac ?? 0.85));
  const lp = filt(ctx, 'lowpass', o.lp, when, 0.7);
  body.connect(lp);
  lp.connect(env.node);
  body.start(when);
  body.stop(env.stopAt);
  sources.push(body);
  return sources;
}

/** Granular cluster: seeded micro-taps scattered across the duration. */
function grainCluster(
  ctx: BaseAudioContext,
  out: AudioNode,
  p: CueParams,
  o: { taps: number; lp: number; tapDur: number; bodyF?: number }
): Sources {
  const rand = mulberry32(p.seed >>> 0 || 1);
  const sources: Sources = [];
  for (let i = 0; i < o.taps; i++) {
    const at = p.when + (i / o.taps) * p.duration + (rand() - 0.5) * (p.duration / o.taps) * 0.9;
    const vol = p.volume * (0.4 + rand() * 0.6) * 0.55;
    const env = envelope(ctx, out, Math.max(p.when, at), vol, 0.001, o.tapDur);
    const n = ctx.createBufferSource();
    n.buffer = getNoise(ctx);
    const f = filt(ctx, 'lowpass', o.lp * (0.8 + rand() * 0.5) * Math.sqrt(p.pitch), Math.max(p.when, at), 0.9);
    n.connect(f);
    f.connect(env.node);
    n.start(Math.max(p.when, at), 0.05 + rand() * 0.4, 0.05);
    sources.push(n);
    if (o.bodyF) {
      const env2 = envelope(ctx, out, Math.max(p.when, at), vol * 0.7, 0.002, o.tapDur * 2.4);
      const b = osc(ctx, 'sine', o.bodyF * p.pitch * (0.85 + rand() * 0.35), Math.max(p.when, at));
      b.connect(env2.node);
      b.start(Math.max(p.when, at));
      b.stop(env2.stopAt);
      sources.push(b);
    }
  }
  return sources;
}

/** Soft low swell-and-release: an abstract bloom, never a ding. */
function lowBloom(
  ctx: BaseAudioContext,
  out: AudioNode,
  p: CueParams,
  o: { f0: number; f1: number; lp: number; noiseGain: number; noiseF: number }
): Sources {
  const { when, volume, pitch, duration } = p;
  const sources: Sources = [];
  const env = envelope(ctx, out, when, volume, duration * 0.5, duration * 0.5);
  const oo = osc(ctx, 'sine', o.f0 * pitch, when);
  oo.frequency.exponentialRampToValueAtTime(Math.max(28, o.f1 * pitch), when + duration);
  const lp = filt(ctx, 'lowpass', o.lp, when, 0.6);
  oo.connect(lp);
  lp.connect(env.node);
  oo.start(when);
  oo.stop(env.stopAt);
  sources.push(oo);
  if (o.noiseGain > 0) {
    const env2 = envelope(ctx, out, when, volume * o.noiseGain, duration * 0.55, duration * 0.45);
    const n = ctx.createBufferSource();
    n.buffer = getNoise(ctx);
    n.loop = true;
    const f = filt(ctx, 'lowpass', o.noiseF, when, 0.6);
    n.connect(f);
    f.connect(env2.node);
    n.start(when);
    n.stop(env2.stopAt);
    sources.push(n);
  }
  return sources;
}

/** Filtered-noise gesture: bandpass sweeping f0 → f1 across the duration. */
function airSweep(
  ctx: BaseAudioContext,
  out: AudioNode,
  p: CueParams,
  o: { f0: number; f1: number; q: number; attackFrac?: number; gain?: number }
): Sources {
  const { when, volume, pitch, duration } = p;
  const attack = duration * (o.attackFrac ?? 0.45);
  const env = envelope(ctx, out, when, volume * (o.gain ?? 1), Math.max(0.01, attack), Math.max(0.05, duration - attack));
  const n = ctx.createBufferSource();
  n.buffer = getNoise(ctx);
  n.loop = true;
  const bp = filt(ctx, 'bandpass', o.f0 * pitch, when, o.q);
  bp.frequency.exponentialRampToValueAtTime(Math.max(30, o.f1 * pitch), when + duration);
  n.connect(bp);
  bp.connect(env.node);
  n.start(when);
  n.stop(env.stopAt);
  return [n];
}

/** Two soft sine partials with a fast decay — a muted, felt chime. */
function dyad(
  ctx: BaseAudioContext,
  out: AudioNode,
  p: CueParams,
  o: { base: number; ratios: [number, number][]; decay: number; lp: number }
): Sources {
  const { when, volume, pitch } = p;
  const sources: Sources = [];
  const lp = filt(ctx, 'lowpass', o.lp, when, 0.7);
  lp.connect(out);
  for (const [ratio, amp] of o.ratios) {
    const env = envelope(ctx, lp, when, volume * amp, 0.004, o.decay);
    const oo = osc(ctx, 'sine', o.base * pitch * ratio, when);
    oo.connect(env.node);
    oo.start(when);
    oo.stop(env.stopAt);
    sources.push(oo);
  }
  return sources;
}

/** Low tonal swell rising in pitch — growth, assembly. */
function swell(
  ctx: BaseAudioContext,
  out: AudioNode,
  p: CueParams,
  o: { f0: number; f1: number; lp: number; noiseGain?: number }
): Sources {
  const { when, volume, pitch, duration } = p;
  const sources: Sources = [];
  const env = envelope(ctx, out, when, volume, duration * 0.55, duration * 0.45);
  const oo = osc(ctx, 'sine', o.f0 * pitch, when);
  oo.frequency.exponentialRampToValueAtTime(Math.max(30, o.f1 * pitch), when + duration);
  const lp = filt(ctx, 'lowpass', o.lp, when, 0.7);
  oo.connect(lp);
  lp.connect(env.node);
  oo.start(when);
  oo.stop(env.stopAt);
  sources.push(oo);
  if (o.noiseGain) {
    sources.push(...airSweep(ctx, out, { ...p, volume: p.volume * o.noiseGain }, { f0: 160, f1: 520, q: 0.6 }));
  }
  return sources;
}

/** Sustained presence: detuned low sines (or other source) breathing on an LFO. */
function drone(
  ctx: BaseAudioContext,
  out: AudioNode,
  p: CueParams,
  o: { make: (when: number) => AudioScheduledSourceNode[]; lp: number; lfoRate: number; lfoDepth: number }
): Sources {
  const { when, volume, duration } = p;
  const attack = Math.min(1.2, duration * 0.3);
  const release = Math.min(1.6, duration * 0.4);
  const env = envelope(ctx, out, when, volume, attack, release, Math.max(0, duration - attack - release));
  const lp = filt(ctx, 'lowpass', o.lp, when, 0.6);
  const breath = ctx.createGain();
  breath.gain.setValueAtTime(1 - o.lfoDepth, when);
  const lfo = osc(ctx, 'sine', o.lfoRate, when);
  const depth = ctx.createGain();
  depth.gain.setValueAtTime(o.lfoDepth, when);
  lfo.connect(depth);
  depth.connect(breath.gain);
  lp.connect(breath);
  breath.connect(env.node);
  const sources = o.make(when);
  for (const s of sources) {
    (s as unknown as AudioNode).connect(lp);
    s.start(when);
    s.stop(env.stopAt);
  }
  lfo.start(when);
  lfo.stop(env.stopAt);
  return [...sources, lfo];
}

/* ── theme voicings ─────────────────────────────────────────────────── */

const THEMES: Record<SoundTheme, Record<SoundEffect, Voice>> = {
  /** deep, damped, physical — a good keyboard, felt and wood. Dry, never ringing. */
  thock: {
    pop: (c, o, p) => knock(c, o, p, { f0: 150, f1: 54, bodyDur: 0.11, dropFrac: 0.3, lp: 950, transLp: 760, transGain: 0.65, transDur: 0.01 }),
    thud: (c, o, p) => knock(c, o, p, { f0: 68, f1: 28, bodyDur: 0.26, dropFrac: 0.35, lp: 470, transLp: 330, transGain: 0.5, transDur: 0.015 }),
    tick: (c, o, p) => knock(c, o, p, { f0: 200, f1: 135, bodyDur: 0.032, dropFrac: 0.4, lp: 1150, transLp: 1000, transGain: 0.8, transDur: 0.005 }),
    chime: (c, o, p) => [
      // a muted double-knock, not a bell
      ...knock(c, o, p, { f0: 310, f1: 200, bodyDur: 0.07, dropFrac: 0.4, lp: 1400, transLp: 900, transGain: 0.5, transDur: 0.006 }),
      ...knock(c, o, { ...p, when: p.when + 0.052, volume: p.volume * 0.6 }, { f0: 235, f1: 160, bodyDur: 0.06, dropFrac: 0.4, lp: 1200, transLp: 800, transGain: 0.4, transDur: 0.006 }),
    ],
    rise: (c, o, p) => swell(c, o, p, { f0: 88, f1: 240, lp: 1100, noiseGain: 0.3 }),
    whoosh: (c, o, p) => airSweep(c, o, p, { f0: 150, f1: 620, q: 0.55 }),
    swipe: (c, o, p) => airSweep(c, o, { ...p, duration: Math.min(0.26, p.duration) }, { f0: 820, f1: 230, q: 0.9, attackFrac: 0.12 }),
    grain: (c, o, p) => grainCluster(c, o, p, { taps: 9, lp: 900, tapDur: 0.012, bodyF: 170 }),
    bloom: (c, o, p) => lowBloom(c, o, p, { f0: 72, f1: 108, lp: 520, noiseGain: 0.4, noiseF: 460 }),
    shimmer: (c, o, p) => airSweep(c, o, p, { f0: 850, f1: 1250, q: 0.4, attackFrac: 0.4, gain: 0.9 }),
    hum: (c, o, p) =>
      drone(c, o, p, {
        make: (w) => [osc(c, 'sine', 56 * p.pitch, w), osc(c, 'sine', 84.3 * p.pitch, w)],
        lp: 300,
        lfoRate: 0.16,
        lfoDepth: 0.25,
      }),
  },
  /** breath and moving air */
  air: {
    pop: (c, o, p) => airSweep(c, o, { ...p, duration: Math.max(0.16, p.duration * 0.8) }, { f0: 540, f1: 230, q: 0.9, attackFrac: 0.18 }),
    thud: (c, o, p) => [
      ...airSweep(c, o, { ...p, duration: Math.max(0.3, p.duration) }, { f0: 220, f1: 88, q: 0.8, attackFrac: 0.2 }),
      ...knock(c, o, { ...p, volume: p.volume * 0.5 }, { f0: 64, f1: 36, bodyDur: 0.3, lp: 420, transLp: 300, transGain: 0 }),
    ],
    tick: (c, o, p) => airSweep(c, o, { ...p, duration: 0.05 }, { f0: 950, f1: 700, q: 1.4, attackFrac: 0.25, gain: 0.8 }),
    chime: (c, o, p) => [
      ...airSweep(c, o, { ...p, duration: 0.5 }, { f0: 700, f1: 880, q: 2.6, attackFrac: 0.3, gain: 0.7 }),
      ...dyad(c, o, { ...p, volume: p.volume * 0.18 }, { base: 300, ratios: [[1, 1]], decay: 0.45, lp: 1100 }),
    ],
    rise: (c, o, p) => airSweep(c, o, p, { f0: 180, f1: 720, q: 1.1, attackFrac: 0.6 }),
    whoosh: (c, o, p) => airSweep(c, o, p, { f0: 160, f1: 780, q: 0.4, gain: 1.1 }),
    swipe: (c, o, p) => airSweep(c, o, { ...p, duration: Math.min(0.22, p.duration) }, { f0: 680, f1: 250, q: 0.7, attackFrac: 0.15 }),
    grain: (c, o, p) => grainCluster(c, o, p, { taps: 8, lp: 750, tapDur: 0.018 }),
    bloom: (c, o, p) => lowBloom(c, o, p, { f0: 90, f1: 120, lp: 420, noiseGain: 0.9, noiseF: 380 }),
    shimmer: (c, o, p) => airSweep(c, o, p, { f0: 1100, f1: 1600, q: 0.35, attackFrac: 0.45, gain: 0.85 }),
    hum: (c, o, p) =>
      drone(c, o, p, {
        make: (w) => {
          const n = c.createBufferSource();
          n.buffer = getNoise(c);
          n.loop = true;
          void w;
          return [n];
        },
        lp: 240,
        lfoRate: 0.14,
        lfoDepth: 0.3,
      }),
  },
  /** damped mechanical — relays, shutters, keys */
  mech: {
    pop: (c, o, p) => knock(c, o, p, { f0: 138, f1: 88, bodyDur: 0.12, lp: 1500, transLp: 2100, transGain: 0.85, transDur: 0.005 }),
    thud: (c, o, p) => knock(c, o, p, { f0: 72, f1: 40, bodyDur: 0.3, lp: 700, transLp: 760, transGain: 0.6, transDur: 0.009 }),
    tick: (c, o, p) => knock(c, o, p, { f0: 190, f1: 160, bodyDur: 0.035, lp: 1900, transLp: 1700, transGain: 1, transDur: 0.005 }),
    chime: (c, o, p) => [
      ...knock(c, o, p, { f0: 300, f1: 240, bodyDur: 0.07, lp: 1900, transLp: 1500, transGain: 0.7, transDur: 0.005 }),
      ...knock(c, o, { ...p, when: p.when + 0.055, volume: p.volume * 0.7 }, { f0: 255, f1: 205, bodyDur: 0.06, lp: 1700, transLp: 1400, transGain: 0.6, transDur: 0.005 }),
    ],
    rise: (c, o, p) => swell(c, o, p, { f0: 110, f1: 300, lp: 800 }),
    whoosh: (c, o, p) => airSweep(c, o, { ...p, duration: Math.min(0.35, p.duration) }, { f0: 1150, f1: 290, q: 1.3, attackFrac: 0.15 }),
    swipe: (c, o, p) => airSweep(c, o, { ...p, duration: Math.min(0.16, p.duration) }, { f0: 1400, f1: 380, q: 1.5, attackFrac: 0.1 }),
    grain: (c, o, p) => grainCluster(c, o, p, { taps: 10, lp: 1500, tapDur: 0.007, bodyF: 200 }),
    bloom: (c, o, p) => lowBloom(c, o, p, { f0: 95, f1: 200, lp: 560, noiseGain: 0.25, noiseF: 500 }),
    shimmer: (c, o, p) => airSweep(c, o, p, { f0: 700, f1: 900, q: 0.5, gain: 0.7 }),
    hum: (c, o, p) =>
      drone(c, o, p, {
        make: (w) => [osc(c, 'sawtooth', 54 * p.pitch, w)],
        lp: 210,
        lfoRate: 0.3,
        lfoDepth: 0.15,
      }),
  },
  /** soft synth, kept low — the voice for scenes that want a hint of electronics */
  pulse: {
    pop: (c, o, p) => {
      const env = envelope(c, o, p.when, p.volume, 0.005, p.duration);
      const oo = osc(c, 'sine', 290 * p.pitch, p.when);
      oo.frequency.exponentialRampToValueAtTime(Math.max(34, 96 * p.pitch), p.when + p.duration * 0.8);
      const lp = filt(c, 'lowpass', 1500, p.when, 0.7);
      oo.connect(lp);
      lp.connect(env.node);
      oo.start(p.when);
      oo.stop(env.stopAt);
      return [oo];
    },
    thud: (c, o, p) => knock(c, o, p, { f0: 96, f1: 38, bodyDur: 0.4, lp: 520, transLp: 380, transGain: 0.2 }),
    tick: (c, o, p) => airSweep(c, o, { ...p, duration: 0.03 }, { f0: 1750, f1: 1750, q: 2.2, attackFrac: 0.2, gain: 0.8 }),
    chime: (c, o, p) => dyad(c, o, p, { base: 340, ratios: [[1, 1], [2.76, 0.12]], decay: 0.6, lp: 1900 }),
    rise: (c, o, p) => swell(c, o, p, { f0: 128, f1: 450, lp: 1900 }),
    whoosh: (c, o, p) => airSweep(c, o, p, { f0: 230, f1: 1250, q: 0.8 }),
    swipe: (c, o, p) => airSweep(c, o, { ...p, duration: Math.min(0.2, p.duration) }, { f0: 950, f1: 300, q: 1, attackFrac: 0.15 }),
    grain: (c, o, p) => grainCluster(c, o, p, { taps: 8, lp: 1000, tapDur: 0.014, bodyF: 280 }),
    bloom: (c, o, p) => lowBloom(c, o, p, { f0: 85, f1: 128, lp: 640, noiseGain: 0.2, noiseF: 520 }),
    shimmer: (c, o, p) => airSweep(c, o, p, { f0: 1900, f1: 2600, q: 0.5, gain: 0.8 }),
    hum: (c, o, p) =>
      drone(c, o, p, {
        make: (w) => [osc(c, 'sine', 78 * p.pitch, w), osc(c, 'sine', 78.4 * p.pitch, w)],
        lp: 380,
        lfoRate: 0.18,
        lfoDepth: 0.25,
      }),
  },
};

/** Schedule one effect into `out` using a theme's voice. */
export function scheduleEffect(
  ctx: BaseAudioContext,
  out: AudioNode,
  effect: SoundEffect,
  theme: SoundTheme,
  p: CueParams
): Sources {
  const voice = (THEMES[theme] ?? THEMES.thock)[effect];
  return voice ? voice(ctx, out, p) : [];
}

/* ── mix bus & scheduling ───────────────────────────────────────────── */

/** master gain → gentle compressor → destination; returns the gain to feed. */
function buildMaster(ctx: BaseAudioContext, masterVolume: number): GainNode {
  const master = ctx.createGain();
  master.gain.value = masterVolume;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 24;
  comp.ratio.value = 5;
  comp.attack.value = 0.004;
  comp.release.value = 0.2;
  master.connect(comp);
  comp.connect(ctx.destination);
  return master;
}

function scheduleCues(
  ctx: BaseAudioContext,
  master: AudioNode,
  cues: ResolvedCue[],
  theme: SoundTheme,
  fromScene: number,
  base: number,
  floor = 0,
  minAhead = -0.03
): Sources {
  const sources: Sources = [];
  for (const cue of cues) {
    if (cue.t - fromScene < minAhead) continue;
    const when = Math.max(floor, base + (cue.t - fromScene));
    // seed from scene time so granular voices render identically live and offline
    const seed = ((Math.round(cue.t * 997) * 2654435761) ^ Math.round(cue.pitch * 173)) >>> 0;
    sources.push(...scheduleEffect(ctx, master, cue.effect, theme, { when, volume: cue.volume, pitch: cue.pitch, duration: cue.duration, seed }));
  }
  return sources;
}

function sceneTheme(scene: Scene): SoundTheme {
  return scene.audio?.theme ?? 'thock';
}

/** Realtime playback scheduler, synced to the transport. */
class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private active: Sources = [];
  private mutedFlag: boolean;

  constructor() {
    this.mutedFlag = localStorage.getItem('motif.muted') === '1';
  }

  get muted(): boolean {
    return this.mutedFlag;
  }

  setMuted(m: boolean) {
    this.mutedFlag = m;
    localStorage.setItem('motif.muted', m ? '1' : '0');
    if (m) this.stop();
  }

  private ensure(): AudioContext | null {
    if (typeof AudioContext === 'undefined') return null;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = buildMaster(this.ctx, 0.8);
    }
    // resume needs a user gesture; scheduling while suspended is fine — the
    // clock is frozen, so cues hold their relative offsets until resume, and
    // the next loop wrap resyncs exactly.
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  /** (Re)start the soundtrack from a scene time. Call on play, seek-while-playing,
   *  loop wrap, and bounce turnarounds. direction -1 plays the cues mirrored:
   *  the bounce loop's return pass crosses every visual event again in reverse,
   *  and each cue fires at its crossing. skipAhead suppresses cues within that
   *  many seconds of the start — used at turnarounds so the cue that just
   *  sounded on the way in doesn't immediately re-fire on the way out. */
  playFrom(scene: Scene, sceneTime: number, direction: 1 | -1 = 1, skipAhead = 0) {
    if (this.mutedFlag) return;
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    this.stop();
    let cues = effectiveCues(scene);
    if (!cues.length) return;
    let from = sceneTime;
    if (direction < 0) {
      // remap onto a forward clock u = duration - t, which advances as t reverses
      cues = cues.map((c) => ({ ...c, t: scene.duration - c.t }));
      from = scene.duration - sceneTime;
    }
    this.master.gain.value = Math.max(0, Math.min(1, scene.audio?.master ?? 0.8));
    // compensate the path from the audio clock to the speakers — without this
    // every cue lands uniformly late against the canvas (Windows output
    // latency alone is often 30-80ms)
    const latency = (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
    const base = ctx.currentTime + 0.01 - latency;
    this.active = scheduleCues(
      ctx,
      this.master,
      cues,
      sceneTheme(scene),
      from,
      base,
      ctx.currentTime + 0.002,
      skipAhead > 0 ? skipAhead : -0.03
    );
  }

  /** Fire one effect right now — the timeline's cue preview. */
  preview(effect: SoundEffect, theme: SoundTheme = 'thock', opts: { volume?: number; pitch?: number; duration?: number } = {}) {
    if (this.mutedFlag) return;
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const d = EFFECT_DEFAULTS[effect];
    scheduleEffect(ctx, this.master, effect, theme, {
      when: ctx.currentTime + 0.02,
      volume: opts.volume ?? d.volume,
      pitch: opts.pitch ?? 1,
      duration: opts.duration ?? d.duration,
      seed: 1337,
    });
  }

  /** Stop everything currently scheduled (pause, scrub, scene change, mute). */
  stop() {
    for (const s of this.active) {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
    }
    this.active = [];
  }
}

export const audioEngine = new AudioEngine();

/** Deterministic offline render of the scene's soundtrack (for export).
 *  `pingpong` renders the mirror-loop form: the forward cues, then the same
 *  cues mirrored across the turnaround (the reverse pass crosses every visual
 *  event again), in a buffer cut to exactly 2x duration for repeated playback. */
export async function renderSoundtrack(scene: Scene, sampleRate = 48000, pingpong = false): Promise<AudioBuffer | null> {
  let cues = effectiveCues(scene);
  if (!cues.length || typeof OfflineAudioContext === 'undefined') return null;
  const D = scene.duration;
  if (pingpong) {
    // mirror each cue into the return pass, skipping cues so close to the
    // turnaround or the loop point that the mirror would double-fire
    const mirrored = cues
      .filter((c) => c.t > 0.012 && c.t < D - 0.03)
      .map((c) => ({ ...c, t: 2 * D - c.t }));
    cues = [...cues, ...mirrored];
  }
  const masterVol = Math.max(0, Math.min(1, scene.audio?.master ?? 0.8));
  const length = Math.ceil((pingpong ? 2 * D : D + 0.5) * sampleRate);
  const ctx = new OfflineAudioContext(2, length, sampleRate);
  const master = buildMaster(ctx, masterVol);
  if (pingpong) {
    // fade the final 40ms near the repeat point so a cue tail crossing the cut
    // cannot click
    master.gain.setValueAtTime(masterVol, Math.max(0, 2 * D - 0.04));
    master.gain.linearRampToValueAtTime(0, 2 * D);
  }
  scheduleCues(ctx, master, cues, sceneTheme(scene), 0, 0);
  return ctx.startRendering();
}
