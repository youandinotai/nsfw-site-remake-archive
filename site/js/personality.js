// Selira personality accents (2026-09-19), see css/personality.css.
//
// Two layers:
//  - EMOJI labels on category tabs, section titles and the generate-page labels:
//    ALWAYS on (Sebastiaan, 2026-09-19: "de emoji's mag je wel toevoegen").
//  - The full "play" look (colours, Fraunces, line icons, motion): PROPOSAL,
//    opt-in with ?play=1 (remembered in localStorage), off with ?play=0. On
//    localhost a pill in the corner toggles it.
(function () {
  var KEY = 'selira_play';
  var on = null;
  try {
    var q = new URLSearchParams(location.search).get('play');
    if (q === '1') { on = true; localStorage.setItem(KEY, '1'); }
    else if (q === '0') { on = false; localStorage.removeItem(KEY); }
    else on = localStorage.getItem(KEY) === '1';
  } catch (e) { on = false; }
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

  function enable() {
    document.documentElement.classList.add('selira-play');
    if (!document.getElementById('play-font')) {
      var l = document.createElement('link');
      l.id = 'play-font'; l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,400..700,100,1;1,9..144,400..700,100,1&display=swap';
      document.head.appendChild(l);
    }
    if (!document.getElementById('play-css')) {
      var c = document.createElement('link');
      c.id = 'play-css'; c.rel = 'stylesheet'; c.href = '/css/personality.css';
      document.head.appendChild(c);
    }
  }

  // Line icons, Lucide-style: 24 viewBox, 1.75 stroke, round caps.
  var ICO = {
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.4A8 8 0 1 1 21 12z"/>',
    sparkles: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 17l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    heart: '<path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    wand: '<path d="M4 20l10-10"/><path d="M15 4l.8 2.2L18 7l-2.2.8L15 10l-.8-2.2L12 7l2.2-.8z"/><path d="M20 12l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z"/>',
    fire: '<path d="M12 21c-4 0-6.5-2.6-6.5-6 0-3 2-5 3-6.5.5 1.5 1.5 2.3 2.5 2.5C11.5 8 12 5 14 3c1 3.5 4.5 5.5 4.5 10 0 4-2.5 8-6.5 8z"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.9l-5.3 2.8 1.1-5.9-4.3-4.1 5.9-.8z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
  };
  function ico(name) {
    var s = document.createElement('span');
    s.className = 'play-ico';
    s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[name] + '</svg>';
    return s;
  }
  function emoji(ch) {
    var s = document.createElement('span');
    s.className = 'play-emoji'; s.setAttribute('aria-hidden', 'true'); s.textContent = ch;
    return s;
  }
  function prepend(el, node) {
    if (!el || el.querySelector('.play-ico, .play-emoji')) return;
    el.insertBefore(node, el.firstChild);
  }

  // Which accent goes where. Text-matched so it survives copy changes; a label
  // that matches nothing gets nothing.
  var LABELS = [
    [/^(chat|start chat|chat now)/i, 'ico', 'chat'],
    [/^(generate|generate image|create image)/i, 'ico', 'sparkles'],
    [/^(new|latest)/i, 'emoji', '✨'],
    [/^(popular|trending|hot)/i, 'emoji', '🔥'],
    [/^(girlfriend|romance|romantic)/i, 'emoji', '💌'],
    [/^(anime)/i, 'emoji', '🌸'],
    [/^(realistic)/i, 'emoji', '📸'],
    [/^(semi[- ]realistic)/i, 'emoji', '🎨'],
    [/^(fantasy)/i, 'emoji', '🪄'],
    [/^(video)/i, 'emoji', '🎬'],
    [/^(source image)/i, 'emoji', '🖼️'],
    [/^(the look)/i, 'emoji', '👀'],
    [/^(quality)/i, 'emoji', '💎'],
    [/^(variants)/i, 'emoji', '🎲'],
    [/^(or describe your own)/i, 'emoji', '✍️'],
    [/^(length)/i, 'emoji', '⏱️'],
    [/^(outfit)/i, 'emoji', '👗'],
    [/^(pose)/i, 'emoji', '💃'],
    [/^(background|setting|scene)/i, 'emoji', '🏝️'],
  ];
  function decorate(root) {
    var sel = '.category-tab, .section-title, .gp-label, .cm-btn.cm-alt, .cm-btn:not(.cm-profile), #gpGo, .cdm-cta, .quick-link, .filter-chip, .nav-item';
    var nodes = (root || document).querySelectorAll(sel);
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.querySelector('.play-ico, .play-emoji, svg')) continue; // keeps existing line icons (nav, modal)
      var text = (el.textContent || '').trim();
      for (var j = 0; j < LABELS.length; j++) {
        if (!LABELS[j][0].test(text)) continue;
        if (LABELS[j][1] === 'ico') { if (on) prepend(el, ico(LABELS[j][2])); }
        else prepend(el, emoji(LABELS[j][2]));
        break;
      }
    }
    // the primary CTA gets a sparkle icon, play look only
    var go = document.getElementById('gpGo');
    if (on && go && !go.querySelector('.play-ico')) prepend(go, ico('sparkles'));
  }

  function pill() {
    if (!local || document.getElementById('play-pill')) return;
    var b = document.createElement('button');
    b.id = 'play-pill'; b.type = 'button';
    b.textContent = on ? '✨ Play: on' : "Autoplay: off";
    b.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2147483646;padding:7px 12px;border-radius:999px;border:1px solid ' + (on ? '#ff5c9a' : '#555') + ';background:' + (on ? '#1f1428' : '#111') + ';color:#fff;font:600 12px Inter,sans-serif;cursor:pointer;box-shadow:0 6px 18px -8px rgba(0,0,0,.8);opacity:.9';
    b.addEventListener('click', function () {
      try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, '1'); } catch (e) {}
      var u = new URL(location.href); u.searchParams.set('play', on ? '0' : '1'); location.href = u.toString();
    });
    document.body.appendChild(b);
  }

  if (on) enable();
  if (!document.getElementById('play-emoji-style')) {
    var st = document.createElement('style'); st.id = 'play-emoji-style';
    st.textContent = '.play-emoji{margin-right:.35em;font-style:normal}.section-title .play-emoji{font-size:.9em}.gp-label .play-emoji{font-size:1.15em;margin-right:.3em}';
    document.head.appendChild(st);
  }
  function start() {
    pill();
    decorate();
    // cards, tabs and the modal render later; keep decorating what appears —
    // coalesced to one pass per frame, since our own inserts are mutations too
    var queued = false;
    var mo = new MutationObserver(function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; decorate(); });
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
