// Per-paragraph height diff inside .seo-content between original and remake.
const { chromium } = require('C:/Users/joshl/.remake/node_modules/playwright');
(async () => {
  const b = await chromium.launch();
  async function paras(url) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    await p.goto(url, { waitUntil: 'load', timeout: 90000 });
    await p.waitForTimeout(5000);
    const data = await p.evaluate(() => {
      const root = document.querySelector('.seo-content');
      if (!root) return null;
      return [...root.querySelectorAll('h2,h3,h4,p,li,td,th,tr')].slice(0, 400)
        .map(e => ({ t: e.tagName, h: Math.round(e.getBoundingClientRect().height), txt: e.textContent.trim().slice(0, 60) }));
    });
    await p.close();
    return data;
  }
  const o = await paras('https://selira.ai/');
  const m = await paras('http://127.0.0.1:4317/');
  console.log('original paras:', o.length, 'mine:', m.length);
  let i = 0, extra = 0;
  const n = Math.min(o.length, m.length);
  while (i < n && o[i].txt !== m[i].txt && i < 5) { console.log('align skip', i, JSON.stringify(o[i].txt), JSON.stringify(m[i].txt)); i++; }
  for (; i < n; i++) {
    const d = m[i].h - o[i].h;
    if (Math.abs(d) > 4) { extra += d; console.log(`+${d}px  orig ${o[i].h}  mine ${m[i].h}  | ${m[i].txt}`); }
  }
  console.log('total extra:', extra);
  await b.close();
})();
