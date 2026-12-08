// First-session pacing audit (Career, 8 Dec). Reads the game's own tables and plays a fixed result sequence through the first matches of a new Season 4 career.
// Usage: node tools/pacing-audit.js            (prints the tables used in claude/career/pacing-audit-first-5-matches-8dec.md)
// Reads only: tc/circuit.js (events, prizes, points), tc/levelrewards.js (level rewards) and the XP rules copied from career3.js (lvNeed, xpBreakdown at tier 0). Changes nothing.
const path = require('path'); const root = path.resolve(__dirname, '..');
const C = require(path.join(root, 'tc/circuit.js')), LV = require(path.join(root, 'tc/levelrewards.js')); C.setS4(true);
const lvNeed = L => Math.round(150 + 25 * L + .6 * L * L);          // career3.js line 17
const PLAYED = 60, WIN = 100;                                          // career3.js xpBreakdown, ranked match, tier 0 (XPMUL[0] = 1)
// what a new player adds on top of played/win: tons x12, 140+ x25, checkouts 40+ x15, deciding leg +60. A new player (average about 45) rarely gets quick-leg or 180 XP.
const PERF = { rough: { loss: 0, win: 12 }, typical: { loss: 12, win: 36 }, strong: { loss: 24, win: 72 } };   // ASSUMPTIONS, stated in the doc
const SEQ = { rough: 'LLLLLLLL', typical: 'WLWWLWLL', strong: 'WWWWWWWW' };
function play(name, seq, perf, opt) { opt = opt || {}; const need = opt.need || lvNeed;
  const k = C.newCareer({}); let xp = 0, lv = 1, bank = k.bank, pts = 0, ev = null; const rows = []; let cashTotal = 0;
  seq.split('').forEach((r, i) => {
    let note = []; var ev0;
    if (!ev) { const e = C.calendar(k)[0]; ev = { e, round: 0, rounds: C.roundsFor(e.size) }; bank -= C.cost(e); note.push('entry -$' + C.cost(e) + ' (' + e.n + ')'); }
    const rnd = ev.rounds[ev.round], won = r === 'W'; ev0 = ev;
    const gain = PLAYED + (won ? WIN : 0) + (won ? perf.win : perf.loss) + (i === 0 && opt.debut ? opt.debut : 0); const before = { lv, xp }; xp += gain; const ups = [];
    while (xp >= need(lv) && lv < 100) { xp -= need(lv); lv++; const rw = LV.at(lv, 0); ups.push(rw); }   /* S4 pays NO level cash: TOPS_LVREW noCash defaults to true and career3 s3MatchXP passes noCash, so the cash parts of L1/L6/L5 are zero here */
    let fin = null; if (!won) fin = rnd; else if (rnd === 'F') fin = 'W'; else ev.round++;
    if (fin) { const pr = (opt.qf && fin === 'QF' ? opt.qf : C.prizeFor(ev.e, fin)), pt = C.pointsFor(ev.e, fin); bank += pr; pts += pt; cashTotal += pr; note.push('event over (' + C.FIN_NAME[fin] + '): +$' + pr + ', +' + pt + ' pts'); k.week++; ev = null; }
    const shown = ups.filter(u => u.parts.some(p => p.k !== 'cash')); const net = fin ? (fin === 'QF' && opt.qf ? opt.qf : C.prizeFor(ev0.e, fin)) - C.cost(ev0.e) : 0; rows.push({ reward: shown.length > 0 || net > 0, m: i + 1, round: rnd, r, xpGain: gain, lvAfter: lv, xpIn: xp, need: need(lv), ups: ups.map(u => 'L' + u.lv + ': ' + u.parts.filter(p => p.k !== 'cash').map(p => p.n).join(' + ')), bank, pts, note: note.join('; ') });
  });
  let run = 0, worst = 0; rows.forEach(r => { run = r.reward ? 0 : run + 1; worst = Math.max(worst, run); }); return { name, rows, cashTotal, worstDeadRun: worst };
}
const out = {}; Object.keys(SEQ).forEach(n => { out[n] = play(n, SEQ[n], PERF[n]); });
if (require.main === module) {
  console.log('Level costs (XP to leave level L):', [1, 2, 3, 4, 5, 6, 7, 8].map(L => 'L' + L + '=' + lvNeed(L)).join(', '));
  console.log('Cumulative XP to reach:', [2, 3, 4, 5, 6].map(t => { let s = 0; for (let L = 1; L < t; L++) s += lvNeed(L); return 'Lv' + t + '=' + s; }).join(', '));
  console.log('Level rewards (tier 0):'); for (let L = 2; L <= 7; L++) { const r = LV.at(L, 0); console.log('  L' + L + ': ' + r.parts.filter(p => p.k !== 'cash').map(p => p.n).join(' + ') + (r.parts.some(p => p.k === 'cash') ? ' (+ cash part, paid $0 in S4)' : '') + (r.milestone ? ' [milestone]' : '')); }
  Object.keys(out).forEach(n => { console.log('\n== ' + n + ' (' + SEQ[n] + ', extra XP per match: win +' + PERF[n].win + ', loss +' + PERF[n].loss + ')'); out[n].rows.forEach(r => console.log(' m' + r.m + ' ' + r.round + ' ' + r.r + '  +' + r.xpGain + ' XP  Lv' + r.lvAfter + ' (' + r.xpIn + '/' + r.need + ')  bank $' + r.bank + '  pts ' + r.pts + '  ' + (r.ups.length ? 'LEVEL UP ' + r.ups.join(' | ') + '  ' : '') + r.note)); });
}
const PROP = { need: L => L === 1 ? 120 : lvNeed(L), debut: 0, qf: 10 };   // PROPOSED data changes (doc fixes 1 to 3)
if (require.main === module) { console.log('\n== PROPOSED (Level 1 costs 120 XP instead of 176, Pub night quarter-final pays $10 instead of $5):'); Object.keys(SEQ).forEach(n => { const o = play(n, SEQ[n], PERF[n], PROP); console.log(' ' + n + ': worst dead run ' + o.worstDeadRun + ' matches; levels ' + o.rows.map(r => r.lvAfter).join(',') + '; bank ' + o.rows.map(r => r.bank).join(',')); }); Object.keys(SEQ).forEach(n => console.log(' baseline ' + n + ': worst dead run ' + out[n].worstDeadRun + ' matches; levels ' + out[n].rows.map(r => r.lvAfter).join(',') + '; bank ' + out[n].rows.map(r => r.bank).join(','))); }
module.exports = { play, lvNeed };
