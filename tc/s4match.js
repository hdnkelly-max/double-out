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
    if (f.sets) { s4.sets = { toWin: f.sets, legs: f.legs, won: [0, 0], total: [0, 0], prev: [0, 0], setNo: 1, legInSet: 1, starter: 0, log: [] }; o.legs = 99; }
    else if (f.legs) o.legs = 2 * f.legs - 1;
    if (f.pairs) { const pt = partnerFor(e, k), pool = (typeof AINAMES !== 'undefined' && AINAMES[Math.min(AINAMES.length - 1, k.level)]) || [];
      const a = opts.oppName, b = pick(pool, e.id + '|' + k.week + '|' + (k.live && k.live.round), a);
      const avgA = opts.oppAvg + 1, avgB = opts.oppAvg - 1;   // the opposing pair: fixed one point either side of the event's average
      Object.assign(o, { pairs: true, mateName: pt.name, mateAvg: pt.avg, oppName: a, oppAvg: avgA, myTeam: e.id === 'wc_pairs' ? 'New Zealand' : 'Kauri Arms', oppTeam: e.id === 'wc_pairs' ? 'The opposition' : 'The RSA' });
      s4.pair = { names: [a, b], avgs: [avgA, avgB], partner: pt }; }
    const r = _bm.call(this, o);
    try { if (S) { S.s4 = s4; if (s4.pair) { const p1 = S.p[1]; s4.pair.looks = [p1.look, Object.assign({}, typeof lookFor === 'function' ? lookFor(s4.pair.names[1]) : p1.look)];
      s4.pair.sig = [p1.sigma, typeof sigmaFor === 'function' ? sigmaFor(s4.pair.avgs[1]) : p1.sigma]; p1.disp = s4.pair.names.join(' & '); } } } catch (x) {}
    emit(); return r; };

  // the opposing seat alternates between its two players, visit by visit (the game counts S.oppVisit up as the visit starts)
  const _st = startTurn;
  startTurn = function () {
    try { if (S && S.s4 && S.s4.pair && S.cur === 1 && !S.done) { const i = ((S.oppVisit || 0) + 1) % 2 === 1 ? 0 : 1, p1 = S.p[1], P = S.s4.pair;
      p1.name = P.names[i]; p1.look = P.looks[i] || p1.look; p1.sigma = P.sig[i]; P.on = i; } } catch (x) {}
    const r = _st.apply(this, arguments); emit(); return r; };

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

  // live scoreboard model (the x01View shape) + an event the scoreboard listens to
  function view() {
    if (!S || !S.s4) return null; const z = S.s4, sets = z.sets, me = S.p[0], op = S.p[1], pair = z.pair;
    const on = S.done ? null : S.cur === 0 ? (S.mateTurn ? me.mate.name : me.name) : op.name;
    const sideAvg = p => p.darts ? +(p.pts / p.darts * 3).toFixed(2) : 0;
    const winsSet = i => sets ? S.p[i].legs === sets.legs - 1 : false, winsMatch = i => sets ? winsSet(i) && sets.won[i] === sets.toWin - 1 : S.p[i].legs === Math.ceil(S.bestOf / 2) - 1;
    const rem = S.p[S.cur] ? S.p[S.cur].score : 0, outable = rem >= 2 && rem <= 170 && ![169, 168, 166, 165, 163, 162, 159].includes(rem);
    let rot = null; if (pair) { const youNext = ((S.sideVisit || 0) % 2 === 0), oppI = pair.on == null ? 0 : pair.on, mine = [me.name, me.mate.name], theirs = pair.names;
      const a = S.cur === 0 ? (S.mateTurn ? 1 : 0) : (youNext ? 0 : 1), b = S.cur === 1 ? oppI : ((S.oppVisit || 0) % 2 === 0 ? 0 : 1);
      rot = S.cur === 0 ? [mine[a], theirs[b], mine[1 - a], theirs[1 - b]] : [theirs[b], mine[a], theirs[1 - b], mine[1 - a]];
      rot = rot.map((n, i) => ({ name: n, on: i === 0, next: i === 1 })); }
    return { format: pair ? 'pairs' : sets ? 'sets' : 'legs', id: z.id,
      sides: [0, 1].map(i => ({ name: i === 0 ? (pair ? me.name + ' + ' + me.mate.name : me.name) : (pair ? pair.names.join(' + ') : op.name), score: S.p[i].score, avg: sideAvg(S.p[i]), legs: S.p[i].legs, sets: sets ? sets.won[i] : 0, on: S.cur === i && !S.done })),
      legsToWin: sets ? sets.legs : Math.ceil(S.bestOf / 2), setsToWin: sets ? sets.toWin : 0, setNo: sets ? sets.setNo : 0, rotation: rot,
      flag: !S.done && outable ? { kind: winsMatch(S.cur) ? 'match' : winsSet(S.cur) ? 'set' : 'leg', who: on, remaining: rem, route: null } : null,
      on, over: !!S.done }; }
  function emit() { let v = null; try { v = view(); window.dispatchEvent(new CustomEvent('tops:s4board', { detail: v })); } catch (x) {} chip(v); }
  /* until Experience's scoreboards land: one small chip so a sets match shows the set score (and a pairs match who's throwing). Fixed, top
     centre, under the game's own scoreboard; gone outside an S4 format match */
  function chip(v) { try { let el = document.getElementById('s4Chip');
      if (!v || v.over || (v.format !== 'sets' && v.format !== 'pairs')) { if (el) el.hidden = true; return; }
      if (!el) { el = document.createElement('div'); el.id = 's4Chip'; el.setAttribute('role', 'status');
        el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 64px);z-index:30;pointer-events:none;background:rgba(16,17,21,.88);color:#f4f2ee;border:1px solid #2b2d34;border-radius:999px;padding:5px 12px;font:700 12px/1.2 Inter,system-ui,sans-serif;letter-spacing:.3px;white-space:nowrap';
        document.body.appendChild(el); }
      el.hidden = false;
      el.textContent = v.format === 'sets' ? `Set ${v.setNo} · Sets ${v.sides[0].sets}–${v.sides[1].sets} · first to ${v.setsToWin}` : (v.on ? `${v.on} to throw` + (v.rotation && v.rotation[1] ? ` · ${v.rotation[1].name} next` : '') : ''); } catch (x) {} }
  window.TOPS_S4MATCH = { view, PARTNER_WC: WC_PARTNER, installs: (window.TOPS_S4MATCH && window.TOPS_S4MATCH.installs || 0) + 1 };
})();
