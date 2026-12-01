/* Đăng nhập để tiếp tục (Figma 377:5585). CN.requireLogin(lý do) mở hộp này và ghi lý do vào [data-login-reason].
   Đăng nhập ngay trong hộp (Google, Zalo hoặc email). Xong thì tự làm tiếp việc đang dở: bấm lại nút lưu, nút đặt chỗ...
   Nút kích hoạt có thể kèm data-login-title, data-login-submit để đổi tiêu đề và chữ trên nút. */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN) return;
  const { $, $$ } = CN;
  const ov = $('[data-overlay="login-required"]'); if (!ov) return;
  const form = $('[data-lr-form]', ov), submit = $('[data-lr-submit]', ov), reasonEl = $('[data-login-reason]', ov), titleEl = $('[data-lr-title]', ov);
  const email = $('#lr-email', ov), pass = $('#lr-pass', ov);
  const DEFAULT_REASON = reasonEl.textContent;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  let lastClick = null, lastAt = 0, pending = null, busy = false;

  /* Nhớ nút người dùng vừa bấm (chạy trước các xử lý khác) để làm tiếp sau khi đăng nhập */
  d.addEventListener('click', e => {
    const t = e.target.closest('button, a, [data-save], [role="button"]');
    if (t && !ov.contains(t)) { lastClick = t; lastAt = Date.now(); }
  }, true);
  d.addEventListener('submit', e => { if (!ov.contains(e.target)) { lastClick = e.submitter || $('[type="submit"]', e.target) || null; lastAt = Date.now(); } }, true);

  const here = () => (location.pathname.split('/').pop() || 'index.html') + location.search;
  function setField(input, ok) { const f = input.closest('.field'); f.classList.toggle('is-invalid', !ok); input.setAttribute('aria-invalid', ok ? 'false' : 'true'); }

  d.addEventListener('cn:overlay-open', e => {
    if (e.detail.id !== 'login-required') return;
    pending = Date.now() - lastAt < 2000 ? lastClick : null;
    const t = pending && pending.getAttribute ? pending : null;
    let title = 'Đăng nhập để tiếp tục', label = 'Đăng nhập';
    if (t && t.hasAttribute('data-save')) {
      const name = t.getAttribute('data-save-label');
      title = 'Đăng nhập để lưu' + (name ? ' ' + name : '');
      label = 'Đăng nhập và lưu';
      reasonEl.textContent = (/^craft:/.test(t.getAttribute('data-save')) ? 'Nghề' : 'Trải nghiệm') + ' bạn lưu nằm trong mục Đã lưu, mở được trên mọi thiết bị.';
    } else if (t && t.getAttribute('data-login-title')) {
      title = t.getAttribute('data-login-title');
      label = t.getAttribute('data-login-submit') || label;
    }
    titleEl.textContent = title;
    submit.textContent = label;
    $('[data-lr-next]', ov).value = here();
    $('[data-lr-signup]', ov).href = 'dang-ky.html?next=' + encodeURIComponent(here());
    $$('.field', ov).forEach(f => f.classList.remove('is-invalid'));
    pass.type = 'password'; const sh = $('[data-lr-show]', ov); sh.textContent = 'Hiện'; sh.setAttribute('aria-pressed', 'false');
  });
  d.addEventListener('cn:overlay-close', e => {
    if (e.detail.id !== 'login-required') return;
    setTimeout(() => { if (!ov.classList.contains('is-open')) reasonEl.textContent = DEFAULT_REASON; }, 400);
  });

  function finish(btn, patch) {
    btn.classList.add('is-loading'); busy = true;
    setTimeout(() => {
      const u = CN.user.login(patch);
      btn.classList.remove('is-loading'); busy = false;
      form.reset();
      const resume = pending && pending.isConnected ? pending : null;
      pending = null;
      CN.overlay.close('login-required');
      CN.toast('Đã đăng nhập. Chào ' + (u.name || 'bạn') + '!');
      if (resume) setTimeout(() => resume.click(), 380);
    }, 700);
  }

  $$('[data-lr-provider]', ov).forEach(b => b.addEventListener('click', () => { if (!busy) finish(b); }));
  $('[data-lr-show]', ov).addEventListener('click', e => {
    const show = pass.type === 'password';
    pass.type = show ? 'text' : 'password';
    e.currentTarget.textContent = show ? 'Ẩn' : 'Hiện';
    e.currentTarget.setAttribute('aria-pressed', String(show));
  });
  email.addEventListener('input', () => { if (email.closest('.field').classList.contains('is-invalid')) setField(email, EMAIL_RE.test(email.value.trim())); });
  pass.addEventListener('input', () => { if (pass.closest('.field').classList.contains('is-invalid')) setField(pass, pass.value.length >= 6); });
  email.addEventListener('blur', () => { if (email.value) setField(email, EMAIL_RE.test(email.value.trim())); });
  form.addEventListener('submit', e => {
    e.preventDefault(); if (busy) return;
    const okE = EMAIL_RE.test(email.value.trim()), okP = pass.value.length >= 6;
    setField(email, okE); setField(pass, okP);
    if (!okE) { email.focus(); return; }
    if (!okP) { pass.focus(); return; }
    finish(submit, { email: email.value.trim() });
  });
})();
