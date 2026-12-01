/* Chạm Nghề · Chuyến đi của tôi (Figma 365:5025).
   Tab Sắp tới / Đã đi / Đã hủy. Mỗi chuyến: chỉ đường, thêm vào lịch (.ics), đổi giờ, hủy chỗ (hỏi lại, có hoàn tác),
   viết đánh giá, thêm ảnh vào Sổ nghề. Chưa đặt chỗ nào thì hiện chuyến mẫu theo thiết kế (không lưu). */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN || !CN.acct || !CN.acct.ok) return;
  const { $, $$, escapeHtml: esc, store } = CN;
  const A = CN.acct, T = A.trips;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let tabs, cur = { code: '' };

  const mapUrl = t => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(t.place || t.title);
  const detailUrl = t => 'trai-nghiem-chi-tiet.html?id=' + encodeURIComponent(t.id || '');
  const badge = t => { const n = A.daysTo(t.date); return n <= 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : 'Còn ' + n + ' ngày'; };
  const people = n => (n || 1) + ' người';

  function upcomingCard(t) {
    const n = A.daysTo(t.date);
    return '<article class="trip" data-code="' + esc(t.code) + '">' +
      '<a class="trip__media" href="' + detailUrl(t) + '" tabindex="-1" aria-hidden="true"><img src="' + esc(t.img) + '" alt="" width="300" height="236" loading="lazy"></a>' +
      '<div class="trip__body">' +
        '<span class="trip__badge' + (n <= 1 ? ' is-soon' : '') + '">' + badge(t) + '</span>' +
        '<h3 class="t-h4 trip__title"><a href="' + detailUrl(t) + '">' + esc(t.title) + '</a></h3>' +
        '<p class="trip__line"><span class="i i-clock"></span><span>' + A.longDate(t.date) + ' · ' + esc(t.time) + (t.end ? ' – ' + esc(t.end) : '') + ' · ' + people(t.guests) + '</span></p>' +
        '<p class="trip__line"><span class="i i-pin"></span><span>' + esc(t.place || '') + '</span></p>' +
        '<p class="trip__line"><span class="i i-check"></span><span>' + (t.total ? 'Trả tại lò sau buổi làm: ' + CN.money(t.total) : 'Miễn phí, không cần trả trước') + '</span></p>' +
        '<p class="trip__code"><span>Mã đặt chỗ</span><b>' + esc(t.code) + '</b><button class="trip__copy" type="button" data-copy="' + esc(t.code) + '" aria-label="Chép mã đặt chỗ ' + esc(t.code) + '">Chép mã</button><button class="trip__copy" type="button" data-ics="' + esc(t.code) + '"><span class="i i-calendar" style="--s:14px"></span>Thêm vào lịch</button></p>' +
        '<div class="trip__actions">' +
          '<a class="btn btn-primary btn--44s" href="' + mapUrl(t) + '" target="_blank" rel="noopener"><span class="i i-nav"></span>Chỉ đường</a>' +
          '<button class="btn btn-outline btn--44s" type="button" data-resched="' + esc(t.code) + '">Đổi giờ</button>' +
          '<button class="btn btn-text btn--44s is-danger" type="button" data-cancel="' + esc(t.code) + '">Hủy chỗ</button>' +
        '</div>' +
      '</div></article>';
  }
  function pastRow(t) {
    const reviewed = T.reviewed(t);
    return '<article class="past__row" data-code="' + esc(t.code) + '">' +
      '<a class="past__media" href="' + detailUrl(t) + '" tabindex="-1" aria-hidden="true"><img src="' + esc(t.img) + '" alt="" width="112" height="84" loading="lazy"></a>' +
      '<div class="past__body"><h3 class="past__title"><a href="' + detailUrl(t) + '">' + esc(t.title) + '</a></h3>' +
      '<p class="past__meta">' + A.longDate(t.date) + ' · ' + esc(T.province(t)) + '</p></div>' +
      '<div class="past__actions">' +
        (reviewed ? '<span class="past__done"><span class="i i-check"></span>Đã đánh giá</span>'
                  : '<button class="btn btn-primary btn--44s" type="button" data-review="' + esc(t.code) + '"><span class="i i-star-line"></span>Viết đánh giá</button>') +
        '<a class="btn btn-outline btn--44" href="so-nghe.html?them=' + encodeURIComponent(t.code) + (A.preview ? '&preview=1' : '') + '"><span class="i i-camera"></span>Thêm ảnh vào Sổ nghề</a>' +
      '</div></article>';
  }
  function cancelRow(t) {
    return '<article class="past__row is-cancel" data-code="' + esc(t.code) + '">' +
      '<a class="past__media" href="' + detailUrl(t) + '" tabindex="-1" aria-hidden="true"><img src="' + esc(t.img) + '" alt="" width="112" height="84" loading="lazy"></a>' +
      '<div class="past__body"><span class="past__tag">Đã hủy</span><h3 class="past__title"><a href="' + detailUrl(t) + '">' + esc(t.title) + '</a></h3>' +
      '<p class="past__meta">' + A.longDate(t.date) + ' · ' + esc(t.time) + ' · Mã ' + esc(t.code) + '</p></div>' +
      '<div class="past__actions"><a class="btn btn-outline btn--44" href="' + detailUrl(t) + '">Đặt lại</a></div></article>';
  }
  const empty = (title, text, href, label) => '<div class="empty"><h3>' + title + '</h3><p>' + text + '</p>' + (href ? '<a class="btn btn-primary btn--44" href="' + href + '">' + label + '</a>' : '') + '</div>';

  function render(keepTab) {
    const all = T.list().slice();
    const up = all.filter(t => T.state(t) === 'upcoming').sort((a, b) => a.date.localeCompare(b.date) || String(a.time).localeCompare(String(b.time)));
    const past = all.filter(t => T.state(t) === 'past').sort((a, b) => b.date.localeCompare(a.date));
    const cancel = all.filter(t => T.state(t) === 'cancelled').sort((a, b) => b.date.localeCompare(a.date));
    $('[data-count="up"]').textContent = up.length;
    $('[data-count="past"]').textContent = past.length;
    $('[data-count="cancel"]').textContent = cancel.length;
    const pastList = past.length ? past.map(pastRow).join('') : '<p class="past__meta" style="padding:18px 0">Chưa có chuyến nào đã đi.</p>';
    $('[data-panel="up"]').innerHTML =
      (up.length ? '<div class="trip-list">' + up.map(upcomingCard).join('') + '</div>'
                 : empty('Chưa có chuyến nào sắp tới', 'Chọn một buổi làm thử cuối tuần này, chỗ đã đặt sẽ hiện ở đây.', 'trai-nghiem.html', 'Tìm buổi làm thử')) +
      '<section class="past" aria-labelledby="past-h"><h2 class="t-h4" id="past-h">Đã đi</h2>' + pastList + '</section>';
    $('[data-panel="past"]').innerHTML = past.length ? '<div class="past" style="padding-top:0">' + pastList + '</div>' : empty('Chưa có chuyến nào đã đi', 'Sau mỗi buổi làm thử, bạn viết đánh giá và thêm ảnh vào Sổ nghề ở đây.', 'trai-nghiem.html', 'Tìm buổi làm thử');
    $('[data-panel="cancel"]').innerHTML = cancel.length ? '<div class="past" style="padding-top:0">' + cancel.map(cancelRow).join('') + '</div>' : empty('Không có chỗ nào bị hủy', 'Chỗ bạn hủy sẽ nằm ở đây để đặt lại khi cần.');
    if (tabs) tabs.refresh();
  }

  /* ---------- Lịch (.ics) ---------- */
  function downloadIcs(t) {
    const pad = A.pad, ds = t.date.replace(/-/g, '');
    const hm = s => { const [h, m] = String(s || '0:00').split(':'); return pad(+h) + pad(+m || 0) + '00'; };
    const endT = t.end || (() => { const [h, m] = String(t.time).split(':'); return (+h + 2) + ':' + (m || '00'); })();
    const x = s => String(s || '').replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
    const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cham Nghe//Chuyen di//VI', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      'UID:' + t.code + '@chamnghe', 'DTSTAMP:' + now,
      'DTSTART;TZID=Asia/Ho_Chi_Minh:' + ds + 'T' + hm(t.time), 'DTEND;TZID=Asia/Ho_Chi_Minh:' + ds + 'T' + hm(endT),
      'SUMMARY:' + x(t.title), 'LOCATION:' + x(t.place), 'DESCRIPTION:' + x('Mã đặt chỗ ' + t.code + '. ' + people(t.guests) + '.'),
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:' + x(t.title), 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = d.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    a.download = 'cham-nghe-' + t.code + '.ics';
    d.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    CN.toast('Đã tải tệp lịch. Mở tệp để thêm vào lịch của bạn.');
  }

  /* ---------- Hủy chỗ ---------- */
  function openCancel(code, trigger) {
    const t = T.find(code); if (!t) return;
    cur.code = code;
    const hours = (CN.parseDate(t.date) - new Date()) / 3600000 + Number(String(t.time).split(':')[0] || 0);
    $('[data-ct-text]').innerHTML = '<b>' + esc(t.title) + '</b>, ' + A.longDate(t.date) + ' lúc ' + esc(t.time) + '. Hủy miễn phí trước 24 giờ.' +
      (hours < 24 ? ' Buổi này diễn ra trong 24 giờ tới, nghệ nhân có thể đã chuẩn bị nguyên liệu.' : ' Bạn chưa trả tiền nên không mất phí.');
    CN.overlay.open('cancel-trip', { trigger });
  }
  async function doCancel(btn) {
    const code = cur.code, t = T.find(code); if (!t) return;
    btn.classList.add('is-loading');
    await wait(700);
    btn.classList.remove('is-loading');
    CN.overlay.close('cancel-trip');
    const card = $('.trip[data-code="' + CSS.escape(code) + '"]');
    if (card) { card.classList.add('is-out'); await wait(300); }
    T.update(code, { status: 'cancelled', cancelledAt: new Date().toISOString() });
    render();
    CN.toast('Đã hủy chỗ ' + code, { timeout: 6000, action: { label: 'Hoàn tác', onClick: () => { T.update(code, { status: 'upcoming', cancelledAt: null }); render(); CN.toast('Đã giữ lại chỗ ' + code); } } });
  }

  /* ---------- Đổi giờ ---------- */
  let pickedSlot = null;
  function openResched(code, trigger) {
    const t = T.find(code); if (!t) return;
    cur.code = code; pickedSlot = null;
    const x = CN.data.findExperience && CN.data.findExperience(t.id);
    const slots = ((x && x.sessions) || []).filter(s => !(s.date === t.date && s.time === t.time) && CN.parseDate(s.date) >= A.TODAY);
    $('[data-rs-text]').innerHTML = 'Đang đặt: <b>' + A.longDate(t.date) + ', ' + esc(t.time) + '</b>. Chọn giờ khác còn chỗ cho ' + people(t.guests) + '.';
    const box = $('[data-rs-slots]');
    box.innerHTML = slots.length ? slots.map((s, i) => {
      const full = s.seats < (t.guests || 1);
      return '<button class="slot" type="button" role="radio" aria-checked="false" tabindex="' + (i ? -1 : 0) + '" data-slot="' + i + '"' + (full ? ' disabled' : '') + '><span><b>' + CN.fmtDate(s.date) + '</b> · ' + esc(s.time) + (s.end ? ' – ' + esc(s.end) : '') + '</span><small>' + (full ? 'Hết chỗ' : 'Còn ' + s.seats + ' chỗ') + '</small></button>';
    }).join('') : '<p class="confirm__text">Buổi này chưa mở thêm giờ khác. <a class="tlink" href="trai-nghiem.html">Xem buổi làm thử khác</a></p>';
    box._slots = slots;
    $('[data-rs-go]').disabled = true;
    CN.overlay.open('reschedule', { trigger });
  }
  async function doResched(btn) {
    const box = $('[data-rs-slots]'); const s = pickedSlot != null && box._slots[pickedSlot]; if (!s) return;
    btn.classList.add('is-loading');
    await wait(750);
    btn.classList.remove('is-loading');
    T.update(cur.code, { date: s.date, time: s.time, end: s.end || '' });
    CN.overlay.close('reschedule');
    render();
    const card = $('.trip[data-code="' + CSS.escape(cur.code) + '"]');
    if (card) { card.classList.remove('is-in'); card.animate([{ boxShadow: '0 0 0 3px var(--orange-200)' }, { boxShadow: '0 0 0 0 transparent' }], { duration: 1200, easing: 'ease-out' }); }
    CN.toast('Đã đổi sang ' + CN.fmtDate(s.date) + ' lúc ' + s.time + '. Nghệ nhân sẽ nhận lịch mới.');
  }

  /* ---------- Đánh giá ---------- */
  let stars = 0;
  function setStars(n) {
    stars = n;
    $$('[data-rv-stars] [data-star]').forEach(b => { const on = Number(b.getAttribute('data-star')) <= n; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', Number(b.getAttribute('data-star')) === n ? 'true' : 'false'); b.tabIndex = (Number(b.getAttribute('data-star')) === (n || 1)) ? 0 : -1; });
  }
  function openReview(code, trigger) {
    const t = T.find(code); if (!t) return;
    cur.code = code;
    const x = CN.data.findExperience && CN.data.findExperience(t.id);
    $('[data-rv-text]').innerHTML = '<b>' + esc(t.title) + '</b>' + (x && x.host ? ' · ' + esc(x.host) : '') + ', ' + A.longDate(t.date) + '.';
    $('[data-rv-form]').reset(); setStars(0);
    CN.overlay.open('review', { trigger });
  }

  d.addEventListener('DOMContentLoaded', () => {
    tabs = A.tabs($('[data-tabs]'), key => { try { history.replaceState(null, '', key === 'up' ? location.pathname + location.search : '#' + (key === 'past' ? 'da-di' : 'da-huy')); } catch (e) {} });
    render();
    const h = location.hash; if (h === '#da-di') tabs.select('past', true); else if (h === '#da-huy') tabs.select('cancel', true);

    d.addEventListener('click', e => {
      let b;
      if ((b = e.target.closest('[data-cancel]'))) return openCancel(b.getAttribute('data-cancel'), b);
      if ((b = e.target.closest('[data-ct-go]'))) return doCancel(b);
      if ((b = e.target.closest('[data-resched]'))) return openResched(b.getAttribute('data-resched'), b);
      if ((b = e.target.closest('[data-rs-go]'))) return doResched(b);
      if ((b = e.target.closest('[data-review]'))) return openReview(b.getAttribute('data-review'), b);
      if ((b = e.target.closest('[data-ics]'))) { const t = T.find(b.getAttribute('data-ics')); return t && downloadIcs(t); }
      if ((b = e.target.closest('[data-copy]'))) {
        const code = b.getAttribute('data-copy');
        const ok = () => { b.textContent = 'Đã chép'; setTimeout(() => { b.textContent = 'Chép mã'; }, 1600); CN.toast('Đã chép mã đặt chỗ ' + code); };
        if (navigator.clipboard) navigator.clipboard.writeText(code).then(ok, ok); else ok();
        return;
      }
      if ((b = e.target.closest('[data-slot]'))) {
        pickedSlot = Number(b.getAttribute('data-slot'));
        $$('[data-slot]').forEach(x => { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); x.tabIndex = x === b ? 0 : -1; });
        $('[data-rs-go]').disabled = false;
        return;
      }
      if ((b = e.target.closest('[data-star]'))) return setStars(Number(b.getAttribute('data-star')));
    });
    // phím mũi tên trong nhóm sao / nhóm giờ
    d.addEventListener('keydown', e => {
      const grp = e.target.closest && e.target.closest('[data-rv-stars], [data-rs-slots]'); if (!grp) return;
      const items = $$('[role="radio"]:not([disabled])', grp); const i = items.indexOf(e.target);
      const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!dir || i < 0) return;
      e.preventDefault(); const n = items[(i + dir + items.length) % items.length]; n.focus(); n.click();
    });
    // hover sao
    const sbox = $('[data-rv-stars]');
    sbox.addEventListener('mouseover', e => { const b = e.target.closest('[data-star]'); if (!b) return; const n = Number(b.getAttribute('data-star')); $$('[data-star]', sbox).forEach(x => x.classList.toggle('is-on', Number(x.getAttribute('data-star')) <= n)); });
    sbox.addEventListener('mouseleave', () => setStars(stars));

    $('[data-rv-form]').addEventListener('submit', async e => {
      e.preventDefault();
      const btn = $('[data-rv-go]');
      if (!stars) { CN.toast('Bạn chọn số sao trước nhé.', { type: 'error' }); $('[data-star]').focus(); return; }
      btn.classList.add('is-loading');
      await wait(750);
      btn.classList.remove('is-loading');
      const code = cur.code, t = T.find(code);
      const r = store.get('reviews', {}); r[code] = { stars, text: e.target.elements.text.value.trim(), at: Date.now() }; store.set('reviews', r);
      if (T.isDemo()) T.update(code, { reviewed: true });
      CN.overlay.close('review');
      render();
      $$('.past__row[data-code="' + CSS.escape(code) + '"] .past__done').forEach(x => x.classList.add('is-new'));
      const x = t && CN.data.findExperience && CN.data.findExperience(t.id);
      CN.toast('Cảm ơn bạn! Đánh giá đã gửi tới ' + ((x && x.host) || 'nghệ nhân') + '.');
    });
  });
})();
