/* Xem ảnh lớn (Figma 378:5609).
   Phần tử có data-lightbox="<nhóm>" và data-src="<ảnh lớn>" (+ data-caption) mở lớp phủ tại đúng ảnh đó; các phần tử cùng nhóm thành một bộ ảnh.
   Nút data-lightbox-open="<nhóm>" (+ data-index) mở cả nhóm. Nút trước/sau, phím ←/→, Home/End, vuốt trên điện thoại; Esc đóng.
   Dùng trong code: CN.lightbox.open([{src, caption, alt}], index). */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN) return;
  const { $, $$ } = CN;
  const ov = $('[data-overlay="lightbox"]'); if (!ov) return;
  const img = $('[data-lb-img]', ov), cap = $('[data-lb-caption]', ov), thumbs = $('[data-lb-thumbs]', ov);
  const elIndex = $('[data-lb-index]', ov), elTotal = $('[data-lb-total]', ov);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let items = [], idx = 0, token = 0;

  const srcOf = el => {
    const im = el.tagName === 'IMG' ? el : $('img', el);
    return el.getAttribute('data-src') || (el.tagName === 'A' && el.getAttribute('href')) || (im && (im.getAttribute('src') || im.currentSrc)) || '';
  };
  function collect(group) {
    const seen = new Set(), out = [];
    $$('[data-lightbox]').filter(el => el.getAttribute('data-lightbox') === group).forEach(el => {
      const src = srcOf(el); if (!src || seen.has(src)) return; seen.add(src);
      const im = el.tagName === 'IMG' ? el : $('img', el);
      out.push({ src, caption: el.getAttribute('data-caption') || '', alt: (im && im.alt) || el.getAttribute('data-alt') || el.getAttribute('data-caption') || '' });
    });
    return out;
  }
  function buildThumbs() {
    thumbs.innerHTML = items.map((it, i) => '<button type="button" class="lb__thumb" data-lb-go="' + i + '" aria-label="Ảnh ' + (i + 1) + '"><img src="' + it.src + '" alt="" loading="lazy" width="96" height="68"></button>').join('');
    ov.classList.toggle('is-single', items.length < 2);
    elTotal.textContent = items.length;
  }
  function preload(i) { const it = items[(i + items.length) % items.length]; if (it) { const p = new Image(); p.src = it.src; } }
  function show(i, dir, instant) {
    if (!items.length) return;
    idx = (i + items.length) % items.length;
    const it = items[idx], my = ++token;
    elIndex.textContent = idx + 1;
    cap.textContent = it.caption;
    cap.hidden = !it.caption;
    $$('.lb__thumb', thumbs).forEach((t, n) => {
      const on = n === idx; t.classList.toggle('is-active', on);
      if (on) { t.setAttribute('aria-current', 'true'); if (t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: instant || reduce ? 'auto' : 'smooth' }); }
      else t.removeAttribute('aria-current');
    });
    const pre = new Image(); pre.src = it.src;
    const loaded = pre.decode ? pre.decode().catch(() => {}) : new Promise(r => { pre.onload = pre.onerror = r; });
    if (!instant && !reduce) { img.style.transition = 'opacity 140ms var(--ease), transform 180ms var(--ease)'; img.style.opacity = '0'; img.style.transform = 'translateX(' + (-dir * 18) + 'px) scale(.99)'; }
    Promise.all([loaded, new Promise(r => setTimeout(r, instant || reduce ? 0 : 140))]).then(() => {
      if (my !== token) return;
      img.src = it.src; img.alt = it.alt;
      if (instant || reduce) { img.style.transition = 'none'; img.style.opacity = '1'; img.style.transform = 'none'; return; }
      img.style.transition = 'none';
      img.style.transform = 'translateX(' + (dir * 18) + 'px) scale(.99)';
      void img.offsetWidth;
      img.style.transition = 'opacity 260ms var(--ease), transform 380ms var(--ease-out)';
      img.style.opacity = '1'; img.style.transform = 'none';
    });
    preload(idx + 1); preload(idx - 1);
  }
  function open(list, start, trigger) {
    if (!list || !list.length) return;
    items = list; buildThumbs();
    img.style.opacity = '0';
    show(Math.max(0, Math.min(list.length - 1, start || 0)), 0, true);
    CN.overlay.open('lightbox', { trigger });
  }
  const isOpen = () => ov.classList.contains('is-open');

  d.addEventListener('click', e => {
    const opener = e.target.closest('[data-lightbox-open]');
    if (opener) { e.preventDefault(); open(collect(opener.getAttribute('data-lightbox-open')), Number(opener.getAttribute('data-index') || 0), opener); return; }
    const el = e.target.closest('[data-lightbox]');
    if (!el || ov.contains(el) || e.target.closest('[data-save], [data-open]')) return;
    e.preventDefault();
    const list = collect(el.getAttribute('data-lightbox'));
    const i = list.findIndex(it => it.src === srcOf(el));
    open(list, i < 0 ? 0 : i, el);
  });
  ov.addEventListener('click', e => {
    if (e.target.closest('[data-lb-prev]')) show(idx - 1, -1);
    else if (e.target.closest('[data-lb-next]')) show(idx + 1, 1);
    else if (e.target.closest('[data-lb-go]')) { const n = Number(e.target.closest('[data-lb-go]').dataset.lbGo); if (n !== idx) show(n, n > idx ? 1 : -1); }
    else if (e.target.closest('[data-lb-copy]')) {
      const url = new URL(items[idx].src, location.href).href;
      CN.xp && CN.xp.copy ? CN.xp.copy(url).then(ok => CN.toast(ok ? 'Đã sao chép liên kết ảnh' : 'Chưa sao chép được, bạn thử lại nhé', ok ? {} : { type: 'error' })) : null;
    }
  });
  d.addEventListener('keydown', e => {
    if (!isOpen() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1, -1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1, 1); }
    else if (e.key === 'Home') { e.preventDefault(); show(0, -1); }
    else if (e.key === 'End') { e.preventDefault(); show(items.length - 1, 1); }
  });
  /* Vuốt trái/phải trên màn hình cảm ứng */
  const stage = $('[data-lb-stage]', ov); let sx = null, sy = 0;
  stage.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; sx = e.clientX; sy = e.clientY; });
  stage.addEventListener('pointerup', e => {
    if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) show(idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
  stage.addEventListener('pointercancel', () => { sx = null; });

  CN.lightbox = { open, group: (name, i) => open(collect(name), i || 0) };
})();
