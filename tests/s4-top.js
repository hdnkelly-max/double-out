// S4 (Producer 29 Nov 15:25): the top level becomes a season, Q-School moves to mid-year as a real route, and no dead ends. Node only.
//   1 S4 on: from the week a player reaches the Palace to the Worlds, every week has a Palace event (Premier League nights weeks 6-21,
//     World Cup pairs week 23, Pro Tour floor and European Tour events through the year, Grand Slam groups week 45, Worlds week 52)
//   2 only the Worlds moves you: losing any other Palace event keeps you at the Palace; losing the Worlds still sends you back to the DPNZ Tour
//   3 Q-School is in week 26 (78, 130...) at the DPNZ Tour and the Trans-Tasman, not week 52; a Trans-Tasman quarter-final earns the paid place;
//     the last 16 of 128 win a Tour Card
//   4 Pro Tour floor events play in the tier 5 band (nextOpp tier 5); every other Palace event at the player's level (6)
//   5 S4 off: none of it (the Season 3 calendar, Q-School week 52, card for a semi-final, TT quarter-final earns nothing)
//   7 Grand Slam groups (a group loss doesn't knock you out; two do), World Cup pairs and Premier League nights finish, pay, log and move the week
//   6 everyone (S4 on and off): a free earned Q-School place no longer hides the recovery entry when you're broke (Q&D pacesim: 1/300 dead ends)
// usage: node tests/s4-top.js [dir]
const path = require('path'); const fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const load = () => { const m = { exports: {} }; new Function('module', 'exports', fs.readFileSync(path.join(dir, 'tc/circuit.js'), 'utf8'))(m, m.exports); return m.exports; };
const assert = require('assert'); let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };
const E = load(); E.setS4(true);
const ids = c => E.calendar(c).map(e => e.id);
const play = (c, id, wins) => { const b = E.book(c, id); assert(b.ok, 'book ' + id + ' ' + JSON.stringify(b)); let r; for (let i = 0; i < 12; i++) { r = E.result(c, i < wins); if (r && r.done) break; } return r; };
t('1 the Palace season: an event every week from arrival to the Worlds', () => {
  for (const y of [0, 52]) { const empty = []; for (let w = y + 1; w <= y + 52; w++) { const c = E.newCareer({ level: 6, week: w, bank: 1e6 }); if (!E.calendar(c).length) empty.push(w); } assert.deepStrictEqual(empty, [], 'weeks with nothing at the Palace ' + empty); }
  const at = w => ids(E.newCareer({ level: 6, week: w, bank: 1e6 }));
  assert(at(6).includes('pl_night') && at(20).includes('pl_night') && !at(30).includes('pl_night'), 'Premier League nights in weeks 6-21 only');
  assert(at(23).includes('wc_pairs') && !at(24).includes('wc_pairs')); assert(at(45).includes('grand_slam')); assert(at(52).includes('worlds') && at(104).includes('worlds'));
  assert.deepStrictEqual(E.eventOf('wc_pairs').format, { kind: 'x01', legs: 4, pairs: true }); assert.strictEqual(E.eventOf('grand_slam').kind, 'groupko');
});
t('2 only the Worlds moves you', () => {
  for (const [id, w] of [['pt_floor', 18], ['wc_pairs', 23], ['grand_slam', 45], ['pl_night', 8]]) { const c = E.newCareer({ level: 6, week: w, bank: 1e6, grants: { 6: 1 } }); const r = play(c, id, 0); assert.strictEqual(c.level, 6, id); assert(!r.up, id + ' ' + JSON.stringify(r.up)); }
  const c = E.newCareer({ level: 6, week: 52, bank: 1e6, grants: { 6: 1 }, pts: { dpnz: 500 } }); play(c, 'worlds', 0); assert.strictEqual(c.level, 3, 'a lost Worlds: back to the DPNZ Tour');
  const c2 = E.newCareer({ level: 6, week: 30, bank: 1e6, grants: { 6: 1 } }); const b0 = c2.bank; const r = play(c2, 'pt_floor', 7); assert.strictEqual(r.fin, 'W'); assert(c2.bank > b0, 'a floor title pays');
});
t('3 Q-School mid-year, earned at the Trans-Tasman, the last 16 win a card', () => {
  const dp = w => E.newCareer({ level: 3, week: w, bank: 1e5, pts: { dpnz: 100 }, grants: { 1: 1, 2: 1, 3: 1 } });
  assert(ids(dp(26)).includes('qschool') && ids(dp(78)).includes('qschool') && !ids(dp(52)).includes('qschool'));
  assert.deepStrictEqual(E.qsNext(dp(10)), { week: 26, inWeeks: 16, cost: 3700, paid: false }); assert.strictEqual(E.qsNext(dp(30)).week, 78);
  const tt = E.newCareer({ level: 4, week: 30, bank: 1e5, pts: {}, grants: { 1: 1, 2: 1, 3: 1, 4: 1 } }); const r = play(tt, 'tt_bne', 1); assert.strictEqual(r.fin, 'QF'); assert(tt.qsOffer, 'TT quarter-final: paid Q-School place'); assert.strictEqual(tt.level, 3);
  const q = dp(26); const r2 = play(q, 'qschool', 3); assert.strictEqual(r2.fin, 'L16'); assert(q.card); assert.strictEqual(q.level, 5);
  const q2 = dp(26); play(q2, 'qschool', 2); assert(!q2.card); assert.strictEqual(q2.level, 3);
});
t('4 Pro Tour floor events play in the tier 5 band', () => {
  const c = E.newCareer({ level: 6, week: 18, bank: 1e6 }); E.book(c, 'pt_floor'); assert.strictEqual(E.nextOpp(c).tier, 5);
  const d = E.newCareer({ level: 6, week: 52, bank: 1e6 }); E.book(d, 'worlds'); assert.strictEqual(E.nextOpp(d).tier, 6);
  const q = E.newCareer({ level: 3, week: 26, bank: 1e5 }); E.book(q, 'qschool'); assert.strictEqual(E.nextOpp(q).tier, 3, 'Q-School at your own level');
});
t('5 S4 off: the Season 3 rules', () => {
  const F = load(); F.setS4(false); const at = (l, w) => F.calendar(F.newCareer({ level: l, week: w, bank: 1e6, pts: { dpnz: 100 } })).map(e => e.id);
  assert.deepStrictEqual(at(6, 30), []); assert.deepStrictEqual(at(6, 52), ['worlds']); assert(at(3, 52).includes('qschool') && !at(3, 26).includes('qschool'));
  const tt = F.newCareer({ level: 4, week: 30, bank: 1e5, grants: { 4: 1 } }); F.book(tt, 'tt_bne'); F.result(tt, true); F.result(tt, false); assert(!tt.qsOffer);
  const q = F.newCareer({ level: 3, week: 52, bank: 1e5 }); F.book(q, 'qschool'); for (let i = 0; i < 9; i++) { const r = F.result(q, i < 3); if (r && r.done) break; } assert(!q.card, 'S3: L16 is no card');
  assert(F.book(F.newCareer({ level: 6, week: 52, bank: 1e6 }), 'worlds').ok, 'S3: the Worlds books as before');
});
t('6 a free Q-School place never hides the recovery entry (S4 on and off)', () => {
  for (const on of [true, false]) { const F = load(); F.setS4(on); const w = on ? 26 : 52; const c = F.newCareer({ level: 3, week: w, bank: 20, qsOffer: true, pts: { dpnz: 100 }, grants: { 3: 1 } });
    assert(F.calendar(c).some(e => e.id === 'qschool' && e.canAfford), 'the place is free'); assert.strictEqual(F.broke(c), true, 'still broke for the Tour');
    const o = F.recoveryOffer(c); assert(o && o.id !== 'qschool', 'recovery offers a Tour stop ' + JSON.stringify(o)); assert(F.recoveryEntry(c, o.id).ok); }
});
t('7 the new formats complete in the career engine: Grand Slam groups, World Cup pairs, Premier League night; prize, history, week', () => {
  const gs = () => E.newCareer({ level: 6, week: 45, bank: 1e6, grants: { 6: 1 } });
  let c = gs(), b0 = c.bank; E.book(c, 'grand_slam'); assert.deepStrictEqual(c.live.rounds, ['G', 'L16', 'QF', 'SF', 'F']);
  let r = E.result(c, false); assert(!r.done && r.group && r.group.p === 1, 'one group loss: still in'); r = E.result(c, true); assert(!r.done, '1-1: still in'); r = E.result(c, true); assert(r.next && c.live.round === 1, '2 wins: through to the last 16');
  r = E.result(c, false); assert(r.done && r.fin === 'L16'); assert.strictEqual(c.week, 46); assert.strictEqual(c.level, 6); assert(c.history.some(h => h.id === 'grand_slam' && h.fin === 'L16'));
  c = gs(); E.book(c, 'grand_slam'); E.result(c, false); r = E.result(c, false); assert(!r.done && r.group.p === 2, 'two group losses: the third game is still played (S4 round robin, tc/s4groups.js)'); r = E.result(c, true); assert(r.done && r.fin === 'G', '1-2: out in the groups'); assert(!ids(c).includes('grand_slam'), 'once a year');
  c = E.newCareer({ level: 6, week: 23, bank: 1e6, grants: { 6: 1 } }); b0 = c.bank; E.book(c, 'wc_pairs'); assert.strictEqual(c.live.rounds.length, 5); r = null; for (let i = 0; i < 5; i++) r = E.result(c, true);
  assert(r.done && r.fin === 'W'); assert(c.bank - b0 > 0, 'World Cup title pays'); assert.strictEqual(c.week, 24); assert.strictEqual(c.level, 6);
  c = E.newCareer({ level: 6, week: 8, bank: 1e6, grants: { 6: 1 } }); E.book(c, 'pl_night'); assert.deepStrictEqual(c.live.rounds, ['QF', 'SF', 'F']); r = E.result(c, false); assert(r.done && r.fin === 'QF' && c.level === 6);
  assert(E.nextEventWeek(c) === c.week, 'the next Palace event is this week');
});
console.log('PASS: s4-top (' + n + ' checks): Palace season every week, only the Worlds moves you, Q-School week 26 + TT QF place + last 16 card, Pro Tour band, S4 off = Season 3, no broke dead end');
