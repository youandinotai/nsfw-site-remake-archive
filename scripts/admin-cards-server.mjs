#!/usr/bin/env node
// Local-only admin server for GrinDroid display cards (127.0.0.1 by default).
// Provides: GET/POST /__admin/cards to read/write site/data/grindroid-display-cards.json
// Serves admin UI at /admin/cards and static files from site/ for preview.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const CARDS_PATH = path.join(SITE, 'data', 'grindroid-display-cards.json');
const HOST = process.env.ADMIN_HOST || '127.0.0.1';
const PORT = Number(process.env.ADMIN_PORT || 4320);
const ALLOW = new Set((process.env.ADMIN_ALLOW_IPS || '127.0.0.1,::1,::ffff:127.0.0.1').split(',').map(s => s.trim()).filter(Boolean));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.txt': 'text/plain; charset=utf-8',
};

function send(res, status, body, headers = {}) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
  res.writeHead(status, { 'Content-Length': buf.length, ...headers });
  res.end(buf);
}

function json(res, status, obj) {
  send(res, status, JSON.stringify(obj, null, 2), { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
}

function isAllowed(remote) {
  if (!remote) return false;
  if (ALLOW.has(remote)) return true;
  if (remote.startsWith('::ffff:')) return ALLOW.has(remote.slice(7)) || ALLOW.has(remote);
  return false;
}

function safeJoin(base, reqPath) {
  const decoded = decodeURIComponent(reqPath.split('?')[0]);
  const rel = decoded.replace(/^\/+/, '');
  const full = path.resolve(base, rel);
  if (!full.startsWith(path.resolve(base))) return null;
  return full;
}

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks).toString('utf8');
}

const server = http.createServer(async (req, res) => {
  try {
    const remote = req.socket.remoteAddress || '';
    if (!isAllowed(remote)) {
      return json(res, 403, { error: 'Forbidden: admin access restricted to allowlisted/local IPs.', remote });
    }

    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const p = url.pathname;

    if (p === '/__admin/cards' && req.method === 'GET') {
      const raw = fs.readFileSync(CARDS_PATH, 'utf8');
      return send(res, 200, raw, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    }
    if (p === '/__admin/cards' && req.method === 'POST') {
      const body = await readBody(req);
      let parsed;
      try { parsed = JSON.parse(body); } catch { return json(res, 400, { error: 'Invalid JSON body' }); }
      if (!parsed || typeof parsed !== 'object' || !parsed.display) return json(res, 400, { error: 'Invalid cards payload: expected { display: { sfw, nsfw, blank } }' });
      fs.mkdirSync(path.dirname(CARDS_PATH), { recursive: true });
      fs.writeFileSync(CARDS_PATH, JSON.stringify(parsed, null, 2) + '\n', 'utf8');
      return json(res, 200, { ok: true, path: CARDS_PATH });
    }

    if (p === '/admin/cards' || p === '/admin/cards.html') {
      const file = path.join(SITE, 'admin', 'cards.html');
      const data = fs.readFileSync(file);
      return send(res, 200, data, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store' });
    }

    // Static serve from site/ for preview (localhost-only)
    let reqPath = p === '/' ? '/admin/cards.html' : p;
    const filePath = safeJoin(SITE, reqPath);
    if (!filePath) return json(res, 400, { error: 'Bad path' });
    let stat;
    try { stat = fs.statSync(filePath); } catch { return json(res, 404, { error: 'Not found', path: reqPath }); }
    if (stat.isDirectory()) {
      const idx = path.join(filePath, 'index.html');
      if (fs.existsSync(idx)) {
        const data = fs.readFileSync(idx);
        return send(res, 200, data, { 'Content-Type': MIME['.html'] });
      }
      return json(res, 404, { error: 'Not found' });
    }
    const ext = path.extname(filePath).toLowerCase();
    const data = fs.readFileSync(filePath);
    return send(res, 200, data, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  } catch (e) {
    return json(res, 500, { error: String(e && e.message || e) });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`GrinDroid admin cards server listening on http://${HOST}:${PORT}/admin/cards`);
  console.log(`Cards file: ${CARDS_PATH}`);
  console.log(`Allowed IPs: ${[...ALLOW].join(', ')}`);
});
