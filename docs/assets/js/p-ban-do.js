/* Trang 4 · Bản đồ làng nghề.
   Bản đồ minh hoạ kéo, phóng to được (chuột, cuộn, chạm hai ngón, phím), ghim lấy từ CN_DATA.places (x, y theo % ảnh).
   Danh sách bên trái đồng bộ hai chiều với ghim. Bấm ghim hoặc hàng để mở thẻ làng neo vào ghim.
   Lọc theo tỉnh (?tinh=), nhóm nghề, còn chỗ cuối tuần, từ khoá. ?lang=<id> mở sẵn một làng.
   Điện thoại: danh sách thành ngăn kéo dưới, kéo hoặc chạm để mở/thu. */
(function () {
  'use strict';
  const CN = window.CN; if (!CN) return;
  const { $, $$, data: D, escapeHtml: esc } = CN;
  const map = $('[data-map]'); if (!map || !D.places) return;

  const IMG_W = 1536, IMG_H = 1024, Z_MIN = 1, Z_MAX = 4;
  const WEEKEND = ['2026-12-05', '2026-12-06'];
  const PROV = D.provinces || [];
  const viewport = $('[data-viewport]'), stage = $('[data-stage]'), pinsEl = $('[data-pins]'), card = $('[data-card]');
  const listEl = $('[data-list]'), panel = $('[data-sheet]'), countEl = $('[data-count]'), emptyEl = $('[data-empty]');
  const qInput = $('[data-q]'), qClear = $('[data-q-clear]');
  const mq = window.matchMedia('(max-width: 900px)');

  const order = (D.placesMapOrder || []).concat(D.places.map(p => p.id).filter(id => !(D.placesMapOrder || []).includes(id)));
  const places = order.map(id => D.findPlace(id)).filter(Boolean);
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const hay = {}; places.forEach(p => { hay[p.id] = norm([p.name, p.provinceName, p.crafts.join(' '), p.desc].join(' ')); });
  const weekendSeats = p => p.exps.some(id => { const x = D.findExperience && D.findExperience(id); return x && (x.sessions || []).some(s => WEEKEND.includes(s.date) && s.seats > 0); });

  const q = CN.params();
  const state = {
    prov: PROV.some(p => p.id === q.get('tinh')) ? q.get('tinh') : '',
    cat: '', weekend: false, q: '',
    sel: null,
    z: 1, tx: 0, ty: 0, base: 1, vw: 0, vh: 0,
  };

  /* ---------- Ghim và danh sách ---------- */
  pinsEl.innerHTML = places.map(p =>
    '<button class="mp-pin' + (p.label ? '' : ' mp-pin--mini') + '" type="button" data-pin="' + p.id + '" style="left:' + p.x + '%;top:' + p.y + '%" aria-label="' + esc(p.name + ', ' + p.provinceName) + '" aria-pressed="false">' +
    '<span class="mp-pin__dot"></span><span class="mp-pin__label" aria-hidden="true">' + esc(p.name) + '</span></button>').join('');
  const pinOf = id => $('[data-pin="' + id + '"]', pinsEl);
  const rowOf = id => $('[data-row="' + id + '"]', listEl);

  const visible = p => (!state.prov || p.province === state.prov) && (!state.cat || p.cat === state.cat) && (!state.weekend || weekendSeats(p)) && (!state.q || hay[p.id].includes(state.q));

  function renderList(animate) {
    const items = places.filter(visible);
    listEl.innerHTML = items.map((p, i) =>
      '<li><button class="mp-row' + (animate ? ' is-in' : '') + '" style="--n:' + i + '" type="button" data-row="' + p.id + '" aria-pressed="' + (p.id === state.sel) + '">' +
      '<img src="' + p.thumb + '" alt="" width="64" height="56" loading="lazy">' +
      '<span class="mp-row__txt"><b>' + esc(p.name) + '</b><span>' + esc(p.provinceName) + ' · ' + p.hosts + ' nơi nhận khách</span></span></button></li>').join('');
    places.forEach(p => pinOf(p.id).classList.toggle('is-out', !visible(p)));
    const hosts = items.reduce((a, p) => a + p.hosts, 0);
    countEl.textContent = items.length + ' làng · ' + hosts + ' nơi nhận khách';
    emptyEl.hidden = items.length > 0;
    listEl.hidden = items.length === 0;
    if (state.sel && !items.some(p => p.id === state.sel)) closeCard();
  }

  function syncFilters() {
    $$('[data-cat]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === state.cat)));
    $('[data-weekend]').setAttribute('aria-pressed', String(state.weekend));
    const pv = PROV.find(p => p.id === state.prov);
    $('[data-prov-label]').textContent = pv ? pv.name : 'Cả 4 tỉnh';
    $$('[data-prov-opt]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.provOpt === state.prov)));
    syncUrl();
  }
  function syncUrl() {
    const u = new URL(location.href);
    state.prov ? u.searchParams.set('tinh', state.prov) : u.searchParams.delete('tinh');
    state.sel ? u.searchParams.set('lang', state.sel) : u.searchParams.delete('lang');
    history.replaceState(null, '', u.pathname.split('/').pop() + u.search);
  }
  function applyFilters() { syncFilters(); renderList(true); }

  // menu tỉnh
  const provMenu = $('[data-prov-menu]');
  const provCount = id => places.filter(p => !id || p.province === id).length;
  provMenu.innerHTML = [{ id: '', name: 'Cả 4 tỉnh' }].concat(PROV).map(p => '<button class="menu-item" type="button" role="menuitemradio" aria-checked="false" data-prov-opt="' + p.id + '"><span>' + esc(p.name) + '</span><small>' + provCount(p.id) + ' làng</small></button>').join('');
  provMenu.addEventListener('click', e => {
    const b = e.target.closest('[data-prov-opt]'); if (!b) return;
    state.prov = b.dataset.provOpt; CN.popover.close(); applyFilters();
    if (state.prov) fitTo(places.filter(visible)); else setView(1, null, true);
  });
  $$('[data-cat]').forEach(b => b.addEventListener('click', () => { state.cat = state.cat === b.dataset.cat ? '' : b.dataset.cat; applyFilters(); }));
  $('[data-weekend]').addEventListener('click', () => { state.weekend = !state.weekend; applyFilters(); if (state.weekend) CN.toast('Đang hiện các làng còn chỗ thứ Bảy, Chủ nhật này'); });
  let qTimer;
  qInput.addEventListener('input', () => { qClear.hidden = !qInput.value; clearTimeout(qTimer); qTimer = setTimeout(() => { state.q = norm(qInput.value.trim()); renderList(false); }, 120); });
  qInput.addEventListener('keydown', e => { if (e.key === 'Enter') { const first = places.find(visible); if (first) select(first.id, { pan: true }); } });
  qClear.addEventListener('click', () => { qInput.value = ''; qClear.hidden = true; state.q = ''; renderList(false); qInput.focus(); });
  $('[data-reset]').addEventListener('click', () => { state.prov = ''; state.cat = ''; state.weekend = false; state.q = ''; qInput.value = ''; qClear.hidden = true; applyFilters(); });

  /* ---------- Khung nhìn: kéo, phóng to ---------- */
  viewport.setAttribute('tabindex', '0');
  viewport.setAttribute('role', 'group');
  viewport.setAttribute('aria-label', 'Bản đồ. Kéo hoặc dùng phím mũi tên để di chuyển, phím cộng trừ để phóng to, thu nhỏ');

  function measure() { const r = map.getBoundingClientRect(); state.vw = r.width; state.vh = r.height; state.base = Math.max(state.vw / IMG_W, state.vh / IMG_H); }
  const size = () => ({ w: IMG_W * state.base * state.z, h: IMG_H * state.base * state.z });
  function clamp() {
    const { w, h } = size();
    state.tx = w <= state.vw ? (state.vw - w) / 2 : Math.min(0, Math.max(state.vw - w, state.tx));
    state.ty = h <= state.vh ? (state.vh - h) / 2 : Math.min(0, Math.max(state.vh - h, state.ty));
  }
  let animT, rafId;
  function apply(anim) {
    clamp();
    const { w, h } = size();
    stage.classList.toggle('is-anim', !!anim);
    stage.style.width = w + 'px'; stage.style.height = h + 'px';
    stage.style.transform = 'translate3d(' + state.tx + 'px,' + state.ty + 'px,0)';
    viewport.classList.toggle('is-zoomed', state.z >= 1.7);
    $('[data-zoom="in"]').disabled = state.z >= Z_MAX - 0.01;
    $('[data-zoom="out"]').disabled = state.z <= Z_MIN + 0.01;
    if (anim) { clearTimeout(animT); follow(420); animT = setTimeout(() => stage.classList.remove('is-anim'), 400); } else placeCard();
  }
  function follow(ms) { cancelAnimationFrame(rafId); const end = performance.now() + ms; const loop = () => { placeCard(); if (performance.now() < end) rafId = requestAnimationFrame(loop); }; loop(); }
  function zoomAt(nz, cx, cy, anim) {
    nz = Math.min(Z_MAX, Math.max(Z_MIN, nz));
    if (cx == null) { cx = state.vw / 2; cy = visibleH() / 2; }
    const k = nz / state.z;
    state.tx = cx - (cx - state.tx) * k; state.ty = cy - (cy - state.ty) * k; state.z = nz;
    apply(anim);
  }
  function setView(z, center, anim) { // center: {x,y} theo % ảnh
    state.z = z;
    const { w, h } = size();
    if (center) { state.tx = state.vw / 2 - center.x / 100 * w; state.ty = visibleH() / 2 - center.y / 100 * h; } else { state.tx = (state.vw - w) / 2; state.ty = (state.vh - h) / 2; }
    apply(anim);
  }
  function fitTo(list) {
    if (!list.length) return;
    const xs = list.map(p => p.x), ys = list.map(p => p.y);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const spanX = Math.max(12, Math.max(...xs) - Math.min(...xs) + 16), spanY = Math.max(12, Math.max(...ys) - Math.min(...ys) + 18);
    const zx = state.vw / (IMG_W * state.base * spanX / 100), zy = visibleH() / (IMG_H * state.base * spanY / 100);
    setView(Math.max(Z_MIN, Math.min(2.2, zx, zy)), { x: cx, y: cy }, true);
  }
  const visibleH = () => mq.matches ? state.vh - peek() : state.vh;
  const peek = () => parseFloat(getComputedStyle(map.parentElement).getPropertyValue('--peek')) || 104;

  $$('[data-zoom]').forEach(b => b.addEventListener('click', () => zoomAt(state.z * (b.dataset.zoom === 'in' ? 1.5 : 1 / 1.5), null, null, true)));
  viewport.addEventListener('wheel', e => {
    e.preventDefault();
    const r = map.getBoundingClientRect();
    zoomAt(state.z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX - r.left, e.clientY - r.top, false);
  }, { passive: false });
  viewport.addEventListener('dblclick', e => {
    if (e.target.closest('[data-pin]')) return;
    const r = map.getBoundingClientRect(); zoomAt(state.z * 1.6, e.clientX - r.left, e.clientY - r.top, true);
  });
  viewport.addEventListener('keydown', e => {
    if (e.target !== viewport) return;
    const step = 90, k = e.key;
    if (k === 'ArrowLeft') state.tx += step; else if (k === 'ArrowRight') state.tx -= step; else if (k === 'ArrowUp') state.ty += step; else if (k === 'ArrowDown') state.ty -= step;
    else if (k === '+' || k === '=') return zoomAt(state.z * 1.4, null, null, true), e.preventDefault();
    else if (k === '-' || k === '_') return zoomAt(state.z / 1.4, null, null, true), e.preventDefault();
    else return;
    e.preventDefault(); apply(true);
  });

  // kéo bằng chuột / một ngón, phóng bằng hai ngón
  const pts = new Map(); let drag = null, pinch = null, moved = false;
  viewport.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = false;
    if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, tx: state.tx, ty: state.ty, id: e.pointerId };
    if (pts.size === 2) {
      const [a, b] = [...pts.values()]; const r = map.getBoundingClientRect();
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: state.z, cx: (a.x + b.x) / 2 - r.left, cy: (a.y + b.y) / 2 - r.top, tx: state.tx, ty: state.ty };
      drag = null;
    }
  });
  viewport.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size >= 2) {
      const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      state.tx = pinch.tx; state.ty = pinch.ty; state.z = pinch.z;
      zoomAt(pinch.z * d / pinch.d, pinch.cx, pinch.cy, false); moved = true; return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    if (!moved) { moved = true; viewport.classList.add('is-dragging'); try { viewport.setPointerCapture(e.pointerId); } catch (_) {} }
    state.tx = drag.tx + dx; state.ty = drag.ty + dy; apply(false);
  });
  const end = e => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (!pts.size) {
      viewport.classList.remove('is-dragging');
      if (!moved && e.type === 'pointerup' && !e.target.closest('[data-pin]') && state.sel) closeCard();
      drag = null;
    }
  };
  viewport.addEventListener('pointerup', end);
  viewport.addEventListener('pointercancel', end);

  /* ---------- Chọn làng, thẻ neo vào ghim ---------- */
  pinsEl.addEventListener('click', e => {
    const b = e.target.closest('[data-pin]'); if (!b || moved) return;
    if (state.sel === b.dataset.pin) return closeCard();
    select(b.dataset.pin, { pan: true, from: 'pin' });
  });
  listEl.addEventListener('click', e => {
    const b = e.target.closest('[data-row]'); if (!b) return;
    if (mq.matches) setSheet(false);
    select(b.dataset.row, { pan: true, from: 'list' });
  });
  // đồng bộ khi rê chuột / focus
  const hl = (id, on) => { const p = pinOf(id), r = rowOf(id); p && p.classList.toggle('is-hl', on); r && r.classList.toggle('is-hl', on); };
  listEl.addEventListener('mouseover', e => { const r = e.target.closest('[data-row]'); if (r) hl(r.dataset.row, true); });
  listEl.addEventListener('mouseout', e => { const r = e.target.closest('[data-row]'); if (r && !r.contains(e.relatedTarget)) hl(r.dataset.row, false); });
  listEl.addEventListener('focusin', e => { const r = e.target.closest('[data-row]'); if (r) hl(r.dataset.row, true); });
  listEl.addEventListener('focusout', e => { const r = e.target.closest('[data-row]'); if (r) hl(r.dataset.row, false); });
  pinsEl.addEventListener('mouseover', e => { const p = e.target.closest('[data-pin]'); if (p) hl(p.dataset.pin, true); });
  pinsEl.addEventListener('mouseout', e => { const p = e.target.closest('[data-pin]'); if (p && !p.contains(e.relatedTarget)) hl(p.dataset.pin, false); });
  pinsEl.addEventListener('focusin', e => { const p = e.target.closest('[data-pin]'); if (p) { hl(p.dataset.pin, true); const r = rowOf(p.dataset.pin); r && !mq.matches && r.scrollIntoView({ block: 'nearest' }); } });
  pinsEl.addEventListener('focusout', e => { const p = e.target.closest('[data-pin]'); if (p) hl(p.dataset.pin, false); });

  function cardHtml(p) {
    const exp = p.exps[0] && D.findExperience ? D.findExperience(p.exps[0]) : null;
    const gmaps = 'https://www.google.com/maps/dir/?api=1&origin=TP.+H%E1%BB%93+Ch%C3%AD+Minh&destination=' + encodeURIComponent(p.name + ', ' + p.provinceName);
    const primary = p.href ? '<a class="btn btn-primary" href="' + p.href + '">Xem làng</a>'
      : exp ? '<a class="btn btn-primary" href="trai-nghiem-chi-tiet.html?id=' + exp.id + '">Đặt buổi làm thử</a>'
      : '<a class="btn btn-primary" href="' + gmaps + '" target="_blank" rel="noopener">Chỉ đường</a>';
    const second = '<a class="btn btn-outline" href="trai-nghiem.html?tinh=' + p.province + (p.craftId ? '&amp;nghe=' + p.craftId : '') + '">' + p.hosts + ' nơi làm thử</a>';
    const tags = p.crafts.map(c => '<span class="tag">' + esc(c) + '</span>').join('') + (p.tryable ? '<span class="tag tag--try">Làm thử</span>' : '');
    return '<button class="mp-card__close" type="button" aria-label="Đóng thẻ ' + esc(p.name) + '" data-card-close><span class="i i-x"></span></button>' +
      '<button class="mp-card__media" type="button" data-lightbox="ban-do" data-src="' + p.img + '" data-caption="' + esc(p.name + ', ' + p.provinceName) + '" aria-label="Phóng to ảnh ' + esc(p.name) + '"><img src="' + p.img + '" alt="' + esc(p.alt) + '" width="600" height="300"></button>' +
      '<h2 class="mp-card__name">' + esc(p.name) + '</h2>' +
      '<p class="mp-card__sub">' + esc(p.provinceName) + ' · cách TP.HCM ' + esc(p.travel) + '</p>' +
      '<div class="tags">' + tags + '</div>' +
      (weekendSeats(p) ? '<p class="mp-card__seat"><span class="i i-check"></span>Còn chỗ thứ Bảy, Chủ nhật này</p>' : '') +
      '<div class="mp-card__actions">' + primary + second + '</div>';
  }

  function select(id, opts) {
    opts = opts || {};
    const p = D.findPlace(id); if (!p) return;
    const prev = state.sel;
    state.sel = id;
    $$('[data-pin]', pinsEl).forEach(b => { const on = b.dataset.pin === id; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    $$('[data-row]', listEl).forEach(r => r.setAttribute('aria-pressed', String(r.dataset.row === id)));
    const row = rowOf(id); if (row && opts.from === 'pin' && !mq.matches) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    card.innerHTML = cardHtml(p);
    card.setAttribute('aria-label', p.name);
    card.hidden = false;
    if (prev !== id) { card.classList.remove('is-in'); void card.offsetWidth; card.classList.add('is-in'); }
    syncUrl();
    if (opts.pan) ensureVisible(p); else placeCard();
  }
  function closeCard() {
    if (!state.sel) return;
    const id = state.sel; state.sel = null;
    card.hidden = true; card.innerHTML = '';
    const pin = pinOf(id); if (pin) { pin.classList.remove('is-active'); pin.setAttribute('aria-pressed', 'false'); }
    $$('[data-row]', listEl).forEach(r => r.setAttribute('aria-pressed', 'false'));
    syncUrl();
  }
  card.addEventListener('click', e => { if (e.target.closest('[data-card-close]')) { const id = state.sel; closeCard(); const pin = pinOf(id); pin && pin.focus({ preventScroll: true }); } });
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && state.sel && !document.querySelector('.ov.is-open') && !CN.popover.current) { const id = state.sel; closeCard(); const pin = pinOf(id); pin && document.activeElement && card.contains(document.activeElement) && pin.focus(); } }, true); // pha bắt: chạy trước khi lớp phủ đóng

  function pinPoint(p) { const { w, h } = size(); return { x: state.tx + p.x / 100 * w, y: state.ty + p.y / 100 * h }; }
  function ensureVisible(p) {
    const pt = pinPoint(p);
    const cardH = card.offsetHeight || 330;
    const top = mq.matches ? Math.min(cardH + 40, visibleH() * 0.6) : 80, bottom = visibleH() - 60, left = 48, right = state.vw - (mq.matches ? 48 : 360);
    let dx = 0, dy = 0;
    if (pt.x < left || pt.x > right) dx = (mq.matches ? state.vw / 2 : state.vw * 0.4) - pt.x;
    if (pt.y < top) dy = top - pt.y + 10; else if (pt.y > bottom) dy = bottom - pt.y - 10;
    if (dx || dy) { state.tx += dx; state.ty += dy; apply(true); } else placeCard();
  }
  function placeCard() {
    if (!state.sel || card.hidden) return;
    const p = D.findPlace(state.sel); const pt = pinPoint(p);
    const pin = pinOf(p.id), mr = map.getBoundingClientRect(), pr = pin.getBoundingClientRect();
    const pl = pr.left - mr.left, prr = pr.right - mr.left;
    const cw = card.offsetWidth, ch = card.offsetHeight, m = 12, vh = visibleH();
    let side, left, top;
    if (prr + 14 + cw <= state.vw - m) { side = 'right'; left = prr + 14; }
    else if (pl - 14 - cw >= m) { side = 'left'; left = pl - 14 - cw; }
    if (side) {
      top = Math.max(m, Math.min(pt.y - ch + 64, vh - ch - m));
    } else {
      side = 'top'; top = pt.y - 26 - ch;
      if (top < m) { side = 'bottom'; top = pt.y + 26; }
      top = Math.max(m, Math.min(top, vh - ch - m));
      left = Math.max(m, Math.min(pt.x - cw / 2, state.vw - cw - m));
    }
    card.dataset.side = side;
    card.style.left = left + 'px'; card.style.top = top + 'px';
    card.style.setProperty('--cx', Math.max(22, Math.min(cw - 22, pt.x - left)) + 'px');
    card.style.setProperty('--cy', Math.max(22, Math.min(ch - 22, pt.y - top)) + 'px');
    card.classList.toggle('is-detached', pt.x < 0 || pt.x > state.vw || pt.y < 0 || pt.y > vh);
  }

  /* ---------- Vị trí của tôi ---------- */
  const km = (a, b) => { const R = 6371, t = Math.PI / 180, dLa = (b.lat - a.lat) * t, dLo = (b.lng - a.lng) * t; const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const locBtn = $('[data-locate]');
  locBtn.addEventListener('click', () => {
    if (!navigator.geolocation) return CN.toast('Trình duyệt này chưa hỗ trợ lấy vị trí', { type: 'error' });
    locBtn.classList.add('is-loading');
    navigator.geolocation.getCurrentPosition(pos => {
      locBtn.classList.remove('is-loading');
      const me = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      const near = places.filter(p => p.lat).map(p => ({ p, d: km(me, p) })).sort((a, b) => a.d - b.d)[0];
      if (!near) return;
      if (near.d > 400) {
        const p = places.slice().sort((a, b) => a.travelMin - b.travelMin)[0];
        CN.toast('Bạn đang ở xa miền Tây. Từ TP.HCM, gần nhất là ' + p.name + ', khoảng ' + p.travel);
        select(p.id, { pan: true });
      } else {
        CN.toast('Gần bạn nhất: ' + near.p.name + ', khoảng ' + Math.round(near.d) + ' km');
        select(near.p.id, { pan: true });
      }
    }, () => {
      locBtn.classList.remove('is-loading');
      CN.toast('Chưa lấy được vị trí. Bạn bật quyền vị trí cho trình duyệt rồi thử lại nhé', { type: 'error' });
    }, { timeout: 8000, maximumAge: 600000 });
  });

  /* ---------- Ngăn kéo danh sách trên điện thoại ---------- */
  const toggleBtn = $('[data-sheet-toggle]'), head = $('.mp-panel__head');
  function setSheet(open) {
    panel.classList.toggle('is-open', open);
    panel.style.transform = '';
    toggleBtn.setAttribute('aria-expanded', String(open));
    $('[data-sheet-label]').textContent = open ? 'Thu gọn danh sách' : 'Mở rộng danh sách làng';
  }
  let sd = null;
  const sheetDown = e => {
    if (!mq.matches) return;
    sd = { y: e.clientY, t: performance.now(), open: panel.classList.contains('is-open'), h: panel.offsetHeight, moved: false, id: e.pointerId, el: e.currentTarget };
  };
  const sheetMove = e => {
    if (!sd || e.pointerId !== sd.id) return;
    const dy = e.clientY - sd.y;
    if (!sd.moved && Math.abs(dy) < 6) return;
    if (!sd.moved) { sd.moved = true; panel.classList.add('is-dragging'); try { sd.el.setPointerCapture(e.pointerId); } catch (_) {} }
    const closedY = sd.h - peek();
    const y = Math.max(0, Math.min(closedY, (sd.open ? 0 : closedY) + dy));
    panel.style.transform = 'translateY(' + y + 'px)';
  };
  const sheetUp = e => {
    if (!sd || e.pointerId !== sd.id) return;
    panel.classList.remove('is-dragging');
    const dy = e.clientY - sd.y, fast = Math.abs(dy) / (performance.now() - sd.t) > 0.5;
    if (!sd.moved) setSheet(!sd.open);
    else if (dy < -40 || (fast && dy < 0)) setSheet(true);
    else if (dy > 40 || (fast && dy > 0)) setSheet(false);
    else setSheet(sd.open);
    sd = null;
  };
  [toggleBtn, head].forEach(el => { el.addEventListener('pointerdown', sheetDown); el.addEventListener('pointermove', sheetMove); el.addEventListener('pointerup', sheetUp); el.addEventListener('pointercancel', sheetUp); });
  toggleBtn.addEventListener('click', e => { if (e.detail === 0) setSheet(!panel.classList.contains('is-open')); }); // bàn phím, trình đọc màn hình

  /* ---------- Khởi động ---------- */
  function onResize() { const rel = state.vw ? { x: (state.vw / 2 - state.tx) / size().w * 100, y: (visibleH() / 2 - state.ty) / size().h * 100 } : null; measure(); if (rel) setView(state.z, rel, false); }
  window.addEventListener('resize', () => { onResize(); });
  mq.addEventListener && mq.addEventListener('change', () => setSheet(false));

  measure();
  syncFilters();
  renderList(false);
  setView(1, null, false);
  const want = D.findPlace(q.get('lang')) ? q.get('lang') : (!state.prov ? 'lang-gom-mang-thit' : null);
  if (state.prov && !q.get('lang')) fitTo(places.filter(visible));
  if (want && visible(D.findPlace(want))) {
    // trên điện thoại chỉ mở sẵn khi có ?lang=
    if (!mq.matches || q.get('lang')) requestAnimationFrame(() => select(want, { pan: !!q.get('lang') || mq.matches }));
  }
})();
