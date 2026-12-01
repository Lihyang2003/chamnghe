/* Chạm Nghề · lõi tương tác dùng chung (không cần thư viện).
   window.CN: store, user, saved, bookings, toast, overlay, popover, money, render, requireLogin.
   Không có máy chủ: tài khoản, mục đã lưu và chỗ đã đặt được giữ trong localStorage của trình duyệt. */
(function () {
  'use strict';
  const d = document;
  const html = d.documentElement;
  const $ = (s, el = d) => el.querySelector(s);
  const $$ = (s, el = d) => Array.from(el.querySelectorAll(s));
  const DATA = (window.CN_DATA = window.CN_DATA || {});

  /* ---------- Lưu trữ ---------- */
  const store = {
    get(k, fb) { try { const v = localStorage.getItem('cn.' + k); return v === null ? fb : JSON.parse(v); } catch (e) { return fb; } },
    set(k, v) { try { if (v === undefined || v === null) localStorage.removeItem('cn.' + k); else localStorage.setItem('cn.' + k, JSON.stringify(v)); } catch (e) {} },
  };
  const emit = (name, detail) => d.dispatchEvent(new CustomEvent(name, { detail }));

  /* ---------- Tài khoản (giả lập) ---------- */
  const user = {
    get() { return store.get('user', null); },
    isIn() { return !!store.get('user', null); },
    login(u) {
      const cur = Object.assign({ name: 'Minh Anh', email: 'minhanh@gmail.com', avatar: 'assets/img/4052e65750.webp', joined: '2026-11' }, u || {});
      store.set('user', cur); html.setAttribute('data-auth', 'in'); emit('cn:auth', cur); return cur;
    },
    update(patch) { const u = Object.assign({}, user.get() || {}, patch); store.set('user', u); emit('cn:auth', u); return u; },
    logout() { store.set('user', null); html.removeAttribute('data-auth'); emit('cn:auth', null); },
  };

  /* ---------- Mục đã lưu ---------- */
  const saved = {
    list() { return store.get('saved', []); },
    has(id) { return saved.list().includes(id); },
    toggle(id) {
      const l = saved.list(); const i = l.indexOf(id);
      if (i >= 0) l.splice(i, 1); else l.unshift(id);
      store.set('saved', l); emit('cn:saved', { id, on: i < 0 }); return i < 0;
    },
  };

  /* ---------- Chỗ đã đặt ---------- */
  const bookings = {
    list() { return store.get('bookings', []); },
    add(b) { const l = bookings.list(); l.unshift(b); store.set('bookings', l); emit('cn:booking', b); return b; },
    update(code, patch) { const l = bookings.list().map(b => b.code === code ? Object.assign({}, b, patch) : b); store.set('bookings', l); },
    next() { return bookings.list().find(b => b.status !== 'cancelled') || null; },
  };

  /* ---------- Định dạng ---------- */
  const money = n => Number(n || 0).toLocaleString('vi-VN').replace(/,/g, '.') + 'đ';
  const WD = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const WDS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const parseDate = s => { const [y, m, dd] = String(s).split('-').map(Number); return new Date(y, m - 1, dd); };
  const fmtDate = (s, style) => {
    const t = parseDate(s); const dm = t.getDate() + '/' + (t.getMonth() + 1);
    if (style === 'short') return WDS[t.getDay()] + ', ' + dm;
    if (style === 'day') return WD[t.getDay()];
    return WD[t.getDay()] + ', ' + dm;
  };
  const params = () => new URLSearchParams(location.search);
  const escapeHtml = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Toast ---------- */
  function toast(msg, opts) {
    opts = opts || {};
    let box = $('[data-toasts]');
    if (!box) { box = d.createElement('div'); box.className = 'toasts'; box.setAttribute('data-toasts', ''); box.setAttribute('aria-live', 'polite'); d.body.appendChild(box); }
    const el = d.createElement('div');
    el.className = 'toast' + (opts.type === 'error' ? ' toast--error' : '');
    el.setAttribute('role', opts.type === 'error' ? 'alert' : 'status');
    el.innerHTML = '<span class="toast__dot"></span><span>' + escapeHtml(msg) + '</span>';
    if (opts.action) {
      const a = d.createElement(opts.action.href ? 'a' : 'button');
      a.textContent = opts.action.label;
      if (opts.action.href) a.href = opts.action.href; else { a.type = 'button'; a.addEventListener('click', () => { opts.action.onClick && opts.action.onClick(); close(); }); }
      el.appendChild(a);
    }
    const x = d.createElement('button');
    x.type = 'button'; x.className = 'toast__x';
    x.setAttribute('aria-label', 'Đóng thông báo');
    x.innerHTML = '<span class="i i-x"></span>';
    x.addEventListener('click', () => close());
    el.appendChild(x);
    box.appendChild(el);
    while (box.children.length > 3) box.firstElementChild.remove();
    let t = setTimeout(close, opts.timeout || 3600);
    el.addEventListener('mouseenter', () => clearTimeout(t));
    el.addEventListener('mouseleave', () => { t = setTimeout(close, 1600); });
    function close() { el.classList.add('is-out'); setTimeout(() => el.remove(), 230); }
    return el;
  }

  /* ---------- Lớp phủ (dialog, drawer) ---------- */
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const openStack = [];
  const overlay = {
    get(id) { return $('[data-overlay="' + id + '"]'); },
    open(id, opts) {
      const el = overlay.get(id); if (!el) return false;
      opts = opts || {};
      el._return = opts.trigger || d.activeElement;
      el.hidden = false; el.removeAttribute('hidden');
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-open')));
      d.body.classList.add('is-locked');
      openStack.push(el);
      emit('cn:overlay-open', { id, el, opts });
      setTimeout(() => { const f = $('[data-autofocus]', el) || $(FOCUSABLE, $('.dialog, .drawer, [data-panel]', el) || el); f && f.focus({ preventScroll: true }); }, 60);
      return true;
    },
    close(id) {
      const el = typeof id === 'string' ? overlay.get(id) : id; if (!el || !el.classList.contains('is-open')) return;
      el.classList.remove('is-open');
      const i = openStack.indexOf(el); if (i >= 0) openStack.splice(i, 1);
      if (!openStack.length) d.body.classList.remove('is-locked');
      setTimeout(() => { if (!el.classList.contains('is-open')) el.hidden = true; }, 360);
      emit('cn:overlay-close', { id: el.getAttribute('data-overlay'), el });
      el._return && el._return.focus && el._return.focus({ preventScroll: true });
    },
    closeTop() { const el = openStack[openStack.length - 1]; if (el) overlay.close(el); },
  };
  d.addEventListener('click', e => {
    const op = e.target.closest('[data-open]');
    if (op) { const id = op.getAttribute('data-open'); if (overlay.get(id)) { e.preventDefault(); overlay.open(id, { trigger: op }); } else if (id === 'search') { location.href = 'trai-nghiem.html'; } return; }
    const cl = e.target.closest('[data-close]');
    if (cl) { const ov = cl.closest('[data-overlay]'); if (ov) { e.preventDefault(); overlay.close(ov); } return; }
    if (e.target.classList && e.target.classList.contains('ov__scrim')) { overlay.close(e.target.closest('[data-overlay]')); }
  });
  d.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (popover.current) popover.close(); else if (openStack.length) overlay.closeTop(); else if ($('.mnav.is-open')) closeMnav(); }
    if (e.key === 'Tab' && openStack.length) {
      const el = openStack[openStack.length - 1];
      const f = $$(FOCUSABLE, el).filter(x => x.offsetParent !== null || x === d.activeElement);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Popover (menu thả xuống gắn với nút) ---------- */
  const popover = {
    current: null, trigger: null,
    open(id, trigger) {
      const el = $('[data-popover-panel="' + id + '"]'); if (!el) return false;
      popover.close();
      el.hidden = false;
      const r = trigger.getBoundingClientRect();
      const w = el.offsetWidth || 240;
      const left = Math.min(Math.max(12, r.right - w), window.innerWidth - w - 12);
      const below = r.bottom + 8;
      const top = below + el.offsetHeight > window.innerHeight - 8 ? Math.max(8, r.top - el.offsetHeight - 8) : below;
      Object.assign(el.style, { position: 'fixed', left: left + 'px', top: top + 'px' });
      requestAnimationFrame(() => el.classList.add('is-open'));
      trigger.setAttribute('aria-expanded', 'true');
      popover.current = el; popover.trigger = trigger;
      emit('cn:popover-open', { id, el, trigger });
      setTimeout(() => { const f = $('[aria-current="true"], .menu-item, ' + FOCUSABLE, el); f && f.focus({ preventScroll: true }); }, 30);
      return true;
    },
    close() {
      const el = popover.current; if (!el) return;
      el.classList.remove('is-open'); popover.trigger && popover.trigger.setAttribute('aria-expanded', 'false');
      const t = popover.trigger; popover.current = null; popover.trigger = null;
      setTimeout(() => { if (!el.classList.contains('is-open')) el.hidden = true; }, 200);
      t && d.activeElement && el.contains(d.activeElement) && t.focus({ preventScroll: true });
    },
  };
  d.addEventListener('click', e => {
    const t = e.target.closest('[data-popover]');
    if (t) {
      const id = t.getAttribute('data-popover');
      if (popover.current && popover.trigger === t) { popover.close(); return; }
      if ($('[data-popover-panel="' + id + '"]')) { e.preventDefault(); popover.open(id, t); }
      return;
    }
    if (popover.current && !popover.current.contains(e.target)) popover.close();
  });
  window.addEventListener('resize', () => popover.close());
  window.addEventListener('scroll', () => { if (popover.current && !popover.current.matches('[data-keep-on-scroll]')) popover.close(); }, { passive: true });

  /* ---------- Yêu cầu đăng nhập ---------- */
  function requireLogin(reason) {
    if (user.isIn()) return true;
    if (overlay.get('login-required')) {
      const ov = overlay.get('login-required');
      const r = $('[data-login-reason]', ov); if (r && reason) r.textContent = reason;
      overlay.open('login-required');
    } else {
      location.href = 'dang-nhap.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search);
    }
    return false;
  }

  /* ---------- Nút lưu (tim) ---------- */
  function syncSaves(root) {
    $$('[data-save]', root || d).forEach(b => {
      const on = user.isIn() && saved.has(b.getAttribute('data-save'));
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      const label = b.getAttribute('data-save-label') || 'mục này';
      b.setAttribute('aria-label', (on ? 'Bỏ lưu ' : 'Lưu ') + label);
    });
  }
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-save]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (!requireLogin('Đăng nhập để lưu nghề và chuyến đi bạn thích, xem lại ở mục Đã lưu.')) return;
    const on = saved.toggle(b.getAttribute('data-save'));
    syncSaves();
    b.classList.remove('is-pop'); void b.offsetWidth; if (on) b.classList.add('is-pop');
    toast(on ? 'Đã lưu vào mục Đã lưu' : 'Đã bỏ khỏi mục Đã lưu', on ? { action: { label: 'Xem', href: 'da-luu.html' } } : {});
  });
  d.addEventListener('cn:auth', () => syncSaves());

  /* ---------- Thẻ dùng chung (render từ dữ liệu) ---------- */
  const render = {
    expCard(x, opts) {
      opts = opts || {};
      const s = opts.session || (x.sessions && x.sessions[0]) || null;
      const date = s ? (fmtDate(s.date, 'day') + ' · ' + s.time) : '';
      const seats = s ? s.seats : x.seatsLeft;
      return '<article class="card-exp">' +
        '<div class="media">' +
          '<img src="' + x.img + '" alt="' + escapeHtml(x.alt || x.title) + '" loading="lazy" width="640" height="464">' +
          (date ? '<span class="media__tl card-exp__date">' + escapeHtml(date) + '</span>' : '') +
          '<button class="media__tr save-btn" type="button" data-save="exp:' + x.id + '" data-save-label="' + escapeHtml(x.title) + '" aria-pressed="false"><span class="i i-heart"></span></button>' +
        '</div>' +
        '<div class="card-exp__body">' +
          '<h3 class="card-exp__title"><a class="card-exp__link" href="trai-nghiem-chi-tiet.html?id=' + x.id + '">' + escapeHtml(x.title) + '</a></h3>' +
          '<p class="card-exp__meta">' + escapeHtml([x.province, x.duration, 'nhóm tối đa ' + x.groupMax].join(' · ')) + '</p>' +
          '<div class="card-exp__foot"><span class="card-exp__price">' + (x.price ? money(x.price) + ' / người' : 'Miễn phí') + '</span>' +
          (seats != null ? '<span class="card-exp__seats">Còn ' + seats + ' chỗ</span>' : '') + '</div>' +
        '</div></article>';
    },
    craftCard(c) {
      if (DATA.renderCraft) return DATA.renderCraft(c);
      return '<article class="card-craft">' +
        '<div class="media">' +
          '<img src="' + c.img + '" alt="' + escapeHtml(c.alt || c.name) + '" loading="lazy" width="842" height="600">' +
          (c.canTry !== false ? '<span class="media__tl badge"><span class="i i-check"></span>Có nơi làm thử</span>' : '') +
          '<button class="media__tr save-btn" type="button" data-save="craft:' + c.id + '" data-save-label="' + escapeHtml(c.name) + '" aria-pressed="false"><span class="i i-heart"></span></button>' +
        '</div>' +
        '<div class="card-exp__body">' +
          '<h3 class="card-craft__name"><a class="card-craft__link" href="' + (c.href || 'trai-nghiem.html?nghe=' + c.id) + '">' + escapeHtml(c.name) + '</a></h3>' +
          '<p class="card-craft__meta"><span><span class="i i-pin"></span>' + escapeHtml(c.province) + '</span><span><span class="i i-clock"></span>' + escapeHtml(c.duration) + '</span></p>' +
          '<div class="card-craft__foot"><span class="price"><b>Từ ' + money(c.priceFrom) + '</b><small>/người</small></span>' +
          (c.rating ? '<span class="rating"><span class="i i-star"></span>' + escapeHtml(c.rating) + '</span>' : '') + '</div>' +
        '</div></article>';
    },
  };

  /* ---------- Header: đổ bóng khi cuộn, menu điện thoại, dải chuyến đi ---------- */
  function closeMnav() {
    const m = $('.mnav'); if (!m) return;
    m.classList.remove('is-open'); d.body.classList.remove('is-locked');
    const b = $('[data-open-mnav]'); b && b.setAttribute('aria-expanded', 'false'); b && b.focus();
  }
  function initHeader() {
    const h = $('.site-header');
    if (h) { const on = () => h.classList.toggle('is-scrolled', window.scrollY > 4); on(); window.addEventListener('scroll', on, { passive: true }); }
    const ob = $('[data-open-mnav]'), m = $('.mnav');
    if (ob && m) {
      ob.addEventListener('click', () => { m.classList.add('is-open'); d.body.classList.add('is-locked'); ob.setAttribute('aria-expanded', 'true'); setTimeout(() => { const c = $('[data-close-mnav]', m); c && c.focus(); }, 50); });
      $('[data-close-mnav]', m).addEventListener('click', closeMnav);
    }
    renderAuth();
  }
  function renderAuth() {
    const u = user.get();
    $$('[data-user-avatar]').forEach(img => { if (u && u.avatar) img.src = u.avatar; });
    $$('[data-user-name]').forEach(el => { if (u) el.textContent = u.name; });
    $$('[data-user-email]').forEach(el => { if (u) el.textContent = u.email; });
    const bar = $('[data-trip-bar]');
    if (bar) {
      const b = u && bookings.next();
      if (b) {
        $('[data-trip-text]', bar).textContent = 'Chuyến đi sắp tới: ' + b.title + ', ' + fmtDate(b.date) + ' lúc ' + b.time;
        bar.hidden = false;
      } else bar.hidden = true;
    }
  }
  d.addEventListener('cn:auth', renderAuth);
  d.addEventListener('cn:booking', renderAuth);

  /* ---------- Form nhận tin ở footer ---------- */
  function initNewsletter() {
    $$('[data-newsletter]').forEach(f => f.addEventListener('submit', e => {
      e.preventDefault();
      const inp = $('input[type=email]', f);
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(inp.value.trim());
      if (!ok) { inp.focus(); toast('Email chưa đúng, bạn xem lại giúp nhé', { type: 'error' }); return; }
      store.set('newsletter', inp.value.trim()); inp.value = '';
      toast('Đã đăng ký. Thứ Năm này bạn nhận 3 gợi ý đầu tiên.');
    }));
  }

  /* ---------- Ảnh lỗi: giữ nền, không vỡ khung ---------- */
  d.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG') t.style.visibility = 'hidden'; }, true);

  window.CN = { $, $$, store, user, saved, bookings, money, fmtDate, parseDate, WD, WDS, params, escapeHtml, toast, overlay, popover, requireLogin, render, syncSaves, data: DATA };

  d.addEventListener('DOMContentLoaded', () => {
    initHeader(); initNewsletter(); syncSaves();
    const ready = () => html.classList.add('is-ready');
    if (d.fonts && d.fonts.ready) Promise.race([d.fonts.ready, new Promise(r => setTimeout(r, 600))]).then(() => requestAnimationFrame(ready)); else ready();
  });
})();
