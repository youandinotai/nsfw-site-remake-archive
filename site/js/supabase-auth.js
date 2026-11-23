// ===== SUPABASE AUTHENTICATION SYSTEM FOR SELIRA AI =====
// Modern login modal for GrinDroid platform using Supabase

// ─────────────────────────────────────────────────────────────────────────────
// SITE-WIDE INCIDENT BANNER (duplicate of the injector in mobile-nav.js so pages
// that don't load mobile-nav.js still show it). Guarded by the banner id so only
// ONE banner ever appears. Flip SELIRA_INCIDENT_ACTIVE to false HERE AND in
// mobile-nav.js to remove it everywhere.
(function () {
  var SELIRA_INCIDENT_ACTIVE = false;
  var SELIRA_INCIDENT_MSG = 'Our servers are a little overwhelmed right now 🥵 They just need a quick breather. Slip back in a few minutes 💕';
  if (!SELIRA_INCIDENT_ACTIVE) return;
  function buildIncidentBanner() {
    if (!document.body || document.getElementById('selira-incident-banner')) return;
    // Stay dismissed for the session (survives in-tab page navigations).
    try { if (sessionStorage.getItem('selira_incident_dismissed') === '1') return; } catch (e) {}
    var b = document.createElement('div');
    b.id = 'selira-incident-banner';
    b.setAttribute('role', 'alert');
    b.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483647;box-sizing:border-box;margin:0;'
      + 'padding:10px 40px;background:linear-gradient(135deg,#ec4899 0%,#a855f7 100%);color:#fff;text-align:center;'
      + 'font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;'
      + 'font-size:14px;font-weight:600;line-height:1.35;letter-spacing:0.01em;'
      + 'box-shadow:0 2px 10px rgba(0,0,0,0.4);';
    var msg = document.createElement('span');
    msg.textContent = SELIRA_INCIDENT_MSG;
    b.appendChild(msg);
    var x = document.createElement('button');
    x.type = 'button';
    x.setAttribute('aria-label', 'Dismiss');
    x.textContent = '×';
    x.style.cssText = 'position:absolute;top:50%;right:6px;transform:translateY(-50%);background:transparent;'
      + 'border:none;color:#fff;font-size:22px;line-height:1;cursor:pointer;padding:2px 10px;opacity:0.9;';
    x.addEventListener('click', function () {
      try { sessionStorage.setItem('selira_incident_dismissed', '1'); } catch (e) {}
      var s = document.getElementById('selira-incident-style'); if (s) s.remove();
      document.documentElement.style.removeProperty('--selira-incident-h');
      b.remove();
    });
    b.appendChild(x);
    document.body.appendChild(b);
    var st = document.getElementById('selira-incident-style') || document.createElement('style');
    st.id = 'selira-incident-style';
    document.head.appendChild(st);
    function sync() {
      var h = Math.ceil(b.getBoundingClientRect().height) || 42;
      document.documentElement.style.setProperty('--selira-incident-h', h + 'px');
      var hasNav = !!document.getElementById('selira-mobile-nav');
      st.textContent =
        (hasNav ? '#selira-mobile-nav{top:var(--selira-incident-h) !important;}' : '')
        + '@media(max-width:1024px){body{padding-top:calc(' + (hasNav ? '48px + ' : '') + 'var(--selira-incident-h)) !important;}}'
        + '@media(min-width:1025px){body{padding-top:var(--selira-incident-h) !important;}}';
    }
    sync();
    window.addEventListener('resize', sync);
    setTimeout(sync, 400); setTimeout(sync, 1200);
    try { new ResizeObserver(sync).observe(b); } catch (e) {}
  }
  if (document.body) buildIncidentBanner();
  else document.addEventListener('DOMContentLoaded', buildIncidentBanner);
})();
// ─────────────────────────────────────────────────────────────────────────────

// <picture> error fallback: if a WebP <source> 404s for any reason (file not
// yet uploaded, edge cache miss, encoder skipped one), strip the source and
// reload the <img> so the PNG fallback wins. Capture phase + runs before any
// other listener so the user never sees a broken image.
document.addEventListener('error', function(e) {
  var img = e.target;
  if (!img || img.tagName !== 'IMG' || img.dataset.webpFallback) return;
  var picture = img.parentElement;
  if (!picture || picture.tagName !== 'PICTURE') return;
  img.dataset.webpFallback = '1';
  picture.querySelectorAll('source').forEach(function(s) { s.remove(); });
  var orig = img.getAttribute('src');
  if (orig) { img.removeAttribute('src'); img.setAttribute('src', orig); }
}, true);

// Hide nav actions until auth state is determined (prevents login/register flash)
// Also set sidebar auth buttons immediately based on localStorage
// And inject the Spring sale banner immediately if user was logged in last session
// (prevents 1-2s delay waiting for Supabase async session check)
(function() {
  var s = document.createElement('style');
  s.textContent = '.user-actions, .nav-menu { visibility: hidden; }';
  document.head.appendChild(s);
  var hasUser = !!(localStorage.getItem('user') || localStorage.getItem('user_email'));

  function injectEagerSaleBanner() {
    if (!hasUser) return;
    var navMenus = document.querySelectorAll('.nav-menu, .user-actions');
    navMenus.forEach(function(navMenu) {
      if (!navMenu || navMenu.querySelector('.nav-sale-banner')) return;
      // ONE BANNER PER PAGE. The SEO landing pages carry a second
      // .user-actions inside .seo-hero, which is where their "Create <term>"
      // call to action lives, so this loop was putting a sale pill in the
      // header and a second one next to the H1. The login and signup buttons
      // below still get hidden in both, which is the other half of this
      // function and does have to run everywhere.
      var isDuplicate = navMenu.closest('.seo-hero') || document.querySelector('.nav-sale-banner');
      // Hide login/signup buttons immediately (auth UI will confirm this later)
      var loginBtns = navMenu.querySelectorAll('.login-btn');
      var signupBtns = navMenu.querySelectorAll('.signup-btn');
      loginBtns.forEach(function(b) { if (!b.closest('.mobile-header')) b.style.display = 'none'; });
      signupBtns.forEach(function(b) { if (!b.closest('.mobile-header')) b.style.display = 'none'; });
      if (isDuplicate) return;

      var banner = document.createElement('a');
      banner.href = '/pricing';
      banner.className = 'nav-sale-banner';
      // Match the pricing page valentinesPromo style — single-line pill with
      // 🍂 + "Autumn Sale" + middot + "Xd Xh Xm Xs left". One unified visual
      // across all pages where this banner appears.
      banner.style.cssText = 'background:linear-gradient(135deg,#ec4899 0%,#a855f7 100%);border-radius:8px;padding:6px 14px;display:inline-flex;align-items:center;gap:8px;box-shadow:0 4px 20px rgba(236,72,153,0.4);color:white;text-decoration:none;white-space:nowrap;align-self:center;width:fit-content;';
      banner.innerHTML =
        '<span style="font-size:14px;line-height:1;flex-shrink:0;">🍂</span>' +
        '<span data-i18n-skip style="font-family:\'Playfair Display\',serif;font-size:12px;font-weight:700;">Autumn Sale</span>' +
        '<span class="nav-sale-timer" style="font-size:11px;opacity:0.9;font-variant-numeric:tabular-nums;"></span>';
      navMenu.appendChild(banner);

      // Per-session 60-min countdown (AI Peeps-style). Banner is only rendered
      // for logged-in users (gated by hasUser above), so this is always the
      // personal timer. New browser session → fresh 60 min. Clamp at zeros
      // when elapsed (banner stays visible — offer still active).
      var SESSION_KEY = 'selira_spring_session_end';
      function getPersonalEnd() {
        var stored = sessionStorage.getItem(SESSION_KEY);
        if (stored) {
          var n = parseInt(stored, 10);
          if (!isNaN(n) && n > Date.now()) return new Date(n);
        }
        var ts = Date.now() + 60 * 60 * 1000;
        try { sessionStorage.setItem(SESSION_KEY, String(ts)); } catch (e) {}
        return new Date(ts);
      }
      var endDate = getPersonalEnd();
      var timerContainer = banner.querySelector('.nav-sale-timer');
      var tickInterval = null;
      function tick() {
        var diff = endDate - new Date();
        var d, h, m, sec;
        if (diff <= 0) {
          d = h = m = sec = 0;
          if (tickInterval) { clearInterval(tickInterval); tickInterval = null; }
        } else {
          d = Math.floor(diff / 86400000);
          h = Math.floor((diff % 86400000) / 3600000);
          m = Math.floor((diff % 3600000) / 60000);
          sec = Math.floor((diff % 60000) / 1000);
        }
        timerContainer.textContent = '· ' + d + 'd ' + h + 'h ' + m + 'm ' + sec + 's left';
      }
      tick();
      tickInterval = setInterval(tick, 1000);
    });
  }

  document.addEventListener('DOMContentLoaded', function() {
    var sidebar = document.getElementById('sidebarAuthButtons');
    var profile = document.getElementById('profileNavItem');
    if (sidebar) sidebar.style.display = hasUser ? 'none' : 'flex';
    if (profile) profile.style.display = hasUser ? 'flex' : 'none';
    injectEagerSaleBanner();
    // Reveal nav immediately for users we already know are logged in (saves the 1-2s wait)
    if (hasUser) {
      document.querySelectorAll('.user-actions, .nav-menu').forEach(function(el) {
        el.style.visibility = 'visible';
      });
    }
  });
})();

// Capture initial referrer + landing page on first page load (for registration
// tracking). localStorage (NOT sessionStorage) so the value survives an OAuth
// redirect roundtrip — sessionStorage was getting wiped on the OAuth callback,
// which made every social-login user look like they came from
// accounts.google.com regardless of where they actually originated.
//
// We capture two complementary fields:
//   initial_referrer       — where the user came FROM (external site, may be empty)
//   initial_landing_page   — which Selira URL they FIRST hit (always present)
// landing_page is the more reliable attribution signal because OAuth doesn't
// touch it and it tells us which SEO page / chat link converted.
if (!localStorage.getItem('initial_landing_page')) {
  try {
    localStorage.setItem('initial_landing_page', window.location.pathname + window.location.search);
    console.log('📍 Captured initial landing page:', window.location.pathname);
  } catch (e) { /* localStorage blocked, ignore */ }
}

// Capture the page on which the user actually triggers signup (Register click
// / OAuth start). Called from loginWithSocial + handleEmailPasswordSubmit
// (signup mode). Distinct from initial_landing_page (first-ever URL). Only
// set if not already present so retries don't overwrite. Sync-fn writes
// signup_page only on user CREATE, so existing users logging in won't change it.
window.captureSignupPage = function () {
  try {
    if (!localStorage.getItem('initial_signup_page')) {
      localStorage.setItem('initial_signup_page', window.location.pathname + window.location.search);
      console.log('📍 Captured signup page:', window.location.pathname);
    }
  } catch (e) { /* localStorage blocked, ignore */ }
};

// WHERE TO COME BACK TO after signing in.
//
// Separate from initial_signup_page above, which is attribution — written once,
// on the first page ever seen, and never overwritten. This one is the opposite:
// it is the page the visitor was on THIS time, and it is meant to be replaced.
//
// It exists because emailRedirectTo is only honoured when the URL is in
// Supabase's allowlist; anything else falls back to the project's Site URL,
// which is the homepage. So someone who signs in from /generate is put back on
// / and has to find their way again. The guest-companion flow already works
// around this with a client-side hop for its one case ("this client-side hop
// guarantees the right landing regardless"); this generalises it.
//
// sessionStorage, not localStorage: a return target is only meaningful for the
// tab that started the sign-in, and it should not outlive the session and bounce
// someone weeks later.
window.captureReturnPage = function () {
  try {
    var here = window.location.pathname + window.location.search;
    // Never send anyone back to a page that only exists mid-auth, or to the
    // homepage (which is where they would land anyway).
    if (/^\/(index\.html)?$/.test(window.location.pathname)) return;
    sessionStorage.setItem('auth_return_to', here);
  } catch (e) { /* storage blocked, ignore */ }
};

if (!localStorage.getItem('initial_referrer') && document.referrer) {
  try {
    const referrerHost = new URL(document.referrer).hostname.toLowerCase();
    const currentHost = window.location.hostname;

    // OAuth providers to ignore (they're not real referrers)
    const oauthProviders = [
      'accounts.google.com',
      'google.com',
      'www.google.com',
      'appleid.apple.com',
      'facebook.com',
      'www.facebook.com',
      'login.microsoftonline.com'
    ];

    // Don't store self-referrals or OAuth provider redirects
    const isSelfReferral = referrerHost === currentHost;
    const isOAuthProvider = oauthProviders.some(p => referrerHost.includes(p));

    if (!isSelfReferral && !isOAuthProvider) {
      localStorage.setItem('initial_referrer', document.referrer);
      console.log('📍 Captured initial referrer:', document.referrer);
    }
  } catch (e) {
    // Invalid URL, ignore
  }
}

// Rewards referral code (?ref=recXXXX) — first-touch capture so the inviter is
// credited after this new user signs up + qualifies. Survives the OAuth
// roundtrip via localStorage; never overwritten once set.
try {
  const refCode = new URLSearchParams(window.location.search).get('ref');
  if (refCode && /^rec[A-Za-z0-9]{6,}$/.test(refCode) && !localStorage.getItem('selira_ref_code')) {
    localStorage.setItem('selira_ref_code', refCode);
    console.log('🎁 Captured rewards referral code:', refCode);
  }
} catch (e) {}

