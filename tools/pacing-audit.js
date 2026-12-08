// First-session pacing audit (Career, 8 Dec; rebuilt 9 Dec to run the REAL game code). Plays fixed win/loss sequences through the first matches of a new Season 4 career, before and after the
// approved pacing fixes (Producer 9 Dec: doc 142 fixes 1 to 3). Usage: node tools/pacing-audit.js
//   BEFORE = the old rules: Level 1 costs 176 XP, a first-round Pub exit pays prizeFor() as it was, level 6/11/16 are cash only (paid $0 in Season 4, so nothing shows).
//   AFTER  = the shipped rules, read from the real files: lvNeed() from career3.js, the prize floor from tc/circuit.js (a real career: book + result), level rewards from tc/levelrewards.js.
// The only assumptions are the extra XP a new player earns on top of "played" and "win" (tons, 140s, checkouts): PERF below, same as doc 142.
const path = require('path'), fs = require('fs'); const root = path.resolve(__dirname, '..');
const C = require(path.join(root, 'tc/circuit.js')), LV = require(path.join(root, 'tc/levelrewards.js')); C.setS4(true);
const c3 = fs.readFileSync(path.join(root, 'career3.js'), 'utf8');
const lvNeedNew = new Function('return ' + c3.match(/function lvNeed\(L\)\{[^}]*\}/)[0].replace(/^function lvNeed/, 'function'))();   // the real function, read out of career3.js
const lvNeedOld = L => Math.round(150 + 25 * L + .6 * L * L);
const PLAYED = 60, WIN = 100;   // career3.js xpBreakdown, ranked match, tier 0 (XPMUL[0] = 1)
const PERF = { rough: { loss: 0, win: 12 }, typical: { loss: 12, win: 36 }, strong: { loss: 24, win: 72 } };
const SEQ = { rough: 'LLLLLLLL', typical: 'WLWWLWLL', strong: 'WWWWWWWW' };
// mode 'before' | 'after'. Money goes through the real circuit (book/result); 'before' removes the floor by pricing the event with prizeFor() alone.
function play(name, seq, mode, opt) { opt = opt || {}; const after = mode === 'after', need = opt.need || (after ? lvNeedNew : lvNeedOld), perf = PERF[name];
  const k = C.newCareer({}); let xp = 0, lv = 1, ev = false; const rows = [];
  seq.split('').forEach((r, i) => { const won = r === 'W', note = []; let rnd = null, fin = null, prize = 0;
    if (!ev) { let g = 0; while (!C.calendar(k).length && g++ < 60) k.week++;   /* a quiet week: wait for the next night */ const e = C.calendar(k)[0]; const b = C.book(k, e.id); if (!b.ok) throw new Error('cannot book ' + e.id); ev = true; note.push('entry -$' + C.cost(e)); }
    rnd = k.live.rounds[k.live.round]; const bank0 = k.bank, live = k.live, e0 = C.eventOf(live.id);
    const res = C.result(k, won); if (res.done) { fin = res.fin; prize = res.prize; if (!after) { const base = C.prizeFor(e0, fin); k.bank += base - prize; prize = base; } ev = false; note.push('event over (' + C.FIN_NAME[fin] + '): +$' + prize); }
    const extra = k.bank - bank0 - prize;   // money that is not the prize: the promotion payout when a night lifts you to the next level
    const gain = PLAYED + (won ? WIN : 0) + (won ? perf.win : perf.loss), ups = []; xp += gain;
    while (xp >= need(lv) && lv < 100) { xp -= need(lv); lv++; ups.push(after ? LV.at(lv, 0, { noCash: true, noRepair: !!opt.noRepair }) : LV.at(lv, 0)); }
    // Season 4 pays no level cash: a part counts as something to show only if it is not cash. Before the fix a cash-only level shows nothing at all.
    const shown = ups.filter(u => u.parts.some(p => p.k !== 'cash')), net = fin ? prize - C.cost(e0) : 0;
    rows.push({ extra, m: i + 1, round: rnd, r, gain, lv, xpIn: xp, need: need(lv), bank: k.bank, prize, fin, net, ups: ups.map(u => 'L' + u.lv + ': ' + u.parts.filter(p => p.k !== 'cash').map(p => p.n).join(' + ')), reward: shown.length > 0 || net > 0, note: note.join('; ') }); });
  let run = 0, worst = 0; rows.forEach(r => { run = r.reward ? 0 : run + 1; worst = Math.max(worst, run); });
  return { name, mode, rows, worstDeadRun: worst, levels: rows.map(r => r.lv), banks: rows.map(r => r.bank), firstReward: (rows.find(r => r.reward) || {}).m || null };
}
const runs = {}; Object.keys(SEQ).forEach(n => { runs[n] = { before: play(n, SEQ[n], 'before'), after: play(n, SEQ[n], 'after') }; });
if (require.main === module) {
  console.log('XP to leave level 1..5: before', [1, 2, 3, 4, 5].map(lvNeedOld).join(', '), ' after', [1, 2, 3, 4, 5].map(lvNeedNew).join(', '));
  console.log('Level 6, 11, 16: before cash only (shows nothing in S4), after:', [6, 11, 16, 21].map(L => LV.at(L, 0, { noCash: true }).parts.map(p => p.n).join(' + ')).join(' | '));
  console.log('\n| Player | Dead run (matches) before > after | First reward at match | Levels by match 1..8 before | after | Bank by match before | after |\n|---|---|---|---|---|---|---|');
  Object.keys(runs).forEach(n => { const b = runs[n].before, a = runs[n].after; console.log('| ' + n + ' (' + SEQ[n] + ') | ' + b.worstDeadRun + ' > ' + a.worstDeadRun + ' | ' + b.firstReward + ' > ' + a.firstReward + ' | ' + b.levels.join(',') + ' | ' + a.levels.join(',') + ' | ' + b.banks.map(x => '$' + x).join(',') + ' | ' + a.banks.map(x => '$' + x).join(',') + ' |'); });
  Object.keys(runs).forEach(n => { console.log('\n== ' + n + ' AFTER'); runs[n].after.rows.forEach(r => console.log(' m' + r.m + ' ' + r.round + ' ' + r.r + '  +' + r.gain + ' XP  Lv' + r.lv + ' (' + r.xpIn + '/' + r.need + ')  bank $' + r.bank + '  ' + (r.ups.length ? 'LEVEL UP ' + r.ups.join(' | ') + '  ' : '') + r.note)); });
}
module.exports = { play, runs, SEQ, PERF, lvNeedNew, lvNeedOld };
