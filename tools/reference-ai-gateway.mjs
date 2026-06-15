#!/usr/bin/env node
import { spawn } from 'node:child_process';
import http from 'node:http';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const __filename = fileURLToPath(import.meta.url);
const DEFAULT_HOST = '127.0.0.1';
const DEFAULT_PORT = 8787;
const GATEWAY_PATH = '/api/motif/ai/scene';

function parseArgs(argv) {
  const options = { host: DEFAULT_HOST, port: DEFAULT_PORT, smoke: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--host') {
      options.host = argv[++i] ?? DEFAULT_HOST;
    } else if (arg === '--port') {
      options.port = Number(argv[++i] ?? DEFAULT_PORT);
    } else if (arg === '--smoke') {
      options.smoke = true;
      options.port = 0;
    } else if (arg === '--help' || arg === '-h') {
      console.log(`Usage: node tools/reference-ai-gateway.mjs [--host 127.0.0.1] [--port 8787]\n       node tools/reference-ai-gateway.mjs --smoke`);
      process.exit(0);
    }
  }
  if (!Number.isInteger(options.port) || options.port < 0 || options.port > 65535) {
    throw new Error(`Invalid --port value: ${options.port}`);
  }
  return options;
}

function readJson(req) {
  return new Promise((resolveBody, rejectBody) => {
    let raw = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        rejectBody(new Error('Request body is too large.'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolveBody(raw ? JSON.parse(raw) : {});
      } catch {
        rejectBody(new Error('Request body must be JSON.'));
      }
    });
    req.on('error', rejectBody);
  });
}

function sendJson(res, status, body) {
  res.writeHead(status, {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'content-type': 'application/json',
  });
  res.end(JSON.stringify(body));
}

function sceneForRequest(body, requestId) {
  const mode = body.mode === 'edit' ? 'edit' : 'new';
  const isCheck = typeof body.message === 'string' && body.message.toLowerCase().includes('connection test');
  const workspace = body.metadata?.context?.workspace ?? {};
  const width = Number.isFinite(workspace.width) ? Math.max(320, Math.min(7680, Math.round(workspace.width))) : 640;
  const height = Number.isFinite(workspace.height) ? Math.max(180, Math.min(4320, Math.round(workspace.height))) : 360;
  const brandPalette = body.metadata?.context?.sceneDefaults?.brandKit?.palette;
  const palette = Array.isArray(brandPalette) && brandPalette.length >= 2 ? brandPalette : ['#0A0A0B', '#D97757', '#F2F2F2'];
  const label = isCheck ? 'Gateway verified' : mode === 'edit' ? 'Reference gateway edited' : 'Reference gateway scene';

  return {
    name: isCheck ? 'Reference Gateway Check' : mode === 'edit' ? 'Reference Gateway Edit' : 'Reference Gateway New',
    width,
    height,
    duration: 4,
    fps: 60,
    background: palette[0] ?? '#0A0A0B',
    palette,
    defaultEase: 'quintOut',
    audio: { theme: 'thock' },
    entities: [
      {
        id: 'ref-headline',
        name: 'Reference headline',
        type: 'text',
        x: Math.round(width / 2),
        y: Math.round(height / 2),
        text: label,
        font: 'sans',
        fontSize: Math.round(Math.min(width, height) * 0.12),
        weight: 700,
        fill: palette[2] ?? '#F2F2F2',
        animations: [
          {
            property: 'opacity',
            keyframes: [
              { t: 0, value: 0 },
              { t: 0.45, value: 1, ease: 'quintOut' },
            ],
          },
        ],
      },
      {
        id: 'ref-proof',
        name: 'Gateway proof',
        type: 'rect',
        x: Math.round(width / 2),
        y: Math.round(height / 2 + Math.min(width, height) * 0.16),
        w: Math.round(width * 0.35),
        h: Math.max(8, Math.round(height * 0.025)),
        radius: 999,
        fill: palette[1] ?? '#D97757',
        opacity: 0.82,
        sounds: [{ effect: 'pop', t: 0.45 }],
      },
    ],
    metadata: {
      referenceGateway: {
        requestId,
        mode,
      },
    },
  };
}

export function createReferenceGatewayServer() {
  let counter = 0;
  return http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? `${DEFAULT_HOST}:${DEFAULT_PORT}`}`);
    if (req.method === 'OPTIONS') {
      sendJson(res, 204, {});
      return;
    }
    if (url.pathname !== GATEWAY_PATH) {
      sendJson(res, 404, { error: { message: `Unknown route: ${url.pathname}` } });
      return;
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: { message: 'Use POST for the Motif AI gateway contract.' } });
      return;
    }

    try {
      const body = await readJson(req);
      if (body.schema !== 'motif.ai.scene.v1') {
        sendJson(res, 400, { error: { message: 'Expected schema motif.ai.scene.v1.' } });
        return;
      }
      if (body.mode !== 'new' && body.mode !== 'edit') {
        sendJson(res, 400, { error: { message: 'Expected mode new or edit.' } });
        return;
      }
      const isCheck = typeof body.message === 'string' && body.message.toLowerCase().includes('connection test');
      const requestId = `ref-${isCheck ? 'check' : body.mode}-${String(++counter).padStart(4, '0')}`;
      sendJson(res, 200, {
        schema: 'motif.ai.scene.response.v1',
        provider: 'reference-gateway',
        requestId,
        scene: sceneForRequest(body, requestId),
      });
    } catch (error) {
      sendJson(res, 400, { error: { message: error instanceof Error ? error.message : String(error) } });
    }
  });
}

function listen(server, host, port) {
  return new Promise((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(port, host, () => {
      server.off('error', rejectListen);
      const address = server.address();
      const boundPort = typeof address === 'object' && address ? address.port : port;
      resolveListen({
        host,
        port: boundPort,
        url: `http://${host}:${boundPort}${GATEWAY_PATH}`,
      });
    });
  });
}

function close(server) {
  return new Promise((resolveClose) => server.close(resolveClose));
}

async function runSmoke() {
  const server = createReferenceGatewayServer();
  const info = await listen(server, DEFAULT_HOST, 0);
  const smokePath = resolve(__dirname, 'ai-gateway-smoke.mjs');
  const child = spawn(process.execPath, [smokePath], {
    cwd: resolve(__dirname, '..'),
    env: {
      ...process.env,
      MOTIF_LIVE_AI: '1',
      MOTIF_AI_GATEWAY_URL: info.url,
      MOTIF_AI_MODEL: 'reference-gateway',
    },
    stdio: 'inherit',
  });
  const code = await new Promise((resolveCode) => child.on('exit', (exitCode) => resolveCode(exitCode ?? 1)));
  await close(server);
  process.exitCode = code;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.smoke) {
    await runSmoke();
    return;
  }

  const server = createReferenceGatewayServer();
  const info = await listen(server, options.host, options.port);
  console.log(JSON.stringify({ type: 'ready', ...info }));
}

if (process.argv[1] && resolve(process.argv[1]) === __filename) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
