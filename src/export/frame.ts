import type { Scene } from '../engine/types';
import { renderScene } from '../engine/render';
import type { ExportOutput } from './presets';
import { resolveFitTransform } from './plan';

export function fillOutputMatte(ctx: CanvasRenderingContext2D, scene: Scene) {
  if (scene.background === 'transparent') {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    return;
  }
  ctx.fillStyle = scene.background || '#000';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

/** Render the scene at time t into a destination canvas without changing the scene JSON. */
export function renderFrame(ctx: CanvasRenderingContext2D, scene: Scene, t: number, output?: ExportOutput) {
  const { width, height } = ctx.canvas;
  ctx.save();
  if (output) {
    fillOutputMatte(ctx, scene);
    const fit = resolveFitTransform(scene, width, height, output.fit);
    ctx.translate(fit.x, fit.y);
    ctx.scale(fit.scale, fit.scale);
  } else {
    ctx.scale(width / scene.width, height / scene.height);
  }
  renderScene(ctx, scene, t);
  ctx.restore();
}
