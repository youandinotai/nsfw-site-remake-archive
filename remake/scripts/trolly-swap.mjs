// Bulk-fill swap fields in remake/content.json — Trolly.ai transformation
// Text keeps ~same length so layout holds; colours/fonts map to BRAND.md palette.
import fs from 'node:fs';

const file = 'remake/content.json';
const c = JSON.parse(fs.readFileSync(file, 'utf8'));

// ---- brand word map (order matters: longest first) ----
const textMap = [
  ['Selira AI is an uncensored AI companion platform', 'Trolly.ai is your playful AI companion playground'],
  ['Selira AI', 'Trolly.ai'],
  ['selira.ai', 'trolly.ai'],
  ['Selira', 'Trolly'],
  ['SELIRA', 'TROLLY'],
];

// ---- Trolly palette (dark only · pink primary · yellow accent · red frames) ----
const colorMap = {
  '#ec4899': '#ff2e88',                    // primary pink
  '#ce93d8': '#ffd166',                    // light purple -> yellow accent
  '#ba68c8': '#ff4d4d',                    // purple -> signal red
  'rgba(206,147,216,0.4)': 'rgba(255,209,102,0.45)',
  '#0a0a0a': '#0b0710',                    // near-black w/ purple undertone
  '#1a1a1a': '#160f1c',                    // panel dark
  '#333333': '#2a1f31',                    // raised dark
  '#888888': '#a79fb0',                    // muted text
  '#9a96a5': '#b3abc0',                    // muted text 2
  '#ffffff': '#fff7fa',                    // warm white
};

// ---- fonts: display + body, Google Fonts ----
const fontMap = {
  'Playfair Display': 'Space Grotesk',
  'Fraunces': 'Space Grotesk',
  'DM Sans': 'Manrope',
  'Inter': 'Manrope',
};

function swapText(v) {
  let out = String(v);
  for (const [from, to] of textMap) out = out.split(from).join(to);
  return out === v ? null : out;
}

let counts = { text: 0, color: 0, font: 0, link: 0, attr: 0 };
for (const s of c.slots) {
  if (s.swap) continue; // never overwrite an explicit swap
  switch (s.kind) {
    case 'text': {
      const t = swapText(s.value);
      if (t) { s.swap = t; counts.text++; }
      break;
    }
    case 'color': {
      const key = String(s.value).trim().toLowerCase();
      const hit = colorMap[s.value] ?? colorMap[key];
      if (hit) { s.swap = hit; counts.color++; }
      break;
    }
    case 'font': {
      if (fontMap[s.value]) { s.swap = fontMap[s.value]; counts.font++; }
      break;
    }
    case 'link': {
      const v = String(s.value);
      if (/selira\.ai/i.test(v)) { s.swap = v.replace(/([a-z0-9.-]*\.)?selira\.ai/gi, 'trolly.ai'); counts.link++; }
      else if (/^https:\/\/(www\.)?(secrets\.ai|aichatcompanions\.com|bestaicompanions\.net)/i.test(v)) { s.swap = '#'; counts.link++; }
      break;
    }
    case 'attr': {
      const t = swapText(s.value);
      if (t) { s.swap = t; counts.attr++; }
      break;
    }
  }
}

fs.writeFileSync(file, JSON.stringify(c, null, 2));
console.log('swaps filled:', counts, 'total slots:', c.slots.length);
