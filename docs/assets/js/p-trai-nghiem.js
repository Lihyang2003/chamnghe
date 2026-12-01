/* Trang Trải nghiệm (Figma 361:4287): lọc theo tham số URL (nghe, tinh, ngay, khach, gia, tg, sx, het, xem),
   thanh chip có menu thả xuống, ngăn kéo Bộ lọc, sắp xếp, chip đang lọc gỡ được, xem thêm, bản đồ có ghim giá hai chiều. */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN || !CN.xp) return;
  const { $, $$, money } = CN;
  const esc = CN.escapeHtml;
  const X = CN.xp, D = CN.data;
  const root = $('[data-xp]'); if (!root) return;
  const PAGE = 6;
  const grid = $('[data-grid]'), more = $('[data-more]'), empty = $('[data-empty]'), countEl = $('[data-count]'), activeEl = $('[data-active]');
  const results = $('[data-results]'), map = $('[data-map]'), canvas = $('[data-canvas]'), pinsEl = $('[data-pins]'), mapCard = $('[data-map-card]');

  /* ---------- Trạng thái ---------- */
  const p = CN.params();
  const hasParams = Array.from(p.keys()).some(k => k !== 'xem');
  let state = hasParams ? X.fromParams(p) : Object.assign(X.defaults(), { ngay: '2026-12-05', khach: 2 });
  let view = p.get('xem') === 'ban-do' ? 'map' : 'list';
  let list = [], shown = PAGE, selected = null;

  CN.filters.get = () => X.clone(state);
  CN.filters.apply = s => { state = s; changed(); };

  function syncUrl() {
    const q = X.toParams(state); if (view === 'map') q.set('xem', 'ban-do');
    try { history.replaceState(null, '', location.pathname + '?' + q.toString()); } catch (e) {}
  }

  /* ---------- Nhãn chip trên thanh lọc ---------- */
  const many = (arr, name) => arr.length ? name(arr[0]) + (arr.length > 1 ? ' +' + (arr.length - 1) : '') : '';
  function chipLabels() {
    const set = (k, text, on) => { const c = $('[data-chip="' + k + '"]', root); $('[data-chip-label]', c).textContent = text; c.classList.toggle('is-set', !!on); };
    set('ngay', state.ngay ? CN.fmtDate(state.ngay) : 'Ngày', !!state.ngay);
    set('khach', state.khach + ' người', true);
    set('tinh', many(state.tinh, X.provName) || 'Tỉnh', state.tinh.length);
    set('nghe', many(state.nghe, X.craftName) || 'Nghề', state.nghe.length);
    const pl = X.priceLabel(state.gia); set('gia', pl || 'Giá', !!pl);
    const tg = X.DUR.find(o => o.id === state.tg); set('tg', tg ? tg.label : 'Thời lượng', !!tg);
    const n = state.tinh.length + state.nghe.length + (pl ? 1 : 0) + (tg ? 1 : 0) + (state.conCho ? 0 : 1);
    const fc = $('[data-filter-count]', root); fc.hidden = !n; fc.textContent = n;
    $('[data-sort-label]', root).textContent = (X.SORTS.find(o => o.id === state.sx) || X.SORTS[0]).label;
  }

  /* ---------- Nội dung các menu thả xuống ---------- */
  const opt = (attr, val, label, on, extra) => '<button type="button" class="menu-item xp-opt" ' + attr + '="' + esc(val) + '" aria-pressed="' + on + '"' + (on ? ' aria-current="true"' : '') + '><span class="xp-opt__label">' + esc(label) + '</span>' + (extra ? '<span class="xp-opt__meta">' + esc(extra) + '</span>' : '') + '<span class="i i-check xp-opt__tick"></span></button>';
  const with_ = patch => X.count(Object.assign(X.clone(state), patch));
  function renderPops() {
    $('[data-pop="ngay"]').innerHTML = '<p class="xp-pop__title">Ngày tham gia</p>' +
      opt('data-set-ngay', '', 'Ngày nào cũng được', !state.ngay, with_({ ngay: '' }) + ' chỗ') +
      X.DATES.map(v => { const n = with_({ ngay: v }); return opt('data-set-ngay', v, CN.fmtDate(v), state.ngay === v, n ? n + ' chỗ' : 'Hết chỗ'); }).join('');
    $('[data-pop="khach"]').innerHTML = '<div class="xp-guests"><div><b>Số người đi</b><small>Từ 8 tuổi trở lên</small></div>' +
      '<div class="stepper"><button type="button" data-step="-1" aria-label="Bớt một người"' + (state.khach <= 1 ? ' disabled' : '') + '><span class="i i-minus"></span></button><output aria-live="polite">' + state.khach + '</output><button type="button" data-step="1" aria-label="Thêm một người"' + (state.khach >= 12 ? ' disabled' : '') + '><span class="i i-plus"></span></button></div></div>' +
      '<p class="xp-pop__note">Đi từ 6 người: nghệ nhân mở riêng một buổi cho nhóm bạn.</p><div class="xp-pop__foot"><span></span><button type="button" class="btn btn-primary btn--40" data-pop-close>Xong</button></div>';
    const checks = (key, items) => items.map(it => {
      const n = with_({ [key]: [it.id] });
      return '<label class="fl-check xp-check"><input type="checkbox" class="fl-box" data-toggle-' + key + '="' + it.id + '"' + (state[key].includes(it.id) ? ' checked' : '') + '><span class="fl-check__name">' + esc(it.name) + '</span><span class="fl-check__count">' + n + '</span></label>';
    }).join('');
    const foot = key => '<div class="xp-pop__foot"><button type="button" class="xp-pop__clear" data-clear="' + key + '"' + (state[key].length ? '' : ' disabled') + '>Bỏ chọn</button><button type="button" class="btn btn-primary btn--40" data-pop-close>Xong</button></div>';
    $('[data-pop="tinh"]').innerHTML = '<p class="xp-pop__title">Đi tỉnh nào?</p>' + checks('tinh', D.provinces || []) + foot('tinh');
    const crafts = (D.crafts || []).filter(c => D.experiences.some(x => x.craft === c.id)).map(c => ({ id: c.id, name: c.name }));
    $('[data-pop="nghe"]').innerHTML = '<p class="xp-pop__title">Bạn muốn thử nghề gì?</p><div class="xp-pop__scroll">' + checks('nghe', crafts) + '</div>' + foot('nghe');
    $('[data-pop="gia"]').innerHTML = '<p class="xp-pop__title">Giá mỗi người</p>' +
      X.PRICE_PRESETS.map((o, i) => opt('data-set-gia', i, o.label, o.v[0] === state.gia[0] && o.v[1] === state.gia[1])).join('') +
      '<button type="button" class="xp-pop__more" data-open="filters">Chọn khoảng giá khác<span class="i i-right"></span></button>';
    $('[data-pop="tg"]').innerHTML = '<p class="xp-pop__title">Thời lượng</p>' + opt('data-set-tg', '', 'Mọi thời lượng', !state.tg) + X.DUR.map(o => opt('data-set-tg', o.id, o.label, state.tg === o.id, with_({ tg: o.id }) + ' chỗ')).join('');
    $('[data-pop="sx"]').innerHTML = '<p class="xp-pop__title">Sắp xếp theo</p>' + X.SORTS.map(o => opt('data-set-sx', o.id, o.label, state.sx === o.id)).join('');
  }

  /* ---------- Chip đang lọc ---------- */
  function renderActive() {
    const chips = [];
    if (state.q) chips.push(['q', '', 'Tìm: “' + state.q + '”']);
    state.nghe.forEach(id => chips.push(['nghe', id, X.craftName(id)]));
    state.tinh.forEach(id => chips.push(['tinh', id, X.provName(id)]));
    const pl = X.priceLabel(state.gia); if (pl) chips.push(['gia', '', pl]);
    const tg = X.DUR.find(o => o.id === state.tg); if (tg) chips.push(['tg', '', tg.label]);
    if (!state.conCho) chips.push(['conCho', '', 'Gồm cả nơi hết chỗ']);
    activeEl.innerHTML = chips.map(c => '<button type="button" class="xp-tag" data-remove="' + c[0] + '" data-id="' + esc(c[1]) + '" aria-label="Bỏ lọc ' + esc(c[2]) + '">' + esc(c[2]) + '<span class="i i-x"></span></button>').join('') +
      (chips.length > 1 ? '<button type="button" class="xp-clear" data-clear-all>Xóa tất cả</button>' : '');
  }

  /* ---------- Danh sách ---------- */
  function renderList(animate) {
    const draw = () => {
      const items = list.slice(0, shown);
      grid.innerHTML = items.map(r => X.card(r.x, r.s, { withDate: !state.ngay, guests: state.khach })).join('');
      CN.syncSaves(grid);
      grid.classList.remove('is-swapping');
      paintSelected();
    };
    if (animate) { grid.classList.add('is-swapping'); setTimeout(draw, 160); } else draw();
    const n = list.length;
    countEl.textContent = n ? n + ' chỗ còn trống' : 'Chưa có chỗ phù hợp';
    empty.hidden = !!n; grid.hidden = !n;
    more.hidden = n <= shown;
    more.textContent = 'Xem thêm ' + (n - shown) + ' chỗ';
    if (!n) renderEmpty();
  }
  function showMore() {
    const from = shown; shown = Math.min(list.length, shown + PAGE);
    grid.insertAdjacentHTML('beforeend', list.slice(from, shown).map(r => X.card(r.x, r.s, { withDate: !state.ngay, guests: state.khach })).join(''));
    Array.from(grid.children).slice(from).forEach((el, i) => { el.classList.add('is-new'); el.style.animationDelay = (i * 50) + 'ms'; });
    CN.syncSaves(grid);
    more.hidden = list.length <= shown; more.textContent = 'Xem thêm ' + (list.length - shown) + ' chỗ';
    const first = grid.children[from]; const a = first && $('a', first); a && a.focus({ preventScroll: true });
    paintSelected();
  }
  function renderEmpty() {
    const alt = $('[data-alt]', empty);
    const opts = state.ngay ? X.DATES.filter(v => v !== state.ngay).map(v => [v, with_({ ngay: v })]).filter(o => o[1] > 0) : [];
    alt.innerHTML = opts.map(o => '<button type="button" class="chip" data-set-ngay="' + o[0] + '">' + esc(CN.fmtDate(o[0])) + ' · ' + o[1] + ' chỗ</button>').join('');
    alt.hidden = !opts.length;
  }

  /* ---------- Bản đồ ---------- */
  const pinLabel = x => x.price ? Math.round(x.price / 1000) + 'k' : 'Miễn phí';
  function renderPins() {
    const seen = new Set();
    pinsEl.innerHTML = list.filter(r => !seen.has(r.x.id) && seen.add(r.x.id)).map(r => {
      const pos = r.x.mapPos || [50, 50];
      return '<button type="button" class="xp-pin" data-pin="' + r.x.id + '" style="left:' + pos[0] + '%;top:' + pos[1] + '%" aria-pressed="false" aria-label="' + esc(r.x.title + ', ' + (r.x.price ? money(r.x.price) + ' mỗi người' : 'miễn phí')) + '">' + pinLabel(r.x) + '</button>';
    }).join('');
    if (selected && !seen.has(selected)) selected = null;
    if (!selected && view === 'map' && list.length) selected = list[0].x.id;
    paintSelected();
  }
  function paintSelected() {
    $$('.xp-pin', pinsEl).forEach(b => { const on = b.dataset.pin === selected; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
    $$('.card-exp', grid).forEach(c => c.classList.toggle('is-picked', c.dataset.exp === selected));
    renderMapCard();
  }
  function renderMapCard() {
    const r = selected && list.find(r => r.x.id === selected);
    mapCard.hidden = !(r && view === 'map');
    if (!r || view !== 'map') return;
    const x = r.x, s = r.s;
    mapCard.innerHTML = '<a class="xp-mapcard" href="trai-nghiem-chi-tiet.html?id=' + x.id + '&date=' + s.date + '&time=' + encodeURIComponent(s.time) + '&guests=' + state.khach + '">' +
      '<span class="media"><img src="' + x.img + '" alt="" width="240" height="192"></span>' +
      '<span class="xp-mapcard__body"><span class="xp-mapcard__date">' + esc(CN.fmtDate(s.date) + ' · ' + s.time) + '</span><b>' + esc(x.title) + '</b><small>' + esc(x.province + ' · ' + x.duration) + '</small>' +
      '<span class="xp-mapcard__foot"><span>' + (x.price ? money(x.price) + ' / người' : 'Miễn phí') + '</span><span class="link-arrow">Xem chi tiết<span class="i i-right"></span></span></span></span></a>';
  }
  function hl(id, on) {
    $$('.xp-pin', pinsEl).forEach(b => b.classList.toggle('is-hl', on && b.dataset.pin === id));
    $$('.card-exp', grid).forEach(c => c.classList.toggle('is-hl', on && c.dataset.exp === id));
  }
  function pick(id, fromPin) {
    selected = id; paintSelected();
    if (view === 'map') { centerOn(id); return; }
    if (!fromPin) return;
    const i = list.findIndex(r => r.x.id === id);
    if (i >= shown) { shown = Math.ceil((i + 1) / PAGE) * PAGE; renderList(false); }
    const card = $('.card-exp[data-exp="' + id + '"]', grid);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.classList.remove('is-flash'); void card.offsetWidth; card.classList.add('is-flash');
    }
  }

  /* Phóng to, kéo bản đồ */
  let z = 1, tx = 0, ty = 0, drag = null;
  function clampPan() { const r = map.getBoundingClientRect(); const mx = (z - 1) * r.width / 2, my = (z - 1) * r.height / 2; tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty)); }
  function applyMap() {
    canvas.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + z + ')';
    canvas.style.setProperty('--z', z);
    $('[data-zoom="1"]', map).disabled = z >= 2.5; $('[data-zoom="-1"]', map).disabled = z <= 1;
    map.classList.toggle('is-zoomed', z > 1);
  }
  function centerOn(id) {
    if (z <= 1) return;
    const x = D.findExperience(id); if (!x) return;
    const r = map.getBoundingClientRect(), pos = x.mapPos || [50, 50];
    tx = (0.5 - pos[0] / 100) * r.width * z; ty = (0.5 - pos[1] / 100) * r.height * z;
    clampPan(); applyMap();
  }
  map.addEventListener('click', e => {
    const zb = e.target.closest('[data-zoom]');
    if (zb) { z = Math.max(1, Math.min(2.5, z + Number(zb.dataset.zoom) * 0.5)); if (z === 1) { tx = 0; ty = 0; } clampPan(); applyMap(); if (selected && zb.dataset.zoom === '1') centerOn(selected); return; }
    const pin = e.target.closest('[data-pin]');
    if (pin && !(drag && drag.moved)) pick(pin.dataset.pin, true);
  });
  canvas.addEventListener('pointerdown', e => {
    if (z <= 1 || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, tx, ty, moved: false };
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    tx = drag.tx + dx; ty = drag.ty + dy; clampPan(); applyMap();
  });
  const endDrag = () => { if (!drag) return; canvas.classList.remove('is-dragging'); setTimeout(() => { drag = null; }, 0); };
  canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
  window.addEventListener('resize', () => { clampPan(); applyMap(); });
  pinsEl.addEventListener('mouseover', e => { const b = e.target.closest('[data-pin]'); if (b) hl(b.dataset.pin, true); });
  pinsEl.addEventListener('mouseout', e => { const b = e.target.closest('[data-pin]'); if (b) hl(b.dataset.pin, false); });
  grid.addEventListener('mouseover', e => { const c = e.target.closest('.card-exp'); if (c) hl(c.dataset.exp, true); });
  grid.addEventListener('mouseout', e => { const c = e.target.closest('.card-exp'); if (c && !c.contains(e.relatedTarget)) hl(c.dataset.exp, false); });
  grid.addEventListener('focusin', e => { const c = e.target.closest('.card-exp'); if (c) hl(c.dataset.exp, true); });
  grid.addEventListener('focusout', e => { const c = e.target.closest('.card-exp'); if (c) hl(c.dataset.exp, false); });

  function setView(v) {
    view = v;
    $$('[data-view]', root).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
    results.classList.toggle('is-map', v === 'map');
    if (v === 'map' && !selected && list.length) selected = list[0].x.id;
    z = 1; tx = 0; ty = 0; applyMap();
    paintSelected(); syncUrl();
  }

  /* ---------- Vẽ lại khi đổi lọc ---------- */
  function changed(opts) {
    opts = opts || {};
    list = X.results(state); shown = PAGE;
    chipLabels(); renderActive(); renderList(opts.animate !== false); renderPins(); syncUrl();
    /* Vẽ lại menu sau khi các xử lý bấm chuột khác chạy xong, để menu đang mở không bị đóng */
    setTimeout(() => {
      const pop = opts.pop, sc = pop && $('.xp-pop__scroll', pop), top = sc ? sc.scrollTop : 0;
      renderPops();
      if (pop) {
        const sc2 = $('.xp-pop__scroll', pop); if (sc2) sc2.scrollTop = top;
        const f = (opts.focus && $(opts.focus, pop)) || $('button:not([disabled]), input', pop);
        f && f.focus({ preventScroll: true });
      }
    }, 0);
  }

  root.addEventListener('click', e => {
    const t = e.target;
    const b = t.closest('button'); if (!b) return;
    if (b.dataset.view) { if (b.getAttribute('aria-pressed') !== 'true') setView(b.dataset.view); return; }
    if (b.hasAttribute('data-more')) { showMore(); return; }
    if (b.hasAttribute('data-pop-close')) { CN.popover.close(); return; }
    if (b.dataset.setNgay !== undefined) { state.ngay = b.dataset.setNgay; CN.popover.close(); changed(); return; }
    if (b.dataset.setGia !== undefined) { state.gia = X.PRICE_PRESETS[Number(b.dataset.setGia)].v.slice(); CN.popover.close(); changed(); return; }
    if (b.dataset.setTg !== undefined) { state.tg = b.dataset.setTg; CN.popover.close(); changed(); return; }
    if (b.dataset.setSx !== undefined) { state.sx = b.dataset.setSx; CN.popover.close(); changed(); CN.toast('Đã sắp xếp: ' + $('[data-sort-label]', root).textContent.toLowerCase()); return; }
    if (b.dataset.step) {
      state.khach = Math.max(1, Math.min(12, state.khach + Number(b.dataset.step)));
      const at = state.khach <= 1 || state.khach >= 12;
      changed({ pop: b.closest('[data-pop]'), focus: '[data-step="' + (at ? -b.dataset.step : b.dataset.step) + '"]' });
      return;
    }
    if (b.dataset.clear) { state[b.dataset.clear] = []; changed({ pop: b.closest('[data-pop]') }); return; }
    if (b.dataset.remove) {
      const k = b.dataset.remove, id = b.dataset.id;
      if (k === 'nghe' || k === 'tinh') state[k] = state[k].filter(v => v !== id);
      if (k === 'gia') state.gia = [0, X.PRICE_MAX];
      if (k === 'tg') state.tg = '';
      if (k === 'conCho') state.conCho = true;
      if (k === 'q') state.q = '';
      changed();
      const next = $('[data-remove]', activeEl); if (next) next.focus(); else { countEl.setAttribute('tabindex', '-1'); countEl.focus(); }
      return;
    }
    if (b.hasAttribute('data-clear-all')) {
      state = Object.assign(X.defaults(), { khach: state.khach, sx: state.sx });
      changed(); CN.toast('Đã xóa bộ lọc');
      return;
    }
  });
  root.addEventListener('change', e => {
    const t = e.target;
    const k = t.dataset.toggleTinh ? 'tinh' : t.dataset.toggleNghe ? 'nghe' : null; if (!k) return;
    const id = t.dataset.toggleTinh || t.dataset.toggleNghe;
    state[k] = t.checked ? state[k].concat(id) : state[k].filter(v => v !== id);
    changed({ pop: t.closest('[data-pop]'), focus: '[data-toggle-' + k + '="' + id + '"]' });
  });
  d.addEventListener('cn:overlay-open', () => CN.popover.close());
  /* Menu thả xuống canh trái theo chip (mặc định canh phải) */
  d.addEventListener('cn:popover-open', e => {
    const el = e.detail.el; if (!root.contains(el) || e.detail.trigger.classList.contains('xp-sort')) return;
    const r = e.detail.trigger.getBoundingClientRect(), w = el.offsetWidth;
    el.style.left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12)) + 'px';
  });
  d.addEventListener('cn:search', e => {
    const s = e.detail || {};
    if (s.q !== undefined) state.q = s.q || '';
    state.nghe = s.nghe ? [s.nghe] : []; state.tinh = s.tinh ? [s.tinh] : []; state.ngay = s.ngay || ''; state.khach = Number(s.khach) || 2;
    changed();
  });
  d.addEventListener('cn:auth', () => CN.syncSaves(grid));

  if (view === 'map') setView('map');
  changed({ animate: false });
})();
