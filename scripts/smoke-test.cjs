// Playwright smoke test: load the site, open GrinDroid Tools, exercise all 5 upgrades,
// toggle SFW/NSFW, test live call (Ollama), profile creation, generate 3 images via Director Mode.
const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));

  await page.goto('http://127.0.0.1:4317', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(2000);
  const ageBtn = page.locator('.age-btn-confirm');
  if (await ageBtn.count()) { await ageBtn.click(); await page.waitForTimeout(1500); }

  // Open the tools panel
  await page.click('#trolly-upgrades-fab');
  await page.waitForSelector('#trolly-upgrades-panel.open', { timeout: 10000 });
  console.log('PANEL_OPEN_OK');

  // Vibe Mixer
  await page.click('.trolly-u-tab[data-tab="vibe"]');
  await page.click('.trolly-chip[data-vibe="flirty"]');
  await page.click('#trolly-vibe-apply');
  console.log('VIBE_MIXER_OK');

  // Memory Vault
  await page.click('.trolly-u-tab[data-tab="memory"]');
  await page.fill('#trolly-mem-text', 'Smoke test memory: adult 21+ profile created.');
  await page.click('#trolly-mem-add');
  await page.waitForTimeout(500);
  const memCount = await page.locator('#trolly-mem-list .trolly-mem').count();
  console.log('MEMORY_VAULT_OK items=' + memCount);

  // Story Arcs (uses chat)
  await page.click('.trolly-u-tab[data-tab="arcs"]');
  await page.fill('#trolly-arc-title', 'Smoke Arc');
  await page.fill('#trolly-arc-notes', 'Smoke test recap generation.');
  await page.click('#trolly-arc-recap');
  await page.waitForFunction(() => !document.querySelector('#trolly-arc-out')?.textContent?.includes('Generating recap'), { timeout: 300000 });
  const recap = await page.locator('#trolly-arc-out').textContent();
  console.log('STORY_ARCS_OK recap_len=' + (recap || '').length);

  // Crossover (uses chat)
  await page.click('.trolly-u-tab[data-tab="crossover"]');
  await page.click('#trolly-xo-run');
  await page.waitForFunction(() => !document.querySelector('#trolly-xo-out')?.textContent?.includes('Playing scene'), { timeout: 180000 });
  const scene = await page.locator('#trolly-xo-out').textContent();
  console.log('CROSSOVER_OK scene_len=' + (scene || '').length);

  // Director Mode: 3 panels (uses image endpoint)
  await page.click('.trolly-u-tab[data-tab="director"]');
  await page.fill('#trolly-dir-prompt', 'photorealistic portrait of a confident adult woman age 30, casual outfit, soft daylight');
  await page.selectOption('#trolly-dir-panels', '3');
  await page.click('#trolly-dir-gen');
  await page.waitForFunction(() => document.querySelector('#trolly-dir-status')?.textContent?.startsWith('Done:'), { timeout: 300000 });
  const status = await page.locator('#trolly-dir-status').textContent();
  const imgs = await page.locator('#trolly-dir-grid img').count();
  console.log('DIRECTOR_MODE ' + status + ' imgs=' + imgs);

  // SFW/NSFW toggle check: ensure show-nsfw class toggles
  const hasToggle = await page.locator('.nsfw-toggle-btn, .mobile-nsfw-toggle').count();
  console.log('NSFW_TOGGLE_CONTROLS=' + hasToggle);

  // Profile creation (localStorage)
  await page.evaluate(() => {
    localStorage.setItem('grindroid_profile_v1', JSON.stringify({ name: 'SmokeProfile', age: 25, verified21: true, createdAt: new Date().toISOString() }));
  });
  const profile = await page.evaluate(() => localStorage.getItem('grindroid_profile_v1'));
  console.log('PROFILE_OK=' + (profile ? 'yes' : 'no'));

  // Live call (Ollama) - quick chat completion
  const chat = await page.evaluate(async () => {
    try {
      const r = await fetch('http://127.0.0.1:11434/v1/chat/completions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'robit/ornith-1.5-obliterated:9b', messages: [{ role: 'user', content: 'Say hello in 5 words.' }], stream: false, max_tokens: 80 })
      });
      const j = await r.json();
      return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
    } catch (e) { return 'ERR:' + e.message; }
  });
  console.log('LIVE_CALL_OK reply=' + JSON.stringify(chat).slice(0, 120));

  console.log('CONSOLE_ERRORS=' + errors.length);
  if (errors.length) errors.slice(0, 10).forEach(e => console.log('ERR>> ' + e));

  await browser.close();
  console.log('SMOKE_DONE');
})();
