// Ships Director's S4 home art (dir-s4-art drops under s4/home/<kind>/) as part of the published site: the release publishes s3/ and assets/ only,
// so a drop under s4/ is not served. Copies s4/home/<kind>/* to s3/s4home/<kind>/* and lists every file in s3/manifest.json (tests/asset-refs.js).
// Idempotent; run it whenever Director's drop changes.   usage: node tools/house/ship_s4home.js [cardroom stages items ...]   (default: cardroom)
const fs = require('fs'), path = require('path'); const ROOT = path.resolve(__dirname, '..', '..');
const kinds = process.argv.slice(2).length ? process.argv.slice(2) : ['cardroom'];
const mp = path.join(ROOT, 's3', 'manifest.json'), man = JSON.parse(fs.readFileSync(mp, 'utf8')); const have = new Set(man.files), added = new Set();
for (const k of kinds) {
  const src = path.join(ROOT, 's4', 'home', k), dst = path.join(ROOT, 's3', 's4home', k); if (!fs.existsSync(src)) throw new Error('no ' + src);
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) { if (!/\.(webp|json)$/.test(f)) continue; fs.copyFileSync(path.join(src, f), path.join(dst, f)); { const e = 's3/s4home/' + k + '/' + f; if (!have.has(e)) added.add(e); } }
}
man.files = man.files.concat([...added].sort());   /* the existing order is kept (no churn in the diff); new entries go at the end */ fs.writeFileSync(mp, JSON.stringify(man, null, 1) + '\n'); console.log('shipped', kinds.join(', '), '·', man.files.length, 'files in the manifest');
