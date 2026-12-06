// Shelf stages (doc 132): stage table per home, capacity = highest stage owned, 63 owned sets per home never shrink vs the old count ladder, next-stage rule, reveal hook. Node only.
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
globalThis.career = () => globalThis.__c;
const HI = require(path.join(dir, 'tc/homeitems.js')), TV = require(path.join(dir, 'tc/s4tview.js')), HM = require(path.join(dir, 'tc/home.js')), C = require(path.join(dir, 'tc/circuit.js')); C.setS4(true); HM.useCircuit(C); HI.useHome(HM); globalThis.TOPS_S4TVIEW = TV;
const OLD = [3, 4, 7, 8, 9, 11, 11], NEW = [3, 5, 7, 9, 11, 13, 15];
if (JSON.stringify(TV.SHELF_LADDER) !== JSON.stringify(NEW)) f.push('ladder is ' + TV.SHELF_LADDER);
const S = HI.SHELF_STAGES, homes = Object.keys(S);
if (homes.length !== 3) f.push('three homes expected');
homes.forEach(h => { const ids = S[h]; if (ids.length !== 6) f.push(h + ' needs 6 stages');
  ids.forEach((id, i) => { const x = HI.BY[id]; if (!x) { f.push('missing item ' + id); return; } if (HI.shelfStage(id) !== i + 1) f.push(id + ' stage'); if (i && x.price < HI.BY[ids[i - 1]].price) f.push(h + ' price order broken at ' + id); });
  // all 63 non-empty owned subsets of this home's six looks
  for (let m = 1; m < 64; m++) { const own = ids.filter((_, i) => m >> i & 1), hi = Math.max(...own.map(id => HI.shelfStage(id))), c = { home: { owned: own } }, u = HI.shelfUps(c), cap = TV.shelfSlots(u);
    if (u !== hi) f.push(h + ' set ' + m + ' stage ' + u + ' want ' + hi); if (cap !== NEW[hi]) f.push(h + ' set ' + m + ' cap'); if (cap < OLD[Math.min(6, own.length)]) f.push(h + ' set ' + m + ' shrinks: ' + cap + ' < ' + OLD[own.length]); } });
// looks from two rooms: the count is a floor, so an old save never loses slots
{ const own = [S.P[0], S.L[0]]; if (TV.shelfSlots(HI.shelfUps({ home: { owned: own } })) < OLD[2]) f.push('two rooms, two looks must not shrink'); }
// next-stage rule through canFit and copy
homes.forEach(h => { const ids = S[h]; for (let u = 0; u <= 6; u++) ids.forEach((id, i) => { const r = HI.canFit(HI.BY[id], { newRooms: true, ups: u }), st = i + 1; if (st > u + 1 ? r.ok || r.kind !== 'shelfnext' : !r.ok) f.push(h + ' ' + id + ' at ' + u + ': ' + JSON.stringify(r)); if (st > u + 1 && !/^Buy .+ first$/.test(r.why)) f.push('why copy: ' + r.why); }); });
// real purchases: skip a stage is refused, in order works, the reveal hook says the true slots, a lower look keeps capacity
{ const P = S.P; globalThis.__c = { bank: 1e9, circuit: { level: 3, week: 15, history: [], mlog: [] }, home: { tier: 2, alt: 'penthouse', owned: [], equipped: {}, log: [] } }; const c = globalThis.__c, b = id => HI.buyCosmetic(c, id, { lvl: true, any: true });
  if (b(P[2]).ok || c.bank !== 1e9) f.push('skipping to stage 3 must be refused and free');
  const r1 = b(P[0]); if (!r1.ok || !r1.shelf || r1.shelf.slotsFrom !== 3 || r1.shelf.slotsTo !== 5 || r1.shelf.gained !== 2 || r1.shelf.text !== 'DISPLAY UPGRADED  3 to 5, +2 trophy slots') f.push('reveal hook stage 1: ' + JSON.stringify(r1.shelf));
  const r2 = b(P[1]); if (!r2.ok || r2.shelf.slotsFrom !== 5 || r2.shelf.slotsTo !== 7) f.push('reveal hook stage 2');
  const r3 = b(P[2]); if (!r3.ok) f.push('stage 3 after 2 must work'); if (HI.shelfUps(c) !== 3) f.push('stage after 3 buys');
  const again = b(P[2]); if (again.shelf) f.push('a repeat tap must not replay the reveal');
  b(P[0]); /* equip the lowest look */ if (TV.shelfSlots(HI.shelfUps(c)) !== 9) f.push('equipping a lower look must keep 9 slots'); }
// reveal text is empty for a Look (no slots gained)
{ const P = S.P; globalThis.__c = { bank: 1e9, circuit: { level: 3, week: 15, history: [], mlog: [] }, home: { tier: 2, alt: 'penthouse', owned: [P[0], P[1], P[2]], equipped: {}, log: [] } }; const r = HI.buyCosmetic(globalThis.__c, P[0], { lvl: true, any: true }); if (r.shelf && r.shelf.gained) f.push('owned look gains nothing'); }
if (f.length) { console.log('s4-shelfstages FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-shelfstages PASS');
