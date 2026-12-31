// Well-known brands and everyday products: takes the photo from the product's own Wikipedia article when there is one,
// and searches Wikimedia Commons by name otherwise. Lists the best few for each. One request at a time.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const UA = 'YayOrNayPhotoImport/1.0 (https://yayornayapp.com; yayornayapp.hq@gmail.com) AI-Scraper';
const need = JSON.parse(readFileSync(new URL('./n5-in.json', import.meta.url))), T0 = Date.now(), MAX = 12 * 60e3;
const nap = ms => new Promise(r => setTimeout(r, ms));
async function api(host, p) {
  for (let k = 0; k < 4; k++) {
    let r; try { r = await fetch(`https://${host}/w/api.php`, { method: 'POST', headers: { 'user-agent': UA, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ format: 'json', formatversion: '2', maxlag: '5', ...p }), signal: AbortSignal.timeout(25000) }) } catch (e) { await nap(2000); continue }
    if (r.status === 403) throw new Error('403 from ' + host);
    if (r.ok) { const j = await r.json(); if (!j.error) return j; console.log(host, j.error.code) }
    await nap(3000 * (k + 1));
  }
  return {};
}
const plain = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const II = { prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '500', iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|ObjectName|Restrictions' };
const row = p => { const a = p.imageinfo && p.imageinfo[0]; if (!a) return null; const m = a.extmetadata || {}, g = k => plain(m[k] && m[k].value); return [p.title.replace(/^File:/, ''), (a.thumburl || '').split('?utm')[0], a.width, a.height, a.mime, g('Artist').slice(0, 90), g('LicenseShortName'), (m.LicenseUrl && m.LicenseUrl.value) || '', g('ObjectName').slice(0, 80), g('Restrictions'), a.descriptionurl || ''] };
const FREE = /^(CC BY|CC0|Public domain|CC SA|Copyrighted free use|FAL|No restrictions|Attribution|Apache|MIT)/i;
const NO = /interior|\brear\b|heck|\bback\b|engine|motor(raum)?\b|dashboard|cockpit|innen|logo|badge|emblem|detail|close.?up|wheel|trunk|label|\bsign|drawing|diagram|\bmap\b|poster|advert|\bad\b|brochure|patent|manual|sketch|chart|graph|screenshot|\bui\b|teardown|disassembl|broken|crash|accident|wreck|police|taxi|race|racing|rally|people|\bman\b|\bwoman\b|\bgirl\b|\bboy\b|museum plaque|stamp|coin|box art|x-ray/i;
function best(list, name) {
  const w = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9]+/g) || [];
  return list.filter(x => x && /jpeg|png|webp|tiff/.test(x[4]) && x[2] >= 420 && x[3] >= 300 && FREE.test(x[6]) && !/personality/i.test(x[9])).map(x => {
    const t = (x[0] + ' ' + x[8]).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), j = t.replace(/[^a-z0-9]/g, ''), r = x[2] / x[3];
    let s = 3 * w.filter(k => t.includes(k) || j.includes(k)).length / w.length; if (NO.test(t)) s -= 2; if (/front|cropped|white background|nobg|transparent|isolated|studio/.test(t)) s += .8; if (r > 1.1 && r < 2) s += .4; if (r < .5 || r > 3) s -= 1; if (x[2] >= 1200) s += .3;
    return [s, x];
  }).sort((a, b) => b[0] - a[0]).slice(0, 6).map(([s, x]) => [Math.round(s * 10) / 10, ...x]);
}
const out = {}, lead = {}; let n = 0;
/* 1. the free photo at the top of the Wikipedia article with that name */
for (let i = 0; i < need.length; i += 50) {
  const part = need.slice(i, i + 50), j = (await api('en.wikipedia.org', { action: 'query', redirects: '1', prop: 'pageimages', piprop: 'name', pilicense: 'free', pilimit: '50', titles: part.join('|') })).query || {}; await nap(120);
  const go = {}; for (const x of [...(j.normalized || []), ...(j.redirects || [])]) go[x.from] = x.to; const img = {}; for (const p of j.pages || []) if (p.pageimage) img[p.title] = 'File:' + p.pageimage.replace(/_/g, ' ');
  const f = {}; for (const t of part) { let q = t; for (let k = 0; k < 4 && go[q]; k++) q = go[q]; if (img[q]) f[t] = img[q] }
  const L = [...new Set(Object.values(f))]; if (!L.length) continue; const r = await api('commons.wikimedia.org', { action: 'query', ...II, titles: L.join('|') }), by = {}; await nap(120);
  for (const p of ((r.query || {}).pages) || []) by[p.title] = row(p); for (const t in f) if (by[f[t]]) lead[t] = by[f[t]];
}
console.log('articles with a photo', Object.keys(lead).length, Math.round((Date.now() - T0) / 1000) + 's');
for (const t in lead) { const l = best([lead[t]], t); if (l.length) out[t] = [[...l[0], 'article']] }
/* 2. everything whose article photo is missing or not clearly about it: search by name */
for (const name of need) {
  if (Date.now() - T0 > MAX) break; if (out[name] && out[name][0][0] >= 2.9) continue; n++;
  const j = await api('commons.wikimedia.org', { action: 'query', generator: 'search', gsrsearch: 'intitle:"' + name.replace(/"/g, '') + '" filetype:bitmap', gsrnamespace: '6', gsrlimit: '25', ...II });
  const l = best((((j.query || {}).pages) || []).sort((a, b) => a.index - b.index).map(row), name).slice(0, 5); await nap(80); if (l.length) out[name] = [...(out[name] || []), ...l];
}
mkdirSync('photos/c', { recursive: true }); writeFileSync('photos/c/n5b.json', JSON.stringify({ out, seen: n }));
console.log('searched', n, 'of', need.length, 'found photos for', Object.keys(out).length, Math.round((Date.now() - T0) / 1000) + 's');
