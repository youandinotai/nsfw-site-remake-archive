// OpenAI-compatible image shim over the local ComfyUI DirectML backend (AMD RX 6800).
// Exposes POST /v1/images/generations returning b64_json, matching GrinDroid Director Mode.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const COMFY = (process.env.COMFY_URL || 'http://127.0.0.1:8188').replace(/\/$/, '');
const PORT = Number(process.env.IMAGE_SHIM_PORT || 42043);
const CKPT = process.env.COMFY_CKPT || 'ponyDiffusionV6XL_v6StartWithThisOne.safetensors';
const LORA_ROOTS = [
  'D:\\\\Comfy-Desktop\\\\ComfyUI-Shared\\\\models\\\\loras',
  'D:\\\\Comfy-Desktop\\\\ComfyUI (1)\\\\ComfyUI\\\\models\\\\loras',
];
const LORA_DIR_HINT = 'models/loras';
const NEG_DEFAULT = 'low quality, blurry, bad anatomy, bad hands, extra fingers, extra limbs, deformed, watermark, text, logo, signature, child, minor, underage, teen, nonconsensual, violence, blood, gore';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

function listLoras() {
  const out = [];
  for (const root of LORA_ROOTS) {
    if (!fs.existsSync(root)) continue;
    for (const f of fs.readdirSync(root)) {
      if (!/\.safetensors$/i.test(f)) continue;
      const full = path.join(root, f);
      const stat = fs.statSync(full);
      const metaPath = full.replace(/\.safetensors$/i, '.metadata.json');
      let meta = null;
      try { if (fs.existsSync(metaPath)) meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')); } catch (_) {}
      out.push({ name: f, size_mb: Math.round(stat.size / 1048576), root, metadata: meta });
    }
  }
  return out;
}
function json(res, code, obj) {
  const b = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(b), ...corsHeaders() });
  res.end(b);
}

function samplerName(s) {
  const m = { euler_a: 'euler_ancestral', euler: 'euler', dpmpp_2m: 'dpmpp_2m', dpmpp_sde: 'dpmpp_sde' };
  return m[s] || 'euler_ancestral';
}

function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

function buildWorkflow({ prompt, negative, width, height, steps, cfg, seed, lora, loraStrength }) {
  const s = seed === -1 ? Math.floor(Math.random() * 2 ** 31) : seed;
  const nodes = {};
  nodes['1'] = { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: CKPT } };
  let modelRef = ['1', 0];
  let clipRef = ['1', 1];
  if (lora) {
    nodes['9'] = { class_type: 'LoraLoader', inputs: { model: modelRef, clip: clipRef, lora_name: lora, strength_model: loraStrength ?? 0.85, strength_clip: loraStrength ?? 0.85 } };
    modelRef = ['9', 0];
    clipRef = ['9', 1];
  }
  nodes['2'] = { class_type: 'CLIPTextEncode', inputs: { clip: clipRef, text: prompt } };
  nodes['3'] = { class_type: 'CLIPTextEncode', inputs: { clip: clipRef, text: negative } };
  nodes['4'] = { class_type: 'EmptyLatentImage', inputs: { width, height, batch_size: 1 } };
  nodes['5'] = { class_type: 'KSampler', inputs: { model: modelRef, positive: ['2', 0], negative: ['3', 0], latent_image: ['4', 0], seed: s, steps, cfg, sampler_name: 'euler_ancestral', scheduler: 'normal', denoise: 1 } };
  nodes['6'] = { class_type: 'VAEDecode', inputs: { samples: ['5', 0], vae: ['1', 2] } };
  nodes['7'] = { class_type: 'SaveImage', inputs: { images: ['6', 0], filename_prefix: 'shim' } };
  return { prompt: nodes, client_id: 'grindroid-shim' };
}

