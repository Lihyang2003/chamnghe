/* Thanh tìm kiếm: [data-searchbar] chứa các ô [data-sb="nghe|tinh|ngay|khach"].
   Chọn xong một ô sẽ tự mở ô kế tiếp. Bấm Tìm: sang trai-nghiem.html?nghe=&tinh=&ngay=&khach=
   Form có data-live thì không chuyển trang mà phát sự kiện 'cn:search' (trang Trải nghiệm lọc tại chỗ). */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN) return;
  const { $, $$, escapeHtml } = CN;
  const D = CN.data;
  const ORDER = ['nghe', 'tinh', 'ngay', 'khach'];
  const PROVINCES = [{ id: '', name: 'Cả 4 tỉnh miền Tây', sub: 'Vĩnh Long, Đồng Tháp, Cần Thơ, An Giang' }].concat((D.provinces || []).map(p => ({ id: p.id, name: p.name, sub: p.crafts + ' · ' + p.time + ' từ TP.HCM' })));
  const pad = n => String(n).padStart(2, '0');
  const iso = t => t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  let TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
  if (TODAY < new Date(2026, 11, 1)) TODAY = new Date(2026, 11, 1);
  const slotDays = new Set(); (D.experiences || []).forEach(x => (x.sessions || []).forEach(s => slotDays.add(s.date)));
  const nextDow = (dow, plusWeeks) => { const t = new Date(TODAY); t.setDate(t.getDate() + ((dow - t.getDay() + 7) % 7) + 7 * (plusWeeks || 0)); return t; };

  function init(form) {
    const state = { nghe: '', tinh: '', ngay: form.dataset.defaultDate || '', khach: Number(form.dataset.defaultGuests || 2) };
    if (form.hasAttribute('data-sync-url')) {
      const p = CN.params();
      ORDER.forEach(k => { if (p.get(k)) state[k] = k === 'khach' ? Number(p.get(k)) : p.get(k); });
    }
    const fields = {};
    $$('[data-sb]', form).forEach(f => { fields[f.dataset.sb] = f; });
    let monthOffset = 0;

    function setValue(k) {
      const f = fields[k]; if (!f) return;
      const v = $('.sb-value', f);
      let text = '', set = false;
      if (k === 'nghe') { const c = D.findCraft && D.findCraft(state.nghe); text = c ? c.name : v.dataset.placeholder; set = !!c; }
      if (k === 'tinh') { const p = PROVINCES.find(x => x.id === state.tinh) || PROVINCES[0]; text = p.name; set = !!state.tinh; }
      if (k === 'ngay') { text = state.ngay ? CN.fmtDate(state.ngay) : 'Ngày nào cũng được'; set = !!state.ngay && !form.dataset.defaultDate || (state.ngay && state.ngay !== form.dataset.defaultDate); }
      if (k === 'khach') { text = state.khach + ' người'; set = state.khach !== Number(form.dataset.defaultGuests || 2); }
      v.textContent = text;
      v.classList.toggle('is-empty', k === 'nghe' && !state.nghe);
      v.classList.toggle('is-set', !!set);
      f.classList.toggle('has-value', k === 'nghe' ? !!state.nghe : k === 'tinh' ? !!state.tinh : false);
      const inp = $('input[name="' + k + '"]', form); if (inp) inp.value = state[k] || '';
    }

    function panelHtml(k) {
      if (k === 'nghe') {
        return '<p class="sb-panel__title">Bạn muốn thử nghề gì?</p><input class="sb-input" type="search" placeholder="Gõ tên nghề, ví dụ: gốm" aria-label="Lọc theo tên nghề" data-sb-filter>' +
          '<div class="sb-options" role="listbox" aria-label="Nghề">' +
          '<button type="button" class="sb-opt" role="option" data-v="" aria-selected="' + (!state.nghe) + '"><span class="sb-opt__ico"><span class="i i-search"></span></span><span><b>Nghề nào cũng được</b><small>Xem mọi buổi còn chỗ</small></span><span class="i i-check sb-opt__tick"></span></button>' +
          (D.crafts || []).filter(c => c.canTry !== false).map(c => '<button type="button" class="sb-opt" role="option" data-v="' + c.id + '" data-q="' + escapeHtml((c.name + ' ' + c.short + ' ' + c.province).toLowerCase()) + '" aria-selected="' + (state.nghe === c.id) + '"><img src="' + c.thumb + '" alt="" width="40" height="40"><span><b>' + escapeHtml(c.name) + '</b><small>' + escapeHtml(c.province + ' · ' + c.duration) + '</small></span><span class="i i-check sb-opt__tick"></span></button>').join('') +
          '</div><p class="sb-empty" hidden>Chưa có nghề này. Thử "gốm", "chiếu" hoặc "bánh".</p>';
      }
      if (k === 'tinh') {
        return '<p class="sb-panel__title">Đi tỉnh nào?</p><div class="sb-options" role="listbox" aria-label="Điểm đến">' +
          PROVINCES.map(p => '<button type="button" class="sb-opt" role="option" data-v="' + p.id + '" aria-selected="' + (state.tinh === p.id) + '"><span class="sb-opt__ico"><span class="i i-pin"></span></span><span><b>' + escapeHtml(p.name) + '</b><small>' + escapeHtml(p.sub) + '</small></span><span class="i i-check sb-opt__tick"></span></button>').join('') + '</div>';
      }
      if (k === 'ngay') {
        const sat = nextDow(6), sun = nextDow(0), sat2 = nextDow(6, 1);
        const q = [['Thứ Bảy này', iso(sat)], ['Chủ nhật này', iso(sun)], ['Cuối tuần sau', iso(sat2)], ['Ngày nào cũng được', '']];
        return '<div class="cal-quick">' + q.map(([l, v]) => '<button type="button" class="chip" data-quick="' + v + '" aria-pressed="' + (state.ngay === v) + '">' + l + '</button>').join('') + '</div><div data-cal></div><p class="cal-note">Ngày có chấm xanh là ngày còn buổi trống</p>';
      }
      return '<div class="guest-row"><span><b>Số người đi</b><small>Từ 8 tuổi trở lên</small></span><div class="stepper"><button type="button" data-step="-1" aria-label="Bớt một người"><span class="i i-minus"></span></button><output aria-live="polite">' + state.khach + '</output><button type="button" data-step="1" aria-label="Thêm một người"><span class="i i-plus"></span></button></div></div>' +
        '<p class="guest-note">Đi từ 6 người: nghệ nhân mở riêng một buổi cho nhóm bạn.</p><div style="display:flex;justify-content:flex-end;margin-top:12px"><button type="button" class="btn btn-primary btn--40" data-done>Xong</button></div>';
    }

    function renderCal(panel) {
      const box = $('[data-cal]', panel); if (!box) return;
      const base = new Date(TODAY.getFullYear(), TODAY.getMonth() + monthOffset, 1);
      const days = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
      const lead = (base.getDay() + 6) % 7;
      let h = '<div class="cal-head"><button type="button" class="cal-nav" data-cal-nav="-1" aria-label="Tháng trước"' + (monthOffset <= 0 ? ' disabled' : '') + '><span class="i i-left"></span></button><b>Tháng ' + (base.getMonth() + 1) + ', ' + base.getFullYear() + '</b><button type="button" class="cal-nav" data-cal-nav="1" aria-label="Tháng sau"' + (monthOffset >= 2 ? ' disabled' : '') + '><span class="i i-right"></span></button></div><div class="cal-grid">';
      ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].forEach(w => { h += '<span class="wd">' + w + '</span>'; });
      for (let i = 0; i < lead; i++) h += '<span></span>';
      for (let n = 1; n <= days; n++) {
        const t = new Date(base.getFullYear(), base.getMonth(), n); const v = iso(t);
        const cls = ['cal-day']; if (t.getDay() === 0 || t.getDay() === 6) cls.push('is-weekend'); if (slotDays.has(v)) cls.push('has-slot'); if (+t === +TODAY) cls.push('is-today');
        h += '<button type="button" class="' + cls.join(' ') + '" data-day="' + v + '" aria-pressed="' + (state.ngay === v) + '" aria-label="' + CN.fmtDate(v) + (slotDays.has(v) ? ', còn buổi trống' : '') + '"' + (t < TODAY ? ' disabled' : '') + '>' + n + '</button>';
      }
      box.innerHTML = h + '</div>';
    }

    function open(k) {
      ORDER.forEach(x => { if (x !== k) close(x, true); });
      const f = fields[k]; if (!f) return;
      let panel = $('.sb-panel', f);
      if (!panel) {
        panel = d.createElement('div');
        panel.className = 'sb-panel' + (k === 'ngay' ? ' sb-panel--cal' : k === 'khach' ? ' sb-panel--guests' : '');
        panel.id = 'sb-' + k + '-' + Math.random().toString(36).slice(2, 7);
        f.appendChild(panel);
        $('.sb-trigger', f).setAttribute('aria-controls', panel.id);
      }
      panel.innerHTML = panelHtml(k);
      if (k === 'ngay') renderCal(panel);
      f.classList.add('is-open');
      $('.sb-trigger', f).setAttribute('aria-expanded', 'true');
      setTimeout(() => { const first = $('[data-sb-filter]', panel) || $('[aria-selected="true"], [aria-pressed="true"], button', panel); first && first.focus({ preventScroll: true }); }, 40);
    }
    function close(k, silent) {
      const f = fields[k]; if (!f || !f.classList.contains('is-open')) return;
      f.classList.remove('is-open');
      $('.sb-trigger', f).setAttribute('aria-expanded', 'false');
      if (!silent) $('.sb-trigger', f).focus({ preventScroll: true });
    }
    function advance(k) {
      setValue(k);
      const i = ORDER.indexOf(k);
      const next = ORDER.slice(i + 1).find(x => fields[x]);
      close(k, true);
      if (next && !form.hasAttribute('data-no-advance')) setTimeout(() => open(next), 120);
      if (form.hasAttribute('data-live')) emitSearch();
    }
    function emitSearch() { d.dispatchEvent(new CustomEvent('cn:search', { detail: Object.assign({}, state) })); }

    ORDER.forEach(k => {
      const f = fields[k]; if (!f) return;
      setValue(k);
      $('.sb-trigger', f).addEventListener('click', () => f.classList.contains('is-open') ? close(k) : open(k));
      const clr = $('.sb-clear', f);
      clr && clr.addEventListener('click', e => { e.stopPropagation(); state[k] = ''; setValue(k); if (form.hasAttribute('data-live')) emitSearch(); });
      f.addEventListener('click', e => {
        const opt = e.target.closest('.sb-opt');
        if (opt) { state[k] = opt.dataset.v; advance(k); return; }
        const q = e.target.closest('[data-quick]');
        if (q) { state.ngay = q.dataset.quick; if (state.ngay) { const t = CN.parseDate(state.ngay); monthOffset = (t.getFullYear() - TODAY.getFullYear()) * 12 + t.getMonth() - TODAY.getMonth(); } advance('ngay'); return; }
        const day = e.target.closest('[data-day]');
        if (day) { state.ngay = day.dataset.day; advance('ngay'); return; }
        const nav = e.target.closest('[data-cal-nav]');
        if (nav) { monthOffset += Number(nav.dataset.calNav); renderCal($('.sb-panel', f)); return; }
        const st = e.target.closest('[data-step]');
        if (st) { state.khach = Math.min(20, Math.max(1, state.khach + Number(st.dataset.step))); const o = $('output', f); o.textContent = state.khach; setValue('khach'); $$('[data-step]', f).forEach(b => { b.disabled = (b.dataset.step === '-1' && state.khach <= 1) || (b.dataset.step === '1' && state.khach >= 20); }); if (form.hasAttribute('data-live')) emitSearch(); return; }
        if (e.target.closest('[data-done]')) { close('khach'); }
      });
      f.addEventListener('input', e => {
        if (!e.target.matches('[data-sb-filter]')) return;
        const q = e.target.value.trim().toLowerCase();
        let shown = 0;
        $$('.sb-opt[data-q]', f).forEach(o => { const on = !q || o.dataset.q.includes(q); o.hidden = !on; if (on) shown++; });
        const any = $('.sb-opt[data-v=""]', f); if (any) any.hidden = !!q;
        $('.sb-empty', f).hidden = shown > 0;
      });
      f.addEventListener('keydown', e => {
        if (e.key === 'Escape') { e.stopPropagation(); close(k); }
        if (e.key === 'Enter' && e.target.matches('[data-sb-filter]')) { e.preventDefault(); const first = $$('.sb-opt[data-q]', f).find(o => !o.hidden); if (first) first.click(); }
        if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.closest('.sb-panel')) {
          const opts = $$('.sb-opt, [data-day]:not([disabled])', f).filter(o => !o.hidden);
          if (!opts.length) return; e.preventDefault();
          const i = opts.indexOf(d.activeElement);
          const n = e.key === 'ArrowDown' ? Math.min(opts.length - 1, i + 1) : Math.max(0, i - 1);
          opts[n].focus();
        }
      });
    });
    d.addEventListener('click', e => { if (!form.contains(e.target)) ORDER.forEach(k => close(k, true)); });

    form.addEventListener('submit', e => {
      e.preventDefault();
      ORDER.forEach(k => close(k, true));
      if (form.hasAttribute('data-live')) { emitSearch(); return; }
      const q = new URLSearchParams();
      ORDER.forEach(k => { if (state[k]) q.set(k, state[k]); });
      const btn = $('button[type=submit]', form); btn && btn.classList.add('is-loading');
      location.href = (form.getAttribute('action') || 'trai-nghiem.html') + (q.toString() ? '?' + q : '');
    });
    form._sb = { state, open, setValue };
  }

  d.addEventListener('DOMContentLoaded', () => $$('[data-searchbar]').forEach(init));
})();
