/**
 * Universal Mobile Navigation System for GrinDroid
 * Provides consistent mobile navigation across all pages
 */

// ─────────────────────────────────────────────────────────────────────────────
// SITE-WIDE INCIDENT BANNER. Flip SELIRA_INCIDENT_ACTIVE to false (one line) to
// remove it everywhere. Fixed top bar, readable on mobile (14px, wraps, high
// contrast). Pushes the mobile-nav + body down by its own height so it never
// covers the nav or clips content (on mobile the nav is fixed top:0 with a 48px
// body pad; we offset both). Injected here since mobile-nav.js loads on ~every page.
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
      // Mobile: push the fixed nav below the banner + grow body's top pad (nav 48px + banner).
      // Desktop: push body content down by the banner height.
      st.textContent =
        (hasNav ? '#selira-mobile-nav{top:var(--selira-incident-h) !important;}' : '')
        + '@media(max-width:1024px){body{padding-top:calc(' + (hasNav ? '48px + ' : '') + 'var(--selira-incident-h)) !important;}}'
        + '@media(min-width:1025px){body{padding-top:var(--selira-incident-h) !important;}}';
    }
    sync();
    // Re-sync: text reflow on rotate/resize changes the height; and the mobile nav
    // is created slightly after this runs, so re-check shortly to pick it up.
    window.addEventListener('resize', sync);
    setTimeout(sync, 400); setTimeout(sync, 1200);
    try { new ResizeObserver(sync).observe(b); } catch (e) {}
  }
  if (document.body) buildIncidentBanner();
  else document.addEventListener('DOMContentLoaded', buildIncidentBanner);
})();
// ─────────────────────────────────────────────────────────────────────────────

// Initialize mobile navigation when DOM loads
// Translate what this file injects. The runtime translator (i18n-runtime.js)
// stops observing after a node budget, and on the index page the companion
// grid spends that budget before this menu is inserted — so the drawer stayed
// English on every localized page while the baked sidebar was translated. The
// dictionary is on window.__I18N__ (empty on English pages: identity).
function navT(s) { var d = window.__I18N__; return (d && d[s]) || s; }

document.addEventListener('DOMContentLoaded', function() {
  createMobileNav();
  attachMobileNavEvents();
  initAuthStateListener();
});

// Listen for auth state changes and update mobile nav
function initAuthStateListener() {
  // Check initial auth state immediately from localStorage, then recheck after auth loads
  const cachedEmail = localStorage.getItem('user_email');
  if (cachedEmail) {
    updateMobileNavAuthState({ isAuthenticated: true });
  }
  setTimeout(() => {
    updateMobileNavAuthState();
  }, 1000);

  // Listen for auth state changes
  window.addEventListener('auth-state-changed', function(event) {
    updateMobileNavAuthState(event.detail);
  });
}

