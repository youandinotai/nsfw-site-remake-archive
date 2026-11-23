const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({headless:true});const p=await b.newPage();
p.on('console',m=>console.log('CONSOLE',m.type(),m.text()));
await p.goto('http://127.0.0.1:4317',{waitUntil:'domcontentloaded'});await p.waitForTimeout(2000);
const btn=p.locator('.age-btn-confirm');if(await btn.count()) await btn.click();await p.waitForTimeout(1500);
await p.click('#trolly-upgrades-fab');await p.waitForSelector('#trolly-upgrades-panel.open',{timeout:10000});
const tab = p.locator('.trolly-u-tab').filter({hasText:'Story Arcs'});
await tab.click();
await p.fill('#trolly-arc-title','Smoke Arc');
await p.fill('#trolly-arc-notes','Smoke test recap generation.');
await p.click('#trolly-arc-recap');
for(let i=0;i<40;i++){await p.waitForTimeout(3000);const t=await p.locator('#trolly-arc-out').textContent();console.log('poll',i,(t||'').slice(0,80));if(t && !t.includes('Generating recap')) break;}
await b.close();})();
