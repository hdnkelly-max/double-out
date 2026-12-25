-- SEASON 5 LAUNCH, MIGRATION A: close Season 4, archive it, put it on the wall (runbook: docs/look/SEASON5.md).
-- Runs in the posted window, after migration B, as ONE transaction: either all of it happens or none of it. Needs Hayden's go-ahead through TOPS 0; never run by an agent.
-- NOTHING IS DELETED. Season 4's tables stay where they are, closed, and a second full copy is made. That is what makes sql/s5/U_undo_s5.sql possible.
-- Order inside the transaction:
--   0 the season gate goes on all 12 card tables (tops_card_gate, file B): careers and cards stop at the same moment, not minutes apart. One table missing, or one this file doesn't know, and nothing happens
--   1 take the season row and lock both Season 4 tables: a save already running finishes first and is archived; a later one waits, then meets the closed season
--   2 a trigger refuses every write from now on, whoever asks (an old tab, an old phone, the owner by accident)
--   3 the frozen copies, a hash of every row in tops_archive_meta, and a check that copy and original are the same row for row (a mismatch stops everything)
--   4 friend results so far are copied and marked Season 4; a new result belongs to the season of the page that sent it
--   5 the final standings are worked out once into tops_hof_s4, and tops_history gains Season 4 (Seasons 1 to 3 unchanged)
--   6 the switch goes to S5_MAINTENANCE: nobody can save until tops_season_set('S5_ACTIVE')
-- Re-running it fails safely. Set the deploy commit first: set tops.commit = '<sha>';

begin;
set local lock_timeout = '5s'; set local statement_timeout = '120s';   -- never waits long on a table somebody is using: it stops, changes nothing, and can be run again
set local timezone = 'UTC'; set local datestyle = 'ISO, MDY';   -- checksums are made of text: the same in every session

do $$ begin
  if to_regclass('public.tops_s5_undone') is not null then raise exception 'Season 5 A: this launch was undone. A second launch needs a new, reviewed set of files (docs/look/SEASON5.md)'; end if;
  if to_regprocedure('public.tops_s4_standings(regclass, regclass)') is null then raise exception 'Season 5 A needs migration B first'; end if;
  if not exists (select 1 from public.tops_s5_steps where step = 'B2') then raise exception 'Season 5 A needs file B2 first'; end if;
  if coalesce((select state from public.tops_season where id = 1), '?') not in ('S4_ACTIVE', 'S4_PAUSED') then raise exception 'Season 5 A: Season 4 is not open (state %)', (select state from public.tops_season where id = 1); end if;
  if (select count(*) from public.tops_saves_s5) > 0 then raise exception 'Season 5 A: Season 5 already has saves'; end if;
end $$;

-- 0 (tables before the season row: a phone sending a result or a card holds its table while it asks for the season, so taking them in the same order never locks up)
do $$ declare known text[] := array['tc_trade_items','tc_trades','tc_pick_options','tc_owned','tc_picks','tc_reward_events','tc_ach_awards','tc_ach_progress','tc_pick_state','tc_unlocks','tc_loadouts','tc_trophies']; catalogue text[] := array['tc_cards','tc_card_sets','tc_drop_tables']; t text; unknown text; begin
  if to_regclass('public.tops_mp_results') is not null then lock table public.tops_mp_results in share row exclusive mode; end if;
  select string_agg(x, ', ') into unknown from unnest(known) x where to_regclass('public.' || x) is null; if unknown is not null then raise exception 'Season 5 A: card tables that are missing: %', unknown; end if;
  select string_agg(c.relname, ', ') into unknown from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('r', 'p') and c.relname like 'tc\_%' and not (c.relname = any (known || catalogue));
  if unknown is not null then raise exception 'Season 5 A: card tables this file does not know: %', unknown; end if;
  foreach t in array known loop execute format('lock table public.%I in share row exclusive mode', t); end loop;
  foreach t in array known loop
    execute format('drop trigger if exists tops_card_gate on public.%I', t);
    execute format('create trigger tops_card_gate before insert or update or delete on public.%I for each row execute function public.tops_card_gate()', t); end loop;
