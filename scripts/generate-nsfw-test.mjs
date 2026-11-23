// Attempts to generate 3 NSFW (adult, 21+) test images via a local
// OpenAI-compatible /v1/images/generations endpoint to verify studio linkage.
// Saves outputs to tests-output/ and writes a JSON report. Never uploads.
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('tests-output');
fs.mkdirSync(OUT_DIR, { recursive: true });

const endpoints = [
  process.env.TROLLY_IMAGE_BASE_URL,
  'http://127.0.0.1:42043',
  'http://127.0.0.1:7860',
  'http://127.0.0.1:8188', // ComfyUI (not OpenAI-compatible, but we probe)
].filter(Boolean);

const prompts = [
  {
    name: 'nsfw-45-boudoir',
    prompt: 'photorealistic tasteful boudoir portrait of a confident adult woman, age 45, nude, curvy mature figure, soft warm studio lighting, silk sheets, niche: vintage pin-up glamour, cinematic, detailed skin texture, consensual adult subject, 21+ only',
    negative_prompt: 'minor, child, teen, underage, young, loli, school, coercion, violence, gore, nonconsensual, watermark, blurry, deformed'
  },
  {
    name: 'nsfw-45-fitness',
    prompt: 'photorealistic artistic nude portrait of a fit adult woman, age 45, athletic mature body, niche: strength and wellness aesthetic, natural window light, minimalist studio, confident pose, consensual adult subject, 21+ only',
    negative_prompt: 'minor, child, teen, underage, young, loli, school, coercion, violence, gore, nonconsensual, watermark, blurry, deformed'
  },
  {
    name: 'nsfw-45-tattoo',
    prompt: 'photorealistic artistic nude portrait of an adult woman, age 45, elegant tattoos, niche: neo-traditional tattoo art showcase, moody neon rim light, dark backdrop, consensual adult subject, 21+ only',
    negative_prompt: 'minor, child, teen, underage, young, loli, school, coercion, violence, gore, nonconsensual, watermark, blurry, deformed'
  }
];

async function tryOpenAIImages(base, prompt, negative, idx) {
  const url = base.replace(/\/$/, '') + '/v1/images/generations';
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, negative_prompt: negative, n: 1, size: '512x768', response_format: 'b64_json', steps: 24, cfg_scale: 7 })
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json();
  const b64 = j?.data?.[0]?.b64_json;
  if (!b64) throw new Error('no b64_json in response');
  const file = path.join(OUT_DIR, `test-${idx + 1}-${prompt.slice(0,18).replace(/[^a-z0-9]+/gi,'-')}.png`);
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  return { ok: true, file, url };
}

const report = { startedAt: new Date().toISOString(), endpointTried: null, results: [], notes: [] };

let chosen = null;
for (const base of endpoints) {
  try {
    const probe = await fetch(base.replace(/\/$/, '') + '/v1/models', { signal: AbortSignal.timeout(3000) }).catch(() => null);
    if (probe && probe.ok) { chosen = base; break; }
    // also accept if generations endpoint exists by trying nothing heavy here
    const h = await fetch(base.replace(/\/$/, '') + '/api/health', { signal: AbortSignal.timeout(2000) }).catch(() => null);
    if (h && h.ok) { chosen = base; break; }
  } catch {}
}
report.endpointTried = chosen || endpoints[0] || null;

if (!chosen) {
  report.notes.push('No reachable local image endpoint found (tried 42043/7860/8188 and env TROLLY_IMAGE_BASE_URL). Start Uncensored Local Studio, ComfyUI, or another OpenAI-compatible image backend, then rerun.');
} else {
  for (let i = 0; i < prompts.length; i++) {
    const p = prompts[i];
    try {
      const res = await tryOpenAIImages(chosen, p.prompt, p.negative_prompt, i);
      report.results.push({ index: i + 1, name: p.name, status: 'generated', file: res.file });
    } catch (e) {
      report.results.push({ index: i + 1, name: p.name, status: 'failed', error: String(e.message || e) });
    }
  }
}

report.finishedAt = new Date().toISOString();
const reportPath = path.join(OUT_DIR, 'image-gen-report.json');
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
console.log('Report:', reportPath);
