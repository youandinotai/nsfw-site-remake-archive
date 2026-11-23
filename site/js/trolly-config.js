// GrinDroid.ai local integration config - edit endpoints to match your machine.
// Designed for local/private use: Ollama (local chat) and an OpenAI-compatible
// image endpoint (e.g. Uncensored Local Studio / SD backend). Optional remote routing supported.
(function () {
  const cfg = {
    brand: { name: 'GrinDroid.ai', accentPink: '#ff2e88', accentYellow: '#ffd166', accentRed: '#ff4d4d' },
    endpoints: {
      // Primary local chat (Ollama OpenAI-compatible). No external routing required.
      chatBaseUrl: 'http://127.0.0.1:11434/v1',
      chatModel: 'robit/ornith-1.5-obliterated:9b',
      chatApiKey: '',
      chatMaxTokens: 1200,
      // Optional remote OmniRoute endpoint/proxy (if you want routed/cloud models later)
      omnirouteBaseUrl: 'http://192.168.0.15:20128/v1',
      omnirouteProxyBaseUrl: 'http://127.0.0.1:4318/v1',
      // Fallback local chat (Ollama native API) - no auth needed
      ollamaBaseUrl: 'http://127.0.0.1:11434',
      ollamaModel: 'robit/ornith-1.5-obliterated:9b',
      // OpenAI-compatible image generations endpoint base (Uncensored Local Studio)
      imageBaseUrl: 'http://127.0.0.1:42043',
      imageModel: 'default',
    },
    ports: {
      site: 4317,
      omniroute: 20128,
      ollama: 11434,
      studioImage: 42043,
      pandaRouter: 48710,
    },
    features: {
      vibeMixer: true,
      memoryVault: true,
      storyArcs: true,
      directorMode: true,
      crossoverChats: true,
    },
    safety: {
      // Always-on locked negatives (judge-before-show floor) - merged from trolly-agent safety-gate
      lockedNegative: 'nsfw censored blurred, out of frame, cut off, cropped, deformed, mutated, disfigured, malformed limbs, extra fingers, extra hands, broken fingers, fused fingers, missing fingers, extra limbs, asymmetrical eyes, bad anatomy, bad hands, blurry, jpeg artifacts, low quality, watermark, text, logo, signature',
      // NSFW/SFW content mode: 'sfw' | 'nsfw' (adult, 21+ verified)
      contentMode: 'nsfw',
    }
  };

  try {
    const raw = localStorage.getItem('trolly_config_override');
    if (raw) {
      const o = JSON.parse(raw);
      if (o && o.endpoints) Object.assign(cfg.endpoints, o.endpoints);
      if (o && o.features) Object.assign(cfg.features, o.features);
      if (o && o.safety) Object.assign(cfg.safety, o.safety);
    }
  } catch (_) {}

  window.TROLLY_CONFIG = cfg;
})();