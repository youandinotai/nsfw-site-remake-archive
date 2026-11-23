const { chromium } = require('C:/Users/joshl/.remake/node_modules/playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 400 } });
  const svg = fs.readFileSync('remake/brand/trolly-wide.svg', 'utf8');
  await p.setContent('<!doctype html><html><body style="margin:0">' + svg + '</body></html>');
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'remake/brand/trolly-wide.png', clip: { x: 0, y: 0, width: 1200, height: 400 } });
  await b.close();
  console.log('wide logo done');
})();
