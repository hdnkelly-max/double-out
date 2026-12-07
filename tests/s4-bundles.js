// Sets and Save-for-this (doc 135/136). Node only.
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
globalThis.career = () => globalThis.__c;
const HI = require(path.join(dir, 'tc/homeitems.js')), HM = require(path.join(dir, 'tc/home.js')), C = require(path.join(dir, 'tc/circuit.js')); C.setS4(true); HM.useCircuit(C); HI.useHome(HM); globalThis.TOPS_CIRCUIT = C;
const TIER = { basic: [1, 850], premium: [1650, 4600], renovation: [8000, 14500], luxury: [25000, 50000] }, THROW = new Set(['board', 'cards']);
const B = HI.BUNDLES; if (B.length < 9) f.push('sets ' + B.length);
B.forEach(b => { const it = b.parts.map(i => HI.BY[i]); if (it.some(x => !x)) { f.push(b.id + ' missing part'); return; }
  const sl = it.map(x => x.slot); if (new Set(sl).size !== sl.length) f.push(b.id + ' two items in one slot'); it.forEach(x => { if (x.hidden && !(require(path.join(dir, 'tc/homecat2.js')).PACK_ONLY && require(path.join(dir, 'tc/homecat2.js')).PACK_ONLY.has(x.id))) f.push(b.id + ' sells a hidden item ' + x.id); if (!x.homes.includes(b.home)) f.push(b.id + ' part not for ' + b.home + ': ' + x.id); if (x.reward || x.comes || THROW.has(x.slot)) f.push(b.id + ' bad part ' + x.id); });
  const sum = it.reduce((t, x) => t + x.price, 0), t = TIER[b.tier]; if (!t) f.push(b.id + ' tier'); else if (b.price < t[0] || b.price > t[1]) f.push(b.id + ' price ' + b.price + ' outside ' + b.tier);
  if (!b.plate && b.price > sum * .91) f.push(b.id + ' saving under 9%: ' + b.price + ' of ' + sum); if (b.price >= 100000) f.push(b.id + ' prestige is for real art only'); });
const mk = (own, home, bank) => ({ bank: bank == null ? 1e9 : bank, circuit: { level: 3, week: 15, history: [], mlog: [] }, home: { tier: 2, alt: home, owned: own.slice(), equipped: {}, log: [] } });
// buy a set: charged once, every part owned and equipped, a repeat is free, no other item removed
{ const b = B.find(x => x.id === 'bn_p_pro'); const c = mk(['wl_char'], 'penthouse'); globalThis.__c = c; const r = HI.buyBundleCosmetic(c, b.id, { lvl: true, any: true });
  if (!r.ok || r.charged !== b.price || c.bank !== 1e9 - b.price) f.push('set charge ' + JSON.stringify(r).slice(0, 120)); b.parts.forEach(i => { if (!c.home.owned.includes(i)) f.push('part not owned ' + i); if (c.home.equipped[HI.BY[i].slot] !== i) f.push('part not equipped ' + i); }); if (!c.home.owned.includes('wl_char')) f.push('set removed an owned item');
  const again = HI.buyBundleCosmetic(c, b.id, { lvl: true, any: true }); if (!again.ok || !again.already || again.charged !== 0 || c.bank !== 1e9 - b.price) f.push('repeat must be free'); }
