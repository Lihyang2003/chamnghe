/* Trang Xác nhận đặt chỗ (Figma 363:4708). Đọc ?id=&date=&time=&guests= (mặc định gom-mang-thit, 5/12, 7:30, 2 người).
   Đổi ngày giờ, số người ngay trên trang; điền sẵn thông tin từ tài khoản; kiểm lỗi từng ô; gửi xong lưu vào CN.bookings
   rồi sang dat-cho-thanh-cong.html?code=… */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN || !CN.xp) return;
  const { $, $$, money } = CN;
  const esc = CN.escapeHtml;
  const X = CN.xp, D = CN.data;
  const root = $('[data-dc]'); if (!root) return;
  const p = CN.params();
  const x = D.findExperience(p.get('id')) || D.findExperience('gom-mang-thit');
  const sessions = X.sessionsOf(x);
  const maxFor = s => Math.max(1, Math.min(s.seats, x.groupMax));
  const isLo = /^lò/.test(x.placeShort || '');
  const capFirst = s => s.charAt(0).toUpperCase() + s.slice(1);

  let s = X.findSession(x, p.get('date') || '2026-12-05', p.get('time') || '7:30');
  if (!s || s.seats < 1) s = sessions.find(v => v.seats > 0) || sessions[0];
  let guests = Math.max(1, Math.min(maxFor(s), parseInt(p.get('guests'), 10) || 2));

  /* ---------- Chữ theo từng nơi ---------- */
  d.title = 'Xác nhận đặt chỗ: ' + x.title + ' · Chạm Nghề';
  $('[data-note-title]').textContent = 'Ghi chú cho ' + x.hostShort;
  $('[data-venue]').textContent = x.placeShort || x.place;
  $('[data-phone-hint]').textContent = (isLo ? 'Lò' : capFirst(x.hostShort)) + ' gọi số này nếu trời mưa hoặc cần đổi giờ.';
  $('[data-pay-title]').textContent = 'Trả tại ' + (isLo ? 'lò' : 'chỗ') + ' sau buổi làm';
  $('[data-pay-sub]').textContent = 'Tiền mặt hoặc chuyển khoản cho ' + x.hostShort + ' khi xong buổi.';
  if (!x.price) { $('[data-pay]').hidden = true; $('[data-pay-divider]').hidden = true; }

  /* ---------- Tóm tắt bên phải ---------- */
  const when = () => CN.fmtDate(s.date) + ' · ' + s.time + ' – ' + s.end;
  function sync() {
    const total = x.price * guests;
    $('[data-v-when]').textContent = when();
    $('[data-v-guests]').textContent = guests + ' người';
    $('[data-back]').href = 'trai-nghiem-chi-tiet.html?id=' + x.id + '&date=' + s.date + '&time=' + encodeURIComponent(s.time) + '&guests=' + guests;
    $('[data-sum]').innerHTML =
      '<div class="media dc-sum__img"><img src="' + x.img + '" alt="' + esc(x.alt || x.title) + '" width="760" height="400"></div>' +
      '<h2 class="dc-sum__title" id="dc-sum-title">' + esc(x.title) + '</h2>' +
      '<p class="dc-sum__sub">' + esc(x.host + ' · ' + x.place) + '</p>' +
      '<hr class="divider">' +
      '<dl class="dc-sum__rows"><div><dt>Ngày</dt><dd data-flash>' + esc(CN.fmtDate(s.date) + '/' + s.date.slice(0, 4)) + '</dd></div>' +
        '<div><dt>Giờ</dt><dd data-flash>' + esc(s.time + ' – ' + s.end) + '</dd></div>' +
        '<div><dt>Số người</dt><dd data-flash>' + guests + '</dd></div></dl>' +
      '<hr class="divider">' +
      '<dl class="dc-sum__rows"><div><dt>' + (x.price ? money(x.price) + ' × ' + guests : guests + ' người') + '</dt><dd>' + money(total) + '</dd></div>' +
        '<div><dt>Phí đặt qua Chạm Nghề</dt><dd>0đ</dd></div>' +
        '<div class="dc-sum__total"><dt>Tổng</dt><dd data-total>' + (x.price ? money(total) : 'Miễn phí') + '</dd></div></dl>' +
      '<p class="dc-sum__note"><span class="i i-clock"></span><span>' + esc(X.cancelLine(x, s)) + '</span></p>';
    try { history.replaceState(null, '', location.pathname + '?id=' + x.id + '&date=' + s.date + '&time=' + encodeURIComponent(s.time) + '&guests=' + guests); } catch (e) {}
  }
  function flash() { const t = $('[data-total]'); if (t) { t.classList.remove('is-bump'); void t.offsetWidth; t.classList.add('is-bump'); } }

  /* ---------- Đổi ngày giờ, số người ngay trên trang ---------- */
  function panelWhen() {
    const dates = Array.from(new Set(sessions.map(v => v.date)));
    const day = sessions.filter(v => v.date === s.date);
    return '<div class="xd-dates" role="radiogroup" aria-label="Chọn ngày">' + dates.map(v => {
        const open = sessions.some(o => o.date === v && o.seats > 0), on = v === s.date;
        return '<button type="button" class="xd-date" role="radio" aria-checked="' + on + '" data-date="' + v + '"' + (open ? '' : ' disabled') + ' aria-label="' + esc(CN.fmtDate(v)) + '"><small>' + CN.fmtDate(v, 'short').split(',')[0] + '</small><b>' + CN.fmtDate(v, 'short').split(', ')[1] + '</b></button>';
      }).join('') + '</div>' +
      '<div class="xd-times" role="radiogroup" aria-label="Chọn giờ">' + day.map(v => '<button type="button" class="xd-time" role="radio" aria-checked="' + (v === s) + '" data-time="' + esc(v.time) + '"' + (v.seats < 1 ? ' disabled' : '') + '><span class="xd-radio" aria-hidden="true"></span><b>' + esc(v.time + ' – ' + v.end) + '</b><span class="xd-time__seats">' + esc(x.seatsLabel || 'Còn ' + v.seats + ' chỗ') + '</span></button>').join('') + '</div>' +
      '<div class="dc-edit__foot"><button type="button" class="btn btn-outline btn--40" data-done="when">Xong</button></div>';
  }
  function panelGuests() {
    const max = maxFor(s);
    return '<div class="xd-guests"><p class="dc-row__label">Bao nhiêu người đi?</p><div class="stepper xd-stepper" role="group" aria-label="Số người">' +
      '<button type="button" data-g="-1" aria-label="Bớt một người"' + (guests <= 1 ? ' disabled' : '') + '><span class="i i-minus"></span></button><output aria-live="polite">' + guests + '</output>' +
      '<button type="button" data-g="1" aria-label="Thêm một người"' + (guests >= max ? ' disabled' : '') + '><span class="i i-plus"></span></button></div></div>' +
      (guests >= max ? '<p class="xd-hint">' + (s.seats > x.groupMax ? 'Nhóm tối đa ' + x.groupMax + ' người.' : 'Buổi này chỉ còn ' + s.seats + ' chỗ.') + '</p>' : '') +
      '<div class="dc-edit__foot"><button type="button" class="btn btn-outline btn--40" data-done="guests">Xong</button></div>';
  }
  function renderPanel(k, focusSel) {
    const body = $('[data-panel-body="' + k + '"]');
    body.innerHTML = k === 'when' ? panelWhen() : panelGuests();
    if (focusSel) { const f = $(focusSel, body); (f && !f.disabled ? f : $('button:not([disabled])', body)).focus({ preventScroll: true }); }
  }
  function toggle(k, open) {
    const btn = $('[data-edit="' + k + '"]'), panel = $('[data-panel="' + k + '"]');
    open = open === undefined ? btn.getAttribute('aria-expanded') !== 'true' : open;
    if (open) renderPanel(k);
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Đóng' : 'Đổi';
    panel.classList.toggle('is-open', open);
    if (open) setTimeout(() => { const f = $('[aria-checked="true"], button:not([disabled])', panel); f && f.focus({ preventScroll: true }); }, 60);
    else btn.focus({ preventScroll: true });
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.edit) { toggle(b.dataset.edit); return; }
    if (b.dataset.done) { toggle(b.dataset.done, false); return; }
    if (b.dataset.date && b.dataset.date !== s.date) {
      const day = sessions.filter(v => v.date === b.dataset.date && v.seats > 0);
      s = day.find(v => v.time === s.time) || day[0];
      const before = guests; guests = Math.min(guests, maxFor(s));
      renderPanel('when', '[data-date="' + b.dataset.date + '"]'); sync(); flash();
      if (guests < before) CN.toast('Buổi này còn ' + s.seats + ' chỗ, đã chỉnh còn ' + guests + ' người');
      return;
    }
    if (b.dataset.time && b.dataset.time !== s.time) {
      s = sessions.find(v => v.date === s.date && v.time === b.dataset.time);
      const before = guests; guests = Math.min(guests, maxFor(s));
      renderPanel('when', '[data-time="' + b.dataset.time + '"]'); sync(); flash();
      if (guests < before) CN.toast('Buổi này còn ' + s.seats + ' chỗ, đã chỉnh còn ' + guests + ' người');
      return;
    }
    if (b.dataset.g) {
      guests = Math.max(1, Math.min(maxFor(s), guests + Number(b.dataset.g)));
      const edge = guests <= 1 || guests >= maxFor(s);
      renderPanel('guests', '[data-g="' + (edge ? -Number(b.dataset.g) : b.dataset.g) + '"]'); sync(); flash();
    }
  });

  /* ---------- Biểu mẫu ---------- */
  const form = $('[data-form]'), submit = $('[data-submit]');
  const f = { name: $('#dc-name'), phone: $('#dc-phone'), email: $('#dc-email'), note: $('#dc-note') };
  const digits = v => v.replace(/[\s.\-()]/g, '').replace(/^\+84/, '0');
  const RULES = {
    name: v => v.trim().length >= 2 && /\p{L}/u.test(v),
    phone: v => /^0\d{9}$/.test(digits(v)),
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
  };
  const fmtPhone = v => { const n = digits(v); return /^0\d{9}$/.test(n) ? n.slice(0, 4) + ' ' + n.slice(4, 7) + ' ' + n.slice(7) : v; };
  function check(k) {
    const ok = RULES[k](f[k].value);
    f[k].closest('.field').classList.toggle('is-invalid', !ok);
    f[k].setAttribute('aria-invalid', String(!ok));
    return ok;
  }
  Object.keys(RULES).forEach(k => {
    f[k].addEventListener('blur', () => { if (k === 'phone' && RULES.phone(f.phone.value)) f.phone.value = fmtPhone(f.phone.value); if (f[k].value.trim()) check(k); });
    f[k].addEventListener('input', () => { if (f[k].closest('.field').classList.contains('is-invalid')) check(k); });
  });
  const count = $('[data-note-count]');
  f.note.addEventListener('input', () => { count.textContent = f.note.value.length + '/300'; count.classList.toggle('is-near', f.note.value.length > 260); });

  function prefill() {
    const u = CN.user.get(); if (!u) return;
    if (!f.name.value) f.name.value = u.fullName || u.name || '';
    if (!f.email.value) f.email.value = u.email || '';
    if (!f.phone.value && u.phone) f.phone.value = fmtPhone(u.phone);
  }
  prefill();
  d.addEventListener('cn:auth', prefill);

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (submit.classList.contains('is-loading')) return;
    const bad = Object.keys(RULES).filter(k => !check(k));
    if (bad.length) {
      const first = f[bad[0]];
      first.focus({ preventScroll: true });
      first.closest('.field').scrollIntoView({ behavior: 'smooth', block: 'center' });
      CN.toast(bad.length > 1 ? 'Còn ' + bad.length + ' ô cần sửa trước khi xác nhận' : 'Còn một ô cần sửa trước khi xác nhận', { type: 'error' });
      return;
    }
    if (!CN.requireLogin('Chỗ bạn đặt nằm trong mục Chuyến đi của tôi, xem lại được trên mọi thiết bị.')) return;
    submit.classList.add('is-loading');
    $$('input, textarea, button', form).forEach(el => { if (el !== submit) el.disabled = true; });
    const pay = x.price ? (form.querySelector('input[name="pay"]:checked') || {}).value || 'tai-cho' : 'mien-phi';
    setTimeout(() => {
      const dd = s.date.slice(8, 10) + s.date.slice(5, 7);
      const code = 'CN-' + dd + '-' + String(Math.floor(1000 + Math.random() * 9000));
      const phone = fmtPhone(f.phone.value.trim());
      CN.bookings.add({
        code, id: x.id, title: x.title, date: s.date, time: s.time, end: s.end, guests, total: x.price * guests,
        place: x.addressShort || x.place, img: x.img, status: 'upcoming', createdAt: new Date().toISOString(),
        name: f.name.value.trim(), phone, email: f.email.value.trim(), note: f.note.value.trim(), pay,
        remind: form.querySelector('input[name="remind"]').checked, host: x.hostShort, placeShort: x.placeShort,
      });
      CN.user.update({ phone });
      location.href = 'dat-cho-thanh-cong.html?code=' + encodeURIComponent(code);
    }, 1100);
  });

  sync();
})();
