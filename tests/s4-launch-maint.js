// S4 launch: the MAINTENANCE BUILD (build.js TOPS_MAINT=1; launch plan §1 "if the client itself is broken"), tested against S4_PAUSED.
// Local Postgres only. A device with unsent Season 4 progress (the pause caught it) opens the maintenance build:
//   it is the Season 3 archive, read-only, for everyone (no ?s4=1 / ?s4=0 / ?s4launch=1 escape), with the paused notice on top
//   signing in never reads or writes Season 4 (no tops_save4_put / tops_init4 / tops_s4_conflict_put); Season 3 is never written
//   playing in it never touches the Season 4 slot (byte-identical) nor the preserved Season 3 local save
// then the fixed release goes up and the season relaunches: the same device signs in and its unsent progress reaches the server once.
// usage: TOPS_PG=postgres://... node tests/s4-launch-maint.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4launch.js')(dir, 'mt'); const { ok, U } = H; const out = {};
  try {
    if (!H.maintOk()) throw new Error('the build has no MAINT switch (rebuild index.html)');
    const own = await H.db({ s3saves: [[U.u1, { sv: 30, season: 1, name: 'You', career: { circuit: { level: 3, history: [{ id: 'dpnz_akl', fin: 'W' }] } } }]] });
    // launch day: the device plays Season 4 and saves; then a pause catches its next session
    const p = await H.open('prod', ''); await H.fake(p); await H.signIn(p, U.u1);
    await p.evaluate(() => { if (!career() || !career().circuit) newCareer(); career().bank = 300; persist(); TOPS_S4SAVE.pushNow(); }); await H.settle(p);
    const sv0 = (await H.row(U.u1)).sv;
    await own.query(`select public.tops_season_set('S4_PAUSED', 'client broken')`);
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
      ok(v.note && /Season 4 is paused/.test(v.note) && /career is safe/i.test(v.note) && v.top && v.top.vis && v.top.y === 0, 'maintenance' + (qs || '') + ': the paused notice is on top', v.note); }
    // signing in and playing in the maintenance build never touches Season 4 or writes Season 3
    await p.evaluate(() => { window.__calls = []; });
    await p.evaluate(async uid => { await netSignedIn({ id: uid, user_metadata: { full_name: 'Test' } }); await new Promise(r => setTimeout(r, 1500)); }, U.u1);
    await p.evaluate(() => { try { if (!career()) newCareer(); career().bank = (career().bank || 0) + 5; persist(); } catch (e) {} });
    await p.waitForTimeout(1500);
    const m = out.during = await p.evaluate(k => ({ calls: window.__calls.slice(), s4: localStorage.getItem(k), s3: localStorage.getItem('doubleout_s3'), arch: !!localStorage.getItem('tops_s3_archive_play') }), pre.key);
    ok(!m.calls.some(c => /tops_save4_put|tops_init4|tops_s4_conflict_put|tops_upsert4/.test(c)), 'maintenance: nothing Season 4 is called', m.calls);
    ok(!m.calls.some(c => /tops_save3_put|tops_upsert3/.test(c)), 'maintenance: Season 3 is never written', m.calls);
    ok(m.s4 === pre.s4, 'maintenance: the device\'s Season 4 slot is byte-identical (the unsent progress waits)');
    ok(m.s3 === pre.s3 && m.arch, 'maintenance: the preserved Season 3 local save is untouched (the archive plays on its own slot)');
    ok((await H.row(U.u1)).sv === sv0, 'maintenance: the Season 4 server save is untouched');
    // the fixed release + relaunch: the device's waiting progress goes up once
    await own.query(`select public.tops_season_set('S4_ACTIVE', 'fixed release')`);
    await H.goto(p, 'prod', ''); await H.fake(p); const s = await H.signIn(p, U.u1); await p.evaluate(() => TOPS_S4SAVE.pushNow()); const st = await H.settle(p); const r = await H.row(U.u1);
    const n = (r.data.shopBought || []).filter(x => x === 'chalk_paused').length;
    ok(s.ready && !st.unsent && n === 1 && r.data.career.bank === 280 && !(await H.conflicts(U.u1)).length, 'after: the fixed release sends the waiting progress once, no conflict', { st, n, bank: r.data.career.bank, sv: r.sv });
    ok(await p.evaluate(() => !document.getElementById('s4Maint')), 'after: no maintenance notice in the release');
  } catch (e) { return H.crash(e); }
  return H.done('the maintenance build: the Season 3 archive read-only for everyone (no ?s4 / ?s4launch escape) with the paused notice on top; signing in and playing never call Season 4 or write Season 3, the Season 4 slot and the Season 3 local save stay byte-identical; the fixed release sends the waiting progress once');
})();
