/* Trang Đặt chỗ thành công (Figma 363:4932). Đọc ?code= trong CN.bookings; không có thì hiện buổi mẫu trong thiết kế.
   Sao chép mã, Thêm vào lịch (tải file .ics tạo ngay trên máy), Chỉ đường (Google Maps), Hủy chỗ (hỏi lại rồi cập nhật). */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN || !CN.xp) return;
  const { $, money } = CN;
  const esc = CN.escapeHtml;
  const X = CN.xp, D = CN.data;
  const root = $('[data-ok]'); if (!root) return;

  const code = CN.params().get('code');
  let b = code && CN.bookings.list().find(v => v.code === code);
  const demo = !b;
  if (!b) {
    const g = D.findExperience('gom-mang-thit'), s = g.sessions[0];
    b = { code: 'CN-0512-4827', id: g.id, title: g.title, date: s.date, time: s.time, end: s.end, guests: 2, total: g.price * 2, place: g.addressShort, img: g.img, status: 'upcoming', email: 'minhanh@email.com', phone: '0901 234 567', pay: 'tai-cho' };
  }
  const x = D.findExperience(b.id) || {};
  const isLo = /^lò/.test(x.placeShort || '');
  const capFirst = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
  const hour = parseInt(String(b.time).split(':')[0], 10);
  const part = hour < 11 ? 'sáng' : hour < 13 ? 'trưa' : hour < 18 ? 'chiều' : 'tối';
  const dayWord = CN.fmtDate(b.date, 'day').replace(/^Thứ/, 'thứ');

  /* ---------- Nội dung ---------- */
  function render() {
    const cancelled = b.status === 'cancelled';
    root.classList.toggle('is-cancelled', cancelled);
    d.title = (cancelled ? 'Đã hủy chỗ' : 'Đặt chỗ thành công') + ' · ' + b.code + ' · Chạm Nghề';
    $('[data-ok-title]').textContent = cancelled ? 'Bạn đã hủy chỗ này' : 'Bạn đã có chỗ ' + part + ' ' + dayWord;
    const contact = [b.email, b.phone ? 'Zalo ' + b.phone : ''].filter(Boolean).join(' và ');
    $('[data-ok-lead]').textContent = cancelled
      ? 'Mã ' + b.code + ' không còn dùng được. Khi nào rảnh, bạn đặt lại buổi khác nhé.'
      : 'Mã đặt chỗ và địa chỉ ' + (isLo ? 'lò ' : '') + 'đã gửi tới ' + (contact || 'email của bạn') + '. ' + capFirst(x.hostShort || 'Nghệ nhân') + ' cũng đã nhận được tên nhóm bạn.';
    const badge = $('[data-ok-badge]'); badge.innerHTML = '<span class="i ' + (cancelled ? 'i-x' : 'i-check') + '"></span>';
    $('[data-ok-code]').textContent = b.code;
    $('[data-ok-img]').src = b.img || x.img;
    $('[data-ok-name]').textContent = b.title;
    root.querySelectorAll('[data-ok-link]').forEach(a => { a.href = 'trai-nghiem-chi-tiet.html?id=' + b.id + '&date=' + b.date + '&time=' + encodeURIComponent(b.time) + '&guests=' + b.guests; });
    $('[data-ok-when]').textContent = CN.fmtDate(b.date) + ' · ' + b.time + ' – ' + b.end + ' · ' + b.guests + ' người';
    $('[data-ok-place]').textContent = b.place;
    $('[data-ok-pay]').textContent = cancelled ? 'Đã hủy, không mất phí'
      : !b.total ? 'Miễn phí, chỉ cần đến đúng giờ'
      : (b.pay === 'chuyen-khoan' ? 'Chuyển khoản trước: ' : 'Trả tại ' + (isLo ? 'lò' : 'chỗ') + ' sau buổi làm: ') + money(b.total);
    $('[data-ok-map]').href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(b.place);
    $('[data-ok-zalo-label]').textContent = 'Nhắn Zalo cho ' + (isLo ? 'lò' : x.hostShort || 'nghệ nhân');
    if (x.tips && x.tips.length) $('[data-ok-tips]').innerHTML = x.tips.map(t => '<li>' + esc(t) + '</li>').join('');
    const actions = $('[data-ok-actions]');
    if (cancelled) actions.innerHTML = '<a class="btn btn-primary btn--52" href="trai-nghiem.html"><span class="i i-search"></span>Tìm buổi khác</a><a class="btn btn-outline btn--52" href="trai-nghiem-chi-tiet.html?id=' + b.id + '">Đặt lại buổi này</a>';
    const cancelBtn = $('[data-open="cancel-booking"]'); if (cancelBtn) cancelBtn.hidden = cancelled;
  }

  /* ---------- Sao chép mã ---------- */
  let t = 0;
  $('[data-copy-code]').addEventListener('click', e => {
    const btn = e.currentTarget;
    X.copy(b.code).then(ok => {
      if (!ok) { CN.toast('Chưa sao chép được, bạn ghi lại mã giúp nhé', { type: 'error' }); return; }
      btn.classList.add('is-done'); $('[data-copy-label]').textContent = 'Đã chép';
      CN.toast('Đã sao chép mã ' + b.code);
      clearTimeout(t); t = setTimeout(() => { btn.classList.remove('is-done'); $('[data-copy-label]').textContent = 'Sao chép'; }, 2200);
    });
  });

  /* ---------- Thêm vào lịch: file .ics ---------- */
  const icsEsc = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const utc = (date, time) => {
    const [y, m, dd] = date.split('-').map(Number), [h, mi] = String(time).split(':').map(Number);
    return new Date(Date.UTC(y, m - 1, dd, h - 7, mi || 0)).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  };
  const fold = line => { const out = []; let s = line; while (s.length > 70) { out.push(s.slice(0, 70)); s = ' ' + s.slice(70); } out.push(s); return out.join('\r\n'); };
  $('[data-ics]').addEventListener('click', e => {
    const btn = e.currentTarget;
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cham Nghe//Dat cho//VI', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:' + b.code + '@chamnghe',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''),
      'DTSTART:' + utc(b.date, b.time),
      'DTEND:' + utc(b.date, b.end || b.time),
      'SUMMARY:' + icsEsc(b.title),
      'LOCATION:' + icsEsc(b.place),
      'DESCRIPTION:' + icsEsc('Mã đặt chỗ ' + b.code + ' · ' + b.guests + ' người' + (b.total ? ' · ' + money(b.total) : '') + '\nĐến trước 10 phút. Xem lại trong Chuyến đi của tôi trên Chạm Nghề.'),
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc('Ngày mai: ' + b.title), 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR',
    ].map(fold).join('\r\n');
    const url = URL.createObjectURL(new Blob([lines], { type: 'text/calendar;charset=utf-8' }));
    const a = d.createElement('a'); a.href = url; a.download = 'cham-nghe-' + b.code + '.ics';
    d.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    btn.classList.add('is-done');
    CN.toast('Đã tải file lịch. Mở file để thêm vào lịch của bạn.');
  });

  /* ---------- Hủy chỗ ---------- */
  d.addEventListener('cn:overlay-open', e => {
    if (e.detail.id !== 'cancel-booking') return;
    const free = X.cancelLine(x.id ? x : D.findExperience('gom-mang-thit'), { date: b.date, time: b.time });
    $('[data-cancel-text]').textContent = 'Buổi ' + CN.fmtDate(b.date) + ' lúc ' + b.time + ' sẽ được nhường cho người khác. ' + (b.total ? free : '');
  });
  $('[data-cancel-confirm]').addEventListener('click', e => {
    const btn = e.currentTarget; btn.classList.add('is-loading');
    setTimeout(() => {
      btn.classList.remove('is-loading');
      b.status = 'cancelled';
      if (!demo) CN.bookings.update(b.code, { status: 'cancelled', cancelledAt: new Date().toISOString() });
      CN.overlay.close('cancel-booking');
      render();
      CN.toast('Đã hủy chỗ ' + b.code, { action: { label: 'Tìm buổi khác', href: 'trai-nghiem.html' } });
      d.dispatchEvent(new CustomEvent('cn:booking', { detail: b }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 800);
  });

  /* ---------- Gần đó ---------- */
  (function more() {
    const wrap = $('[data-ok-more]');
    const list = (x.nearby || []).map(n => {
      const e = D.findExperience(n.id); if (!e) return null;
      const s = (n.date && X.findSession(e, n.date, n.time)) || X.sessionsOf(e).find(v => v.seats > 0);
      return s ? { e, s, n, same: s.date === b.date || !!e.daily } : null;
    }).filter(Boolean);
    if (!list.length) { wrap.remove(); return; }
    list.sort((a, c) => (c.same ? 1 : 0) - (a.same ? 1 : 0));
    $('[data-ok-more-title]').textContent = (hour < 12 ? 'Buổi chiều còn trống, gần ' : 'Còn chỗ gần ') + (x.placeShort || x.place);
    const grid = $('[data-ok-more-grid]');
    grid.innerHTML = list.map(r => X.card(r.e, r.s, { dist: r.n.dist, daily: true })).join('');
    CN.syncSaves(grid);
  })();

  render();
})();
