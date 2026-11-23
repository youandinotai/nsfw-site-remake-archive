(function () {
  'use strict';

  const DATA_URL = '/data/grindroid-display-cards.json';

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function isAgeVerified() {
    try { return localStorage.getItem('trolly_age_verified_21_v1') === 'yes'; } catch (_) { return false; }
  }

  function cardHtml(item, idx, group) {
    const nsfw = !!item.nsfw;
    const locked = nsfw && !isAgeVerified();
    const badge = nsfw ? '21+ Mature' : '21+';
    const label = esc(item.label || item.slot || `Card ${idx + 1}`);
    const src = esc(item.src || '');
    const slot = esc(item.slot || `${group}-${idx + 1}`);
    const blur = locked ? ' style="filter:blur(18px) saturate(.6);transform:scale(1.02)"' : '';
    const overlay = locked ? `
      <div class="gd-card-overlay" data-gd-age-action="open">
        <div class="gd-card-overlay-badge">21+ Only</div>
        <div class="gd-card-overlay-text">Adults 21+ required</div>
        <button type="button" class="gd-card-overlay-btn">Verify Age</button>
      </div>` : '';
    const media = src
      ? `<img class="gd-card-img" src="${src}" alt="${label}" loading="lazy"${blur} onerror="this.style.display='none';this.nextElementSibling&&this.nextElementSibling.classList.add('show')"><div class="gd-card-fallback">No media</div>`
      : `<div class="gd-card-fallback show">No media</div>`;
    return `
      <article class="gd-card ${nsfw ? 'nsfw' : 'sfw'}" data-slot="${slot}" data-group="${group}" data-nsfw="${nsfw ? 'true' : 'false'}">
        <div class="gd-card-media">${media}${overlay}</div>
        <div class="gd-card-body">
          <div class="gd-card-top"><span class="gd-card-num">#${idx + 1}</span><span class="gd-card-badge">${badge}</span></div>
          <h3 class="gd-card-title">${label}</h3>
          <p class="gd-card-sub">${esc(group.toUpperCase())} display slot • ${slot}</p>
        </div>
      </article>`;
  }

  function ensureStyles() {
    if (document.getElementById('gd-cards-style')) return;
    const s = document.createElement('style');
    s.id = 'gd-cards-style';
    s.textContent = `
      #grindroid-display-section{margin:18px auto 8px;padding:0 12px;max-width:1400px}
      .gd-cards-head{display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:10px;margin:8px 4px 12px}
      .gd-cards-head h2{margin:0;font-family:"Playfair Display",Georgia,serif;font-size:28px;color:#fff7fa}
      .gd-cards-head p{margin:4px 0 0;color:#cdbfd8;font-size:14px}
      .gd-cards-actions{display:flex;gap:8px;flex-wrap:wrap}
      .gd-cards-link{display:inline-block;padding:8px 12px;border-radius:10px;border:1px solid #ff4d4d;background:#24162f;color:#fff7fa;text-decoration:none;font-weight:600;font-size:13px}
      .gd-cards-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}
      .gd-card{background:#120a18;border:1px solid #3a2030;border-radius:14px;overflow:hidden;color:#fff7fa}
      .gd-card.nsfw{border-color:rgba(255,77,77,.55)}
      .gd-card-media{position:relative;aspect-ratio:2/3;background:#0b0710}
      .gd-card-img{width:100%;height:100%;object-fit:cover;display:block}
      .gd-card-fallback{display:none;position:absolute;inset:0;align-items:center;justify-content:center;color:#cdbfd8;font-size:14px}
      .gd-card-fallback.show{display:flex}
      .gd-card-overlay{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:rgba(11,7,16,.45);text-align:center;padding:12px}
      .gd-card-overlay-badge{border:1px solid #ffd166;color:#ffd166;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:700}
      .gd-card-overlay-text{font-weight:700}
      .gd-card-overlay-btn{padding:8px 12px;border-radius:10px;border:1px solid #ff4d4d;background:linear-gradient(135deg,#ff2e88,#ff4d4d);color:#fff;font-weight:700;cursor:pointer}
      .gd-card-body{padding:10px 10px 12px}
      .gd-card-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}
      .gd-card-num,.gd-card-badge{font-size:11px;border:1px solid #5a2a40;border-radius:999px;padding:2px 8px;color:#e9dff2}
      .gd-card-badge{border-color:#ffd166;color:#ffd166}
      .gd-card-title{margin:0;font-size:16px;line-height:1.25}
      .gd-card-sub{margin:4px 0 0;color:#bbaecc;font-size:12px}
      .gd-group-title{margin:14px 4px 8px;color:#ffd166;font-size:13px;letter-spacing:.04em;text-transform:uppercase}
    `;
    document.head.appendChild(s);
  }

  async function render() {
    const host = document.getElementById('grindroid-display-section') || document.getElementById('grindroid-display-cards');
    if (!host) return;
    ensureStyles();
    try {
      const res = await fetch(DATA_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const d = data.display || {};
      const groups = [
        { key: 'sfw', title: 'SFW Display (4)' },
        { key: 'nsfw', title: 'NSFW Display (4, Adults 21+)' },
        { key: 'blank', title: 'Blank / Reserved' },
      ];
      const body = groups.map(g => {
        const items = Array.isArray(d[g.key]) ? d[g.key] : [];
        const cards = items.map((item, i) => cardHtml(item, i, g.key)).join('');
        return `<div class="gd-group"><div class="gd-group-title">${esc(g.title)}</div><div class="gd-cards-grid">${cards || '<div class="gd-card-sub">No cards</div>'}</div></div>`;
      }).join('');
      host.innerHTML = `
        <div class="gd-cards-head">
          <div>
            <h2>GrinDroid Display Cards</h2>
            <p>Functional card set loaded from <code>${DATA_URL}</code> (admin-editable, 21+ policy applied).</p>
          </div>
          <div class="gd-cards-actions">
            <a class="gd-cards-link" href="/admin/cards.html">Open Card Admin</a>
            <a class="gd-cards-link" href="/livecam/">Live Call</a>
          </div>
        </div>
        ${body}
      `;
      host.querySelectorAll('[data-gd-age-action="open"]').forEach(el => {
        el.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (window.TrollyAgeGate && typeof window.TrollyAgeGate.showAgeVerificationModal === 'function') {
            window.TrollyAgeGate.showAgeVerificationModal();
          }
        });
      });
    } catch (e) {
      host.innerHTML = `<div class="gd-cards-head"><div><h2>GrinDroid Display Cards</h2><p>Failed to load ${DATA_URL}: ${esc(e.message)}</p></div></div>`;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
  document.addEventListener('trolly:age-state', () => render());
  document.addEventListener('selira:age-state', () => render());
})();
