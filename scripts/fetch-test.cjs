const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({headless:true});const p=await b.newPage();
p.on('console',m=>console.log('CONSOLE',m.type(),m.text()));
await p.goto('http://127.0.0.1:4317',{waitUntil:'domcontentloaded'});await p.waitForTimeout(2000);
const btn=p.locator('.age-btn-confirm');if(await btn.count()) await btn.click();await p.waitForTimeout(1500);
const res = await p.evaluate(async () => {
  try {
    const r = await fetch('http://127.0.0.1:11434/v1/chat/completions', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'robit/ornith-1.5-obliterated:9b',messages:[{role:'user',content:'Say hi'}],stream:false,max_tokens:60})});
    const t = await r.text();
    return {status:r.status, body:t.slice(0,300)};
  } catch(e){ return {error:e.message}; }
});
console.log('FETCH_RESULT:', JSON.stringify(res));
await b.close();})();
