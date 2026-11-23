// Rasterize all generated SVGs to PNG via Playwright
import fs from 'node:fs';
import { chromium } from 'file:///C:/Users/joshl/.remake/node_modules/playwright/index.mjs';

const root = 'C:/Users/joshl/remakes/selira-ai/remake/brand/gen';
const jobs = JSON.parse(fs.readFileSync(`${root}/jobs.json`, 'utf8'))
  .map(j => {
    const svg = fs.readFileSync(j.file.replace(/\.png$/, '.svg'), 'utf8');
    const w = parseInt(svg.match(/width="(\d+)"/)?.[1] ?? '720', 10);
    const h = parseInt(svg.match(/height="(\d+)"/)?.[1] ?? '960', 10);
    return { ...j, w, h };
  });
const browser = await chromium.launch();
const page = await browser.newPage();
let done = 0, fail = 0;
for (const j of jobs) {
  try {
    const svg = fs.readFileSync(j.file.replace(/\.png$/, '.svg'), 'utf8');
    const html = `<!doctype html><html><body style="margin:0">${svg.replace('<svg ', '<svg style="display:block" ')}</body></html>`;
    await page.setViewportSize({ width: j.w, height: j.h });
    await page.setContent(html);
    await page.screenshot({ path: j.file, clip: { x: 0, y: 0, width: j.w, height: j.h } });
    done++;
    if (done % 40 === 0) console.log(`${done}/${jobs.length}`);
  } catch (e) { fail++; console.error('FAIL', j.id, e.message); }
}
await browser.close();
console.log(`rasterized ${done}/${jobs.length}, failed ${fail}`);
