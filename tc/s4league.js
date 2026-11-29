/* TOPS Season 4 · PREMIER LEAGUE NIGHTS as a real league (Career rules; Engine draws Experience's 'league' board). ?s4=1 only.
   At the Palace, Premier League nights run every fortnight from week 6 to week 21: eight nights. You and seven of the best play an
   eight-player knockout each night (quarter, semi, final, first to 6); league points by the night's finish (winner 5, runner-up 3,
   semi 2, quarter 0: tc/formats.js league); the table seeds the next night's draw (1 v 8, 4 v 5, 2 v 7, 3 v 6). After night 8 the top
   four play the play-offs in week 22 (tc/circuit.js pl_playoffs, only on the calendar for you if you're top four: c.pl.top4).
   - The league: made at your first Premier League night of the year (seeded, in the save): you + the Palace names, a fixed spread of
     averages around the Circuit's Premier League field (never the player's).
   - Your matches: the game's own, against the opponent the night's bracket gives you (the Circuit's name is swapped for it).
   - Everyone else's: decided as your night reaches them (seeded per night and pair; legs by tc/tab.js's leg model from the averages),
     so the bracket is always complete and the same on a reload. A night you miss is played without you (you score 0 that night).
   - The play-offs: if you're in them, you play them (Circuit event); if not, they're decided when the last league night ends; if you're
     in them and don't play (week 22 goes by), they go on without you (your semi is a walkover). A new year starts a fresh league and
     keeps the old one's champion and your place in k.plHistory.
   TOPS_S4LEAGUE.view() = the 'league' board's view (tc/boards.js leagueView), with ▲▼ moves against the table before the last night. */
