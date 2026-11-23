/**
 * Which payment rail a NEW checkout goes to: Curo (default) or Verotel.
 *
 * One place, so /pricing, the chat purchase prompt and the buy-more modal cannot
 * disagree. Nothing changes for anyone until VEROTEL_PERCENT is raised, a user id
 * is added to VEROTEL_UIDS, or the page is opened with ?provider=verotel.
 *
 *   window.seliraCheckoutEndpoint({ type, method, uid })
 *     type    'subscription' | 'oneoff' | 'upgrade'
 *     method  the payment method the customer picked, when there was a choice
 *     uid     the user's id
 *   → { provider: 'curo' | 'verotel', endpoint: '/.netlify/functions/…-create-payment' }
 *
 * Rules, in order:
 *   1. ?provider=curo | verotel on the page forces it (testing, campaign links).
 *   2. An upgrade follows the rail that holds the current subscription: Verotel
 *      rebills itself, so the switch has to be made on Verotel. A plan with no
 *      rail (granted by hand) has nothing to upgrade and follows the rules below
 *      like a new subscription.
 *   3. A bank method (SEPA, iDEAL, Bancontact) is Curo only; Verotel here is card.
 *   4. VEROTEL_UIDS are always sent to Verotel.
 *   5. VEROTEL_PERCENT of everyone else, sticky per browser.
 */
(function () {
  'use strict';

  var CURO = '/.netlify/functions/curo-create-payment';
  var VEROTEL = '/.netlify/functions/verotel-create-payment';

  // Share of new checkouts (0-100) sent to Verotel. 0 = nobody.
  var VEROTEL_PERCENT = 0;
  // User ids that always go to Verotel (for testing on a live account).
  var VEROTEL_UIDS = [];

  function currentProvider() {
    try {
      var c = JSON.parse(localStorage.getItem('cached_subscription') || 'null');
      return String((c && c.data && c.data.subscription_provider) || '').toLowerCase();
    } catch (e) { return ''; }
  }

  function bucket() {
    if (VEROTEL_PERCENT <= 0) return false;
    if (VEROTEL_PERCENT >= 100) return true;
    try {
      var b = localStorage.getItem('checkout_provider_verotel');
      if (b !== '1' && b !== '0') {
        b = (Math.random() * 100 < VEROTEL_PERCENT) ? '1' : '0';
        localStorage.setItem('checkout_provider_verotel', b);
      }
      return b === '1';
    } catch (e) { return false; }
  }

  window.seliraCheckoutEndpoint = function (o) {
    o = o || {};
    var forced = '';
    try { forced = (new URLSearchParams(location.search).get('provider') || '').toLowerCase(); } catch (e) {}

    // The rail behind the current subscription. The caller passes it when it knows
    // it (pricing has it fresh); otherwise the cached copy.
    var rail = (o.provider !== undefined && o.provider !== null) ? String(o.provider).toLowerCase() : currentProvider();

    var verotel;
    if (o.type === 'upgrade' && rail) {
      // A real upgrade stays on the rail that bills it: Verotel rebills itself,
      // Curo holds the mandate.
      verotel = rail === 'verotel';
    } else if (o.method === 'sepa' || o.method === 'bank' || o.method === 'cardlocal') {
      verotel = false;
    } else if (forced === 'verotel') {
      verotel = true;
    } else if (forced === 'curo') {
      verotel = false;
    } else if (o.uid && VEROTEL_UIDS.indexOf(o.uid) !== -1) {
      verotel = true;
    } else {
      verotel = bucket();
    }
    return verotel
      ? { provider: 'verotel', endpoint: VEROTEL }
      : { provider: 'curo', endpoint: CURO };
  };
})();
