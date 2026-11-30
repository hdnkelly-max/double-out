// The house items catalogue as Engine's hub reads it (eng-s4-screens tc/s4homeslots.js): window.TOPS_HOMECAT + TOPS_HOME.buyCosmetic, the
// shared save career().home {owned, equipped{slot:id}}. Node only.
//  - slots are Engine's kit slots; every drawn item points at a real overlay in Director's library (same slot) or a real paint colour
//  - the fields Engine reads; minStage 1-7; ids never reused; included defaults left out (an empty slot = the stage's own look)
//  - the 10 approved $60-150 items are in it (hidden until their art lands, except the ones already drawn)
//  - stateOf never drops another screen's equipped keys, and moves the first slot names (walls/floor/shelf/plant) over
//  - buyCosmetic = Career's rules: stage, once, tonight's entry kept (fail closed)
// usage: node tests/s4-homecat.js [dir]
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const ok = (c, m, d) => { if (!c) f.push(m + ' ' + JSON.stringify(d === undefined ? '' : d).slice(0, 300)); };
const I = require(path.join(dir, 'tc/homeitems.js')), HM = require(path.join(dir, 'tc/home.js')), C = require(path.join(dir, 'tc/circuit.js')); C.setS4(true); HM.useCircuit(C); I.useHome(HM);
const LIB = JSON.parse(fs.readFileSync(path.join(dir, 'wip/s4/house-library.json'), 'utf8'));
const LSLOT = { cards: 'cards', plant_floor: 'plant_floor', plant_shelf: 'plant_shelf' };
const KITSLOTS = ['board', 'surround', 'oche', 'paint', 'plant_floor', 'plant_shelf', 'rug', 'deco', 'light', 'cards', 'trophy'];   // GROUPS_KIT
ok(I.ALLSLOTS.slice().sort().join() === KITSLOTS.slice().sort().join(), 'the catalogue\'s slots are Engine\'s kit slots', I.ALLSLOTS);
const CAT = I.homecat();
ok(CAT.every(x => x.id && KITSLOTS.includes(x.slot) && x.name && Number.isFinite(x.price) && x.minStage >= 1 && x.minStage <= 7 && x.category && Number.isInteger(x.sortOrder) && typeof x.enabled === 'boolean'), 'every row has Engine\'s fields (minStage 1-7)', CAT.find(x => !(x.minStage >= 1 && x.minStage <= 7)));
ok(new Set(CAT.map(x => x.id)).size === CAT.length && !CAT.some(x => I.BY[x.id].included), 'unique ids; the included defaults are left out (the stage\'s own look)');
const kitBad = CAT.filter(x => x.kit && LIB.lib[x.kit] !== (LSLOT[x.slot] || x.slot)).map(x => [x.id, x.kit, LIB.lib[x.kit], x.slot]); ok(!kitBad.length, 'every drawn item points at Director\'s overlay for the same slot', kitBad);
const paintBad = CAT.filter(x => x.slot === 'paint' && x.rgb).filter(x => JSON.stringify(LIB.paints[I.BY[x.id].paint]) !== JSON.stringify(x.rgb)).map(x => x.id); ok(!paintBad.length && CAT.filter(x => x.slot === 'paint' && x.enabled).every(x => x.rgb), 'paints are Director\'s colours', paintBad);
ok(CAT.filter(x => x.enabled).every(x => x.kit || x.rgb), 'on sale = drawn (an overlay or a paint colour)');
const NEW10 = ['db_ring', 'su_cork', 'oc_brass', 'li_lamp', 'pa_feature', 'pl_succ', 'ru_jute', 'fr_cork', 'tr_crate', 'wd_clock']; const n10 = NEW10.map(id => CAT.find(x => x.id === id));
ok(n10.every(x => x && x.price >= 60 && x.price <= 150 && x.minStage <= 2), 'the 10 approved $60-150 items are in the hub\'s catalogue (shack/flat)', NEW10.filter((id, i) => !n10[i]));
const used = new Set(CAT.map(x => x.kit).filter(Boolean)), unused = Object.keys(LIB.lib).filter(k => !used.has(k) && LIB.lib[k] !== 'trophy_item'); const paintsUnused = Object.keys(LIB.paints).filter(k => !CAT.some(x => x.rgb && I.BY[x.id].paint === k));
console.log('drawn and on sale:', CAT.filter(x => x.enabled).length, '| hidden (no art yet):', CAT.filter(x => !x.enabled).length, '| Director art not in the catalogue:', unused.concat(paintsUnused.map(k => 'paint ' + k)).join(', '));
// the shared save
const car = (bank, stage) => { const c = { bank, circuit: C.newCareer({ week: 3, bank }) }; c.home = { tier: stage || 0 }; return c; };
let c = car(500); c.home.equipped = { board: 'db_fresh', future_slot: 'x1', paint: 'pa_bare' }; c.home.owned = ['db_fresh']; I.stateOf(c);
ok(c.home.equipped.future_slot === 'x1' && c.home.equipped.board === 'db_fresh' && I.ALLSLOTS.every(s => c.home.equipped[s]), 'stateOf keeps another screen\'s keys and fills every slot', c.home.equipped);
c = car(500); c.home.owned = ['pa_green', 'ru_stripe', 'tr_shelf', 'pl_pothos']; c.home.equipped = { walls: 'pa_green', floor: 'ru_stripe', shelf: 'tr_shelf', plant: 'pl_pothos' }; I.stateOf(c);
ok(c.home.equipped.paint === 'pa_green' && c.home.equipped.rug === 'ru_stripe' && c.home.equipped.trophy === 'tr_shelf' && c.home.equipped.plant_shelf === 'pl_pothos' && !['walls', 'floor', 'shelf', 'plant'].some(k => k in c.home.equipped), 'the first slot names move over', c.home.equipped);
// buyCosmetic: Career's rules
c = car(200); const res = HM.reserveOf(c.circuit, { tonight: true }).rs; c.bank = res + 30; let r = I.buyCosmetic(c, 'db_fresh');
ok(r.ok && c.bank === res + 5 && c.home.equipped.board === 'db_fresh', 'buyCosmetic buys and equips', { r, bank: c.bank, res });
r = I.buyCosmetic(c, 'oc_mat'); ok(!r.ok && r.short && c.bank === res + 5, 'buyCosmetic never spends tonight\'s entry', r);
r = I.buyCosmetic(c, 'db_fresh'); ok(r.ok && r.charged === 0, 'buyCosmetic on an owned item equips for free');
r = I.buyCosmetic(c, 'db_gold'); ok(!r.ok && r.stage, 'buyCosmetic: stage-gated', r);
r = I.buyCosmetic(c, 'db_ring'); ok(!r.ok && /Not in the shop yet/.test(r.why), 'buyCosmetic: not before the art lands', r);
c = car(5000); c.bank = NaN; r = I.buyCosmetic(c, 'db_fresh'); ok(!r.ok, 'buyCosmetic fails closed');
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: the hub\'s catalogue: Engine\'s kit slots and fields, every drawn item on Director\'s overlay or paint, the 10 approved items in, defaults left to the stage; the shared save keeps other keys and moves the old slot names; buyCosmetic keeps tonight\'s entry');
process.exit(f.length ? 1 : 0);
