// Compare <img>/<video> dimension attributes between the frozen original
// phone render and the current site — a missing/changed size attr is the
// classic cause of layout height drift.
import fs from 'node:fs';

const orig = fs.readFileSync('remake/rendered/home-phone.html', 'utf8');
const mine = fs.readFileSync('site/index.html', 'utf8');

function tags(html, tag) {
  const out = [];
  const re = new RegExp(`<${tag}[^>]*>`, 'g');
  let m;
  while ((m = re.exec(html))) {
    const t = m[0];
    const get = a => (t.match(new RegExp(`${a}="([^"]+)"`)) || [])[1];
    out.push({ src: (get('src') || '').slice(0, 80), w: get('width'), h: get('height'), cls: (get('class') || '').slice(0, 40), style: (get('style') || '').slice(0, 60) });
  }
  return out;
}

for (const tag of ['img', 'video']) {
  const a = tags(orig, tag), b = tags(mine, tag);
  console.log(`\n== ${tag}: original ${a.length}, mine ${b.length}`);
  // find tags with dims in original but missing/different in mine (match by position index)
  const n = Math.min(a.length, b.length);
  let diffs = 0;
  for (let i = 0; i < n; i++) {
    if (a[i].w !== b[i].w || a[i].h !== b[i].h) {
      diffs++;
      if (diffs <= 12) console.log(`#${i} orig ${a[i].w}x${a[i].h} mine ${b[i].w}x${b[i].h} | ${a[i].src}`);
    }
  }
  console.log('dim mismatches:', diffs);
  if (a.length !== b.length) {
    console.log(`count mismatch: extra in ${a.length > b.length ? 'original' : 'mine'}: ${Math.abs(a.length - b.length)}`);
    const longer = a.length > b.length ? a : b;
    const shorter = a.length > b.length ? b : a;
    for (let i = shorter.length; i < longer.length; i++) {
      if (i - shorter.length < 8) console.log('extra #' + i, JSON.stringify(longer[i]).slice(0, 140));
    }
  }
}