(function () {
  'use strict';
  if (!window.TOPS_S4FLAG || !window.TOPS_FORMATS) return;
  const F = window.TOPS_FORMATS, CI = () => window.TOPS_CIRCUIT, K = () => { try { const c = career(); return c && c.circuit; } catch (e) { return null; } };
  const FIRST = 6, NIGHTS = 8;   // weeks 6-21, a night a fortnight (each night's window is two weeks)
  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const rngOf = seed => { let x = hash(seed) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const pLeg = (a, b) => window.TOPS_TAB_RULES ? TOPS_TAB_RULES.pLeg(a, b) : 1 / (1 + Math.exp(-(a - b) / 20));
  const shifted = raw => { try { return window.TOPS_OPP_SHIFT ? TOPS_OPP_SHIFT(raw, 6) : raw; } catch (e) { return raw; } };
  const seasonOf = wk => Math.floor((wk - 1) / 52), nightOf = wk => Math.floor(((wk - 1) % 52 + 1 - FIRST) / 2);
  const me = () => (typeof save !== 'undefined' && save.name) || 'You';
  function league(k, make) {
    const s = seasonOf(k.week); if (k.pl && k.pl.season === s) { catchUp(k, k.pl); resolveLate(k, k.pl); return k.pl; }   // nights gone by are played; a missed play-off goes on
    if (k.pl && k.pl.season !== s) { finishSeason(k, k.pl); } if (!make) return null;
    const rnd = rngOf('pl|' + s + '|' + k.week), pool = []; for (const lv of [6, 5, 4]) ((typeof AINAMES !== 'undefined' && AINAMES[lv]) || []).forEach(n => { if (n !== me() && !pool.includes(n)) pool.push(n); });
    while (pool.length < 7) pool.push('Pro ' + (pool.length + 1));
    const names = pool.slice(0, 4); const rest = pool.slice(4); while (names.length < 7) names.push(rest.splice(Math.floor(rnd() * rest.length), 1)[0]);
    const e = CI().eventOf('pl_night'), raw = CI().oppAvg(6, 0, 3, e.field || 0), avgs = [null].concat([3, 2, 1, 0, -1, -2, -3].map(d => raw + d));
    k.pl = { season: s, players: [me()].concat(names), avgs, L: F.league({ players: [me()].concat(names), nights: NIGHTS, playoff: 4 }), night: {}, prev: null, top4: false, legs: (e.format && e.format.legs) || 6 };
    return k.pl; }
  // a match between two others, first to `legs` (seeded): [legs a, legs b]
  function sim(P, a, b, seed, legs) { const rnd = rngOf(seed), p = pLeg(shifted(P.avgs[a]), shifted(P.avgs[b])); let x = 0, y = 0; while (x < legs && y < legs) { if (rnd() < p) x++; else y++; } return [x, y]; }
  // tonight's bracket (draw by the table), filled as far as it's known: qf[4] = [a, b, winner, legs a, legs b], sf[2], f
  function bracket(P, n) { const B = P.night[n] || (P.night[n] = { draw: F.leagueDraw(P.L), qf: [null, null, null, null], sf: [null, null], f: null, done: false }); return B; }
  const play = (P, n, a, b, tag) => { if (a === 0 || b === 0) return null; const [x, y] = sim(P, a, b, P.season + '|' + n + '|' + tag + '|' + a + 'v' + b, P.legs); return [a, b, x > y ? a : b, x, y]; };
  // your opponent for a round of tonight (QF, SF, F), deciding the other matches it depends on
  function oppFor(P, n, round) { const B = bracket(P, n), mi = B.draw.findIndex(([a, b]) => a === 0 || b === 0); if (mi < 0) return null;
    if (round === 'QF') { const [a, b] = B.draw[mi]; return a === 0 ? b : a; }
    const sib = mi ^ 1; if (!B.qf[sib]) B.qf[sib] = play(P, n, B.draw[sib][0], B.draw[sib][1], 'qf');
    if (round === 'SF') return B.qf[sib][2];
    const oh = mi < 2 ? [2, 3] : [0, 1]; oh.forEach(i => { if (!B.qf[i]) B.qf[i] = play(P, n, B.draw[i][0], B.draw[i][1], 'qf'); });
    const si = mi < 2 ? 1 : 0; if (!B.sf[si]) B.sf[si] = play(P, n, B.qf[oh[0]][2], B.qf[oh[1]][2], 'sf'); return B.sf[si][2]; }
  // the night is over for you: complete the bracket and score it into the league
  function finishNight(P, n, myResults) {
    const B = bracket(P, n); if (B.done) return; const mi = B.draw.findIndex(([a, b]) => a === 0 || b === 0);
    const legs = P.players.map(() => 0), fin = {};
    // your matches (as played) go into the bracket first; a missed night = you lose your quarter-final 0-6 (a no-show)
    const R = myResults || []; const qfOpp = B.draw[mi][0] === 0 ? B.draw[mi][1] : B.draw[mi][0];
    if (!R.length) B.qf[mi] = [0, qfOpp, qfOpp, 0, P.legs];
    R.forEach(r => { const row = [0, r.opp, r.won ? 0 : r.opp, r.lg[0], r.lg[1]]; if (r.round === 'QF') B.qf[mi] = row; else if (r.round === 'SF') B.sf[mi < 2 ? 0 : 1] = row; else if (r.round === 'F') B.f = row; });
    for (let i = 0; i < 4; i++) if (!B.qf[i]) B.qf[i] = play(P, n, B.draw[i][0], B.draw[i][1], 'qf');
    for (let s2 = 0; s2 < 2; s2++) if (!B.sf[s2]) B.sf[s2] = play(P, n, B.qf[2 * s2][2], B.qf[2 * s2 + 1][2], 'sf');
    if (!B.f) B.f = play(P, n, B.sf[0][2], B.sf[1][2], 'f') || [B.sf[0][2], B.sf[1][2], B.sf[0][2], P.legs, 0];
    const add = row => { legs[row[0]] += row[3]; legs[row[1]] += row[4]; };
    B.qf.forEach(row => { add(row); const lo = row[2] === row[0] ? row[1] : row[0]; fin[lo] = 'QF'; }); B.sf.forEach(row => { add(row); const lo = row[2] === row[0] ? row[1] : row[0]; fin[lo] = 'SF'; });
    add(B.f); fin[B.f[2]] = 'W'; fin[B.f[2] === B.f[0] ? B.f[1] : B.f[0]] = 'F';
    P.prev = F.leagueTable(P.L).map(r => ({ i: r.i, pos: r.pos })); const r = F.leagueNight(P.L, fin, legs); B.done = true; B.fin = fin;
    if (P.L.playoff) { P.top4 = P.L.playoff.semis.some(sf => sf.includes(0)); if (!P.top4) playoffsWithout(P); }
    return r; }
  // a top-four player who doesn't play the play-offs (week 22 gone by): the play-offs go on without them (their semi is a walkover)
  function resolveLate(k, P) { if (!P.L.playoff || P.L.champion != null) return; const wk = (k.week - 1) % 52 + 1; if (wk <= 22 && seasonOf(k.week) === P.season) return; if (k.live && k.live.id === 'pl_playoffs') return; playoffsWithout(P); }
  // a new year: the old league's final word goes into the history (the champion, your place), then a fresh league
  function finishSeason(k, P) { try { catchUpAll(P); resolveLate(k, P); if (P.L.champion == null) playoffsWithout(P); const t = F.leagueTable(P.L); k.plHistory = (k.plHistory || []).concat({ season: P.season, champion: P.players[P.L.champion], you: t.findIndex(r => r.i === 0) + 1, pts: P.L.pts[0] }).slice(-10); } catch (e) {} }
  function catchUpAll(P) { for (let i = 0; i < NIGHTS; i++) if (!(P.night[i] && P.night[i].done)) finishNight(P, i, null); }
  function playoffsWithout(P) { if (P.L.champion != null || !P.L.playoff) return; const sw = P.L.playoff.semis.map((sf, i) => sf.includes(0) ? sf.find(x => x !== 0) : (i === P.L.playoff.semis.findIndex(x => !x.includes(0)) && P.poOther ? P.poOther[2] : play(P, 'po', sf[0], sf[1], 'po' + i)[2])); const f = play(P, 'po', sw[0], sw[1], 'pof'); F.leaguePlayoff(P.L, sw, f[2]); }
  // nights whose window has passed without you are played without you
  function catchUp(k, P) { const n = nightOf(k.week); for (let i = 0; i < Math.min(n, NIGHTS); i++) if (!(P.night[i] && P.night[i].done)) finishNight(P, i, null); }
  const live = k => k && k.live && (k.live.id === 'pl_night' || k.live.id === 'pl_playoffs');
  // your opponents: the bracket's (league nights) or the play-off draw's
  if (typeof beginMatch === 'function') { const _bm = beginMatch; beginMatch = function (opts) {
    try { const k = K(); if (opts && opts.circuit && live(k)) { const P = league(k, true); catchUp(k, P); const rd = k.live.rounds[k.live.round]; let oi = null;
        if (k.live.id === 'pl_night') oi = oppFor(P, nightOf(k.week), rd);
        else if (P.L.playoff) { const sf = P.L.playoff.semis.find(x => x.includes(0)); if (rd === 'SF' && sf) oi = sf[0] === 0 ? sf[1] : sf[0]; else if (rd === 'F') { const other = P.L.playoff.semis.find(x => !x.includes(0)); P.poOther = P.poOther || play(P, 'po', other[0], other[1], 'po-other'); oi = P.poOther[2]; } }
        if (oi != null) opts = Object.assign({}, opts, { oppName: P.players[oi], oppKey: P.players[oi], oppAvg: P.avgs[oi] }); } } catch (x) { console.warn('s4 league', x); }
    return _bm.call(this, opts); }; }
  // after your match: note it; when your night (or the play-offs) ends, score it
  if (typeof careerAfterMatch === 'function') { const _cam = careerAfterMatch; careerAfterMatch = function () {
    const k0 = K(), s0 = typeof S !== 'undefined' ? S : null; let note = null;
    try { if (s0 && s0.s3 && !s0.practice && live(k0) && !s0._plRec) { s0._plRec = 1; const P = league(k0, true), rd = k0.live.rounds[k0.live.round], opp = P.players.indexOf(s0.p[1].name);
        note = { id: k0.live.id, n: nightOf(k0.week), P, row: { round: rd, opp: opp < 0 ? null : opp, won: !!s0.won, lg: [s0.p[0].legs | 0, s0.p[1].legs | 0] } }; (P.mine = P.mine || {})[note.n] = (P.mine[note.n] || []).concat(note.row); } } catch (e) { console.warn('s4 league', e); }
    const r = _cam.apply(this, arguments);
    try { const k = K(); if (note && k && !live(k)) { const P = note.P;
        if (note.id === 'pl_night') finishNight(P, note.n, (P.mine[note.n] || []).filter(x => x.opp != null));
        else if (P.L.playoff && P.L.champion == null) { const mine = P.mine[note.n] || []; const sf = P.L.playoff.semis.findIndex(x => x.includes(0)), other = 1 - sf, oth = P.poOther || play(P, 'po', P.L.playoff.semis[other][0], P.L.playoff.semis[other][1], 'po-other');
          const semiW = []; semiW[sf] = mine[0] && mine[0].won ? 0 : (mine[0] ? mine[0].opp : P.L.playoff.semis[sf].find(x => x !== 0)); semiW[other] = oth[2];
          const fin = mine.find(x => x.round === 'F'); F.leaguePlayoff(P.L, semiW, fin ? (fin.won ? 0 : fin.opp) : play(P, 'po', semiW[0], semiW[1], 'pof')[2]); /* out in the semi: the final is played without you */ } } } catch (e) { console.warn('s4 league', e); }
    try { window.dispatchEvent(new CustomEvent('tops:s4league', { detail: view() })); } catch (e) {}
    return r; }; }
  // the Circuit's opponent shown on screens is the bracket's
  if (window.TOPS_S3 && TOPS_S3.view) { const _v = TOPS_S3.view; TOPS_S3.view = function () { const v = _v.apply(this, arguments); try { const k = K(); if (v && v.live && v.live.opp && k && k.live && k.live.id === 'pl_night') { const P = league(k, true); catchUp(k, P); const oi = oppFor(P, nightOf(k.week), k.live.rounds[k.live.round]); if (oi != null) v.live.opp = Object.assign({}, v.live.opp, { name: P.players[oi], avg: P.avgs[oi] }); } } catch (e) {} return v; }; }
  function view() { const k = K(); const P = k && league(k, false); if (!P) return null; const v = TOPS_BOARDS && TOPS_BOARDS.leagueView ? TOPS_BOARDS.leagueView(P.L, F, P.prev, { title: 'Premier League', sub: P.L.night >= NIGHTS ? (P.L.champion != null ? 'Season over' : 'Play-offs · week 22 · top 4') : 'Night ' + Math.min(P.L.night + 1, NIGHTS) + ' of ' + NIGHTS + ' · top 4 play off' }) : null; if (v) v.me = P.players[0]; return v; }
  window.TOPS_S4LEAGUE = { view, league: () => { const k = K(); return k ? league(k, live(k)) : null; }, history: () => ((K() || {}).plHistory || []).slice(), _finishNight: finishNight, _nightOf: nightOf, NIGHTS };
})();
