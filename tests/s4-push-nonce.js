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
    const B = await H.open('prod', ''); await H.fake(B); await H.signIn(B, U.u1); await H.settle(B); /* the second phone's own first saves (the game fills a career in when it is shown) land before the case starts, and A is on them: otherwise A is the one that is behind */ if (H.level) ok(await H.level(U.u1, A, B), '4 setup: both phones on the newest save');
    const cf4 = (await H.conflicts(U.u1)).length;
    const left = await A.evaluate(() => { const l = window.__fail.tops_save4_put | 0; window.__fail = {}; window.__drop.tops_save4_put = 1; return l; });   /* part 3's dead connection is over, whether or not all three failures were used up */ await buy(A, 'n_nine', 5); await push(A); let n9 = false; for (let i = 0; i < 60 && !n9; i++) { n9 = ((await H.row(U.u1)).data.shopBought || []).includes('n_nine'); if (!n9) await A.waitForTimeout(200); } ok(n9, '4 setup: A\'s save reached the server', await A.evaluate(left => ({ left, st: TOPS_S4SAVE.state(), calls: window.__calls.slice(-6), bought: (save.shopBought || []).slice(-3) }), left));
    await buy(B, 'n_b', 5); await push(B); await H.settle(B);
    const cfs = await H.conflicts(U.u1);
    const r4 = (await H.row(U.u1)).data.shopBought || [], onTop = r4.includes('n_nine') && r4.includes('n_b');   // B can also have heard of A's save by itself just before it wrote (it looks every 15 s): then its purchase is simply next, and nothing is in conflict
    ok(onTop ? cfs.length === cf4 : cfs.length === cf4 + 1 && (cfs[cfs.length - 1].data.shopBought || []).includes('n_b'), '4 a real second device is still a conflict', { cf: cfs.map(x => [x.reason, (x.data.shopBought || []).slice(-1)]), server: r4.slice(-3), b: await B.evaluate(() => TOPS_S4SAVE.state()) });
    await push(A); await H.settle(A);
    ok((await H.conflicts(U.u1)).length === cfs.length, '4 and A\'s own retry adds none', (await H.conflicts(U.u1)).length - cf4);

    // 5
    const cf5 = (await H.conflicts(U.u1)).length, ids5 = [];
    for (let i = 0; i < 20; i++) { const id = 'ch_' + i; ids5.push(id); await A.evaluate(() => { window.__drop.tops_save4_put = 1; }); await buy(A, id, 1); await push(A); }
    await push(A); await H.settle(A); await push(A); await H.settle(A);
    const b5 = (await H.row(U.u1)).data.shopBought || [];
    ok(ids5.every(x => b5.filter(y => y === x).length === 1) && (await H.conflicts(U.u1)).length === cf5 && (await msg(A)) === 0, '5 20 lost replies: every purchase once, no conflict', { missing: ids5.filter(x => b5.filter(y => y === x).length !== 1), cf: (await H.conflicts(U.u1)).length - cf5 });

    // 6: an edit lands in the middle of the recovery push
    await A.evaluate(() => { window.__drop.tops_save4_put = 1; }); await buy(A, 'rc_one', 2); await push(A); await A.waitForTimeout(600);
    await buy(A, 'rc_two', 2);
    const racing = A.evaluate(() => TOPS_S4SAVE.pushNow()); await buy(A, 'rc_three', 2); await racing;
    const mid = await A.evaluate(() => TOPS_S4SAVE.state().unsent);
    await push(A); await H.settle(A); await push(A); await H.settle(A);
    const b6 = (await H.row(U.u1)).data.shopBought || [], fin6 = await A.evaluate(() => ({ un: TOPS_S4SAVE.state().unsent, bought: save.shopBought || [] }));
    ok(['rc_one', 'rc_two', 'rc_three'].every(x => b6.filter(y => y === x).length === 1 && fin6.bought.includes(x)) && !fin6.un && (await H.conflicts(U.u1)).length === cf5 && (await msg(A)) === 0, '6 an edit during recovery is kept and saved once', { b6: b6.slice(-4), fin6, mid, cf: (await H.conflicts(U.u1)).length - cf5 });

    // 7: reload with an unresolved push
    await A.evaluate(() => { window.__drop.tops_save4_put = 1; }); await buy(A, 'rl_one', 2); await push(A); await A.waitForTimeout(500); await buy(A, 'rl_two', 2);
    const cf7 = (await H.conflicts(U.u1)).length;
    await A.evaluate(() => { clearTimeout(NET.pushT); }); await H.reload(A); await H.fake(A); await H.signIn(A, U.u1); await H.settle(A);
    const r7 = await H.row(U.u1), c7 = await H.conflicts(U.u1), have7 = x => (r7.data.shopBought || []).includes(x) || c7.some(c => (c.data.shopBought || []).includes(x)) || false;
    const l7 = await A.evaluate(() => ({ b: save.shopBought || [], un: TOPS_S4SAVE.state().unsent, kept: (TOPS_S4SAVE.conflicts() || []).length }));
    ok((r7.data.shopBought || []).filter(x => x === 'rl_one').length === 1 && (have7('rl_two') || l7.b.includes('rl_two')), '7 after a reload nothing is lost: the landed purchase once, the unsent one kept somewhere', { srv: (r7.data.shopBought || []).slice(-3), cf: c7.length - cf7, l7 });
    ok(!l7.un || l7.b.includes('rl_two'), '7 unsent edits are never cleared by a reload', l7);

    // 8: an outside sign-out and back in
    await A.evaluate(() => { window.__drop.tops_save4_put = 1; }); await buy(A, 'so_one', 2); await push(A); await A.waitForTimeout(500); await buy(A, 'so_two', 2);
    await A.evaluate(() => { clearTimeout(NET.pushT); TOPS_S4SAVE.invalidate(); }); await H.signIn(A, U.u1); await H.settle(A);
    const r8 = await H.row(U.u1), c8 = await H.conflicts(U.u1), l8 = await A.evaluate(() => ({ b: save.shopBought || [], un: TOPS_S4SAVE.state().unsent }));
    ok((r8.data.shopBought || []).filter(x => x === 'so_one').length === 1 && ((r8.data.shopBought || []).includes('so_two') || c8.some(c => (c.data.shopBought || []).includes('so_two')) || l8.b.includes('so_two')), '8 after sign-out and back in nothing is lost, the landed purchase is there once', { srv: (r8.data.shopBought || []).slice(-3), l8 });

    // 9: an OLD client (no nonce code) pulled the row and saved it back: it carries A's pn forward with its own edit. A's stale retry must NOT take that save for its own.
    await push(A); await H.settle(A); const cf9 = (await H.conflicts(U.u1)).length;
    await A.evaluate(() => { window.__drop.tops_save4_put = 1; }); await buy(A, 'od_a1', 3); await push(A); await A.waitForTimeout(600);
    const rr = await H.row(U.u1);   // A's save is on the server, carrying A's pn
    await H.as(U.u1, 'rpc', 'tops_save4_put', { p_data: Object.assign({}, rr.data, { shopBought: (rr.data.shopBought || []).concat('od_old_device'), base: rr.sv, owner: U.u1 }) });   // what an old client sends: the pulled save + its edit, pn carried
    await buy(A, 'od_a2', 3); await push(A); await H.settle(A); await push(A); await H.settle(A);
    const r9 = await H.row(U.u1), c9 = await H.conflicts(U.u1);
    const kept9 = (r9.data.shopBought || []).includes('od_old_device') || c9.slice(cf9).some(c => (c.data.shopBought || []).includes('od_old_device'));
    ok(kept9, '9 the old client\'s edit is never lost (on the server or kept as a conflict copy)', { srv: (r9.data.shopBought || []).slice(-3), cf: c9.length - cf9 });
    ok(c9.length > cf9, '9 a carried-over pn is still a real second-device conflict', c9.length - cf9);

    // 10: the server side, straight through the RPC (no browser): an OLD client sends no pn at all
    {
      const r = await H.row(U.u1), body = Object.assign({}, r.data, { shopBought: (r.data.shopBought || []).concat('old_nopn'), base: r.sv, owner: U.u1 }); delete body.pn;
      const un = x => (x && x.data) || x, a1 = un(await H.as(U.u1, 'rpc', 'tops_save4_put', { p_data: body })), r1 = await H.row(U.u1);
      ok(a1 && a1.ok === true && r1.sv === r.sv + 1 && (r1.data.shopBought || []).includes('old_nopn') && !('pn' in r1.data), '10 a save with no pn lands through the same RPC, one version up, no pn stored', { a1, sv: [r.sv, r1.sv] });
      // 11: the same push sent twice (a retry after a lost reply): the version moves once, the second answer is stale with the stored save
      const a2 = un(await H.as(U.u1, 'rpc', 'tops_save4_put', { p_data: body })), r2 = await H.row(U.u1);
      ok(a2 && a2.ok === false && a2.err === 'stale' && r2.sv === r1.sv && (r2.data.shopBought || []).filter(x => x === 'old_nopn').length === 1, '11 a duplicate push does not bump the version twice and does not write twice', { a2: a2 && a2.err, sv: [r1.sv, r2.sv] });
      // 12: a new client's pn rides in the row; the RPC keeps it, an old client's save of that row loses nothing (the row only gains/keeps keys)
      const body3 = Object.assign({}, r2.data, { pn: 'abc123', base: r2.sv, owner: U.u1 }); const a3 = un(await H.as(U.u1, 'rpc', 'tops_save4_put', { p_data: body3 })), r3 = await H.row(U.u1);
      ok(a3 && a3.ok === true && r3.data.pn === 'abc123', '12 the server stores pn with the save and changes nothing else', { a3, pn: r3.data.pn });
      const keys2 = Object.keys(r2.data).filter(k => !['sv'].includes(k)), lost = keys2.filter(k => !(k in r3.data));
      ok(lost.length === 0, '12 no field of the old row is missing after a save carrying pn', lost);
    }
  } catch (e) { return H.crash(e); }
  return H.done('a lost reply followed by more edits on the same device counts as our own save (no conflict copy, no "other device was ahead"); offline replays land once; a real second device is still a conflict');
})();
