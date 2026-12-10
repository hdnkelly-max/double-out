// Guest sign-out edge cases (Career, ChatGPT P2s on car-guestcarry 11 Dec): the guest career must come back whole, and nothing may cross, when sign-out is awkward.
// Pure-JS server (tests/_s4v2.js). Test only, no game code changed.
//  8  server unreachable at sign-out (every call throws): the guest career, cards and picks are back at once from the phone; once the server is back, syncs import nothing and the account's cards are untouched
//  9  the session dies while signed in (the server rejects every write and read): sign out still restores the guest career whole, and the account's server row is not overwritten
//  10 two tabs: tab 1 signs out while tab 2 still thinks it is the account: tab 2's later saves and card syncs never write the account's career or cards into the guest slot
//  11 reload at 0, 60, 250 and 900 ms after tapping sign out: the phone is consistent (guest or account, never a mix), and the guest slot always keeps the guest career and cards
// usage: node tests/s4-guest-signout-edges.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4v2.js')(dir, 'gsoedge'); const { ok, U, srv } = H; const J = o => JSON.parse(JSON.stringify(o));
  // the card collection on the server (what tc_state / tc_import do): imported once, then it is the truth
  srv.tc = {}; const w0 = srv.work.bind(srv);
  srv.work = async function (uid, kind, name, a) {
    if (name === 'tc_state') { const t = this.tc[uid]; this.log.push('rpc:tc_state:' + uid); return { data: t ? { imported: true, own: t.own, unl: t.unl, picks: t.picks, since: 0 } : { imported: false, own: {}, unl: {}, picks: [], since: 0 }, error: null }; }
    if (name === 'tc_import') { this.log.push('rpc:tc_import:' + uid); if (!this.tc[uid]) this.tc[uid] = { own: Object.assign({}, a.p.own), unl: Object.fromEntries((a.p.unl || []).map(k => [k, 'import'])), picks: (a.p.picks || []).map((p, i) => ({ id: i + 1, reason: p.reason })) }; const t = this.tc[uid]; return { data: { imported: true, own: t.own, unl: t.unl, picks: t.picks, since: 0 }, error: null }; }
    return w0(uid, kind, name, a); };
  const guest = n => ({ composure: 4, season: 1, name: 'Guesty', look: {}, matches: n, schema4: 1, born4: { from: 'local', at: 'x', v: 1 },
    career: { tier: 0, wins: Math.ceil(n / 2), losses: Math.floor(n / 2), bank: 60 + 7 * n, circuit: { level: 0, week: 1 + n, bank: 60 + 7 * n, history: Array.from({ length: Math.min(n, 4) }, (_, i) => ({ id: 'pub_night', fin: i % 2 ? 'QF' : 'SF' })) },
      v3: { xp: 20 + n, lv: 1 + Math.floor(n / 2), fame: 5, con: [], unl: [{ lv: 2, k: 'pick', n: 'Card pick' }, { lv: 3, k: 'flight', v: '#f5f5dc', n: 'Ivory flights' }, { lv: 5, k: 'shirt', v: '#0b3d2e', n: 'Racing green shirt' }], rev: null, title: 'The Fill-in', conDone: 1, best: 0 },
      home: { tier: 0, alt: 'shed', style: 'classic', styles: ['classic'] } },
    ach: { first180: 1, firstWin: 1 }, trophies: [{ id: 'pub_night', at: 1 }],
    tc: { v: 1, own: { c1: 1, c2: 2 }, unl: { cos1: { at: 1, src: 'level:2' } }, paid: { 'lvl:2:0': 1 }, troph: [{ id: 'trA' }], picks: [{ id: 'k1_a', reason: 'Level 2', opts: ['c3', 'c4', 'c5'], at: 1 }], stats: {}, tiers: {}, exh: {}, since: 0, seq: 1, sets: {} } });
  const seedGuest = async (n) => { const p = await H.open2('', { tops_s4_who: 'guest', ['doubleout_s4:guest']: JSON.stringify(guest(n)) }); return p; };
  const A = '99999999-9999-4999-8999-999999999999', g = guest(6);
  const acct = () => ({ sv: 4, data: Object.assign(J(guest(2)), { name: 'Account', sv: 4, born4: { from: 'none', at: 'q', v: 1 }, career: Object.assign(J(guest(2).career), { bank: 500 }), tc: { v: 1, own: { a1: 1, a2: 3 }, unl: {}, paid: {}, troph: [], picks: [], stats: {}, tiers: {}, exh: {}, since: 0, seq: 1, sets: {} } }) });
  const mkAcct = () => { srv.rows[A] = acct(); srv.tc[A] = { own: { a1: 1, a2: 3 }, unl: {}, picks: [] }; };
  const live = p => p.evaluate(() => ({ name: save.name, bank: save.career && save.career.bank, own: (save.tc || {}).own, picks: ((save.tc || {}).picks || []).length, who: TOPS_S4SAVE.state().who }));
  const slot = p => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('doubleout_s4:guest') || 'null') || {}; return { name: s.name, bank: s.career && s.career.bank, own: s.tc && s.tc.own, picks: (s.tc && s.tc.picks || []).length }; });
  const guestWhole = (x, tag, why) => ok(x && x.name === 'Guesty' && x.bank === g.career.bank && x.own && x.own.c1 === 1 && x.own.c2 === 2 && !x.own.a1 && x.picks >= 1, tag + ': ' + why, x);
  const signIn = async p => { await p.evaluate(uid => netSignedIn({ id: uid, user_metadata: {} }), A); await H.settle(p); await p.waitForTimeout(6000); };
  try {
    { // 8 server unreachable at sign-out
      const p = await seedGuest(6); mkAcct(); await signIn(p);
      const inn = await live(p); ok(inn.name === 'Account' && inn.bank === 500, '8: signed in, the account career is live', inn);
      for (const k of ['tc_state', 'tc_import', 'tops_save4_put', 'tops_init4', 'tops_s3_mine']) srv.fail[k] = 99;
      await p.evaluate(() => netSignOut()); await p.waitForTimeout(800);
      guestWhole(await live(p), '8', 'signing out with the server down restores the guest career, cards and picks from the phone');
      const n0 = srv.log.filter(l => /tc_import/.test(l)).length; for (const k of Object.keys(srv.fail)) delete srv.fail[k];
      await p.waitForTimeout(9000);
      guestWhole(await live(p), '8', 'after the server comes back, repeated syncs keep the guest collection');
      ok(srv.log.filter(l => /tc_import/.test(l)).length === n0 && srv.tc[A].own.a1 === 1 && !srv.tc[A].own.c1 && srv.rows[A].data.career.bank === 500, '8: nothing imported, the account\'s cards and career untouched on the server', { n0, tc: srv.tc[A], bank: srv.rows[A].data.career.bank }); }
    { // 9 the session dies while signed in
      const p = await seedGuest(6); mkAcct(); await signIn(p);
      for (const k of ['tc_state', 'tc_import', 'tops_save4_put', 'tops_init4', 'tops_s3_mine']) srv.fail[k] = 999;
      await p.evaluate(() => { save.career.bank = 4242; try { persist(); } catch (e) {} }); await p.waitForTimeout(1500);
      await p.evaluate(() => netSignOut()); await H.settle(p).catch(() => {}); await p.waitForTimeout(800);
      guestWhole(await live(p), '9', 'after the session died, signing out still restores the guest career whole');
      for (const k of Object.keys(srv.fail)) delete srv.fail[k]; await p.waitForTimeout(7000);
      ok(srv.rows[A].data.career.bank === 500 && srv.tc[A].own.a1 === 1 && !srv.tc[A].own.c1, '9: the account\'s server row is not overwritten by the guest or the unsent edit', { bank: srv.rows[A].data.career.bank, tc: srv.tc[A] });
      guestWhole(await slot(p), '9', 'the guest slot on the phone still holds the guest career'); }
    { // 10 two tabs
      const p = await seedGuest(6); mkAcct(); await signIn(p);
      const q = await p.context().newPage(); await q.route(/jsdelivr|googleapis|gstatic|supabase\.co/, r => r.abort()); await q.goto(p.url(), { timeout: 180000 });
      await q.waitForFunction(() => typeof netSignedIn === 'function' && window.TC_API, null, { timeout: 180000 }); await q.waitForTimeout(600); await H.srvInstall(q); await H.fake(q);
      await q.evaluate(uid => netSignedIn({ id: uid, user_metadata: {} }), A); await H.settle(q); await q.waitForTimeout(3000);
      await p.evaluate(() => netSignOut()); await H.settle(p); await p.waitForTimeout(800);
      await q.evaluate(() => { try { save.career.bank += 1; persist(); } catch (e) {} }); await q.waitForTimeout(9000);
      const sl = await slot(p); guestWhole(sl, '10', 'tab 2 (still the account) never wrote the account\'s career or cards into the guest slot');
      ok(!srv.tc[A].own.c1, '10: the guest cards never reached the account\'s server collection', srv.tc[A]);
      // sign tab 1 back in as the account: the account keeps its own career and cards (tab 2's +1 may or may not have synced), the guest slot stays whole
      await signIn(p); const again = await live(p);
      ok(again.name === 'Account' && (again.bank === 500 || again.bank === 501) && again.own && again.own.a1 === 1 && !again.own.c1, '10: signing back in gives the account its own career and cards, nothing of the guest', again);
      guestWhole(await slot(p), '10', 'and the guest slot still holds the guest career, cards and picks after the round trip'); }
    for (const dly of [0, 60, 250, 900]) { // 11 reload at several moments around sign out
      const p = await seedGuest(6); mkAcct(); await signIn(p);
      p.evaluate(() => netSignOut()).catch(() => {}); await p.waitForTimeout(dly); await H.reload2(p); await p.waitForTimeout(6000); await H.settle(p).catch(() => {});
      const l = await live(p), tag = '11 (+' + dly + 'ms)'; ok((l.who === 'guest' && l.name === 'Guesty') || (l.who !== 'guest' && l.name === 'Account'), tag + ': after the reload the phone is one person or the other, never a mix', l);
      guestWhole(await slot(p), tag, 'the guest slot keeps the guest career and cards whichever way it fell');
      if (l.who === 'guest') guestWhole(l, tag, 'signed out: the live save is the guest career whole'); else ok(l.own && l.own.a1 === 1 && !l.own.c1 && l.bank === 500, tag + ': still signed in: the account\'s own career and cards, none of the guest\'s', l);
      ok(srv.rows[A].data.career.bank === 500 && !srv.tc[A].own.c1, tag + ': the account\'s server row and cards are untouched', { bank: srv.rows[A].data.career.bank, tc: srv.tc[A] }); }
  } catch (e) { await H.crash(e); }
  await H.done('guest sign-out edges: server down, session dead, two tabs, reload mid sign-out');
})();
