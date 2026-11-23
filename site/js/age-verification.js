/**
 * GrinDroid Age Verification System
 * Shows 18+ popup on first visit to the website
 */

// ---------------------------------------------------------------------------
// A/B: language picker inside the 18+ gate
//
// The gate is the one moment every first-time visitor already has to click, so
// the language choice rides along for free: the detected language is
// PRE-SELECTED and the existing "Yes, I am 18+" button both verifies and
// navigates. Accepting the detection costs ZERO extra clicks; correcting it
// costs one tap on a flag (nothing navigates until confirm).
//
// This deliberately does NOT auto-redirect on arrival — that mechanism was
// removed on 2026-08-07 (f89bff55) because it bounced visitors off the URL
// they asked for. Here the visitor picks, so the URL they get is one they
// chose.
//
// Rollout is capped at AB_LOCALE_PCT of first-time visitors; the rest see the
// unchanged gate and act as control. Bucket is assigned once, only at the
// moment the gate actually shows, and stored for the signup join.
// ---------------------------------------------------------------------------
// SHIPPED to 100% on 2026-08-21. The test ran 15-08..21-08, 5,602 against 9,788
// gate views, powered for +10% on the primary metric.
//
// The result was split, and the primary metric LOST: signup per gate view fell
// 6.9% (25.60% against 27.48%, p=0.011). A picker is a step, and some people
// leave on a step. But of those who did sign up, 42.9% more went on to chat
// (35.70% against 24.98%, p<0.001).
//
// End to end that is decisive. Chatters per gate view: 9.14% against 6.87%,
// z=5.09 — a third more people reach a conversation. Signups are not the goal;
// people who chat and stay are, and this trades 7% of the former for 33% more
// of the latter.
//
// The paid line read +228% at p=0.044 and is NOT evidence: seven customers
// against four. The report itself puts the requirement at ~268,600 signups per
// arm. Test four metrics and one clears p<0.05 on its own.
//
// Guardrail stayed clean: gate completion 92.20% against 93.01%, n.s.
//
// One thing the design cannot separate: whether the chat lift comes from the
// language or from self-selection, since someone willing to pick a language may
// have been the more motivated visitor anyway. Both explanations predict this
// data. It does not change the decision — the chatters arrive either way — but
// it is why this is not evidence that translation itself lifts engagement 43%.
const AB_LOCALE_PCT = 100;             // % of first-time visitors in treatment
const AB_LOCALE_KEY = 'selira_ab_locale';

// ---------------------------------------------------------------------------
// SECOND A/B, started 2026-08-21: picker against automatic.
//
// The picker won its own test and shipped to 100%, but it costs signups (-6.9%,
// p=0.011) because it is a step. The open question is whether the STEP is what
// pays for the +42.9% lift in chatting, or whether simply arriving in your own
// language does it. If automatic wins, we get the language benefit without
// paying the signup toll.
//
// This is NOT the mechanism removed on 2026-08-07 (f89bff55), and the
// difference is the whole reason it is safe to try again. That was a Cloudflare
// worker issuing a 302 on EVERY request from Accept-Language, so it bounced
// crawlers and bounced visitors off the URL they asked for before they had done
// anything. deploy-cf-worker.js now refuses to upload a worker containing
// routing logic, and this does not go near it.
//
// Here the navigation happens on the CONFIRM CLICK, inside a gate the visitor
// has to pass anyway, to the localized version of the very page they landed on
// (read from its own hreflang alternates). A crawler never clicks, so it never
// redirects — which is exactly what the worker got wrong.
//
// Honest about what stays true: the automatic arm still takes a visitor off the
// URL they asked for. That was the objection then and it is the objection now.
// The difference is that this time it is measured, and one constant turns it
// off.
// ── CONCLUDED 2026-09-04: automatic for everyone ──────────────────────────────
// The test is over and the decision is made — language follows the browser, there is
// no picker any more. 100 means abLocaleMode() returns 'auto' without consulting the
// stored bucket, so returning visitors who were once assigned 'picker' also move over
// rather than keeping the old gate forever.
//
// The trade this accepts, from the first test above: the picker bought +33% chatters
// per gate view (9.14% against 6.87%, z=5.09) at a cost of 6.9% of signups. Going
// automatic keeps the language and drops the step; whether it keeps the chat lift is
// exactly what the second test could not settle, so treat the engagement numbers in
// this file as history, not as a prediction of what happens next.
const AB_AUTO_PCT = 100;               // % of the locale treatment that gets automatic
const AB_AUTO_KEY = 'selira_ab_autolocale';

