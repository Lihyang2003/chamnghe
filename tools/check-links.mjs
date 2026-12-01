// Kiểm tra link nội bộ, ảnh và CSS/JS trong docs/*.html: file có tồn tại không, #neo có trên trang đích không.
// Cách dùng: node tools/check-links.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', 'docs');
const pages = fs.readdirSync(root).filter(f => f.endsWith('.html'));
const ids = {};
for (const p of pages) ids[p] = new Set([...fs.readFileSync(path.join(root, p), 'utf8').matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
const jsText = fs.readdirSync(path.join(root, 'assets/js')).map(f => fs.readFileSync(path.join(root, 'assets/js', f), 'utf8')).join('\n');
let bad = 0;
for (const p of pages) {
  const html = fs.readFileSync(path.join(root, p), 'utf8');
  for (const m of html.matchAll(/\s(?:href|src|data-src)="([^"]+)"/g)) {
    let u = m[1].replace(/&amp;/g, '&');
    if (/^(https?:|mailto:|tel:|data:|#$|javascript:)/.test(u)) continue;
    const [file, hash] = u.split('#');
    const clean = file.split('?')[0];
    if (!clean) { if (hash && !ids[p].has(hash) && !jsText.includes(`id="${hash}"`) && !jsText.includes(`'${hash}'`)) { console.log(`${p}: missing anchor #${hash}`); bad++; } continue; }
    const target = path.join(root, clean);
    if (!fs.existsSync(target)) { console.log(`${p}: missing ${clean}`); bad++; continue; }
    if (hash && clean.endsWith('.html') && ids[clean] && !ids[clean].has(hash) && !jsText.includes(`'${hash}'`) && !jsText.includes(`"${hash}"`)) { console.log(`${p}: ${clean} has no #${hash}`); bad++; }
  }
}
// đường dẫn ảnh viết trong JS/dữ liệu
for (const m of jsText.matchAll(/['"](assets\/(?:img|icons)\/[^'"]+)['"]/g)) {
  if (!fs.existsSync(path.join(root, m[1]))) { console.log(`js: missing ${m[1]}`); bad++; }
}
for (const m of jsText.matchAll(/['"]([a-z0-9-]+\.html)(?:[?#][^'"]*)?['"]/g)) {
  if (!fs.existsSync(path.join(root, m[1]))) { console.log(`js: link to missing page ${m[1]}`); bad++; }
}
console.log(bad ? `${bad} problem(s)` : `OK: ${pages.length} pages, no broken links`);
process.exitCode = bad ? 1 : 0;
