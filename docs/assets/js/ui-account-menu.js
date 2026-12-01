/* Chạm Nghề · Menu tài khoản (Figma 377:5472) + phần dùng chung cho đăng nhập ở mọi trang.
   - CN.accounts: sổ tài khoản giả lập trong localStorage 'cn.accounts' = [{name, email, password, profile}]
     (tự thêm sẵn 1 tài khoản mẫu; trang đăng nhập kiểm tra theo sổ này).
   - CN.flash(msg, opts): hẹn một toast hiện ở trang kế tiếp (dùng khi chuyển trang sau đăng nhập/đăng xuất).
   - "Ghi nhớ đăng nhập" bỏ tích: đóng trình duyệt là tự đăng xuất.
   - Menu: <div class="popover" data-popover-panel="account"> mở từ nút ảnh đại diện ở header. */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN) return;
  const { $, $$, store } = CN;

  /* ---------- Sổ tài khoản ---------- */
  const DEMO = { name: 'Minh Anh', email: 'minhanh@gmail.com', password: 'matkhau123', profile: { birthYear: '2005', phone: '0901 234 567', city: 'TP.HCM', interests: ['gom-do', 'det-chieu', 'lang-hoa'] } };
  const norm = e => String(e || '').trim().toLowerCase();
  const accounts = {
    list() { return store.get('accounts', []); },
    save(l) { store.set('accounts', l); },
    find(email) { const e = norm(email); return accounts.list().find(a => norm(a.email) === e) || null; },
    add(a) { const l = accounts.list().filter(x => norm(x.email) !== norm(a.email)); l.push(Object.assign({ createdAt: new Date().toISOString() }, a, { email: norm(a.email) })); accounts.save(l); return a; },
    update(email, patch) { const e = norm(email); accounts.save(accounts.list().map(a => norm(a.email) === e ? Object.assign({}, a, patch) : a)); },
    remove(email) { const e = norm(email); accounts.save(accounts.list().filter(a => norm(a.email) !== e)); },
    seed() { if (!accounts.find(DEMO.email)) { const l = accounts.list(); l.push(Object.assign({ createdAt: '2026-10-12T09:00:00.000Z', verified: true }, DEMO)); accounts.save(l); } },
    /* thông tin hồ sơ đã lưu của tài khoản (để đăng nhập lại vẫn còn) */
    profileOf(email) { const a = accounts.find(email); return a ? Object.assign({ name: a.name, email: norm(a.email), joined: String(a.createdAt || '2026-11').slice(0, 7) }, a.profile || {}) : null; },
  };
  accounts.seed();
  CN.accounts = accounts;

  /* ---------- Toast hẹn sang trang sau ---------- */
  CN.flash = (msg, opts) => { try { sessionStorage.setItem('cn.flash', JSON.stringify({ msg, opts: opts || {} })); } catch (e) {} };
  function showFlash() {
    let f = null;
    try { f = JSON.parse(sessionStorage.getItem('cn.flash') || 'null'); sessionStorage.removeItem('cn.flash'); } catch (e) {}
    if (f && f.msg) setTimeout(() => CN.toast(f.msg, f.opts), 350);
  }

  /* ---------- Ghi nhớ đăng nhập ---------- */
  try {
    if (CN.user.isIn() && store.get('remember', true) === false && !sessionStorage.getItem('cn.alive')) CN.user.logout();
    if (CN.user.isIn()) sessionStorage.setItem('cn.alive', '1');
  } catch (e) {}

  /* Hồ sơ đổi ở bất kỳ đâu (Hồ sơ, Chào mừng, Đổi ảnh) thì lưu vào tài khoản tương ứng */
  d.addEventListener('cn:auth', e => {
    const u = e.detail; if (!u || !u.email) return;
    const a = accounts.find(u.email); if (!a) return;
    const profile = Object.assign({}, u); delete profile.password;
    accounts.update(u.email, { profile, name: u.name || a.name });
  });

  /* ---------- Menu tài khoản ---------- */
  const TODAY = (() => { const t = new Date(); t.setHours(0, 0, 0, 0); const min = new Date(2026, 11, 1); return t < min ? min : t; })();
  function upcomingCount() {
    return CN.bookings.list().filter(b => b.status !== 'cancelled' && b.status !== 'done' && CN.parseDate(b.date) >= TODAY).length;
  }
  function renderMenu() {
    const m = $('[data-popover-panel="account"]'); if (!m) return;
    const u = CN.user.get();
    const page = d.documentElement.getAttribute('data-page');
    $$('[data-acc-link]', m).forEach(a => { if (a.getAttribute('data-acc-link') === page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const n = upcomingCount();
    const badge = $('[data-acc-trips]', m);
    if (badge) { badge.hidden = !n; badge.textContent = n + ' sắp tới'; }
    if (u) {
      $$('[data-acc-name]', m).forEach(el => { el.textContent = u.name || 'Bạn'; });
      $$('[data-acc-email]', m).forEach(el => { el.textContent = u.email || ''; });
    }
  }
  d.addEventListener('cn:popover-open', e => { if (e.detail && e.detail.id === 'account') renderMenu(); });
  d.addEventListener('cn:auth', renderMenu);
  d.addEventListener('cn:booking', renderMenu);

  /* menu dạng role=menu: mũi tên lên/xuống đi qua các mục */
  d.addEventListener('keydown', e => {
    const m = e.target.closest && e.target.closest('[data-popover-panel="account"]'); if (!m) return;
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return;
    const items = $$('.acc-menu__item', m); const i = items.indexOf(d.activeElement);
    e.preventDefault();
    let j = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : i + (e.key === 'ArrowDown' ? 1 : -1);
    if (j < 0) j = items.length - 1; if (j >= items.length) j = 0;
    items[j] && items[j].focus();
  });
  /* bấm "Đăng xuất" trong menu: đóng menu rồi mở hộp xác nhận */
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-popover-panel="account"] [data-open]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const trigger = CN.popover.trigger;
    CN.popover.close();
    CN.overlay.open(b.getAttribute('data-open'), { trigger: trigger || b });
  }, true);

  d.addEventListener('DOMContentLoaded', () => { renderMenu(); showFlash(); });
})();
