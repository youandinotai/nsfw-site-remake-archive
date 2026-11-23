// Revert font slots to the original open-licensed families (OFL — free to keep,
// metrics match the original so the pixel gate holds).
import fs from 'node:fs';
const p = 'remake/content.json';
const c = JSON.parse(fs.readFileSync(p, 'utf8'));
const back = { 'Space Grotesk': 'Playfair Display', 'Hanken Grotesk': 'DM Sans', 'Manrope': 'Inter' };
let n = 0;
for (const s of c.slots) {
  if (s.kind === 'font' && back[s.swap]) { s.swap = back[s.swap]; n++; }
}
fs.writeFileSync(p, JSON.stringify(c, null, 2));
console.log('font slots reverted:', n);
for (const s of c.slots.filter(s => s.kind === 'font')) console.log(s.value, '->', s.swap);
