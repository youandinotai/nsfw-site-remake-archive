#!/usr/bin/env node
/**
 * Trolly sanitize pass:
 * - remove/neutralize external redirects (secrets.ai, selira.ai origins, trackers)
 * - rewrite branding/watermark/mailto strings
 * - drop sx/tracker script includes
 * - create local stub pages for internal nav targets that don't exist
 * Run from project root.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SITE = path.join(ROOT, 'site');

function walk(dir, exts, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === '.git') continue;
      walk(p, exts, out);
    } else if (!exts || exts.some(x => e.name.endsWith(x))) out.push(p);
  }
  return out;
}

function read(p){ return fs.readFileSync(p,'utf8'); }
function write(p,s){ fs.mkdirSync(path.dirname(p),{recursive:true}); fs.writeFileSync(p,s,'utf8'); }

const textFiles = walk(SITE, ['.html','.js','.css','.json','.svg','.xml','.txt','.md']);
let changed = 0;

for (const file of textFiles) {
  let s = read(file);
  let o = s;
  const rel = file.replace(SITE+path.sep,'').replace(/\\/g,'/');

  // Remove sx/tracker script tags (keep layout intact)
  s = s.replace(/<script[^>]*src="[^"]*sx-notice[^"]*"[^>]*>\s*<\/script>\s*/gi, '');
  s = s.replace(/<script[^>]*src="[^"]*sx-companion[^"]*"[^>]*>\s*<\/script>\s*/gi, '');
  s = s.replace(/<script[^>]*src="[^"]*sx-index-mix[^"]*"[^>]*>\s*<\/script>\s*/gi, '');
  s = s.replace(/<script[^>]*src="[^"]*googletagmanager\.com[^"]*"[^>]*>\s*<\/script>\s*/gi, '');
  s = s.replace(/<script[^>]*src="[^"]*connect\.facebook\.net[^"]*"[^>]*>\s*<\/script>\s*/gi, '');
  s = s.replace(/<script[^>]*src="[^"]*cdn\.firstpromoter\.com[^"]*"[^>]*>\s*<\/script>\s*/gi, '');
  s = s.replace(/<script[^>]*src="[^"]*analytics\.ahrefs\.com[^"]*"[^>]*>\s*<\/script>\s*/gi, '');
  s = s.replace(/<link[^>]*href="https:\/\/cdn\.firstpromoter\.com"[^>]*>\s*/gi, '');
  s = s.replace(/<link[^>]*href="https:\/\/connect\.facebook\.net"[^>]*>\s*/gi, '');
  s = s.replace(/<link[^>]*href="https:\/\/www\.googletagmanager\.com"[^>]*>\s*/gi, '');
  s = s.replace(/<link[^>]*href="https:\/\/cdn\.selira\.ai"[^>]*>\s*/gi, '');
  s = s.replace(/<link[^>]*href="https:\/\/cdn\.jsdelivr\.net"[^>]*>\s*/gi, '');

  // External destinations -> local/safe
  s = s.replace(/https:\/\/www\.secrets\.ai\/[^\s"'<>)]*/g, '#');
  s = s.replace(/https:\/\/secrets\.ai\/[^\s"'<>)]*/g, '#');
  s = s.replace(/mailto:hello@selira\.ai/gi, 'mailto:hello@trolly.local');
  s = s.replace(/https:\/\/t\.me\/seliraai/gi, '#');
  s = s.replace(/https:\/\/discord\.gg\/87SzMpJ3MN/gi, '#');
  // review/blog external links in visible content -> #
  s = s.replace(/https:\/\/aichatcompanions\.com\/[^\s"'<>)]*/g, '#');
  s = s.replace(/https:\/\/bestaicompanions\.net\/[^\s"'<>)]*/g, '#');
  // selira origin in runtime/config contexts -> local
  s = s.replace(/"origin":"https:\/\/selira\.ai"/g, '"origin":"http://127.0.0.1:4317"');
  s = s.replace(/https:\/\/selira\.ai\/?/g, '/');

  // Branding/watermarks (careful with local asset dir names like /_ext/cdn.selira.ai/ which are paths)
  s = s.replace(/Selira\.ai/g, 'Trolly.ai');
  s = s.replace(/Selira by Secrets/g, 'Trolly.ai');
  s = s.replace(/Selira x Secrets/g, 'Trolly.ai');
  s = s.replace(/selira\.ai/g, (m, off) => {
    // keep as part of local mirrored asset path _ext/cdn.selira.ai
    const before = s.slice(Math.max(0, off-20), off);
    if (/_ext\/cdn\.$/.test(before) || /cdn\.$/.test(before) && s.slice(Math.max(0,off-10),off).includes('_ext')) return m; // rare
    return 'trolly.local';
  });
  // fix local mirrored path tokens broken by generic replace: _ext/cdn.trolly.local -> keep dir name stable by restoring
  s = s.replace(/\/_ext\/cdn\.trolly\.local\//g, '/_ext/cdn.selira.ai/');

  // "Secrets" product/partner references in UI copy -> neutral Trolly wording (best-effort)
  s = s.replace(/Secrets Premium/g, 'Trolly Premium');
  s = s.replace(/on Secrets/gi, 'on Trolly.ai');
  s = s.replace(/to Secrets/gi, 'to Trolly.ai');
  s = s.replace(/with Secrets/gi, 'with Trolly.ai');
  s = s.replace(/Secrets companions?/gi, 'Trolly friends');
  s = s.replace(/Secrets companion/gi, 'Trolly friend');
  s = s.replace(/Secrets gate/gi, 'Access gate');
  s = s.replace(/Secrets offer/gi, 'Member offer');
  s = s.replace(/Secrets notice/gi, 'Notice');
  s = s.replace(/\bSecrets\b/g, (m, off) => {
    // avoid changing "secrets-media" path segments we may still reference; but we won't
    const ctx = s.slice(Math.max(0,off-8), off+8);
    if (/secrets-media/i.test(ctx)) return m;
    return 'Trolly';
  });
  s = s.replace(/secrets-media/g, 'secrets-media'); // no-op placeholder

  // Clean obvious external preconnect leftovers for trackers we don't want
  s = s.replace(/<link rel="preconnect" href="https:\/\/chatgpt\.com"[^>]*>\s*/gi, '');

  if (s !== o) { write(file, s); changed++; }
}
console.log('sanitized files:', changed);

// Create local stub pages for internal nav targets that don't exist
const indexHtml = read(path.join(SITE,'index.html'));
const routeRe = /href="(\/(?!_ext|_remake|css|js|images|avatars|cdn-cgi|data|chat\?)[a-zA-Z0-9][^"#?]*?)"/g;
const wanted = new Set();
let m;
while ((m = routeRe.exec(indexHtml))) wanted.add(m[1]);
// also key tabs explicitly
['/rewards','/livecam','/my-companions','/my-gens','/create','/free-nsfw-image-generator','/profile','/pricing','/affiliate-program','/about','/contact','/news','/partners','/privacy-policy','/terms-and-conditions','/2257','/feed','/generate','/discover','/companion','/create-ai-girlfriend','/create-ai-porn'].forEach(r=>wanted.add(r));

function existsRoute(route) {
  const clean = route.replace(/\/$/,'');
  const p1 = path.join(SITE, clean.slice(1) + '.html');
  const p2 = path.join(SITE, clean.slice(1), 'index.html');
  if (clean === '' || clean === '/') return true;
  return fs.existsSync(p1) || fs.existsSync(p2);
}

const titleMap = {
  '/rewards':'Grab Credits', '/livecam':'Neon Live Cam', '/my-companions':'My Circle', '/my-gens':'My Gallery',
  '/create':'Create', '/free-nsfw-image-generator':'Generate', '/profile':'Profile', '/pricing':'Memberships',
  '/affiliate-program':'Affiliate Program', '/about':'About Trolly.ai', '/contact':'Contact', '/news':'News',
  '/partners':'Partners', '/privacy-policy':'Privacy Policy', '/terms-and-conditions':'Terms & Conditions',
  '/2257':'18 U.S.C. 2257', '/feed':'Feed', '/generate':'Generate', '/discover':'Explore', '/companion':'Companion',
  '/create-ai-girlfriend':'Create AI Sweetheart', '/create-ai-porn':'Create'
};

function stub(route, title) {
  return `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${title} - Trolly.ai</title>
<link rel="stylesheet" href="/css/selira-v2.css"><link rel="stylesheet" href="/css/trolly.css">
<style>
  body{margin:0;background:#0b0710;color:#fff7fa;font-family:Inter,system-ui,sans-serif}
  .wrap{max-width:860px;margin:0 auto;padding:32px 20px}
  .card{background:#120a18;border:1px solid #3a2030;border-radius:16px;padding:24px;margin-top:18px}
  a{color:#ff2e88} .btn{display:inline-block;margin-top:14px;padding:10px 16px;border-radius:10px;background:linear-gradient(135deg,#ff2e88,#ff4d4d);color:#fff;text-decoration:none;border:1px solid #ff4d4d;font-weight:700}
  h1{font-family:"Playfair Display",Georgia,serif;margin:0 0 8px} .muted{color:#cdbfd8}
  .pill{display:inline-block;border:1px solid #ffd166;color:#ffd166;border-radius:999px;padding:4px 10px;font-size:12px;margin-bottom:10px}
</style>
</head><body>
  <div class="wrap">
    <div class="pill">Trolly.ai · Local</div>
    <h1>${title}</h1>
    <p class="muted">This section is part of the Trolly.ai local experience. It stays on this device/site — no external redirects.</p>
    <div class="card">
      <p><strong>Status:</strong> Local placeholder for <code>${route}</code>.</p>
      <p class="muted">Core chat, explore, and the Trolly Upgrades panel (Vibe Mixer, Memory Vault, Story Arcs, Director Mode, Crossover) are available from the main experience.</p>
      <a class="btn" href="/">Back to Explore</a> <a class="btn" href="/chat" style="margin-left:8px;background:#24162f">Open Chat</a>
    </div>
  </div>
  <script src="/js/trolly-config.js"></script>
  <script src="/js/trolly-upgrades.js"></script>
</body></html>`;
}

let made = 0;
for (const route of [...wanted].sort()) {
  if (route.endsWith('.css') || route.endsWith('.js') || route.endsWith('.png') || route.endsWith('.svg') || route.includes('{')) continue;
  if (existsRoute(route)) continue;
  const clean = route.replace(/\/$/,'');
  const out = path.join(SITE, clean.slice(1), 'index.html');
  const title = titleMap[route] || titleMap[clean] || clean.slice(1).replace(/[-_/]+/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
  write(out, stub(route, title));
  made++;
}
console.log('stub pages created:', made);
