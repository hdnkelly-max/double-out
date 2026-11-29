/* TOPS Season 4 · EVERY FORMAT · match-rules engine (Career). Behind ?s4=1 until launch.
   Producer 29 Nov 14:43 (Hayden's headline pick): real formats inside the career. Pub: team league nights with pairs, Killer, Cricket;
   Club/Opens: sets and group stages; DPNZ: a Premier League-style league night; top end: Grand Slam groups, World Cup pairs, sets at the Worlds.
   This file is the rules only: pure functions over a plain state object (like tc/circuit.js), so it runs in the game, in a prototype page
   and in node tests. It never throws a dart and never draws: the game (or the AI) hands it darts, Experience draws the scoreboard from state.
   Order of work: 1 x01 with legs and sets, singles and pairs; 2 Cricket; 3 Killer (both here now); 4 group stage / league night tables.

   A dart is { s, m }: s = 1..20, 25 (bull) or 0 (a miss, off the board); m = 1 single, 2 double, 3 treble (bull: m 1 = 25, m 2 = 50).
   A side is one player or a pair: { name, players: [name, ...] }. In pairs the two players of a side take that side's visits in turn
   (A1, B1, A2, B2, A1 ...), the way pairs darts is played in a pub league and at the World Cup. */
(function (root) {
  'use strict';
  const BULL = 25;
  const ok = d => d && Number.isInteger(d.s) && Number.isInteger(d.m) && ((d.s >= 1 && d.s <= 20 && d.m >= 1 && d.m <= 3) || (d.s === BULL && (d.m === 1 || d.m === 2)) || (d.s === 0));
  const pts = d => !d || !d.s ? 0 : d.s * d.m;              // bull: 25 x 1 or 25 x 2 = 50
  const isDouble = d => !!d && d.s > 0 && d.m === 2;          // the bull (50) counts as a double for a checkout, as in the real game
  const label = d => !d || !d.s ? 'Miss' : d.s === BULL ? (d.m === 2 ? 'Bull' : '25') : (d.m === 3 ? 'T' : d.m === 2 ? 'D' : 'S') + d.s;
  const clone = o => JSON.parse(JSON.stringify(o));

  /* ---------- x01: legs and sets, singles and pairs ----------
     spec: { start: 501 (or 301 / 701), legs: first to N legs (in a set when sets is on), sets: first to N sets or 0 for a legs match,
             sides: [{ name, players: [..1 or 2 names] }, ...2 sides], first: 0 (side that throws first in leg 1 of set 1), doubleIn: false }
     Who throws first: legs alternate. In a sets match each set's first leg alternates between sides, and legs inside a set alternate from
     that (the PDC rule). In pairs each side's own player order carries on across legs: the next leg starts with whichever partner is due. */
  function x01(spec) {
    const s = Object.assign({ start: 501, legs: 3, sets: 0, first: 0, doubleIn: false }, spec || {});
    if (!Array.isArray(s.sides) || s.sides.length !== 2) throw new Error('x01: two sides');
    s.sides = s.sides.map((x, i) => ({ name: x.name || 'Side ' + (i + 1), players: (x.players && x.players.length ? x.players : [x.name || 'Player ' + (i + 1)]).slice(0, 2) }));
    if (!(s.legs >= 1) || !(s.sets >= 0)) throw new Error('x01: legs >= 1, sets >= 0');
    const m = { kind: 'x01', spec: s, score: [s.start, s.start], legs: [0, 0], sets: [0, 0], setNo: 1, legNo: 1, legInSet: 1,
      opened: [!s.doubleIn, !s.doubleIn], next: [0, 0],   // next: which partner of each side throws that side's next visit
      turn: null, legStarter: s.first, setStarter: s.first, over: false, winner: null, darts: [0, 0], scored: [0, 0], visits: [], legLog: [] };
    m.turn = { side: s.first, player: 0 }; return m;
  }
  // whose throw it is: { side, player (index in the side), name }
  function x01Turn(m) { if (m.over) return null; const sd = m.turn.side, p = m.next[sd]; return { side: sd, player: p, name: m.spec.sides[sd].players[p], remaining: m.score[sd] }; }
  // one visit (up to 3 darts; fewer only when the leg ends or busts before the 3rd). Returns what happened.
  function x01Visit(m, darts) {
    if (m.over) return { error: 'over' };
    if (!Array.isArray(darts) || darts.length < 1 || darts.length > 3 || !darts.every(ok)) return { error: 'darts' };
    const t = x01Turn(m), sd = t.side, before = m.score[sd]; let sc = before, used = 0, bust = false, out = false, opened = m.opened[sd];
    for (const d of darts) {
      used++;
      if (!opened) { if (isDouble(d)) opened = true; else continue; }
      const nv = sc - pts(d);
      if (nv < 0 || nv === 1 || (nv === 0 && !isDouble(d))) { bust = true; break; }
      sc = nv; if (sc === 0) { out = true; break; }
    }
    if (used < darts.length) { /* darts after a bust or a checkout are not thrown */ }
    const v = { side: sd, player: t.player, name: t.name, darts: darts.slice(0, used).map(label), before, after: bust ? before : sc, scored: bust ? 0 : before - sc, bust, checkout: out ? before : 0, legNo: m.legNo, setNo: m.setNo };
    m.visits.push(v); m.darts[sd] += used; m.scored[sd] += v.scored; if (!bust) { m.score[sd] = sc; m.opened[sd] = opened; }
    m.next[sd] = (m.next[sd] + 1) % m.spec.sides[sd].players.length;   // the partner throws this side's next visit
    if (!out) { m.turn = { side: 1 - sd, player: m.next[1 - sd] }; return Object.assign({}, v); }
    return Object.assign(v, legWon(m, sd));
  }
  function legWon(m, sd) {
    const s = m.spec, r = { legWon: sd };
    m.legLog.push({ setNo: m.setNo, legNo: m.legNo, winner: sd, darts: m.visits.filter(v => v.legNo === m.legNo && v.setNo === m.setNo && v.side === sd).reduce((a, v) => a + v.darts.length, 0) });
    m.legs[sd]++;
    if (s.sets) {
      if (m.legs[sd] >= s.legs) { m.sets[sd]++; r.setWon = sd; m.legs = [0, 0];
        if (m.sets[sd] >= s.sets) return finishM(m, sd, r);
        m.setNo++; m.legInSet = 1; m.setStarter = 1 - m.setStarter; m.legStarter = m.setStarter;
      } else { m.legInSet++; m.legStarter = 1 - m.legStarter; }
    } else {
      if (m.legs[sd] >= s.legs) return finishM(m, sd, r);
      m.legStarter = 1 - m.legStarter;
    }
    m.legNo++; m.score = [s.start, s.start]; m.opened = [!s.doubleIn, !s.doubleIn]; m.turn = { side: m.legStarter, player: m.next[m.legStarter] };
    return r;
  }
  function finishM(m, sd, r) { m.over = true; m.winner = sd; m.turn = null; r.matchWon = sd; return r; }
  // the 3-dart average of a side (or of one player in a pair: who = player index), over every visit thrown
  function x01Avg(m, side, who) { const vs = m.visits.filter(v => v.side === side && (who == null || v.player === who)); const d = vs.reduce((a, v) => a + v.darts.length, 0); return d ? +(vs.reduce((a, v) => a + v.scored, 0) / d * 3).toFixed(2) : 0; }
  // a plain scoreboard model for Experience (no layout): sides, who's on, remaining, legs, sets, last visit
  function x01Board(m) { const t = x01Turn(m); return { kind: 'x01', start: m.spec.start, sets: m.spec.sets, legsToWin: m.spec.legs, setNo: m.setNo, legNo: m.legNo,
    sides: m.spec.sides.map((x, i) => ({ name: x.name, players: x.players.slice(), remaining: m.score[i], legs: m.legs[i], sets: m.sets[i], avg: x01Avg(m, i), next: x.players[m.next[i]] })),
    on: t, last: m.visits.length ? clone(m.visits[m.visits.length - 1]) : null, over: m.over, winner: m.winner }; }

  /* ---------- Cricket (pub standard, not cut-throat) ----------
     Numbers 20 to 15 and the bull. A single is 1 mark, a double 2, a treble 3; the outer bull 1, the bull 2. Three marks close a number.
     Marks past three score that number (bull 25) while the other side has not closed it. A side wins the leg the moment it has closed all
     seven and has at least as many points; the rest of that visit isn't thrown. Darts on other numbers do nothing. Legs: first to N, the
     starter alternates; sides can be pairs (partners take turns, as in x01). */
  const CR = [20, 19, 18, 17, 16, 15, BULL];
  function cricket(spec) {
    const s = Object.assign({ legs: 1, first: 0 }, spec || {});
    if (!Array.isArray(s.sides) || s.sides.length !== 2) throw new Error('cricket: two sides');
    s.sides = s.sides.map((x, i) => ({ name: x.name || 'Side ' + (i + 1), players: (x.players && x.players.length ? x.players : [x.name || 'Player ' + (i + 1)]).slice(0, 2) }));
    const m = { kind: 'cricket', spec: s, legs: [0, 0], legNo: 1, next: [0, 0], legStarter: s.first, turn: { side: s.first }, over: false, winner: null, visits: [] };
    crReset(m); return m; }
  function crReset(m) { m.marks = [{}, {}]; CR.forEach(n => { m.marks[0][n] = 0; m.marks[1][n] = 0; }); m.points = [0, 0]; m.marksThrown = [0, 0]; m.dartsThrown = [0, 0]; }
  const crClosed = (m, sd) => CR.every(n => m.marks[sd][n] >= 3);
  function crTurn(m) { if (m.over) return null; const sd = m.turn.side, p = m.next[sd]; return { side: sd, player: p, name: m.spec.sides[sd].players[p] }; }
  function crVisit(m, darts) {
    if (m.over) return { error: 'over' };
    if (!Array.isArray(darts) || darts.length < 1 || darts.length > 3 || !darts.every(ok)) return { error: 'darts' };
    const t = crTurn(m), sd = t.side, op = 1 - sd; let used = 0, won = false, got = 0, scored = 0; const hits = [];
    for (const d of darts) {
      used++; m.dartsThrown[sd]++;
      if (CR.includes(d.s) && d.m > 0) { const n = d.s, have = m.marks[sd][n], add = d.m, keep = Math.max(0, Math.min(3, have + add) - have), extra = add - keep;   /* marks are stored uncapped: past 3, every mark is extra */
        m.marks[sd][n] = have + add; got += add; m.marksThrown[sd] += add;
        if (extra > 0 && m.marks[op][n] < 3) { m.points[sd] += extra * n; scored += extra * n; }
        hits.push({ n, marks: add, closed: have < 3 && have + add >= 3 }); }
      if (crClosed(m, sd) && m.points[sd] >= m.points[op]) { won = true; break; } }
    const v = { side: sd, player: t.player, name: t.name, darts: darts.slice(0, used).map(label), marks: got, scored, hits, legNo: m.legNo };
    m.visits.push(v); m.next[sd] = (m.next[sd] + 1) % m.spec.sides[sd].players.length;
    if (!won) { m.turn = { side: op }; return Object.assign({}, v); }
    v.legWon = sd; m.legs[sd]++;
    if (m.legs[sd] >= m.spec.legs) { m.over = true; m.winner = sd; m.turn = null; v.matchWon = sd; return v; }
    m.legNo++; m.legStarter = 1 - m.legStarter; m.turn = { side: m.legStarter }; crReset(m); return v; }
  // marks per round (MPR, 3 darts) for a side in the current leg
  const crMpr = (m, sd) => m.dartsThrown[sd] ? +(m.marksThrown[sd] / m.dartsThrown[sd] * 3).toFixed(2) : 0;
  function crBoard(m) { const t = crTurn(m); return { kind: 'cricket', legsToWin: m.spec.legs, legNo: m.legNo, numbers: CR.slice(),
    sides: m.spec.sides.map((x, i) => ({ name: x.name, players: x.players.slice(), legs: m.legs[i], points: m.points[i], marks: CR.map(n => Math.min(3, m.marks[i][n])), mpr: crMpr(m, i), next: x.players[m.next[i]] })),
    on: t, last: m.visits.length ? clone(m.visits[m.visits.length - 1]) : null, over: m.over, winner: m.winner }; }

  /* ---------- Killer (pub) ----------
     Every player has a number (given, or drawn so no two share one) and N lives. Hit your own double to become a killer. A killer who hits
     someone's double takes a life off them (a treble takes 2 if trebles: true; off by default). A killer who hits their own double loses
     a life (selfHit: true, the pub rule; off = it does nothing). No lives = out; the last one standing wins. Turns go round the players
     still in. One leg. The darts stop the moment the thrower is out or one player is left. */
  function killer(spec) {
    const s = Object.assign({ lives: 3, trebles: false, selfHit: true, first: 0 }, spec || {});
    if (!Array.isArray(s.players) || s.players.length < 2 || s.players.length > 8) throw new Error('killer: 2-8 players');
    let nums = s.numbers && s.numbers.length === s.players.length ? s.numbers.slice() : null;
    if (nums && (new Set(nums).size !== nums.length || nums.some(n => !(Number.isInteger(n) && n >= 1 && n <= 20)))) throw new Error('killer: numbers 1-20, all different');
    if (!nums) { const rnd = s.rng || Math.random, pool = Array.from({ length: 20 }, (_, i) => i + 1); nums = s.players.map(() => pool.splice(Math.floor(rnd() * pool.length), 1)[0]); }
    const m = { kind: 'killer', spec: Object.assign({}, s, { rng: undefined, numbers: nums }), players: s.players.map((n, i) => ({ name: n, number: nums[i], lives: s.lives, killer: false, out: false })),
      turn: s.first % s.players.length, over: false, winner: null, visits: [], outOrder: [] };
    return m; }
  const kAlive = m => m.players.filter(p => !p.out);
  function kTurn(m) { if (m.over) return null; const p = m.players[m.turn]; return { player: m.turn, name: p.name, number: p.number, killer: p.killer, lives: p.lives }; }
  function kVisit(m, darts) {
    if (m.over) return { error: 'over' };
    if (!Array.isArray(darts) || darts.length < 1 || darts.length > 3 || !darts.every(ok)) return { error: 'darts' };
    const me = m.turn, P = m.players[me], ev = []; let used = 0;
    for (const d of darts) {
      used++; if (!d.s || d.s === BULL || d.m === 1) continue;
      const hit = d.m === 2 ? 1 : (m.spec.trebles ? 2 : 0); if (!hit) continue;
      const tgt = m.players.findIndex(p => p.number === d.s && !p.out); if (tgt < 0) continue;
      if (tgt === me) { if (!P.killer) { if (d.m === 2) { P.killer = true; ev.push({ type: 'killer', player: me }); } }
        else if (m.spec.selfHit) { lose(m, me, hit, ev); } }
      else if (P.killer) lose(m, tgt, hit, ev);
      if (P.out || kAlive(m).length <= 1) break; }
    const v = { player: me, name: P.name, darts: darts.slice(0, used).map(label), events: ev }; m.visits.push(v);
    const alive = kAlive(m); if (alive.length === 1) { m.over = true; m.winner = m.players.indexOf(alive[0]); v.winner = m.winner; m.turn = null; return v; }
    let k = me; do { k = (k + 1) % m.players.length; } while (m.players[k].out); m.turn = k; return v; }
  function lose(m, i, n, ev) { const p = m.players[i]; p.lives = Math.max(0, p.lives - n); ev.push({ type: 'life', player: i, lives: p.lives }); if (!p.lives) { p.out = true; m.outOrder.push(i); ev.push({ type: 'out', player: i }); } }
  function kBoard(m) { return { kind: 'killer', lives: m.spec.lives, players: m.players.map(p => Object.assign({}, p)), on: kTurn(m), last: m.visits.length ? clone(m.visits[m.visits.length - 1]) : null, over: m.over, winner: m.winner }; }

  const API = { BULL, pts, isDouble, label, ok, x01, x01Turn, x01Visit, x01Avg, x01Board, CRICKET: CR, cricket, crTurn, crVisit, crMpr, crBoard, killer, kTurn, kVisit, kBoard };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TOPS_FORMATS = API;
})(this);
