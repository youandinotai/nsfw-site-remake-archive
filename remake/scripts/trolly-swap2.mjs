// Pass 2: bulk-fill remaining swap fields — links, buttons, descriptions, headlines.
// Trolly voice: playful, warm, direct. Keep lengths close so layout holds.
import fs from 'node:fs';

const file = 'remake/content.json';
const c = JSON.parse(fs.readFileSync(file, 'utf8'));

// ---- headline rewrites (exact value -> swap), ~same length ----
const headlines = {
  'AI Image & Video Generation Built In': 'Images & Video, Built Right In',
  'Privacy, Safety & Content Moderation': 'Privacy, Safety & Real Moderation',
  'Face Consistency Across Every Image': 'Same Face In Every Single Image',
  'Pose, Outfit and Background Library': 'The Pose, Outfit & Scene Library',
  'Realistic AND Anime, Side by Side': 'Realistic And Anime, Side By Side',
  'Privacy First, No App to Install': 'Privacy First, Nothing to Install',
  'Realistic vs Anime AI Companions': 'Realistic or Anime — Your Call',
  'Realistic NSFW Image Generation': 'Photoreal Image Generation',
  'AI Boyfriend & Male Companions': 'AI Boyfriends & Male Companions',
  'Memory That Actually Sticks': 'Memory That Never Resets',
  'Anime NSFW Image Generation': 'Anime Image Generation',
  'Frequently Asked Questions': 'Questions, Answered',
  'What Is Trolly.ai?': 'What Is Trolly.ai?',
  'How Trolly.ai Works': 'How Trolly.ai Works',
  'Why Choose Trolly.ai?': 'Why Pick Trolly.ai?',
  'Trolly.ai Plans & Pricing': 'Trolly.ai Plans & Pricing',
  'Types of AI Companions on Trolly': 'The Companions of Trolly.ai',
};

// ---- word-level transforms for buttons/menus/descriptions ----
const phraseMap = [
  ['AI Companion', 'AI Companion'],
  ['companion platform', 'companion world'],
  ['AI companions', 'AI companions'],
  ['companions.', 'friends.'],
  ['NSFW Live Cam', 'Neon Live Cam'],
  ['Earn Credits', 'Grab Credits'],
  ['My Companions', 'My Circle'],
  ['My Gens', 'My Gallery'],
  ['Group Chats', 'Crew Chats'],
  ['Discover', 'Explore'],
];

function rewriteText(v) {
  let out = String(v);
  for (const [a, b] of phraseMap) out = out.split(a).join(b);
  return out === v ? null : out;
}

let n = { headline: 0, link: 0, btn: 0, attr: 0, copy: 0 };
for (const s of c.slots) {
  if (s.swap) continue;
  const v = s.value;
  if (s.kind === 'text' && s.group === 'Headlines') {
    const h = headlines[v];
    if (h) { s.swap = h; n.headline++; continue; }
  }
  if (s.kind === 'link') {
    // internal links -> same path on trolly; seo junk & externals -> '#'
    if (typeof v === 'string' && v.startsWith('/')) {
      if (!/^\/(cdn-cgi|_ext)/.test(v)) { s.swap = v; n.link++; continue; } // keep path (same site)
      s.swap = '#'; n.link++; continue;
    }
    s.swap = '#'; n.link++; continue;
  }
  if (s.kind === 'text' && (s.group === 'Buttons & menus')) {
    const t = rewriteText(v);
    if (t) { s.swap = t; n.btn++; continue; }
    // still mark generic short labels as ours (no brand left in them)
    if (!/selira|secrets\.ai/i.test(String(v)) && String(v).length <= 60) { s.swap = v; n.btn++; continue; }
  }
  if (s.kind === 'attr') {
    const t = rewriteText(v);
    if (t) { s.swap = t; n.attr++; continue; }
    if (!/selira/i.test(String(v))) { s.swap = v; n.attr++; continue; }
  }
  if (s.kind === 'text' && s.group === 'Copy') {
    const t = rewriteText(v);
    if (t && !/selira/i.test(String(v))) { s.swap = t; n.copy++; }
  }
}
fs.writeFileSync(file, JSON.stringify(c, null, 2));
console.log('pass2:', n);
const left = c.slots.filter(s => !s.swap);
const g = {}; for (const s of left) g[s.group] = (g[s.group] || 0) + 1;
console.log('remaining unswapped:', JSON.stringify(g));
