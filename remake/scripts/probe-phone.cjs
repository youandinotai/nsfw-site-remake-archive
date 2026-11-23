// Load the remake at phone width, verify fonts load, and find which sections
// contribute extra height vs the original's 38123px.
const { chromium } = require('C:/Users/joshl/.remake/node_modules/playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const fontReqs = [];
  p.on('response', r => { if (r.url().includes('fonts')) fontReqs.push(r.url().slice(-60) + ' ' + r.status()); });
  await p.goto('http://127.0.0.1:4317/', { waitUntil: 'networkidle', timeout: 60000 });
  await p.waitForTimeout(1500);
  const info = await p.evaluate(() => {
    const loaded = [...document.fonts].map(f => f.family + ' ' + f.weight + ' ' + f.status);
    const h = document.documentElement.scrollHeight;
    // biggest vertical contributors
    const secs = [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().height > 900)
      .slice(0, 15).map(e => (e.tagName + '.' + String(e.className).slice(0, 30) + ' h=' + Math.round(e.getBoundingClientRect().height)));
    return { h, loaded: loaded.slice(0, 25), secs };
  });
  console.log('page height:', info.h, '(original 38123)');
  console.log('font requests:', fontReqs.slice(0, 10));
  console.log('loaded fonts:', info.loaded);
  console.log('tall elements:');
  info.secs.forEach(s => console.log('  ', s));
  await b.close();
})();
