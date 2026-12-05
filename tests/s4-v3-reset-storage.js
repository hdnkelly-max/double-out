// Save v3, part 3: a new career while the server is behind, and storage failures (tc/rollover.js, ChatGPT review 95). Pure-JS server, no Postgres.
//  1 reset race: behind, a new career is asked for, the fresh read is stale and the server has moved: the new career stays, nothing adopted or written
//  2 reset against a fresh older row: both copies stored, the server row replaced on purpose; the cached server sv is never used
//  3 a reset whose fresh read fails waits (behind, new career kept, no write); a new career when the server is NOT behind but moved ahead: behind, not adopted
//  4 storage failure, per key: backup (reset and keepLocal stop), conf record (removed, not left stale), behind marker (held in memory, a reload reads the server again)
//  5 backups: the same content is one backup even when volatile metadata differs, other content under the same hash is stored, the cap holds with a full store
// usage: node tests/s4-v3-reset-storage.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4v3.js')(dir, 'v3c'); const { ok, U, srv, J } = H;
  try {
    const p = await H.open2('');
    const sleep = ms => p.waitForTimeout(ms);
    const circ = uid => srv.rows[uid] && srv.rows[uid].data.career && srv.rows[uid].data.career.circuit;

    // ---- 1 reset race ----
    let g = await H.goBehind(p, U.u1, 5); const B1 = g.B, K1 = g.K;
    const trueRow = J(srv.rows[U.u1]); const stale = J(trueRow); srv.readAs[U.u1] = stale;   // the read keeps showing sv 3 ...
    const moved = J(trueRow); moved.sv = 4; moved.data.sv = 4; moved.data.career.bank = 4444; srv.rows[U.u1] = moved;   // ... while the server has moved to 4
    const pu1 = H.putsFor(U.u1); await p.evaluate(() => { newCareer(); }); await H.settle(p); await sleep(600); let L = await H.local(p);
    const loc = await p.evaluate(() => ({ r4: save.reset4, bank: career() && career().bank, hist: ((career() || {}).circuit || {}).history }));
    ok(L.st.behind && L.st.behind.kind === 'unverified' && L.st.behind.server === 4, '1 the server had moved to 4: SERVER-BEHIND (unverified), not reconciled', L.st.behind);
    ok(loc.bank !== K1 && loc.bank !== 4444 && (loc.hist || []).length === 0, '1 the new career is intact (not the old one, not the server\'s)', loc);
    ok(loc.r4 === 3, '1 the reset is still pending (reset4 = the base it was asked on, 3)', loc);
    ok(H.sv(U.u1) === 4 && H.bankOf(U.u1) === 4444 && srv.conflicts.length === 0, '1 the server row is the other device\'s, untouched, no conflict copy', [H.sv(U.u1), H.bankOf(U.u1), srv.conflicts.length]);
    ok(srv.puts.filter(x => x.uid === U.u1).slice(pu1).every(x => x.base === 3) && H.sv(U.u1) === 4, '1 every write that was tried was on the read\'s sv 3 and was refused (the 15 s read repeats while the read stays stale)', srv.puts.filter(x => x.uid === U.u1).slice(pu1));
    ok((await H.bkBanks(p)).includes(K1), '1 the career it replaced is in the backups', await H.bkBanks(p));
    delete srv.readAs[U.u1];

    // ---- 2 reset against a fresh older row ----
    g = await H.goBehind(p, U.u2, 5); const K2 = g.K; ok(!!circ(U.u2), '2 setup: the server career has a Circuit');
    await p.evaluate(() => { newCareer(); }); await H.settle(p); await sleep(400); L = await H.local(p);
    ok(!L.st.behind && H.sv(U.u2) === 4 && H.bankOf(U.u2) !== 300 && (circ(U.u2).history || []).length === 0 && L.base === 4, '2 a fresh read showed sv 3: both copies stored, the row replaced on purpose (sv 4), base follows', [L.st.behind, H.sv(U.u2), H.bankOf(U.u2), L.base]);
    const b2 = await H.bkBanks(p); ok(b2.includes(K2) && b2.includes(300), '2 backups hold this career and the server\'s row (bank 300)', b2);

    // ---- 3a a reset whose fresh read fails ----
    g = await H.goBehind(p, U.u3, 5); const pu3 = H.putsFor(U.u3); srv.fail.tops_saves_s4 = 99; await p.evaluate(() => { newCareer(); }); await sleep(600); await H.quiet(p, 200); L = await H.local(p);
    ok(L.st.behind && H.putsFor(U.u3) === pu3 && H.sv(U.u3) === 3, '3a the fresh read fails: still behind, no write, server untouched', [L.st.behind, H.putsFor(U.u3) - pu3]);
    srv.fail.tops_saves_s4 = 0; await H.pull(p); await H.settle(p); L = await H.local(p);
    ok(!L.st.behind && H.sv(U.u3) === 4 && (circ(U.u3).history || []).length === 0, '3a the next read lands: the reset goes through', [L.st.behind, H.sv(U.u3)]);
    // 3b not behind, a new career waits (offline), the server moves ahead meanwhile
    L = await H.upTo(p, U.u4, 5); const B4 = L.base; srv.fail.tops_save4_put = 99; await p.evaluate(() => { newCareer(); persist(); }); await H.quiet(p, 300); srv.fail.tops_save4_put = 0;
    const aheadRow = J(srv.rows[U.u4]); aheadRow.sv = B4 + 1; aheadRow.data.sv = B4 + 1; aheadRow.data.career.bank = 8484; srv.rows[U.u4] = aheadRow;
    const r3b = await p.evaluate(() => TOPS_S4SAVE.pushNow()); await H.quiet(p, 400); L = await H.local(p);
    ok(r3b && r3b.err === 'server behind' && L.st.behind && L.st.behind.kind === 'unverified' && L.bank !== 8484 && H.bankOf(U.u4) === 8484 && srv.conflicts.length === 0, '3b a new career waits and the server moved ahead: stale reply is not reconciled, nothing adopted, nothing overwritten', [r3b, L.st.behind, L.bank]);
    // 3c the reset stamp reaches storage before any reload
    L = await H.upTo(p, U.u5, 3); await p.evaluate(() => { newCareer(); }); const stamp = await p.evaluate(() => JSON.parse(localStorage.getItem(TOPS_SAVE_NS.key)).reset4);
    ok(stamp === (await H.local(p)).base, '3c reset4 is in the stored save straight after newCareer (a reload keeps the reset)', stamp);

    // ---- 4 storage failure, per key ----
    // 4a the backup key
    g = await H.goBehind(p, U.u6, 5); await H.play(p, g.K + 1); const K6 = g.K + 1; await p.evaluate(() => { window.__lsFail = /tops_s4_behind_bk/; }); const pu6 = H.putsFor(U.u6);   // (unsent play: content no backup holds yet)
    await p.evaluate(() => { newCareer(); }); L = await H.local(p); const same = await p.evaluate(() => ({ bank: career() && career().bank, r4: save.reset4 }));
    ok(L.st.behind && same.bank === K6 && same.r4 == null && H.putsFor(U.u6) === pu6, '4a no backup possible: the new career was refused, the old one is intact, no reset stamp', [same, H.putsFor(U.u6) - pu6]);
    ok((await H.evs(p, 's4_behind_reset_blocked')).length >= 1, '4a ...and it says so (s4_behind_reset_blocked)');
    await p.evaluate(() => { window.__lsFail = null; });
    // 4b the conf record
    L = await H.upTo(p, U.u7, 5); await p.evaluate(() => { window.__lsFail = /tops_s4_conf/; }); await H.play(p, 7001); await H.quiet(p, 300); const conf7 = await H.confOf(p, U.u7); L = await H.local(p);
    ok(conf7 === null && !L.unsent && (await H.evs(p, 's4_conf_failed')).length >= 1, '4b a conf record that can not be stored is removed, never left stale (and it is reported)', [conf7, L.unsent]);
    await p.evaluate(() => { window.__lsFail = null; });
    // 4c the behind marker
    L = await H.upTo(p, U.u8, 5); const K8 = L.bank, B8 = L.base; H.rollBack(U.u8, 3, 300); await p.evaluate(() => { window.__lsFail = /^tops_s4_behind:/; }); const pu8 = H.putsFor(U.u8);
    await H.pull(p); await H.play(p, K8 + 11); await p.evaluate(() => { cloudPush(true); }); await H.quiet(p, 400); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'older' && (await H.flag(p, U.u8)) === null && H.putsFor(U.u8) === pu8, '4c the marker can not be stored: behind in memory, no write this session', [L.st.behind, await H.flag(p, U.u8)]);
    ok((await H.evs(p, 's4_behind_marker_failed')).length >= 1, '4c ...and it is reported');
    await p.evaluate(() => { window.__lsFail = null; }); await H.reload2(p); await H.sign(p, U.u8); await H.quiet(p, 400); L = await H.local(p);
    ok(L.st.behind && L.st.behind.kind === 'older' && L.bank === K8 + 11 && H.putsFor(U.u8) === pu8 && H.sv(U.u8) === 3, '4c after a reload the server is read again: behind again, local kept, still no write', [L.st.behind, L.bank, H.putsFor(U.u8) - pu8]);

    // ---- 5 backups: content, not only the hash; volatile metadata; the cap with a full store ----
    const q = await H.open2(''); await H.upTo(q, U.u9, 3);   // a fresh page: a fresh store
    const r = await q.evaluate(() => { const snap = JSON.parse(JSON.stringify(save)); const a = TOPS_S4SAVE._bk(snap);
      const v = JSON.parse(JSON.stringify(snap)); v.funnel = { x: 1 }; v.sv = 99; v.base = 98; v.unsent = !snap.unsent; v.authSeen = !snap.authSeen; v.owner = 'x'; v.cloudUser = { id: 'y' }; const b = TOPS_S4SAVE._bk(v);
      return { a, b, n: TOPS_S4SAVE.behindBackups().length }; });
    ok(r.a === 'stored' && r.b === 'dup' && r.n === 1, '5a the same career with other volatile metadata (funnel, sv, base, unsent, owner) is one backup', r);
    const col = await q.evaluate(() => { const snap = JSON.parse(JSON.stringify(save)); snap.career.bank = 31415; const h = TOPS_S4SAVE._hash(snap), uid = TOPS_SAVE_NS.key.split(':')[1] || '';
      const other = JSON.parse(JSON.stringify(save)); other.career.bank = 27182; localStorage.setItem('tops_s4_behind_bk:' + TOPS_S4SAVE.state().uid + ':' + Date.now() + ':' + h, JSON.stringify(other));   // other content filed under this content's hash
      const res = TOPS_S4SAVE._bk(snap); return { res, n: TOPS_S4SAVE.behindBackups().length, banks: TOPS_S4SAVE.behindBackups().map(k => JSON.parse(localStorage.getItem(k)).career.bank) }; });
    ok(col.res === 'stored' && col.banks.includes(31415) && col.banks.includes(27182), '5b other content under the same hash is stored, not treated as a duplicate', col);
    for (let i = 1; i <= 4; i++) { await q.evaluate(i => { const s = JSON.parse(JSON.stringify(save)); s.career.bank = 6000 + i; TOPS_S4SAVE._bk(s); }, i); await q.waitForTimeout(5); }
    let banks = await H.bkBanks(q); ok(banks.length === 3 && banks.includes(6004) && banks.includes(6003) && banks.includes(6002), '5c the newest 3 are kept', banks);
    // a store that refuses a 4th item: room is made first, the newest copy is kept
    await q.evaluate(() => { window.__lsFail = { test: k => /^tops_s4_behind_bk:/.test(k) && Object.keys(localStorage).filter(x => x.startsWith('tops_s4_behind_bk:')).length >= 3 }; });
    const full = await q.evaluate(() => { const s = JSON.parse(JSON.stringify(save)); s.career.bank = 6100; const res = TOPS_S4SAVE._bk(s); return { res, banks: TOPS_S4SAVE.behindBackups().map(k => JSON.parse(localStorage.getItem(k)).career.bank) }; });
    ok(full.res === 'stored' && full.banks.length === 3 && full.banks.includes(6100) && !full.banks.includes(6002), '5d a full store: the oldest goes first, the newest copy is stored, still 3', full);
    const none = await q.evaluate(() => { window.__lsFail = /^tops_s4_behind_bk:/; const s = JSON.parse(JSON.stringify(save)); s.career.bank = 6200; const res = TOPS_S4SAVE._bk(s); return { res, n: TOPS_S4SAVE.behindBackups().length }; });
    ok(none.res === 'failed', '5e a store that refuses everything reports "failed"', none); await q.evaluate(() => { window.__lsFail = null; });
  } catch (e) { return H.crash(e); }
  return H.done('save v3 resets and storage: a stale reset read never replaces the new career, a failed backup stops the replacement, per-key storage failures stay safe, backups compare content');
})();
