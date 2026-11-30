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
const hist = (lv, n, id) => Array.from({ length: n }, () => ({ id, level: lv, fin: 'QF' }));
const LBL = [/^League #\d+$/, /^Club No\. \d+$/, /^NZ Opens #\d+$/, /^DPNZ #\d+$/, /^NZ #\d+$/, /^Pro Tour #\d+$/, /^(Seed \d+|Qualifier)$/];
const OPL = [/^League #\d+$/, /^Club No\. \d+$/, /^NZ Opens #\d+$/, /^DPNZ #\d+$/, /^AUS #\d+$/, /^Pro Tour #\d+$/, /^Seed \d+$/];
const setups = [k(0, { history: hist(0, 4, 'pub_night'), pts: { pub: 60 } }), k(1, { history: hist(1, 3, 'club_night'), pts: { club: 120 } }), k(2, { history: hist(2, 2, 'northland'), pts: { opens: 200 } }),
  k(3, { dpnzEv: 3, pts: { dpnz: 600 } }), k(4, { dpnzLast: 3 }), k(5, { card: true, history: hist(5, 4, 'pc_wigan'), oom: { card: 9000 } }), k(6, { card: true, history: hist(5, 10, 'pc_wigan'), oom: { card: 60000 } })];
setups.forEach((s, lv) => { const r = I.card(s, { avg: C.LEVELS[lv].avg }); ok(r && r.skin === I.SKIN[lv] && LBL[lv].test(r.you.label || '') && OPL[lv].test(r.opp.label || '') && r.opp.avg === C.LEVELS[lv].avg, 'level ' + lv + ': Director\'s label shapes', r); });
ok(I.card(setups[4], { avg: 88 }).you.code === 'NZ' && I.card(setups[4], { avg: 88 }).opp.code === 'AUS' && I.card(setups[4], { avg: 88 }).you.label === 'NZ #3', 'Trans-Tasman: NZ # from your DPNZ finish, team codes');
ok(I.card(k(6, { card: false }), { avg: 101 }).you.label === 'Qualifier', 'Palace without the Tour: Qualifier, not a made-up seed');
// more points = better rank
const rk = pts => I.card(k(0, { history: hist(0, 4, 'pub_night'), pts: { pub: pts } }), { avg: 52 }).you.rank; ok(rk(0) >= rk(60) && rk(60) >= rk(300) && rk(300) === 1 && rk(0) === 8, 'Pub: more points, better rank (0 pts last of 8, 300 first)', [rk(0), rk(60), rk(300)]);
const ork = a => I.card(setups[2], { avg: a }).opp.rank; ok(ork(90) === 1 && ork(60) === 23 && ork(80) < ork(70), 'a stronger opponent ranks higher, inside the field', [ork(90), ork(80), ork(70), ork(60)]);
ok(I.card(setups[3], { avg: 85 }).you.rank === C.dpnzRank(setups[3]), 'DPNZ = the Circuit\'s own Order of Merit');
ok(JSON.stringify(I.card(setups[1], { avg: 65 })) === JSON.stringify(I.card(JSON.parse(JSON.stringify(setups[1])), { avg: 65 })), 'deterministic: the same save gives the same strap');
// season average
const m = (wk, ma, lg, o) => Object.assign({ wk, ma, lg, opp: 'X', fmt: 'x01' }, o || {});
let s = k(0, { week: 60, mlog: [m(10, 90, [3, 0]), m(55, 40, [2, 1]), m(58, 50, [1, 2]), m(59, 99, [2, 0], { opp: 'A & B' }), m(59, 99, [2, 0], { fmt: 'cricket' }), m(59, null, [2, 0])] });
ok(I.seasonAvg(s) === 45, 'season average: this season, x01 singles only, legs-weighted (40 over 3 legs, 50 over 3 = 45)', I.seasonAvg(s));
ok(I.seasonAvg(k(0, { week: 60, mlog: [m(10, 90, [3, 0])] })) === null && I.card(k(0), { avg: 52 }).you.avg === null, 'no match this season: null (the strap shows a dash)');
ok(I.card(k(0), { avg: 52 }).you.rank === null && I.card(k(0), { avg: 52 }).you.label === null && I.card(k(0), { avg: 52 }).opp.label === 'League #4', 'day one: no rank for you (not \'League #1\'), the opponent still placed by rating', I.card(k(0), { avg: 52 }));
const tie = I.table(C, k(0, { history: hist(0, 1, 'pub_night'), pts: { pub: 0 } }), 0); ok(tie && tie[tie.length - 1].you === true || tie.filter(r => r.pts === 0).slice(-1)[0].you, 'a tie goes to the field', tie);
ok(I.card(k(0), {}).opp.avg === null && I.card(k(0), {}).opp.label === null && I.card(null, {}) === null && I.card({ level: 9 }, {}) === null, 'missing numbers stay null; a bad save gives null, not a throw');
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: the intro strap numbers: Director\'s rank lines for all seven levels, ranks follow points and ratings, DPNZ = the Order of Merit, the season average from this season\'s matches (null before the first), deterministic');
process.exit(f.length ? 1 : 0);
