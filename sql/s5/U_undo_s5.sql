-- SEASON 5: THE WAY BACK (runbook: docs/look/SEASON5.md, "Undo"). Brings Season 4 back exactly as it was when it closed. Only on Hayden's word, through TOPS 0.
-- Card collections, if migration C emptied them, in four stages, all in the one transaction: 1 copy the 12 Season 5 tables, 2 check all 12 copies, 3 empty them, children first, 4 put the archives back and compare each table with its archive.
-- Before any of it, the 12 archives are checked against the counts and checksums C wrote down. One missing or changed and the undo stops with nothing touched.
-- A player who deleted their account since the close stays gone: their save and cards are left out.
-- For a client bug use the pause and a fix instead: this ends Season 5. NOTHING IS DELETED: anything played in Season 5 is set aside under *_undone_<time>.
-- Works from any Season 5 state, before or after the opening, with or without migration C. ONE transaction. It asks for the word on purpose: set tops.undo = 'bring back season 4';
-- After it: put the last Season 4 release back on the site (git tag in the runbook). Phones then open their Season 4 career, from the server or their own slot.
-- To launch Season 5 again later: NOT with these files. The undo leaves a mark (tops_s5_undone) and B, A, C0, C and the opening refuse from then on: phones still hold careers of this launch, so a second one needs its own names and its own review.

begin;
set local lock_timeout = '5s'; set local statement_timeout = '120s';   -- never waits long on a table somebody is using: it stops, changes nothing, and can be run again
set local timezone = 'UTC'; set local datestyle = 'ISO, MDY';   -- checksums are made of text: the same in every session

do $$ declare
  st text; ts text := to_char(clock_timestamp(), 'YYYYMMDDHH24MISS'); t text; seq text; n int; m int; h text; h2 text; mark jsonb; gone boolean; w text;
  cards text[] := array['tc_reward_events','tc_picks','tc_pick_options','tc_owned','tc_ach_awards','tc_ach_progress','tc_pick_state','tc_unlocks','tc_loadouts','tc_trophies','tc_trades','tc_trade_items'];   -- parents before children
