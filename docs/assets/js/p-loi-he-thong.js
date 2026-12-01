/* Lỗi 500: ghi giờ xảy ra lỗi, nút "Tải lại trang" có trạng thái chờ.
   Trang lỗi có thể nhận ?tu=<trang>.html để thử lại đúng trang đã lỗi; không có thì tải lại chính trang này. */
(function () {
  'use strict';
  const CN = window.CN; if (!CN) return;
  const { $ } = CN;
  const t = $('[data-err-time]');
  if (t) {
    const n = new Date(), p = x => String(x).padStart(2, '0');
    t.textContent = n.getHours() + ':' + p(n.getMinutes()) + ', ' + p(n.getDate()) + '/' + p(n.getMonth() + 1) + '/' + n.getFullYear();
    t.setAttribute('datetime', n.toISOString());
  }
  const b = $('[data-retry]');
  if (b) b.addEventListener('click', () => {
    b.classList.add('is-loading'); b.setAttribute('aria-busy', 'true');
    const from = CN.params().get('tu');
    const safe = from && /^[a-z0-9-]+\.html(\?[^#]*)?$/i.test(from) ? from : null;
    setTimeout(() => { if (safe) location.href = safe; else location.reload(); }, 600);
  });
})();