async function comfyPost(path, body) {
  const r = await fetch(COMFY + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('ComfyUI ' + path + ' -> ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r.json();
}

async function queueAndWait(workflow, timeoutMs = 300000) {
  const { prompt_id } = await comfyPost('/prompt', workflow);
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    await new Promise(r => setTimeout(r, 2000));
    const h = await fetch(COMFY + '/history/' + prompt_id).then(r => r.json()).catch(() => ({}));
    const entry = h[prompt_id];
    if (!entry) continue;
    if (entry.status && entry.status.status_str === 'error') {
      const msg = (entry.status.messages || []).map(m => (m[1] && m[1].exception_message) || '').join('; ');
      throw new Error('ComfyUI error: ' + (msg || 'unknown'));
    }
    const imgs = entry.outputs && entry.outputs['7'] && entry.outputs['7'].images;
    if (imgs && imgs.length) {
      // free VRAM
      fetch(COMFY + '/free', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ unload_models: true, free_memory: true }) }).catch(() => {});
      return imgs[0];
    }
  }
  throw new Error('ComfyUI timeout after ' + timeoutMs + 'ms');
}

async function fetchImageB64(img) {
  const url = COMFY + '/view?filename=' + encodeURIComponent(img.filename) + '&subfolder=' + encodeURIComponent(img.subfolder || '') + '&type=' + encodeURIComponent(img.type || 'output');
  const r = await fetch(url);
  if (!r.ok) throw new Error('ComfyUI view -> ' + r.status);
  const buf = Buffer.from(await r.arrayBuffer());
  return buf.toString('base64');
}

