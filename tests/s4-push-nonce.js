// S4 push nonce: a reply lost after the server took the save, then MORE edits on the same device, then the retry.
// Before: the retry came back "stale" with the older payload, did not equal the newer local save, and was treated as another device
// (a conflict copy + "Your other device was ahead"). Now the push carries its own mark (pn); a stale reply whose newest save has our mark counts as ours.
//  1 lost reply, then a further edit, then retry: no conflict copy, no message, the first purchase is on the server once, the device moves on from it and the second edit lands in the next save
//  2 several lost replies in a row with edits between: still one chain, never a conflict
//  3 offline (failed sends, nothing committed), edits meanwhile, back online: one save, no conflict
//  4 a real second device that wrote after us is still a conflict (the mark is ours only when ours is the newest save)
// usage: TOPS_PG=postgres://... node tests/s4-push-nonce.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4launch.js')(dir, 'pn'); const { ok, U } = H;
  try {
    await H.db({ s3saves: [[U.u1, { sv: 12, season: 1, name: 'You', career: { circuit: { level: 1, history: [{ id: 'club_night', fin: 'W' }] } } }]] });
    const A = await H.open('prod', ''); await H.fake(A);
    await H.signIn(A, U.u1); await H.settle(A);
    const buy = (P, id, n) => P.evaluate(([id, n]) => { const c = career(); c.bank -= n; if (c.circuit) c.circuit.bank = c.bank; save.shopBought = (save.shopBought || []).concat(id); persist(); }, [id, n]);
    const push = P => P.evaluate(() => TOPS_S4SAVE.pushNow());
    const msg = P => P.evaluate(() => (window.__fl || []).filter(x => /other device was ahead/.test(x)).length);
    await A.evaluate(() => { if (!career() || !career().circuit) newCareer(); career().bank = 500; career().circuit.bank = 500; persist(); return TOPS_S4SAVE.pushNow(); }); await H.settle(A);
    const cf0 = (await H.conflicts(U.u1)).length;

    // 1
    const r0 = await H.row(U.u1);
    await A.evaluate(() => { window.__drop.tops_save4_put = 1; }); await buy(A, 'n_one', 30); await push(A); await A.waitForTimeout(800);
    await buy(A, 'n_two', 20);                       // a further edit while the lost reply is still unknown
    await push(A); await H.settle(A);
    const r1 = await H.row(U.u1), l1 = await A.evaluate(() => ({ base: save.base, bought: save.shopBought || [], st: TOPS_S4SAVE.state() }));
    ok((await H.conflicts(U.u1)).length === cf0 && (await msg(A)) === 0, '1 no conflict copy, no "other device was ahead"', { cf: (await H.conflicts(U.u1)).length - cf0, msg: await msg(A) });
    ok((r1.data.shopBought || []).filter(x => x === 'n_one').length === 1 && (r1.data.shopBought || []).includes('n_two'), '1 both purchases on the server, the first once', r1.data.shopBought);
    ok(l1.base === r1.sv && !l1.st.unsent && !l1.st.stopped && r1.sv >= r0.sv + 2, '1 the device is on the newest save and nothing is waiting', { l1: l1.base, sv: r1.sv, st: l1.st });
    ok(r1.data.career.bank === r0.data.career.bank - 50, '1 money taken once each', [r0.data.career.bank, r1.data.career.bank]);

    // 2
    await A.evaluate(() => { window.__drop.tops_save4_put = 2; }); await buy(A, 'n_three', 10); await push(A); await A.waitForTimeout(500);
    await buy(A, 'n_four', 10); await push(A); await A.waitForTimeout(500); await buy(A, 'n_five', 10); await push(A); await H.settle(A); await push(A); await H.settle(A);
    const r2 = await H.row(U.u1), b2 = r2.data.shopBought || [];
    ok(['n_three', 'n_four', 'n_five'].every(x => b2.filter(y => y === x).length === 1) && (await H.conflicts(U.u1)).length === cf0 && (await msg(A)) === 0, '2 a chain of lost replies: each purchase once, no conflict', { b2, cf: (await H.conflicts(U.u1)).length - cf0 });
    ok((await A.evaluate(() => !TOPS_S4SAVE.state().unsent)), '2 nothing left unsent');

    // 3
    await A.evaluate(() => { window.__fail.tops_save4_put = 3; }); await buy(A, 'n_six', 5); await push(A); await buy(A, 'n_seven', 5); await push(A); await buy(A, 'n_eight', 5); await push(A);
    await push(A); await H.settle(A); await push(A); await H.settle(A);
    const r3 = await H.row(U.u1), b3 = r3.data.shopBought || [];
    ok(['n_six', 'n_seven', 'n_eight'].every(x => b3.filter(y => y === x).length === 1) && (await H.conflicts(U.u1)).length === cf0 && (await msg(A)) === 0, '3 offline replay lands once, no conflict', { b3, cf: (await H.conflicts(U.u1)).length - cf0 });

    // 4: A's save lands with the reply lost, then B (older base) writes: not ours, a real conflict on B
    const B = await H.open('prod', ''); await H.fake(B); await H.signIn(B, U.u1); await H.settle(B);   // the second phone arrives now, on A's newest save
    await A.evaluate(() => { window.__drop.tops_save4_put = 1; }); await buy(A, 'n_nine', 5); await push(A); await A.waitForTimeout(800);
    await buy(B, 'n_b', 5); await push(B); await H.settle(B);
    const cfs = await H.conflicts(U.u1);
    ok(cfs.length === cf0 + 1 && (cfs[cfs.length - 1].data.shopBought || []).includes('n_b'), '4 a real second device is still a conflict', cfs.map(x => [x.reason, (x.data.shopBought || []).slice(-1)]));
    await push(A); await H.settle(A);
    ok((await H.conflicts(U.u1)).length === cf0 + 1, '4 and A\'s own retry adds none', (await H.conflicts(U.u1)).length - cf0);
  } catch (e) { return H.crash(e); }
  return H.done('a lost reply followed by more edits on the same device counts as our own save (no conflict copy, no "other device was ahead"); offline replays land once; a real second device is still a conflict');
})();
