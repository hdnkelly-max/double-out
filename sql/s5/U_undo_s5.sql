-- SEASON 5: THE WAY BACK (runbook: docs/look/SEASON5.md, "Undo"). Brings Season 4 back exactly as it was when it closed. Only on Hayden's word, through TOPS 0.
-- For a client bug use the pause and a fix instead: this ends Season 5. NOTHING IS DELETED: anything played in Season 5 is set aside under *_undone_<time>.
-- Works from any Season 5 state, before or after the opening, with or without migration C. ONE transaction. It asks for the word on purpose: set tops.undo = 'bring back season 4';
-- After it: put the last Season 4 release back on the site (git tag in the runbook). Phones then open their Season 4 career, from the server or their own slot.
-- To launch Season 5 again later: NOT with these files. The undo leaves a mark (tops_s5_undone) and B, A, C0, C and the opening refuse from then on: phones still hold careers of this launch, so a second one needs its own names and its own review.

begin;
set local lock_timeout = '5s'; set local statement_timeout = '120s';   -- never waits long on a table somebody is using: it stops, changes nothing, and can be run again

do $$ declare
  st text; ts text := to_char(clock_timestamp(), 'YYYYMMDDHH24MISS'); t text; seq text; n int;
  cards text[] := array['tc_reward_events','tc_picks','tc_pick_options','tc_owned','tc_ach_awards','tc_ach_progress','tc_pick_state','tc_unlocks','tc_loadouts','tc_trophies','tc_trades','tc_trade_items'];   -- parents before children
begin
  if coalesce(current_setting('tops.undo', true), '') <> 'bring back season 4' then raise exception 'Season 5 undo: not confirmed'; end if;
  foreach t in array cards loop if to_regclass('public.' || t) is not null then execute format('lock table public.%I in share row exclusive mode', t); end if; end loop;   -- tables before the season row, as everywhere
  if to_regclass('public.tops_mp_results') is not null then lock table public.tops_mp_results in share row exclusive mode; end if;
  select state into st from public.tops_season where id = 1 for update;
  if st is null or st not like 'S5\_%' then raise exception 'Season 5 undo: the season is % (nothing to undo)', st; end if;
  if to_regclass('public.tops_saves_s4_final') is null then raise exception 'Season 5 undo: no Season 4 archive'; end if;

  -- Season 4's live tables were only closed, never changed: check that first, then open them
  select count(*) into n from public.tops_saves_s4 l full join public.tops_saves_s4_final f using (user_id) where l.user_id is null or f.user_id is null or row(l.*)::text is distinct from row(f.*)::text;
  if n > 0 then raise exception 'Season 5 undo: % Season 4 saves are not what was archived', n; end if;
  select count(*) into n from public.tops_players_s4 l full join public.tops_players_s4_final f using (id) where l.id is null or f.id is null or row(l.*)::text is distinct from row(f.*)::text;
  if n > 0 then raise exception 'Season 5 undo: % Season 4 leaderboard rows are not what was archived', n; end if;
  drop trigger if exists tops_saves_s4_closed on public.tops_saves_s4; drop trigger if exists tops_saves_s4_closed_t on public.tops_saves_s4;
  drop trigger if exists tops_players_s4_closed on public.tops_players_s4; drop trigger if exists tops_players_s4_closed_t on public.tops_players_s4;

  -- cards back, if migration C ran. The season gate stays on: a Season 5 tab left open can't write into the Season 4 cards
  if exists (select 1 from public.tops_s5_steps where step = 'C') then
    for i in reverse array_length(cards, 1)..1 loop t := cards[i]; if to_regclass('public.' || t) is not null then
      execute format('create table public.%I as select * from public.%I', t || '_undone_' || ts, t); execute format('alter table public.%I enable row level security', t || '_undone_' || ts);
      execute format('revoke all on public.%I from anon, authenticated', t || '_undone_' || ts); execute format('delete from public.%I', t); end if; end loop;
    foreach t in array cards loop if to_regclass('public.' || t || '_s4_final') is not null then
      execute format('insert into public.%I select * from public.%I', t, t || '_s4_final');
      seq := case when exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = t and c.column_name = 'id') then pg_get_serial_sequence('public.' || t, 'id') end;
      if seq is not null then execute format('select setval(%L, greatest((select coalesce(max(id), 1) from public.%I), (select coalesce(max(id), 1) from public.%I), (select last_value from %s)))', seq, t, t || '_undone_' || ts, seq); end if;   -- ids go on from the highest ever given out, also when that row is gone
      execute format('alter table public.%I rename to %I', t || '_s4_final', t || '_s4_final_undone_' || ts); end if; end loop;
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
  for g in select * from jsonb_array_elements(d -> 'grants') loop execute format('grant %s on public.tops_history to %s', g ->> 'what', case when g ->> 'to' = 'public' then 'public' else quote_ident(g ->> 'to') end); end loop;
end $$;

-- Season 5 and the Season 4 copies are set aside under a new name; the switch goes back
do $$ declare ts text := to_char(clock_timestamp(), 'YYYYMMDDHH24MISS'); t text; st text; back text; begin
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