// picker | auto. Assigned once, alongside the locale bucket.
function abLocaleMode() {
  // Both edges WRITE as well as return, for the reason abLocaleVariant() spells
  // out: signup reads this key, so an early return with nothing stored leaves
  // every user unattributable — and a test whose winner ships to 100% is exactly
  // when you still want to see its effect on the people arriving after.
  if (AB_AUTO_PCT <= 0) {
    try { localStorage.setItem(AB_AUTO_KEY, 'picker'); } catch (e) {}
    return 'picker';
  }
  if (AB_AUTO_PCT >= 100) {
    try { localStorage.setItem(AB_AUTO_KEY, 'auto'); } catch (e) {}
    return 'auto';
  }
  let m = localStorage.getItem(AB_AUTO_KEY);
  if (m !== 'picker' && m !== 'auto') {
    m = (Math.random() * 100 < AB_AUTO_PCT) ? 'auto' : 'picker';
    localStorage.setItem(AB_AUTO_KEY, m);
  }
  return m;
}
// /chat is excluded until the localized chat copy has had a key-term review —
// it is the most-hit URL on the site, so a bad translation there is expensive.
// Flip to [] to include it.
// Matches /chat, /de/chat and the .html form Netlify also serves.
const AB_LOCALE_EXCLUDE = [/^\/(?:[a-z]{2}\/)?chat(?:\.html)?(?:\/|$)/];

const AB_FLAG = { en: '🇬🇧', de: '🇩🇪', nl: '🇳🇱', fr: '🇫🇷', es: '🇪🇸', it: '🇮🇹', pt: '🇧🇷', pl: '🇵🇱', tr: '🇹🇷', ja: '🇯🇵', ko: '🇰🇷', id: '🇮🇩', sv: '🇸🇪', th: '🇹🇭' };
const AB_NATIVE = { en: 'English', de: 'Deutsch', nl: 'Nederlands', fr: 'Français', es: 'Español', it: 'Italiano', pt: 'Português', pl: 'Polski', tr: 'Türkçe', ja: '日本語', ko: '한국어', id: 'Bahasa Indonesia', sv: 'Svenska', th: 'ไทย' };
// Country -> locale, used only when the browser language says nothing useful.
// Selira's own traffic shows why both signals are needed: the Netherlands
// sends ~2650 sessions/28d but only ~545 with a Dutch browser locale.
const AB_COUNTRY_LOCALE = {
  DE: 'de', AT: 'de', CH: 'de', NL: 'nl', BE: 'nl', FR: 'fr', ES: 'es',
  MX: 'es', AR: 'es', CO: 'es', CL: 'es', PE: 'es', BR: 'pt', PT: 'pt',
  IT: 'it', PL: 'pl', TR: 'tr', JP: 'ja', KR: 'ko', ID: 'id', SE: 'sv', TH: 'th'
};

// Locale of the page we are on right now (English root = 'en').
function abPageLocale() {
  const m = window.location.pathname.match(/^\/([a-z]{2})(?:\/|$)/);
  return (m && AB_FLAG[m[1]]) ? m[1] : 'en';
}

