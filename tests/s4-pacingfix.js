// First-session pacing fixes (Career, 9 Dec; Producer approved doc 142 fixes 1 to 3). Node only. usage: node tests/s4-pacingfix.js [dir]
//  1. Pub first-round exit floor: entry + $5, first 5 events of the season, a played and lost first match only, Pub knockouts in Season 4 only, nothing else changes
//  2. Level 1 costs 120 XP (career3.js lvNeed), every other level unchanged
//  3. Levels 6, 11, 16... give a shirt colour (cosmetic only) instead of a cash part that Season 4 pays as $0; the legacy cash path is untouched when noCash is off
//  and the before/after sequences (rough, typical, strong) from tools/pacing-audit.js, run through the real code
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = [];
const ok = (c, m, d) => { if (!c) f.push(m + (d === undefined ? '' : ' ' + JSON.stringify(d))); };
const C = require(path.join(dir, 'tc/circuit.js')), LV = require(path.join(dir, 'tc/levelrewards.js')), AUD = require(path.join(dir, 'tools/pacing-audit.js')); C.setS4(true);
const mk = () => { const c = C.newCareer({}); c.bank = 200; return c; };
const lose1 = (id, c) => { c = c || mk(); C.book(c, id); return { c, r: C.result(c, false) }; };
// ---- fix 1: the floor
{ const a = lose1('pub_night'), b = lose1('kauri_cup'); ok(a.r.fin === 'QF' && a.r.prize === 10 && C.prizeFor(C.eventOf('pub_night'), 'QF') === 5, 'league night first-round exit pays entry + $5 = $10 (was $5)', a.r);
  ok(b.r.fin === 'L16' && b.r.prize === 15 && C.prizeFor(C.eventOf('kauri_cup'), 'L16') === 10, 'Kauri Cup first-round exit pays $15 (was $10)', b.r);
  ok(a.c.bank === 200 - 5 + 10 && b.c.bank === 200 - 10 + 15, 'the bank gets the floored prize', [a.c.bank, b.c.bank]);
  ok(a.c.history[0].prize === 10 && a.c.history[0].cost === 5, 'the history records what was paid'); }
{ const c = mk(); C.book(c, 'pub_night'); C.result(c, true); const r = C.result(c, false); ok(r.fin === 'SF' && r.prize === C.prizeFor(C.eventOf('pub_night'), 'SF'), 'a semi-final exit is not floored (it pays what it paid)', r);
  const w = mk(); C.book(w, 'pub_night'); C.result(w, true); C.result(w, true); const rw = C.result(w, true); ok(rw.fin === 'W' && rw.prize === C.prizeFor(C.eventOf('pub_night'), 'W'), 'a win pays as before', rw); }
{ // only the first 5 events of the season
  const c = mk(); const prizes = []; for (let i = 0; i < 7; i++) { C.book(c, 'pub_night'); prizes.push(C.result(c, false).prize); }
  ok(JSON.stringify(prizes) === JSON.stringify([10, 10, 10, 10, 10, 5, 5]), 'the floor lasts 5 events, then the old $5', prizes);
  ok(C.FLOOR_EVENTS === 5 && C.FLOOR_BONUS === 5, 'constants'); }
{ // played to the end: a result with no played, lost first match behind it is never floored
  const c = mk(); C.book(c, 'pub_night'); const e = C.eventOf('pub_night'); c.live.results = []; ok(C.firstExitFloor(c, e, 'QF', 5) === 5, 'no played match, no floor');
  c.live.results = [{ r: 'QF', won: true }, { r: 'SF', won: false }]; ok(C.firstExitFloor(c, e, 'SF', 10) === 10, 'two matches played: not a first-round exit');
  c.live.results = [{ r: 'QF', won: false }]; ok(C.firstExitFloor(c, e, 'SF', 10) === 10, 'finish is not the first round: no floor');
  c.live.results = [{ r: 'QF', won: false }]; ok(C.firstExitFloor(c, e, 'QF', 5) === 10 && C.firstExitFloor(c, e, 'QF', 40) === 40, 'a bigger prize is never lowered');
  c.live.results = [{ r: 'QF', won: true }]; ok(C.firstExitFloor(c, e, 'QF', 5) === 5, 'a won match is not an exit'); }
{ // Pub knockouts only
  const o = []; ['club_night', 'interclub', 'dpnz_wlg'].forEach(id => { const c = mk(); c.bank = 5000; const e = C.eventOf(id); C.book(c, id); const r = C.result(c, false); o.push([id, r.prize, C.prizeFor(e, r.fin)]); });
  ok(o.every(x => x[1] === x[2]), 'no other level is floored', o);
  const killer = C.eventOf('pub_killer'), cric = C.eventOf('pub_cricket'), c = mk(); c.live = { rounds: ['QF', 'SF', 'F'], results: [{ r: 'QF', won: false }] };
  ok(C.firstExitFloor(c, killer, 'QF', 0) === 0 && C.firstExitFloor(c, cric, 'QF', 0) === 0, 'Killer and Cricket nights (no ranking) are not floored');
  C.setS4(false); const c2 = mk(); C.book(c2, 'pub_night'); ok(C.result(c2, false).prize === 5, 'Season 3 rules are untouched (no floor with Season 4 off)'); C.setS4(true); }
{ const c = mk(); c.history = Array.from({ length: 4 }, () => ({})); C.book(c, 'pub_night'); ok(C.result(c, false).prize === 10, 'the 5th event of the season still gets it'); const d = mk(); d.history = Array.from({ length: 5 }, () => ({})); C.book(d, 'pub_night'); ok(C.result(d, false).prize === 5, 'the 6th does not'); }
{ // a duplicate result (double tap, retried write) after the event is over pays nothing more
  const c = mk(); C.book(c, 'pub_night'); const r1 = C.result(c, false), bank = c.bank, n = c.history.length; const r2 = C.result(c, false);
  ok(r1.done && r2 === null && c.bank === bank && c.history.length === n, 'a second result after the event ended pays nothing and adds no history', { r2, bank, now: c.bank }); }
