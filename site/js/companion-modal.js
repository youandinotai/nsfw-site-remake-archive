// Open a companion in a modal instead of navigating to the chat.
//
// Today a card is an <a href="/chat?char=..."> and clicking one downloads
// 1,256,183 bytes of HTML that Cloudflare will not cache (cf-cache-status:
// DYNAMIC, max-age=0, must-revalidate). That page carries the chat, the image
// generator, the outfit and pose pickers and the settings panel, and the visitor
// pays for all of it before deciding whether they even want to talk to her. The
// modal makes that cost conditional: nobody downloads the chat until they ask
// for the chat.
//
// PROGRESSIVE ENHANCEMENT, deliberately. The card stays a real link. This
// intercepts the click and calls preventDefault only once it is sure it can
// render something; if the script fails to load, if the card has no slug, or if
// the visitor middle-clicks or holds a modifier, the old navigation happens
// exactly as before. A redesign of the busiest surface on the site should not be
// able to strand anyone on a dead card.
//
// FIRST PAINT COMES FROM THE CARD, not from the network. Name, age, description,
// stats, flag and the poster frame are already in the DOM that was just clicked,
// so the modal opens filled in. The fetch only adds what the card does not carry:
// the rest of the carousel, the tags and the similar companions. That way a slow
// or failed request costs detail, never the modal.
//
// A NEW FILE rather than an addition to an existing one. An edit inside a script
// already referenced across ~2361 HTML files reaches nobody until every one of
// those ?v= query strings is bumped; a new file has no cached version to beat.
// Same reasoning as curo-migration-popup.js.

