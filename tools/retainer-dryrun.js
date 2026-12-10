#!/usr/bin/env node
// Sponsor retainer dry run (doc 153): 20 career weeks, with and without retainers, three profiles, every start level; plus the lose-on-purpose farm check.
// usage: node tools/retainer-dryrun.js [--careers 200] [--weeks 20]
'use strict';
process.env.TOPS_S4 = '1'; process.env.TOPS_SPRET = '1';
const path = require('path'); const E = require(path.resolve(__dirname, '../tc/circuit.js'));
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); return i < 0 ? d : +A[i + 1]; };
const N = opt('careers', 200), WEEKS = opt('weeks', 20);
let sd = 1; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const PROF = [{ name: 'rough', avg0: 40, cap: 75, tau: 120 }, { name: 'typical', avg0: 60, cap: 95, tau: 90 }, { name: 'strong', avg0: 80, cap: 110, tau: 60 }];
const pf = x => Math.min(.62, Math.max(.04, .03 + (x - 30) * .0052));
const winLeg = (a, b, first) => { let r = [501, 501], t = first ? 0 : 1; const av = [a, b]; for (let v = 0; v < 400; v++) { const x = av[t], rem = r[t]; if (rem <= 170 && rnd() < pf(x) * (rem <= 100 ? 1.25 : .45)) return t === 0; const s = Math.max(0, Math.min(180, Math.round(x + .32 * x * gauss()))); if (rem - s >= 2) r[t] = rem - s; t ^= 1; } return rnd() < .5; };
const winMatch = (a, b, legs) => { const need = Math.ceil(legs / 2); let w = 0, l = 0, first = rnd() < .5; while (w < need && l < need) { if (winLeg(a, b, first)) w++; else l++; first = !first; } return w > l; };
// one career: start at `level` with a stocked bank, play WEEKS career weeks. mode: 'play' (normal) | 'lose' (book the cheapest event every week and lose the first match)
function run(p, level, ret, mode, seed) {
  sd = seed; E.setRet(ret); const c = E.newCareer({ level, bank: 4000 }); if (ret) c.ret = { id: 'sp' }; const b0 = c.bank, w0 = c.week; let prize = 0, cost = 0, played = 0, matches = 0, idle = 0, retPaid = 0;
  for (let guard = 0; guard < 4000 && c.week - w0 < WEEKS; guard++) {
    if (!c.live) { const cal = E.calendar(c).filter(e => !e.invite); if (!cal.length) { const wk = c.week, r = E.restWeek(c); if (c.week === wk) c.week++; idle += c.week - wk; continue; }
      const pick = mode === 'lose' ? cal.slice().sort((a, b) => a.cost - b.cost)[0] : cal.find(x => x.canAfford) || cal[0]; if (!pick.canAfford) { const a = E.advance(c); if (!(a && a.ok)) { c.week++; idle++; } continue; } cost += pick.cost; if (!E.book(c, pick.id).ok) { c.week++; continue; } }
    const o = E.nextOpp(c); if (!o) break; const avg = p.avg0 + (p.cap - p.avg0) * (1 - Math.exp(-matches / p.tau)) + 6 * gauss(); const won = mode === 'lose' ? false : winMatch(avg, o.avg + 4 * gauss(), o.legs || 5); matches++;
    const bk = c.bank, r = E.result(c, won); if (r && r.done) { played++; prize += r.prize || 0; retPaid += r.ret || 0; } }
  return { net: c.bank - b0, prize, cost, ret: retPaid, played, idle, level: c.level, matches };
}
const mean = a => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
const NAMES = ['Pub', 'Club', 'Opens', 'DPNZ', 'Trans-Tas', 'Tour Card', 'Palace'];
const SPCAP = [100, 350, 1000, 3000, 8000, 16000, 30000]; /* tc/s4spons CAP: a contract (10 matches) pays about one cap plus a gift of up to .35 x cap x 1.5; worst case per match = cap x 1.5 / 10 */
const rows = [];
for (const p of PROF) for (let lv = 1; lv <= 6; lv++) { const off = [], on = []; for (let i = 0; i < N; i++) { off.push(run(p, lv, false, 'play', 100 + i)); on.push(run(p, lv, true, 'play', 100 + i)); }
  const g = x => mean(x.map(r => r.prize + r.ret)), share = mean(on.map(r => r.ret)) / Math.max(1, g(on));
  const comb = mean(on.map(r => { const sp = r.matches * SPCAP[lv] * 1.5 / 10; return (r.ret + sp) / Math.max(1, r.prize + r.ret + sp); }));
  rows.push({ comb: Math.round(comb * 1000) / 10, p: p.name, lv: NAMES[lv], playedWeeks: +mean(on.map(r => r.played)).toFixed(1), idleWeeks: +mean(on.map(r => r.idle)).toFixed(1), netOff: Math.round(mean(off.map(r => r.net))), netOn: Math.round(mean(on.map(r => r.net))), retTotal: Math.round(mean(on.map(r => r.ret))), retShareOfIncome: +(100 * share).toFixed(1), brokeOff: off.filter(r => r.net < 0).length, brokeOn: on.filter(r => r.net < 0).length, idleIfPaid: Math.round(mean(on.map(r => r.idle)) * E.RET_WEEK[lv]) }); }
console.log('| Profile | Start level | Played wks | Idle wks | Net off | Net on | Retainer paid | Retainer % of income | Net<0 off/on | Idle wks would add | Retainer + max sponsor cash % of income |\n|---|---|---|---|---|---|---|---|---|---|---|');
rows.forEach(r => console.log(`| ${r.p} | ${r.lv} | ${r.playedWeeks} | ${r.idleWeeks} | ${r.net_off ?? r.netOff} | ${r.netOn} | ${r.retTotal} | ${r.retShareOfIncome}% | ${r.brokeOff}/${r.brokeOn} | ${r.idleIfPaid} | ${r.comb}% |`));
console.log('\nLose-on-purpose farm (book the cheapest event, lose round 1, every week), mean net per played week:');
console.log('| Level | Net/week without | Net/week with retainer | Retainer |\n|---|---|---|---|');
for (let lv = 1; lv <= 6; lv++) { const off = [], on = []; for (let i = 0; i < 60; i++) { off.push(run(PROF[0], lv, false, 'lose', 900 + i)); on.push(run(PROF[0], lv, true, 'lose', 900 + i)); } const pw = x => mean(x.map(r => r.net / Math.max(1, r.played))); console.log(`| ${NAMES[lv]} | ${Math.round(pw(off))} | ${Math.round(pw(on))} | ${E.RET_WEEK[lv]} |`); }
