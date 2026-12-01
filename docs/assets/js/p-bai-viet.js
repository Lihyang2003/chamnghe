/* Trang 5.1 · Bài viết: thanh tiến độ đọc, chép đường dẫn, bài đọc tiếp */
(function () {
  'use strict';
  const CN = window.CN; if (!CN) return;
  const { $, data: D } = CN;

  // Thanh tiến độ: tính từ đầu bài đến hết thân bài
  const bar = $('[data-progress]'), art = $('.art'), body = $('[data-art-body]');
  if (bar && art && body) {
    let ticking = false;
    const update = () => {
      ticking = false;
      const start = art.getBoundingClientRect().top + window.scrollY;
      const end = body.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
      const p = Math.min(1, Math.max(0, (window.scrollY - start) / Math.max(1, end - start)));
      bar.style.transform = 'scaleX(' + p + ')';
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  // Chép đường dẫn
  const copyBtn = $('[data-copy-link]');
  if (copyBtn) copyBtn.addEventListener('click', async () => {
    const url = location.href.split('#')[0];
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch (e) {
      const t = document.createElement('textarea'); t.value = url; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); try { ok = document.execCommand('copy'); } catch (_) {} t.remove();
    }
    if (ok) {
      CN.toast('Đã chép đường dẫn bài viết');
      copyBtn.classList.add('is-done'); setTimeout(() => copyBtn.classList.remove('is-done'), 1600);
    } else CN.toast('Chưa chép được, bạn chép đường dẫn trên thanh địa chỉ nhé', { type: 'error' });
  });

  // Đọc tiếp: 3 bài theo thiết kế
  const rel = $('[data-related]');
  if (rel && D.stories && D.storyCardHtml) {
    rel.innerHTML = ['soi-lac-dinh-yen', 'co-sau-keo-dua', 'trang-banh-my-long'].map(D.findStory).filter(Boolean).map(s => D.storyCardHtml(s, { date: false })).join('');
  }
})();