// IMPORTANT: Capture hash AND query params BEFORE Supabase processes them
// Supabase auto-clears after processing
// Hash params (old flow): #access_token=...&type=signup
// Query params (PKCE flow): ?token_hash=...&type=email OR ?code=...
const _initialHashParams = new URLSearchParams(window.location.hash.substring(1));
const _initialQueryParams = new URLSearchParams(window.location.search);

// Check both hash and query params for auth types
const _typeFromHash = _initialHashParams.get('type');
const _typeFromQuery = _initialQueryParams.get('type');
const _hasCode = _initialQueryParams.has('code');
const _hasTokenHash = _initialQueryParams.has('token_hash');
const _hasAccessToken = _initialHashParams.has('access_token');

// Password recovery: type=recovery in hash or query
const _isPasswordRecoveryFromHash = _typeFromHash === 'recovery' || _typeFromQuery === 'recovery';

// Email verification: type=signup OR type=email in hash or query, OR has code/token_hash
const _isEmailVerificationFromHash = _typeFromHash === 'signup' || _typeFromHash === 'email' ||
                                      _typeFromQuery === 'signup' || _typeFromQuery === 'email' ||
                                      _hasCode || _hasTokenHash;

// Log what we detected
console.log('🔍 Auth URL detection:', {
  hash: window.location.hash ? 'present' : 'empty',
  search: window.location.search ? 'present' : 'empty',
  typeFromHash: _typeFromHash,
  typeFromQuery: _typeFromQuery,
  hasCode: _hasCode,
  hasTokenHash: _hasTokenHash,
  hasAccessToken: _hasAccessToken,
  isPasswordRecovery: _isPasswordRecoveryFromHash,
  isEmailVerification: _isEmailVerificationFromHash
});

if (_isPasswordRecoveryFromHash) {
  console.log('🔑 Password recovery detected from URL (pre-init)');
}
if (_isEmailVerificationFromHash) {
  console.log('✉️ Email verification detected from URL (pre-init)');
}

class SupabaseAuthModal {
  constructor() {
    this.isOpen = false;
    this.supabase = null;
    this.user = null;
    this.isPasswordRecovery = _isPasswordRecoveryFromHash;
    this.isEmailVerification = _isEmailVerificationFromHash;

    this.init();
  }

  async init() {
    try {
      console.log('🔄 Initializing Supabase auth for GrinDroid...');

      // Wait for Supabase SDK to load
      if (typeof supabase === 'undefined') {
        console.error('❌ Supabase SDK not loaded');
        return;
      }

      // Get config
      if (!window.SUPABASE_CONFIG) {
        throw new Error('Supabase config not loaded');
      }

      const { url, anonKey } = window.SUPABASE_CONFIG;

      // Initialize Supabase client
      this.supabase = supabase.createClient(url, anonKey, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionFromUrl: true
        }
      });

      // Listen for auth state changes - this catches PASSWORD_RECOVERY event
      this.supabase.auth.onAuthStateChange((event, session) => {
        console.log('🔔 Auth state change:', event);

        // PASSWORD_RECOVERY event - show reset modal
        if (event === 'PASSWORD_RECOVERY') {
          console.log('🔑 PASSWORD_RECOVERY event detected!');
          this.user = session?.user;
          this.showPasswordResetModal();
          return; // Don't process further
        }

        // Also check for recovery via session AMR (Authentication Methods Reference)
        // Some Supabase versions send SIGNED_IN instead of PASSWORD_RECOVERY
        if (event === 'SIGNED_IN' && session?.user) {
          const amr = session.user.amr;
          const isRecovery = amr?.some(method => method.method === 'recovery');

          if (isRecovery && !this._recoveryModalShown) {
            console.log('🔑 Recovery detected via AMR, showing reset modal');
            this._recoveryModalShown = true;
            this.user = session.user;
            this.showPasswordResetModal();
            return; // Don't process further
          }
        }

        // Back to where they started, if that is not where they are.
        //
        // Runs before the hash cleanup below so a verification link that landed
        // on the homepage still gets redirected; the hop preserves nothing from
        // the hash, which is correct — the session is already established by the
        // time this fires.
        if (event === 'SIGNED_IN' && session?.user) {
          try {
            var _back = sessionStorage.getItem('auth_return_to');
            if (_back) {
              sessionStorage.removeItem('auth_return_to');
              var _now = window.location.pathname + window.location.search;
              // Compare on path+query so a hash difference alone does not bounce.
              if (_back !== _now && _back.charAt(0) === '/') {
                console.log('↩️ returning to', _back);
                setTimeout(function () { window.location.replace(_back); }, 300);
              }
            }
          } catch (e) { /* storage blocked, ignore */ }
        }

        // Clean up URL hash after successful auth (email verification, login, etc.)
        if (event === 'SIGNED_IN' && window.location.hash) {
          // Check if this was an email verification (type=signup in hash)
          const hashParams = new URLSearchParams(window.location.hash.substring(1));
          const isEmailVerification = hashParams.get('type') === 'signup';

          window.history.replaceState(null, '', window.location.pathname + window.location.search);

          // Show email verified banner if this was a verification
          if (isEmailVerification) {
            this.showEmailVerifiedBanner();
          }
        }
      });

      // Check if user is already authenticated
      await this.checkAuth();