end $$;

-- 1
select state from public.tops_season where id = 1 for update;
lock table public.tops_saves_s4, public.tops_players_s4 in exclusive mode;
-- what was there before, for the undo: the season's state, and the wall's own definition, options and rights exactly as they are on this server
insert into public.tops_s5_steps (step, detail) select 'A', jsonb_build_object('state', (select state from public.tops_season where id = 1), 'history', pg_get_viewdef(c.oid), 'options', to_jsonb(c.reloptions), 'owner', pg_get_userbyid(c.relowner),
    'grants', (select coalesce(jsonb_agg(jsonb_build_object('to', coalesce(r.rolname, 'public'), 'what', x.privilege_type, 'pass_on', x.is_grantable)), '[]') from aclexplode(c.relacl) x left join pg_roles r on r.oid = x.grantee where x.grantee <> c.relowner))
  from pg_class c where c.oid = 'public.tops_history'::regclass;

-- 2
-- One thing passes: a player's save going with their deleted account. That is the database's own cascade from auth.users, after the account itself is gone, and never a request from a phone. Without it the lock would refuse the deletion.
create or replace function public.tops_s4_closed() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if tg_table_name = 'tops_saves_s4' and pg_catalog.pg_trigger_depth() > 1 and nullif(current_setting('request.headers', true), '') is null and nullif(current_setting('request.jwt.claims', true), '') is null then
      if not exists (select 1 from auth.users u where u.id = old.user_id) then return old; end if;
    end if;
  end if;
  raise exception 'season closed' using errcode = 'P0001', hint = 'Season 4 is archived; Season 5 saves go to tops_saves_s5';
end $$;
revoke all on function public.tops_s4_closed() from public, anon, authenticated;
drop trigger if exists tops_saves_s4_closed on public.tops_saves_s4;
create trigger tops_saves_s4_closed before insert or update or delete on public.tops_saves_s4 for each row execute function public.tops_s4_closed();
drop trigger if exists tops_saves_s4_closed_t on public.tops_saves_s4;
create trigger tops_saves_s4_closed_t before truncate on public.tops_saves_s4 for each statement execute function public.tops_s4_closed();
drop trigger if exists tops_players_s4_closed on public.tops_players_s4;
create trigger tops_players_s4_closed before insert or update or delete on public.tops_players_s4 for each row execute function public.tops_s4_closed();
drop trigger if exists tops_players_s4_closed_t on public.tops_players_s4;
create trigger tops_players_s4_closed_t before truncate on public.tops_players_s4 for each statement execute function public.tops_s4_closed();

-- 3
create table public.tops_saves_s4_final as select * from public.tops_saves_s4;
alter table public.tops_saves_s4_final add primary key (user_id);
create table public.tops_players_s4_final as select * from public.tops_players_s4;
alter table public.tops_players_s4_final add primary key (id);
alter table public.tops_saves_s4_final enable row level security;
alter table public.tops_players_s4_final enable row level security;
revoke all on public.tops_saves_s4_final, public.tops_players_s4_final from anon, authenticated;
insert into public.tops_archive_meta (season, cut_at, migration, commit, kind, key, sv, md5)
  select 4, now(), 'A_close_s4 v1', nullif(current_setting('tops.commit', true), ''), 'save', s.user_id, s.sv, md5(coalesce(s.data::text, '')) from public.tops_saves_s4_final s;
insert into public.tops_archive_meta (season, cut_at, migration, commit, kind, key, sv, md5)
  select 4, now(), 'A_close_s4 v1', nullif(current_setting('tops.commit', true), ''), 'player', p.id, null, md5(row(p.*)::text) from public.tops_players_s4_final p;
do $$ declare n int; begin
  select count(*) into n from public.tops_saves_s4 l full join public.tops_saves_s4_final f using (user_id) where l.user_id is null or f.user_id is null or row(l.*)::text is distinct from row(f.*)::text;
  if n > 0 then raise exception 'Season 5 A: % saves differ from the archive', n; end if;
  select count(*) into n from public.tops_players_s4 l full join public.tops_players_s4_final f using (id) where l.id is null or f.id is null or row(l.*)::text is distinct from row(f.*)::text;
  if n > 0 then raise exception 'Season 5 A: % leaderboard rows differ from the archive', n; end if;
