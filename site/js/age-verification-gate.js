// GrinDroid.ai 21+ age verification gate (local, no accounts/passwords).
// Stores a local confirmation flag after explicit 21+ attestation.
// Adult (NSFW) UI stays blurred/blocked until verified (21+).

(function () {
  'use strict';

  const STORAGE_KEY = 'trolly_age_verified_21_v1';
  const STATE = { blocked: true, verified: false };

  window.SELIRA_AGE_BLOCKED = true; // compatibility for existing code paths
  window.TROLLY_AGE_VERIFIED = false;

  function isVerified() {
    try { return localStorage.getItem(STORAGE_KEY) === 'yes'; } catch (_) { return false; }
  }
  function setVerified() {
    try { localStorage.setItem(STORAGE_KEY, 'yes'); } catch (_) {}
  }

  function injectStyles() {
    if (document.getElementById('trolly-age-gate-styles')) return;
    const style = document.createElement('style');
    style.id = 'trolly-age-gate-styles';
    style.textContent = `
      body.age-locked [data-nsfw], body.age-locked .feed-item img, body.age-locked .feed-item video,
      body.age-locked .feed-card img, body.age-locked .feed-card video, body.age-locked video,
      body.age-locked .gallery-item img, body.age-locked .gallery-item video,
      body.age-locked .message-video, body.age-locked #poseOptions > *, body.age-locked #outfitOptions > * {
        filter: blur(22px) saturate(0.5) !important;
        pointer-events: none !important;
        user-select: none !important;
      }
      body.age-locked .carousel-video-thumb video, body.age-locked .mobile-gallery-video, body.age-locked .gallery-thumb-media {
        filter: blur(6px) !important; opacity: 0.8 !important;
      }
      .trolly-age-backdrop {
        position: fixed; inset: 0; background: rgba(11,7,16,0.82);
        z-index: 10050; display: flex; align-items: center; justify-content: center;
        backdrop-filter: blur(6px);
      }
      .trolly-age-modal {
        background: #120a18; border: 2px solid var(--trolly-red, #ff4d4d);
        border-radius: 18px; padding: 28px 28px 22px; max-width: 520px; width: 92%;
        color: #fff7fa; text-align: left; font-family: Inter, system-ui, sans-serif;
        box-shadow: 0 20px 60px rgba(0,0,0,0.6);
      }
      .trolly-age-modal h2 {
        font-family: "Playfair Display", Georgia, serif;
        margin: 0 0 10px; font-size: 28px; color: #fff7fa;
      }
      .trolly-age-modal h2 .accent { color: var(--trolly-pink, #ff2e88); }
      .trolly-age-modal p { color: #d9cfe3; font-size: 14px; line-height: 1.55; margin: 0 0 12px; }
      .trolly-age-modal .warn { color: #ffd166; font-weight: 600; }
      .trolly-age-check { display: flex; gap: 10px; align-items: flex-start; margin: 14px 0 16px; font-size: 14px; color: #f3ecf7; }
      .trolly-age-check input { margin-top: 3px; accent-color: #ff2e88; width: 18px; height: 18px; }
      .trolly-age-actions { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
      .trolly-age-btn {
        padding: 12px 18px; border-radius: 10px; border: 2px solid var(--trolly-red, #ff4d4d);
        background: linear-gradient(135deg, #ff2e88, #ff4d4d); color: #fff; font-weight: 700;
        font-size: 15px; cursor: pointer;
      }
      .trolly-age-btn:disabled { opacity: 0.45; cursor: not-allowed; filter: grayscale(0.3); }
      .trolly-age-leave {
        padding: 11px 16px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.25);
        background: transparent; color: #c9c2d0; font-size: 14px; cursor: pointer;
      }
      .trolly-age-note { font-size: 12px; color: #a99db3; margin-top: 10px; }
    `;
    document.head.appendChild(style);
  }

  function applyBlockedState(blocked) {
    STATE.blocked = blocked;
    STATE.verified = !blocked;
    window.SELIRA_AGE_BLOCKED = blocked;
    window.TROLLY_AGE_VERIFIED = !blocked;
    if (blocked) document.body.classList.add('age-locked');
    else document.body.classList.remove('age-locked');
    document.dispatchEvent(new CustomEvent('selira:age-state', { detail: { blocked } }));
    document.dispatchEvent(new CustomEvent('trolly:age-state', { detail: { blocked, verified: !blocked } }));
  }

  function removeModal() {
    const m = document.getElementById('trolly-age-backdrop');
    if (m) m.remove();
  }

  function showModal() {
    if (document.getElementById('trolly-age-backdrop')) return;
    injectStyles();
    const wrap = document.createElement('div');
    wrap.id = 'trolly-age-backdrop';
    wrap.className = 'trolly-age-backdrop';
    wrap.innerHTML = `
      <div class="trolly-age-modal" role="dialog" aria-modal="true" aria-label="Age verification">
        <h2><span class="accent">21+</span> Age Verification</h2>
        <p><span class="warn">Adults only.</span> GrinDroid.ai may include explicit adult (NSFW) companion content intended for people who are 21 years of age or older.</p>
        <p>By entering, you confirm you are at least 21, that viewing adult material is legal where you are, and that you want to proceed. No account or password is required for this local build.</p>
        <label class="trolly-age-check">
          <input type="checkbox" id="trolly-age-confirm" />
          <span>I confirm I am <strong>21 or older</strong> and I want to view adult content.</span>
        </label>
        <div class="trolly-age-actions">
          <button class="trolly-age-btn" id="trolly-age-enter" disabled>Enter GrinDroid.ai</button>
          <button class="trolly-age-leave" id="trolly-age-leave" type="button">Leave</button>
        </div>
        <div class="trolly-age-note">Verification is stored locally on this device for this browser only.</div>
      </div>`;
    document.body.appendChild(wrap);
    const cb = wrap.querySelector('#trolly-age-confirm');
    const enter = wrap.querySelector('#trolly-age-enter');
    cb.addEventListener('change', () => { enter.disabled = !cb.checked; });
    enter.addEventListener('click', () => {
      if (!cb.checked) return;
      setVerified();
      applyBlockedState(false);
      removeModal();
    });
    wrap.querySelector('#trolly-age-leave').addEventListener('click', () => {
      try { window.location.href = 'https://www.google.com'; } catch (_) { window.close(); }
    });
  }

  function init() {
    injectStyles();
    if (isVerified()) {
      applyBlockedState(false);
    } else {
      applyBlockedState(true);
      // show immediately once DOM is ready
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showModal);
      else showModal();
    }
  }

  // expose minimal API expected by older code
  window.SeliraAgeGate = window.SeliraAgeGate || {};
  window.SeliraAgeGate.checkBlocked = () => STATE.blocked;
  window.SeliraAgeGate.showAgeVerificationModal = showModal;
  window.SeliraAgeGate.isVerified21 = () => !STATE.blocked;
  window.TrollyAgeGate = window.SeliraAgeGate;

  init();
})();
