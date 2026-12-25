-- SEASON 5: THE WAY BACK (runbook: docs/look/SEASON5.md, "Undo"). Brings Season 4 back exactly as it was when it closed. Only on Hayden's word, through TOPS 0.
-- For a client bug use the pause and a fix instead: this ends Season 5. NOTHING IS DELETED: anything played in Season 5 is set aside under *_undone_<time>.
-- Works from any Season 5 state, before or after the opening, with or without migration C. ONE transaction. It asks for the word on purpose: set tops.undo = 'bring back season 4';
-- After it: put the last Season 4 release back on the site (git tag in the runbook). Phones then open their Season 4 career, from the server or their own slot.
-- To launch Season 5 again later: migration B (it makes fresh empty tables), then A.

begin;

do $$ declare
  st text; ts text := to_char(clock_timestamp(), 'YYYYMMDDHH24MISS'); t text; seq text; n int;
  cards text[] := array['tc_reward_events','tc_picks','tc_pick_options','tc_owned','tc_ach_awards','tc_ach_progress','tc_pick_state','tc_unlocks','tc_loadouts','tc_trophies','tc_trades','tc_trade_items'];   -- parents before children
begin
  if coalesce(current_setting('tops.undo', true), '') <> 'bring back season 4' then raise exception 'Season 5 undo: not confirmed'; end if;
  select state into st from public.tops_season where id = 1 for update;
  if st not like 'S5\_%' then raise exception 'Season 5 undo: the season is % (nothing to undo)', st; end if;
  if to_regclass('public.tops_saves_s4_final') is null then raise exception 'Season 5 undo: no Season 4 archive'; end if;

  -- Season 4's live tables were only closed, never changed: check that first, then open them
  select count(*) into n from public.tops_saves_s4 l full join public.tops_saves_s4_final f using (user_id) where l.user_id is null or f.user_id is null or l.data is distinct from f.data or l.sv is distinct from f.sv;
  if n > 0 then raise exception 'Season 5 undo: % Season 4 saves are not what was archived', n; end if;
  drop trigger if exists tops_saves_s4_closed on public.tops_saves_s4; drop trigger if exists tops_saves_s4_closed_t on public.tops_saves_s4;
  drop trigger if exists tops_players_s4_closed on public.tops_players_s4; drop trigger if exists tops_players_s4_closed_t on public.tops_players_s4;

  -- cards back, if migration C ran
  if to_regprocedure('public._tc_import_core(jsonb)') is not null and to_regclass('public.tc_owned_s4_final') is not null then
    for i in reverse array_length(cards, 1)..1 loop t := cards[i]; if to_regclass('public.' || t) is not null then
      execute format('create table public.%I as select * from public.%I', t || '_undone_' || ts, t); execute format('alter table public.%I enable row level security', t || '_undone_' || ts);
      execute format('revoke all on public.%I from anon, authenticated', t || '_undone_' || ts); execute format('delete from public.%I', t); end if; end loop;
    foreach t in array cards loop if to_regclass('public.' || t || '_s4_final') is not null then
      execute format('insert into public.%I select * from public.%I', t, t || '_s4_final');
      seq := case when exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = t and c.column_name = 'id') then pg_get_serial_sequence('public.' || t, 'id') end;
      if seq is not null then execute format('select setval(%L, greatest((select coalesce(max(id), 1) from public.%I), (select coalesce(max(id), 1) from public.%I)))', seq, t, t || '_undone_' || ts); end if;   -- ids go on from the highest ever used
      execute format('alter table public.%I rename to %I', t || '_s4_final', t || '_s4_final_undone_' || ts); end if; end loop;
    if to_regprocedure('public._tc_import_core(jsonb)') is not null then
      drop function public.tc_import(jsonb); alter function public._tc_import_core(jsonb) rename to tc_import; grant execute on function public.tc_import(jsonb) to authenticated; end if;
  else   -- only copied (C0), never emptied: the live tables are the newest, the copies are set aside
    foreach t in array cards loop if to_regclass('public.' || t || '_s4_final') is not null then execute format('alter table public.%I rename to %I', t || '_s4_final', t || '_s4_final_undone_' || ts); end if; end loop;
  end if;

  -- friend results: played since the close stay on the board, as Season 4 matches
  if to_regclass('public.tops_mp_results') is not null and to_regclass('public.tops_mp_results_s4_final') is not null then
    update public.tops_mp_results set season = 4 where season = 5; alter table public.tops_mp_results alter column season drop default;
    execute format('alter table public.tops_mp_results_s4_final rename to %I', 'tops_mp_results_s4_final_undone_' || ts); end if;
end $$;

-- the wall without Season 4 (it isn't finished again)
drop view public.tops_history;
create view public.tops_history as
 SELECT CASE tops_players_preseason1.name WHEN 'Leemus'::text THEN 'Lee McKenzie'::text WHEN 'PhillipCallard'::text THEN 'Phillip Callard'::text ELSE tops_players_preseason1.name END AS who,
    1 AS season, tops_players_preseason1.name, tops_players_preseason1.tier, NULL::text AS title, tops_players_preseason1.best_avg, tops_players_preseason1.best_leg, tops_players_preseason1.matches,
    NULL::int AS titles, NULL::text AS worlds, NULL::int AS t180, NULL::int AS hf, NULL::boolean AS mixed, NULL::text AS pid
   FROM public.tops_players_preseason1 WHERE (tops_players_preseason1.matches > 0)
UNION ALL
 SELECT tops_players_preseason3.name AS who, 2 AS season, tops_players_preseason3.name, tops_players_preseason3.tier, tops_players_preseason3.title, tops_players_preseason3.best_avg,
    tops_players_preseason3.best_leg, tops_players_preseason3.matches,
    NULL::int AS titles, NULL::text AS worlds, NULL::int AS t180, NULL::int AS hf, NULL::boolean AS mixed, NULL::text AS pid
   FROM public.tops_players_preseason3 WHERE (tops_players_preseason3.matches > 0)
UNION ALL
 SELECT h.who, 3 AS season, h.name, h.tier, h.title, h.best_avg::numeric(5,1), h.best_leg, h.matches, h.titles, h.worlds, h.t180, h.hf, h.mixed, h.pid FROM public.tops_hof_s3 h;
revoke all on public.tops_history from anon, authenticated; grant select on public.tops_history to anon, authenticated;

-- Season 5 and the Season 4 copies are set aside under a new name; the switch goes back
do $$ declare ts text := to_char(clock_timestamp(), 'YYYYMMDDHH24MISS'); t text; st text; begin
  drop view if exists public.tops_bestleg_s5;
  foreach t in array array['tops_saves_s4_final', 'tops_players_s4_final', 'tops_hof_s4', 'tops_saves_s5', 'tops_players_s5', 'tops_s5_conflict'] loop
    execute format('alter table public.%I rename to %I', t, t || '_undone_' || ts); execute format('revoke all on public.%I from anon, authenticated', t || '_undone_' || ts); end loop;
  execute format('alter sequence public.tops_s5_conflict_id_seq rename to %I', 'tops_s5_conflict_id_seq_undone_' || ts);
  delete from public.tops_archive_meta where season = 4;   -- hashes only; they are worked out again when Season 4 next closes
  select state into st from public.tops_season where id = 1;
  update public.tops_season set state = 'S4_ACTIVE', changed_at = now(), note = 'Season 5 undone' where id = 1;
  insert into public.tops_season_log (from_state, to_state, note) values (st, 'S4_ACTIVE', 'Season 5 undone; set aside as *_undone_' || ts);
end $$;

commit;
