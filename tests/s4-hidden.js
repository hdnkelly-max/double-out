// Hidden from sale (doc 135/136): 41 weak tints are not sold to anyone who does not own them; owned ones keep working. Node only.
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
globalThis.career = () => globalThis.__c;
const HI = require(path.join(dir, 'tc/homeitems.js')), X2 = require(path.join(dir, 'tc/homecat2.js')), HM = require(path.join(dir, 'tc/home.js')), C = require(path.join(dir, 'tc/circuit.js')); C.setS4(true); HM.useCircuit(C); HI.useHome(HM);
const hid = [...X2.HIDDEN]; if (hid.length !== 41) f.push('hidden count ' + hid.length);
const KEEP = ['wl_tui', 'wl_ply', 'wl_green', 'wl_slate', 'fl_slab', 'fl_ply', 'fl_concrete', 'ru_tui', 'ru_slim', 'ru_oche', 'ru_tour', 'oc_chalk', 'oc_ply', 'oc_paint', 'oc_alu', 'oc_inlay', 'oc_led', 'oc_oak', 'ce_cove', 'tb_felt', 'tb_cork', 'tb_navy', 'tb_ply', 'tp_tape', 'tp_enamel', 'tp_chalk', 'tp_brass', 'tl_clip', 'tl_strip', 'tl_spot', 'tl_rail', 'tl_cool', 'tl_amber', 'tl_fire', 'tl_neon', 'tl_halo', 'tm_spot'];
KEEP.forEach(id => { if (!HI.BY[id]) f.push('kept id missing ' + id); else if (HI.BY[id].hidden) f.push('real art / acceptable item hidden: ' + id); });
hid.forEach(id => { const x = HI.BY[id]; if (!x) { f.push('hidden id not in catalogue ' + id); return; } if (!x.hidden) f.push(id + ' flag'); });
// every row stays in the catalogue (a sale flag only), the shop list drops unowned hidden ones
if (HI.homecat().filter(x => x.hidden).length !== 41 + X2.PACK_ONLY.size) f.push('catalogue lost rows or flags');
const mk = own => ({ bank: 1e9, circuit: { level: 3, week: 15, history: [], mlog: [] }, home: { tier: 2, alt: 'penthouse', owned: own.slice(), equipped: {}, log: [] } });
// 1 unowned hidden: refused, no charge, whatever the room
for (const id of hid) { globalThis.__c = mk([]); const homes = HI.BY[id].homes || ['penthouse']; globalThis.__c.home.alt = homes[0]; const r = HI.buyCosmetic(globalThis.__c, id, { lvl: true, any: true }); if (r.ok || globalThis.__c.bank !== 1e9 || globalThis.__c.home.owned.length) f.push('hidden item sold: ' + id + ' ' + JSON.stringify(r).slice(0, 80)); }
// 2 owned hidden: nothing removed, equips free, still listed in the room's shop view
{ const c = mk(hid); globalThis.__c = c; const before = JSON.stringify(c.home.owned); HI.view(c, { all: false }); if (JSON.stringify(c.home.owned) !== before) f.push('viewing changed owned');
  for (const id of hid) { const homes = HI.BY[id].homes || ['penthouse']; c.home.alt = homes[0]; const r = HI.buyCosmetic(c, id, { lvl: true, any: true }); if (!(r.ok && r.already && r.charged === 0)) f.push('owned hidden item must equip free: ' + id + ' ' + JSON.stringify(r).slice(0, 80)); }
  if (c.home.owned.length !== 41 || c.bank !== 1e9) f.push('owned list or bank changed'); }
// 3 the Customise sheet drops unowned hidden ids and keeps owned ones (source check)
const fs = require('fs'), cz = fs.readFileSync(path.join(dir, 'tc/s4homecz.js'), 'utf8'); if (!/\(!x\.hidden \|\| own\.indexOf\(x\.id\) >= 0\)/.test(cz)) f.push('the sheet does not filter hidden unowned');
if (f.length) { console.log('s4-hidden FAIL\n' + f.map(x => ' - ' + x).join('\n')); process.exit(1); } console.log('s4-hidden PASS');
