-- SEASON 4 LAUNCH · MIGRATION A: close Season 3, archive it, put it in the Hall of Fame (Career, wip/s4/launch-plan.md §2 A).
-- Runs in the maintenance window, after migration B, as ONE transaction. PRODUCTION: Producer first, then Hayden's OK.
-- Order inside the transaction (ChatGPT r2-4):
--   1 lock both Season 3 tables (exclusive: reads go on; a save already running finishes first and is archived; a later one waits)
--   2 a trigger refuses every write ('season closed'): a save that was waiting meets it after the commit, so it's refused, never
--     accepted-and-missing
--   3 the two functions that write Season 3 (the audit found exactly these: tops_save3_put, tops_upsert3) answer 'season closed';
--     the direct-write policies go and the write grants are revoked
--   4 the frozen copies, with a row-by-row hash in tops_archive_meta
--   5 tops_history gains Season 3; the switch goes S3_ACTIVE -> MAINTENANCE
-- Nothing is deleted. Re-running it fails safely (the switch must be S3_ACTIVE). Set the deploy commit first: set tops.commit = '<sha>';

begin;

do $$ begin
  if to_regclass('public.tops_season') is null then raise exception 'migration A needs migration B first'; end if;
  if (select state from public.tops_season where id = 1) <> 'S3_ACTIVE' then raise exception 'migration A: the season is not S3_ACTIVE'; end if;
end $$;
select state from public.tops_season where id = 1 for update;

-- 1
lock table public.tops_saves_s3, public.tops_players_s3 in exclusive mode;

-- 2
create or replace function public.tops_s3_closed() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'season closed' using errcode = 'P0001', hint = 'Season 3 is archived; Season 4 saves go to tops_saves_s4'; end $$;
drop trigger if exists tops_saves_s3_closed on public.tops_saves_s3;
create trigger tops_saves_s3_closed before insert or update or delete on public.tops_saves_s3 for each row execute function public.tops_s3_closed();
drop trigger if exists tops_saves_s3_closed_t on public.tops_saves_s3;
create trigger tops_saves_s3_closed_t before truncate on public.tops_saves_s3 for each statement execute function public.tops_s3_closed();
drop trigger if exists tops_players_s3_closed on public.tops_players_s3;
create trigger tops_players_s3_closed before insert or update or delete on public.tops_players_s3 for each row execute function public.tops_s3_closed();
drop trigger if exists tops_players_s3_closed_t on public.tops_players_s3;
create trigger tops_players_s3_closed_t before truncate on public.tops_players_s3 for each statement execute function public.tops_s3_closed();

-- 3
create or replace function public.tops_save3_put(p_data jsonb) returns jsonb language sql set search_path = '' as $$
  select jsonb_build_object('ok', false, 'err', 'season closed') $$;
