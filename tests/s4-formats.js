// S4 EVERY FORMAT, match-rules engine (tc/formats.js), part 1: x01 with legs and sets, singles and pairs. Node only.
//   1 a singles legs match: a nine-darter wins leg 1, legs alternate who throws first, first to N legs wins, the match stops taking visits
//   2 bust rules: under 0, leaving 1, or 0 on a non-double = bust (score back to the start of the visit, the turn passes); the bull (50) finishes;
//     darts after a checkout or a bust are not counted
//   3 pairs: A1, B1, A2, B2, A1 ...; the next leg starts with the other side and whichever partner is due; averages per side and per player
//   4 sets: first to S sets of first to L legs; each set's first leg alternates between sides and legs alternate inside a set (PDC)
//   5 double-in (option): nothing scores until a double; the double itself scores
//   6 bad input is refused without changing the match; the scoreboard model has what Experience draws
// usage: node tests/s4-formats.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const F = require(path.join(dir, 'tc/formats.js')); const assert = require('assert');
let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };
const D = (s, m) => ({ s, m }), T20 = D(20, 3), MISS = D(0, 0);
const NINE = [[T20, T20, T20], [T20, T20, T20], [T20, D(19, 3), D(12, 2)]];
// play one leg that side w wins with a nine-darter while the other side misses everything
const leg = (m, w) => { let k = 0, r; for (let g = 0; g < 10; g++) { const on = F.x01Turn(m); r = F.x01Visit(m, on.side === w ? NINE[k++] : [MISS, MISS, MISS]); if (r.legWon != null) return r; } throw new Error('leg did not end'); };
const singles = o => F.x01(Object.assign({ start: 501, legs: 2, sides: [{ name: 'You' }, { name: 'Deano' }] }, o));

