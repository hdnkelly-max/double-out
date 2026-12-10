// Guest to account (Career, doc 149, 9 Dec): what a guest career carries when a brand-new account keeps it, after match 1, 3 and 6.
// Pure-JS server (tests/_s4v2.js), no Postgres. The server holds the card collection the way tc_state / tc_import do (imported ONCE per account).
//  1 the saved career carries whole: cash, XP level, shirts and flights, title, home, achievements, trophies, cards and unclaimed card picks
//  2 the card sync does not run while the guest question is open (it used to import the blank slot as the account's collection, so the kept cards were wiped)
//  3 choosing "Start fresh" carries nothing, and the guest copy stays on the phone untouched
//  4 an account that already has a career keeps it; the guest career is untouched and not merged
//  5 sign out of that existing account: the guest career is back whole (cash, level, cards, picks), repeated card syncs keep it, and the account's own cards never reach the guest
// usage: node tests/s4-guest-carry.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4v2.js')(dir, 'gcarry'); const { ok, U, srv } = H; const J = o => JSON.parse(JSON.stringify(o));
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
  const question = async p => { for (let i = 0; i < 60; i++) { if (await p.evaluate(() => [...document.querySelectorAll('button')].some(b => /keep it/i.test(b.textContent) && b.offsetParent))) return true; await p.waitForTimeout(250); } return false; };
  const click = (p, re) => p.evaluate(re => [...document.querySelectorAll('button')].find(b => new RegExp(re, 'i').test(b.textContent) && b.offsetParent).click(), re);
  try {
    for (const n of [1, 3, 6]) {
      const p = await seedGuest(n); const uid = [U.u5, U.u6, U.u7][[1, 3, 6].indexOf(n)];
      const pick = p.evaluate(uid => netSignedIn({ id: uid, user_metadata: {} }), uid);
      ok(await question(p), n + ': a brand-new account with a guest career is asked');
      await p.waitForTimeout(5500);   // longer than the card sync's 4 s tick: it fires while the player is still reading the question
      const calls = await p.evaluate(() => window.__calls.slice());
      ok(!calls.includes('tc_import'), n + ': no card import while the question is open (the blank slot must not become the account\'s collection)', calls.filter(c => /^tc_/.test(c)));
      await click(p, 'keep it'); await pick; await H.settle(p); await p.waitForTimeout(6000);   // and the sync catches up after
      const row = srv.rows[uid], d = row && row.data, g = guest(n);
      ok(d && d.born4.from === 'guest' && d.career.bank === g.career.bank && d.career.circuit.history.length === g.career.circuit.history.length, n + ': cash and the Circuit carry', d && [d.career.bank, d.born4]);
      ok(d && d.career.v3.lv >= g.career.v3.lv && d.career.v3.xp >= 0 && d.career.v3.unl.some(u => u.k === 'shirt' && u.v === '#0b3d2e') && d.career.v3.unl.some(u => u.k === 'flight') && d.career.v3.title === 'The Fill-in', n + ': XP level, shirts, flights and title carry', d && d.career.v3);
      ok(d && d.career.home && d.career.home.alt === 'shed' && d.ach && d.ach.first180 === 1 && d.trophies && d.trophies.length === 1, n + ': home, achievements and trophies carry', d && [d.career.home, d.ach]);
      ok(d && d.tc && d.tc.own && d.tc.own.c2 === 2 && d.tc.unl.cos1 && d.tc.picks.length >= 1 && d.tc.troph.length === 1, n + ': the saved cards, cosmetics and the unclaimed pick carry in the save', d && d.tc);
      const live = await p.evaluate(() => ({ own: save.tc && save.tc.own, picks: (save.tc && save.tc.picks || []).length, srv: save.tc && save.tc.srv }));
      ok(live.own && live.own.c1 === 1 && live.own.c2 === 2 && live.picks >= 1, n + ': after the card sync the player still owns the guest cards and the unclaimed pick', live);
      ok(srv.tc[uid] && srv.tc[uid].own.c2 === 2, n + ': the account\'s server collection is the guest\'s cards, imported once, after sign-in', srv.tc[uid]);
      const gs = await p.evaluate(() => JSON.parse(localStorage.getItem('doubleout_s4:guest') || 'null')); ok(gs && gs.name === 'Guesty' && gs.career.bank === g.career.bank, n + ': the guest copy stays on the phone', gs && gs.career && gs.career.bank);
    }
    { // 3 start fresh
      const p = await seedGuest(3); const pick = p.evaluate(uid => netSignedIn({ id: uid, user_metadata: {} }), '99999999-9999-4999-8999-999999999999'); const q = await question(p); await click(p, 'start fresh'); await pick; await H.settle(p); await p.waitForTimeout(500);
      const row = srv.rows['99999999-9999-4999-8999-999999999999'], gs = await p.evaluate(() => JSON.parse(localStorage.getItem('doubleout_s4:guest') || 'null'));
      ok(q && row && row.data.born4.from !== 'guest' && !((row.data.career || {}).v3 && row.data.career.v3.lv > 1) && gs && gs.career.bank === 81 && gs.tc.own.c2 === 2, 'start fresh: nothing of the guest career moves; the guest copy keeps its cash and cards', row && row.data.born4); }
    { // 4 an account with a career
      const p = await H.open2('', { tops_s4_who: 'guest', ['doubleout_s4:guest']: JSON.stringify(guest(6)) }); const A = '88888888-8888-4888-8888-888888888888';
      srv.rows[A] = { sv: 4, data: Object.assign(J(guest(2)), { name: 'Account', sv: 4, born4: { from: 'none', at: 'q', v: 1 }, career: Object.assign(J(guest(2).career), { bank: 500 }) }) };
      await p.evaluate(uid => netSignedIn({ id: uid, user_metadata: {} }), A); await H.settle(p); await p.waitForTimeout(500);
      const s = await p.evaluate(() => ({ name: save.name, bank: save.career.bank, who: TOPS_S4SAVE.state().who, guest: (JSON.parse(localStorage.getItem('doubleout_s4:guest') || 'null') || {}).career })), asked = await p.evaluate(() => [...document.querySelectorAll('button')].some(b => /keep it/i.test(b.textContent) && b.offsetParent));
      ok(!asked && s.name === 'Account' && s.bank === 500 && s.guest && s.guest.bank === 102, 'an account that already has a career wins; the guest career is not merged and not asked about', s); }
    { // 5 guest -> existing account -> sign out: the guest career comes back with its cards, and later card syncs keep them
      const p = await H.open2('', { tops_s4_who: 'guest', ['doubleout_s4:guest']: JSON.stringify(guest(6)) }); const A = '99999999-9999-4999-8999-999999999999'; const g = guest(6);
      srv.rows[A] = { sv: 4, data: Object.assign(J(guest(2)), { name: 'Account', sv: 4, born4: { from: 'none', at: 'q', v: 1 }, career: Object.assign(J(guest(2).career), { bank: 500 }), tc: { v: 1, own: { a1: 1, a2: 3 }, unl: {}, paid: {}, troph: [], picks: [], stats: {}, tiers: {}, exh: {}, since: 0, seq: 1, sets: {} } }) };
      srv.tc[A] = { own: { a1: 1, a2: 3 }, unl: {}, picks: [] };
      await p.evaluate(uid => netSignedIn({ id: uid, user_metadata: {} }), A); await H.settle(p); await p.waitForTimeout(6000);
      const inn = await p.evaluate(() => ({ name: save.name, bank: save.career.bank, own: (save.tc || {}).own })); ok(inn.name === 'Account' && inn.bank === 500, '5: signed in, the account career is live', inn);
      await p.evaluate(() => netSignOut()); await H.settle(p); await p.waitForTimeout(500);
      const back = async () => p.evaluate(() => ({ name: save.name, bank: save.career.bank, lv: save.career.v3 && save.career.v3.lv, own: (save.tc || {}).own, picks: ((save.tc || {}).picks || []).length, unl: Object.keys((save.tc || {}).unl || {}), who: TOPS_S4SAVE.state().who, guest: (JSON.parse(localStorage.getItem('doubleout_s4:guest') || 'null') || {}) }));
      const b1 = await back(); ok(b1.name === 'Guesty' && b1.bank === g.career.bank && b1.lv >= g.career.v3.lv && b1.who === 'guest', '5: signing out restores the guest career', b1);
      ok(b1.own && b1.own.c1 === 1 && b1.own.c2 === 2 && !b1.own.a1 && b1.picks >= 1 && b1.unl.includes('cos1'), '5: the guest cards, picks and cosmetics come back and none of the account\'s cards leaked in', b1);
      const n0 = srv.log.filter(l => /tc_import/.test(l)).length; await p.waitForTimeout(9000); const b2 = await back(); const gcalls = srv.log.filter(l => /tc_(state|import)/.test(l)).length;
      ok(b2.own && b2.own.c1 === 1 && b2.own.c2 === 2 && !b2.own.a1 && b2.name === 'Guesty' && srv.log.filter(l => /tc_import/.test(l)).length === n0, '5: repeated card syncs while signed out keep the guest collection and import nothing', { b2, n0, gcalls });
      ok(srv.tc[A].own.a1 === 1 && !srv.tc[A].own.c1 && b2.guest.tc && b2.guest.tc.own.c2 === 2, '5: the account\'s server cards are untouched and the guest slot still holds its cards', { srv: srv.tc[A], guest: b2.guest.tc });
      // signing back in to the same account later: still the account's own career, no guest question
      await p.evaluate(uid => netSignedIn({ id: uid, user_metadata: {} }), A); await H.settle(p); await p.waitForTimeout(3000); const again = await p.evaluate(() => ({ name: save.name, bank: save.career.bank, own: (save.tc || {}).own })); ok(again.name === 'Account' && again.bank === 500 && !(again.own && again.own.c1), '5: signing back in returns the account career, not a merge', again); }
    { // 6 (ChatGPT P1) guest -> account A -> sign out -> a different account B: neither account inherits the other's cards or career
      const p = await H.open2('', { tops_s4_who: 'guest', ['doubleout_s4:guest']: JSON.stringify(guest(6)) }); const A = '99999999-9999-4999-8999-999999999999', B = '77777777-7777-4777-8777-777777777777';
      srv.rows[A] = { sv: 4, data: Object.assign(J(guest(2)), { name: 'Account', sv: 4, born4: { from: 'none', at: 'q', v: 1 }, career: Object.assign(J(guest(2).career), { bank: 500 }), tc: { v: 1, own: { a1: 1, a2: 3 }, unl: {}, paid: {}, troph: [], picks: [], stats: {}, tiers: {}, exh: {}, since: 0, seq: 1, sets: {} } }) }; srv.tc[A] = { own: { a1: 1, a2: 3 }, unl: {}, picks: [] };
      srv.rows[B] = { sv: 4, data: Object.assign(J(guest(2)), { name: 'Bee', sv: 4, born4: { from: 'none', at: 'q', v: 1 }, career: Object.assign(J(guest(2).career), { bank: 777 }), tc: { v: 1, own: { b1: 1 }, unl: {}, paid: {}, troph: [], picks: [], stats: {}, tiers: {}, exh: {}, since: 0, seq: 1, sets: {} } }) }; srv.tc[B] = { own: { b1: 1 }, unl: {}, picks: [] };
      await p.evaluate(uid => netSignedIn({ id: uid, user_metadata: {} }), A); await H.settle(p); await p.waitForTimeout(4000);
      await p.evaluate(() => netSignOut()); await H.settle(p); await p.waitForTimeout(500);
      await p.evaluate(uid => netSignedIn({ id: uid, user_metadata: {} }), B); await H.settle(p); await p.waitForTimeout(6000);
      const bb = await p.evaluate(() => ({ name: save.name, bank: save.career.bank, own: (save.tc || {}).own }));
      ok(bb.name === 'Bee' && bb.bank === 777 && bb.own && bb.own.b1 === 1 && !bb.own.a1 && !bb.own.c1, '6: account B has its own career and cards, nothing of account A or the guest', bb);
      ok(srv.tc[A].own.a1 === 1 && !srv.tc[A].own.b1 && !srv.tc[A].own.c1 && srv.tc[B].own.b1 === 1 && !srv.tc[B].own.a1 && !srv.tc[B].own.c1, '6: the two server collections stay apart', { A: srv.tc[A], B: srv.tc[B] });
    }
    { // 7 (Quality HOLD on 985227ef) archive mode (?s3=1&s4=0): the S4 save layer reports active() false for good, so the settling guard must not stop the card sync
      const p = await H.open2('?s3=1&s4=0'); const A = '66666666-6666-4666-8666-666666666666';
      srv.tc[A] = { own: { a1: 1, a2: 3 }, unl: {}, picks: [] };
      const st0 = await p.evaluate(() => ({ active: window.TOPS_S4SAVE && TOPS_S4SAVE.active(), archive: !!(window.TOPS_S4SAVE && TOPS_S4SAVE.state && TOPS_S4SAVE.state().archive) }));
      ok(st0.archive && st0.active === false, '7: the page is in archive mode (active() false, state.archive)', st0);
      const n0 = srv.log.filter(l => l === 'rpc:tc_state:' + A).length;
      await p.evaluate(uid => netSignedIn({ id: uid, user_metadata: {} }), A); await H.settle(p); await p.waitForTimeout(7000);
      ok(srv.log.filter(l => l === 'rpc:tc_state:' + A).length > n0, '7: the card sync ran in archive mode (tc_state was called)', srv.log.filter(l => /tc_/.test(l)).slice(-4));
    }
  } catch (e) { await H.crash(e); }
  await H.done('guest to account: what carries, what does not, no card wipe');
})();