// Update mobile nav based on auth state
function updateMobileNavAuthState(authDetail = null) {
  const profileBtn = document.getElementById('mobileProfileBtn');
  const profileText = profileBtn?.querySelector('.profile-text');
  const loginLinks = document.querySelectorAll('.mobile-menu-nav .login-link, .mobile-menu-nav .signup-link');
  const profileLink = document.querySelector('.mobile-menu-nav .profile-link');

  if (!profileBtn || !profileText) return;

  let isAuthenticated = false;
  if (authDetail) {
    isAuthenticated = authDetail.isAuthenticated;
  } else if (window.isUserAuthenticated) {
    isAuthenticated = window.isUserAuthenticated();
  }

  // Update profile button text and style
  if (isAuthenticated) {
    // Replace button with Spring sale promo banner (same as pricing.html).
    // EXCEPT on /pricing — that page injects its own #valentinesPromo into
    // mobile-nav-right and would otherwise show two countdown banners side
    // by side. Skip injection there; pricing.html owns the slot.
    profileBtn.style.display = 'none';
    var navRight = profileBtn.parentElement;
    var existingBanner = navRight.querySelector('.mobile-promo-banner');
    var pricingPromoInNav = navRight.querySelector('#valentinesPromo');
    var isPricingPage = /\/pricing(\.html)?(\b|\/|$)/i.test(window.location.pathname);
    if (isPricingPage || pricingPromoInNav) {
      // Already showing pricing's own promo — remove our duplicate if present
      // (covers the race where mobile-nav.js fires before pricing.html moves
      // the promo in) and bail.
      if (existingBanner) existingBanner.remove();
      // Continue to profile-link / login-link visibility tweaks below.
    } else if (!existingBanner) {
      var banner = document.createElement('a');
      banner.href = NAV_PREFIX + '/pricing';
      banner.className = 'mobile-promo-banner';
      // Compact single-line pill — same look as desktop nav + pricing page.
      banner.style.cssText = 'background:linear-gradient(135deg,#ec4899 0%,#a855f7 100%);border-radius:8px;padding:5px 12px;display:inline-flex;align-items:center;gap:6px;color:white;text-decoration:none;white-space:nowrap;box-shadow:0 4px 20px rgba(236,72,153,0.4);';
      banner.innerHTML = '<span style="font-size:12px;line-height:1;flex-shrink:0;">🍂</span>' +
        '<span data-i18n-skip style="font-family:Playfair Display,serif;font-size:11px;font-weight:700;">Autumn Sale</span>' +
        '<span class="mobile-promo-timer" style="font-size:10px;opacity:0.9;font-variant-numeric:tabular-nums;"></span>';
      navRight.appendChild(banner);
      // Per-session 60-min countdown for logged-in users. Shares sessionStorage
      // key with supabase-auth.js so desktop + mobile banners read the same
      // clock. Clamp at 0 when elapsed — banner stays visible (offer active).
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
      var timerSpan = banner.querySelector('.mobile-promo-timer');
      var mobileTickInterval = null;
      function updateMobilePromoTimer() {
        var diff = endDate - new Date();
        var d, h, m, s;
        if (diff <= 0) {
          d = h = m = s = 0;
          if (mobileTickInterval) { clearInterval(mobileTickInterval); mobileTickInterval = null; }
        } else {
          d = Math.floor(diff / 86400000);
          h = Math.floor((diff % 86400000) / 3600000);
          m = Math.floor((diff % 3600000) / 60000);
          s = Math.floor((diff % 60000) / 1000);
        }
        timerSpan.textContent = '· ' + d + 'd ' + h + 'h ' + m + 'm ' + s + 's left';
      }
      updateMobilePromoTimer();
      mobileTickInterval = setInterval(updateMobilePromoTimer, 1000);
    }
    // Show Profile link in menu for authenticated users
    if (profileLink) profileLink.style.display = 'flex';
    // Hide login/signup links in menu
    loginLinks.forEach(link => link.style.display = 'none');
  } else {
    // Remove promo banner if present
    var existingBanner = profileBtn.parentElement.querySelector('.mobile-promo-banner');
    if (existingBanner) existingBanner.remove();
    profileBtn.style.display = '';
    // Show "Create" by default — invites guests to start a companion. Pages
    // can override via data-signup-text on the button. The click handler
    // navigates to /create rather than opening the signup modal.
    profileText.textContent = profileBtn.getAttribute('data-signup-text') || profileText.getAttribute('data-signup-text') || navT('Create');
    profileBtn.style.background = 'var(--accent, #ce93d8)';
    profileBtn.style.color = 'white';
    profileBtn.style.borderRadius = '8px';
    profileBtn.style.padding = '8px 16px';
    profileBtn.style.fontSize = '13px';
    profileBtn.style.fontWeight = '600';
    profileBtn.style.width = 'auto';
    profileBtn.style.height = 'auto';
    profileBtn.style.border = '1px solid transparent';
    // Hide Profile link in menu for non-authenticated users
    if (profileLink) profileLink.style.display = 'none';
    // Show login/signup links in menu
    loginLinks.forEach(link => link.style.display = 'flex');
  }
}

// Localized markets are served from /de, /nl, ... and every link below has a baked
// counterpart there. Without this prefix the mobile logo and the whole menu dropped a
// German visitor straight back onto the English site — tapping "Home" on /de/chat
// landed on trolly.local/. Only paths in plainSlugs (scripts/i18n/build-market.js) get a
// localized bake, so anything outside that list must stay English or it 404s.
const NAV_MARKETS = ['de', 'nl', 'fr', 'es', 'pt', 'pl', 'th', 'ja', 'it', 'sv', 'ko', 'tr', 'id'];
const NAV_PREFIX = (function () {
  const m = location.pathname.match(/^\/([a-z]{2})(?:\/|$)/);
  return m && NAV_MARKETS.indexOf(m[1]) !== -1 ? '/' + m[1] : '';
})();
// '/category' has no localized bake (it is not in plainSlugs), so on a localized page
// the logo goes to the market homepage instead of a page that would 404.
const NAV_HOME = NAV_PREFIX || '/category';

