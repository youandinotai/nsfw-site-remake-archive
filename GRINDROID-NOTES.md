# GrinDroid.ai local build notes

## Identity and safety
- Brand: **GrinDroid.ai** (GrinDroid). No Selira/Trolly branding in user-facing primary surfaces targeted in this pass.
- **21+ age gate** retained (`site/js/age-verification-gate.js`, localStorage key `trolly_age_verified_21_v1` for compatibility).
- Adult content policy for this build: **21+ only, no minors, no blood/gore, no illegal content**. Use pre-screened assets only.

## Assets added (safe placeholders)
- `site/images/grindroid-cards/`: 4 SFW + 4 NSFW + 2 blank SVG placeholders, each marked **21+** watermark and labeled as safe placeholders (no unverified generated photos used).
- `site/data/grindroid-display-cards.json`: manifest for the display card mix.

## Local-first runtime (no remote OmniRoute required)
- Chat: local Ollama OpenAI-compatible endpoint `http://127.0.0.1:11434/v1`, model `robit/ornith-1.5-obliterated:9b` (configurable in `site/js/trolly-config.js`; localStorage override key remains `trolly_config_override` for compatibility).
- Image: local OpenAI-compatible endpoint `http://127.0.0.1:42043` (CPU-only on this machine; generation can be slow).
- Optional: `scripts/local-omniroute-proxy.mjs` exists if routed/proxied model access is desired later.

## Live call
- `site/livecam/index.html` updated to a functional local browser live call/camera-mic preview using `getUserMedia` (start/end/mute/camera toggle), local-only, no external redirect.

## Source material handling
- Attached Kindroid HTML/export and downloaded generated media were **not** copied into the site as display content because visual safety screening could not be fully verified in this environment. All wording/content not relevant to this build should remain excluded; only safe, 21+ compliant, pre-screened assets should be used for cards/avatars/displays.
- Avatar/video templates from external sources were not imported as-is for the same screening reason; placeholders/manifests are provided for safe replacement.

## Admin (local, localhost-gated)
- **Cards editor UI:** `site/admin/cards.html` - numbered card view by group (SFW/NSFW/Blank), edit fields, preview pane, raw JSON per group, export. Works in preview/export mode when opened statically; save enabled when served via local admin API.
- **Local admin server:** `scripts/admin-cards-server.mjs` (binds `127.0.0.1` by default, allowlisted IPs via `ADMIN_ALLOW_IPS`). Serves admin UI and `GET/POST /__admin/cards` to read/write `site/data/grindroid-display-cards.json`.
  - Run: `node scripts/admin-cards-server.mjs` (default `http://127.0.0.1:4320/admin/cards`)
  - Env: `ADMIN_HOST`, `ADMIN_PORT`, `ADMIN_ALLOW_IPS`

## Integration ideas (optional)
- **Gotify (self-hosted notifications):** useful for local event alerts (image/render completion, admin actions, service health). Can be paired with bridges/bots for Discord/Telegram/WhatsApp delivery where needed.
- **Civitai/LoRAs:** useful if your image backend supports LoRA loading (ComfyUI/A1111/etc.); current local endpoint is `http://127.0.0.1:42043` (`sd-cpp-local`) - LoRA support depends on that backend’s capabilities/config.
- **Soul of Waifu / other NSFW-capable local tools:** can complement chat/voice/character experiences, but keep all usage 21+ only and compliant with safety rules (no minors, no blood/gore, no illegal content).

## Known follow-ups
- Integrate approved, pre-screened SFW/NSFW (21+, non-illegal) display and avatar assets into card rendering/data where desired.
- Verify full UI flows (chat/story/crossover/vibe/memory/director/live call permissions) in-browser on target device.
- Generate and capture 3+ compliant NSFW test images when image backend performance/resources allow.
- Run remake score/report flow and commit final changes on `trolly/local-upgrades` when ready.
- Do not modify `D:\Trolly\app` until Hermes coordination; merge/integrate tab with Panda routing and `safety-gate` judge-before-show as a separate coordinated step.
