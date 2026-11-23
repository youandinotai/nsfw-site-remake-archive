/**
 * Selira Member Tier Icons — line-art SVGs
 * Matches the S-credit icon aesthetic (1.5 stroke, currentColor, 24×24).
 * No emojis. Used in profile / chat / pricing for the MEMBER chip.
 *
 * Usage:
 *   <span class="selira-tier-icon" data-tier="Premium"></span>
 *   …then call SeliraMemberIcons.hydrate() OR
 *   document.querySelector('.x').innerHTML = SeliraMemberIcons.svg('Premium')
 */
(function () {
  // Star outline — entry tier. Subtle, single 5-pointed shape.
  var BASIC_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<polygon points="12,2.5 14.85,8.7 21.5,9.45 16.5,14.05 17.95,20.8 12,17.4 6.05,20.8 7.5,14.05 2.5,9.45 9.15,8.7"></polygon>'
    + '</svg>';

  // Diamond / gem — mid tier. Two-faceted gem cut for a touch more depth.
  var PREMIUM_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<path d="M6 3h12l4 6-10 12L2 9z"></path>'
    + '<path d="M2 9h20"></path>'
    + '<path d="M9 3l3 6 3-6"></path>'
    + '<path d="M9 9l3 12 3-12"></path>'
    + '</svg>';

  // Crown — top tier. Three-peak crown with band beneath.
  var PLATINUM_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<path d="M3 8.5l3.5 9h11L21 8.5l-5 4-4-6.5-4 6.5z"></path>'
    + '<path d="M5.5 20.5h13"></path>'
    + '</svg>';

  // Generic "membership" mark for the MEMBER pill or pre-purchase state.
  // Two-bar ID-card silhouette so the chip reads as "identity / member".
  var GENERIC_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<rect x="2.5" y="5.5" width="19" height="13" rx="2"></rect>'
    + '<circle cx="8" cy="11.5" r="2"></circle>'
    + '<path d="M5.5 16c0.6-1.8 2.4-2.5 2.5-2.5s1.9.7 2.5 2.5"></path>'
    + '<path d="M13.5 10h5"></path>'
    + '<path d="M13.5 13h5"></path>'
    + '</svg>';

  function normalize(tier) {
    if (!tier) return null;
    var t = String(tier).trim().toLowerCase();
    if (t === 'basic') return 'basic';
    if (t === 'premium') return 'premium';
    if (t === 'platinum') return 'platinum';
    if (t === 'free') return null;
    return null;
  }

  var Selira = {
    /** Return the raw SVG string for a given tier name. */
    svg: function (tier) {
      var n = normalize(tier);
      if (n === 'basic') return BASIC_SVG;
      if (n === 'premium') return PREMIUM_SVG;
      if (n === 'platinum') return PLATINUM_SVG;
      return GENERIC_SVG;
    },
    /** Tier label shown in the MEMBER chip ("BASIC" / "PREMIUM" / etc). */
    label: function (tier) {
      var n = normalize(tier);
      if (!n) return null;
      return n.toUpperCase();
    },
    /** Hydrate any <span class="selira-tier-icon" data-tier="X"> on the page. */
    hydrate: function (root) {
      var scope = root || document;
      var nodes = scope.querySelectorAll('.selira-tier-icon[data-tier]:not([data-hydrated])');
      nodes.forEach(function (el) {
        el.innerHTML = Selira.svg(el.getAttribute('data-tier'));
        el.setAttribute('data-hydrated', 'true');
      });
    },
    /** Build the full MEMBER chip ("[icon] MEMBER · TIER") HTML. */
    chipHTML: function (tier) {
      var n = normalize(tier);
      if (!n) return '';
      var label = n.toUpperCase();
      return '<span class="selira-member-chip selira-member-chip--' + n + '">'
        + '<span class="selira-member-chip__icon">' + Selira.svg(tier) + '</span>'
        + '<span class="selira-member-chip__label">MEMBER &middot; ' + label + '</span>'
        + '</span>';
    }
  };

  window.SeliraMemberIcons = Selira;
  // Auto-hydrate on DOM ready.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { Selira.hydrate(); });
  } else {
    Selira.hydrate();
  }
})();
