// Save v3, part 2: the way out and the missing row (tc/rollover.js, ChatGPT review 95). Pure-JS server (tests/_s4v2.js), no Postgres.
//  1 the notice: shown while behind (not during a match), 'Keep my local career' asks in Jonno's chat, hidden when the state ends
//  2 keepLocal: fetch, back up BOTH copies, one compare-and-set write on the sv just read; the state ends and the device is on the new sv
//  3 keepLocal leaves everything as it was when: the server moved between read and write, a backup can't be stored, the connection fails
//  4 a missing server row with a confirmed local base is never recreated (sign-in and pull); local kept, writes blocked, keepLocal can't restore it
//  5 missing-row race: another device creates the row before this one acts: nothing is overwritten; the row coming back as it was ends the state
// usage: node tests/s4-v3-escape.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4v3.js')(dir, 'v3b'); const { ok, U, srv, J, sv, bankOf } = H;
  try {
    const p = await H.open2('');
    const sleep = ms => p.waitForTimeout(ms);
    const initCalls = () => srv.log.filter(x => /tops_init4|tops_s3_mine/.test(x)).length;

    // ---- 1 + 2 the notice and the happy path ----
    let g = await H.goBehind(p, U.u1, 5); const B1 = g.B, K1 = g.K; let L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'older', '1 setup: SERVER-BEHIND (older)', L.st.behind);
    ok(await p.evaluate(() => TOPS_S4SAVE.notice()), '1 the notice is shown');
    const txt = await p.evaluate(() => { const e = document.getElementById('s4hold'); return e ? { t: e.textContent, btn: e.querySelector('button').textContent } : null; });
    ok(txt && /Cloud save on hold/.test(txt.t) && txt.btn === 'Keep my local career', '1 it says the save is on hold and offers "Keep my local career"', txt);
    await p.evaluate(() => { window.TOPS_S4BUSY_TEST = true; }); ok(!(await p.evaluate(() => TOPS_S4SAVE.notice())), '1 hidden during a match'); await p.evaluate(() => { window.TOPS_S4BUSY_TEST = null; });
    ok(await p.evaluate(() => TOPS_S4SAVE.notice()), '1 shown again after the match');
    await H.play(p, K1 + 7); const pu1 = H.putsFor(U.u1);
    await p.evaluate(() => document.querySelector('#s4hold button').click()); await sleep(300);
    const ask = await p.evaluate(async () => { for (let i = 0; i < 60; i++) { const b = [...document.querySelectorAll('#msgReplies button')].map(x => x.textContent); if (b.length) return b; await new Promise(r => setTimeout(r, 200)); } return []; });
    ok(ask.length === 2 && ask[0] === 'Keep my local career' && ask[1] === 'Not now', '1 the button opens Jonno\'s chat with "Keep my local career" and "Not now"', ask);
    await p.evaluate(() => [...document.querySelectorAll('#msgReplies button')][1].click()); await sleep(900);
    L = await H.local(p); ok(L.st.behind && H.putsFor(U.u1) === pu1, '1 "Not now" changes nothing', [L.st.behind, H.putsFor(U.u1) - pu1]);
    await p.evaluate(() => document.querySelector('#s4hold button').click()); await sleep(300);
    await p.evaluate(async () => { for (let i = 0; i < 60; i++) { const b = [...document.querySelectorAll('#msgReplies button')]; if (b.length) { b[0].click(); return; } await new Promise(r => setTimeout(r, 200)); } });
    for (let i = 0; i < 40 && (await H.state(p)).behind; i++) await sleep(250); await H.quiet(p, 400); L = await H.local(p);
    const rp = srv.puts.filter(x => x.uid === U.u1).slice(pu1);
    ok(!L.st.behind && rp.length === 1 && rp[0].base === 3 && H.sv(U.u1) === 4 && H.bankOf(U.u1) === K1 + 7, '2 "Keep my local career": ONE write on the sv it read (3), the server row is now this career at sv 4', [L.st.behind, rp.length, H.sv(U.u1), H.bankOf(U.u1)]);
    const banks = await H.bkBanks(p); ok(banks.includes(300) && banks.includes(K1 + 7), '2 both copies were stored first: the server\'s (bank 300) and this phone\'s (bank ' + (K1 + 7) + ')', banks);
    ok(L.base === 4 && !L.unsent && (await H.flag(p, U.u1)) === null && !(await p.evaluate(() => TOPS_S4SAVE.notice())), '2 base is 4, flag removed, notice hidden', [L.base, L.unsent]);
    ok(JSON.parse(await H.confOf(p, U.u1)).sv === 4, '2 the conf record follows the new sv');
    await H.play(p, K1 + 9); await H.quiet(p, 300); ok(H.bankOf(U.u1) === K1 + 9 && H.sv(U.u1) === 5, '2 normal saving works again', [H.bankOf(U.u1), H.sv(U.u1)]);

    // ---- 3a the server moved between the read and the write ----
    g = await H.goBehind(p, U.u2, 5); const B2 = g.B; const stale = J(srv.rows[U.u2]); stale.sv = 3; srv.readAs[U.u2] = stale; const t2 = J(srv.rows[U.u2]); t2.sv = 4; t2.data.sv = 4; t2.data.career.bank = 4444; srv.rows[U.u2] = t2;
    await H.play(p, 2222); const r3 = await p.evaluate(() => TOPS_S4SAVE.keepLocal()); L = await H.local(p);
    ok(r3 && r3.ok === false && r3.why === 'stale', '3a the write met a newer row: refused as stale', r3);
    ok(L.st.behind && L.st.behind.kind === 'unverified' && L.st.behind.server === 4 && L.bank === 2222 && L.base === B2, '3a still behind (unverified, sv 4), local untouched', [L.st.behind, L.bank, L.base]);
    ok(H.sv(U.u2) === 4 && H.bankOf(U.u2) === 4444, '3a the server row is the other device\'s, untouched', [H.sv(U.u2), H.bankOf(U.u2)]); delete srv.readAs[U.u2];

    // ---- 3b a backup can't be stored: nothing is replaced ----
    g = await H.goBehind(p, U.u3, 5); await H.play(p, 3333); await p.evaluate(() => { window.__lsFail = /tops_s4_behind_bk/; }); const pu3 = H.putsFor(U.u3);
    const r3b = await p.evaluate(() => TOPS_S4SAVE.keepLocal()); L = await H.local(p);
    ok(r3b && r3b.ok === false && r3b.why === 'backup' && H.putsFor(U.u3) === pu3 && L.st.behind && L.bank === 3333, '3b no backup possible: no write, still behind, local kept', [r3b, H.putsFor(U.u3) - pu3, L.bank]);
    await p.evaluate(() => { window.__lsFail = null; });
    // 3c the connection fails
    srv.fail.tops_save4_put = 5; const r3c = await p.evaluate(() => TOPS_S4SAVE.keepLocal()); srv.fail.tops_save4_put = 0; L = await H.local(p);
    ok(r3c && r3c.ok === false && r3c.why === 'net' && L.st.behind && L.bank === 3333 && H.sv(U.u3) === 3, '3c the write fails: still behind, local kept, server untouched', [r3c, L.st.behind, H.sv(U.u3)]);
    // 3d not behind: nothing to do
    L = await H.upTo(p, U.u4, 3); const r3d = await p.evaluate(() => TOPS_S4SAVE.keepLocal()); ok(r3d && r3d.ok === false && r3d.why === 'not behind', '3d keepLocal when not behind does nothing', r3d);

    // ---- 4 missing row: sign-in ----
    L = await H.upTo(p, U.u5, 5); const B5 = L.base, K5 = L.bank; const row5 = J(srv.rows[U.u5]); delete srv.rows[U.u5]; const ic0 = initCalls(), pu5 = H.putsFor(U.u5);
    await H.reload2(p); const s5 = await H.sign(p, U.u5); await H.quiet(p, 500); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'missing' && L.bank === K5 && L.base === B5, '4a sign-in with no server row and a confirmed base: SERVER-BEHIND (missing), local kept', [L.st.behind, L.bank, L.base]);
    ok(initCalls() === ic0 && !srv.rows[U.u5] && H.putsFor(U.u5) === pu5, '4a the row was NOT recreated (no tops_init4, no save)', [initCalls() - ic0, !!srv.rows[U.u5]]);
    ok(s5.ready && await p.evaluate(() => TOPS_S4SAVE.notice()), '4a the game is usable and the notice is shown');
    await H.play(p, K5 + 3); await p.evaluate(() => { cloudPush(true); }); await H.quiet(p, 300); ok(H.putsFor(U.u5) === pu5 && initCalls() === ic0, '4a play and cloudPush send nothing', [H.putsFor(U.u5) - pu5]);
    const rk = await p.evaluate(() => TOPS_S4SAVE.keepLocal()); L = await H.local(p);
    ok(rk && rk.ok === false && rk.why === 'missing' && !srv.rows[U.u5] && initCalls() === ic0 && L.st.behind && L.bank === K5 + 3 && (await H.bks(p, U.u5)) >= 1, '4b keepLocal with no row: backed up, nothing created, still behind, local kept', [rk, !!srv.rows[U.u5], L.st.behind]);
    // 5 the row comes back as it was: proof by the conf record, the state ends and the progress goes up
    srv.rows[U.u5] = J(row5); await H.pull(p); await H.settle(p); L = await H.local(p);
    ok(!L.st.behind && H.bankOf(U.u5) === K5 + 3 && H.sv(U.u5) === B5 + 1, '5a the row back as this device confirmed it: SERVER-BEHIND ends, unsent progress went up', [L.st.behind, H.bankOf(U.u5), H.sv(U.u5)]);

    // ---- 4c missing row mid-session (pull) and a racing device ----
    L = await H.upTo(p, U.u6, 5); const B6 = L.base, K6 = L.bank, row6 = J(srv.rows[U.u6]); delete srv.rows[U.u6]; const ic1 = initCalls(), pu6 = H.putsFor(U.u6);
    await H.pull(p); await H.quiet(p, 200); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'missing' && L.bank === K6 && H.putsFor(U.u6) === pu6 && initCalls() === ic1, '4c a row that vanishes mid-session: SERVER-BEHIND (missing), nothing written or recreated', [L.st.behind]);
    const other = J(row6); other.sv = 1; other.data.sv = 1; other.data.career.bank = 1; srv.rows[U.u6] = other;   // another device created the row first
    await H.pull(p); await H.quiet(p, 300); await H.play(p, K6 + 5); await p.evaluate(() => { cloudPush(true); }); await H.quiet(p, 300); L = await H.local(p);
    ok(H.sv(U.u6) === 1 && H.bankOf(U.u6) === 1 && H.putsFor(U.u6) === pu6 && initCalls() === ic1, '5b the other device\'s new row is not overwritten (no write, no init)', [H.sv(U.u6), H.bankOf(U.u6), H.putsFor(U.u6) - pu6]);
    ok(L.st.behind && L.bank === K6 + 5 && L.base === B6, '5b this device stays behind with its career kept', [L.st.behind, L.bank]);
  } catch (e) { return H.crash(e); }
  return H.done('save v3 escape: the notice and Keep my local career back up both copies and write once on the sv just read; a missing row is never recreated');
})();
