/* Trang 2.2.1 · Quy trình: mục lục 1–7 dính, sáng bước đang đọc (IntersectionObserver), bấm để nhảy mượt, thanh tiến trình đọc. */
(function () {
  'use strict';
  const CN = window.CN; if (!CN) return;
  const { $, $$ } = CN;
  const index = $('[data-index]'); if (!index) return;
  const links = $$('a', index);
  const steps = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const list = $('ol', index);
  const progress = $('[data-progress]');
  const header = $('.site-header');
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const horizontal = () => getComputedStyle(list).display === 'flex';
  const offset = () => (header ? header.offsetHeight : 80) + (horizontal() ? index.offsetHeight : 24);
  let current = '', lock = false, lockT = 0;

  function setActive(id) {
    if (id === current) return;
    current = id;
    let on = null;
    links.forEach(a => { const hit = a.getAttribute('href') === '#' + id; if (hit) { a.setAttribute('aria-current', 'step'); on = a; } else a.removeAttribute('aria-current'); });
    if (on && horizontal()) {
      const li = on.parentElement, l = li.offsetLeft - 8, r = li.offsetLeft + li.offsetWidth + 8;
      if (l < list.scrollLeft || r > list.scrollLeft + list.clientWidth) list.scrollTo({ left: Math.max(0, l), behavior: reduce() ? 'auto' : 'smooth' });
    }
  }

  let io = null;
  function observe() {
    if (io) io.disconnect();
    // dải quét nằm khoảng 1/3 màn hình tính từ dưới header
    const top = offset() + Math.round((window.innerHeight - offset()) * 0.3);
    io = new IntersectionObserver(entries => {
      if (lock) return;
      entries.forEach(e => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-' + top + 'px 0px -' + Math.max(0, window.innerHeight - top - 2) + 'px 0px' });
    steps.forEach(s => io.observe(s));
  }

  function jump(id, smooth) {
    const el = document.getElementById(id); if (!el) return;
    lock = true; setActive(id); clearTimeout(lockT);
    const release = () => { lock = false; window.removeEventListener('scrollend', release); };
    if ('onscrollend' in window) window.addEventListener('scrollend', release);
    lockT = setTimeout(release, 1200);
    const y = el.getBoundingClientRect().top + window.scrollY - offset() - (horizontal() ? 16 : 0);
    window.scrollTo({ top: Math.max(0, y), behavior: smooth && !reduce() ? 'smooth' : 'auto' });
    history.replaceState(null, '', '#' + id);
    el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash');
  }
  links.forEach(a => a.addEventListener('click', e => { e.preventDefault(); jump(a.getAttribute('href').slice(1), true); }));

  /* Phím mũi tên trong mục lục */
  index.addEventListener('keydown', e => {
    const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    if (!(e.key in keys)) return;
    const i = links.indexOf(document.activeElement); if (i < 0) return;
    e.preventDefault();
    const n = links[Math.min(links.length - 1, Math.max(0, i + keys[e.key]))]; n.focus();
  });

  /* Thanh tiến trình đọc qua 7 bước */
  const content = $('.qt-content');
  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const r = content.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.5;
      const p = Math.min(1, Math.max(0, (offset() - r.top + window.innerHeight * 0.3) / Math.max(1, total)));
      progress.style.transform = 'scaleX(' + p.toFixed(3) + ')';
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { observe(); onScroll(); }, 150); });

  observe(); onScroll();
  const h = location.hash.slice(1);
  const settle = () => new Promise(r => { const go = () => (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(r)); if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true }); setTimeout(r, 2500); });
  if (h && steps.some(s => s.id === h)) settle().then(() => { jump(h, false); setTimeout(() => { const d = document.getElementById(h).getBoundingClientRect().top - offset() + (horizontal() ? 16 : 0); if (Math.abs(d) > 4) jump(h, false); }, 450); }); else setActive(steps[0].id);
})();
