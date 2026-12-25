// The launch runbook (docs/look/SEASON5.md) rehearsed: its own SQL blocks, read out of the file, and the migration files, in the order it gives, on a throwaway Postgres. If the
// document and the database disagree, this fails. Launch day end to end: P, B, P, S, E, A, V1, C, VC, V2, players start, W, X, Z, R, then the undo and a second launch.
// usage: TOPS_PG=postgres://... node tests/s5-launch-runbook.js [dir]
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s5launch.js')(dir, 'rbk'); const { ok, U } = H; const MD = fs.readFileSync(path.join(dir, 'docs/look/SEASON5.md'), 'utf8');
  const block = k => { const m = new RegExp('### ' + k + ':(?:(?!\\n###)[\\s\\S])*?\\n```sql\\n([\\s\\S]*?)```').exec(MD); if (!m) throw new Error('no block ' + k); return m[1]; };
  try {
    const sv = (n, name, lvl, t) => ({ sv: n, season: 1, composure: 0, schema4: 1, born4: { from: 'none' }, name, look: {}, career: { wins: 9, losses: 4, circuit: { level: lvl, week: 4, bank: 1, history: [{ id: 'pub_night', fin: 'W' }], titles: t || [] } } });
    const own = await H.db({ s4saves: [[U.u1, sv(12, 'Hayden', 3)], [U.u2, sv(30, 'David', 6, [{ ev: 'worlds', finish: 'W' }])]], launch: false, namespace: false });
    const run = async k => { const r = await own.query(block(k)); return (Array.isArray(r) ? r : [r]).map(x => x.rows); }, file = async n => { await own.query(H.sql5(n)); };
    let p = await run('P'); ok(p[0][0].state === 'S4_ACTIVE' && +p[1][0].saves === 2 && p[3][0].wall_columns === 'who,season,name,tier,title,best_avg,best_leg,matches,titles,worlds,t180,hf,mixed,pid' && p[4][0].card_tables.split(',').length === 15 && !p[5][0].must_be_null && !p[5][0].must_be_null_too && p[5][0].card_import, 'P', p.slice(3));
    await file('B_s5_namespace.sql'); const p2 = await run('P'); ok(JSON.stringify(p2.slice(0, 5)) === JSON.stringify(p.slice(0, 5)), 'P again after B: nothing moved');
    const s = (await run('S'))[0]; ok(s.length === 2 && s[0].name === 'David' && s[0].worlds_won === 1, 'S', s); const e = (await run('E'))[0][0].export; ok(e.saves.length === 2, 'E: the export holds every save', e.saves && e.saves.length);
    await own.query(`set tops.commit = 'abc'`); await file('A_close_s4.sql'); const v = await run('V1'); ok(v[0][0].state === 'S5_MAINTENANCE' && +v[1][0].differs === 0 && +v[2][0].differs === 0 && +v[3][0].differs === 0 && +v[4][0].open_triggers === 4 && v[5].length === 2 && v[5][0].who === 'David' && v[5][0].title === 'World Champion' && v[6].map(r => r.season).join() === '1,2,4', 'V1', v);
    const k = await run('K'); ok(k[0].length === 2 && k[0].every(r => r.verdict === 'SAME') && +k[0][0].live === 2 && k[0][0].live_checksum === p[1][0].md5 && +k[1][0].careers_not_on_the_wall === 0, 'K: the backup counted', k);
    await file('C0_cards_copy.sql'); const cc = (await run('CC'))[0]; ok(cc.length === 12 && cc.every(r => r.verdict === 'SAME'), 'CC: the card copies checked', cc); await file('C_cards_reset.sql'); const kc = (await run('KC'))[0]; ok(kc.length === 12 && kc.every(r => +r.live === 0), 'KC: the card backup counted', kc); const c = (await run('VC'))[0][0]; ok(+c.left_over === 0 && +c.left_over_state === 0 && +c.catalogue === 6, 'VC', c); ok((await run('V2'))[0][0].tops_season_set.ok, 'V2');
    const seed = { schema5: 1, season: 1, composure: 0, look: {}, name: 'Hayden', born5: { from: 'archive', at: 'x' }, owner: U.u1, career: null }; const i = await H.as(U.u1, 'rpc', 'tops_init5', { p_seed: seed }); ok(i.data && i.data.created, 'a player starts', i);
    const w = await run('W'); ok(w[0].length === 1 && w[0][0].born === 'archive' && w[0][0].has_season4 === true && !w[1].length && !w[2].length, 'W', w); ok((await run('X'))[0][0].tops_season_set.to === 'S5_PAUSED', 'X'); ok((await run('Z'))[0][0].tops_season_set.to === 'S5_ACTIVE', 'Z'); const r = await run('R'); ok(+r[0][0].differs === 0 && r[2].length >= 5, 'R', r[2]);
    await own.query(`set tops.undo = 'bring back season 4'`); await file('U_undo_s5.sql'); const p3 = await run('P'); ok(JSON.stringify(p3.slice(0, 4)) === JSON.stringify(p.slice(0, 4)), 'after the undo, P reads exactly as before the launch', [p.slice(0, 4), p3.slice(0, 4)]);
    await file('B_s5_namespace.sql'); await file('A_close_s4.sql'); await file('C0_cards_copy.sql'); await file('C_cards_reset.sql'); ok((await run('V2'))[0][0].tops_season_set.ok, 'a second launch works');
    for (const f of ['C0_cards_copy.sql', 'B_s5_namespace.sql', 'A_close_s4.sql', 'C_cards_reset.sql', 'U_undo_s5.sql']) ok(MD.includes(f), 'the runbook names ' + f);
  } catch (e) { return H.crash(e); }
  return H.done('every block of the runbook, in its own order, on the database it describes; the undo reads back exactly; a second launch works');
})();
