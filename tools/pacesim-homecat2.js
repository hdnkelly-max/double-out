#!/usr/bin/env node
// Pacing with house-item spending (ChatGPT economy review P2): Q&D's harness (tools/pacesim.js, S4) x 3 spending behaviours:
//   reno   renovation first: the next stage whenever it can be bought; items only once fully renovated
//   bal    balanced: the next stage when it can be bought, else the cheapest new item if it costs <= 20% of what's spendable
//   cos    cosmetic-heavy: the cheapest new item whenever one can be bought, then the stage
// Reports per player profile: median week of each renovation stage (and the share who get there), items owned at weeks 52/104/208, dead ends.
// Copy of pacesim-homeitems.js with the room pick set (HALT=shed|penthouse|lodge), so the catalogue-2 items are on sale. Career 5 Dec.
// usage: node tools/pacesim-homeitems.js [--careers 300] [--weeks 208]   (repo root)
const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process'); const dir = path.resolve(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; }; const N = arg('careers', '300'), WK = arg('weeks', '208'), MODES = arg('modes', 'reno,bal,cos,fix').split(',');
const out = {};
for (const mode of MODES) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hpace-')), outF = path.join(tmp, 'r.json');
  fs.writeFileSync(path.join(tmp, 'model.js'), `const base = require(${JSON.stringify(path.join(dir, 'tools/pacesim-s4-model.js'))}); const LR = require(${JSON.stringify(path.join(dir, 'tc/levelrewards.js'))}); const H = require(${JSON.stringify(path.join(dir, 'tc/home.js'))}), I = require(${JSON.stringify(path.join(dir, 'tc/homeitems.js'))});
const TRACK = process.env.LVTRACK || 'new'; const OLD = (L, t) => ({ parts: (L === 2 || L % 3 === 0 || L % 5 === 0) ? [] : [{ k: 'cash', v: [10, 25, 60, 200, 500, 1500, 4000][Math.min(6, t)] }] });   // career3.js today: cash unless a flight/shirt/title level
let C = null; const fs = require('fs'); const NAMES0 = ['shack', 'flat', 'villa', 'bungalow', 'lifestyle', 'beach', 'mansion']; const R = {}; let last = null; const MODE = ${JSON.stringify(mode)};
module.exports = Object.assign({}, base, { playerAvg: (p, st) => { const k = st.c; if (!C) { C = require(${JSON.stringify(path.join(dir, 'tc/circuit.js'))}); C.setS4(true); H.useCircuit(C); I.useHome(H); I.setArt(I.ITEMS.map(x => x.id)); H.setRepairArt && H.setRepairArt(Object.fromEntries(Object.entries(H.REPAIRS).map(([s, L]) => [s, { classic: [...new Set(L.flatMap(x => x[4]))] }]))); }
  if (k !== last) { last = k; (R[p.name] = R[p.name] || []).push({ stages: {}, items: {}, spent: 0 }); } const run = R[p.name][R[p.name].length - 1];
  const c = { get bank() { return k.bank; }, set bank(v) { k.bank = v; }, circuit: k, get home() { return k.home; }, set home(v) { k.home = v; } }; if (k.home && process.env.HALT) k.home.alt = process.env.HALT;   // catalogue 2: price the Shed / Penthouse / Lodge fit-out (HALT=shed|penthouse|lodge)
  // player levels (career3.js: lvNeed, XPMUL; ~a 50% win rate + extras) and the S4 level rewards: cash in, vouchers into the house
  if (st.matches !== run.m0) { run.m0 = st.matches; run.plv = run.plv || 1; run.xp = (run.xp || 0) + Math.round((60 + 50 + 45) * [1, 1.25, 1.5, 2, 2.5, 3.5, 5][Math.min(6, k.level)]);
    const need = L => Math.round(150 + 25 * L + .6 * L * L); while (run.plv < 100 && run.xp >= need(run.plv)) { run.xp -= need(run.plv); run.plv++; const rw = TRACK === 'old' ? OLD(run.plv, k.level) : TRACK === 'none' ? { parts: [] } : LR.at(run.plv, k.level);
      rw.parts.forEach((q, i) => { if (q.k === 'cash') { k.bank += q.v; run.lvcash = (run.lvcash || 0) + q.v; } else if (q.k === 'voucher' && c.home) { const g = H.grantVoucher(c, LR.VOUCHER_MAX); if (!g.ok && i === 0) { k.bank += LR.CASHR[Math.min(6, k.level)]; run.lvcash = (run.lvcash || 0) + LR.CASHR[Math.min(6, k.level)]; } } }); } }
  if (H.useVoucher) { const vj = H.repairs(c).find(x => x.voucher); if (vj && H.useVoucher(c, vj.id).ok) run.vused = (run.vused || 0) + 1; }
  const item = cap => { if (H.repairs) { const j = H.repairs(c).filter(x => x.canBuy && x.price <= cap)[0]; if (j) { const r = H.repair(c, j.id); if (r.ok) { run.spent += r.charged; run.rep = (run.rep || 0) + 1; if (run.rep === 3) run.third = k.week; return true; } } }
    const v = I.view(c); const all = [].concat(...v.cats.map(x => x.items)).filter(x => x.canBuy && x.price > 0 && x.price <= cap).sort((a, b) => a.price - b.price); if (!all.length) return false; const r = I.buy(c, all[0].id, { fix: true }); if (r.ok) run.spent += r.charged; return r.ok; };
  const stage = () => { const r = H.renovate(c); if (r.ok) run.stages[c.home.tier] = k.week; return r.ok; };
  const fixOne = () => { const j = H.repairs(c).filter(x => x.canBuy)[0]; if (!j) return false; const r = H.repair(c, j.id); if (r.ok) { run.spent += r.charged; run.rep = (run.rep || 0) + 1; if (run.rep === 3) run.third = k.week; } return r.ok; };
  for (let g = 0; g < 4; g++) { const sp = I.view(c).spendable;
    if (MODE === 'fix') { if (fixOne()) continue; if (H.condition(c).done === H.condition(c).total && stage()) continue; if (item(sp * .2)) continue; break; }
    if (MODE === 'cos') { if (item(Infinity)) continue; if (stage()) continue; break; }
    if (stage()) continue; if (MODE === 'reno' ? c.home.tier >= 6 && item(Infinity) : item(sp * .2)) continue; break; }
  { run.fixed = run.fixed || {}; if (run.stages[0] == null) run.stages[0] = 1; (c.home.log || []).forEach(l => { if (l.doneUp) { const t = NAMES0.indexOf(l.doneUp); if (t >= 0 && run.fixed[t] == null) run.fixed[t] = l.week; } }); }
  [52, 104, 200].forEach(w => { if (k.week >= w) { run.plvAt = run.plvAt || {}; if (run.plvAt[w] == null) run.plvAt[w] = run.plv || 1; } });
  const owned = (I.stateOf(c).owned || []).length; [52, 104, 200].forEach(w => { if (k.week >= w && run.items[w] == null) { run.items[w] = owned; (run.lv = run.lv || {})[w] = k.level; } });
  return p.avg0 + (p.cap - p.avg0) * (1 - Math.exp(-st.matches / p.tau)) + 6 * (((st.matches * 7919) % 101) / 101 - .5) * 3.4; } });
process.on('exit', () => fs.writeFileSync(${JSON.stringify(outF)}, JSON.stringify(R)));`);
  const txt = execFileSync('node', [path.join(dir, 'tools/pacesim.js'), '--careers', N, '--weeks', WK, '--model', path.join(tmp, 'model.js')], { env: Object.assign({}, process.env, { TOPS_S4: '1' }), encoding: 'utf8', timeout: 900000, maxBuffer: 1 << 26 });
  const dead = [...txt.matchAll(/dead ends (\d+)\/\d+/g)].map(m => +m[1]); const R = JSON.parse(fs.readFileSync(outF, 'utf8'));
  const med = a => { const s = a.filter(x => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
  out[mode] = { dead, prof: Object.fromEntries(Object.entries(R).map(([pn, runs]) => [pn, { stages: Object.fromEntries([1, 2, 3, 4, 5, 6].map(t => [t, { med: med(runs.map(r => r.stages[t])), share: Math.round(100 * runs.filter(r => r.stages[t] != null).length / runs.length) }])),
    third: med(runs.map(r => r.third)), plv: Object.fromEntries([52, 104, 200].map(w => [w, med(runs.map(r => (r.plvAt || {})[w]))])), lvcash: med(runs.map(r => r.lvcash || 0)), vused: med(runs.map(r => r.vused || 0)), fix: Object.fromEntries([0, 1, 2, 3, 4].map(t => { const L = runs.filter(r => r.stages[t] != null); return [t, { med: med(L.filter(r => r.fixed && r.fixed[t] != null).map(r => r.fixed[t] - r.stages[t])), share: L.length ? Math.round(100 * L.filter(r => r.fixed && r.fixed[t] != null).length / L.length) : 0 }]; })),
    items: Object.fromEntries([52, 104, 200].map(w => [w, med(runs.map(r => r.items[w]))])), lv: Object.fromEntries([52, 104, 200].map(w => [w, med(runs.map(r => (r.lv || {})[w]))])), spent: med(runs.map(r => r.spent)) }])) };
}
const NAMES = ['', 'flat', 'villa', 'bungalow', 'lifestyle', 'beach', 'mansion'];
let md = '| profile | mode | ' + NAMES.slice(1, 5).map(n => n + ' wk (share)').join(' | ') + ' | items @52/104/200 | career level @52/104/200 | $ on items | dead ends |\n|' + '---|'.repeat(10) + '\n';
for (const pn of Object.keys(out[MODES[0]].prof)) for (const m of MODES) { const P = out[m].prof[pn]; md += `| ${pn} | ${m} | ` + [1, 2, 3, 4].map(t => P.stages[t].med == null ? '- (0%)' : `${P.stages[t].med} (${P.stages[t].share}%)`).join(' | ') + ` | ${P.items[52]}/${P.items[104]}/${P.items[200]} | ${P.lv[52]}/${P.lv[104]}/${P.lv[200]} | ${P.spent} | ${out[m].dead.join(',')} |\n`; }
md += '\n| profile | mode | 3rd repair wk | weeks from arrival to fully fixed (share of those who arrived): shack | flat | villa | bungalow | lifestyle |\n|---|---|---|---|---|---|---|---|\n';
for (const pn of Object.keys(out[MODES[0]].prof)) for (const m of MODES) { const P = out[m].prof[pn]; md += `| ${pn} | ${m} | ${P.third == null ? '-' : P.third} | ` + [0, 1, 2, 3, 4].map(t => P.fix[t].med == null ? '- (0%)' : `${P.fix[t].med} (${P.fix[t].share}%)`).join(' | ') + ' |\n'; }
md += '\n| profile | mode | player level @52/104/200 | level-reward cash (median, 4 yrs) | working bees used |\n|---|---|---|---|---|\n';
for (const pn of Object.keys(out[MODES[0]].prof)) for (const m of MODES) { const P = out[m].prof[pn]; md += `| ${pn} | ${m} | ${P.plv[52]}/${P.plv[104]}/${P.plv[200]} | $${P.lvcash} | ${P.vused} |\n`; }
console.log(md); if (process.argv.includes('--json')) console.log(JSON.stringify(out));
