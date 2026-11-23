#!/usr/bin/env node
// Targeted follow-up sanitization: remove trackers/shims, fix external CDN refs.
import fs from 'node:fs';
import path from 'node:path';

const SITE = path.join(process.cwd(), 'site');
function walk(dir, out=[]) {
  for (const e of fs.readdirSync(dir,{withFileTypes:true})) {
    const p = path.join(dir,e.name);
    if (e.isDirectory()) { if (e.name==='.git') continue; walk(p,out); }
    else if (/\.(html|js|css)$/i.test(e.name)) out.push(p);
  }
  return out;
}
function rw(file, fn) {
  const s = fs.readFileSync(file,'utf8');
  const n = fn(s, file);
  if (n !== s) { fs.writeFileSync(file,n,'utf8'); return true; }
  return false;
}
let changed = 0;
for (const file of walk(SITE)) {
  const did = rw(file, (s, f) => {
    let o = s;
    const rel = f.split(path.sep).join('/');

    // Replace selira-cdn-shim blocks with a harmless no-op shim
    s = s.replace(/<script id="selira-cdn-shim">[\s\S]*?<\/script>\s*/gi,
      '<script id="trolly-cdn-shim">(function(){window.seliraCdn=function(u){return u};})();</script>\n  ');

    // Fix external cdn.trolly.local -> local mirrored assets
    s = s.replace(/https:\/\/cdn\.trolly\.local\//g, '/_ext/cdn.selira.ai/');

    // Remove inline GA bootstrap blocks (simple patterns)
    s = s.replace(/<!-- Google Analytics[\s\S]*?gtag\('config',\s*'G-XZXX201WKD'\);\s*\}\s*(?:if\s*\(document\.readyState[\s\S]*?\}\)\(\);\s*)?/gi, '');
    s = s.replace(/\bfunction gtag\(\)\{dataLayer\.push\(arguments\);\}\s*gtag\('js', new Date\(\)\);\s*gtag\('config', 'G-XZXX201WKD'\);\s*/g, '');
    s = s.replace(/script\.src\s*=\s*'https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=G-XZXX201WKD';?/g, '');
    s = s.replace(/window\.dataLayer\s*=\s*window\.dataLayer\s*\|\|\s*\[\];\s*/g, '');

    // Remove Facebook pixel blocks
    s = s.replace(/<noscript>\s*<img[^>]*facebook\.com\/tr[^>]*>\s*<\/noscript>\s*/gi, '');
    s = s.replace(/!\s*function\s*\(\s*f\s*,\s*b\s*,\s*e\s*,\s*v\s*,\s*n\s*,\s*t\s*,\s*s\s*\)\s*\{[\s\S]*?connect\.facebook\.net\/en_US\/fbevents\.js'[\s\S]*?\}\s*\(\s*window\s*,\s*document\s*,\s*'script'\s*,\s*'https:\/\/connect\.facebook\.net\/en_US\/fbevents\.js'\s*\)\s*;\s*fbq\('init',\s*'1155600863117016'\)\s*;\s*fbq\('track',\s*'PageView'\)\s*;\s*/gi, '');
    s = s.replace(/fbq\([^)]*\);\s*/g, (m) => m.includes('1155600863117016') || m.includes('PageView') ? '' : m);

    // Remove FirstPromoter inline init remnants
    s = s.replace(/window\.fpr\s*=\s*window\.fpr[\s\S]*?fpr\("init"[\s\S]*?\);\s*/g, '');
    s = s.replace(/window\.\$FPROM\s*=[\s\S]*?\}\)\(\);/g, '');

    // Generic: strip remaining direct references to tracker hosts in src/href
    s = s.replace(/\s*src="https:\/\/www\.googletagmanager\.com[^"]*"/gi, '');
    s = s.replace(/\s*href="https:\/\/www\.googletagmanager\.com[^"]*"/gi, '');
    s = s.replace(/\s*src="https:\/\/connect\.facebook\.net[^"]*"/gi, '');
    s = s.replace(/\s*href="https:\/\/connect\.facebook\.net[^"]*"/gi, '');
    s = s.replace(/https:\/\/www\.facebook\.com\/tr\?[^"'\s<>)]*/g, '');

    // chatgpt.com as external preconnect/href target in head/nav? neutralize to #
    s = s.replace(/href="https:\/\/chatgpt\.com\/?"/g, 'href="#"');

    // Avoid "Selira" in remaining visible proof text if any got missed
    s = s.replace(/Remake of selira\.ai/gi, 'Remake of Trolly.ai');

    // Leftover "Trolly x Trolly" style oddities
    s = s.replace(/Trolly\.ai by Trolly\.ai/g, 'Trolly.ai');
    s = s.replace(/Trolly x Trolly\.ai/g, 'Trolly.ai');
    s = s.replace(/Trolly x Trolly/g, 'Trolly.ai');

    return s;
  });
  if (did) changed++;
}
console.log('pass2 changed files:', changed);

// _remake proof pages: user-facing text cleanup (light touch)
for (const rel of ['_remake/index.html','_remake/swap/index.html']) {
  const p = path.join(SITE, rel);
  if (!fs.existsSync(p)) continue;
  let s = fs.readFileSync(p,'utf8');
  let o = s;
  s = s.replace(/selira\.ai/gi, 'trolly.ai (remake)');
  s = s.replace(/Selira\.ai/g, 'Trolly.ai');
  s = s.replace(/href="https:\/\/trolly\.ai \(remake\)\//g, 'href="/');
  s = s.replace(/https:\/\/trolly\.ai \(remake\)/g, '/');
  if (s !== o) { fs.writeFileSync(p,s,'utf8'); console.log('cleaned', rel); }
}

// runtime.js: keep local origin, leave recorded net map alone except origin already fixed
const rt = path.join(SITE,'_remake','runtime.js');
if (fs.existsSync(rt)) {
  let s = fs.readFileSync(rt,'utf8'), o=s;
  s = s.replace(/"origin":"[^"]*"/, '"origin":"http://127.0.0.1:4317"');
  if (s!==o) { fs.writeFileSync(rt,s,'utf8'); console.log('runtime origin normalized'); }
}
