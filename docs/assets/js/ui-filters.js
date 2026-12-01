/* Trải nghiệm: hàm lọc dùng chung (CN.xp) và ngăn kéo "Bộ lọc" (data-overlay="filters").
   Trang nào có danh sách thì gán CN.filters.get = () => state và CN.filters.apply = state => {...}.
   Không có thì bấm "Xem N chỗ" sẽ sang trai-nghiem.html kèm tham số lọc. */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN) return;
  const { $, $$, money } = CN;
  const esc = CN.escapeHtml;
  const D = CN.data;
  const EXP = D.experiences || [];

  const PRICE_MAX = 250000, PRICE_STEP = 10000;
  const DATES = Array.from(new Set(EXP.flatMap(x => x.sessions.map(s => s.date)))).sort();
  const DUR = [
    { id: 'ngan', label: 'Dưới 2 giờ', test: h => h < 2 },
    { id: 'vua', label: '2 – 3 giờ', test: h => h >= 2 && h <= 3 },
    { id: 'nua-ngay', label: 'Nửa ngày', test: h => h > 3 },
  ];
  const SORTS = [
    { id: 'gan', label: 'Gần TP.HCM nhất' },
    { id: 'som', label: 'Giờ sớm nhất' },
    { id: 'gia-thap', label: 'Giá thấp trước' },
    { id: 'gia-cao', label: 'Giá cao trước' },
    { id: 'danh-gia', label: 'Đánh giá cao nhất' },
  ];
  const PRICE_PRESETS = [
    { label: 'Mọi mức giá', v: [0, PRICE_MAX] },
    { label: 'Miễn phí', v: [0, 0] },
    { label: 'Dưới 100.000đ', v: [0, 90000] },
    { label: 'Dưới 200.000đ', v: [0, 190000] },
    { label: 'Từ 200.000đ', v: [200000, PRICE_MAX] },
  ];

  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const hours = x => parseFloat(String(x.duration).replace(',', '.')) || 0;
  const mins = t => { const p = String(t).split(':').map(Number); return p[0] * 60 + (p[1] || 0); };
  const fmtMins = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
  const provinces = D.provinces || [];
  const provId = x => x.provinceId || (provinces.find(p => p.name === x.province) || {}).id || '';
  const provName = id => (provinces.find(p => p.id === id) || {}).name || '';
  const provIndex = id => { const i = provinces.findIndex(p => p.id === id); return i < 0 ? 99 : i; };
  const craftName = id => { const c = D.findCraft && D.findCraft(id); return c ? (c.short || c.name) : id; };
  const rating = x => parseFloat(String(x.rating || '0').replace(',', '.')) || 0;
  const sessionKey = s => s.date + ' ' + String(mins(s.time)).padStart(4, '0');
  const sessionsOf = x => (x.sessions || []).slice().sort((a, b) => sessionKey(a) < sessionKey(b) ? -1 : 1);
  const findSession = (x, date, time) => (x.sessions || []).find(s => s.date === date && (!time || s.time === time)) || null;

  function defaults() { return { q: '', nghe: [], tinh: [], ngay: '', khach: 2, gia: [0, PRICE_MAX], tg: '', sx: 'gan', conCho: true }; }
  /* Bỏ dấu tiếng Việt để tìm không phân biệt dấu (dùng CN.fold của ô tìm kiếm nếu có) */
  const fold = v => CN.fold ? CN.fold(String(v || '')) : String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const haystack = x => { const c = D.findCraft && D.findCraft(x.craft); return fold([x.title, x.place, x.province, x.host, c && c.name, c && c.short].filter(Boolean).join(' ')).toLowerCase(); };
  function clone(s) { return JSON.parse(JSON.stringify(s)); }
  function fromParams(p) {
    const s = defaults();
    const list = k => (p.get(k) || '').split(',').map(v => v.trim()).filter(Boolean);
    s.q = (p.get('q') || '').trim().slice(0, 80);
    s.nghe = list('nghe'); s.tinh = list('tinh');
    if (/^\d{4}-\d{2}-\d{2}$/.test(p.get('ngay') || '')) s.ngay = p.get('ngay');
    if (p.get('khach')) s.khach = clamp(parseInt(p.get('khach'), 10) || 2, 1, 20);
    if (p.get('gia')) {
      const v = p.get('gia').split('-').map(Number);
      if (v.length === 2 && !isNaN(v[0]) && !isNaN(v[1])) s.gia = [clamp(v[0], 0, PRICE_MAX), clamp(v[1], 0, PRICE_MAX)].sort((a, b) => a - b);
    }
    if (DUR.some(o => o.id === p.get('tg'))) s.tg = p.get('tg');
    if (SORTS.some(o => o.id === p.get('sx'))) s.sx = p.get('sx');
    if (p.get('het') === '1') s.conCho = false;
    return s;
  }
  function toParams(s) {
    const q = new URLSearchParams();
    if (s.q) q.set('q', s.q);
    if (s.nghe.length) q.set('nghe', s.nghe.join(','));
    if (s.tinh.length) q.set('tinh', s.tinh.join(','));
    if (s.ngay) q.set('ngay', s.ngay);
    q.set('khach', s.khach);
    if (s.gia[0] > 0 || s.gia[1] < PRICE_MAX) q.set('gia', s.gia[0] + '-' + s.gia[1]);
    if (s.tg) q.set('tg', s.tg);
    if (s.sx !== 'gan') q.set('sx', s.sx);
    if (!s.conCho) q.set('het', '1');
    return q;
  }
  function priceLabel(v) {
    const p = PRICE_PRESETS.find(o => o.v[0] === v[0] && o.v[1] === v[1]);
    if (p) return p.v[0] === 0 && p.v[1] === PRICE_MAX ? '' : p.label;
    if (v[0] === 0) return 'Đến ' + money(v[1]);
    if (v[1] === PRICE_MAX) return 'Từ ' + money(v[0]);
    return money(v[0]) + ' – ' + money(v[1]);
  }

  /* Danh sách kết quả: mỗi phần tử { x: trải nghiệm, s: buổi }. Có chọn ngày thì mỗi buổi một thẻ, không thì mỗi nơi một thẻ (buổi sớm nhất). */
  function results(s) {
    const out = [];
    const words = s.q ? fold(s.q).toLowerCase().split(/[\s,.;:/()"“”']+/).filter(Boolean) : [];
    EXP.forEach(x => {
      if (words.length) { const h = haystack(x); if (!words.every(w => h.includes(w))) return; }
      if (s.nghe.length && !s.nghe.includes(x.craft)) return;
      if (s.tinh.length && !s.tinh.includes(provId(x))) return;
      if (x.price < s.gia[0] || x.price > s.gia[1]) return;
      if (s.tg) { const o = DUR.find(o => o.id === s.tg); if (o && !o.test(hours(x))) return; }
      if (s.khach > x.groupMax) return;
      let ss = sessionsOf(x).filter(se => !s.ngay || se.date === s.ngay);
      if (s.conCho) ss = ss.filter(se => se.seats >= s.khach);
      if (!ss.length) return;
      if (s.ngay) ss.forEach(se => out.push({ x, s: se })); else out.push({ x, s: ss[0] });
    });
    const byTime = (a, b) => sessionKey(a.s) < sessionKey(b.s) ? -1 : sessionKey(a.s) > sessionKey(b.s) ? 1 : 0;
    const sorters = {
      gan: (a, b) => provIndex(provId(a.x)) - provIndex(provId(b.x)) || EXP.indexOf(a.x) - EXP.indexOf(b.x) || byTime(a, b),
      som: byTime,
      'gia-thap': (a, b) => a.x.price - b.x.price || byTime(a, b),
      'gia-cao': (a, b) => b.x.price - a.x.price || byTime(a, b),
      'danh-gia': (a, b) => rating(b.x) - rating(a.x) || (b.x.reviews || 0) - (a.x.reviews || 0),
    };
    return out.sort(sorters[s.sx] || sorters.gan);
  }
  const count = s => results(s).length;

  /* Thẻ trải nghiệm (cùng kiểu Card/Experience trong Figma), link mang theo buổi đã chọn */
  function card(x, se, o) {
    o = o || {};
    se = se || sessionsOf(x)[0];
    const label = x.daily && o.daily ? 'Hằng ngày · ' + se.time : (o.withDate ? CN.fmtDate(se.date, 'short') : CN.fmtDate(se.date, 'day')) + ' · ' + se.time;
    const href = 'trai-nghiem-chi-tiet.html?id=' + x.id + '&date=' + se.date + '&time=' + encodeURIComponent(se.time) + (o.guests ? '&guests=' + o.guests : '');
    const meta = [x.province, x.duration, o.dist || ('nhóm tối đa ' + x.groupMax)].join(' · ');
    const seats = x.seatsLabel || (se.seats > 0 ? 'Còn ' + se.seats + ' chỗ' : 'Hết chỗ');
    return '<article class="card-exp" data-exp="' + x.id + '" data-key="' + x.id + '|' + se.date + '|' + se.time + '">' +
      '<div class="media">' +
        '<img src="' + x.img + '" alt="' + esc(x.alt || x.title) + '" loading="lazy" width="640" height="464">' +
        '<span class="media__tl card-exp__date">' + esc(label) + '</span>' +
        '<button class="media__tr save-btn" type="button" data-save="exp:' + x.id + '" data-save-label="' + esc(x.title) + '" aria-pressed="false"><span class="i i-heart"></span></button>' +
      '</div>' +
      '<div class="card-exp__body">' +
        '<h3 class="card-exp__title"><a class="card-exp__link" href="' + href + '">' + esc(x.title) + '</a></h3>' +
        '<p class="card-exp__meta">' + esc(meta) + '</p>' +
        '<div class="card-exp__foot"><span class="card-exp__price">' + (x.price ? money(x.price) + ' / người' : 'Miễn phí') + '</span><span class="card-exp__seats">' + esc(seats) + '</span></div>' +
      '</div></article>';
  }
  /* "Hủy miễn phí trước 7:30 thứ Sáu, 4/12." */
  function cancelLine(x, se) {
    if (!x.price) return x.cancelNote || '';
    const t = CN.parseDate(se.date); t.setDate(t.getDate() - 1);
    const iso = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
    const day = CN.fmtDate(iso).replace(/^Thứ/, 'thứ');
    return 'Hủy miễn phí trước ' + se.time + ' ' + day + '.';
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const ta = d.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      d.body.appendChild(ta); ta.select(); let ok = false; try { ok = d.execCommand('copy'); } catch (er) {} ta.remove(); return ok;
    }
  }

  CN.xp = { fold, PRICE_MAX, PRICE_STEP, DATES, DUR, SORTS, PRICE_PRESETS, defaults, clone, fromParams, toParams, priceLabel, results, count, card, cancelLine, hours, mins, fmtMins, provId, provName, craftName, sessionsOf, findSession, copy };
  CN.copy = CN.copy || copy;

  /* ---------- Ngăn kéo Bộ lọc ---------- */
  CN.filters = CN.filters || { get: null, apply: null };
  const ov = $('[data-overlay="filters"]'); if (!ov) return;
  const body = $('[data-fl-body]', ov), applyBtn = $('[data-fl-apply]', ov);
  let draft = defaults();

  function chip(attr, val, label, on) { return '<button type="button" class="chip fl-chip" ' + attr + '="' + esc(val) + '" aria-pressed="' + on + '">' + esc(label) + '</button>'; }
  function render() {
    const crafts = (D.crafts || []).filter(c => EXP.some(x => x.craft === c.id));
    body.innerHTML =
      '<fieldset class="fl-sec"><legend class="fl-sec__title">Tỉnh</legend>' +
        provinces.map(p => '<label class="fl-check"><input type="checkbox" class="fl-box" data-fl-tinh="' + p.id + '"' + (draft.tinh.includes(p.id) ? ' checked' : '') + '><span class="fl-check__name">' + esc(p.name) + '</span><span class="fl-check__count" data-fl-count="' + p.id + '"></span></label>').join('') +
      '</fieldset>' +
      '<fieldset class="fl-sec"><legend class="fl-sec__title">Giá mỗi người</legend>' +
        '<div class="fl-range" data-fl-range><div class="fl-range__track"><span class="fl-range__fill"></span></div>' +
        '<input type="range" min="0" max="' + PRICE_MAX + '" step="' + PRICE_STEP + '" value="' + draft.gia[0] + '" data-fl-gia="0" aria-label="Giá thấp nhất">' +
        '<input type="range" min="0" max="' + PRICE_MAX + '" step="' + PRICE_STEP + '" value="' + draft.gia[1] + '" data-fl-gia="1" aria-label="Giá cao nhất"></div>' +
        '<p class="fl-range__value" data-fl-gia-label aria-live="polite"></p>' +
      '</fieldset>' +
      '<fieldset class="fl-sec"><legend class="fl-sec__title">Thời lượng</legend><div class="chips">' +
        DUR.map(o => chip('data-fl-tg', o.id, o.label, draft.tg === o.id)).join('') +
      '</div></fieldset>' +
      '<fieldset class="fl-sec"><legend class="fl-sec__title">Nghề</legend><div class="chips">' +
        crafts.map(c => chip('data-fl-nghe', c.id, c.short || c.name, draft.nghe.includes(c.id))).join('') +
      '</div></fieldset>' +
      '<fieldset class="fl-sec"><legend class="fl-sec__title">Ngày</legend><div class="chips">' +
        chip('data-fl-ngay', '', 'Ngày nào cũng được', !draft.ngay) +
        DATES.map(v => chip('data-fl-ngay', v, CN.fmtDate(v), draft.ngay === v)).join('') +
      '</div></fieldset>' +
      '<div class="fl-row"><div><p class="fl-sec__title">Số người</p><p class="fl-row__sub">Từ 8 tuổi trở lên</p></div>' +
        '<div class="stepper fl-stepper"><button type="button" data-fl-step="-1" aria-label="Bớt một người"><span class="i i-minus"></span></button><output aria-live="polite" data-fl-khach>' + draft.khach + '</output><button type="button" data-fl-step="1" aria-label="Thêm một người"><span class="i i-plus"></span></button></div></div>' +
      '<div class="fl-row"><div><p class="fl-sec__title" id="fl-con-cho">Chỉ hiện nơi còn chỗ</p><p class="fl-row__sub">Theo ngày bạn đã chọn</p></div>' +
        '<button type="button" class="fl-switch" role="switch" aria-labelledby="fl-con-cho" aria-checked="' + draft.conCho + '" data-fl-switch><span></span></button></div>';
    update();
  }
  function update() {
    provinces.forEach(p => { const el = $('[data-fl-count="' + p.id + '"]', body); if (el) el.textContent = count(Object.assign(clone(draft), { tinh: [p.id] })); });
    const r = $('[data-fl-range]', body);
    if (r) { r.style.setProperty('--a', (draft.gia[0] / PRICE_MAX * 100) + '%'); r.style.setProperty('--b', (draft.gia[1] / PRICE_MAX * 100) + '%'); }
    const gl = $('[data-fl-gia-label]', body); if (gl) gl.textContent = money(draft.gia[0]) + ' – ' + money(draft.gia[1]);
    const o = $('[data-fl-khach]', body); if (o) o.textContent = draft.khach;
    $$('[data-fl-step]', body).forEach(b => { b.disabled = (b.dataset.flStep === '-1' && draft.khach <= 1) || (b.dataset.flStep === '1' && draft.khach >= 20); });
    const n = count(draft);
    applyBtn.textContent = n ? 'Xem ' + n + ' chỗ' : 'Chưa có chỗ phù hợp';
    applyBtn.disabled = !n;
  }

  d.addEventListener('cn:overlay-open', e => {
    if (e.detail.id !== 'filters') return;
    draft = clone(CN.filters.get ? CN.filters.get() : fromParams(CN.params()));
    render();
    body.scrollTop = 0;
  });
  body.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-fl-tinh]')) {
      const id = t.dataset.flTinh;
      draft.tinh = t.checked ? draft.tinh.concat(id) : draft.tinh.filter(v => v !== id);
      update();
    }
  });
  body.addEventListener('input', e => {
    const t = e.target; if (!t.matches('[data-fl-gia]')) return;
    const i = Number(t.dataset.flGia); let v = Number(t.value);
    if (i === 0) v = Math.min(v, draft.gia[1]); else v = Math.max(v, draft.gia[0]);
    t.value = v; draft.gia[i] = v;
    $$('[data-fl-gia]', body).forEach(x => x.classList.toggle('is-top', x === t));
    update();
  });
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.flTg !== undefined) { draft.tg = draft.tg === b.dataset.flTg ? '' : b.dataset.flTg; $$('[data-fl-tg]', body).forEach(x => x.setAttribute('aria-pressed', String(x.dataset.flTg === draft.tg))); }
    else if (b.dataset.flNghe !== undefined) { const id = b.dataset.flNghe; draft.nghe = draft.nghe.includes(id) ? draft.nghe.filter(v => v !== id) : draft.nghe.concat(id); b.setAttribute('aria-pressed', String(draft.nghe.includes(id))); }
    else if (b.dataset.flNgay !== undefined) { draft.ngay = b.dataset.flNgay; $$('[data-fl-ngay]', body).forEach(x => x.setAttribute('aria-pressed', String(x.dataset.flNgay === draft.ngay))); }
    else if (b.dataset.flStep) { draft.khach = clamp(draft.khach + Number(b.dataset.flStep), 1, 20); }
    else if (b.hasAttribute('data-fl-switch')) { draft.conCho = !draft.conCho; b.setAttribute('aria-checked', String(draft.conCho)); }
    else return;
    update();
  });
  $('[data-fl-reset]', ov).addEventListener('click', () => {
    draft = Object.assign(defaults(), { sx: draft.sx });
    render();
  });
  applyBtn.addEventListener('click', () => {
    if (CN.filters.apply) { CN.filters.apply(clone(draft)); CN.overlay.close('filters'); return; }
    applyBtn.classList.add('is-loading');
    location.href = 'trai-nghiem.html?' + toParams(draft);
  });
})();
