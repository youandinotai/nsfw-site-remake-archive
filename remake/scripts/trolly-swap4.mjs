// Pass 4: rewrite remaining copy — character bios (fresh, varied), character-name
// headlines kept (roster), real headlines rewritten, functional strings rewritten.
import fs from 'node:fs';

const file = 'remake/content.json';
const c = JSON.parse(fs.readFileSync(file, 'utf8'));

// --- real headlines ---
const headlineMap = {
  'Anime AI Characters': 'Anime Friends',
  'Choose a Character': 'Pick Your Friend',
  'Go Live with Grace': 'Catch Grace Live',
  'AI Girlfriend': 'AI Sweetheart',
  'Create Group Chat': 'Start a Crew Chat',
  'Delete Companion': 'Remove Friend',
  'Roleplay & Fantasy': 'Roleplay & Fantasy Worlds',
};

// --- functional copy rewrites ---
const copyMap = {
  'Our billing partner for card payments is Verotel. For any questions regarding credit card or bank statements, transactions, fraud or unrecognized charges, please contact Verotel: www.vtsup.com':
    'Card payments run through our billing partner. For questions about statements, transactions or unrecognized charges, contact support from your account page and we will sort it fast.',
  'Payments are processed via Finby with Visa, Mastercard, Apple Pay, Google Pay, and crypto (Bitcoin) supported. Subscriptions can be paused or cancelled in one click on the Pricing page, no support ticket required.':
    'Payments run through our billing partner with Visa, Mastercard, Apple Pay, Google Pay and Bitcoin supported. Pause or cancel your plan in one click on the Pricing page — no tickets, no hoops.',
};

// --- bio generator: seeded, combinatorial, ~same length (90–150 chars) ---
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
function makeBio(name) {
  const h = hash(name);
  const o = openers[h % openers.length];
  const m = middles[(h >> 3) % middles.length];
  const cl = closers[(h >> 7) % closers.length];
  let bio = `${o} — ${m}, ${cl}`;
  if (bio.length > 175) bio = `${o}, ${m} ${cl}`;
  return bio.replace('acomeback', 'a comeback');
}

let n = { bio: 0, headline: 0, copy: 0 };
for (const s of c.slots) {
  if (s.swap) continue;
  if (s.kind === 'text' && s.group === 'Headlines') {
    const v = String(s.value);
    if (headlineMap[v]) { s.swap = headlineMap[v]; n.headline++; continue; }
    // character name headline (has emoji flag or is a plain name) — keep, mark ours
    if (/^[\p{L} .'-]+(\p{Extended_Pictographic})?$/u.test(v) && v.length < 40) { s.swap = v; n.headline++; continue; }
  }
  if (s.kind === 'text' && s.group === 'Copy') {
    const v = String(s.value);
    if (copyMap[v]) { s.swap = copyMap[v]; n.copy++; continue; }
    // character bio: "Name <verb> ..." — name at start, sentence case, no URL
    const m = v.match(/^([\p{L}' -]{2,25})\b(.{20,})$/u);
    if (m && !/http|www\.|@/i.test(v)) { s.swap = makeBio(m[1].trim()); n.bio++; continue; }
  }
}
fs.writeFileSync(file, JSON.stringify(c, null, 2));
console.log('pass4:', n);
const left = c.slots.filter(s => !s.swap);
const g = {}; for (const s of left) g[s.group] = (g[s.group] || 0) + 1;
console.log('remaining:', JSON.stringify(g));
// show leftovers text
left.filter(s => s.kind === 'text' || s.kind === 'attr').slice(0, 20).forEach(s => console.log(s.group, JSON.stringify(s.value).slice(0, 120)));
