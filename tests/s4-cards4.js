// Director's doc 105 cards (Nos. 145-204) wired into the card data by tc/cards4.js, inert until the art lands. Node only.
//  nothing lands -> TC_DATA byte-identical to today (flag on or off); 60 cards, 5 sets x 12 (6/3/1/1/1), Nos. 145-204, no id/no clash
//  with the 144; every reward cosmetic defined, no clash with today's; real pros only on clean sets; a set lands whole (all 12 ids) with
//  its cosmetics; a partly landed set adds nothing; the Home Sweet Home set's prize is the house item (granted once, never sold)
// usage: node tests/s4-cards4.js [dir]
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const ok = (c, m, d) => { if (!c) f.push(m + ' ' + JSON.stringify(d === undefined ? '' : d).slice(0, 300)); };
const data = fs.readFileSync(path.join(dir, 'tc/data.js'), 'utf8'), c4 = fs.readFileSync(path.join(dir, 'tc/cards4.js'), 'utf8');
const run = (flag, src4) => { const window = { TOPS_S4FLAG: flag }; new Function('window', data + '\n' + (src4 || ''))(window); return window; };
const base = JSON.stringify(run(true).TC_DATA);
ok(JSON.stringify(run(true, c4).TC_DATA) === base && JSON.stringify(run(false, c4).TC_DATA) === base, 'nothing landed: TC_DATA byte-identical (flag on and off)');
const W = run(true, c4), C4 = W.TC_CARDS4, old = run(true).TC_DATA;
ok(C4 && C4.CARDS.length === 60 && C4.SETS.length === 5, '60 cards, 5 sets', C4 && [C4.CARDS.length, C4.SETS.length]);
ok(C4.CARDS.map(c => c.no).sort((a, b) => a - b).join() === Array.from({ length: 60 }, (_, i) => 145 + i).join(), 'Nos. 145-204, each once');
ok(!C4.CARDS.some(c => old.CARDS.some(o => o.id === c.id || o.no === c.no)) && !C4.SETS.some(s => old.SETS.some(o => o.id === s.id)), 'no clash with the 144 cards or the sets');
C4.SETS.forEach(s => { const r = ['common', 'uncommon', 'rare', 'epic', 'legendary'].map(k => C4.CARDS.filter(c => c.set === s.id && c.rarity === k).length).join(); ok(r === '6,3,1,1,1', 'set ' + s.id + ': 6/3/1/1/1', r); });
const cos = [...C4.CARDS.map(c => c.cosmetic), ...C4.SETS.map(s => s.reward)].filter(Boolean); ok(cos.every(k => C4.COS[k] && C4.COS[k].slot && C4.COS[k].n) && !Object.keys(C4.COS).some(k => old.COS[k]), 'every reward cosmetic defined, none clashes with today\'s', cos.filter(k => !C4.COS[k]));
const pros = ['s4b_clayton', 's4b_aspinall', 's4b_heta']; ok(pros.every(id => C4.CARDS.find(c => c.id === id).set === 's4stage'), 'real pros only on the clean Big Stage set');
ok(C4.CARDS.filter(c => c.set === 's4dirt').every(c => c.flavour), 'The Dirt cards carry their flavour lines');
// landing: a whole set, then a part set
const land = ids => c4.replace('const LANDED = new Set([]);', 'const LANDED = new Set(' + JSON.stringify(ids) + ');');
const town = C4.CARDS.filter(c => c.set === 's4town').map(c => c.id);
const L1 = run(true, land(town)).TC_DATA; ok(L1.CARDS.length === old.CARDS.length + 12 && L1.SETS.some(s => s.id === 's4town') && L1.COS.flight_tui && L1.COS.title_tuilegend && !L1.COS.title_heat, 'a whole set lands with its cosmetics (only those)', [L1.CARDS.length, L1.SETS.length]);
const L2 = run(true, land(town.slice(0, 11))).TC_DATA; ok(JSON.stringify(L2) === base, 'a set with one card missing adds nothing');
const L3 = run(false, land(town)).TC_DATA; ok(JSON.stringify(L3) === base, 'flag off: nothing even when landed');
// the house prize
const I = require(path.join(dir, 'tc/homeitems.js')), HM = require(path.join(dir, 'tc/home.js')), CI = require(path.join(dir, 'tc/circuit.js')); CI.setS4(true); HM.useCircuit(CI); I.useHome(HM); I.setArt(I.ITEMS.map(x => x.id));
const car = { bank: 1e6, circuit: CI.newCareer({}) }; const b = I.buy(car, 'wd_setcard'); const g1 = I.grant(car, 'wd_setcard', 'set:s4home'), g2 = I.grant(car, 'wd_setcard');
ok(!b.ok && g1.ok && g2.already && car.home.owned.filter(x => x === 'wd_setcard').length === 1 && car.bank === 1e6 && I.equip(car, 'wd_setcard').ok, 'the Home Sweet Home prize: never sold, granted once, free, equippable', { b, g1, g2 });
ok(!I.view({ bank: 0, circuit: CI.newCareer({}) }).cats.find(k => k.cat === 'walldeco').items.some(x => x.id === 'wd_setcard'), 'the prize isn\'t shown in the shop until you have it');
ok(!I.grant(car, 'db_pro').ok, 'only reward items can be granted');
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: doc 105 cards wired inert (TC_DATA byte-identical until a whole set lands), 60 cards / 5 sets 6-3-1-1-1, Nos. 145-204, no clashes, cosmetics defined, pros on clean cards only, whole-set landing, the house prize granted once and never sold');
process.exit(f.length ? 1 : 0);
