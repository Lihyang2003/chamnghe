/* Trang 3 · Làng nghề: lọc theo tỉnh (?tinh=), theo tháng đẹp (?thang=), xem thêm, trạng thái trống */
(function () {
  'use strict';
  const CN = window.CN; if (!CN) return;
  const { $, $$, data: D, escapeHtml: esc } = CN;
  const cards = $('[data-cards]'); if (!cards || !D.places) return;

  const FIRST = 6;
  const NOW_MONTH = 12; // hôm nay 1/12/2026
  const PROV = (D.provinces || []).map(p => p.id);
  const q = CN.params();
  const state = {
    prov: PROV.includes(q.get('tinh')) ? q.get('tinh') : '',
    month: (+q.get('thang') >= 1 && +q.get('thang') <= 12) ? +q.get('thang') : 0,
    expanded: false,
  };

  const matchMonth = p => !state.month || p.months.includes(state.month);
  const list = () => D.places.filter(p => (!state.prov || p.province === state.prov) && matchMonth(p));

  function cardHtml(p, i, isNew) {
    const tags = p.crafts.map(c => '<span class="tag">' + esc(c) + '</span>').join('') + (p.tryable ? '<span class="tag tag--try">Làm thử</span>' : '');
    return '<article class="card-village' + (isNew ? ' is-new' : '') + '" style="--n:' + (isNew ? i : 0) + '" id="' + p.id + '">' +
      '<div class="card-village__media"><img src="' + p.img + '" alt="' + esc(p.alt) + '" width="842" height="560"' + (i < 3 && !isNew ? ' fetchpriority="high"' : ' loading="lazy"') + '></div>' +
      '<h2 class="card-village__name"><a class="card-village__link" href="' + D.placeHref(p) + '">' + esc(p.name) + '</a></h2>' +
      '<p class="card-village__sub">' + esc(p.provinceName) + ' · cách TP.HCM khoảng ' + esc(p.travel) + '</p>' +
      '<div class="tags">' + tags + '</div>' +
      '<p class="card-village__best">Đẹp nhất: ' + esc(p.best) + '</p>' +
      '</article>';
  }

  const countEl = $('[data-result-count]'), emptyEl = $('[data-empty]'), moreBtn = $('[data-more]');
  const resetLink = $('.ln-reset');

  function syncUrl() {
    const u = new URL(location.href);
    state.prov ? u.searchParams.set('tinh', state.prov) : u.searchParams.delete('tinh');
    state.month ? u.searchParams.set('thang', state.month) : u.searchParams.delete('thang');
    history.replaceState(null, '', u.pathname.split('/').pop() + u.search + u.hash);
    const map = $('[data-map-link]'); if (map) map.href = 'ban-do.html' + (state.prov ? '?tinh=' + state.prov : '');
  }

  function syncControls() {
    $$('[data-prov]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.prov === state.prov)));
    // số làng theo từng tỉnh (tính cả bộ lọc tháng)
    $$('[data-prov]').forEach(b => {
      const c = $('[data-count]', b); if (!c) return;
      c.textContent = D.places.filter(p => p.province === b.dataset.prov && matchMonth(p)).length;
    });
    const mb = $('[data-month-btn]');
    mb.setAttribute('aria-pressed', String(!!state.month));
    $('[data-month-label]', mb).textContent = 'Đẹp vào tháng ' + (state.month || NOW_MONTH);
    $$('[data-month-menu] button').forEach(b => b.setAttribute('aria-checked', String(+b.dataset.month === state.month)));
    const clr = $('.ln-month-menu__clear'); if (clr) clr.hidden = !state.month;
    if (resetLink) resetLink.hidden = !(state.prov || state.month);
  }

  function render(animate) {
    const items = list();
    const shown = state.expanded ? items : items.slice(0, FIRST);
    const draw = () => {
      cards.innerHTML = shown.map((p, i) => cardHtml(p, i, false)).join('');
      cards.classList.remove('is-swapping');
      emptyEl.hidden = items.length > 0;
      cards.hidden = items.length === 0;
      const rest = items.length - shown.length;
      moreBtn.hidden = rest <= 0;
      $('[data-more-n]', moreBtn).textContent = rest;
      const where = state.prov ? ' ở ' + D.places.find(p => p.province === state.prov).provinceName : '';
      countEl.textContent = items.length ? 'Đang xem ' + items.length + ' làng' + where + (state.month ? ', đẹp vào tháng ' + state.month : '') : 'Không có làng nào khớp';
    };
    syncControls(); syncUrl();
    if (animate) { cards.classList.add('is-swapping'); setTimeout(draw, 170); } else draw();
  }

  // Lọc tỉnh
  $('[data-prov-chips]').addEventListener('click', e => {
    const b = e.target.closest('[data-prov]'); if (!b || b.dataset.prov === state.prov) return;
    state.prov = b.dataset.prov; state.expanded = false;
    b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    render(true);
  });

  // Lọc tháng (menu thả xuống)
  const menu = $('[data-month-menu]');
  menu.innerHTML = Array.from({ length: 12 }, (_, i) => '<button type="button" role="menuitemradio" aria-checked="false" data-month="' + (i + 1) + '"' + (i + 1 === NOW_MONTH ? ' class="is-now" title="Tháng này"' : '') + '>Tháng ' + (i + 1) + '</button>').join('');
  $('[data-popover-panel="ln-month"]').addEventListener('click', e => {
    const b = e.target.closest('[data-month]'); if (!b) return;
    state.month = +b.dataset.month || 0; state.expanded = false;
    CN.popover.close();
    render(true);
  });
  $('[data-popover-panel="ln-month"]').addEventListener('keydown', e => {
    const items = $$('[data-month]', e.currentTarget).filter(b => !b.hidden);
    const i = items.indexOf(document.activeElement); if (i < 0) return;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key];
    if (step) { e.preventDefault(); const n = items[Math.min(items.length - 1, Math.max(0, i + step))]; n && n.focus(); }
  });

  // Xoá lọc
  $$('[data-reset]').forEach(b => b.addEventListener('click', () => { state.prov = ''; state.month = 0; state.expanded = false; render(true); }));

  // Xem thêm
  moreBtn.addEventListener('click', () => {
    const items = list();
    const before = cards.children.length;
    state.expanded = true;
    cards.insertAdjacentHTML('beforeend', items.slice(before).map((p, i) => cardHtml(p, i, true)).join(''));
    moreBtn.hidden = true;
    const first = cards.children[before]; first && $('a', first).focus({ preventScroll: true });
    first && first.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  render(false);
})();
