/* Trang 2.1 · Nhóm nghề: ?nhom=<id nhóm>&tinh=<id tỉnh>&sap=<cách sắp xếp>.
   Lọc theo tỉnh, sắp xếp, "Xem thêm" từng 6 thẻ, đổi nhóm tại chỗ ở mục "Các nhóm khác" (có lịch sử trình duyệt). */
(function () {
  'use strict';
  const CN = window.CN; if (!CN) return;
  const { $, $$, data: D } = CN;
  const grid = $('[data-grid]'); if (!grid) return;

  const PAGE = 6;
  const SORTS = [
    { id: 'lam-thu', name: 'Có nơi làm thử trước' },
    { id: 'danh-gia', name: 'Đánh giá cao trước' },
    { id: 'gia', name: 'Giá thấp trước' },
    { id: 'thoi-gian', name: 'Thời gian ngắn trước' },
  ];
  const title = $('[data-title]');
  const tinhChips = $('[data-tinh-chips]');
  const sortBtn = $('[data-sort-btn]');
  const sortMenu = $('[data-sort-menu]');
  const more = $('[data-more]');
  const empty = $('[data-empty]');
  const others = $('[data-others]');
  const live = $('[data-live]');
  const bar = $('[data-filterbar]');

  const provName = id => { const p = D.provinces.find(p => p.id === id); return p ? p.name : ''; };
  const ratingOf = c => parseFloat(String(c.rating || '0').replace(',', '.')) || 0;
  const minutesOf = c => { const s = String(c.duration).replace(',', '.'); const n = parseFloat(s) || 0; return /phút/.test(s) ? n : n * 60; };
  const cmp = {
    'lam-thu': (a, b) => (b.canTry ? 1 : 0) - (a.canTry ? 1 : 0),
    'danh-gia': (a, b) => ratingOf(b) - ratingOf(a),
    'gia': (a, b) => a.priceFrom - b.priceFrom,
    'thoi-gian': (a, b) => minutesOf(a) - minutesOf(b),
  };

  const state = { nhom: 'thu-cong', tinh: '', sap: 'lam-thu', shown: PAGE };
  function readUrl() {
    const P = CN.params();
    state.nhom = D.findCraftGroup(P.get('nhom')) ? P.get('nhom') : 'thu-cong';
    state.tinh = D.provinces.some(p => p.id === P.get('tinh')) ? P.get('tinh') : '';
    state.sap = cmp[P.get('sap')] ? P.get('sap') : 'lam-thu';
    state.shown = PAGE;
  }
  function urlFor(s) {
    const q = new URLSearchParams();
    q.set('nhom', s.nhom);
    if (s.tinh) q.set('tinh', s.tinh);
    if (s.sap !== 'lam-thu') q.set('sap', s.sap);
    return location.pathname + '?' + q.toString();
  }

  const inGroup = () => D.crafts.filter(c => c.group === state.nhom);
  function items() {
    const list = inGroup().filter(c => !state.tinh || c.province === provName(state.tinh));
    // sắp xếp ổn định: giữ thứ tự dữ liệu khi bằng nhau
    return list.map((c, i) => [c, i]).sort((x, y) => cmp[state.sap](x[0], y[0]) || x[1] - y[1]).map(x => x[0]);
  }

  function renderTitle() {
    const g = D.findCraftGroup(state.nhom);
    const all = inGroup(); const n = all.length; const m = all.filter(c => c.canTry).length;
    $('[data-group-crumb]').textContent = g.name;
    $('[data-group-name]').textContent = g.name;
    const tryText = m ? m + ' ' + g.unit + ' đang có nơi nhận khách làm thử.' : 'Chưa có nơi nhận khách làm thử.';
    $('[data-group-intro]').textContent = (g.lead ? n + ' ' + g.lead : g.desc) + ' ' + tryText;
    document.title = g.name + ' · Nghề thủ công miền Tây · Chạm Nghề';
  }

  function renderChips() {
    const all = inGroup();
    $$('[data-tinh]', tinhChips).forEach(b => {
      const id = b.dataset.tinh;
      b.setAttribute('aria-pressed', String(id === state.tinh));
      if (!id) return;
      const n = all.filter(c => c.province === provName(id)).length;
      b.textContent = provName(id) + ' · ' + n;
      b.disabled = n === 0 && id !== state.tinh;
    });
  }

  function renderSort() {
    sortMenu.innerHTML = SORTS.map(s => '<button class="menu-item" type="button" role="option" data-sap="' + s.id + '" aria-selected="' + (s.id === state.sap) + '"' + (s.id === state.sap ? ' aria-current="true"' : '') + '><span>' + s.name + '</span><span class="i i-check"></span></button>').join('');
    $('[data-sort-label]', sortBtn).textContent = SORTS.find(s => s.id === state.sap).name;
  }

  function renderGrid(opts) {
    opts = opts || {};
    const list = items();
    const from = opts.append ? grid.children.length : 0;
    const slice = list.slice(from, state.shown);
    const html = slice.map((c, i) => D.renderCraft(c).replace('<article ', '<article style="--n:' + i + '" ')).join('');
    if (opts.append) grid.insertAdjacentHTML('beforeend', html); else grid.innerHTML = html;
    CN.syncSaves(grid);
    empty.hidden = list.length > 0;
    const left = list.length - Math.min(state.shown, list.length);
    more.hidden = left <= 0;
    more.innerHTML = 'Xem thêm ' + Math.min(left, PAGE) + ' nghề<span class="i i-down"></span>';
    live.textContent = list.length + ' nghề trong nhóm ' + D.findCraftGroup(state.nhom).name + (state.tinh ? ' ở ' + provName(state.tinh) : '');
    if (opts.anim) { grid.classList.add('is-anim'); setTimeout(() => grid.classList.remove('is-anim'), 900); }
    return from;
  }

  function renderOthers() {
    others.innerHTML = D.craftGroups.filter(g => g.id !== state.nhom).map(g => {
      const n = D.crafts.filter(c => c.group === g.id).length;
      return '<a class="cat-card" href="nhom-nghe.html?nhom=' + g.id + '" data-nhom="' + g.id + '">' +
        '<img src="' + g.cover + '" alt="" loading="lazy" width="842" height="600">' +
        '<span class="cat-card__text"><span class="cat-card__name">' + g.name + '<span class="i i-right"></span></span>' +
        '<span class="cat-card__sub">' + g.examples + ' · ' + n + ' ' + g.unit + '</span></span></a>';
    }).join('');
  }

  function renderAll() { renderTitle(); renderChips(); renderSort(); renderGrid(); renderOthers(); }

  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function swap(el, fn) {
    el.classList.add('is-swapping');
    setTimeout(() => { fn(); el.classList.remove('is-swapping'); }, 170);
  }
  function refreshList() {
    history.replaceState(null, '', urlFor(state));
    renderChips(); renderSort();
    swap(grid, () => {
      renderGrid({ anim: true });
      const top = bar.getBoundingClientRect().bottom;
      const t = grid.getBoundingClientRect().top - 40;
      if (t < top && getComputedStyle(bar).position === 'sticky') window.scrollTo({ top: window.scrollY + t - top, behavior: reduce() ? 'auto' : 'smooth' });
    });
  }

  tinhChips.addEventListener('click', e => {
    const b = e.target.closest('[data-tinh]'); if (!b || b.disabled) return;
    if (b.dataset.tinh === state.tinh) return;
    state.tinh = b.dataset.tinh; state.shown = PAGE;
    refreshList();
    b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  });
  sortMenu.addEventListener('click', e => {
    const b = e.target.closest('[data-sap]'); if (!b) return;
    CN.popover.close();
    if (b.dataset.sap === state.sap) return;
    state.sap = b.dataset.sap;
    refreshList();
  });
  sortMenu.addEventListener('keydown', e => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const list = $$('.menu-item', sortMenu); const i = list.indexOf(document.activeElement);
    const n = list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]; n && n.focus();
  });
  more.addEventListener('click', () => {
    more.classList.add('is-loading');
    setTimeout(() => {
      more.classList.remove('is-loading');
      state.shown += PAGE;
      grid.classList.add('is-anim');
      const from = renderGrid({ append: true });
      setTimeout(() => grid.classList.remove('is-anim'), 900);
      const first = grid.children[from] && $('.card-craft__link', grid.children[from]);
      first && first.focus({ preventScroll: true });
    }, 320);
  });
  $$('[data-reset]').forEach(b => b.addEventListener('click', () => { state.tinh = ''; state.shown = PAGE; refreshList(); }));

  /* Đổi nhóm tại chỗ */
  function switchGroup(id, push) {
    if (push) history.pushState(null, '', urlFor({ nhom: id, tinh: '', sap: state.sap }));
    readUrl();
    window.scrollTo({ top: 0, behavior: reduce() ? 'auto' : 'smooth' });
    title.classList.add('is-swapping'); grid.classList.add('is-swapping'); others.classList.add('is-swapping');
    setTimeout(() => {
      renderTitle(); renderChips(); renderSort(); renderGrid({ anim: true }); renderOthers();
      title.classList.remove('is-swapping'); grid.classList.remove('is-swapping'); others.classList.remove('is-swapping');
    }, 200);
  }
  others.addEventListener('click', e => {
    const a = e.target.closest('[data-nhom]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
    e.preventDefault();
    switchGroup(a.dataset.nhom, true);
    setTimeout(() => { const h = $('[data-group-name]'); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }, 260);
  });
  window.addEventListener('popstate', () => switchGroup(null, false));

  const stuck = () => bar.classList.toggle('is-stuck', getComputedStyle(bar).position === 'sticky' && bar.getBoundingClientRect().top <= parseFloat(getComputedStyle(bar).top) + 0.5 && window.scrollY > 40);
  window.addEventListener('scroll', stuck, { passive: true });

  readUrl(); renderAll(); stuck();
})();
