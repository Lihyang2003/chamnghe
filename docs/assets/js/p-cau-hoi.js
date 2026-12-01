/* 7.3 Câu hỏi thường gặp: accordion mở/đóng mượt, thanh bên chọn nhóm (#dat-cho, #thanh-toan...),
   ô tìm lọc câu hỏi tại chỗ (không phân biệt dấu) và tô sáng chữ khớp. */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN) return;
  const { $, $$ } = CN;
  const root = $('[data-faq]'); if (!root) return;
  const fold = CN.fold || (s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase());
  const markText = CN.markText || (s => CN.escapeHtml(s));
  const panels = root._panels;
  const items = $$('.acc__item', root);
  const groups = $$('.faq-group', root);
  const input = $('[data-faq-search]');
  const clearBtn = $('[data-faq-clear]');
  const status = $('[data-faq-status]', root);
  const empty = $('[data-faq-empty]', root);
  const nav = $('[data-panels-nav]', root);

  /* ---------- Accordion ---------- */
  function setOpen(item, open) {
    const btn = $('.acc__btn', item);
    item.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  root.addEventListener('click', e => {
    const btn = e.target.closest('.acc__btn'); if (!btn) return;
    const item = btn.closest('.acc__item');
    setOpen(item, !item.classList.contains('is-open'));
  });
  // ↑/↓ chuyển giữa các câu hỏi đang hiện
  root.addEventListener('keydown', e => {
    const btn = e.target.closest('.acc__btn'); if (!btn) return;
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const list = $$('.acc__btn', root).filter(b => b.offsetParent !== null);
    const i = list.indexOf(btn);
    const next = e.key === 'Home' ? list[0] : e.key === 'End' ? list[list.length - 1] : list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length];
    if (next) { e.preventDefault(); next.focus(); }
  });

  /* ---------- Mở thẳng một câu hỏi qua #id ---------- */
  function openFromHash() {
    const id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
    const item = d.getElementById(id);
    if (!item || !item.classList.contains('acc__item')) return;
    const g = item.closest('.faq-group');
    if (panels && g) panels.show(g.id, { instant: true });
    setOpen(item, true);
    requestAnimationFrame(() => item.scrollIntoView({ block: 'center' }));
  }
  openFromHash();
  window.addEventListener('hashchange', openFromHash);

  /* ---------- Tìm câu hỏi ---------- */
  items.forEach(it => {
    it._q = $('.acc__q', it); it._a = $('.acc__inner', it);
    it._qHtml = it._q.innerHTML; it._aHtml = it._a.innerHTML;
    it._hay = fold(it._q.textContent + ' ' + it._a.textContent);
    it._qFold = fold(it._q.textContent);
  });
  // Tô sáng trong các đoạn chữ (giữ nguyên link trong câu trả lời)
  function highlight(el, tokens) {
    const walker = d.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = []; let n; while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(t => {
      const html = markText(t.data, tokens);
      if (html.indexOf('<mark>') < 0) return;
      const tpl = d.createElement('template'); tpl.innerHTML = html;
      t.parentNode.replaceChild(tpl.content, t);
    });
  }
  function restore() { items.forEach(it => { it._q.innerHTML = it._qHtml; it._a.innerHTML = it._aHtml; it.hidden = false; }); }

  let searching = false, openBefore = null, timer;
  function run() {
    const raw = input.value.trim();
    clearBtn.hidden = !raw;
    const tokens = fold(raw).split(/\s+/).filter(Boolean);
    restore();
    if (!tokens.length) {
      if (searching) {
        searching = false;
        root.classList.remove('is-searching');
        items.forEach(it => setOpen(it, openBefore ? openBefore.has(it) : it.classList.contains('is-open')));
        groups.forEach(g => { g.hidden = false; });
        empty.hidden = true; status.textContent = '';
        if (panels) { panels.dim(false); panels.show(panels.current, { instant: true }); }
      }
      return;
    }
    if (!searching) {
      searching = true;
      openBefore = new Set(items.filter(it => it.classList.contains('is-open')));
      root.classList.add('is-searching');
      if (panels) panels.dim(true);
    }
    const hits = [];
    items.forEach(it => {
      const ok = tokens.every(t => it._hay.indexOf(t) >= 0);
      it.hidden = !ok;
      if (ok) { hits.push(it); highlight(it._q, tokens); highlight(it._a, tokens); }
    });
    // Ít kết quả thì mở luôn câu trả lời; câu chỉ khớp ở phần trả lời cũng được mở
    hits.forEach(it => setOpen(it, hits.length <= 3 || !tokens.every(t => it._qFold.indexOf(t) >= 0)));
    groups.forEach(g => { g.hidden = !g.querySelector('.acc__item:not([hidden])'); g.classList.remove('panel-in'); });
    empty.hidden = hits.length > 0;
    $('[data-faq-term]', empty).textContent = raw;
    status.textContent = hits.length ? hits.length + ' câu hỏi khớp với “' + raw + '”' : 'Không có câu hỏi nào khớp với “' + raw + '”';
  }
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 120); });
  input.addEventListener('keydown', e => {
    if (e.key === 'Escape' && input.value) { e.preventDefault(); e.stopPropagation(); input.value = ''; run(); }
    if (e.key === 'Enter') { e.preventDefault(); clearTimeout(timer); run(); const first = $$('.acc__btn', root).find(b => b.offsetParent !== null); if (first && input.value.trim()) first.focus(); }
  });
  const reset = () => { input.value = ''; run(); input.focus(); };
  clearBtn.addEventListener('click', reset);
  $('[data-faq-reset]', root).addEventListener('click', reset);
  // Bấm một nhóm ở thanh bên khi đang tìm: thoát tìm kiếm rồi mở nhóm đó
  nav.addEventListener('click', e => {
    if (!searching || !e.target.closest('a')) return;
    input.value = ''; clearTimeout(timer);
    searching = false; root.classList.remove('is-searching'); restore();
    items.forEach(it => setOpen(it, openBefore ? openBefore.has(it) : false));
    groups.forEach(g => { g.hidden = false; });
    empty.hidden = true; status.textContent = ''; clearBtn.hidden = true;
  }, true);

  const q = CN.params().get('q');
  if (q) { input.value = q; run(); }
})();
