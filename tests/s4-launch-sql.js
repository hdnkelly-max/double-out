// S4 launch database (sql/s4/B_s4_namespace.sql, sql/s4/A_close_s3.sql) against a real Postgres, through Supabase-like roles
// (anon / authenticated with a JWT sub), with two or more connections for the races. Never touches production: it creates its own
// throwaway database on a LOCAL server, builds the Season 3 objects exactly as live (sql/s4/test/), and drops the database after.
//   1 after B (S3_ACTIVE): Season 3 unchanged and still writable; every S4 write refused; no direct table writes; the switch and the
//     helpers can't be called by players; the Hall of Fame unchanged
//   2 migration A racing two saves: a save already running is in the archive; a save arriving during the cut-off is refused
//     ('season closed') and changes nothing; after A no Season 3 write path works (RPCs, direct writes, the leaderboard); the archive
//     hashes match; nobody can read the raw archive; Hall of Fame: Seasons 1-2 byte-identical, Season 3 rows field by field
//   3 S4_ACTIVE: tops_s3_mine found/none; two devices racing tops_init4 -> one save; seed rules (archive / none / guest / fresh); the
//     server's own Season 3 summary; compare-and-set saves with server-owned sv (a client sv ignored); two devices racing a save -> one
//     ok, one stale with the server save; another player's save unreadable and unwritable; conflicts kept; the leaderboard token rule
//   4 the pause: a save holding its lock commits before the pause; a save arriving while the switch holds its lock is refused after it;
//     paused = init/save/leaderboard refused, conflicts still kept; only the allowed moves; resume works
//   5 security: every S4 function is security definer with an empty search_path
// usage: TOPS_PG=postgres://postgres@%2Ftmp:54329/postgres node tests/s4-launch-sql.js [dir]   (needs the 'pg' package: npm i --no-save pg)
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
let pg; try { pg = require('pg'); } catch (e) { try { pg = require(path.join(process.env.PG_MODULE || '/home/claude/pgtest/node_modules', 'pg')); } catch (e2) { console.log((process.env.TOPS_ALLOW_SKIP ? 'SKIP' : 'FAIL') + ': the pg package is not installed (npm i --no-save pg)'); process.exit(process.env.TOPS_ALLOW_SKIP ? 0 : 1); } }
const ADMIN = process.env.TOPS_PG || 'postgres://postgres@%2Ftmp:54329/postgres';
const f = []; const out = {}; const ok = (c, m, d) => { if (!c) f.push(m + (d !== undefined ? ' ' + JSON.stringify(d) : '')); };
const sql = n => fs.readFileSync(path.join(dir, 'sql/s4', n), 'utf8');
const U = { u1: '11111111-1111-4111-8111-111111111111', u2: '22222222-2222-4222-8222-222222222222', u3: '33333333-3333-4333-8333-333333333333',
  u4: '44444444-4444-4444-8444-444444444444', u5: '55555555-5555-4555-8555-555555555555' };
