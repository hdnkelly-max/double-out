// Sponsor retainers (doc 153). Node only: drives tc/circuit.js directly.  usage: node tests/s4-retainer.js
process.env.TOPS_S4 = '1'; process.env.TOPS_SPRET = '1';
const path = require('path'); const E = require(path.resolve(__dirname, '../tc/circuit.js')); const f = [];
const ok = (c, m) => { if (!c) f.push(m); };
let sd = 1; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
const mk = (level, sponsor, bank) => { const c = E.newCareer({ bank: bank || 5000, level }); if (sponsor) c.ret = { id: sponsor }; return c; };
const avail = c => { for (let i = 0; i < 60 && !E.calendar(c).filter(x => !x.invite).length; i++) c.week++; return E.calendar(c).filter(x => !x.invite)[0].id; };
const playWeek = (c, win) => { const cal = E.calendar(c).filter(e => !e.invite); const e = cal.find(x => x.canAfford) || cal[0]; if (!e) return null; const b = E.book(c, e.id); if (!b.ok) return null; let r; for (let g = 0; g < 12 && c.live; g++) r = E.result(c, win); return r; };
// 1 rates
ok(JSON.stringify(E.RET_WEEK) === '[0,15,40,100,250,500,1000]', 'rates table');
// 2 pays once per played week at the level played
for (let lv = 1; lv <= 3; lv++) { const c = mk(lv, 'harrows'); const b0 = c.bank, w0 = c.week; const e = E.calendar(c).filter(x => !x.invite)[0]; const cost = e.cost; E.book(c, e.id); let r; for (let g = 0; g < 12 && c.live; g++) r = E.result(c, false);
  ok(r && r.ret === E.RET_WEEK[lv], 'level ' + lv + ' retainer paid ' + (r && r.ret)); const hist = c.history[c.history.length - 1]; ok(hist.ret === E.RET_WEEK[lv] && hist.retBy === 'harrows', 'history carries ret');
  ok(c.retTotal === E.RET_WEEK[lv] && c.retWk === w0 && c.week === w0 + 1, 'state after: total/retWk/week'); ok(c.bank === b0 - cost + (r.prize || 0) + E.RET_WEEK[lv], 'bank = start - cost + prize + retainer'); }
// 3 no sponsor, no pay
{ const c = mk(2, null); E.book(c, E.calendar(c).filter(x => !x.invite)[0].id); let r; for (let g = 0; g < 12 && c.live; g++) r = E.result(c, false); ok(!r.ret && !c.retTotal, 'no sponsor no pay'); }
// 4 signing AFTER booking never pays retroactively; switching between weeks pays the sponsor at booking
{ const c = mk(2, null); E.book(c, E.calendar(c).filter(x => !x.invite)[0].id); c.ret = { id: 'late' }; let r; for (let g = 0; g < 12 && c.live; g++) r = E.result(c, false); ok(!r.ret, 'signing after booking pays nothing that week');
  c.ret = { id: 'a' }; E.book(c, avail(c)); c.ret = { id: 'b' }; for (let g = 0; g < 12 && c.live; g++) r = E.result(c, false); ok(r.ret === 40 && r.retBy === 'a', 'the sponsor at booking is the payer ' + JSON.stringify(r)); }
// 5 rest and skip pay nothing
{ const c = mk(6, 'target', 100); c.card = true; const t0 = c.bank; const rp = E.restPlan(c); if (E.restNeeded(c)) { const r = E.restWeek(c); ok(c.bank === t0 && !c.retTotal, 'rest week pays nothing'); } }
// 6 replay guard: the same week cannot pay twice
{ const c = mk(3, 'harrows'); E.book(c, E.calendar(c).filter(x => !x.invite)[0].id); const wk = c.week; for (let g = 0; g < 12 && c.live; g++) E.result(c, false); const t = c.retTotal; c.week = wk; E.book(c, avail(c)); c.week = wk; for (let g = 0; g < 12 && c.live; g++) E.result(c, false); ok(c.retTotal === t, 'replayed week pays once ' + c.retTotal + ' vs ' + t); }
// 7 flag off is identical to today
{ E.setRet(false); sd = 5; const a = mk(2, 'harrows'); sd = 5; const b = E.newCareer({ bank: 5000, level: 2 });
  for (const c of [a, b]) { const e = E.calendar(c).filter(x => !x.invite)[0]; E.book(c, e.id); for (let g = 0; g < 12 && c.live; g++) E.result(c, g % 2 === 0); }
  const strip = c => JSON.stringify({ bank: c.bank, week: c.week, history: c.history, pts: c.pts }); ok(strip(a) === strip(b), 'flag off: history and bank identical to a sponsorless career'); ok(!('retWk' in a) && !('retTotal' in a), 'flag off: no new fields'); E.setRet(true); }
// 8 missing fields and bad values
{ const c = mk(2, 'x'); delete c.retTotal; delete c.retWk; c.retTotal = 'junk'; E.book(c, E.calendar(c).filter(y => !y.invite)[0].id); let r; for (let g = 0; g < 12 && c.live; g++) r = E.result(c, false); ok(r.ret === 40 && Number.isFinite(c.retTotal), 'junk retTotal tolerated'); }
const info = E.retainer(mk(3, 'x')); ok(info.on && info.perWeek === 100 && info.id === 'x', 'retainer() info ' + JSON.stringify(info));
console.log(f.length ? 'FAIL\n' + f.join('\n') : 'PASS'); process.exit(f.length ? 1 : 0);
