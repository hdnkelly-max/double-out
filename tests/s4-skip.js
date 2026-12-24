// S4 Palace season screen "Skip to {next big night}" (tc/circuit.js skipPlan / skipTo), in Node. The guards Experience's screen asked for:
//   1 a skip lands on the chosen event's week and moves no money: bank, history, points and the live event unchanged; the event is then
//     on the calendar
//   2 never past the Worlds: after the Grand Slam, a skip to next season's Premier League is refused; a skip to the Worlds itself lands on
//     the Worlds week with the Worlds on the calendar
//   3 the Worlds stay affordable: no skip while the tour budget is below the Worlds trip
//   4 nothing live; only events at your level; Season 3 rules (S4 off) are untouched
// usage: node tests/s4-skip.js [dir]
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..')); const f = []; const out = {};
const load = src => { const m = { exports: {} }; new Function('module', 'exports', src)(m, m.exports); return m.exports; };
const E = load(fs.readFileSync(path.join(dir, 'tc/circuit.js'), 'utf8')); E.setS4(true);
const palace = (week, bank) => { const c = E.newCareer({}); c.level = 6; c.week = week; c.bank = bank; c.card = true; return c; };
const snap = c => JSON.stringify({ bank: c.bank, history: c.history, pts: c.pts, res: c.res, oom: c.oom, live: c.live, debt: c.debt });
const wkOf = (c, id) => { for (let w = c.week; w <= c.week + 52; w++) if (E.calendar(Object.assign({}, c, { week: w })).some(e => e.id === id)) return w; return null; };
// 1
{ const c = palace(9, 100000), gs = wkOf(c, 'grand_slam'), before = snap(c), p = E.skipPlan(c, 'grand_slam'), r = E.skipTo(c, 'grand_slam');
  out.one = { gs, p, r }; const cal = E.calendar(c).map(e => e.id);
  if (!p.ok || !r.ok || c.week !== gs || p.weeks !== gs - 9) f.push('1 the skip lands on the Grand Slam week ' + JSON.stringify(out.one));
  if (snap(c) !== before) f.push('1 no money moves on a skip ' + snap(c));
  const pl = p.passes.filter(x => x.id === 'pl_night').length; if (pl !== 7 || !p.passes.some(x => x.id === 'wc_pairs')) f.push('1 the plan lists the big nights it passes (7 Premier League nights, weeks 9-21, and the World Cup) ' + JSON.stringify(p.passes));
  if (!cal.includes('grand_slam')) f.push('1 the Grand Slam is on the calendar after the skip ' + cal); }
// 2
{ const c0 = palace(9, 100000), ww = wkOf(c0, 'worlds'); out.worldsWeek = ww;
  const c = palace(ww - 1, 100000), p = E.skipPlan(c, 'pl_night'); out.two = { p };
  if (p.ok || !/Worlds come first/.test(p.why || '')) f.push('2 never past the Worlds ' + JSON.stringify(p));
  const c2 = palace(9, 100000), r = E.skipTo(c2, 'worlds'); if (!r.ok || c2.week !== ww || !E.calendar(c2).some(e => e.id === 'worlds')) f.push('2 a skip to the Worlds lands on its week ' + JSON.stringify({ r, week: c2.week, ww })); }
// 3
{ const wd = E.eventOf('worlds'), c = palace(9, 0); const need = E.costFor(c, wd); c.bank = need - 1; const p = E.skipPlan(c, 'grand_slam'); c.bank = need; const p2 = E.skipPlan(c, 'grand_slam');
  out.three = { need, p, p2 }; if (p.ok || !/Worlds trip/.test(p.why || '') || !p2.ok) f.push('3 the Worlds stay affordable ' + JSON.stringify(out.three)); }
// 4
{ const c = palace(9, 100000); c.live = { id: 'pt_floor', round: 0, rounds: ['L128'] }; const p = E.skipPlan(c, 'grand_slam'); if (p.ok) f.push('4 nothing live ' + JSON.stringify(p));
  const c2 = palace(9, 100000), p2 = E.skipPlan(c2, 'dpnz_akl'); if (p2.ok) f.push('4 only events at your level ' + JSON.stringify(p2));
  const c3 = E.newCareer({}); const p3 = E.skipPlan(c3, 'nope'); if (p3.ok) f.push('4 an unknown event ' + JSON.stringify(p3)); }
