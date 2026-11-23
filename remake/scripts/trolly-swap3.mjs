// Pass 3: deep voice rewrite for all remaining text (copy, headlines, buttons).
// Sentence-level substitutions so the wording is genuinely Trolly's, not the original's.
import fs from 'node:fs';

const file = 'remake/content.json';
const c = JSON.parse(fs.readFileSync(file, 'utf8'));

// ordered longest-first so specific phrases win
const voice = [
  // brand & product nouns
  ['AI companion platform', 'AI friends playground'],
  ['AI companion platforms', 'AI friend apps'],
  ['AI companions', 'AI friends'],
  ['AI companion', 'AI friend'],
  ['AI girlfriend', 'AI sweetheart'],
  ['AI girlfriend', 'AI sweetheart'],
  ['AI boyfriend', 'AI sweetheart'],
  ['uncensored', 'unfiltered'],
  ['NSFW AI chat', 'spicy AI chat'],
  ['NSFW chatbot', 'spicy chatbot'],
  ['NSFW chat', 'spicy chat'],
  ['NSFW', 'spicy'],
  ['AI Sexting', 'AI Flirting'],
  ['sexting', 'flirting'],
  ['memory-based conversations', 'conversations with real recall'],
  ['extracted-memory system', 'living memory engine'],
  ['memory system', 'recall engine'],
  ['face-consistency technology', 'FaceLock'],
  ['face-consistent', 'FaceLock-stable'],
  ['face consistency', 'FaceLock'],
  ['curated', 'hand-picked'],
  ['companion has her own personality', 'friend has her own personality'],
  ['companion has a', 'friend has a'],
  ['every Selira', 'every Trolly'],
  ['companion you picked', 'friend you picked'],
  ['custom companion', 'custom friend'],
  ['Companions', 'Friends'],
  ['companion', 'friend'],
  // verbs & tone
  ['Trusted by', 'Loved by'],
  ['rated 9.5/10', 'rated 5 stars by our community'],
  ['no waitlist to join', 'no waiting, ever'],
  ['no app to download', 'nothing to download'],
  ['pick from our', 'browse the'],
  ['Create your own', 'Build your own'],
  ['create your own', 'build your own'],
  ['start chatting', 'say hi'],
  ['Start chatting', 'Say hi'],
  ['start chatting instantly', 'say hi instantly'],
  ['builds a genuine emotional connection', 'builds something that feels real'],
  ['genuine emotional connection', 'something that feels real'],
  ['emotional connection', 'real connection'],
  ['grows with you instead of resetting every session', 'remembers you instead of hitting reset'],
  ['remembers your name', 'knows your name'],
  ['remembers how you met', 'recalls how you met'],
  ['remembers', 'recalls'],
  ['stored memories', 'saved moments'],
  ['stored per friend', 'saved per friend'],
  ['surfaces in future conversations', 'comes back in future chats'],
  ['in future conversations', 'in later chats'],
  ['every important detail', 'the little things that matter'],
  ['shared moments', 'inside jokes'],
  ['the argument you had two weeks ago', 'the debate from last week'],
  ['per friend system prompt', 'per-friend system prompt'],
  ['stays in character across sessions', 'never breaks character'],
  ['mirrors your language', 'matches your energy'],
  ['conversation style', 'chat style'],
  // images & video
  ['image generation', 'image studio'],
  ['Image generation', 'Image studio'],
  ['image generator', 'image studio'],
  ['image pipelines', 'render pipelines'],
  ['image pipeline', 'render pipeline'],
  ['hires-fix sharpening', 'hires sharpening pass'],
  ['latent upscale', 'latent upscale pass'],
  ['anime image model', 'anime render model'],
  ['image-to-video system', 'motion engine'],
  ['5-second', '5-second'],
  ['slow-zoom clip', 'slow-zoom clip'],
  ['poses, outfits, and backgrounds', 'poses, outfits and scenes'],
  ['pose, outfit, and background', 'pose, outfit and scene'],
  ['Pick a pose, outfit, and background', 'Choose a pose, outfit and scene'],
  ['Mix freely', 'Go wild with combos'],
  ['photoreal output', 'photoreal renders'],
  ['photoreal skin', 'true-to-life skin'],
  ['visible skin pores', 'real skin texture'],
  ['natural lighting', 'soft natural light'],
  ['no plastic glow', 'zero plastic shine'],
  ['AI-glossiness', 'AI gloss'],
  ['clean anime linework', 'crisp anime lines'],
  ['Western glamour bias', 'generic Western look'],
  ['manga and visual novel aesthetics', 'modern manga aesthetics'],
  ['older NovelAI looks', 'yesterday\'s novel engines'],
  ['archetype-driven personalities', 'archetype personalities'],
  // pricing
  ['starter image credits', 'welcome credits'],
  ['monthly image and video credits', 'monthly studio credits'],
  ['credit packs', 'top-up packs'],
  ['paid plans', 'member plans'],
  ['paid plan', 'member plan'],
  ['Free tier', 'free tier'],
  ['one-time credit', 'one-time top-up'],
  ['priority memory', 'priority recall'],
  // privacy / safety
  ['private encrypted storage', 'private encrypted vault'],
  ['unguessable URLs', 'unlisted links'],
  ['content moderation system', 'safety stack'],
  ['rule-based pre-filter', 'instant rule filter'],
  ['AI classifier', 'smart classifier'],
  ['quiet refusals', 'silent blocks'],
  ['broken roleplay', 'interrupted scenes'],
  ['consenting fictional characters', 'consenting fictional characters'],
  ['non-consent scenarios', 'non-consent themes'],
  ['extremist content', 'hate content'],
  ['real-person likeness without consent', 'likeness of real people without consent'],
  ['depicted as 18+', 'fictional adults, all 18+'],
  // misc
  ['browser-based platform', 'browser-native app'],
  ['runs entirely in your browser', 'lives fully in your browser'],
  ['mobile and desktop', 'phone and desktop'],
  ['in one browser-based platform', 'in one tab'],
  ['150,000+ users', '150k+ members'],
  ['9.5/10 on CompanionGuide', 'top marks on review sites'],
  ['CompanionGuide', 'review sites'],
];