// Create mobile navigation HTML
function createMobileNav() {
  // Check if mobile nav already exists
  if (document.getElementById('selira-mobile-nav')) return;

  const mobileNav = document.createElement('div');
  mobileNav.id = 'selira-mobile-nav';
  mobileNav.innerHTML = `
    <div class="mobile-nav-bar">
      <div class="mobile-nav-left">
        <button class="mobile-nav-btn mobile-menu-btn" id="mobileMenuBtn">
          <div class="hamburger-lines">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </button>
      </div>
      
      <div class="mobile-nav-center">
        <a href="${NAV_HOME}" class="mobile-logo">GrinDroid</a>
      </div>
      
      <div class="mobile-nav-right">
        <button class="mobile-nav-btn mobile-profile-btn" id="mobileProfileBtn" style="background:var(--accent,#ce93d8);color:white;border-radius:8px;padding:8px 16px;font-size:13px;font-weight:600;width:auto;height:auto;border:1px solid transparent;">
          <span class="profile-text">${navT('Register')}</span>
        </button>
      </div>
    </div>
    
    <!-- Mobile Menu Overlay -->
    <div class="mobile-menu-overlay" id="mobileMenuOverlay">
      <div class="mobile-menu-content">
        <div class="mobile-menu-header">
          <div class="mobile-menu-logo">GrinDroid</div>
          <button class="mobile-menu-close" id="mobileMenuClose">✕</button>
        </div>
        <nav class="mobile-menu-nav">
          <a href="${NAV_PREFIX || "/"}" class="mobile-menu-link">
            <span class="menu-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg></span>
            <span>${navT('Discover')}</span>
          </a>
          <a href="${NAV_PREFIX}/chat?creategroup=1" class="mobile-menu-link">
            <span class="menu-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg></span>
            <span>${navT('Group Chats')}</span>
            <span class="nav-new-badge">${navT('NEW')}</span>
          </a>
          <a href="${NAV_PREFIX}/rewards" class="mobile-menu-link" data-earn-credits>
            <span class="menu-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12v10H4V12"></path><path d="M2 7h20v5H2z"></path><path d="M12 22V7"></path><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path></svg></span>
            <span>${navT('Earn Credits')}</span>
            <span class="nav-notif-badge" data-earn-badge style="display:none">1</span>
          </a>
          <a href="${NAV_PREFIX}/livecam?char=grace-torres-1777369022535" class="mobile-menu-link">
            <span class="menu-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg></span>
            <span>${navT('NSFW Live Cam')}</span>
            
          </a>
          <a href="${NAV_PREFIX}/my-companions" class="mobile-menu-link">
            <span class="menu-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg></span>
            <span>${navT('My Companions')}</span>
          </a>
          <a href="${NAV_PREFIX}/my-gens" class="mobile-menu-link">
            <span class="menu-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1.5 L14 9.5 L22 12 L14 14.5 L12 22.5 L10 14.5 L2 12 L10 9.5 Z"></path><path d="M19.5 2.5 L20.2 4.8 L22.5 5.5 L20.2 6.2 L19.5 8.5 L18.8 6.2 L16.5 5.5 L18.8 4.8 Z"></path></svg></span>
            <span>${navT('My Gens')}</span>
          </a>
          <a href="${NAV_PREFIX}/create" class="mobile-menu-link">
            <span class="menu-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg></span>
            <span>${navT('Create')}</span>
          </a>
          <a href="${NAV_PREFIX}/free-nsfw-image-generator" class="mobile-menu-link">
            <span class="menu-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polygon points="10 8 16 12 10 16 10 8"></polygon></svg></span>
            <span>${navT('Generate')}</span>
          </a>
          <div class="mobile-menu-divider"></div>
          <a href="${NAV_PREFIX}/profile" class="mobile-menu-link profile-link" style="display: none;">
            <span class="menu-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg></span>
            <span>${navT('Profile')}</span>
          </a>
          <a href="${NAV_PREFIX}/pricing" class="mobile-menu-link mobile-menu-upgrade">
            <span class="menu-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><text x="12" y="16.5" text-anchor="middle" font-size="12" font-weight="700" font-family="Playfair Display,serif" fill="currentColor" stroke-width="0">S</text></svg></span>
            <span>${navT('Memberships')}</span>
          </a>
          <a href="${NAV_PREFIX}/affiliate-program" class="mobile-menu-link">
            <span class="menu-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 12 20 22 4 22 4 12"></polyline><rect x="2" y="7" width="20" height="5"></rect><line x1="12" y1="22" x2="12" y2="7"></line><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path></svg></span>
            <span>${navT('Affiliate Program')}</span>
          </a>

          <a href="#" class="mobile-menu-link login-link" onclick="openLoginModal('login'); return false;">
            <span class="menu-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><polyline points="10 17 15 12 10 7"></polyline><line x1="15" y1="12" x2="3" y2="12"></line></svg></span>
            <span>${navT('Login')}</span>
          </a>
          <a href="#" class="mobile-menu-btn-register signup-link" onclick="openLoginModal('signup'); return false;">
            Register
          </a>
          <div class="mobile-menu-divider"></div>

          <!-- Footer Links Section -->
          <div class="mobile-footer-links">
            <a href="#" target="_blank" rel="noopener noreferrer" class="mobile-footer-link">Telegram GrinDroid<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-2px;margin-left:6px"><path d="M21.94 4.6 18.6 20.34c-.25 1.1-.9 1.38-1.83.86l-5.05-3.72-2.44 2.35c-.27.27-.5.5-1.02.5l.36-5.16 9.4-8.49c.41-.36-.09-.56-.63-.2L5.18 13.1l-5-1.57c-1.09-.34-1.11-1.09.23-1.61l19.55-7.53c.9-.34 1.7.2 1.98 1.21z"/></svg></a>
            <a href="#" target="_blank" rel="noopener noreferrer" class="mobile-footer-link">Discord GrinDroid<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-2px;margin-left:6px"><path d="M20.32 4.37A19.8 19.8 0 0 0 15.45 3a13.7 13.7 0 0 0-.62 1.27 18.27 18.27 0 0 0-5.67 0A13.6 13.6 0 0 0 8.55 3a19.74 19.74 0 0 0-4.88 1.37C.6 8.96-.24 13.45.17 17.87a19.9 19.9 0 0 0 6 3.03c.48-.66.91-1.36 1.28-2.1-.7-.26-1.37-.58-2.01-.96.17-.12.33-.25.49-.38a14.2 14.2 0 0 0 12.16 0c.16.13.32.26.49.38-.64.38-1.31.7-2.01.96.37.74.8 1.44 1.28 2.1a19.85 19.85 0 0 0 6-3.03c.49-5.12-.83-9.57-3.5-13.5ZM8.02 15.15c-1.18 0-2.15-1.08-2.15-2.41s.95-2.42 2.15-2.42 2.17 1.09 2.15 2.42c0 1.33-.95 2.41-2.15 2.41Zm7.96 0c-1.18 0-2.15-1.08-2.15-2.41s.95-2.42 2.15-2.42 2.17 1.09 2.15 2.42c0 1.33-.95 2.41-2.15 2.41Z"/></svg><span style="margin-left:6px;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;background:linear-gradient(135deg,#ec4899,#a855f7);color:#fff;padding:1px 6px;border-radius:8px;vertical-align:1px">new</span></a>
            <a href="${NAV_PREFIX}/about" class="mobile-footer-link">About</a>
            <a href="${NAV_PREFIX}/contact" class="mobile-footer-link">Contact</a>
            <!-- Language switcher sits here, not at the bottom of the menu:
                 below the payment icons it was off-screen on phones and users
                 could not scroll far enough to reach it. (2026-08-06) -->
            <div class="mobile-lang-switch" id="mobileLangSwitch"></div>
            <a href="${NAV_PREFIX}/privacy-policy" class="mobile-footer-link">Privacy Policy</a>
            <a href="${NAV_PREFIX}/terms-and-conditions" class="mobile-footer-link">Terms & Conditions</a>
            <a href="${NAV_PREFIX}/2257" class="mobile-footer-link">18 U.S.C. 2257</a>
            <a href="${NAV_PREFIX}/about#moderation" class="mobile-footer-link">AI Moderation Policy</a>
            <a href="#" target="_blank" rel="noopener noreferrer" class="mobile-footer-link">AIChatCompanions.com <span style="color: #FFD700; filter: brightness(1.2);">★★★★★</span></a>
            <a href="#" target="_blank" rel="noopener noreferrer" class="mobile-footer-link">BestAICompanions.net <span style="color: #FFD700; filter: brightness(1.2);">★★★★★</span></a>
          </div>

          <!-- Payment Icons -->
          <div class="mobile-payment-icons">
            <img src="/_ext/cdn.selira.ai/payment-icons/visa-logo-white.webp" alt="Visa" class="mobile-payment-icon" loading="lazy">
            <img src="/_ext/cdn.selira.ai/payment-icons/mastercard-icon.webp" alt="Mastercard" class="mobile-payment-icon" loading="lazy">
            <img src="/_ext/cdn.selira.ai/payment-icons/apple-pay-icon.png" alt="Apple Pay" class="mobile-payment-icon" loading="lazy">
            <img src="/_ext/cdn.selira.ai/payment-icons/google-pay-mark.png" alt="Google Pay" class="mobile-payment-icon" loading="lazy">
            <img src="/_ext/cdn.selira.ai/payment-icons/bitcoin-selira-ai.webp" alt="Bitcoin" class="mobile-payment-icon" loading="lazy">
          </div>
        </nav>
      </div>
    </div>
    
    <!-- Mobile Search Overlay -->
    <div class="mobile-search-overlay" id="mobileSearchOverlay">
      <div class="mobile-search-content">
        <div class="mobile-search-header">
          <div class="mobile-search-input-wrapper">
            <input type="text" class="mobile-search-input" placeholder="blonde" id="mobileSearchInput">
            <button class="mobile-search-close" id="mobileSearchClose">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
  
  // Insert at the beginning of body
  document.body.insertBefore(mobileNav, document.body.firstChild);

  // Language switcher: build from the page's hreflang alternates (complete on every
  // baked page). Lets mobile users switch locale — the desktop footer has its own
  // <details> switcher, but the hamburger had none. Sets the sticky selira_locale
  // cookie so the CF worker respects the choice.
  (function () {
    var el = document.getElementById('mobileLangSwitch');
    if (!el) return;
    var FLAG = { en: '🇬🇧', de: '🇩🇪', nl: '🇳🇱', fr: '🇫🇷', es: '🇪🇸', it: '🇮🇹', pt: '🇧🇷', 'pt-BR': '🇧🇷', pl: '🇵🇱', tr: '🇹🇷', ru: '🇷🇺', ja: '🇯🇵', ko: '🇰🇷', id: '🇮🇩', sv: '🇸🇪', th: '🇹🇭' };
    var NAT = { en: 'English', de: 'Deutsch', nl: 'Nederlands', fr: 'Français', es: 'Español', it: 'Italiano', pt: 'Português', 'pt-BR': 'Português', pl: 'Polski', tr: 'Türkçe', ru: 'Русский', ja: '日本語', ko: '한국어', id: 'Bahasa', sv: 'Svenska', th: 'ไทย' };
    var cur = (window.location.pathname.match(/^\/([a-z]{2}(?:-[A-Z]{2})?)(\/|$)/) || [])[1];
    if (!cur || !FLAG[cur]) cur = 'en';
    var alts = {};
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(function (l) {
      var lang = l.getAttribute('hreflang');
      if (lang && lang !== 'x-default' && FLAG[lang]) alts[lang] = l.getAttribute('href');
    });
    var langs = Object.keys(alts);
    if (langs.length < 2) return; // no localized versions on this page
    var flags = langs.sort().map(function (m) {
      var on = m === cur;
      return '<a href="' + alts[m] + '" onclick="document.cookie=\'selira_locale=' + m + ';path=/;max-age=31536000;SameSite=Lax\'" '
        + 'style="display:flex;align-items:center;gap:9px;padding:9px 14px;border-radius:8px;text-decoration:none;font-size:14px;'
        + 'color:' + (on ? '#fff' : '#cbb8d4') + ';background:' + (on ? 'rgba(206,147,216,0.16)' : 'transparent') + '">'
        + FLAG[m] + '<span>' + (NAT[m] || m) + '</span></a>';
    }).join('');
    // Collapsing dropdown (mirrors the desktop footer <details> switcher): shows the
    // current language collapsed, taps open to reveal the full list — instead of
    // stacking every language permanently in the hamburger.
    el.innerHTML =
      '<div style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#888;padding:14px 14px 6px">Language</div>'
      + '<details class="mobile-lang-dd" data-i18n-skip>'
      + '<summary style="list-style:none;cursor:pointer;display:flex;align-items:center;gap:9px;padding:9px 14px;border-radius:8px;font-size:14px;color:#fff;background:rgba(255,255,255,0.05)">'
      + FLAG[cur] + '<span>' + (NAT[cur] || cur) + '</span>'
      + '<span class="mobile-lang-chev" style="margin-left:auto;font-size:10px;opacity:.6">▼</span>'
      + '</summary>'
      + '<div style="padding-top:4px">' + flags + '</div>'
      + '</details>';
  })();

  // Localized (/de /nl /fr /es …) pages: this menu markup is hardcoded with English
  // hrefs. On a localized page, prefix internal links that have a translated version so
  // mobile users stay in-locale (desktop sidebar + footer are already baked with /xx/
  // links). Pages without a localized version (pricing, privacy-policy, terms) stay EN.
  (function () {
    var m = window.location.pathname.match(/^\/(de|nl|fr|es|pt|pl|th|ja|it|sv|ko|tr|id)(\/|$)/);
    if (!m) return;
    var loc = m[1];
    var TRANSLATED = { '/':1,'/rewards':1,'/livecam':1,'/feed':1,'/my-companions':1,'/my-gens':1,'/create':1,'/free-nsfw-image-generator':1,'/profile':1,'/affiliate-program':1,'/about':1,'/contact':1,'/2257':1 };
    mobileNav.querySelectorAll('a[href^="/"]').forEach(function (a) {
      var href = a.getAttribute('href');
      if (href.indexOf('/' + loc + '/') === 0 || href === '/' + loc || href === '/' + loc + '/') return;
      var pathOnly = href.split('?')[0].split('#')[0];
      if (!TRANSLATED[pathOnly]) return;
      // Home '/' → '/de/' (trailing slash) so the localized home link doesn't 301.
      a.setAttribute('href', '/' + loc + (href === '/' ? '/' : href));
    });
  })();

  // Add styles
  addMobileNavStyles();

  // Light up the Earn Credits notification badge now the menu exists.
  if (window.refreshRewardsBadge) setTimeout(window.refreshRewardsBadge, 50);
}

// Add mobile navigation styles
function addMobileNavStyles() {
  if (document.getElementById('mobile-nav-styles')) return;
  
  const styles = document.createElement('style');
  styles.id = 'mobile-nav-styles';
  styles.textContent = `
    #selira-mobile-nav {
      display: none;
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 999998;
    }
    
    .mobile-nav-bar {
      background: var(--bg-secondary, #1a1a1a);
      border-bottom: 1px solid var(--border, #333333);
      padding: 6px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 48px;
    }
    
    .mobile-nav-left,
    .mobile-nav-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    .mobile-nav-center {
      flex: 1;
      display: flex;
      justify-content: center;
    }
    
    .mobile-logo {
      font-family: 'Playfair Display', serif;
      font-size: 20px;
      font-weight: 700;
      color: var(--accent, #ce93d8);
      text-decoration: none;
    }
    
    .mobile-nav-btn {
      background: none;
      border: none;
      color: var(--text-primary, #ffffff);
      cursor: pointer;
      padding: 8px;
      border-radius: 8px;
      transition: background 0.2s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
    }
    
    .mobile-nav-btn:hover {
      background: var(--bg-tertiary, #2a2a2a);
    }
    
    .hamburger-lines {
      display: flex;
      flex-direction: column;
      gap: 3px;
      width: 20px;
    }
    
    .hamburger-lines span {
      display: block;
      height: 2px;
      background: var(--text-primary, #ffffff);
      border-radius: 1px;
      transition: all 0.3s ease;
    }
    
    .mobile-menu-btn.active .hamburger-lines span:nth-child(1) {
      transform: rotate(45deg) translate(5px, 5px);
    }
    
    .mobile-menu-btn.active .hamburger-lines span:nth-child(2) {
      opacity: 0;
    }
    
    .mobile-menu-btn.active .hamburger-lines span:nth-child(3) {
      transform: rotate(-45deg) translate(7px, -6px);
    }
    
    .search-icon,
    .profile-icon {
      font-size: 18px;
    }
    
    /* Mobile Menu Overlay */
    .mobile-menu-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.8);
      backdrop-filter: blur(4px);
      display: none;
      z-index: 999999;
    }
    
    .mobile-menu-overlay.show {
      display: block;
    }
    
    .mobile-menu-content {
      background: var(--bg-secondary, #1a1a1a);
      height: 100vh;
      width: 280px;
      position: fixed;
      left: 0;
      top: 0;
      transform: translateX(-100%);
      transition: transform 0.3s ease;
      overflow-y: auto;
    }
    
    .mobile-menu-overlay.show .mobile-menu-content {
      transform: translateX(0);
    }
    
    .mobile-menu-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      border-bottom: 1px solid var(--border, #333333);
    }
    
    .mobile-menu-logo {
      font-family: 'Playfair Display', serif;
      font-size: 20px;
      font-weight: 700;
      color: var(--accent, #ce93d8);
    }
    
    .mobile-menu-close {
      background: none;
      border: none;
      color: var(--text-primary, #ffffff);
      font-size: 20px;
      cursor: pointer;
      padding: 8px;
      border-radius: 8px;
      transition: background 0.2s ease;
    }
    
    .mobile-menu-close:hover {
      background: var(--bg-tertiary, #2a2a2a);
    }
    
    .mobile-menu-nav {
      padding: 12px 0;
    }

    .mobile-menu-link {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 20px;
      color: var(--text-primary, #ffffff);
      text-decoration: none;
      transition: background 0.2s ease;
      font-size: 15px;
    }
    
    .mobile-menu-link:hover {
      background: var(--bg-tertiary, #2a2a2a);
    }

    .menu-icon {
      width: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    /* Inline NEW badge style — duplicates the sidebar's .nav-new-badge so the
       mobile menu shows it correctly even on pages that don't define it. */
    .mobile-menu-link .nav-new-badge {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 1px;
      background: var(--accent, #ce93d8);
      color: white;
      padding: 2px 6px;
      border-radius: 4px;
      line-height: 1;
      margin-left: auto;
    }

    .mobile-menu-link .nav-notif-badge {
      margin-left: 6px;
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: var(--accent-secondary, #ec4899);
      color: #fff;
      font-size: 11px;
      font-weight: 700;
      border-radius: 9px;
      line-height: 1;
    }

    .menu-icon svg {
      stroke: var(--accent, #ce93d8);
    }

    .mobile-menu-btn-register {
      display: block;
      margin: 6px 20px;
      padding: 10px 16px;
      background: var(--accent, #ce93d8);
      color: white;
      border: 1px solid transparent;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      text-align: center;
      text-decoration: none;
      transition: all 0.2s ease;
    }

    .mobile-menu-link.mobile-menu-upgrade {
      background: linear-gradient(135deg, #ec4899 0%, #d946ef 100%);
      color: #ffffff !important;
      border-radius: 10px;
      font-weight: 600;
      box-shadow: 0 4px 14px rgba(236, 72, 153, 0.35);
      transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;
    }

    .mobile-menu-link.mobile-menu-upgrade:hover {
      background: linear-gradient(135deg, #ec4899 0%, #d946ef 100%);
      transform: translateY(-1px);
      box-shadow: 0 6px 18px rgba(236, 72, 153, 0.5);
      filter: brightness(1.05);
    }

    .mobile-menu-link.mobile-menu-upgrade .menu-icon svg {
      stroke: #ffffff;
    }

    .mobile-menu-link.mobile-menu-upgrade span {
      color: #ffffff;
    }

    .mobile-menu-btn-register:hover {
      background: var(--accent-hover, #c49563);
    }

    .mobile-menu-divider {
      height: 1px;
      background: var(--border, #333333);
      margin: 10px 20px;
    }

    /* Mobile Footer Links */
    .mobile-footer-links {
      display: flex;
      flex-direction: column;
      padding: 0 20px 16px;
      gap: 2px;
    }

    .mobile-footer-link {
      color: rgba(255, 255, 255, 0.5);
      text-decoration: none;
      font-size: 11px;
      font-weight: 400;
      padding: 4px 0;
      transition: color 0.2s ease;
      line-height: 1.3;
    }

    .mobile-footer-link:hover {
      color: rgba(255, 255, 255, 0.8);
    }

    /* Mobile Payment Icons */
    .mobile-payment-icons {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 20px 16px;
      opacity: 0.7;
    }

    .mobile-payment-icon {
      height: 18px;
      width: auto;
      transition: opacity 0.2s ease;
    }

    .mobile-payment-icon:hover {
      opacity: 1;
    }

    /* Mobile Search Overlay */
    .mobile-search-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: var(--bg-primary, #0a0a0a);
      display: none;
      z-index: 999999;
    }
    
    .mobile-search-overlay.show {
      display: block;
    }
    
    .mobile-search-header {
      display: flex;
      align-items: center;
      padding: 16px;
      border-bottom: 1px solid var(--border, #333333);
    }

    .mobile-search-input-wrapper {
      position: relative;
      flex: 1;
      display: flex;
      align-items: center;
    }

    .mobile-search-input {
      flex: 1;
      background: var(--bg-secondary, #1a1a1a);
      border: 1px solid var(--border, #333333);
      border-radius: 12px;
      padding: 12px 48px 12px 16px;
      color: var(--text-primary, #ffffff);
      font-size: 16px;
      outline: none;
      width: 100%;
    }

    .mobile-search-input:focus {
      border-color: var(--accent, #ce93d8);
    }

    .mobile-search-input::placeholder {
      color: var(--text-muted, #888888);
    }

    .mobile-search-close {
      position: absolute;
      right: 8px;
      background: none;
      border: none;
      color: var(--text-muted, #888888);
      cursor: pointer;
      padding: 8px;
      border-radius: 8px;
      transition: all 0.2s ease;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .mobile-search-close svg {
      stroke: var(--text-muted, #888888);
    }

    .mobile-search-close:hover {
      background: var(--bg-tertiary, #2a2a2a);
    }

    .mobile-search-close:hover svg {
      stroke: var(--text-primary, #ffffff);
    }
    
    /* Show mobile nav on mobile + tablet devices (1024px covers Amazon Fire tablets at 1024x600) */
    @media (max-width: 1024px) {
      #selira-mobile-nav {
        display: block;
      }
      
      /* Add padding to body to account for mobile nav - ensure scrolling works */
      body {
        padding-top: 48px !important;
        overflow-x: hidden;
        overflow-y: auto;
      }
      
      /* Ensure html can scroll */
      html {
        overflow-x: hidden;
        overflow-y: auto;
      }
      
      /* Hide desktop navigation elements */
      .sidebar,
      .top-header,
      .mobile-header {
        display: none !important;
      }
      
      /* Adjust main content */
      .main-content {
        margin-left: 0 !important;
        min-height: calc(100vh - 48px);
        overflow-y: auto;
      }
      
      .app-container {
        flex-direction: column;
        min-height: 100vh;
      }
      
      /* Fix any potential overflow issues */
      .main-content * {
        max-width: 100%;
        box-sizing: border-box;
      }
    }
    
    /* Animation for menu items */
    @keyframes slideInLeft {
      from {
        opacity: 0;
        transform: translateX(-20px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }
    
    .mobile-menu-overlay.show .mobile-menu-link {
      animation: slideInLeft 0.3s ease forwards;
    }

    /* Collapsing language dropdown in the hamburger (mirrors desktop footer switcher) */
    .mobile-lang-dd summary { outline: none; }
    .mobile-lang-dd summary::-webkit-details-marker { display: none; }
    .mobile-lang-dd summary::marker { content: ''; }
    .mobile-lang-chev { transition: transform 0.2s ease; }
    .mobile-lang-dd[open] .mobile-lang-chev { transform: rotate(180deg); }
  `;
  
  document.head.appendChild(styles);
  
  // Add mobile scrolling fix for all pages
  addMobileScrollFix();
}

// Add mobile scrolling fix
function addMobileScrollFix() {
  // Only apply on mobile devices
  if (window.innerWidth <= 1024) {
    // Ensure body and html can scroll
    document.documentElement.style.overflowY = 'auto';
    document.documentElement.style.overflowX = 'hidden';
    document.body.style.overflowY = 'auto';
    document.body.style.overflowX = 'hidden';
    
    // Fix any height constraints that might prevent scrolling
    document.body.style.minHeight = '100vh';
    document.documentElement.style.minHeight = '100vh';
    
    // Ensure proper box-sizing
    document.body.style.boxSizing = 'border-box';
    
    // Add CSS for better mobile scrolling
    const scrollFix = document.createElement('style');
    scrollFix.id = 'mobile-scroll-fix';
    scrollFix.textContent = `
      @media (max-width: 1024px) {
        * {
          -webkit-overflow-scrolling: touch;
        }

        body, html {
          overflow-x: hidden !important;
          overflow-y: auto !important;
          height: auto !important;
          /* Lock horizontal panning entirely — only vertical pan/scroll on mobile */
          touch-action: pan-y;
          overscroll-behavior-x: none;
        }

        .main-content, .profile-section, .pricing-section {
          overflow-y: auto !important;
          -webkit-overflow-scrolling: touch;
        }

        /* Mobile bottom navigation — pin to the actual viewport bottom on
           iOS even as Safari's URL bar collapses/expands. Without the
           translate3d layer-promotion the nav floats above the safe area
           when the page is scrolled. */
        .mobile-bottom-nav {
          -webkit-transform: translate3d(0, 0, 0) !important;
          transform: translate3d(0, 0, 0) !important;
          -webkit-backface-visibility: hidden;
          backface-visibility: hidden;
        }
      }
    `;
    
    if (!document.getElementById('mobile-scroll-fix')) {
      document.head.appendChild(scrollFix);
    }
  }
}

// Attach event listeners
function attachMobileNavEvents() {
  const menuBtn = document.getElementById('mobileMenuBtn');
  const menuClose = document.getElementById('mobileMenuClose');
  const menuOverlay = document.getElementById('mobileMenuOverlay');
  const searchBtn = document.getElementById('mobileSearchBtn');
  const searchClose = document.getElementById('mobileSearchClose');
  const searchOverlay = document.getElementById('mobileSearchOverlay');
  const searchInput = document.getElementById('mobileSearchInput');
  const profileBtn = document.getElementById('mobileProfileBtn');
  
  // Menu toggle
  menuBtn.addEventListener('click', function() {
    // Always use mobile menu on mobile - chat sidebar is desktop only
    menuOverlay.classList.add('show');
    menuBtn.classList.add('active');
  });
  
  // Menu close
  menuClose.addEventListener('click', closeMobileMenu);
  
  // Close menu on overlay click
  menuOverlay.addEventListener('click', function(e) {
    if (e.target === menuOverlay) {
      closeMobileMenu();
    }
  });
  
  // Search toggle (search button removed from nav, but keep handlers if element exists)
  if (searchBtn) {
    searchBtn.addEventListener('click', function() {
      searchOverlay.classList.add('show');
      setTimeout(() => searchInput.focus(), 100);
    });
  }

  // Search close
  if (searchClose) {
    searchClose.addEventListener('click', closeMobileSearch);
  }

  // Close search on overlay click
  if (searchOverlay) {
    searchOverlay.addEventListener('click', function(e) {
      if (e.target === searchOverlay) {
        closeMobileSearch();
      }
    });
  }

  // Profile button - handle both authenticated and non-authenticated states
  profileBtn.addEventListener('click', function() {
    if (window.isUserAuthenticated && window.isUserAuthenticated()) {
      // User is authenticated, go to pricing plans
      window.location.href = NAV_PREFIX + '/pricing';
    } else {
      // Guests: navigate to /create so they enter the create flow first.
      // The create page itself handles auth (signup happens contextually
      // there). This produces fewer dead-ends than dropping a signup modal
      // on every page that simply wants the user moving forward.
      window.location.href = NAV_PREFIX + '/create';
    }
  });
  
  // Search functionality
  if (searchInput) {
    searchInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        const query = searchInput.value.trim();
        if (query) {
          window.location.href = `${NAV_PREFIX}/search-results?q=${encodeURIComponent(query)}`;
        }
      }
    });
  }

  // Close menu when login/signup links are clicked
  const loginLink = document.querySelector('.mobile-menu-nav .login-link');
  const signupLink = document.querySelector('.mobile-menu-nav .signup-link');

  if (loginLink) {
    loginLink.addEventListener('click', function() {
      closeMobileMenu();
    });
  }

  if (signupLink) {
    signupLink.addEventListener('click', function() {
      closeMobileMenu();
    });
  }

  // Close menus on escape key
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      closeMobileMenu();
      closeMobileSearch();
    }
  });
}

// Close mobile menu
function closeMobileMenu() {
  const menuOverlay = document.getElementById('mobileMenuOverlay');
  const menuBtn = document.getElementById('mobileMenuBtn');
  
  menuOverlay.classList.remove('show');
  menuBtn.classList.remove('active');
}

// Close mobile search
function closeMobileSearch() {
  const searchOverlay = document.getElementById('mobileSearchOverlay');
  const searchInput = document.getElementById('mobileSearchInput');
  
  searchOverlay.classList.remove('show');
  searchInput.value = '';
}

// Export functions for external use
window.SeliraMobileNav = {
  show: () => document.getElementById('selira-mobile-nav').style.display = 'block',
  hide: () => document.getElementById('selira-mobile-nav').style.display = 'none',
  closeMenu: closeMobileMenu,
  closeSearch: closeMobileSearch
};
