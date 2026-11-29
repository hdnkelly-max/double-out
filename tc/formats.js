/* TOPS Season 4 · EVERY FORMAT · match-rules engine (Career). Behind ?s4=1 until launch.
   Producer 29 Nov 14:43 (Hayden's headline pick): real formats inside the career. Pub: team league nights with pairs, Killer, Cricket;
   Club/Opens: sets and group stages; DPNZ: a Premier League-style league night; top end: Grand Slam groups, World Cup pairs, sets at the Worlds.
   This file is the rules only: pure functions over a plain state object (like tc/circuit.js), so it runs in the game, in a prototype page
   and in node tests. It never throws a dart and never draws: the game (or the AI) hands it darts, Experience draws the scoreboard from state.
   Order of work: 1 x01 with legs and sets, singles and pairs (this file now); 2 Cricket; 3 Killer; 4 group stage / league night tables.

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

  const API = { BULL, pts, isDouble, label, ok, x01, x01Turn, x01Visit, x01Avg, x01Board };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.TOPS_FORMATS = API;
})(this);
