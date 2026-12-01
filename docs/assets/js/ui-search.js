/* Lớp phủ · Tìm kiếm có gợi ý (Figma 377:5230).
   - Gợi ý theo từng nhóm: trải nghiệm (có ảnh), nghề và làng nghề, câu chuyện; chữ khớp được tô màu
   - Không phân biệt dấu: "gom" khớp "Gốm", "sa dec" khớp "Sa Đéc"
   - ↑/↓ chọn gợi ý, Enter mở; Enter khi chưa chọn gợi ý: sang trai-nghiem.html?q=<chữ đã gõ>
   - "Tìm gần đây" lưu ở CN.store('recentSearches'), có nút xoá; phím "/" mở ô tìm ở bất kỳ trang nào
   Xuất thêm CN.fold(text) và CN.markText(text, tokens) cho trang khác dùng (ví dụ trang Câu hỏi). */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN) return;
  const { $, $$, escapeHtml: esc, store, money } = CN;

  /* ---------- Bỏ dấu và tô sáng ---------- */
  const MARKS = /[̀-ͯ]/g;
  const foldChar = c => c.normalize('NFD').replace(MARKS, '').replace(/[đĐ]/g, 'd').toLowerCase();
  const fold = s => String(s == null ? '' : s).normalize('NFD').replace(MARKS, '').replace(/[đĐ]/g, 'd').toLowerCase();
  const tokensOf = s => fold(s).split(/[\s,.;:/()“”"']+/).filter(Boolean);
  function markText(text, tokens) {
    text = String(text == null ? '' : text).normalize('NFC');
    if (!tokens || !tokens.length) return esc(text);
    let norm = ''; const map = [];
    for (let i = 0; i < text.length; i++) { const f = foldChar(text[i]); for (let k = 0; k < f.length; k++) { norm += f[k]; map.push(i); } }
    const ranges = [];
    tokens.forEach(t => { if (!t) return; let from = 0, at; while ((at = norm.indexOf(t, from)) !== -1) { ranges.push([map[at], map[at + t.length - 1] + 1]); from = at + t.length; } });
    if (!ranges.length) return esc(text);
    ranges.sort((a, b) => a[0] - b[0]);
    const merged = [];
    ranges.forEach(r => { const last = merged[merged.length - 1]; if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else merged.push(r.slice()); });
    let out = '', pos = 0;
    merged.forEach(([a, b]) => { out += esc(text.slice(pos, a)) + '<mark>' + esc(text.slice(a, b)) + '</mark>'; pos = b; });
    return out + esc(text.slice(pos));
  }
  CN.fold = fold; CN.markText = markText; CN.searchTokens = tokensOf;

  /* ---------- Phím "/" mở ô tìm ---------- */
  d.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const t = e.target;
    if (t && t.closest && t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
    if ($('.ov.is-open') || !CN.overlay.get('search')) return;
    e.preventDefault();
    CN.overlay.open('search', { trigger: $('[data-open="search"]') || d.activeElement });
  });

  const ov = CN.overlay.get('search'); if (!ov) return;
  const form = $('[data-srch-form]', ov);
  const input = $('[data-srch-input]', ov);
  const list = $('[data-srch-list]', ov);
  const foot = $('[data-srch-foot]', ov);
  const live = $('[data-srch-status]', ov);
  const clearBtn = $('[data-srch-clear]', ov);
  const RECENT = 'recentSearches';

  /* ---------- Chỉ mục tìm kiếm (dựng một lần, khi mở lần đầu) ---------- */
  let INDEX = null;
  const lowerFirst = s => s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
  function nextSession(x) { return (x.sessions || []).find(s => s.seats > 0) || null; }
  function buildIndex() {
    const D = CN.data || {};
    const crafts = D.crafts || [];
    const provs = D.provinces || [];
    const craftOf = id => crafts.find(c => c.id === id);
    const provId = name => { const p = provs.find(p => fold(p.name) === fold(name)); return p ? p.id : ''; };
    const items = [];
    (D.experiences || []).forEach((x, i) => {
      const s = nextSession(x), c = craftOf(x.craft);
      items.push({
        kind: 'exp', order: i, title: x.title, img: x.thumb || x.img,
        meta: (x.price ? money(x.price) : 'Miễn phí') + ' · ' + (s ? 'Còn ' + s.seats + ' chỗ ' + lowerFirst(CN.fmtDate(s.date, 'day')) : (x.place || x.province || '')),
        href: 'trai-nghiem-chi-tiet.html?id=' + encodeURIComponent(x.id),
        hay: fold([x.title, x.place, x.province, x.host, c && c.name, c && c.short].join(' ')),
      });
    });
    crafts.forEach((c, i) => items.push({
      kind: 'place', order: i, title: c.name, meta: 'Nghề · ' + c.province,
      href: c.href || 'trai-nghiem.html?nghe=' + encodeURIComponent(c.id),
      hay: fold([c.name, c.short, c.province, c.group].join(' ')),
    }));
    const seen = new Set(items.map(it => fold(it.title)));
    (D.places || []).forEach((p, i) => {
      const name = p.name || p.title; if (!name || seen.has(fold(name))) return;
      const prov = p.provinceName || (provs.find(x => x.id === p.province) || {}).name || p.province || '';
      const cnt = p.hosts ? p.hosts + ' nơi nhận khách' : prov;
      const c = craftOf(p.craftId || p.craft);
      const href = typeof D.placeHref === 'function' ? D.placeHref(p) : (p.href || 'lang-nghe.html' + (provId(prov) ? '?tinh=' + provId(prov) : ''));
      items.push({
        kind: 'place', order: 100 + i, title: name, meta: 'Làng nghề' + (cnt ? ' · ' + cnt : ''), href,
        hay: fold([name, prov, (p.crafts || []).join(' '), c && c.name, c && c.short].join(' ')),
      });
    });
    provs.forEach((p, i) => items.push({
      kind: 'place', order: 200 + i, title: 'Làng nghề ở ' + p.name, meta: 'Tỉnh · ' + p.crafts,
      href: 'lang-nghe.html?tinh=' + encodeURIComponent(p.id),
      hay: fold(p.name + ' ' + p.crafts), nameHay: fold(p.name),
    }));
    (D.stories || []).forEach((s, i) => {
      const title = s.title || s.name; if (!title) return;
      const by = s.categoryName || s.provinceName || s.author || '';
      items.push({
        kind: 'story', order: i, title, meta: 'Câu chuyện' + (by ? ' · ' + by : ''),
        href: s.href || 'bai-viet.html',
        hay: fold([title, s.categoryName, s.provinceName, s.author].join(' ')),
      });
    });
    items.forEach(it => { it.titleFold = it.nameHay || fold(it.title); });
    return items;
  }
  function score(it, tokens) {
    let s = 0;
    for (const t of tokens) {
      if (it.hay.indexOf(t) < 0) return -1;
      const i = it.titleFold.indexOf(t);
      s += i === 0 ? 8 : i > 0 && it.titleFold[i - 1] === ' ' ? 5 : i > 0 ? 3 : 1;
    }
    return s;
  }
  function search(tokens) {
    const res = { exp: [], place: [], story: [] };
    INDEX.forEach(it => { const s = score(it, tokens); if (s >= 0) res[it.kind].push({ it, s }); });
    const top = (arr, n) => arr.sort((a, b) => b.s - a.s || a.it.order - b.it.order).slice(0, n).map(r => r.it);
    return { exp: top(res.exp, 4), place: top(res.place, 5), story: top(res.story, 3) };
  }

  /* ---------- Gần đây, tìm nhiều ---------- */
  const recents = () => store.get(RECENT, []).filter(x => typeof x === 'string').slice(0, 6);
  function saveRecent(q) {
    q = String(q || '').trim().replace(/\s+/g, ' ').slice(0, 60); if (!q) return;
    const f = fold(q);
    store.set(RECENT, [q].concat(recents().filter(x => fold(x) !== f)).slice(0, 6));
  }
  function popular() {
    const crafts = (CN.data && CN.data.crafts) || [];
    const pick = [['gom-do', 'Gốm'], ['det-chieu', 'Dệt chiếu'], ['keo-dua', 'Kẹo dừa'], ['lua-tan-chau', 'Lụa Tân Châu'], ['banh-pia', 'Bánh pía'], ['lang-hoa', 'Sa Đéc']];
    return pick.map(([id, label]) => { const c = crafts.find(c => c.id === id); return { label, thumb: c && c.thumb }; });
  }

  /* ---------- Vẽ gợi ý ---------- */
  let uid = 0, active = -1, lastQ = null;
  const optId = () => 'srch-o-' + (++uid);
  const icon = n => '<span class="i i-' + n + '" aria-hidden="true"></span>';
  function optGo(it, tokens) {
    if (it.kind === 'exp') return '<a class="srch-opt srch-opt--exp" role="option" aria-selected="false" tabindex="-1" id="' + optId() + '" href="' + esc(it.href) + '"><img src="' + esc(it.img) + '" alt="" width="56" height="48" loading="lazy"><span class="srch-opt__txt"><b>' + markText(it.title, tokens) + '</b><span>' + esc(it.meta) + '</span></span></a>';
    return '<a class="srch-opt srch-opt--row" role="option" aria-selected="false" tabindex="-1" id="' + optId() + '" href="' + esc(it.href) + '">' + icon('search') + '<span class="srch-opt__txt"><b>' + markText(it.title, tokens) + '</b><span>' + esc(it.meta) + '</span></span></a>';
  }
  const optRecent = q => '<div class="srch-opt srch-opt--recent" role="option" aria-selected="false" id="' + optId() + '" data-q="' + esc(q) + '">' + icon('clock') + '<span class="srch-opt__txt"><span>' + esc(q) + '</span></span><span class="i i-right srch-opt__go" aria-hidden="true"></span></div>';
  const optChip = p => '<div class="srch-opt" role="option" aria-selected="false" id="' + optId() + '" data-q="' + esc(p.label) + '">' + (p.thumb ? '<img src="' + esc(p.thumb) + '" alt="" width="24" height="24" loading="lazy">' : '') + esc(p.label) + '</div>';
  const group = (label, body, cls, extra) => { const gid = optId(); return '<div class="srch__col' + (cls ? ' ' + cls : '') + '" role="group" aria-labelledby="' + gid + '"><p class="srch__label" id="' + gid + '"><span>' + label + '</span>' + (extra || '') + '</p>' + body + '</div>'; };
  const recentCol = () => {
    const r = recents(); if (!r.length) return '';
    return group('Tìm gần đây', r.map(optRecent).join(''), 'srch__col--side', '<button type="button" class="srch__wipe" data-srch-wipe aria-label="Xoá các lần tìm gần đây">Xoá</button>');
  };
  const hint = '<p class="srch__hint" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> chọn · <kbd>Enter</kbd> mở · <kbd>Esc</kbd> đóng</p>';

  function render() {
    const raw = input.value.trim();
    const tokens = tokensOf(raw);
    clearBtn.hidden = !raw;
    const key = tokens.join(' ');
    if (key === lastQ && list.childElementCount) return;
    lastQ = key; uid = 0;
    let html = '', footHtml = '', count = 0;
    if (!tokens.length) {
      const soon = INDEX.filter(it => it.kind === 'exp').slice(0, 3);
      html = group('Tìm nhiều', '<div class="srch__chips">' + popular().map(optChip).join('') + '</div>') +
        (soon.length ? group('Còn chỗ cuối tuần này', soon.map(it => optGo(it, [])).join('')) : '') + recentCol();
      footHtml = '<span></span>' + hint;
    } else {
      const r = search(tokens);
      count = r.exp.length + r.place.length + r.story.length;
      if (!count) {
        html = '<div class="srch__col"><div class="srch__empty"><b>Chưa thấy kết quả cho “' + esc(raw) + '”</b><span>Thử gõ tên nghề như “gốm”, “chiếu”, hoặc tên tỉnh như “Vĩnh Long”.</span></div>' +
          '<p class="srch__label srch__sub"><span>Tìm nhiều</span></p><div class="srch__chips" role="group" aria-label="Tìm nhiều">' + popular().map(optChip).join('') + '</div></div>' + recentCol();
      } else {
        if (r.exp.length) html += group('Trải nghiệm', r.exp.map(it => optGo(it, tokens)).join(''));
        if (r.place.length || r.story.length) {
          let body = r.place.map(it => optGo(it, tokens)).join('');
          if (r.story.length) body += (r.place.length ? '<p class="srch__label srch__sub"><span>Câu chuyện</span></p>' : '') + r.story.map(it => optGo(it, tokens)).join('');
          html += group(r.place.length ? 'Nghề và làng nghề' : 'Câu chuyện', body);
        }
        html += recentCol() || group('Tìm nhiều', '<div class="srch__chips">' + popular().slice(0, 4).map(optChip).join('') + '</div>', 'srch__col--side');
      }
      footHtml = '<a class="srch__all" href="trai-nghiem.html?q=' + encodeURIComponent(raw) + '" data-srch-all>Xem tất cả kết quả cho “' + esc(raw) + '”' + icon('right') + '</a>' + hint;
    }
    list.innerHTML = html;
    foot.innerHTML = footHtml;
    list.classList.remove('is-swap'); void list.offsetWidth; list.classList.add('is-swap');
    setActive(-1);
    live.textContent = tokens.length ? (count ? count + ' gợi ý cho “' + raw + '”' : 'Không có gợi ý cho “' + raw + '”') : '';
  }

  const options = () => $$('[role="option"]', list);
  function setActive(i, scroll) {
    const opts = options();
    opts.forEach(o => { o.classList.remove('is-active'); o.setAttribute('aria-selected', 'false'); });
    active = opts.length ? Math.max(-1, Math.min(i, opts.length - 1)) : -1;
    if (active >= 0) {
      const o = opts[active];
      o.classList.add('is-active'); o.setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', o.id);
      if (scroll) o.scrollIntoView({ block: 'nearest' });
    } else input.removeAttribute('aria-activedescendant');
  }
  function setQuery(q) { input.value = q; clearTimeout(timer); render(); input.focus(); }
  function activate(o) {
    if (!o) return;
    if (o.hasAttribute('data-q')) { setQuery(o.getAttribute('data-q')); return; }
    saveRecent(input.value);
    location.href = o.getAttribute('href');
  }
  function submit() {
    const q = input.value.trim();
    if (!q) { form.classList.remove('is-shake'); void form.offsetWidth; form.classList.add('is-shake'); input.focus(); return; }
    saveRecent(q);
    location.href = 'trai-nghiem.html?q=' + encodeURIComponent(q);
  }

  /* ---------- Sự kiện ---------- */
  let timer;
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 120); clearBtn.hidden = !input.value; });
  input.addEventListener('keydown', e => {
    const n = options().length;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (n) setActive(active + 1 >= n ? 0 : active + 1, true); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (n) setActive(active <= 0 ? n - 1 : active - 1, true); }
    else if (e.key === 'Enter') { e.preventDefault(); clearTimeout(timer); if (active >= 0) activate(options()[active]); else { render(); submit(); } }
    else if (e.key === 'Escape' && input.value) { e.preventDefault(); e.stopPropagation(); setQuery(''); }
  });
  form.addEventListener('submit', e => { e.preventDefault(); submit(); });
  clearBtn.addEventListener('click', () => setQuery(''));
  list.addEventListener('mousemove', e => { const o = e.target.closest('[role="option"]'); if (o) { const i = options().indexOf(o); if (i !== active) setActive(i); } });
  list.addEventListener('mouseleave', () => setActive(-1));
  list.addEventListener('click', e => {
    const o = e.target.closest('[role="option"]'); if (!o) return;
    if (o.hasAttribute('data-q')) { e.preventDefault(); setQuery(o.getAttribute('data-q')); }
    else saveRecent(input.value); // link: để trình duyệt tự mở (giữ được Ctrl/⌘ + bấm)
  });
  ov.addEventListener('click', e => {
    if (e.target.closest('[data-srch-wipe]')) { store.set(RECENT, []); lastQ = null; render(); input.focus(); CN.toast('Đã xoá các lần tìm gần đây'); }
    if (e.target.closest('[data-srch-all]')) saveRecent(input.value);
  });
  d.addEventListener('cn:overlay-open', e => {
    if (!e.detail || e.detail.id !== 'search') return;
    if (!INDEX) INDEX = buildIndex();
    const pq = CN.params().get('q');
    if (!input.value && pq && /trai-nghiem/.test(location.pathname)) input.value = pq;
    lastQ = null; render();
    setTimeout(() => input.select(), 70);
  });
})();
