// Season 5 launch (first written for Season 4) end to end (launch plan §5 s5-launch-e2e), production build, local Postgres only:
// a brand-new account starts Season 4 -> books tonight, places a TAB bet, plays the match to the end (the game's own endLeg), buys a home
// step -> reload: everything still there, from the server -> a second device signs in and adopts the cloud copy: the same career, bank,
// home, the settled bet, the result and the match log. Every save went through tops_save5_put; nothing in Season 3 changed.
// usage: TOPS_PG=postgres://... node tests/s5-launch-e2e.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s5launch.js')(dir, 'e2e'); const { ok, U } = H; const out = {};
  try {
    const own = await H.db({});
    const s3fp = async () => (await own.query(`select md5(coalesce(string_agg(user_id::text || data::text, '|' order by user_id), '')) h from public.tops_saves_s3`)).rows[0].h; const fp0 = await s3fp();
    const p = await H.open('prod', ''); await H.fake(p); const s = await H.signIn(p, U.u6);
    ok(s.ready && !!(await H.row(U.u6)), '1 a new account starts Season 4 (tops_init5)', s);
    // the career, tonight, a bet
    out.start = await p.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; save.name = 'Hayden'; try { $('login').hidden = true; } catch (e) {} V.walkOn = () => {};
      if (!career() || !career().circuit) newCareer(); const c = career(); c.bank = 400; c.circuit.week = 3; c.circuit.level = 0; persist();
      const bk = TOPS_S3.book('pub_night'); window.TOPS_TAB_SHUT = false; const q = TOPS_TAB.quote(); const st = q ? Math.min(10, q.stake.max) : 0; const bet = q ? TOPS_TAB.place(['match'], st) : { ok: false, why: 'no quote' };
      return { bk, bet, bank: career().bank, live: career().circuit.live && career().circuit.live.id }; });
    ok(out.start.bk && out.start.bk.ok && out.start.bet && out.start.bet.ok && out.start.live === 'pub_night', '2 booked tonight and placed a TAB bet', out.start);
    // play the match through the game's own end (a win)
    out.play = await p.evaluate(async () => { const W = ms => new Promise(r => setTimeout(r, ms)); TOPS_S3._playNow(); for (let i = 0; i < 80 && !(typeof S !== 'undefined' && S && S.p); i++) await W(100); if (S.bull) { S.bull = null; S.cur = 0; startTurn(); }
      const me = S.p[0], op = S.p[1], need = Math.ceil(S.bestOf / 2); Object.assign(me, { pts: 600, darts: 36, hf: 40, bestLeg: 18, t180: 0 }); Object.assign(op, { pts: 500, darts: 36 });
      S.log.push({ player: me.name, scoreBefore: 32, hit: 'D16', score: 32 }); me.legs = need; op.legs = 0; S.lastLegWinner = { name: me.disp || me.name, out: 32, darts: 18 }; endLeg(); await W(1500);
      const k = career().circuit; return { hist: k.history.length, live: k.live ? k.live.round : null, mlog: (k.mlog || []).length, bank: career().bank, bets: JSON.stringify(career().tab || k.tab || null).slice(0, 300) }; });
    ok(out.play.mlog >= 1 && (out.play.hist >= 1 || out.play.live != null), '3 the match was played and recorded (Circuit + match log)', out.play);
    // a home step
    out.home = await p.evaluate(() => { const c = career(); c.bank = Math.max(c.bank, 200); const r = TOPS_HOME.buyHome(c, 'flat'); persist(); return { r, tier: c.home && c.home.tier, bank: c.bank }; });
    ok(out.home.r.ok && out.home.tier === 1, '4 bought the next home step', out.home);
    await p.evaluate(() => TOPS_S4SAVE.pushNow()); const st = await H.settle(p); const row = await H.row(U.u6);
    const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x);
    const snapC = c => ({ bank: c.bank, tier: c.home && c.home.tier, hist: c.circuit.history.length, mlog: (c.circuit.mlog || []).length, live: canon(c.circuit.live || null), bets: canon({ b: c.circuit.bets || [], l: c.circuit.betlog || [] }) });
    const snap = d => snapC(d.career);
    const server = out.server = snap(row.data), local = await p.evaluate(() => (() => { const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x); const c = career(); return { bank: c.bank, tier: c.home && c.home.tier, hist: c.circuit.history.length, mlog: (c.circuit.mlog || []).length, live: canon(c.circuit.live || null), bets: canon({ b: c.circuit.bets || [], l: c.circuit.betlog || [] }) }; })());
    ok(!st.unsent && JSON.stringify(server) === JSON.stringify(local) && JSON.parse(server.bets).l.length === 1 && JSON.parse(server.bets).l[0].won === true, '5 the server has exactly what the device has (the bet, settled as a win, too)', { server, local });
    // reload: from the server
    await H.reload(p); await H.fake(p); await H.signIn(p, U.u6); await H.settle(p);
    const re = await p.evaluate(() => Object.assign((() => { const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x); const c = career(); return { bank: c.bank, tier: c.home && c.home.tier, hist: c.circuit.history.length, mlog: (c.circuit.mlog || []).length, live: canon(c.circuit.live || null), bets: canon({ b: c.circuit.bets || [], l: c.circuit.betlog || [] }) }; })(), { base: save.base }));
    ok(JSON.stringify(Object.assign({}, re, { base: undefined })) === JSON.stringify(server) && re.base === (await H.row(U.u6)).sv, '6 a reload resumes everything', { re, server });
    // a second device adopts the cloud copy
    const p2 = await H.open('prod', ''); await H.fake(p2); await H.signIn(p2, U.u6); await H.settle(p2);
    const d2 = await p2.evaluate(() => Object.assign((() => { const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x); const c = career(); return { bank: c.bank, tier: c.home && c.home.tier, hist: c.circuit.history.length, mlog: (c.circuit.mlog || []).length, live: canon(c.circuit.live || null), bets: canon({ b: c.circuit.bets || [], l: c.circuit.betlog || [] }) }; })(), { key: TOPS_SAVE_NS.key }));
    ok(JSON.stringify(Object.assign({}, d2, { key: undefined })) === JSON.stringify(server) && d2.key === 'doubleout_s5:' + U.u6, '7 the second device adopts the cloud copy, on its own account slot', { d2, server });
    ok(!(await H.conflicts(U.u6)).length, '7 no conflict copies', (await H.conflicts(U.u6)).map(x => [x.reason, Object.keys(x.data).length, x.data.career && x.data.career.bank, x.data.name])); ok((await s3fp()) === fp0, '8 Season 3 unchanged');
  } catch (e) { return H.crash(e); }
  return H.done('end to end: a new account starts Season 4, books, bets, plays a match to the end, buys a home step; the server matches the device; a reload and a second device get it all back; no conflicts; Season 3 unchanged');
})();
