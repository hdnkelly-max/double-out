// Save v2, part 2: the edges of the SERVER-BEHIND state (tc/rollover.js). Pure-JS server (tests/_s4v2.js), no Postgres.
//  1 keepStable failing: a backup that can't be stored doesn't stop the state (nothing is replaced anyway); the old server-ahead path still
//    fails closed when its copy can't be kept
//  2 two sign-ins racing: a late older reply for the first never changes the second one's state, flag or backups (different and same account)
//  3 push and pull overlapping, both ways: one state, one event, one backup, no write, nothing adopted
//  4 account switch: the state belongs to the account; the other account saves normally; coming back finds it again
//  5 a legit reset: a new career on purpose while behind (and one asked for before sign-in) replaces the server row; the old career is backed up
//  6 backups: at most 3 (the newest), the same content is never stored twice
// usage: node tests/s4-v2-guards.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4v2.js')(dir, 'v2b'); const { ok, U, srv } = H; const J = o => JSON.parse(JSON.stringify(o));
  try {
    const p = await H.open2('');
    const rollBack = (uid, sv, bank) => { const r = J(srv.rows[uid]); r.sv = sv; r.data.sv = sv; r.data.career.bank = bank; srv.rows[uid] = r; return r; };
    const sv = uid => srv.rows[uid] && srv.rows[uid].sv, bankOf = uid => srv.rows[uid] && srv.rows[uid].data.career.bank;
    const flag = (uid) => p.evaluate(uid => localStorage.getItem('tops_s4_behind:' + uid), uid);
    const bks = (uid) => p.evaluate(uid => Object.keys(localStorage).filter(k => k.startsWith('tops_s4_behind_bk:' + uid + ':')).length, uid);
    const pull = () => p.evaluate(() => TOPS_S4SAVE.pull());

    // ---- 1 keepStable / the backup failing ----
    let L = await H.upTo(p, U.u1, 5); const K1 = L.bank; const old1 = J(srv.rows[U.u1]); old1.sv = 3; old1.data.sv = 3; old1.data.career.bank = 300; srv.readAs[U.u1] = old1;
    await p.evaluate(() => { window.__lsFail = /tops_s4_behind_bk/; }); await H.play(p, K1 + 1); const B1p = (await H.local(p)).base; await pull(); await H.quiet(p, 300); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'older' && L.bank === K1 + 1 && L.base === B1p, '1a the backup can not be stored: SERVER-BEHIND anyway, local data kept', [L.st.behind, L.bank, L.base]);
    ok(L.bk.length === 0 && (await H.evs(p, 's4_server_version_regression'))[0].backup === 'failed', '1a ...and it says so (backup: failed)', await H.evs(p, 's4_server_version_regression'));
    ok(L.puts === (await H.local(p)).puts && !L.st.stopped, '1a no write, saving not stopped', L.st);
    await p.evaluate(() => { window.__lsFail = null; }); delete srv.readAs[U.u1]; await pull(); await H.settle(p);
    // the server-ahead path (another device) still fails closed when no copy can be kept
    L = await H.upTo(p, U.u2, 5); await H.play(p, 1234); const B2 = (await H.local(p)).base; srv.fail.tops_save4_put = 99; await H.play(p, 1235); srv.fail.tops_save4_put = 0;   // unsent
    const ahead = J(srv.rows[U.u2]); ahead.sv = B2 + 2; ahead.data.sv = B2 + 2; ahead.data.career.bank = 9999; srv.rows[U.u2] = ahead;
    await p.evaluate(() => { window.__lsFail = /tops_s4_conflict/; }); srv.fail.tops_s4_conflict_put = 99; await pull(); await H.quiet(p, 600); L = await H.local(p);
    ok(L.bank === 1235 && L.base === B2 && L.st.stopped, '1b server AHEAD and no copy can be kept: nothing adopted, saving stops (unchanged behaviour)', [L.bank, L.base, L.st.stopped]);
    await p.evaluate(() => { window.__lsFail = null; }); srv.fail.tops_s4_conflict_put = 0;

    // ---- 2 two sign-ins racing ----
    L = await H.upTo(p, U.u3, 5); const B3 = L.base, good3 = J(srv.rows[U.u3]), ev0 = L.ev; L = await H.upTo(p, U.u4, 3); const B4 = L.base;
    rollBack(U.u3, 3, 300); srv.delay['tops_saves_s4:' + U.u3] = 900;   // u3's older reply comes late
    await p.evaluate(([a, b]) => { window.__r1 = netSignedIn({ id: a, user_metadata: {} }); window.__r2 = new Promise(r => setTimeout(r, 200)).then(() => netSignedIn({ id: b, user_metadata: {} })); }, [U.u3, U.u4]);
    await p.evaluate(() => Promise.all([window.__r1, window.__r2])); await H.quiet(p, 600); L = await H.local(p);
    ok(L.st.uid === U.u4 && L.st.ready && !L.st.behind, '2a account B signed in last: ready, not behind', L.st);
    ok((await flag(U.u3)) === null && (await bks(U.u3)) === 0 && L.ev === ev0, '2a account A\'s late older reply stored no state, flag or backup', [await flag(U.u3), await bks(U.u3), L.ev - ev0]);
    await H.play(p, 4321); await H.quiet(p, 500); ok(bankOf(U.u4) === 4321 && sv(U.u4) > B4, '2a B saves normally', [bankOf(U.u4), sv(U.u4)]);
    // the same account twice: the first sign-in's older reply is late and dropped; the second one's read (the server is right again) decides
    srv.rows[U.u3] = J(good3); await H.sign(p, U.u3); L = await H.local(p); ok(!L.st.behind && L.base === B3, '2b setup: u3 signed in clean', [L.st.behind, L.base]);
    rollBack(U.u3, 3, 300); srv.delay['tops_saves_s4:' + U.u3] = 900;
    await p.evaluate(u => { window.__r1 = netSignedIn({ id: u, user_metadata: {} }); }, U.u3); await p.waitForTimeout(250); srv.rows[U.u3] = J(good3);
    await p.evaluate(u => { window.__r2 = netSignedIn({ id: u, user_metadata: {} }); return Promise.all([window.__r1, window.__r2]); }, U.u3); await H.quiet(p, 600); L = await H.local(p);
    ok(L.st.uid === U.u3 && L.st.ready && !L.st.behind && (await flag(U.u3)) === null && L.ev === ev0, '2b same account twice: the late older reply changed nothing, the right read decided', [L.st, await flag(U.u3), L.ev]);
    ok(sv(U.u3) >= B3 && L.bank === good3.data.career.bank, '2b local and server data intact', [sv(U.u3), L.bank]);

    // ---- 3 push and pull overlapping ----
    L = await H.upTo(p, U.u5, 5); const B5 = L.base, put5 = L.puts, ev5 = L.ev; rollBack(U.u5, 3, 300); srv.delay.tops_save4_put = 700;
    await p.evaluate(() => { career().bank = 555; persist(); window.__pp = TOPS_S4SAVE.pushNow(); window.__pl = TOPS_S4SAVE.pull(); });   // a push in flight, a pull behind it
    await p.evaluate(() => Promise.all([window.__pp, window.__pl])); await H.quiet(p, 900); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'older' && L.bank === 555 && L.base === B5, '3a push in flight + pull: SERVER-BEHIND, local kept', [L.st.behind, L.bank, L.base]);
    ok(L.ev - ev5 === 1 && (await bks(U.u5)) === 1, '3a one event, one backup', [L.ev - ev5, await bks(U.u5)]);
    ok(sv(U.u5) === 3 && L.puts - put5 <= 1 && !L.st.stopped && !L.st.pendConflict, '3a the server untouched, at most the one rejected put', [sv(U.u5), L.puts - put5, L.st]);
    // a pull whose read is slow and older, with a push asked meanwhile
    L = await H.upTo(p, U.u6, 5); const B6 = L.base, true6 = J(srv.rows[U.u6]); const old6 = J(true6); old6.sv = 3; old6.data.sv = 3; old6.data.career.bank = 300; srv.readAs[U.u6] = old6; srv.delay['tops_saves_s4:' + U.u6] = 700;
    const put0 = (await H.local(p)).puts;
    await p.evaluate(() => { career().bank = 666; persist(); window.__pl = TOPS_S4SAVE.pull(); window.__pp = new Promise(r => setTimeout(r, 150)).then(() => TOPS_S4SAVE.pushNow()); });
    await p.evaluate(() => Promise.all([window.__pl, window.__pp])); await H.quiet(p, 900); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'older' && L.bank === 666 && L.puts === put0 && sv(U.u6) === B6, '3b slow older read + a push asked meanwhile: SERVER-BEHIND, no write', [L.st.behind, L.bank, L.puts - put0, sv(U.u6)]);
    delete srv.readAs[U.u6];

    // ---- 4 account switch ----
    L = await H.upTo(p, U.u7, 5); const B7 = L.base, K7 = L.bank; rollBack(U.u7, 3, 300); await pull(); L = await H.local(p);
    ok(L.st.behind && (await flag(U.u7)) !== null, '4 setup: u7 SERVER-BEHIND, state stored', L.st.behind);
    L = await H.upTo(p, U.u8, 3); await H.play(p, 4040); await H.quiet(p, 500); L = await H.local(p);
    ok(!L.st.behind && L.st.uid === U.u8 && bankOf(U.u8) === 4040, '4 the other account is not behind and saves normally', [L.st.behind, L.st.uid, bankOf(U.u8)]);
    const putsBefore = L.puts; await H.sign(p, U.u7); await H.quiet(p, 400); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'older' && L.bank === K7 && L.base === B7 && sv(U.u7) === 3, '4 back on u7: SERVER-BEHIND again, own career kept, server untouched', [L.st.behind, L.bank, L.base, sv(U.u7)]);
    ok(L.puts === putsBefore, '4 and no write on the way back', [L.puts, putsBefore]);

    // ---- 5 a legit reset ----
    await H.upTo(p, U.u1, 5); L = await H.local(p); const B1c = L.base, K1c = L.bank; const circ = J(srv.rows[U.u1]);
    ok(!!(circ.data.career && circ.data.career.circuit), '5 setup: the server career has a Circuit (a new career needs reset4 to replace it)');
    rollBack(U.u1, 3, 300); await pull(); L = await H.local(p); ok(L.st.behind && L.st.behind.kind === 'older', '5a setup: SERVER-BEHIND', L.st.behind);
    await p.evaluate(() => { newCareer(); }); await H.settle(p); L = await H.local(p);
    ok(!L.st.behind && (await flag(U.u1)) === null, '5a a new career on purpose ends SERVER-BEHIND', L.st.behind);
    const rp = srv.puts.filter(x => x.uid === U.u1 && x.base === 3);
    ok(sv(U.u1) >= 4 && bankOf(U.u1) !== K1c && (srv.rows[U.u1].data.career.circuit.history || []).length === 0 && L.base === sv(U.u1) && rp.length >= 1, '5a the fresh career replaced the server row (a save on the server\'s sv 3, now sv 4 on), base follows', [sv(U.u1), bankOf(U.u1), L.base, rp.length]);
    ok((await H.bkBanks(p)).includes(K1c), '5a the career it replaced is in the backups', await H.bkBanks(p));
    // a reset asked for while offline, then sign-in against an older server
    await H.upTo(p, U.u2, 5); L = await H.local(p); const B2c = L.base, K2c = L.bank;
    srv.fail.tops_save4_put = 99; await p.evaluate(() => { if (!career().circuit) career().circuit = { level: 0, week: 2, bank: 1, history: [{ id: 'pub_night', fin: 'SF' }] }; newCareer(); persist(); }); await H.quiet(p, 400); srv.fail.tops_save4_put = 0;
    L = await H.local(p); ok(L.unsent && L.base === B2c, '5b setup: a new career asked for offline (unsent)', [L.unsent, L.base]);
    rollBack(U.u2, 3, 300); await H.reload2(p); await H.sign(p, U.u2); await H.settle(p); L = await H.local(p);
    ok(!L.st.behind && sv(U.u2) >= 4 && bankOf(U.u2) !== K2c && srv.puts.filter(x => x.uid === U.u2 && x.base === 3).length >= 1, '5b the reset replaced the older server row on purpose (sv 4 on)', [L.st.behind, sv(U.u2), bankOf(U.u2)]);

    // ---- 6 backups: cap and dedupe ----
    L = await H.upTo(p, U.u3, 5); const old3 = J(srv.rows[U.u3]); old3.sv = 3; old3.data.sv = 3; old3.data.career.bank = 300; srv.readAs[U.u3] = old3;
    for (let i = 1; i <= 5; i++) { await H.play(p, 9000 + i); await pull(); await H.quiet(p, 120); await p.waitForTimeout(15); }
    let n = await bks(U.u3), banks = await H.bkBanks(p); ok(n === 3 && banks.includes(9005) && banks.includes(9004) && banks.includes(9003) && !banks.includes(9001), '6 five different contents: only the newest 3 are kept', [n, banks]);
    for (let i = 0; i < 3; i++) { await pull(); await H.quiet(p, 100); }
    ok((await bks(U.u3)) === 3, '6 pulling again with the same content stores nothing new', await bks(U.u3));
    const keys = await p.evaluate(() => TOPS_S4SAVE.behindBackups()); const hashes = keys.map(k => k.split(':')[3]); ok(new Set(hashes).size === hashes.length, '6 no two backups share a content hash', hashes);
  } catch (e) { return H.crash(e); }
  return H.done('save v2 edges: a failing backup, racing sign-ins, push/pull overlap, account switch, legit resets and the backup cap all keep local data and never write while the server is behind');
})();
