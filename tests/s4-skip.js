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
console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: a skip lands on the chosen big night with no money moved (bank, history, points), never past the Worlds (a skip to the Worlds lands on it), not while the tour budget is below the Worlds trip, not while live, only at your level');
console.log(JSON.stringify(out));
process.exit(f.length ? 1 : 0);
