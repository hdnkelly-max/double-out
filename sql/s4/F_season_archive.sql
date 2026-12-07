-- F: the season archive (Career, 8 Dec; doc 139 section 3). NOT APPLIED. Needs Quality/Delivery sign-off before it goes near the live database.
-- Seasons are not persistent: everyone restarts each season. This table is read-only history of FINISHED seasons (trophies, tier reached,
-- average, titles, best leg, earnings). Nothing here feeds a new season; no money balance, items, home, rival or sponsor is stored.
-- ChatGPT review (8 Dec, SHIP WITH CHANGES 7.5): opaque pid, refuses an open season, execute revoked from clients, search_path fixed. Rollover itself (lock, snapshot, verify, reset) stays with the rollover owner.
-- Written once, only by tops_archive_season(season) at rollover (security definer, not callable by players). Re-running a season is a no-op.
-- Public read (the past-seasons leaderboard and Hall of Fame show it). Earnings and masters_champion are null until the game sends them.
-- Rollback: drop function public.tops_archive_season(int); drop table public.tops_season_archive;
create table if not exists public.tops_season_archive (
  season int not null check (season >= 1), pid text not null,   -- pid is opaque (md5 of the player id, as tops_hof_s3 does): a public table never shows account ids name text not null, tier_reached int not null default 0, title text,
  trophies int not null default 0, trophy_ids text[], avg numeric, best_avg numeric, best_leg int, t180 int not null default 0, n9 int not null default 0,
  earnings int, matches int not null default 0, wins int not null default 0, masters_champion boolean not null default false,
  archived_at timestamptz not null default now(), primary key (season, pid));
alter table public.tops_season_archive enable row level security;
drop policy if exists tops_archive_read on public.tops_season_archive;
create policy tops_archive_read on public.tops_season_archive for select using (true);
revoke all on public.tops_season_archive from anon, authenticated;
grant select on public.tops_season_archive to anon, authenticated;

-- snapshot one finished season from the live board. Players with no matches are skipped. Returns rows written.
create or replace function public.tops_archive_season(p_season int) returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if p_season is null or p_season < 1 then raise exception 'bad season'; end if;
  if public.tops_s4_open() is not distinct from 'S4_ACTIVE' then raise exception 'season still open'; end if;   -- only a closed season is archived; one transaction, so a failure writes nothing
  insert into public.tops_season_archive (season, pid, name, tier_reached, title, trophies, trophy_ids, avg, best_avg, best_leg, t180, n9, matches, wins)
  select p_season, md5('u:' || p.id::text), left(p.name, 24), p.tier, nullif(p.title, ''), coalesce(p.trophies, 0), p.trophy_ids, nullif(coalesce(p.season_avg, p.avg), 0), nullif(p.best_avg, 0),
         p.best_leg, p.t180, coalesce(p.n9, 0), p.matches, p.wins
    from public.tops_players_s4 p where p.matches > 0
  on conflict (season, pid) do nothing;
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.tops_archive_season(int) from public, anon, authenticated;
