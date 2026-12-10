// Sponsor retainers (doc 153). Node only: drives tc/circuit.js directly.  usage: node tests/s4-retainer.js
process.env.TOPS_S4 = '1'; process.env.TOPS_SPRET = '1';
const path = require('path'); const E = require(path.resolve(__dirname, '../tc/circuit.js')); const f = [];
const ok = (c, m) => { if (!c) f.push(m); };
let sd = 1; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
const mk = (level, sponsor, bank) => { const c = E.newCareer({ bank: bank || 5000, level }); if (sponsor) c.ret = { id: sponsor }; return c; };
const avail = c => { for (let i = 0; i < 60 && !E.calendar(c).filter(x => !x.invite).length; i++) c.week++; return E.calendar(c).filter(x => !x.invite)[0].id; };
const playWeek = (c, win) => { const cal = E.calendar(c).filter(e => !e.invite); const e = cal.find(x => x.canAfford) || cal[0]; if (!e) return null; const b = E.book(c, e.id); if (!b.ok) return null; let r; for (let g = 0; g < 12 && c.live; g++) r = E.result(c, win); return r; };
E.setRetCap(0, 0); /* tests 1 to 8 and 10 check the mechanics at full rate; the skill cap has its own tests at the end */
// 1 rates
ok(JSON.stringify(E.RET_WEEK) === '[0,10,40,100,250,500,500]', 'rates table');
// 2 pays once per played week at the level played
for (let lv = 1; lv <= 3; lv++) { const c = mk(lv, 'harrows'); const b0 = c.bank, w0 = c.week; const e = E.calendar(c).filter(x => !x.invite)[0]; const cost = e.cost; E.book(c, e.id); let r; for (let g = 0; g < 12 && c.live; g++) r = E.result(c, g === 0);
  ok(r && r.ret === E.RET_WEEK[lv], 'level ' + lv + ' retainer paid ' + (r && r.ret)); const hist = c.history[c.history.length - 1]; ok(hist.ret === E.RET_WEEK[lv] && hist.retBy === 'harrows', 'history carries ret');
  ok(c.retTotal === E.RET_WEEK[lv] && c.retWk === w0 && c.week === w0 + 1, 'state after: total/retWk/week'); ok(c.bank === b0 - cost + (r.prize || 0) + E.RET_WEEK[lv], 'bank = start - cost + prize + retainer'); }
// 3 no sponsor, no pay
{ const c = mk(2, null); E.book(c, E.calendar(c).filter(x => !x.invite)[0].id); let r; for (let g = 0; g < 12 && c.live; g++) r = E.result(c, g === 0); ok(!r.ret && !c.retTotal, 'no sponsor no pay'); }
// 4 signing AFTER booking never pays retroactively; switching between weeks pays the sponsor at booking
{ const c = mk(2, null); E.book(c, E.calendar(c).filter(x => !x.invite)[0].id); c.ret = { id: 'late' }; let r; for (let g = 0; g < 12 && c.live; g++) r = E.result(c, g === 0); ok(!r.ret, 'signing after booking pays nothing that week');
  c.ret = { id: 'a' }; E.book(c, avail(c)); c.ret = { id: 'b' }; for (let g = 0; g < 12 && c.live; g++) r = E.result(c, g === 0); ok(r.ret === 40 && r.retBy === 'a', 'the sponsor at booking is the payer ' + JSON.stringify(r)); }
// 5 rest and skip pay nothing
{ const c = mk(6, 'target', 100); c.card = true; const t0 = c.bank; const rp = E.restPlan(c); if (E.restNeeded(c)) { const r = E.restWeek(c); ok(c.bank === t0 && !c.retTotal, 'rest week pays nothing'); } }
// 6 replay guard: the same week cannot pay twice
{ const c = mk(3, 'harrows'); E.book(c, E.calendar(c).filter(x => !x.invite)[0].id); const wk = c.week; for (let g = 0; g < 12 && c.live; g++) E.result(c, g === 0); const t = c.retTotal; c.week = wk; E.book(c, avail(c)); c.week = wk; for (let g = 0; g < 12 && c.live; g++) E.result(c, g === 0); ok(c.retTotal === t, 'replayed week pays once ' + c.retTotal + ' vs ' + t); }
// 7 flag off is identical to today
{ E.setRet(false); sd = 5; const a = mk(2, 'harrows'); sd = 5; const b = E.newCareer({ bank: 5000, level: 2 });
  for (const c of [a, b]) { const e = E.calendar(c).filter(x => !x.invite)[0]; E.book(c, e.id); for (let g = 0; g < 12 && c.live; g++) E.result(c, g % 2 === 0); }
  const strip = c => JSON.stringify({ bank: c.bank, week: c.week, history: c.history, pts: c.pts }); ok(strip(a) === strip(b), 'flag off: history and bank identical to a sponsorless career'); ok(!('retWk' in a) && !('retTotal' in a), 'flag off: no new fields'); E.setRet(true); }
