/* Trang 2 · Nghề thủ công: lọc theo nhóm, tỉnh, "chỉ nghề có nơi làm thử" ngay tại chỗ; giữ bộ lọc trên URL (?nhom=&tinh=&lam-thu=1). */
(function () {
  'use strict';
  const CN = window.CN; if (!CN) return;
  const { $, $$, data: D } = CN;
  const root = $('[data-groups]'); if (!root) return;

  const bar = $('[data-filterbar]');
  const chips = $('[data-group-chips]');
  const tinhBtn = $('[data-tinh-btn]');
  const tinhMenu = $('[data-tinh-menu]');
  const onlyTry = $('[data-only-try]');
  const result = $('[data-result]');
  const empty = $('[data-empty]');

  const P = CN.params();
  const state = {
    nhom: D.findCraftGroup(P.get('nhom')) ? P.get('nhom') : '',
    tinh: D.provinces.some(p => p.id === P.get('tinh')) ? P.get('tinh') : '',
    lamThu: P.get('lam-thu') === '1',
  };
  const provName = id => { const p = D.provinces.find(p => p.id === id); return p ? p.name : ''; };
  const match = (c, f) => (!f.nhom || c.group === f.nhom) && (!f.tinh || c.province === provName(f.tinh)) && (!f.lamThu || c.canTry);
  const list = f => D.crafts.filter(c => match(c, f));
  const withState = patch => Object.assign({}, state, patch);
  const cards = items => items.map((c, i) => D.renderCraft(c).replace('<article ', '<article style="--n:' + i + '" ')).join('');

  /* Câu giới thiệu đếm theo dữ liệu thật */
  const intro = $('[data-intro]');
  if (intro) intro.textContent = D.crafts.length + ' nghề ở ' + D.provinces.length + ' tỉnh, chia làm ' + D.craftGroups.length + ' nhóm. Nghề nào đang có nơi nhận khách thì có nhãn “Có nơi làm thử”.';

  function renderChips() {
    $$('[data-group]', chips).forEach(b => {
      const g = b.dataset.group;
      const on = g === state.nhom;
      b.setAttribute('aria-pressed', String(on));
      if (!g) return;
      const n = list(withState({ nhom: g })).length;
      b.textContent = D.findCraftGroup(g).name + ' · ' + n;
      b.classList.toggle('is-zero', n === 0);
    });
  }

  function renderTinh() {
    const opts = [{ id: '', name: 'Cả 4 tỉnh' }].concat(D.provinces);
    tinhMenu.innerHTML = opts.map(p => {
      const n = list(withState({ tinh: p.id })).length;
      const sel = p.id === state.tinh;
      return '<button class="menu-item" type="button" role="option" data-tinh="' + p.id + '" aria-selected="' + sel + '"' + (sel ? ' aria-current="true"' : '') + '>' +
        '<span>' + CN.escapeHtml(p.name) + '</span><small>' + n + ' nghề</small><span class="i i-check"></span></button>';
    }).join('');
    tinhBtn.classList.toggle('is-set', !!state.tinh);
    $('[data-tinh-label]', tinhBtn).textContent = state.tinh ? provName(state.tinh) : 'Tỉnh';
    tinhBtn.setAttribute('aria-label', state.tinh ? 'Tỉnh: ' + provName(state.tinh) + '. Đổi tỉnh' : 'Lọc theo tỉnh');
  }

  function renderGroups() {
    const groups = D.craftGroups.filter(g => !state.nhom || g.id === state.nhom);
    const single = !!state.nhom;
    let total = 0, html = '';
    groups.forEach(g => {
      const items = list(withState({ nhom: g.id }));
      total += items.length;
      if (!items.length) return;
      const shown = single ? items : items.slice(0, 3);
      const href = 'nhom-nghe.html?nhom=' + g.id + (state.tinh ? '&tinh=' + state.tinh : '');
      html += '<section class="ct-group" aria-labelledby="g-' + g.id + '"><div class="wrap">' +
        '<div class="section-head"><div><h2 class="t-h2" id="g-' + g.id + '">' + g.name + '</h2><p class="c-muted">' + g.desc + '</p></div>' +
        '<a class="link-arrow" href="' + href + '">Xem cả nhóm (' + items.length + ')<span class="i i-right"></span></a></div>' +
        '<div class="grid grid--3 ct-group__grid' + (single ? '' : ' rail-phone') + '">' + cards(shown) + '</div>' +
        '</div></section>';
    });
    root.innerHTML = html;
    CN.syncSaves(root);
    empty.hidden = total > 0;
    const active = !!(state.nhom || state.tinh || state.lamThu);
    result.hidden = !active || total === 0;
    $('[data-result-count]', result).textContent = total + ' nghề';
    const bits = [];
    if (state.nhom) bits.push('trong nhóm ' + D.findCraftGroup(state.nhom).name);
    if (state.tinh) bits.push('ở ' + provName(state.tinh));
    if (state.lamThu) bits.push('có nơi làm thử');
    $('[data-result-text]', result).textContent = bits.join(', ');
  }

  function syncUrl() {
    const q = new URLSearchParams();
    if (state.nhom) q.set('nhom', state.nhom);
    if (state.tinh) q.set('tinh', state.tinh);
    if (state.lamThu) q.set('lam-thu', '1');
    const s = q.toString();
    history.replaceState(null, '', location.pathname + (s ? '?' + s : ''));
  }

  let swapT = 0;
  function update(animate) {
    renderChips(); renderTinh(); syncUrl();
    if (!animate) { renderGroups(); return; }
    clearTimeout(swapT);
    root.classList.add('is-swapping');
    swapT = setTimeout(() => {
      renderGroups();
      root.classList.add('is-anim');
      root.classList.remove('is-swapping');
      setTimeout(() => root.classList.remove('is-anim'), 900);
      // Đang cuộn sâu thì đưa người xem lên đầu kết quả
      const top = bar.getBoundingClientRect().bottom;
      const target = (result.hidden ? root : result).getBoundingClientRect().top;
      if (target < top) window.scrollTo({ top: window.scrollY + target - top - 8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }, 170);
  }

  chips.addEventListener('click', e => {
    const b = e.target.closest('[data-group]'); if (!b) return;
    const g = b.dataset.group;
    if (g === state.nhom) { if (!g) return; state.nhom = ''; } else state.nhom = g;
    update(true);
    b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  });
  tinhMenu.addEventListener('click', e => {
    const b = e.target.closest('[data-tinh]'); if (!b) return;
    CN.popover.close();
    if (b.dataset.tinh === state.tinh) return;
    state.tinh = b.dataset.tinh;
    update(true);
  });
  tinhMenu.addEventListener('keydown', e => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = $$('.menu-item', tinhMenu); const i = items.indexOf(document.activeElement);
    const n = items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]; n && n.focus();
  });
  onlyTry.checked = state.lamThu;
  onlyTry.addEventListener('change', () => {
    state.lamThu = onlyTry.checked;
    update(true);
    CN.toast(state.lamThu ? 'Chỉ hiện nghề đang có nơi nhận khách làm thử' : 'Hiện tất cả nghề, kể cả nơi chỉ tham quan');
  });
  $$('[data-reset]').forEach(b => b.addEventListener('click', () => {
    state.nhom = ''; state.tinh = ''; state.lamThu = false; onlyTry.checked = false;
    update(true);
  }));

  /* Đổ bóng khi thanh lọc đang dính */
  const stuck = () => bar.classList.toggle('is-stuck', bar.getBoundingClientRect().top <= parseFloat(getComputedStyle(bar).top) + 0.5 && window.scrollY > 40);
  window.addEventListener('scroll', stuck, { passive: true });

  update(false); stuck();
})();
