/* Chạm Nghề · Đổi ảnh đại diện (Figma 378:5747). Mở bằng [data-open="avatar"].
   Chọn ảnh có sẵn hoặc tải ảnh lên (kéo thả được), kéo để căn, thanh trượt để phóng to.
   Lưu: cắt vuông 256px bằng canvas → dataURL → CN.user.update({avatar}). */
(function () {
  'use strict';
  const d = document;
  const CN = window.CN; if (!CN) return;
  const { $, $$ } = CN;
  const DEFAULT = 'assets/img/4052e65750.webp';
  const OUT = 256;
  let ov, stage, img, range, S = 280;
  const st = { src: DEFAULT, nw: 1, nh: 1, zoom: 1, x: 0, y: 0 };

  const base = () => Math.max(S / st.nw, S / st.nh);      // tỉ lệ để ảnh phủ kín khung
  function clamp() {
    const sc = base() * st.zoom, w = st.nw * sc, h = st.nh * sc;
    const mx = Math.max(0, (w - S) / 2), my = Math.max(0, (h - S) / 2);
    st.x = Math.min(mx, Math.max(-mx, st.x)); st.y = Math.min(my, Math.max(-my, st.y));
  }
  function draw() {
    clamp();
    const sc = base() * st.zoom;
    img.style.width = st.nw + 'px'; img.style.height = st.nh + 'px';
    img.style.transform = 'translate(' + (st.x - st.nw * sc / 2) + 'px,' + (st.y - st.nh * sc / 2) + 'px) scale(' + sc + ')';
    range.value = st.zoom;
    range.style.setProperty('--p', ((st.zoom - 1) / 2 * 100) + '%');
  }
  function load(src, keepPos) {
    stage.classList.add('is-swap');
    const t = new Image();
    t.onload = () => {
      st.src = src; st.nw = t.naturalWidth || 1; st.nh = t.naturalHeight || 1;
      if (!keepPos) { st.zoom = 1; st.x = 0; st.y = st.nh > st.nw * 1.15 ? (st.nh - st.nw) * base() * 0.32 : 0; }
      img.src = src; draw();
      requestAnimationFrame(() => stage.classList.remove('is-swap'));
      $$('[data-av-preset]', ov).forEach(b => b.setAttribute('aria-pressed', b.getAttribute('data-av-preset') === src ? 'true' : 'false'));
    };
    t.onerror = () => { stage.classList.remove('is-swap'); CN.toast('Không mở được ảnh này. Bạn thử ảnh khác nhé.', { type: 'error' }); };
    t.src = src;
  }
  function readFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { CN.toast('Tệp này không phải ảnh. Chọn ảnh JPG hoặc PNG nhé.', { type: 'error' }); return; }
    if (file.size > 15 * 1024 * 1024) { CN.toast('Ảnh lớn quá 15 MB. Bạn chọn ảnh nhỏ hơn nhé.', { type: 'error' }); return; }
    const r = new FileReader();
    r.onload = () => load(r.result);
    r.onerror = () => CN.toast('Không đọc được ảnh. Bạn thử lại nhé.', { type: 'error' });
    r.readAsDataURL(file);
  }
  function exportAvatar() {
    const c = d.createElement('canvas'); c.width = OUT; c.height = OUT;
    const ctx = c.getContext('2d');
    const sc = base() * st.zoom;
    // ảnh hiển thị: tâm khung + (x, y); vùng nhìn thấy là khung S×S
    const left = S / 2 + st.x - st.nw * sc / 2, top = S / 2 + st.y - st.nh * sc / 2;
    const k = OUT / S;
    ctx.fillStyle = '#f0eae2'; ctx.fillRect(0, 0, OUT, OUT);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, left * k, top * k, st.nw * sc * k, st.nh * sc * k);
    return c.toDataURL('image/jpeg', 0.86);
  }

  function init() {
    ov = $('[data-overlay="avatar"]'); if (!ov) return;
    stage = $('[data-av-stage]', ov); img = $('[data-av-img]', ov); range = $('[data-av-range]', ov);
    d.addEventListener('cn:overlay-open', e => {
      if (!e.detail || e.detail.id !== 'avatar') return;
      S = stage.clientWidth || 280;
      const u = CN.user.get();
      load((u && u.avatar) || DEFAULT);
    });
    range.addEventListener('input', () => { st.zoom = Number(range.value); draw(); });
    $$('[data-av-zoom]', ov).forEach(b => b.addEventListener('click', () => { st.zoom = Math.min(3, Math.max(1, st.zoom + 0.25 * Number(b.getAttribute('data-av-zoom')))); img.style.transition = 'transform 220ms var(--ease-out)'; draw(); setTimeout(() => { img.style.transition = ''; }, 240); }));
    $$('[data-av-preset]', ov).forEach(b => b.addEventListener('click', () => load(b.getAttribute('data-av-preset'))));
    $('[data-av-file]', ov).addEventListener('change', e => { readFile(e.target.files && e.target.files[0]); e.target.value = ''; });

    // kéo để căn ảnh
    let drag = null;
    stage.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, ox: st.x, oy: st.y }; stage.setPointerCapture(e.pointerId); });
    stage.addEventListener('pointermove', e => { if (!drag) return; st.x = drag.ox + e.clientX - drag.x; st.y = drag.oy + e.clientY - drag.y; draw(); });
    const end = () => { drag = null; };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    stage.addEventListener('wheel', e => { e.preventDefault(); st.zoom = Math.min(3, Math.max(1, st.zoom - e.deltaY * 0.002)); draw(); }, { passive: false });
    stage.addEventListener('keydown', e => {
      const m = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
      if (m) { e.preventDefault(); st.x += m[0]; st.y += m[1]; draw(); }
      if (e.key === '+' || e.key === '=') { st.zoom = Math.min(3, st.zoom + 0.1); draw(); }
      if (e.key === '-') { st.zoom = Math.max(1, st.zoom - 0.1); draw(); }
    });
    // thả tệp ảnh vào khung
    ['dragenter', 'dragover'].forEach(t => stage.addEventListener(t, e => { e.preventDefault(); stage.classList.add('is-over'); }));
    ['dragleave', 'drop'].forEach(t => stage.addEventListener(t, e => { e.preventDefault(); stage.classList.remove('is-over'); }));
    stage.addEventListener('drop', e => readFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]));

    $('[data-av-save]', ov).addEventListener('click', e => {
      const b = e.currentTarget;
      b.classList.add('is-loading'); b.setAttribute('aria-busy', 'true');
      let url;
      try { url = exportAvatar(); } catch (err) { url = st.src; }
      setTimeout(() => {
        b.classList.remove('is-loading'); b.removeAttribute('aria-busy');
        if (!CN.user.isIn()) { CN.overlay.close('avatar'); return; }
        CN.user.update({ avatar: url });
        CN.overlay.close('avatar');
        CN.toast('Đã đổi ảnh đại diện');
      }, 650);
    });
  }
  d.addEventListener('DOMContentLoaded', init);
})();
