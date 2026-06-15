/**
 * Frame-saver bridge for the marketing-deck render loop.
 *
 * The Motif engine renders inside the browser (canvas 2D). To review a film
 * we render the authored scene through the REAL engine into an offscreen
 * canvas, tile evenly-spaced timestamps into a contact sheet, and ship the
 * PNG to disk via this little server — so large image data never travels
 * through the orchestrator's context.
 *
 *   POST /save   { path, dataUrl }   -> decode base64 PNG/JPEG -> write file
 *   GET  /read?path=...              -> return a project file (scene JSON)
 *
 * Run:  node tools/frame-saver.mjs   (background)
 */
import { createServer } from 'http';
import { writeFileSync, mkdirSync, readFileSync } from 'fs';
import { dirname, resolve } from 'path';

const PORT = 9009;
const ROOT = process.cwd();

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
}

createServer((req, res) => {
  cors(res);
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && url.pathname === '/read') {
    try {
      const p = resolve(ROOT, url.searchParams.get('path') || '');
      const body = readFileSync(p, 'utf8');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(body);
    } catch (e) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, err: String(e) }));
    }
    return;
  }

  if (req.method === 'POST' && url.pathname === '/save') {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      try {
        const { path: p, dataUrl } = JSON.parse(body);
        const b64 = String(dataUrl).replace(/^data:image\/\w+;base64,/, '');
        const buf = Buffer.from(b64, 'base64');
        const out = resolve(ROOT, p);
        mkdirSync(dirname(out), { recursive: true });
        writeFileSync(out, buf);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, bytes: buf.length, out }));
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, err: String(e) }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end();
}).listen(PORT, () => console.log(`frame-saver on http://localhost:${PORT} (root ${ROOT})`));
