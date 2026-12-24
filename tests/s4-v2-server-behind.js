// Save v2, part 1: the SERVER-BEHIND state (tc/rollover.js). A server row older than this device's confirmed save (sv < base), a malformed sv, or
// the same sv with other data must never replace local data and never be written over: cloud writes stop, a backup is kept, local play goes
// on, and the state outlasts reloads until the server reads at or past this device's base again. Pure-JS server (tests/_s4v2.js), no Postgres.
//  1 CAS-rejecting server (rolled back to sv 3, device at base 5+): sign-in, then play, push, pull: no write reaches it, nothing adopted
//  5 persistent across reloads (a backup is not stored twice); recovery after a reload when the server reaches the base again
//  2 the roll-back appears mid-session: the push is answered "stale" with an OLDER sv: not reconciled (nothing adopted), writes stop
//  3 unsent local progress vs an older server at sign-in: kept, not adopted (v1 kept a copy and then adopted)
//  4 a stale READ that later recovers: writes blocked meanwhile; once the read is right again the unsent progress goes up
//  6 malformed sv (non-numeric, missing, negative, fractional): kept as is, never adopted, never an NaN base; empty device: read again
//  7 the same sv with other data: a conflict (kept, no overwrite), also for unsent progress that would "resume"
// usage: node tests/s4-v2-server-behind.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4v2.js')(dir, 'v2a'); const { ok, U, srv } = H; const J = o => JSON.parse(JSON.stringify(o));
  try {
    const p = await H.open2('');
    const rollBack = (uid, sv, bank) => { const r = J(srv.rows[uid]); r.sv = sv; r.data.sv = sv; r.data.career.bank = bank; srv.rows[uid] = r; return r; };
    const sv = uid => srv.rows[uid] && srv.rows[uid].sv, bankOf = uid => srv.rows[uid] && srv.rows[uid].data.career.bank;

    // ---- 1 sign-in against an older server, then play / push / pull ----
    let L = await H.upTo(p, U.u1, 5); const B1 = L.base, K1 = L.bank;
    ok(B1 >= 5 && B1 === sv(U.u1) && !L.unsent, '1 setup: device and server at the same sv, clean', [B1, sv(U.u1), L.unsent]);
    const orig1 = J(srv.rows[U.u1]); rollBack(U.u1, 3, 300);
    await H.reload2(p); await H.sign(p, U.u1); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'older' && L.st.behind.server === 3 && L.st.behind.base === B1, '1 sign-in against sv 3 with base ' + B1 + ': SERVER-BEHIND (older)', L.st.behind);
    ok(L.bank === K1 && L.base === B1 && L.st.ready, '1 local data kept and the game is usable', [L.bank, K1, L.base, L.st.ready]);
    ok(srv.conflicts.length === 0, '1 nothing was written to the server (no conflict copy either)', srv.conflicts);
    ok(L.bk.length === 1, '1 one backup kept', L.bk); ok(L.ev === 1, '1 s4_server_version_regression logged once', L.ev);
    ok((await p.evaluate(() => window.__ev.filter(e => e[0] === 's4_stale_read_kept').length)) === 0, '1 the v1 event name is gone');
    await H.play(p, 600); await p.evaluate(() => { cloudPush(true); }); await p.evaluate(() => TOPS_S4SAVE.pull()); await p.evaluate(() => TOPS_S4SAVE.pull()); await H.quiet(p, 600);
    L = await H.local(p);
    ok(L.puts === 0, '1 play + push + cloudPush + pull sent no save to the server', L.puts); ok(L.bank === 600 && L.base === B1 && L.unsent, '1 local progress kept, base unchanged, flagged unsent', [L.bank, L.base, L.unsent]);
    ok(sv(U.u1) === 3 && bankOf(U.u1) === 300, '1 the server row was not touched', [sv(U.u1), bankOf(U.u1)]);
    ok(L.st.behind && L.st.behind.kind === 'older', '1 still SERVER-BEHIND', L.st.behind);

    // ---- 5 persistent across reloads, one backup per content, then recovery when the server reaches the base again ----
    await H.reload2(p); ok(await H.stable(p), '5 setup: the page settled after the reload'); await H.sign(p, U.u1); const n1 = (await H.local(p)).bk.length;   // settled first: the game's own load-time changes to the save are not racing the backup
    await H.reload2(p); await H.stable(p); await H.sign(p, U.u1); L = await H.local(p); const banks = await H.bkBanks(p);
    ok(L.st.behind && L.st.behind.kind === 'older' && L.bank === 600 && L.base === B1 && L.puts === 0, '5 reloads: still SERVER-BEHIND, bank 600 kept, no writes', [L.st.behind, L.bank, L.puts]);
    ok(await p.evaluate(() => !!localStorage.getItem('tops_s4_behind:' + TOPS_S4SAVE.state().uid)), '5 the state is stored for the account');
    ok(L.bk.length === n1 && n1 <= 3, '5 a reload with the same content stores no new backup', [n1, L.bk.length]);
    ok(banks.includes(K1) && banks.includes(600), '5 backups hold the saved career and the later play', banks);
    srv.rows[U.u1] = J(orig1);   // the server reads the sv the device confirmed, with what it confirmed
    await H.reload2(p); await H.sign(p, U.u1); await H.settle(p); L = await H.local(p);
    ok(!L.st.behind && L.st.ready, '5 the server back at the base: SERVER-BEHIND ends', L.st.behind);
    ok(sv(U.u1) > B1 && bankOf(U.u1) === 600 && L.base === sv(U.u1), '5 the unsent progress went up (bank 600) and the device is on the new sv', [sv(U.u1), bankOf(U.u1), L.base, L.unsent]);

    // ---- 2 the roll-back appears while playing: a push answered stale with an older sv ----
    L = await H.upTo(p, U.u2, 5); const B2 = L.base; const stale2 = rollBack(U.u2, 3, 300);
    const r2 = await H.play(p, 650); L = await H.local(p);
    ok(r2 && r2.err === 'server behind', '2 the push got a stale reply with sv 3 < base: answered as server behind, not reconciled', r2);
    ok(L.st.behind && L.st.behind.kind === 'older' && L.st.behind.server === 3, '2 SERVER-BEHIND entered from the push', L.st.behind);
    ok(L.bank === 650 && L.base === B2 && L.unsent, '2 nothing adopted: bank 650, base unchanged, unsent', [L.bank, L.base, L.unsent]);
    ok(!L.st.pendConflict && !L.st.stopped, '2 no conflict queued, saving not stopped', L.st);
    await H.play(p, 700); await p.evaluate(() => TOPS_S4SAVE.pull()); await H.quiet(p, 500); const L2 = await H.local(p);
    ok(L2.puts === L.puts && L2.bank === 700 && sv(U.u2) === 3 && bankOf(U.u2) === stale2.data.career.bank, '2 later play, push and pull send nothing more; server untouched', [L.puts, L2.puts, sv(U.u2)]);
    ok(srv.conflicts.length === 0, '2 no conflict copy written to the server', srv.conflicts);

    // ---- 3 unsent local progress vs an older server at sign-in ----
    L = await H.upTo(p, U.u3, 5); const B3 = L.base; srv.fail.tops_save4_put = 99; await H.play(p, 777); await H.quiet(p, 300); srv.fail.tops_save4_put = 0; L = await H.local(p);
    ok(L.unsent && L.bank === 777 && L.base === B3, '3 setup: unsent bank 777 (the push failed)', [L.unsent, L.bank, L.base]);
    rollBack(U.u3, 3, 300); await H.reload2(p); await H.sign(p, U.u3); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'older', '3 unsent + older server at sign-in: SERVER-BEHIND', L.st.behind);
    ok(L.bank === 777 && L.unsent && L.base === B3, '3 the unsent progress is still here (not replaced by the older row)', [L.bank, L.unsent, L.base]);
    ok(srv.conflicts.length === 0 && L.puts === 0, '3 no keep-and-adopt, no writes', [srv.conflicts.length, L.puts]);

    // ---- 4 a stale READ (the true row is fine) that later recovers ----
    L = await H.upTo(p, U.u4, 5); const true4 = J(srv.rows[U.u4]), B4 = L.base; const old4 = J(true4); old4.sv = 3; old4.data.sv = 3; old4.data.career.bank = 300; srv.readAs[U.u4] = old4;
    await H.play(p, 450); await p.evaluate(() => TOPS_S4SAVE.pull()); await H.quiet(p, 300); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'older' && L.bank === 450, '4 a stale read: SERVER-BEHIND, local bank 450 kept', [L.st.behind, L.bank]);
    const p4 = L.puts; await H.play(p, 460); L = await H.local(p); ok(L.puts === p4 && L.unsent, '4 a save while behind sends nothing', [L.puts, p4]);
    delete srv.readAs[U.u4]; await p.evaluate(() => TOPS_S4SAVE.pull()); await H.settle(p); L = await H.local(p);
    ok(!L.st.behind, '4 the next read is right: SERVER-BEHIND ends', L.st.behind);
    ok(sv(U.u4) > B4 && bankOf(U.u4) === 460 && L.base === sv(U.u4) && !L.unsent, '4 and the unsent progress went up (bank 460)', [sv(U.u4), bankOf(U.u4), L.base, L.unsent]);

    // ---- 6 malformed sv ----
    L = await H.upTo(p, U.u5, 5); const good5 = J(srv.rows[U.u5]), B5 = L.base, K5 = L.bank; let allKept = true, never = true;
    for (const v of ['abc', null, undefined, -2, 7.5, '', {}, '9e3', 'Infinity']) {
      const row = J(good5); if (v === undefined) delete row.sv; else row.sv = v; srv.rows[U.u5] = row;
      await p.evaluate(() => TOPS_S4SAVE.pull()); await H.quiet(p, 150); const s = await H.local(p);
      if (!(s.st.behind && s.st.behind.kind === 'malformed' && s.bank === K5 && s.base === B5 && s.puts === L.puts)) { allKept = false; ok(false, '6 malformed sv ' + JSON.stringify(v) + ' kept as is', [s.st.behind, s.bank, s.base, s.puts]); }
      if (!Number.isFinite(s.base)) never = false;
      srv.rows[U.u5] = J(good5); await p.evaluate(() => TOPS_S4SAVE.pull()); await H.quiet(p, 100); }
    ok(allKept && never, '6 each malformed sv: SERVER-BEHIND (malformed), local kept, base still a number, no writes');
    { const s = await H.local(p); ok(!s.st.behind, '6 a good sv again: SERVER-BEHIND ends', s.st.behind); }
    // a device with nothing to protect reads again instead of adopting a version it can't trust
    srv.rows[U.u6] = { sv: 'abc', data: { name: 'Z', born4: { at: 'x', from: 'archive', v: 1 }, schema4: 1, season: 4, career: { bank: 9 } } };
    const s6 = await H.sign(p, U.u6); L = await H.local(p);
    ok(!s6.ready && s6.why === 'bad version' && !(L.base > 0), '6 empty device + malformed sv: not adopted, not ready, read again', [s6.ready, s6.why, L.base]);

    // ---- 7 equal sv, different data ----
    L = await H.upTo(p, U.u7, 5); const same7 = J(srv.rows[U.u7]), B7 = L.base;
    srv.readAs[U.u7] = J(same7); await p.evaluate(() => TOPS_S4SAVE.pull()); await H.quiet(p, 200); L = await H.local(p); ok(!L.st.behind, '7 the same sv with the same data is not a conflict', L.st.behind); delete srv.readAs[U.u7];
    const changed = J(same7); changed.data.career.bank = 4242; srv.rows[U.u7] = changed;   // an admin restore that reused the sv
    await p.evaluate(() => TOPS_S4SAVE.pull()); await H.quiet(p, 300); await H.play(p, 520); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'diverged' && L.bank === 520 && L.base === B7, '7 same sv, other data: SERVER-BEHIND (diverged), local kept', [L.st.behind, L.bank, L.base]);
    ok(bankOf(U.u7) === 4242 && sv(U.u7) === B7, '7 the server row was not overwritten', [bankOf(U.u7), sv(U.u7)]);
    const p7 = L.puts; await H.play(p, 530); L = await H.local(p); ok(L.puts === p7, '7 no write while diverged', [L.puts, p7]);
    // unsent progress that would "resume" on the same base: a conflict instead
    L = await H.upTo(p, U.u1, 6); const B1b = L.base; srv.fail.tops_save4_put = 99; await H.play(p, 888); await H.quiet(p, 300); srv.fail.tops_save4_put = 0;
    const cur1 = J(srv.rows[U.u1]); cur1.data.career.bank = 31337; srv.rows[U.u1] = cur1;
    await H.reload2(p); await H.sign(p, U.u1); await H.quiet(p, 600); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'diverged' && L.bank === 888 && L.unsent && L.base === B1b, '7 unsent at the same sv with other server data: SERVER-BEHIND (diverged), not resumed', [L.st.behind, L.bank, L.unsent]);
    ok(L.puts === 0 && bankOf(U.u1) === 31337, '7 and nothing was written over the server row', [L.puts, bankOf(U.u1)]);
  } catch (e) { return H.crash(e); }
  return H.done('save v2: older, malformed and same-sv-other-data server rows keep local data, block cloud writes, store one capped backup, survive reloads and end when the server catches up');
})();
