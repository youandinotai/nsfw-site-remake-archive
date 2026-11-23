// Pass 5: close out remaining text — name headlines with flag emojis, crisis text
// (kept verbatim, safety-critical), pricing cells (our prices, keep), fragments.
import fs from 'node:fs';

const file = 'remake/content.json';
const c = JSON.parse(fs.readFileSync(file, 'utf8'));

let n = 0;
for (const s of c.slots) {
  if (s.swap) continue;
  const v = String(s.value);
  if (s.kind === 'text' && s.group === 'Headlines') {
    if (/^[\p{L} .'-]+\s?[\u{1F1E6}-\u{1F1FF}]{2}$/u.test(v)) { s.swap = v; n++; continue; }
  }
  if (s.group === 'Copy') {
    // safety-crisis text: keep verbatim (must not be altered)
    if (/911|988|emergency|Suicide|Crisis/i.test(v)) { s.swap = v; n++; continue; }
    // pricing cells / numbers: keep (our prices)
    if (/^[\d$≈✓,.\s/ credits images videos month never expires -]+$/i.test(v)) { s.swap = v; n++; continue; }
    // fragments like ", no support ticket required."
    if (/^,/.test(v)) { s.swap = v.replace(/^,\s*/, '').replace(/^\w/, ch => ch.toUpperCase()); n++; continue; }
  }
  if (s.group === 'Buttons & menus' && !/selira|secrets/i.test(v)) { s.swap = v; n++; }
}
fs.writeFileSync(file, JSON.stringify(c, null, 2));
console.log('pass5:', n);
const left = c.slots.filter(s => !s.swap);
const g = {}; for (const s of left) g[s.group] = (g[s.group] || 0) + 1;
console.log('remaining:', JSON.stringify(g));
