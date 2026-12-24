// Season 5 launch, the database (sql/s5/: B namespace, A close, C cards, U undo) against a real throwaway Postgres, through Supabase-like roles, with several connections
// for the races. Never production: it makes its own database on a LOCAL server (CI), builds Seasons 3 and 4 as live (sql/s4, sql/s5/test), and drops it after.
//   1 after B: Season 4 plays on, every Season 5 write refused, players can't reach the switch, the helpers or the late box; the standings preview works; B re-runs
//   2 A, racing two saves: a save already running is archived, one arriving during the cut-off is refused and changes nothing; every Season 4 write path closed; both tables
//     copied row for row with hashes; Seasons 1 to 3 on the wall byte-identical; Season 4 field by field, in order, the real champion first; friend results marked; A can't run twice
//   3 C: refused before A and after the opening; every card table copied, then emptied; an unknown card table stops it whole; an old page can't import its old collection
//   4 open: seeds (archive, none, guest, offline), last season's summary is always the server's; two devices racing = one save; a Season 4 save refused everywhere; the late box;
//     friend results start again; the leaderboard's token rule and its hidden token
//   5 pause and allowed moves only
//   6 U: not without the word; brings Season 4 back exactly (saves, board, cards, wall, writable), Season 5 set aside; then B, A, C and the opening work again
//   7 every function: security definer, empty search_path
// usage: TOPS_PG=postgres://... node tests/s5-launch-sql.js [dir]
const path = require('path'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
(async () => {
  const H = await require('./_s5launch.js')(dir, 'sql'); const { ok, U } = H; const W = ms => new Promise(r => setTimeout(r, ms)); const J = JSON.stringify;
  try {
    let pg; try { pg = require('pg'); } catch (e) { pg = require(path.join(process.env.PG_MODULE || '/home/claude/pgtest/node_modules', 'pg')); }
    const L = i => '0a000000-0000-4000-8000-00000000000' + i;
    const sv = (n, name, lb, level, history, titles, extra) => ({ sv: n, season: 1, composure: 1, schema4: 1, born4: { from: 'archive' }, name, look: { hair: 'frost', wear: { hat: 'wear_flatcap' }, title: 'title_nuke' }, vlook: { me: 'ttane' }, lb: lb ? { id: lb, token: 'tok' + lb.slice(-2) + 'xxxxxxxxxxxxxxxx' } : undefined, unsent: false,
      career: Object.assign({ wins: 30, losses: 10, t180: 6, best: { leg: 15, hf: 121 }, circuit: { level, week: 9, bank: 50, history, titles } }, extra || {}) });
    const w = (ev, finish) => ({ ev, finish: finish || 'W', season: 3 });
    const saves = [
      [U.u1, sv(41, 'Hayden', L(1), 6, [{ id: 'dpnz_akl', fin: 'W' }, { id: 'worlds', fin: 'QF' }], [w('dpnz_akl'), w('akl_open')])],                                  // at the Palace, never won it
      [U.u2, sv(60, 'You', L(2), 6, [{ id: 'worlds', fin: 'F' }, { id: 'worlds', fin: 'W' }], [w('worlds'), w('pl_night'), w('worlds', 'F')])],                          // the champion; the save still says 'You'
      [U.u3, sv(9, 'Lee', null, 3, [{ id: 'club_night', fin: 'SF' }], [], { best: { leg: 99, hf: 121 }, t180: 0 })],                                                               // no leaderboard row, no best leg
      [U.u4, Object.assign(sv(5, 'Gene', L(4), 0, [], []), { slot: 'run', career: { run: true, tier: 0 }, slots: { career: { career: { wins: 3, losses: 2, t180: 'x', best: { leg: 21 }, circuit: { level: 1, week: 2, bank: 10, history: [{ id: 'pub_night', fin: 'W' }], titles: [w('pub_night')] } } } } })],   // mid-Run: the career is parked; junk in a field
      [U.u5, { sv: 1, season: 1, composure: 0, schema4: 1, name: 'Never', look: {}, career: null }]];                                                                    // signed in, never played
    const P = (id, name, tier, o) => Object.assign({ id, token: 'tok' + id.slice(-2) + 'xxxxxxxxxxxxxxxx', name, tier, matches: 40, wins: 30, avg: 61.24, best_avg: 88.8, best_leg: 13, t180: 9, hf: 140, title: 'World Championship', trophies: 4 }, o || {});
    const players = [P(L(1), 'Hayden Kelly', 6), P(L(2), 'David Fraser', 6, { avg: 78, best_leg: 9, trophies: 11 }), P(L(4), 'Gene', 1, { matches: 2, wins: 1, t180: 0, hf: 0, best_leg: null }), P(L(9), 'Joel', 2, { matches: 12, wins: 5 })];
    let before = null, own = await H.db({ s4saves: saves, s4players: players, launch: false, namespace: false });
    const one = async (q, a) => (await own.query(q, a)).rows[0], rows = async (q, a) => (await own.query(q, a)).rows, err = async p => { try { await p; return null; } catch (e) { return e.message; } };
    const run = f => own.query(H.sql5(f)).then(() => null, async e => { await own.query('rollback').catch(() => {}); return e.message; });
    const conn = async uid => { const c = new pg.Client({ connectionString: H.url() }); c.on('error', () => {}); await c.connect(); if (uid) { await c.query('set role authenticated'); await c.query(`select set_config('request.jwt.claims', $1, false)`, [J({ sub: uid, role: 'authenticated' })]); } return c; };
    const rpc = async (uid, name, a) => { const r = await H.as(uid, 'rpc', name, a || {}); return r.error ? { err: r.error.message, threw: true } : r.data; };
    const wall = async () => (await one(`select md5(string_agg(row(who, season, name, tier, title, best_avg::numeric(5,1), best_leg, matches, titles, worlds, t180, hf, mixed, pid)::text, '|' order by season, who, pid)) h from public.tops_history where season < 4`)).h;
    const fp = async t => (await one(`select md5(coalesce(string_agg(t::text, '|' order by t::text), '')) h, count(*)::int n from public.${t} t`));
    // some cards and friend results from Season 4
    await rpc(U.u1, 'tc_import', { p: { own: { deano: 2, power: 1 }, unl: ['title_power'], paid: ['ach:first'], picks: [{ reason: '180', opts: ['deano', 'kev', 'jonno'] }], since: 12 } });
    await rpc(U.u2, 'tc_award', { p_source_key: 'match:1:180', p_kind: '180', p_reason: '180' });
    await own.query(`insert into public.tops_mp_results (room, players, winner) values ('AAAA', '[{"pid":"a"},{"pid":"b"}]', 'a'), ('BBBB', '[{"pid":"a"},{"pid":"b"}]', 'b')`);
    const TC = ['tc_reward_events', 'tc_ach_awards', 'tc_ach_progress', 'tc_pick_state', 'tc_picks', 'tc_pick_options', 'tc_owned', 'tc_unlocks', 'tc_loadouts', 'tc_trophies', 'tc_trades', 'tc_trade_items'];
    const cards0 = {}; for (const t of TC) cards0[t] = await fp(t); const cat0 = await fp('tc_cards'); ok(cards0.tc_owned.n === 3 && cards0.tc_picks.n === 2, 'setup: Season 4 cards', cards0);
    before = { wall: await wall(), saves: await fp('tops_saves_s4'), players: await fp('tops_players_s4') };

    // ---------- 1 after B ----------
    ok(!(await run('B_s5_namespace.sql')), '1 B ran'); ok(!(await run('B_s5_namespace.sql')), '1 B re-runs cleanly');
    ok((await one(`select state from public.tops_season`)).state === 'S4_ACTIVE' && await wall() === before.wall && (await fp('tops_saves_s4')).h === before.saves.h, '1 Season 4 untouched by B');
    const s4p = saves[0][1]; const put4 = await rpc(U.u1, 'tops_save4_put', { p_data: Object.assign({}, s4p, { base: 41, owner: U.u1, darts: 7 }) }); ok(put4.ok && put4.sv === 42, '1 Season 4 still saves after B', put4);
    const S5 = (from, x) => Object.assign({ schema5: 1, season: 1, composure: 0, name: 'Hayden', look: { hair: 'frost' }, born5: { from, at: 't1', v: 1 }, career: null }, x || {}), C5 = (h, x) => ({ tier: 0, wins: h, losses: 0, bank: 60, circuit: Object.assign({ level: 0, week: h + 1, bank: 60, history: Array.from({ length: h }, () => ({ id: 'pub_night', fin: 'W' })), titles: [] }, x || {}) });
    for (const [n, a] of [['tops_init5', { p_seed: S5('none', { owner: U.u6 }) }], ['tops_save5_put', { p_data: S5('none', { owner: U.u6, base: 1 }) }], ['tops_s5_conflict_put', { p_data: { owner: U.u6 }, p_reason: 'x', p_server_sv: 1 }], ['tops_s4_late_put', { p_data: { owner: U.u6 } }]]) { const r = await rpc(U.u6, n, a); ok(r.ok === false && r.err === 'not open', '1 refused before the opening: ' + n, r); }
    ok(/season S4_ACTIVE/.test((await rpc('anon', 'tops_upsert5', { p: { id: L(1), token: 'x'.repeat(20), name: 'x' } })).err || ''), '1 no Season 5 leaderboard write before the opening');
    ok((await rpc(U.u1, 'tops_s4_mine')).status === 'unavailable', '1 no summary before the archive');
    for (const q of [`select public.tops_season_set('S5_ACTIVE', 'x')`, `select public.tops_s4_standings('public.tops_saves_s4', 'public.tops_players_s4')`, `select public.tops_s5_seed_ok('{}', '${U.u1}')`, `select * from public.tops_s4_late`, `insert into public.tops_saves_s5 (user_id, data, sv) values ('${U.u1}', '{}', 1)`, `select token from public.tops_players_s5`])
      ok(/permission denied/.test((await H.as(U.u1, 'rest', null, { sql: q })).error?.message || ''), '1 a player can\'t: ' + q.slice(0, 60));
    ok(/not allowed/.test(await err(own.query(`select public.tops_season_set('S5_ACTIVE', 'x')`)) || ''), '1 even the owner can\'t open Season 5 before Season 4 is closed');
    const preview = await rows(`select * from public.tops_s4_standings('public.tops_saves_s4', 'public.tops_players_s4') order by rank`);
    ok(/must be S5_MAINTENANCE/.test(await run('C_cards_reset.sql') || ''), '3 the card reset refuses while Season 4 is open'); ok((await fp('tc_owned')).h === cards0.tc_owned.h, '3 ... and changed nothing');
    ok(/nothing to undo/.test(await own.query(`set tops.undo = 'bring back season 4'`).then(() => run('U_undo_s5.sql')) || ''), '6 the undo refuses while Season 4 is open'); await own.query(`reset tops.undo`);

    // ---------- 2 A, racing two saves ----------
    const x = await conn(U.u3), y = await conn(U.u4), z = await conn(U.u5), k = await conn(), m = await conn(); const put = (c, uid, d, base, extra) => c.query(`select public.tops_save4_put($1) r`, [J(Object.assign({}, d, { base, owner: uid }, extra))]).then(r => r.rows[0].r);
    await x.query('begin'); const xs = await put(x, U.u3, saves[2][1], 9, { extra: 'x-before-cut' });
    const aP = m.query(`set tops.commit = 'test-commit'; ` + H.sql5('A_close_s4.sql')).then(() => null, e => e.message); await W(500);
    // y arrives while A still waits for x: Postgres lets a second reader of the season row go ahead of the waiting writer, so y may be taken. Then it must be in the archive. Either is right, taken and lost never is
    const yP = put(y, U.u4, saves[3][1], 5, { extra: 'y-during-cut' }); await W(400);
    // z arrives once A holds the season row (A is made to wait at its next step, the table locks): it waits, then meets the closed season
    await k.query('begin'); await k.query('lock table public.tops_players_s4 in row exclusive mode'); await x.query('commit'); const yr = await yP; await W(700); const zP = put(z, U.u5, saves[4][1], +saves[4][1].sv, { extra: 'z-during-cut' }); await W(500); await k.query('commit'); const aE = await aP, zr = await zP;
    ok(!aE && xs.ok, '2 A ran after the save already running', { aE, xs }); ok(zr.ok === false && zr.err === 'not open', '2 a save arriving during the cut-off is refused', zr);
    const fin = async uid => (await one(`select data, sv from public.tops_saves_s4_final where user_id = $1`, [uid]));
    const x4 = async uid => [(await fin(uid)).data.extra || null, (await one(`select data from public.tops_saves_s4 where user_id = $1`, [uid])).data.extra || null], ey = yr.ok ? 'y-during-cut' : null; const [xx, xy, xz] = [await x4(U.u3), await x4(U.u4), await x4(U.u5)];
    ok(xx.every(v => v === 'x-before-cut') && xy.every(v => v === ey) && xz.every(v => v === null), '2 every save the server took is in the archive; a refused one changed nothing', { xx, xy, xz, yr });
    ok((await one(`select state from public.tops_season`)).state === 'S5_MAINTENANCE', '2 the switch');
    const same = await one(`select (select md5(string_agg(t::text, '|' order by t::text)) from public.tops_saves_s4 t) a, (select md5(string_agg(t::text, '|' order by t::text)) from public.tops_saves_s4_final t) b, (select md5(string_agg(t::text, '|' order by t::text)) from public.tops_players_s4 t) c, (select md5(string_agg(t::text, '|' order by t::text)) from public.tops_players_s4_final t) d`);
    ok(same.a === same.b && same.c === same.d, '2 both archives equal the live tables, every column');
    const mm = await one(`select count(*) filter (where a.md5 = md5(f.data::text) and a.sv = f.sv)::int good, count(*)::int n, max(a.commit) c from public.tops_archive_meta a join public.tops_saves_s4_final f on f.user_id = a.key where a.season = 4 and a.kind = 'save'`); ok(mm.good === 5 && mm.n === 5 && mm.c === 'test-commit', '2 a hash and version for every save', mm);
    for (const q of [`update public.tops_saves_s4 set data = data`, `delete from public.tops_saves_s4`, `truncate public.tops_saves_s4`, `update public.tops_players_s4 set name = name`]) ok(/season closed/.test(await err(own.query(q)) || ''), '2 even the owner can\'t: ' + q);
    const old = { put: await rpc(U.u1, 'tops_save4_put', { p_data: Object.assign({}, s4p, { base: 42, owner: U.u1 }) }), init: await rpc(U.u6, 'tops_init4', { p_seed: { owner: U.u6, schema4: 1, born4: { from: 'none' } } }), keep: await rpc(U.u1, 'tops_s4_conflict_put', { p_data: { owner: U.u1 }, p_reason: 'x', p_server_sv: 1 }), up: await rpc('anon', 'tops_upsert4', { p: { id: L(1), token: 'tok01xxxxxxxxxxxxxxxx', name: 'Hacker' } }) };
    ok([old.put, old.init, old.keep].every(r => r.ok === false && r.err === 'not open') && /season/.test(old.up.err || ''), '2 every function an old phone calls is closed', old);
    for (const t of ['tops_saves_s4_final', 'tops_players_s4_final', 'tops_hof_s4', 'tops_mp_results_s4_final']) ok(/permission denied/.test((await H.as(U.u1, 'rest', null, { sql: 'select * from public.' + t })).error?.message || ''), '2 players can\'t read ' + t);
    ok(await wall() === before.wall, '2 Seasons 1 to 3 on the wall are byte-identical');
    const h4 = (await H.as('anon', 'rest', null, { sql: `select * from public.tops_history where season = 4 order by rank` })).data || []; const by = n => h4.find(r => r.who === n) || {};
    ok(h4.map(r => r.who).join() === 'David Fraser,Hayden Kelly,Lee,Joel,Gene', '2 the order: the world champion, then the level reached; the player who never played isn\'t there', h4.map(r => [r.rank, r.who]));
    const d = by('David Fraser'), h = by('Hayden Kelly'), l = by('Lee'), g = by('Gene'), j = by('Joel');
    ok(d.rank === 1 && d.worlds === 'W' && d.worlds_won === 1 && d.title === 'World Champion' && d.titles === 2 && d.tier === 6 && d.best_leg === 9 && +d.avg === 78 && +d.best_avg === 88.8 && d.t180 === 9 && d.hf === 140 && d.matches === 40 && d.wins === 30 && d.trophies === 11 && d.face === 'ttane', '2 the champion, field by field (the name from the board, not "You")', d);
    ok(h.worlds === 'QF' && h.title === null && h.titles === 2, '2 standing on the Worlds level is not winning it: no title', h);
    ok(l.tier === 3 && l.best_leg === null && l.avg === null && l.t180 === null && l.hf === 121 && l.titles === 0 && l.matches === 40, '2 no leaderboard row: from the save; missing = null', l);
    ok(g.tier === 1 && g.titles === 1 && g.best_leg === 21 && g.t180 === null && g.matches === 5 && g.hf === null, '2 a player in the middle of a Run: the parked career counts; junk in a field is null', g);
    ok(j.tier === 2 && j.titles === null && j.matches === 12, '2 on the board with no save: still there', j);
    const strip = r => J([r.rank, r.name, r.tier, r.worlds, r.titles, r.matches, r.t180, r.hf, r.best_leg, r.trophies]); ok(preview.filter(r => r.name).map(strip).join() === h4.map(r => strip(r)).join(), '2 the preview Hayden signs off = the wall', [preview.map(strip), h4.map(strip)]);
    ok(/not open/.test(await run('A_close_s4.sql') || ''), '2 A can\'t run twice'); ok(/not allowed/.test(await err(own.query(`select public.tops_season_set('S4_ACTIVE', 'x')`)) || ''), '2 the switch can\'t go back to Season 4');

    // ---------- 3 C ----------
    await own.query(`create table public.tc_mystery (id int)`); ok(/do not know|does not know/.test(await run('C_cards_reset.sql') || ''), '3 an unknown card table stops it'); ok((await fp('tc_owned')).h === cards0.tc_owned.h && !(await one(`select to_regclass('public.tc_owned_s4_final') r`)).r, '3 ... whole: nothing copied, nothing cleared'); await own.query(`drop table public.tc_mystery`);
    ok(!(await run('C_cards_reset.sql')), '3 C ran'); for (const t of TC) { const a = await fp(t), b = await fp(t + '_s4_final'); ok(a.n === 0 && b.n === cards0[t].n && b.h === cards0[t].h, '3 copied whole, then emptied: ' + t, { a, b }); }
    ok((await fp('tc_cards')).h === cat0.h, '3 the catalogue is untouched');

    // ---------- 4 open ----------
    await own.query(`select public.tops_season_set('S5_ACTIVE', 'launch')`); ok(/must be S5_MAINTENANCE/.test(await run('C_cards_reset.sql') || ''), '3 the card reset can never run on an open season');
    const im4 = await rpc(U.u1, 'tc_import', { p: { own: { deano: 2, power: 1 } } }), im5 = await rpc(U.u1, 'tc_import', { p: { own: {}, season: 5 } }); ok(/season closed/.test(im4.err || '') && im5 && !im5.threw && im5.imported === true && !Object.keys(im5.own).length, '3 an old page can\'t bring its collection back; a Season 5 page starts empty', { im4, im5 });
    const mine = await rpc(U.u1, 'tops_s4_mine'), mine2 = await rpc(U.u2, 'tops_s4_mine'), mine6 = await rpc(U.u6, 'tops_s4_mine');
    ok(mine.status === 'found' && mine.summary.rank === 2 && mine.summary.of === 5 && mine.summary.level === 6 && mine.identity.look.hair === 'frost' && !('wear' in mine.identity.look) && !('title' in mine.identity.look) && mine.identity.lb.id === L(1) && mine.identity.vlook.me === 'ttane' && !('career' in mine), '4 your own summary and identity, without earned looks, never the raw save', mine);
    ok(mine2.summary.rank === 1 && mine2.summary.worldsFurthest === 'W' && mine2.summary.worldsWon === 1 && mine6.status === 'none' && !mine6.identity, '4 the champion\'s summary; a new player has none', [mine2.summary, mine6]);
    const init = (uid, seed) => rpc(uid, 'tops_init5', { p_seed: Object.assign({ owner: uid }, seed) });
    for (const [n, uid, seed, why] of [['"none" with a Season 4 career', U.u1, S5('none'), /none for/], ['"archive" without one', U.u6, S5('archive'), /archive for/], ['an "archive" seed with progress', U.u1, S5('archive', { career: C5(2) }), /not a fresh/], ['a Season 4 save as a seed', U.u1, Object.assign({}, s4p, { owner: U.u1 }), /Season 4 save/], ['a Season 4 save dressed up', U.u1, Object.assign({}, s4p, { schema5: 1, born5: { from: 'guest' }, owner: U.u1 }), /Season 4 save/], ['a broken career', U.u6, S5('guest', { career: { circuit: { level: 1 } } }), /circuit/]]) { const r = await init(uid, seed); ok(r.ok === false && r.err === 'bad seed' && why.test(r.why), '4 refused: ' + n, r); }
    const d1 = await conn(U.u1), d2 = await conn(U.u1); await d1.query('begin'); const q1 = c => dev => c.query(`select public.tops_init5($1) r`, [J(S5('archive', { owner: U.u1, dev, s4sum: { titles: 99 } }))]).then(r => r.rows[0].r); const r1 = await q1(d1)('phone'), r2P = q1(d2)('laptop'); await W(300); await d1.query('commit'); const r2 = await r2P;
    ok(r1.created && !r2.created && r2.data.dev === 'phone' && r1.sv === 1 && r1.data.s4sum.titles === 2 && r1.data.s4sum.rank === 2, '4 two devices at once: one save; the summary is the server\'s, not the 99 it was sent', { r1: r1.data.s4sum, r2: r2.data.dev });
    const g5 = await init(U.u2, S5('guest', { career: C5(3) })), o5 = await init(U.u3, S5('offline', { career: C5(1) })), n5 = await init(U.u6, S5('none', { s4sum: { titles: 5 } })), again = await init(U.u2, S5('archive'));
    ok(g5.created && g5.data.career.circuit.history.length === 3 && g5.data.s4sum.rank === 1 && o5.created && o5.data.s4sum.level === 3 && n5.created && !n5.data.s4sum && !again.created && again.data.career.circuit.history.length === 3, '4 a career started signed out or before the server answered is kept, with the server\'s summary; a new player has none; a second try never resets', { g5: g5.why, o5: o5.why, n5: n5.why });
    const p1 = await rpc(U.u1, 'tops_save5_put', { p_data: S5('archive', { owner: U.u1, base: 1, sv: 999, career: C5(2), s4sum: { titles: 50 }, born5: { from: 'x' } }) }), row1 = await H.row(U.u1);
    ok(p1.ok && p1.sv === 2 && row1.data.sv === 2 && row1.data.s4sum.titles === 2 && row1.data.born5.from === 'archive' && !('owner' in row1.data) && !('base' in row1.data), '4 a save: the server owns the version, the summary and the birth stamp', p1);
    const bad = { stale: await rpc(U.u1, 'tops_save5_put', { p_data: S5('archive', { owner: U.u1, base: 1, career: C5(9) }) }), s4: await rpc(U.u1, 'tops_save5_put', { p_data: Object.assign({}, s4p, { base: 2, owner: U.u1 }) }), s4b: await rpc(U.u1, 'tops_save5_put', { p_data: Object.assign({}, s4p, { schema5: 1, base: 2, owner: U.u1 }) }), who: await rpc(U.u1, 'tops_save5_put', { p_data: S5('archive', { owner: U.u2, base: 2 }) }), wipe: await rpc(U.u1, 'tops_save5_put', { p_data: S5('archive', { owner: U.u1, base: 2, career: {} }) }) };
    ok(bad.stale.err === 'stale' && bad.stale.data.career.circuit.history.length === 2 && /schema|Season 4/.test(bad.s4.why || '') && /Season 4/.test(bad.s4b.why || '') && bad.who.err === 'wrong account' && /lost/.test(bad.wipe.why || '') && (await H.row(U.u1)).sv === 2, '4 refused, and the save unchanged: a stale one, a Season 4 save (plain or re-stamped), another account\'s, one that would wipe the career', bad);
    const rs = await rpc(U.u1, 'tops_save5_put', { p_data: S5('archive', { owner: U.u1, base: 2, career: { tier: 0 }, reset5: 2 }) }); ok(rs.ok && !('reset5' in (await H.row(U.u1)).data), '4 a new career asked for on purpose goes through', rs);
    const late = []; for (let i = 0; i < 6; i++) late.push(await rpc(U.u1, 'tops_s4_late_put', { p_data: Object.assign({}, s4p, { owner: U.u1, i }) })); const lw = await rpc(U.u1, 'tops_s4_late_put', { p_data: Object.assign({}, s4p, { owner: U.u2 }) });
    ok(late.slice(0, 5).every(r => r.ok) && late[5].err === 'full' && lw.err === 'wrong account' && (await fp('tops_saves_s4')).h === (await fp('tops_saves_s4_final')).h && (await H.row(U.u1)).sv === 3, '4 late Season 4 progress is kept apart: the archive and the Season 5 save don\'t move', late.map(r => r.err || 'ok'));
    const mp0 = (await H.as('anon', 'rest', null, { sql: `select * from public.tops_mp_results_s5` })).data; await H.as('anon', 'rest', null, { sql: `insert into public.tops_mp_results (room, players, winner) values ('CCCC', '[]', 'a')` }); const mp1 = (await H.as('anon', 'rest', null, { sql: `select created_at, players, winner from public.tops_mp_results_s5 order by created_at desc limit 500` })).data;
    ok(mp0 && mp0.length === 0 && mp1 && mp1.length === 1 && (await fp('tops_mp_results_s4_final')).n === 2 && (await one(`select count(*)::int n from public.tops_mp_results where season = 4`)).n === 2, '4 friend results start again; Season 4\'s are archived', { mp0, mp1 });
    const up = await rpc('anon', 'tops_upsert5', { p: { id: L(1), token: 'tok01xxxxxxxxxxxxxxxx', name: 'Hayden', best_leg: 18, trophies: 2, trophy_ids: ['a'] } }), hk = await rpc('anon', 'tops_upsert5', { p: { id: L(1), token: 'wrongwrongwrongwrong', name: 'Hacker' } }); const bl = (await H.as('anon', 'rest', null, { sql: 'select name, darts from public.tops_bestleg_s5' })).data;
    ok(!up?.threw && /token mismatch/.test(hk.err || '') && bl.length === 1 && bl[0].darts === 18, '4 the Season 5 board: empty at first, the token rule, best leg', { up, hk, bl });
    ok((await H.as(U.u2, 'rest', null, { sql: `select * from public.tops_saves_s5` })).data.every(r => r.user_id === U.u2), '4 players read only their own save');

    // ---------- 5 the pause ----------
    await own.query(`select public.tops_season_set('S5_PAUSED', 'test')`); const pz = await rpc(U.u1, 'tops_save5_put', { p_data: S5('archive', { owner: U.u1, base: 3 }) }), kz = await rpc(U.u1, 'tops_s5_conflict_put', { p_data: { owner: U.u1 }, p_reason: 'p', p_server_sv: 3 }); ok(pz.err === 'paused' && kz.ok, '5 paused: no saves, progress can still be kept', { pz, kz });
    for (const to of ['S4_ACTIVE', 'S5_MAINTENANCE', 'S3_ACTIVE', 'MAINTENANCE']) ok(/not allowed/.test(await err(own.query(`select public.tops_season_set($1)`, [to])) || ''), '5 move refused: S5_PAUSED -> ' + to); await own.query(`select public.tops_season_set('S5_ACTIVE', 'back')`);

    // ---------- 6 the way back ----------
    await rpc(U.u2, 'tc_import', { p: { own: {}, season: 5 } }); await rpc(U.u2, 'tc_award', { p_source_key: 's5:180', p_kind: '180', p_reason: '180' });
    ok(/not confirmed/.test(await run('U_undo_s5.sql') || ''), '6 not without the word'); const s5n = (await fp('tops_saves_s5')).n;
    await own.query(`set tops.undo = 'bring back season 4'`); const ue = await run('U_undo_s5.sql'); await own.query(`reset tops.undo`); ok(!ue, '6 the undo ran', ue);
    ok((await one(`select state from public.tops_season`)).state === 'S4_ACTIVE' && await wall() === before.wall && (await one(`select count(*)::int n from public.tops_history where season = 4`)).n === 0, '6 Season 4 is open, the wall is as it was');
    for (const t of TC) ok((await fp(t)).h === cards0[t].h, '6 cards back exactly: ' + t);
    const b4 = await rpc(U.u1, 'tops_save4_put', { p_data: Object.assign({}, s4p, { base: 42, owner: U.u1, darts: 8 }) }), u4 = await rpc('anon', 'tops_upsert4', { p: { id: L(1), token: 'tok01xxxxxxxxxxxxxxxx', name: 'Hayden Kelly' } }), a4 = await rpc(U.u2, 'tc_award', { p_source_key: 'match:2:180', p_kind: '180', p_reason: '180' }), i4 = await rpc(U.u3, 'tc_import', { p: { own: { kev: 1 } } });
    ok(b4.ok && b4.sv === 43 && !u4?.threw && a4 === 1 && i4.own && i4.own.kev === 1, '6 Season 4 plays on: saves, the board, card picks, a first import', { b4, u4, a4, i4 }); const z5 = await rpc(U.u1, 'tops_save5_put', { p_data: S5('archive', { owner: U.u1, base: 3 }) }); ok(z5.threw || z5.ok === false, '6 a phone still on Season 5 can\'t save', z5);
    const aside = (await rows(`select table_name t from information_schema.tables where table_schema = 'public' and table_name like '%\\_undone\\_%' order by 1`)).map(r => r.t); const s5a = aside.find(t => /^tops_saves_s5_undone/.test(t)); ok(s5a && (await fp(s5a)).n === s5n && aside.some(t => /^tops_saves_s4_final_undone/.test(t)), '6 Season 5 is set aside, not deleted', aside);
    ok(!(await run('B_s5_namespace.sql')) && !(await run('A_close_s4.sql')) && !(await run('C_cards_reset.sql')), '6 Season 5 can be launched again: B, A, C'); await own.query(`select public.tops_season_set('S5_ACTIVE', 'again')`);
    const re = await init(U.u1, S5('archive')); ok(re.created && re.sv === 1 && re.data.s4sum.rank === 2 && (await fin(U.u1)).sv === '43', '6 ... with fresh saves and the newer Season 4 archive', { re: re.why, sv: (await fin(U.u1)).sv });

    // ---------- 7 security ----------
    const sec = await rows(`select p.proname, p.prosecdef, coalesce(array_to_string(p.proconfig, ','), '') cfg from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('tops_init5','tops_save5_put','tops_s5_conflict_put','tops_s4_mine','tops_s4_late_put','tops_upsert5','tops_season_set','tops_s5_open','tops_s5_seed_ok','tops_s4_standings','tc_import')`);
    ok(sec.length === 11 && sec.every(r => r.prosecdef && /search_path=("")?$/.test(r.cfg)), '7 security definer, empty search_path', sec.filter(r => !r.prosecdef || !/search_path=("")?$/.test(r.cfg)));
    const rls = await rows(`select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity and (relname like 'tops\\_%' or relname like 'tc\\_%')`); ok(!rls.length, '7 row level security on every table, archives and set-aside copies too', rls);
    for (const c of [x, y, m, d1, d2]) await c.end().catch(() => {});
  } catch (e) { return H.crash(e); }
  return H.done('B leaves Season 4 playing and refuses every Season 5 write; A archives a running save, refuses an arriving one, copies every row with hashes, keeps Seasons 1 to 3 byte-identical and ranks Season 4 with the real champion first; C copies then empties the cards and an old page can\'t bring them back; one save per account, no Season 4 save accepted in any dress, late progress kept apart, friend results from 0; the pause; the undo brings Season 4 back exactly and Season 5 can launch again; security');
})();
