// Save v3, part 1: recovery is atomic and needs proof (tc/rollover.js, ChatGPT review 95). Pure-JS server (tests/_s4v2.js), no Postgres.
//  1 risk 1: a pull that is deciding (keepStable held) blocks every push until it finishes (st.pulling), and a pull while behind that sees a higher
//    sv starts no keep-and-adopt at all
//  2 false recovery: base 10, server rolled back to 3, then another career reaches 11: stays behind (unverified), nothing adopted, no write
//  3 failed recovery: higher sv with the conflict copy unable to be stored: local unchanged, writes stay blocked, saving not stopped
//  4 in-flight push: the state begins while a push is out; its ok changes no base, unsent flag, conf record or state
//  5 true recovery needs proof: the server row at the sv this device confirmed ends the state; without a conf record and unsent progress it does not
//  6 legacy device (no conf record), clean base, server at the same sv with other data: detected, both copies kept; same data: not a conflict
//  7 sv boundaries: MAX_SAFE_INTEGER as number and string, 16 digits, and every invalid shape
//  8 account switch timer: recover A, a push is scheduled, switch to B in the same tick: nothing is written for A or against B
// usage: node tests/s4-v3-recovery.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4v3.js')(dir, 'v3a'); const { U, srv, J, sv, bankOf } = H; let pg = null; const tails = [], ok = (c, m, d) => { H.ok(c, m, d); if (!c && pg) tails.push(H.tail(pg, 12).then(t => m.slice(0, 40) + ' | who saved: ' + JSON.stringify(t)).catch(() => '')); };   // a failure comes with who saved last
  H.tracing = true;
  try {
    const p = pg = await H.open2('');
    const sleep = ms => p.waitForTimeout(ms);

    // ---- 1a a pull that is deciding blocks pushes (the claim: st.pulling already closes risk 1) ----
    let L = await H.upTo(p, U.u1, 5); const B1 = L.base; srv.fail.tops_save4_put = 99; await H.play(p, 5555); srv.fail.tops_save4_put = 0; await H.quiet(p, 200);   // unsent 5555
    const ahead = J(srv.rows[U.u1]); ahead.sv = B1 + 1; ahead.data.sv = B1 + 1; ahead.data.career.bank = 9999; srv.rows[U.u1] = ahead;   // another device went on
    const put0 = (await H.local(p)).puts; srv.delay.tops_s4_conflict_put = 1400;   // the kept copy is slow: the pull sits in keepStable
    await p.evaluate(() => { window.__pl = TOPS_S4SAVE.pull(); }); await sleep(400);
    const mid = await p.evaluate(async () => { cloudPush(true); const a = await TOPS_S4SAVE.pushNow(); const b = await TOPS_S4SAVE.pushNow(); return { a, b, st: TOPS_S4SAVE.state(), puts: window.__calls.filter(x => x === 'tops_save4_put').length }; });
    ok(mid.puts === put0, '1a while the pull holds keepStable: cloudPush(true) and two pushNow sent no save', [mid.puts, put0]);
    ok(mid.a && mid.a.err === 'pulling' && mid.b && mid.b.err === 'pulling', '1a ...each was told the pull is deciding', [mid.a, mid.b]);
    await p.evaluate(() => window.__pl); await H.quiet(p, 600); L = await H.local(p);
    ok(L.bank === 9999 && L.base === B1 + 2 && H.sv(U.u1) === B1 + 2, '1a once the pull finished: the server career was adopted (sv ' + (B1 + 1) + ') and the push that waited went up on it (sv ' + (B1 + 2) + ')', [L.bank, L.base, B1, H.sv(U.u1)]);
    ok(srv.conflicts.length >= 1 && srv.conflicts.every(c => c.uid === U.u1 && c.reason === 'behind'), '1a the unsent progress was kept as a conflict copy before the adopt (keepStable stores again when the game touched the save meanwhile)', srv.conflicts);

    // ---- 1b behind, the server reads higher: no keep-and-adopt starts, nothing is written ----
    L = await H.upTo(p, U.u2, 5); const B2 = L.base, K2 = L.bank; const orig2 = J(srv.rows[U.u2]); H.rollBack(U.u2, 3, 300); await H.pull(p); await H.quiet(p, 200);
    ok((await H.state(p)).behind.kind === 'older', '1b setup: SERVER-BEHIND (older)');
    await H.play(p, 6001); const cf0 = srv.conflicts.length, pu0 = H.putsFor(U.u2);
    const hi = J(orig2); hi.sv = B2 + 1; hi.data.sv = B2 + 1; hi.data.career.bank = 7777; srv.rows[U.u2] = hi; srv.delay.tops_s4_conflict_put = 1200;
    await p.evaluate(() => { window.__pl = TOPS_S4SAVE.pull(); }); await sleep(300);
    await p.evaluate(async () => { cloudPush(true); await TOPS_S4SAVE.pushNow(); }); await p.evaluate(() => window.__pl); await H.quiet(p, 500); L = await H.local(p);
    ok(srv.conflicts.length === cf0 && H.putsFor(U.u2) === pu0, '1b no conflict copy, no write: the pull never entered keepStable', [srv.conflicts.length - cf0, H.putsFor(U.u2) - pu0]);
    ok(L.st.behind && L.st.behind.kind === 'unverified' && L.st.behind.server === B2 + 1 && L.bank === 6001 && L.base === B2 && L.unsent, '1b still behind (unverified, sv ' + (B2 + 1) + '), local bank 6001 kept, base unchanged', [L.st.behind, L.bank, L.base]);
    srv.delay.tops_s4_conflict_put = 0;

    // ---- 2 false recovery ----
    L = await H.upTo(p, U.u3, 10); const B3 = L.base; ok(B3 >= 10, '2 setup: base >= 10', B3); const K3 = L.bank; const good3 = J(srv.rows[U.u3]);
    H.rollBack(U.u3, 3, 300); await H.pull(p); await H.quiet(p, 200); await H.play(p, 8100);
    const other = J(good3); other.sv = B3 + 1; other.data.sv = B3 + 1; other.data.career.bank = 424242; other.data.career.circuit.history = [{ id: 'other_career', fin: 'W' }]; srv.rows[U.u3] = other;
    const pu3 = H.putsFor(U.u3), cf3 = srv.conflicts.length; await H.pull(p); await H.quiet(p, 300); await H.pull(p); await H.quiet(p, 300); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'unverified' && L.bank === 8100 && L.base === B3, '2 server 3 then ' + (B3 + 1) + ' (a different career): still behind, nothing adopted', [L.st.behind, L.bank, L.base]);
    ok(H.putsFor(U.u3) === pu3 && srv.conflicts.length === cf3 && H.bankOf(U.u3) === 424242 && H.sv(U.u3) === B3 + 1, '2 no write, no adopt-path conflict copy, server row untouched', [H.putsFor(U.u3) - pu3, srv.conflicts.length - cf3]);
    await H.reload2(p); await H.sign(p, U.u3); await H.quiet(p, 400); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'unverified' && L.bank === 8100 && H.putsFor(U.u3) === pu3, '2 after a reload: still behind, local kept, no write', [L.st.behind, L.bank]);
    ok(L.st.ready, '2 the game stays usable while behind');

    // ---- 3 failed recovery: the conflict copy can't be kept ----
    L = await H.upTo(p, U.u4, 5); const B4 = L.base; H.rollBack(U.u4, 3, 300); await H.pull(p); await H.quiet(p, 200); await H.play(p, 4400);
    const up = J(srv.rows[U.u4]); up.sv = B4 + 2; up.data.sv = B4 + 2; up.data.career.bank = 99; srv.rows[U.u4] = up;
    srv.fail.tops_s4_conflict_put = 99; await p.evaluate(() => { window.__lsFail = /tops_s4_conflict/; }); const pu4 = H.putsFor(U.u4);
    await H.pull(p); await H.quiet(p, 400); await p.evaluate(async () => { cloudPush(true); await TOPS_S4SAVE.pushNow(); }); L = await H.local(p);
    ok(L.st.behind && L.bank === 4400 && L.base === B4 && !L.st.stopped && H.putsFor(U.u4) === pu4, '3 higher sv + no copy possible: local unchanged, writes blocked, saving not stopped', [L.st.behind, L.bank, L.base, L.st.stopped]);
    srv.fail.tops_s4_conflict_put = 0; await p.evaluate(() => { window.__lsFail = null; });

    // ---- 4 an in-flight push when the state begins ----
    L = await H.upTo(p, U.u5, 5); const B5 = L.base; const conf5 = await H.confOf(p, U.u5); ok(!!conf5, '4 setup: a conf record is stored', conf5);
    srv.delay.tops_save4_put = 900;
    await p.evaluate(() => { career().bank = 5150; persist(); window.__pp = TOPS_S4SAVE.pushNow(); }); await sleep(250);
    await p.evaluate(() => TOPS_S4SAVE._enterBehind('older', 3)); const flag5 = await H.flag(p, U.u5);
    const r5 = await p.evaluate(() => window.__pp); L = await H.local(p);
    ok(r5 && r5.err === 'server behind', '4 the reply lands while behind: answered "server behind"', r5);
    ok(L.base === B5 && L.unsent && L.bank === 5150, '4 base, unsent flag and data unchanged by the late ok', [L.base, L.unsent, L.bank]);
    ok((await H.confOf(p, U.u5)) === conf5 && (await H.flag(p, U.u5)) === flag5 && L.st.behind && L.st.behind.kind === 'older', '4 conf record and state untouched', [conf5, await H.confOf(p, U.u5), flag5, await H.flag(p, U.u5), L.st.behind]);

    // ---- 5 recovery needs proof ----
    L = await H.upTo(p, U.u6, 5); const B6 = L.base; const orig6 = J(srv.rows[U.u6]); H.rollBack(U.u6, 3, 300); await H.pull(p); await H.quiet(p, 200); await H.play(p, 6600);
    srv.rows[U.u6] = J(orig6); const pu6 = H.putsFor(U.u6); await H.pull(p); await H.settle(p); L = await H.local(p);
    ok(!L.st.behind && H.putsFor(U.u6) > pu6 && H.bankOf(U.u6) === 6600, '5a the server row is what this device confirmed (conf record): the state ends, the unsent progress goes up', [L.st.behind, H.putsFor(U.u6) - pu6, H.bankOf(U.u6)]);
    // 5b: no conf record and unsent progress at entry (so no clean backup either): the row at the old sv can not be proven
    L = await H.upTo(p, U.u7, 5); const orig7 = J(srv.rows[U.u7]); srv.fail.tops_save4_put = 99; await H.play(p, 7700); srv.fail.tops_save4_put = 0; await H.quiet(p, 200);
    await p.evaluate(u => localStorage.removeItem('tops_s4_conf:' + u), U.u7); H.rollBack(U.u7, 3, 300); await H.reload2(p); await H.sign(p, U.u7); await H.quiet(p, 300); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'older' && L.bank === 7700 && L.unsent, '5b setup: unsent progress, no conf record, server older: SERVER-BEHIND', [L.st.behind, L.bank, L.unsent]);
    srv.rows[U.u7] = J(orig7); const pu7 = H.putsFor(U.u7); await H.pull(p); await H.quiet(p, 500); L = await H.local(p);
    ok(L.st.behind && L.bank === 7700 && H.putsFor(U.u7) === pu7, '5b the server is back at the old sv but nothing proves it is this device\'s history: stays behind, no write', [L.st.behind, L.bank, H.putsFor(U.u7) - pu7]);

    // ---- 6 legacy device: no conf record ----
    L = await H.upTo(p, U.u8, 5); const B8 = L.base, same8 = J(srv.rows[U.u8]); await p.evaluate(u => localStorage.removeItem('tops_s4_conf:' + u), U.u8);
    await H.pull(p); await H.quiet(p, 200); L = await H.local(p); ok(!L.st.behind && !L.unsent, '6a clean, same sv, same data, no conf record: not a conflict', [L.st.behind, L.unsent]);
    const chg = J(same8); chg.data.career.bank = 31337; srv.rows[U.u8] = chg; const pu8 = H.putsFor(U.u8); await H.pull(p); await H.quiet(p, 400); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'diverged' && L.base === B8 && L.bank === same8.data.career.bank, '6b clean base ' + B8 + ', no conf record, server at the same sv with other data: SERVER-BEHIND (diverged), local kept', [L.st.behind, L.bank]);
    ok(H.putsFor(U.u8) === pu8 && H.bankOf(U.u8) === 31337 && H.sv(U.u8) === B8 && (await H.bks(p, U.u8)) >= 1, '6b no write, server row intact, this device\'s copy is in the backups', [H.putsFor(U.u8) - pu8, await H.bks(p, U.u8)]);
    // unsent progress, no record, same sv: it can't be compared, so the server's row is stored locally before the save goes up (both copies kept)
    L = await H.upTo(p, U.u1, 5); const same1 = J(srv.rows[U.u1]); srv.fail.tops_save4_put = 99; await H.play(p, 1717); srv.fail.tops_save4_put = 0; await H.quiet(p, 200);
    await p.evaluate(u => localStorage.removeItem('tops_s4_conf:' + u), U.u1); const bk1 = await H.bks(p, U.u1); await H.pull(p); await H.settle(p); L = await H.local(p);
    ok(!L.st.behind && H.bankOf(U.u1) === 1717 && (await H.bks(p, U.u1)) === bk1 + 1, '6c unsent progress, no record, same sv: the server row was stored locally first, then the save went up', [L.st.behind, H.bankOf(U.u1), bk1, await H.bks(p, U.u1)]);

    // ---- 7 sv boundaries ----
    const MAX = Number.MAX_SAFE_INTEGER;
    const got = await p.evaluate(vs => vs.map(v => TOPS_S4SAVE._svOf(v === '__NaN' ? NaN : v === '__Inf' ? Infinity : v)), [MAX, String(MAX), '9007199254740992', MAX + 1, 0, '0', '1234567890123456', '12345678901234567', '9999999999999999', -1, '-1', 1.5, '1.5', '1e3', ' 5', '5 ', '', null, undefined, true, {}, [], '__NaN', '__Inf']);
    const want = [MAX, MAX, null, null, 0, 0, 1234567890123456, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null];
    ok(JSON.stringify(got) === JSON.stringify(want), '7 svOf: MAX_SAFE_INTEGER as number and string accepted (also 16 digits), unsafe and invalid shapes refused', got.map((g, i) => g === want[i] ? 'ok' : [i, g, want[i]]).filter(x => x !== 'ok'));
    L = await H.upTo(p, U.u1, 3); const cur = J(srv.rows[U.u1]); const big = J(cur); big.sv = String(MAX); big.data.sv = String(MAX); big.data.career.bank = 1234; srv.rows[U.u1] = big;
    await H.pull(p); await H.quiet(p, 300); L = await H.local(p);
    ok(!L.st.behind && L.base === MAX && L.bank === 1234, '7 a server row at sv "9007199254740991" (a string) is adopted: base is the number', [L.st.behind, L.base]);
    L = await H.upTo(p, U.u4, 3); const cur4 = J(srv.rows[U.u4]); let all = true;
    for (const v of ['9007199254740992', MAX + 2, '1e3', -1, 'abc']) { const row = J(cur4); row.sv = v; srv.rows[U.u4] = row; await H.pull(p); await H.quiet(p, 120); const s = await H.local(p); if (!(s.st.behind && s.st.behind.kind === 'malformed' && Number.isFinite(s.base))) { all = false; ok(false, '7 invalid sv ' + JSON.stringify(v) + ' is malformed', [s.st.behind, s.base]); } srv.rows[U.u4] = J(cur4); await H.pull(p); await H.quiet(p, 100); }
    ok(all, '7 each invalid or unsafe server sv: SERVER-BEHIND (malformed), base still a number');

    // ---- 8 account switch with a push scheduled ----
    L = await H.upTo(p, U.u5, 5); const orig8 = J(srv.rows[U.u5]); H.rollBack(U.u5, 3, 300); await H.pull(p); await H.quiet(p, 200); await H.play(p, 8888);
    srv.rows[U.u5] = J(orig8); await H.upTo(p, U.u6, 3); const pa = H.putsFor(U.u5), pb = H.putsFor(U.u6), bb = H.bankOf(U.u6);   // u6 is signed in now; go back to u5 below
    await H.sign(p, U.u5); await H.quiet(p, 200); await H.play(p, 8890); srv.rows[U.u5] = J(srv.rows[U.u5]);
    // recover u5 and, in the same tick, switch to u6
    const h5 = J(srv.rows[U.u5]); H.rollBack(U.u5, 3, 300); await H.pull(p); await H.quiet(p, 150); srv.rows[U.u5] = J(h5); const pa2 = H.putsFor(U.u5);
    await p.evaluate(async b => { await TOPS_S4SAVE.pull(); netSignedIn({ id: b, user_metadata: {} }); }, U.u6); await H.quiet(p, 800); L = await H.local(p);
    ok(H.putsFor(U.u5) === pa2 && L.st.uid === U.u6 && !srv.puts.slice(pb).some(x => x.uid === U.u6 && x.bank === 8890), '8 the push scheduled by the recovery of A never ran against B', [H.putsFor(U.u5) - pa2, L.st.uid]);

    // ---- 9 a CLEAN device that was behind follows a higher sv (nothing unsent to lose; its own copy is stored first) ----
    L = await H.upTo(p, U.u9, 5); const B9 = L.base, K9 = L.bank; H.rollBack(U.u9, 3, 300); await H.pull(p); await H.quiet(p, 200); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'older' && !L.unsent, '9 setup: clean and SERVER-BEHIND (older)', [L.st.behind, L.unsent]);
    const hi9 = J(srv.rows[U.u9]); hi9.sv = B9 + 5; hi9.data.sv = B9 + 5; hi9.data.career.bank = 4242; srv.rows[U.u9] = hi9; const pu9 = H.putsFor(U.u9);
    await H.pull(p); await H.quiet(p, 300); L = await H.local(p);
    ok(!L.st.behind && L.base === B9 + 5 && L.bank === 4242 && H.putsFor(U.u9) === pu9, '9 a higher sv and nothing unsent: the other device\'s career is followed, the state ends, no write', [L.st.behind, L.base, L.bank]);
    ok((await H.bkBanks(p)).includes(K9), '9 this device\'s career is in the backups', await H.bkBanks(p));

    // ---- 9b unsent progress never takes the clean-device path ----
    L = await H.upTo(p, U.x0, 5); const B10 = L.base; H.rollBack(U.x0, 3, 300); await H.pull(p); await H.quiet(p, 200); await H.play(p, 9191);
    const hi10 = J(srv.rows[U.x0]); hi10.sv = B10 + 5; hi10.data.sv = B10 + 5; hi10.data.career.bank = 4243; srv.rows[U.x0] = hi10; const pu10 = H.putsFor(U.x0), cf10 = srv.conflicts.length;
    for (let i = 0; i < 3; i++) { await H.pull(p); await H.quiet(p, 150); } await p.evaluate(async () => { cloudPush(true); await TOPS_S4SAVE.pushNow(); }); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'unverified' && L.bank === 9191 && L.base === B10 && L.unsent, '9b unsent progress + a higher sv: stays behind (unverified), nothing adopted', [L.st.behind, L.bank, L.base]);
    ok(H.putsFor(U.x0) === pu10 && srv.conflicts.length === cf10 && H.bankOf(U.x0) === 4243, '9b no write, no conflict copy, server row untouched', [H.putsFor(U.x0) - pu10]);

    // ---- 10 legacy compare: only bank, matches, Circuit level, week and history count are compared ----
    const legacy = async (uid, change) => { L = await H.upTo(p, uid, 5); await p.evaluate(u => localStorage.removeItem('tops_s4_conf:' + u), uid);
      const r = J(srv.rows[uid]); change(r.data); srv.rows[uid] = r; await H.pull(p); await H.quiet(p, 300); return H.local(p); };
    L = await legacy(U.x1, d => { d.career.circuit.level = (d.career.circuit.level | 0) + 1; });
    ok(L.st.behind && L.st.behind.kind === 'diverged', '10a only the Circuit level differs (a compared field): diverged', L.st.behind);
    L = await legacy(U.x2, d => { d.career.circuit.history = (d.career.circuit.history || []).concat([{ id: 'extra', fin: 'W' }]); });
    ok(L.st.behind && L.st.behind.kind === 'diverged', '10b only the number of events differs: diverged', L.st.behind);
    L = await legacy(U.x3, d => { d.career.pts = 987654; d.name = 'Somebody else'; d.look = { other: 1 }; d.career.circuit.week = d.career.circuit.week; });
    ok(!L.st.behind, '10c only fields that are NOT compared differ (pts, name, look): not detected (documented limit in docs/save-v3-notes.md)', L.st.behind);
    // only what the test does itself may turn a clean save into an unsent one, and a clean save is never sent by a clock: anything else would put another phone's match behind a save nobody made
    const late = await p.evaluate(() => (window.__tr || []).filter(x => (x[2] === 'CLEAN NOW UNSENT' || (x[1] === 'sent' && x[4] === 'clean')) && !/eval|newCareer/.test(x[x.length - 1]))); ok(!late.length, '11 nothing in the game marks or sends a clean save by itself', late); console.log('    LATE ' + JSON.stringify(late));
    (await Promise.all(tails)).forEach(t => console.log('    TAIL ' + t));
  } catch (e) { return H.crash(e); }
  return H.done('save v3 recovery: a deciding pull blocks pushes, a higher sv is no proof, a failed copy leaves writes blocked, an in-flight reply changes nothing, recovery needs the confirmed row, legacy equal-sv is caught, sv boundaries hold, a switch drops the scheduled push');
})();