      console.log('✅ Supabase initialized successfully for GrinDroid');
    } catch (error) {
      console.error('❌ Supabase initialization failed:', error);
    }
  }

  async checkAuth() {
    try {
      console.log('🔍 Checking authentication state...');

      // Check if this is a password recovery flow (captured before Supabase init)
      if (this.isPasswordRecovery) {
        console.log('🔑 Password recovery flow detected, waiting for session...');

        // Wait for Supabase to process the recovery token and establish session
        let attempts = 0;
        const maxAttempts = 5;

        while (attempts < maxAttempts) {
          const { data: { session } } = await this.supabase.auth.getSession();
          if (session) {
            console.log('✅ Session established for password recovery, showing reset modal');
            this.user = session.user;
            this.showPasswordResetModal();
            // Clear the hash from URL to prevent re-triggering
            window.history.replaceState(null, '', window.location.pathname);
            return;
          }
          await new Promise(resolve => setTimeout(resolve, 300));
          attempts++;
        }

        console.error('❌ Failed to establish session for password recovery');
        // Fallback - show modal anyway
        this.showPasswordResetModal();
        return;
      }

      // Check if this is an email verification flow (captured before Supabase init)
      if (this.isEmailVerification) {
        console.log('✉️ Email verification flow detected, waiting for session...');

        // Wait for Supabase to process the verification token and establish session
        let attempts = 0;
        const maxAttempts = 10;

        while (attempts < maxAttempts) {
          const { data: { session } } = await this.supabase.auth.getSession();
          if (session) {
            console.log('✅ Session established after email verification');
            this.user = session.user;

            // Sync user to Airtable. PKCE (?code=) in the URL also triggers this
            // path on regular OAuth logins, so trust the sync's action field —
            // only treat the user as a brand-new signup when Airtable just
            // created their record.
            const syncResult = await this.syncUserToAirtable(this.user);
            const isNewUser = syncResult && syncResult.action === 'created';

            // Update auth state to logged in
            this.updateAuthState(true);

            // Clear both hash and query params from URL (clean URL)
            window.history.replaceState(null, '', window.location.pathname);

            if (isNewUser) {
              // Show success banner
              this.showEmailVerifiedBanner();

              // Track registration event for Facebook Pixel (new verified user)
              localStorage.setItem('just_registered', 'true');
              localStorage.setItem('selira_show_milestone_on_chat', '1');
              // Mark as brand-new signup so the "Welcome to GrinDroid" 4-credit
              // popup fires (instead of the daily 1-credit variant). Cleared once
              // the welcome popup is dismissed or its credits are claimed.
              localStorage.setItem('selira_new_signup', '1');
              window.dispatchEvent(new CustomEvent('supabase-registration-complete', {
                detail: { email: session.user.email }
              }));
              console.log('📊 Registration event dispatched for verified user');
            } else {
              console.log('🔁 Existing user via PKCE callback — skipping new-signup flags');
            }

            return; // Exit checkAuth - user is now logged in
          }
          await new Promise(resolve => setTimeout(resolve, 300));
          attempts++;
          console.log(`⏳ Waiting for session... attempt ${attempts}/${maxAttempts}`);
        }

        // If we get here, session wasn't established - still show banner but user needs to login
        console.log('⚠️ Session not established after verification, showing banner anyway');
        window.history.replaceState(null, '', window.location.pathname);
        this.showEmailVerifiedBanner();
        // Continue to normal auth check below
      }

      const { data: { session } } = await this.supabase.auth.getSession();

      if (session) {
        this.user = session.user;
        console.log('✅ User authenticated:', this.user.email);

        // Try to restore Airtable record ID from localStorage first
        const cachedAirtableId = localStorage.getItem('airtable_record_id');
        if (cachedAirtableId) {
          this.user.airtable_record_id = cachedAirtableId;
          console.log('🔄 Restored Airtable record ID from cache:', cachedAirtableId);
        }

        // Sync user to Airtable (will update the cached ID if needed).
        //
        // Same reasoning as the onAuthStateChange handler below, and this is
        // the path a plain page load actually takes: getSession() finds the
        // stored session, the record id has just been restored from
        // localStorage above, and the sync would only write that same value
        // back. Awaiting it held up updateAuthState and everything keyed off
        // it — measured live, selira-get-companion-gallery started 2ms after
        // the sync finished, every time, because it was waiting for exactly
        // this. The sync's writes still happen; they just no longer gate the UI.
        //
        // Without a cached id the page needs the one the sync creates, so that
        // path still waits.
        const syncing = this.syncUserToAirtable(this.user).catch(function (e) {
          console.warn('⚠️ background user sync failed:', e && e.message);
        });
        if (!cachedAirtableId) await syncing;

        this.updateAuthState(true);

        // Warm the backend moderation cache with a lightweight ban check.
        // Runs once per tab-session in the background — doesn't block page render.
        // If the user IS banned, redirect them to the restricted page from any page.
        // One request for credits, plan, ban and age-verification state, in
        // the background. Everything below that used to fetch its own copy of
        // the same Users row now reads from this instead (see seliraSession at
        // the bottom of this file).
        if (window.seliraSession) window.seliraSession.prime();
        this.warmBanStatusCheck(this.user.email);
      } else {
        console.log('👤 User not authenticated');
        this.updateAuthState(false);
      }

      // Listen for auth state changes
      this.supabase.auth.onAuthStateChange(async (event, session) => {
        console.log('🔄 Auth state changed:', event);

        // Check if this is a signup that needs email verification
        if (session && event === 'SIGNED_UP' && !session.user.email_confirmed_at) {
          console.log('📧 Signup requires email verification - not logging user in');
          // Don't log the user in - they need to verify email first
          this.user = null;
          this.updateAuthState(false);
          return;
        }

        // Handle password recovery - show password reset modal
        if (event === 'PASSWORD_RECOVERY') {
          console.log('🔑 Password recovery event detected - showing reset modal');
          this.showPasswordResetModal();
          return;
        }

        // Sync on sign-in events OR whenever there's a session but no Airtable record yet
        // This catches Google OAuth race conditions where SIGNED_IN event may be missed
        const hasAirtableRecord = !!localStorage.getItem('airtable_record_id');
        const needsSync = session && (
          event === 'SIGNED_IN' ||
          event === 'USER_UPDATED' ||
          !hasAirtableRecord  // Always sync if no record, regardless of event type
        );

        if (needsSync) {
          this.user = session.user;

          // Supabase raises SIGNED_IN again every time it restores a session,
          // so this runs on every page load, not just on an actual login — the
          // reengagement_count reset below depends on that and must keep
          // happening. What must NOT keep happening is the whole logged-in UI
          // waiting for it: measured live at 906ms, 2002ms and 3618ms, and it
          // can be seconds longer still, because syncUserToAirtable retries
          // twice with 1s and 2s pauses before giving up.
          //
          // For a returning visitor the response carries nothing the page does
          // not already have — airtable_record_id is in localStorage, which is
          // exactly what the sync would write back. So restore it and let the
          // sync run behind the UI. Every write it performs (SupabaseID, the
          // reengagement_count reset, referrer, geo, terms version, daily
          // credit state) still happens, on the same schedule as before; only
          // the waiting is gone.
          //
          // First login is different: there is no cached id, the page genuinely
          // needs the one the sync creates, and that path still awaits.
          const cachedRecordId = localStorage.getItem('airtable_record_id');
          if (cachedRecordId) this.user.airtable_record_id = cachedRecordId;

          // Never rejects — it swallows its own failures after retrying — but
          // guarded anyway so a future change cannot turn this into an
          // unhandled rejection.
          const syncing = this.syncUserToAirtable(this.user).catch(function (e) {
            console.warn('⚠️ background user sync failed:', e && e.message);
          });
          if (!cachedRecordId) await syncing;

          this.updateAuthState(true);

          // Redirect to /create if there's a pending companion (e.g. Google OAuth landed on wrong page)
          if (!window.location.pathname.includes('/create')) {
            try {
              const pendingJson = localStorage.getItem('pending_companion');
              if (pendingJson) {
                const pending = JSON.parse(pendingJson);
                if (pending.savedAt && (Date.now() - pending.savedAt) < 30 * 60 * 1000) {
                  console.log('🔄 Pending companion found after login, redirecting to /create...');
                  window.location.href = '/create';
                  return;
                }
              }
            } catch (e) {}
          }
        } else if (session) {
          // Session exists and already synced — just restore state
          this.user = session.user;
          const airtableRecordId = localStorage.getItem('airtable_record_id');
          if (airtableRecordId) {
            this.user.airtable_record_id = airtableRecordId;
            console.log('🔄 Restored Airtable record ID from localStorage:', airtableRecordId);
          }
          this.updateAuthState(true);
        } else {
          this.user = null;
          this.updateAuthState(false);
        }
      });

    } catch (error) {
      console.error('❌ Auth check failed:', error);
      this.updateAuthState(false);
    }
  }

  async syncUserToAirtable(user) {
    const maxRetries = 3;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🔄 Syncing user to Airtable (attempt ${attempt}/${maxRetries}):`, {
          email: user.email,
          supabase_id: user.id
        });

        // Read attribution data captured on first page load. localStorage so
        // it survives the OAuth roundtrip (sessionStorage gets cleared and we
        // were ending up with everyone tagged as accounts.google.com).
        const referrer = localStorage.getItem('initial_referrer') || sessionStorage.getItem('initial_referrer') || document.referrer || null;
        const landingPage = localStorage.getItem('initial_landing_page') || null;
        // signup_page = the page on which the user clicked Register / opened
        // the auth modal. Different from landing_page (= first ever URL on
        // selira). Captured at click-time by captureSignupPage() so OAuth
        // roundtrips don't lose it. Sync-fn only writes it on user CREATE,
        // so subsequent logins won't overwrite the original signup context.
        const signupPage = localStorage.getItem('initial_signup_page') || null;

        // FirstPromoter tracking ID from cookie (set by fpr.js when user clicked a referral link)
        const fpTidMatch = document.cookie.match(/_fprom_tid=([^;]+)/);
        const fpTid = fpTidMatch ? decodeURIComponent(fpTidMatch[1]) : null;

        // FirstPromoter referral ID from sessionStorage (captured on first page load with ?fpr=...)
        // This is a fallback for when the cookie isn't readable (incognito Safari ITP, etc.)
        const fpRefId = sessionStorage.getItem('fpr_ref_id') || localStorage.getItem('fpr_ref_id') || null;

        // Rewards referral code (?ref=recXXX) captured first-touch on landing.
        const refCode = localStorage.getItem('selira_ref_code') || null;

        // A/B buckets for the two 18+ gate language tests (age-verification.js).
        // Both are assigned at the gate, before signup, so they have to travel
        // with the user rather than being derivable from their ID. Without them
        // an arm can only be measured up to signup, not through to
        // chat / gens / paid — which is the whole question each test asks.
        //   selira_ab_locale     — picker shown at all (treatment/control)
        //   selira_ab_autolocale — picker vs. automatic (picker/auto)
        // The second one used to be dropped here entirely, so the picker-vs-auto
        // test ran for a day and a half with no way to read its outcome.
        const abLocale = localStorage.getItem('selira_ab_locale') || null;
        const abAutoLocale = localStorage.getItem('selira_ab_autolocale') || null;

        const syncData = {
          supabase_id: user.id,
          email: user.email,
          name: user.user_metadata?.name || user.user_metadata?.full_name || user.email.split('@')[0],
          referrer: referrer,
          ...(landingPage && { landing_page: landingPage }),
          ...(signupPage && { signup_page: signupPage }),
          ...(abLocale && { ab_locale: abLocale }),
          ...(abAutoLocale && { ab_autolocale: abAutoLocale }),
          ...(fpTid && { fp_tid: fpTid }),
          ...(fpRefId && { fp_ref_id: fpRefId }),
          ...(refCode && { ref: refCode })
        };

        if (attempt === 1) {
          console.log('📊 Sync data with referrer:', { ...syncData, referrer: referrer || 'none', landing_page: landingPage || 'none' });
        }

        // Include the access token so the backend can verify identity (needed
        // when re-linking an email whose row carries a different old SupabaseID;
        // the sync endpoint refuses that rebind without proof of ownership).
        let _syncToken = null;
        try {
          const { data: { session: _s } } = await this.supabase.auth.getSession();
          _syncToken = _s?.access_token || null;
        } catch (_) {}

        const response = await fetch('/.netlify/functions/supabase-user-sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(_syncToken && { 'Authorization': `Bearer ${_syncToken}` })
          },
          body: JSON.stringify(syncData)
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(`User sync failed: ${result.error || 'Unknown error'}`);
        }

        console.log('✅ User synced to Airtable:', result);

        // Store Airtable record ID in user object for image usage tracking
        if (result.user_id) {
          this.user.airtable_record_id = result.user_id;
          // Also store in localStorage for persistence
          localStorage.setItem('airtable_record_id', result.user_id);
          console.log('💾 Stored Airtable record ID in user object and localStorage:', result.user_id);
        }

        // Store terms_accepted_version for terms popup check
        if (result.terms_accepted_version !== undefined) {
          this.user.terms_accepted_version = result.terms_accepted_version;
          localStorage.setItem('terms_accepted_version', result.terms_accepted_version || '');
          console.log('📋 Stored terms_accepted_version:', result.terms_accepted_version);
        }

        // Sync daily credit state from server (prevents popup after re-login on the same UTC day).
        // RACE GUARD: the claim fetch is fire-and-forget, so a user who claims on /index
        // and navigates to /chat seconds later can hit this sync BEFORE Airtable has
        // recorded the claim. We must not overwrite the optimistic local "today" with
        // either null OR a stale older date returned by the server — both would cause
        // the popup to fire again on the next page (the bug we kept hitting).
        // YYYY-MM-DD strings sort lexicographically the same as chronologically, so a
        // simple < compare is safe.
        var _localDaily = localStorage.getItem('daily_credit_date');
        if (result.daily_credit_date) {
          var serverDate = String(result.daily_credit_date).slice(0, 10);
          // Only adopt the server's date if it's newer than (or equal to) what we
          // already have locally. Older server data = stale read mid-propagation.
          if (!_localDaily || _localDaily < serverDate) {
            localStorage.setItem('daily_credit_date', serverDate);
          }
        } else {
          // Server says no claim. Only clear local if local isn't today — the user
          // may have claimed in this very session and the write hasn't landed yet.
          var _todayUTC = new Date().toISOString().slice(0, 10);
          if (_localDaily !== _todayUTC) {
            localStorage.removeItem('daily_credit_date');
          }
        }
        localStorage.setItem('daily_credit_used', result.daily_credit_used ? '1' : '0');

        // Sync plan — used to gate free-only features like the daily-credit banner
        if (result.plan) {
          localStorage.setItem('user_plan', result.plan);
        }

        // Sync signup date from server (kept for analytics / future gating)
        if (result.signup_date) {
          localStorage.setItem('user_signup_date', result.signup_date);
        }

        // Clear stuck "new signup" flag for returning users. The flag may have been
        // set incorrectly on past OAuth logins (PKCE ?code= falsely matched the
        // email-verification detector) and is otherwise only cleared when the
        // welcome popup is actually dismissed.
        if (result.action === 'updated') {
          localStorage.removeItem('selira_new_signup');
        }

        return result; // Success — return sync result so callers can branch on action

      } catch (error) {
        console.error(`❌ User sync attempt ${attempt}/${maxRetries} failed:`, error);

        if (attempt < maxRetries) {
          // Wait before retrying: 1s, 2s
          const delay = attempt * 1000;
          console.log(`⏳ Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        } else {
          console.error('❌ User sync to Airtable failed after all retries');
          // Don't block login flow even if sync fails
        }
      }
    }
  }

  createModal(mode = 'login') {
    console.log('🔧 Creating Supabase modal with mode:', mode);

    if (document.getElementById('auth0-modal')) {
      document.getElementById('auth0-modal').remove();
    }

    const modal = document.createElement('div');
    modal.id = 'auth0-modal'; // Keep same ID for CSS compatibility
    modal.className = 'auth0-modal-overlay';
    // The submit handler reads the mode from here. It used to look for 'Join' in
    // the title, but the i18n runtime translates the title ('Word lid van Selira
    // AI'), so on every non-English page a signup ran as a LOGIN and failed with
    // "Invalid email or password".
    modal.dataset.mode = mode === 'signup' ? 'signup' : 'login';

    const isSignup = mode === 'signup';
    const title = isSignup ? 'Join GrinDroid' : 'Welcome Back';
    const subtitle = isSignup
      ? 'Sign up free and get 4 image credits on the house ✨'
      : 'Connect with your AI companions';

    modal.innerHTML = `
      <div class="auth0-modal-content">
        <button class="auth0-modal-close" aria-label="Close">&times;</button>

        <div class="auth0-modal-header">
          <div class="auth0-logo">
            <span class="logo-icon"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg></span>
            <h2>${title}</h2>
          </div>
          <p class="auth0-subtitle">${subtitle}</p>
        </div>

        <div class="auth0-modal-body">
          <!-- Social Login Options -->
          <div class="auth0-social-buttons">
            <button class="auth0-social-btn auth0-google-btn" data-provider="google">
              <svg class="social-icon" width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/>
                <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/>
                <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/>
                <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571.001-.001.002-.001.003-.002l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/>
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>

          <!-- Divider -->
          <div class="auth0-divider">
            <span>or</span>
          </div>

          <!-- Email/Password Form -->
          <form class="auth0-form" id="auth0-form">
            <div class="auth0-input-group">
              <input
                type="email"
                id="auth0-email"
                class="auth0-input"
                placeholder="Email address"
                required
              >
            </div>

            <div class="auth0-input-group">
              <input
                type="password"
                id="auth0-password"
                class="auth0-input"
                placeholder="Password (min 8 characters)"
                minlength="8"
                required
              >
            </div>

            ${!isSignup ? `
              <div class="auth0-forgot-password">
                <a href="#" class="auth0-forgot-link" onclick="openMagicLinkModal(event)">Sign in with Magic Link</a>
                <span class="auth0-link-separator">•</span>
                <a href="#" class="auth0-forgot-link" onclick="openForgotPasswordModal(event)">Forgot password?</a>
              </div>
            ` : ''}

            <button type="submit" class="auth0-submit-btn">
              <span class="btn-text">${isSignup ? 'Create Account' : 'Sign In'}</span>
              <div class="btn-loader" style="display: none;">
                <div class="spinner"></div>
              </div>
            </button>
          </form>

          <!-- Terms Notice -->
          <div class="auth0-terms">
            By ${isSignup ? 'signing up' : 'continuing'}, you agree to our
            <a href="/terms-and-conditions.html" target="_blank">Terms of Service</a>
            and
            <a href="/privacy-policy.html" target="_blank">Privacy Policy</a>
          </div>

          <!-- Switch Mode Links -->
          <div class="auth0-switch-mode" style="display: block !important; visibility: visible !important;">
            ${isSignup ? `
              Already have an account?
              <a href="#" class="auth0-switch-link" onclick="switchToLogin(event)">Login here</a>
            ` : `
              Don't have an account?
              <a href="#" class="auth0-switch-link" onclick="switchToSignup(event)">Sign up here</a>
            `}
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    this.attachModalEvents();
  }

  attachModalEvents() {
    const modal = document.getElementById('auth0-modal');
    const closeBtn = modal.querySelector('.auth0-modal-close');
    const form = modal.querySelector('#auth0-form');
    const socialBtns = modal.querySelectorAll('.auth0-social-btn');

    // Close modal events
    closeBtn.addEventListener('click', () => this.closeModal());
    modal.addEventListener('click', (e) => {
      if (e.target === modal) this.closeModal();
    });

    // Social login buttons
    socialBtns.forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        const provider = btn.dataset.provider;
        await this.loginWithSocial(provider);
      });
    });

    // Email/Password form
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleEmailPasswordSubmit();
    });

    // ESC key to close
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        this.closeModal();
      }
    });
  }

  async loginWithSocial(provider) {
    try {
      console.log(`🔄 Logging in with ${provider}...`);

      // Capture signup_page before OAuth redirect. No-op if already set (an
      // existing user logging in won't lose their original signup_page).
      if (typeof window.captureSignupPage === 'function') window.captureSignupPage();

      const { error } = await this.supabase.auth.signInWithOAuth({
        provider: provider,
        options: {
          redirectTo: window.location.origin + window.location.pathname + window.location.search,
          queryParams: {
            prompt: 'select_account' // Force Google account picker
          }
        }
      });

      if (error) throw error;

    } catch (error) {
      console.error(`❌ ${provider} login failed:`, error);
      this.showError(`Failed to login with ${provider}. Please try again.`);
    }
  }

  async handleEmailPasswordSubmit() {
    const email = document.getElementById('auth0-email').value;
    const password = document.getElementById('auth0-password').value;

    // Validate password length
    if (password.length < 8) {
      this.showError('Password must be at least 8 characters long.');
      return;
    }

    // Detect if we're in signup mode
    const isSignupMode = document.getElementById('auth0-modal')?.dataset.mode === 'signup';

    this.setLoading(true);

    try {
      console.log(`🔄 ${isSignupMode ? 'Creating account' : 'Logging in'} for:`, email);

      let result;

      if (isSignupMode) {
        // Capture signup_page just before submitting. localStorage so it
        // survives the magic-link verification roundtrip.
        if (typeof window.captureSignupPage === 'function') window.captureSignupPage();
        // Sign up redirect. A guest who just created a companion
        // (guest_companion_slug set) is sent to /my-companions as the
        // email-verify LANDING — a stable allowlisted page. From there the
        // updateAuthState claim-block immediately hops to /chat?char=<slug> so
        // the final destination is the companion's chat (consistent with login,
        // chat-signup and the create-flow). We can't point emailRedirectTo
        // straight at /chat?char=<slug> because Supabase strips the query string
        // off it. Everyone else returns to the page they signed up on.
        let signupRedirect;
        try {
          signupRedirect = localStorage.getItem('guest_companion_slug')
            ? (window.location.origin + '/my-companions')
            : (window.location.origin + window.location.pathname + window.location.search);
        } catch (_) {
          signupRedirect = window.location.origin + window.location.pathname + window.location.search;
        }
        result = await this.supabase.auth.signUp({
          email: email,
          password: password,
          options: {
            emailRedirectTo: signupRedirect
          }
        });
      } else {
        // Log in
        result = await this.supabase.auth.signInWithPassword({
          email: email,
          password: password
        });
      }

      const { data, error } = result;

      if (error) throw error;

      // For signup: Check if email already exists by examining identities array
      // Supabase doesn't always return an error for duplicate emails (security feature)
      // But we can detect it by checking if identities array is empty
      if (isSignupMode && data.user && (!data.user.identities || data.user.identities.length === 0)) {
        this.setLoading(false);
        this.showError('This email is already registered. Please log in instead or use a different email.');
        console.log('❌ Duplicate email detected - identities array is empty');
        return;
      }

      // For login: Check if email is verified
      if (!isSignupMode && data.user && !data.user.email_confirmed_at) {
        this.setLoading(false);
        this.showError('Please verify your email address first. Check your inbox for the verification link.');
        return;
      }

      console.log('✅ Authentication successful:', data.user.email);

      this.user = data.user;

      // Sync user to Airtable FIRST (even before email verification)
      // This ensures the user exists in Airtable immediately after signup
      const syncResult = await this.syncUserToAirtable(this.user);
      const isNewUser = syncResult && syncResult.action === 'created';

      // For signup: Check if email verification is required
      if (isSignupMode && !data.user.email_confirmed_at) {
        this.setLoading(false);
        this.showVerificationMessage(
          'Account created! Please check your email to verify your account before logging in.',
          email
        );
        console.log('📧 Email verification required - user needs to check inbox');
        return;
      }

      // Track registration event for Facebook Pixel — only when sync confirms
      // a brand-new Airtable record. Guards against the edge case where the
      // signup form is reused with an email that already exists.
      if (isSignupMode && isNewUser) {
        localStorage.setItem('just_registered', 'true');
        // Trigger milestone celebration on first chat landing for new users
        localStorage.setItem('selira_show_milestone_on_chat', '1');
        // Mark as brand-new signup so the "Welcome to GrinDroid" 4-credit
        // popup fires (instead of the daily 1-credit variant). Cleared once
        // the welcome popup is dismissed or its credits are claimed.
        localStorage.setItem('selira_new_signup', '1');
        window.dispatchEvent(new CustomEvent('supabase-registration-complete', {
          detail: { email: data.user.email }
        }));
        console.log('📊 Registration event dispatched for tracking');
      }

      // Update UI
      this.updateAuthState(true);
      this.closeModal();
      this.setLoading(false);

      // Show success message only for signup
      if (isSignupMode) {
        this.showSuccess('Account created successfully! 🎉');
      }

    } catch (error) {
      console.error('❌ Email/password authentication failed:', error);
      this.setLoading(false);

      // Show user-friendly error
      const errorMsg = error.message.toLowerCase();
      if (errorMsg.includes('rate limit') || errorMsg.includes('too many')) {
        this.showError('Too many signup attempts. Please try again in a few minutes, or use Google login instead.');
      } else if (errorMsg.includes('invalid') || errorMsg.includes('incorrect')) {
        this.showError('Invalid email or password. Please try again.');
      } else if (errorMsg.includes('already') || errorMsg.includes('exists')) {
        this.showError('This email is already registered. Try logging in instead.');
      } else if (errorMsg.includes('weak') || errorMsg.includes('password')) {
        this.showError('Password must be at least 8 characters.');
      } else {
        this.showError(error.message || 'Authentication failed. Please try again.');
      }
    }
  }

  showSuccess(message) {
    const successDiv = document.createElement('div');
    successDiv.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: linear-gradient(135deg, #ce93d8 0%, #ec4899 100%);
      color: white;
      padding: 16px 24px;
      border-radius: 12px;
      font-size: 14px;
      font-weight: 600;
      z-index: 10000;
      box-shadow: 0 4px 12px rgba(206, 147, 216, 0.3);
    `;
    successDiv.textContent = message;
    document.body.appendChild(successDiv);

    setTimeout(() => {
      successDiv.remove();
    }, 3000);
  }

  showVerificationMessage(message, email) {
    // Remove existing messages
    const existingError = document.querySelector('.auth0-error');
    const existingSuccess = document.querySelector('.auth0-success');
    if (existingError) existingError.remove();
    if (existingSuccess) existingSuccess.remove();

    // Create verification message with email info
    const verificationDiv = document.createElement('div');
    verificationDiv.className = 'auth0-success';
    verificationDiv.style.textAlign = 'left';
    verificationDiv.innerHTML = `
      <div style="text-align: center; margin-bottom: 12px;">
        <span style="font-size: 32px;">📧</span>
      </div>
      <strong style="display: block; margin-bottom: 8px; text-align: center;">Check Your Email</strong>
      <p style="margin: 0 0 12px 0; font-size: 13px; text-align: center;">We sent a verification link to:</p>
      <p style="margin: 0 0 12px 0; font-weight: 600; color: #ce93d8; text-align: center;">${email}</p>
      <p style="margin: 0 0 8px 0; font-size: 12px; color: #b3b3b3; text-align: center;">Click the link in the email to verify your account, then come back to login.</p>
      <p style="margin: 0; font-size: 11px; color: #888; text-align: center;">Can't find it? Check your spam or junk folder.</p>
    `;

    const form = document.querySelector('.auth0-form');
    form?.insertBefore(verificationDiv, form.firstChild);

    // Don't auto-remove - let user read it
  }

  setLoading(loading) {
    const submitBtn = document.querySelector('.auth0-submit-btn');
    const btnText = submitBtn?.querySelector('.btn-text');
    const btnLoader = submitBtn?.querySelector('.btn-loader');

    if (loading) {
      btnText.style.display = 'none';
      btnLoader.style.display = 'flex';
      submitBtn.disabled = true;
    } else {
      btnText.style.display = 'block';
      btnLoader.style.display = 'none';
      submitBtn.disabled = false;
    }
  }

  showError(message) {
    const existingError = document.querySelector('.auth0-error');
    if (existingError) {
      existingError.remove();
    }

    const errorDiv = document.createElement('div');
    errorDiv.className = 'auth0-error';
    errorDiv.textContent = message;

    const form = document.querySelector('.auth0-form');
    form?.insertBefore(errorDiv, form.firstChild);

    setTimeout(() => {
      errorDiv.remove();
    }, 5000);
  }

  openModal(mode = 'login') {
    // Prevent opening modal if already open (debounce)
    if (this.isOpen) {
      console.log('⚠️ Modal already open, ignoring duplicate openModal call');
      return;
    }

    this.createModal(mode);
    const modal = document.getElementById('auth0-modal');

    this.isOpen = true;
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';

    setTimeout(() => {
      document.getElementById('auth0-email')?.focus();
    }, 100);
  }

  closeModal() {
    const modal = document.getElementById('auth0-modal');
    if (modal) {
      this.isOpen = false;
      modal.style.display = 'none';
      document.body.style.overflow = '';
    }
  }

  async logout() {
    try {
      await this.supabase.auth.signOut();
      this.user = null;
      this.updateAuthState(false);
      console.log('✅ User logged out successfully');
      window.location.href = '/';
    } catch (error) {
      console.error('❌ Logout failed:', error);
    }
  }

  updateAuthState(isAuthenticated) {
    console.log('🔄 Updating auth state:', { isAuthenticated, user: this.user });

    const navMenu = document.querySelector('.nav-menu') || document.querySelector('.user-actions');
    const mobileMenu = document.querySelector('.mobile-menu');

    if (isAuthenticated && this.user) {
      this.updateDesktopNav(navMenu, true);
      this.updateMobileNav(mobileMenu, true);
      this.updateSidebarNav(true);
    } else {
      this.updateDesktopNav(navMenu, false);
      this.updateMobileNav(mobileMenu, false);
      this.updateSidebarNav(false);
    }

    // Make navigation visible now that auth state is determined
    if (navMenu) navMenu.style.visibility = 'visible';
    if (mobileMenu) mobileMenu.style.visibility = 'visible';

    // Store auth state
    if (isAuthenticated && this.user) {
      localStorage.setItem('user_email', this.user.email);
      localStorage.setItem('user_uid', this.user.id);
      localStorage.setItem('user_name', this.user.user_metadata?.name || this.user.email.split('@')[0]);

      localStorage.setItem('user', JSON.stringify({
        email: this.user.email,
        sub: this.user.id,
        supabase_id: this.user.id,
        airtable_record_id: this.user.airtable_record_id,
        name: this.user.user_metadata?.name || this.user.email.split('@')[0]
      }));

      // New signup flow: claim a guest-created (ownerless) companion now that
      // the user has an account. Fires globally (any landing page — chat,
      // /my-companions, …), idempotent, and retries for the Airtable user-sync
      // race. The backend also backfills the companion's anonymous create-gen
      // row with the real email. Clears the key on success.
      try {
        var _gslug = localStorage.getItem('guest_companion_slug');
        if (_gslug) {
          var _gEmail = this.user.email;
          var _gSid = this.user.id;
          var _gAtt = 0;
          var _gClaim = function() {
            _gAtt++;
            fetch('/.netlify/functions/selira-claim-guest-companion', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ slug: _gslug, email: _gEmail, supabase_id: _gSid })
            }).then(function(r){ return r.json(); }).then(function(d){
              if (d && d.ok && (d.claimed || d.alreadyOwned)) {
                localStorage.removeItem('guest_companion_slug');
                console.log('✅ Guest companion claimed:', d);
              } else if (_gAtt < 4) { setTimeout(_gClaim, 2000); }
            }).catch(function(){ if (_gAtt < 4) setTimeout(_gClaim, 2000); });
          };
          _gClaim();

          // Config-independent landing: send the guest to the CHAT of the
          // companion they just made — same destination as the create-flow and
          // email-verify roundtrip, so login / chat-signup / email-verify all
          // land consistently on /chat?char=<slug> (not /my-companions).
          // Supabase only honours emailRedirectTo if the URL is allowlisted, so
          // this client-side hop guarantees the right landing regardless. The
          // claim re-fires wherever updateAuthState runs (idempotent), so a hop
          // mid-claim is safe. Skip the hop when we're ALREADY on that
          // companion's chat (the chat signup-wall case — just stay put).
          try {
            var _chatTarget = window.location.origin + '/chat?char=' + encodeURIComponent(_gslug);
            var _alreadyOnThisChat = /\/chat(\.html)?$/.test(window.location.pathname) &&
                (new URLSearchParams(window.location.search).get('char') === _gslug);
            if (!_alreadyOnThisChat && !sessionStorage.getItem('guest_redirect_done')) {
              sessionStorage.setItem('guest_redirect_done', '1'); // at most once per session — no repeat bounces if the claim lags
              setTimeout(function() {
                window.location.href = _chatTarget;
              }, 800);
            }
          } catch (_) {}
        }
      } catch (_) {}
    } else {
      localStorage.removeItem('user_email');
      localStorage.removeItem('user_uid');
      localStorage.removeItem('user_name');
      localStorage.removeItem('user');
      localStorage.removeItem('airtable_record_id');
    }

    window.dispatchEvent(new CustomEvent('auth-state-changed', {
      detail: { isAuthenticated, user: this.user }
    }));
  }

  updateDesktopNav(navMenu, isAuthenticated) {
    if (!navMenu) return;

    const allLoginBtns = navMenu.querySelectorAll('.login-btn');
    const allSignupBtns = navMenu.querySelectorAll('.signup-btn');

    let loginBtn = null;
    let signupBtn = null;

    allLoginBtns.forEach(btn => {
      if (!btn.closest('.mobile-header')) {
        loginBtn = btn;
      }
    });

    allSignupBtns.forEach(btn => {
      if (!btn.closest('.mobile-header')) {
        signupBtn = btn;
      }
    });

    if (isAuthenticated) {
      // Replace login/register with Valentine's sale banner
      if (loginBtn) {
        loginBtn.style.display = 'none';
      }
      if (signupBtn) {
        signupBtn.style.display = 'none';
      }

      // Add sale banner if not already present — same compact pill style
      // as the pricing page so the banner reads identical everywhere.
      if (!navMenu.querySelector('.nav-sale-banner')) {
        const banner = document.createElement('a');
        banner.href = '/pricing';
        banner.className = 'nav-sale-banner';
        banner.style.cssText = 'background:linear-gradient(135deg,#ec4899 0%,#a855f7 100%);border-radius:8px;padding:6px 14px;display:inline-flex;align-items:center;gap:8px;box-shadow:0 4px 20px rgba(236,72,153,0.4);color:white;text-decoration:none;white-space:nowrap;align-self:center;width:fit-content;';
        banner.innerHTML = `
          <span style="font-size:14px;line-height:1;flex-shrink:0;">🍂</span>
          <span data-i18n-skip style="font-family:'Playfair Display',serif;font-size:12px;font-weight:700;">Autumn Sale</span>
          <span class="nav-sale-timer" style="font-size:11px;opacity:0.9;font-variant-numeric:tabular-nums;"></span>
        `;
        navMenu.appendChild(banner);
        // Per-session 60-min countdown. This branch only fires for
        // authenticated users (auth state confirmed via Supabase). Shares the
        // selira_spring_session_end key with the eager-render path so the
        // counter doesn't jump when the post-auth render swaps the banner in.
        var SESSION_KEY = 'selira_spring_session_end';
        function getPersonalEnd() {
          var stored = sessionStorage.getItem(SESSION_KEY);
          if (stored) {
            var n = parseInt(stored, 10);
            if (!isNaN(n) && n > Date.now()) return new Date(n);
          }
          var ts = Date.now() + 60 * 60 * 1000;
          try { sessionStorage.setItem(SESSION_KEY, String(ts)); } catch (e) {}
          return new Date(ts);
        }
        var endDate = getPersonalEnd();
        var timerContainer = banner.querySelector('.nav-sale-timer');
        var tickInterval2 = null;
        function updateNavSaleTimer() {
          var diff = endDate - new Date();
          var d, h, m, s;
          if (diff <= 0) {
            d = h = m = s = 0;
            if (tickInterval2) { clearInterval(tickInterval2); tickInterval2 = null; }
          } else {
            d = Math.floor(diff / 86400000);
            h = Math.floor((diff % 86400000) / 3600000);
            m = Math.floor((diff % 3600000) / 60000);
            s = Math.floor((diff % 60000) / 1000);
          }
          timerContainer.textContent = '· ' + d + 'd ' + h + 'h ' + m + 'm ' + s + 's left';
        }
        updateNavSaleTimer();
        tickInterval2 = setInterval(updateNavSaleTimer, 1000);
      }

    } else {
      // Remove sale banner if present (will be added by HTML in sidebar instead)
      const existingBanner = navMenu.querySelector('.nav-sale-banner');
      if (existingBanner) existingBanner.remove();

      if (loginBtn) {
        loginBtn.href = '#';
        loginBtn.textContent = 'Login';
        loginBtn.onclick = (e) => {
          e.preventDefault();
          this.openModal('login');
          return false;
        };
        loginBtn.style.background = 'transparent';
        loginBtn.style.color = 'rgba(255, 255, 255, 0.8)';
        loginBtn.style.display = '';
      }

      if (signupBtn) {
        signupBtn.style.display = '';
        signupBtn.textContent = signupBtn.getAttribute('data-signup-text') || 'Register';
        if (!signupBtn.hasAttribute('data-no-auth-override')) {
          signupBtn.href = '#';
          signupBtn.onclick = (e) => {
            e.preventDefault();
            this.openModal('signup');
            return false;
          };
        }
      }
    }
  }

  updateMobileNav(mobileMenu, isAuthenticated) {
    const mobileHeader = document.querySelector('.mobile-header');
    const loginBtn = mobileHeader?.querySelector('.login-btn, .mobile-auth-btn');

    if (loginBtn) {
      if (isAuthenticated) {
        loginBtn.textContent = 'Deals';
        loginBtn.onclick = (e) => {
          e.preventDefault();
          window.location.href = '/pricing';
          return false;
        };
        loginBtn.style.background = 'linear-gradient(135deg, #ec4899 0%, #a855f7 100%)';
      } else {
        loginBtn.textContent = loginBtn.getAttribute('data-signup-text') || 'Register';
        if (!loginBtn.hasAttribute('data-no-auth-override')) {
          loginBtn.onclick = (e) => {
            e.preventDefault();
            this.openModal('signup');
            return false;
          };
        }
      }
    }
  }

  updateSidebarNav(isAuthenticated) {
    const profileNavItem = document.getElementById('profileNavItem');
    const sidebarAuthButtons = document.getElementById('sidebarAuthButtons');

    if (isAuthenticated) {
      if (profileNavItem) profileNavItem.style.display = 'flex';
      if (sidebarAuthButtons) sidebarAuthButtons.style.display = 'none';
    } else {
      if (profileNavItem) profileNavItem.style.display = 'none';
      if (sidebarAuthButtons) sidebarAuthButtons.style.display = 'flex';
    }
  }

  isAuthenticated() {
    return !!this.user;
  }

  getUser() {
    return this.user;
  }

  async getUserToken() {
    const { data: { session } } = await this.supabase.auth.getSession();
    return session?.access_token;
  }

  async openForgotPasswordModal() {
    this.closeModal();

    const modal = document.createElement('div');
    modal.id = 'auth0-forgot-password-modal';
    modal.className = 'auth0-modal-overlay';

    modal.innerHTML = `
      <div class="auth0-modal-content">
        <button class="auth0-modal-close" aria-label="Close">&times;</button>

        <div class="auth0-modal-header">
          <div class="auth0-logo">
            <span class="logo-icon">🔑</span>
            <h2>Reset Password</h2>
          </div>
          <p class="auth0-subtitle">Enter your email to receive a password reset link</p>
        </div>

        <div class="auth0-modal-body">
          <form class="auth0-form" id="auth0-forgot-password-form">
            <div class="auth0-input-group">
              <input
                type="email"
                id="auth0-forgot-email"
                class="auth0-input"
                placeholder="Email address"
                required
              >
            </div>

            <button type="submit" class="auth0-submit-btn">
              <span class="btn-text">Send Reset Link</span>
              <div class="btn-loader" style="display: none;">
                <div class="spinner"></div>
              </div>
            </button>
          </form>

          <div class="auth0-switch-mode" style="display: block !important; visibility: visible !important;">
            Remember your password?
            <a href="#" class="auth0-switch-link" onclick="switchToLogin(event)">Login here</a>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const closeBtn = modal.querySelector('.auth0-modal-close');
    const form = modal.querySelector('#auth0-forgot-password-form');

    closeBtn.addEventListener('click', () => {
      modal.remove();
      document.body.style.overflow = '';
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.remove();
        document.body.style.overflow = '';
      }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleForgotPassword();
    });

    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';

    setTimeout(() => {
      document.getElementById('auth0-forgot-email')?.focus();
    }, 100);
  }

  async handleForgotPassword() {
    const email = document.getElementById('auth0-forgot-email').value;
    const submitBtn = document.querySelector('#auth0-forgot-password-form .auth0-submit-btn');
    const btnText = submitBtn?.querySelector('.btn-text');
    const btnLoader = submitBtn?.querySelector('.btn-loader');

    if (btnText && btnLoader && submitBtn) {
      btnText.style.display = 'none';
      btnLoader.style.display = 'flex';
      submitBtn.disabled = true;
    }

    try {
      console.log('🔄 Requesting password reset for:', email);

      const { error } = await this.supabase.auth.resetPasswordForEmail(email, {
        redirectTo: '/profile'
      });

      if (error) throw error;

      console.log('✅ Password reset link sent successfully');

      // Show success message
      const form = document.querySelector('#auth0-forgot-password-form');
      const successDiv = document.createElement('div');
      successDiv.className = 'auth0-success';
      successDiv.textContent = 'Check your email for the password reset link!';
      form?.insertBefore(successDiv, form.firstChild);

      // Reset button state after success
      if (btnText && btnLoader && submitBtn) {
        btnText.textContent = 'Link Sent!';
        btnText.style.display = 'block';
        btnLoader.style.display = 'none';
        submitBtn.disabled = true; // Keep disabled since link was sent
      }

    } catch (error) {
      console.error('❌ Forgot password failed:', error);

      if (btnText && btnLoader && submitBtn) {
        btnText.style.display = 'block';
        btnLoader.style.display = 'none';
        submitBtn.disabled = false;
      }

      const form = document.querySelector('#auth0-forgot-password-form');
      const errorDiv = document.createElement('div');
      errorDiv.className = 'auth0-error';
      errorDiv.textContent = error.message || 'Failed to send reset link. Please try again.';
      form?.insertBefore(errorDiv, form.firstChild);

      setTimeout(() => {
        errorDiv.remove();
      }, 5000);
    }
  }

  // Lightweight ban check: runs once per tab-session after the user is authenticated.
  // Two purposes:
  //   1. Warms the backend moderation cache so the first real chat message doesn't
  //      pay the ~500ms Airtable ban-status lookup.
  //   2. Redirects banned users immediately from any page they land on, instead of
  //      letting them hit /chat first and see the violation modal.
  // Result is cached in sessionStorage for 5 minutes to avoid repeat calls during
  // normal page navigation.
  async warmBanStatusCheck(email) {
    if (!email) return;
    const cacheKey = 'selira_ban_check';
    try {
      const cached = JSON.parse(sessionStorage.getItem(cacheKey) || '{}');
      if (cached.email === email && Date.now() - (cached.at || 0) < 5 * 60 * 1000) {
        // Already checked this session; trust the cached result
        if (cached.banned && !location.pathname.endsWith('/account-restricted.html')) {
          location.href = '/account-restricted.html';
        }
        return;
      }
    } catch {}

    try {
      // The bootstrap already carries is_banned from the same Users row; only
      // fall through to the moderation endpoint if it is unavailable.
      if (window.seliraSession && window.seliraSession.get) {
        try {
          const boot = await window.seliraSession.get();
          if (boot && boot.ban) {
            const bannedNow = !!boot.ban.is_banned;
            sessionStorage.setItem(cacheKey, JSON.stringify({ email, banned: bannedNow, at: Date.now() }));
            if (bannedNow && !location.pathname.endsWith('/account-restricted.html')) {
              window.location.href = '/account-restricted.html';
            }
            return;
          }
        } catch (_) { /* fall through to the direct check */ }
      }
      const resp = await fetch('/.netlify/functions/content-moderation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_email: email, user_id: this.user?.id || '', status_check_only: true }),
      });
      const banned = resp.status === 403;
      sessionStorage.setItem(cacheKey, JSON.stringify({ email, banned, at: Date.now() }));
      if (banned && !location.pathname.endsWith('/account-restricted.html')) {
        console.log('🚫 User is banned — redirecting to restricted page');
        location.href = '/account-restricted.html';
      }
    } catch (e) {
      // Fail open — don't block the user on a network hiccup.
      console.warn('⚠️ Ban status check failed (non-fatal):', e.message);
    }
  }

  showEmailVerifiedBanner() {
    // Remove any existing banner
    const existingBanner = document.getElementById('email-verified-banner');
    if (existingBanner) existingBanner.remove();

    const banner = document.createElement('div');
    banner.id = 'email-verified-banner';
    banner.innerHTML = `
      <div class="email-verified-content">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M9 12L11 14L15 10M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>Email verified successfully! Welcome to Selira.</span>
      </div>
    `;

    // Add styles
    const style = document.createElement('style');
    style.textContent = `
      #email-verified-banner {
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 10000;
        animation: slideDown 0.3s ease-out, fadeOut 0.3s ease-in 4.7s forwards;
      }
      .email-verified-content {
        display: flex;
        align-items: center;
        gap: 12px;
        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
        border: 1px solid #c9a0dc;
        border-radius: 12px;
        padding: 16px 24px;
        color: #fff;
        font-family: 'Inter', sans-serif;
        font-size: 15px;
        font-weight: 500;
        box-shadow: 0 4px 20px rgba(201, 160, 220, 0.3);
      }
      .email-verified-content svg {
        color: #c9a0dc;
        flex-shrink: 0;
      }
      @keyframes slideDown {
        from {
          opacity: 0;
          transform: translateX(-50%) translateY(-20px);
        }
        to {
          opacity: 1;
          transform: translateX(-50%) translateY(0);
        }
      }
      @keyframes fadeOut {
        from {
          opacity: 1;
        }
        to {
          opacity: 0;
        }
      }
    `;
    document.head.appendChild(style);
    document.body.appendChild(banner);

    // Remove banner after 5 seconds
    setTimeout(() => {
      banner.remove();
      style.remove();
    }, 5000);
  }

  showPasswordResetModal() {
    // Remove any existing modals
    const existingModal = document.getElementById('auth0-reset-password-modal');
    if (existingModal) existingModal.remove();

    const modal = document.createElement('div');
    modal.id = 'auth0-reset-password-modal';
    modal.className = 'auth0-modal-overlay';

    modal.innerHTML = `
      <div class="auth0-modal-content">
        <div class="auth0-modal-header">
          <div class="auth0-logo">
            <span class="logo-icon">🔑</span>
            <h2>Set New Password</h2>
          </div>
          <p class="auth0-subtitle">Enter your new password below</p>
        </div>

        <div class="auth0-modal-body">
          <form class="auth0-form" id="auth0-reset-password-form">
            <div class="auth0-input-group">
              <input
                type="password"
                id="auth0-new-password"
                class="auth0-input"
                placeholder="New password"
                minlength="6"
                required
              >
            </div>

            <div class="auth0-input-group">
              <input
                type="password"
                id="auth0-confirm-password"
                class="auth0-input"
                placeholder="Confirm new password"
                minlength="6"
                required
              >
            </div>

            <button type="submit" class="auth0-submit-btn">
              <span class="btn-text">Update Password</span>
              <div class="btn-loader" style="display: none;">
                <div class="spinner"></div>
              </div>
            </button>
          </form>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const form = modal.querySelector('#auth0-reset-password-form');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handlePasswordUpdate();
    });

    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';

    setTimeout(() => {
      document.getElementById('auth0-new-password')?.focus();
    }, 100);
  }

  async handlePasswordUpdate() {
    const newPassword = document.getElementById('auth0-new-password').value;
    const confirmPassword = document.getElementById('auth0-confirm-password').value;
    const submitBtn = document.querySelector('#auth0-reset-password-form .auth0-submit-btn');
    const btnText = submitBtn?.querySelector('.btn-text');
    const btnLoader = submitBtn?.querySelector('.btn-loader');
    const form = document.querySelector('#auth0-reset-password-form');

    // Remove existing error messages
    form?.querySelectorAll('.auth0-error').forEach(el => el.remove());

    // Validate passwords match
    if (newPassword !== confirmPassword) {
      const errorDiv = document.createElement('div');
      errorDiv.className = 'auth0-error';
      errorDiv.textContent = 'Passwords do not match';
      form?.insertBefore(errorDiv, form.firstChild);
      return;
    }

    // Validate password length
    if (newPassword.length < 6) {
      const errorDiv = document.createElement('div');
      errorDiv.className = 'auth0-error';
      errorDiv.textContent = 'Password must be at least 6 characters';
      form?.insertBefore(errorDiv, form.firstChild);
      return;
    }

    if (btnText && btnLoader && submitBtn) {
      btnText.style.display = 'none';
      btnLoader.style.display = 'flex';
      submitBtn.disabled = true;
    }

    try {
      console.log('🔄 Updating password...');

      const { error } = await this.supabase.auth.updateUser({
        password: newPassword
      });

      if (error) throw error;

      console.log('✅ Password updated successfully');

      // Show success message
      const successDiv = document.createElement('div');
      successDiv.className = 'auth0-success';
      successDiv.textContent = 'Password updated successfully!';
      form?.insertBefore(successDiv, form.firstChild);

      // Update button text
      if (btnText && btnLoader && submitBtn) {
        btnText.textContent = 'Success!';
        btnText.style.display = 'block';
        btnLoader.style.display = 'none';
      }

      // Close modal and redirect after delay
      setTimeout(() => {
        const modal = document.getElementById('auth0-reset-password-modal');
        if (modal) modal.remove();
        document.body.style.overflow = '';
        window.location.href = '/profile';
      }, 2000);

    } catch (error) {
      console.error('❌ Password update failed:', error);

      if (btnText && btnLoader && submitBtn) {
        btnText.style.display = 'block';
        btnLoader.style.display = 'none';
        submitBtn.disabled = false;
      }

      const errorDiv = document.createElement('div');
      errorDiv.className = 'auth0-error';
      errorDiv.textContent = error.message || 'Failed to update password. Please try again.';
      form?.insertBefore(errorDiv, form.firstChild);

      setTimeout(() => {
        errorDiv.remove();
      }, 5000);
    }
  }

  openMagicLinkModal() {
    this.closeModal();

    const modal = document.createElement('div');
    modal.id = 'auth0-magic-link-modal';
    modal.className = 'auth0-modal-overlay';

    modal.innerHTML = `
      <div class="auth0-modal-content">
        <button class="auth0-modal-close" aria-label="Close">&times;</button>

        <div class="auth0-modal-header">
          <div class="auth0-logo">
            <span class="logo-icon">✨</span>
            <h2>Magic Link</h2>
          </div>
          <p class="auth0-subtitle">Enter your email to receive a sign-in link</p>
        </div>

        <div class="auth0-modal-body">
          <form class="auth0-form" id="auth0-magic-link-form">
            <div class="auth0-input-group">
              <input
                type="email"
                id="auth0-magic-email"
                class="auth0-input"
                placeholder="Email address"
                required
              >
            </div>

            <button type="submit" class="auth0-submit-btn">
              <span class="btn-text">Send Magic Link</span>
              <div class="btn-loader" style="display: none;">
                <div class="spinner"></div>
              </div>
            </button>
          </form>

          <div class="auth0-switch-mode" style="display: block !important; visibility: visible !important;">
            Remember your password?
            <a href="#" class="auth0-switch-link" onclick="switchToLogin(event)">Login here</a>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const closeBtn = modal.querySelector('.auth0-modal-close');
    const form = modal.querySelector('#auth0-magic-link-form');

    closeBtn.addEventListener('click', () => {
      modal.remove();
      document.body.style.overflow = '';
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.remove();
        document.body.style.overflow = '';
      }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleMagicLink();
    });

    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';

    setTimeout(() => {
      document.getElementById('auth0-magic-email')?.focus();
    }, 100);
  }

  async handleMagicLink() {
    const email = document.getElementById('auth0-magic-email').value;
    const submitBtn = document.querySelector('#auth0-magic-link-form .auth0-submit-btn');
    const btnText = submitBtn?.querySelector('.btn-text');
    const btnLoader = submitBtn?.querySelector('.btn-loader');

    if (btnText && btnLoader && submitBtn) {
      btnText.style.display = 'none';
      btnLoader.style.display = 'flex';
      submitBtn.disabled = true;
    }

    try {
      console.log('🔄 Sending magic link to:', email);

      // Where the magic link lands. This was hardcoded to '/',
      // which is why signing in always dropped you on the live homepage no
      // matter which page you started from — and why signing in while testing
      // on localhost threw you onto production. Same rule the signup path
      // already uses: come back to the page the link was requested from.
      //
      // This one matters more than the sessionStorage hop below it: a magic
      // link is usually opened from a mail client, often in a different tab or
      // on a different device, and sessionStorage does not survive that.
      // emailRedirectTo is the only thing that does.
      let magicRedirect;
      try {
        magicRedirect = window.location.origin + window.location.pathname + window.location.search;
      } catch (_) {
        magicRedirect = window.location.origin;
      }
      const { error } = await this.supabase.auth.signInWithOtp({
        email: email,
        options: {
          emailRedirectTo: magicRedirect
        }
      });

      if (error) throw error;

      console.log('✅ Magic link sent successfully');

      // Show success message
      const form = document.querySelector('#auth0-magic-link-form');
      const successDiv = document.createElement('div');
      successDiv.className = 'auth0-success';
      successDiv.textContent = 'Check your email for the magic link! ✨';
      form?.insertBefore(successDiv, form.firstChild);

      // Reset button state after success
      if (btnText && btnLoader && submitBtn) {
        btnText.textContent = 'Link Sent!';
        btnText.style.display = 'block';
        btnLoader.style.display = 'none';
        submitBtn.disabled = true;
      }

    } catch (error) {
      console.error('❌ Magic link failed:', error);

      if (btnText && btnLoader && submitBtn) {
        btnText.style.display = 'block';
        btnLoader.style.display = 'none';
        submitBtn.disabled = false;
      }

      const form = document.querySelector('#auth0-magic-link-form');
      const errorDiv = document.createElement('div');
      errorDiv.className = 'auth0-error';
      errorDiv.textContent = error.message || 'Failed to send magic link. Please try again.';
      form?.insertBefore(errorDiv, form.firstChild);

      setTimeout(() => {
        errorDiv.remove();
      }, 5000);
    }
  }
}

// ===== SUPABASE MODAL STYLES (SELIRA THEME) =====
const SUPABASE_STYLES = `
<style>
.auth0-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: none;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.auth0-modal-overlay[style*="flex"] {
  opacity: 1;
}

.auth0-modal-content {
  background: linear-gradient(135deg, #1a1a1a 0%, #2a2a2a 100%);
  border: 1px solid #ce93d8;
  border-radius: 20px;
  padding: 24px;
  width: 90%;
  max-width: 380px;
  max-height: 95vh;
  overflow-y: auto;
  position: relative;
  transform: scale(0.9) translateY(20px);
  transition: all 0.3s ease;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
}

.auth0-modal-overlay[style*="flex"] .auth0-modal-content {
  transform: scale(1) translateY(0);
}

.auth0-modal-close {
  position: absolute;
  top: 20px;
  right: 20px;
  background: transparent;
  border: none;
  font-size: 24px;
  color: #b3b3b3;
  cursor: pointer;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s ease;
}

.auth0-modal-close:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
}

.auth0-modal-header {
  text-align: center;
  margin-bottom: 20px;
}

.auth0-logo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.logo-icon {
  display: flex;
  align-items: center;
  justify-content: center;
}

.logo-icon svg {
  stroke: #ce93d8;
}

.auth0-logo h2 {
  color: #ffffff;
  font-size: 20px;
  font-weight: 700;
  margin: 0;
  font-family: 'Playfair Display', serif;
}

.auth0-subtitle {
  color: #b3b3b3;
  font-size: 14px;
  margin: 0;
  font-weight: 500;
}

.auth0-social-buttons {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 12px;
}

.auth0-social-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 10px 16px;
  border: 1px solid #333333;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.05);
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  text-decoration: none;
}

