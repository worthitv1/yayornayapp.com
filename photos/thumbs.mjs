// Small previews of every photo and the colors along its edges, written as text so they can be read and checked away from the site.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const sharp = createRequire('/tmp/pt/')('sharp'), SET = process.env.SET || 'pk', D = 'photos/' + SET + '/', OUT = 'photos/c/', T0 = Date.now();
const all = JSON.parse(fs.readFileSync(D + 'all.json', 'utf8')), P = {}; fs.mkdirSync(OUT, { recursive: true });
const hex = v => Math.min(15, Math.round(v / 17)).toString(16);
const keys = Object.keys(all.idx), rows = [], edge = {}; let at = 0;
const mean = (d, W, H, x0, x1, y0, y1) => { let r = 0, g = 0, b = 0, n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = 3 * (y * W + x); r += d[i]; g += d[i + 1]; b += d[i + 2]; n++ } return hex(r / n) + hex(g / n) + hex(b / n) };
await Promise.all([...Array(4)].map(async () => {
  while (at < keys.length) {
    const n = at++, k = keys[n], [p, o, l, w, h] = all.idx[k], f = all.packs[p]; P[f] = P[f] || fs.readFileSync(D + f); const b = P[f].subarray(o, o + l);
    try {
      const { data: d, info: { width: W, height: H } } = await sharp(b).removeAlpha().toColourspace('srgb').resize(120, 120, { fit: 'inside' }).raw().toBuffer({ resolveWithObject: true });
      edge[k] = w / h > 1.25 ? 'v' + mean(d, W, H, 0, W, 0, 3) + mean(d, W, H, 0, W, H - 3, H) : 'h' + mean(d, W, H, 0, 3, 0, H) + mean(d, W, H, W - 3, W, 0, H);
      rows[n] = k + ' ' + (await sharp(b).resize(96, 96, { fit: 'inside' }).webp({ quality: 50, effort: 3 }).toBuffer()).toString('base64');
    } catch (e) { console.log('skip', k, e.message) }
  }
}));
fs.writeFileSync(OUT + SET + '-edge.json', JSON.stringify(edge));
let part = [], size = 0, n = 0; const flush = () => { if (part.length) fs.writeFileSync(OUT + SET + '-t' + n++ + '.txt', part.join('\n')); part = []; size = 0 };
for (const r of rows) if (r) { if (size + r.length > 4.5e6) flush(); part.push(r); size += r.length + 1 } flush();
console.log('THUMBS', rows.filter(Boolean).length, 'in', n, 'files', Math.round((Date.now() - T0) / 1000) + 's');
