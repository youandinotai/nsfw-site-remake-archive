// Refetch the EXACT css2 requests the original made (from the ledger) and
// self-host them verbatim — variable fonts with identical metrics.
import fs from 'node:fs';
import path from 'node:path';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const urls = [
  'https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400..700&family=Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,400..800,0..100,0..1;1,9..144,400..800,0..100,0..1&display=swap',
  'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap',
];
const outDir = 'site/_remake/fonts';
fs.mkdirSync(outDir, { recursive: true });

let css = '';
let n = 0;
for (const url of urls) {
  const text = await (await fetch(url, { headers: { 'User-Agent': UA } })).text();
  // keep every @font-face block, localize woff2 urls (latin + latin-ext only)
  const blocks = text.split('/*').filter(b => b.includes('@font-face'));
  for (const b of blocks) {
    const tag = b.slice(0, b.indexOf('*/')).trim();
    if (!/^(latin|latin-ext)$/.test(tag)) continue;
    const block = '/*' + b;
    const m = block.match(/url\((https:[^)]+\.woff2)\)/);
    if (!m) continue;
    const famName = (block.match(/font-family:\s*'([^']+)'/) || [])[1] || 'font';
    const weight = (block.match(/font-weight:\s*([\d ]+)/) || [])[1] || '400';
    const style = (block.match(/font-style:\s*(\w+)/) || [])[1] || 'normal';
    const safe = famName.replace(/\s+/g, '-').toLowerCase() + '-' + tag;
    const file = `${safe}-${weight.replace(/\s+/g, '_')}-${style}.woff2`;
    const bin = Buffer.from(await (await fetch(m[1], { headers: { 'User-Agent': UA } })).arrayBuffer());
    fs.writeFileSync(path.join(outDir, file), bin);
    css += block.replace(m[1], `/_remake/fonts/${file}`);
    n++;
  }
}
fs.writeFileSync('site/_remake/fonts.css', css);
console.log('fonts.css rebuilt with exact original faces:', n);