// ---- fix 2: Level 1 costs 120
const c3 = fs.readFileSync(path.join(dir, 'career3.js'), 'utf8'); const need = AUD.lvNeedNew;
ok(need(1) === 120 && [2, 3, 4, 5, 6, 10, 50, 99].every(L => need(L) === Math.round(150 + 25 * L + .6 * L * L)), 'Level 1 costs 120; every other level is unchanged', [1, 2, 3, 4, 5].map(need));
ok(/LR\.at\(v\.lv,tierOf\(\),\{noCash:!!noCash\}\)/.test(c3), 'career3.js gainLevels passes noCash to the level table');
// ---- fix 3: the cosmetic on 6, 11, 16...
const quiet = []; for (let L = 6; L <= 96; L += 5) quiet.push(L);
ok(quiet.every(L => { const r = LV.at(L, 0, { noCash: true }); return r.parts.length === 1 && r.parts[0].k === 'shirt' && r.k === 'shirt' && /^#[0-9a-f]{6}$/i.test(r.parts[0].v) && !r.milestone && !r.parts.some(p => p.k === 'cash'); }), 'levels 6, 11 ... 96 give one shirt colour and no cash when Season 4 pays none');
ok(quiet.every(L => { const r = LV.at(L, 0); return r.parts.length === 1 && r.parts[0].k === 'cash'; }), 'with cash on (the old path) those levels still pay cash, unchanged');
ok(LV.at(1, 0, { noCash: true }).parts[0].k === 'cash', 'level 1 itself is never a reward moment');
const kinds = new Set(); for (let L = 1; L <= 100; L++) LV.at(L, 0, { noCash: true }).parts.forEach(p => kinds.add(p.k));
ok([...kinds].every(k => ['cash', 'pick', 'flight', 'voucher', 'shirt', 'title', 'cel', 'cos'].includes(k)), 'only the existing reward kinds exist, none of them changes throwing', [...kinds]);
ok(quiet.every(L => { const m = LV.moment(L, 0, null, {}); return !m.quiet && m.tier === 'medium' && m.lines.length === 1 && m.lines[0].k === 'shirt' && !m.picks.count && m.durationMs === 2400; }), 'moment(): each of those levels is a Medium moment with one shirt line, not quiet');
ok(quiet.every(L => LV.moment(L, 0, null, { noCash: false }).lines.some(p => p.k === 'cash')), 'moment with cash on is the old one (a cash line)');
ok(LV.batch(4, 7, 0, null, {}).moments.map(m => m.lv).join() === '5,6,7', 'a batch from level 4 to 7 now includes level 6');
{ const shirts = quiet.map(L => LV.at(L, 0, { noCash: true }).parts[0].v), ms = []; for (let L = 5; L <= 50; L += 5) ms.push(LV.at(L, 0).parts.find(p => p.k === 'shirt').v);
  ok(new Set(shirts.slice(0, 8)).size === 8, 'the first eight quiet-level shirts are all different'); ok(!shirts.slice(0, 8).some(v => ms.includes(v)), 'and none repeats a milestone shirt up to level 50', { shirts: shirts.slice(0, 8), ms }); }
{ const t = LV.teaser(5, 0, { noCash: true }); ok(t.next.lv === 6 && t.next.k === 'shirt' && /shirt/.test(t.line), 'the teaser before level 6 names the shirt', t.line); }
ok(!LV.chase || (() => { const x = LV.chase(5); return x && x.lv === 7; })(), 'chase still points at the next pick, voucher or celebration (a shirt is not a chase target)');
// ---- the sequences, before and after, through the real code
const R = AUD.runs;
ok(R.rough.before.worstDeadRun === 3 && R.typical.before.worstDeadRun === 1 && R.strong.before.worstDeadRun === 1, 'before: dead runs 3, 1, 1 (doc 142)', [R.rough.before.worstDeadRun, R.typical.before.worstDeadRun, R.strong.before.worstDeadRun]);
ok(R.typical.after.worstDeadRun === 0 && R.strong.after.worstDeadRun === 0, 'after: typical and strong have no dead match', [R.typical.after.worstDeadRun, R.strong.after.worstDeadRun]);
ok(R.rough.after.rows.slice(0, 5).every(r => r.reward), 'after: a player who loses every night has a reward in each of the first 5 matches');
ok(R.rough.after.firstReward === 1 && R.rough.before.firstReward === 3, 'the rough player now gets something at match 1 (was 3)', [R.rough.before.firstReward, R.rough.after.firstReward]);
ok(R.rough.after.levels.slice(0, 3).join() === '1,2,2' && R.rough.before.levels.slice(0, 3).join() === '1,1,2', 'the rough player levels at match 2 (was 3)');
ok(R.rough.after.banks.slice(0, 5).join() === '65,70,75,80,85' && R.rough.before.banks.every(b => b === 60), 'rough bank: +$5 a night for 5 nights, flat $60 before');
ok(R.rough.after.banks[7] === 85, 'then it stops (the 6th event onward pays the old $5)', R.rough.after.banks);
ok(['typical', 'strong'].every(n => R[n].after.levels.join() === R[n].before.levels.join()), 'winners level on the same matches as before');
ok(['typical', 'strong'].every(n => R[n].after.banks.every((b, i) => b >= R[n].before.banks[i] && b - R[n].before.banks[i] <= 5)), 'winners never get more than $5 extra by match 8');
ok(R.strong.after.rows[4].ups.join().includes('L6: ') && R.strong.before.rows[4].ups.join() === 'L6: ', 'level 6 shows a shirt after, nothing before', [R.strong.before.rows[4].ups, R.strong.after.rows[4].ups]);
if (f.length) { console.error('s4-pacingfix FAIL\n- ' + f.join('\n- ')); process.exit(1); } console.log('s4-pacingfix OK');
