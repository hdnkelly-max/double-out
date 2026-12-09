/* TOPS Season 4 · EVERY FORMAT in the real match (Career). Behind ?s4=1: without the flag nothing here runs.
   Producer 29 Nov 16:30: the World Cup pairs and the Pub pairs league play as pairs, the Worlds plays in sets, Premier League nights are
   first to 6. It reads the live Circuit event's `format` (tc/circuit.js) and starts the match with the game's own rules:

   PAIRS builds on the game's existing offline pairs mode (Season 2 pub/rep team nights: beginMatch opts.pairs, S.mateTurn): your side's
   visits alternate between you and your AI partner (A1, A2 ...), one team score. This wrapper adds the second opponent: the opposing seat
   alternates between its two players visit by visit (name, look and throwing average), so the order is You, Kev, Tama, Shazza, You ...
   Why not the 4-seat online team mode: it is built around network seats (mpMirror, NET, seat order); the offline pairs mode is the
   career's own tested path, and with the alternating opposing seat it plays the same order with the same team scores.
   SETS: legs are counted inside a set (first to `legs`), sets to `sets`; the first leg of each set alternates between the sides and legs
   alternate inside a set (the PDC rule, as tc/formats.js). Built on the game's legs: bestOf is set high, the set count lives in S.s4,
   and the match ends by giving the set winner the game's own legs-to-win.
   LEGS: first to N legs = best of 2N-1 (Premier League nights first to 6 = best of 11).
   Opponent and partner averages are fixed by event (the Circuit's oppAvg, the partner list); nothing reads the player.
   Scoreboard: TOPS_S4MATCH.view() returns the live state in the shape tc/formats.js x01View gives Experience's mocks, and the page gets a
   window 'tops:s4board' event after every visit and leg. */
