/* Trang 2.2 · Gốm đỏ Mang Thít: thanh mục lục dính + scrollspy, nhảy mục mượt, tiến trình 7 công đoạn khi rê chuột,
   ghim bản đồ đồng bộ với thẻ "Nơi làm thử", lưới "Nghề gần đó" từ dữ liệu, chia sẻ dự phòng khi chưa có hộp chia sẻ. */
(function () {
  'use strict';
  const CN = window.CN; if (!CN) return;
  const { $, $$, data: D } = CN;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Thanh mục lục ---------- */
  const tabsNav = $('[data-tabs]');
  const strip = $('[data-tabs-scroll]');
  const bar = $('[data-tabs-bar]');
  const tabs = $$('.cd-tab', strip);
  const sections = tabs.map(t => $(t.getAttribute('href'))).filter(Boolean);
  const header = $('.site-header');
  const offset = () => (header ? header.offsetHeight : 80) + tabsNav.offsetHeight;
  let current = null, lockId = null, lockT = 0;

  function placeBar(tab, instant) {
    if (!tab) return;
    if (instant) bar.style.transition = 'none';
    bar.style.width = tab.offsetWidth + 'px';
    bar.style.transform = 'translateX(' + tab.offsetLeft + 'px)';
    if (instant) { void bar.offsetWidth; bar.style.transition = ''; }
  }
  function setActive(id, instant) {
    if (id === current) return;
    current = id;
    let on = null;
    tabs.forEach(t => {
      const hit = t.getAttribute('href') === '#' + id;
      if (hit) { t.setAttribute('aria-current', 'true'); on = t; } else t.removeAttribute('aria-current');
    });
    placeBar(on, instant);
    // giữ tab đang mở trong khung nhìn khi thanh mục cuộn ngang (điện thoại)
    if (on && strip.scrollWidth > strip.clientWidth) {
      const l = on.offsetLeft - 24, r = on.offsetLeft + on.offsetWidth + 24;
      if (l < strip.scrollLeft || r > strip.scrollLeft + strip.clientWidth) strip.scrollTo({ left: Math.max(0, l), behavior: instant || reduce() ? 'auto' : 'smooth' });
    }
  }

  let io = null;
  function observe() {
    if (io) io.disconnect();
    const top = offset() + 2;
    io = new IntersectionObserver(entries => {
      if (lockId) return;
      entries.forEach(e => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-' + top + 'px 0px -' + Math.max(0, window.innerHeight - top - 2) + 'px 0px', threshold: 0 });
    sections.forEach(s => io.observe(s));
  }

  function jumpTo(id, push) {
    const el = document.getElementById(id); if (!el) return;
    const y = id === 'tong-quan' ? 0 : el.getBoundingClientRect().top + window.scrollY - offset() + 1;
    lockId = id; setActive(id);
    clearTimeout(lockT);
    const release = () => { lockId = null; window.removeEventListener('scrollend', release); };
    if ('onscrollend' in window) window.addEventListener('scrollend', release);
    lockT = setTimeout(release, 1200);
    window.scrollTo({ top: Math.max(0, y), behavior: reduce() ? 'auto' : 'smooth' });
    if (push !== false) history.replaceState(null, '', '#' + id);
  }

  if (tabsNav && sections.length) {
    tabs.forEach(t => t.addEventListener('click', e => {
      e.preventDefault();
      jumpTo(t.getAttribute('href').slice(1));
      t.focus({ preventScroll: true });
    }));
    $$('[data-jump]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); jumpTo(a.getAttribute('href').slice(1)); }));
    const stuck = () => tabsNav.classList.toggle('is-stuck', tabsNav.getBoundingClientRect().top <= offset() - tabsNav.offsetHeight + 0.5);
    window.addEventListener('scroll', stuck, { passive: true });
    let rt = 0;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { observe(); placeBar($('.cd-tab[aria-current]', strip), true); }, 150); });
    const start = location.hash && document.getElementById(location.hash.slice(1)) && sections.some(s => '#' + s.id === location.hash) ? location.hash.slice(1) : 'tong-quan';
    current = null; setActive(start, true);
    observe(); stuck();
    // đợi phông chữ tải xong để vị trí các mục không xê dịch sau khi nhảy
    const settle = () => new Promise(r => { const go = () => (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(r)); if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true }); setTimeout(r, 2500); });
    const land = () => { const el = document.getElementById(start); lockId = start; setActive(start); window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset() + 1, behavior: 'instant' }); setTimeout(() => { lockId = null; }, 200); };
    if (start !== 'tong-quan') settle().then(() => { land(); setTimeout(() => { const d = document.getElementById(start).getBoundingClientRect().top - offset(); if (Math.abs(d) > 4) land(); }, 450); });
    settle().then(() => placeBar($('.cd-tab[aria-current]', strip), true));
  }

  /* ---------- 7 công đoạn: rê chuột/tab vào một bước thì các bước trước sáng lên ---------- */
  const steps = $('[data-steps]');
  if (steps) {
    const items = $$('.cd-step', steps);
    const light = i => items.forEach((s, j) => { s.classList.toggle('is-on', i >= 0 && j <= i); s.classList.toggle('is-past', i >= 0 && j < i); s.classList.toggle('is-here', j === i); });
    items.forEach((s, i) => { s.addEventListener('mouseenter', () => light(i)); s.addEventListener('focus', () => light(i)); s.addEventListener('blur', () => light(-1)); });
    steps.addEventListener('mouseleave', () => light(-1));
  }

  /* ---------- Bản đồ "Nơi làm thử": ghim và thẻ sáng cùng nhau ---------- */
  const pins = $$('[data-pin]');
  const pinCards = $$('[data-pin-for]');
  const hot = id => {
    pins.forEach(p => p.classList.toggle('is-active', p.dataset.pin === id));
    pinCards.forEach(c => c.classList.toggle('is-hot', c.dataset.pinFor === id));
  };
  pinCards.forEach(c => { c.addEventListener('mouseenter', () => hot(c.dataset.pinFor)); c.addEventListener('focusin', () => hot(c.dataset.pinFor)); });
  pins.forEach(p => { p.addEventListener('mouseenter', () => hot(p.dataset.pin)); p.addEventListener('focus', () => hot(p.dataset.pin)); });
  const tryList = $('.cd-try__in'); tryList && tryList.addEventListener('mouseleave', () => hot('lo-tam'));

  /* ---------- Nghề gần đó ---------- */
  const near = $('[data-near]');
  if (near && D.renderCraft) {
    near.innerHTML = near.dataset.near.split(',').map(id => D.findCraft(id)).filter(Boolean).map(D.renderCraft).join('');
    CN.syncSaves(near);
  }

  /* ---------- Chia sẻ: dùng hộp chia sẻ chung nếu có, không thì chia sẻ hệ thống / chép đường dẫn ---------- */
  $$('[data-open="share"]').forEach(b => b.addEventListener('click', e => {
    if (CN.overlay.get('share')) return;
    e.preventDefault();
    const url = location.href.split('#')[0];
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { navigator.share({ title: document.title, url }).catch(() => {}); return; }
    const done = () => CN.toast('Đã chép đường dẫn trang Gốm đỏ Mang Thít');
    const fail = () => CN.toast('Chưa chép được. Bạn chép đường dẫn trên thanh địa chỉ nhé', { type: 'error' });
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fail); else fail();
  }));
})();