async function handleGenerate(req, res) {
  let raw = '';
  for await (const c of req) raw += c;
  let body;
  try { body = JSON.parse(raw || '{}'); } catch { return json(res, 400, { error: { message: 'bad json' } }); }
  const prompt = String(body.prompt || '').trim();
  const lora = body.lora ? String(body.lora) : null;
  const loraStrength = Number.isFinite(body.lora_strength) ? body.lora_strength : 0.85;
  if (!prompt) return json(res, 400, { error: { message: 'prompt required' } });
  const n = clamp(Number(body.n) || 1, 1, 4);
  const size = String(body.size || '512x768');
  const [w0, h0] = size.split('x').map(x => parseInt(x, 10));
  const width = clamp(isFinite(w0) ? w0 : 512, 256, 1024);
  const height = clamp(isFinite(h0) ? h0 : 768, 256, 1024);
  const steps = clamp(Number(body.steps) || 20, 4, 30);
  const cfg = Number(body.cfg_scale) || 7;
  const seed = Number.isFinite(body.seed) ? body.seed : -1;
  const negative = [body.negative_prompt, NEG_DEFAULT].filter(Boolean).join(', ');
  const responseFormat = body.response_format || 'b64_json';

  const data = [];
  for (let i = 0; i < n; i++) {
    try {
      const wf = buildWorkflow({ prompt, negative, width, height, steps, cfg, seed, lora, loraStrength });
      const img = await queueAndWait(wf);
      if (responseFormat === 'b64_json') {
        const b64 = await fetchImageB64(img);
        data.push({ b64_json: b64 });
      } else {
        data.push({ url: COMFY + '/view?filename=' + encodeURIComponent(img.filename) + '&subfolder=' + encodeURIComponent(img.subfolder || '') + '&type=' + encodeURIComponent(img.type || 'output') });
      }
    } catch (e) {
      return json(res, 500, { error: { message: String(e && e.message || e) } });
    }
  }
  json(res, 200, { created: Math.floor(Date.now() / 1000), data });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, corsHeaders()); res.end(); return; }
  const u = new URL(req.url, 'http://localhost');
  if (req.method === 'GET' && (u.pathname === '/' || u.pathname === '/health')) {
    return json(res, 200, { ok: true, backend: 'comfyui-directml', comfy: COMFY, checkpoint: CKPT });
  }
  if (req.method === 'GET' && u.pathname === '/v1/models') {
    return json(res, 200, { object: 'list', data: [{ id: CKPT, object: 'model', owned_by: 'local' }] });
  }
  if (req.method === 'POST' && u.pathname === '/v1/images/generations') {
    return handleGenerate(req, res);
  }
  if (req.method === 'GET' && u.pathname === '/v1/loras') {
    return json(res, 200, { object: 'list', data: listLoras() });
  }
  if (req.method === 'GET' && u.pathname === '/v1/characters') {
    try {
      const cards = JSON.parse(fs.readFileSync(path.join('C:\\\\Users\\\\joshl\\\\remakes\\\\selira-ai\\\\site\\\\data\\\\character-cards.json'), 'utf8'));
      return json(res, 200, { object: 'list', data: cards.cards || [] });
    } catch (e) { return json(res, 500, { error: { message: String(e) } }); }
  }
  if (req.method === 'POST' && u.pathname === '/v1/characters') {
    let raw = '';
    for await (const c of req) raw += c;
    let body;
    try { body = JSON.parse(raw || '{}'); } catch { return json(res, 400, { error: { message: 'bad json' } }); }
    const name = String(body.name || '').trim();
    if (!name) return json(res, 400, { error: { message: 'name required' } });
    const cardsPath = path.join('C:\\\\Users\\\\joshl\\\\remakes\\\\selira-ai\\\\site\\\\data\\\\character-cards.json');
    let cards = { cards: [] };
    try { cards = JSON.parse(fs.readFileSync(cardsPath, 'utf8')); } catch (_) {}
    if (!cards.cards) cards.cards = [];
    const id = 'char_' + name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') + '_' + Date.now();
    const card = {
      id,
      name,
      type: 'character',
      lora: body.lora || null,
      triggerWords: (body.triggerWords || '').split(',').map(s => s.trim()).filter(Boolean),
      avatar: body.avatar || null,
      nsfw: body.nsfw !== false,
      persona: body.persona || ('You are ' + name + ', a friendly adult companion. Stay in character.'),
      createdAt: new Date().toISOString(),
    };
    cards.cards.push(card);
    fs.writeFileSync(cardsPath, JSON.stringify(cards, null, 2), 'utf8');
    return json(res, 200, { object: 'character', data: card });
  }
  if (req.method === 'GET' && u.pathname === '/v1/models') {
    return json(res, 200, { object: 'list', data: [{ id: CKPT, object: 'model', owned_by: 'local' }, ...listLoras().map(l => ({ id: l.name, object: 'lora', owned_by: 'local' }))] });
  }
  if (req.method === 'POST' && u.pathname === '/v1/chat') {
    let raw = '';
    for await (const c of req) raw += c;
    let body;
    try { body = JSON.parse(raw || '{}'); } catch { return json(res, 400, { error: { message: 'bad json' } }); }
    const messages = body.messages || [];
    let systemPrompt = body.system || 'You are a helpful adult companion.';
    if (body.character_id) {
      try {
        const cards = JSON.parse(fs.readFileSync(path.join('C:\\\\Users\\\\joshl\\\\remakes\\\\selira-ai\\\\site\\\\data\\\\character-cards.json'), 'utf8'));
        const ch = (cards.cards || []).find(c => c.id === body.character_id);
        if (ch && ch.persona) systemPrompt = ch.persona;
        if (ch && ch.triggerWords && ch.triggerWords.length) systemPrompt += ' Trigger words: ' + ch.triggerWords.join(', ') + '.';
      } catch (_) {}
    }
    const fullMessages = [{ role: 'system', content: systemPrompt }, ...messages];
    try {
      const r = await fetch('http://127.0.0.1:11434/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: body.model || 'robit/ornith-1.5-obliterated:9b', messages: fullMessages, stream: false, max_tokens: body.max_tokens || 1200, temperature: body.temperature || 0.8 }),
      });
      if (!r.ok) return json(res, 502, { error: { message: 'ollama error ' + r.status } });
      const j = await r.json();
      const msg = j.choices && j.choices[0] && j.choices[0].message;
      const text = (msg && (msg.content || msg.reasoning_content)) || '';
      return json(res, 200, { object: 'chat', data: { text, via: 'ollama' } });
    } catch (e) {
      return json(res, 502, { error: { message: String(e) } });
    }
  }
  json(res, 404, { error: { message: 'not found' } });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('image-shim listening on http://127.0.0.1:' + PORT + ' -> ' + COMFY + ' ckpt=' + CKPT);
});
server.on('error', (e) => { console.error('shim error:', e); process.exit(1); });
