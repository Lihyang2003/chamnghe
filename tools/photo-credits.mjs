// Tạo trang src/pages/nguon-anh.html từ danh sách ảnh Wikimedia Commons đang dùng trên web.
// Dữ liệu nguồn: tools/photo-credits.json (tác giả, giấy phép, trang gốc). Chỉ liệt kê ảnh wm-* có trong docs/.
// Cách dùng: node tools/photo-credits.mjs && node tools/build.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const credits = JSON.parse(fs.readFileSync(path.join(root, 'tools/photo-credits.json'), 'utf8'));
const used = new Set();
const scan = dir => { for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); if (fs.statSync(p).isDirectory()) scan(p); else if (/\.(html|js)$/.test(f)) for (const m of fs.readFileSync(p, 'utf8').matchAll(/wm-(f\d+)/g)) used.add(m[1]); } };
scan(path.join(root, 'src/pages'));
scan(path.join(root, 'docs/assets/js'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const rows = Object.entries(credits).filter(([id, c]) => used.has(id) && fs.existsSync(path.join(root, 'docs', c.img)))
  .map(([id, c]) => `        <li class="credit">
          <span class="media credit__img"><img src="${c.img}" alt="" width="160" height="120" loading="lazy"></span>
          <span class="credit__text">
            <b>${esc(c.title)}</b>
            <span>Tác giả: ${esc(c.by)} · Giấy phép <a class="link" href="${esc(c.licenceUrl)}" target="_blank" rel="noopener">${esc(c.licence)}</a></span>
            <a class="link-arrow" href="${esc(c.page)}" target="_blank" rel="noopener">Xem ảnh gốc trên Wikimedia Commons<span class="i i-right"></span></a>
          </span>
        </li>`).join('\n');
const page = `<!--meta
title: Nguồn ảnh · Chạm Nghề
description: Danh sách ảnh minh hoạ lấy từ Wikimedia Commons trên Chạm Nghề, kèm tác giả và giấy phép.
nav:
-->
<main id="main">
  <section class="credits">
    <div class="wrap">
      <nav class="crumbs" aria-label="Đường dẫn"><a href="index.html">Trang chủ</a><span aria-hidden="true">/</span><span aria-current="page">Nguồn ảnh</span></nav>
      <h1 class="t-h1">Nguồn ảnh</h1>
      <p class="t-body-lg c-muted credits__lead">Phần lớn ảnh trên Chạm Nghề do nghệ nhân đồng ý chia sẻ. Một số làng nghề chưa có ảnh riêng, nên tạm dùng ảnh minh hoạ từ Wikimedia Commons theo giấy phép ghi dưới mỗi ảnh. Ảnh đã được thu nhỏ để trang tải nhanh.</p>
      <ul class="credits__list">
${rows}
      </ul>
    </div>
  </section>
</main>
`;
fs.writeFileSync(path.join(root, 'src/pages/nguon-anh.html'), page);
console.log('nguon-anh.html:', rows ? rows.split('<li').length - 1 : 0, 'photos');
