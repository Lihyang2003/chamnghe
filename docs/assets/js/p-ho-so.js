/* Chạm Nghề · Hồ sơ (Figma 373:3617). Sửa tên, năm sinh, số điện thoại, nơi sống, nghề muốn thử; lưu vào CN.user. */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN || !CN.acct || !CN.acct.ok || !CN.form) return;
  const { $, $$ } = CN;
  const F = CN.form;

  const initialsAvatar = name => F.initialsAvatar(name);
  const fmtPhone = v => { const n = String(v || '').replace(/\D/g, ''); return n.length === 10 ? n.slice(0, 4) + ' ' + n.slice(4, 7) + ' ' + n.slice(7) : String(v || '').trim(); };

  d.addEventListener('DOMContentLoaded', () => {
    const f = $('[data-profile]'); if (!f) return;
    const E = f.elements;
    const years = ['<option value="">Chọn năm</option>'];
    for (let y = 2012; y >= 1950; y--) years.push('<option>' + y + '</option>');
    E.birthYear.innerHTML = years.join('');
    const chips = $$('[data-pf-chips] .pchip');
    const dirtyEl = $('[data-pf-dirty]');
    let snap = '';

    const read = () => {
      const ints = new Set();
      chips.forEach(c => { if (c.getAttribute('aria-pressed') === 'true') c.getAttribute('data-ids').split(' ').forEach(i => ints.add(i)); });
      return { name: E.name.value.trim(), birthYear: E.birthYear.value, phone: fmtPhone(E.phone.value), city: E.city.value, interests: Array.from(ints) };
    };
    const fill = () => {
      const u = CN.user.get() || {};
      E.name.value = u.name || '';
      E.birthYear.value = u.birthYear || '';
      E.email.value = u.email || '';
      E.phone.value = u.phone || '';
      E.city.value = u.city || 'TP.HCM';
      const ints = u.interests || [];
      chips.forEach(c => c.setAttribute('aria-pressed', c.getAttribute('data-ids').split(' ').some(i => ints.includes(i)) ? 'true' : 'false'));
      $$('.field', f).forEach(x => x.classList.remove('is-invalid'));
      snap = JSON.stringify(read());
      markDirty();
    };
    const markDirty = () => {
      const dirty = JSON.stringify(read()) !== snap;
      dirtyEl.textContent = dirty ? 'Có thay đổi chưa lưu' : '';
      dirtyEl.classList.toggle('is-on', dirty);
      return dirty;
    };
    fill();

    chips.forEach(c => c.addEventListener('click', () => { c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); markDirty(); }));
    f.addEventListener('input', markDirty);
    f.addEventListener('change', markDirty);
    E.phone.addEventListener('blur', () => { if (!F.field(E.phone).classList.contains('is-invalid')) E.phone.value = fmtPhone(E.phone.value); });

    F.bind(f, {
      name: v => { v = String(v || '').trim(); if (!v) return 'Bạn nhập họ và tên nhé.'; if (v.length < 2) return 'Tên ngắn quá, bạn xem lại nhé.'; return ''; },
      phone: v => { const n = String(v || '').replace(/[\s.-]/g, ''); if (!n) return ''; if (!/^(0|\+84)\d{9}$/.test(n)) return 'Số điện thoại gồm 10 số, ví dụ 0901 234 567.'; return ''; },
    }, async () => {
      await F.wait(700);
      const v = read();
      E.phone.value = v.phone;
      CN.user.update(v);
      snap = JSON.stringify(read()); markDirty();
      CN.toast('Đã lưu hồ sơ');
    });

    $('[data-pf-cancel]').addEventListener('click', () => {
      const was = markDirty();
      fill();
      CN.toast(was ? 'Đã bỏ các thay đổi chưa lưu' : 'Không có thay đổi nào');
    });

    // ảnh đại diện
    const box = $('[data-pf-avatar]');
    d.addEventListener('cn:auth', e => {
      if (!e.detail) return;
      const img = $('img', box);
      if (img.getAttribute('src') !== e.detail.avatar && e.detail.avatar) { img.src = e.detail.avatar; box.classList.remove('is-new'); void box.offsetWidth; box.classList.add('is-new'); }
    });
    $('[data-pf-remove-avatar]').addEventListener('click', () => {
      const u = CN.user.get() || {};
      const prev = u.avatar;
      if (prev && prev.indexOf('data:image/svg') === 0) { CN.toast('Bạn đang dùng ảnh chữ cái. Bấm Đổi ảnh để chọn ảnh mới.'); return; }
      CN.user.update({ avatar: initialsAvatar(u.name) });
      CN.toast('Đã xóa ảnh đại diện', { action: { label: 'Hoàn tác', onClick: () => { CN.user.update({ avatar: prev }); } } });
    });
  });
})();
