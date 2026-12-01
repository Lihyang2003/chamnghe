// Tải ảnh và icon từ mã get_design_context của Figma về docs/assets.
// Cách dùng: node tools/figma-assets.mjs <file-mã.txt> [file-mã-2.txt ...]
// - Đọc các dòng `const imgTen = "https://www.figma.com/api/mcp/asset/....";`
// - SVG lưu ở docs/assets/icons/<ten>.svg (trùng tên mà khác nội dung thì thêm -2, -3...)
// - Ảnh raster đổi sang WebP (rộng tối đa 2000px) và lưu ở docs/assets/img/<băm>.webp
// - Ghi <file-mã>.local.txt: bản mã đã thay URL tạm bằng đường dẫn cục bộ (/assets/...)
// - Cập nhật docs/assets/manifest.json (băm nội dung -> đường dẫn) để không tải trùng.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const assets = path.join(root, 'docs', 'assets');
const manifestPath = path.join(assets, 'manifest.json');
fs.mkdirSync(path.join(assets, 'icons'), { recursive: true });
fs.mkdirSync(path.join(assets, 'img'), { recursive: true });
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};

const kebab = s => s.replace(/^img/, '').replace(/\d+$/, '').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase() || 'icon';

async function fetchBytes(url) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (i === 3) throw e;
      await new Promise(res => setTimeout(res, 800 * (i + 1)));
    }
  }
}

async function handle(name, url) {
  const buf = await fetchBytes(url);
  const hash = crypto.createHash('sha1').update(buf).digest('hex');
  if (manifest[hash]) return manifest[hash];
  const isSvg = url.endsWith('.svg') || buf.slice(0, 200).toString().includes('<svg');
  let rel;
  if (isSvg) {
    const base = kebab(name);
    let n = 1, file;
    do { file = `icons/${base}${n > 1 ? '-' + n : ''}.svg`; n++; } while (fs.existsSync(path.join(assets, file)));
    fs.writeFileSync(path.join(assets, file), buf);
    rel = file;
  } else {
    rel = `img/${hash.slice(0, 10)}.webp`;
    const img = sharp(buf);
    const meta = await img.metadata();
    await img.resize({ width: Math.min(meta.width || 2000, 2000), withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(assets, rel));
  }
  manifest[hash] = 'assets/' + rel;
  return manifest[hash];
}

for (const codeFile of process.argv.slice(2)) {
  let code = fs.readFileSync(codeFile, 'utf8');
  const re = /const (img\w+) = "(https:\/\/www\.figma\.com\/api\/mcp\/asset\/[^"]+)";/g;
  const jobs = [...code.matchAll(re)];
  const map = {};
  for (let i = 0; i < jobs.length; i += 6) {
    await Promise.all(jobs.slice(i, i + 6).map(async m => { map[m[1]] = await handle(m[1], m[2]); }));
  }
  for (const [k, v] of Object.entries(map)) code = code.replace(new RegExp(`const ${k} = "[^"]+";`), `const ${k} = "${v}";`);
  const out = codeFile.replace(/\.txt$/, '') + '.local.txt';
  fs.writeFileSync(out, code);
  console.log(`${path.basename(codeFile)}: ${jobs.length} assets -> ${path.basename(out)}`);
  for (const [k, v] of Object.entries(map)) console.log(`  ${k} -> ${v}`);
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