// Localized versions of THIS page, read from its own hreflang alternates so a
// visitor on /ai-girlfriend lands on /de/ai-girlfriend, not on the homepage.
function abAlternates() {
  const alts = {};
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(function (l) {
    const lang = l.getAttribute('hreflang');
    const href = l.getAttribute('href');
    if (lang && href && AB_FLAG[lang]) alts[lang] = href;
  });
  return alts;
}

// Best guess at the visitor's language. An explicit browser setting outranks
// their IP; geo is the fallback and arrives async (see abResolveGeoLocale).
function abBrowserLocale(available) {
  const langs = navigator.languages && navigator.languages.length
    ? navigator.languages
    : [navigator.language || ''];
  for (const l of langs) {
    const base = String(l).toLowerCase().split('-')[0];
    if (available[base]) return base;
  }
  return null;
}

// Treatment bucket. Assigned ONCE, and only where the picker can actually do
// something — so a visitor on an excluded path never burns their bucket.
function abLocaleVariant() {
  // A full rollout has to beat the stored bucket, or every returning visitor
  // who was assigned to control keeps missing the picker forever — and after a
  // week of testing that is a large share of the people who come back.
  //
  // It must still WRITE that bucket, though. Returning early without storing is
  // what made the follow-up test unreadable: supabase-auth.js reads this key at
  // signup, so an unwritten key meant `Users.ab_locale` stayed empty for
  // everyone (535 of 541 in the 22-08 cohort), and with it every downstream
  // number the test existed to produce. Overwrite rather than respect a stored
  // 'control', so the value on the user matches the experience they got.
  if (AB_LOCALE_PCT >= 100) {
    try { localStorage.setItem(AB_LOCALE_KEY, 'treatment'); } catch (e) {}
    return 'treatment';
  }
  let v = localStorage.getItem(AB_LOCALE_KEY);
  if (v !== 'treatment' && v !== 'control') {
    v = (Math.random() * 100 < AB_LOCALE_PCT) ? 'treatment' : 'control';
    localStorage.setItem(AB_LOCALE_KEY, v);
  }
  return v;
}

// GA4 drops any event that reaches the dataLayer before a gtag('config') for
// the measurement ID. The pages defer gtag.js by 1s and only call config in its
// onload, so measured live on trolly.local config lands ~1057ms AFTER the gate has
// already fired its exposure — and `typeof gtag === 'function'` does not catch
// it, because gtag exists from the start and merely pushes into a queue that has
// nowhere to go yet. That silently ate ~76% of the exposures, which is the
// denominator of the whole experiment, keeping only the slow devices whose
// DOMContentLoaded happened to land after gtag.js.
function abGaConfigured() {
  const dl = window.dataLayer;
  if (!dl || !dl.length) return false;
  for (let i = 0; i < dl.length; i++) {
    if (dl[i] && dl[i][0] === 'config') return true;
  }
  return false;
}

function abTrack(name, params) {
  if (typeof gtag !== 'function') return;
  const send = function () {
    try { gtag('event', name, params); } catch (e) { /* analytics must never block the gate */ }
  };
  if (abGaConfigured()) { send(); return; }
  // Hold the event until config has run. 200ms polling, capped at ~20s so a
  // page where GA never loads (blocked) does not keep a timer alive.
  let tries = 0;
  const timer = setInterval(function () {
    if (abGaConfigured()) { clearInterval(timer); send(); }
    else if (++tries >= 100) clearInterval(timer);
  }, 200);
}

// Initialize age verification when DOM loads
document.addEventListener('DOMContentLoaded', function() {
  checkAgeVerification();
});

// Check if user needs age verification
function checkAgeVerification() {
  // Check if user has already verified their age (stored permanently)
  if (!localStorage.getItem('trolly_age_verified_21_v1')) {
    showAgeVerificationPopup();
  }
}

// Show age verification popup
function showAgeVerificationPopup() {
  createAgeVerificationHTML();
  
  const overlay = document.getElementById('age-verification-overlay');
  overlay.classList.add('show');
  
  // Prevent scrolling
  document.body.style.overflow = 'hidden';
}

