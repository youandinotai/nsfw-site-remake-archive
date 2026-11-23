// Fix the {n} placeholder bug:
// 1. Character bios: replace {n} with the real name from the original text.
// 2. SEO/long paragraphs wrongly bio-swapped: restore a proper voice rewrite.
import fs from 'node:fs';

const file = 'remake/content.json';
const c = JSON.parse(fs.readFileSync(file, 'utf8'));

// same voice substitutions as pass3, for restoring wrongly-swapped paragraphs
const voice = [
  ['AI companion platform', 'AI friends playground'],
  ['AI companions', 'AI friends'],
  ['AI companion', 'AI friend'],
  ['AI girlfriend', 'AI sweetheart'],
  ['AI boyfriend', 'AI sweetheart'],
  ['uncensored', 'unfiltered'],
  ['NSFW AI chat', 'spicy AI chat'],
  ['NSFW chat', 'spicy chat'],
  ['NSFW', 'spicy'],
  ['memory system', 'recall engine'],
  ['face-consistency technology', 'FaceLock'],
  ['face-consistent', 'FaceLock-stable'],
  ['face consistency', 'FaceLock'],
  ['companion', 'friend'],
  ['Companions', 'Friends'],
  ['Trusted by', 'Loved by'],
  ['Selira', 'Trolly'],
];
function voiceRewrite(v) {
  let out = String(v);
  for (const [a, b] of voice) out = out.split(a).join(b);
  return out;
}

let fixedBio = 0, restored = 0;
for (const s of c.slots) {
  if (!s.swap || !String(s.swap).includes('{n}')) continue;
  const orig = String(s.value || '');
  // long paragraphs or platform-speak = wrongly bio-swapped SEO text -> restore voice rewrite
  const looksLikeBio = orig.length <= 200 && !/platform|pipelines|pricing|credits|memory|image generation|anime archetype/i.test(orig);
  if (!looksLikeBio) {
    s.swap = voiceRewrite(orig);
    restored++;
    continue;
  }
  // extract the leading name (1-2 capitalized words) from the original bio
  const m = orig.match(/^([\p{Lu}][\p{L}']+(?:\s[\p{Lu}][\p{L}']+)?)/u);
  const name = m ? m[1] : 'She';
  s.swap = String(s.swap).split('{n}').join(name);
  fixedBio++;
}
fs.writeFileSync(file, JSON.stringify(c, null, 2));
console.log('bios name-fixed:', fixedBio, '| paragraphs restored:', restored);
