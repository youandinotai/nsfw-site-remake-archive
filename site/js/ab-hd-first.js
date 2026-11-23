// A/B test: 25% of signed-in users start image gens on HD instead of SD.
//
// The bucket is a pure function of the account email (FNV-1a of 'hdfirst:<email>'),
// so there is nothing to store or sync: the same hash over the Users table
// reproduces who was in the test, for engagement and paid-conversion analysis.
// Guests are never in the test. Changing PCT or the salt re-shuffles everyone.
(function () {
  var PCT = 25;
  var KEY = 'selira_ab_hdfirst';

  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h;
  }

  // true = this user starts on HD. Callers still decide where it applies
  // (realistic companions only) and whether the balance covers 2 credits.
  window.seliraHdFirst = function () {
    try {
      var u = window.getCurrentUser ? window.getCurrentUser() : null;
      var email = u && u.email && String(u.email).trim().toLowerCase();
      if (!email) return false;
      var inTest = (hash('hdfirst:' + email) % 100) < PCT;
      try { localStorage.setItem(KEY, inTest ? 'hd' : 'sd'); } catch (e) {}
      return inTest;
    } catch (e) { return false; }
  };
})();
