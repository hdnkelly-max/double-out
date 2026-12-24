// Season 5 launch (first written for Season 4): the MAINTENANCE BUILD (build.js TOPS_MAINT=1; launch plan §1 "if the client itself is broken"), tested against S5_PAUSED.
// Local Postgres only. A device with unsent Season 4 progress (the pause caught it) opens the maintenance build:
//   it is the Season 3 archive, read-only, for everyone (no ?s4=1 / ?s4=0 / ?s4launch=1 escape), with the paused notice on top
//   signing in never reads or writes Season 4 (no tops_save5_put / tops_init5 / tops_s5_conflict_put); Season 3 is never written
//   playing in it never touches the Season 4 slot (byte-identical) nor the preserved Season 3 local save
// then the fixed release goes up and the season relaunches: the same device signs in and its unsent progress reaches the server once.
// usage: TOPS_PG=postgres://... node tests/s5-launch-maint.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s5launch.js')(dir, 'mt'); const { ok, U } = H; const out = {};
  try {
    if (!H.maintOk()) throw new Error('the build has no MAINT switch (rebuild index.html)');
    const own = await H.db({ s4saves: [[U.u1, { sv: 30, season: 1, name: 'You', career: { circuit: { level: 3, history: [{ id: 'dpnz_akl', fin: 'W' }] } } }]] });
    // launch day: the device plays Season 4 and saves; then a pause catches its next session
    const p = await H.open('prod', ''); await H.fake(p); await H.signIn(p, U.u1);
    await p.evaluate(() => { if (!career() || !career().circuit) newCareer(); career().bank = 300; persist(); TOPS_S4SAVE.pushNow(); }); await H.settle(p);
    const sv0 = (await H.row(U.u1)).sv;
    await own.query(`select public.tops_season_set('S5_PAUSED', 'client broken')`);
    await p.evaluate(() => { career().bank -= 20; save.shopBought = (save.shopBought || []).concat('chalk_paused'); persist(); TOPS_S4SAVE.pushNow(); }); await p.waitForTimeout(1500);
    const pre = out.pre = await p.evaluate(() => ({ key: TOPS_SAVE_NS.key, s4: localStorage.getItem(TOPS_SAVE_NS.key), s3: localStorage.getItem('doubleout_s3'), st: TOPS_S4SAVE.state() }));
    ok(pre.st.paused && pre.st.unsent && /chalk_paused/.test(pre.s4), 'setup: the pause left unsent Season 4 progress on the device', pre.st);
    // the maintenance build goes up at the same address
    for (const qs of ['', '?s4=1', '?s4=0', '?s4launch=1']) {
      await H.goto(p, 'maint', qs); await H.fake(p);
      const v = await p.evaluate(() => ({ L: { on: TOPS_LAUNCH.on, maint: TOPS_LAUNCH.maint, archive: TOPS_LAUNCH.archive, s4: TOPS_LAUNCH.s4, staging: TOPS_LAUNCH.staging }, key: TOPS_SAVE_NS.key, ro: !!TOPS_SAVE_NS.readOnly, s4flag: !!window.TOPS_S4FLAG,
        note: (document.getElementById('s4Maint') || {}).innerText || null, top: (() => { const n = document.getElementById('s4Maint'); if (!n) return null; const r = n.getBoundingClientRect(); return { y: r.top, h: r.height, vis: getComputedStyle(n).display !== 'none' }; })() }));
      out['m' + qs] = v;
      ok(v.L.maint && v.L.archive && !v.L.s4 && !v.L.staging && v.key === 'tops_s3_archive_play' && v.ro && !v.s4flag, 'maintenance' + (qs || ' (no param)') + ': the Season 3 archive, read-only, Season 4 off', v);
      ok(v.note && /Season 5 is paused/.test(v.note) && /career is safe/i.test(v.note) && v.top && v.top.vis && v.top.y === 0, 'maintenance' + (qs || '') + ': the paused notice is on top', v.note); }
    // sentinels: a second account's Season 4 slot and the guest slot too; every touch of a protected key is recorded (ChatGPT maint r1 P1)
    await p.evaluate(([k, o]) => { localStorage.setItem('doubleout_s5:' + o, 'SENTINEL-OTHER'); localStorage.setItem('doubleout_s5:guest', 'SENTINEL-GUEST'); window.__touch = [];
      const prot = x => /^doubleout_s5/.test(x) || x === 'doubleout_s3' || /^tops_s4_(pending|conflict)/.test(x);
      const g = Storage.prototype.getItem, st = Storage.prototype.setItem, rm = Storage.prototype.removeItem;
      Storage.prototype.getItem = function (x) { if (prot(x)) window.__touch.push('get ' + x); return g.call(this, x); };
      Storage.prototype.setItem = function (x, v) { if (prot(x)) window.__touch.push('set ' + x); return st.call(this, x, v); };
      Storage.prototype.removeItem = function (x) { if (prot(x)) window.__touch.push('rm ' + x); return rm.call(this, x); }; }, [pre.key, U.u2]);
    const sent = await p.evaluate(() => ({ o: localStorage.getItem('doubleout_s5:22222222-2222-4222-8222-222222222222'), g: localStorage.getItem('doubleout_s5:guest') }));
    await p.evaluate(() => { window.__calls = []; window.__touch = []; });
    await p.evaluate(async uid => { await netSignedIn({ id: uid, user_metadata: { full_name: 'Test' } }); await new Promise(r => setTimeout(r, 1500)); }, U.u1);
    await p.evaluate(() => { try { if (!career()) newCareer(); career().bank = (career().bank || 0) + 5; persist(); } catch (e) {} });
    // a real match to the end in the archive (the game's own endLeg): the leaderboard upload, card awards and saves all stay off
    out.match = await p.evaluate(async () => { const W = ms => new Promise(r => setTimeout(r, ms)); try { save.authSeen = true; save.lessonDone = true; V.walkOn = () => {}; } catch (e) {}
      try { const c = career(); c.bank = 500; const cal = TOPS_CIRCUIT.calendar(c.circuit); const bk = TOPS_S3.book(cal[0].id); if (!bk || !bk.ok) return { err: 'book', bk }; TOPS_S3._playNow(); } catch (e) { return { err: e.message }; }
      const has = () => typeof S !== 'undefined' && S && S.p; for (let i = 0; i < 80 && !has(); i++) await W(100); if (!has()) return { err: 'no match' }; if (S.bull) { S.bull = null; S.cur = 0; startTurn(); }
      const me = S.p[0], op = S.p[1], need = Math.ceil(S.bestOf / 2); Object.assign(me, { pts: 600, darts: 36, hf: 40, bestLeg: 18, t180: 1 }); Object.assign(op, { pts: 500, darts: 36 });
      S.log.push({ player: me.name, scoreBefore: 32, hit: 'D16', score: 32 }); me.legs = need; op.legs = 0; S.lastLegWinner = { name: me.disp || me.name, out: 32, darts: 18 }; endLeg(); await W(2500); return { done: !!S.done }; });
    await p.waitForTimeout(1500);
    const m = out.during = await p.evaluate(k => { const t = window.__touch.slice(); return { calls: window.__calls.slice(), touch: t, s4: localStorage.getItem(k), s3: localStorage.getItem('doubleout_s3'), arch: !!localStorage.getItem('tops_s3_archive_play'),
      o: localStorage.getItem('doubleout_s5:22222222-2222-4222-8222-222222222222'), g: localStorage.getItem('doubleout_s5:guest') }; }, pre.key);
    ok(out.match && out.match.done, 'maintenance: a real match played to the end', out.match);
    ok(!m.touch.some(x => /^(set|rm) /.test(x)) && !m.touch.some(x => /doubleout_s5/.test(x)), 'maintenance: no Season 4 slot read, written or removed; the Season 3 local save never written', m.touch);
    ok(m.o === sent.o && m.g === sent.g && m.o === 'SENTINEL-OTHER', 'maintenance: other accounts\' and the guest Season 4 slots untouched');
    ok(!m.calls.some(c => /tc_award|tc_grant|tc_choose|tc_import/.test(c)), 'maintenance: no card awards or other season writes reach the server', m.calls);
    // the banner folds out of the way (the game's top bar stays usable) and opens again on a tap
    const fold = out.fold = await p.evaluate(async () => { window.TOPS_MAINT_FOLD(true); await new Promise(r => setTimeout(r, 100)); const n = document.getElementById('s4Maint'); const h1 = n.getBoundingClientRect().height; n.firstElementChild.click(); await new Promise(r => setTimeout(r, 100)); return { folded: h1, open: n.getBoundingClientRect().height, txt: n.innerText }; });
    ok(fold.folded <= 26 && fold.open > 40 && /paused/.test(fold.txt), 'maintenance: the banner folds to a slim strip and opens again', fold);
    ok(!m.calls.some(c => /tops_save5_put|tops_init5|tops_s5_conflict_put|tops_upsert5/.test(c)), 'maintenance: nothing Season 4 is called', m.calls);
    ok(!m.calls.some(c => /tops_save3_put|tops_upsert3/.test(c)), 'maintenance: Season 3 is never written', m.calls);
    ok(m.s4 === pre.s4, 'maintenance: the device\'s Season 4 slot is byte-identical (the unsent progress waits)');
    ok(m.s3 === pre.s3 && m.arch, 'maintenance: the preserved Season 3 local save is untouched (the archive plays on its own slot)');
    ok((await H.row(U.u1)).sv === sv0, 'maintenance: the Season 4 server save is untouched');
    // the fixed release + relaunch: the device's waiting progress goes up once
    await own.query(`select public.tops_season_set('S5_ACTIVE', 'fixed release')`);
    await H.goto(p, 'prod', ''); await H.fake(p); const s = await H.signIn(p, U.u1); await p.evaluate(() => TOPS_S4SAVE.pushNow()); const st = await H.settle(p); const r = await H.row(U.u1);
    const n = (r.data.shopBought || []).filter(x => x === 'chalk_paused').length;
    ok(s.ready && !st.unsent && n === 1 && r.data.career.bank === 280 && !(await H.conflicts(U.u1)).length, 'after: the fixed release sends the waiting progress once, no conflict', { st, n, bank: r.data.career.bank, sv: r.sv });
    ok(await p.evaluate(() => !document.getElementById('s4Maint')), 'after: no maintenance notice in the release');
  } catch (e) { return H.crash(e); }
  return H.done('the maintenance build: the Season 3 archive read-only for everyone (no ?s4 / ?s4launch escape) with the paused notice on top; signing in and playing never call Season 4 or write Season 3, the Season 4 slot and the Season 3 local save stay byte-identical; the fixed release sends the waiting progress once');
})();
