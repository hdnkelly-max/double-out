// IAB guard r9 (ChatGPT review): late sign-in vs the creator, a timed-out write that lands after a newer one, an account switch / sign-out with operations in flight.
// Pure-JS server (tests/_s4v2.js, mirrors tops_save4_put's compare-and-set), no Postgres, never Supabase. Real UUIDs; the slots are asserted.
//  B  a late sign-in while the player is in the creator: no slot swap, no read, the new career is made and kept; at the title the sign-in goes on and the career is still in its slot
//  W  a write that outlives the 15 s client timeout reaches the server AFTER a newer write: the server refuses it (compare-and-set on base), the newer save stays
//  U  an account switch, and a sign-out, while a read is in flight: the stale reply lands nowhere
// usage: node tests/s4-iab-r9.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4v2.js')(dir, 'iabr9'); const { ok, U, srv } = H;
  const bankOf = p => p.evaluate(() => (career() || {}).bank);
  // seed an account row: u2 (bank 222) and u3 (bank 333), each from its own page
  for (const [uid, bank] of [[U.u2, 222], [U.u3, 333], [U.u4, 444]]) { const q = await H.open2(''); await H.upTo(q, uid, 2); await H.play(q, bank); await H.quiet(q, 300); await q.context().close(); }
  ok(srv.rows[U.u2] && srv.rows[U.u3] && srv.rows[U.u4], 'seeded three accounts', Object.keys(srv.rows));
  // B ---------------------------------------------------------------------------------------------------------
  { const B0 = srv.log.filter(l => l === 'sel:tops_saves_s4:' + U.u4).length; const p = await H.open2('');
    const st0 = await p.evaluate(() => ({ who: TOPS_LAUNCH.who(), on: AUTHG.on })); ok(st0.on && st0.who === 'guest', 'B: guard on, guest slot', st0);
    await p.evaluate(u => { NET.pullLate = 1; NET.offline = 1; showScreen('creator'); window.__si = netSignedIn({ id: u, user_metadata: { full_name: 'Late' } }); }, U.u4);
    await p.evaluate(() => { newCareer(); career().bank = 777; persist(); }); await p.waitForTimeout(3000);
    const b1 = await p.evaluate(() => ({ bank: (career() || {}).bank, who: TOPS_LAUNCH.who(), cre: !document.getElementById('creator').hidden, ready: TOPS_S4SAVE.state().ready }));
    ok(b1.bank === 777 && b1.who === 'guest' && b1.cre && !b1.ready, 'B: in the creator the late sign-in swapped nothing', b1);
        const reads = () => srv.log.filter(l => l === 'sel:tops_saves_s4:' + U.u4).length - B0; const r0 = reads(); ok(r0 === 0, 'B: no cloud read while in the creator', r0);
    await p.evaluate(() => { showTitle(); }); for (let i = 0; i < 20 && !reads(); i++) await p.waitForTimeout(1000);
    ok(reads() > 0, 'B: at the title the sign-in went on (read made)', reads()); await p.waitForTimeout(3000);
    const b2 = await p.evaluate(() => { let g = null; try { g = JSON.parse(localStorage.getItem('doubleout_s4:guest')); } catch (e) {} return { guestBank: g && g.career && g.career.circuit && g.career.circuit.bank, guestC: g && g.career && g.career.bank, bank: (career() || {}).bank, who: TOPS_LAUNCH.who() }; });
    ok(b2.guestC === 777 || b2.guestBank === 777 || b2.bank === 777, 'B: the new career is still kept (in the guest slot or the account slot)', b2);
    await p.context().close(); }
  // W ---------------------------------------------------------------------------------------------------------
  { const p = await H.open2(''); await H.upTo(p, U.u1, 2); const s0 = await H.local(p);
    srv.holdWork.tops_save4_put = 20000;   // the NEXT put reaches the server 20 s late
    const r1 = await p.evaluate(() => { career().bank = 500; if (career().circuit) career().circuit.bank = 500; persist(); return TOPS_S4SAVE.pushNow().then(r => r, e => ({ ex: String(e) })); });
    ok(r1 && r1.ok === false, 'W: the first write timed out on the client (15 s)', r1);
    const r2 = await p.evaluate(() => { career().bank = 900; if (career().circuit) career().circuit.bank = 900; persist(); return TOPS_S4SAVE.pushNow(); });
    ok(r2 && r2.ok, 'W: the newer write was accepted', r2); const svNew = srv.rows[U.u1].sv; const bankNew = srv.rows[U.u1].data.career.bank;
    for (let i = 0; i < 20 && srv.puts.filter(x => x.uid === U.u1).length < 3; i++) await p.waitForTimeout(1000);
    await p.waitForTimeout(1500);
    const row = srv.rows[U.u1]; ok(row.sv === svNew && row.data.career.bank === bankNew && bankNew === 900, 'W: the late older write did not overwrite the newer save', { svNew, sv: row.sv, bankNew, bank: row.data.career.bank });
    const l = await H.local(p); ok(l.bank === 900, 'W: the device still shows the newer career', l.bank);
    await p.context().close(); }
  // U ---------------------------------------------------------------------------------------------------------
  { const p = await H.open2(''); await H.upTo(p, U.u2, 2); const b0 = await bankOf(p);
    srv.delay['tops_saves_s4:' + U.u3] = 5000;   // u3's read answers late
    await p.evaluate(u => { window.__a = netSignedIn({ id: u, user_metadata: { full_name: 'Three' } }); }, U.u3); await p.waitForTimeout(500);
    await p.evaluate(u => { window.__b = netSignedIn({ id: u, user_metadata: { full_name: 'Four' } }); }, U.u4);   // switch again while u3's read is out
    await p.waitForTimeout(8000);
    const u1 = await p.evaluate(() => ({ who: TOPS_LAUNCH.who(), uid: NET.user && NET.user.id, bank: (career() || {}).bank, ready: TOPS_S4SAVE.ready() }));
    ok(u1.who === U.u4 && u1.uid === U.u4 && u1.bank === 444 && u1.ready, 'U: the account switch ends on the last account, with its own career', u1);
    const slots = await p.evaluate(([a, b]) => { const g = k => { try { return JSON.parse(localStorage.getItem('doubleout_s4:' + k)); } catch (e) { return null; } }; const bk = s => s && s.career && s.career.bank; return { u3: bk(g(a)), u4: bk(g(b)) }; }, [U.u3, U.u4]);
    ok(slots.u4 === 444, 'U: the stale u3 reply wrote nothing into the u4 slot', slots);
    // sign-out with a read in flight
    srv.delay['tops_saves_s4:' + U.u2] = 5000;
    await p.evaluate(u => { window.__c = netSignedIn({ id: u, user_metadata: { full_name: 'Two' } }); }, U.u2); await p.waitForTimeout(500);
    const pu0 = srv.puts.filter(x => x.uid === 'x').length; await p.evaluate(() => { TOPS_S4SAVE.invalidate(); NET.user = null; save.cloudUser = null; persist(); }); await p.waitForTimeout(8000);
    const u2 = await p.evaluate(() => ({ uid: NET.user && NET.user.id, ready: TOPS_S4SAVE.ready(), bank: (career() || {}).bank }));
    /* (this simulates the SIGNED_OUT listener; the slot switch on sign-out is a separate follow-up) */ ok(!u2.uid && !u2.ready, 'U: a sign-out mid-read: the stale reply adopts nothing and signs nobody in', u2);
    await p.context().close(); }
  await H.done('IAB r9: late sign-in vs creator, write order, account switch');
})();
