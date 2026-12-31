// puts every photo from the packs into its own file, for looking at them side by side
import fs from 'node:fs';
const D = 'photos/pk/', all = JSON.parse(fs.readFileSync(D + 'all.json', 'utf8')), P = all.packs.map(f => fs.readFileSync(D + f)); fs.mkdirSync('photos/x', { recursive: true });
for (const [k, v] of Object.entries(all.idx)) fs.writeFileSync('photos/x/' + k + '.webp', P[v[0]].subarray(v[1], v[1] + v[2])); console.log('unpacked', Object.keys(all.idx).length);