end $$;

-- 4
do $$ begin
  if to_regclass('public.tops_mp_results') is not null then
    lock table public.tops_mp_results in share row exclusive mode;
    create table public.tops_mp_results_s4_final as select * from public.tops_mp_results where season is null or season = 4;
    alter table public.tops_mp_results_s4_final enable row level security;
    revoke all on public.tops_mp_results_s4_final from anon, authenticated;
    update public.tops_mp_results set season = 4 where season is null;
    alter table public.tops_mp_results alter column season drop default;   -- the page says it (tops_mp_season), never a default
  end if;
end $$;

-- 5
create table public.tops_hof_s4 as select * from public.tops_s4_standings('public.tops_saves_s4_final'::regclass, 'public.tops_players_s4_final'::regclass);
alter table public.tops_hof_s4 add primary key (pid);
alter table public.tops_hof_s4 enable row level security;
revoke all on public.tops_hof_s4 from anon, authenticated;
-- title: 'World Champion' only for someone who won it. (Season 4's leaderboard title was the name of the LEVEL a player stood on, so it is not carried.)
create or replace view public.tops_history as
 SELECT CASE tops_players_preseason1.name WHEN 'Leemus'::text THEN 'Lee McKenzie'::text WHEN 'PhillipCallard'::text THEN 'Phillip Callard'::text ELSE tops_players_preseason1.name END AS who,
    1 AS season, tops_players_preseason1.name, tops_players_preseason1.tier, NULL::text AS title, tops_players_preseason1.best_avg, tops_players_preseason1.best_leg, tops_players_preseason1.matches,
    NULL::int AS titles, NULL::text AS worlds, NULL::int AS t180, NULL::int AS hf, NULL::boolean AS mixed, NULL::text AS pid,
    NULL::int AS wins, NULL::numeric AS avg, NULL::int AS trophies, NULL::int AS rank, NULL::int AS worlds_won, NULL::text AS face
   FROM public.tops_players_preseason1 WHERE (tops_players_preseason1.matches > 0)
UNION ALL
 SELECT tops_players_preseason3.name AS who, 2 AS season, tops_players_preseason3.name, tops_players_preseason3.tier, tops_players_preseason3.title, tops_players_preseason3.best_avg,
    tops_players_preseason3.best_leg, tops_players_preseason3.matches,
    NULL::int, NULL::text, NULL::int, NULL::int, NULL::boolean, NULL::text, NULL::int, NULL::numeric, NULL::int, NULL::int, NULL::int, NULL::text
   FROM public.tops_players_preseason3 WHERE (tops_players_preseason3.matches > 0)
UNION ALL
 SELECT h.who, 3 AS season, h.name, h.tier, h.title, h.best_avg::numeric(5,1), h.best_leg, h.matches, h.titles, h.worlds, h.t180, h.hf, h.mixed, h.pid, NULL::int, NULL::numeric, NULL::int, NULL::int, NULL::int, NULL::text FROM public.tops_hof_s3 h
UNION ALL
 SELECT h.name AS who, 4 AS season, h.name, h.tier, CASE WHEN h.worlds_won > 0 THEN 'World Champion' END, h.best_avg::numeric(5,1), h.best_leg, h.matches, h.titles, h.worlds, h.t180, h.hf, false, h.pid, h.wins, h.avg, h.trophies, h.rank, h.worlds_won, h.face
   FROM public.tops_hof_s4 h WHERE h.name IS NOT NULL;
revoke all on public.tops_history from anon, authenticated; grant select on public.tops_history to anon, authenticated;

-- 6
with was as (select state from public.tops_season where id = 1)
  insert into public.tops_season_log (from_state, to_state, note) select state, 'S5_MAINTENANCE', 'migration A: Season 4 closed and archived' from was;
update public.tops_season set state = 'S5_MAINTENANCE', changed_at = now(), note = 'migration A: Season 4 closed and archived' where id = 1;

commit;
