/* Chạm Nghề · Sổ nghề (Figma 373:4088): nghề đã làm thử, ảnh thành phẩm, ghi chú.
   Lưu ở localStorage 'cn.journal'. Ảnh mở bằng lớp phủ xem ảnh (data-lightbox). Sửa ghi chú ngay trên thẻ, thêm ảnh (thu nhỏ ≤1000px),
   thêm nghề mới (?them=<mã đặt chỗ> điền sẵn từ Chuyến đi của tôi), lọc theo tỉnh. */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN || !CN.acct || !CN.acct.ok) return;
  const { $, $$, escapeHtml: esc } = CN;
  const A = CN.acct, D = CN.data, F = CN.form;
  const KEY = 'cn.journal';
  const SEED = [
    { id: 'j-dinh-yen', name: 'Dệt chiếu cói', craft: 'det-chieu', date: '2026-11-22', place: 'Thợ Định Yên, Đồng Tháp', province: 'Đồng Tháp', note: 'Dệt được một tấm lót ly. Hai màu đỏ và xanh.', img: 'assets/img/97241d1d18.webp', photos: [] },
    { id: 'j-keo-dua', name: 'Kẹo dừa', craft: 'keo-dua', date: '2026-11-07', place: 'Cô Sáu, Vĩnh Long', province: 'Vĩnh Long', note: 'Mang về 2 hộp, một hộp gửi bà ngoại.', img: 'assets/img/13fb636102.webp', photos: [] },
    { id: 'j-sa-dec', name: 'Đi xuồng làng hoa', craft: 'lang-hoa', date: '2026-10-18', place: 'Sa Đéc, Đồng Tháp', province: 'Đồng Tháp', note: 'Đi lúc 6 giờ sáng, nắng chưa lên.', img: 'assets/img/21d340adb1.webp', photos: [] },
  ];
  let list = CN.store.get('journal', null) || SEED.map(x => Object.assign({}, x));
  let filter = '';
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(list)); return true; }
    catch (e) { CN.toast('Bộ nhớ trình duyệt đã đầy, chưa lưu được ảnh này. Thử ảnh nhỏ hơn nhé.', { type: 'error' }); return false; }
  };
  const craftOf = id => (D.findCraft ? D.findCraft(id) : (D.crafts || []).find(c => c.id === id)) || null;

  /* đọc ảnh, thu nhỏ cạnh dài ≤ max, trả dataURL JPEG */
  function readImage(file, max) {
    return new Promise((res, rej) => {
      if (!file || !/^image\//.test(file.type)) return rej(new Error('type'));
      const r = new FileReader();
      r.onerror = () => rej(new Error('read'));
      r.onload = () => {
        const im = new Image();
        im.onerror = () => rej(new Error('decode'));
        im.onload = () => {
          const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
          const c = d.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', 0.82));
        };
        im.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }

  function entryHtml(x) {
    const photos = [x.img].concat(x.photos || []).filter(Boolean);
    const cap = esc(x.name + ' · ' + A.dmy(x.date));
    const grp = 'so-nghe-' + esc(x.id);
    return '<article class="jn" data-id="' + esc(x.id) + '"' + (filter && x.province !== filter ? ' hidden' : '') + '>' +
      '<a class="jn__photo" href="' + esc(photos[0]) + '" data-lightbox="' + grp + '" data-src="' + esc(photos[0]) + '" data-caption="' + cap + '" aria-label="Xem ảnh ' + esc(x.name) + '">' +
        '<img src="' + esc(photos[0]) + '" alt="' + esc(x.name) + ', ' + esc(x.place || '') + '" width="322" height="240" loading="lazy">' +
        (photos.length > 1 ? '<span class="jn__count">' + photos.length + ' ảnh</span>' : '') + '</a>' +
      (photos.length > 1 ? '<div class="jn__thumbs">' + photos.slice(1).map((p, i) => '<a href="' + esc(p) + '" data-lightbox="' + grp + '" data-src="' + esc(p) + '" data-caption="' + cap + '" aria-label="Ảnh thêm ' + (i + 1) + '"><img src="' + esc(p) + '" alt="" width="52" height="52" loading="lazy"></a>').join('') + '</div>' : '') +
      '<div class="jn__top"><h2 class="jn__name">' + esc(x.name) + '</h2><span class="jn__date">' + A.dmy(x.date) + '</span></div>' +
      '<p class="jn__place">' + esc(x.place || '') + '</p>' +
      '<p class="jn__note" data-note>' + esc(x.note || '') + '</p>' +
      '<div class="jn__acts" data-acts><button type="button" data-jn-edit>Sửa ghi chú</button><span aria-hidden="true">·</span><label>Thêm ảnh<input class="sr-only" type="file" accept="image/*" data-jn-photo></label></div>' +
      '</article>';
  }
  function summary() {
    const crafts = new Set(list.map(x => x.craft || x.name)), provs = new Set(list.map(x => x.province).filter(Boolean));
    $('[data-jn-sum]').textContent = list.length ? 'Đã thử ' + crafts.size + ' nghề ở ' + provs.size + ' tỉnh' : 'Chưa có nghề nào trong Sổ nghề';
    const fbox = $('[data-jn-filter]');
    const ps = Array.from(provs);
    fbox.hidden = ps.length < 2;
    if (filter && !ps.includes(filter)) filter = '';
    fbox.innerHTML = ['<button class="chip" type="button" data-jn-prov="" aria-pressed="' + (!filter) + '">Tất cả</button>'].concat(ps.map(p => '<button class="chip" type="button" data-jn-prov="' + esc(p) + '" aria-pressed="' + (filter === p) + '">' + esc(p) + '</button>')).join('');
  }
  function render(markId) {
    list.sort((a, b) => b.date.localeCompare(a.date));
    $('[data-jn-grid]').innerHTML = list.map(entryHtml).join('') +
      '<button class="jn-add" type="button" data-jn-add><span class="i i-plus"></span>Thêm nghề đã làm</button>';
    if (markId) { const el = $('.jn[data-id="' + CSS.escape(markId) + '"]'); el && el.classList.add('is-in'); }
    summary();
  }
  const byId = id => list.find(x => x.id === id);

  /* ---------- Sửa ghi chú ---------- */
  function openEdit(card) {
    const x = byId(card.getAttribute('data-id')); if (!x || $('.jn__edit', card)) return;
    const note = $('[data-note]', card), acts = $('[data-acts]', card);
    note.hidden = true; acts.hidden = true;
    const box = d.createElement('div'); box.className = 'jn__edit';
    const tid = 'jn-e-' + x.id;
    box.innerHTML = '<label class="sr-only" for="' + tid + '">Ghi chú cho ' + esc(x.name) + '</label><textarea class="inp" id="' + tid + '" rows="3" maxlength="400">' + esc(x.note || '') + '</textarea>' +
      '<div><button class="btn btn-primary btn--40s" type="button" data-e-save>Lưu</button><button class="btn btn-text btn--40s" type="button" data-e-cancel>Hủy</button><button class="btn btn-text btn--40s is-danger" type="button" data-e-del>Xóa khỏi Sổ nghề</button></div>';
    note.after(box);
    const ta = $('textarea', box); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    const close = () => { box.remove(); note.hidden = false; acts.hidden = false; $('[data-jn-edit]', card).focus(); };
    ta.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('[data-e-save]', box).click(); });
    $('[data-e-cancel]', box).addEventListener('click', close);
    $('[data-e-save]', box).addEventListener('click', async e => {
      const b = e.currentTarget; F.loading(b, true); await F.wait(450); F.loading(b, false);
      x.note = ta.value.trim(); if (!save()) return;
      note.textContent = x.note; close();
      note.animate([{ backgroundColor: 'var(--orange-50)' }, { backgroundColor: 'transparent' }], { duration: 900, easing: 'ease-out' });
      CN.toast('Đã lưu ghi chú');
    });
    $('[data-e-del]', box).addEventListener('click', () => {
      const before = list.slice();
      card.classList.add('is-out');
      setTimeout(() => {
        list = list.filter(y => y.id !== x.id); save(); render();
        CN.toast('Đã xóa “' + x.name + '” khỏi Sổ nghề', { timeout: 6000, action: { label: 'Hoàn tác', onClick: () => { list = before; save(); render(x.id); } } });
      }, 280);
    });
  }

  /* ---------- Thêm nghề ---------- */
  let addPhoto = '';
  function openAdd(prefill, trigger) {
    const f = $('[data-jn-form]'); f.reset(); addPhoto = '';
    $$('.field', f).forEach(x => x.classList.remove('is-invalid'));
    const pv = $('[data-jn-preview]'); pv.hidden = true;
    $('[data-jn-pick-label]').textContent = 'Chọn ảnh thành phẩm';
    f.elements.date.value = A.isoOf(A.TODAY);
    f.elements.date.max = A.isoOf(A.TODAY);
    if (prefill) {
      if (prefill.craft) f.elements.craft.value = prefill.craft;
      if (prefill.date) f.elements.date.value = prefill.date;
      if (prefill.place) f.elements.place.value = prefill.place;
      if (prefill.img) { addPhoto = prefill.img; pv.src = prefill.img; pv.hidden = false; $('[data-jn-pick-label]').textContent = 'Đổi ảnh'; }
    }
    CN.overlay.open('jn-add', { trigger });
  }

  d.addEventListener('DOMContentLoaded', () => {
    const f = $('[data-jn-form]');
    f.elements.craft.innerHTML = '<option value="">Chọn nghề</option>' + (D.crafts || []).map(c => '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>').join('');
    render();

    d.addEventListener('click', e => {
      let b;
      if ((b = e.target.closest('[data-jn-add]'))) return openAdd(null, b);
      if ((b = e.target.closest('[data-jn-edit]'))) return openEdit(b.closest('.jn'));
      if ((b = e.target.closest('[data-jn-prov]'))) {
        filter = b.getAttribute('data-jn-prov');
        $$('[data-jn-prov]').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
        $$('.jn').forEach(card => {
          const x = byId(card.getAttribute('data-id')); const show = !filter || (x && x.province === filter);
          if (show && card.hidden) { card.hidden = false; card.classList.remove('is-in'); void card.offsetWidth; card.classList.add('is-in'); }
          if (!show) card.hidden = true;
        });
      }
    });
    // thêm ảnh vào một mục
    d.addEventListener('change', async e => {
      const inp = e.target.closest && e.target.closest('[data-jn-photo]'); if (!inp) return;
      const card = inp.closest('.jn'); const x = byId(card.getAttribute('data-id')); const file = inp.files && inp.files[0]; inp.value = '';
      if (!x || !file) return;
      try {
        const url = await readImage(file, 1000);
        x.photos = (x.photos || []).concat(url);
        if (!save()) { x.photos.pop(); return; }
        render(); const n = $('.jn[data-id="' + CSS.escape(x.id) + '"] .jn__thumbs a:last-child'); n && n.animate([{ transform: 'scale(0.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
        CN.toast('Đã thêm ảnh vào “' + x.name + '”');
      } catch (err) { CN.toast('Không mở được ảnh này. Chọn ảnh JPG hoặc PNG nhé.', { type: 'error' }); }
    });
    // ảnh trong hộp thêm nghề
    $('[data-jn-file]').addEventListener('change', async e => {
      const file = e.target.files && e.target.files[0]; e.target.value = '';
      if (!file) return;
      try { addPhoto = await readImage(file, 1000); const pv = $('[data-jn-preview]'); pv.src = addPhoto; pv.hidden = false; $('[data-jn-pick-label]').textContent = 'Đổi ảnh'; }
      catch (err) { CN.toast('Không mở được ảnh này. Chọn ảnh JPG hoặc PNG nhé.', { type: 'error' }); }
    });
    F.bind(f, {
      craft: v => (v ? '' : 'Bạn chọn nghề đã làm nhé.'),
      date: v => { if (!v) return 'Bạn chọn ngày làm nhé.'; if (v > A.isoOf(A.TODAY)) return 'Ngày làm chưa tới, bạn xem lại nhé.'; return ''; },
    }, async v => {
      await F.wait(600);
      const c = craftOf(v.craft) || { name: 'Nghề thủ công', img: 'assets/img/97241d1d18.webp' };
      const x = { id: 'j-' + Date.now().toString(36), name: c.short && c.short.length > 3 ? c.short : c.name, craft: v.craft, date: v.date, place: f.elements.place.value.trim() || c.name, province: c.province || '', note: f.elements.note.value.trim(), img: addPhoto || c.img, photos: [] };
      list.unshift(x);
      if (!save()) { list.shift(); return; }
      CN.overlay.close('jn-add');
      filter = '';
      render(x.id);
      CN.toast('Đã thêm “' + x.name + '” vào Sổ nghề');
    });

    // ?them=<mã đặt chỗ>: mở sẵn hộp thêm nghề cho chuyến đó
    const code = CN.params().get('them');
    if (code) {
      const t = A.trips.find(code);
      const xp = t && D.findExperience && D.findExperience(t.id);
      if (t) setTimeout(() => openAdd({ craft: xp && xp.craft, date: t.date, place: t.place, img: t.img }), 350);
      const q = CN.params(); q.delete('them');
      try { history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '')); } catch (e) {}
    }
  });
})();