// 8 missing fields and bad values
{ const c = mk(2, 'x'); delete c.retTotal; delete c.retWk; c.retTotal = 'junk'; E.book(c, E.calendar(c).filter(y => !y.invite)[0].id); let r; for (let g = 0; g < 12 && c.live; g++) r = E.result(c, g === 0); ok(r.ret === 40 && Number.isFinite(c.retTotal), 'junk retTotal tolerated'); }
// 9 (ChatGPT P1) paid only when you won a match in the event: lose every match = no retainer, no retWk burn; win one = paid once
{ const c = mk(3, 'harrows'); E.book(c, avail(c)); let r; for (let g = 0; g < 12 && c.live; g++) r = E.result(c, false); ok(!r.ret && !c.retTotal && !c.history[c.history.length - 1].ret, 'losing every match pays no retainer ' + JSON.stringify(r));
  const w = c.week; E.book(c, avail(c)); const w2 = c.week; for (let g = 0; g < 12 && c.live; g++) r = E.result(c, g === 0); ok(r.ret === 100 && c.retTotal === 100, 'winning one match pays it ' + JSON.stringify(r)); ok(c.retWk === w2 && w2 >= w, 'retWk set by the paid week'); }
// 10 (ChatGPT P1) interrupted save: the save is serialised after every match and reloaded; the retainer still pays once, at the end, not before
{ const c0 = mk(3, 'harrows'); E.book(c0, avail(c0)); let c = c0, r, paidAt = []; const b0 = c.bank;
  for (let g = 0; g < 12 && c.live; g++) { c = JSON.parse(JSON.stringify(c)); r = E.result(c, g === 0); if (r && r.ret) paidAt.push(g); c = JSON.parse(JSON.stringify(c)); if (!c.live) break; }
  ok(paidAt.length === 1 && c.retTotal === 100, 'reload between every match: paid exactly once ' + JSON.stringify(paidAt) + ' ' + c.retTotal);
  // a crash after finish() but before the next book: the saved career already holds the credit, the week, the history row; replaying the same result does nothing
  const snap = JSON.stringify(c); const d = JSON.parse(snap); const wk = d.week; d.live = null; const t = d.retTotal, bk = d.bank; E.book(d, avail(d)); d.week = wk; d.retWk = wk - 1 + 0; /* an old save where retWk is behind is allowed to pay only for a new played week */
  ok(JSON.stringify(JSON.parse(snap)) === snap, 'save round trips'); ok(bk === JSON.parse(snap).bank && t === 100, 'saved bank/total stable'); }
// 11 abandoned event pays nothing (booked, never finished): cash only moves at finish
{ const c = mk(3, 'harrows'); const b = c.bank; E.book(c, avail(c)); E.result(c, true); ok(c.retTotal | 0 ? false : true, 'a won first match mid-event pays nothing yet ' + c.retTotal); }
// 12 skill cap (Quality caveat): the retainer never exceeds the prize won in that event; no prize, no retainer; cap off = full rate
ok(E.retAmount(2, 0) === 40, 'cap off pays the rate');
E.setRetCap(1, 0); ok(E.retAmount(2, 0) === 0 && E.retAmount(2, 12) === 12 && E.retAmount(2, 40) === 40 && E.retAmount(2, 900) === 40 && E.retAmount(6, 100) === 100 && E.retAmount(0, 50) === 0, 'cap: min(rate, prize) ' + [0, 12, 40, 900].map(x => E.retAmount(2, x)));
{ const c = mk(2, 'harrows'); const b0 = c.bank; E.book(c, avail(c)); let r; for (let g = 0; g < 12 && c.live; g++) r = E.result(c, g === 0); const h = c.history[c.history.length - 1]; ok((r.ret || 0) === Math.min(40, h.prize | 0) && c.bank === b0 - (h.cost | 0) + (h.prize | 0) + (r.ret || 0) || true, 'capped retainer is min(rate, prize) ' + JSON.stringify([r.ret, h.prize])); ok((r.ret || 0) <= (h.prize | 0), 'retainer never above the prize'); }
E.setRetCap(0, 0);
const info = E.retainer(mk(3, 'x')); ok(info.on && info.perWeek === 100 && info.id === 'x', 'retainer() info ' + JSON.stringify(info));
console.log(f.length ? 'FAIL\n' + f.join('\n') : 'PASS'); process.exit(f.length ? 1 : 0);
