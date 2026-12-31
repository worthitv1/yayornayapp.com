// Runs while the site is being built: puts every product photo of the big list into the site as /photos/b/<number>.webp, and one example photo
// for each kind of local place as /photos/pl/<name>.webp. The photos are carried over from the live site in packs, so nothing is downloaded again.
// If a photo is missing, the build stops with an error and the live site stays exactly as it was.
import fs from 'node:fs';
const HOME = 'https://yayornayapp.com/photos/', T0 = Date.now(), nap = ms => new Promise(r => setTimeout(r, ms));
const F = JSON.parse(fs.readFileSync('photos/final.json', 'utf8'));                       // {sets:[pack folders], b:[photo keys, in order], p:{place: key}}
const get = async (path, json) => { for (let k = 0; k < 6; k++) { try { const r = await fetch(HOME + path + '?x=' + T0 + k, { signal: AbortSignal.timeout(90000) }); if (r.ok) return json ? await r.json() : Buffer.from(await r.arrayBuffer()); console.log(path, r.status) } catch (e) { console.log(path, e.message) } await nap(4000 * (k + 1)) } throw new Error('could not read ' + path) };
const at = new Map();
for (const s of [...F.sets, ...(F.keep || [])]) {
  let all; const dir = 'photos/' + s + '/'; fs.mkdirSync(dir, { recursive: true });
  if (fs.existsSync(dir + 'all.json')) all = JSON.parse(fs.readFileSync(dir + 'all.json', 'utf8')); else { all = await get(s + '/all.json', true); fs.writeFileSync(dir + 'all.json', JSON.stringify(all)) }
  const packs = []; for (const p of all.packs) { if (!fs.existsSync(dir + p)) fs.writeFileSync(dir + p, await get(s + '/' + p)); packs.push(fs.readFileSync(dir + p)) }
  for (const k in all.idx) { const [p, o, l] = all.idx[k]; at.set(k, packs[p].subarray(o, o + l)) }
}
/* small files for the check by eye that the next step still needs */
fs.mkdirSync('photos/c', { recursive: true }); for (const f of F.carry || []) try { const r = await fetch(HOME + 'c/' + f + '?x=' + T0); if (r.ok) fs.writeFileSync('photos/c/' + f, Buffer.from(await r.arrayBuffer())); else console.log('not there', f) } catch (e) { console.log('not there', f) }
const need = k => { const b = at.get(k); if (!b || b.length < 300 || b.subarray(0, 4).toString() !== 'RIFF') throw new Error('no photo for ' + k); return b };
fs.rmSync('photos/b', { recursive: true, force: true }); fs.mkdirSync('photos/b', { recursive: true }); fs.mkdirSync('photos/pl', { recursive: true });
F.b.forEach((k, i) => fs.writeFileSync('photos/b/' + (i + 1) + '.webp', need(k))); for (const p in F.p) fs.writeFileSync('photos/pl/' + p + '.webp', need(F.p[p]));
console.log('PLACED', F.b.length, 'product photos and', Object.keys(F.p).length, 'place photos in', Math.round((Date.now() - T0) / 1000) + 's');
