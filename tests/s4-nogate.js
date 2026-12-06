// Customise has no tour-level or house-stage gate (Hayden 6 Dec, doc 121), and the sheet and the purchase path use ONE check (TOPS_HOMEITEMS.canFit). Node only.
const fs = require('fs'), path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
globalThis.career = () => globalThis.__c;
const HI = require(path.join(dir, 'tc/homeitems.js')), HM = require(path.join(dir, 'tc/home.js')), C = require(path.join(dir, 'tc/circuit.js')); C.setS4(true); HM.useCircuit(C); HI.useHome(HM);
const by = id => HI.BY[id]; const rug = by('ru_oche'), strip = by('oc_alu'), brass = by('oc_inlay');
if (!rug || !strip || !brass) f.push('catalogue items for the three Hayden reported are missing');
// 1 pure rule, new rooms: ordinary items are money only at ANY level and house stage
const mod = HI.ITEMS.filter(x => !x.included && !x.comes && !x.reward);
for (const tier of [0, 2, 6]) for (const x of mod) if (!HI.canFit(x, { tier, newRooms: true }).ok) f.push('new rooms: ' + x.id + ' locked at tier ' + tier);
for (const x of [rug, strip, brass]) if (x && !HI.canFit(x, { tier: 0, newRooms: true }).ok) f.push('new rooms: ' + x.id + ' must have no lock');
// still gated by what they are, not by level: a reward is earned, an item that comes with a house stage is not sold
const rw = HI.ITEMS.find(x => x.reward), cm = HI.ITEMS.find(x => x.comes);
if (rw && (HI.canFit(rw, { newRooms: true }).ok || HI.canFit(rw, { newRooms: true }).kind !== 'reward')) f.push('a reward stays earned'); if (rw && !HI.canFit(rw, { newRooms: true, owned: true }).ok) f.push('owned always fits');
if (cm && HI.canFit(cm, { newRooms: true }).ok) f.push('a comes-with-stage item is not sold');
// old hub keeps the house stage rule
{ const hi = HI.ITEMS.find(x => !x.comes && !x.reward && x.minStage >= 3); if (hi && (HI.canFit(hi, { tier: 0 }).ok || !HI.canFit(hi, { tier: hi.minStage }).ok)) f.push('old hub: the house stage rule must hold'); }
for (const j of [undefined, null, {}, { newRooms: 'yes' }, 5]) { let r; try { r = HI.canFit(rug, j); } catch (e) { r = null; } if (!r || typeof r.ok !== 'boolean') f.push('canFit threw on ' + JSON.stringify(j)); }
if (HI.canFit(null).ok || HI.canFit(undefined).ok) f.push('no item = no fit');
// 2 a DPNZ Tour, Week 15 player: no lock on the rug, the strip or the brass oche, and buying them works (the purchase path agrees with the sheet)
{ const mk = () => ({ bank: 100000, circuit: { level: 3, week: 15, history: [], mlog: [] }, home: { tier: 2, alt: 'penthouse', owned: [], equipped: {}, log: [] } });
  for (const x of [rug, strip, brass]) { if (!x) continue; globalThis.__c = mk(); const c = globalThis.__c; const r = HI.buyCosmetic(c, x.id, { lvl: true, any: true });
    if (!r.ok) f.push('DPNZ week 15: buying ' + x.id + ' failed: ' + JSON.stringify(r).slice(0, 140)); else if (!(c.home.owned || []).includes(x.id)) f.push(x.id + ' not owned after a successful buy'); } }
// 3 purchase path and sheet agree for EVERY item: whatever canFit refuses, buy refuses with the same words; whatever it allows, buy never refuses for a gate reason
{ let n = 0; for (const x of HI.ITEMS.filter(x => !x.included)) for (const lvl of [true, false]) { globalThis.__c = { bank: 1e7, circuit: { level: 3, week: 15, history: [], mlog: [] }, home: { tier: 2, alt: lvl ? 'penthouse' : undefined, owned: [], equipped: {}, log: [] } };
    const fit = HI.canFit(x, { tier: 2, newRooms: lvl }), r = HI.buyCosmetic(globalThis.__c, x.id, lvl ? { lvl: true, any: true } : undefined); n++;
    if (!fit.ok && (r.ok || r.why !== fit.why)) { if (!(r.why === 'Not for this room' || r.why === 'Not in the shop yet')) f.push('disagree on ' + x.id + ' lvl=' + lvl + ': fit says ' + fit.why + ', buy says ' + r.why); }
    if (fit.ok && r.ok === false && /stage|reward|Comes/.test(r.why || '')) f.push('buy gated ' + x.id + ' that canFit allows: ' + r.why); }
  if (n < 100) f.push('too few items checked ' + n); }
// ChatGPT P1: the earned list is exact, so a new item can never become purchasable by accident (sponsor gear, the set-card prize, the mansion case)
{ const X = HI.ITEMS.filter(x => !x.included); const R = X.filter(x => x.reward).map(x => x.id).sort().join(','), Cm = X.filter(x => x.comes).map(x => x.id).sort().join(',');
  if (R !== 'sp_fatwallet,sp_goldenfry,sp_hokey,sp_loosescrew,sp_possum,sp_shank,wd_setcard') f.push('earned (reward) list changed: ' + R); if (Cm !== 'tr_hall') f.push('comes-with-a-stage list changed: ' + Cm); }
