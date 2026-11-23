#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

const root = process.cwd();
function rw(rel, fn) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) return false;
  const s = fs.readFileSync(p, 'utf8');
  const n = fn(s);
  if (n !== s) { fs.writeFileSync(p, n, 'utf8'); console.log('updated', rel); return true; }
  console.log('ok', rel); return false;
}

rw('site/index.html', s => {
  s = s.replace(/creator: char\.Created_by \|\| 'Selira',/g, "creator: char.Created_by || 'Trolly.ai',");
  s = s.replace(/character_url: char\.Character_URL \|\| `\/\/chat\?char=/g, 'character_url: char.Character_URL || `/chat?char=');
  // remove any remaining fbq/gtag leftover calls in our modified blocks (safe targeted)
  s = s.replace(/\n\s*fbq\('trackCustom', 'LanguageChanged', \{[\s\S]*?\}\);\s*/g, '\n');
  s = s.replace(/\n\s*gtag\('event', 'language_change', \{[\s\S]*?\}\);\s*/g, '\n');
  return s;
});

rw('site/chat/index.html', s => {
  // remove FB pixel loader remnants
  s = s.replace(/\n?\s*'https:\/\/connect\.facebook\.net\/en_US\/fbevents\.js'\);?\s*/g, '\n');
  s = s.replace(/\n\s*\(function\(f,b,e,v,n,t,s\)\{[\s\S]*?fbq\('track','PageView'\);\s*/g, '\n');
  s = s.replace(/\n\s*fbq\([^;\n]*\);\s*/g, '\n');
  s = s.replace(/\n\s*<noscript>\s*<img[^>]*facebook\.com\/tr[^>]*>\s*<\/noscript>\s*/gi, '\n');
  // remove FirstPromoter blocks/comments if any remain
  s = s.replace(/\s*<!-- FirstPromoter Tracking Script -->[\s\S]*?<!-- End FirstPromoter Tracking Script -->\s*/g, '\n');
  s = s.replace(/^.*Affiliate link: FirstPromoter.*$/gm, '');
  s = s.replace(/^.*facebook-pixel-events\.js.*$/gm, '');
  s = s.replace(/set further down in this file\)\. \s*/g, '');
  return s;
});

// safety: strip any external http(s) href/src that are not fonts/images CDNs we explicitly allow? keep google fonts/gstatic, w3.org, unsplash? unsplash is external hotlink but not a redirect-on-click; easier to leave non-navigational. navigational links (a href http...) should not exist except maybe none.
function auditNav() {
  const files = ['site/index.html','site/chat/index.html'];
  for (const rel of files) {
    const p = path.join(root, rel); if(!fs.existsSync(p)) continue;
    const s = fs.readFileSync(p,'utf8');
    const hrefs = [...s.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi)].map(m=>m[1]);
    const external = hrefs.filter(h => /^https?:\/\//i.test(h));
    console.log(rel, 'external <a href>:', external.length);
    external.slice(0,10).forEach(h=>console.log(' ',h));
  }
}
auditNav();
