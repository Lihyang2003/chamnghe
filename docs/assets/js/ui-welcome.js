/* Chạm Nghề · Chào mừng (Figma 378:5463 bước 1/2, 378:5542 bước 2/2). data-overlay="welcome".
   Tự mở ở mọi trang khi URL có ?welcome=1 (và đã đăng nhập), rồi bỏ tham số khỏi URL.
   Lưu lựa chọn: CN.user.update({ interests, provinces, from }). */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN) return;
  const { $, $$ } = CN;
  let ov, box;

  const shortName = n => { const p = String(n || '').trim().split(/\s+/).filter(Boolean); return p.length >= 3 ? p.slice(-2).join(' ') : (p.join(' ') || 'bạn'); };
  const picked = sel => $$(sel + '[aria-pressed="true"]', ov);

  function countLabel() {
    const n = picked('[data-wel-craft]').length;
    const b = $('[data-wel-next]', ov);
    b.innerHTML = n ? 'Tiếp (<span class="wel__count is-bump">' + n + '</span> nghề)' : 'Tiếp';
  }
  /* đổi bước: khung co giãn chiều cao/chiều rộng, nội dung trượt vào */
  function go(step) {
    const from = box.getAttribute('data-step');
    if (String(step) === from) return;
    const h0 = box.offsetHeight, w0 = box.offsetWidth;
    $$('[data-wel-step]', ov).forEach(s => { s.hidden = s.getAttribute('data-wel-step') !== String(step); s.classList.remove('is-in', 'is-in-back'); });
    box.setAttribute('data-step', step);
    const cur = $('[data-wel-step="' + step + '"]', ov);
    const h1 = box.offsetHeight, w1 = box.offsetWidth;
    box.style.height = h0 + 'px'; box.style.width = w0 + 'px';
    void box.offsetWidth;
    box.style.height = h1 + 'px'; box.style.width = w1 + 'px';
    cur.classList.add(Number(step) > Number(from) ? 'is-in' : 'is-in-back');
    setTimeout(() => { box.style.height = ''; box.style.width = ''; }, 380);
    const f = step === 2 ? $('[data-wel-title2]', ov) : $('[data-wel-craft]', ov);
    f && f.focus({ preventScroll: true });
  }
  function fill() {
    const u = CN.user.get() || {};
    $('[data-wel-name]', ov).textContent = shortName(u.name);
    const ints = u.interests || [], provs = u.provinces || [];
    $$('[data-wel-craft]', ov).forEach(b => b.setAttribute('aria-pressed', ints.includes(b.getAttribute('data-wel-craft')) ? 'true' : 'false'));
    $$('[data-wel-prov]', ov).forEach(b => b.setAttribute('aria-pressed', provs.includes(b.getAttribute('data-wel-prov')) ? 'true' : 'false'));
    if (u.from) $('[data-wel-from]', ov).value = u.from;
    $$('[data-wel-step]', ov).forEach(s => { s.hidden = s.getAttribute('data-wel-step') !== '1'; s.classList.remove('is-in', 'is-in-back'); });
    box.setAttribute('data-step', '1');
    countLabel();
  }

  function init() {
    ov = $('[data-overlay="welcome"]'); if (!ov) return;
    box = $('[data-wel]', ov);
    d.addEventListener('cn:overlay-open', e => { if (e.detail && e.detail.id === 'welcome') fill(); });
    ov.addEventListener('click', e => {
      const t = e.target.closest('[data-wel-craft], [data-wel-prov]');
      if (t) { t.setAttribute('aria-pressed', t.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); if (t.hasAttribute('data-wel-craft')) countLabel(); return; }
      if (e.target.closest('[data-wel-next]')) { go(2); return; }
      if (e.target.closest('[data-wel-back]')) { go(1); return; }
      if (e.target.closest('[data-wel-skip]')) {
        CN.store.set('welcomed', true); CN.overlay.close('welcome');
        CN.toast('Bạn có thể chọn nghề yêu thích sau trong Hồ sơ.', { action: { label: 'Mở Hồ sơ', href: 'ho-so.html' } });
        return;
      }
      const done = e.target.closest('[data-wel-done]');
      if (done) {
        const interests = picked('[data-wel-craft]').map(b => b.getAttribute('data-wel-craft'));
        const provinces = picked('[data-wel-prov]').map(b => b.getAttribute('data-wel-prov'));
        const from = $('[data-wel-from]', ov).value;
        done.classList.add('is-loading');
        setTimeout(() => {
          done.classList.remove('is-loading');
          if (CN.user.isIn()) CN.user.update({ interests, provinces, from });
          CN.store.set('welcomed', true);
          CN.overlay.close('welcome');
          const q = new URLSearchParams();
          if (interests.length === 1) q.set('nghe', interests[0]);
          if (provinces.length === 1) q.set('tinh', provinces[0]);
          CN.flash('Đã lưu. Gợi ý sẽ theo nghề và tỉnh bạn chọn.');
          location.href = 'trai-nghiem.html' + (q.toString() ? '?' + q : '');
        }, 600);
      }
    });
    // ?welcome=1 → mở hộp chào mừng, rồi bỏ tham số
    const p = CN.params();
    if (p.get('welcome') === '1') {
      p.delete('welcome');
      const qs = p.toString();
      try { history.replaceState(history.state, '', location.pathname + (qs ? '?' + qs : '') + location.hash); } catch (e) {}
      if (CN.user.isIn()) setTimeout(() => CN.overlay.open('welcome'), 450);
    }
  }
  d.addEventListener('DOMContentLoaded', init);
})();
