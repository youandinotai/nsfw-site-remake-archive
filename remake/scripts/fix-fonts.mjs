// Set every font slot to its original family (all four are self-hosted OFL fonts).
import fs from 'node:fs';
const p = 'remake/content.json';
const c = JSON.parse(fs.readFileSync(p, 'utf8'));
let n = 0;
for (const s of c.slots) {
  if (s.kind === 'font' && s.swap !== s.value) { s.swap = s.value; n++; }
}
fs.writeFileSync(p, JSON.stringify(c, null, 2));
console.log('font slots set to original families:', n);
for (const s of c.slots.filter(s => s.kind === 'font')) console.log(s.value, '->', s.swap);
