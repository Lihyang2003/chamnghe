/* Trang 5 · Câu chuyện: lọc theo loại bài (?loai=), bài nổi bật, xem bài cũ hơn */
(function () {
  'use strict';
  const CN = window.CN; if (!CN) return;
  const { $, $$, data: D } = CN;
  const cards = $('[data-cards]'); if (!cards || !D.stories) return;

  const FIRST = 6;
  const CATS = (D.storyCategories || []).map(c => c.id);
  const featured = D.stories.find(s => s.featured);
  const q = CN.params();
  const state = { cat: CATS.includes(q.get('loai')) ? q.get('loai') : '', expanded: false };
  const featWrap = $('[data-featured-wrap]'), moreBtn = $('[data-more]'), emptyEl = $('[data-empty]'), live = $('[data-live]');

  const showFeatured = () => featured && (!state.cat || featured.category === state.cat);
  const list = () => D.stories.filter(s => (!state.cat || s.category === state.cat) && !(showFeatured() && s === featured));

  function render(animate) {
    $$('[data-cat]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === state.cat)));
    const ft = showFeatured();
    featWrap.classList.toggle('is-collapsed', !ft);
    featWrap.toggleAttribute('inert', !ft);
    const items = list(), shown = state.expanded ? items : items.slice(0, FIRST);
    const draw = () => {
      cards.innerHTML = shown.map(s => D.storyCardHtml(s)).join('');
      cards.classList.remove('is-swapping');
      emptyEl.hidden = items.length > 0; cards.hidden = !items.length;
      moreBtn.hidden = items.length <= shown.length;
      const total = items.length + (ft ? 1 : 0);
      live.textContent = 'Đang xem ' + total + ' bài' + (state.cat ? ' mục ' + D.storyCategories.find(c => c.id === state.cat).name : '');
    };
    const u = new URL(location.href);
    state.cat ? u.searchParams.set('loai', state.cat) : u.searchParams.delete('loai');
    history.replaceState(null, '', u.pathname.split('/').pop() + u.search);
    if (animate) { cards.classList.add('is-swapping'); setTimeout(draw, 170); } else draw();
  }

  $('[data-cats]').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]'); if (!b || b.dataset.cat === state.cat) return;
    state.cat = b.dataset.cat; state.expanded = false;
    b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    render(true);
  });
  $('[data-cat-reset]').addEventListener('click', () => { state.cat = ''; render(true); });
  moreBtn.addEventListener('click', () => {
    const items = list(), before = cards.children.length;
    state.expanded = true;
    cards.insertAdjacentHTML('beforeend', items.slice(before).map(s => D.storyCardHtml(s)).join(''));
    Array.from(cards.children).slice(before).forEach((c, i) => { c.classList.add('is-new'); c.style.setProperty('--n', i); });
    moreBtn.hidden = true;
    const first = cards.children[before]; first && $('a', first).focus({ preventScroll: true });
    if (items.length > before) CN.toast('Đã hiện thêm ' + (items.length - before) + ' bài cũ hơn');
  });

  render(false);
})();