create or replace function public.tops_upsert3(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin raise exception 'season closed' using errcode = 'P0001'; end $$;
drop policy if exists tops_saves_s3_own_insert on public.tops_saves_s3;
drop policy if exists tops_saves_s3_own_update on public.tops_saves_s3;
revoke insert, update, delete, truncate on public.tops_saves_s3 from anon, authenticated;
revoke insert, update, delete, truncate on public.tops_players_s3 from anon, authenticated;

-- 4
create table public.tops_saves_s3_final as select * from public.tops_saves_s3;
alter table public.tops_saves_s3_final add primary key (user_id);
create table public.tops_players_s3_final as select * from public.tops_players_s3;
alter table public.tops_players_s3_final add primary key (id);
alter table public.tops_saves_s3_final enable row level security;
alter table public.tops_players_s3_final enable row level security;
revoke all on public.tops_saves_s3_final, public.tops_players_s3_final from anon, authenticated;

create table if not exists public.tops_archive_meta (season int not null, cut_at timestamptz not null, migration text not null, commit text, kind text not null,
  key uuid not null, sv bigint, md5 text not null, primary key (season, kind, key));
alter table public.tops_archive_meta enable row level security;
revoke all on public.tops_archive_meta from anon, authenticated;
insert into public.tops_archive_meta (season, cut_at, migration, commit, kind, key, sv, md5)
  select 3, now(), 'A_close_s3 v1', nullif(current_setting('tops.commit', true), ''), 'save', s.user_id, nullif(s.data ->> 'sv', '')::bigint, md5(coalesce(s.data::text, ''))
  from public.tops_saves_s3_final s;
insert into public.tops_archive_meta (season, cut_at, migration, commit, kind, key, sv, md5)
  select 3, now(), 'A_close_s3 v1', nullif(current_setting('tops.commit', true), ''), 'player', p.id, null, md5(row(p.*)::text)
  from public.tops_players_s3_final p;

-- 5 the Hall of Fame. Season 3 is frozen, so its rows are worked out once into tops_hof_s3 (refreshed by tops_hof_s3_refresh() after the
-- per-player sign-off writes tops_s3_provenance); tops_history reads that table, so players never call a function to see it.
-- Seasons 1-2 exactly as before (new columns null). Season 3: every player with a frozen save (the authority) joined to their leaderboard
-- row by the save's own leaderboard id, plus anyone on the leaderboard without a save. titles = Season 3 events only; mixed = test play
-- (the save's markers or the sign-off); missing values null. Column names follow tc/living.js hallOfFame (t180, hf, titles, worlds).
-- pid = a stable, opaque player id for Season 3 (an md5 of the account or leaderboard id: two players with one name stay two players).
-- Sources per field: the frozen SAVE is the authority for titles, Worlds, level and matches (the leaderboard only if the save lacks them); the leaderboard row (the same player's own
-- uploads) supplies what the save doesn't hold: best average, highest checkout, 180s and the best leg it validated (falling back to the save's).
create table public.tops_hof_s3 (who text, name text, tier int, title text, best_avg numeric, best_leg int, matches int, titles int, worlds text, t180 int, hf int, mixed boolean, pid text);
alter table public.tops_hof_s3 enable row level security;
revoke all on public.tops_hof_s3 from anon, authenticated;
create or replace function public.tops_hof_s3_refresh() returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from public.tops_hof_s3;
  insert into public.tops_hof_s3
  SELECT coalesce(pl.name, nullif(nullif(s.data ->> 'name', ''), 'You')), coalesce(pl.name, nullif(nullif(s.data ->> 'name', ''), 'You')),   -- 'You' is the game's placeholder, never a name on the wall
      coalesce((sm.j ->> 'level')::int, pl.tier), nullif(pl.title, ''), nullif(pl.best_avg, 0),
      coalesce(pl.best_leg, (sm.j ->> 'bestLeg')::int), coalesce(nullif(coalesce((s.data #>> '{career,wins}')::int, 0) + coalesce((s.data #>> '{career,losses}')::int, 0), 0), pl.matches),
      (sm.j ->> 'titles')::int, sm.j ->> 'worldsFurthest',
      coalesce(nullif(pl.t180, 0), nullif((sm.j ->> 'n180')::int, 0)), nullif(pl.hf, 0),
      public.tops_s3_mixed(s.user_id, s.data), md5('u:' || s.user_id::text)
    FROM public.tops_saves_s3_final s
    CROSS JOIN LATERAL (SELECT public.tops_s3_summary(s.data) AS j) sm
    LEFT JOIN public.tops_players_s3_final pl ON pl.id::text = (s.data #>> '{lb,id}')
   WHERE coalesce((sm.j ->> 'events')::int, 0) > 0 OR coalesce(pl.matches, 0) > 0
  UNION ALL
  SELECT pl.name, pl.name, pl.tier, nullif(pl.title, ''), nullif(pl.best_avg, 0), pl.best_leg, pl.matches, NULL::int, NULL::text, nullif(pl.t180, 0), nullif(pl.hf, 0), NULL::boolean, md5('l:' || pl.id::text)
    FROM public.tops_players_s3_final pl
   WHERE pl.matches > 0 AND NOT EXISTS (SELECT 1 FROM public.tops_saves_s3_final s WHERE (s.data #>> '{lb,id}') = pl.id::text);
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.tops_hof_s3_refresh() from public, anon, authenticated;
select public.tops_hof_s3_refresh();

create or replace view public.tops_history as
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

update public.tops_season set state = 'MAINTENANCE', changed_at = now(), note = 'migration A: Season 3 closed and archived' where id = 1;
insert into public.tops_season_log (from_state, to_state, note) values ('S3_ACTIVE', 'MAINTENANCE', 'migration A');

commit;