(function () {
  'use strict';

  var API = '/.netlify/functions/selira-characters';
  var MAX_SLIDES = 12;
  var cache = {};
  var inflight = {};

  // One fetch per companion, shared by the modal and by the warm-ups below. The modal used
  // to open on the card's own poster + clip (2 slides) and only fill in the gallery after
  // this request came back, so on a slow connection people saw a 2-slide carousel.
  function fetchChar(slug) {
    if (cache[slug]) return Promise.resolve(cache[slug]);
    if (inflight[slug]) return inflight[slug];
    var p = fetch(API + '?slug=' + encodeURIComponent(slug))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j) return null;
        var c = Array.isArray(j) ? j[0] : (j.characters || j.data || [j])[0];
        if (c) cache[slug] = c;
        return c || null;
      })
      .catch(function () { return null; })
      .then(function (c) { delete inflight[slug]; return c; });
    inflight[slug] = p;
    return p;
  }

  // The companion profile page. IT DOES NOT EXIST YET — this is the one link in
  // the modal that currently leads nowhere, added because the modal is a summary
  // and a summary needs somewhere to go for the rest. Same ?char= shape as
  // /chat and the pending /generate, so all three read alike.
  var PROFILE_PATH = '/companion?char=';

  // Same weight and stroke as chat.html's own button icons, sized to sit beside
  // 14px text without being the loudest thing in it.
  // The sidebar's own icons, copied path for path from chat.html so a visitor
  // meets the same two marks here that label Chat and Generate everywhere else.
  var ICON_CHAT = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
    + 'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
    + '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';
  var ICON_SPARK = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
    + 'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
    + '<circle cx="12" cy="12" r="10"></circle>'
    + '<polygon points="10 8 16 12 10 16 10 8"></polygon></svg>';
  // The sidebar's own "My Companions" mark.
  var ICON_PROFILE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
    + 'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
    + '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>'
    + '<circle cx="12" cy="7" r="4"></circle></svg>';

  var ICON_PADLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" '
    + 'stroke-linecap="round"><rect x="4" y="10.5" width="16" height="10" rx="2.5"></rect>'
    + '<path d="M7.5 10.5V7a4.5 4.5 0 0 1 9 0v3.5"></path></svg>';

  // TWO CARDS, because the two audiences are asked for different things.
  //
  // Someone without an account is asked to make one, and a plan comparison is
  // not the question in front of them — so they get a padlock, a line, and a
  // button. Someone who is signed in and on the free plan is choosing between
  // plans, which is what the fuller card is for; it is chat.html's, so the wall
  // reads the same in both places.
  function lockCard(signedIn) {
    if (!signedIn) {
      return '<div class="lock-card lock-card-slim">'
        + '<div class="lock-ico">' + ICON_PADLOCK + '</div>'
        + '<div class="lock-title">Unlock Content</div>'
        + '<div class="lock-desc">Create a free account to see everything</div>'
        + '<button class="lock-cta" type="button">Sign up free</button>'
        + '</div>';
    }
    return '<div class="lock-card">'
      + '<div class="lock-ico">' + ICON_PADLOCK + '</div>'
      + '<div class="lock-title">Unlock Video Content</div>'
      + '<div class="lock-desc">Full access to all companion videos, image gen &amp; video gen</div>'
      + '<button class="lock-cta" type="button">View Memberships</button>'
      + '</div>';
  }

  // index.html has its own capture listener that turns a tap on a card's NAME
  // into a description modal on mobile, because the description is hidden there.
  // This modal shows the description on every viewport, so that one is now both
  // redundant and a rival: two capture listeners, both calling preventDefault,
  // and whichever registers first decides what a tap does. It stands down when
  // it sees this flag. Set at parse time, before either listener can fire.
  window.__companionModalActive = true;

  // ── styles ────────────────────────────────────────────────────────────────
  // Injected rather than shipped as a stylesheet: one file to cache-bust, one
  // request saved, and the tokens below are the ones index.html already defines
  // so the modal inherits the theme instead of restating it.
  var CSS = [
    '.cm-overlay{position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.78);',
    'backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;',
    'align-items:center;justify-content:center;padding:24px;opacity:0;transition:opacity .18s ease}',
    '.cm-overlay.cm-in{opacity:1}',
    // DESKTOP IS SIDE BY SIDE, phone is stacked.
    //
    // Stacked at 560px wide, a 4/5 portrait is 700px of image before a single
    // word of her name, so on a laptop the name, the description and both
    // buttons were pushed off the bottom of the screen entirely — the modal
    // opened looking like a photo viewer. Two columns fix it at the root
    // rather than by shrinking the picture: the image takes a fixed column,
    // the text takes the rest, and both are in view the moment it opens.
    '.cm-panel{background:var(--bg-secondary,#1a1a1a);border:1px solid var(--border,#333);',
    'border-radius:var(--radius-lg,16px);width:100%;max-width:880px;max-height:calc(100vh - 48px);',
    // A floor as well as a ceiling: the image column is as tall as the panel, so
    // a companion with two lines of description would otherwise crop her to a
    // letterbox strip.
    'height:min(660px,calc(100vh - 48px));',
    'overflow:hidden;overscroll-behavior:contain;position:relative;',
    'display:grid;grid-template-columns:minmax(0,380px) minmax(0,1fr);',
    'transform:translateY(10px) scale(.99);transition:transform .18s ease}',
    '.cm-overlay.cm-in .cm-panel{transform:none}',
    '.cm-close{position:absolute;top:12px;right:12px;z-index:3;width:36px;height:36px;border:0;',
    'border-radius:50%;background:rgba(0,0,0,.55);color:#fff;font-size:20px;line-height:1;cursor:pointer}',
    '.cm-close:hover{background:rgba(0,0,0,.8)}',
    '.cm-stage{position:relative;background:#000;overflow:hidden;align-self:stretch}',
    '.cm-stage img,.cm-stage video{display:block;width:100%;height:100%;object-fit:cover}',
    // Always visible, not hover-only. Hover-to-reveal hides the fact that there
    // is more than one image at all — and on a touch screen there is no hover to
    // reveal them with, so half the audience never saw them.
    '.cm-nav{position:absolute;top:50%;transform:translateY(-50%);width:38px;height:38px;border:0;z-index:2;',
    'border-radius:50%;background:rgba(0,0,0,.5);color:#fff;font-size:20px;cursor:pointer;display:block;',
    'transition:background .15s ease}',
    '.cm-nav:hover{background:rgba(0,0,0,.8)}',
    '.cm-nav.cm-prev{left:10px}.cm-nav.cm-next{right:10px}',
    // Every dot the same. Marking the locked ones told the visitor which slides
    // to skip before they had seen a single one — the padlock already appears on
    // the slide itself, which is where it means something.
    // Clear of the See more button below, which stands ~34px tall inside a 16px
    // gutter. At 52px the dots sat inside its fade and read as part of it.
    '.cm-dots{position:absolute;left:0;right:0;bottom:78px;display:flex;gap:7px;justify-content:center;z-index:3}',
    '.cm-dot{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.35)}',
    '.cm-dot.cm-on{background:#fff;width:18px;border-radius:3px}',

    // "See more" lives at the foot of the picture, not in the button grid on the
    // right. It belongs to the images — it is where you go when these are not
    // enough — and putting it beside Chat and Generate made a third action out
    // of what is really a "keep looking".
    //
    // Quieter than a .cm-btn on purpose: it is a "keep looking", not an
    // action, so it should not compete with Chat and Generate. A small pill,
    // translucent, no chevron, on a lighter fade than before.
    '.cm-more-wrap{position:absolute;left:0;right:0;bottom:0;z-index:3;display:flex;',
    'justify-content:center;padding:22px 12px 12px;pointer-events:none;',
    'background:linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.45))}',
    '.cm-more{pointer-events:auto;display:inline-flex;align-items:center;padding:6px 13px;',
    'border-radius:999px;text-decoration:none;cursor:pointer;white-space:nowrap;',
    "font-family:'Inter',sans-serif;font-size:12px;font-weight:400;color:rgba(255,255,255,.82);",
    'background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.22);',
    '-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);transition:all .2s ease}',
    '.cm-more:hover{color:#fff;border-color:rgba(255,255,255,.5);background:rgba(0,0,0,.5)}',

    // ── the video gate ──────────────────────────────────────────────────────
    // 10px, not 26. At 26 the frame was an abstract smear: you could not tell
    // who was behind it or that anything was moving, so the wall read as a
    // loading failure rather than as something withheld. At 10 the shape, the
    // colour and the motion all come through and none of the detail does.
    '.cm-locked-media{filter:blur(10px) saturate(1.05);transform:scale(1.06)}',
    '.cm-gate{position:absolute;inset:0;z-index:2;display:none;align-items:center;justify-content:center;',
    'padding:20px;cursor:pointer;background:linear-gradient(180deg,rgba(10,10,14,.15),rgba(10,10,14,.45))}',
    '.cm-stage-locked .cm-gate{display:flex}',
    // The image-gen modal's vocabulary: Playfair for the title, Inter at 12-13px
    // for everything else, 8px corners, the same #2a2a2a surface and #333 hairline.
    '.cm-gate .lock-card{display:flex;flex-direction:column;align-items:center;text-align:center;',
    'background:rgba(26,26,26,.82);border:1px solid var(--border,#333);border-radius:12px;',
    'padding:20px 22px;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);max-width:250px}',
    '.cm-gate .lock-ico{width:34px;height:34px;color:var(--accent,#ce93d8)}',
    '.cm-gate .lock-ico svg{width:100%;height:100%}',
    ".cm-gate .lock-title{font-family:'Playfair Display',serif;color:#fff;font-size:17px;font-weight:600;margin-top:8px}",
    '.cm-gate .lock-desc{color:var(--text-secondary,#b3b3b3);font-size:12.5px;margin-top:5px;line-height:1.45}',
    '.cm-gate .lock-cta{background:var(--accent-secondary,#ec4899);',
    "color:#fff;border:none;border-radius:8px;padding:9px 18px;font-size:13px;font-weight:600;cursor:pointer;",
    "margin-top:14px;font-family:'Inter',sans-serif;transition:opacity .2s}",
    '.cm-gate .lock-cta:hover{opacity:.9}',
    // The text column scrolls, the picture does not — so the image stays put
    // while the visitor reads down to the similar companions.
    '.cm-body{padding:20px 22px 24px;overflow-y:auto;overscroll-behavior:contain;min-height:0}',
    // Playfair for the name, Inter for the rest — the image-gen modal's header
    // does exactly this, and it is what the rest of the site does too.
    ".cm-name{margin:0;font-family:'Playfair Display',serif;font-size:24px;font-weight:600;",
    'color:var(--text-primary,#fff)}',
    '.cm-meta{margin:7px 0 10px;color:var(--text-secondary,#b3b3b3);font-size:13px;display:flex;',
    'gap:12px;flex-wrap:wrap;align-items:center}',
    '.cm-desc{margin:0 0 12px;color:var(--text-secondary,#b3b3b3);font-size:13.5px;line-height:1.55}',
    '.cm-tags{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px}',
    // The igm chip: pill, 13px, 600, a hairline that goes accent on hover.
    '.cm-tag{font-size:12.5px;font-weight:500;color:var(--text-secondary,#b3b3b3);',
    'background:rgba(255,255,255,.04);border:1.5px solid transparent;border-radius:999px;padding:4px 12px}',
    // The image-gen modal's Image/Video toggle, scaled up to an action button:
    // the same #2a2a2a fill, 1.5px #333 hairline, Inter, and the filled variant
    // that pair uses for "active". Generate is the filled one and it is pink;
    // Chat is its inverse, the dark surface — which is what the Video button
    // beside Image looks like.
    // 14px at weight 400 with 10px/16px padding and an 8px radius — that is
    // .igm-generate, the image-gen modal's own button, not a size picked here.
    // The 600 weight it had before was heavier than anything else on the page.
    '.cm-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '.cm-btn{display:flex;align-items:center;justify-content:center;gap:7px;padding:10px 16px;',
    'border-radius:8px;font-size:14px;font-weight:400;text-decoration:none;cursor:pointer;white-space:nowrap;',
    'background:var(--bg-tertiary,#2a2a2a);border:1.5px solid var(--border,#333);color:var(--text-primary,#fff);',
    "font-family:'Inter',sans-serif;transition:all .2s ease}",
    '.cm-btn:hover{background:var(--bg-secondary,#1a1a1a);border-color:var(--accent,#ce93d8)}',
    '.cm-btn svg{flex-shrink:0}',
    // Flat --accent-secondary, the pink chat.html fills its buttons and badges
    // with. The gradient was tried and it is the wrong one: it fades to purple
    // on the left, so half of a wide button is not pink at all.
    '.cm-btn.cm-alt{background:var(--accent-secondary,#ec4899);border-color:var(--accent-secondary,#ec4899);color:#fff}',
    '.cm-btn.cm-alt:hover{opacity:.9;background:var(--accent-secondary,#ec4899);',
    'border-color:var(--accent-secondary,#ec4899)}',
    '.cm-btn.cm-profile{grid-column:1/-1;background:transparent;color:var(--text-secondary,#b3b3b3)}',
    '.cm-btn.cm-profile:hover{background:var(--bg-tertiary,#2a2a2a);color:var(--text-primary,#fff)}',
    '.cm-similar{margin-top:22px}',
    '.cm-similar h4{margin:0 0 10px;font-size:14px;font-weight:600;color:var(--text-secondary,#b3b3b3)}',
    '.cm-simgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}',
    '.cm-sim{position:relative;border-radius:var(--radius-sm,8px);overflow:hidden;text-decoration:none;display:block}',
    '.cm-sim img,.cm-sim video{display:block;width:100%;aspect-ratio:3/4;object-fit:cover}',
    '.cm-sim span{position:absolute;left:6px;right:6px;bottom:5px;color:#fff;font-size:12px;font-weight:600;',
    'text-shadow:0 1px 4px rgba(0,0,0,.9);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:2}',
    // Same veil the grid uses, scaled to a thumbnail: enough blur that nothing
    // is readable, with a padlock so it reads as gated rather than broken.
    '.cm-sim.cm-locked img,.cm-sim.cm-locked video{filter:blur(14px);transform:scale(1.1)}',
    '.cm-sim.cm-locked::after{content:"";position:absolute;inset:0;background:rgba(15,20,45,.55)}',
    '.cm-lock{position:absolute;top:50%;left:50%;width:22px;height:22px;margin:-14px 0 0 -11px;z-index:2;',
    'border:2px solid rgba(255,255,255,.9);border-radius:4px;background:transparent}',
    '.cm-lock::before{content:"";position:absolute;left:50%;top:-9px;width:12px;height:9px;margin-left:-6px;',
    'border:2px solid rgba(255,255,255,.9);border-bottom:0;border-radius:6px 6px 0 0}',
    // Phone: back to one column as a bottom sheet, the whole panel scrolling as
    // one. The arrows are always visible here since there is no hover to reveal
    // them, and the image gets a fixed square rather than stretching to a row.
    '@media(max-width:700px){.cm-overlay{padding:0;align-items:flex-end}',
    '.cm-panel{max-width:none;height:auto;max-height:calc(100dvh - 56px);grid-template-columns:1fr;grid-template-rows:auto 1fr;',
    'overflow-y:auto;border-radius:var(--radius-lg,16px) var(--radius-lg,16px) 0 0}',
    // An EXPLICIT height, not aspect-ratio alone. The stage's media are
    // absolutely positioned, so the box has no content height of its own;
    // the desktop rule's align-self:stretch still applies here, and Safari
    // ignores aspect-ratio on a stretched grid item and sizes the row from
    // the content — zero. The sheet then opened on the name and the similar
    // companions with no picture at all. Chrome resolves the row from the
    // ratio first, which is why a 390px frame in Chrome never showed it.
    '.cm-stage{border-radius:var(--radius-lg,16px) var(--radius-lg,16px) 0 0;align-self:start;',
    'height:100vw;max-height:calc(100dvh - 220px);aspect-ratio:1/1}',
    '.cm-stage img,.cm-stage video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}',
    '.cm-body{overflow:visible}',
    // The two buttons are what the sheet is FOR, and on a phone they sat under
    // the name, the meta, the description and the tags: with a square picture
    // above, that is past the fold on a 390px-tall viewport, so a visitor saw a
    // photo and a paragraph and no way to act (reported 2026-09-19). Reorder
    // the body so the actions come straight after the name and the meta — the
    // description and the tags follow, as before, for whoever scrolls. The
    // sheet may also use the room up to the navigation, which it left empty.
    '.cm-panel{max-height:calc(100dvh - 16px)}',
    '.cm-body{display:flex;flex-direction:column}',
    '.cm-name{order:0}.cm-meta{order:1}.cm-actions{order:2;margin:2px 0 14px}',
    '.cm-desc{order:3}.cm-tags{order:4}.cm-similar{order:5}',
    '}',
  ].join('');

  function injectCss() {
    if (document.getElementById('cm-style')) return;
    var s = document.createElement('style');
    s.id = 'cm-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  // ── who may watch the clips ───────────────────────────────────────────────
  // index.html already works this out for the story row, including the part
  // that is easy to get wrong: the subscription lookup resolves a second or
  // more after paint, so "not known yet" must not be read as "free". Showing a
  // paying member a paywall is far worse than letting a free account see a clip
  // for the one second before the answer lands. Those helpers are top-level
  // declarations in index.html's inline script, hence on window.
  function videoAllowed() {
    // No account is a known answer, not an unknown one. paidState() only reads
    // the subscription cache, which is empty for a signed-out visitor as well as
    // for a member whose lookup has not landed — so it says "don't know" to
    // both, and without this line every guest was handed the full set. The free
    // preview clip is exempted a layer up, in slideLocked.
    if (!loggedIn()) return false;
    try {
      if (typeof window.paidState === 'function') return window.paidState() !== false;
    } catch (e) {}
    // A page without the helper: read the same cache it reads, and when nothing
    // is known yet allow rather than wall off, for the reason above.
    try {
      var sub = (JSON.parse(localStorage.getItem('cached_subscription')) || {}).data;
      if (!sub) return true;
      if (sub.isPaidMember === true) return true;
      var plan = (sub.plan || '').toLowerCase();
      return sub.subscription_status === 'active'
        && (plan === 'basic' || plan === 'premium' || plan === 'platinum' || plan === 'lite');
    } catch (e) { return true; }
  }

  // THE PREVIEW CLIP IS NEVER LOCKED — not for a free account, not for someone
  // with no account at all. It is the same clip that autoplays on her card in
  // the grid, so walling it off inside the modal would be charging for something
  // already given away one click earlier, and it would open the modal on a
  // padlock instead of on her. Everything after it is the paid part.
  function slideLocked(src, index, slides) {
    if (!isVideo(src)) return false;
    if (videoAllowed()) return false;
    return index !== firstVideoIndex(slides);
  }

  function firstVideoIndex(slides) {
    for (var n = 0; n < slides.length; n++) if (isVideo(slides[n])) return n;
    return -1;
  }

  function loggedIn() {
    try {
      if (typeof window.isLoggedIn === 'function') return window.isLoggedIn();
      var u = window.getCurrentUser ? window.getCurrentUser() : null;
      if (u && u.email) return true;
      return Object.keys(localStorage).some(function (k) {
        return k.indexOf('sb-') === 0 && /-auth-token$/.test(k);
      });
    } catch (e) { return false; }
  }

  var esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };
  var isVideo = function (u) { return /\.(mp4|webm|mov)(\?|$)/i.test(u || ''); };

  // ── what the card already knows ───────────────────────────────────────────
  // Eight of the forty hand-written cards on index.html carry no data-slug, so
  // the href is the reliable source and the attribute is the shortcut. Same
  // derivation flagCuratedCards() already uses a few thousand lines up.
  function slugOf(card) {
    var attr = card.getAttribute('data-slug');
    if (attr) return attr;
    var href = card.getAttribute('href') || '';
    var m = href.match(/[?&]char=([^&#]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  }

  function readCard(card) {
    var q = function (sel) { var el = card.querySelector(sel); return el ? el.textContent.trim() : ''; };
    var media = card.querySelector('video, img');
    var name = q('.character-name').replace(/\s*[\u{1F1E6}-\u{1F1FF}]{2}\s*$/u, '').trim();
    // outerHTML, not textContent: each badge is an inline SVG (a speech bubble,
    // a heart) followed by a number, and reading the text alone reduces "1036
    // chats, 1547 likes" to the string "10361547", which means nothing.
    var badges = [].map.call(card.querySelectorAll('.stat-badge'), function (b) { return b.outerHTML; });
    var flagEl = card.querySelector('.card-flag');
    return {
      slug: slugOf(card),
      href: card.getAttribute('href') || '',
      name: name,
      age: q('.character-creator'),
      flag: flagEl ? flagEl.textContent.trim() : '',
      desc: q('.character-description'),
      badges: badges,
      // The poster is the still; the video src is the motion. Both are already
      // loaded for this card, so slide one costs nothing.
      poster: media ? (media.getAttribute('poster') || media.getAttribute('src') || '') : '',
      video: card.getAttribute('data-video-url') || '',
      type: card.getAttribute('data-companion-type') || '',
    };
  }

  // ── carousel ──────────────────────────────────────────────────────────────
  // THE OLD SLIDE STAYS UNTIL THE NEW ONE CAN ACTUALLY BE SEEN.
  //
  // Swapping the element on click showed the visitor two wrong frames before the
  // right one: the black stage while an image decoded, and — worse — for a video
  // slide the poster, which is slide one's photograph, so pressing "next" flashed
  // a picture they had already seen and only then played the clip. Both are the
  // same mistake, putting an element on screen before it has anything to show.
  //
  // So the incoming slide is stacked on top at opacity 0 and only fades in once
  // it decodes (image) or has a frame (video, loadeddata — not canplay, which
  // fires before there is anything to paint). A `token` guards the async gap: a
  // visitor clicking through faster than the network resolves would otherwise
  // get whichever slide happened to load last, not the one they stopped on.
  // Where the carousel opens: on the first slide nobody has to pay for. Since
  // the preview clip is free for everyone that is normally slide 0 and the modal
  // opens on moving video, which is the whole point. It only walks forward if a
  // companion somehow leads with a clip that IS locked.
  function startIndex(slides) {
    for (var n = 0; n < slides.length; n++) if (!slideLocked(slides[n], n, slides)) return n;
    return 0;
  }

  function mountStage(root, slides, poster) {
    var i = startIndex(slides);
    var token = 0;
    var stage = root.querySelector('.cm-stage');
    var dots = root.querySelector('.cm-dots');
    var gateEl = root.querySelector('.cm-gate');

    function drawDots() {
      dots.innerHTML = slides.map(function (s, n) {
        return '<span class="cm-dot' + (n === i ? ' cm-on' : '') + '"></span>';
      }).join('');
      dots.style.display = slides.length > 1 ? 'flex' : 'none';
    }

    function paint(first) {
      var src = slides[i];
      var mine = ++token;
      var cur = stage.querySelector('img,video');
      var el;

      // A locked clip still PLAYS, behind a light blur.
      //
      // The first build swapped in a heavily blurred still, which is the airtight
      // version — the file never reaches the browser — but it made the wall look
      // like a broken image: nothing moved, and you could not tell there was
      // anything worth unlocking. The blur is a tease, and a tease has to show
      // something. So the clip loads and plays, softened enough that you can see
      // it is her and that she is moving, not enough to watch it.
      //
      // The trade is real and deliberate: the src is on the element, so the file
      // is technically reachable by anyone who opens devtools. That is the same
      // deal as every blurred paywall on the web, and worth it here.
      var locked = slideLocked(src, i, slides);
      if (isVideo(src)) {
        el = document.createElement('video');
        el.muted = true; el.loop = true; el.autoplay = true; el.preload = 'auto';
        el.setAttribute('playsinline', ''); el.setAttribute('webkit-playsinline', '');
        // The poster earns its place on the FIRST slide only, where there is
        // nothing on screen yet and black is the alternative. On a later slide
        // it is just a third frame nobody asked for.
        if (first && poster) el.poster = poster;
        el.src = src;
      } else {
        el = document.createElement('img');
        el.alt = '';
        el.src = src;
      }
      if (locked) el.className = 'cm-locked-media';

      stage.classList.toggle('cm-stage-locked', locked);
      // The card is built per slide because which one to show depends on
      // whether there is an account, and that can change without a reload.
      if (locked) gateEl.innerHTML = lockCard(loggedIn());
      drawDots();

      // Nothing to cross-fade from, so show it immediately and let the poster
      // (or the browser's progressive decode) cover the wait.
      if (!cur) { stage.appendChild(el); return; }

      // APPENDED, not inserted first. The gate, arrows and dots carry a
      // z-index so they stay above either way; between two media elements
      // the later one in the DOM paints on top. On a phone every slide is
      // absolutely positioned, and a new slide put FIRST sat underneath the
      // old one: its fade-in was invisible, the swap only showed when the
      // old slide was removed 170ms later, and two quick taps — where that
      // removal is skipped as stale — left the previous picture on top,
      // flickering through. On desktop the old slide was in the flow and
      // the new absolute one painted above it, which is why it only ever
      // showed on mobile.
      el.style.cssText = 'position:absolute;inset:0;opacity:0;transition:opacity .16s ease';
      stage.appendChild(el);

      var swapped = false;
      var swap = function () {
        if (swapped) return;
        swapped = true;
        // A newer click already started; this slide is stale, drop it.
        if (mine !== token) { el.remove(); return; }
        el.style.opacity = '1';
        setTimeout(function () {
          if (mine !== token) return;
          // Every other slide goes, not just the one this paint started from.
          // A second tap inside this 170ms used to leave the first slide in
          // the flow next to the new one, and on a phone — where slides sat
          // in the flow with height:auto — the next photo then showed up
          // UNDER the current one. The phone stage is a fixed square now and
          // its media always absolute, so the flow no longer depends on it.
          [].forEach.call(stage.querySelectorAll('img,video'), function (m) { if (m !== el) m.remove(); });
          el.style.cssText = '';
        }, 170);
      };

      // Belt and braces: a decode error, a 404 or a codec the browser refuses
      // must not leave the carousel frozen on the previous slide forever.
      // A phone can take well over a second to decode a large still, and
      // waiting that long before showing anything read as "the arrows do
      // nothing". The old slide stays underneath, so showing early is free.
      var giveUp = setTimeout(swap, 350);
      var done = function () { clearTimeout(giveUp); swap(); };

      if (el.tagName === 'IMG') {
        if (el.decode) el.decode().then(done, done);
        else { el.onload = done; el.onerror = done; }
      } else {
        el.addEventListener('loadeddata', done, { once: true });
        el.addEventListener('error', done, { once: true });
      }
    }

    root.querySelector('.cm-prev').addEventListener('click', function () {
      i = (i - 1 + slides.length) % slides.length; paint();
    });
    root.querySelector('.cm-next').addEventListener('click', function () {
      i = (i + 1) % slides.length; paint();
    });
    // Swipe on a touch screen. The arrows are there, but a phone thumb tries
    // the picture first and a carousel that does not answer reads as a
    // single image. Horizontal only: a vertical drag is the sheet scrolling
    // and must stay one.
    var tx = null, ty = null;
    stage.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { tx = null; return; }
      tx = e.touches[0].clientX; ty = e.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (tx === null || slides.length < 2) return;
      var t = e.changedTouches[0];
      var dx = t.clientX - tx, dy = t.clientY - ty;
      tx = null;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      i = (i + (dx < 0 ? 1 : slides.length - 1)) % slides.length;
      paint();
    }, { passive: true });
    paint(true);
    return {
      setSlides: function (s, p) {
        var showing = stage.querySelector('img,video');
        slides = s;
        if (p) poster = p;
        i = startIndex(slides);
        drawDots();
        // The enriched list usually opens on the same still the card already
        // handed us. Repainting it would cross-fade the picture into itself a
        // second after the modal opened, which reads as a glitch.
        if (showing && showing.src === new URL((window.seliraCdn || String)(slides[i]), location.href).href) return;
        paint(true);
      },
    };
  }

  // ── the modal ─────────────────────────────────────────────────────────────
  function open(data) {
    injectCss();
    var overlay = document.createElement('div');
    overlay.className = 'cm-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', data.name || 'Companion');

    var chatHref = data.href || ('/chat?char=' + encodeURIComponent(data.slug));
    var meta = [];
    if (data.age) meta.push('<span>' + esc(data.age) + '</span>');
    if (data.flag) meta.push('<span>' + esc(data.flag) + '</span>');
    // Already markup, straight from the card, so it is not escaped again.
    data.badges.forEach(function (b) { meta.push(b); });

    overlay.innerHTML =
      '<div class="cm-panel">'
      + '<button class="cm-close" type="button" aria-label="Close">&times;</button>'
      + '<div class="cm-stage">'
      + '<div class="cm-gate"></div>'
      + '<button class="cm-nav cm-prev" type="button" aria-label="Previous">&#8249;</button>'
      + '<button class="cm-nav cm-next" type="button" aria-label="Next">&#8250;</button>'
      + '<div class="cm-dots"></div>'
      + '<div class="cm-more-wrap"><a class="cm-more" href="' + PROFILE_PATH + encodeURIComponent(data.slug) + '">'
      + 'See more</a></div>'
      + '</div>'
      + '<div class="cm-body">'
      + '<h3 class="cm-name">' + esc(data.name) + '</h3>'
      + '<div class="cm-meta">' + meta.join('') + '</div>'
      + '<p class="cm-desc">' + esc(data.desc) + '</p>'
      + '<div class="cm-tags"></div>'
      + '<div class="cm-actions">'
      + '<a class="cm-btn" href="' + esc(chatHref) + '">' + ICON_CHAT + 'Chat</a>'
      // Points at the chat's own generator for now, not at /generate?char=,
      // which does not exist yet. A button that 404s is worse than one that
      // takes a detour; when the standalone page lands, only this line changes.
      + '<a class="cm-btn cm-alt" href="/generate?char=' + encodeURIComponent(data.slug) + '">' + ICON_SPARK + 'Generate</a>'
      // A third, quieter row: the profile is where you go to keep looking, not
      // to start something, so it does not compete with the two above. "See
      // more" under the picture goes to the same place — one is the caption
      // under the carousel, this one is a button where buttons are looked for.
      + '<a class="cm-btn cm-profile" href="' + PROFILE_PATH + encodeURIComponent(data.slug) + '">'
      + ICON_PROFILE + 'View profile</a>'
      + '</div>'
      + '<div class="cm-similar" hidden><h4>Similar companions</h4><div class="cm-simgrid"></div></div>'
      + '</div>'
      + '</div>';

    document.body.appendChild(overlay);
    // Both elements, not just body. index.html sets `body { overflow-x: hidden }`,
    // which propagates the viewport's scrolling to <html>, so locking body alone
    // leaves the grid scrolling away behind the open modal — measured, not
    // assumed: body went to overflow:hidden and window.scrollBy still moved.
    var prevBody = document.body.style.overflow;
    var prevRoot = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(function () { overlay.classList.add('cm-in'); });

    // The preview clip leads — it is the thing that makes her feel alive, and it
    // is already in the browser's cache from the card. Opening on it used to
    // mean opening on black while it buffered; it does not any more, because the
    // first slide keeps the card's still as its poster, so there is a picture
    // from the first frame and motion a moment later.
    var first = [];
    if (data.video) first.push(data.video);
    if (data.poster && data.poster !== data.video) first.push(data.poster);
    if (!first.length) first = [''];
    var stage = mountStage(overlay, first, data.poster);

    function close() {
      overlay.classList.remove('cm-in');
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevRoot;
      document.removeEventListener('keydown', onKey);
      setTimeout(function () { overlay.remove(); }, 180);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    overlay.querySelector('.cm-close').addEventListener('click', close);

    // THE GATE SENDS TWO DIFFERENT PEOPLE TWO DIFFERENT PLACES.
    //
    // A visitor with no account gets the signup modal. Handing them a pricing
    // table first asks them to choose a paid plan before they have the account
    // that plan would attach to — a step they have to take anyway — and doing it
    // by navigating away loses the companion they were looking at. The modal
    // keeps them here.
    //
    // A free account already has the account, so for them the question really is
    // which plan, and /pricing is the right answer.
    overlay.querySelector('.cm-gate').addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (!loggedIn()) {
        if (typeof window.openSignupModal === 'function') { close(); window.openSignupModal(); }
        else window.location.href = '/pricing';
        return;
      }
      window.location.href = '/pricing';
    });

    // Backdrop closes, the panel does not. Clicking through the panel to the
    // backdrop by accident costs the visitor their place.
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.addEventListener('keydown', onKey);

    // Swap companions in place rather than closing and reopening: the visitor is
    // browsing, and a modal that tears itself down between every look is a modal
    // they stop using.
    overlay.querySelector('.cm-simgrid').addEventListener('click', function (e) {
      var a = e.target.closest('.cm-sim');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      var slug = a.getAttribute('data-cm-slug');
      var card = [].slice.call(document.querySelectorAll('a.character-card')).filter(function (c) {
        return slugOf(c) === slug;
      })[0];
      if (!card) return;
      e.preventDefault();

      // A locked tile behaves like a locked card: the first click reveals, the
      // second opens. Re-render the shelf so the blur actually comes off.
      if (isVeiled(card)) {
        if (typeof window.dismissNsfwBlur === 'function') {
          window.dismissNsfwBlur(e, card.querySelector('.nsfw-blur-overlay'));
        }
        similar(data, overlay);
        return;
      }
      close();
      setTimeout(function () { open(readCard(card)); }, 180);
    });

    similar(data, overlay);
    enrich(data, overlay, stage);
    return close;
  }

  // ── the part that needs the network ───────────────────────────────────────
  function enrich(data, overlay, stage) {
    if (!data.slug) return;
    var done = function (c) {
      if (!c || !overlay.isConnected) return;
      var slides = [];
      for (var n = 1; n <= MAX_SLIDES; n++) {
        var u = n === 1 ? c.avatar_url : c['avatar_url_' + n];
        if (u) slides.push(u);
      }
      // The preview clip stays in front after enrichment too, or the modal would
      // swap her out from under the visitor a second after opening. It is rarely
      // among the avatar_url_* set, so without this it would be lost entirely.
      var lead = data.video || (c.preview_video_url || '').split(',')[0].trim();
      if (lead) {
        var at = slides.indexOf(lead);
        if (at > -1) slides.splice(at, 1);
        slides.unshift(lead);
      }
      // avatar_url is the canonical still and roughly half the avatar_url_N are
      // .mp4, so it is the right poster for all of them.
      if (slides.length) stage.setSlides(slides, isVideo(c.avatar_url) ? data.poster : c.avatar_url);

      if (c.description && c.description.length > (data.desc || '').length) {
        overlay.querySelector('.cm-desc').textContent = c.description;
      }
      var tags = (c.tags || []).slice(0, 6);
      if (tags.length) {
        overlay.querySelector('.cm-tags').innerHTML = tags.map(function (t) {
          return '<span class="cm-tag">' + esc(t) + '</span>';
        }).join('');
      }
    };
    if (cache[data.slug]) return done(cache[data.slug]);
    // A failed enrich is a modal with one slide and the card's own copy, which
    // is still a working modal. Never let it take the dialog down.
    fetchChar(data.slug).then(function (c) { if (c) done(c); });
  }

  // Similar companions come from the GRID, not from the API.
  //
  // ?category=romance&limit=7 was the obvious source and it is the wrong one: it
  // returns whatever Airtable hands back in table order, which today is three
  // records literally named "<h1>test</h1>", one named "." and one named "3".
  // Nothing about it is ranked or filtered. The cards already on the page are, so
  // they are both better and free — no request, no chance of putting a leftover
  // XSS probe under the heading "Similar companions".
  //
  // Same companion_type first, since realistic and anime are the split visitors
  // actually feel, then anything else to fill six.
  function isVeiled(card) {
    var veil = card.querySelector('.nsfw-blur-overlay');
    return !!(veil && getComputedStyle(veil).display !== 'none');
  }

  // A card without a poster (the SEO grids are video-only on purpose: Avatar_URL can be
  // explicit) makes readCard() fall back to the clip's own URL. An <img> pointed at an
  // .mp4 is a broken-image icon, so such a tile is a muted video that shows its first frame.
  function tileMedia(url) {
    if (/\.(mp4|webm|mov)(\?|#|$)/i.test(url || '')) {
      return '<video src="' + esc(url) + '#t=0.1" muted playsinline preload="metadata" disablepictureinpicture></video>';
    }
    return '<img loading="lazy" src="' + esc(url) + '" alt="">';
  }

  function similar(data, overlay) {
    var all = [].slice.call(document.querySelectorAll('a.character-card'))
      .filter(function (card) { var s = slugOf(card); return s && s !== data.slug; });
    // Rank: something she can actually see first, then the same kind of
    // companion. A shelf of six blurred squares recommends nothing.
    var score = function (c) {
      return (isVeiled(c) ? 2 : 0) + (c.getAttribute('data-companion-type') === data.type ? 0 : 1);
    };
    var picks = all.slice().sort(function (a, b) { return score(a) - score(b); });
    // Multiples of three, because the grid is three across and a row ending in
    // one orphaned tile looks like a bug.
    picks = picks.slice(0, picks.length >= 6 ? 6 : 3);
    if (picks.length < 3) return;

    overlay.querySelector('.cm-simgrid').innerHTML = picks.map(function (card) {
      var d = readCard(card);
      // Veiled companions still appear — with their veil. Dropping them was the
      // first version and it left almost nothing to show: once the gate started
      // reading content_filter, only five of 130 cards were unveiled, so every
      // modal recommended the same five. Blurring the tile keeps the shelf full
      // without showing anything the grid is hiding.
      var lock = isVeiled(card) ? ' cm-locked' : '';
      return '<a class="cm-sim' + lock + '" href="' + esc(d.href) + '" data-cm-slug="' + esc(d.slug) + '">'
        + tileMedia(d.poster)
        + (lock ? '<i class="cm-lock" aria-label="18+"></i>' : '')
        + '<span>' + esc(d.name) + '</span></a>';
    }).join('');
    overlay.querySelector('.cm-similar').hidden = false;
  }

  // ── click interception ────────────────────────────────────────────────────
  document.addEventListener('click', function (e) {
    // Let the browser do its normal thing for new-tab, download and right-click
    // intents. Swallowing a cmd-click is the fastest way to make a grid feel
    // broken to the people who browse hardest.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var card = e.target.closest && e.target.closest('a.character-card');
    if (!card) return;

    // A blurred card must stay blurred. The veil only covers the top 380px, so a
    // click on the name or the description below it would otherwise open a modal
    // full of the very images the visitor has not asked to see. Treat any click
    // on a still-veiled card as the peek: flip the toggle, open nothing. The
    // second click then opens the modal, which is the mental model the grid
    // already teaches. The veil's own inline onclick runs in the bubble phase,
    // long after this capture listener, so it cannot do this for us.
    var veil = card.querySelector('.nsfw-blur-overlay');
    if (veil && getComputedStyle(veil).display !== 'none') {
      e.preventDefault();
      e.stopPropagation();
      if (typeof window.dismissNsfwBlur === 'function') window.dismissNsfwBlur(e, veil);
      return;
    }

    var data = readCard(card);
    if (!data.slug) return;
    e.preventDefault();
    open(data);
  }, true);

  // ── warm the gallery before the click ─────────────────────────────────────
  // The response is CDN-cached, so this is mostly free. A hover or a touch is the last
  // moment before a tap; the first cards are warmed when the page is idle.
  function warm(card) {
    var s = card && card.getAttribute('data-slug');
    if (s) fetchChar(s);
  }
  ['pointerover', 'touchstart'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var c = e.target.closest && e.target.closest('a.character-card');
      if (c) warm(c);
    }, { passive: true, capture: true });
  });
  function warmFirst() {
    var cards = document.querySelectorAll('#charactersGrid > a.character-card');
    for (var i = 0; i < Math.min(cards.length, 6); i++) (function (c, d) { setTimeout(function () { warm(c); }, d); })(cards[i], i * 250);
  }
  // Not on `load`: on a slow phone the page's own weight keeps `load` waiting for a minute,
  // and the gallery requests are small and CDN-cached. This script is deferred, so the
  // grid is parsed by the time it runs.
  setTimeout(warmFirst, 800);
})();
