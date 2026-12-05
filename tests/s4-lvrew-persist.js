// career.lvrew (the last level whose extras were paid, tc/levelrewards.js extras()) must reach the stored save before a reload; if it only lives
// in memory a reload pays the same level's working-bee voucher again. Reproduces: extras() then a reload without any other save.
// usage: node tests/s4-lvrew-persist.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4launch.js')(dir, 'lvr'); const { ok, U } = H;
  try {
    const p = await H.open('prod', '');
    const r = await p.evaluate(() => { if (!window.TOPS_LVREW) return { none: true }; if (!career()) newCareer(); persist(); const c = career(); delete c.lvrew;
      const out = TOPS_LVREW.extras(10, 12); const key = TOPS_SAVE_NS.key; return { none: false, n: out.length, mem: c.lvrew, stored: (JSON.parse(localStorage.getItem(key) || '{}').career || {}).lvrew, key }; });
    ok(!r.none, 'TOPS_LVREW is on in the launch build', r); ok(r.mem === 12, 'extras() sets lvrew in memory', r);
    ok(r.stored === 12, 'lvrew is in the stored save straight after extras() (no other save needed)', r);
    await H.reload(p); const after = await p.evaluate(() => (career() || {}).lvrew); ok(after === 12, 'lvrew is still there after a reload', after);
    // 2 the voucher balance, below the 3 cap so the cap cannot hide a duplicate: levels 4 and 9 each pay one working bee
    const bal = () => { const c = career(); return (c.home && c.home.vouchers) | 0; };
    const v1 = await p.evaluate(() => { const c = career(); TOPS_HOME.grantVoucher(c, 3); c.home.vouchers = 0; delete c.lvrew; persist();
      const bal = () => (c.home.vouchers | 0); const a = TOPS_LVREW.extras(3, 9), b1 = bal(), again = TOPS_LVREW.extras(3, 9), b2 = bal();
      const st = (JSON.parse(localStorage.getItem(TOPS_SAVE_NS.key) || '{}').career) || {}; return { first: a.filter(x => x.k === 'voucher').length, b1, again: again.length, b2, storedBal: (st.home || {}).vouchers, storedLv: st.lvrew }; });
    ok(v1.first === 2 && v1.b1 === 2, 'levels 4 and 9 pay two vouchers (held 2, under the cap)', v1);
    ok(v1.again === 0 && v1.b2 === 2, 'extras() again for the same levels pays nothing and adds no second voucher', v1);
    ok(v1.storedBal === 2 && v1.storedLv === 9, 'balance and lvrew reach the stored save in the same write', v1);
    await H.reload(p); const v2 = await p.evaluate(() => { const c = career(), b = () => (c.home.vouchers | 0); const before = b(), lv = c.lvrew, again = TOPS_LVREW.extras(3, 9).length; return { before, lv, again, after: b() }; });
    ok(v2.before === 2 && v2.lv === 9, 'voucher balance 2 and lvrew 9 survive a reload', v2);
    ok(v2.again === 0 && v2.after === 2, 'after the reload the same levels pay no second voucher', v2);
    // 3 a cloud push is in flight when the reward save lands: the next upload carries the new lvrew and balance (voucher, unlocks and lvrew share persist())
    const own = await H.db({}); const q = await H.open('prod', ''); await H.fake(q); const s0 = await H.signIn(q, U.u6); ok(s0.ready, 'cloud: signed in on a throwaway database', s0);
    await q.evaluate(() => { save.authSeen = true; save.lessonDone = true; save.tcWelSeen = 1; save.name = 'Hayden'; try { $('login').hidden = true; } catch (e) {} V.walkOn = () => {};
      if (!career()) newCareer(); const c = career(); TOPS_HOME.grantVoucher(c, 3); c.home.vouchers = 0; delete c.lvrew; persist(); }); await H.settle(q);
    const fl = await q.evaluate(async () => { window.__delay.tops_save4_put = 1500; const n0 = window.__calls.filter(x => x === 'tops_save4_put').length; persist(); TOPS_S4SAVE.pushNow();
      for (let i = 0; i < 40 && !TOPS_S4SAVE.state().inflight; i++) await new Promise(r => setTimeout(r, 50)); const inflight = TOPS_S4SAVE.state().inflight;
      const out = TOPS_LVREW.extras(3, 9); const c = career(); return { inflight, n0, vouchers: out.filter(x => x.k === 'voucher').length, mem: (c.home.vouchers | 0), lv: c.lvrew, unsent: !!save.unsent }; });
    ok(fl.inflight && fl.vouchers === 2 && fl.mem === 2 && fl.lv === 9, 'cloud: the reward save landed while a push was in flight', fl);
    const sf = await H.settle(q), row = await H.row(U.u6), cr = row && row.data && row.data.career || {};
    ok(!sf.unsent && !sf.inflight, 'cloud: nothing left unsent or in flight after the next upload', sf);
    ok(cr.lvrew === 9 && cr.home && cr.home.vouchers === 2, 'cloud: the server copy carries the new lvrew and voucher balance', { lvrew: cr.lvrew, vouchers: cr.home && cr.home.vouchers });
    ok((await q.evaluate(() => window.__calls.filter(x => x === 'tops_save4_put').length)) >= fl.n0 + 2, 'cloud: a second upload followed the in-flight one');
    // 4 a failed local write is visible (flag and console), not swallowed
    const qf = await p.evaluate(() => { window.__lsFail = /./; let threw = false; try { TOPS_LVREW.extras(19, 24); } catch (e) { threw = true; } const f = window.TOPS_PERSIST_FAIL; window.__lsFail = null; return { threw, flag: !!(f && f.n >= 1), err: f && f.err }; });
    ok(!qf.threw && qf.flag && /Quota/.test(qf.err || ''), 'a quota error on the local write sets TOPS_PERSIST_FAIL and does not throw', qf);
  } catch (e) { return H.crash(e); }
  return H.done('career.lvrew is stored by extras() and survives a reload');
})();
