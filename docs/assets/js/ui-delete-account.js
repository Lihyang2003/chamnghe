/* Chạm Nghề · Xóa tài khoản (Figma 378:5808). Mở bằng [data-open="delete-account"].
   Gõ đúng "XÓA" (hoặc "XOA") mới bấm được. Xóa: bỏ tài khoản khỏi sổ, xóa Đã lưu, chỗ đã đặt, Sổ nghề, cài đặt; đăng xuất; về trang chủ. */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN) return;
  const { $ } = CN;
  const plain = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').trim().toUpperCase();

  d.addEventListener('cn:overlay-open', e => {
    if (!e.detail || e.detail.id !== 'delete-account') return;
    const ov = e.detail.el;
    const f = $('[data-delete-form]', ov);
    f.reset(); f.classList.remove('is-ready'); $('[data-del-go]', f).disabled = true;
    const b = CN.bookings.next();
    let text = 'Hồ sơ, Đã lưu và Sổ nghề sẽ bị xóa.';
    if (b) {
      const t = CN.parseDate(b.date);
      const where = String(b.place || b.title || '').split(',')[0].replace(/^Lò /, 'lò ');
      text += ' Chỗ đặt ngày ' + t.getDate() + '/' + (t.getMonth() + 1) + (where ? ' ở ' + where : '') + ' sẽ bị hủy.';
    }
    $('[data-del-text]', ov).textContent = text + ' Không khôi phục được.';
  });

  d.addEventListener('input', e => {
    if (!e.target.closest || !e.target.closest('[data-delete-form]')) return;
    const f = e.target.closest('[data-delete-form]');
    const ok = plain(e.target.value) === 'XOA';
    f.classList.toggle('is-ready', ok);
    $('[data-del-go]', f).disabled = !ok;
  });

  d.addEventListener('submit', e => {
    const f = e.target.closest && e.target.closest('[data-delete-form]'); if (!f) return;
    e.preventDefault();
    if (plain($('#del-word', f).value) !== 'XOA') { $('#del-word', f).focus(); return; }
    const btn = $('[data-del-go]', f);
    btn.classList.add('is-loading'); btn.setAttribute('aria-busy', 'true');
    setTimeout(() => {
      const u = CN.user.get();
      if (u && u.email && CN.accounts) CN.accounts.remove(u.email);
      ['saved', 'bookings', 'journal', 'settings', 'reviews', 'remember', 'pendingVerify', 'reset', 'authFails'].forEach(k => CN.store.set(k, null));
      CN.user.logout();
      try { sessionStorage.removeItem('cn.alive'); } catch (err) {}
      CN.flash('Đã xóa tài khoản. Cảm ơn bạn đã ghé Chạm Nghề.');
      location.href = 'index.html';
    }, 900);
  });
})();
