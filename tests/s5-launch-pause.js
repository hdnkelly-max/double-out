// Season 5 launch (first written for Season 4): the PAUSE BOUNDARY (runbook review P1). Local Postgres only (tests/_s5launch.js db, no page).
// A Season 4 save already in flight when the pause runs: tops_season_set('S5_PAUSED') waits for it (the save holds the season row FOR
// SHARE, the pause takes it FOR UPDATE), so when the pause returns no earlier-authorised write can still commit after it, and every save
// that starts after it is refused 'paused'. The same for tops_init5 and tops_upsert5. Then S5_ACTIVE: saves go through again.
// usage: TOPS_PG=postgres://... node tests/s5-launch-pause.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s5launch.js')(dir, 'pz'); const { ok, U } = H;
  try {
    const own = await H.db({}); let pg; try { pg = require('pg'); } catch (e) { pg = require(path.join(process.env.PG_MODULE || '/home/claude/pgtest/node_modules', 'pg')); }
    const conn = async uid => { const c = new pg.Client({ connectionString: H.url() }); c.on('error', () => {}); await c.connect(); if (uid) { await c.query('set role authenticated'); await c.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]); } return c; };
    // a Season 4 save to work on
    const a = await conn(U.u1); const S = (uid, x) => JSON.stringify(Object.assign({ season: 1, schema5: 1, composure: 0, look: {}, name: 'You', owner: uid, born5: { from: 'none', v: 1 } }, x || {}));
    const init = (await a.query(`select public.tops_init5($1) r`, [S(U.u1)])).rows[0].r; ok(init.ok, 'setup: a Season 4 save', init);
    // 1 a save in flight (its transaction open) when the pause runs
    await a.query('begin'); const put1 = (await a.query(`select public.tops_save5_put($1) r`, [S(U.u1, { base: init.sv, career: { bank: 11 } })])).rows[0].r;
    ok(put1.ok, '1 the in-flight save was authorised', put1);
    const adm = await conn(null); let paused = false, pauseAt = 0; const t0 = Date.now();
    const pz = adm.query(`select public.tops_season_set('S5_PAUSED', 'boundary test') r`).then(r => { paused = true; pauseAt = Date.now(); return r.rows[0].r; });
    await new Promise(r => setTimeout(r, 700));
    ok(!paused, '1 the pause waits while an authorised save is still open');
    await a.query('commit'); const commitAt = Date.now(); const pr = await pz;
    ok(paused && pauseAt >= commitAt && pr && pr.ok !== false, '1 the pause returns only after the in-flight save committed', { pr, waited: pauseAt - t0 });
    const row = await H.row(U.u1); ok(row.data.career.bank === 11 && row.sv === init.sv + 1, '1 that save is in (it was authorised before the pause)', row && { sv: row.sv, bank: row.data.career.bank });
    // 2 after the pause returns: every new write is refused
    const b = await conn(U.u1);
    const put2 = (await b.query(`select public.tops_save5_put($1) r`, [S(U.u1, { base: row.sv, career: { bank: 22 } })])).rows[0].r;
    ok(!put2.ok && put2.err === 'paused', '2 a save after the pause: refused, paused', put2);
    const c2 = await conn(U.u2); const init2 = (await c2.query(`select public.tops_init5($1) r`, [S(U.u2)])).rows[0].r;
    ok(!init2.ok, '2 a new start after the pause: refused', init2);
    let up = null; try { await c2.query(`select public.tops_upsert5($1)`, [JSON.stringify({ id: '0b000000-0000-4000-8000-000000000001', token: 't', name: 'X', matches: 1 })]); up = 'accepted'; } catch (e) { up = e.message; }
    ok(/season/.test(up), '2 a leaderboard write after the pause: refused', up);
    ok((await H.row(U.u1)).sv === row.sv, '2 the Season 4 save is untouched while paused');
    // 3 a pause can't be undone by a player
    let st = null; try { await b.query(`select public.tops_season_set('S5_ACTIVE', 'player')`); st = 'allowed'; } catch (e) { st = e.message; } ok(st !== 'allowed', '3 a player can\'t change the season', st);
    // 4 relaunch
    await adm.query(`select public.tops_season_set('S5_ACTIVE', 'relaunch')`);
    const put3 = (await b.query(`select public.tops_save5_put($1) r`, [S(U.u1, { base: row.sv, career: { bank: 22 } })])).rows[0].r;
    ok(put3.ok && put3.sv === row.sv + 1, '4 after the relaunch saves go through', put3);
    for (const c of [a, b, c2, adm]) await c.end();
  } catch (e) { return H.crash(e); }
  return H.done('the pause boundary: a save in flight holds the pause until it commits; once the pause returns, saves, new starts and leaderboard writes are refused; a player can\'t change the season; the relaunch reopens saves');
})();
