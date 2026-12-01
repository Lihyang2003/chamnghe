/* Lớp phủ · Chọn ngôn ngữ: mở từ nút VI ở header và nút "Tiếng Việt" ở footer (data-popover="lang").
   Hiện chỉ có tiếng Việt; chọn English thì báo bản tiếng Anh đang làm và giữ nguyên tiếng Việt. */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN) return;
  const menu = CN.$('[data-popover-panel="lang"]'); if (!menu) return;
  const items = CN.$$('.menu-item', menu);

  menu.addEventListener('click', e => {
    const b = e.target.closest('[data-lang]'); if (!b) return;
    CN.popover.close();
    if (b.getAttribute('data-lang') !== 'vi') {
      CN.toast('Bản tiếng Anh đang được chuẩn bị. Trang vẫn hiển thị tiếng Việt.');
    }
  });
  // ↑/↓, Home/End di chuyển trong menu; Tab đóng menu
  menu.addEventListener('keydown', e => {
    const i = items.indexOf(d.activeElement);
    let n = -1;
    if (e.key === 'ArrowDown') n = (i + 1) % items.length;
    else if (e.key === 'ArrowUp') n = (i - 1 + items.length) % items.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = items.length - 1;
    else if (e.key === 'Tab') { CN.popover.close(); return; }
    if (n >= 0) { e.preventDefault(); items[n].focus(); }
  });
})();