.auth0-social-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: #ce93d8;
  transform: translateY(-2px);
}

.social-icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.auth0-google-btn:hover {
  background: rgba(66, 133, 244, 0.1);
  border-color: #4285f4;
}

.auth0-divider {
  display: flex;
  align-items: center;
  margin: 12px 0;
  color: #64748b;
  font-size: 13px;
}

.auth0-divider::before,
.auth0-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: #333333;
}

.auth0-divider span {
  padding: 0 16px;
}

.auth0-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.auth0-input-group {
  position: relative;
}

.auth0-input {
  width: 100%;
  padding: 12px 14px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid #333333;
  border-radius: 10px;
  color: #ffffff;
  font-size: 14px;
  transition: all 0.2s ease;
  box-sizing: border-box;
}

.auth0-input:focus {
  outline: none;
  border-color: #ce93d8;
  box-shadow: 0 0 0 3px rgba(212, 165, 116, 0.1);
}

.auth0-input::placeholder {
  color: #b3b3b3;
}

.auth0-submit-btn {
  background: #ce93d8;
  border: none;
  border-radius: 10px;
  padding: 12px;
  color: white;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
}

.auth0-submit-btn:hover:not(:disabled) {
  background: #ba68c8;
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(206, 147, 216, 0.3);
}

