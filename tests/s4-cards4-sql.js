// Season 4 cards on the server (sql/s4/C1_cards4_seed.sql + C2_cards4_on.sql), on a local Postgres copy of the live tc_* shapes
// (tc_cards / tc_card_sets columns, _tc_roll and _tc_check_sets as read from live, read-only, 30 Nov). Never touches the live database.
//  C1: adds 60 cards + 5 sets, all inert: rolls never give one, owning every card of a set unlocks nothing, the 144 are byte-identical; re-run = no-op
//  C2: they go live: within each rarity about half the rolls are Season 4; the 4 set rewards unlock on completion; Home Sweet Home has none
//      (its prize is the house item); re-run = no-op
//  the files are fresh (= tools/cards4-sql.py on today's tc/cards4.js); a C1 that meets a clashing row rolls back whole; a card held after C2
//  ran is switched off and its set's reward cleared by the regenerated C2 (reconcile, not just enable)
// usage: TOPS_PG=postgres://postgres@/postgres?host=/tmp&port=54329 node tests/s4-cards4-sql.js [dir]
const path = require('path'), fs = require('fs'), cp = require('child_process'), os = require('os'); const dir = path.resolve(process.argv[2] || path.resolve(__dirname, '..'));
const { Client } = require(require.resolve('pg', { paths: [dir, '/home/claude/pgtest'] }));
const f = []; const ok = (c, m, d) => { if (!c) f.push(m + ' ' + JSON.stringify(d === undefined ? '' : d).slice(0, 300)); };
const C1 = fs.readFileSync(path.join(dir, 'sql/s4/C1_cards4_seed.sql'), 'utf8'), C2 = fs.readFileSync(path.join(dir, 'sql/s4/C2_cards4_on.sql'), 'utf8');
const ROLL0 = `create or replace function public._tc_roll(p_leg numeric, p_odds jsonb) returns text language plpgsql set search_path to 'public' as $function$
declare r numeric := random(); v_rar text; acc numeric := 0; rest numeric; k text;
begin
  if r < p_leg then v_rar := 'legendary';
  else
    rest := 1 - (p_odds->>'legendary')::numeric;
    r := (r - p_leg) / (1 - p_leg) * rest;
    foreach k in array array['common','uncommon','rare','epic'] loop
      acc := acc + (p_odds->>k)::numeric;
      if r < acc then v_rar := k; exit; end if;
    end loop;
    v_rar := coalesce(v_rar, 'epic');
  end if;
  return (select id from tc_cards where rarity = v_rar and active and not exclusive order by random() limit 1);
end $function$;`;
const CHECK = `create or replace function public._tc_check_sets(p_uid uuid) returns void language plpgsql security definer set search_path to 'public' as $function$
declare s record;
begin
  for s in select cs.id, cs.completion_cosmetic from tc_card_sets cs where cs.completion_cosmetic is not null
    and not exists (select 1 from tc_unlocks u where u.user_id = p_uid and u.cosmetic_id = cs.completion_cosmetic)
    and not exists (select 1 from tc_cards d where d.set_id = cs.id and d.active and not d.exclusive
                    and not exists (select 1 from tc_owned i where i.owner_id = p_uid and i.card_id = d.id)) loop
    insert into tc_unlocks(user_id, cosmetic_id, source) values (p_uid, s.completion_cosmetic, 'set:' || s.id) on conflict do nothing;
  end loop;
end $function$;`;
(async () => {
  const admin = new Client({ connectionString: process.env.TOPS_PG || 'postgres://postgres@/postgres?host=/tmp&port=54329' }); await admin.connect();
  await admin.query('drop database if exists c4sql'); await admin.query('create database c4sql'); await admin.end();
  const db = new Client({ connectionString: (process.env.TOPS_PG || 'postgres://postgres@/postgres?host=/tmp&port=54329').replace('/postgres?', '/c4sql?') }); await db.connect();
  const q = async (s, p) => (await db.query(s, p)).rows;
  try {
    await q(`create table tc_card_sets (id text primary key, name text, completion_cosmetic text, sort integer default 0);
      create table tc_cards (id text primary key, set_id text references tc_card_sets(id), no integer unique, name text, rarity text check (rarity in ('common','uncommon','rare','epic','legendary')), art_key text, cosmetic_id text, exclusive boolean default false, active boolean default true);
      create table tc_owned (id bigserial primary key, owner_id uuid, card_id text references tc_cards(id));
      create table tc_unlocks (user_id uuid, cosmetic_id text, source text, primary key (user_id, cosmetic_id));` + ROLL0 + CHECK);
    // the live shape (read-only, 30 Nov): 14 sets, 144 cards; nineclub + exhibitions hold one exclusive card each and no reward
    const LIVE = [['regulars', 16], ['venues', 10], ['moments', 12], ['disasters', 10], ['kit', 8], ['legends', 10], ['nineclub', 1, 1], ['exhibitions', 1, 1], ['tnbc', 16], ['pubrules', 12], ['road', 12], ['doubles', 12], ['kiwi', 12], ['tour', 12]];
    const RAR = ['common', 'common', 'uncommon', 'common', 'rare', 'common', 'uncommon', 'epic', 'common', 'legendary', 'common', 'uncommon']; let no = 0;
    for (const [i, [id, n, ex]] of LIVE.entries()) { await q(`insert into tc_card_sets values ($1,$2,$3,$4)`, [id, id, ex ? null : 'cos_' + id, i]);
      for (let k = 0; k < n; k++) { no++; await q(`insert into tc_cards values ($1,$2,$3,$4,$5,$6,null,$7,$8)`, ['o' + no, id, no, 'Old ' + no, ex ? 'legendary' : RAR[no % 12], 'assets/cards/art/o' + no + '.webp', !!ex, !ex]); } }
    ok(no === 144, 'fixture: 144 cards like live', no);
    const fp = async () => (await q(`select md5(string_agg(t::text, '|' order by t.id)) h from tc_cards t where set_id not like 's4\\_%'`))[0].h + (await q(`select md5(string_agg(t::text, '|' order by t.id)) h from tc_card_sets t where id not like 's4\\_%'`))[0].h;
    const fp0 = await fp(); const uid = '11111111-1111-4111-8111-111111111111';
    const ODDS = JSON.stringify({ common: .6, uncommon: .25, rare: .1, epic: .04, legendary: .01 });
    const rolls = async n => (await q(`select c.rarity, c.set_id like 's4\\_%' s4, count(*)::int n from generate_series(1,$1) g, lateral (select public._tc_roll(0.01 + g * 0, $2::jsonb) id) r join tc_cards c on c.id = r.id group by 1,2`, [n, ODDS]));
    // C1
    await q(C1); await q(C1);
    const cnt = (await q(`select (select count(*) from tc_cards where set_id like 's4\\_%')::int c, (select count(*) from tc_card_sets where id like 's4\\_%')::int s, (select count(*) from tc_cards where set_id like 's4\\_%' and active)::int a, (select count(*) from tc_card_sets where id like 's4\\_%' and completion_cosmetic is not null)::int r, (select min(no) from tc_cards where set_id like 's4\\_%') lo, (select max(no) from tc_cards where set_id like 's4\\_%') hi`))[0];
    ok(cnt.c === 60 && cnt.s === 5 && cnt.a === 0 && cnt.r === 0 && cnt.lo === 145 && cnt.hi === 204, 'C1 (run twice): 60 cards Nos. 145-204 + 5 sets, all inert', cnt);
    ok((await fp()) === fp0, 'C1: the 144 cards and 14 sets byte-identical');
    const r1 = await rolls(3000); ok(!r1.some(x => x.s4), 'C1: 3000 rolls never give a Season 4 card', r1);
    await q(`insert into tc_owned (owner_id, card_id) select $1, id from tc_cards where set_id = 's4_boys_trip'`, [uid]); await q(`select public._tc_check_sets($1)`, [uid]);
    { const u1 = await q(`select * from tc_unlocks where user_id = $1`, [uid]); ok(!u1.length, 'C1: owning a whole Season 4 set unlocks nothing yet', u1); }
    // C2
    await q(C2); await q(C2);
    const on = (await q(`select (select count(*) from tc_cards where set_id like 's4\\_%' and active)::int a, (select json_object_agg(id, completion_cosmetic) from tc_card_sets where id like 's4\\_%') r`))[0];
    ok(on.a === 60 && on.r.s4_home_sweet_home === null && on.r.s4_boys_trip === 'title_boystripdegenerate' && on.r.s4_big_night_out === 'flight_tinnie' && on.r.s4_tui_downs === 'flight_tui' && on.r.s4_big_stage === 'walk_bigstage', 'C2 (run twice): 60 live, the 4 rewards set, Home Sweet Home none', on);
    ok((await fp()) === fp0, 'C2: the 144 cards and 14 sets still byte-identical');
    const r2 = await rolls(8000); const by = {}; r2.forEach(x => { by[x.rarity] = by[x.rarity] || { s4: 0, old: 0 }; by[x.rarity][x.s4 ? 's4' : 'old'] += x.n; });
    const tot = Object.values(by).reduce((a, x) => a + x.s4 + x.old, 0), s4 = Object.values(by).reduce((a, x) => a + x.s4, 0);
    ok(Math.abs(s4 / tot - .5) < .03 && ['common', 'uncommon', 'rare'].every(k => Math.abs(by[k].s4 / (by[k].s4 + by[k].old) - .5) < .07), 'C2: about half the rolls are Season 4, in each rarity', by);
    const share = k => (by[k].s4 + by[k].old) / tot; ok(Math.abs(share('common') - .6) < .03 && Math.abs(share('uncommon') - .25) < .03, 'C2: the rarity odds unchanged', { c: share('common'), u: share('uncommon') });
    await q(`select public._tc_check_sets($1)`, [uid]); const un = await q(`select cosmetic_id, source from tc_unlocks where user_id = $1`, [uid]);
    ok(un.length === 1 && un[0].cosmetic_id === 'title_boystripdegenerate' && un[0].source === 'set:s4_boys_trip', 'C2: completing Boys\' Trip unlocks its reward once', un);
    await q(`insert into tc_owned (owner_id, card_id) select $1, id from tc_cards where set_id = 's4_home_sweet_home'`, [uid]); await q(`select public._tc_check_sets($1)`, [uid]);
    ok((await q(`select count(*)::int n from tc_unlocks where user_id = $1`, [uid]))[0].n === 1, 'C2: Home Sweet Home unlocks nothing on the server (the house item is the client\'s)');
    ok(!/completion_cosmetic = '/.test(C1), 'C1 never gives a set a reward while its cards are inert (an all-inactive set with a reward would unlock for everyone)');
    ok(!/tops_saves|tops_players|tops_season|tc_owned|tc_unlocks|delete|drop|truncate/i.test(C1 + C2.replace(/-- .*\n/g, '')), 'C1/C2 touch only tc_cards, tc_card_sets and _tc_roll (no saves, no owned cards, no deletes)');
    // freshness: the committed files are the generator's output for today's catalogue (the launch gate runs this test)
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'c4sql-')); const g = cp.spawnSync('python3', [path.join(dir, 'tools/cards4-sql.py'), path.join(dir, 'tc/cards4.js'), tmp], { encoding: 'utf8', timeout: 60000 });
    ok(g.status === 0 && fs.readFileSync(path.join(tmp, 'C1_cards4_seed.sql'), 'utf8') === C1 && fs.readFileSync(path.join(tmp, 'C2_cards4_on.sql'), 'utf8') === C2, 'the SQL files are fresh: tools/cards4-sql.py on today\'s tc/cards4.js gives exactly them (re-run it after any HOLD)', g.stderr);
    // a card held after C2 ran: the regenerated C2 switches it off and clears its set's reward (C1's check still passes: holds don't change rows)
    const c4 = fs.readFileSync(path.join(dir, 'tc/cards4.js'), 'utf8'); const heldSrc = c4.replace(/("tn2_nosebeers", 146, [^\n]*?), false\]/, '$1, true]');
    ok(heldSrc !== c4, 'test setup: hold Department of Nose Beers'); fs.writeFileSync(path.join(tmp, 'held.js'), heldSrc);
    const g2 = cp.spawnSync('python3', [path.join(dir, 'tools/cards4-sql.py'), path.join(tmp, 'held.js'), tmp], { encoding: 'utf8', timeout: 60000 });
    await q(fs.readFileSync(path.join(tmp, 'C1_cards4_seed.sql'), 'utf8')); await q(fs.readFileSync(path.join(tmp, 'C2_cards4_on.sql'), 'utf8'));
    const hh = (await q(`select (select active from tc_cards where id = 'tn2_nosebeers') a, (select count(*)::int from tc_cards where set_id like 's4\\_%' and active) n, (select completion_cosmetic from tc_card_sets where id = 's4_boys_trip') r, (select completion_cosmetic from tc_card_sets where id = 's4_big_stage') r2`))[0];
    ok(g2.status === 0 && hh.a === false && hh.n === 59 && hh.r === null && hh.r2 === 'walk_bigstage', 'a later HOLD: the regenerated C2 turns the card off and clears its set\'s reward; the rest stay live', hh);
    await q(C2); ok((await q(`select count(*)::int n from tc_cards where set_id like 's4\\_%' and active`))[0].n === 60, 'and today\'s C2 brings it back');
    // a clashing row: C1 rolls back whole
    await q(`update tc_cards set name = 'Wrong name' where id = 'tn2_funnel'`); await q(`insert into tc_card_sets values ('s4_extra', 'x', null, 99)`);
    let err = null; try { await q(C1); } catch (e) { err = e.message; await q('rollback').catch(() => {}); }
    ok(err && /differ from the manifest/.test(err), 'C1 meets a row that differs from the manifest: it raises and the whole file rolls back', err);
    await q(`update tc_cards set name = 'Old 1' where id = 'o1'`); await q(`update tc_cards set no = 150 where id = 'o2'`).catch(e => ok(/unique/.test(e.message), 'live unique(no) also guards numbers', e.message));
  } catch (e) { f.push('crash ' + e.message); }
  await db.end();
  console.log(f.length ? 'FAIL\n- ' + f.join('\n- ') : 'PASS: C1 adds the 60 cards + 5 sets inert (no rolls, no unlocks, the 144 byte-identical, idempotent); C2 makes them live at half the rolls per rarity with the odds unchanged, the 4 rewards unlock on completion, Home Sweet Home none; nothing else touched; the files are fresh; a later HOLD is reconciled off; a clashing row rolls C1 back whole');
  process.exit(f.length ? 1 : 0);
})();
