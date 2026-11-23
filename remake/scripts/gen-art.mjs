// Generate seeded Trolly brand art for every remaining image/video slot.
// Each slot gets a unique SVG composition (brand palette, varied geometry),
// rasterized to PNG at the slot's aspect ratio via Playwright.
import fs from 'node:fs';
import path from 'node:path';

const root = 'C:/Users/joshl/remakes/selira-ai';
const c = JSON.parse(fs.readFileSync(`${root}/remake/content.json`, 'utf8'));
const outDir = `${root}/remake/brand/gen`;
fs.mkdirSync(outDir, { recursive: true });

// deterministic hash
function hash(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

const BG = ['#0b0710', '#120a18', '#160f1c', '#0e0a14'];
const NEON = ['#ff2e88', '#ff4d4d', '#ffd166', '#ff2e88'];

function makeSVG(id, w, h) {
  const r = rng(hash(id));
  const bg = BG[Math.floor(r() * BG.length)];
  const shapes = [];
  const kind = Math.floor(r() * 4);
  if (kind === 0) {
    // neon rings
    const n = 3 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      const cx = w * (0.2 + r() * 0.6), cy = h * (0.15 + r() * 0.7), rad = (Math.min(w, h)) * (0.08 + r() * 0.25);
      const col = NEON[Math.floor(r() * NEON.length)];
      shapes.push(`<circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="${rad.toFixed(0)}" fill="none" stroke="${col}" stroke-width="${(2 + r() * 6).toFixed(1)}" opacity="${(0.35 + r() * 0.5).toFixed(2)}" filter="url(#g)"/>`);
    }
  } else if (kind === 1) {
    // light trails
    const n = 4 + Math.floor(r() * 5);
    for (let i = 0; i < n; i++) {
      const x1 = r() * w, y1 = r() * h, x2 = r() * w, y2 = r() * h;
      const col = NEON[Math.floor(r() * NEON.length)];
      shapes.push(`<path d="M${x1.toFixed(0)} ${y1.toFixed(0)} Q ${(x1 + (x2 - x1) / 2).toFixed(0)} ${(y1 + r() * h * 0.3 - h * 0.15).toFixed(0)} ${x2.toFixed(0)} ${y2.toFixed(0)}" stroke="${col}" stroke-width="${(1.5 + r() * 5).toFixed(1)}" fill="none" opacity="${(0.3 + r() * 0.55).toFixed(2)}" filter="url(#g)" stroke-linecap="round"/>`);
    }
  } else if (kind === 2) {
    // glow orbs + bolt
    for (let i = 0; i < 5; i++) {
      const cx = r() * w, cy = r() * h, rad = Math.min(w, h) * (0.05 + r() * 0.2);
      const col = NEON[Math.floor(r() * NEON.length)];
      shapes.push(`<circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="${rad.toFixed(0)}" fill="${col}" opacity="${(0.12 + r() * 0.3).toFixed(2)}" filter="url(#b)"/>`);
    }
    const bx = w * (0.35 + r() * 0.3), by = h * (0.3 + r() * 0.3), bs = Math.min(w, h) * (0.12 + r() * 0.1);
    shapes.push(`<path d="M${bx.toFixed(0)} ${(by - bs).toFixed(0)} l${(-bs * 0.45).toFixed(0)} ${(bs * 0.9).toFixed(0)} h${(bs * 0.35).toFixed(0)} l${(-bs * 0.3).toFixed(0)} ${(bs).toFixed(0)} l${(bs * 0.75).toFixed(0)} ${(-bs * 1.05).toFixed(0)} h${(-bs * 0.4).toFixed(0)} l${(bs * 0.25).toFixed(0)} ${(-bs * 0.85).toFixed(0)} z" fill="#ffd166" opacity="0.9" filter="url(#g)"/>`);
  } else {
    // neon grid horizon
    const hy = h * (0.45 + r() * 0.2);
    shapes.push(`<line x1="0" y1="${hy.toFixed(0)}" x2="${w}" y2="${hy.toFixed(0)}" stroke="#ff2e88" stroke-width="2" opacity="0.8" filter="url(#g)"/>`);
    for (let i = -10; i <= 10; i++) {
      const x = w / 2 + i * w * 0.09;
      shapes.push(`<line x1="${(w / 2 + i * w * 0.02).toFixed(0)}" y1="${hy.toFixed(0)}" x2="${x.toFixed(0)}" y2="${h}" stroke="${i % 3 === 0 ? '#ff4d4d' : '#ff2e88'}" stroke-width="1.2" opacity="${(0.25 + r() * 0.3).toFixed(2)}"/>`);
    }
    for (let i = 1; i < 8; i++) {
      const y = hy + (h - hy) * Math.pow(i / 8, 2.2);
      shapes.push(`<line x1="0" y1="${y.toFixed(0)}" x2="${w}" y2="${y.toFixed(0)}" stroke="#ffd166" stroke-width="0.8" opacity="${(0.18 + r() * 0.25).toFixed(2)}"/>`);
    }
    const sx = w * (0.3 + r() * 0.4), sy = hy * (0.35 + r() * 0.4), ss = Math.min(w, h) * 0.12;
    shapes.push(`<circle cx="${sx.toFixed(0)}" cy="${sy.toFixed(0)}" r="${ss.toFixed(0)}" fill="#ffd166" opacity="0.85" filter="url(#b)"/>`);
  }
  const gid = `g${hash(id) % 99999}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
<radialGradient id="v" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="${bg}" stop-opacity="0.2"/><stop offset="1" stop-color="#000000"/></radialGradient>
<filter id="g" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${Math.max(2, Math.min(w, h) * 0.006).toFixed(1)}"/></filter>
<filter id="b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${(Math.min(w, h) * 0.05).toFixed(1)}"/></filter>
<linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff2e88" stop-opacity="0.25"/><stop offset="1" stop-color="#ff4d4d" stop-opacity="0.08"/></linearGradient>
</defs>
<rect width="${w}" height="${h}" fill="${bg}"/>
<rect width="${w}" height="${h}" fill="url(#v)"/>
<rect width="${w}" height="${h}" fill="url(#${gid})"/>
${shapes.join('\n')}
</svg>`;
}

// collect all media slots (they carry swaps already — regenerate from dims, keep swaps)
const media = c.slots.filter(s => (s.kind === 'image' || s.kind === 'video') && s.swap);
const jobs = [];
for (const s of media) {
  const src = String(s.value || '');
  // scale real dims down to a sane render size, keep exact aspect
  let w = 720, h = 960;
  const ratio = (s.width && s.height) ? s.width / s.height : 0.75;
  const target = s.kind === 'video' ? 640 : 760;
  if (ratio >= 1) { w = target; h = Math.round(target / ratio); }
  else { h = target; w = Math.round(target * ratio); }
  w = Math.min(w, 1024); h = Math.min(h, 1024);
  const file = `${outDir}/${s.id}.png`;
  jobs.push({ id: s.id, file, svg: makeSVG(s.id + src, w, h), w, h });
  s.swap = file.replace(/\//g, path.sep).replace(/^C:\\/, 'C:/');
}
fs.writeFileSync(`${root}/remake/content.json`, JSON.stringify(c, null, 2));
fs.writeFileSync(`${outDir}/jobs.json`, JSON.stringify(jobs.map(j => ({ id: j.id, file: j.file })), null, 2));
// write svg sources for rasterization
for (const j of jobs) fs.writeFileSync(j.file.replace(/\.png$/, '.svg'), j.svg);
console.log('slots to fill:', jobs.length, '(images+videos)');
