/**
 * GrinDroid Terms Acceptance Popup
 * Shows a non-dismissable popup when terms are updated
 * Users must accept new terms to continue using the service
 */

// Current terms version - UPDATE THIS when terms change
const TERMS_VERSION = '2026-04-15';

// What changed in this version
const TERMS_CHANGES = [
  {
    section: '3.7',
    title: 'Prohibited Content & Terms',
    description: 'Added an explicit list of expressly prohibited terms and content categories, including terms related to minors, non-consensual content, incest, extreme content, and hate speech. Violations result in an immediate permanent ban.'
  },
  {
    section: '3.7',
    title: 'Content Moderation Enforcement',
    description: 'Clarified that prohibited terms are enforced at the system level through automated rule-based filtering and AI-powered content analysis, with automatic permanent bans for violations.'
  },
  {
    section: 'Contact',
    title: 'Updated Contact Information',
    description: 'Updated customer support phone number across all pages.'
  }
];

// LocalStorage keys
const TERMS_STORAGE_KEY = 'terms_accepted_version';

// Check if user needs to accept terms
function checkTermsAcceptance() {
  // Only check for logged-in users
  const userStr = localStorage.getItem('user');
  if (!userStr) return;

  // Get stored version from Airtable (via supabase-user-sync)
  const acceptedVersion = localStorage.getItem(TERMS_STORAGE_KEY);

  console.log('📋 Terms check:', { acceptedVersion, currentVersion: TERMS_VERSION });

  // Show popup if no version stored or version is outdated
  if (!acceptedVersion || acceptedVersion !== TERMS_VERSION) {
    showTermsAcceptancePopup();
  }
}

// Show the terms acceptance popup
function showTermsAcceptancePopup() {
  // Remove any existing popup
  const existing = document.getElementById('terms-acceptance-overlay');
  if (existing) existing.remove();

  // Build changes list HTML
  const changesHtml = TERMS_CHANGES.map(change => `
    <div class="terms-change-item">
      <div class="terms-change-section">Section ${change.section}</div>
      <div class="terms-change-title">${change.title}</div>
      <div class="terms-change-desc">${change.description}</div>
    </div>
  `).join('');

  // Create popup HTML
  const popupHtml = `
    <div class="terms-acceptance-overlay" id="terms-acceptance-overlay">
      <div class="terms-acceptance-modal">
        <div class="terms-acceptance-header">
          <div class="terms-acceptance-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
              <polyline points="10 9 9 9 8 9"></polyline>
            </svg>
          </div>
          <h2 class="terms-acceptance-title">Updated Terms of Service</h2>
          <p class="terms-acceptance-subtitle">We've updated our terms to better protect you</p>
        </div>

        <div class="terms-acceptance-body">
          <div class="terms-acceptance-intro">
            <p>Our Terms have been updated on <strong>${new Date(TERMS_VERSION).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</strong>. Review the changes and accept to continue.</p>
          </div>

          <div class="terms-changes-list">
            ${changesHtml}
          </div>

          <div class="terms-full-link">
            <a href="/terms-and-conditions" target="_blank">Read full Terms of Service</a>
          </div>
        </div>

        <div class="terms-acceptance-footer">
          <label class="terms-checkbox-label">
            <input type="checkbox" id="terms-checkbox" class="terms-checkbox">
            <span class="terms-checkbox-text">I have read and agree to the updated Terms of Service</span>
          </label>
          <button class="terms-accept-btn" id="terms-accept-btn" disabled>
            Accept & Continue
          </button>
        </div>
      </div>
    </div>
  `;

  // Add styles
  addTermsPopupStyles();

  // Insert popup into body
  document.body.insertAdjacentHTML('beforeend', popupHtml);

  // Attach events
  const checkbox = document.getElementById('terms-checkbox');
  const acceptBtn = document.getElementById('terms-accept-btn');

  checkbox.addEventListener('change', function() {
    acceptBtn.disabled = !this.checked;
  });

  acceptBtn.addEventListener('click', function() {
    if (checkbox.checked) {
      acceptTerms();
    }
  });

  // Prevent body scroll
  document.body.style.overflow = 'hidden';
}

