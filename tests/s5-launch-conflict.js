// Season 5 launch (first written for Season 4): two devices on one account, and a lost reply (launch plan §5 s5-launch-conflict). Local Postgres only (tests/_s5launch.js).
//  1 two devices make different purchases and play different matches at the same time: one save wins on the server; the other device
//    keeps its session (tops_s5_conflict on the server + its local conflict key), adopts the winner, says so, and never sends the stale
//    payload again (the server never sees the losing purchase)
//  2 a reply lost after the server accepted the save: the retry sees the committed save and counts it as saved: the purchase is on the
//    server once, the money taken once, no conflict copy
// usage: TOPS_PG=postgres://... node tests/s5-launch-conflict.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s5launch.js')(dir, 'cf'); const { ok, U } = H; const out = {};
  try {
    await H.db({ s4saves: [[U.u1, { sv: 12, season: 1, name: 'You', career: { circuit: { level: 1, history: [{ id: 'club_night', fin: 'W' }] } } }]] });
    const A = await H.open('prod', ''), B = await H.open('prod', ''); await H.fake(A); await H.fake(B);
    const sa = await H.signIn(A, U.u1); await H.settle(A); const sb = await H.signIn(B, U.u1); await H.settle(B);
    ok(sa.ready && sb.ready && sa.uid === U.u1 && sb.uid === U.u1, 'both devices signed in to one Season 4 save', [sa, sb]);
    const base = (await H.row(U.u1)).sv;
    // set both up with a career, both on the same base
    await A.evaluate(() => { if (!career() || !career().circuit) newCareer(); career().bank = 500; career().circuit.bank = 500; persist(); TOPS_S4SAVE.pushNow(); }); await H.settle(A);
    await B.evaluate(() => TOPS_S4SAVE.pull && TOPS_S4SAVE.pull()); await H.settle(B);
    ok(await H.level(U.u1, A, B), '1 both devices are still, on the server\'s newest save'); const cfs0 = (await H.conflicts(U.u1)).length;
    const b0 = await B.evaluate(() => ({ bank: career() && career().bank, base: save.base })), r0 = await H.row(U.u1);
    ok(b0.bank === 500 && b0.base === r0.sv, '1 B adopted A\'s career (same base)', { b0, sv: r0.sv });
    // the race: different purchases and matches, pushed at the same moment
    const act = (p, item, opp) => p.evaluate(([item, opp]) => { const c = career(); c.bank -= 30; c.circuit.bank = c.bank; save.shopBought = (save.shopBought || []).concat(item); c.circuit.history = (c.circuit.history || []).concat({ week: c.circuit.week, id: 'club_night', fin: 'QF', opp, level: 1, cost: 30 }); persist(); window.__calls = []; window.__fl = []; if (!window.__flw) { window.__flw = 1; const f0 = window.flash; window.flash = (t, x) => { window.__fl.push(t); return f0 && f0(t, x); }; } TOPS_S4SAVE.pushNow(); }, [item, opp]);
    await Promise.all([act(A, 'chalk_A', 'Opp A'), act(B, 'chalk_B', 'Opp B')]);
    const stA = await H.settle(A), stB = await H.settle(B); await A.waitForTimeout(800);
    const row = await H.row(U.u1), bought = row.data.shopBought || [];
    const winA = bought.includes('chalk_A'), winB = bought.includes('chalk_B');
    ok(winA !== winB && row.sv === r0.sv + 1, '1 exactly one device\'s save won', { bought, sv: row.sv, r0: r0.sv });
    const [W, Lz, lose] = winA ? [A, B, 'chalk_B'] : [B, A, 'chalk_A'];
    const lo = out.loser = await Lz.evaluate(lose => ({ st: TOPS_S4SAVE.state(), bought: save.shopBought || [], base: save.base, conflicts: TOPS_S4SAVE.conflicts(), puts: (window.__calls || []).filter(x => x === 'tops_save5_put').length, msg: (window.__fl || []).includes('Your other device was ahead') }), lose);
    ok(!lo.bought.includes(lose) && lo.base === row.sv && !lo.st.unsent && !lo.st.pendConflict, '1 the losing device adopted the winner', lo);
    ok(lo.conflicts.length >= 1, '1 the losing session is kept on the device', lo.conflicts);
    const cfAll = (await H.conflicts(U.u1)).slice(cfs0);
    /* 9 Dec: the loser's own archive-seeded career is also kept (reason 'behind') when it adopts the winner's: that is the never-lose-progress path, not part of this race. The race itself leaves exactly one 'stale' copy, the losing purchase. */
    const cf = cfAll.filter(x => x.reason === 'stale'); ok(cf.length === 1 && (cf[0].data.shopBought || []).includes(lose) && cfAll.every(x => x.reason === 'stale' || x.reason === 'behind'), '1 ...and on the server (tops_s5_conflict)', cfAll.map(x => [x.reason, x.data.shopBought]));
    ok(lo.puts === 1, '1 the stale payload was sent once, never retried', lo.puts);
    ok(lo.msg, '1 the device says the other one was ahead');
    // later saves from the loser carry on from the winner (nothing of its stale session sneaks back)
    await Lz.evaluate(() => { career().bank -= 5; career().circuit.bank = career().bank; persist(); TOPS_S4SAVE.pushNow(); }); await H.settle(Lz); const row2 = await H.row(U.u1);
    ok(!(row2.data.shopBought || []).includes(lose) && row2.sv === row.sv + 1 && row2.data.career.bank === row.data.career.bank - 5, '1 the next save builds on the winner', { sv: row2.sv, bank: row2.data.career.bank });
    // 2 a lost reply: the server accepted; the phone never heard
    await W.evaluate(() => TOPS_S4SAVE.pull && TOPS_S4SAVE.pull()); await H.settle(W);
    const before = await H.row(U.u1), cf0 = (await H.conflicts(U.u1)).length;
    await W.evaluate(() => { window.__drop.tops_save5_put = 1; career().bank -= 40; career().circuit.bank = career().bank; save.shopBought = (save.shopBought || []).concat('dartboard_lost'); persist(); TOPS_S4SAVE.pushNow(); });
    await W.waitForTimeout(1200); await W.evaluate(() => TOPS_S4SAVE.pushNow()); const stW = await H.settle(W); const after = await H.row(U.u1);
    const n = (after.data.shopBought || []).filter(x => x === 'dartboard_lost').length;
    ok(n === 1 && after.data.career.bank === before.data.career.bank - 40 && after.sv === before.sv + 1, '2 the purchase reached the server once, the money taken once', { n, bank: [before.data.career.bank, after.data.career.bank], sv: [before.sv, after.sv] });
    const cfN = await H.conflicts(U.u1); ok(!stW.unsent && cfN.length === cf0, '2 counted as saved, no conflict copy', { stW, cf0, now: cfN.map(x => [x.id, x.reason, x.sv, (x.data.shopBought || []).slice(-2)]) });
    const loc = await W.evaluate(() => ({ base: save.base, bank: career().bank })); ok(loc.base === after.sv && loc.bank === after.data.career.bank, '2 the device is on the committed save', loc);
    // 3 a lost reply, one more purchase, then the app comes back to the front (a refresh, not a save, is the first thing that runs): it is this phone's own save on the server, so nothing is set aside
    const b3 = await H.row(U.u1), cf3 = (await H.conflicts(U.u1)).length; await W.evaluate(() => { window.__drop.tops_save5_put = 1; save.shopBought = (save.shopBought || []).concat('pull_one'); persist(); TOPS_S4SAVE.pushNow(); }); await W.waitForTimeout(900);
    const p3 = await W.evaluate(async () => { save.shopBought = save.shopBought.concat('pull_two'); persist(); clearTimeout(NET.pushT); const base = save.base; await TOPS_S4SAVE.pull(); return { was: base, base: save.base, bought: save.shopBought.slice(-2) }; }); await H.settle(W); const r3 = await H.row(U.u1), s3 = r3.data.shopBought || [];
    ok(p3.base === b3.sv + 1 && p3.bought.join() === 'pull_one,pull_two' && ['pull_one', 'pull_two'].every(x => s3.filter(y => y === x).length === 1) && (await H.conflicts(U.u1)).length === cf3, '3 a refresh after a lost reply: both purchases once, in play and on the server, no conflict copy', { p3, srv: s3.slice(-3), cf: (await H.conflicts(U.u1)).length - cf3 });
  } catch (e) { return H.crash(e); }
  return H.done('two devices: one save wins, the loser keeps its session (server + device), adopts the winner, says so, never resends the stale payload, carries on from the winner; a lost reply counts as saved once (one purchase, one charge, no conflict copy)');
})();
