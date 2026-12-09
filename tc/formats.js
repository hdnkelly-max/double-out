/* TOPS Season 4 · EVERY FORMAT · match-rules engine (Career). Behind ?s4=1 until launch.
   Producer 29 Nov 14:43 (Hayden's headline pick): real formats inside the career. Pub: team league nights with pairs, Killer, Cricket;
   Club/Opens: sets and group stages; DPNZ: a Premier League-style league night; top end: Grand Slam groups, World Cup pairs, sets at the Worlds.
   This file is the rules only: pure functions over a plain state object (like tc/circuit.js), so it runs in the game, in a prototype page
   and in node tests. It never throws a dart and never draws: the game (or the AI) hands it darts, Experience draws the scoreboard from state.
   Order of work: 1 x01 with legs and sets, singles and pairs; 2 Cricket; 3 Killer (both here now); 4 group stage and league night tables, the pairs partner (here now); 5 views for Experience's scoreboards.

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
  /* one dart for side sd, without moving the turn (the real match: the game owns turns and visits; tc/s4match.js feeds darts one by one).
     Same rules as crVisit. Returns { won, marks, scored, closed }. crNewLeg starts the next leg's marks (legs counted by the caller). */
  function crDart(m, sd, d) { const op = 1 - sd; let marks = 0, scored = 0, closed = false;
    if (ok(d) && CR.includes(d.s) && d.m > 0) { const n = d.s, have = m.marks[sd][n], add = d.m, keep = Math.max(0, Math.min(3, have + add) - have), extra = add - keep;
      m.marks[sd][n] = have + add; marks = add; m.marksThrown[sd] += add; closed = have < 3 && have + add >= 3; if (extra > 0 && m.marks[op][n] < 3) { m.points[sd] += extra * n; scored = extra * n; } }
    m.dartsThrown[sd]++; return { won: crClosed(m, sd) && m.points[sd] >= m.points[op], marks, scored, closed }; }
  const crNewLeg = m => { crReset(m); };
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
  /* one dart for player i, without moving the turn (the real match). Same rules as kVisit. Returns { events, won (i is the last one in) } */
  function kDart(m, i, d) { const P = m.players[i], ev = []; if (m.over || P.out || !ok(d) || !d.s || d.s === BULL || d.m === 1) return { events: ev, won: false };
    const hit = d.m === 2 ? 1 : (m.spec.trebles ? 2 : 0); const tgt = m.players.findIndex(p => p.number === d.s && !p.out);
    if (hit && tgt >= 0) { if (tgt === i) { if (!P.killer) { if (d.m === 2) { P.killer = true; ev.push({ type: 'killer', player: i }); } } else if (m.spec.selfHit) lose(m, i, hit, ev); } else if (P.killer) lose(m, tgt, hit, ev); }
    const alive = kAlive(m); if (alive.length === 1) { m.over = true; m.winner = m.players.indexOf(alive[0]); }
    return { events: ev, won: m.over && m.winner === i }; }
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

  /* ---------- Group stage (round robin) ----------
     group({ players: [...4], advance: 2, legs }) -> fixtures in rounds (everyone plays everyone once), record each result, table sorted by
     points (2 a win), then leg difference, then legs won, then the head-to-head result, then the seed (list order). The top `advance` go through. */
  function rrRounds(n) { const ids = Array.from({ length: n % 2 ? n + 1 : n }, (_, i) => i), m = ids.length, R = [];   // circle method; n odd = a bye (id n)
    for (let r = 0; r < m - 1; r++) { const rd = []; for (let i = 0; i < m / 2; i++) { const a = ids[i], b = ids[m - 1 - i]; if (a < n && b < n) rd.push(r % 2 && i === 0 ? [b, a] : [a, b]); } R.push(rd); ids.splice(1, 0, ids.pop()); }
    return R; }
  function group(spec) {
    const s = Object.assign({ advance: 2, legs: 3 }, spec || {}); if (!Array.isArray(s.players) || s.players.length < 2) throw new Error('group: 2+ players');
    return { kind: 'group', spec: s, rounds: rrRounds(s.players.length), results: [], round: 0 }; }
  // record a played fixture: legs won by a and by b (the winner has `legs` to win)
  function groupResult(g, a, b, la, lb) {
    if (!(Number.isInteger(la) && Number.isInteger(lb) && la >= 0 && lb >= 0 && la !== lb)) return { error: 'score' };
    if (g.results.some(r => (r.a === a && r.b === b) || (r.a === b && r.b === a))) return { error: 'played' };
    if (!g.rounds.some(rd => rd.some(([x, y]) => (x === a && y === b) || (x === b && y === a)))) return { error: 'fixture' };
    g.results.push({ a, b, la, lb }); while (g.round < g.rounds.length && g.rounds[g.round].every(([x, y]) => g.results.some(r => (r.a === x && r.b === y) || (r.a === y && r.b === x)))) g.round++;
    return { ok: true, done: g.round >= g.rounds.length }; }
  function tableOf(names, results, ptsWin) {
    const T = names.map((n, i) => ({ i, name: n, p: 0, w: 0, l: 0, lf: 0, la: 0, pts: 0 }));
    results.forEach(r => { const A = T[r.a], B = T[r.b]; A.p++; B.p++; A.lf += r.la; A.la += r.lb; B.lf += r.lb; B.la += r.la; if (r.la > r.lb) { A.w++; B.l++; A.pts += ptsWin; } else { B.w++; A.l++; B.pts += ptsWin; } });
    const h2h = (x, y) => { const r = results.find(q => (q.a === x.i && q.b === y.i) || (q.a === y.i && q.b === x.i)); if (!r) return 0; const xw = r.a === x.i ? r.la > r.lb : r.lb > r.la; return xw ? -1 : 1; };
    return T.map(t => Object.assign(t, { diff: t.lf - t.la })).sort((x, y) => y.pts - x.pts || y.diff - x.diff || y.lf - x.lf || h2h(x, y) || x.i - y.i); }
  function groupTable(g) { const t = tableOf(g.spec.players, g.results, 2), done = g.round >= g.rounds.length; return t.map((r, k) => Object.assign(r, { pos: k + 1, through: done && k < g.spec.advance, cut: k === g.spec.advance - 1 })); }
  // the fixtures still to play this round (what a "Round 3 · now" card lists)
  const groupNext = g => g.round >= g.rounds.length ? [] : g.rounds[g.round].filter(([x, y]) => !g.results.some(r => (r.a === x && r.b === y) || (r.a === y && r.b === x))).map(([a, b]) => ({ a, b, names: [g.spec.players[a], g.spec.players[b]] }));

  /* ---------- League night (Premier League style, the DPNZ league) ----------
     league({ players: [...8], nights: 9, playoff: 4 }): each night is an 8-player knockout (QF, SF, F). League points by finish on the night:
     winner 5, runner-up 3, semi-finalists 2, quarter-finalists 0 (the Premier League's). The table adds them up; ties on points go to nights won,
     then legs won. After the last night the top `playoff` play semi-finals (1 v 4, 2 v 3) and a final. The draw for a night is seeded by the
     table so far (1 v 8, 4 v 5, 2 v 7, 3 v 6), night 1 by list order. */
  const NIGHT_PTS = { W: 5, F: 3, SF: 2, QF: 0 };
  function league(spec) { const s = Object.assign({ nights: 9, playoff: 4 }, spec || {}); if (!Array.isArray(s.players) || s.players.length !== 8) throw new Error('league: 8 players');
    return { kind: 'league', spec: s, night: 0, nights: [], pts: s.players.map(() => 0), wins: s.players.map(() => 0), legs: s.players.map(() => 0), playoff: null, champion: null }; }
  function leagueTable(L) { return L.spec.players.map((n, i) => ({ i, name: n, pts: L.pts[i], nights: L.wins[i], legs: L.legs[i] })).sort((a, b) => b.pts - a.pts || b.nights - a.nights || b.legs - a.legs || a.i - b.i).map((r, k) => Object.assign(r, { pos: k + 1, playoff: k < L.spec.playoff })); }
  // tonight's quarter-final draw (player indexes, pairs)
  function leagueDraw(L) { const order = L.night ? leagueTable(L).map(r => r.i) : L.spec.players.map((_, i) => i); return [[order[0], order[7]], [order[3], order[4]], [order[1], order[6]], [order[2], order[5]]]; }
  // record a whole night: finishes { playerIndex: 'W'|'F'|'SF'|'QF' } (exactly 1 W, 1 F, 2 SF, 4 QF) and legs won per player that night
  function leagueNight(L, fin, legs) {
    if (L.night >= L.spec.nights) return { error: 'season over' };
    const c = { W: 0, F: 0, SF: 0, QF: 0 }; L.spec.players.forEach((_, i) => { c[fin[i]] = (c[fin[i]] || 0) + 1; });
    if (c.W !== 1 || c.F !== 1 || c.SF !== 2 || c.QF !== 4) return { error: 'finishes' };
    L.spec.players.forEach((_, i) => { L.pts[i] += NIGHT_PTS[fin[i]]; if (fin[i] === 'W') L.wins[i]++; L.legs[i] += (legs && legs[i]) || 0; });
    L.nights.push({ fin: Object.assign({}, fin) }); L.night++;
    if (L.night === L.spec.nights) { const t = leagueTable(L); L.playoff = { semis: [[t[0].i, t[3].i], [t[1].i, t[2].i]], final: null }; }
    return { ok: true, table: leagueTable(L), playoff: L.playoff }; }
  function leaguePlayoff(L, semiWinners, finalWinner) { if (!L.playoff) return { error: 'not yet' };
    if (!semiWinners.every((w, k) => L.playoff.semis[k].includes(w)) || !semiWinners.includes(finalWinner)) return { error: 'results' };
    L.playoff.final = semiWinners.slice(); L.champion = finalWinner; return { ok: true, champion: L.spec.players[finalWinner] }; }

  /* ---------- Pub pairs partner (Producer 29 Nov) ----------
     Pick one of three locals at the Kauri Arms for a pairs league season (different styles; one is Deano's mate). Locked for the season,
     swap only when it ends. Their averages are fixed by style (never the player's). Pure helpers over the career object. */
  const PARTNERS = [
    { id: 'tama', name: "Tama 'Steady' Ngata", style: 'Steady', avg: 56, spread: 'low', line: 'Never wins it on his own, never loses it either.' },
    { id: 'shazza', name: 'Shazza Bell', style: 'Finisher', avg: 53, spread: 'mid', line: 'Slow to score, deadly on the doubles.' },
    { id: 'gaz', name: "Gaz 'Mouth' Turei", style: 'Big hitter', avg: 59, spread: 'high', line: "Deano's mate. Throws 140s and bad visits in the same leg, and he'll tell Deano everything.", rivalMate: true } ];
  const SEASON_WEEKS = 12;   // a pub pairs league season: 12 weeks
  const seasonEnd = w => (Math.floor((w - 1) / SEASON_WEEKS) + 1) * SEASON_WEEKS + 1;
  function partnerOptions(c) { const p = c && c.partner; const locked = !!(p && c.week < p.until); return { options: PARTNERS.map(x => Object.assign({}, x)), current: p ? p.id : null, locked, swapFrom: locked ? p.until : null }; }
  /* Is this event a pairs night this week? 'even' (the Kauri Arms league) means the even weeks only; true means always (World Cup). Pure. */
  const isPairs = (e, week) => { const f = e && e.format; if (!f || !f.pairs) return false; return f.pairs === 'even' ? (week | 0) % 2 === 0 : true; };
  /* The partner the player will get, WITHOUT choosing for them: the chosen one, else the default (the first local). Never writes c.partner, so
     the 12-week lock only starts when the player picks (or, later, when a pairs night is actually played with no pick: see s4match). */
  function partnerFor(c) { const p = c && c.partner && PARTNERS.find(x => x.id === c.partner.id); return { partner: Object.assign({}, p || PARTNERS[0]), chosen: !!p }; }
  const firstName = n => String(n || '').replace(/ '.*?'/, '').split(/\s+/)[0];
  /* the one hub line for a pairs night (Producer 10 Dec): null when it is not a pairs night */
  function pairsLine(c, e) { if (!e || e.id !== 'pub_night' || !isPairs(e, c && c.week)) return null;   /* the World Cup partner is fixed (Haupai Puha) and has its own copy */
    const n = firstName(partnerFor(c).partner.name); return 'Pairs night: you and ' + n + ' take turns throwing. You share one score.'; }
  function choosePartner(c, id) { const x = PARTNERS.find(q => q.id === id); if (!x) return { ok: false, why: 'Not at the Kauri Arms' };
    const p = c.partner; if (p && p.id !== id && c.week < p.until) return { ok: false, why: 'You can swap partners when the league season ends (week ' + p.until + ')' };
    c.partner = { id, since: c.week, until: p && p.id === id && c.week < p.until ? p.until : seasonEnd(c.week) }; return { ok: true, partner: Object.assign({}, x), until: c.partner.until }; }

  /* ---------- Kauri Arms partner picker: DATA for Experience's sheet (doc 150, Producer 10 Dec: optional, strength in WORDS not numbers) ----------
     partnerCards(c) -> { title, sub, cards: [...], current, chosen, locked, lockedUntil, lockNote }. No numbers ever leave here (avg/spread stay internal), so no number reads as a
     stat to chase; the words come from the fixed style table, never the player. pickPartner(c, id) -> { ok, toast | why }. Nothing here draws, stores a default, or locks until the player picks. */
  const scoreWord = a => a >= 58 ? 'Strong scorer' : a >= 55 ? 'Solid scorer' : 'Slower scorer', steadyWord = sp => sp === 'low' ? 'Very steady' : sp === 'high' ? 'Streaky' : 'Steady';
  const nick = n => { const m = /'([^']+)'/.exec(n || ''); return m ? m[1] : ''; };
  function partnerCards(c) { const o = partnerOptions(c), pf = partnerFor(c);
    return { title: 'Pick your partner', sub: 'You take turns throwing and share one score. Your pick stays for the ' + SEASON_WEEKS + ' week league season.',
      cards: PARTNERS.map(x => ({ id: x.id, name: x.name, first: firstName(x.name), nick: nick(x.name), style: x.style, strength: scoreWord(x.avg), consistency: steadyWord(x.spread), line: x.line, rivalMate: !!x.rivalMate,
        chosen: o.current === x.id, playing: pf.partner.id === x.id, isDefault: !pf.chosen && x.id === PARTNERS[0].id, canPick: !o.locked || o.current === x.id })),
      current: pf.partner.id, chosen: o.current, locked: o.locked, lockedUntil: o.swapFrom, lockNote: o.locked ? 'Locked until week ' + o.swapFrom + '.' : null }; }
  function pickPartner(c, id) { const r = choosePartner(c, id); return r.ok ? { ok: true, partner: r.partner.id, until: r.until, toast: firstName(r.partner.name) + ' is your partner until week ' + r.until + '.' } : { ok: false, why: r.why }; }

  /* ---------- Views for Experience's match scoreboards (exp-s4-menus wip/s4/scoreboards: pairs, sets & legs, killer, cricket, group) ----------
     Plain data in the shape each mock card draws; no layout here. strip = the top bar; flag = the one big call-out (BUST, leg/set/match dart,
     killer, out); foot = the darts of the visit in progress or the last visit. Checkout routes stay with the game's own picker (route: null). */
  const BOGEY = new Set([169, 168, 166, 165, 163, 162, 159]);
  const outable = r => r >= 2 && r <= 170 && !BOGEY.has(r);
  function x01View(m, o) { o = o || {}; const b = x01Board(m), s = m.spec, on = b.on, pairsOn = s.sides.some(x => x.players.length > 1), last = b.last;
    let flag = null;
    if (last && last.bust && !m.over) flag = { kind: 'bust', who: last.name, darts: last.darts };
    else if (on && outable(on.remaining)) { const winsSet = s.sets && m.legs[on.side] === s.legs - 1, winsMatch = s.sets ? winsSet && m.sets[on.side] === s.sets - 1 : m.legs[on.side] === s.legs - 1;
      flag = { kind: winsMatch ? 'match' : winsSet ? 'set' : 'leg', who: on.name, remaining: on.remaining, route: null }; }
    return { format: pairsOn ? 'pairs' : s.sets ? 'sets' : 'legs',
      strip: { title: o.title || (pairsOn ? 'Pairs · Leg ' + m.legNo : s.sets ? 'Set ' + m.setNo + ' · Leg ' + m.legInSet : 'Leg ' + m.legNo), sub: o.sub || (s.sets ? 'Sets · first to ' + s.sets + ' · each set first to ' + s.legs + ' legs' : 'First to ' + s.legs + ' legs') },
      sides: b.sides.map((x, i) => ({ name: x.players.length > 1 ? x.players.join(' + ') : x.name, team: x.name, players: x.players, score: x.remaining, avg: x.avg, legs: x.legs, sets: x.sets, on: !!on && on.side === i,
        playerAvgs: x.players.length > 1 ? x.players.map((_, k) => x01Avg(m, i, k)) : null })),
      legsToWin: s.legs, setsToWin: s.sets || 0,
      rotation: pairsOn ? rotation(m) : null,
      flag, foot: { darts: last && !m.over && on && last.side !== on.side ? [] : last ? last.darts : [], who: on ? on.name : null, lastScored: last ? last.scored : null },
      over: m.over, winner: m.winner == null ? null : b.sides[m.winner].name }; }
  // pairs: the throwing order from now (A1, B1, A2, B2 ...), who's on and who's next
  function rotation(m) { if (m.over) return []; const out = [], nx = m.next.slice(); let sd = m.turn.side;
    for (let k = 0; k < 4; k++) { out.push({ side: sd, name: m.spec.sides[sd].players[nx[sd]], on: k === 0, next: k === 1 }); nx[sd] = (nx[sd] + 1) % m.spec.sides[sd].players.length; sd = 1 - sd; }
    return out; }
  function cricketView(m) { const b = crBoard(m); return { format: 'cricket', strip: { title: 'Cricket', sub: '15 to 20 and the bull · close them, then score on them' }, numbers: b.numbers.map(n => n === BULL ? 'Bull' : String(n)),
    sides: b.sides.map((x, i) => ({ name: x.name, points: x.points, marks: x.marks, mpr: x.mpr, legs: x.legs, on: !!b.on && b.on.side === i })),
    open: b.numbers.map((n, k) => ({ n, mine: b.sides[0].marks[k] >= 3 && b.sides[1].marks[k] < 3, theirs: b.sides[1].marks[k] >= 3 && b.sides[0].marks[k] < 3, dead: b.sides[0].marks[k] >= 3 && b.sides[1].marks[k] >= 3 })),
    foot: { darts: b.last ? b.last.darts : [], who: b.on ? b.on.name : null }, over: b.over, winner: b.winner == null ? null : b.sides[b.winner].name }; }
  function killerView(m) { const b = kBoard(m), on = b.on, me = on ? m.players[on.player] : null;
    const last = b.last, ev = last ? last.events : []; const out = ev.filter(e => e.type === 'out').map(e => m.players[e.player].name);
    return { format: 'killer', strip: { title: 'Killer · ' + m.players.length + ' players', sub: m.spec.lives + ' lives · hit your own double to become a killer' },
      players: b.players.map((p, i) => ({ name: p.name, number: p.number, lives: p.lives, killer: p.killer, out: p.out, on: !!on && on.player === i, target: !!(me && me.killer && !p.out && i !== on.player) })),
      flag: out.length ? { kind: 'out', who: out[out.length - 1] } : ev.some(e => e.type === 'killer') ? { kind: 'killer', who: m.players[ev.find(e => e.type === 'killer').player].name } : null,
      foot: { darts: last ? last.darts : [], who: on ? on.name : null }, over: b.over, winner: b.winner == null ? null : m.players[b.winner].name }; }
  function groupView(g, o) { o = o || {}; const t = groupTable(g), done = g.round >= g.rounds.length;
    return { format: 'group', strip: { title: o.title || 'Group', sub: 'Top ' + g.spec.advance + ' go through' }, done, round: Math.min(g.round + 1, g.rounds.length),
      rows: t.map(r => ({ pos: r.pos, name: r.name, p: r.p, w: r.w, l: r.l, diff: (r.diff > 0 ? '+' : '') + r.diff, pts: r.pts, through: r.through, cut: r.cut })), next: groupNext(g).map(x => x.names) }; }

  const API = { BULL, pts, isDouble, label, ok, x01, x01Turn, x01Visit, x01Avg, x01Board, CRICKET: CR, cricket, crTurn, crVisit, crDart, crNewLeg, crMpr, crBoard, killer, kTurn, kVisit, kDart, kBoard, rrRounds, group, groupResult, groupTable, groupNext, league, leagueTable, leagueDraw, leagueNight, leaguePlayoff, NIGHT_PTS, PARTNERS, partnerOptions, choosePartner, isPairs, partnerFor, pairsLine, partnerCards, pickPartner, isPairs, partnerFor, pairsLine, x01View, cricketView, killerView, groupView };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else if (root.TOPS_S4FLAG) root.TOPS_FORMATS = API;   // the page: only with ?s4=1 (v09 sets the flag before this loads)
})(this);
