/* Trang thông tin và trang lỗi: phần tương tác dùng chung (nạp qua meta "js: pg-info").
   - [data-panels]: thanh bên chọn mục, mỗi lần hiện một [data-panel] (theo #hash, có nút quay lại của trình duyệt)
   - form[data-validate]: kiểm tra từng ô, báo lỗi dưới ô, nút gửi có trạng thái chờ, xong thì hiện .form-done
   - [data-focus-target]: bấm thì cuộn tới và đặt con trỏ vào ô đích
   - [data-set-topic]: chọn sẵn chủ đề trong form liên hệ
   - [data-flash]: khối được trỏ tới bằng #hash sẽ nháy viền nhẹ một lần */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN) return;
  const { $, $$ } = CN;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const headerOffset = () => { const h = $('.site-header'); return (h ? h.offsetHeight : 0) + 16; };
  const scrollToEl = (el, instant) => {
    const top = el.getBoundingClientRect().top + window.scrollY - headerOffset();
    window.scrollTo({ top: Math.max(0, top), behavior: instant || reduce ? 'instant' : 'smooth' });
  };

  /* ---------- Thanh bên + panel ---------- */
  function initPanels(root) {
    const nav = $('[data-panels-nav]', root);
    const panels = $$('[data-panel]', root);
    if (!nav || !panels.length) return null;
    const links = $$('a[href^="#"]', nav);
    const ids = panels.map(p => p.id);
    const def = root.getAttribute('data-default') || ids[0];
    const pill = d.createElement('span');
    pill.className = 'side-nav__pill'; pill.setAttribute('aria-hidden', 'true');
    nav.prepend(pill);
    let current = null;

    function movePill(instant) {
      const a = links.find(l => l.getAttribute('aria-current') === 'true');
      if (!a) return;
      if (instant) pill.style.transition = 'none';
      pill.style.width = a.offsetWidth + 'px';
      pill.style.height = a.offsetHeight + 'px';
      pill.style.transform = 'translate(' + a.offsetLeft + 'px,' + a.offsetTop + 'px)';
      if (instant) { void pill.offsetWidth; pill.style.transition = ''; }
      nav.classList.add('has-pill');
      // Trên điện thoại thanh bên cuộn ngang: giữ mục đang chọn trong tầm nhìn
      if (nav.scrollWidth > nav.clientWidth + 2) {
        const left = a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2;
        nav.scrollTo({ left: Math.max(0, left), behavior: instant || reduce ? 'instant' : 'smooth' });
      }
    }
    function show(id, opts) {
      opts = opts || {};
      if (ids.indexOf(id) < 0) id = def;
      panels.forEach(p => {
        const on = p.id === id;
        if (on) {
          const wasHidden = p.hidden || current === null;
          p.hidden = false;
          if (wasHidden && !opts.instant) { p.classList.remove('panel-in'); void p.offsetWidth; p.classList.add('panel-in'); }
        } else p.hidden = true;
      });
      links.forEach(a => a.setAttribute('aria-current', a.getAttribute('href').slice(1) === id ? 'true' : 'false'));
      current = id;
      nav.classList.remove('is-dim');
      movePill(opts.instant);
      root.dispatchEvent(new CustomEvent('panels:change', { detail: { id } }));
    }
    function ensureVisible() {
      const r = root.getBoundingClientRect();
      if (r.top < headerOffset() - 4 || r.top > window.innerHeight * 0.6) scrollToEl(root);
    }
    links.forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      const id = a.getAttribute('href').slice(1);
      if (id !== current || nav.classList.contains('is-dim')) {
        if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
        show(id);
      }
      ensureVisible();
    }));
    const fromHash = () => { const h = decodeURIComponent(location.hash.slice(1)); if (ids.indexOf(h) >= 0 && h !== current) { show(h); ensureVisible(); } };
    window.addEventListener('popstate', fromHash);
    window.addEventListener('hashchange', fromHash);
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => movePill(true), 80); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => movePill(true));

    const h = decodeURIComponent(location.hash.slice(1));
    show(ids.indexOf(h) >= 0 ? h : def, { instant: true });
    root.classList.add('is-ready');
    if (ids.indexOf(h) >= 0) requestAnimationFrame(() => requestAnimationFrame(() => scrollToEl(root, true)));

    const api = {
      show, get current() { return current; }, ids,
      dim(on) { nav.classList.toggle('is-dim', !!on); links.forEach(a => a.setAttribute('aria-current', !on && a.getAttribute('href').slice(1) === current ? 'true' : 'false')); if (!on) movePill(true); },
    };
    root._panels = api;
    return api;
  }
  $$('[data-panels]').forEach(initPanels);

  /* ---------- Form: kiểm tra, chờ gửi, gửi xong ---------- */
  const RX = { email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, phone: /^(?:\+?84|0)\d{9,10}$/ };
  const cleanPhone = v => v.replace(/[\s.\-()]/g, '');
  function check(el) {
    const v = (el.value || '').trim();
    const rule = el.getAttribute('data-rule') || el.type;
    if (el.required && !v) return el.getAttribute('data-err-required') || 'Bạn điền mục này giúp nhé';
    if (!v) return '';
    if (rule === 'email' && !RX.email.test(v)) return el.getAttribute('data-err-format') || 'Email chưa đúng, ví dụ: ten@gmail.com';
    if (rule === 'phone' && !RX.phone.test(cleanPhone(v))) return el.getAttribute('data-err-format') || 'Số điện thoại chưa đúng, ví dụ: 0912 345 678';
    if (rule === 'contact' && !(RX.email.test(v) || RX.phone.test(cleanPhone(v)))) return el.getAttribute('data-err-format') || 'Ghi email hoặc số điện thoại để Chạm Nghề trả lời';
    const min = Number(el.getAttribute('minlength') || 0);
    if (min && v.length < min) return el.getAttribute('data-err-short') || 'Bạn viết thêm một chút, tối thiểu ' + min + ' ký tự';
    return '';
  }
  function setErr(el, msg) {
    const f = el.closest('.field'); if (!f) return;
    const box = $('.field__error', f);
    f.classList.toggle('is-invalid', !!msg);
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (box && msg) box.textContent = msg;
  }
  const syncSelect = s => s.classList.toggle('is-empty', !s.value);

  function initForm(form) {
    const card = form.closest('[data-form-card]') || form.parentElement;
    const done = $('.form-done', card);
    const btn = $('[type="submit"]', form);
    const fs = $('fieldset', form);
    const fields = () => $$('input, select, textarea', form).filter(el => el.name && el.type !== 'hidden');
    $$('select', form).forEach(s => { syncSelect(s); s.addEventListener('change', () => syncSelect(s)); });

    // Điền sẵn từ tài khoản (nếu đã đăng nhập)
    const u = CN.user && CN.user.get();
    if (u) $$('[data-prefill]', form).forEach(el => { const k = el.getAttribute('data-prefill'); if (!el.value && u[k]) el.value = u[k]; });

    form.addEventListener('focusout', e => {
      const el = e.target; if (!el.name || !form.contains(el)) return;
      if ((el.value || '').trim() || el._touched) { el._touched = true; setErr(el, check(el)); }
    });
    const live = e => { const el = e.target; if (el.name && el.closest('.field.is-invalid')) setErr(el, check(el)); };
    form.addEventListener('input', live);
    form.addEventListener('change', live);

    form.addEventListener('submit', e => {
      e.preventDefault();
      if (btn.classList.contains('is-loading')) return;
      let first = null;
      fields().forEach(el => { el._touched = true; const m = check(el); setErr(el, m); if (m && !first) first = el; });
      if (first) { first.focus(); if (first.getBoundingClientRect().top < headerOffset()) scrollToEl(first.closest('.field') || first); return; }
      const data = {};
      fields().forEach(el => { data[el.name] = el.value.trim(); if (el.tagName === 'SELECT' && el.selectedIndex >= 0) data[el.name + 'Label'] = el.options[el.selectedIndex].text; });
      btn.classList.add('is-loading'); btn.setAttribute('aria-busy', 'true');
      const label = btn.textContent; btn.setAttribute('aria-label', 'Đang gửi');
      if (fs) fs.disabled = true;
      setTimeout(() => {
        btn.classList.remove('is-loading'); btn.removeAttribute('aria-busy'); btn.removeAttribute('aria-label'); btn.textContent = label;
        if (fs) fs.disabled = false;
        const key = form.getAttribute('data-store');
        if (key) { const l = CN.store.get(key, []); l.unshift(Object.assign({ at: new Date().toISOString() }, data)); CN.store.set(key, l.slice(0, 20)); }
        if (done) {
          $$('[data-fill]', done).forEach(el => { const k = el.getAttribute('data-fill'); el.textContent = data[k] || el.getAttribute('data-fallback') || ''; });
          form.hidden = true; done.hidden = false;
          done.focus({ preventScroll: true });
          const r = card.getBoundingClientRect();
          if (r.top < headerOffset() || r.top > window.innerHeight * 0.7) scrollToEl(card);
        }
        const ok = form.getAttribute('data-ok-toast');
        if (ok) CN.toast(ok);
      }, 1100);
    });

    if (done) $$('[data-form-again]', done).forEach(b => b.addEventListener('click', () => {
      form.reset();
      fields().forEach(el => { el._touched = false; setErr(el, ''); });
      $$('select', form).forEach(syncSelect);
      done.hidden = true; form.hidden = false;
      const f = fields()[0]; f && f.focus();
    }));
  }
  $$('form[data-validate]').forEach(initForm);

  /* ---------- Bấm nút cuộn tới form và đặt con trỏ ---------- */
  d.addEventListener('click', e => {
    const a = e.target.closest('[data-focus-target]'); if (!a) return;
    const t = $(a.getAttribute('data-focus-target')); if (!t) return;
    const holder = a.hash ? $(a.hash) : null;
    if (holder) { e.preventDefault(); history.replaceState(null, '', a.hash); scrollToEl(holder); }
    setTimeout(() => t.focus({ preventScroll: true }), reduce ? 0 : 520);
  });

  /* ---------- Chọn sẵn chủ đề cho form liên hệ ---------- */
  function setTopic(v) {
    const s = $('select[name="topic"]'); if (!s) return false;
    const o = Array.from(s.options).find(o => o.value === v); if (!o) return false;
    s.value = v; s.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-set-topic]'); if (!b) return;
    if (!setTopic(b.getAttribute('data-set-topic'))) return;
    e.preventDefault();
    const card = $('[data-form-card]'); const msg = $('textarea[name="message"]');
    if (card) { const form = $('form', card); const done = $('.form-done', card); if (form && form.hidden && done) { done.hidden = true; form.hidden = false; } scrollToEl(card); }
    if (msg) setTimeout(() => msg.focus({ preventScroll: true }), reduce ? 0 : 520);
  });
  const qTopic = CN.params().get('chu-de'); if (qTopic) setTopic(qTopic);

  /* ---------- Khối được trỏ tới bằng #hash: nháy nhẹ ---------- */
  function flash() {
    const id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
    const el = d.getElementById(id); if (!el || !el.hasAttribute('data-flash')) return;
    el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash');
  }
  window.addEventListener('hashchange', flash);
  if (location.hash) requestAnimationFrame(flash);
})();
