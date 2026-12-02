/* TOPS Season 4 · GROUP STAGES as real round robins (Career rules; Engine draws the table with Experience's 'group' board). ?s4=1 only.
   The Opens (groupko events) and the Grand Slam open with a group of four: you and three others, everyone plays everyone once, the top
   two go through on the table (tc/formats.js group: 2 points a win, then leg difference, legs won, head-to-head, seed). The Circuit
   (tc/circuit.js, S4) plays all three of your group games and reads the table's verdict from lv.gThrough before the third result.
   - The group: drawn once per event from the level's names (seeded by the event and week: the same on a reload); everyone's average is
     the Circuit's field for that round, a fixed point or two apart by seed (never the player's).
   - Your games: the game's own matches, against your fixture in each round (the Circuit's opponent name is swapped for it).
   - Their games: the other fixture each round, decided when yours is (seeded; legs by the TAB's leg model, tc/tab.js pLeg, from the two
     averages), so the table is complete after every round and the same on a reload.
   TOPS_S4GROUP.view() = the 'group' board's view (tc/formats.js groupView + the event name); a 'tops:s4group' event fires after each of
   your group games. */
(function () {
  'use strict';
  if (!window.TOPS_S4FLAG || !window.TOPS_FORMATS) return;
  const F = window.TOPS_FORMATS, CI = () => window.TOPS_CIRCUIT, K = () => { try { const c = career(); return c && c.circuit; } catch (e) { return null; } };
  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const rngOf = seed => { let x = hash(seed) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const inGroup = k => !!(k && k.live && k.live.rounds[k.live.round] === 'G' && CI() && CI().isS4());
  const pLeg = (a, b) => window.TOPS_TAB_RULES ? TOPS_TAB_RULES.pLeg(a, b) : 1 / (1 + Math.exp(-(a - b) / 20));
  const shifted = (raw, tier) => { try { return window.TOPS_OPP_SHIFT ? TOPS_OPP_SHIFT(raw, tier) : raw; } catch (e) { return raw; } };
  // the group for the live event (made once, kept in the save)
  function group(k) {
    if (!inGroup(k)) return k && k.live && k.live.grp ? k.live.grp : null; const lv = k.live; if (lv.grp) return lv.grp;
    const e = CI().eventOf(lv.id), o = CI().nextOpp(k), me = (typeof save !== 'undefined' && save.name) || 'You', rnd = rngOf(lv.id + '|' + k.week + '|grp');
    const pool = []; for (let d = 0; d < 3; d++) { const p = (typeof AINAMES !== 'undefined' && AINAMES[Math.max(0, Math.min(AINAMES.length - 1, k.level - d))]) || []; p.forEach(n => { if (n !== me && !pool.includes(n)) pool.push(n); }); }
    while (pool.length < 3) pool.push('Qualifier ' + (pool.length + 1));
    /* FIELD: the whole level field (not the first 8 names), three different faces where the models allow */
    const FLD = window.TOPS_FIELD ? TOPS_FIELD(k.level).filter(n => n !== me) : null; const names = []; const p2 = FLD && FLD.length >= 3 ? FLD : pool.slice(0, Math.max(3, Math.min(pool.length, 8)));
    const MD = n => { try { return typeof V !== 'undefined' && V.oppModel ? V.oppModel(n) : ''; } catch (e) { return ''; } }, um = new Set();
    while (names.length < 3) { let i = Math.floor(rnd() * p2.length); for (let t = 0; t < p2.length && um.has(MD(p2[i])); t++) i = (i + 1) % p2.length; um.add(MD(p2[i])); names.push(p2.splice(i, 1)[0]); }
    const avgs = [null, o.avg + 2, o.avg, o.avg - 2];   // a fixed spread around the field by seed
    const legs = Math.ceil((o.legs || 3) / 2);
    if (k.grpLast) delete k.grpLast;
    lv.grp = { players: [me].concat(names), avgs, tier: o.tier != null ? o.tier : k.level, legs, g: F.group({ players: [me].concat(names), advance: 2, legs }), title: e.n }; return lv.grp; }
  const myFixture = G => { const rd = G.g.rounds[G.g.round]; if (!rd) return null; const fx = rd.find(([a, b]) => a === 0 || b === 0); return fx ? (fx[0] === 0 ? fx[1] : fx[0]) : null; };
  // a game between two others: legs to `legs`, by the leg model from their averages as the game throws them (seeded per fixture)
  function simFixture(G, a, b, seed) { const rnd = rngOf(seed), pa = pLeg(shifted(G.avgs[a], G.tier), shifted(G.avgs[b], G.tier)); let x = 0, y = 0; while (x < G.legs && y < G.legs) { if (rnd() < pa) x++; else y++; } return [x, y]; }
  // your group game: the opponent is your fixture this round
  if (typeof beginMatch === 'function') { const _bm = beginMatch; beginMatch = function (opts) {
    try { const k = K(); if (opts && opts.circuit && opts.mode === 'career' && inGroup(k)) { const G = group(k), oi = myFixture(G); if (oi != null) { const nm = G.players[oi]; opts = Object.assign({}, opts, { oppName: nm, oppKey: nm, oppAvg: G.avgs[oi] }); } } } catch (x) {}
    return _bm.call(this, opts); }; }
  // after your game (before the Circuit takes the result): the table takes your score and the round's other game; after the third,
  // the Circuit is told whether the table puts you through
  if (typeof careerAfterMatch === 'function') { const _cam = careerAfterMatch; careerAfterMatch = function () {
    try { const k = K(), s0 = typeof S !== 'undefined' ? S : null; if (s0 && s0.s3 && !s0.practice && inGroup(k) && !s0._grpRec) { s0._grpRec = 1; const G = group(k), oi = myFixture(G);
        if (oi != null) { const la = s0.p[0].legs | 0, lb = s0.p[1].legs | 0, n = G.legs; F.groupResult(G.g, 0, oi, s0.won ? n : Math.min(la, n - 1), s0.won ? Math.min(lb, n - 1) : n);   // the winner has n
          (G.g.rounds.find(r => r.some(([a, b]) => (a === 0 && b === oi) || (a === oi && b === 0))) || []).forEach(([a, b]) => { if (a === 0 || b === 0) return; if (G.g.results.some(q => (q.a === a && q.b === b) || (q.a === b && q.b === a))) return;
            const [x, y] = API._sim(G, a, b, k.live.id + '|' + k.week + '|' + a + 'v' + b); F.groupResult(G.g, a, b, x, y); });
          if (G.g.round >= G.g.rounds.length) { const t = F.groupTable(G.g); k.live.gThrough = t.findIndex(r => r.i === 0) < 2; G.done = true; G.through = k.live.gThrough; } } } } catch (e) { console.warn('s4 group', e); }
    const k0 = K(), G0 = k0 && k0.live && k0.live.grp;
    const r = _cam.apply(this, arguments);
    try { const k = K(); if (G0 && k && (!k.live || k.live.grp !== G0)) k.grpLast = G0; } catch (e) {}   // out in the groups (or the event is over): keep the final table to show
    try { window.dispatchEvent(new CustomEvent('tops:s4group', { detail: view() })); } catch (e) {}
    return r; }; }
  // the Circuit screen and the TAB show your fixture, not the Circuit's name
  if (window.TOPS_S3 && TOPS_S3.view) { const _v = TOPS_S3.view; TOPS_S3.view = function () { const v = _v.apply(this, arguments); try { const k = K(); if (v && v.live && v.live.opp && inGroup(k)) { const G = group(k), oi = myFixture(G); if (oi != null) v.live.opp = Object.assign({}, v.live.opp, { name: G.players[oi], avg: G.avgs[oi] }); } } catch (e) {} return v; }; }
  // the board's view: the table now (or the last group's final table while you're in the knockouts of the same event)
  function view() { const k = K(); const G = k && ((k.live && k.live.grp) || k.grpLast); if (!G) return null; const v = F.groupView(G.g, { title: G.title + ' · Group' });
    v.strip.sub = 'Top 2 go through · first to ' + G.legs + ' legs'; v.me = G.players[0]; return v; }
  const API = window.TOPS_S4GROUP = { view, group: () => group(K()), _sim: simFixture };   // _sim: tests may replace it to stage a table
})();
