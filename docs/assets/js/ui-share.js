/* Chia sẻ (Figma 378:5670): nút data-open="share" mở hộp thoại.
   Nút có thể kèm data-share-url, data-share-title, data-share-meta, data-share-img, data-share-heading; thiếu thì lấy từ trang hiện tại. */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN) return;
  const { $ } = CN;
  const ov = $('[data-overlay="share"]'); if (!ov) return;
  const enc = encodeURIComponent;
  const touch = window.matchMedia('(pointer: coarse)').matches;
  let url = '', title = '';

  const meta = sel => { const m = d.querySelector(sel); return m ? m.getAttribute('content') || '' : ''; };
  const localImg = src => { const i = String(src || '').indexOf('/assets/'); return i >= 0 && /^https?:/.test(src) ? src.slice(i + 1) : src; };
  const copyLabel = $('[data-share-copy-label]', ov), copyBtn = $('[data-share-copy]', ov);
  let copyTimer = 0;

  function copyLink(msg) {
    return CN.xp.copy(url).then(ok => {
      CN.toast(ok ? (msg || 'Đã sao chép liên kết') : 'Chưa sao chép được, bạn chép tay giúp nhé', ok ? {} : { type: 'error' });
      return ok;
    });
  }

  d.addEventListener('cn:overlay-open', e => {
    if (e.detail.id !== 'share') return;
    const t = (e.detail.opts && e.detail.opts.trigger) || {};
    const get = k => (t.getAttribute && t.getAttribute('data-share-' + k)) || '';
    url = get('url') ? new URL(get('url'), location.href).href : location.href.split('#')[0];
    title = get('title') || d.title.split(' · ')[0];
    $('[data-share-heading]', ov).textContent = get('heading') || 'Chia sẻ trang này';
    $('[data-share-title]', ov).textContent = title;
    const m = get('meta') || meta('meta[name="description"]');
    const mEl = $('[data-share-meta]', ov); mEl.textContent = m; mEl.hidden = !m;
    const img = $('[data-share-img]', ov);
    img.style.visibility = '';
    img.src = localImg(get('img') || meta('meta[property="og:image"]')) || 'assets/img/baed8c2c98.webp';
    $('[data-share-url-text]', ov).textContent = url.replace(/^https?:\/\//, '');
    $('[data-share-app="facebook"]', ov).href = 'https://www.facebook.com/sharer/sharer.php?u=' + enc(url);
    $('[data-share-app="messenger"]', ov).href = touch ? 'fb-messenger://share/?link=' + enc(url) : 'https://www.messenger.com/';
    copyBtn.classList.remove('is-done'); copyLabel.textContent = 'Sao chép';
  });

  copyBtn.addEventListener('click', () => {
    copyLink().then(ok => {
      if (!ok) return;
      copyBtn.classList.add('is-done'); copyLabel.textContent = 'Đã chép';
      clearTimeout(copyTimer); copyTimer = setTimeout(() => { copyBtn.classList.remove('is-done'); copyLabel.textContent = 'Sao chép'; }, 2200);
    });
  });
  ov.addEventListener('click', e => {
    const a = e.target.closest('[data-share-app]'); if (!a) return;
    const app = a.getAttribute('data-share-app');
    if (app === 'zalo') {
      if (touch && navigator.share) { e.preventDefault(); navigator.share({ title, url }).catch(() => {}); return; }
      copyLink('Đã chép liên kết, dán vào khung chat Zalo để gửi');
    } else if (app === 'messenger' && !touch) {
      copyLink('Đã chép liên kết, dán vào Messenger để gửi');
    }
  });
})();