// Create age verification HTML
function createAgeVerificationHTML() {
  // Check if already exists
  if (document.getElementById('age-verification-overlay')) return;

  // Decide up front whether this visitor gets the language picker. Only
  // pages that actually HAVE localized versions, and only outside the
  // excluded paths — otherwise the bucket would be spent on a gate that
  // cannot show a picker, which would dilute the treatment arm with
  // untreated visitors.
  const alternates = abAlternates();
  const pageLocale = abPageLocale();
  const eligible = Object.keys(alternates).length >= 2
    && !AB_LOCALE_EXCLUDE.some(function (re) { return re.test(window.location.pathname); });
  const variant = eligible ? abLocaleVariant() : null;
  const inTreatment = variant === 'treatment';
  abLocaleMode_ = inTreatment ? abLocaleMode() : null;
  const showPicker = inTreatment && abLocaleMode_ === 'picker';

  // Both arms need the detected locale: the picker pre-selects it, the
  // automatic arm navigates to it on confirm.
  if (inTreatment) {
    abSelectedLocale = abBrowserLocale(alternates) || pageLocale;
    abLocaleSource = abSelectedLocale === pageLocale ? 'page' : 'browser';
  }

  const ageVerification = document.createElement('div');
  ageVerification.id = 'age-verification-overlay';
  ageVerification.className = 'age-verification-overlay';
  ageVerification.innerHTML = `
    <div class="age-verification-modal">
      <div class="age-verification-content">
        <div class="age-verification-logo-section">
          <img src="/images/selira-ai-logo-pink.png" alt="GrinDroid" class="age-verification-logo-img" />
        </div>

        <div class="age-verification-body">
          <h2 class="age-verification-title">Age Verification</h2>
          <p class="age-verification-description">
            You must be at least 18 years old to use Selira.
          </p>
        </div>

        ${showPicker ? `
        <div class="age-lang-section">
          <div class="age-lang-label">
            Continue in <span id="age-lang-name">${AB_NATIVE[abSelectedLocale] || 'English'}</span>
          </div>
          <div class="age-lang-flags" role="radiogroup" aria-label="Choose your language">
            ${Object.keys(alternates).sort(function (a, b) {
              return a === 'en' ? -1 : b === 'en' ? 1 : a.localeCompare(b);
            }).map(function (code) {
              return `<button type="button" role="radio" class="age-lang-flag${code === abSelectedLocale ? ' selected' : ''}"
                data-locale="${code}" title="${AB_NATIVE[code] || code}" aria-label="${AB_NATIVE[code] || code}"
                aria-checked="${code === abSelectedLocale}"
                onclick="selectAgeLanguage('${code}')">${AB_FLAG[code]}</button>`;
            }).join('')}
          </div>
        </div>` : ''}

        <div class="age-verification-footer">
          <button class="age-btn age-btn-confirm" onclick="confirmAgeVerification()">
            Yes, I am 18+
          </button>
          <button class="age-btn age-btn-deny" onclick="denyAgeVerification()">
            No, I am not
          </button>
        </div>

        <div class="age-verification-disclaimer">
          By continuing, you confirm that you are at least 18 years old and agree to our <a href="/terms-and-conditions" target="_blank">Terms of Service</a> and <a href="/privacy-policy" target="_blank">Privacy Policy</a>.
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(ageVerification);
  addAgeVerificationStyles();

  if (variant) {
    abTrack('ab_locale_exposure', {
      ab_locale_variant: variant,
      // The arm has to ride on the EXPOSURE, not only on the confirm, or the
      // second test has no denominator — the same mistake that made the first
      // one unreadable until 2026-08-14.
      ab_locale_mode: abLocaleMode_ || 'picker',
      page_locale: pageLocale,
      preselected_locale: inTreatment ? abSelectedLocale : null,
      locale_source: inTreatment ? abLocaleSource : null
    });
  }

  // Geo fallback: only for visitors whose browser language told us nothing
  // (an English browser in Germany). Fired AFTER render so the gate never
  // waits on a network call, and it backs off the moment the visitor taps a
  // flag themselves — their choice always wins.
  // BOTH arms, not just the picker. The automatic arm navigates to
  // abSelectedLocale, so without this an English browser in Germany would stay
  // on English there while the picker arm offered German — a difference in
  // DETECTION, which is not what the test is comparing. abPaintSelection is
  // safe with no picker in the DOM (it guards on the element and iterates an
  // empty NodeList).
  if (inTreatment && abLocaleSource !== 'browser') {
    abResolveGeoLocale(alternates);
  }
}

// Language picker state (treatment arm only)
let abSelectedLocale = 'en';
let abLocaleMode_ = null;   // 'picker' | 'auto' | null (not in treatment)
let abLocaleSource = 'page';   // page | browser | geo | user
let abUserPicked = false;

// Upgrade the pre-selection from the visitor's country. Uses the existing
// /api/geo-check edge function, which already returns the country code.
function abResolveGeoLocale(alternates) {
  fetch('/api/geo-check')
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (geo) {
      if (!geo || !geo.country || abUserPicked) return;
      const guess = AB_COUNTRY_LOCALE[String(geo.country).toUpperCase()];
      if (!guess || !alternates[guess] || guess === abSelectedLocale) return;
      abSelectedLocale = guess;
      abLocaleSource = 'geo';
      abPaintSelection();
    })
    .catch(function () { /* no geo, keep the current pre-selection */ });
}

// Reflect abSelectedLocale in the DOM (flag ring + spelled-out name).
function abPaintSelection() {
  const name = document.getElementById('age-lang-name');
  if (name) name.textContent = AB_NATIVE[abSelectedLocale] || abSelectedLocale;
  document.querySelectorAll('.age-lang-flag').forEach(function (b) {
    const on = b.getAttribute('data-locale') === abSelectedLocale;
    b.classList.toggle('selected', on);
    b.setAttribute('aria-checked', String(on));
  });
}

// Tapping a flag only changes the selection — nothing navigates until the
// visitor confirms their age, so a mis-tap costs nothing.
function selectAgeLanguage(code) {
  abUserPicked = true;
  abSelectedLocale = code;
  abLocaleSource = 'user';
  abPaintSelection();
}

// Add age verification styles
function addAgeVerificationStyles() {
  if (document.getElementById('age-verification-styles')) return;
  
  const styles = document.createElement('style');
  styles.id = 'age-verification-styles';
  styles.textContent = `
    .age-verification-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(10, 10, 10, 0.98);
      backdrop-filter: blur(10px);
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 99999;
      padding: 20px;
    }

    .age-verification-overlay.show {
      display: flex;
    }

    .age-verification-modal {
      background: #1a1a1a;
      border-radius: 24px;
      max-width: 480px;
      width: 100%;
      box-shadow: 0 25px 50px rgba(0, 0, 0, 0.7);
      animation: ageVerificationSlideIn 0.4s ease;
      overflow: hidden;
    }

    .age-verification-content {
      padding: 0;
    }

    .age-verification-logo-section {
      text-align: center;
      padding: 48px 32px 32px;
    }

    .age-verification-logo-img {
      height: 56px;
      width: auto;
      max-width: 280px;
      margin: 0 auto;
      display: block;
    }

    .age-verification-body {
      padding: 0 40px 32px;
      text-align: center;
    }

    .age-verification-title {
      font-family: 'Playfair Display', serif;
      font-size: 32px;
      font-weight: 700;
      color: #ffffff;
      margin: 0 0 16px 0;
      letter-spacing: -0.5px;
    }

    .age-verification-description {
      font-family: 'Inter', sans-serif;
      color: #b3b3b3;
      font-size: 16px;
      line-height: 1.6;
      margin: 0;
    }

    /* Language picker (A/B treatment). Sits between the 18+ copy and the
       buttons: the visitor reads what they are confirming, sees their own
       language already selected, and confirms both in one click. */
    .age-lang-section {
      padding: 0 40px 28px;
      text-align: center;
    }

    .age-lang-label {
      font-family: 'Inter', sans-serif;
      font-size: 13px;
      color: #888888;
      margin-bottom: 12px;
    }

    .age-lang-label span {
      color: #CE93D8;
      font-weight: 600;
    }

    .age-lang-flags {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 6px;
    }

    /* Flags render at full colour in BOTH states — dimming the unselected ones
       greys out the exact thing the visitor is scanning for. The selected state
       is carried by the ring and the tinted background instead. */
    .age-lang-flag {
      width: 48px;
      height: 40px;
      padding: 0;
      border: 2px solid transparent;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.06);
      line-height: 1;
      cursor: pointer;
      transition: background 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
    }

    /* The pages carry a site-wide rule on
       button:not(.dropdown-btn):not(.mobile-dropdown-btn) that pins every button
       to 16px !important. Two :not() classes give it more specificity than a
       single class can beat, so !important alone loses — this selector has to
       outrank it, or the flags render at 16px in a 48px chip. */
    .age-verification-modal .age-lang-flags button.age-lang-flag {
      font-size: 26px !important;
    }

    .age-lang-flag:hover {
      background: rgba(255, 255, 255, 0.12);
      transform: translateY(-1px);
    }

    .age-lang-flag.selected {
      background: rgba(206, 147, 216, 0.22);
      border-color: #CE93D8;
      box-shadow: 0 0 0 3px rgba(206, 147, 216, 0.18);
    }

    .age-verification-footer {
      padding: 0 40px 40px;
      display: flex;
      gap: 12px;
      flex-direction: row;
    }

    .age-btn {
      flex: 1;
      padding: 16px 24px;
      border: none;
      border-radius: 12px;
      font-weight: 600;
      font-size: 15px;
      cursor: pointer;
      transition: all 0.2s ease;
      font-family: 'Inter', sans-serif;
    }

    .age-btn-confirm {
      background: linear-gradient(135deg, #CE93D8 0%, #BA68C8 100%);
      color: white;
    }

    .age-btn-confirm:hover {
      background: linear-gradient(135deg, #BA68C8 0%, #AB47BC 100%);
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(206, 147, 216, 0.4);
    }

    .age-btn-deny {
      background: #374151;
      color: #d1d5db;
    }

    .age-btn-deny:hover {
      background: #4b5563;
      color: #ffffff;
    }

    .btn-icon {
      font-size: 16px;
      font-weight: 700;
    }

    .age-verification-disclaimer {
      font-family: 'Inter', sans-serif;
      padding: 24px 40px 32px;
      font-size: 13px;
      color: #888888;
      text-align: center;
      line-height: 1.6;
    }

    .age-verification-disclaimer a {
      color: #CE93D8;
      text-decoration: none;
    }

    .age-verification-disclaimer a:hover {
      color: #BA68C8;
      text-decoration: underline;
    }

    /* Mobile responsiveness */
    @media (max-width: 480px) {
      .age-verification-modal {
        margin: 20px;
        max-width: none;
        border-radius: 20px;
      }

      .age-verification-logo-section {
        padding: 40px 24px 24px;
      }

      .age-verification-logo {
        font-size: 40px;
      }

      .age-verification-body {
        padding: 0 24px 24px;
      }

      /* The overlay padding, the modal margin and this section's own padding all
         stack, costing ~60px a side — trimmed here to buy the flags room. */
      .age-verification-overlay {
        padding: 8px;
      }

      .age-lang-section {
        padding: 0 10px 22px;
      }

      /* Pinned to 7 columns so the 14 flags always land on exactly two rows.
         Fixed chip widths cannot do this: they wrap to 3 or 4 per row on a
         narrow phone and push the confirm button off screen. The columns take
         whatever width is left and the emoji scales with the viewport, so this
         holds from a 320px phone up to the 480px breakpoint. */
      .age-lang-flags {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 5px;
      }

      .age-lang-flag {
        width: auto;
        height: 36px;
      }

      .age-verification-modal .age-lang-flags button.age-lang-flag {
        font-size: clamp(15px, 5.5vw, 24px) !important;
      }

      .age-verification-title {
        font-size: 24px;
      }

      .age-verification-description {
        font-size: 15px;
      }

      .age-verification-footer {
        padding: 0 24px 32px;
        flex-direction: column;
      }

      .age-btn {
        padding: 14px 20px;
        font-size: 15px;
      }

      .age-verification-disclaimer {
        padding: 20px 24px 28px;
        font-size: 12px;
      }
    }

    @keyframes ageVerificationSlideIn {
      from {
        opacity: 0;
        transform: scale(0.95) translateY(-10px);
      }
      to {
        opacity: 1;
        transform: scale(1) translateY(0);
      }
    }
  `;
  
  document.head.appendChild(styles);
}

// Confirm age verification
function confirmAgeVerification() {
  // Store verification in localStorage (persistent across sessions).
  // Written BEFORE any navigation: all locales live on the same origin, so
  // the flag survives the hop and the gate does not reappear on arrival.
  localStorage.setItem('trolly_age_verified_21_v1', 'true');

  const variant = localStorage.getItem(AB_LOCALE_KEY);
  // The automatic arm renders no picker, so the DOM cannot be the signal any
  // more — the mode is.
  const picker = document.querySelector('.age-lang-flags') || abLocaleMode_ === 'auto';

  if (picker) {
    const pageLocale = abPageLocale();
    const target = abAlternates()[abSelectedLocale];
    const switching = abSelectedLocale !== pageLocale && !!target;

    abTrack('ab_locale_confirm', {
      ab_locale_variant: variant,
      ab_locale_mode: abLocaleMode_ || 'picker',
      page_locale: pageLocale,
      chosen_locale: abSelectedLocale,
      locale_source: abLocaleSource,
      switched: switching
    });

    if (switching) {
      // Carry the query string across so utm/ref/char params survive the hop.
      const url = new URL(target, window.location.origin);
      new URLSearchParams(window.location.search).forEach(function (v, k) {
        if (!url.searchParams.has(k)) url.searchParams.set(k, v);
      });
      // replace(), not href: the English page the visitor landed on is a page they
      // never chose — they chose the localized one. Pushing a history entry meant
      // Back from /de/chat returned them to the ENGLISH /chat, which reads as the
      // language choice being thrown away.
      window.location.replace(url.toString() + window.location.hash);
      return;
    }
  } else if (variant) {
    abTrack('ab_locale_confirm', { ab_locale_variant: variant, switched: false });
  }

  // Hide popup
  hideAgeVerificationPopup();
}

// Deny age verification
function denyAgeVerification() {
  // Redirect to Google.com
  window.location.href = 'https://www.google.com';
}

// Hide age verification popup
function hideAgeVerificationPopup() {
  const overlay = document.getElementById('age-verification-overlay');
  if (overlay) {
    overlay.classList.remove('show');

    // Remove element after animation
    setTimeout(() => {
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    }, 300);
  }

  // Restore scrolling - always execute this even if overlay doesn't exist
  document.body.style.overflow = '';
}

// Export functions for external use
window.SeliraAgeVerification = {
  show: showAgeVerificationPopup,
  hide: hideAgeVerificationPopup,
  reset: () => {
    localStorage.removeItem('trolly_age_verified_21_v1');
  },
  isVerified: () => {
    return localStorage.getItem('trolly_age_verified_21_v1') === 'true';
  }
};