// Accept terms and close popup
async function acceptTerms() {
  // Get user email from localStorage
  const userStr = localStorage.getItem('user');
  if (!userStr) {
    console.error('❌ No user found in localStorage');
    return;
  }

  const user = JSON.parse(userStr);
  const email = user.email;

  if (!email) {
    console.error('❌ No email found in user data');
    return;
  }

  // Save to localStorage immediately (instant feedback — no waiting for API)
  localStorage.setItem(TERMS_STORAGE_KEY, TERMS_VERSION);

  // Close popup immediately
  const overlay = document.getElementById('terms-acceptance-overlay');
  if (overlay) {
    overlay.classList.add('closing');
    setTimeout(() => {
      overlay.remove();
      document.body.style.overflow = '';
    }, 300);
  }

  // Sync to Airtable in background (fire-and-forget)
  fetch('/.netlify/functions/update-terms-acceptance', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email, version: TERMS_VERSION })
  }).then(r => {
    if (r.ok) console.log('✅ Terms acceptance synced to Airtable:', TERMS_VERSION);
    else console.warn('⚠️ Terms Airtable sync failed:', r.status);
  }).catch(e => {
    console.warn('⚠️ Terms Airtable sync error:', e.message);
  });
}

// Add popup styles
function addTermsPopupStyles() {
  if (document.getElementById('terms-acceptance-styles')) return;

  const styles = document.createElement('style');
  styles.id = 'terms-acceptance-styles';
  styles.textContent = `
    .terms-acceptance-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.85);
      backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 100000;
      animation: termsOverlayFadeIn 0.3s ease;
      padding: 20px;
    }

    .terms-acceptance-overlay.closing {
      animation: termsOverlayFadeOut 0.3s ease forwards;
    }

    .terms-acceptance-modal {
      background: var(--bg-secondary, #1a1a1a);
      border: 1px solid var(--border, #333333);
      border-radius: 16px;
      max-width: 440px;
      width: 100%;
      max-height: 90vh;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
      animation: termsModalSlideIn 0.4s ease;
    }

    .terms-acceptance-overlay.closing .terms-acceptance-modal {
      animation: termsModalSlideOut 0.3s ease forwards;
    }

    .terms-acceptance-header {
      background: linear-gradient(135deg, var(--bg-tertiary, #2a2a2a) 0%, var(--bg-secondary, #1a1a1a) 100%);
      padding: 24px 24px 20px;
      text-align: center;
      border-bottom: 1px solid var(--border, #333333);
    }

    .terms-acceptance-icon {
      width: 48px;
      height: 48px;
      background: var(--accent, #ce93d8);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 12px;
    }

    .terms-acceptance-icon svg {
      width: 24px;
      height: 24px;
      color: white;
    }

    .terms-acceptance-title {
      font-family: 'Playfair Display', serif;
      font-size: 22px;
      font-weight: 600;
      color: var(--text-primary, #ffffff);
      margin: 0 0 4px 0;
    }

    .terms-acceptance-subtitle {
      color: var(--text-secondary, #b3b3b3);
      font-size: 13px;
      margin: 0;
    }

    .terms-acceptance-body {
      padding: 20px 24px;
      overflow-y: auto;
      flex: 1;
    }

    .terms-acceptance-intro {
      color: var(--text-secondary, #b3b3b3);
      font-size: 13px;
      line-height: 1.5;
      margin-bottom: 16px;
    }

    .terms-acceptance-intro strong {
      color: var(--accent, #ce93d8);
    }

    .terms-change-item {
      background: var(--bg-tertiary, #2a2a2a);
      border: 1px solid var(--border, #333333);
      border-radius: 10px;
      padding: 12px 14px;
      margin-bottom: 8px;
    }

    .terms-change-item:last-child {
      margin-bottom: 0;
    }

    .terms-change-section {
      font-size: 10px;
      font-weight: 600;
      color: var(--accent, #ce93d8);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 2px;
    }

    .terms-change-title {
      font-size: 14px;
      font-weight: 600;
      color: var(--text-primary, #ffffff);
      margin-bottom: 2px;
    }

    .terms-change-desc {
      font-size: 12px;
      color: var(--text-secondary, #b3b3b3);
      line-height: 1.4;
    }

    .terms-full-link {
      margin-top: 16px;
      text-align: center;
    }

    .terms-full-link a {
      color: var(--accent, #ce93d8);
      font-size: 13px;
      text-decoration: none;
      transition: color 0.2s ease;
    }

    .terms-full-link a:hover {
      color: var(--accent-hover, #ba68c8);
      text-decoration: underline;
    }

    .terms-acceptance-footer {
      padding: 20px 24px;
      background: var(--bg-tertiary, #2a2a2a);
      border-top: 1px solid var(--border, #333333);
    }

    .terms-checkbox-label {
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      margin-bottom: 16px;
    }

    .terms-checkbox {
      -webkit-appearance: none;
      -moz-appearance: none;
      appearance: none;
      width: 20px;
      height: 20px;
      border: 2px solid #555555;
      border-radius: 4px;
      background: transparent;
      cursor: pointer;
      flex-shrink: 0;
      position: relative;
      transition: all 0.2s ease;
    }

    .terms-checkbox:checked {
      background: var(--accent, #ce93d8);
      border-color: var(--accent, #ce93d8);
    }

    .terms-checkbox:checked::after {
      content: '';
      position: absolute;
      left: 5px;
      top: 2px;
      width: 6px;
      height: 10px;
      border: solid white;
      border-width: 0 2px 2px 0;
      transform: rotate(45deg);
    }

    .terms-checkbox-text {
      font-size: 13px;
      color: var(--text-secondary, #b3b3b3);
      line-height: 1.4;
    }

    .terms-accept-btn {
      width: 100%;
      padding: 14px 20px;
      background: var(--accent, #ce93d8);
      color: white;
      border: none;
      border-radius: 10px;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      font-family: 'Inter', sans-serif;
    }

    .terms-accept-btn:hover:not(:disabled) {
      background: var(--accent-hover, #ba68c8);
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(206, 147, 216, 0.3);
    }

    .terms-accept-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    @keyframes termsOverlayFadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes termsOverlayFadeOut {
      from { opacity: 1; }
      to { opacity: 0; }
    }

    @keyframes termsModalSlideIn {
      from {
        opacity: 0;
        transform: scale(0.9) translateY(-30px);
      }
      to {
        opacity: 1;
        transform: scale(1) translateY(0);
      }
    }

    @keyframes termsModalSlideOut {
      from {
        opacity: 1;
        transform: scale(1) translateY(0);
      }
      to {
        opacity: 0;
        transform: scale(0.9) translateY(30px);
      }
    }

    @media (max-width: 600px) {
      .terms-acceptance-overlay {
        padding: 60px 12px 12px;
        align-items: flex-start;
      }

      .terms-acceptance-modal {
        max-height: 70vh;
        border-radius: 12px;
      }

      .terms-acceptance-header {
        padding: 16px 16px 12px;
      }

      .terms-acceptance-icon {
        width: 40px;
        height: 40px;
        margin-bottom: 8px;
      }

      .terms-acceptance-icon svg {
        width: 20px;
        height: 20px;
      }

      .terms-acceptance-title {
        font-size: 18px;
      }

      .terms-acceptance-subtitle {
        font-size: 12px;
      }

      .terms-acceptance-body {
        padding: 12px 16px;
      }

      .terms-acceptance-intro {
        font-size: 12px;
        margin-bottom: 10px;
      }

      .terms-change-item {
        padding: 10px;
        margin-bottom: 6px;
      }

      .terms-change-section {
        font-size: 9px;
      }

      .terms-change-title {
        font-size: 13px;
      }

      .terms-change-desc {
        font-size: 11px;
      }

      .terms-full-link {
        margin-top: 10px;
      }

      .terms-full-link a {
        font-size: 12px;
      }

      .terms-acceptance-footer {
        padding: 14px 16px;
      }

      .terms-checkbox-label {
        margin-bottom: 12px;
      }

      .terms-checkbox {
        width: 20px;
        height: 20px;
      }

      .terms-checkbox:checked::after {
        left: 5px;
        top: 2px;
        width: 6px;
        height: 10px;
      }

      .terms-checkbox-text {
        font-size: 12px;
      }

      .terms-accept-btn {
        padding: 12px 16px;
        font-size: 14px;
      }
    }
  `;

  document.head.appendChild(styles);
}

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', function() {
  // Small delay to ensure user data is loaded
  setTimeout(checkTermsAcceptance, 500);
});

// Export for manual triggering if needed
window.SeliraTerms = window.GrinDroidTerms = {
  check: checkTermsAcceptance,
  show: showTermsAcceptancePopup,
  accept: acceptTerms,
  version: TERMS_VERSION
};