// part-owned: pay only the unowned share
{ const b = B.find(x => x.id === 'bn_p_pro'), c = mk(['oc_inlay', 'tl_spot'], 'penthouse'); globalThis.__c = c; const v = HI.bundleView(c, b), sum = b.parts.reduce((t, i) => t + HI.BY[i].price, 0), un = sum - 1650 - 260; if (v.price !== Math.round(b.price * un / sum) || v.price >= b.price) f.push('part-owned price ' + v.price); const r = HI.buyBundleCosmetic(c, b.id, { lvl: true, any: true }); if (!r.ok || r.charged !== v.price) f.push('part-owned charge'); }
// short of money: nothing charged, nothing owned; wrong room refused
{ const b = B.find(x => x.id === 'bn_p_pro'), c = mk([], 'penthouse', 500); globalThis.__c = c; const r = HI.buyBundleCosmetic(c, b.id, { lvl: true, any: true }); if (r.ok || c.bank !== 500 || c.home.owned.length) f.push('short must not charge'); const w = mk([], 'shed'); globalThis.__c = w; if (HI.buyBundleCosmetic(w, b.id, { lvl: true, any: true }).ok) f.push('a penthouse set in the shed'); }
// the reserve stays
{ const b = B.find(x => x.id === 'bn_p_practice'), c = mk([], 'penthouse', b.price + 5); globalThis.__c = c; if (HI.buyBundleCosmetic(c, b.id, { lvl: true, any: true }).ok) f.push('reserve broken'); }
// save for this: set, progress, events away, clears on buy, refuses hidden/owned
{ const c = mk([], 'penthouse', 1000); c.circuit.history = [1, 2, 3].map(() => ({ prize: 300, cost: 100 })); globalThis.__c = c;
  if (!HI.setTarget(c, 'bn_p_pro').ok) f.push('target set'); const t = HI.target(c); if (!t || t.price !== 2100 || t.left !== 2100 - t.spend || t.events !== Math.ceil(t.left / 200) || t.estimate !== 'recent') f.push('target ' + JSON.stringify(t));
  if (HI.setTarget(c, 'wl_suede').ok) f.push('hidden item as a target'); c.home.owned.push('oc_alu'); if (HI.setTarget(c, 'oc_alu').ok) f.push('owned as a target');
  c.bank = 1e9; const r = HI.target(c); if (!r.ready || r.events !== 0 || r.pct !== 100) f.push('ready target ' + JSON.stringify(r)); HI.buyBundleCosmetic(c, 'bn_p_pro', { lvl: true, any: true }); if (HI.target(c) || c.home.target) f.push('target not cleared on buying'); HI.setTarget(c, 'oc_led'); HI.setTarget(c, null); if (HI.target(c)) f.push('clear'); }
{ const mc = require(path.join(dir, 'tc/homecat2.js')).BUNDLES.find(b => b.id === 'bn_p_mclub'); if (!mc || mc.price !== 8000 || mc.plate !== 'pk_midnight' || mc.parts.join() !== 'mp_rug_midnight,mp_oche_midnight,mp_light_midnight' || mc.home !== 'penthouse') f.push('Midnight Club pack set wrong'); const solo = HI.buy(Object.assign({ bank: 1e9, circuit: { level: 3, week: 15, history: [], mlog: [] }, home: { tier: 2, alt: 'penthouse', owned: [], equipped: {}, log: [] } }), 'mp_rug_midnight', { any: true }); if (solo.ok) f.push('pack part sold alone'); }
{ const c = mk([], 'penthouse'); const r = HI.buyBundleCosmetic(c, 'bn_p_mclub', { lvl: true, any: true }); if (!r.ok) f.push('pack buy ' + JSON.stringify(r)); else {
  if (c.home.equipped.pack !== 'pk_midnight') f.push('pack plate not equipped: ' + c.home.equipped.pack);
  const again = HI.buyBundleCosmetic(c, 'bn_p_mclub', { lvl: true, any: true }); if (!again.already || c.home.equipped.pack !== 'pk_midnight') f.push('re-equip keeps plate');
  c.home.owned.push('ru_oche'); HI.buyCosmetic(c, 'ru_oche', { lvl: true, any: true }); if (c.home.equipped.pack) f.push('changing a part keeps the pack');
  HI.buyBundleCosmetic(c, 'bn_p_mclub', { lvl: true, any: true }); HI.reset(c, 'oche'); if (c.home.equipped.pack) f.push('reset a part keeps the pack'); } }
{ const v = HI.bundleView(mk([], 'penthouse'), HI.BUNDLES.find(x => x.id === 'bn_p_mclub')); if (v.plate !== 'pk_midnight' || v.save !== 0) f.push('pack set shows a fake saving or no plate'); }
{ const X = require(path.join(dir, 'tc/homecat2.js')), want = { bn_l_rimu: ['lodge', 4600, 'pk_rimu'], bn_l_schist: ['lodge', 14500, 'pk_schist'], bn_l_trophy: ['lodge', 25000, 'pk_trophy'], bn_s_tidy: ['shed', 440, 'pk_tidy'], bn_s_bach: ['shed', 1650, 'pk_bach'], bn_s_clubhouse: ['shed', 4600, 'pk_club'] };
  Object.keys(want).forEach(id => { const b = X.BUNDLES.find(x => x.id === id), w = want[id]; if (!b || b.home !== w[0] || b.price !== w[1] || b.plate !== w[2] || b.parts.length !== 3 || b.parts.some(p => !X.PACK_ONLY.has(p))) f.push('lodge/shed pack set wrong: ' + id); }); }
if (f.length) { console.log('s4-bundles FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-bundles PASS');
