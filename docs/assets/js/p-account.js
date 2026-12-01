/* Chạm Nghề · Khu tài khoản: chặn khi chưa đăng nhập, thanh bên dùng chung, dữ liệu chuyến đi.
   - Chưa đăng nhập → dang-nhap.html?next=<trang>. Thêm ?preview=1 để xem thử bằng tài khoản mẫu (tiện chụp màn hình).
   - CN.acct: hôm nay, chuyến đi (đọc CN.bookings; chưa có thì hiện chuyến mẫu theo thiết kế, không ghi vào bộ nhớ), ngày giờ. */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN) return;
  const { $, $$, store, escapeHtml } = CN;
  const page = d.documentElement.getAttribute('data-page');
  const P = CN.params();
  const preview = P.get('preview') === '1';

  /* ---------- Chặn khi chưa đăng nhập ---------- */
  if (!CN.user.isIn()) {
    if (preview) {
      const prof = (CN.accounts && CN.accounts.profileOf('minhanh@gmail.com')) || { name: 'Minh Anh', email: 'minhanh@gmail.com' };
      CN.user.login(prof);
      store.set('remember', true);
    } else {
      const q = new URLSearchParams(location.search); q.delete('preview');
      const next = page + '.html' + (q.toString() ? '?' + q : '');
      location.replace('dang-nhap.html?next=' + encodeURIComponent(next));
      CN.acct = { ok: false };
      return;
    }
  }
  /* Xem thử: thêm vài mục Đã lưu mẫu (theo thiết kế) nếu danh sách đang trống */
  if (preview && !CN.saved.list().length) {
    const D = CN.data;
    const ids = ['exp:xuong-hoa-sa-dec', 'exp:lua-tan-chau', 'exp:banh-trang-my-long', 'exp:banh-pia-vung-thom', 'craft:gom-do', 'craft:det-chieu', 'craft:keo-dua'];
    if (D.places && D.places[0]) ids.push('village:' + D.places[0].id);
    (D.stories || []).slice(0, 2).forEach(s => ids.push('story:' + s.id));
    store.set('saved', ids);
  }

  /* ---------- Ngày ---------- */
  const TODAY = (() => { const t = new Date(); t.setHours(0, 0, 0, 0); const min = new Date(2026, 11, 1); return t < min ? min : t; })();
  const pad = n => String(n).padStart(2, '0');
  const dmy = s => { const t = CN.parseDate(s); return pad(t.getDate()) + '/' + pad(t.getMonth() + 1) + '/' + t.getFullYear(); };
  const longDate = s => { const t = CN.parseDate(s); return CN.WD[t.getDay()] + ', ' + t.getDate() + '/' + (t.getMonth() + 1) + '/' + t.getFullYear(); };
  const daysTo = s => Math.round((CN.parseDate(s) - TODAY) / 86400000);
  const isoOf = t => t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());

  /* ---------- Chuyến đi ---------- */
  const DEMO_TRIPS = [
    { code: 'CN-0512-4827', id: 'gom-mang-thit', title: 'Nặn gốm cùng nghệ nhân lò Mang Thít', date: '2026-12-05', time: '7:30', end: '9:30', guests: 2, total: 360000, place: 'Lò ông Tâm, xã Mỹ An, Mang Thít, Vĩnh Long', province: 'Vĩnh Long', img: 'assets/img/494fe32426.webp', status: 'upcoming' },
    { code: 'CN-2211-3315', id: 'det-chieu-dinh-yen', title: 'Dệt chiếu cói với thợ Định Yên', date: '2026-11-22', time: '14:00', end: '16:00', guests: 2, total: 240000, place: 'Định Yên, Lấp Vò, Đồng Tháp', province: 'Đồng Tháp', img: 'assets/img/97241d1d18.webp', status: 'done' },
    { code: 'CN-0711-2054', id: 'keo-dua-co-sau', title: 'Gói kẹo dừa với cô Sáu', date: '2026-11-07', time: '8:30', end: '10:00', guests: 1, total: 90000, place: 'Lò kẹo cô Sáu, Mỏ Cày, Vĩnh Long', province: 'Vĩnh Long', img: 'assets/img/13fb636102.webp', status: 'done', reviewed: true },
    { code: 'CN-1810-1186', id: 'xuong-hoa-sa-dec', title: 'Chèo xuồng dạo làng hoa Sa Đéc', date: '2026-10-18', time: '6:00', end: '9:00', guests: 2, total: 400000, place: 'Làng hoa Tân Quy Đông, Sa Đéc, Đồng Tháp', province: 'Đồng Tháp', img: 'assets/img/21d340adb1.webp', status: 'done', reviewed: true },
  ];
  let demo = null;
  const trips = {
    isDemo() { return !CN.bookings.list().length; },
    list() {
      if (!trips.isDemo()) return CN.bookings.list();
      if (!demo) demo = DEMO_TRIPS.map(t => Object.assign({ demo: true }, t));
      return demo;
    },
    find(code) { return trips.list().find(t => t.code === code) || null; },
    update(code, patch) {
      if (trips.isDemo()) { demo = trips.list().map(t => t.code === code ? Object.assign({}, t, patch) : t); }
      else { CN.bookings.update(code, patch); d.dispatchEvent(new CustomEvent('cn:booking', { detail: trips.find(code) })); }
    },
    state(t) {
      if (t.status === 'cancelled') return 'cancelled';
      if (t.status === 'done' || CN.parseDate(t.date) < TODAY) return 'past';
      return 'upcoming';
    },
    province(t) { const x = CN.data.findExperience && CN.data.findExperience(t.id); return t.province || (x && x.province) || String(t.place || '').split(',').pop().trim(); },
    reviewed(t) { return !!(t.reviewed || (store.get('reviews', {})[t.code])); },
  };

  /* ---------- Tab gạch chân: mũi tên trái/phải, vạch trượt theo tab ---------- */
  function tabs(root, onChange) {
    const list = $$('[role="tab"]', root), ink = $('.tabs__ink', root);
    const cur = () => list.find(t => t.getAttribute('aria-selected') === 'true') || list[0];
    const move = t => { if (!ink || !t) return; ink.style.width = t.offsetWidth + 'px'; ink.style.transform = 'translateX(' + t.offsetLeft + 'px)'; };
    function select(t, focus, silent) {
      if (!t) return;
      list.forEach(x => {
        const on = x === t;
        x.setAttribute('aria-selected', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1;
        const p = d.getElementById(x.getAttribute('aria-controls'));
        if (p) { const was = !p.hidden; p.hidden = !on; if (on && !was) { p.classList.remove('is-in'); void p.offsetWidth; p.classList.add('is-in'); } }
      });
      move(t);
      if (focus) t.focus();
      if (!silent && onChange) onChange(t.getAttribute('data-tab'));
    }
    list.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', e => {
        const j = { ArrowRight: (i + 1) % list.length, ArrowLeft: (i - 1 + list.length) % list.length, Home: 0, End: list.length - 1 }[e.key];
        if (j !== undefined) { e.preventDefault(); select(list[j], true); }
      });
    });
    window.addEventListener('resize', () => move(cur()));
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => move(cur()));
    requestAnimationFrame(() => move(cur()));
    return { select: (key, silent) => select(list.find(t => t.getAttribute('data-tab') === key), false, silent), refresh: () => move(cur()), current: () => cur().getAttribute('data-tab') };
  }

  CN.acct = { ok: true, TODAY, pad, dmy, longDate, daysTo, isoOf, trips, preview, tabs };

  /* ---------- Thanh bên ---------- */
  const NAV = [
    ['ho-so', 'i-user', 'Hồ sơ'],
    ['chuyen-di', 'i-map', 'Chuyến đi của tôi'],
    ['da-luu', 'i-heart', 'Đã lưu'],
    ['so-nghe', 'i-book', 'Sổ nghề'],
    ['cai-dat', 'i-sliders', 'Cài đặt'],
  ];
  const since = u => {
    const j = String((u && u.joined) || '2026-11').split('-');
    return 'Thành viên từ ' + Number(j[1] || 11) + '/' + (j[0] || 2026);
  };
  function renderSide() {
    const el = $('[data-acct-side]'); if (!el) return;
    const u = CN.user.get() || {};
    el.innerHTML =
      '<div class="acct-me"><img src="' + escapeHtml(u.avatar || 'assets/img/4052e65750.webp') + '" alt="" width="48" height="48" data-user-avatar>' +
      '<div><p class="acct-me__name" data-user-name>' + escapeHtml(u.name || 'Bạn') + '</p><p class="acct-me__since" data-acct-since>' + since(u) + '</p></div></div>' +
      '<nav class="acct-nav" aria-label="Mục tài khoản">' +
      NAV.map(([slug, ic, label]) => '<a class="acct-nav__item" href="' + slug + '.html' + (preview ? '?preview=1' : '') + '"' + (slug === page ? ' aria-current="page"' : '') + '><span class="i ' + ic + '"></span>' + label + '</a>').join('') +
      '</nav>' +
      '<button class="acct-nav__item acct-nav__out" type="button" data-open="logout"><span class="i i-logout"></span>Đăng xuất</button>';
    const cur = $('[aria-current="page"]', el);
    if (cur && window.matchMedia('(max-width: 900px)').matches) cur.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  renderSide();
  d.addEventListener('cn:auth', e => { if (e.detail) { const s = $('[data-acct-since]'); if (s) s.textContent = since(e.detail); } });
})();
