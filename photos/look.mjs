// Looks at every photo with an open picture-and-words model (CLIP) while the site is being built:
// does the photo show a product, and does it fit the product's name? Results go to photos/c/look.json for the check by eye.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const need = createRequire('/tmp/pt/'), sharp = need('sharp');
let T; try { T = need('@huggingface/transformers') } catch (e) { console.log('second way:', e.code || e.message); T = await import('file:///tmp/pt/node_modules/@huggingface/transformers/dist/transformers.node.mjs') }
const { AutoTokenizer, AutoProcessor, CLIPTextModelWithProjection, CLIPVisionModelWithProjection, RawImage } = T;
const T0 = Date.now(), MAX = +(process.env.LOOK_MINUTES || 14) * 60e3, HOME = 'https://yayornayapp.com/photos/c/';
const all = { idx: {}, packs: [] }; for (const d of (process.env.SETS || 'pk').split(',')) try { const a = JSON.parse(fs.readFileSync('photos/' + d + '/all.json', 'utf8')), n = all.packs.length; for (const p of a.packs) all.packs.push('photos/' + d + '/' + p); for (const k in a.idx) { const v = a.idx[k]; v[0] += n; all.idx[k] = v } } catch (e) { console.log('no set', d) }
const N = JSON.parse(fs.readFileSync('photos/names.json', 'utf8'));      // key -> [name, kind, shelf]
let old = { r: {} }; try { const r = await fetch(HOME + 'look.json?x=' + T0); if (r.ok) old = await r.json() } catch (e) {}
const id = 'Xenova/clip-vit-base-patch32', dtype = process.env.LOOK_TYPE || 'fp32';
const tok = await AutoTokenizer.from_pretrained(id), txt = await CLIPTextModelWithProjection.from_pretrained(id, { dtype }), proc = await AutoProcessor.from_pretrained(id), vis = await CLIPVisionModelWithProjection.from_pretrained(id, { dtype });
console.log('model ready', Math.round((Date.now() - T0) / 1000) + 's');
const unit = (d, n) => { const o = []; for (let i = 0; i < d.length; i += n) { const v = d.slice(i, i + n); let s = 0; for (const x of v) s += x * x; s = Math.sqrt(s); o.push(v.map(x => x / s)) } return o };
const words = async a => { const o = []; for (let i = 0; i < a.length; i += 64) { const t = tok(a.slice(i, i + 64), { padding: true, truncation: true }), { text_embeds: e } = await txt(t); o.push(...unit(e.data, e.dims[1])) } return o };
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s };
const P = {
  bar: [['a photo of the front of a food package', 'a product photo of a packaged grocery item', 'a photo of a bottle of a drink', 'a photo of a can', 'a photo of a jar', 'a photo of a snack bag', 'a photo of a box of food', 'a photo of a tube or bottle of cream', 'a photo of a carton', 'a photo of a tub of food', 'a photo of a bar of soap or a cosmetic product', 'a photo of a cleaning product'],
    ['a photo of a nutrition facts label', 'a photo of an ingredients list in small text', 'a photo of a barcode', 'a photo of the back of a package with small text', 'a photo of a person', 'a photo of a hand holding a package', 'a blurry photo', 'a very dark photo', 'a photo of a receipt', 'a photo of shelves in a supermarket', 'a photo of food on a plate', 'a screenshot of a phone', 'a photo of an empty table', 'a photo of a price tag', 'a photo of several different products together', 'a photo of an opened or empty package', 'a photo of a computer screen']],
  com: [['a photo of a car', 'a photo of a motorcycle', 'a photo of a mobile phone', 'a photo of a camera', 'a photo of a computer', 'a photo of a musical instrument', 'a photo of a toy', 'a photo of a tool', 'a photo of a kitchen appliance', 'a photo of furniture', 'a photo of shoes', 'a photo of clothing', 'a photo of fruit or vegetables', 'a photo of a board game', 'a photo of a wristwatch', 'a photo of a video game console', 'a photo of sports equipment', 'a photo of an electronic device', 'a product on a white background', 'a photo of a camera lens', 'a photo of a tractor or lawn mower', 'a photo of a boat', 'a photo of a bicycle', 'a photo of a bag', 'a photo of a hamburger or fast food', 'a photo of a synthesizer keyboard', 'a photo of a drone', 'a photo of a pen'],
    ['a photo of a building', 'a company logo', 'a portrait of a person', 'a photo of people in a street', 'a photo of a landscape', 'a drawing or painting', 'a diagram or a map', 'a screenshot', 'a photo of a crowd at a trade show', 'a photo of a page of text', 'a black and white historical photo', 'the interior of a car', 'the rear of a car', 'a photo of a plant growing in a field', 'a photo of a flower', 'a photo of a shop front', 'a photo of a musician playing on stage', 'a photo of an athlete playing sports', 'a photo of a circuit board', 'a photo of a soldier', 'a photo of an animal']] };
const V = {}; for (const k in P) V[k] = [...await words(P[k].flat())];
const keys = Object.keys(all.idx).filter(k => N[k] && !old.r[k]), packs = {}; console.log('to look at', keys.length, 'done before', Object.keys(old.r).length);
const read = k => { const [p, o, l] = all.idx[k], f = all.packs[p]; packs[f] = packs[f] || fs.readFileSync(f); return packs[f].subarray(o, o + l) };
/* words for the names, by shelf, so a photo can be compared with other names on the same shelf */
const by = {}; for (const k in all.idx) if (N[k]) (by[N[k][2]] = by[N[k][2]] || []).push(k);
const E = {}; { const ks = Object.values(by).flat(), e = await words(ks.map(k => 'a photo of ' + N[k][0])); ks.forEach((k, i) => E[k] = e[i]) } console.log('names ready', Math.round((Date.now() - T0) / 1000) + 's');
const res = old.r; let done = 0;
for (let i = 0; i < keys.length && Date.now() - T0 < MAX; i += 16) {
  const ks = keys.slice(i, i + 16), im = await Promise.all(ks.map(async k => { try { const { data } = await sharp(read(k)).resize(224, 224, { fit: 'contain', background: '#fff' }).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return new RawImage(new Uint8Array(data), 224, 224, 3) } catch (e) { return null } }));
  const g = ks.filter((k, j) => im[j]), { image_embeds: e } = await vis(await proc(im.filter(Boolean))), u = unit(e.data, e.dims[1]);
  g.forEach((k, j) => { const set = N[k][1] === 'w' ? 'com' : 'bar', v = u[j], s = V[set].map(t => Math.exp(100 * dot(v, t))), S = s.reduce((a, b) => a + b, 0), np = P[set][0].length; let good = 0, top = 0; s.forEach((x, n) => { if (n < np) good += x; if (x > s[top]) top = n });
    const own = dot(v, E[k]), sh = by[N[k][2]]; let less = 0, c = 0; const step = Math.max(1, Math.floor(sh.length / 250)); for (let n = 0; n < sh.length; n += step) if (sh[n] !== k) { c++; if (dot(v, E[sh[n]]) < own) less++ }
    res[k] = [Math.round(100 * good / S), top, Math.round(1000 * own), c ? Math.round(100 * less / c) : 100] });
  done += ks.length; if (done % 1600 < 16) console.log('looked at', done, Math.round((Date.now() - T0) / 1000) + 's');
}
fs.mkdirSync('photos/c', { recursive: true }); fs.writeFileSync('photos/c/look.json', JSON.stringify({ p: P, r: res }));
console.log('LOOKED', Object.keys(res).length, 'of', Object.keys(all.idx).filter(k => N[k]).length, Math.round((Date.now() - T0) / 1000) + 's');
