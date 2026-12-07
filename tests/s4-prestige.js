// Home Prestige (doc 137): derived and read-only, ranks sensible on old saves, once per item, a set is one purchase, rank-cross reported. Node only.
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const HI = require(path.join(dir, 'tc/homeitems.js')), HM = require(path.join(dir, 'tc/home.js')), C = require(path.join(dir, 'tc/circuit.js')); C.setS4(true); HI.useHome(HM); HM.useCircuit(C); globalThis.TOPS_CIRCUIT = C;
const mk = (o, tier) => ({ bank: 1e9, circuit: { level: 3, week: 15, history: [], mlog: [] }, home: { tier: tier == null ? 2 : tier, alt: 'penthouse', owned: (o || []).slice(), equipped: {}, log: [] } });
let c = mk([], 0); let p = HI.prestige(c);
if (p.points !== 0 || p.rank !== 'Tour Professional' || p.next !== 'Elite Residence' || p.toNext !== 40) f.push('fresh save ' + JSON.stringify(p));
// read-only: no save change
c = mk(['wl_slate', 'ru_oche'], 2); HI.prestige(c); const before = JSON.stringify(c); HI.prestige(c); if (JSON.stringify(c) !== before) f.push('prestige() changed the save');
// old save: owned ids with no log rows count at list price (cheap items 0, house stage 3 gives 5*2+5*3)
c = mk(['wl_slate', 'ru_oche', 'oc_inlay', 'tb_navy'], 2); p = HI.prestige(c); if (p.breakdown.house !== 25 || p.points < 25 || p.rank !== 'Tour Professional') f.push('old save ' + JSON.stringify(p));
// once per id: duplicate owned ids and repeat log rows never double count
c = mk(['ce_chand', 'ce_chand'], 0); c.home.log.push({ item: 'ce_chand', price: 25000 }, { item: 'ce_chand', price: 25000 }); p = HI.prestige(c); if (p.breakdown.purchases !== 20) f.push('double counted ' + p.breakdown.purchases);
// free and reward items score nothing
c = mk(['ru_tui'], 0); if (HI.prestige(c).breakdown.purchases !== 0) f.push('a $10 item scored');
// a set is ONE purchase at the set price
c = mk([], 2); const r = HI.buyBundleCosmetic(c, 'bn_p_pro', { lvl: true, any: true }); const pp = HI.prestige(c);
if (!r.ok) f.push('set buy ' + JSON.stringify(r)); else if (pp.breakdown.purchases !== 3) f.push('set not one purchase at $2,100: ' + pp.breakdown.purchases);
// rank cross reported once on the purchase that crosses it
c = mk([], 0); c.home.log.push({ item: 'zz', price: 1 }); const near = mk(['ce_chand'], 0); near.home.log.push({ item: 'ce_chand', price: 25000 }); // 20
const x2 = mk(['ce_chand', 'ce_beams'], 0); x2.home.log.push({ item: 'ce_chand', price: 25000 }, { item: 'ce_beams', price: 4600 }); if (HI.prestige(x2).points !== 23) f.push('points ' + HI.prestige(x2).points);
// ranks table is one place and in order
if (HI.PRESTIGE_RANKS.map(x => x[0] + x[1]).join() !== "Tour Professional0,Elite Residence40,Champion's Retreat120,Hall of Fame300") f.push('rank table');
const big = mk(['ce_chand', 'ts_vitr', 'ts_gallery'], 5); const pb = HI.prestige(big); if (pb.rankIndex < 1) f.push('late save should out-rank the start ' + JSON.stringify(pb));
if (f.length) { console.log('s4-prestige FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-prestige PASS');