// ChatGPT P1: shelf sequence through REAL purchases: every shelf style adds a step, a repeat tap charges nothing, and the 11-trophy cap is enforced by the purchase path, not only the sheet
{ globalThis.TOPS_S4TVIEW = require(path.join(dir, 'tc/s4tview.js')); const sty = HI.ITEMS.filter(x => x.cat === 'x_tro_style' && !x.included && !x.reward && !x.comes && (!x.homes || x.homes.includes('penthouse'))); if (sty.length < 6) f.push('need 6 shelf styles for the ladder test, found ' + sty.length);
  globalThis.__c = { bank: 1e9, circuit: { level: 3, week: 15, history: [], mlog: [] }, home: { tier: 2, alt: 'penthouse', owned: [], equipped: {}, log: [] } }; const c = globalThis.__c; let bought = 0, refused = 0;
  const order = sty.slice().reverse();   // the most expensive first: refused until the stage before it is owned (next-stage rule, doc 132)
  { const r0 = HI.buyCosmetic(c, order[0].id, { lvl: true, any: true }); if (r0.ok || c.bank !== 1e9) f.push('stage 6 must wait for stage 5, and charge nothing: ' + JSON.stringify(r0).slice(0, 80)); }
  const byStage = sty.slice().sort((a, b) => HI.shelfStage(a.id) - HI.shelfStage(b.id));
  for (const x of byStage) { const before = c.bank, r = HI.buyCosmetic(c, x.id, { lvl: true, any: true }); if (r.ok) { bought++; const again = HI.buyCosmetic(c, x.id, { lvl: true, any: true }); if (!again.ok || again.charged !== 0 || c.bank !== before - r.charged) f.push('repeat tap on ' + x.id + ' must charge nothing'); } else refused++;
    const ups = HI.shelfUps(c), cap = TOPS_S4TVIEW.shelfSlots(ups); if (cap > 15) f.push('shelf capacity above 15: ' + cap); }
  if (HI.shelfUps(c) !== 6 || bought !== 6) f.push('the ladder has 6 purchasable stages: got ' + bought + ' bought, ' + HI.shelfUps(c) + ' ups'); if (TOPS_S4TVIEW.shelfSlots(HI.shelfUps(c)) !== 15) f.push('six stages hold 15 trophies');
  { const x6 = byStage[5], x3 = byStage[2]; const w = HI.canFit(Object.assign({}, x6), { newRooms: true, ups: 3 }); if (w.ok || w.kind !== 'shelfnext') f.push('stage 6 two steps ahead is not for sale'); if (!HI.canFit(x6, { newRooms: true, ups: 5 }).ok) f.push('stage 6 is for sale at stage 5'); if (!HI.canFit(x3, { newRooms: true, ups: 5 }).ok) f.push('a lower look stays for sale as a Look'); }
}
// ChatGPT P2: an existing save keeps what it owns, whatever the new rules say (including stage 6 items bought under the old rules)
{ const own = HI.ITEMS.filter(x => !x.included && x.minStage >= 5 && !x.comes && !x.reward).slice(0, 6).map(x => x.id); globalThis.__c = { bank: 5, circuit: { level: 0, week: 1, history: [], mlog: [] }, home: { tier: 0, alt: 'penthouse', owned: own.slice(), equipped: {}, log: [] } };
  for (const id of own) { const x = HI.BY[id]; if (!HI.canFit(x, { newRooms: true, owned: true }).ok) f.push('owned must always fit ' + id); if (!HI.homeOwns && false) f.push(''); const r = HI.buyCosmetic(globalThis.__c, id, { lvl: true, any: true }); if (!(r.ok && r.already && r.charged === 0)) f.push('owned item ' + id + ' must equip free: ' + JSON.stringify(r).slice(0, 100)); }
  if (globalThis.__c.bank !== 5) f.push('an owned item cost money'); }
// 4 the sheet uses it and the old career().level lock is gone
const hs = fs.readFileSync(path.join(dir, 'tc/s4homeslots.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
if (/lvLocked|lvReq|career\(\)\.level\b/.test(hs)) f.push('the tour-level lock is still in the sheet'); if (!/const fitOf = /.test(hs) || !/TOPS_HOMEITEMS/.test(hs) || !/HI\.canFit\(/.test(hs) || !/const ft = fitOf\(it\); if \(!ft\.ok\) return 'locked'/.test(hs)) f.push('the sheet does not ask canFit');
{ const st = hs.slice(hs.indexOf('function state(it)'), hs.indexOf('function buyEquip')); const iE = st.indexOf("return 'equipped'"), iO = st.indexOf("h.owned.indexOf(it.id) >= 0) return 'owned'"), iL = st.indexOf('fitOf(it)'); if (!(iE > 0 && iO > iE && iL > iO)) f.push('ownership must be answered before the fit check'); }
const hi = fs.readFileSync(path.join(dir, 'tc/homeitems.js'), 'utf8'); if (!/fit = canFit\(x, \{ tier: h\.tier, newRooms: !!\(opt && opt\.lvl\), ups: upsBefore \}\)/.test(hi)) f.push('buy() does not ask canFit');
if (f.length) { console.log('s4-nogate FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-nogate PASS');