.auth0-submit-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.btn-loader {
  display: flex;
  align-items: center;
  justify-content: center;
}

.spinner {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.auth0-terms {
  font-size: 11px;
  color: #b3b3b3;
  text-align: center;
  line-height: 1.4;
  margin-top: 8px;
}

.auth0-terms a {
  color: #ce93d8;
  text-decoration: none;
}

.auth0-terms a:hover {
  text-decoration: underline;
}

.auth0-switch-mode {
  font-size: 13px;
  color: #b3b3b3;
  text-align: center;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #333333;
  display: block !important;
  visibility: visible !important;
}

.auth0-switch-link {
  color: #ce93d8;
  text-decoration: none;
  font-weight: 600;
  margin-left: 4px;
}

.auth0-switch-link:hover {
  text-decoration: underline;
  color: #ba68c8;
}

.auth0-forgot-password {
  text-align: right;
  margin-top: -2px;
  margin-bottom: 8px;
}

.auth0-forgot-link {
  color: #ce93d8;
  text-decoration: none;
  font-size: 12px;
  font-weight: 500;
}

.auth0-forgot-link:hover {
  text-decoration: underline;
  color: #ba68c8;
}

.auth0-link-separator {
  color: #666666;
  margin: 0 8px;
  font-size: 12px;
}

.auth0-error {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: 8px;
  padding: 12px;
  color: #fca5a5;
  font-size: 14px;
  text-align: center;
  margin-bottom: 16px;
}

.auth0-success {
  background: rgba(206, 147, 216, 0.1);
  border: 1px solid rgba(206, 147, 216, 0.3);
  border-radius: 8px;
  padding: 12px;
  color: #e9d5ff;
  font-size: 14px;
  text-align: center;
  margin-bottom: 16px;
}

@media (max-width: 480px) {
  .auth0-modal-content {
    padding: 20px;
    margin: 16px;
    width: calc(100% - 32px);
    max-height: 95vh;
  }

  .auth0-logo h2 {
    font-size: 18px;
  }

  .auth0-social-btn {
    padding: 10px 14px;
    font-size: 12px;
    gap: 8px;
  }

  .social-icon {
    width: 16px;
    height: 16px;
  }

  .auth0-input {
    padding: 10px 12px;
    font-size: 13px;
  }

  .auth0-submit-btn {
    padding: 10px;
    font-size: 13px;
    min-height: 40px;
  }
}

@media (max-height: 700px) {
  .auth0-modal-content {
    padding: 16px;
    max-height: 95vh;
  }

  .auth0-modal-header {
    margin-bottom: 16px;
  }

  .auth0-social-buttons {
    gap: 6px;
    margin-bottom: 12px;
  }

  .auth0-divider {
    margin: 12px 0;
  }
}
</style>
`;

// ===== INITIALIZE SUPABASE =====
let seliraAuth = null;

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', async function() {
  console.log('🔄 DOM ready, initializing Supabase auth...');

  // Inject Supabase styles
  document.head.insertAdjacentHTML('beforeend', SUPABASE_STYLES);

  try {
    // Fetch Supabase config from Netlify function
    const response = await fetch('/.netlify/functions/supabase-config');
    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Failed to load Supabase config');
    }

    // Store config globally
    window.SUPABASE_CONFIG = data.config;

    console.log('✅ Supabase config loaded for Selira');

    // Initialize auth modal
    seliraAuth = new SupabaseAuthModal();
    window.seliraAuth = seliraAuth; // Make it globally accessible

    // Add proper click handlers to sidebar auth buttons
    setTimeout(() => {
      const sidebarAuthButtons = document.getElementById('sidebarAuthButtons');
      if (sidebarAuthButtons) {
        const loginLink = sidebarAuthButtons.querySelector('a.nav-item');
        const registerLink = sidebarAuthButtons.querySelector('a.sidebar-auth-btn, .sidebar-auth-btn');

        if (loginLink) {
          // Remove inline onclick to prevent conflicts
          loginLink.removeAttribute('onclick');
          loginLink.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('🔵 Sidebar login clicked - closing sidebar first');

            // Force close sidebar immediately
            const sidebar = document.getElementById('sidebar');
            const overlay = document.getElementById('sidebarOverlay');
            if (sidebar) sidebar.classList.remove('open');
            if (overlay) overlay.classList.remove('open', 'show');

            // Then open modal
            window.openLoginModal('login');
          });
          console.log('✅ Added proper click handler to sidebar login button');
        }

        if (registerLink) {
          // Remove inline onclick to prevent conflicts
          registerLink.removeAttribute('onclick');
          registerLink.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('🔵 Sidebar register clicked - closing sidebar first');

            // Force close sidebar immediately
            const sidebar = document.getElementById('sidebar');
            const overlay = document.getElementById('sidebarOverlay');
            if (sidebar) sidebar.classList.remove('open');
            if (overlay) overlay.classList.remove('open', 'show');

            // Then open modal
            window.openLoginModal('signup');
          });
          console.log('✅ Added proper click handler to sidebar register button');
        }
      }
    }, 1000); // Wait for DOM to be fully ready

  } catch (error) {
    console.error('❌ Failed to load Supabase config:', error);
  }
});

// ===== GLOBAL AUTH FUNCTIONS FOR SELIRA =====
window.openLoginModal = function(mode = 'login', event = null) {
  console.log('🌍 openLoginModal called with mode:', mode, 'event:', !!event);

  // Remember where they were. captureReturnPage existed but nothing ever called
  // it — the function was defined, the SIGNED_IN handler read auth_return_to,
  // and in between nobody ever wrote it, so the whole return-to-page mechanism
  // was dead code. Hooking it HERE rather than at every call site means it
  // covers every entry into auth (a sidebar button, an image-gen wall, a
  // members-only gate) without touching a single HTML file — which matters,
  // because there are 255 of them.
  try {
    if (typeof window.captureReturnPage === 'function') window.captureReturnPage();
  } catch (e) { /* never block opening the modal */ }

  // Stop event propagation to prevent sidebar overlay click handler from interfering
  if (event) {
    event.stopPropagation();
    event.preventDefault();
    console.log('✋ Event propagation stopped');
  }

  // Only close sidebar on mobile (when it has the 'open' class)
  const sidebar = document.getElementById('sidebar') || document.querySelector('.sidebar') || document.querySelector('aside.sidebar');
  const overlay = document.getElementById('sidebarOverlay') || document.querySelector('.sidebar-overlay');

  console.log('📱 Sidebar element found:', !!sidebar, 'Overlay found:', !!overlay);
  if (sidebar) {
    console.log('📱 Sidebar has open class:', sidebar.classList.contains('open'));
    console.log('📱 Sidebar classes:', sidebar.className);
  }
  if (overlay) {
    console.log('📱 Overlay has open class:', overlay.classList.contains('open'));
    console.log('📱 Overlay has show class:', overlay.classList.contains('show'));
    console.log('📱 Overlay classes:', overlay.className);
  }

  // Only manipulate sidebar if it's actually open (mobile only)
  if (sidebar && sidebar.classList.contains('open')) {
    console.log('📱 Closing mobile sidebar');
    sidebar.classList.remove('open');
  } else if (sidebar) {
    console.log('⚠️ Sidebar found but not open');
  }

  if (overlay && (overlay.classList.contains('open') || overlay.classList.contains('show'))) {
    console.log('📱 Hiding overlay');
    overlay.classList.remove('show', 'open');
  } else if (overlay) {
    console.log('⚠️ Overlay found but not open/show');
  }

  if (window.seliraAuth || seliraAuth) {
    (window.seliraAuth || seliraAuth).openModal(mode);
  } else {
    console.warn('⏳ seliraAuth not initialized yet, waiting and retrying...');
    // Wait a moment and retry - the auth should initialize shortly
    setTimeout(() => {
      if (window.seliraAuth || seliraAuth) {
        (window.seliraAuth || seliraAuth).openModal(mode);
      } else {
        console.error('❌ seliraAuth still not available after retry');
      }
    }, 500);
  }
};

window.openSignupModal = function() {
  // Close mobile sidebar if open
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  if (sidebar && sidebar.classList.contains('open')) {
    sidebar.classList.remove('open');
    if (overlay) overlay.classList.remove('show');
  }

  if (seliraAuth) {
    seliraAuth.openModal('signup');
  }
};

// Auto-open the auth modal from a URL param so EXTERNAL landing pages (affiliate
// review sites etc.) can deep-link straight into signup. Usage:
//   /?auth=signup   -> opens the Register modal on load
//   /?auth=login    -> opens the Login modal on load
// Combine with the affiliate param for attribution, e.g.
//   /?fpr=cg&auth=signup
// Skipped for already-logged-in users. openLoginModal already retries until the
// modal/seliraAuth is initialized, so a small delay is enough.
(function autoOpenAuthModalFromUrl() {
  try {
    var mode = new URLSearchParams(window.location.search).get('auth');
    if (mode !== 'signup' && mode !== 'login') return;
    var open = function () {
      if (typeof window.isUserAuthenticated === 'function' && window.isUserAuthenticated()) return;
      if (typeof window.openLoginModal === 'function') window.openLoginModal(mode);
    };
    // Don't open behind the 18+ age gate (age-verification.js): on a first visit
    // it shows a full-screen overlay until the user confirms, and a modal opened
    // underneath is invisible. Wait until `selira_age_verified` is set (the gate
    // writes it on confirm), then open. Returning visitors already have it → open
    // right away. Poll instead of coupling to the gate's internals.
    var ageOk = function () { try { return localStorage.getItem('trolly_age_verified_21_v1') === 'true'; } catch (_) { return true; } };
    var schedule = function () {
      if (ageOk()) { setTimeout(open, 300); return; }
      var tries = 0;
      var iv = setInterval(function () {
        if (ageOk()) { clearInterval(iv); setTimeout(open, 350); }
        else if (++tries > 600) { clearInterval(iv); } // give up after ~5min
      }, 500);
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', schedule);
    } else {
      schedule();
    }
  } catch (_) { /* never block page load on this */ }
})();

window.logout = function() {
  if (seliraAuth) {
    seliraAuth.logout();
  }
};

window.getCurrentUser = function() {
  return seliraAuth?.getUser() || null;
};

window.isUserAuthenticated = function() {
  // Primary: seliraAuth.user (set after async getSession)
  if (seliraAuth?.isAuthenticated()) return true;
  // Fallback 1: app localStorage (cleared on logout)
  try {
    const email = localStorage.getItem('user_email');
    const uid = localStorage.getItem('user_uid');
    if (email && uid) return true;
  } catch (e) {}
  // Fallback 2: Supabase's own auth token in localStorage. seliraAuth may
  // not be initialized yet (config fetch slow / failed), and updateAuthState(false)
  // may have already cleared our localStorage during a failed init pass. The
  // Supabase SDK stores the session under sb-<ref>-auth-token — if that exists
  // and is not expired, the user IS still logged in.
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        const expiresAt = parsed?.expires_at;
        if (parsed?.access_token && (!expiresAt || expiresAt * 1000 > Date.now())) {
          return true;
        }
      }
    }
  } catch (e) {}
  return false;
};

window.switchToLogin = function(event) {
  event.preventDefault();
  if (seliraAuth) {
    seliraAuth.closeModal();
    setTimeout(() => {
      seliraAuth.openModal('login');
    }, 100);
  }
};

window.switchToSignup = function(event) {
  event.preventDefault();
  if (seliraAuth) {
    seliraAuth.closeModal();
    setTimeout(() => {
      seliraAuth.openModal('signup');
    }, 100);
  }
};

window.openForgotPasswordModal = function(event) {
  event.preventDefault();
  if (seliraAuth) {
    seliraAuth.openForgotPasswordModal();
  }
};

window.openMagicLinkModal = function(event) {
  event.preventDefault();
  if (seliraAuth) {
    seliraAuth.openMagicLinkModal();
  }
};

// ===== DAILY CREDIT CLAIM POPUP =====
// Free users can claim 1 image credit per UTC day. Credits do NOT carry over —
// the daily slot is a separate Airtable field consumed on first generation.
(function() {
  var DAILY_DATE_KEY = 'daily_credit_date';
  var MILESTONE_FLAG = 'selira_show_milestone_on_chat';
  var _shown = false;

  function todayUTC() {
    return new Date().toISOString().slice(0, 10);
  }

  function tryShowDailyCredit() {
    // DAILY FREE CREDIT REMOVED (2026-07-10): everyone gets 4 starter credits at signup,
    // then becomes a member / buys credits. No more daily-claim popup or daily grant.
    return;
    /* eslint-disable no-unreachable */
    if (_shown) return;

    // Don't show for users who just signed up and are seeing the milestone popup on chat
    if (localStorage.getItem(MILESTONE_FLAG)) return;

    // Don't show when companion creation is pending (user just signed up to create)
    if (localStorage.getItem('pending_companion')) return;

    // Already claimed today?
    if (localStorage.getItem(DAILY_DATE_KEY) === todayUTC()) return;

    // Free users only — paid users already get monthly credits
    var plan = localStorage.getItem('user_plan');
    if (plan && plan !== 'Free') return;

    // Must be logged in
    var userStr = localStorage.getItem('user');
    if (!userStr) return;
    var user;
    try { user = JSON.parse(userStr); } catch(e) { return; }
    if (!user || !user.email) return;

    _shown = true;

    if (!document.getElementById('daily-claim-styles')) {
      var style = document.createElement('style');
      style.id = 'daily-claim-styles';
      // Welcome variant uses a wider card (480px) so the gift copy fits on
      // single lines; daily variant keeps the compact 380px size.
      style.textContent = '.daily-claim-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.85);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;z-index:99999;padding:20px;animation:dcFadeIn 0.3s ease}.daily-claim-card{background:linear-gradient(135deg,#1a1a1a 0%,#2a1a3a 100%);border:2px solid #ce93d8;border-radius:20px;padding:32px 28px;max-width:380px;width:100%;text-align:center;box-shadow:0 20px 60px rgba(206,147,216,0.3);animation:dcSlideIn 0.4s ease 0.1s both}.daily-claim-card.is-welcome{max-width:480px}@keyframes dcFadeIn{from{opacity:0}to{opacity:1}}@keyframes dcSlideIn{from{opacity:0;transform:scale(0.9) translateY(20px)}to{opacity:1;transform:scale(1) translateY(0)}}';
      document.head.appendChild(style);
    }

    // First-time welcome only fires for users who just signed up. Existing
    // users (who don't have selira_new_signup set) always see the daily
    // 1-credit variant — even on their first time landing on chat.
    // Welcome popup additionally requires the user to be on /chat so the
    // CTA lands them in the right context to spend the gifted credits.
    var isFirstTime = localStorage.getItem('selira_new_signup') === '1';
    var isChatPage = /\/chat(\.html)?(\?|#|$|\/)/.test(window.location.pathname);
    if (isFirstTime && !isChatPage) return;

    var coinSvg = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ce93d8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><text x="12" y="16.5" text-anchor="middle" font-size="12" font-weight="700" font-family="Playfair Display,serif" fill="#ce93d8" stroke-width="0">S</text></svg>';
    var giftSvg = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ce93d8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12v10H4V12"></path><path d="M2 7h20v5H2z"></path><path d="M12 22V7"></path><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path></svg>';

    var titleHTML, subtitleHTML, bodyHTML, claimBtnLabel;
    if (isFirstTime) {
      titleHTML = 'Welcome to GrinDroid';
      subtitleHTML = 'Here\'s a little gift to get you started';
      bodyHTML =
        '<div style="display:flex;gap:10px;margin-bottom:16px;">' +
          '<div style="flex:1;background:rgba(236,72,153,0.12);border:1px solid rgba(236,72,153,0.4);border-radius:12px;padding:12px 8px;">' +
            '<div style="font-size:26px;font-weight:700;color:#fff;line-height:1;">4</div>' +
            '<div style="font-size:11px;color:#ec4899;font-weight:600;margin-top:4px;text-transform:uppercase;letter-spacing:0.4px;">Free credits now</div>' +
          '</div>' +
          '<div style="flex:1;background:rgba(206,147,216,0.12);border:1px solid rgba(206,147,216,0.4);border-radius:12px;padding:12px 8px;">' +
            '<div style="font-size:26px;font-weight:700;color:#fff;line-height:1;">+1</div>' +
            '<div style="font-size:11px;color:#ce93d8;font-weight:600;margin-top:4px;text-transform:uppercase;letter-spacing:0.4px;">Free every day</div>' +
          '</div>' +
        '</div>' +
        '<div style="font-size:13px;color:#b3b3b3;margin-bottom:18px;line-height:1.5;">You start with <strong style="color:#fff;">4 free credits</strong>. Claim today\'s <strong style="color:#fff;">+1</strong> below 👇</div>';
      claimBtnLabel = 'Claim today\'s credit';
    } else {
      titleHTML = 'Earn Free Credits';
      subtitleHTML = 'Start with today\'s free credit';
      bodyHTML =
        '<div style="font-size:14px;color:#b3b3b3;margin-bottom:8px;line-height:1.5;">Claim your<br><strong style="color:#fff;font-size:18px;">1 Free Image Credit</strong></div>' +
        '<div style="font-size:12px;color:#888;margin-bottom:20px;">Then earn more by completing simple activities.</div>';
      claimBtnLabel = 'Claim Today\'s Credit';
    }

    var overlay = document.createElement('div');
    overlay.className = 'daily-claim-overlay';
    overlay.innerHTML =
      '<div class="daily-claim-card' + (isFirstTime ? ' is-welcome' : '') + '">' +
        '<div style="margin-bottom:16px;">' + (isFirstTime ? coinSvg : giftSvg) + '</div>' +
        '<div style="font-family:Playfair Display,serif;font-size:24px;font-weight:700;color:#fff;margin-bottom:4px;">' + titleHTML + '</div>' +
        '<div style="font-size:13px;color:#ce93d8;font-weight:600;margin-bottom:14px;">' + subtitleHTML + '</div>' +
        bodyHTML +
        '<button id="dailyClaimBtn" style="background:linear-gradient(135deg,#ce93d8 0%,#ec4899 100%);color:white;border:none;padding:14px 32px;border-radius:12px;font-size:15px;font-weight:600;cursor:pointer;box-shadow:0 4px 16px rgba(206,147,216,0.4);width:100%;">' + claimBtnLabel + '</button>' +
        '<div style="margin-top:12px;">' +
          '<button id="dailySkipBtn" style="background:none;border:none;color:#888;font-size:13px;cursor:pointer;">' + (isFirstTime ? 'Maybe later' : 'No thanks') + '</button>' +
        '</div>' +
        '<div style="margin-top:14px;padding-top:14px;border-top:1px solid #333;">' +
          '<a href="/rewards" style="display:flex;align-items:center;justify-content:center;gap:8px;background:rgba(206,147,216,0.12);border:1px solid #ce93d8;color:#ce93d8;font-size:13px;font-weight:600;text-decoration:none;padding:11px 16px;border-radius:10px;">' +
            '🎁 See all the ways to earn credits &rsaquo;' +
          '</a>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);

    function closePopup() {
      // Clear new-signup flag so the next session shows the recurring
      // "Daily Credit Ready" 1-credit popup instead of the welcome variant.
      // firstChatWelcomeSeen kept for backward compatibility with chat banner.
      localStorage.removeItem('selira_new_signup');
      localStorage.setItem('firstChatWelcomeSeen', '1');
      overlay.style.opacity = '0';
      overlay.style.transition = 'opacity 0.3s ease';
      setTimeout(function() { overlay.remove(); }, 300);
    }

    document.getElementById('dailyClaimBtn').onclick = function() {
      var btn = this;
      btn.textContent = 'Claiming...';
      btn.disabled = true;

      // Optimistically mark as claimed locally so we don't re-prompt on rapid navigation
      localStorage.setItem(DAILY_DATE_KEY, todayUTC());
      localStorage.setItem('daily_credit_used', '0');
      localStorage.removeItem('selira_new_signup');
      localStorage.setItem('firstChatWelcomeSeen', '1');
      // Invalidate cached credit displays so /chat re-fetches the post-claim
      // count. Without this the user lands in chat seeing the pre-claim
      // number until the 5-min cache TTL expires.
      try {
        localStorage.removeItem('cached_credits');
        localStorage.removeItem('cached_credits_profile');
      } catch (e) {}

      fetch('/.netlify/functions/selira-claim-daily-credit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email })
      }).then(function(r) { return r.json(); }).then(function(data) {
        console.log('🎁 Daily credit claimed:', data);
      }).catch(function(e) {
        console.warn('⚠️ Daily credit claim error:', e.message);
      });

      btn.textContent = '✓ Credit Added!';
      setTimeout(closePopup, 1200);
    };

    document.getElementById('dailySkipBtn').onclick = closePopup;
    overlay.addEventListener('click', function(e) { if (e.target === overlay) closePopup(); });
  }

  window.addEventListener('auth-state-changed', function(e) {
    if (e.detail && e.detail.isAuthenticated) {
      tryShowDailyCredit();
    }
  });

  document.addEventListener('DOMContentLoaded', function() {
    var hasUser = !!(localStorage.getItem('user') || localStorage.getItem('user_email'));
    if (hasUser) tryShowDailyCredit();
  });
})();

// ===== EARN CREDITS NAV BADGE =====
// A small notification count on any nav element marked [data-earn-credits] (with
// a child [data-earn-badge]). Shows the number of claimable activities the user
// hasn't acknowledged yet (daily check-in + met-but-unclaimed milestones — the
// auto-detectable Claim items). Clicking the link, or visiting /rewards, marks
// them seen and clears the badge. Completing a new activity brings it back.
(function() {
  // OFF since 2026-09-19 (Sebastiaan): the count read as a notification badge
  // next to "Earn Credits" and nagged more than it helped. The [data-earn-badge]
  // spans stay in the markup with their inline display:none; nothing shows them
  // now. Delete this return to bring the count back.
  return;
  var CACHE = 'selira_rewards_claimable';   // {ts, tokens:[]}
  var SEEN = 'selira_rewards_seen';          // [tokens]
  var TTL = 5 * 60 * 1000;
  function todayUTC() { return new Date().toISOString().slice(0, 10); }
  function email() {
    try { var u = JSON.parse(localStorage.getItem('user') || '{}'); if (u && u.email) return u.email; } catch (e) {}
    return localStorage.getItem('user_email') || null;
  }
  function seen() { try { return JSON.parse(localStorage.getItem(SEEN) || '[]'); } catch (e) { return []; } }
  // Claim-type activities only: daily (date-keyed so it re-notifies each day) +
  // met-but-unclaimed milestones. Social verify tasks aren't passively "done".
  function tokens(tasks) {
    var out = [];
    (tasks || []).forEach(function(t) {
      if (t.type === 'daily' && t.claimable === true) out.push('daily@' + todayUTC());
      else if (t.verify === 'milestone' && t.met === true && !t.claimed) out.push(t.key);
    });
    return out;
  }
  function applyBadge(toks) {
    var s = seen();
    var n = toks.filter(function(t) { return s.indexOf(t) < 0; }).length;
    document.querySelectorAll('[data-earn-badge]').forEach(function(el) {
      if (n > 0) { el.textContent = n > 9 ? '9+' : String(n); el.style.display = ''; }
      else el.style.display = 'none';
    });
  }
  function ack(toks) {
    try { localStorage.setItem(SEEN, JSON.stringify(toks || [])); } catch (e) {}
    document.querySelectorAll('[data-earn-badge]').forEach(function(el) { el.style.display = 'none'; });
  }
  // Inject the notif-badge style once so swept pages (which only carry the nav
  // HTML, not the CSS) render it consistently. .nav-new-badge is already styled
  // per-page (used by NSFW Live Cam).
  function ensureStyle() {
    if (document.getElementById('rw-notif-badge-style')) return;
    var s = document.createElement('style');
    s.id = 'rw-notif-badge-style';
    s.textContent = '.nav-notif-badge{min-width:18px;height:18px;padding:0 5px;margin-left:6px;display:inline-flex;align-items:center;justify-content:center;background:#ec4899;color:#fff;font-size:11px;font-weight:700;border-radius:9px;line-height:1}'
      + '.nav-sale-banner,.mobile-promo-banner{width:fit-content!important;max-width:100%!important;align-self:center!important;flex:0 0 auto!important}'
      + '.nav-credits-chip{display:inline-flex;align-items:center;gap:5px;margin-left:8px;padding:6px 12px;border-radius:8px;background:rgba(206,147,216,0.12);border:1px solid #ce93d8;color:#ce93d8;font-size:12px;font-weight:700;text-decoration:none;white-space:nowrap;flex:0 0 auto;align-self:center;font-variant-numeric:tabular-nums}'
      + '.nav-credits-chip:hover{background:rgba(206,147,216,0.22)}';
    document.head.appendChild(s);
  }
  window.seliraRewardTokens = tokens;
  window.seliraAckRewards = ack;
  // Header credits chip — shown on desktop right of the Autumn Sale banner.
  function paintCredits(n) {
    if (typeof n !== 'number') return;
    document.querySelectorAll('.nav-sale-banner').forEach(function(banner) {
      if (banner.closest('.mobile-nav-right')) return; // desktop only
      var chip = banner.parentElement.querySelector('.nav-credits-chip');
      if (!chip) {
        chip = document.createElement('a');
        chip.className = 'nav-credits-chip';
        chip.href = '/rewards';
        chip.title = 'Your credits — earn more';
        banner.insertAdjacentElement('afterend', chip);
      }
      chip.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><text x="12" y="16.5" text-anchor="middle" font-size="12" font-weight="700" font-family="Playfair Display,serif" fill="currentColor" stroke-width="0">S</text></svg><span>' + n + ' Credits</span>';
    });
  }
  var _rwInFlight = null;
  window.refreshRewardsBadge = function() {
    var e = email();
    ensureStyle();
    if (!e) { document.querySelectorAll('[data-earn-badge]').forEach(function(e) { e.style.display = 'none'; }); return; }
    document.querySelectorAll('[data-earn-credits]').forEach(function(a) {
      if (a._rwWired) return; a._rwWired = true;
      a.addEventListener('click', function() { ack(window._rwTokens || []); });
    });
    try {
      var c = JSON.parse(localStorage.getItem(CACHE) || 'null');
      if (c && c.tokens && (Date.now() - c.ts) < TTL) { window._rwTokens = c.tokens; applyBadge(c.tokens); if (typeof c.credits === 'number') paintCredits(c.credits); return; }
    } catch (e2) {}
    // One request at a time. This function is called from auth-state-changed AND
    // from DOMContentLoaded, and the cache above is only written once a response
    // lands — so on a cold cache every caller sailed past it and fired its own
    // fetch. Measured on /pricing: three concurrent calls to the same endpoint,
    // taking 863ms, 4302ms and 4765ms. They were slow BECAUSE there were three
    // of them; Airtable rate-limits per base, so the copies were throttling each
    // other and the credits chip waited on the slowest.
    if (_rwInFlight) return _rwInFlight;
    // Prefer the session bootstrap (one shared Users read); the dedicated
    // endpoint stays as the fallback so the badge cannot go dark if the
    // bootstrap is missing or fails.
    var _fromBoot = (window.seliraSession && window.seliraSession.get)
      ? window.seliraSession.get().then(function(b) { return (b && b.rewards) ? b.rewards : null; }).catch(function() { return null; })
      : Promise.resolve(null);
    _rwInFlight = _fromBoot
      .then(function(d) {
        if (d) return d;
        return fetch('/.netlify/functions/selira-rewards-status?email=' + encodeURIComponent(e)).then(function(r) { return r.json(); });
      })
      .then(function(d) {
        if (!d || !d.tasks) return;
        var toks = tokens(d.tasks);
        window._rwTokens = toks;
        try { localStorage.setItem(CACHE, JSON.stringify({ ts: Date.now(), tokens: toks, credits: d.credits_remaining })); } catch (e3) {}
        applyBadge(toks);
        paintCredits(d.credits_remaining);
      })
      .catch(function() {})
      // Cleared either way, so a later refresh (a reward claimed, a purchase)
      // is not blocked by a request that has already finished.
      .then(function() { _rwInFlight = null; });
    return _rwInFlight;
  };
  window.addEventListener('auth-state-changed', function(e) { if (e.detail && e.detail.isAuthenticated) window.refreshRewardsBadge(); });
  document.addEventListener('DOMContentLoaded', function() { if (email()) setTimeout(window.refreshRewardsBadge, 400); });
})();

// ── session bootstrap ─────────────────────────────────────────────────────
// One request per page for everything about the signed-in user: credits and
// earn-credits tasks, plan, ban state, age-verification state. Replaces the
// four separate reads of the same Users row that every page used to make
// (rewards-status, get-subscription-info, check-verification-status, the
// moderation status check). See netlify/functions/selira-session-bootstrap.mjs
// for why one is so much faster than four: Airtable rate-limits per base, so
// four at once queued behind each other.
//
// Held in sessionStorage for 60s per email so a click-through to the next
// page costs nothing; {force:true} refetches. The legacy localStorage caches
// (cached_subscription for /pricing and the buy-more modal) are kept warm from
// here so the instant-render paths that read them keep working unchanged.
(function () {
  var KEY = 'selira_session_v1';
  var TTL = 60 * 1000;
  var inflight = null;
  function ident() {
    var u = null;
    try { u = window.getCurrentUser ? window.getCurrentUser() : null; } catch (e) {}
    var email = (u && u.email) || '';
    var id = (u && (u.id || u.sub)) || '';
    if (!email) { try { email = localStorage.getItem('user_email') || ''; } catch (e) {} }
    return { email: email, id: id };
  }
  function readCache(email) {
    try {
      var c = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (c && c.email === email && c.data && (Date.now() - c.at) < TTL) return c.data;
    } catch (e) {}
    return null;
  }
  function writeCache(email, data) {
    try { sessionStorage.setItem(KEY, JSON.stringify({ email: email, at: Date.now(), data: data })); } catch (e) {}
  }
  function fanOut(d) {
    try {
      if (d.subscription) localStorage.setItem('cached_subscription', JSON.stringify({ data: d.subscription, ts: Date.now() }));
      if (d.user && d.user.record_id) localStorage.setItem('airtable_record_id', d.user.record_id);
    } catch (e) {}
  }
  function get(opts) {
    var force = !!(opts && opts.force);
    var who = ident();
    if (!who.email) return Promise.resolve(null);
    if (!force) {
      var c = readCache(who.email);
      if (c) return Promise.resolve(c);
      if (inflight) return inflight;
    }
    var url = '/.netlify/functions/selira-session-bootstrap?email=' + encodeURIComponent(who.email)
      + (who.id ? '&supabase_id=' + encodeURIComponent(who.id) : '');
    var t0 = Date.now();
    inflight = fetch(url)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.success) {
          writeCache(who.email, d);
          fanOut(d);
          try { window.dispatchEvent(new CustomEvent('selira:session', { detail: d })); } catch (e) {}
          console.log('⏱️ session bootstrap: ' + (Date.now() - t0) + 'ms');
          return d;
        }
        return null;
      })
      .catch(function () { return null; })
      .then(function (d) { inflight = null; return d; });
    return inflight;
  }
  window.seliraSession = {
    get: get,
    prime: function () { get().catch(function () {}); },
    invalidate: function () { try { sessionStorage.removeItem(KEY); } catch (e) {} },
  };
})();

