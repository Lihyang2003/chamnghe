/* Chạm Nghề · Cài đặt (Figma 373:4285). Công tắc thông báo, ngôn ngữ, đổi mật khẩu, liên kết Google/Zalo, xóa tài khoản.
   Lưu ở localStorage 'cn.settings'. */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN || !CN.acct || !CN.acct.ok || !CN.form) return;
  const { $, $$, store, escapeHtml: esc } = CN;
  const F = CN.form;
  const DEF = { weekly: true, zaloRemind: true, savedNews: false, lang: 'vi', zaloLinked: false, googleLinked: null, pwChangedAt: null };
  const get = () => Object.assign({}, DEF, store.get('settings', {}));
  const set = patch => { const s = Object.assign(get(), patch); store.set('settings', s); return s; };
  const LABEL = { weekly: 'Gợi ý chỗ trống cuối tuần', zaloRemind: 'Nhắc lịch qua Zalo', savedNews: 'Tin từ nơi đã lưu' };

  function ago(ts) {
    if (!ts) return 'Đổi lần cuối 2 tháng trước.';
    const m = Math.round((Date.now() - ts) / 60000);
    if (m < 2) return 'Đổi lần cuối vừa xong.';
    if (m < 60) return 'Đổi lần cuối ' + m + ' phút trước.';
    const h = Math.round(m / 60); if (h < 24) return 'Đổi lần cuối ' + h + ' giờ trước.';
    const dd = Math.round(h / 24); if (dd < 30) return 'Đổi lần cuối ' + dd + ' ngày trước.';
    return 'Đổi lần cuối ' + Math.round(dd / 30) + ' tháng trước.';
  }
  function renderLinks() {
    const s = get(), u = CN.user.get() || {};
    const gl = s.googleLinked === null ? /@(gmail|googlemail)\.com$/i.test(u.email || '') || u.via === 'google' : s.googleLinked;
    $('[data-google-email]').textContent = gl ? (u.email || 'Đã liên kết') : 'Chưa liên kết';
    $('[data-link-slot="google"]').innerHTML = gl ? '<span class="set-linked">Đã liên kết</span>' : '<button class="btn btn-outline btn--40s" type="button" data-link="google">Liên kết</button>';
    const zl = s.zaloLinked || u.via === 'zalo';
    const zn = $('[data-zalo-note]'); zn.hidden = !zl; zn.textContent = zl ? (u.phone ? u.phone : 'Nhắc lịch sẽ gửi qua Zalo') : '';
    $('[data-link-slot="zalo"]').innerHTML = zl ? '<span class="set-linked">Đã liên kết</span>' : '<button class="btn btn-outline btn--40s" type="button" data-link="zalo">Liên kết</button>';
  }

  d.addEventListener('DOMContentLoaded', () => {
    const s = get();
    $$('[data-switch]').forEach(b => b.setAttribute('aria-checked', s[b.getAttribute('data-switch')] ? 'true' : 'false'));
    $('[data-set-lang]').value = s.lang;
    $('[data-pw-when]').textContent = ago(s.pwChangedAt);
    renderLinks();

    // công tắc
    $$('[data-switch]').forEach(b => b.addEventListener('click', () => {
      const k = b.getAttribute('data-switch'); const on = b.getAttribute('aria-checked') !== 'true';
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      set({ [k]: on });
      CN.toast((on ? 'Đã bật: ' : 'Đã tắt: ') + LABEL[k]);
    }));
    // ngôn ngữ
    $('[data-set-lang]').addEventListener('change', e => {
      set({ lang: e.target.value });
      CN.toast(e.target.value === 'en' ? 'Đã chọn English. Bản tiếng Anh đang được dịch, trang vẫn hiện tiếng Việt.' : 'Đã chọn Tiếng Việt');
    });
    // liên kết Google / Zalo
    d.addEventListener('click', async e => {
      const b = e.target.closest('[data-link]'); if (!b) return;
      F.loading(b, true); await F.wait(800);
      const which = b.getAttribute('data-link');
      set(which === 'zalo' ? { zaloLinked: true } : { googleLinked: true });
      renderLinks();
      const slot = $('[data-link-slot="' + which + '"] .set-linked'); slot && slot.classList.add('is-new');
      CN.toast(which === 'zalo' ? 'Đã liên kết Zalo. Nhắc lịch sẽ gửi qua Zalo.' : 'Đã liên kết tài khoản Google');
    });

    // đổi mật khẩu
    const toggle = $('[data-pw-toggle]'), panel = $('[data-pw-panel]'), pf = $('[data-pw-form]');
    const setOpen = open => {
      panel.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.textContent = open ? 'Đóng' : 'Đổi mật khẩu';
      panel.inert = !open;
      if (open) setTimeout(() => pf.elements.current.focus({ preventScroll: true }), 200);
      else { pf.reset(); $$('.field', pf).forEach(x => x.classList.remove('is-invalid')); $('.meter', pf).setAttribute('data-level', '0'); $('.meter__label', pf).textContent = ''; }
    };
    panel.inert = true;
    toggle.addEventListener('click', () => setOpen(!panel.classList.contains('is-open')));
    $('[data-pw-cancel]').addEventListener('click', () => { setOpen(false); toggle.focus(); });
    F.meter(pf.elements.password, $('.meter', pf));
    F.bind(pf, {
      current: v => (v ? '' : 'Bạn nhập mật khẩu hiện tại nhé.'),
      password: v => { const m = F.password(v); if (m) return m; if (v === pf.elements.current.value) return 'Mật khẩu mới cần khác mật khẩu hiện tại.'; return ''; },
      confirm: v => { if (!v) return 'Bạn nhập lại mật khẩu mới nhé.'; if (v !== pf.elements.password.value) return 'Mật khẩu nhập lại chưa khớp.'; return ''; },
    }, async v => {
      await F.wait(800);
      const u = CN.user.get() || {};
      const acc = CN.accounts && CN.accounts.find(u.email);
      if (acc && acc.password && acc.password !== v.current) { F.setError(pf.elements.current, 'Mật khẩu hiện tại chưa đúng.', true); pf.elements.current.focus(); return; }
      if (acc) CN.accounts.update(u.email, { password: v.password, pwChangedAt: Date.now() });
      else if (CN.accounts && u.email) CN.accounts.add({ name: u.name, email: u.email, password: v.password, verified: true });
      const st = set({ pwChangedAt: Date.now() });
      $('[data-pw-when]').textContent = ago(st.pwChangedAt);
      setOpen(false); toggle.focus();
      CN.toast('Đã đổi mật khẩu');
    });
  });
})();
