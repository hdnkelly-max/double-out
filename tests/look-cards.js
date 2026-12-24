// The new cards (tc/look/30cards.js): node only, no browser. Every card in the catalogue gives a picture that is on disk (the new one where it has been shot, its own old one where not),
// every new picture belongs to a real card and is 5:7, no card shows another card's picture, names, numbers and rarities come from TC_DATA unchanged, and ?look=0 leaves the old cards alone.
// usage: node tests/look-cards.js [dir]
const fs = require('fs'), path = require('path'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..')), f = [], rd = p => fs.readFileSync(path.join(dir, p), 'utf8'), ok = (c, m) => { if (!c) f.push(m); };
const walk = d => fs.existsSync(path.join(dir, d)) ? fs.readdirSync(path.join(dir, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]) : [];
const files = walk('s4/look/cards').map(x => x.slice(8)), src = rd('tc/look/30cards.js');
const run = look => { const w = { TOPS_S4FLAG: true, TOPS_LOOK: look, TOPS_LOOK_FILES: files, TOPS_LV: {} }; new Function('window', rd('tc/data.js') + '\n' + rd('tc/cards4.js'))(w); const before = JSON.stringify(w.TC_DATA); new Function('window', src)(w); ok(JSON.stringify(w.TC_DATA) === before, 'TC_DATA changed'); return w; };
const off = run(false); ok(!off.TOPS_CARD && !off.TOPS_CARD_URL, '?look=0 still draws the new cards');
const w = run(true), C = w.TOPS_CARD, L = w.TC_DATA.CARDS, ids = new Set(L.map(c => c.id)); ok(C && L.length === 216, 'component or catalogue missing ' + (L && L.length));
const wh = p => { const b = fs.readFileSync(path.join(dir, p)); const t = b.toString('latin1', 12, 16); return t === 'VP8 ' ? [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383] : t === 'VP8L' ? [1 + (b.readUInt32LE(21) & 16383), 1 + (b.readUInt32LE(21) >> 14 & 16383)] : t === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : [0, 0]; };
const seen = new Map(); let fresh = 0;
for (const c of L) {
  const own = c.art.split('/').pop();
  for (const k of ['t', '']) { const u = C.url(c.id, k).split('?')[0]; ok(C.has(c.id) ? u.endsWith('/' + c.id + '.webp') : u === c.art, `${c.id}: shows ${u}`); if (C.has(c.id)) ok(fs.existsSync(path.join(dir, u)), `${c.id}: ${u} is not there`); else ok(fs.existsSync(path.join(dir, 's3', u)) || fs.existsSync(path.join(dir, u)) || !fs.existsSync(path.join(dir, 'assets/cards/art')), `${c.id}: no picture at all`); }
  if (C.has(c.id)) { fresh++; const h = require('crypto').createHash('sha1').update(fs.readFileSync(path.join(dir, C.url(c.id, 't').split('?')[0]))).digest('hex'); ok(!seen.has(h), `${c.id} and ${seen.get(h)} are the same picture`); seen.set(h, c.id); ok(w.TOPS_CARD_URL('assets/cards/art/' + own) === C.url(c.id, 't'), `${c.id}: other screens still get ${w.TOPS_CARD_URL('assets/cards/art/' + own)}`); }
  const m = C.html(c.id); ok(m.includes(`data-r="${c.rarity}"`) && m.includes(`No. ${String(c.no).padStart(3, '0')}`) && m.replace(/<\/?span[^>]*>/g, '').includes(c.name.replace(/&/g, '&amp;')), `${c.id}: label`); ok(!/undefined|null/.test(m), `${c.id}: undefined in the card`); ok(!!C.SET[c.set], `${c.id}: no stamp for set ${c.set}`);
}
for (const x of files) { const m = /^cards\/(?:(t|d)\/)?([\w-]+)\.webp$/.exec(x); if (!m) { ok(false, 'stray file ' + x); continue; } ok(ids.has(m[2]) || m[2] === 'back', 'no such card ' + x); const [a, b] = wh('s4/look/' + x), z = fs.statSync(path.join(dir, 's4/look', x)).size; ok(Math.abs(a / b - 5 / 7) < .01, `${x} is ${a} x ${b}`); ok(z <= (m[1] ? 19e3 : 92e3), `${x} is ${z >> 10} KB`); }
console.log(f.length ? 'LOOK-CARDS FAIL\n- ' + f.slice(0, 20).join('\n- ') : `LOOK-CARDS PASS (${fresh} of ${L.length} cards re-shot, the other ${L.length - fresh} keep their own picture in the new frame)`); process.exit(f.length ? 1 : 0);
