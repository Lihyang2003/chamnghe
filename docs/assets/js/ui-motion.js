/* Lớp chuyển động toàn site:
   - chuyển trang mượt (View Transitions), ảnh thẻ phóng thành ảnh lớn ở trang chi tiết
   - cuộn tới đâu hiện tới đó: tiêu đề hiện từng chữ, thẻ trồi lên lần lượt, ảnh lớn mở dần
   - ảnh hero trôi chậm khi cuộn, thanh tiến độ cuộn, số đếm chạy lên
   - bong bóng "Xem" theo con trỏ trên ảnh, nút chính hút nhẹ theo con trỏ, tim bắn ra khi lưu
   Trang không cần khai báo gì; muốn bỏ một phần tử thì thêm data-no-reveal. */
(function () {
  'use strict';
  const d = document, w = window;
  const reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = w.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, el) => Array.from((el || d).querySelectorAll(s));

  /* ---------- Chuyển trang: đánh dấu ảnh sẽ phóng ---------- */
  const VT_KEY = 'cn.vt-photo';
  d.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    if (e.target.closest('.save-btn, button')) return;
    const card = a.closest('article, .card-exp, .card-craft, .story-row') || a;
    const img = (a.querySelector('.media img') || card.querySelector('.media img'));
    if (!img) return;
    $$('[style*="view-transition-name"]').forEach(el => { if (el.style.viewTransitionName === 'vt-photo') el.style.viewTransitionName = ''; });
    img.style.viewTransitionName = 'vt-photo';
    try { sessionStorage.setItem(VT_KEY, img.getAttribute('src')); } catch (err) {}
  }, true);
  w.addEventListener('pageshow', () => { $$('img').forEach(i => { if (i.style.viewTransitionName) i.style.viewTransitionName = ''; }); });

  if (reduce) return;

  /* ---------- Hiện dần khi cuộn tới ---------- */
  const SKIP = 'header, footer, .ov, .popover, .mnav, [data-enter] *, [data-no-reveal], [data-no-reveal] *, .sb-panel, .toast';
  const CARD = 'article, .card-exp, .card-craft, .story-row, .prov-row, .craft-strip__in > a, .timeline > li, [data-reveal]';
  const seen = new WeakSet();
  const groups = new Map();
  const isHScroll = el => { const o = getComputedStyle(el).overflowX; return (o === 'auto' || o === 'scroll') && el.scrollWidth > el.clientWidth + 4; };
  function addToGroup(box, el, extra) {
    el.classList.add('rv'); if (extra) el.classList.add(extra);
    if (!groups.has(box)) { groups.set(box, []); io.observe(box); }
    groups.get(box).push(el);
  }
  let batch = 0, batchTimer = null;
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target; io.unobserve(el);
      if (groups.has(el)) {
        const base = el.classList.contains('rv-img') ? 420 : 0;
        groups.get(el).forEach((c, i) => { c.style.setProperty('--rv-d', base + i * (base ? 110 : 60) + 'ms'); requestAnimationFrame(() => c.classList.add('in')); setTimeout(() => cleanup(c), 1900 + base + i * 110); });
        groups.delete(el);
        if (!el.classList.contains('rv-img')) return;
      }
      el.style.setProperty('--rv-d', Math.min(batch++, 7) * 75 + 'ms');
      clearTimeout(batchTimer); batchTimer = setTimeout(() => { batch = 0; }, 140);
      const show = () => requestAnimationFrame(() => el.classList.add('in'));
      if (d.documentElement.classList.contains('is-ready')) show(); else setTimeout(show, 450);
      if (el.classList.contains('split')) countUp(el);
      setTimeout(() => cleanup(el), 1700);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
  function cleanup(el) {
    if (el.classList.contains('split')) return;
    el.classList.remove('rv', 'rv--pop', 'rv--drop', 'rv-img', 'in');
    el.style.removeProperty('--rv-d');
  }
  function splitWords(h) {
    if (h.dataset.split || h.children.length > 2 || $$('*', h).some(c => c.tagName !== 'BR')) return false;
    const text = h.textContent.trim(); if (!text || text.length > 90) return false;
    h.setAttribute('aria-label', text.replace(/\s+/g, ' '));
    let i = 0;
    const parts = Array.from(h.childNodes).map(n => {
      if (n.nodeType === 3) return n.textContent.split(/(\s+)/).map(t => t.trim() ? '<span class="w" aria-hidden="true"><span style="--i:' + (i++) + '">' + t.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span></span>' : (t ? ' ' : '')).join('');
      return n.tagName === 'BR' ? '<br>' : '';
    });
    h.innerHTML = parts.join('');
    h.dataset.split = '1';
    return true;
  }
  function register(el) {
    const skip = /^H[12]$/.test(el.tagName) ? SKIP.replace('[data-enter] *, ', '') : SKIP;
    if (seen.has(el) || el.closest(skip)) return;
    seen.add(el);
    if (/^H[12]$/.test(el.tagName)) {
      if (splitWords(el)) { el.classList.add('split'); io.observe(el); }
      return;
    }
    if (el.classList.contains('media')) {
      if (el.offsetHeight < 260 || el.closest(CARD)) return;
      el.classList.add('rv-img'); io.observe(el);
      $$('.map-pin', el).forEach(p => { seen.add(p); addToGroup(el, p, 'rv--drop'); });
      return;
    }
    if (el.classList.contains('map-pin')) { el.classList.add('rv', 'rv--drop'); io.observe(el); return; }
    if (el.parentElement && el.parentElement.closest(CARD)) return;
    if (el.parentElement && isHScroll(el.parentElement)) { addToGroup(el.parentElement, el, el.matches('.craft-strip__in > a') ? 'rv--pop' : ''); return; }
    if (el.matches('.craft-strip__in > a')) { el.classList.add('rv', 'rv--pop'); io.observe(el); return; }
    if (el.offsetHeight > innerHeight * 1.2) return;
    el.classList.add('rv'); io.observe(el);
  }
  function scan(root) {
    const main = d.querySelector('main'); if (!main) return;
    const scope = root && root.nodeType === 1 ? root : main;
    if (scope.matches && scope.matches('main h1, main h2, ' + CARD + ', .media, .map-pin')) register(scope);
    $$('h1, h2, .section-head p, ' + CARD + ', .media, .map-pin', scope).forEach(el => { if (main.contains(el)) register(el); });
  }

  /* ---------- Dòng thời gian tự vẽ ---------- */
  function timelines() {
    $$('main .timeline').forEach(tl => {
      if (tl.classList.contains('tl-anim')) return;
      tl.classList.add('tl-anim');
      const tio = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('tl-in'); tio.unobserve(en.target); } }), { rootMargin: '0px 0px -30% 0px' });
      $$('li', tl).forEach(li => tio.observe(li));
    });
  }

  /* ---------- Số đếm chạy lên (chữ số trong tiêu đề, link "Xem 32 nghề"...) ---------- */
  function countUp(scope) {
    $$('[data-countup]', scope).forEach(el => {
      if (el.dataset.counted) return; el.dataset.counted = '1';
      const end = parseInt(el.textContent.replace(/\D/g, ''), 10); if (!end) return;
      const t0 = performance.now(), dur = 1100;
      const step = t => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
  const cio = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { countUp(en.target.parentElement || en.target); cio.unobserve(en.target); } }), { threshold: 0.6 });

  /* ---------- Ảnh hero trôi chậm + thanh tiến độ cuộn ---------- */
  function scrollFx() {
    const hero = d.querySelector('.hero__photo > img');
    const header = d.querySelector('.site-header');
    let meter = null;
    if (header && !d.querySelector('[class*="progress"]')) { meter = d.createElement('div'); meter.className = 'scroll-meter'; meter.setAttribute('aria-hidden', 'true'); d.body.appendChild(meter); }
    let ticking = false;
    const run = () => {
      ticking = false;
      const y = w.scrollY;
      if (hero) { const r = hero.parentElement.getBoundingClientRect(); if (r.bottom > 0) hero.style.translate = '0 ' + Math.round(y * 0.16) + 'px'; }
      if (meter) { const h = d.documentElement.scrollHeight - innerHeight; meter.style.scale = (h > 0 ? Math.min(1, y / h) : 0) + ' 1'; }
    };
    w.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
    run();
  }

  /* ---------- Bong bóng theo con trỏ + nút hút theo con trỏ ---------- */
  function pointerFx() {
    if (!finePointer) return;
    const bub = d.createElement('div'); bub.className = 'cursor-bubble'; bub.setAttribute('aria-hidden', 'true'); d.body.appendChild(bub);
    let x = 0, y = 0, cx = 0, cy = 0, on = false, raf = 0;
    const loop = () => { cx += (x - cx) * 0.22; cy += (y - cy) * 0.22; bub.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px)'; raf = (on || Math.abs(x - cx) + Math.abs(y - cy) > 0.5) ? requestAnimationFrame(loop) : 0; };
    d.addEventListener('pointermove', e => {
      x = e.clientX; y = e.clientY;
      const t = e.target;
      const overBtn = t.closest('button, .save-btn, .badge, .map-pin, input, select, textarea');
      let media = !overBtn && t.closest('a .media, a.media, [data-lightbox]');
      if (!media && !overBtn) { const card = t.closest('.card-exp, .card-craft, article'); const m = card && card.querySelector('a') && card.querySelector('.media'); if (m) { const r = m.getBoundingClientRect(); if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) media = m; } }
      const want = !!media && !media.closest('.ov, .popover, header');
      if (want) {
        const zoom = media.matches('[data-lightbox]') || media.querySelector('[data-lightbox]');
        bub.textContent = zoom ? 'Phóng to' : 'Xem';
        bub.classList.toggle('is-light', !!zoom);
      }
      if (want !== on) { on = want; bub.classList.toggle('on', on); if (on && !raf) { cx = x; cy = y; } }
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    d.addEventListener('pointerleave', () => { on = false; bub.classList.remove('on'); });
    w.addEventListener('scroll', () => { if (on) { on = false; bub.classList.remove('on'); } }, { passive: true });

    const MAG = '.btn--60, .btn--52, .hero__search .btn, [data-magnetic], .newsletter .btn';
    d.addEventListener('pointermove', e => {
      const b = e.target.closest(MAG);
      $$('.magnetic.is-pull').forEach(m => { if (m !== b) { m.classList.remove('is-pull'); m.style.translate = ''; } });
      if (!b) return;
      b.classList.add('magnetic', 'is-pull');
      const r = b.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      b.style.translate = (dx * 10).toFixed(1) + 'px ' + (dy * 8).toFixed(1) + 'px';
    }, { passive: true });
  }

  /* ---------- Tim bắn ra khi lưu ---------- */
  let lastSave = null;
  d.addEventListener('pointerdown', e => { const b = e.target.closest('[data-save]'); if (b) lastSave = b; }, true);
  d.addEventListener('cn:saved', e => {
    if (!e.detail || !e.detail.on || !lastSave || !lastSave.isConnected) return;
    const r = lastSave.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2;
    for (let i = 0; i < 7; i++) {
      const h = d.createElement('span'); h.className = 'heart-burst'; h.style.left = ox + 'px'; h.style.top = oy + 'px';
      d.body.appendChild(h);
      const a = (-90 + (i - 3) * 26) * Math.PI / 180, dist = 34 + Math.random() * 22, s = 0.6 + Math.random() * 0.6;
      h.animate([
        { transform: 'translate(0,0) scale(0.2)', opacity: 1 },
        { transform: 'translate(' + (Math.cos(a) * dist).toFixed(1) + 'px,' + (Math.sin(a) * dist).toFixed(1) + 'px) scale(' + s.toFixed(2) + ')', opacity: 1, offset: 0.6 },
        { transform: 'translate(' + (Math.cos(a) * dist * 1.25).toFixed(1) + 'px,' + (Math.sin(a) * dist * 1.25 + 14).toFixed(1) + 'px) scale(' + (s * 0.7).toFixed(2) + ')', opacity: 0 },
      ], { duration: 720 + Math.random() * 200, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => h.remove();
    }
  });

  /* ---------- Khởi động ---------- */
  function start() {
    scan();
    timelines();
    $$('[data-countup]').forEach(el => cio.observe(el));
    scrollFx();
    pointerFx();
    const main = d.querySelector('main');
    if (main) new MutationObserver(ms => {
      ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) scan(n); }));
      timelines();
      $$('[data-countup]:not([data-counted])').forEach(el => cio.observe(el));
    }).observe(main, { childList: true, subtree: true });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})();
