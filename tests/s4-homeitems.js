// The house items catalogue (tc/homeitems.js) and its save part. Node only.
//  data: 10 categories, 6+ items each, one included default each, unique ids, fixed asset paths; prices sit in the spending band of their
//   house stage; from the shack: affordable choices in every category ($10-60); nothing in the save but ids
//  rules: bought once, owned forever; a second tap charges nothing; equip is free; stage-gated, never level-gated; the tour reserve and
//   tonight's entry kept; hidden without art (setArt shows it); renovating keeps items; migration from an old home; a cloud round trip
//   (JSON) keeps everything; junk in the save is cleaned, unknown ids kept but never equipped; cosmetic only (no stat words in the data)
// usage: node tests/s4-homeitems.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const C = require(path.join(dir, 'tc/circuit.js')), HM = require(path.join(dir, 'tc/home.js')), I0 = require(path.join(dir, 'tc/homeitems.js')), I = I0.legacy(); C.setS4(true); HM.useCircuit(C); I.useHome(HM);
const f = [], ok = (c, m, d) => { if (!c) f.push(m + ' ' + JSON.stringify(d === undefined ? '' : d).slice(0, 400)); };
// data
const BAND = [[10, 60], [50, 250], [150, 750], [500, 3000], [1500, 8000], [5000, 25000], [15000, 100000]];   // spending bands by stage
const byCat = {}; I.ITEMS.forEach(x => (byCat[x.cat] = byCat[x.cat] || []).push(x));
const STMT = ['entertainment', 'furniture'];   // the statement-piece slots (Hayden's 4.56 playtest): fewer, bigger items, none at the shack
ok(I.CATS.length === 21 && I.CATS.every(c => byCat[c].length >= (STMT.includes(c) || /^ext_/.test(c) ? 4 : 6)) && I.ITEMS.filter(x => /^ext_/.test(x.cat)).every(x => x.view === 'outside') && I.ITEMS.filter(x => !/^ext_/.test(x.cat)).every(x => x.view === 'inside'), 'data: 10 categories x 6+, the 2 statement slots, and 9 outside slots x 4+ (view outside)', I.CATS.map(c => c + ':' + byCat[c].length));
ok(I.ALLSLOTS.every(sl => I.ITEMS.filter(x => x.slot === sl && x.included).length === 1 && I.BY[I.DEFAULT[sl]].price === 0) && I.CATS.every(c => byCat[c][0].included), 'data: one included default per slot (plants: a floor and a shelf slot)');
ok(new Set(I.ITEMS.map(x => x.id)).size === I.ITEMS.length && I.ITEMS.every(x => /^(s4\/home\/items|s4items)\/[a-z_]+\.webp$/.test(x.asset)), 'data: unique ids, fixed asset paths');
ok(I.ALLSLOTS.join() === 'board,surround,oche,light,paint,plant_floor,plant_shelf,rug,cards,trophy,entertainment,furniture,deco,ext_colour,ext_door,ext_fence,ext_letterbox,ext_plants,ext_path,ext_porch,ext_light,ext_flag' && I.CATS.every(c => new Set(byCat[c].map(x => x.slot)).size === (c === 'plants' ? 2 : 1)), 'data: Engine\'s 11 kit slots + entertainment + furniture; plants have two', I.ALLSLOTS);
const off = I.ITEMS.filter(x => x.price > 0 && !(x.price >= BAND[x.minStage][0] && x.price <= BAND[Math.min(6, x.minStage + 2)][1])); ok(!off.length, 'data: each price sits in its stage\'s band (or the next)', off.map(x => [x.id, x.price, x.minStage]));
const shack = I.CATS.filter(c => !STMT.includes(c)).map(c => byCat[c].filter(x => x.minStage === 0 && x.price >= 10 && x.price <= 60).length); ok(shack.every(n => n >= 1) && shack.reduce((a, b) => a + b, 0) >= 14, 'data: affordable choices from the shack in every category', shack);
const NEW10 = ['db_ring', 'su_cork', 'oc_brass', 'li_lamp', 'pa_feature', 'pl_succ', 'ru_jute', 'fr_cork', 'tr_crate', 'wd_clock']; ok(NEW10.every(id => I.BY[id] && I.BY[id].price >= 60 && I.BY[id].price <= 150 && I.BY[id].minStage <= 1) && new Set(NEW10.map(id => I.BY[id].cat)).size === 10, 'data: the 10 approved $60-150 items, one per category, shack/flat', NEW10.filter(id => !I.BY[id]));
ok(Math.max(...I.ITEMS.map(x => x.price)) <= 100000 && I.ITEMS.some(x => x.price >= 50000), 'data: premium items up to the Palace band');
ok(!I.ITEMS.some(x => /avg|accur|\bstats?\b|bonus|boost|skill|%/i.test(x.n)), 'data: cosmetic only (no stat words)');
// rules
const car = (bank, stage, lvl) => { const c = { bank, circuit: C.newCareer({ week: 3, bank, level: lvl || 0, card: (lvl || 0) >= 5 }) }; c.home = { tier: stage || 0 }; return c; };
let c = car(200); let r = I.buy(c, 'db_ring'); ok(!r.ok && /Not in the shop yet/.test(r.why) && c.bank === 200 && !I.hasArt('db_ring') && I.hasArt('db_fresh'), 'hidden without art: not for sale (Director\'s drawn ones are)', r);
I.setArt(I.ITEMS.map(x => x.id)); ok(I.view(c).cats.every(k => k.items.length >= (STMT.includes(k.cat) || /^ext_/.test(k.cat) ? 4 : 6)) && I.view(c, { view: 'outside' }).cats.length === 9, 'setArt shows them in the sheet', I.view(c).cats.map(k => k.cat + ':' + k.items.length));
r = I.buy(c, 'db_fresh'); const r2 = I.buy(c, 'db_fresh'); ok(r.ok && r.charged === 25 && r2.ok && r2.already && r2.charged === 0 && c.bank === 175 && c.home.owned.filter(x => x === 'db_fresh').length === 1 && c.home.log.length === 1, 'bought once; a second tap charges nothing', { r, r2, bank: c.bank });
ok(I.on(c, 'board') === 'db_fresh' && I.equip(c, 'db_pub').ok && I.on(c, 'board') === 'db_pub' && I.equip(c, 'db_fresh').ok && c.bank === 175, 'equip is free, back and forth');
ok(!I.equip(c, 'db_pro').ok, 'can\'t equip what you don\'t own');
// stage, never level
let pal = car(1e6, 0, 6); r = I.buy(pal, 'db_pro'); ok(!r.ok && r.stage, 'a Palace player in the shack: stage-gated', r);
let pub = car(1e4, 3, 0); r = I.buy(pub, 'db_pro'); ok(r.ok, 'a Pub player in a stage-4 house can buy it (stage, not level)', r);
// reserve and tonight
c = car(60); r = I.buy(c, 'su_red'); ok(!r.ok && r.short && /tour money stays/.test(r.why) && c.bank === 60, '$60 for a $60 item at the Pub: blocked with the reason (tonight / two trips kept)', r);
c = car(80); r = I.buy(c, 'su_red', { tonight: 30 }); ok(!r.ok && r.reserve === 30 && /tonight’s entry/.test(r.why), 'the hub\'s tonight cost is kept', r);
c = car(95); r = I.buy(c, 'su_red', { tonight: 30 }); ok(r.ok && c.bank === 35, '...and it buys with enough above it', r);
// renovating keeps items; a cloud round trip; migration
c = car(5000); I.buy(c, 'pl_pothos'); I.buy(c, 'wd_scarf'); const rn = HM.renovate(c); ok(rn.ok && c.home.stage === 1 && c.home.tier === 1 && c.home.owned.includes('pl_pothos') && I.on(c, 'plant_shelf') === 'pl_pothos', 'renovating keeps owned and equipped items; stage follows', c.home);
const cloud = JSON.parse(JSON.stringify(c)); I.stateOf(cloud); ok(JSON.stringify(cloud.home) === JSON.stringify(c.home), 'a cloud round trip keeps everything');
const old = { bank: 10, circuit: C.newCareer({}), home: { tier: 2, items: { board: 1, lighting: 1, cabinet: 1, car: 1 }, log: [{ what: 'Do-up villa' }] } }; I.stateOf(old);
ok(old.home.stage === 2 && old.home.owned.join() === 'su_cabinet,li_clamp,tr_shelf' && I.on(old, 'surround') === 'su_cabinet' && I.on(old, 'light') === 'li_clamp' && I.on(old, 'board') === 'db_pub' && old.home.items.board === 1 && old.home.log.length === 1 && old.bank === 10, 'migration: the old ladder steps become owned catalogue items, free, equipped; ladder data kept', old.home);
I.equip(old, 'su_none'); old.home.items.lighting = 2; I.stateOf(old); ok(old.home.owned.includes('li_arm') && I.on(old, 'surround') === 'su_none' && I.on(old, 'light') === 'li_clamp', 'migration: later ladder steps still land (once), the player\'s choices are never overridden', old.home);
const man = { bank: 0, circuit: C.newCareer({}), home: { tier: 6 } }; I.stateOf(man); const mr = I.buy(man, 'tr_hall');
ok(man.home.owned.includes('tr_hall') && mr.ok && mr.charged === 0, 'the trophy hall comes with the mansion', { owned: man.home.owned, mr });
const fresh5 = car(1e6, 5); ok(!I.buy(fresh5, 'tr_hall').ok, 'the trophy hall isn\'t for sale before the mansion');
// fail closed: no reserve, no purchase
I.useHome({ reserveOf: () => { throw new Error('x'); } }); c = car(5000); r = I.buy(c, 'pl_cactus'); ok(!r.ok && /Nothing was charged/.test(r.why) && c.bank === 5000 && !c.home.owned.length, 'the reserve can\'t be worked out: no purchase (fail closed)', r);
I.useHome({ reserveOf: () => ({ ok: false, rs: 0 }) }); r = I.buy(c, 'pl_cactus'); ok(!r.ok && c.bank === 5000, 'reserveOf says not ok: no purchase', r);
I.useHome(HM); c.bank = NaN; r = I.buy(c, 'pl_cactus'); ok(!r.ok && !c.home.owned.length, 'a broken bank: no purchase', r);
// art pulled: the owned item stays owned, the default shows
c = car(500); I.buy(c, 'pl_pothos'); I.setArt(['pl_pothos'], false); ok(I.scene(c).plant_shelf === I.BY.pl_noshelf.asset && c.home.owned.includes('pl_pothos') && I.on(c, 'plant_shelf') === 'pl_pothos', 'art pulled: the default shows, ownership and the choice kept'); I.setArt(['pl_pothos']);
const junk = { bank: 0, circuit: C.newCareer({}), home: { tier: 9, owned: ['db_fresh', 'db_fresh', 7, null, 'zz_future'], equipped: { board: 'db_gold', light: 'db_fresh', floor: 'ru_mat', walls: 5 } } }; I.stateOf(junk);
ok(junk.home.tier === 0 && junk.home.owned.join() === 'db_fresh,zz_future' && I.on(junk, 'board') === 'db_pub' && I.on(junk, 'light') === 'li_bulb' && I.on(junk, 'rug') === 'ru_bare' && I.on(junk, 'paint') === 'pa_bare' && JSON.stringify(junk.home.equipped) === '{}', 'junk cleaned: dupes gone, unknown owned ids kept, unowned/mis-slotted/garbage equips removed (= the stage\'s own)', junk.home);
const sc = I.scene(c); ok(Object.keys(sc).filter(k => I.ALLSLOTS.includes(k)).length === 22 && sc.plant_shelf === 's4/home/items/pl_pothos.webp', 'scene(): one asset per slot', sc);
// the economy: what a whole set costs vs the ladder
const total = I.ITEMS.reduce((a, x) => a + x.price, 0), stages = HM.HOMES.reduce((a, x) => a + x.price, 0); console.error('catalogue total $' + total + ' vs renovation stages $' + stages);
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: house items: 10 categories x 6+ and 2 statement slots (defaults included), prices in their stage bands, choices from the shack in every category, cosmetic only; bought once (no double charge), equip free, stage-gated not level-gated, tour reserve + tonight kept, hidden until art, kept across renovation and a cloud round trip, old and junk saves migrated');
process.exit(f.length ? 1 : 0);
