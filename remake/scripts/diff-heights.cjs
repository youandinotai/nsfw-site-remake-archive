// Load original (live) and remake, phone viewport; diff top-level section heights.
const { chromium } = require('C:/Users/joshl/.remake/node_modules/playwright');
(async () => {
  const b = await chromium.launch();
  async function measure(url, port) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    await p.goto(url, { waitUntil: 'load', timeout: 90000 });
    await p.waitForTimeout(6000);
    // scroll through to trigger lazy loads like the score does
    await p.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 800) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); }
      window.scrollTo(0, 0);
    });
    await p.waitForTimeout(4000);
    const data = await p.evaluate(() => {
      const h = document.documentElement.scrollHeight;
      const kids = [...document.querySelectorAll('.app-container > *, main > *, .content-area > *')]
        .map(e => ({ c: (e.className || e.tagName).toString().slice(0, 34), h: Math.round(e.getBoundingClientRect().height) }));
      return { h, kids };
    });
    await p.close();
    return data;
  }
  const orig = await measure('https://selira.ai/', 0);
  const mine = await measure('http://127.0.0.1:4317/', 4317);
  console.log('original height:', orig.h, ' mine:', mine.h, ' delta:', mine.h - orig.h);
  console.log('\n-- original sections --');
  orig.kids.forEach(k => console.log(' ', k.c, k.h));
  console.log('\n-- mine sections --');
  mine.kids.forEach(k => console.log(' ', k.c, k.h));
  await b.close();
})();
