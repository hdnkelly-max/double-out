// Season 5 launch: OLD PHONES. The real client of both seasons against the real migrations (CI Postgres). The Season 4 game is the same page under Season 4's names
// (tests/_s5launch.js PAGES.old), as a tab left open or a phone that was offline still runs it.
//   1 a phone plays Season 4 online, then goes offline and plays on; Season 4 closes meanwhile. Its next save is refused, it says so, the progress stays on the phone
//   2 the same phone opens Season 5: a brand-new career at the pub in its own slot, same player and look (no earned card looks), last season's summary; no half-finished
//     Season 4 match is offered and no match hand-over runs; the progress Season 4 never got goes to the late box ONCE; the archive and the standings don't move
//   3 the old tab is still open beside it and keeps trying: nothing in Season 5 changes, on the server or on the phone, and Season 4 stays closed; its old cards don't come back
//   4 two phones on one account opening Season 5 at the same moment: one save, both on it
//   5 a slow first open: the career started before the server answered becomes the account's career, even when the reply to the first save is lost, and what was played since goes up
//   6 a signed-out Season 4 career: Season 5 starts fresh for the same player, the old career stays untouched on the phone
//   7 a page left from Season 4 can't start its match in the new season (the hand-over in the tab is dropped); a Season 5 hand-over is kept
// usage: TOPS_PG=postgres://... node tests/s5-launch-old.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s5launch.js')(dir, 'old'); const { ok, U } = H; const W = ms => new Promise(r => setTimeout(r, ms));
  try {
    const base = (name, lvl) => ({ sv: 3, season: 1, composure: 2, schema4: 1, born4: { from: 'none', at: 'x' }, name, look: { hair: 'frost', wear: { hat: 'wear_flatcap' } }, matches: 9, career: { tier: lvl, wins: 6, losses: 3, bank: 500, best: { leg: 18 }, circuit: { level: lvl, week: 9, bank: 500, history: [{ id: 'pub_night', fin: 'W' }], titles: [{ ev: 'pub_night', finish: 'W' }] } } });
    const own = await H.db({ s4saves: [[U.u1, base('Hayden', 3)], [U.u2, base('Gene', 1)]], launch: false }); const q = async (s, a) => (await own.query(s, a)).rows;
    const S4 = async () => (await q(`select md5(string_agg(t::text, '|' order by user_id)) h from public.tops_saves_s4 t`))[0].h;

    // 1
    const o = await H.open('old', ''); await H.fake(o); const so = await H.signIn(o, U.u1); const k0 = await o.evaluate(() => ({ key: TOPS_SAVE_NS.key, season: TOPS_LAUNCH.season, bank: career().bank })); ok(so.ready && k0.season === 4 && k0.key === 'doubleout_s4:' + U.u1 && k0.bank === 500, '1 the old game plays Season 4', { so, k0 });
    await o.evaluate(() => { save.tc = Object.assign(save.tc || {}, { own: { deano: 3 } }); career().bank = 640; persist(); return TOPS_S4SAVE.pushNow(); }); await H.settle(o); const sv4 = +(await q(`select sv from public.tops_saves_s4 where user_id = $1`, [U.u1]))[0].sv;
    await o.evaluate(() => { window.__fail.tops_save4_put = 99; career().bank = 777; persist(); TOPS_S4SAVE.pushNow(); localStorage.setItem(TOPS_SAVE_NS.key + ':live', JSON.stringify({ v: 1, t: Date.now(), opts: { oppName: 'Kev' }, p: [{ score: 40, legs: 0 }, { score: 60, legs: 0 }] })); }); await W(500);   // offline from here, mid-match
    await own.query(H.sql5('A_close_s4.sql')); await own.query(H.sql5('C0_cards_copy.sql')); await own.query(H.sql5('C_cards_reset.sql')); await own.query(`select public.tops_season_set('S5_ACTIVE', 'launch')`); const arch = await S4();
    const r1 = await o.evaluate(async () => { window.__fail.tops_save4_put = 0; const fl = []; const f0 = window.flash; window.flash = (a, b) => { fl.push(a); return f0 && f0(a, b); }; const r = await TOPS_S4SAVE.pushNow(); return { r, st: TOPS_S4SAVE.state(), local: JSON.parse(localStorage.getItem(TOPS_SAVE_NS.key)).career.bank, fl }; });
    ok(r1.r && r1.r.ok === false && r1.st.unsent && r1.st.paused && r1.local === 777 && r1.fl.length === 1 && await S4() === arch, '1 back online after the close: refused, told once, kept on the phone, the archive unmoved', r1);

    // 2
    const n = await H.tab(o, 'prod', ''); const boot = await n.evaluate(() => ({ key: TOPS_SAVE_NS.key, live: window.TOPS_LIVE_PENDING, bank: career() && career().bank, ready: TOPS_S4SAVE.active() }));
    ok(boot.key === 'doubleout_s5:' + U.u1 && !boot.live && boot.bank == null, '2 Season 5 opens on its own empty slot for the same account; no Season 4 match to resume', boot);
    await H.fake(n); const sn = await H.signIn(n, U.u1); await H.settle(n); const c = await n.evaluate(() => ({ name: save.name, look: save.look, sum: save.s4sum, born: save.born5, s4: [save.schema4, save.born4], lvl: career() && career().circuit && career().circuit.level, matches: save.matches, first: TOPS_LIVING.first().show })); const row = await H.row(U.u1);
    ok(sn.ready && row.sv >= 1 && c.name === 'Hayden' && c.look.hair === 'frost' && !c.look.wear && !c.lvl && !c.matches && c.sum && c.sum.level === 3 && c.born.from === 'archive' && !c.s4[0] && !c.s4[1] && c.first, '2 a brand-new career for the same player, with last season\'s summary', c);
    for (let i = 0; i < 40 && !(await q(`select 1 from public.tops_s4_late`)).length; i++) await W(250); await n.evaluate(() => TOPS_S4SAVE._lastSeason()); await W(500);
    const late = await q(`select user_id, data from public.tops_s4_late`); ok(late.length === 1 && late[0].user_id === U.u1 && late[0].data.career.bank === 777 && await S4() === arch, '2 the progress Season 4 never got is in the late box, once; the archive didn\'t move', late.length);
    const keys = await n.evaluate(uid => ({ slot: !!localStorage.getItem('doubleout_s4:' + uid), live: localStorage.getItem('doubleout_s4:' + uid + ':live') }), U.u1); ok(keys.slot && keys.live && !(await n.evaluate(() => localStorage.getItem(TOPS_SAVE_NS.key + ':live'))), '2 the old slot stays on the phone with everything in it; its half-finished match is not this season\'s', keys);
    await n.evaluate(() => { newCareer(); career().bank = 61; persist(); return TOPS_S4SAVE.pushNow(); }); await H.settle(n);

    // 3
    const before = await H.row(U.u1), slot5 = await n.evaluate(uid => localStorage.getItem('doubleout_s5:' + uid), U.u1);
    const t3 = await o.evaluate(async () => { career().bank = 9999; persist(); const a = await TOPS_S4SAVE.pushNow(); await TOPS_S4SAVE.pull(); try { await TC_API.sync(); } catch (e) {} await netSignedIn(NET.user); return { a, st: TOPS_S4SAVE.state(), bank: career().bank }; }); await W(800);
    const after = await H.row(U.u1); ok(t3.a.ok === false && after.sv === before.sv && JSON.stringify(after.data) === JSON.stringify(before.data) && await n.evaluate(uid => localStorage.getItem('doubleout_s5:' + uid), U.u1) === slot5 && await S4() === arch, '3 the old tab keeps trying: Season 5 is untouched on the server and on the phone, Season 4 stays closed', { t3, sv: [before.sv, after.sv] });
    const cards = await q(`select count(*)::int n from public.tc_owned`); ok(cards[0].n === 0, '3 the old collection didn\'t come back', cards);

    // 4
    const a = await H.open('prod', ''), b = await H.open('prod', ''); await H.fake(a); await H.fake(b); const [sa, sb] = await Promise.all([H.signIn(a, U.u2), H.signIn(b, U.u2)]); const ba = await a.evaluate(() => save.born5.at), bb = await b.evaluate(() => save.born5.at);
    ok(sa.ready && sb.ready && ba === bb && (await q(`select count(*)::int n from public.tops_saves_s5 where user_id = $1`, [U.u2]))[0].n === 1, '4 two phones at once: one save, both on it', { sa, sb, ba, bb });

    // 5
    const s = await H.open('prod', '', { tops_s5_who: U.u3 }); await H.fake(s);
    const s5 = await s.evaluate(async uid => { NET.pullLate = 1; save.authSeen = true; newCareer(); career().bank = 88; career().circuit.bank = 88; persist(); NET.pullLate = 0; window.__drop.tops_init5 = 1; await netSignedIn({ id: uid, user_metadata: {} }); return { st: TOPS_S4SAVE.state(), bank: career().bank }; }, U.u3);
    const mid = await H.row(U.u3); ok(!s5.st.ready && s5.bank === 88 && mid && mid.data.born5.from === 'offline' && mid.data.career.bank === 88, '5 the first save landed, its reply was lost: the career is still in play', { s5, mid: mid && mid.data.born5 });
    await s.evaluate(() => { career().bank = 95; career().circuit.bank = 95; persist(); }); const s5b = await H.signIn(s, U.u3); await H.settle(s); const fin = await H.row(U.u3); ok(s5b.ready && fin.data.career.bank === 95 && await s.evaluate(() => career().bank) === 95, '5 the next try carries on from it: nothing lost, what was played since is on the server', { s5b, bank: fin.data.career.bank });

    // 6
    const g4 = JSON.stringify(base('Guesty', 2)); const g = await H.open('prod', '', { 'doubleout_s4:guest': g4, tops_s4_who: 'guest' }); const gs = await g.evaluate(() => ({ name: save.name, look: save.look, sum: save.s4sum, career: career(), key: TOPS_SAVE_NS.key, old: localStorage.getItem('doubleout_s4:guest') }));
    ok(gs.key === 'doubleout_s5:guest' && gs.name === 'Guesty' && gs.look.hair === 'frost' && !gs.look.wear && gs.sum && gs.sum.level === 2 && gs.sum.titles === 1 && !(gs.career && gs.career.circuit && gs.career.circuit.history.length) && gs.old === g4, '6 signed out: the same player starts fresh, last season\'s career untouched on the phone', gs);

    // 7
    const h = await g.evaluate(() => { sessionStorage.setItem('tops_reset_go', '{"t":1}'); sessionStorage.setItem('tops_season_tab', '4'); localStorage.setItem('tops_lastdeb', '{"d":16}'); localStorage.removeItem('tops_s5_dev'); return 1; }); await H.goto(g, 'prod', '');
    const h1 = await g.evaluate(() => ({ go: sessionStorage.getItem('tops_reset_go'), res: !!window.TOPS_RESETTING, deb: localStorage.getItem('tops_lastdeb'), tab: sessionStorage.getItem('tops_season_tab') })); ok(h && !h1.go && !h1.res && !h1.deb && h1.tab === '5', '7 what a Season 4 page left behind is dropped', h1);
    await g.evaluate(() => { sessionStorage.setItem('tops_reset_go', JSON.stringify({ t: Date.now(), saveMs: 1, run: false, tab: null, why: 'test', sv: 0, launch: null })); }); await g.reload({ timeout: 180000 }); await g.waitForFunction(() => window.TC_API, null, { timeout: 180000 }); ok(await g.evaluate(() => !!window.TOPS_RESETTING), '7 this season\'s own hand-over still works');
  } catch (e) { return H.crash(e); }
  return H.done('old phones: Season 4 progress refused after the close is kept and boxed once; the same phone starts Season 5 fresh, same player, no old match; an old tab left open changes nothing; two phones make one save; a career started before the server answered is kept through a lost reply; a signed-out career starts fresh with the old one untouched; an old hand-over is dropped');
})();
