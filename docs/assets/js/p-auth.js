/* Chạm Nghề · Form đăng nhập, đăng ký, xác minh email, quên / đặt lại mật khẩu (Figma 374:4216 → 374:4608).
   CN.form: kiểm tra ô khi rời ô và khi gửi, báo lỗi dưới từng ô, nút gửi có trạng thái đang xử lý.
   Trang tài khoản (Cài đặt: đổi mật khẩu) cũng dùng CN.form nên file này nạp cả ở đó. */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN) return;
  const { $, $$, store, escapeHtml } = CN;
  const page = d.documentElement.getAttribute('data-page');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /* ---------------- Công cụ form ---------------- */
  const form = {
    wait,
    field: el => el.closest('.field'),
    setError(input, msg, shake) {
      const f = form.field(input); if (!f) return;
      const box = $('.ferr', f);
      if (box) $('[data-msg]', box).textContent = msg;
      f.classList.add('is-invalid');
      input.setAttribute('aria-invalid', 'true');
      if (shake) { f.classList.remove('is-shake'); void f.offsetWidth; f.classList.add('is-shake'); setTimeout(() => f.classList.remove('is-shake'), 400); }
    },
    clearError(input) {
      const f = form.field(input); if (!f) return;
      f.classList.remove('is-invalid');
      input.removeAttribute('aria-invalid');
    },
    loading(btn, on) {
      if (!btn) return;
      btn.classList.toggle('is-loading', !!on);
      if (on) btn.setAttribute('aria-busy', 'true'); else btn.removeAttribute('aria-busy');
    },
    email(v) { v = String(v || '').trim(); if (!v) return 'Bạn nhập email nhé.'; if (!EMAIL_RE.test(v)) return 'Email chưa đúng dạng, ví dụ: ten@gmail.com'; return ''; },
    password(v) { v = String(v || ''); if (!v) return 'Bạn đặt mật khẩu nhé.'; if (v.length < 8) return 'Mật khẩu cần ít nhất 8 ký tự.'; if (!/[A-Za-zÀ-ỹ]/.test(v) || !/\d/.test(v)) return 'Mật khẩu cần có cả chữ và số.'; return ''; },
    /* điểm mật khẩu 0–4: Yếu / Trung bình / Khá mạnh / Mạnh */
    score(v) {
      v = String(v || ''); if (!v) return 0;
      let s = 0;
      if (v.length >= 8) s++;
      if (/[A-Za-zÀ-ỹ]/.test(v) && /\d/.test(v)) s++;
      if (v.length >= 10) s++;
      if (/[^A-Za-z0-9À-ỹ]/.test(v) || (/[a-z]/.test(v) && /[A-Z]/.test(v))) s++;
      if (s < 2) return 1;
      return Math.min(4, s);
    },
    LEVELS: ['', 'Yếu', 'Trung bình', 'Khá mạnh', 'Mạnh'],
    /* rules: { name: fn(value, input) -> '' | 'lỗi' }; onSubmit(values, {btn}) trả Promise */
    bind(f, rules, onSubmit) {
      f.noValidate = true;
      const inputs = () => Object.keys(rules).map(n => f.elements[n]).filter(Boolean);
      const check = (inp, shake) => {
        const rule = rules[inp.name]; if (!rule) return true;
        const v = inp.type === 'checkbox' ? inp.checked : inp.value;
        const msg = rule(v, inp);
        if (msg) form.setError(inp, msg, shake); else form.clearError(inp);
        return !msg;
      };
      inputs().forEach(inp => {
        inp.addEventListener('blur', e => { if (e.relatedTarget && e.relatedTarget.type === 'submit' && f.contains(e.relatedTarget)) return; if (inp.type !== 'checkbox' && (inp.value || form.field(inp).classList.contains('is-invalid') || inp.dataset.touched)) check(inp); inp.dataset.touched = '1'; });
        inp.addEventListener(inp.type === 'checkbox' ? 'change' : 'input', () => { if (form.field(inp) && form.field(inp).classList.contains('is-invalid')) check(inp); });
      });
      f.addEventListener('submit', async e => {
        e.preventDefault();
        const btn = $('[type="submit"]', f);
        if (btn && btn.classList.contains('is-loading')) return;
        let first = null;
        inputs().forEach(inp => { if (!check(inp, true) && !first) first = inp; });
        if (first) { first.focus(); return; }
        const values = {}; inputs().forEach(inp => { values[inp.name] = inp.type === 'checkbox' ? inp.checked : inp.value.trim(); });
        if (f.elements.remember) values.remember = f.elements.remember.checked;
        form.loading(btn, true);
        try { await onSubmit(values, { btn, form: f }); } finally { form.loading(btn, false); }
      });
    },
    /* nút Hiện/Ẩn mật khẩu */
    pwToggles(root) {
      $$('.pw-toggle', root || d).forEach(b => {
        if (b.dataset.bound) return; b.dataset.bound = '1';
        b.addEventListener('click', () => {
          const inp = b.parentElement.querySelector('input');
          const show = inp.type === 'password';
          const pos = inp.selectionStart;
          inp.type = show ? 'text' : 'password';
          b.textContent = show ? 'Ẩn' : 'Hiện';
          b.setAttribute('aria-pressed', show ? 'true' : 'false');
          b.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
          inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (e) {}
        });
      });
    },
    /* thanh độ mạnh + danh sách điều kiện */
    meter(input, meterEl, rulesEl) {
      const label = $('.meter__label', meterEl);
      const upd = () => {
        const v = input.value, lv = v ? form.score(v) : 0;
        meterEl.setAttribute('data-level', lv);
        label.textContent = form.LEVELS[lv];
        if (rulesEl) {
          const r1 = $('[data-rule="len"]', rulesEl), r2 = $('[data-rule="mix"]', rulesEl);
          r1 && r1.classList.toggle('is-ok', v.length >= 8);
          r2 && r2.classList.toggle('is-ok', /[A-Za-zÀ-ỹ]/.test(v) && /\d/.test(v));
        }
      };
      input.addEventListener('input', upd); upd();
    },
    /* đếm ngược (giây) trên một nút/link; xong thì gọi onDone */
    countdown(el, secs, fmt, onDone) {
      clearInterval(el._cd);
      let left = secs;
      const tick = () => {
        if (left <= 0) { clearInterval(el._cd); onDone && onDone(); return; }
        el.textContent = fmt(left); left--;
      };
      tick(); el._cd = setInterval(tick, 1000);
    },
    mmss: s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'),
    /* ảnh đại diện chữ cái đầu (tài khoản mới, hoặc khi xóa ảnh) */
    initialsAvatar(name) {
      const p = String(name || 'Bạn').trim().split(/\s+/);
      const t = ((p.length > 1 ? p[p.length - 2][0] : '') + p[p.length - 1][0]).toUpperCase();
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#ffe2d3"/><text x="48" y="50" text-anchor="middle" dominant-baseline="central" font-family="Be Vietnam Pro, Segoe UI, sans-serif" font-size="36" font-weight="600" fill="#a53712">' + t + '</text></svg>';
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    },
    /* ?next=: chỉ nhận tên trang nội bộ (vd. chuyen-di hoặc chuyen-di.html?id=1) */
    safeNext(raw) {
      const n = String(raw || '').trim();
      if (!/^[a-z0-9][a-z0-9-]*(\.html)?([?#][^\s]*)?$/i.test(n) || /\/\/|:|\\/.test(n)) return '';
      const m = n.match(/^([a-z0-9-]+)(\.html)?(.*)$/i);
      const slug = m[1].toLowerCase();
      if (/^(dang-nhap|dang-ky|xac-minh-email|quen-mat-khau|dat-lai-mat-khau)$/.test(slug)) return '';
      return slug + '.html' + (m[3] || '');
    },
  };
  CN.form = form;

  /* ---------------- Đăng nhập chung ---------------- */
  const fails = {
    all() { return store.get('authFails', {}); },
    get(email) { return fails.all()[String(email || '').trim().toLowerCase()] || { n: 0, until: 0 }; },
    set(email, v) { const a = fails.all(); a[String(email).trim().toLowerCase()] = v; store.set('authFails', a); },
    clear(email) { const a = fails.all(); delete a[String(email).trim().toLowerCase()]; store.set('authFails', a); },
  };
  const MAX = 5, LOCK_MS = 15 * 60 * 1000;
  const goNext = () => { location.href = form.safeNext(CN.params().get('next')) || 'index.html'; };
  const firstName = n => { const p = String(n || '').trim().split(/\s+/); return p.length >= 3 ? p.slice(-2).join(' ') : p.join(' '); };
  function signIn(profile, remember) {
    store.set('remember', remember !== false);
    try { sessionStorage.setItem('cn.alive', '1'); } catch (e) {}
    return CN.user.login(profile);
  }
  /* Google / Zalo: đăng nhập tài khoản mẫu */
  function bindSocial(root) {
    $$('[data-social]', root).forEach(b => b.addEventListener('click', async () => {
      if (b.classList.contains('is-loading')) return;
      form.loading(b, true);
      await wait(800);
      const via = b.getAttribute('data-social');
      const p = (CN.accounts && CN.accounts.profileOf('minhanh@gmail.com')) || { name: 'Minh Anh', email: 'minhanh@gmail.com' };
      signIn(Object.assign({}, p, { via }), true);
      CN.flash('Đã đăng nhập bằng ' + (via === 'zalo' ? 'Zalo' : 'Google') + '. Chào ' + firstName(p.name) + '!');
      goNext();
    }));
  }

  /* ---------------- 6.1 Đăng nhập ---------------- */
  function initLogin() {
    const f = $('[data-login]'); if (!f) return;
    const P = CN.params();
    const emailI = f.elements.email, pwI = f.elements.password;
    const banner = $('[data-lock]'), submit = $('[type="submit"]', f);
    const msg = $('[data-auth-msg]');
    const pre = P.get('email') || (store.get('lastEmail', '') || '');
    if (pre) { emailI.value = pre; }
    if (CN.user.isIn() && !P.get('next')) {
      const u = CN.user.get();
      msg.innerHTML = 'Bạn đang đăng nhập với <b>' + escapeHtml(u.email || '') + '</b>. <a class="tlink" href="index.html">Về trang chủ</a>';
    }
    let lockTimer = null;
    function showLock() {
      const st = fails.get(emailI.value);
      const locked = st.until && st.until > Date.now();
      clearInterval(lockTimer);
      if (!locked) {
        if (!banner.hidden) { banner.hidden = true; }
        submit.classList.remove('btn-dis'); submit.classList.add('btn-primary'); submit.textContent = 'Đăng nhập'; submit.removeAttribute('aria-disabled');
        return false;
      }
      if (banner.hidden) { banner.hidden = false; banner.classList.remove('swap-in'); void banner.offsetWidth; banner.classList.add('swap-in'); }
      $('[data-lock-reset]', banner).href = 'quen-mat-khau.html?email=' + encodeURIComponent(emailI.value.trim());
      submit.classList.add('btn-dis'); submit.classList.remove('btn-primary'); submit.setAttribute('aria-disabled', 'true');
      const tick = () => {
        const left = Math.ceil((st.until - Date.now()) / 1000);
        if (left <= 0) { clearInterval(lockTimer); fails.clear(emailI.value); showLock(); CN.toast('Bạn có thể đăng nhập lại rồi.'); return; }
        submit.textContent = 'Thử lại sau ' + form.mmss(left);
      };
      tick(); lockTimer = setInterval(tick, 1000);
      return true;
    }
    emailI.addEventListener('input', () => { showLock(); form.clearError(pwI); });
    // "Quên mật khẩu?" mang theo email đang nhập
    const forgot = $('[data-forgot]');
    forgot && forgot.addEventListener('click', () => { const v = emailI.value.trim(); if (v) forgot.href = 'quen-mat-khau.html?email=' + encodeURIComponent(v); });

    form.bind(f, {
      email: v => form.email(v),
      password: v => (v ? '' : 'Bạn nhập mật khẩu nhé.'),
    }, async (v) => {
      if (showLock()) return;
      await wait(750);
      const acc = CN.accounts && CN.accounts.find(v.email);
      if (acc && acc.password === v.password) {
        fails.clear(v.email);
        store.set('lastEmail', v.email);
        const prof = CN.accounts.profileOf(v.email);
        signIn(prof, v.remember);
        CN.flash('Chào ' + firstName(prof.name) + ', bạn đã đăng nhập.');
        goNext();
        await wait(2000);
        return;
      }
      const st = fails.get(v.email);
      st.n = (st.n || 0) + 1;
      if (st.n >= MAX) { st.until = Date.now() + LOCK_MS; fails.set(v.email, st); form.clearError(pwI); showLock(); $('[data-lock-reset]', banner).focus(); return; }
      fails.set(v.email, st);
      const left = MAX - st.n;
      form.setError(pwI, 'Email hoặc mật khẩu chưa đúng. Bạn còn ' + left + ' lần thử.', true);
      pwI.select();
      pwI.focus();
    });
    showLock();
    if (pre && !CN.user.isIn()) setTimeout(() => pwI.focus(), 60);
  }

  /* ---------------- 6.2 Đăng ký ---------------- */
  function initSignup() {
    const f = $('[data-signup]'); if (!f) return;
    const P = CN.params();
    if (P.get('email')) f.elements.email.value = P.get('email');
    const exists = $('[data-exists]');
    const emailI = f.elements.email;
    const hint = $('[data-pw-hint]');
    f.elements.password.addEventListener('input', () => hint && hint.classList.toggle('is-ok', !form.password(f.elements.password.value)));
    const checkExists = () => {
      const has = !form.email(emailI.value) && CN.accounts && CN.accounts.find(emailI.value);
      exists.hidden = !has;
      if (has) $('a', exists).href = 'dang-nhap.html?email=' + encodeURIComponent(emailI.value.trim()) + (P.get('next') ? '&next=' + encodeURIComponent(P.get('next')) : '');
      return has;
    };
    emailI.addEventListener('input', () => { if (!exists.hidden) checkExists(); });
    form.bind(f, {
      name: v => { v = String(v || '').trim(); if (!v) return 'Bạn nhập họ và tên nhé.'; if (v.length < 2) return 'Tên ngắn quá, bạn xem lại nhé.'; return ''; },
      email: v => { const m = form.email(v); if (m) return m; if (CN.accounts && CN.accounts.find(v)) { setTimeout(checkExists); return 'Email này đã có tài khoản.'; } exists.hidden = true; return ''; },
      password: v => form.password(v),
      terms: v => (v ? '' : 'Bạn cần đồng ý với điều khoản để tạo tài khoản.'),
    }, async (v) => {
      await wait(850);
      if (CN.accounts.find(v.email)) { form.setError(emailI, 'Email này đã có tài khoản.', true); checkExists(); emailI.focus(); return; }
      CN.accounts.add({ name: v.name, email: v.email, password: v.password, verified: false });
      store.set('pendingVerify', { name: v.name, email: v.email.toLowerCase(), next: P.get('next') || '' });
      location.href = 'xac-minh-email.html';
      await wait(2000);
    });
  }

  /* ---------------- 6.2.1 Xác minh email ---------------- */
  function initVerify() {
    const f = $('[data-verify]'); if (!f) return;
    const pend = store.get('pendingVerify', null) || {};
    const email = CN.params().get('email') || pend.email || '';
    $$('[data-v-email]').forEach(el => { el.textContent = email || 'email của bạn'; });
    const change = $('[data-change-email]');
    if (change) change.href = 'dang-ky.html' + (email ? '?email=' + encodeURIComponent(email) : '');
    const boxes = $$('.otp input', f), otp = $('.otp', f), msg = $('[data-otp-msg]');
    const val = () => boxes.map(b => b.value).join('');
    const setErr = t => { msg.textContent = t || ''; f.classList.toggle('is-err', !!t); };
    const fillFrom = (i, str) => {
      const digits = String(str).replace(/\D/g, '').slice(0, 6 - i).split('');
      digits.forEach((c, k) => { boxes[i + k].value = c; boxes[i + k].classList.remove('is-filled'); void boxes[i + k].offsetWidth; boxes[i + k].classList.add('is-filled'); });
      const next = Math.min(i + digits.length, 5);
      boxes[next].focus();
      if (val().length === 6) setTimeout(() => f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { cancelable: true })), 120);
    };
    boxes.forEach((b, i) => {
      b.addEventListener('input', e => {
        otp.classList.remove('is-bad'); setErr('');
        const v = b.value.replace(/\D/g, '');
        if (!v) { b.value = ''; return; }
        if (v.length > 1) { b.value = ''; fillFrom(i, v); return; }
        b.value = v; b.classList.remove('is-filled'); void b.offsetWidth; b.classList.add('is-filled');
        if (i < 5) boxes[i + 1].focus();
        else if (val().length === 6) setTimeout(() => f.requestSubmit ? f.requestSubmit() : null, 120);
      });
      b.addEventListener('keydown', e => {
        if (e.key === 'Backspace' && !b.value && i > 0) { e.preventDefault(); boxes[i - 1].value = ''; boxes[i - 1].focus(); }
        else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); boxes[i - 1].focus(); }
        else if (e.key === 'ArrowRight' && i < 5) { e.preventDefault(); boxes[i + 1].focus(); }
      });
      b.addEventListener('focus', () => setTimeout(() => { if (d.activeElement === b) b.select(); }, 0));
      b.addEventListener('paste', e => {
        const t = (e.clipboardData || window.clipboardData).getData('text');
        if (!t) return; e.preventDefault(); otp.classList.remove('is-bad'); setErr('');
        fillFrom(t.replace(/\D/g, '').length >= 6 ? 0 : i, t);
      });
    });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = $('[type="submit"]', f);
      if (btn.classList.contains('is-loading')) return;
      const code = val();
      if (code.length < 6) { setErr('Bạn nhập đủ 6 số nhé.'); otp.classList.add('is-bad'); boxes[code.length].focus(); return; }
      form.loading(btn, true);
      await wait(800);
      if (code === '000000') {
        form.loading(btn, false);
        otp.classList.remove('is-shake'); void otp.offsetWidth;
        otp.classList.add('is-bad', 'is-shake'); setErr('Mã chưa đúng. Bạn xem lại thư mới nhất nhé.');
        setTimeout(() => otp.classList.remove('is-shake'), 400);
        boxes.forEach(b => { b.value = ''; }); boxes[0].focus();
        return;
      }
      otp.classList.add('is-good');
      const acc = email && CN.accounts && CN.accounts.find(email);
      if (acc) CN.accounts.update(email, { verified: true });
      const prof = (acc && CN.accounts.profileOf(email)) || { name: pend.name || 'Bạn', email };
      await wait(450);
      signIn(Object.assign({ joined: new Date(2026, 11, 1) > new Date() ? '2026-12' : new Date().toISOString().slice(0, 7), avatar: form.initialsAvatar(prof.name) }, prof), true);
      store.set('pendingVerify', null);
      const next = form.safeNext(pend.next);
      location.href = (next || 'index.html') + (next && next.includes('?') ? '&' : '?') + 'welcome=1';
    });
    // Gửi lại mã sau 60 giây
    const resend = $('[data-resend]');
    const arm = () => {
      resend.setAttribute('aria-disabled', 'true');
      form.countdown(resend, 60, s => 'Gửi lại sau ' + form.mmss(s), () => { resend.textContent = 'Gửi lại'; resend.removeAttribute('aria-disabled'); });
    };
    resend.addEventListener('click', async () => {
      if (resend.getAttribute('aria-disabled') === 'true') return;
      resend.textContent = 'Đang gửi…'; resend.setAttribute('aria-disabled', 'true');
      await wait(700);
      CN.toast('Đã gửi mã mới tới ' + (email || 'email của bạn') + '.');
      boxes.forEach(b => { b.value = ''; }); otp.classList.remove('is-bad'); setErr(''); boxes[0].focus();
      arm();
    });
    arm();
    setTimeout(() => boxes[0].focus(), 80);
  }

  /* ---------------- 6.1.1 Quên mật khẩu ---------------- */
  function initForgot() {
    const f = $('[data-forgot-form]'); if (!f) return;
    const P = CN.params();
    if (P.get('email')) f.elements.email.value = P.get('email');
    const sent = $('[data-sent]'), ask = $('[data-ask]');
    const resend = $('[data-resend]');
    let email = '';
    const arm = () => {
      resend.setAttribute('aria-disabled', 'true');
      form.countdown(resend, 60, s => 'Gửi lại sau ' + form.mmss(s), () => { resend.textContent = 'Gửi lại'; resend.removeAttribute('aria-disabled'); });
    };
    function showSent() {
      $$('[data-sent-email]').forEach(el => { el.textContent = email; });
      const gmail = /@(gmail|googlemail)\.com$/i.test(email);
      const open = $('[data-open-mail]');
      open.textContent = gmail ? 'Mở Gmail' : 'Mở hộp thư';
      open.href = gmail ? 'https://mail.google.com/mail/u/0/#search/from%3Achamnghe' : 'mailto:' + email;
      if (gmail) { open.target = '_blank'; open.rel = 'noopener'; } else { open.removeAttribute('target'); }
      $('[data-reset-link]').href = 'dat-lai-mat-khau.html?email=' + encodeURIComponent(email);
      ask.hidden = true; sent.hidden = false; sent.classList.remove('swap-in'); void sent.offsetWidth; sent.classList.add('swap-in');
      arm();
      $('[data-sent-note]').focus({ preventScroll: true });
    }
    form.bind(f, { email: v => form.email(v) }, async v => {
      await wait(800);
      email = v.email.toLowerCase();
      store.set('reset', { email, at: Date.now() });
      showSent();
    });
    resend.addEventListener('click', async () => {
      if (resend.getAttribute('aria-disabled') === 'true') return;
      resend.textContent = 'Đang gửi…'; resend.setAttribute('aria-disabled', 'true');
      await wait(700);
      CN.toast('Đã gửi lại liên kết tới ' + email + '.');
      arm();
    });
    $('[data-use-other]').addEventListener('click', () => {
      clearInterval(resend._cd);
      sent.hidden = true; ask.hidden = false; ask.classList.remove('swap-in'); void ask.offsetWidth; ask.classList.add('swap-in');
      f.elements.email.focus(); f.elements.email.select();
    });
  }

  /* ---------------- 6.1.2 Đặt lại mật khẩu ---------------- */
  function initReset() {
    const f = $('[data-reset]'); if (!f) return;
    const P = CN.params();
    const r = store.get('reset', null);
    const email = (P.get('email') || (r && r.email) || '').toLowerCase();
    const who = $('[data-reset-email]');
    if (email) who.textContent = email; else $('[data-reset-lead]').textContent = 'Đặt mật khẩu mới cho tài khoản của bạn.';
    form.meter(f.elements.password, $('.meter', f), $('.rules', f));
    form.bind(f, {
      password: v => form.password(v),
      confirm: (v, inp) => { if (!v) return 'Bạn nhập lại mật khẩu nhé.'; if (v !== f.elements.password.value) return 'Mật khẩu nhập lại chưa khớp.'; return ''; },
    }, async v => {
      await wait(850);
      if (email && CN.accounts) {
        if (CN.accounts.find(email)) CN.accounts.update(email, { password: v.password, pwChangedAt: Date.now() });
        else CN.accounts.add({ name: email.split('@')[0], email, password: v.password, verified: true });
        fails.clear(email);
      }
      store.set('reset', null);
      CN.flash('Đã đổi mật khẩu. Bạn đăng nhập bằng mật khẩu mới nhé.');
      location.href = 'dang-nhap.html' + (email ? '?email=' + encodeURIComponent(email) : '');
      await wait(2000);
    });
    f.elements.password.addEventListener('input', () => { const c = f.elements.confirm; if (c.value && form.field(c).classList.contains('is-invalid')) { if (c.value === f.elements.password.value) form.clearError(c); } });
  }

  d.addEventListener('DOMContentLoaded', () => {
    form.pwToggles();
    bindSocial(d);
    if (page === 'dang-nhap') initLogin();
    if (page === 'dang-ky') initSignup();
    if (page === 'xac-minh-email') initVerify();
    if (page === 'quen-mat-khau') initForgot();
    if (page === 'dat-lai-mat-khau') initReset();
  });
})();
