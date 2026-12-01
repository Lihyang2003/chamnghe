/* Chạm Nghề · Xác nhận đăng xuất (Figma 377:5612). Mở bằng [data-open="logout"]. */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN) return;
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-logout-confirm]'); if (!b) return;
    b.classList.add('is-loading'); b.setAttribute('aria-busy', 'true');
    setTimeout(() => {
      const u = CN.user.get();
      CN.user.logout();
      try { sessionStorage.removeItem('cn.alive'); } catch (err) {}
      CN.flash('Đã đăng xuất. Hẹn gặp lại' + (u && u.name ? ' ' + u.name.split(' ').slice(-2).join(' ') : '') + '!');
      location.href = 'index.html';
    }, 550);
  });
})();