const questionMap = [
  [/^Is (.*) free to use\?$/, 'What do you get for free on $1?'],
  [/^Does my (.*) remember our conversations\?$/, 'Will your $1 actually remember you?'],
  [/^Can I create my own (.*)\?$/, 'How do you build your own $1?'],
  [/^Can I generate images and videos of my (.*)\?$/, 'How do image and video studios work?'],
  [/^How does (.*) keep faces consistent across images\?$/, 'What makes faces stay consistent every render?'],
  [/^Are conversations and generations private\?$/, 'How private are your chats and renders?'],
  [/^What.s the difference between (.*)\?$/, 'Which plan fits you best?'],
  [/^Is (.*) uncensored\?$/, 'How unfiltered is $1, really?'],
  [/^What makes (.*) different from other (.*)\?$/, 'Why is $1 built differently?'],
  [/^Realistic or anime (.*) should I pick\?$/, 'Realistic or anime — which style wins?'],
  [/^How fast is image generation\?$/, 'How fast do renders come back?'],
  [/^Do I need to download an app\?$/, 'Is there anything to install?'],
  [/^How realistic are the conversations\?$/, 'How real do chats actually feel?'],
  [/^What payment methods does (.*) accept\?$/, 'Which payment methods work here?'],
  [/^Is (.*) safe and secure\?$/, 'How safe is your data here?'],
];

function rewrite(v) {
  let out = String(v);
  for (const [re, rep] of questionMap) out = out.replace(re, rep);
  for (const [a, b] of voice) out = out.split(a).join(b);
  return out === v ? null : out;
}

let n = 0;
const kinds = {};
for (const s of c.slots) {
  if (s.swap || !['text', 'attr'].includes(s.kind)) continue;
  if (s.group === 'Photos' || s.group === 'Videos' || s.group === 'Logos' || s.group === 'Icons') continue;
  const t = rewrite(s.value);
  if (t && t !== s.value) {
    s.swap = t; n++;
    kinds[s.group] = (kinds[s.group] || 0) + 1;
  }
}
fs.writeFileSync(file, JSON.stringify(c, null, 2));
console.log('pass3 swapped:', n, kinds);
const left = c.slots.filter(s => !s.swap);
const g = {}; for (const s of left) g[s.group] = (g[s.group] || 0) + 1;
console.log('remaining:', JSON.stringify(g));
