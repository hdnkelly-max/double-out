// Season 5 launch (first written for Season 4) ROLLBACK REHEARSAL on a local copy (launch plan §1 + §4 "Rollback rehearsal"): never Supabase.
// A Season 3 like live (a Palace player, a level-2 player, an empty save; two leaderboard rows) -> migration B, migration A, S5_ACTIVE ->
// launch (production build), play and buy -> flip to S5_PAUSED -> open clients stop saving and keep progress, new players can't start,
// the archive (?s4=0) still plays read-only and S3 can't be written -> relaunch (S5_ACTIVE) -> every client resumes, the paused-time progress
// goes up, nothing lost, no conflict; a reload resumes the server save. Season 3 byte-identical from migration A to the end; no S4 table dropped.
// usage: TOPS_PG=postgres://postgres@%2Ftmp:54329/postgres node tests/s5-launch-rollback.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s5launch.js')(dir, 'rb'); const { ok, U } = H; const out = {};
  try {
    const palace = { sv: 69, season: 1, name: 'You', look: { hair: 'frost' }, career: { t180: 70, best: { leg: 9 }, circuit: { level: 6, history: [{ id: 'worlds', fin: 'W' }, { id: 'pl_night', fin: 'W' }], titles: [{ ev: 'worlds', finish: 'W', season: 3 }] } } };
    const lvl2 = { sv: 19, season: 1, name: 'You', look: { hair: 'bald' }, career: { circuit: { level: 2, history: [{ id: 'akl_open', fin: 'W' }], titles: [{ ev: 'akl_open', finish: 'W', season: 3 }] } } };
    const own = await H.db({ s4saves: [[U.u1, palace], [U.u2, lvl2], [U.u3, { sv: 1, season: 1, name: 'You' }]],
      s4players: [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', token: 'tokdavid', name: 'David', tier: 6, matches: 69, wins: 60, title: 'World Championship', best_leg: 9, t180: 70 }, { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', token: 'tokhay', name: 'Hayden', tier: 2, matches: 19, wins: 18, title: 'Regional rep', best_leg: 12, t180: 5 }] });
    // Season 3 fingerprint right after migration A (the archive is what must never change again)
    const s3fp = async () => (await own.query(`select (select md5(coalesce(string_agg(user_id::text || data::text, '|' order by user_id), '')) from public.tops_saves_s4) a, (select md5(coalesce(string_agg(t::text, '|' order by t::text), '')) from public.tops_players_s4 t) b, (select count(*) from public.tops_saves_s4) n`)).rows[0];
    const s4tables = async () => (await own.query(`select string_agg(table_name, ',' order by table_name) t from information_schema.tables where table_schema = 'public' and table_name like 'tops_%s5%'`)).rows[0].t;
    const fp0 = out.fp0 = await s3fp(), tb0 = await s4tables();
    // 1 launch: the Palace player opens the production build and signs in -> their Season 4 save
    const p = await H.open('prod', ''); await H.fake(p); const s1 = out.s1 = await H.signIn(p, U.u1);
    ok(s1.ready && s1.uid === U.u1 && s1.base >= 1, '1 launch: the Season 4 save is ready', s1);
    // 2 play and buy: a booked night's money and a purchase, saved to the server
    await p.evaluate(() => { if (!career() || !career().circuit) newCareer(); const c = career(); c.bank = (c.bank || 0) - 40; c.circuit.history = (c.circuit.history || []).concat({ week: 1, id: 'pub_night', fin: 'QF', level: 0, prize: 0, cost: 40 }); persist(); c.bank -= 25; save.shopBought = (save.shopBought || []).concat('chalk_rehearsal'); persist(); TOPS_S4SAVE.pushNow(); });
    const st2 = await H.settle(p), r2 = await H.row(U.u1);
    ok(!st2.unsent && r2 && (r2.data.shopBought || []).includes('chalk_rehearsal') && (r2.data.career.circuit.history || []).length === 1, '2 play + buy reach the server', { st2, hist: r2 && r2.data.career.circuit.history });
    const sv2 = r2.sv;
    // 3 rollback: the switch goes to S5_PAUSED first
    out.pause = (await own.query(`select public.tops_season_set('S5_PAUSED', 'rehearsal') r`)).rows[0].r;
    ok(out.pause && out.pause.ok !== false, '3 S5_PAUSED set', out.pause);
    // an open client keeps playing: its next save is refused, it says so, and the progress is kept on the device
    await p.evaluate(() => { const c = career(); c.circuit.history.push({ week: 2, id: 'pub_night', fin: 'W', level: 0, prize: 60, cost: 40 }); c.bank += 20; persist(); TOPS_S4SAVE.pushNow(); });
    await p.waitForTimeout(1500); const st3 = out.st3 = await p.evaluate(() => Object.assign(TOPS_S4SAVE.state(), { msg: (document.querySelector('#msg, .msg, [role="alert"]') || {}).textContent || null, local: (() => { try { const d = JSON.parse(localStorage.getItem(TOPS_SAVE_NS.key)); return d.career.circuit.history.length; } catch (e) { return -1; } })() }));
    const r3 = await H.row(U.u1);
    ok(st3.paused && st3.unsent && st3.local === 2, '3 the open client stops saving and keeps the progress on the device', st3);
    ok(r3.sv === sv2 && r3.data.career.circuit.history.length === 1, '3 the server save is untouched while paused', { sv: r3.sv, sv2 });
    // a new player can't start Season 4 while paused; a leaderboard write is refused too
    out.init = (await H.as(U.u2, 'rpc', 'tops_init5', { p_seed: { season: 4, name: 'You' } })).data;
    ok(out.init && out.init.ok === false, '3 tops_init5 refused while paused', out.init);
    ok(!(await H.row(U.u2)), '3 no Season 4 save made for the new player');
    // the maintenance build's view: the Season 3 archive still opens (?s4=0) and Season 3 can't be written
    const pa = await H.open('prod', '?s4=0'); out.arch = await pa.evaluate(() => ({ archive: TOPS_LAUNCH.archive, key: TOPS_SAVE_NS.key, ro: !!TOPS_SAVE_NS.readOnly })); await pa.context().close();
    ok(out.arch.archive && out.arch.ro && out.arch.key === 'tops_s3_archive_play', '3 the archive build plays Season 3 read-only', out.arch);
    out.s3put = await H.as(U.u2, 'rpc', 'tops_save3_put', { p_data: Object.assign({}, { sv: 20, season: 1, name: 'You' }) });
    ok(out.s3put.error || (out.s3put.data && out.s3put.data.ok === false), '3 Season 3 stays closed (no reopening: one timeline)', out.s3put);
    // 4 relaunch: back to S5_ACTIVE; the open client resumes and its paused-time progress goes up (no conflict, nothing lost)
    out.relaunch = (await own.query(`select public.tops_season_set('S5_ACTIVE', 'relaunch') r`)).rows[0].r;
    await p.evaluate(() => TOPS_S4SAVE.pushNow()); const st4 = out.st4 = await H.settle(p), r4 = await H.row(U.u1);
    ok(!st4.paused && !st4.unsent && r4.sv > sv2 && r4.data.career.circuit.history.length === 2 && (r4.data.shopBought || []).includes('chalk_rehearsal'), '4 relaunch: the client resumes and the paused progress reaches the server', { st4, sv: r4.sv, h: r4.data.career.circuit.history.length });
    ok(!(await H.conflicts(U.u1)).length, '4 no conflict copies from the pause');
    // the new player can start now
    const p2 = await H.open('prod', ''); await H.fake(p2); const s5 = out.s5 = await H.signIn(p2, U.u2); ok(s5.ready && !!(await H.row(U.u2)), '4 a new player starts Season 4 after the relaunch', s5); await p2.context().close();
    // 5 a reload resumes the server save (same sv, same progress)
    await H.reload(p); await H.fake(p); const s6 = await H.signIn(p, U.u1); const loc = await p.evaluate(() => ({ h: career().circuit.history.length, bought: (save.shopBought || []).includes('chalk_rehearsal'), base: save.base }));
    ok(s6.ready && loc.h === 2 && loc.bought && loc.base === (await H.row(U.u1)).sv, '5 a reload resumes the server save', { s6, loc });
    // 6 Season 3 byte-identical since migration A; no S4 table dropped
    const fp1 = out.fp1 = await s3fp(); ok(fp1.a === fp0.a && fp1.b === fp0.b && +fp1.n === 3, '6 Season 4 unchanged from migration A through pause and relaunch', { fp0, fp1 });
    ok((await s4tables()) === tb0, '6 every Season 4 table still there', tb0);
    out.state = (await own.query(`select state from public.tops_season`)).rows[0].state; ok(out.state === 'S5_ACTIVE', '6 the season is S5_ACTIVE at the end', out.state);
  } catch (e) { return H.crash(e); }
  if (process.env.DBG) console.error(JSON.stringify(out).slice(0, 2000));
  return H.done('rollback rehearsal on a local copy: launch, play, buy -> S5_PAUSED (the open client stops saving and keeps its progress, the server save untouched, no new starts, the archive read-only, S3 closed) -> relaunch (the client resumes, the paused progress goes up, no conflict, new players start) -> a reload resumes; Season 3 byte-identical since migration A, no S4 table dropped');
})();
