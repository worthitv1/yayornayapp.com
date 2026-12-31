// Runs while the site is being built. Brings in the photo for each product in photos/big-in.json, makes it small (at most 400 px),
// measures it, and keeps everything in a few packs (photos/pk) so the next build does not have to download it again.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const sharp = createRequire('/tmp/pt/')('sharp');
const UA = 'YayOrNayPhotoImport/1.0 (https://yayornayapp.com; yayornayapp.hq@gmail.com) AI-Scraper', SET = process.env.SET || 'pk', HOME = 'https://yayornayapp.com/photos/' + SET + '/', DIR = 'photos/' + SET + '/';
const T0 = Date.now(), MAX = +(process.env.PHOTO_MINUTES || 16) * 60e3, left = () => MAX - (Date.now() - T0), nap = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(DIR, { recursive: true });
const IN = JSON.parse(fs.readFileSync(process.env.LIST || 'photos/big-in.json', 'utf8'));                 // [[key, kind, code, rev] or [key, 'w', address]]
let all = { packs: [], idx: {}, miss: {} };
/* 1. what earlier builds already brought in. If it cannot be read, the build stops here, so a half-empty copy never replaces it. */
const again = async (path, json) => { for (let k = 0; k < 7; k++) { try { const r = await fetch(HOME + path + '?x=' + Date.now(), { signal: AbortSignal.timeout(90000) }); if (r.status === 404 && json) return null; if (r.ok) return json ? await r.json() : Buffer.from(await r.arrayBuffer()); console.log('again:', path, r.status) } catch (e) { console.log('again:', path, e.message) } await nap(3000 * (k + 1)) } console.log('STOP: could not read ' + path); process.exit(1) };
{ const old = await again('all.json', true); if (old) { all = old; for (const p of all.packs) fs.writeFileSync(DIR + p, await again(p)); console.log('kept', all.packs.length, 'packs,', Object.keys(all.idx).length, 'photos') } else if (SET === 'pk' && !process.env.FRESH) { console.log('STOP: the packs are not on the live site'); process.exit(1) } else console.log('starting fresh') }
let buf = [], size = 0, n = all.packs.length;
const flush = () => { if (!buf.length) return; const f = 'p' + n + '.bin'; fs.writeFileSync(DIR + f, Buffer.concat(buf)); all.packs.push(f); buf = []; size = 0; n++ };
async function measure(b) {
  const { data: d, info } = await sharp(b).removeAlpha().toColourspace('srgb').resize(96, 96, { fit: 'inside' }).raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, g = new Float64Array(W * H); let s = 0, s2 = 0;
  for (let i = 0; i < W * H; i++) { const v = .299 * d[3 * i] + .587 * d[3 * i + 1] + .114 * d[3 * i + 2]; g[i] = v; s += v; s2 += v * v }
  const mean = s / (W * H), std = Math.sqrt(s2 / (W * H) - mean * mean);
  const e = []; for (let x = 0; x < W; x++) e.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) e.push(y * W, y * W + W - 1);
  let r = 0, gg = 0, bb = 0; for (const i of e) { r += d[3 * i]; gg += d[3 * i + 1]; bb += d[3 * i + 2] } r /= e.length; gg /= e.length; bb /= e.length;
  let es = 0; for (const i of e) es += Math.abs(d[3 * i] - r) + Math.abs(d[3 * i + 1] - gg) + Math.abs(d[3 * i + 2] - bb);
  return [mean | 0, std | 0, r | 0, gg | 0, bb | 0, es / e.length / 3 | 0];
}
async function sharpness(b) {                                                            // how crisp the photo is at its own size
  const { data: d, info } = await sharp(b).greyscale().raw().toBuffer({ resolveWithObject: true }); const W = info.width, H = info.height; let s = 0, s2 = 0, c = 0;
  for (let y = 1; y < H - 1; y += 2) for (let x = 1; x < W - 1; x += 2) { const i = y * W + x, l = 4 * d[i] - d[i - 1] - d[i + 1] - d[i - W] - d[i + W]; s += l; s2 += l * l; c++ }
  return Math.round(s2 / c - (s / c) ** 2);
}
async function put(key, b) {
  const m = await sharp(b).metadata(), im = sharp(b).rotate().flatten({ background: '#fff' }).resize(400, 400, { fit: 'inside', withoutEnlargement: true });
  const o = await im.webp({ quality: 74, effort: 4 }).toBuffer({ resolveWithObject: true });
  const png = await sharp(b).rotate().flatten({ background: '#fff' }).resize(400, 400, { fit: 'inside', withoutEnlargement: true }).png({ compressionLevel: 1 }).toBuffer();
  const q = [...await measure(png), await sharpness(png)];
  if (size + o.data.length > 22e6) flush();
  all.idx[key] = [n, size, o.data.length, o.info.width, o.info.height, m.width, m.height, ...q]; buf.push(o.data); size += o.data.length;
}
const HOST = { f: 'openfoodfacts', b: 'openbeautyfacts', p: 'openpetfoodfacts', h: 'openproductsfacts' };
const paths = c => { const z = c.padStart(13, '0'), a = `${z.slice(0, 3)}/${z.slice(3, 6)}/${z.slice(6, 9)}/${z.slice(9)}`; return c.length >= 13 ? [a] : c.length > 8 ? [a, `${c.slice(0, 3)}/${c.slice(3, 6)}/${c.slice(6, 9)}/${c.slice(9)}`] : [a, c] };
async function grab(u) {
  for (let k = 0; k < 3; k++) try {
    const r = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(25000) });
    if (r.status === 404 || r.status === 400) return null; if (r.status === 403) return 403;
    if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); if (b.length > 1500) return b; return null }
    await nap(1000 * Math.min(30, +(r.headers.get('retry-after') || 4 * (k + 1))));
  } catch (e) { await nap(1200) }
  return undefined;
}
const todo = IN.filter(x => !all.idx[x[0]] && !all.miss[x[0]]), Q = todo.filter(x => x[1] !== 'w'), W = todo.filter(x => x[1] === 'w'); let ok = 0, no = 0, stop = {};
console.log('to bring in', Q.length, 'barcode photos and', W.length, 'Commons photos');
const keep = async (x, b) => { try { await put(x[0], b); ok++ } catch (e) { all.miss[x[0]] = 'bad picture'; no++ } if ((ok + no) % 1000 === 0) console.log(ok, 'in', no, 'missing', Math.round((Date.now() - T0) / 1000) + 's') };
await Promise.all([
  ...[...Array(6)].map(async () => { while (Q.length && left() > 0 && !stop.q) { const x = Q.shift(); let b; for (const p of paths(x[2])) { b = await grab(`https://images.${HOST[x[1]]}.org/images/products/${p}/front_en.${x[3]}.400.jpg`); if (b === 403) { stop.q = 'refused'; break } if (b) break } if (stop.q) break; if (b) await keep(x, b); else if (b === null) { all.miss[x[0]] = 'not there'; no++ } await nap(40) } }),
  ...[...Array(2)].map(async () => { while (W.length && left() > 0 && !stop.w) { const x = W.shift(), b = await grab(x[2]); if (b === 403) { stop.w = 'refused'; break } if (b) await keep(x, b); else if (b === null) { all.miss[x[0]] = 'not there'; no++ } await nap(120) } })
]);
flush(); fs.writeFileSync(DIR + 'all.json', JSON.stringify(all));
console.log('PACKS', JSON.stringify({ photos: Object.keys(all.idx).length, brought: ok, missing: no, waiting: Q.length + W.length, stop, packs: all.packs.length, seconds: Math.round((Date.now() - T0) / 1000) }));
