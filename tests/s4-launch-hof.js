// S4 launch: the Season 3 Hall of Fame rows (migration A: tops_hof_s3 behind tops_history), real SQL on fixtures, local Postgres only.
// Frozen saves: an S3 title winner (+ leaderboard), a tester with Premier League / Killer wins (test play), a Worlds final, a player with no
// leaderboard row, a renamed player, two players with one name, a player whose 180s are unknown. Expected field by field:
//   titles = Season 3 events only (test wins excluded); mixed set for testers (and by the hand sign-off); worlds furthest; nulls kept (never 0)
//   no leaderboard row: kept, but the game's 'You' placeholder is never a name on the wall; renamed: the current name, once
//   one name, two players: two rows, two pids; First Night Back (tops_s3_mine) shows the same numbers as the wall for each player
//   Seasons 1-2 byte-identical (by hash) before and after migration A; anon can read tops_history, not tops_hof_s3
// usage: TOPS_PG=postgres://... node tests/s4-launch-hof.js [dir]
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s4launch.js')(dir, 'hof'); const { ok, U } = H; const out = {};
  try {
    const L = { t: '0a000000-0000-4000-8000-000000000001', w: '0a000000-0000-4000-8000-000000000002', r: '0a000000-0000-4000-8000-000000000003', s1: '0a000000-0000-4000-8000-000000000004', s2: '0a000000-0000-4000-8000-000000000005', x: '0a000000-0000-4000-8000-000000000006' };
    const sv = (lb, level, history, titles, extra) => Object.assign({ sv: 5, season: 1, name: 'You', lb: lb ? { id: lb } : undefined, career: Object.assign({ wins: 10, losses: 4, t180: 6, best: { leg: 15 }, circuit: { level, history, titles } }, extra || {}) });
    const saves = [
      [U.u1, sv(L.t, 2, [{ id: 'akl_open', fin: 'W' }, { id: 'bop', fin: 'F' }], [{ ev: 'akl_open', finish: 'W', season: 3 }, { ev: 'old_ev', finish: 'W', season: 2 }])],                         // titles: 1 (S2 one excluded)
      [U.u2, sv(L.x, 6, [{ id: 'pl_night', fin: 'W' }, { id: 'pub_killer', fin: 'W' }, { id: 'pt_floor', fin: 'SF' }], [{ ev: 'pl_night', finish: 'W' }, { ev: 'pub_killer', finish: 'W' }, { ev: 'pt_floor', finish: 'W' }])],   // tester: 0 titles, mixed
      [U.u3, sv(L.w, 6, [{ id: 'worlds', fin: 'F' }, { id: 'worlds', fin: 'SF' }], [])],                                                                                                       // Worlds final
      [U.u4, sv(null, 1, [{ id: 'club_night', fin: 'QF' }], [], { t180: 0, best: {} })],                                                                                                        // no leaderboard row
      [U.u5, sv(L.s1, 3, [{ id: 'dpnz_akl', fin: 'W' }], [{ ev: 'dpnz_akl', finish: 'W', season: 3 }])],                                                                                        // one of two "Sam"s
      [U.u6, sv(L.s2, 2, [{ id: 'bop', fin: 'QF' }], [])]];                                                                                                                                     // the other "Sam"
    const P = (id, name, tier, matches, o) => Object.assign({ id, token: 'tok' + id.slice(-2), name, tier, matches, wins: Math.floor(matches / 2), avg: 50, best_avg: 70, best_leg: 14, t180: 9, hf: 120, title: '' }, o || {});
    const players = [P(L.t, 'Hayden', 2, 19, { title: 'Regional rep' }), P(L.x, 'Tester Tim', 6, 30, { t180: 0, hf: 0 }), P(L.w, 'Wiremu', 6, 60, { title: 'World Championship runner-up', best_leg: 11 }),
      P(L.s1, 'Sam', 3, 22), P(L.s2, 'Sam', 2, 12, { best_leg: null }), P(L.r, 'Rua (was Ra)', 1, 8, { title: '' })];   // the renamed player: the row holds the current name; no save
    const own = await H.db({ s3saves: saves, s3players: players, launch: false });
    // Seasons 1-2 before migration A
    const s12 = async () => (await own.query(`select md5(string_agg(t::text, '|' order by t::text)) h, count(*) n from (select who, season, name, tier, title, best_avg, best_leg, matches from public.tops_history where season in (1, 2)) t`)).rows[0];
    const before = await s12();
    // the hand sign-off can also mark test play (the u5 "Sam" played a staging build)
    await own.query(`insert into public.tops_s3_provenance (user_id, mixed, note) values ($1, true, 'staging tester')`, [U.u5]);
    await own.query(fs.readFileSync(path.join(dir, 'sql/s4/A_close_s3.sql'), 'utf8'));
    const after = await s12(); ok(before.h === after.h && +after.n === +before.n && +before.n > 0, 'Seasons 1-2 unchanged by hash', { before, after });
    const rows = (await own.query(`select * from public.tops_history where season = 3 order by who nulls first, pid`)).rows; out.rows = rows;
    const by = n => rows.filter(r => r.who === n);
    const hay = by('Hayden')[0]; ok(hay && hay.titles === 1 && hay.tier === 2 && hay.title === 'Regional rep' && hay.matches === 14 && hay.t180 === 9 && hay.best_leg === 14 && hay.mixed === false && hay.worlds === null, 'an S3 title: titles = Season 3 events only, the save is the authority for level/matches, the leaderboard for 180s/leg', hay);
    const tim = by('Tester Tim')[0]; ok(tim && tim.titles === 0 && tim.mixed === true && tim.t180 === 6 && tim.hf === null, 'a tester: Premier League / Killer / Pro Tour wins not counted, mixed set, 180s from the save when the leaderboard has 0, no checkout = null', tim);
    const wir = by('Wiremu')[0]; ok(wir && wir.worlds === 'F' && wir.best_leg === 11 && wir.titles === 0, 'a Worlds final: worlds = F (the furthest)', wir);
    const none = rows.filter(r => r.who === null); ok(none.length === 1 && none[0].tier === 1 && none[0].t180 === null && none[0].best_leg === null && none[0].matches === 14 && !rows.some(r => r.who === 'You'), 'no leaderboard row: kept without a name (never "You"), nulls kept', none);
    const rua = by('Rua (was Ra)'); ok(rua.length === 1 && rua[0].mixed === null && rua[0].titles === null, 'a leaderboard-only (renamed) player: the current name, once; what we don\'t know stays null', rua);
    const sams = by('Sam'); ok(sams.length === 2 && sams[0].pid !== sams[1].pid && sams.some(s => s.titles === 1 && s.mixed === true) && sams.some(s => s.titles === 0 && s.best_leg === 15), 'one name, two players: two rows, two pids; the sign-off marks test play; a missing leaderboard leg falls back to the save\'s', sams);
    ok(rows.every(r => r.pid && r.pid.length === 32) && new Set(rows.map(r => r.pid)).size === rows.length, 'every Season 3 row has its own opaque pid', rows.map(r => r.pid));
    // First Night Back reads the same numbers (tops_s3_mine for each player with a save)
    for (const [uid, name] of [[U.u1, 'Hayden'], [U.u2, 'Tester Tim'], [U.u3, 'Wiremu']]) { const m = (await H.as(uid, 'rpc', 'tops_s3_mine', {})).data, r = by(name)[0];
      ok(m && m.status === 'found' && m.summary.titles === r.titles && (m.summary.worldsFurthest || null) === r.worlds && m.summary.level === r.tier && !!m.summary.mixed === !!r.mixed, 'First Night Back = the wall for ' + name, { mine: m && m.summary, wall: r }); }
    // who reads what
    const anonH = await H.as('anon', 'rest', null, { sql: 'select count(*) n from public.tops_history where season = 3' }); ok(!anonH.error && +anonH.data[0].n === rows.length, 'anyone can read the wall (tops_history)', anonH);
    const anonT = await H.as('anon', 'rest', null, { sql: 'select count(*) from public.tops_hof_s3' }); ok(!!anonT.error, 'tops_hof_s3 itself is not readable', anonT);
    const refresh = await H.as(U.u1, 'rest', null, { sql: 'select public.tops_hof_s3_refresh()' }); ok(!!refresh.error, 'a player can\'t refresh the wall', refresh);
  } catch (e) { return H.crash(e); }
  if (process.env.DBG) console.error(JSON.stringify(out).slice(0, 3000));
  return H.done('Season 3 Hall of Fame rows field by field: titles Season 3 only (test wins out), mixed for testers + the sign-off, worlds furthest, nulls kept, no "You" on the wall, renamed once, two Sams two pids, First Night Back = the wall, Seasons 1-2 byte-identical, read rights');
})();
