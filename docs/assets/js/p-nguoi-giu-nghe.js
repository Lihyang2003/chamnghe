/* Trang 5.2 · Người giữ nghề: chọn buổi nặn gốm từ lịch (CN_DATA gom-mang-thit), bài viết về ông Tâm */
(function () {
  'use strict';
  const CN = window.CN; if (!CN) return;
  const { $, $$, data: D, escapeHtml: esc } = CN;

  const x = D.findExperience && D.findExperience('gom-mang-thit');
  const slot = $('[data-slot]'), box = $('[data-sessions]');
  if (x && slot && box) {
    const sessions = (x.sessions || []).filter(s => s.seats > 0);
    let cur = 0;
    const draw = () => {
      const s = sessions[cur];
      slot.innerHTML = CN.render.expCard(x, { session: s });
      const a = $('.card-exp__link', slot); if (a) a.href = 'trai-nghiem-chi-tiet.html?id=' + x.id + '&ngay=' + s.date + '&gio=' + encodeURIComponent(s.time);
      CN.syncSaves(slot);
    };
    box.innerHTML = sessions.map((s, i) =>
      '<button class="chip" type="button" aria-pressed="' + (i === 0) + '" data-i="' + i + '" aria-label="' + esc(CN.fmtDate(s.date) + ' lúc ' + s.time + ', còn ' + s.seats + ' chỗ') + '">' +
      esc(CN.fmtDate(s.date, 'short') + ' · ' + s.time) + '</button>').join('');
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-i]'); if (!b || +b.dataset.i === cur) return;
      cur = +b.dataset.i;
      $$('[data-i]', box).forEach(c => c.setAttribute('aria-pressed', String(c === b)));
      slot.classList.add('is-swapping');
      setTimeout(() => { draw(); slot.classList.remove('is-swapping'); }, 160);
    });
    draw();
  }

  const st = $('[data-stories]');
  if (st && D.stories && D.storyCardHtml) st.innerHTML = D.stories.filter(s => s.artisan === 'ong-tam').map(s => D.storyCardHtml(s)).join('');
})();
