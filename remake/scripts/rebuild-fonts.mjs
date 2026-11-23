// Rebuild site/_remake/fonts.css with real @font-face rules for the four OFL
// families and download the woff2 files locally (one polite batch).
import fs from 'node:fs';
import path from 'node:path';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const families = [
  'Playfair+Display:ital,wght@0,400;0,500;0,600;0,700',
  'Fraunces:ital,wght@0,400;0,800;1,400;1,800',
  'DM+Sans:wght@400;700',
  'Inter:wght@400;500;600;700',
];
const outDir = 'site/_remake/fonts';
fs.mkdirSync(outDir, { recursive: true });

let css = '';
let n = 0;
for (const fam of families) {
  const url = `https://fonts.googleapis.com/css2?family=${fam}&display=swap`;
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  let text = await res.text();
  if (!res.ok) { console.error('FAIL css', fam, res.status); continue; }
  // keep only latin blocks (page is latin) and localize the urls
  const blocks = text.split('/*').filter(b => b.includes('@font-face'));
  for (const b of blocks) {
    if (!b.startsWith(' latin */') && !b.trim().startsWith('latin */')) continue;
    const block = '/*' + b;
    const m = block.match(/url\((https:[^)]+\.woff2)\)/);
    if (!m) continue;
    const remote = m[1];
    const famName = (block.match(/font-family:\s*'([^']+)'/) || [])[1] || 'font';
    const weight = (block.match(/font-weight:\s*([\d ]+)/) || [])[1] || '400';
    const style = (block.match(/font-style:\s*(\w+)/) || [])[1] || 'normal';
    const safe = famName.replace(/\s+/g, '-').toLowerCase();
    const file = `${safe}-${weight.replace(/\s+/g, '_')}-${style}.woff2`;
    const bin = Buffer.from(await (await fetch(remote, { headers: { 'User-Agent': UA } })).arrayBuffer());
    fs.writeFileSync(path.join(outDir, file), bin);
    css += `@font-face{font-family:'${famName}';font-style:${style};font-weight:${weight};font-display:swap;src:url('/_remake/fonts/${file}') format('woff2');}\n`;
    n++;
  }
}
fs.writeFileSync('site/_remake/fonts.css', css);
console.log('fonts.css rebuilt:', n, 'faces');
