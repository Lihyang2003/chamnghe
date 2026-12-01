/* Chạm Nghề · Đã lưu (Figma 373:3851). Đọc CN.saved: "exp:<id>", "craft:<id>", "village:<id>", "story:<id>".
   Bỏ lưu: thẻ thu nhỏ rồi biến mất, toast có Hoàn tác. Tab theo loại, trống thì gợi ý chỗ để xem. */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN || !CN.acct || !CN.acct.ok) return;
  const { $, $$, escapeHtml: esc } = CN;
  const D = CN.data;
  const A = CN.acct;
  let tabs;

  const TYPES = {
    exp: { empty: ['Chưa lưu trải nghiệm nào', 'Bấm hình trái tim trên thẻ trải nghiệm để lưu, xem lại ở đây.', 'trai-nghiem.html', 'Xem trải nghiệm'] },
    craft: { empty: ['Chưa lưu nghề nào', 'Lưu nghề bạn thích để theo dõi khi có lịch làm thử mới.', 'nghe-thu-cong.html', 'Xem nghề thủ công'] },
    village: { empty: ['Chưa lưu làng nghề nào', 'Lưu làng nghề để lên kế hoạch cho chuyến đi cuối tuần.', 'lang-nghe.html', 'Xem làng nghề'] },
    story: { empty: ['Chưa lưu bài viết nào', 'Lưu câu chuyện về nghề và người giữ nghề để đọc sau.', 'cau-chuyen.html', 'Đọc câu chuyện'] },
  };
  const find = (type, id) => {
    if (type === 'exp') return D.findExperience ? D.findExperience(id) : null;
    if (type === 'craft') return D.findCraft ? D.findCraft(id) : (D.crafts || []).find(c => c.id === id) || null;
    if (type === 'village') return D.findPlace ? D.findPlace(id) : (D.places || []).find(p => p.id === id) || null;
    if (type === 'story') return D.findStory ? D.findStory(id) : (D.stories || []).find(s => s.id === id) || null;
    return null;
  };
  function miniCard(type, x) {
    const key = type + ':' + x.id;
    const title = type === 'story' ? x.title : x.name;
    const href = type === 'story' ? (x.href || 'bai-viet.html') + (String(x.href || '').includes('?') ? '&' : '?') + 'id=' + encodeURIComponent(x.id) : (x.href || 'lang-nghe.html');
    const meta = type === 'story' ? [x.categoryName, x.readMinutes ? x.readMinutes + ' phút đọc' : ''].filter(Boolean).join(' · ')
                                  : [x.provinceName || x.province, x.travel ? x.travel + ' từ TP.HCM' : ''].filter(Boolean).join(' · ');
    return '<article class="card-mini">' +
      '<div class="media"><img src="' + esc(x.img) + '" alt="' + esc(x.alt || title) + '" loading="lazy" width="640" height="464">' +
      '<button class="media__tr save-btn" type="button" data-save="' + esc(key) + '" data-save-label="' + esc(title) + '" aria-pressed="true"><span class="i i-heart"></span></button></div>' +
      '<div class="card-exp__body"><h3 class="card-mini__title"><a class="card-mini__link" href="' + esc(href) + '">' + esc(title) + '</a></h3>' +
      '<p class="card-mini__meta">' + esc(meta) + '</p></div></article>';
  }
  function cardHtml(type, x) {
    if (type === 'exp' && CN.render.expCard) return CN.render.expCard(x);
    if (type === 'craft' && CN.render.craftCard) return CN.render.craftCard(x);
    return miniCard(type, x);
  }
  function items() {
    const out = { exp: [], craft: [], village: [], story: [] };
    CN.saved.list().forEach(key => {
      const i = key.indexOf(':'); const type = key.slice(0, i), id = key.slice(i + 1);
      if (!out[type]) return;
      const x = find(type, id); if (x) out[type].push({ key, x });
    });
    return out;
  }
  function render(only, mark) {
    const all = items();
    Object.keys(TYPES).forEach(type => {
      $('[data-count="' + type + '"]').textContent = all[type].length;
      if (only && only !== type) return;
      const p = $('[data-panel="' + type + '"]');
      const e = TYPES[type].empty;
      p.innerHTML = all[type].length
        ? '<div class="saved-grid">' + all[type].map(({ key, x }) => '<div data-key="' + esc(key) + '"' + (key === mark ? ' class="is-in"' : '') + '>' + cardHtml(type, x) + '</div>').join('') + '</div>'
        : '<div class="empty"><h3>' + e[0] + '</h3><p>' + e[1] + '</p><a class="btn btn-primary btn--44" href="' + e[2] + '">' + e[3] + '</a></div>';
      CN.syncSaves(p);
    });
    const total = Object.values(all).reduce((n, l) => n + l.length, 0);
    $('[data-share-box]').hidden = !total;
    if (tabs) tabs.refresh();
    return all;
  }

  async function share() {
    const all = items();
    const base = location.href.replace(/[^/]*$/, '');
    const lines = [];
    all.exp.forEach(({ x }) => lines.push('• ' + x.title + (x.price ? ' (' + CN.money(x.price) + '/người)' : '') + ': ' + base + 'trai-nghiem-chi-tiet.html?id=' + x.id));
    all.craft.forEach(({ x }) => lines.push('• ' + x.name + ': ' + base + (x.href || 'nghe-thu-cong.html')));
    all.village.forEach(({ x }) => lines.push('• ' + x.name + ': ' + base + (x.href || 'lang-nghe.html')));
    all.story.forEach(({ x }) => lines.push('• ' + x.title + ': ' + base + 'bai-viet.html?id=' + x.id));
    const text = 'Mấy chỗ mình lưu trên Chạm Nghề, cả nhóm chọn thử nhé:\n' + lines.join('\n');
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: 'Danh sách đã lưu · Chạm Nghề', text }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(text); CN.toast('Đã chép danh sách. Dán vào Zalo hoặc Messenger để gửi cả nhóm.'); }
    catch (e) { CN.toast('Trình duyệt chưa cho chép tự động. Bạn thử lại nhé.', { type: 'error' }); }
  }

  d.addEventListener('DOMContentLoaded', () => {
    const main = $('.acct-main');
    const all = render();
    tabs = A.tabs($('[data-tabs]'));
    const first = ['exp', 'craft', 'village', 'story'].find(t => all[t].length);
    const want = (location.hash || '').slice(1);
    if (TYPES[want]) tabs.select(want, true); else if (first && first !== 'exp') tabs.select(first, true);

    // Bỏ lưu ngay trong trang: chặn trước khi site.js xử lý, để có hiệu ứng và Hoàn tác
    main.addEventListener('click', e => {
      const b = e.target.closest('[data-save]'); if (!b) return;
      e.preventDefault(); e.stopPropagation();
      const key = b.getAttribute('data-save');
      const wrap = b.closest('[data-key]');
      const before = CN.saved.list();
      if (!CN.saved.has(key)) return;
      CN.saved.toggle(key);
      const type = key.split(':')[0];
      const name = b.getAttribute('data-save-label') || 'mục này';
      const done = () => render(type);
      if (wrap) {
        const grid = wrap.parentElement;
        const first = new Map($$(':scope > [data-key]', grid).map(el => [el, el.getBoundingClientRect()]));
        wrap.classList.add('is-out');
        setTimeout(() => {
          wrap.remove();
          // các thẻ còn lại trượt về chỗ mới
          first.forEach((r, el) => { if (!el.isConnected) return; const n = el.getBoundingClientRect(); const dx = r.left - n.left, dy = r.top - n.top; if (dx || dy) el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }); });
          const all2 = items();
          Object.keys(TYPES).forEach(t => { $('[data-count="' + t + '"]').textContent = all2[t].length; });
          if (!all2[type].length) done();
          $('[data-share-box]').hidden = !Object.values(all2).some(l => l.length);
          tabs.refresh();
        }, 300);
      } else done();
      CN.toast('Đã bỏ ' + name + ' khỏi Đã lưu', { timeout: 6000, action: { label: 'Hoàn tác', onClick: () => { CN.store.set('saved', before); render(type, key); CN.toast('Đã lưu lại ' + name); } } });
    }, true);

    $('[data-share-list]').addEventListener('click', share);
  });
})();