// 5 what the plan says you'd miss (ChatGPT r1): 7 Premier League nights, the World Cup, routine tour weeks, the play-offs still possible ->
//   warn; a routine-only skip -> no warn; a qualified player's skip past week 22 -> play-offs 'qualified'
{ const c = palace(9, 100000), p = E.skipPlan(c, 'grand_slam'); out.five = p.missed;
  if (!p.warn || p.missed.premierLeague !== 7 || !p.missed.majors.some(x => x.id === 'wc_pairs') || !(p.missed.routine > 0) || p.missed.playoffs !== 'possible') f.push('5 the plan says what you miss ' + JSON.stringify(p.missed));
  const c2 = palace(37, 100000)   /* S5: after the Matchplay (30); champions' night (36) is not on this calendar */, p2 = E.skipPlan(c2, 'grand_slam'); out.five2 = p2.missed; if (p2.warn || p2.missed.premierLeague || p2.missed.majors.length || p2.missed.playoffs) f.push('5 a routine-only skip has nothing to warn about ' + JSON.stringify(p2));
  const c3 = palace(21, 100000); c3.pl = { season: 0, top4: true, L: { playoff: { semis: [[0, 3], [1, 2]] } } }; const p3 = E.skipPlan(c3, 'grand_slam'); if (p3.missed.playoffs !== 'qualified' || !p3.warn) f.push('5 a qualified player is told the skip forfeits the play-offs ' + JSON.stringify(p3.missed));
  const c4 = palace(21, 100000); c4.pl = { season: 0, top4: false, L: { playoff: { semis: [[1, 2], [3, 4]] } } }; const p4 = E.skipPlan(c4, 'grand_slam'); if (p4.missed.playoffs) f.push('5 not top four: no play-offs to warn about ' + JSON.stringify(p4.missed)); }
// 6 the plan is pure; skipTo checks every guard again at the tap (a stale plan authorises nothing); an open TAB bet blocks a skip
{ const c = palace(9, 100000), b = JSON.stringify(c); E.skipPlan(c, 'grand_slam'); E.skipPlan(c, 'worlds'); E.skipPlan(c, 'nope'); if (JSON.stringify(c) !== b) f.push('6 skipPlan changes nothing');
  const p = E.skipPlan(c, 'grand_slam'); c.bank = 10; const r = E.skipTo(c, 'grand_slam'); if (!p.ok || r.ok || c.week !== 9) f.push('6 a stale plan authorises nothing ' + JSON.stringify(r));
  const c2 = palace(9, 100000); c2.bets = [{ id: 'x' }]; const r2 = E.skipTo(c2, 'grand_slam'); if (r2.ok || c2.week !== 9) f.push('6 an open bet blocks a skip ' + JSON.stringify(r2)); }
// 7 later seasons: the Worlds boundary holds in years 2 and 3 (weeks 104, 156)
for (const [from, ww] of [[61, 104], [113, 156]]) { const c = palace(from, 100000), r = E.skipTo(c, 'worlds'); const c2 = palace(ww - 1, 100000), p2 = E.skipPlan(c2, 'pl_night');
  if (!r.ok || c.week !== ww || p2.ok || !/week 52/.test(p2.why || '')) f.push('7 the Worlds boundary in a later season ' + JSON.stringify({ from, ww, r, week: c.week, p2 })); }
// 8 Season 3 (S4 off): no skip
{ E.setS4(false); const c = palace(9, 100000), p = E.skipPlan(c, 'grand_slam'); E.setS4(true); if (p.ok) f.push('8 S4 off: no skip ' + JSON.stringify(p)); }
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: a skip lands on the chosen big night with no money moved (bank, history, points) and lists the big nights it passes, never past the Worlds (a skip to the Worlds lands on it), not while the tour budget is below the Worlds trip, not while live, only at your level; the plan lists what you miss (PL nights, majors, routine weeks, play-offs possible / qualified) and warns only then; the plan is pure, the tap re-checks every guard, an open bet blocks it; the Worlds boundary holds in later seasons; Season 3 has no skip');
console.log(JSON.stringify(out));
process.exit(f.length ? 1 : 0);
