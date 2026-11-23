// In-app "renew on our new processor" prompt for customers still on Finby.
//
// Finby served notice with two months' term, and a card mandate does not
// transfer between providers, so every remaining subscriber has to complete one
// checkout on Curo. The emails do most of that work; this catches the people who
// do not read email but do open the app.
//
// Since 2026-09-21 the server only asks once Finby has taken its last renewal:
// a dismissible prompt while their paid term still runs, a mandatory one (no
// close button, no overlay click, no Escape) only when cover has run out.
//
// Deliberately a NEW file rather than an addition to an existing one: an edit to
// a script already referenced across ~2361 HTML files reaches nobody until every
// one of those ?v= query strings is bumped. A new file has no cached version to
// beat.
//
// Does nothing at all for free users, anyone already on Curo, and anyone without
// an active subscription — the endpoint answers {needs:false} and this returns.

(function () {
  'use strict';

  var SNOOZE_KEY = 'curo_migration_snoozed_until';
  var SNOOZE_MS = 24 * 60 * 60 * 1000;

  function currentUser() {
    try {
      if (typeof window.getCurrentUser === 'function') return window.getCurrentUser() || null;
    } catch (e) {}
    return null;
  }

  function snoozed() {
    try {
      var until = parseInt(localStorage.getItem(SNOOZE_KEY) || '0', 10);
      return until && Date.now() < until;
    } catch (e) { return false; }
  }

  function snooze() {
    try { localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_MS)); } catch (e) {}
  }

  // '' for a missing or unparseable date, never the string "Invalid Date" —
  // which is what the old version produced for an account with no renewal date,
  // and it went out in a customer-facing mail before anyone noticed.
  function fmtDate(iso) {
    if (!iso) return '';
    var t = new Date(iso);
    if (isNaN(t.getTime())) return '';
    try {
      return t.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
    } catch (e) { return ''; }
  }

  function render(data) {
    if (document.getElementById('curo-migration-overlay')) return;

    var mandatory = data.mandatory === true;
    var when = data.renews ? fmtDate(data.renews) : '';

    // One stylesheet rather than inline styles for the parts that need a media
    // query. Scoped by id so it cannot touch the host page.
    if (!document.getElementById('curo-migration-style')) {
      var st = document.createElement('style');
      st.id = 'curo-migration-style';
      st.textContent =
        '#curo-migration-overlay{position:fixed;inset:0;background:rgba(10,10,10,0.88);'
        + '-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);z-index:2147483000;'
        // flex-start + auto margins on the card, NOT align-items:center. Centring
        // a card taller than the viewport crops it at BOTH ends with no way to
        // scroll to either, which on a short phone hides the button the whole
        // dialog exists for. This way it centres when it fits and scrolls when it
        // does not.
        + 'display:flex;align-items:flex-start;justify-content:center;'
        + 'overflow-y:auto;overscroll-behavior:contain;padding:16px;}'
        + '#curo-migration-card{margin:auto;max-width:400px;width:100%;background:#141414;'
        + 'border:1px solid #2a2a2a;border-radius:16px;padding:22px;'
        + 'font-family:Inter,system-ui,-apple-system,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,0.6)}'
        + '#curo-migration-cta{display:block;text-align:center;background:linear-gradient(135deg,#ce93d8,#ec4899);'
        + 'color:#fff;padding:14px 18px;border-radius:10px;text-decoration:none;font-weight:700;font-size:15px}'
        // Small phones: trim the frame, never the button.
        + '@media (max-width:380px){#curo-migration-overlay{padding:10px}'
        + '#curo-migration-card{padding:18px;border-radius:14px}}'
        // Short viewports (landscape phones) get the same treatment.
        + '@media (max-height:560px){#curo-migration-card{padding:18px}}';
      document.head.appendChild(st);
    }

    var overlay = document.createElement('div');
    overlay.id = 'curo-migration-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    // Two situations since 2026-09-21 (the server says which, see
    // selira-migration-status):
    //   renew  Finby has taken its last renewal and the next one can only run
    //          on the new processor. Paid now, it starts on their renewal date,
    //          so the reader's question is "am I paying twice?" — answered in
    //          the line under the button.
    //   due    Cover has run out. The month is owed; paying restores the plan.
    // The old 50-cent card verification is gone, and with it the "Today:
    // $0.50, refunded" row.
    var due = data.kind === 'due';
    var amount = data.amount || '';
    var bonus = Number(data.bonus) || 0;
    var rows = '<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #2a2a2a">'
      + '<span style="color:#999">Plan</span><span style="color:#fff;font-weight:600">' + esc(data.plan || '') + '</span></div>';
    if (amount) {
      rows += '<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0' + (bonus || (!due && when) ? ';border-bottom:1px solid #2a2a2a' : '') + '">'
        + '<span style="color:#999">' + (due ? 'Due now' : 'Pay now') + '</span><span style="color:#ec4899;font-weight:700">' + esc(amount) + '</span></div>';
    }
    if (!due && when) {
      rows += '<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0' + (bonus ? ';border-bottom:1px solid #2a2a2a' : '') + '">'
        + '<span style="color:#999">New term starts</span><span style="color:#fff;font-weight:600">' + esc(when) + '</span></div>';
    }
    // The thank-you for moving. Decided server-side by the same function that
    // grants it, so this row cannot promise more than arrives.
    if (bonus) {
      rows += '<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0">'
        + '<span style="color:#999">Thank-you bonus</span><span style="color:#ec4899;font-weight:700">+' + bonus + ' credits</span></div>';
    }

    // Kept deliberately short. Every line the reader has to get through before
    // the button is a line they can decide to stop on.
    var title = due ? 'Renew your plan to continue' : 'Your next renewal moves to our new processor';
    var lead = due
      ? 'Your plan is due, and our old payment processor can no longer take the payment. Renew on the new one, at the same price, and you are straight back in.'
      : 'Our old payment processor is being switched off, so your ' + esc(data.plan || '') + ' plan renews on the new one'
        + (when ? ' on ' + esc(when) : '') + '. Renew now at the same price you pay today.';
    var under = due
      ? 'Your companions, gallery and credits all stay the same.'
      : 'Your new term starts' + (when ? ' on ' + esc(when) : ' when the current one ends') + '. Nothing is charged twice.';
    overlay.innerHTML =
      '<div id="curo-migration-card">'
      + '<div style="font-family:Georgia,serif;font-size:20px;line-height:1.3;color:#ce93d8;margin:0 0 10px">'
      + title
      + '</div>'
      + '<p style="color:#ddd;font-size:14.5px;line-height:1.55;margin:0 0 14px">'
      + lead
      + (bonus ? ' As a thank you for moving across, we add ' + bonus + ' bonus credits.' : '')
      + '</p>'
      + '<div style="background:#0f0f0f;border:1px solid #2a2a2a;border-radius:10px;padding:2px 12px;margin:0 0 14px;font-size:13.5px">' + rows + '</div>'
      + '<a id="curo-migration-cta" href="' + esc(data.link || '#') + '">Renew ' + esc(data.plan || 'my plan') + (amount ? ' (' + esc(amount) + ')' : '') + '</a>'
      + '<p style="color:#8c8c8c;font-size:12.5px;line-height:1.5;margin:10px 0 0;text-align:center">'
      + under + '</p>'
      + (mandatory ? '' :
        '<button id="curo-migration-later" style="display:block;width:100%;margin-top:10px;background:none;border:none;'
        + 'color:#888;font-size:13.5px;cursor:pointer;padding:8px;font-family:inherit">Remind me later</button>')
      + '</div>';

    document.body.appendChild(overlay);
    if (mandatory) document.body.style.overflow = 'hidden';

    var later = document.getElementById('curo-migration-later');
    if (later) {
      later.addEventListener('click', function () {
        snooze();
        overlay.remove();
        document.body.style.overflow = '';
      });
    }

    // A mandatory prompt must not be closable by the usual escapes. A dismissible
    // one still is not closed by clicking the backdrop — that is too easy to do
    // by accident, and an accidental dismissal costs a renewal.
    document.addEventListener('keydown', function onKey(e) {
      if (e.key !== 'Escape') return;
      if (mandatory) { e.preventDefault(); e.stopPropagation(); return; }
      snooze();
      overlay.remove();
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    }, true);
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Preview, for looking at the thing without being a Finby subscriber.
  //   http://localhost:8888/profile?curo_popup_preview=1          (dismissible)
  //   http://localhost:8888/profile?curo_popup_preview=mandatory  (month two)
  //
  // Gated on localhost, so it cannot be reached in production even by someone
  // who guesses the parameter. The button points at nothing: a preview must
  // never be able to start a real charge.
  function previewMode() {
    try {
      var host = location.hostname;
      if (host !== 'localhost' && host !== '127.0.0.1') return null;
      var v = new URLSearchParams(location.search).get('curo_popup_preview');
      if (!v) return null;
      return {
        needs: true,
        kind: v === 'mandatory' ? 'due' : 'renew',
        mandatory: v === 'mandatory',
        plan: 'Premium',
        renews: new Date(Date.now() + 6 * 86400000).toISOString(),
        amount: '\u20ac19.99',
        bonus: 500,
        link: '#preview',
      };
    } catch (e) { return null; }
  }

  function check() {
    var preview = previewMode();
    if (preview) { render(preview); return; }

    var u = currentUser();
    if (!u || !(u.email || u.id)) return;

    var qs = u.email ? 'email=' + encodeURIComponent(u.email) : 'uid=' + encodeURIComponent(u.id);
    fetch('/.netlify/functions/selira-migration-status?' + qs)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.needs) return;
        // The snooze only applies while it is still optional.
        if (!d.mandatory && snoozed()) return;
        render(d);
      })
      .catch(function () { /* never break a page over this */ });
  }

  // Wait for auth to have resolved. getCurrentUser is null on first paint, so a
  // single immediate call would miss every logged-in visitor.
  function start() {
    var tries = 0;
    if (previewMode()) { check(); return; }
    var timer = setInterval(function () {
      tries++;
      if (currentUser()) { clearInterval(timer); check(); return; }
      if (tries > 20) clearInterval(timer); // ~10s, then give up quietly
    }, 500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
