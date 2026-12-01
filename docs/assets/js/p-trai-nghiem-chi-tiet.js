/* Trang Chi tiết trải nghiệm (Figma 362:4504), đọc ?id= (mặc định gom-mang-thit), &date=&time=&guests= để chọn sẵn buổi.
   Ảnh mở lớp phủ xem ảnh lớn, nút Chia sẻ, Lưu; thẻ đặt chỗ: chọn ngày, giờ, số người (giới hạn theo chỗ còn), tổng tiền,
   Đặt chỗ: chưa đăng nhập thì mở hộp Đăng nhập để tiếp tục, rồi sang dat-cho.html. Điện thoại: thanh đặt chỗ cố định ở đáy. */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN || !CN.xp) return;
  const { $, $$, money } = CN;
  const esc = CN.escapeHtml;
  const X = CN.xp, D = CN.data;
  const root = $('[data-xd]'); if (!root) return;
  const p = CN.params();
  const x = D.findExperience(p.get('id') || 'gom-mang-thit');

  if (!x) {
    $('[data-x-title]').textContent = 'Không tìm thấy trải nghiệm này';
    $('[data-x-row]').innerHTML = '<p class="c-muted">Có thể buổi này đã ngừng nhận khách. <a class="link" href="trai-nghiem.html">Xem các trải nghiệm khác</a></p>';
    $('[data-x-crumb]').remove();
    ['.xd-gallery-wrap', '[data-x-main]', '[data-x-near-wrap]', '[data-xbar]'].forEach(s => { const el = $(s); el && el.remove(); });
    d.title = 'Không tìm thấy trải nghiệm · Chạm Nghề';
    return;
  }

  const sessions = X.sessionsOf(x);
  const venue = /^lò/.test(x.placeShort || '') ? 'lò' : /^xưởng/.test(x.placeShort || '') ? 'xưởng' : 'chỗ';
  const maxFor = s => Math.max(1, Math.min(s.seats, x.groupMax));
  const priceText = x.price ? money(x.price) : 'Miễn phí';

  /* ---------- Buổi đang chọn ---------- */
  let sel = (() => {
    let s = X.findSession(x, p.get('date'), p.get('time'));
    if (!s || s.seats < 1) s = sessions.find(v => v.seats > 0) || sessions[0];
    const g = parseInt(p.get('guests'), 10) || 2;
    return { s, guests: Math.max(1, Math.min(maxFor(s), g)) };
  })();

  /* ---------- Phần đầu ---------- */
  d.title = x.title + ' · Chạm Nghề';
  $('[data-x-title]').textContent = x.title;
  const crumb = $('[data-x-crumb]'); crumb.textContent = x.province; crumb.href = 'trai-nghiem.html?tinh=' + X.provId(x);
  $('[data-x-rating]').textContent = x.rating;
  $('[data-x-reviews]').textContent = x.reviews + ' đánh giá';
  $('[data-x-place]').textContent = x.place;
  const sv = $('[data-x-save]'); sv.setAttribute('data-save', 'exp:' + x.id); sv.setAttribute('data-save-label', x.title);
  const sh = $('[data-x-share]');
  sh.setAttribute('data-share-title', x.title);
  sh.setAttribute('data-share-meta', x.province + ' · ' + (x.price ? money(x.price) + ' / người' : 'Miễn phí'));
  sh.setAttribute('data-share-img', x.img);
  sh.setAttribute('data-share-url', 'trai-nghiem-chi-tiet.html?id=' + x.id);
  CN.syncSaves(root);

  /* ---------- Bộ ảnh ---------- */
  (function gallery() {
    const g = (x.gallery && x.gallery.length ? x.gallery : [{ src: x.img, alt: x.alt || x.title, caption: '' }]);
    const n = Math.min(5, g.length), group = 'exp-' + x.id;
    const ph = (it, i, cls) => '<button type="button" class="xd-ph ' + (cls || '') + '" data-lightbox="' + group + '" data-src="' + it.src + '" data-caption="' + esc(it.caption || '') + '" aria-label="Xem ảnh lớn: ' + esc(it.alt) + '"><img src="' + it.src + '" alt="' + esc(it.alt) + '"' + (i === 0 ? ' fetchpriority="high"' : ' loading="lazy"') + ' width="1100" height="733"></button>';
    const el = $('[data-x-gallery]');
    el.classList.add('xd-gallery--n' + n);
    el.innerHTML = ph(g[0], 0, 'xd-ph--main') +
      (n > 1 ? '<div class="xd-gallery__side">' + g.slice(1, n).map((it, i) => ph(it, i + 1)).join('') + '</div>' : '') +
      g.slice(n).map(it => '<span hidden data-lightbox="' + group + '" data-src="' + it.src + '" data-caption="' + esc(it.caption || '') + '" data-alt="' + esc(it.alt) + '"></span>').join('') +
      (g.length > 1 ? '<button type="button" class="xd-gallery__all" data-lightbox-open="' + group + '" data-index="0"><span class="i i-photo"></span>Xem ' + g.length + ' ảnh</button>' : '');
  })();

  /* ---------- Nội dung chi tiết ---------- */
  function stepsHtml() {
    const start = X.mins(sel.s.time);
    return x.steps.map(st => '<li><span class="xd-step__time">' + X.fmtMins(start + st[0]) + '</span><span class="xd-step__text">' + esc(st[1]) + '</span></li>').join('');
  }
  function cancelText() {
    return x.price ? X.cancelLine(x, sel.s) + ' ' + (x.cancelNote || '') : (x.cancelNote || '');
  }
  const ICON = { clock: 'i-clock', user: 'i-user', check: 'i-check', msg: 'i-msg' };
  function renderDetails() {
    const facts = [{ icon: 'clock', title: x.duration, sub: sel.s.time + ' – ' + sel.s.end, live: true }].concat(x.facts || []);
    const reviews = x.reviewList || [];
    $('[data-x-details]').innerHTML =
      '<div class="xd-host"><img src="' + (x.hostImg || x.img) + '" alt="" width="56" height="56"><div><p class="xd-host__name">' + esc(x.host) + ' hướng dẫn</p><p class="xd-host__bio">' + esc(x.hostBio || '') + '</p></div></div>' +
      '<ul class="xd-facts">' + facts.map(f => '<li class="xd-fact"><span class="i ' + (ICON[f.icon] || 'i-check') + '"></span><b>' + esc(f.title) + '</b><small' + (f.live ? ' data-fact-time' : '') + '>' + esc(f.sub) + '</small></li>').join('') + '</ul>' +
      '<hr class="divider">' +
      '<section class="xd-sec" aria-labelledby="xd-do"><h2 class="t-h4" id="xd-do">Bạn sẽ làm gì</h2><p>' + esc(x.about) + '</p><ol class="xd-steps" data-steps>' + stepsHtml() + '</ol></section>' +
      '<hr class="divider">' +
      '<div class="xd-inc"><section aria-labelledby="xd-inc1"><h2 class="t-h5" id="xd-inc1">Giá đã gồm</h2><ul>' + (x.includes || []).map(t => '<li><span class="i i-check"></span>' + esc(t) + '</li>').join('') + '</ul></section>' +
        '<section class="xd-inc--no" aria-labelledby="xd-inc2"><h2 class="t-h5" id="xd-inc2">Chưa gồm</h2><ul>' + (x.excludes || []).map(t => '<li><span class="i i-x"></span>' + esc(t) + '</li>').join('') + '</ul></section></div>' +
      '<hr class="divider">' +
      '<section class="xd-sec" aria-labelledby="xd-where"><h2 class="t-h4" id="xd-where">Địa điểm</h2>' +
        '<a class="xd-map" href="https://www.google.com/maps/search/?api=1&amp;query=' + encodeURIComponent(x.addressShort || x.place) + '" target="_blank" rel="noopener" aria-label="Mở ' + esc(x.mapLabel || x.place) + ' trên Google Maps">' +
          '<img src="assets/img/b5d6ff5f6e.webp" alt="" loading="lazy" width="1280" height="1120">' +
          '<span class="xd-map__pin" style="left:' + (x.pin || [50, 50])[0] + '%;top:' + (x.pin || [50, 50])[1] + '%"><span class="i i-pin"></span>' + esc(x.mapLabel || x.place) + '</span>' +
          '<span class="xd-map__open">Mở Google Maps<span class="i i-right"></span></span></a>' +
        '<p class="c-muted">' + esc(x.address || x.place) + '</p></section>' +
      '<hr class="divider">' +
      '<section class="xd-sec xd-reviews" id="danh-gia" aria-labelledby="xd-rv"><h2 class="t-h4 xd-reviews__head" id="xd-rv"><span class="i i-star"></span>' + esc(x.rating + ' · ' + x.reviews + ' đánh giá') + '</h2>' +
        '<div class="xd-reviews__grid" data-reviews>' + reviews.map((r, i) => '<article class="xd-review' + (i > 1 ? ' is-more' : '') + '"' + (i > 1 ? ' hidden' : '') + '><p class="xd-review__who"><b>' + esc(r.name) + '</b><small>' + esc(r.date) + '</small></p><p>' + esc(r.text) + '</p></article>').join('') + '</div>' +
        (reviews.length > 2 ? '<button type="button" class="xd-textlink" data-more-reviews aria-expanded="false">Xem cả ' + x.reviews + ' đánh giá</button>' : '') +
      '</section>' +
      '<hr class="divider">' +
      '<section class="xd-sec xd-cancel" aria-labelledby="xd-cancel"><h2 class="t-h5" id="xd-cancel">Hủy chỗ</h2><p class="c-muted" data-cancel>' + esc(cancelText()) + '</p></section>';
  }

  /* ---------- Thẻ đặt chỗ ---------- */
  const dates = Array.from(new Set(sessions.map(s => s.date)));
  function renderBook(focusSel) {
    const daySessions = sessions.filter(s => s.date === sel.s.date);
    const max = maxFor(sel.s);
    const total = x.price * sel.guests;
    $('[data-book]').innerHTML =
      '<h2 class="sr-only" id="xd-book-title">Đặt chỗ</h2>' +
      '<p class="xd-book__price"><b>' + priceText + '</b>' + (x.price ? '<span>/ người</span>' : '') + '</p>' +
      '<p class="xd-book__label" id="xd-l-date">Chọn ngày</p>' +
      '<div class="xd-dates" role="radiogroup" aria-labelledby="xd-l-date">' + dates.map(v => {
        const open = sessions.some(s => s.date === v && s.seats > 0), on = v === sel.s.date;
        return '<button type="button" class="xd-date" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-date="' + v + '"' + (open ? '' : ' disabled') + ' aria-label="' + esc(CN.fmtDate(v)) + (open ? '' : ', hết chỗ') + '"><small>' + CN.fmtDate(v, 'short').split(',')[0] + '</small><b>' + CN.fmtDate(v, 'short').split(', ')[1] + '</b></button>';
      }).join('') + '</div>' +
      '<p class="xd-book__label" id="xd-l-time">Chọn giờ</p>' +
      '<div class="xd-times" role="radiogroup" aria-labelledby="xd-l-time">' + daySessions.map(s => {
        const on = s === sel.s, full = s.seats < 1;
        return '<button type="button" class="xd-time" role="radio" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" data-time="' + esc(s.time) + '"' + (full ? ' disabled' : '') + '><span class="xd-radio" aria-hidden="true"></span><b>' + esc(s.time + ' – ' + s.end) + '</b><span class="xd-time__seats">' + (full ? 'Hết chỗ' : esc(x.seatsLabel || 'Còn ' + s.seats + ' chỗ')) + '</span></button>';
      }).join('') + '</div>' +
      '<div class="xd-guests"><p class="xd-book__label" id="xd-l-guests">Số người</p><div class="stepper xd-stepper" role="group" aria-labelledby="xd-l-guests">' +
        '<button type="button" data-g="-1" aria-label="Bớt một người"' + (sel.guests <= 1 ? ' disabled' : '') + '><span class="i i-minus"></span></button>' +
        '<output aria-live="polite">' + sel.guests + '</output>' +
        '<button type="button" data-g="1" aria-label="Thêm một người"' + (sel.guests >= max ? ' disabled' : '') + '><span class="i i-plus"></span></button></div></div>' +
      '<p class="xd-hint" data-hint' + (sel.guests >= max ? '' : ' hidden') + '>' + (max === x.groupMax && sel.s.seats >= x.groupMax ? 'Nhóm tối đa ' + x.groupMax + ' người. Đông hơn, bạn nhắn Chạm Nghề để mở buổi riêng.' : 'Buổi này chỉ còn ' + sel.s.seats + ' chỗ.') + '</p>' +
      '<hr class="divider">' +
      '<div class="xd-line"><span class="c-muted">' + (x.price ? money(x.price) + ' × ' + sel.guests + ' người' : sel.guests + ' người') + '</span><span>' + money(total) + '</span></div>' +
      '<div class="xd-line xd-line--total"><span>Tổng</span><span data-total>' + (x.price ? money(total) : 'Miễn phí') + '</span></div>' +
      '<button class="btn btn-primary btn--52 btn--block" type="button" data-book-go data-login-title="Đăng nhập để giữ chỗ" data-login-submit="Đăng nhập và đặt chỗ">Đặt chỗ</button>' +
      '<p class="xd-book__note">' + (x.price ? 'Chưa phải trả tiền ở bước này. Bạn chọn trả tại ' + venue + ' hoặc chuyển khoản ở bước sau.' : 'Buổi này miễn phí. Giữ chỗ trước để người dẫn biết bạn đến.') + '</p>';
    if (focusSel) { const f = $(focusSel, $('[data-book]')); f && !f.disabled && f.focus({ preventScroll: true }); }
    // cập nhật phần liên quan
    const ft = $('[data-fact-time]'); if (ft) ft.textContent = sel.s.time + ' – ' + sel.s.end;
    const st = $('[data-steps]'); if (st) st.innerHTML = stepsHtml();
    const cc = $('[data-cancel]'); if (cc) cc.textContent = cancelText();
    $('[data-bar-price]').innerHTML = '<b>' + priceText + '</b>' + (x.price ? ' / người' : '');
    $('[data-bar-sel]').textContent = CN.fmtDate(sel.s.date, 'short') + ' · ' + sel.s.time + ' · ' + sel.guests + ' người';
  }
  function bump() { const t = $('[data-total]'); if (t) { t.classList.remove('is-bump'); void t.offsetWidth; t.classList.add('is-bump'); } }

  const book = $('[data-book]');
  book.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.date) {
      if (b.dataset.date === sel.s.date) return;
      const day = sessions.filter(s => s.date === b.dataset.date && s.seats > 0);
      sel.s = day.find(s => s.time === sel.s.time) || day[0];
      const before = sel.guests; sel.guests = Math.min(sel.guests, maxFor(sel.s));
      renderBook('[data-date="' + b.dataset.date + '"]'); bump();
      if (sel.guests < before) CN.toast('Buổi này còn ' + sel.s.seats + ' chỗ, đã chỉnh còn ' + sel.guests + ' người');
    } else if (b.dataset.time) {
      if (b.dataset.time === sel.s.time) return;
      sel.s = sessions.find(s => s.date === sel.s.date && s.time === b.dataset.time);
      const before = sel.guests; sel.guests = Math.min(sel.guests, maxFor(sel.s));
      renderBook('[data-time="' + b.dataset.time + '"]'); bump();
      if (sel.guests < before) CN.toast('Buổi này còn ' + sel.s.seats + ' chỗ, đã chỉnh còn ' + sel.guests + ' người');
    } else if (b.dataset.g) {
      sel.guests = Math.max(1, Math.min(maxFor(sel.s), sel.guests + Number(b.dataset.g)));
      const edge = sel.guests <= 1 || sel.guests >= maxFor(sel.s);
      renderBook('[data-g="' + (edge ? -Number(b.dataset.g) : b.dataset.g) + '"]'); bump();
    }
  });
  /* Phím mũi tên trong nhóm chọn ngày, chọn giờ */
  book.addEventListener('keydown', e => {
    const g = e.target.closest('[role="radiogroup"]'); if (!g || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    const items = $$('[role="radio"]:not([disabled])', g); const i = items.indexOf(e.target); if (i < 0) return;
    e.preventDefault();
    const n = items[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length];
    n.click();
  });

  function go(btn) {
    if (!CN.requireLogin('Chỗ bạn đặt nằm trong mục Chuyến đi của tôi, xem lại được trên mọi thiết bị.')) return;
    btn.classList.add('is-loading');
    setTimeout(() => { location.href = 'dat-cho.html?id=' + x.id + '&date=' + sel.s.date + '&time=' + encodeURIComponent(sel.s.time) + '&guests=' + sel.guests; }, 250);
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-book-go]'); if (b) { go(b); return; }
    if (e.target.closest('[data-bar-sel]')) { $('#dat-cho').scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => { const f = $('[data-date][aria-checked="true"]'); f && f.focus({ preventScroll: true }); }, 500); return; }
    const mr = e.target.closest('[data-more-reviews]');
    if (mr) {
      const open = mr.getAttribute('aria-expanded') !== 'true';
      $$('.xd-review.is-more', root).forEach((r, i) => { r.hidden = !open; if (open) { r.style.animationDelay = (i * 60) + 'ms'; r.classList.add('is-in'); } });
      mr.setAttribute('aria-expanded', String(open));
      mr.textContent = open ? 'Thu gọn' : 'Xem cả ' + x.reviews + ' đánh giá';
    }
  });

  /* ---------- Gần đó ---------- */
  (function nearby() {
    const wrap = $('[data-x-near-wrap]');
    const items = (x.nearby || []).map(n => {
      const e = D.findExperience(n.id); if (!e) return null;
      const s = (n.date && X.findSession(e, n.date, n.time)) || X.sessionsOf(e).find(v => v.seats > 0);
      return s ? X.card(e, s, { dist: n.dist, daily: true }) : null;
    }).filter(Boolean);
    if (!items.length) { wrap.remove(); return; }
    $('[data-x-near-title]').textContent = 'Cùng chuyến về ' + x.province;
    const grid = $('[data-x-near]'); grid.innerHTML = items.join(''); CN.syncSaves(grid);
  })();

  /* ---------- Thanh đặt chỗ trên điện thoại: ẩn khi thẻ đặt chỗ đang hiện ---------- */
  const bar = $('[data-xbar]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => bar.classList.toggle('is-away', en.isIntersecting)), { threshold: 0.25 });
    io.observe($('[data-book]'));
  }

  renderDetails();
  renderBook();
  d.addEventListener('cn:auth', () => CN.syncSaves(root));
})();
