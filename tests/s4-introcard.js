// The Big Stage intro strap numbers (tc/introcard.js): one rank line and the season average for each player, by level, from the save and
// the Circuit's fixed rules. Node only.
//  - every level gives Director's label shape (League #, Club No., NZ Opens #, DPNZ #, NZ #/AUS #, Pro Tour #, Seed / Qualifier)
//  - more points = a better rank; a stronger opponent ranks higher; ranks sit inside the field
//  - the season average is this season's x01 matches only, legs-weighted; null before the first (never a guess); pairs/cricket left out
//  - deterministic (same save = same numbers), never reads anything but the save; DPNZ = the Circuit's own Order of Merit
// usage: node tests/s4-introcard.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const ok = (c, m, d) => { if (!c) f.push(m + ' ' + JSON.stringify(d === undefined ? '' : d).slice(0, 300)); };
const C = require(path.join(dir, 'tc/circuit.js')); C.setS4(true); global.TOPS_CIRCUIT = C; const I = require(path.join(dir, 'tc/introcard.js'));
const k = (lv, o) => Object.assign(C.newCareer({ week: 10, level: lv }), { level: lv }, o || {});
const hist = (lv, n, id, w0) => Array.from({ length: n }, (_, i) => ({ id, level: lv, fin: 'QF', week: (w0 || 2) + i }));
const LBL = [/^League #\d+$/, /^Club No\. \d+$/, /^NZ Opens #\d+$/, /^DPNZ #\d+$/, /^NZ #\d+$/, /^Pro Tour #\d+$/, /^(Seeded|Qualifier)$/];
const OPL = [/^League #\d+$/, /^Club No\. \d+$/, /^NZ Opens #\d+$/, /^DPNZ #\d+$/, /^AUS #\d+$/, /^Pro Tour #\d+$/, /^Seed \d+$/];
const setups = [k(0, { history: hist(0, 4, 'pub_night'), pts: { pub: 60 } }), k(1, { history: hist(1, 3, 'club_night').concat(hist(1, 1, 'assoc_open', 8)), pts: { club: 120 } }), k(2, { history: hist(2, 2, 'northland'), pts: { opens: 200 } }),
  k(3, { dpnzEv: 3, pts: { dpnz: 600 } }), k(4, { dpnzLast: 3 }), k(5, { card: true, history: hist(5, 4, 'pc_wigan'), oom: { card: 9000 } }), k(6, { card: true })];
setups.forEach((s, lv) => { const r = I.card(s, { avg: C.LEVELS[lv].avg }); ok(r && r.skin === I.SKIN[lv] && LBL[lv].test(r.you.label || '') && OPL[lv].test(r.opp.label || '') && r.opp.avg === C.LEVELS[lv].avg && r.you.avgKind === 'season' && r.opp.avgKind === 'rating', 'level ' + lv + ': Director\'s label shapes', r); });
// you and the opponent: the same standings, never the same number; the opponent is a field member
[0, 1, 2, 3, 5].forEach(lv => [C.LEVELS[lv].avg - 10, C.LEVELS[lv].avg, C.LEVELS[lv].avg + 10].forEach(a => { const r = I.card(setups[lv], { avg: a }); ok(r.you.rank !== r.opp.rank, 'level ' + lv + ' opp ' + a + ': you and the opponent never share a rank', r); }));
ok(I.card(setups[3], { avg: 85 }).you.rank === C.dpnzRank(setups[3]) && C.dpnzTable(setups[3]).some((r, i) => i + 1 === I.card(setups[3], { avg: 88 }).opp.rank && !r.you), 'DPNZ: both ranks come from the Circuit\'s own Order of Merit table');
ok(I.card(k(3), { avg: 85 }).you.label === null && I.card(k(3), { avg: 85 }).opp.label === null, 'DPNZ debut (no events, no points): no ranks');
// mixed events: the field plays the events you played (an Open counts as an Open)
const t1 = I.table(C, k(1, { history: hist(1, 4, 'club_night') }), 1), t2 = I.table(C, k(1, { history: hist(1, 3, 'club_night').concat(hist(1, 1, 'assoc_open', 8)) }), 1);
ok(Math.max(...t2.filter(r => !r.you).map(r => r.pts)) > Math.max(...t1.filter(r => !r.you).map(r => r.pts)), 'the field plays the events you played (the Waitākere Open is worth more than a club night)');
// time passing never changes a past result
const y0 = k(0, { week: 50, history: hist(0, 4, 'pub_night', 40), pts: { pub: 60 } }), y1 = Object.assign({}, y0, { week: 60 });
ok(JSON.stringify(I.table(C, y0, 0)) === JSON.stringify(I.table(C, y1, 0)), 'crossing week 52 without playing changes nothing');
// context: the event being played
const qs = k(3, { dpnzEv: 3, pts: { dpnz: 600 }, live: { id: 'qschool', round: 0, rounds: ['L128'] } }); const rq = I.card(qs, { avg: 95 });
ok(rq.skin === 'tour' && rq.event === 'qschool' && rq.you.label === null && rq.opp.label === null, 'a Q-School invite at the DPNZ: the Tour strap, no ranks (Q-School has none)', rq);
// promotion consistency
const big = k(5, { card: true, history: hist(5, 2, 'pc_wigan'), oom: { card: 30000 } }); const rb = I.card(big, { avg: 95 }); ok(rb.you.rank == null || rb.you.rank <= 32, 'Pro Tour: never over #32 with the $30k the Circuit calls top 32', rb.you);
ok(I.card(k(4, { dpnzLast: 10 }), { avg: 88 }).you.label === null && I.card(k(4, { dpnzLast: 9 }), { avg: 88 }).you.label === 'NZ #9', 'Tasman: a capped route place (10) isn\'t shown as a rank');
ok(I.card(k(6, { card: false }), { avg: 101 }).you.label === 'Qualifier' && I.card(k(6, { card: true }), { avg: 101 }).you.rank === null, 'Palace: Seeded / Qualifier, never a made-up seed number');
// more points = better rank
const rk = pts => I.card(k(0, { history: hist(0, 4, 'pub_night'), pts: { pub: pts } }), { avg: 52 }).you.rank; ok(rk(0) >= rk(60) && rk(60) >= rk(300) && rk(300) === 1 && rk(0) === 8, 'Pub: more points, better rank (0 pts last of 8, 300 first)', [rk(0), rk(60), rk(300)]);
const ork = a => I.card(setups[2], { avg: a }).opp.rank; ok(ork(95) <= ork(75) && ork(75) <= ork(55), 'a stronger opponent sits higher', [ork(95), ork(75), ork(55)]);
ok(JSON.stringify(I.card(setups[1], { avg: 65 })) === JSON.stringify(I.card(JSON.parse(JSON.stringify(setups[1])), { avg: 65 })), 'deterministic: the same save gives the same strap');
// season average
const m = (wk, ma, lg, o) => Object.assign({ wk, ma, lg, opp: 'X', fmt: 'x01' }, o || {});
let s = k(0, { week: 60, mlog: [m(10, 90, [3, 0]), m(55, 40, [2, 1]), m(58, 50, [1, 2]), m(59, 99, [2, 0], { opp: 'A & B' }), m(59, 99, [2, 0], { fmt: 'cricket' }), m(59, null, [2, 0]), m(59, '88', [2, 0])] });
ok(I.seasonAvg(s) === 45, 'season average: this season, x01 singles only, legs-weighted; strings and nulls ignored', I.seasonAvg(s));
ok(I.seasonAvg(k(0, { week: 60, mlog: [m(10, 90, [3, 0])] })) === null && I.card(k(0), { avg: 52 }).you.avg === null, 'no match this season: null (the strap shows a dash)');
ok(I.card(k(0), { avg: 52 }).you.rank === null && I.card(k(0), { avg: 52 }).opp.label === null, 'day one at a level: no ranks for either (not \'League #1\')');
const tie = I.table(C, k(0, { history: hist(0, 1, 'pub_night'), pts: { pub: 0 } }), 0); ok(tie && tie.filter(r => r.pts === 0).slice(-1)[0].you, 'a tie goes to the field', tie);
[null, undefined, '', '52', NaN].forEach(v => { const r = I.card(setups[0], { avg: v }); ok(r.opp.avg === null && r.opp.label === null, 'opponent avg ' + JSON.stringify(v) + ': missing, never 0', r.opp); });
ok(I.card(null, {}) === null && I.card({ level: 9 }, {}) === null, 'a bad save gives null, not a throw');
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: the intro strap numbers: Director\'s rank lines for all seven levels from one standings per level (you and the opponent never share a number), the events you actually played, stable across years, the event in play decides the strap, no number that contradicts the Circuit, null before it exists');
process.exit(f.length ? 1 : 0);
