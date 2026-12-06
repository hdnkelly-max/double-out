// Shelf wiring: shelfUps = highest owned shelf stage (count is a floor); shelfCap ties it to shelfSlots; old saves = 3. Node only.
const fs = require('fs'), path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
globalThis.career = () => globalThis.__c;
const HI = require(path.join(dir, 'tc/homeitems.js')), TV = require(path.join(dir, 'tc/s4tview.js')), HM = require(path.join(dir, 'tc/home.js')), C = require(path.join(dir, 'tc/circuit.js')); C.setS4(true); HM.useCircuit(C); HI.useHome(HM);
const ids = HI.ITEMS.filter(x => x.cat === 'x_tro_style' && !x.included).map(x => x.id);
if (ids.length < 6) f.push('need at least 6 shelf-style items, found ' + ids.length);
const mk = n => ({ home: { owned: ids.slice(0, n) } });
for (let n = 0; n <= Math.min(6, ids.length); n++) { const c = mk(n); if (HI.shelfUps(c) !== n) f.push('shelfUps ' + n + ' got ' + HI.shelfUps(c)); if (TV.shelfSlots(HI.shelfUps(c)) !== [3, 5, 7, 9, 11, 13, 15][n]) f.push('slots for ' + n); }
if (HI.shelfUps({}) !== 0 || HI.shelfUps({ home: { owned: 'x' } }) !== 0 || HI.shelfUps({ home: { owned: ['nope'] } }) !== 0) f.push('old or junk saves must count 0');
const other = HI.ITEMS.find(x => x.cat !== 'x_tro_style' && !x.included); if (HI.shelfUps({ home: { owned: [other.id] } }) !== 0) f.push('other categories do not count');
const old = { home: { owned: ids.slice(0, 2) } }, snap = JSON.stringify(old); HI.shelfUps(old); if (JSON.stringify(old) !== snap) f.push('shelfUps wrote to the save');
const src = fs.readFileSync(path.join(dir, 'tc/s4house.js'), 'utf8'); if (!/let shelfLeft = (CABP \? wallIdx\.length : )?shelfCap\(\)/.test(src) || !/function shelfCap\(\)/.test(src) || /let shelfLeft = 3;/.test(src)) f.push('s4house not wired to shelfCap');
if (f.length) { console.log('s4-shelfwire FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-shelfwire PASS');