t('1 singles: a nine-darter wins the leg, legs alternate, first to 2 wins', () => {
  const m = singles(); assert.deepStrictEqual(F.x01Turn(m), { side: 0, player: 0, name: 'You', remaining: 501 });
  const r1 = leg(m, 0); assert.strictEqual(r1.legWon, 0); assert.strictEqual(r1.checkout, 141); assert.deepStrictEqual(r1.darts, ['T20', 'T19', 'D12']);
  assert.deepStrictEqual(m.legs, [1, 0]); assert.strictEqual(F.x01Turn(m).side, 1, 'leg 2: Deano throws first'); assert.deepStrictEqual(m.score, [501, 501]);
  leg(m, 1); assert.strictEqual(F.x01Turn(m).side, 0, 'leg 3: back to You');
  const r3 = leg(m, 0); assert.strictEqual(r3.matchWon, 0); assert(m.over); assert.strictEqual(m.winner, 0); assert.strictEqual(F.x01Turn(m), null);
  assert.deepStrictEqual(F.x01Visit(m, [T20]), { error: 'over' }); assert.strictEqual(m.legLog.length, 3); assert.strictEqual(m.legLog[0].darts, 9);
});
t('2 bust rules, the bull finish, darts after a checkout or a bust', () => {
  const m = singles(); m.score = [32, 50];
  let r = F.x01Visit(m, [D(20, 1), D(13, 1), D(1, 1)]); assert(r.bust); assert.strictEqual(m.score[0], 32); assert.deepStrictEqual(r.darts, ['S20', 'S13'], 'the 3rd dart after a bust is not thrown'); assert.strictEqual(F.x01Turn(m).side, 1);
  r = F.x01Visit(m, [D(25, 2), T20]); assert.strictEqual(r.legWon, 1); assert.strictEqual(r.checkout, 50); assert.deepStrictEqual(r.darts, ['Bull'], 'the bull finishes; nothing after the checkout counts');
  m.score = [20, 501]; m.turn = { side: 0, player: 0 }; r = F.x01Visit(m, [D(20, 1)]); assert(r.bust, '0 on a single = bust'); assert.strictEqual(m.score[0], 20);
  m.score = [21, 501]; m.turn = { side: 0, player: 0 }; r = F.x01Visit(m, [D(20, 1)]); assert(r.bust, 'leaving 1 = bust');
  m.score = [40, 501]; m.turn = { side: 0, player: 0 }; r = F.x01Visit(m, [D(10, 1), D(15, 2)]); assert.strictEqual(r.checkout, 40); assert.strictEqual(r.legWon, 0);
  m.score = [100, 501]; m.turn = { side: 0, player: 0 }; r = F.x01Visit(m, [D(25, 1), D(25, 1)]); assert(!r.bust); assert.strictEqual(m.score[0], 50, 'two outer bulls = 50');
});
t('3 pairs: partners alternate inside each side, the order carries across legs, per-player averages', () => {
  const m = F.x01({ start: 501, legs: 2, sides: [{ name: 'Kauri Arms', players: ['You', 'Shazza'] }, { name: 'The RSA', players: ['Kev', 'Mo'] }] });
  const order = []; for (let i = 0; i < 5; i++) { const on = F.x01Turn(m); order.push(on.name); F.x01Visit(m, on.name === 'You' ? [T20, T20, T20] : [D(20, 1), D(20, 1), D(20, 1)]); }
  assert.deepStrictEqual(order, ['You', 'Kev', 'Shazza', 'Mo', 'You']);
  assert.strictEqual(F.x01Avg(m, 0, 0), 180); assert.strictEqual(F.x01Avg(m, 0, 1), 60); assert.strictEqual(F.x01Avg(m, 0), 140);
  // finish leg 1 for side 0 from here: remaining 501 - 180*2 - 60 = 81 -> Shazza is due (You threw last): T19 D12
  assert.strictEqual(m.score[0], 81); const on = F.x01Turn(m); assert.strictEqual(on.name, 'Kev'); F.x01Visit(m, [MISS, MISS, MISS]);
  const sh = F.x01Turn(m); assert.strictEqual(sh.name, 'Shazza'); const r = F.x01Visit(m, [D(19, 3), D(12, 2)]); assert.strictEqual(r.legWon, 0);
  const n2 = F.x01Turn(m); assert.deepStrictEqual([n2.side, n2.name], [1, 'Mo'], 'leg 2: The RSA starts, with the partner who is due');
  const b = F.x01Board(m); assert.deepStrictEqual(b.sides.map(x => [x.name, x.legs, x.remaining, x.next]), [['Kauri Arms', 1, 501, 'You'], ['The RSA', 0, 501, 'Mo']]);
});
t('4 sets: first to 2 sets of first to 2 legs; set starters alternate, legs alternate inside a set', () => {
  const m = singles({ legs: 2, sets: 2 }); const starts = [];
  const rec = () => { const on = F.x01Turn(m); starts.push(m.setNo + '.' + m.legInSet + ':' + on.side); };
  rec(); leg(m, 0); rec(); leg(m, 0);                 // set 1 to You 2-0 (starters 0, 1)
  assert.deepStrictEqual(m.sets, [1, 0]); assert.deepStrictEqual(m.legs, [0, 0]); assert.strictEqual(m.setNo, 2);
  rec(); leg(m, 1); rec(); leg(m, 0); rec(); const r = leg(m, 0); // set 2: Deano starts it; You win it 2-1 -> match
  assert.deepStrictEqual(starts, ['1.1:0', '1.2:1', '2.1:1', '2.2:0', '2.3:1']);
  assert.strictEqual(r.setWon, 0); assert.strictEqual(r.matchWon, 0); assert.deepStrictEqual(m.sets, [2, 0]);
  const m2 = singles({ legs: 3, sets: 3, first: 1 }); assert.strictEqual(F.x01Turn(m2).side, 1, 'first = side 1');
  for (let s = 0; s < 3; s++) for (let l = 0; l < 3; l++) leg(m2, 1); assert(m2.over); assert.strictEqual(m2.winner, 1); assert.strictEqual(m2.legLog.length, 9);
});
t('5 double-in: nothing scores until a double, and the double scores', () => {
  const m = singles({ doubleIn: true }); let r = F.x01Visit(m, [T20, T20, D(10, 2)]); assert.strictEqual(r.scored, 20); assert.strictEqual(m.score[0], 481);
  F.x01Visit(m, [MISS, MISS, MISS]); r = F.x01Visit(m, [T20]); assert.strictEqual(r.scored, 60, 'opened stays open');
});
t('6 bad input is refused and changes nothing; the scoreboard model', () => {
  const m = singles(), before = JSON.stringify(m);
  for (const bad of [[], [T20, T20, T20, T20], [D(21, 1)], [D(25, 3)], [D(20, 4)], [{ s: '20', m: 1 }], null]) assert.deepStrictEqual(F.x01Visit(m, bad), { error: 'darts' });
  assert.strictEqual(JSON.stringify(m), before);
  assert.throws(() => F.x01({ sides: [{ name: 'A' }] })); F.x01Visit(m, [T20, T20, T20]);
  const b = F.x01Board(m); assert.strictEqual(b.on.name, 'Deano'); assert.strictEqual(b.sides[0].remaining, 321); assert.strictEqual(b.sides[0].avg, 180); assert.deepStrictEqual(b.last.darts, ['T20', 'T20', 'T20']);
  assert.deepStrictEqual([F.label(D(25, 1)), F.label(D(25, 2)), F.label(MISS), F.label(D(7, 2))], ['25', 'Bull', 'Miss', 'D7']);
});
console.log('PASS: s4-formats x01 (' + n + ' checks): singles legs, bust rules + bull finish, pairs order and averages, sets starters, double-in, input guard + scoreboard model');
