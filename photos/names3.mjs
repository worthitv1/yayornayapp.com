// Second look: for names whose first photo was missing or wrong, reads the product's own photo category on Wikimedia Commons
// and lists the best few. Also finds one example photo for each kind of local place. One request at a time.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const UA = 'YayOrNayPhotoImport/1.0 (https://yayornayapp.com; yayornayapp.hq@gmail.com) AI-Scraper';
const { need, places } = JSON.parse(readFileSync(new URL('./n3-in.json', import.meta.url))), T0 = Date.now(), MAX = 9 * 60e3;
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
  }).sort((a, b) => b[0] - a[0]).slice(0, 4).map(([s, x]) => [Math.round(s * 10) / 10, ...x]);
}
const out = {}, pl = {};
for (const [key, titles] of places) {
  const j = await api('en.wikipedia.org', { action: 'query', redirects: '1', prop: 'pageimages', piprop: 'name', pilicense: 'free', pilimit: '50', titles: titles.join('|') });
  const f = (((j.query || {}).pages) || []).map(p => p.pageimage).filter(Boolean).map(x => 'File:' + x.replace(/_/g, ' ')); await nap(120);
  if (f.length) { const q = await api('commons.wikimedia.org', { action: 'query', ...II, titles: f.join('|') }); pl[key] = (((q.query || {}).pages) || []).map(row).filter(Boolean); await nap(120) }
}
console.log('places', Object.keys(pl).length, 'of', places.length);
let n = 0; for (const [name, cats] of need) {
  if (Date.now() - T0 > MAX) break; n++;
  for (const c of cats) {
    const j = await api('commons.wikimedia.org', { action: 'query', generator: 'categorymembers', gcmtitle: 'Category:' + c, gcmtype: 'file', gcmlimit: '40', ...II });
    const l = best((((j.query || {}).pages) || []).map(row), name); await nap(90);
    if (l.length) { out[name] = l; break }
  }
}
mkdirSync('photos/c', { recursive: true }); writeFileSync('photos/c/n3.json', JSON.stringify({ out, pl }));
console.log('looked at', n, 'of', need.length, 'found photos for', Object.keys(out).length, Math.round((Date.now() - T0) / 1000) + 's');
