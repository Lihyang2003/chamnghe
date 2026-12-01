/* 7.5 Liên hệ: nhãn "Đang mở cửa" theo giờ Việt Nam (8:00 – 21:00). Form và chủ đề xử lý ở pg-info.js */
(function () {
  'use strict';
  const CN = window.CN; if (!CN) return;
  const el = CN.$('[data-open-now]'); if (!el) return;
  function update() {
    const now = new Date();
    const vn = new Date(now.getTime() + (now.getTimezoneOffset() + 420) * 60000); // UTC+7
    const m = vn.getHours() * 60 + vn.getMinutes();
    const open = m >= 8 * 60 && m < 21 * 60;
    el.textContent = open ? 'Đang mở' : 'Mở lại lúc 8:00';
    el.classList.toggle('is-closed', !open);
    el.hidden = false;
  }
  update();
  setInterval(update, 60000);
})();