(function () {
  'use strict';
  if (!window.TOPS_S4FLAG || typeof beginMatch !== 'function' || typeof startTurn !== 'function' || typeof endLeg !== 'function') return;
  const F = window.TOPS_FORMATS, CI = () => window.TOPS_CIRCUIT;
  // World Cup partner: NZ's other top player for the event (fixed); the Pub league partner is the one chosen at the Kauri Arms (tc/formats.js)
  const WC_PARTNER = { name: 'Haupai Puha', avg: 93 };
  const fmtOf = () => { try { const k = career() && career().circuit; if (!k || !k.live) return null; const e = CI().eventOf(k.live.id); if (!e || !e.format) return null; const f = Object.assign({}, e.format); if (f.pairs === 'even') f.pairs = k.week % 2 === 0; return { e, f, k }; } catch (x) { return null; } };
  const pick = (pool, seed, not) => { const a = (pool || []).filter(n => n !== not); if (!a.length) return 'Opponent'; let h = 0; for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return a[h % a.length]; };
  const partnerFor = (e, k) => { if (e.id === 'wc_pairs') return WC_PARTNER;
    let p = k.partner && F && F.PARTNERS.find(x => x.id === k.partner.id); if (!p && F) { F.choosePartner(k, F.PARTNERS[0].id); p = F.PARTNERS[0]; try { persist(); } catch (x) {} }   // no choice yet: Tama until the player picks at the Kauri Arms
    return p ? { name: p.name.replace(/ '.*?'/, ''), avg: p.avg } : { name: 'Tama Ngata', avg: 56 }; };

  const _bm = beginMatch;
  beginMatch = function (opts) {
    const z = opts && opts.circuit && opts.mode === 'career' ? fmtOf() : null;
    if (!z) return _bm.apply(this, arguments);
    const { e, f, k } = z, o = Object.assign({}, opts), s4 = { id: e.id, format: f };
    if (f.kind === 'cricket') { o.legs = 2 * (f.legs || 1) - 1; s4.cr = F.cricket({ legs: f.legs || 1, sides: [{ name: opts.p0 }, { name: opts.oppName }] }); }
    if (f.kind === 'killer') { o.legs = 1; const pool = (typeof AINAMES !== 'undefined' && AINAMES[Math.min(AINAMES.length - 1, k.level)]) || [], names = [opts.p0, opts.oppName];
      for (let i = 2; i < (f.players || 4); i++) { const left = pool.filter(n => !names.includes(n)); names.push(left.length ? left[(k.week * 7 + i * 3) % left.length] : 'Local ' + i); }   // the locals at the board tonight, the same on a reload
      let sd = k.week * 9301 + 49297; const rng = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;   // numbers drawn per night, the same on a reload
      s4.k = F.killer({ players: names, lives: f.lives || 3, rng }); s4.kAvg = names.map((_, i) => i === 0 ? null : opts.oppAvg + [0, 0, 2, -2, 1, -1, 3, -3][i]); }   // the locals: fixed spread around the night's field
    if (f.sets) { s4.sets = { toWin: f.sets, legs: f.legs, won: [0, 0], total: [0, 0], prev: [0, 0], setNo: 1, legInSet: 1, starter: 0, log: [] }; o.legs = 99; }
    else if (f.legs) o.legs = 2 * f.legs - 1;
    if (f.pairs) { const pt = partnerFor(e, k), pool = (typeof AINAMES !== 'undefined' && AINAMES[Math.min(AINAMES.length - 1, k.level)]) || [];
      const a = opts.oppName, b = pick(pool, e.id + '|' + k.week + '|' + (k.live && k.live.round), a);
      const avgA = opts.oppAvg + 1, avgB = opts.oppAvg - 1;   // the opposing pair: fixed one point either side of the event's average
      Object.assign(o, { pairs: true, mateName: pt.name, mateAvg: pt.avg, oppName: a, oppAvg: avgA, myTeam: e.id === 'wc_pairs' ? 'New Zealand' : 'Kauri Arms', oppTeam: e.id === 'wc_pairs' ? 'The opposition' : 'The RSA' });
      s4.pair = { names: [a, b], avgs: [avgA, avgB], partner: pt }; }
    const r = _bm.call(this, o);
    try { if (S) { S.s4 = s4;
      if (s4.cr) { S.p.forEach(p => { p.score = 0; }); document.body.classList.add('s4-cricket'); }
      if (s4.k) { const K = s4.k; for (let i = 2; i < K.players.length; i++) { const nm = K.players[i].name, np = newPlayer(nm, true, sigmaFor(s4.kAvg[i]), lookFor(nm)); np.disp = nm; S.p.push(np); }
        S.p.forEach((p, i) => { p.score = K.players[i].lives; p.disp = (p.disp || p.name) + ' · ' + K.players[i].number; }); document.body.classList.add('s4-killer'); }
      if (!s4.cr) document.body.classList.remove('s4-cricket'); if (!s4.k) document.body.classList.remove('s4-killer');
      if (s4.pair) { const p1 = S.p[1]; s4.pair.looks = [p1.look, Object.assign({}, typeof lookFor === 'function' ? lookFor(s4.pair.names[1]) : p1.look)];
      s4.pair.sig = [p1.sigma, typeof sigmaFor === 'function' ? sigmaFor(s4.pair.avgs[1]) : p1.sigma]; p1.disp = s4.pair.names.join(' & '); } } } catch (x) {}
    emit(); return r; };

  // the opposing seat alternates between its two players, visit by visit (the game counts S.oppVisit up as the visit starts)
  const _st = startTurn;
  startTurn = function () {
    try { if (S && S.s4 && S.s4.pair && S.cur === 1 && !S.done) { const i = ((S.oppVisit || 0) + 1) % 2 === 1 ? 0 : 1, p1 = S.p[1], P = S.s4.pair;
      p1.name = P.names[i]; p1.look = P.looks[i] || p1.look; p1.sigma = P.sig[i]; P.on = i; } } catch (x) {}
    const r = _st.apply(this, arguments);
    /* pairs (Gene, 9 Dec: 'my turn is automatically thrown'): say whose visit it is. Your partner's visit: PARTNER'S TURN (1.5 s the first time, 1 s after);
       when control comes back to you: YOUR TURN (0.9 s). Pairs nights only; singles nights show neither (ChatGPT 8.5, 9 Dec) */
    try { if (S && S.pairs && !S.done && S.p[0] && S.p[0].mate && window.LOOK && LOOK.band) { const snap = S;
      if (S.mateTurn) { const mt = String(S.p[0].mate.name || 'Partner').split(' ')[0].toUpperCase().replace(/[<>&]/g, ''); S.pairBn = (S.pairBn || 0) + 1; const ms = S.pairBn === 1 ? 1500 : 1000;
        setTimeout(() => { if (S === snap && !S.done && S.mateTurn) LOOK.band('<em>Pairs night · ' + mt + '</em><b>PARTNER\'S TURN</b><small>throwing for your team</small>', 'lk-mate', ms); }, 120); }
      else if (S.cur === 0 && (S.sideVisit || 0) > 1 && (S.sideVisit || 0) % 2 === 1) setTimeout(() => { if (S === snap && !S.done && S.cur === 0 && !S.mateTurn) LOOK.band('<em>Pairs night</em><b>YOUR TURN</b><small>you throw this visit</small>', 'lk-mate', 900); }, 120); } } catch (x) {}
    emit(); return r; };

  // sets on top of the game's legs
  const _el = endLeg;
  endLeg = function () {
    // pairs, an explicit rule (ChatGPT P1-2): every leg starts with each side's first player (You before your partner, A before B), so
    // leg 1 is You, A, partner, B and leg 2 (the other side starts) is A, You, B, partner, whoever checked out the last leg
    if (S && S.s4 && S.s4.pair && !S.done) { S.sideVisit = 0; S.oppVisit = 0; }
    const z = S && S.s4 && S.s4.sets; if (!z || S.done) { const r = _el.apply(this, arguments); emit(); return r; }
    const now = S.p.map(p => p.legs), lw = now.findIndex((x, i) => x > z.prev[i]); if (lw >= 0) z.total[lw]++; z.prev = now;   // legs in the whole match, per side
    const w = S.p.findIndex(p => p.legs >= z.legs);
    if (w >= 0) { z.prev = [0, 0]; z.won[w]++; z.log.push({ set: z.setNo, winner: w, legs: S.p.map(p => p.legs) });
      /* the match: hand the game a normal best-of-(2 x sets - 1) with the SETS as its legs, so its own result, prize, career step, history and
         achievements see "3-2", never the best-of-99 workaround (ChatGPT P1-1) */
      if (z.won[w] >= z.toWin) { S.bestOf = 2 * z.toWin - 1; S.p.forEach((p, i) => { p.legs = z.won[i]; }); if (S.p[0].mate) S.p[0].mate.legs = z.won[0]; const r = _el.apply(this, arguments); emit(); return r; }
      S.p.forEach(p => { p.legs = 0; }); if (S.p[0].mate) S.p[0].mate.legs = 0; z.setNo++; z.legInSet = 1; z.starter = 1 - z.starter;
      const r = _el.apply(this, arguments); S.legStarter = z.starter; S.cur = z.starter; label(true); emit(); return r; }
    z.legInSet++; const r = _el.apply(this, arguments); label(false); emit(); return r; };
  // the opposing pair's identity at the end is the team (ChatGPT P1-3): results, history and the after-match screens say "A & B"
  if (typeof endMatch === 'function') { const _em = endMatch; endMatch = function () { try { if (S && S.s4 && S.s4.pair) { const p1 = S.p[1], P = S.s4.pair; p1.name = P.names.join(' & '); p1.disp = p1.name; if (P.looks[0]) p1.look = P.looks[0]; p1.sigma = P.sig[0]; } } catch (x) {} return _em.apply(this, arguments); }; }
  function label(newSet) { try { const z = S.s4.sets; const t = document.getElementById('introTier'), v = document.getElementById('introVenue'), f = document.getElementById('introFmt');
      const legs = S.p.map(p => p.legs), dec = z.won.every(x => x === z.toWin - 1) && legs.every(x => x === z.legs - 1);
      if (t) t.textContent = `Set ${z.setNo} · Leg ${z.legInSet}${dec ? ' · deciding leg of the deciding set' : ''}`;
      if (v) v.textContent = `Sets ${z.won[0]}–${z.won[1]} · legs ${legs[0]}–${legs[1]}`;
      if (f) f.textContent = `${newSet ? 'New set · ' : ''}${S.p[S.cur].name} to throw first · tap to continue`; } catch (x) {} }

  /* CRICKET and KILLER in the real match. The game still owns aiming, throwing, visits and turns; its x01 rule (applyDart) is swapped for the
     format's rule dart by dart (tc/formats.js crDart / kDart). The number on each player's scoreboard is the format's own: cricket points,
     killer lives. Checkout hints stay hidden (body class). */
  if (typeof applyDart === 'function') { const _ad = applyDart; applyDart = function (score, hit) {
    const z = S && S.s4; if (!z || (!z.cr && !z.k) || S.done) return _ad.apply(this, arguments);
    const d = { s: hit.n || 0, m: hit.n ? hit.m : 0 };
    if (z.cr) { const r = F.crDart(z.cr, S.cur, d); S.p.forEach((p, i) => { if (i !== S.cur) p.score = z.cr.points[i]; }); return { score: z.cr.points[S.cur], bust: false, won: r.won }; }
    const K = z.k, r = F.kDart(K, S.cur, d); K.last = r.events; S.p.forEach((p, i) => { if (i !== S.cur) p.score = K.players[i].lives; });
    if (K.players[0].out && !r.won && !K.endNow) K.endNow = 1;   // you're out: the night ends for you (the locals don't play on)
    /* the visit stops the moment the thrower is out (a killer's own double, last life) or the night is decided by someone else's dart
       (the last local standing against you knocks themselves out: you win). The next turn settles it (startTurn below). */
    if (!r.won && (K.players[S.cur].out || K.over || K.endNow === 1)) S.dart = 3;
    return { score: K.players[S.cur].lives, bust: false, won: r.won }; }; }
  if (typeof aimFor === 'function') { const _af = aimFor; aimFor = function (sc, d) {
    const z = S && S.s4; if (!z || (!z.cr && !z.k) || S.done) return _af.apply(this, arguments);
    if (z.cr) { const m = z.cr, me = S.cur > 1 ? 1 : S.cur, op = 1 - me, N = [20, 19, 18, 17, 16, 15, 25], lbl = n => n === 25 ? 'BULL' : 'T' + n;
      const open = N.find(n => m.marks[me][n] < 3); const score = N.find(n => m.marks[me][n] >= 3 && m.marks[op][n] < 3);
      if (m.points[me] < m.points[op] && score != null) return lbl(score); return open != null ? lbl(open) : score != null ? lbl(score) : 'T20'; }
    const K = z.k, me = K.players[S.cur]; if (!me || me.out) return 'T20'; if (!me.killer) return 'D' + me.number;
    const t = K.players.filter((p, i) => i !== S.cur && !p.out).sort((a, b) => a.lives - b.lives || K.players.indexOf(a) - K.players.indexOf(b))[0]; return t ? 'D' + t.number : 'D' + me.number; }; }
  { const _st2 = startTurn; startTurn = function () {
    const K = S && S.s4 && S.s4.k;
    if (K && !S.done) {
      S.p.forEach((p, i) => { p.score = K.players[i].lives; });   // the scoreboard number is lives, whoever threw last
      /* the night is decided outside a winning dart: you went out (a loss: the local with the most lives takes it), or the last local
         left against you knocked themselves out (K.over, you win). One endLeg, one result. */
      if ((K.endNow === 1 || K.over) && K.endNow !== 2) { K.endNow = 2;
        const w = K.over && K.winner != null ? K.winner : K.players.map((p, i) => ({ i, l: p.out ? -1 : p.lives })).filter(x => x.i !== 0).sort((a, b) => b.l - a.l || a.i - b.i)[0].i;
        S.p[w].legs = Math.ceil(S.bestOf / 2); try { S.lastLegWinner = { name: S.p[w].name, out: 0, darts: 0 }; } catch (x) {} S.cur = w; return endLeg(); }
      if (K.endNow === 2) return;
      if (K.players[S.cur] && K.players[S.cur].out) { S.cur = (S.cur + 1) % S.p.length; return startTurn(); }   // the outs don't throw
      try { if (S.cur !== 0 && V && V.setOpponentLook) V.setOpponentLook(S.p[S.cur].look, S.p[S.cur].name, ui.tier); } catch (x) {} }
    return _st2.apply(this, arguments); }; }
  { const _el2 = endLeg; endLeg = function () { const z = S && S.s4; if (z && z.cr && !S.done) { F.crNewLeg(z.cr); S.p.forEach(p => { p.score = 0; }); } const r = _el2.apply(this, arguments);
      try { if (z && z.cr && !S.done) S.p.forEach(p => { p.score = 0; }); } catch (x) {} return r; }; }
  /* x01 STATISTICS STAY x01 (ChatGPT P1-1). A cricket or killer dart goes through the game's landCore, which keeps 501 bookkeeping: the
     3-dart average (pts/darts), 180s, tons, best visit, checkout attempts and %, highest checkout, best leg and the nine-darter. None of
     that means anything here, so every x01 counter on every seat is put back after each dart; the x01 form meter (v09: form fills raise
     attributes) is off for these darts; achievements and feats are x01 achievements and don't fire (the ant swat aside, it's not darts);
     the career's bests and recent-average list are not touched by a Pub format night. XP, prize money, the result and trophies stay. */
  const alt = () => !!(S && S.s4 && (S.s4.cr || S.s4.k));
  const X01 = ['pts', 'darts', 'f9pts', 'f9darts', 't180', 'coAtt', 'coHit', 'hf', 'legDarts', 'busts', 'bestVisit', 'bestLeg', 'tons'];
  if (typeof land === 'function') { const _ld = land; land = function () {
    if (!alt() || S.bull) return _ld.apply(this, arguments);
    const snap = S.p.map(p => X01.map(k => p[k])), lg = S.p.map(p => [(p.vlog || []).length, (p.olog || []).length]), c = (typeof career === 'function' && career()) || null,
      cs = c ? [c.t180, c.respect, c.bullOuts, c.dblBull] : null, fd = window.TOPS_formDart, fa = window.TOPS_formAfter;
    window.TOPS_formDart = null; window.TOPS_formAfter = null;
    try { return _ld.apply(this, arguments); }
    finally { window.TOPS_formDart = fd; window.TOPS_formAfter = fa;
      S.p.forEach((p, i) => { if (!snap[i]) return; X01.forEach((k, j) => { p[k] = snap[i][j]; }); if (p.vlog) p.vlog.length = lg[i][0]; if (p.olog) p.olog.length = lg[i][1]; });
      if (c && cs) ['t180', 'respect', 'bullOuts', 'dblBull'].forEach((k, j) => { if (cs[j] === undefined) delete c[k]; else c[k] = cs[j]; }); } }; }
  if (typeof achUnlock === 'function') { const _au = achUnlock; achUnlock = function (id) { if (alt() && id !== 'fly') return; return _au.apply(this, arguments); }; }
  if (typeof achMatch === 'function') { const _am = achMatch; achMatch = function (S0) { if (S0 && S0.s4 && (S0.s4.cr || S0.s4.k)) return; return _am.apply(this, arguments); }; }
  if (typeof checkFeats === 'function') { const _cf = checkFeats; checkFeats = function () { if (alt()) { S.featsNew = []; return []; } return _cf.apply(this, arguments); }; }
  if (typeof recordBests === 'function') { const _rb = recordBests; recordBests = function () { if (!alt()) return _rb.apply(this, arguments);
    const c = career(); if (c && !S.practice) c.streak = S.won ? (c.streak || 0) + 1 : 0; }; }   // the win streak counts; bests and the recent x01 average don't

  // checkout hints mean nothing in cricket or killer
  try { const st = document.createElement('style'); st.textContent = 'body.s4-cricket #routes,body.s4-killer #routes{display:none!important}'; document.head.appendChild(st); } catch (x) {}

  // live scoreboard model (the x01View shape) + an event the scoreboard listens to
  /* the live scoreboard model, in the exact shape Experience's boards draw (tc/boards.js; the same fields as tc/formats.js x01View /
     cricketView / killerView): strip, sides / players, flag (bust, leg / set / match dart with the game's own checkout route), foot (this
     visit's darts, who's throwing, their last visit), over, winner. Every number is the game's live state. */
  const evName = () => { try { const k = career().circuit, e = k && k.live && CI().eventOf(k.live.id); return e ? e.n : ''; } catch (x) { return ''; } };
  const nameOf = i => { const p = S.p[i]; if (!p) return ''; if (i === 0) return p.name || 'You'; return p.name; };
  const visitDarts = () => (S.visit || []).map(d => d.label);
  const legNo = () => S.p.reduce((a, p) => a + (p.legs || 0), 0) + 1;
  function footOf(who, last) { return { darts: visitDarts(), who, lastScored: last != null ? last : null }; }
  function view() {
    if (!S || !S.s4) return null; const z = S.s4, ev = evName();
    const on = S.done ? null : S.cur === 0 ? (S.mateTurn && S.p[0].mate ? S.p[0].mate.name : nameOf(0)) : S.p[S.cur].name;
    const lastBust = (S.visit || []).length && S.visit[S.visit.length - 1].bust;
    if (z.cr) { const m = z.cr, N = [20, 19, 18, 17, 16, 15, 25];
      return { format: 'cricket', id: z.id, strip: { title: 'Cricket · Leg ' + legNo(), sub: ev + ' · first to ' + Math.ceil(S.bestOf / 2) + ' legs' }, numbers: N.map(n => n === 25 ? 'Bull' : String(n)),
        sides: [0, 1].map(i => ({ name: nameOf(i), points: m.points[i], marks: N.map(n => Math.min(3, m.marks[i][n])), legs: S.p[i].legs, on: S.cur === i && !S.done, mpr: F.crMpr(m, i) })),
        open: N.map(n => ({ n, mine: m.marks[0][n] >= 3 && m.marks[1][n] < 3, theirs: m.marks[1][n] >= 3 && m.marks[0][n] < 3, dead: m.marks[0][n] >= 3 && m.marks[1][n] >= 3 })),
        legsToWin: Math.ceil(S.bestOf / 2), foot: footOf(on, null), on, over: !!S.done, winner: S.done ? nameOf(S.won ? 0 : 1) : null }; }
    if (z.k) { const K = z.k, me = K.players[S.cur], wi = K.over ? K.winner : (S.done ? (S.won ? 0 : null) : null);
      return { format: 'killer', id: z.id, lives: K.spec.lives, strip: { title: 'Killer · ' + K.players.length + ' players', sub: K.spec.lives + ' lives · hit your own double to become a killer' },
        players: K.players.map((p, i) => ({ name: i === 0 ? nameOf(0) : p.name, number: p.number, lives: p.lives, killer: p.killer, out: p.out, on: S.cur === i && !S.done, target: !!(me && me.killer && !p.out && i !== S.cur) })),
        flag: (K.last || []).some(e => e.type === 'out') ? { kind: 'out', who: K.players[K.last.filter(e => e.type === 'out').pop().player].name } : (K.last || []).some(e => e.type === 'killer') ? { kind: 'killer', who: (x => x === 0 ? nameOf(0) : K.players[x].name)(K.last.find(e => e.type === 'killer').player) } : null,
        foot: footOf(on, null), on, over: !!S.done, winner: wi != null ? (wi === 0 ? nameOf(0) : K.players[wi].name) : (S.done ? 'Opponent' : null) }; }
    const sets = z.sets, me = S.p[0], op = S.p[1], pair = z.pair, st = z.stat || {};
    const sideAvg = p => p.darts ? +(p.pts / p.darts * 3).toFixed(2) : 0, pAvg = n => st[n] && st[n].d ? +(st[n].p / st[n].d * 3).toFixed(2) : 0;
    const winsSet = i => sets ? S.p[i].legs === sets.legs - 1 : false, winsMatch = i => sets ? winsSet(i) && sets.won[i] === sets.toWin - 1 : S.p[i].legs === Math.ceil(S.bestOf / 2) - 1;
    const rem = S.p[S.cur] ? S.p[S.cur].score : 0, left = 4 - (S.dart || 1), outable = rem >= 2 && rem <= 170 && ![169, 168, 166, 165, 163, 162, 159].includes(rem);
    let rot = null; if (pair) { const youNext = ((S.sideVisit || 0) % 2 === 0), oppI = pair.on == null ? 0 : pair.on, mine = [me.name, me.mate.name], theirs = pair.names;
      const a = S.cur === 0 ? (S.mateTurn ? 1 : 0) : (youNext ? 0 : 1), b = S.cur === 1 ? oppI : ((S.oppVisit || 0) % 2 === 0 ? 0 : 1);
      rot = S.cur === 0 ? [mine[a], theirs[b], mine[1 - a], theirs[1 - b]] : [theirs[b], mine[a], theirs[1 - b], mine[1 - a]];
      rot = S.done ? [] : rot.map((n, i) => ({ side: (S.cur + i) % 2, name: n, on: i === 0, next: i === 1 })); }
    let flag = null;
    if (!S.done && lastBust) flag = { kind: 'bust', who: on, darts: visitDarts() };
    else if (!S.done && outable) { let r = null; try { r = typeof route === 'function' ? route(rem, left) : null; } catch (x) {} flag = { kind: winsMatch(S.cur) ? 'match' : winsSet(S.cur) ? 'set' : 'leg', who: on, remaining: rem, route: r && r.length ? r : null }; }
    const sideName = i => i === 0 ? (pair ? me.name + ' + ' + me.mate.name : me.name) : (pair ? pair.names.join(' + ') : op.name);
    const title = pair ? 'Pairs · Leg ' + legNo() : sets ? 'Set ' + sets.setNo + ' · Leg ' + sets.legInSet : 'Leg ' + legNo();
    const sub = ev + (sets ? ' · first to ' + sets.toWin + ' sets · ' + sets.legs + ' legs a set' : ' · first to ' + Math.ceil(S.bestOf / 2) + ' legs');
    return { format: pair ? 'pairs' : sets ? 'sets' : 'legs', id: z.id, strip: { title, sub },
      sides: [0, 1].map(i => ({ name: sideName(i), team: i === 0 ? (pair ? 'You' : me.name) : (pair ? pair.names.join(' & ') : op.name), players: pair ? (i === 0 ? [me.name, me.mate.name] : pair.names.slice()) : [i === 0 ? me.name : op.name],
        score: S.p[i].score, avg: sideAvg(S.p[i]), legs: S.p[i].legs, sets: sets ? sets.won[i] : 0, on: S.cur === i && !S.done,
        playerAvgs: pair ? (i === 0 ? [pAvg(me.name), pAvg(me.mate.name)] : pair.names.map(pAvg)) : null })),
      legsToWin: sets ? sets.legs : Math.ceil(S.bestOf / 2), setsToWin: sets ? sets.toWin : 0, setNo: sets ? sets.setNo : 0, rotation: rot, flag,
      foot: footOf(on, S.p[S.cur] && S.p[S.cur].lastVisit != null ? S.p[S.cur].lastVisit : null), on, over: !!S.done,
      winner: S.done ? sideName(S.won ? 0 : 1) : null }; }
  // pairs: each player's own average (the game keeps one per side). A visit is credited to its thrower when the next visit starts.
  { const _st3 = startTurn; startTurn = function () {
      try { const z = S && S.s4; if (z && z.pair) { const w = z._who; if (w && z._vis) { const st = z.stat = z.stat || {}; const v = z._vis; const t = st[w] = st[w] || { p: 0, d: 0 };
            t.d += v.length; t.p += v.some(d => d.bust) ? 0 : v.reduce((a, d) => a + (d.v || 0), 0); } } } catch (x) {}
      const r = _st3.apply(this, arguments);
      try { const z = S && S.s4; if (z && z.pair && !S.done) { z._who = S.cur === 0 ? (S.mateTurn ? S.p[0].mate.name : S.p[0].name) : S.p[1].name; z._vis = S.visit; } } catch (x) {}
      return r; }; }
  // the board redraws after every dart too (bust and checkout flags change mid-visit)
  if (typeof land === 'function') { const _ld2 = land; land = function () { const r = _ld2.apply(this, arguments); try { if (S && S.s4) emit(); } catch (x) {} return r; }; }
  function emit() { let v = null; try { v = view(); window.dispatchEvent(new CustomEvent('tops:s4board', { detail: v })); } catch (x) {} chip(v); }
  /* until Experience's scoreboards land: one small chip so a sets match shows the set score (and a pairs match who's throwing). Fixed, top
     centre, under the game's own scoreboard; gone outside an S4 format match */
  function chip(v) { try { if (window.TOPS_S4BOARDS) { board(null); const c0 = document.getElementById('s4Chip'); if (c0) c0.hidden = true; return; }   // Experience's boards are up (tc/s4boards.js): no stand-in
      let el = document.getElementById('s4Chip');
      if (!v || v.over || !['cricket', 'killer'].includes(v.format)) board(null);
      if (!v || v.over || !['sets', 'pairs', 'cricket', 'killer'].includes(v.format)) { if (el) el.hidden = true; return; }
      if (!el) { el = document.createElement('div'); el.id = 's4Chip'; el.setAttribute('role', 'status');
        el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 64px);z-index:30;pointer-events:none;background:rgba(16,17,21,.88);color:#f4f2ee;border:1px solid #2b2d34;border-radius:999px;padding:5px 12px;font:700 12px/1.2 Inter,system-ui,sans-serif;letter-spacing:.3px;white-space:nowrap';
        document.body.appendChild(el); }
      el.hidden = false;
      if (v.format === 'cricket' || v.format === 'killer') { el.hidden = true; board(v); return; }
      el.textContent = v.format === 'sets' ? `Set ${v.setNo} · Sets ${v.sides[0].sets}–${v.sides[1].sets} · first to ${v.setsToWin}` : (v.on ? `${v.on} to throw` + (v.rotation && v.rotation[1] ? ` · ${v.rotation[1].name} next` : '') : ''); } catch (x) {} }
  /* a temporary format board for Cricket and Killer (ChatGPT P1-4: you can't play cricket without seeing what the other side has closed, or
     killer without everyone's double, lives and killer status). Experience's scoreboards replace it; it reads only view(). */
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MK = ['·', '/', '×', '⊗'];
  function board(v) { try { let el = document.getElementById('s4Board');
      if (!v) { if (el) el.hidden = true; return; }
      if (!el) { el = document.createElement('div'); el.id = 's4Board'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
        const st = document.createElement('style'); st.textContent = '#s4Board{position:fixed;left:0;right:0;margin:0 auto;width:max-content;top:calc(env(safe-area-inset-top,0px) + 60px);z-index:30;pointer-events:none;background:rgba(16,17,21,.9);color:#f4f2ee;border:1px solid #2b2d34;border-radius:10px;padding:5px 8px;font:600 12px/1.25 Inter,system-ui,sans-serif;max-width:calc(100vw - 16px);box-sizing:border-box}'
          + '#s4Board table{border-collapse:collapse}#s4Board td{padding:1px 4px;text-align:center;white-space:nowrap}#s4Board .b4nm{text-align:left;max-width:64px;overflow:hidden;text-overflow:ellipsis;font-weight:700}#s4Board .b4s4pt{font-weight:800;font-variant-numeric:tabular-nums}'
          + '#s4Board .b4n td{color:#9aa0a8;font-weight:700}#s4Board .b4dead{opacity:.35;text-decoration:line-through}#s4Board .b4mine{color:#c8f05a}#s4Board .b4on .b4nm{color:#c8f05a}#s4Board .b4ft{color:#9aa0a8;font-size:11px;text-align:center;margin-top:2px}'
          + '#s4Board .b4kp{display:flex;gap:6px}#s4Board .b4kp>div{min-width:58px;text-align:center;padding:2px 3px;border-radius:6px}#s4Board .b4kp .b4on{outline:1px solid #c8f05a}#s4Board .b4kp .b4out{opacity:.4}#s4Board .b4kp b{display:block;max-width:64px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#s4Board .b4tag{font-size:10px;letter-spacing:.4px}#s4Board .b4K{color:#ff6a4d}#s4Board .b4tgt{background:rgba(255,106,77,.16)}';
        document.head.appendChild(st); document.body.appendChild(el); }
      el.hidden = false;
      /* off the dartboard: just under the board pane (below the heart-rate chip), over the pub scene, where it never hides a bed you aim at */
      try { const hr = document.getElementById('hr'), r = hr && hr.getBoundingClientRect(); el.style.top = r && r.bottom > 0 ? Math.round(r.bottom + 14) + 'px' : ''; } catch (x) {}
      if (v.format === 'cricket') { const [a, b] = v.sides, row = (sd, i) => `<tr class="${sd.on ? 'b4on' : ''}"><td class="b4nm">${esc(i ? sd.name.split(' ')[0] : 'You')}</td><td class="b4s4pt">${sd.points}</td>` + sd.marks.map((m, j) => `<td class="${v.open[j].dead ? 'b4dead' : (i ? v.open[j].theirs : v.open[j].mine) ? 'b4mine' : ''}">${MK[m]}</td>`).join('') + `<td>${sd.legs}</td></tr>`;
        const sc = v.open.filter(x => x.mine).map(x => x.n === 25 ? 'Bull' : x.n), th = v.open.filter(x => x.theirs).map(x => x.n === 25 ? 'Bull' : x.n);
        el.innerHTML = `<table>${row(a, 0)}<tr class="b4n"><td>Cricket</td><td>pts</td>${v.numbers.map(n => `<td>${n === 'Bull' ? 'B' : n}</td>`).join('')}<td>legs</td></tr>${row(b, 1)}</table>`
          + `<div class="b4ft">First to ${v.legsToWin}` + (sc.length ? ` · you score on ${sc.join(', ')}` : '') + (th.length ? ` · ${esc(b.name.split(' ')[0])} scores on ${th.join(', ')}` : '') + '</div>'; return; }
      const left = v.players.filter(p => !p.out).length;
      el.innerHTML = `<div class="b4kp">` + v.players.map((p, i) => `<div class="${p.on ? 'b4on' : ''} ${p.out ? 'b4out' : ''} ${p.target ? 'b4tgt' : ''}"><b>${esc(i ? p.name.split(' ')[0] : 'You')}</b>D${p.number}<br>${p.out ? 'OUT' : '♥'.repeat(p.lives) + '<span style="opacity:.3">' + '♥'.repeat(Math.max(0, v.lives - p.lives)) + '</span>'}<br><span class="b4tag ${p.killer && !p.out ? 'b4K' : ''}">${p.out ? '' : p.killer ? 'KILLER' : 'hit D' + p.number}</span></div>`).join('') + '</div>'
        + `<div class="b4ft">Killer · ${left} left` + (v.flag ? ` · ${esc(v.flag.who.split(' ')[0])} ${v.flag.kind === 'out' ? 'is out' : 'is a killer'}` : '') + '</div>'; } catch (x) {} }
  // any menu screen over the match (after-match, quit to the hub) hides the board and the chip
  if (typeof showScreen === 'function') { const _ss = showScreen; showScreen = function (id) { const r = _ss.apply(this, arguments); if (id) { try { board(null); const c = document.getElementById('s4Chip'); if (c) c.hidden = true; } catch (x) {} } return r; }; }
  window.TOPS_S4MATCH = { view, board, PARTNER_WC: WC_PARTNER, installs: (window.TOPS_S4MATCH && window.TOPS_S4MATCH.installs || 0) + 1 };
})();