begin
  if coalesce(current_setting('tops.undo', true), '') <> 'bring back season 4' then raise exception 'Season 5 undo: not confirmed'; end if;
  perform set_config('tops.undo_ts', ts, true);   -- one time stamp for everything this run sets aside
  foreach t in array cards loop if to_regclass('public.' || t) is not null then execute format('lock table public.%I in share row exclusive mode', t); end if; end loop;   -- tables before the season row, as everywhere
  if to_regclass('public.tops_mp_results') is not null then lock table public.tops_mp_results in share row exclusive mode; end if;
  select state into st from public.tops_season where id = 1 for update;
  if st is null or st not like 'S5\_%' then raise exception 'Season 5 undo: the season is % (nothing to undo)', st; end if;
  if to_regclass('public.tops_saves_s4_final') is null or to_regclass('public.tops_players_s4_final') is null then raise exception 'Season 5 undo: no Season 4 archive'; end if;
  -- nothing outside TOPS may feel the emptying (the same check as in C, asked again now: another project can have changed since), the friend results included
  select string_agg(x, '; ') into w from (
    select 'foreign key ' || k.conname || ' from ' || k.conrelid::regclass::text || ' to ' || k.confrelid::regclass::text from pg_constraint k join pg_class f on f.oid = k.conrelid join pg_namespace fn on fn.oid = f.relnamespace
      where k.contype = 'f' and k.confrelid in (select to_regclass('public.' || q) from unnest(cards || array['tops_mp_results']) q) and not (fn.nspname = 'public' and f.relname = any (cards))
    union all select 'trigger ' || g.tgname || ' on ' || g.tgrelid::regclass::text from pg_trigger g where not g.tgisinternal and g.tgname not in ('tops_card_gate', 'tops_mp_results_season') and g.tgrelid in (select to_regclass('public.' || q) from unnest(cards || array['tops_mp_results']) q)) y(x);
  if w is not null then raise exception 'Season 5 undo: something else hangs on the card tables: %', w; end if;
  select detail into mark from public.tops_s5_steps where step = 'C';
  if mark is not null then
    if not (mark ?& cards) or (select count(*) from jsonb_object_keys(mark)) <> 12 then raise exception 'Season 5 undo: C''s mark does not name exactly the 12 card tables'; end if;
    foreach t in array cards loop
      if to_regclass('public.' || t) is null then raise exception 'Season 5 undo: % is missing', t; end if;
      if to_regclass('public.' || t || '_s4_final') is null then raise exception 'Season 5 undo: the Season 4 archive of % is missing', t; end if;
      execute format('select count(*)::int, md5(string_agg(x::text, ''|'' order by x::text)) from public.%I x', t || '_s4_final') into n, h;
      if n is distinct from (mark #>> array[t, 'n'])::int or h is distinct from (mark #>> array[t, 'md5']) then raise exception 'Season 5 undo: the Season 4 archive of % is not what C wrote down (% rows)', t, n; end if;
    end loop;
  end if;

  -- Season 4's live tables were only closed, never changed: check that first, then open them
  select count(*) into n from public.tops_saves_s4 l full join public.tops_saves_s4_final f using (user_id) where (l.user_id is null and exists (select 1 from auth.users u where u.id = f.user_id)) or f.user_id is null or (l.user_id is not null and row(l.*)::text is distinct from row(f.*)::text);
  if n > 0 then raise exception 'Season 5 undo: % Season 4 saves are not what was archived', n; end if;
  select count(*) into n from public.tops_players_s4 l full join public.tops_players_s4_final f using (id) where l.id is null or f.id is null or row(l.*)::text is distinct from row(f.*)::text;
  if n > 0 then raise exception 'Season 5 undo: % Season 4 leaderboard rows are not what was archived', n; end if;
  drop trigger if exists tops_saves_s4_closed on public.tops_saves_s4; drop trigger if exists tops_saves_s4_closed_t on public.tops_saves_s4;
  drop trigger if exists tops_players_s4_closed on public.tops_players_s4; drop trigger if exists tops_players_s4_closed_t on public.tops_players_s4;

  -- cards back, if migration C ran. The season gate stays on: a Season 5 tab left open can't write into the Season 4 cards
  if mark is not null then
    -- 1 copy
    foreach t in array cards loop
      execute format('create table public.%I as select * from public.%I', t || '_undone_' || ts, t); execute format('alter table public.%I enable row level security', t || '_undone_' || ts);
      execute format('revoke all on public.%I from anon, authenticated', t || '_undone_' || ts); end loop;
    -- 2 check
    foreach t in array cards loop
      execute format('select count(*)::int, md5(string_agg(x::text, ''|'' order by x::text)) from public.%I x', t) into n, h; execute format('select count(*)::int, md5(string_agg(x::text, ''|'' order by x::text)) from public.%I x', t || '_undone_' || ts) into m, h2;
      if n is distinct from m or h is distinct from h2 then raise exception 'Season 5 undo: the Season 5 copy of % differs', t; end if; end loop;
    -- 3 empty, children first
    for i in reverse array_length(cards, 1)..1 loop execute format('delete from public.%I', cards[i]); end loop;
    -- 4 put back, parents first, and compare
    foreach t in array cards loop
      w := case t when 'tc_owned' then 'exists (select 1 from auth.users u where u.id = a.owner_id)' when 'tc_pick_options' then 'exists (select 1 from public.tc_picks p where p.id = a.pick_id)'
        when 'tc_trades' then 'exists (select 1 from auth.users u where u.id = a.sender_id) and exists (select 1 from auth.users u where u.id = a.receiver_id)'
        when 'tc_trade_items' then 'exists (select 1 from public.tc_trades r where r.id = a.trade_id) and exists (select 1 from public.tc_owned o where o.id = a.card_instance_id)'
        else 'exists (select 1 from auth.users u where u.id = a.user_id)' end;
      drop table if exists pg_temp.tops_undo_row; execute format('create temp table tops_undo_row on commit drop as select a.* from public.%I a where %s', t || '_s4_final', w);
      if t = 'tc_owned' then update pg_temp.tops_undo_row q set source_pick = null where q.source_pick is not null and not exists (select 1 from public.tc_picks p where p.id = q.source_pick); end if;   -- a traded card whose first owner is gone keeps its place without his pick
      execute format('insert into public.%I select * from pg_temp.tops_undo_row', t);
      execute format('select count(*) from ((select x::text from public.%1$I x except all select q::text from pg_temp.tops_undo_row q) union all (select q::text from pg_temp.tops_undo_row q except all select x::text from public.%1$I x)) z', t) into n;
      if n > 0 then raise exception 'Season 5 undo: % came back with % rows that differ from the archive', t, n; end if;
      execute format('select count(*)::int, md5(string_agg(x::text, ''|'' order by x::text)) from public.%I x', t) into n, h;
      gone := exists (select 1 from public.tops_saves_s4_final f where not exists (select 1 from auth.users u where u.id = f.user_id));
      if (n is distinct from (mark #>> array[t, 'n'])::int or h is distinct from (mark #>> array[t, 'md5'])) and not gone and not exists (select 1 from public.tc_pick_state_s4_final f where not exists (select 1 from auth.users u where u.id = f.user_id)) then raise exception 'Season 5 undo: % is not what the archive holds', t; end if;
      seq := case when exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = t and c.column_name = 'id') then pg_get_serial_sequence('public.' || t, 'id') end;
      if seq is not null then execute format('select setval(%L, greatest((select coalesce(max(id), 1) from public.%I), (select coalesce(max(id), 1) from public.%I), (select last_value from %s)))', seq, t || '_s4_final', t || '_undone_' || ts, seq); end if;   -- ids go on from the highest ever given out, also when that row is gone
    end loop;
    foreach t in array cards loop execute format('alter table public.%I rename to %I', t || '_s4_final', t || '_s4_final_undone_' || ts); end loop;
  else   -- only copied (C0), never emptied: the live tables are the newest, the copies are set aside
    foreach t in array cards loop if to_regclass('public.' || t || '_s4_final') is not null then execute format('alter table public.%I rename to %I', t || '_s4_final', t || '_s4_final_undone_' || ts); end if; end loop;
  end if;

  -- friend results: Season 5's are set aside under their own name, never counted as Season 4. A match an old page finished after the close is a Season 4 match and stays
  if to_regclass('public.tops_mp_results') is not null and to_regclass('public.tops_mp_results_s4_final') is not null then
    lock table public.tops_mp_results in share row exclusive mode;
    execute format('create table public.%I as select * from public.tops_mp_results where season = 5', 'tops_mp_results_s5_undone_' || ts); execute format('alter table public.%I enable row level security', 'tops_mp_results_s5_undone_' || ts);
    execute format('revoke all on public.%I from anon, authenticated', 'tops_mp_results_s5_undone_' || ts);
    delete from public.tops_mp_results where season = 5;
    execute format('alter table public.tops_mp_results_s4_final rename to %I', 'tops_mp_results_s4_final_undone_' || ts); end if;
end $$;

-- the wall exactly as it was before A: its own definition, options and rights, written down by A
do $$ declare d jsonb; g jsonb; begin
  select detail into d from public.tops_s5_steps where step = 'A';
  if coalesce(d ->> 'history', '') = '' then raise exception 'Season 5 undo: A did not write down the wall'; end if;
  drop view public.tops_history;
  execute 'create view public.tops_history ' || case when jsonb_typeof(d -> 'options') = 'array' then 'with (' || (select string_agg(x, ', ') from jsonb_array_elements_text(d -> 'options') x) || ') ' else '' end || 'as ' || (d ->> 'history');
  revoke all on public.tops_history from public, anon, authenticated;   -- default rights off first, then exactly the old ones
  for g in select * from jsonb_array_elements(d -> 'grants') loop execute format('grant %s on public.tops_history to %s%s', g ->> 'what', case when g ->> 'to' = 'public' then 'public' else quote_ident(g ->> 'to') end, case when (g ->> 'pass_on')::boolean then ' with grant option' else '' end); end loop;
  if coalesce(d ->> 'owner', '') not in ('', (select pg_get_userbyid(c.relowner)::text from pg_class c where c.oid = 'public.tops_history'::regclass)) then execute format('alter view public.tops_history owner to %I', d ->> 'owner'); end if;
end $$;

-- Season 5 and the Season 4 copies are set aside under a new name; the switch goes back
do $$ declare ts text := current_setting('tops.undo_ts'); t text; st text; back text; begin
  select detail ->> 'state' into back from public.tops_s5_steps where step = 'A'; if back is null or back not in ('S4_ACTIVE', 'S4_PAUSED') then raise exception 'Season 5 undo: A did not write down the season''s state'; end if;
  drop view if exists public.tops_bestleg_s5;
  foreach t in array array['tops_saves_s4_final', 'tops_players_s4_final', 'tops_hof_s4', 'tops_saves_s5', 'tops_players_s5', 'tops_s5_conflict', 'tops_s4_late', 'tops_s5_steps'] loop
    execute format('alter table public.%I rename to %I', t, t || '_undone_' || ts); execute format('revoke all on public.%I from anon, authenticated', t || '_undone_' || ts); end loop;
  execute format('alter sequence public.tops_s5_conflict_id_seq rename to %I', 'tops_s5_conflict_id_seq_undone_' || ts);
  execute format('alter sequence public.tops_s4_late_id_seq rename to %I', 'tops_s4_late_id_seq_undone_' || ts);
  delete from public.tops_archive_meta where season = 4;   -- hashes only; they are worked out again when Season 4 next closes
  select state into st from public.tops_season where id = 1;
  update public.tops_season set state = back, changed_at = now(), note = 'Season 5 undone' where id = 1;
  create table public.tops_s5_undone (at timestamptz not null default now(), suffix text); insert into public.tops_s5_undone (suffix) values (ts); alter table public.tops_s5_undone enable row level security; revoke all on public.tops_s5_undone from anon, authenticated;
  insert into public.tops_season_log (from_state, to_state, note) values (st, back, 'Season 5 undone; set aside as *_undone_' || ts);
end $$;

commit;
