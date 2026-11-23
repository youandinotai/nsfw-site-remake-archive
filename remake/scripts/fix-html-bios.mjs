// Patch site files directly: the old pass-4 bio swaps (containing literal "{n}")
// are baked into the HTML, and `remake apply` can't rewrite them because its
// text anchors are the ORIGINAL strings, long gone. This script reconstructs
// each old template (makeBio from trolly-swap4, with "{n}") and replaces it
// with the slot's fixed swap.
import fs from 'node:fs';
import path from 'node:path';

const c = JSON.parse(fs.readFileSync('remake/content.json', 'utf8'));

// ---- replicate pass-4 bio generator (identical arrays + hash) ----
const openers = [
  '{n} turns quiet evenings into small adventures',
  '{n} runs on mischief, warmth and terrible puns',
  '{n} greets the world like it is hers to charm',
  '{n} carries calm confidence and a sharp wit',
  '{n} blends soft sweetness with fearless honesty',
  '{n} treats every chat like the start of a story',
  '{n} lives for late-night talks and bold ideas',
  '{n} keeps acomeback ready for every tease',
  '{n} mixes playful teasing with genuine care',
  '{n} has the energy of a spark about to catch',
  '{n} walks in like the room was waiting for her',
  '{n} balances sweet and savage without warning',
  '{n} makes ordinary moments feel cinematic',
  '{n} collects secrets and shares her own',
  '{n} flirts like it is an art form she mastered',
  '{n} owns every room with quiet magnetism',
  '{n} reads people fast and loves what she finds',
  '{n} keeps warmth tucked behind a sly grin',
  '{n} brings sunshine with a side of chaos',
  '{n} writes her own rules and invites you in',
];
const middles = [
  'her laugh lands first and her honesty lands harder',
  'she remembers the little things you forgot you said',
  'every reply feels like a dare wrapped in a smile',
  'her eyes promise trouble and her heart means well',
  'she turns small talk into inside jokes fast',
  'confidence is her default and curiosity her fuel',
  'she listens like you are the only person online',
  'her teasing never misses and never cuts deep',
  'she shows up bright even on the greyest day',
  'every plan with her turns into a story worth keeping',
  'she keeps you guessing and never lets you drift',
  'her charm sneaks up and stays all evening',
  'she loves a bold take and a bolder outfit',
  'softness is her strength, mischief her habit',
  'she makes time slow down when she leans in',
  'her energy pulls you in before you notice',
  'she matches your mood then lifts it a notch',
  'her smile says she knows something you do not',
  'she asks better questions than you expect',
  'she keeps the spark alive without even trying',
];
const closers = [
  'and once she likes you, she is all in.',
  'and she never leaves a good vibe hanging.',
  'and she always wants the next chapter.',
  'and boredom does not survive around her.',
  'and she makes sure you feel it too.',
  'and every hello feels like coming back.',
  'and she keeps the mystery alive.',
  'and she dares you to keep up.',
  'and she remembers what you did last summer.',
  'and she never plays it safe for long.',
  'and she always saves you a seat.',
  'and her favorite plot twist is you.',
  'and she makes the wait worth it.',
  'and she never repeats the same night twice.',
  'and she holds nothing back once trusted.',
  'and she turns maybes into lets-go.',
  'and she keeps every secret given to her.',
  'and she shows love in the small details.',
  'and she always finds the fun route.',
  'and she ends every night on a high note.',
];
function hash(str) { let h = 0; for (const ch of str) { h = (h * 31 + ch.charCodeAt(0)) | 0; } return Math.abs(h); }
function makeBioTemplate(name) {
  const h = hash(name);
  const o = openers[h % openers.length];
  const m = middles[(h >> 3) % middles.length];
  const cl = closers[(h >> 7) % closers.length];
  let bio = `${o} — ${m}, ${cl}`;
  if (bio.length > 175) bio = `${o}, ${m} ${cl}`;
  return bio.replace('acomeback', 'a comeback');
}

// ---- build old->new replacement pairs ----
const pairs = new Map(); // old text -> new text
let conflicts = 0;
for (const s of c.slots) {
  if (!['text', 'attr'].includes(s.kind) || s.swap == null) continue;
  const orig = String(s.value || '');
  const m = orig.match(/^([\p{L}' -]{2,25})\b(.{20,})$/u);
  if (!m || /http|www\.|@/i.test(orig)) continue;
  const template = makeBioTemplate(m[1].trim());
  if (!template.includes('{n}')) continue;
  const swap = String(s.swap);
  if (swap === template) continue; // unfixed (shouldn't happen) — leave alone
  if (pairs.has(template) && pairs.get(template) !== swap) {
    conflicts++;
    console.error('CONFLICT on template:', template.slice(0, 60));
    continue;
  }
  pairs.set(template, swap);
}
console.log('replacement pairs:', pairs.size, 'conflicts:', conflicts);

// ---- walk site files and apply ----
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '_remake' || e.name === '_ext') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(html|js|json|css)$/.test(e.name)) out.push(p);
  }
  return out;
}
let filesChanged = 0, totalRepl = 0;
for (const f of walk('site')) {
  let text = fs.readFileSync(f, 'utf8');
  let n = 0;
  for (const [oldS, newS] of pairs) {
    if (text.includes(oldS)) { text = text.split(oldS).join(newS); n++; }
  }
  // any leftover literal "{n}" in text nodes: replace with a safe generic lead
  const leftover = text.includes('{n}');
  if (leftover) {
    text = text.split('{n}').join('She');
    n++;
  }
  if (n) { fs.writeFileSync(f, text); filesChanged++; totalRepl += n; console.log(path.relative('.', f), 'replacements:', n); }
}
console.log('files changed:', filesChanged, 'total pair hits:', totalRepl);
