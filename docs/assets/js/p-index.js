/* Trang chủ: tab ngày ở "Còn chỗ cuối tuần này", lưới 6 nghề, bản đồ tỉnh tương tác hai chiều */
(function () {
  'use strict';
  const CN = window.CN; if (!CN) return;
  const { $, $$, data: D } = CN;

  function weekendCards(tab) {
    const out = [];
    const isNext = tab === 'next', isGroup = tab === 'group';
    D.experiences.forEach(x => {
      const s = (x.sessions || []).find(s => isNext ? (s.date === '2026-12-12' || s.date === '2026-12-13') : isGroup ? (s.seats >= 6 && x.groupMax >= 8) : s.date === tab);
      if (s && s.seats > 0) out.push({ x, s });
    });
    return out.slice(0, 4);
  }
  function renderWeekend(tab, animate) {
    const list = $('[data-weekend-list]'); if (!list) return;
    const draw = () => {
      const items = weekendCards(tab);
      list.innerHTML = items.length ? items.map(({ x, s }) => CN.render.expCard(x, { session: s })).join('') : '<p class="home-weekend__empty">Ngày này đã kín chỗ. Thử ngày khác nhé.</p>';
      CN.syncSaves(list);
      list.classList.remove('is-swapping');
    };
    if (animate) { list.classList.add('is-swapping'); setTimeout(draw, 170); } else draw();
  }

  function initWeekend() {
    const tabs = $('[data-weekend-tabs]'); if (!tabs) return;
    renderWeekend('2026-12-05');
    tabs.addEventListener('click', e => {
      const b = e.target.closest('[data-tab]'); if (!b || b.getAttribute('aria-pressed') === 'true') return;
      $$('[data-tab]', tabs).forEach(t => t.setAttribute('aria-pressed', String(t === b)));
      renderWeekend(b.dataset.tab, true);
    });
  }

  function initCrafts() {
    const g = $('[data-craft-grid]'); if (!g) return;
    g.innerHTML = D.crafts.slice(0, 6).map(c => CN.render.craftCard(c)).join('');
    CN.syncSaves(g);
  }

  function initProvinces() {
    const list = $('[data-prov-list]'), map = $('[data-prov-map]'); if (!list || !map) return;
    list.innerHTML = D.provinces.map((p, i) => '<li><a class="prov-row' + (i === 0 ? ' is-active' : '') + '" href="lang-nghe.html?tinh=' + p.id + '" data-prov="' + p.id + '"><span class="prov-row__name"><b>' + p.name + '</b><span>' + p.crafts + '</span></span><span class="prov-row__count">' + p.count + ' · ' + p.time + '</span><span class="i i-right"></span></a></li>').join('');
    const setActive = id => {
      $$('[data-prov]', list).forEach(r => r.classList.toggle('is-active', r.dataset.prov === id));
      $$('[data-pin]', map).forEach(p => p.classList.toggle('is-active', p.dataset.pin === id));
    };
    const bind = (el, id) => { el.addEventListener('mouseenter', () => setActive(id)); el.addEventListener('focus', () => setActive(id)); };
    $$('[data-prov]', list).forEach(r => bind(r, r.dataset.prov));
    $$('[data-pin]', map).forEach(p => bind(p, p.dataset.pin));
  }

  const ce = $('[data-count-exp]'); if (ce) ce.textContent = 'Xem tất cả ' + D.experiences.length + ' trải nghiệm';
  const cc = $('[data-count-craft]'); if (cc) cc.textContent = 'Xem ' + D.crafts.length + ' nghề';
  initWeekend(); initCrafts(); initProvinces();
})();
