// Finds the free-to-use photo that goes with each product name (Wikipedia's lead picture or the one named on Wikidata),
// with its photographer and license. Runs while the site is being built, one request at a time.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const UA = 'YayOrNayPhotoImport/1.0 (https://yayornayapp.com; yayornayapp.hq@gmail.com) AI-Scraper';
const C = JSON.parse(readFileSync(new URL('./w-in.json', import.meta.url)));       // [[title|0, file|0], …]
const nap = ms => new Promise(r => setTimeout(r, ms));
async function api(host, p) {
  for (let k = 0; k < 4; k++) {
    const r = await fetch(`https://${host}/w/api.php`, { method: 'POST', headers: { 'user-agent': UA, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ format: 'json', formatversion: '2', maxlag: '5', ...p }) });
    if (r.status === 403) throw new Error('403 from ' + host);
    if (r.ok) { const j = await r.json(); if (!j.error) return j; console.log(host, j.error.code); }
    await nap(4000 * (k + 1));
  }
  return {};
}
const T = [...new Set(C.map(x => x[0]).filter(Boolean))], img = {}, land = {};
for (let i = 0; i < T.length; i += 50) {
  const j = await api('en.wikipedia.org', { action: 'query', redirects: '1', prop: 'pageimages', piprop: 'name', pilicense: 'free', pilimit: '50', titles: T.slice(i, i + 50).join('|') });
  const q = j.query || {}, to = {};
  for (const x of [...(q.normalized || []), ...(q.redirects || [])]) to[x.from] = x.to;
  const by = Object.fromEntries((q.pages || []).map(p => [p.title, p]));
  for (const t of T.slice(i, i + 50)) { let z = t; for (let k = 0; k < 4 && to[z]; k++) z = to[z]; const p = by[z]; land[t] = p && !p.missing ? z : ''; if (p && p.pageimage) img[t] = p.pageimage.replace(/_/g, ' ') }
  await nap(150);
}
console.log('names', T.length, 'with a free picture', Object.keys(img).length);
const F = new Set(); for (const [t, f] of C) { if (img[t]) F.add(img[t]); if (f) F.add(f.replace(/_/g, ' ')) }
const L = [...F], info = {}, plain = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
for (let i = 0; i < L.length; i += 50) {
  const j = await api('commons.wikimedia.org', { action: 'query', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '500', iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|ImageDescription|ObjectName|Restrictions|NonFree', titles: L.slice(i, i + 50).map(f => 'File:' + f).join('|') });
  const q = j.query || {}, to = {}; for (const x of q.normalized || []) to[x.from] = x.to;
  const by = Object.fromEntries((q.pages || []).map(p => [p.title, p]));
  for (const f of L.slice(i, i + 50)) {
    const p = by[to['File:' + f] || 'File:' + f], a = p && p.imageinfo && p.imageinfo[0]; if (!a) continue; const m = a.extmetadata || {}, g = k => plain(m[k] && m[k].value);
    info[f] = [a.thumburl || '', a.width, a.height, a.mime, g('Artist').slice(0, 90), g('LicenseShortName'), (m.LicenseUrl && m.LicenseUrl.value) || '', g('ObjectName').slice(0, 80), g('ImageDescription').slice(0, 130), g('Restrictions'), a.descriptionurl || ''];
  }
  await nap(150);
}
mkdirSync('photos/c', { recursive: true });
writeFileSync('photos/c/w.json', JSON.stringify({ img, land, info }));
console.log('files', L.length, 'found', Object.keys(info).length);
