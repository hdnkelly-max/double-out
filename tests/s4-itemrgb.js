// Tint colours are explicit per item id (not derived from the name): every tint row carries r,g,b, and the 115 colours are pinned. Node only.
const path = require('path'), crypto = require('crypto'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const C2 = require(path.join(dir, 'tc/homecat2.js')), HI = require(path.join(dir, 'tc/homeitems.js'));
const all = []; C2.CATS.forEach(c => c.items.forEach(i => all.push(i)));
const tints = all.filter(i => i.render === 't');
if (tints.length !== 115) f.push('tint rows: want 115 got ' + tints.length);
tints.forEach(i => { if (!Array.isArray(i.rgb) || i.rgb.length !== 3 || i.rgb.some(v => !Number.isInteger(v) || v < 0 || v > 255)) f.push(i.id + ' has no explicit r,g,b'); });
all.filter(i => i.render !== 't' && i.rgb).forEach(i => f.push(i.id + ' is not a tint but carries rgb'));
const o = {}; tints.map(i => i.id).sort().forEach(id => { o[id] = HI.BY[id].rgb; });
const h = crypto.createHash('sha1').update(JSON.stringify(o)).digest('hex'); if (h !== 'dfc682ef61a91e5b150cea482d04ffb30af20e7d') f.push('a tint colour changed (hash ' + h + ')');
tints.forEach(i => { if (JSON.stringify(HI.BY[i.id].rgb) !== JSON.stringify(i.rgb)) f.push(i.id + ' shop colour differs from its row'); });
const src = require('fs').readFileSync(path.join(dir, 'tc/homeitems.js'), 'utf8'); if (!/i\.rgb \|\| toneOf\(i\.name\)/.test(src)) f.push('homeitems must prefer the explicit row colour');
if (f.length) { console.log('s4-itemrgb FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-itemrgb PASS');
