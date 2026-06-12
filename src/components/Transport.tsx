import { useRef, useState } from 'react';
import { useStore } from '../state/store';
import { audioEngine } from '../engine/audio';

function fmt(t: number): string {
  return `${t.toFixed(2)}s`;
}

export function Transport() {
  const playing = useStore((s) => s.playing);
  const time = useStore((s) => s.time);
  const loop = useStore((s) => s.loop);
  const loopMode = useStore((s) => s.loopMode);
  const duration = useStore((s) => s.scene.duration);
  const setPlaying = useStore((s) => s.setPlaying);
  const setTime = useStore((s) => s.setTime);
  const setLoop = useStore((s) => s.setLoop);
  const setLoopMode = useStore((s) => s.setLoopMode);
  const setDirection = useStore((s) => s.setDirection);
  const scrubRef = useRef<HTMLDivElement>(null);
  const wasPlaying = useRef(false);

  const frac = duration > 0 ? Math.min(1, time / duration) : 0;

  function scrubTo(clientX: number) {
    const el = scrubRef.current!;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1) return; // collapsed layout — never divide into NaN
    const f = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setTime(f * duration);
  }

  // one button cycles the loop: forward+reverse (bounce) -> wrap -> off -> forward+reverse
  function cycleLoop() {
    if (loop && loopMode === 'bounce') setLoopMode('wrap');
    else if (loop) setLoop(false);
    else {
      setLoop(true);
      setLoopMode('bounce');
    }
  }
  const loopTitle = !loop
    ? 'Loop off - click for forward + reverse loop'
    : loopMode === 'bounce'
      ? 'Forward + reverse loop: plays forward, then reverses - click for wrap loop'
      : 'Wrap loop: jumps back to the start - click to turn looping off';

  return (
    <div className="transport">
      <button
        className="transport-btn"
        title="Play/Pause (Space)"
        onClick={() => setPlaying(!playing)}
      >
        {playing ? '❚❚' : '▶'}
      </button>
      <button
        className="transport-btn"
        title="Back to start"
        onClick={() => {
          setTime(0);
          setDirection(1);
        }}
        style={{ fontSize: 11 }}
      >
        ⏮
      </button>
      <div className="time">{fmt(time)}</div>
      <div
        className="scrubber"
        ref={scrubRef}
        onPointerDown={(e) => {
          wasPlaying.current = playing;
          setPlaying(false);
          setDirection(1);
          scrubTo(e.clientX);
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          const move = (ev: PointerEvent) => scrubTo(ev.clientX);
          const up = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
            if (wasPlaying.current) setPlaying(true);
          };
          window.addEventListener('pointermove', move);
          window.addEventListener('pointerup', up);
        }}
      >
        <div className="track">
          <div className="fill" style={{ width: `${frac * 100}%` }} />
        </div>
        <div className="handle" style={{ left: `${frac * 100}%` }} />
      </div>
      <div className="time">{fmt(duration)}</div>
      <button
        className={`transport-btn ${loop ? 'active' : ''}`}
        title={loopTitle}
        onClick={cycleLoop}
        style={{ fontSize: 12 }}
      >
        {loop && loopMode === 'bounce' ? '⇄' : '⟳'}
      </button>
      <SoundToggle />
    </div>
  );
}

function SoundToggle() {
  const [muted, setMuted] = useState(audioEngine.muted);
  return (
    <button
      className={`transport-btn ${muted ? '' : 'active'}`}
      title={muted ? 'Sound off — click to enable' : 'Sound on — click to mute'}
      onClick={() => {
        const next = !muted;
        audioEngine.setMuted(next);
        setMuted(next);
        const st = useStore.getState();
        if (!next && st.playing) audioEngine.playFrom(st.scene, st.time);
      }}
      style={{ fontSize: 13, opacity: muted ? 0.45 : 1 }}
    >
      ♪
    </button>
  );
}