const LB1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', LB9 = '99999999-9999-4999-8999-999999999999';
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let admin; try { admin = new pg.Client({ connectionString: ADMIN }); await admin.connect(); } catch (e) { console.log((process.env.TOPS_ALLOW_SKIP ? 'SKIP' : 'FAIL') + ': no local Postgres at ' + ADMIN + ' (' + e.message + ')'); process.exit(process.env.TOPS_ALLOW_SKIP ? 0 : 1); }
  if (/supabase\.co|pooler\.supabase/.test(ADMIN)) { console.log('FAIL: refusing to run against Supabase'); process.exit(1); }
  const db = 'tops_s4_launch_' + process.pid; await admin.query(`create database ${db}`);
  const url = ADMIN.replace(/\/[^/?]*(\?|$)/, `/${db}$1`); const conns = [];
  const conn = async () => { const c = new pg.Client({ connectionString: url }); await c.connect(); conns.push(c); return c; };
  // a player's connection: role authenticated (or anon) with the JWT sub, as PostgREST sets it
  const as = async (who) => { const c = await conn(); c._uid = U[who]; if (who === 'anon') await c.query(`set role anon`); else { await c.query(`set role authenticated`); await c.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub: U[who], role: 'authenticated' })]); } return c; };
  const one = async (c, q, a) => (await c.query(q, a)).rows[0];
  const OWNED = ['tops_init4', 'tops_save4_put', 'tops_s4_conflict_put'];   // the client stamps owner = the signed-in account; tests that test it set it themselves
  const fn = async (c, name, ...a) => { if (OWNED.includes(name) && typeof a[0] === 'string') { try { const o = JSON.parse(a[0]); if (o && typeof o === 'object' && !('owner' in o) && c._uid) { o.owner = c._uid; a[0] = JSON.stringify(o); } } catch (e) {} } const ph = a.map((_, i) => '$' + (i + 1)).join(','); const r = await c.query(`select public.${name}(${ph}) as r`, a); return r.rows[0].r; };
  const err = async p => { try { await p; return null; } catch (e) { return e.message; } };
  try {
    const own = await conn();
    await own.query(sql('test/00_supabase_scaffold.sql')); await own.query(sql('test/01_s3_as_live.sql'));
    // fixtures: five players, Season 1-2 history, Season 3 saves + leaderboard
    for (const [k, id] of Object.entries(U)) await own.query(`insert into auth.users (id, email) values ($1, $2)`, [id, k + '@test']);
    await own.query(`insert into public.tops_players_preseason1 (id, token, name, tier, matches, best_avg, best_leg) values (gen_random_uuid(), 't', 'Leemus', 3, 40, 61.2, 21), (gen_random_uuid(), 't', 'Joel', 2, 12, 55.0, 27)`);
    await own.query(`insert into public.tops_players_preseason3 (id, token, name, tier, matches, best_avg, best_leg, title) values (gen_random_uuid(), 't', 'Hayden', 6, 210, 88.1, 14, 'World Champion'), (gen_random_uuid(), 't', 'Ghost', 0, 0, 0, null, null)`);
    const save1 = { sv: 41, dev: 'd1', name: 'Hayden', look: { hair: 2 }, lb: { id: LB1, token: 'tok1tok1tok1tok1tok1' }, career: { t180: 37, best: { leg: 15 }, circuit: { level: 6,
      history: [{ id: 'dpnz_akl', fin: 'W' }, { id: 'worlds', fin: 'QF' }, { id: 'worlds', fin: 'F' }, { id: 'pl_night', fin: 'W' }],
      titles: [{ ev: 'dpnz_akl', finish: 'W', season: 3 }, { ev: 'akl_open', finish: 'W', season: 3 }, { ev: 'pl_night', finish: 'W', season: 3 }, { ev: 'worlds', finish: 'F', season: 3 }] } } };
    const save2 = { sv: 9, dev: 'd2', name: 'Joel', career: { wins: 7, losses: 5, t180: 3, best: { leg: 0 }, circuit: { level: 3, history: [{ id: 'club_night', fin: 'SF' }], titles: [] } } };
    const save4 = { sv: 5, dev: 'd4', name: 'Phil', career: { circuit: { level: 1, history: [{ id: 'pub_night', fin: 'W' }], titles: [{ ev: 'pub_night', finish: 'W', season: 3 }] } } };
    const save5 = { sv: 7, dev: 'd5', name: 'Lee', career: { circuit: { level: 2, history: [{ id: 'club_night', fin: 'F' }] } } };
    for (const [u, s] of [['u1', save1], ['u2', save2], ['u4', save4], ['u5', save5]]) await own.query(`insert into public.tops_saves_s3 (user_id, data) values ($1, $2)`, [U[u], s]);
    await own.query(`insert into public.tops_players_s3 (id, token, name, tier, matches, wins, avg, best_avg, best_leg, t180, hf, title) values ($1, 'tok1tok1tok1tok1tok1', 'Hayden', 6, 300, 200, 80.5, 92.3, 14, 40, 161, 'Palace'),
      ($2, 'tok9tok9tok9tok9tok9', 'Sam', 2, 25, 10, 50.1, 60.2, 30, 0, 0, '')`, [LB1, LB9]);
    const hof12 = async c => (await c.query(`select md5(string_agg(row(who, season, name, tier, title, best_avg, best_leg, matches)::text, '|' order by season, who)) h from public.tops_history where season < 3`)).rows[0].h;
    const hofBefore = await hof12(own);

    // ---------- 1 after migration B ----------
    await own.query(sql('B_s4_namespace.sql')); ok(!(await err(own.query(sql('B_s4_namespace.sql')))), '1 migration B re-runs cleanly');
    const p1 = await as('u1'), p2 = await as('u2'), p3 = await as('u3'), anon = await as('anon');
    ok((await one(own, `select state from public.tops_season`)).state === 'S3_ACTIVE', '1 the switch starts at S3_ACTIVE');
    const s3put = await fn(p2, 'tops_save3_put', JSON.stringify(Object.assign({}, save2, { sv: 10 })));
    ok(s3put.ok === true, '1 Season 3 saves still work after B', s3put);
    ok(!(await err(p2.query(`update public.tops_saves_s3 set data = data where user_id = $1`, [U.u2]))), '1 (today) a direct Season 3 update is allowed: the gap migration A closes');
    const i0 = await fn(p3, 'tops_init4', JSON.stringify({ schema4: 1, born4: { from: 'none' } }));
    ok(i0.ok === false && i0.err === 'not open', '1 no Season 4 save before S4_ACTIVE', i0);
    const sp0 = await fn(p1, 'tops_save4_put', JSON.stringify({ schema4: 1, base: 1 })); ok(sp0.ok === false && sp0.err === 'not open', '1 no Season 4 write before S4_ACTIVE', sp0);
    ok(/season/.test(await err(fn(anon, 'tops_upsert4', JSON.stringify({ id: LB1, token: 'tok1tok1tok1tok1tok1', name: 'x' }))) || ''), '1 no Season 4 leaderboard write before S4_ACTIVE');
    ok(/permission denied/.test(await err(p1.query(`insert into public.tops_saves_s4 (user_id, data, sv) values ($1, '{}', 1)`, [U.u1])) || ''), '1 no direct insert into tops_saves_s4');
    ok(/permission denied/.test(await err(anon.query(`select * from public.tops_saves_s4`)) || ''), '1 anon cannot read tops_saves_s4');
    ok(/permission denied/.test(await err(fn(p1, 'tops_season_set', 'S4_ACTIVE', 'x')) || ''), '1 a player cannot flip the switch');
    ok(/permission denied/.test(await err(fn(p1, 'tops_s4_seed_ok', '{}', U.u1)) || ''), '1 a player cannot call the internal helpers');
    ok(/permission denied/.test(await err(fn(anon, 'tops_init4', '{}')) || ''), '1 anon cannot call tops_init4');
    ok((await fn(p1, 'tops_s3_mine')).status === 'unavailable', '1 tops_s3_mine before the archive = unavailable');
    ok(await hof12(own) === hofBefore, '1 the Hall of Fame unchanged by B');

    // ---------- 2 migration A, racing two saves ----------
    const x = await as('u4'), y = await as('u5'), m = await conn();
    await x.query('begin'); const xs = await fn(x, 'tops_save3_put', JSON.stringify(Object.assign({}, save4, { sv: 6, extra: 'x-before-cut' })));   // running, not yet committed
    const aP = m.query(`set tops.commit = 'test-commit'; ` + sql('A_close_s3.sql')); await W(400);                                                // migration A waits on X's row lock
    const yP = err(fn(y, 'tops_save3_put', JSON.stringify(Object.assign({}, save5, { sv: 8, extra: 'y-during-cut' })))); await W(400);            // Y arrives while A holds the lock
    await x.query('commit'); const aErr = await err(aP); const yE = await yP;
    ok(!aErr, '2 migration A ran', aErr); ok(xs.ok === true, '2 the save already running was accepted', xs);
    const fx = await one(own, `select data from public.tops_saves_s3_final where user_id = $1`, [U.u4]); ok(fx && fx.data.extra === 'x-before-cut', '2 the save already running is in the archive', fx);
    const fy = await one(own, `select data from public.tops_saves_s3_final where user_id = $1`, [U.u5]), ly = await one(own, `select data from public.tops_saves_s3 where user_id = $1`, [U.u5]);
    ok(/season closed|permission denied/.test(yE || '') && !fy.data.extra && !ly.data.extra, '2 a save during the cut-off is refused and changes nothing (never accepted-and-missing)', { yE, fy: fy.data.extra, ly: ly.data.extra });
    ok((await one(own, `select state from public.tops_season`)).state === 'MAINTENANCE', '2 the switch is MAINTENANCE after A');
    const after3 = await fn(p2, 'tops_save3_put', JSON.stringify(Object.assign({}, save2, { sv: 99 })));
    ok(after3.ok === false && after3.err === 'season closed', '2 tops_save3_put after A = season closed', after3);
    ok(/permission denied|season closed/.test(await err(p2.query(`update public.tops_saves_s3 set data = data where user_id = $1`, [U.u2])) || ''), '2 a direct Season 3 update is refused after A');
    ok(/permission denied|season closed/.test(await err(p2.query(`insert into public.tops_saves_s3 (user_id, data) values ($1, '{}') on conflict do nothing`, [U.u3])) || ''), '2 a direct Season 3 insert is refused after A');
    ok(/season closed/.test(await err(fn(anon, 'tops_upsert3', JSON.stringify({ id: LB9, token: 'tok9tok9tok9tok9tok9', name: 'Sam' }))) || ''), '2 the Season 3 leaderboard is closed');
    ok(/season closed/.test(await err(own.query(`update public.tops_saves_s3 set data = data`)) || ''), '2 even the owner cannot change the live Season 3 table (the trigger)');
    ok(/permission denied/.test(await err(p1.query(`select * from public.tops_saves_s3_final`)) || ''), '2 players cannot read the raw archive');
    ok(/permission denied/.test(await err(anon.query(`select * from public.tops_archive_meta`)) || ''), '2 anon cannot read the archive meta');
    const mm = await one(own, `select count(*) filter (where a.md5 = md5(s.data::text)) good, count(*) n, max(a.commit) c from public.tops_archive_meta a join public.tops_saves_s3 s on s.user_id = a.key where a.kind = 'save'`);
    ok(+mm.n === 4 && +mm.good === 4 && mm.c === 'test-commit', '2 the archive hashes match the live table and record the commit', mm);
    ok(await hof12(own) === hofBefore, '2 Hall of Fame Seasons 1-2 byte-identical after A');
    const h3 = (await anon.query(`select * from public.tops_history where season = 3 order by name`)).rows; out.hof3 = h3;
    const H = n => h3.find(r => r.name === n) || {};
    ok(h3.length === 5, '2 Season 3: every saved player plus the leaderboard-only one (5 rows)', h3.map(r => r.name));
    ok(H('Hayden').titles === 2 && H('Hayden').worlds === 'F' && H('Hayden').mixed === true && H('Hayden').hf === 161 && H('Hayden').t180 === 40 && +H('Hayden').best_avg === 92.3 && H('Hayden').best_leg === 14 && H('Hayden').tier === 6,
      '2 Hayden: 2 Season 3 titles (the PL win excluded), Worlds final, test play marked, checkout/180s/avg/leg from the leaderboard', H('Hayden'));
    ok(H('Joel').titles === 0 && H('Joel').worlds === null && H('Joel').mixed === false && H('Joel').best_leg === null && H('Joel').hf === null && H('Joel').matches === 12, '2 Joel: no leaderboard row: matches from the save (wins + losses), missing values null (not 0)', H('Joel'));
    ok(H('Sam').titles === null && H('Sam').matches === 25, '2 Sam: on the leaderboard without a save still shows', H('Sam'));
    ok(H('Phil').titles === 1, '2 Phil: a pub night title counts', H('Phil'));
    ok(h3.every(r => /^[0-9a-f]{32}$/.test(r.pid || '')) && new Set(h3.map(r => r.pid)).size === h3.length, '2 every Season 3 row has its own stable player id', h3.map(r => r.pid));

    // ---------- 3 S4_ACTIVE ----------
    ok(/not allowed/.test(await err(own.query(`select public.tops_season_set('S3_ACTIVE')`)) || ''), '3 no reopening Season 3');
    await own.query(`select public.tops_season_set('S4_ACTIVE', 'launch')`);
    const mine1 = await fn(p1, 'tops_s3_mine'), mine3 = await fn(p3, 'tops_s3_mine');
    ok(mine1.status === 'found' && mine1.summary.titles === 2 && mine1.summary.mixed === true && mine1.summary.worldsFurthest === 'F' && mine1.summary.bestLeg === 15 && !('career' in mine1.summary), '3 tops_s3_mine: your own summary, never the raw save', mine1);
    ok(mine3.status === 'none', '3 tops_s3_mine for a new account = none', mine3);
    const fresh = (from, extra) => JSON.stringify(Object.assign({ schema4: 1, season: 1, composure: 0, born4: { from }, name: 'Hayden', look: { hair: 2 }, career: { circuit: { level: 0, week: 1, bank: 60, history: [] } } }, extra || {}));
    // seed rules
    ok((await fn(p1, 'tops_init4', fresh('none'))).why === 'none for an account with a Season 3 career', '3 an S3 player cannot start as "none"');
    ok((await fn(p1, 'tops_init4', fresh('guest'))).err === 'bad seed', '3 an S3 player cannot adopt a guest career');
    ok((await fn(p1, 'tops_init4', fresh('archive', { career: { circuit: { level: 2, week: 3, bank: 60, history: [{ id: 'pub_night', fin: 'W' }] } } }))).why === 'not a fresh career', '3 a rollover seed must be a fresh career');
    ok((await fn(p3, 'tops_init4', fresh('archive'))).err === 'bad seed', '3 a new account cannot claim an archive');
    ok((await fn(p1, 'tops_init4', JSON.stringify({ born4: { from: 'archive' } }))).why === 'schema', '3 a seed without schema4 is refused');
    // the race: two devices of u1 at once
    const d1 = await as('u1'), d2 = await as('u1'); await d1.query('begin'); await d2.query('begin');
    const r1 = await fn(d1, 'tops_init4', fresh('archive', { s3sum: { titles: 99 }, dev: 'phone' }));
    const r2P = fn(d2, 'tops_init4', fresh('archive', { dev: 'laptop' })); await W(300); await d1.query('commit'); const r2 = await r2P; await d2.query('commit');
    const n1 = await one(own, `select count(*) n, max(sv) sv from public.tops_saves_s4 where user_id = $1`, [U.u1]);
    ok(+n1.n === 1 && r1.ok && r2.ok && r1.created === true && r2.created === false && r2.data.dev === 'phone' && r1.sv === 1 && r2.sv === 1, '3 two devices racing tops_init4: one save, both get it', { r1: [r1.created, r1.data && r1.data.dev], r2: [r2.created, r2.data && r2.data.dev] });
    ok(r1.data.s3sum && r1.data.s3sum.titles === 2 && r1.data.sv === 1, '3 the Season 3 summary in the save is the server\'s (the client\'s 99 ignored); sv = 1 in the JSON', r1.data.s3sum);
    const again = await fn(p1, 'tops_init4', fresh('archive', { dev: 'tablet' })); ok(again.created === false && again.data.dev === 'phone', '3 a retry returns the existing save, never a reset');
    const g3 = await fn(p3, 'tops_init4', JSON.stringify({ schema4: 1, season: 1, composure: 0, look: {}, born4: { from: 'guest' }, s3sum: { titles: 5 }, career: { circuit: { level: 2, week: 5, bank: 90, history: [{ id: 'pub_night', fin: 'W' }] } } }));
    ok(g3.ok && g3.created && !g3.data.s3sum && g3.data.career.circuit.level === 2, '3 a genuinely new account can adopt its offline career (no Season 3 summary carried)', g3);
    // compare-and-set
    const base1 = r1.data; const s1 = await fn(p1, 'tops_save4_put', JSON.stringify(Object.assign({}, base1, { base: 1, sv: 999, bank: 100 })));
    const row1 = await one(own, `select sv, data from public.tops_saves_s4 where user_id = $1`, [U.u1]);
    ok(s1.ok && s1.sv === 2 && +row1.sv === 2 && row1.data.sv === 2 && !('base' in row1.data) && row1.data.bank === 100, '3 a save with the right base: the server sets sv 2 (the client\'s 999 ignored), JSON and column agree', { s1, sv: row1.sv, json: row1.data.sv });
    const e1 = await as('u1'), e2 = await as('u1'); await e1.query('begin'); await e2.query('begin');
    const c1 = await fn(e1, 'tops_save4_put', JSON.stringify(Object.assign({}, base1, { base: 2, bank: 111, dev: 'phone' })));
    const c2P = fn(e2, 'tops_save4_put', JSON.stringify(Object.assign({}, base1, { base: 2, bank: 222, dev: 'laptop' }))); await W(300); await e1.query('commit'); const c2 = await c2P; await e2.query('commit');
    ok(c1.ok && c1.sv === 3 && c2.ok === false && c2.err === 'stale' && c2.sv === 3 && c2.data.bank === 111, '3 two devices saving on the same base: one wins, the other gets stale + the server save', { c1, c2: { err: c2.err, sv: c2.sv } });
    ok((await fn(p1, 'tops_save4_put', JSON.stringify(Object.assign({}, base1, { bank: 1 })))).err === 'no base', '3 a save without a base is refused');
    ok((await fn(p1, 'tops_save4_put', JSON.stringify({ base: 3 }))).err === 'bad save', '3 a malformed save is refused');
    // ChatGPT impl r1 P1-5: a truncated payload with the right base can't replace the career; the server's own fields can't be edited
    const svT = +(await one(own, `select sv from public.tops_saves_s4 where user_id = $1`, [U.u1])).sv;
    for (const [nm, bad] of [['no composure', { schema4: 1, season: 1, look: {}, base: svT }], ['circuit without history', Object.assign({}, base1, { base: svT, career: { circuit: { level: 0, week: 1, bank: 60 } } })],
      ['level out of range', Object.assign({}, base1, { base: svT, career: { circuit: { level: 9, week: 1, bank: 60, history: [] } } })], ['career a string', Object.assign({}, base1, { base: svT, career: 'x' })]]) {
      const rr = await fn(p1, 'tops_save4_put', JSON.stringify(bad)); ok(rr.err === 'bad save', '3 refused: ' + nm, rr); }
    ok(+(await one(own, `select sv from public.tops_saves_s4 where user_id = $1`, [U.u1])).sv === svT, '3 refused payloads leave the save and its version alone');
    // r2 P1-2: a payload for another account is refused, whoever's session sends it
    const wa = await fn(p1, 'tops_save4_put', JSON.stringify(Object.assign({}, base1, { base: svT, owner: U.u2 }))); const wi = await fn(p2, 'tops_init4', fresh('none', { owner: U.u1 }));
    const wc = await fn(p1, 'tops_s4_conflict_put', JSON.stringify(Object.assign({}, base1, { owner: U.u2 })), 'x', 1);
    ok(wa.err === 'wrong account' && wi.err === 'wrong account' && wc.err === 'wrong account' && +(await one(own, `select sv from public.tops_saves_s4 where user_id = $1`, [U.u1])).sv === svT, '3 another account\'s payload is refused (save, init, conflict)', { wa, wi, wc });
    const forge = await fn(p1, 'tops_save4_put', JSON.stringify(Object.assign({}, base1, { base: svT, s3sum: { titles: 99 }, born4: { from: 'none', at: 'x' } })));
    const fr = await one(own, `select data from public.tops_saves_s4 where user_id = $1`, [U.u1]);
    ok(forge.ok && fr.data.s3sum.titles === 2 && fr.data.born4.from === 'archive' && !('owner' in fr.data), '3 an ordinary save can\'t change the Season 3 summary or the birth stamp', { s3sum: fr.data.s3sum, born4: fr.data.born4 });
    // r2 P1-4: a career with history can't be emptied by an ordinary save; a deliberate new career (reset4 = base) can; a run parks it safely
    const p5 = await as('u2'); const g2 = await fn(p5, 'tops_init4', fresh('archive'));
    const full = Object.assign({}, g2.data, { career: { tier: 1, wins: 3, losses: 1, circuit: { level: 1, week: 5, bank: 90, history: [{ id: 'pub_night', fin: 'W' }] } } });
    const f1 = await fn(p5, 'tops_save4_put', JSON.stringify(Object.assign({}, full, { base: 1 }))); const svF = f1.sv;
    const wipes = [['career emptied', { career: {} }], ['career null', { career: null }], ['circuit without history', { career: { circuit: { level: 1, week: 5, bank: 90 } } }], ['season 4 stamp', { season: 4 }]];
    for (const [nm, ch] of wipes) { const rr = await fn(p5, 'tops_save4_put', JSON.stringify(Object.assign({}, full, ch, { base: svF }))); ok(rr.err === 'bad save', '3 refused: ' + nm, rr); }
    ok(+(await one(own, `select sv from public.tops_saves_s4 where user_id = $1`, [U.u2])).sv === svF, '3 a refused wipe leaves the career and its version alone');
    const run = await fn(p5, 'tops_save4_put', JSON.stringify(Object.assign({}, full, { base: svF, slot: 'run', career: { run: true, tier: 0 }, slots: { career: { career: full.career } } })));
    const back = await fn(p5, 'tops_save4_put', JSON.stringify(Object.assign({}, full, { base: run.sv, slot: 'career' })));
    const rst = await fn(p5, 'tops_save4_put', JSON.stringify(Object.assign({}, full, { base: back.sv, career: { tier: 0, wins: 0, losses: 0 }, reset4: back.sv })));
    const rrow = await one(own, `select data from public.tops_saves_s4 where user_id = $1`, [U.u2]);
    ok(run.ok && back.ok && rst.ok && !('reset4' in rrow.data) && !rrow.data.career.circuit, '3 a run parks the career (allowed); a deliberate new career (reset4 = base) replaces it', { run: run.ok, back: back.ok, rst });
    // r3 P1: a started career with NO history yet (an entry fee paid, money spent) is protected too; a run's parked career must be whole
    const early = Object.assign({}, g2.data, { career: { tier: 0, wins: 0, losses: 0, circuit: { level: 0, week: 2, bank: 40, history: [], live: { id: 'pub_night', round: 0 } } } });
    const eS = await fn(p5, 'tops_save4_put', JSON.stringify(Object.assign({}, early, { base: rst.sv }))); const bef3 = await one(own, `select sv, data from public.tops_saves_s4 where user_id = $1`, [U.u2]);
    for (const [nm, ch] of [['career null', { career: null }], ['circuit missing', { career: { tier: 0 } }], ['circuit without bank', { career: { circuit: { level: 0, week: 2, history: [] } } }],
      ['a run whose parked career is broken', { slot: 'run', career: { run: true }, slots: { career: { career: { circuit: { level: 0 } } } } }]]) {
      const rr = await fn(p5, 'tops_save4_put', JSON.stringify(Object.assign({}, early, ch, { base: eS.sv }))); ok(rr.err === 'bad save', '3 refused on a career with no history yet: ' + nm, rr); }
    const aft3 = await one(own, `select sv, data from public.tops_saves_s4 where user_id = $1`, [U.u2]);
    ok(eS.ok && +aft3.sv === +bef3.sv && JSON.stringify(aft3.data) === JSON.stringify(bef3.data), '3 the started career (no history) and its version are unchanged by the refused saves', { eS, sv: [bef3.sv, aft3.sv] });
    ok((await p2.query(`select * from public.tops_saves_s4 where user_id = $1`, [U.u1])).rows.length === 0, '3 another player\'s Season 4 save is unreadable');
    ok(/permission denied/.test(await err(p2.query(`update public.tops_saves_s4 set sv = sv where user_id = $1`, [U.u1])) || ''), '3 no direct update of tops_saves_s4');
    const cf = await fn(e2, 'tops_s4_conflict_put', JSON.stringify(Object.assign({}, base1, { bank: 222 })), 'stale', 3);
    ok(cf.ok && (await p1.query(`select * from public.tops_s4_conflict`)).rows.length === 1 && (await p2.query(`select * from public.tops_s4_conflict`)).rows.length === 0, '3 the rejected save is kept, readable only by its owner', cf);
    ok(/token mismatch/.test(await err(fn(anon, 'tops_upsert4', JSON.stringify({ id: LB1, token: 'tok1tok1tok1tok1tok1', name: 'Hayden', best_leg: 18 })).then(() => fn(anon, 'tops_upsert4', JSON.stringify({ id: LB1, token: 'wrongwrongwrongwrong', name: 'Hacker' })))) || ''), '3 the Season 4 leaderboard keeps the token rule');

    // ---------- 4 the pause ----------
    const q1 = await as('u1'); await q1.query('begin'); const qs = await fn(q1, 'tops_save4_put', JSON.stringify(Object.assign({}, base1, { base: 4, bank: 333 })));   // holds its share lock
    const pauseP = err(m.query(`select public.tops_season_set('S4_PAUSED', 'test pause')`)); await W(300); await q1.query('commit'); const pe = await pauseP;
    const rowP = await one(own, `select sv, data from public.tops_saves_s4 where user_id = $1`, [U.u1]);
    ok(!pe && qs.ok && +rowP.sv === 5 && rowP.data.bank === 333, '4 a save holding its lock commits before the pause', { pe, qs, sv: rowP.sv });
    await own.query(`select public.tops_season_set('S4_ACTIVE', 'resume')`);
    const sw = await conn(); await sw.query('begin'); await sw.query(`select public.tops_season_set('S4_PAUSED', 'pause 2')`);                     // the switch holds its lock
    const late = fn(p1, 'tops_save4_put', JSON.stringify(Object.assign({}, base1, { base: 5, bank: 444 }))); await W(300); await sw.query('commit'); const lr = await late;
    const rowL = await one(own, `select sv from public.tops_saves_s4 where user_id = $1`, [U.u1]);
    ok(lr.ok === false && lr.err === 'paused' && +rowL.sv === 5, '4 a save arriving during the switch is refused after it (never committed unnoticed)', lr);
    ok((await fn(p3, 'tops_init4', fresh('none'))).err === 'paused', '4 paused: no new saves');
    ok(/season/.test(await err(fn(anon, 'tops_upsert4', JSON.stringify({ id: LB1, token: 'tok1tok1tok1tok1tok1', name: 'Hayden' }))) || ''), '4 paused: no leaderboard writes');
    ok((await fn(p1, 'tops_s4_conflict_put', JSON.stringify({ bank: 444 }), 'paused', 5)).ok === true, '4 paused: unsent progress can still be kept');
    for (const [to, why] of [['S3_ACTIVE', 'reopen'], ['MAINTENANCE', 'back'], ['S4_PAUSED', 'twice']]) ok(/not allowed/.test(await err(own.query(`select public.tops_season_set($1)`, [to])) || ''), '4 move refused: S4_PAUSED -> ' + to);
    await own.query(`select public.tops_season_set('S4_ACTIVE', 'relaunch')`);
    const rs = await fn(p1, 'tops_save4_put', JSON.stringify(Object.assign({}, base1, { base: 5, bank: 555 }))); ok(rs.ok && rs.sv === 6, '4 relaunch: the same save carries on', rs);
    const log = (await own.query(`select from_state || '>' || to_state t from public.tops_season_log order by at`)).rows.map(r => r.t); out.log = log;

    // ---------- 5 security ----------
    const sec = (await own.query(`select p.proname, p.prosecdef, coalesce(array_to_string(p.proconfig, ','), '') cfg from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname in ('tops_init4','tops_save4_put','tops_s4_conflict_put','tops_s3_mine','tops_upsert4','tops_season_set','tops_s4_open','tops_s4_seed_ok','tops_s3_mixed')`)).rows;
    const bad = sec.filter(r => !r.prosecdef || !/search_path=("")?$/.test(r.cfg)); ok(sec.length === 9 && !bad.length, '5 every S4 function: security definer, empty search_path', bad);
  } catch (e) { f.push('crashed: ' + (e.stack || e.message)); }
  for (const c of conns) { try { await c.end(); } catch (e) {} }
  try { await admin.query(`drop database ${db} with (force)`); } catch (e) {} await admin.end();
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: after B Season 3 unchanged and every S4 write refused; migration A racing two saves (running = archived, arriving = refused, never accepted-and-missing), every Season 3 write path closed, hashes match, the raw archive private, Hall of Fame Seasons 1-2 byte-identical and Season 3 field by field; S4: two devices racing init = one save, seed rules, the server\'s own S3 summary, compare-and-set with server-owned sv, two devices racing a save = one ok one stale, other players\' saves sealed, conflicts kept, the leaderboard token rule; the pause serialised against saves both ways, only allowed moves, relaunch carries on; all S4 functions security definer with an empty search_path');
  console.log(JSON.stringify({ log: out.log, hof3: (out.hof3 || []).map(r => [r.name, r.titles, r.worlds, r.mixed]) }));
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
