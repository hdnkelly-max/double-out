// Move-in repairs (tc/home.js + tc/homeitems.js; wip/s4/house-repairs.md, ChatGPT 7.8 -> 9.2 projected). Node only.
//  - a new career's shack arrives rundown (6 jobs, $150); the first fix lands with the starting bank, reserve kept
//  - one job = one charge, once; the condition line (Rundown / Getting there / Tidy / Done up · n/N); 'done up' logged once
//  - physical gates only, on NEW purchases: paint -> walls, light -> power, rug/oche -> floor, plug-in pieces -> power; 'Fix + buy' = one charge;
//    owned items never gated; ungated slots (plants, cards, trophy, board) buy freely
//  - each move brings the next stage's lighter work (Flat 4/$60, Villa 6/$350, Bungalow 3/$500, Lifestyle 2/$2,000, Beach 2/$5,000, Mansion 0)
//  - old saves keep their room (no work); a stage's jobs go live only when all its Classic overlays have landed; the list is fixed at move-in
//  - styles: a style is drawn/offered on a stage with open jobs only when its overlays cover them (switching never skips a repair)
//  - never blocks tonight: every charge keeps the reserve and tonight's entry
// usage: node tests/s4-home-repairs.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const ok = (c, m, d) => { if (!c) f.push(m + ' ' + JSON.stringify(d === undefined ? '' : d).slice(0, 300)); };
const C = require(path.join(dir, 'tc/circuit.js')), H = require(path.join(dir, 'tc/home.js')), I = require(path.join(dir, 'tc/homeitems.js')); C.setS4(true); H.useCircuit(C); I.useHome(H); I.setArt(I.ITEMS.map(x => x.id));
const car = (bank, o) => Object.assign({ bank, circuit: C.newCareer({ week: 3, bank }) }, o || {});
const ids = sid => H.REPAIRS[sid].map(x => x[0]), sum = sid => H.REPAIRS[sid].reduce((s, x) => s + x[3], 0);
// the price curve and the condition curve
ok(['shack', 'flat', 'villa', 'bungalow', 'lifestyle', 'beach', 'mansion'].map(s => H.REPAIRS[s].length).join() === '8,5,3,2,2,2,0', 'jobs per stage (Director r3)');
ok(['shack', 'flat', 'villa', 'bungalow', 'lifestyle', 'beach'].map(sum).join() === '150,60,350,500,2000,5000', 'move-in work totals', ['shack', 'flat', 'villa', 'bungalow', 'lifestyle', 'beach'].map(sum));
// before any art is known: a new career's shack is pending (no work, no gates)
let c = car(60); ok(H.condition(c).total === 0 && H.repairs(c).length === 0 && !H.gateOf(c, 'pa_navy', 'paint'), 'art not known yet: no work, no gates');
// overlays landed for shack + flat (classic) and the flat's modern
H.setRepairArt({ shack: { classic: ids('shack') }, flat: { classic: ids('flat'), modern: ids('flat').slice(0, 2) }, villa: { classic: ids('villa'), modern: ids('villa') }, bungalow: { classic: ids('bungalow').slice(0, 1) } });
ok(H.condition(c).total === 8 && H.condition(c).line === 'Rundown · 0/8 repairs', 'the shack arrives rundown once the art is in', H.condition(c));
const rs = H.reserveOf(c.circuit, { tonight: true }).rs; ok(rs <= 20, 'shack reserve small', rs);
let r = H.repair(c, 'dm_rubbish', { tonight: true }); ok(r.ok && r.charged === 10 && c.bank === 50 && r.condition.line === 'Getting there · 1/8 repairs', 'first fix lands in the first minute', r);
r = H.repair(c, 'dm_rubbish', { tonight: true }); ok(r.ok && r.already && c.bank === 50, 'a second tap charges nothing', r);
r = H.repair(c, 'dm_ceiling'); ok(!r.ok && c.bank === 50, 'another stage\'s job refused', r);
r = H.repair(c, 'dm_paint', { tonight: true }); ok(!r.ok && r.needs === 'dm_line' && c.bank === 50 && /Line the walls first/.test(r.why), 'paint needs the lining first', r);
// gates on new purchases only, physical
ok(H.gateOf(c, 'pa_navy', 'paint').id === 'dm_line' && H.gateOf(c, 'pa_navy', 'paint').paints === 'dm_paint' && !H.gateOf(c, 'li_clamp', 'light') && H.gateOf(c, 'ru_flag', 'rug').id === 'dm_floor', 'paint waits on the lining (and IS the paint job); rug on the floor; no power job at the shack, so lights are free', H.gateOf(c, 'pa_navy', 'paint'));
ok(!H.gateOf(c, 'pl_fern', 'plant_floor') && !H.gateOf(c, 'fr_gold', 'cards') && !H.gateOf(c, 'tr_rack', 'trophy') && !H.gateOf(c, 'db_pro', 'board'), 'plants, cards, trophies and the board are never gated');
ok(!H.gateOf(c, 'bt_arcade', 'entertainment') && !H.gateOf(c, 'bt_couch', 'furniture'), 'no power job at the shack: plug-ins and furniture ungated');
const navy = I.BY.pa_navy; c.home.tier = 1; c.home.tier = 0;   // (the item's own stage rule still applies; use a shack-stage gated item)
const shackPaint = I.ITEMS.find(x => x.slot === 'paint' && x.minStage === 0 && x.price > 0 && !x.included && !x.comes && !x.reward);
if (shackPaint) { c.bank = 200; const b0 = c.bank; r = I.buy(c, shackPaint.id, { tonight: true });
  ok(!r.ok && r.needsFix === 'dm_line' && c.bank === b0 && /Line the walls first/.test(r.why), 'a gated new item says what to fix first, nothing charged', r);
  const v = I.view(c, { tonight: true }).cats.find(x => x.slot === 'paint').items.find(x => x.id === shackPaint.id); ok(v.fix && v.fix.id === 'dm_line', 'the Customise view carries the fix', v);
  r = I.buy(c, shackPaint.id, { tonight: true, fix: true }); ok(r.ok && r.charged === shackPaint.price + 25 && c.bank === b0 - shackPaint.price - 25 && r.fixed.join() === 'dm_line' && r.painted === 'dm_paint' && H.condition(c).done === 3, 'Fix + buy: lining + colour in one charge, and the colour counts as the paint job', { r, bank: c.bank });
} else ok(false, 'no shack-stage paint item to test with');
// short: nothing charged (fix + buy needs the sum above the reserve)
c = car(60); const lt = I.ITEMS.find(x => x.slot === 'rug' && x.minStage === 0 && x.price > 0 && !x.comes && !x.reward);
if (lt) { const res = H.reserveOf(c.circuit, { tonight: true }).rs; c.bank = res + lt.price + 29; r = I.buy(c, lt.id, { tonight: true, fix: true }); ok(!r.ok && r.short && c.bank === res + lt.price + 29 && H.condition(c).done === 0, 'Fix + buy short by $1: nothing charged', r); }
// owned items are never gated (equip free even on a damaged area)
c = car(500); I.stateOf(c).owned.push(lt ? lt.id : 'li_clamp'); r = I.buy(c, lt ? lt.id : 'li_clamp'); ok(r.ok && r.already && r.charged === 0, 'owned item: equips, no gate', r);
// finish the shack: 'done up' once
c = car(1000); ids('shack').forEach(j => H.repair(c, j, { tonight: true })); const dl = c.home.log.filter(x => x.doneUp); ok(H.condition(c).word === 'Done up' && H.condition(c).pct === 100 && dl.length === 1, 'all eight: Done up, logged once', H.condition(c));
// move: the flat brings its own lighter work; the renovate card shows it
ok(JSON.stringify(H.nextWork(c)) === JSON.stringify({ jobs: 5, total: 60 }), 'the renovate card shows the flat\'s work', H.nextWork(c));
r = H.renovate(c, { style: 'classic' }); ok(r.ok && r.work.jobs === 5 && H.condition(c).line === 'Rundown · 0/5 repairs', 'the flat arrives with 5 jobs', r);
// styles: Modern's flat overlays cover only 2 of 4 jobs -> not drawn/offered while those jobs are open
c = car(1000); ids('shack').forEach(j => H.repair(c, j, { tonight: true })); H.setStyleArt({ flat: ['modern'], villa: ['modern'] });
ok(!H.styles(c, 1).some(x => x.id === 'modern'), 'Modern not offered for a flat with open jobs its overlays don\'t cover', H.styles(c, 1));
r = H.renovate(c, { style: 'modern' }); ok(!r.ok && c.home.tier === 0, 'renovating into Modern refused for now', r);
r = H.renovate(c, { style: 'classic' }); ok(r.ok, 'classic flat ok'); ids('flat').forEach(j => H.repair(c, j, { tonight: true }));
ok(H.styles(c).some(x => x.id === 'modern' && x.art), 'once the flat is done up, Modern is offered there', H.styles(c));
// the villa: Modern covers all 6 -> offered while rundown
ok(H.styles(c, 2).some(x => x.id === 'modern'), 'Modern villa offered (its overlays cover the work)');
// a stage whose Classic overlays aren't all in: no work at move-in (bungalow has 2 of 3), and art landing later adds nothing
c = car(100000, { home: { tier: 2, rv: 1, repair: { villa: { jobs: [], done: [] } } } }); r = H.renovate(c, { style: 'classic' }); ok(r.ok && H.condition(c).total === 0, 'bungalow without all its overlays: no move-in work', H.condition(c));
H.setRepairArt({ shack: { classic: ids('shack') }, flat: { classic: ids('flat') }, villa: { classic: ids('villa') }, bungalow: { classic: ids('bungalow') } }); ok(H.condition(c).total === 0, 'art landing later never adds work to a room you live in');
// old saves: the current room stays as it is
c = car(500, { home: { tier: 2, items: {}, log: [{ what: 'Do-up villa', price: 700 }] } }); ok(H.condition(c).total === 0 && !H.gateOf(c, 'pa_navy', 'paint') && c.home.rv === 1, 'old save at the villa: no work, no gates');
c = car(500, { home: { tier: 0, owned: ['pl_fern'], equipped: {} } }); ok(H.condition(c).total === 0, 'old save in the shack with a purchase: no work');
c = car(500, { home: { tier: 0 } }); ok(H.condition(c).total === 8, 'old save in the shack with nothing done: the shack is rundown');
// tonight is never blocked: a repair never takes the bank below the reserve
c = car(60); const res2 = H.reserveOf(c.circuit, { tonight: true }).rs; c.bank = res2 + 9; r = H.repair(c, 'dm_rubbish', { tonight: true }); ok(!r.ok && r.short && c.bank === res2 + 9 && /tour money stays/.test(r.why), 'short by $1: refused, reserve kept, reason shown', r);
// cosmetic only: nothing in tc/home.js's repair code reads the throw
const src = require('fs').readFileSync(path.join(dir, 'tc/home.js'), 'utf8'); ok(!/oppAvg|winProb|throwAvg|playerAvg/.test(src.slice(src.indexOf('MOVE-IN REPAIRS'))), 'repairs never read a throw or an opponent');
console.log(f.length ? 'FAIL s4-home-repairs\n - ' + f.join('\n - ') : 'PASS s4-home-repairs'); process.exit(f.length ? 1 : 0);
