#!/usr/bin/env node

const [command, ...args] = process.argv.slice(2);

if (command === 'render') {
  const { main } = await import('./render-scene.mjs');
  await main(args);
} else if (command === 'doctor') {
  const { main } = await import('./doctor-scene.mjs');
  await main(args);
} else {
  console.error(`Usage:
  motif render <scene.motif.json> --out <directory> [--format <png-seq|webm|mp4>] [--video-only] [--fps <number>]
  motif render <scene.motif.json> --out <directory> --times 0,1.5,3
  motif doctor <scene.motif.json> [--json]`);
  process.exit(command ? 1 : 0);
}
