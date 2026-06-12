import { useEffect, useRef, useState } from 'react';
import type { Scene } from '../engine/types';
import { renderScene } from '../engine/render';

/**
 * Template thumbnail: renders a settled still frame, and animates only while
 * hovered — so a gallery of fifty stays cheap.
 */
export function Thumb({ scene, width = 360 }: { scene: Scene; width?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [hover, setHover] = useState(false);

  useEffect(() => {
    const canvas = ref.current!;
    const h = Math.round((width * scene.height) / scene.width);
    canvas.width = width;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    const scale = width / scene.width;

    const drawAt = (t: number) => {
      ctx.save();
      ctx.scale(scale, scale);
      renderScene(ctx, scene, t);
      ctx.restore();
    };

    if (!hover) {
      drawAt(scene.duration * 0.62);
      // images may still be loading on first paint — settle once more shortly after
      const retry = window.setTimeout(() => drawAt(scene.duration * 0.62), 600);
      return () => window.clearTimeout(retry);
    }

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      drawAt(((now - start) / 1000) % scene.duration);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [scene, width, hover]);

  return (
    <canvas
      ref={ref}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
    />
  );
}
