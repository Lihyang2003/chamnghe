// Ghép trang: src/pages/<trang>.html + src/partials -> docs/<trang>.html (GitHub Pages phục vụ thư mục docs/)
// Đầu mỗi trang có khối khai báo:
// <!--meta
// title: Tiêu đề trang
// description: Mô tả ngắn cho Google và khi chia sẻ
// nav: trai-nghiem            (mục menu đang mở; bỏ trống nếu không có)
// layout: default | auth | bare   (auth/bare: không có header/footer chung)
// body: tên-class-thêm-cho-body   (tuỳ chọn)
// -->
// CSS/JS riêng của trang được nạp tự động nếu có: assets/css/p-<trang>.css, assets/js/p-<trang>.js
// Lớp phủ dùng chung: mọi src/partials/ui-*.html được chèn cuối <body>; assets/css/ui-*.css, assets/js/ui-*.js nạp ở mọi trang.
// Dữ liệu: assets/js/data-*.js nạp ở mọi trang (trước site.js).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const src = path.join(root, 'src');
const out = path.join(root, 'docs');
const read = p => fs.readFileSync(p, 'utf8');
const exists = p => fs.existsSync(p);
const SITE = 'https://lihyang2003.github.io/chamnghe/';

const partial = name => read(path.join(src, 'partials', name + '.html'));
const header = partial('header');
const footer = partial('footer');
const uiPartials = fs.readdirSync(path.join(src, 'partials')).filter(f => /^ui-.*\.html$/.test(f)).sort().map(f => read(path.join(src, 'partials', f))).join('\n');
const list = (dir, re) => exists(path.join(out, dir)) ? fs.readdirSync(path.join(out, dir)).filter(f => re.test(f)).sort() : [];
const uiCss = list('assets/css', /^ui-.*\.css$/);
const uiJs = list('assets/js', /^ui-.*\.js$/);
const dataJs = list('assets/js', /^data-.*\.js$/);

// cache-busting: ?v=<băm nội dung>
const ver = rel => { const p = path.join(out, rel); return exists(p) ? crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex').slice(0, 8) : '0'; };
const css = rel => `<link rel="stylesheet" href="${rel}?v=${ver(rel)}">`;
const js = rel => `<script src="${rel}?v=${ver(rel)}" defer blocking="render"></script>`;

function parseMeta(html) {
  const m = html.match(/^\s*<!--meta([\s\S]*?)-->/);
  const meta = {};
  if (m) for (const line of m[1].split('\n')) { const i = line.indexOf(':'); if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  return { meta, body: m ? html.slice(m[0].length) : html };
}

const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const pages = fs.readdirSync(path.join(src, 'pages')).filter(f => f.endsWith('.html'));
for (const file of pages) {
  const slug = file.replace(/\.html$/, '');
  const { meta, body } = parseMeta(read(path.join(src, 'pages', file)));
  const layout = meta.layout || 'default';
  const title = meta.title ? `${meta.title}` : 'Chạm Nghề';
  const desc = meta.description || 'Đặt buổi làm thử nghề thủ công cùng nghệ nhân ở các làng nghề miền Tây, đi về trong ngày từ TP.HCM.';
  const image = meta.image || 'assets/img/baed8c2c98.webp';
  const url = SITE + (slug === 'index' ? '' : slug + '.html');
  let hdr = '', ftr = '';
  if (layout === 'default') {
    hdr = header.replace(new RegExp(`data-nav="${meta.nav || '__none'}"`, 'g'), `data-nav="${meta.nav}" aria-current="page"`);
    ftr = footer;
  }
  const pageCss = exists(path.join(out, `assets/css/p-${slug}.css`)) ? css(`assets/css/p-${slug}.css`) : '';
  const pageJs = exists(path.join(out, `assets/js/p-${slug}.js`)) ? js(`assets/js/p-${slug}.js`) : '';
  const extraCss = (meta.css || '').split(',').map(s => s.trim()).filter(Boolean).map(n => css(`assets/css/${n}.css`)).join('\n');
  const extraJs = (meta.js || '').split(',').map(s => s.trim()).filter(Boolean).map(n => js(`assets/js/${n}.js`)).join('\n');
  const html = `<!doctype html>
<html lang="vi" data-page="${slug}" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#cc4616">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Chạm Nghề">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}${image}">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.png" type="image/png">
<link rel="apple-touch-icon" href="favicon.png">
<script>(function(){var d=document.documentElement;d.classList.remove('no-js');d.classList.add('js');try{var u=localStorage.getItem('cn.user');if(u&&u!=='null')d.setAttribute('data-auth','in');}catch(e){}})();</script>
<script>addEventListener('pagereveal',function(e){var s=null;try{s=sessionStorage.getItem('cn.vt-photo');sessionStorage.removeItem('cn.vt-photo');}catch(x){}if(!s||!e.viewTransition)return;var im=[].slice.call(document.querySelectorAll('main img')).filter(function(i){return i.getAttribute('src')===s&&i.getBoundingClientRect().top<innerHeight;})[0];if(!im&&/^(nghe-gom-do|lang-hoa-sa-dec|nguoi-giu-nghe|bai-viet)$/.test(document.documentElement.getAttribute('data-page')))im=[].slice.call(document.querySelectorAll('main img')).filter(function(i){var r=i.getBoundingClientRect();return r.height>240&&r.top<innerHeight;})[0];window.CN_VT={found:!!im};if(im){im.style.viewTransitionName='vt-photo';e.viewTransition.finished.catch(function(){}).then(function(){im.style.viewTransitionName='';});}});</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=Bricolage+Grotesque:opsz,wght@12..96,400..800&display=swap">
${css('assets/css/tokens.css')}
${css('assets/css/base.css')}
${uiCss.map(f => css('assets/css/' + f)).join('\n')}
${extraCss}
${pageCss}
${dataJs.map(f => js('assets/js/' + f)).join('\n')}
${js('assets/js/site.js')}
${uiJs.map(f => js('assets/js/' + f)).join('\n')}
${extraJs}
${pageJs}
</head>
<body${meta.body ? ` class="${meta.body}"` : ''}>
${hdr}
${body.trim()}
${ftr}
${uiPartials}
<div class="toasts" aria-live="polite" aria-atomic="false" data-toasts></div>
</body>
</html>
`.replace(/\n{2,}/g, '\n');
  fs.writeFileSync(path.join(out, file), html);
}
console.log(`built ${pages.length} pages -> docs/`);
