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
// ---------- Cricket ----------
const cr = o => F.cricket(Object.assign({ legs: 1, sides: [{ name: 'You' }, { name: 'Deano' }] }, o));
t('7 cricket: marks, closing, points only while the other side is open, MPR', () => {
  const m = cr(); let r = F.crVisit(m, [D(20, 3), D(20, 3), D(19, 1)]); assert.strictEqual(r.marks, 7); assert.strictEqual(r.scored, 60); assert.strictEqual(m.points[0], 60);
  assert.deepStrictEqual(r.hits.map(h => [h.n, h.closed]), [[20, true], [20, false], [19, false]]);
  r = F.crVisit(m, [D(20, 3), D(20, 1), D(5, 3)]); assert.strictEqual(r.scored, 0, "Deano's 4th mark on 20 scores nothing: You have closed 20");
  assert.strictEqual(m.points[1], 0); assert.strictEqual(r.marks, 4); r = F.crVisit(m, [D(20, 3)]); assert.strictEqual(r.scored, 0, 'both closed: no points');
  assert.strictEqual(F.crMpr(m, 0), 7.5, '10 marks in 4 darts'); F.crVisit(m, [D(25, 2), D(25, 1)]); assert.strictEqual(m.marks[1][25], 3, 'bull 2 + outer 1 = 3 marks');
});
t('8 cricket: win = all closed with points >= theirs; not before; rest of the visit not thrown; legs alternate', () => {
  const m = cr({ legs: 2 }); const CL = [[D(20, 3), D(19, 3), D(18, 3)], [D(17, 3), D(16, 3), D(15, 3)], [D(25, 2), D(25, 1), D(20, 1)]];
  F.crVisit(m, [D(19, 3), D(19, 3), D(19, 3)]); assert.strictEqual(m.points[0], 114, '19 closed + 6 extra marks = 114 (each extra mark once)');
  F.crVisit(m, CL[0]); F.crVisit(m, [D(1, 1)]); F.crVisit(m, CL[1]); F.crVisit(m, [D(1, 1)]);
  let r = F.crVisit(m, CL[2]); assert.strictEqual(r.legWon, undefined, 'Deano closed all but has 20 < 114: no win'); assert.strictEqual(m.points[1], 20, 'his 4th mark on 20 scores: You are open on 20');
  F.crVisit(m, [D(1, 1)]); r = F.crVisit(m, [D(20, 1), D(20, 1), D(20, 1)]); assert.strictEqual(r.legWon, undefined, 'still behind on points');
  // You close everything but stay ahead -> You win the leg on the closing dart
  const m2 = cr({ legs: 2 }); F.crVisit(m2, CL[0]); F.crVisit(m2, [D(1, 1)]); F.crVisit(m2, CL[1]); F.crVisit(m2, [D(1, 1)]);
  r = F.crVisit(m2, [D(25, 2), D(25, 1), D(20, 3)]); assert.strictEqual(r.legWon, 0); assert.deepStrictEqual(r.darts, ['Bull', '25'], 'the dart after the win is not thrown');
  assert.strictEqual(F.crTurn(m2).side, 1, 'leg 2: Deano starts'); assert.strictEqual(m2.points[0], 0); assert.strictEqual(m2.marks[0][20], 0, 'marks reset for the new leg');
  const b = F.crBoard(m2); assert.deepStrictEqual(b.sides[0].legs, 1); assert.deepStrictEqual(b.numbers, [20, 19, 18, 17, 16, 15, 25]);
});
t('9 cricket pairs: partners alternate inside each side', () => {
  const m = cr({ sides: [{ name: 'Kauri Arms', players: ['You', 'Shazza'] }, { name: 'RSA', players: ['Kev', 'Mo'] }] }); const o = [];
  for (let i = 0; i < 5; i++) { o.push(F.crTurn(m).name); F.crVisit(m, [D(1, 1)]); } assert.deepStrictEqual(o, ['You', 'Kev', 'Shazza', 'Mo', 'You']);
});
// ---------- Killer ----------
t('10 killer: own double makes you a killer; a killer takes lives with doubles; out at 0; last one wins', () => {
  const m = F.killer({ players: ['You', 'Kev', 'Mo'], numbers: [20, 5, 1], lives: 2 });
  let r = F.kVisit(m, [D(5, 2), D(20, 1), D(20, 2)]); assert.deepStrictEqual(r.events, [{ type: 'killer', player: 0 }], "Kev's double before You are a killer does nothing; S20 nothing; D20 = killer");
  assert.strictEqual(m.players[1].lives, 2); assert.strictEqual(F.kTurn(m).name, 'Kev');
  F.kVisit(m, [D(3, 3)]); F.kVisit(m, [D(1, 3)]);                          // Kev, Mo: nothing
  r = F.kVisit(m, [D(5, 2), D(5, 2), D(1, 2)]); assert.strictEqual(m.players[1].out, true); assert.strictEqual(m.players[2].lives, 1);
  assert.deepStrictEqual(r.events.map(e => e.type), ['life', 'life', 'out', 'life']);
  assert.strictEqual(F.kTurn(m).name, 'Mo', 'Kev is out: Mo is next');
  F.kVisit(m, [D(6, 2)]); r = F.kVisit(m, [D(1, 2), D(20, 2)]); assert.strictEqual(r.winner, 0); assert.deepStrictEqual(r.darts, ['D1'], 'the game ends on the dart'); assert(m.over);
  assert.deepStrictEqual(m.outOrder, [1, 2]); assert.deepStrictEqual(F.kVisit(m, [D(1, 2)]), { error: 'over' });
});
t('11 killer options: self-hit as a killer costs a life (pub rule) or nothing; trebles take 2 only when on; numbers drawn are all different', () => {
  const m = F.killer({ players: ['You', 'Kev'], numbers: [20, 5], lives: 3 }); F.kVisit(m, [D(20, 2), D(20, 2)]); assert.strictEqual(m.players[0].lives, 2, 'own double as a killer: -1');
  const n = F.killer({ players: ['You', 'Kev'], numbers: [20, 5], lives: 3, selfHit: false }); F.kVisit(n, [D(20, 2), D(20, 2)]); assert.strictEqual(n.players[0].lives, 3);
  const q = F.killer({ players: ['You', 'Kev'], numbers: [20, 5], lives: 3 }); F.kVisit(q, [D(20, 2), D(5, 3)]); assert.strictEqual(q.players[1].lives, 3, 'trebles off: nothing');
  const w = F.killer({ players: ['You', 'Kev'], numbers: [20, 5], lives: 3, trebles: true }); F.kVisit(w, [D(20, 2), D(5, 3)]); assert.strictEqual(w.players[1].lives, 1, 'trebles on: -2');
  let seed = 7; const rng = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const d = F.killer({ players: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], rng }); assert.strictEqual(new Set(d.players.map(p => p.number)).size, 8);
  assert.throws(() => F.killer({ players: ['A'] })); assert.throws(() => F.killer({ players: ['A', 'B'], numbers: [3, 3] }));
  const b = F.kBoard(m); assert.strictEqual(b.players[0].killer, true); assert.strictEqual(b.on.name, 'Kev');
});
console.log('PASS: s4-formats x01 + cricket + killer (' + n + ' checks)'); process.exit(0);
