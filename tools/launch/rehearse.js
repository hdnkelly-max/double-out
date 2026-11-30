// Launch-day REHEARSAL on a local copy (never Supabase): runs wip/s4/launch-runbook.md end to end, in order, with the runbook's own SQL
// blocks (parsed from the file, so the rehearsal can't drift from it) and the migration files, and times every step.
//   T-1: B, C1, P, C          T0: P, E, A, V1 (+ the rolled-back S3 write), V2, C2, C, players init + save, W
//   undo: X (pause) + Y, a save refused while paused, C2R (cards off) + C, Z (relaunch), C2 again + C, the save goes through, R checks
// The fixture mirrors live's shape and size (read-only checks, 30 Nov): 3 S3 saves, 2 S3 players, 144 cards in 14 sets, tops_log.
// usage: TOPS_PG=postgres://postgres@%2Ftmp:54329/postgres node tools/launch/rehearse.js [dir]   -> prints a timing table; exit 1 on any miss
const path = require('path'), fs = require('fs'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '../..'));
const pg = require(require.resolve('pg', { paths: [dir, '/home/claude/pgtest'] }));
const ADMIN = process.env.TOPS_PG || 'postgres://postgres@%2Ftmp:54329/postgres'; if (/supabase\.co/.test(ADMIN)) { console.error('refusing to run against Supabase'); process.exit(2); }
const RB = fs.readFileSync(path.join(dir, 'wip/s4/launch-runbook.md'), 'utf8'), sqlf = n => fs.readFileSync(path.join(dir, 'sql/s4', n), 'utf8');
const block = (label, nth = 0) => { const i = RB.indexOf('**' + label); if (i < 0) throw new Error('no block ' + label); const blocks = RB.slice(i).split('```sql').slice(1).map(x => x.split('```')[0]); return blocks[nth]; };
const HAY = '11111111-1111-4111-8111-111111111111', MATE = '22222222-2222-4222-8222-222222222222', MATE2 = '33333333-3333-4333-8333-333333333333';
const rows = [], miss = []; const t0 = Date.now();
(async () => {
  const admin = new pg.Client({ connectionString: ADMIN }); await admin.connect(); const name = 'tops_rehearse_' + process.pid; await admin.query(`create database ${name}`);
  const url = ADMIN.replace(/\/[^/?]*(\?|$)/, `/${name}$1`); const db = new pg.Client({ connectionString: url }); await db.connect();
  const run = async (when, step, sql, check) => { const s = Date.now(); let res, err = null; try { res = await db.query(sql); } catch (e) { err = e.message; try { await db.query('rollback'); } catch (e2) {} }
    const ms = Date.now() - s, R = res ? [].concat(res).filter(r => r.rows).map(r => r.rows) : []; let ok = true, why = '';
    if (check) { try { const c = await check(R, err); if (c !== true) { ok = false; why = String(c); } } catch (e) { ok = false; why = e.message; } } else if (err) { ok = false; why = err; }
    rows.push({ when, step, ms, ok, why }); if (!ok) miss.push(step + ': ' + why); return R; };
  const as = async (uid, sql, p) => { const c = new pg.Client({ connectionString: url }); await c.connect(); try { await c.query('set role authenticated'); await c.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]); return (await c.query(sql, p)).rows; } finally { await c.end(); } };
  const one = R => R[0] && R[0][0];
  try {
    // ---- the copy: live's shape ----
    await db.query(sqlf('test/00_supabase_scaffold.sql')); await db.query(sqlf('test/01_s3_as_live.sql'));
    for (const [id, e] of [[HAY, 'h@t'], [MATE, 'm@t'], [MATE2, 'n@t']]) await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, e]);
    await db.query(`insert into public.tops_players_preseason1 (id, token, name, tier, matches, best_avg, best_leg) values (gen_random_uuid(), 't', 'Leemus', 3, 40, 61.2, 21)`);
    await db.query(`insert into public.tops_players_preseason3 (id, token, name, tier, matches, best_avg, best_leg, title) values (gen_random_uuid(), 't', 'Hayden', 6, 210, 88.1, 14, 'World Champion')`);
    for (const [uid, lvl, nm] of [[HAY, 4, 'Hayden'], [MATE, 2, 'Joel'], [MATE2, 1, 'You']]) await db.query(`insert into public.tops_saves_s3 (user_id, data) values ($1, $2)`, [uid, { sv: 40 + lvl, season: 1, name: nm, career: { bank: 300 * lvl, circuit: { level: lvl, history: [{ id: 'dpnz_akl', fin: 'W' }] } } }]);
    for (const [id, nm, tier] of [[HAY, 'Hayden', 4], [MATE, 'Joel', 2]]) await db.query(`insert into public.tops_players_s3 (id, token, name, tier, matches, wins, avg, best_avg, best_leg, t180, hf, title) values ($1,'t',$2,$3,30,12,55,66,19,4,120,'')`, [id, nm, tier]);
    await db.query(`create table if not exists public.tops_log (id bigserial primary key, upload_id text, user_id uuid, at timestamptz default now(), session_id text, page_id text, schema_ver int, ver text, reason text, dropped int, suppressed jsonb, seq_first int, seq_last int, trimmed_events int, bytes int, diag jsonb, events jsonb);
      create table public.tc_card_sets (id text primary key, name text, completion_cosmetic text, sort integer default 0);
      create table public.tc_cards (id text primary key, set_id text references public.tc_card_sets(id), no integer unique, name text, rarity text check (rarity in ('common','uncommon','rare','epic','legendary')), art_key text, cosmetic_id text, exclusive boolean default false, active boolean default true);`);
    const LIVE = [['regulars', 16], ['venues', 10], ['moments', 12], ['disasters', 10], ['kit', 8], ['legends', 10], ['nineclub', 1, 1], ['exhibitions', 1, 1], ['tnbc', 16], ['pubrules', 12], ['road', 12], ['doubles', 12], ['kiwi', 12], ['tour', 12]];
    const RAR = ['common', 'common', 'uncommon', 'common', 'rare', 'common', 'uncommon', 'epic', 'common', 'legendary', 'common', 'uncommon']; let no = 0;
    for (const [i, [id, n, ex]] of LIVE.entries()) { await db.query(`insert into public.tc_card_sets values ($1,$1,$2,$3)`, [id, ex ? null : 'cos_' + id, i]); for (let k = 0; k < n; k++) { no++; await db.query(`insert into public.tc_cards values ($1,$2,$3,$1,$4,$5,null,$6,$7)`, ['o' + no, id, no, ex ? 'legendary' : RAR[no % 12], 'assets/cards/art/o' + no + '.webp', !!ex, !ex]); } }
    await db.query(fs.readFileSync(path.join(dir, 'wip/s4/rehearse_tc_roll_live.sql'), 'utf8'));
    const roll0 = (await db.query(`select md5(pg_get_functiondef('public._tc_roll(numeric,jsonb)'::regprocedure)) m`)).rows[0].m;
    // ---- T-1 ----
    await run('T-1', 'Migration B', sqlf('B_s4_namespace.sql'));
    await run('T-1', 'Cards C1 (inert seed)', sqlf('C1_cards4_seed.sql'));
    let P = await run('T-1', 'Block P', block('P: pre-check'), R => one(R).state === 'S3_ACTIVE' || 'state ' + one(R).state);
    const cchk = (after) => R => { const r = one(R); const want = after === 'C1' ? [60, 0, 0, 144] : after === 'C2' ? [60, 60, 4, 144] : [60, 0, 0, 144]; const got = [+r.s4_cards, +r.s4_active, +r.s4_rewards, +r.old_cards];
      return JSON.stringify(got) === JSON.stringify(want) && (after !== 'C2' ? r.roll_md5 === roll0 : r.roll_md5 !== roll0) || 'got ' + JSON.stringify(got) + ' roll ' + r.roll_md5.slice(0, 8); };
    await run('T-1', 'Block C (after C1)', block('C: the cards check'), cchk('C1'));
    // ---- launch day ----
    P = await run('T0-15', 'Block P', block('P: pre-check'), R => one(R).state === 'S3_ACTIVE' || 'state');
    const s3hash = P[1][0].md5, p3hash = P[2][0].md5;
    await run('T0-10', 'Block E (export)', block('E: the Season 3 export'), R => (one(R).jsonb_build_object.saves || []).length === 3 || 'export rows');
    await run('T0', 'Migration A (close S3)', sqlf('A_close_s3.sql'));
    const V = await run('T0+1', 'Block V1', block('V1: after migration A'), R => { const z = [1, 2, 3, 4].map(i => +R[i][0].count); if (R[0][0].state !== 'MAINTENANCE') return 'state ' + R[0][0].state; if (z.some(x => x !== 0)) return 'archive diffs ' + z; if (R[5][0].md5 !== s3hash) return 'S3 cut-off hash differs from P'; return R[7].length >= 2 || 'hall of fame rows ' + R[7].length; });
    const hof = V[7] || [];
    const w = block('V1: after migration A', 1).replace(/<hayden user id>/g, HAY);
    await run('T0+2', 'V1 S3 write attempt (rolled back)', w.replace(/^begin;/m, 'begin;').replace(/update public\.tops_saves_s3[^\n]*\n/, ''), (R, err) => (err ? /season closed|permission/i.test(err) : /season closed/.test(JSON.stringify(R))) || 'S3 write not refused: ' + (err || JSON.stringify(R)));
    await run('T0+2', 'V1 S3 direct update (rolled back)', `begin; set local role authenticated; select set_config('request.jwt.claims', '{"sub":"${HAY}","role":"authenticated"}', true); update public.tops_saves_s3 set data = data where user_id = '${HAY}' returning 1 as changed; rollback;`, (R, err) => (!!err && /permission|closed/i.test(err)) || (!R.some(r => r.length && r[0].changed) && 'refused quietly (no row changed)' === 'x') || 'update not refused: ' + (err || JSON.stringify(R)));
    await run('~T+12', 'Block V2 (S4_ACTIVE)', block('V2 (marked: a write)'), R => R[1][0].state === 'S4_ACTIVE' || 'state ' + R[1][0].state);
    await run('~T+13', 'Cards C2 (switch on)', sqlf('C2_cards4_on.sql'));
    await run('~T+13', 'Block C (after C2)', block('C: the cards check'), cchk('C2'));
    // players: Hayden (the canary), then the mates
    const ini = {}; for (const u of [HAY, MATE, MATE2]) { const s = Date.now(); const r = await as(u, `select public.tops_init4($1::jsonb) r`, [JSON.stringify({ schema4: 1, season: 1, composure: 0, born4: { from: 'archive' }, name: 'P', owner: u, look: { hair: 2 }, career: { circuit: { level: 0, week: 1, bank: 60, history: [] } } })]); ini[u] = r[0].r; rows.push({ when: '~T+15', step: 'init ' + (u === HAY ? 'Hayden (canary)' : 'mate'), ms: Date.now() - s, ok: !!(r[0].r && r[0].r.ok !== false), why: JSON.stringify(r[0].r).slice(0, 120) }); if (r[0].r && r[0].r.ok === false) miss.push('init ' + JSON.stringify(r[0].r)); }
    const svOf = async u => +(await db.query(`select sv from public.tops_saves_s4 where user_id = $1`, [u])).rows[0].sv; const put = async (u, change) => { const r = (await db.query(`select data, sv from public.tops_saves_s4 where user_id = $1`, [u])).rows[0]; return (await as(u, `select public.tops_save4_put($1::jsonb) r`, [JSON.stringify(Object.assign({}, r.data, change, { base: +r.sv, owner: u }))]))[0].r; };
    { const s = Date.now(); const r = await put(HAY, { canary: 1 }); rows.push({ when: '~T+15', step: 'Hayden saves (match + purchase)', ms: Date.now() - s, ok: !!(r && r.ok), why: JSON.stringify(r).slice(0, 120) }); if (!(r && r.ok)) miss.push('canary save ' + JSON.stringify(r)); }
    const sv1 = await svOf(HAY);
    await run('~T+16', 'Block W', block('W: watch'), R => (R[0].length === 3 && R[1].length === 0) || 'S4 rows ' + R[0].length + ', conflicts ' + R[1].length);
    // ---- the undo path ----
    await run('rollback', 'Block X (pause)', block('X (marked: a write)').replace('<reason>', 'rehearsal'));
    await run('rollback', 'Block Y', block('Y: after a pause'), R => R[0][0].state === 'S4_PAUSED' || 'state ' + R[0][0].state);
    { const s = Date.now(); let r, e = null; try { r = await put(MATE, { paused_try: 1 }); } catch (x) { e = x.message; } const ok = !!e || (r && r.ok === false); rows.push({ when: 'rollback', step: 'a save while paused is refused', ms: Date.now() - s, ok, why: e || JSON.stringify(r).slice(0, 120) }); if (!ok) miss.push('paused save went through'); }
    await run('rollback', 'Block C2R (cards off)', block('C2R: cards off'));
    await run('rollback', 'Block C (after C2R)', block('C: the cards check'), cchk('C2R'));
    await run('relaunch', 'Block Z (relaunch)', block('Z (marked: a write)').replace('<fix>', 'rehearsal'), R => R[1][0].state === 'S4_ACTIVE' || 'state');
    await run('relaunch', 'Cards C2 again', sqlf('C2_cards4_on.sql'));
    await run('relaunch', 'Block C (after C2 again)', block('C: the cards check'), cchk('C2'));
    { const s = Date.now(); const r = await put(HAY, { after: 1 }); const sv2 = await svOf(HAY); const ok = !!(r && r.ok) && sv2 > sv1; rows.push({ when: 'relaunch', step: 'Hayden saves again (sv only goes up)', ms: Date.now() - s, ok, why: sv1 + ' -> ' + sv2 }); if (!ok) miss.push('relaunch save ' + JSON.stringify(r)); }
    // ---- R: the 24-hour checks ----
    await run('T+24h', 'Block R: Season 3 still = the cut-off', `select (select md5(string_agg(user_id::text || data::text, '|' order by user_id)) from public.tops_saves_s3_final) f, (select md5(string_agg(t::text, '|' order by t::text)) from public.tops_players_s3_final t) p,
      (select count(*) from public.tops_saves_s3 l full join public.tops_saves_s3_final f using (user_id) where l.user_id is null or f.user_id is null or l.data is distinct from f.data) d`, R => (one(R).f === V[5][0].md5 && one(R).p === V[6][0].md5 && +one(R).d === 0) || 'S3 moved');
    await run('T+24h', 'Block R: Season 4 rows = the players', `select count(*) n from public.tops_saves_s4`, R => +one(R).n === 3 || 'rows ' + one(R).n);
    console.log('Hall of Fame rows (for the sign-off): ' + hof.map(h => [h.who, h.tier, h.title].join('/')).join(' | '));
  } catch (e) { miss.push('crash ' + e.message); }
  await db.end(); await admin.query(`drop database ${name}`); await admin.end();
  const W = Math.max(...rows.map(r => r.step.length)); console.log(['when'.padEnd(9), 'step'.padEnd(W), 'ms'.padStart(6), ' ok'].join(' '));
  rows.forEach(r => console.log([r.when.padEnd(9), r.step.padEnd(W), String(r.ms).padStart(6), r.ok ? ' ok' : ' MISS ' + r.why].join(' ')));
  console.log('total database time ' + rows.reduce((a, r) => a + r.ms, 0) + ' ms, wall ' + (Date.now() - t0) + ' ms');
  console.log(miss.length ? 'FAIL\n- ' + miss.join('\n- ') : 'PASS: the runbook end to end on a local copy (B, C1, P, C, E, A, V1, V2, C2, inits + saves, W, X, Y, C2R, Z, C2 again, R)');
  process.exit(miss.length ? 1 : 0);
})();
