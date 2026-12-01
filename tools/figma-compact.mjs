// Rút gọn mã React/Tailwind từ get_design_context để đọc nhanh hơn (không dùng để chạy).
// Cách dùng: node tools/figma-compact.mjs <file.local.txt> > <file.compact.txt>
import fs from 'node:fs';
let s = fs.readFileSync(process.argv[2], 'utf8');
const rules = [
  [/ data-node-id="[^"]*"/g, ''],
  [/ id=\{[^}]*\}/g, ''],
  [/ id="node-[^"]*"/g, ''],
  [/ style=\{\{ fontVariationSettings: '[^']*' \}\}/g, ''],
  [/\[word-break:break-word\] ?/g, ''],
  [/\b(not-italic|relative|shrink-0|content-stretch|overflow-clip|min-w-px|max-w-none|pointer-events-none)\b ?/g, ''],
  [/absolute block inset-0 size-full/g, 'fill'],
  [/font-\['Be_Vietnam_Pro:([A-Za-z]+)'\]/g, 'BVP-$1'],
  [/font-\["Be_Vietnam_Pro:([A-Za-z]+)"\]/g, 'BVP-$1'],
  [/font-\['Bricolage_Grotesque:([A-Za-z]+)'\]/g, 'BG-$1'],
  [/font-\["Bricolage_Grotesque:([A-Za-z]+)"\]/g, 'BG-$1'],
  [/font-(semibold|bold|extrabold|medium)\b ?/g, ''],
  [/text-\[color:var\(--([a-z\-\\\/0-9]+),[^)]*\)\]/g, (m, v) => 'c:' + v.replace(/\\\//g, '/')],
  [/bg-\[var\(--([a-z\-\\\/0-9]+),[^)]*\)\]/g, (m, v) => 'bg:' + v.replace(/\\\//g, '/')],
  [/border-\[var\(--([a-z\-\\\/0-9]+),[^)]*\)\]/g, (m, v) => 'bd:' + v.replace(/\\\//g, '/')],
  [/className=/g, 'cls='],
  [/ +"/g, '"'],
  [/" +/g, '"'],
];
for (const [a, b] of rules) s = s.replace(a, b);
s = s.split('\n').filter(l => l.trim()).join('\n');
process.stdout.write(s);
