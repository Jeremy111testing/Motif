#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer } from 'vite';

function parseArgs(args) {
  const options = { help: false, input: '', json: false };
  const positional = [];
  for (const arg of args) {
    if (arg === '--json') options.json = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg.startsWith('--')) throw new Error(`Unknown option ${arg}`);
    else positional.push(arg);
  }
  if (options.help) return options;
  if (positional.length !== 1) throw new Error('Expected one scene JSON file.');
  return { ...options, input: positional[0] };
}

function usage() {
  return `Usage:
  npm run doctor -- <scene.motif.json> [--json]

Runs Scene Doctor diagnostics for leaks, safe area, contrast, dwell, easing,
collisions, and out-of-range keyframes/sounds. Exits 1 when diagnostics are
found.`;
}

async function loadDoctorModule() {
  const server = await createServer({
    appType: 'custom',
    configFile: false,
    logLevel: 'silent',
    root: process.cwd(),
    server: { middlewareMode: true },
  });
  try {
    return {
      server,
      module: await server.ssrLoadModule('/src/engine/sceneDoctor.ts'),
    };
  } catch (error) {
    await server.close().catch(() => undefined);
    throw error;
  }
}

export async function doctorSceneFile(inputPath, options = {}) {
  const rawScene = JSON.parse(await readFile(path.resolve(inputPath), 'utf8'));
  const { server, module } = await loadDoctorModule();
  try {
    return module.doctorScene(rawScene);
  } finally {
    await server.close().catch(() => undefined);
  }
}

export async function main(args = process.argv.slice(2)) {
  try {
    const options = parseArgs(args);
    if (options.help) {
      console.log(usage());
      return;
    }
    const rawScene = JSON.parse(await readFile(path.resolve(options.input), 'utf8'));
    const { server, module } = await loadDoctorModule();
    let report;
    try {
      report = module.doctorScene(rawScene);
      if (options.json) console.log(JSON.stringify(report, null, 2));
      else console.log(module.formatDoctorReport(report));
    } finally {
      await server.close().catch(() => undefined);
    }
    if (!report.ok) process.exit(1);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(usage());
    process.exit(2);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
