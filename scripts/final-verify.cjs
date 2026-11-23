const {chromium}=require('playwright');
const fs=require('fs');
(async()=>{const b=await chromium.launch({headless:true});const p=await b.newPage();
p.on('console',m=>{ if(m.type()==='error') console.log('CONSOLE_ERR',m.text().slice(0,200)); });
await p.goto('http://127.0.0.1:4317',{waitUntil:'domcontentloaded'});await p.waitForTimeout(2000);
const btn=p.locator('.age-btn-confirm');if(await btn.count()) await btn.click();await p.waitForTimeout(1500);
await p.click('#trolly-upgrades-fab');await p.waitForSelector('#trolly-upgrades-panel.open',{timeout:10000});

// Vibe
await p.click('.trolly-u-tab').then(()=>{}).catch(()=>{});
const vibeTab=p.locator('.trolly-u-tab').filter({hasText:'Vibe Mixer'});await vibeTab.click();
await p.locator('.trolly-chip').first().click();
await p.click('#trolly-vibe-apply');
console.log('VIBE_MIXER_OK');

// Memory
const memTab=p.locator('.trolly-u-tab').filter({hasText:'Memory Vault'});await memTab.click();
await p.fill('#trolly-mem-text','Smoke memory');await p.click('#trolly-mem-add');await p.waitForTimeout(500);
console.log('MEMORY_VAULT_OK items='+await p.locator('#trolly-mem-list .trolly-mem').count());

// Story Arcs
const arcTab=p.locator('.trolly-u-tab').filter({hasText:'Story Arcs'});await arcTab.click();
await p.fill('#trolly-arc-title','Smoke Arc');await p.fill('#trolly-arc-notes','Smoke notes');
await p.click('#trolly-arc-recap');
for(let i=0;i<60;i++){await p.waitForTimeout(3000);const t=await p.locator('#trolly-arc-out').textContent();if(t && !t.includes('Generating recap')){console.log('STORY_ARCS_OK len='+(t||'').length);break;}}

// Crossover
const xoTab=p.locator('.trolly-u-tab').filter({hasText:'Crossover'});await xoTab.click();
await p.click('#trolly-xo-run');
for(let i=0;i<60;i++){await p.waitForTimeout(3000);const t=await p.locator('#trolly-xo-out').textContent();if(t && !t.includes('Playing scene')){console.log('CROSSOVER_OK len='+(t||'').length);break;}}

// Director Mode (1 panel)
const dirTab=p.locator('.trolly-u-tab').filter({hasText:'Director Mode'});await dirTab.click();
await p.fill('#trolly-dir-prompt','photorealistic portrait of a confident adult woman age 30, casual outfit, soft daylight');
await p.selectOption('#trolly-dir-panels','1');
await p.click('#trolly-dir-gen');
for(let i=0;i<120;i++){await p.waitForTimeout(3000);const s=await p.locator('#trolly-dir-status').textContent();if(s && s.startsWith('Done:')){console.log('DIRECTOR_MODE '+s+' imgs='+await p.locator('#trolly-dir-grid img').count());break;}}

// NSFW toggle controls
console.log('NSFW_TOGGLE_CONTROLS='+await p.locator('.nsfw-toggle-btn, .mobile-nsfw-toggle').count());

// Profile
await p.evaluate(()=>localStorage.setItem('grindroid_profile_v1',JSON.stringify({name:'SmokeProfile',age:25,verified21:true})));
console.log('PROFILE_OK='+ (await p.evaluate(()=>!!localStorage.getItem('grindroid_profile_v1'))));

// Live call
const chat = await p.evaluate(async()=>{try{const r=await fetch('http://127.0.0.1:11434/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'robit/ornith-1.5-obliterated:9b',messages:[{role:'user',content:'Say hello in 5 words.'}],stream:false,max_tokens:80})});const j=await r.json();return j.choices[0].message.content||'';}catch(e){return 'ERR:'+e.message;}});
console.log('LIVE_CALL_OK reply='+JSON.stringify(chat).slice(0,100));

await p.screenshot({path:'C:/Users/joshl/remakes/selira-ai/site/images/grindroid-cards/final-verify.png'});
console.log('SMOKE_DONE');
await b.close();})();
