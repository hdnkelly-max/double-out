-- SEASON 5 LAUNCH, MIGRATION B: the Season 5 save namespace, beside Season 4 (runbook: docs/look/SEASON5.md).
-- ADDITIVE AND INERT: it creates new objects and widens the season switch. Season 4 keeps saving exactly as before, and every Season 5 write refuses until the
-- switch says S5_ACTIVE. Safe to apply the day before. Idempotent (re-runnable). Needs Hayden's go-ahead through TOPS 0. Never applied by an agent.
--
-- Contracts (the client: tc/launch.js names them, tc/rollover.js uses them):
--   tops_season                + S5_MAINTENANCE | S5_ACTIVE | S5_PAUSED
--   tops_init5(seed)           the account's one Season 5 save, created atomically; returns the save that exists (a racing device's too)
--   tops_save5_put(data)       compare-and-set on data.base; the server owns sv; stale -> the server's save. A Season 4 save is refused by its stamps.
--   tops_s5_conflict_put(...)  keeps a rejected save (own rows, insert only, never auto-deleted)
--   tops_s4_mine()             your own frozen Season 4 summary + identity (name, look without earned card looks, leaderboard id)
--   tops_s4_late_put(data)     Season 4 progress a phone never managed to send: kept for a person to look at, read by nothing
--   tops_upsert5 + tops_players_s5 + tops_bestleg_s5: this season's leaderboard. tops_mp_results_s5: this season's friend results.
-- Every function: security definer, search_path empty, fully qualified names, a null auth.uid() refused, ownership from auth.uid() only.

begin;
set local lock_timeout = '5s'; set local statement_timeout = '120s';   -- never waits long on a table somebody is using: it stops, changes nothing, and can be run again

do $$ begin
  if to_regclass('public.tops_s5_undone') is not null then raise exception 'Season 5 B: this launch was undone. A second launch needs a new, reviewed set of files (docs/look/SEASON5.md)'; end if;
  if to_regclass('public.tops_season') is null or to_regclass('public.tops_saves_s4') is null or to_regclass('public.tops_players_s4') is null then raise exception 'Season 5 B: the Season 4 objects are not here (wrong database?)'; end if;
  if coalesce((select state from public.tops_season where id = 1), '?') not in ('S4_ACTIVE', 'S4_PAUSED', 'S5_MAINTENANCE', 'S5_PAUSED', 'S5_ACTIVE') then raise exception 'Season 5 B: unexpected season state'; end if;
end $$;

-- ---------- the season switch, widened ----------
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'public.tops_season'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%S3_ACTIVE%' loop
    execute format('alter table public.tops_season drop constraint %I', c); end loop;
end $$;
alter table public.tops_season add constraint tops_season_state_check
  check (state in ('S3_ACTIVE', 'MAINTENANCE', 'S4_ACTIVE', 'S4_PAUSED', 'S5_MAINTENANCE', 'S5_ACTIVE', 'S5_PAUSED'));

-- what each launch step did, written in the step's own transaction. The opening asks for them, and the undo reads what was there before from them
create table if not exists public.tops_s5_steps (step text primary key, at timestamptz not null default now(), detail jsonb not null default '{}');
alter table public.tops_s5_steps enable row level security;
revoke all on public.tops_s5_steps from anon, authenticated;

-- ---------- which season is the page that is asking? ----------
-- A Season 5 page says so on every call (x-client-info: tops-s5, set in game4.js netLoad from TOPS_LAUNCH.hdr). A page that says nothing is an older one: 4. No web request at all (the SQL editor): null.
create or replace function public.tops_page_season() returns int language sql stable set search_path = '' as $$
  select case when nullif(current_setting('request.headers', true), '') is null then null
    when nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-client-info' = 'tops-s5' then 5 else 4 end $$;
revoke all on function public.tops_page_season() from public, anon, authenticated; grant execute on function public.tops_page_season() to anon, authenticated;

-- a write by a player may go ahead only in an open season, and never while the switch is being thrown: the share lock makes the switch wait for it, or it for the switch
create or replace function public.tops_s5_open() returns text language plpgsql security definer set search_path = '' as $$
declare st text;
begin
  select s.state into st from public.tops_season s where s.id = 1 for share;
  return st;
end $$;
revoke all on function public.tops_s5_open() from public, anon, authenticated;

-- THE CARD GATE: a trigger on every player card table (put there by C0, and it stays for good, also after an undo). So it holds for every card function there is, also ones added later, and for a direct write to a table.
-- It works both ways. Season 4 open: a Season 5 page is refused, any other page plays as before (today's pages say nothing about themselves). Season 5 open: only a Season 5 page, or the referee (service_role).
-- Paused or closed for the change-over: nobody. The SQL editor and an account being deleted are not web requests: they pass.
-- The mark is there to keep an old tab out of the wrong season. It is not a proof of who is asking; that is what the sign-in and the functions' own rules are for.
create or replace function public.tops_card_gate() returns trigger language plpgsql security definer set search_path = '' as $$
declare st text; pg int; cl text := nullif(current_setting('request.jwt.claims', true), '');
begin
  if nullif(current_setting('request.headers', true), '') is not null or cl is not null then
    st := public.tops_s5_open(); pg := coalesce(public.tops_page_season(), 4);
    if st like '%\_PAUSED' then raise exception 'season paused' using errcode = 'P0001'; end if;
    if not coalesce((st = 'S4_ACTIVE' and pg = 4) or (st = 'S5_ACTIVE' and (pg = 5 or coalesce(cl::jsonb ->> 'role', '') = 'service_role')), false) then raise exception 'season closed' using errcode = 'P0001'; end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
revoke all on function public.tops_card_gate() from public, anon, authenticated;

-- the owner flips the switch. The row lock (for update) waits for any write holding its share lock, so a save commits before a pause or is refused after it.
-- Allowed moves only. S4_* -> S5_MAINTENANCE is migration A's own step; going back to Season 4 is only U_undo_s5.sql.
-- THE OPENING checks everything once more itself: A and C ran, their locks are on, every copy is still what was written down, the card tables are empty. One thing off and it stays closed.
create or replace function public.tops_season_set(p_state text, p_note text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare cur text; a bigint; n int; h text; d jsonb; t text; trg text;
begin
  select s.state into cur from public.tops_season s where s.id = 1 for update;
  if not coalesce((cur = 'S4_ACTIVE' and p_state = 'S4_PAUSED') or (cur = 'S4_PAUSED' and p_state = 'S4_ACTIVE')
       or (cur = 'S5_MAINTENANCE' and p_state = 'S5_ACTIVE') or (cur = 'S5_ACTIVE' and p_state = 'S5_PAUSED') or (cur = 'S5_PAUSED' and p_state = 'S5_ACTIVE'), false) then
    raise exception 'tops_season: % -> % is not allowed', cur, p_state; end if;
  if p_state = 'S5_ACTIVE' then
    if to_regclass('public.tops_s5_undone') is not null then raise exception 'tops_season: this launch was undone. A second launch needs a new, reviewed set of files'; end if;
    if to_regclass('public.tops_saves_s4_final') is null or to_regclass('public.tops_hof_s4') is null or not exists (select 1 from public.tops_s5_steps x where x.step = 'A') then raise exception 'tops_season: Season 4 is not archived'; end if;
    foreach t in array array['tops_saves_s4', 'tops_players_s4'] loop
      foreach trg in array array[t || '_closed', t || '_closed_t'] loop
        if not exists (select 1 from pg_catalog.pg_trigger g where g.tgrelid = to_regclass('public.' || t) and g.tgname = trg and g.tgenabled in ('O', 'A')) then raise exception 'tops_season: % is not locked (trigger %)', t, trg; end if; end loop;
      execute format('select count(*) from ((select x::text from public.%1$I x except all select x::text from public.%1$I_final x) union all (select x::text from public.%1$I_final x except all select x::text from public.%1$I x)) z', t) into a;
      if a > 0 then raise exception 'tops_season: % rows of % are not what was archived', a, t; end if; end loop;
    if to_regclass('public.tops_mp_results') is not null and not exists (select 1 from pg_catalog.pg_trigger g where g.tgrelid = to_regclass('public.tops_mp_results') and g.tgname = 'tops_mp_results_season' and g.tgenabled in ('O', 'A')) then raise exception 'tops_season: friend results do not know their season (trigger tops_mp_results_season)'; end if;
  end if;
  if cur = 'S5_MAINTENANCE' then
    select x.detail into d from public.tops_s5_steps x where x.step = 'C';
    if d is null then raise exception 'tops_season: the cards are not reset yet (run C0_cards_copy.sql, then C_cards_reset.sql)'; end if;
    if not (d ?& array['tc_trade_items','tc_trades','tc_pick_options','tc_owned','tc_picks','tc_reward_events','tc_ach_awards','tc_ach_progress','tc_pick_state','tc_unlocks','tc_loadouts','tc_trophies']) or (select count(*) from jsonb_object_keys(d)) <> 12 then raise exception 'tops_season: the reset did not cover exactly the 12 card tables'; end if;
    for t in select jsonb_object_keys(d) loop
      if to_regclass('public.' || t || '_s4_final') is null then raise exception 'tops_season: % has no copy', t; end if;
      execute format('select count(*)::int, md5(string_agg(x::text, ''|'' order by x::text)) from public.%I x', t || '_s4_final') into n, h;
      if n is distinct from (d #>> array[t, 'n'])::int or h is distinct from (d #>> array[t, 'md5']) then raise exception 'tops_season: the copy of % has changed since the reset', t; end if;
      execute format('select count(*) from public.%I', t) into a; if a > 0 then raise exception 'tops_season: % is not empty (% rows)', t, a; end if;
      if not exists (select 1 from pg_catalog.pg_trigger g where g.tgrelid = to_regclass('public.' || t) and g.tgname = 'tops_card_gate' and g.tgenabled in ('O', 'A')) then raise exception 'tops_season: % has no season gate', t; end if;
    end loop;
  end if;
  update public.tops_season set state = p_state, changed_at = now(), note = p_note where id = 1;
  insert into public.tops_season_log (from_state, to_state, note) values (cur, p_state, p_note);
  return jsonb_build_object('ok', true, 'from', cur, 'to', p_state);
end $$;
revoke all on function public.tops_season_set(text, text) from public, anon, authenticated;

-- ---------- the Season 5 save ----------
create table if not exists public.tops_saves_s5 (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  sv bigint not null check (sv >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());
alter table public.tops_saves_s5 enable row level security;
drop policy if exists tops_saves_s5_own_select on public.tops_saves_s5;
create policy tops_saves_s5_own_select on public.tops_saves_s5 for select using ((select auth.uid()) = user_id);
revoke all on public.tops_saves_s5 from anon, authenticated;
grant select on public.tops_saves_s5 to authenticated;      -- read your own (RLS); every write goes through the functions

create table if not exists public.tops_s5_conflict (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now(),
  reason text,
  server_sv bigint,
  data jsonb not null,
  resolved_at timestamptz);
alter table public.tops_s5_conflict enable row level security;
drop policy if exists tops_s5_conflict_own_select on public.tops_s5_conflict;
create policy tops_s5_conflict_own_select on public.tops_s5_conflict for select using ((select auth.uid()) = user_id);
revoke all on public.tops_s5_conflict from anon, authenticated;
grant select on public.tops_s5_conflict to authenticated;
revoke all on sequence public.tops_s5_conflict_id_seq from anon, authenticated;

-- Season 4 progress that never reached the server (a phone that was offline when the season closed). For a person to look at; nothing reads it.
create table if not exists public.tops_s4_late (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now(),
  data jsonb not null);
alter table public.tops_s4_late enable row level security;
revoke all on public.tops_s4_late from anon, authenticated;
revoke all on sequence public.tops_s4_late_id_seq from anon, authenticated;

-- ---------- Season 4, summed up ----------
-- the career in a save: a Run in progress (slot 'run') parks it in slots.career
create or replace function public.tops_s4_career(d jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select case when d ->> 'slot' = 'run' then d #> '{slots,career,career}' else d -> 'career' end $$;
create or replace function public.tops_fin_rank(f text) returns int language sql immutable set search_path = '' as $$
  select coalesce(array_position(array['G','L128','L64','L32','L16','QF','SF','F','W'], f), 0) $$;
-- a whole number out of a save, whatever is in the field (a save is the player's own data: junk in it never stops the archive)
create or replace function public.tops_int(x text) returns int language sql immutable set search_path = '' as $$
  select case when x ~ '^-?[0-9]{1,9}(\.[0-9]+)?$' then trunc(x::numeric)::int end $$;
create or replace function public.tops_s4_summary(d jsonb) returns jsonb language sql immutable set search_path = '' as $$
  with c as (select public.tops_s4_career(d) as car), k as (select car, car -> 'circuit' as c from c),
  hist as (select h from k, jsonb_array_elements(case when jsonb_typeof(k.c -> 'history') = 'array' then k.c -> 'history' else '[]'::jsonb end) h where jsonb_typeof(h) = 'object'),
  tit as (select t from k, jsonb_array_elements(case when jsonb_typeof(k.c -> 'titles') = 'array' then k.c -> 'titles' else '[]'::jsonb end) t where jsonb_typeof(t) = 'object'),
  wf as (select f from (select h ->> 'fin' as f from hist where h ->> 'id' = 'worlds' union all select t ->> 'finish' from tit where t ->> 'ev' = 'worlds') x
         where public.tops_fin_rank(f) > 0 order by public.tops_fin_rank(f) desc limit 1)
  select jsonb_strip_nulls(jsonb_build_object(
    'name', case when jsonb_typeof(d -> 'name') = 'string' then d ->> 'name' end,
    'level', least(greatest(coalesce(public.tops_int(k.c ->> 'level'), 0), 0), 6),
    'titles', (select count(*) from tit where t ->> 'finish' = 'W'),
    'worldsWon', (select count(*) from tit where t ->> 'finish' = 'W' and t ->> 'ev' = 'worlds'),
    'bestLeg', (select case when public.tops_int(k.car #>> '{best,leg}') between 9 and 98 then public.tops_int(k.car #>> '{best,leg}') end),
    'n180', coalesce(public.tops_int(k.car ->> 't180'), 0),
    'hf', nullif(coalesce(public.tops_int(k.car #>> '{best,hf}'), 0), 0),
    'wins', coalesce(public.tops_int(k.car ->> 'wins'), 0),
    'matches', coalesce(public.tops_int(k.car ->> 'wins'), 0) + coalesce(public.tops_int(k.car ->> 'losses'), 0),
    'worldsFurthest', (select f from wf),
    'events', (select count(*) from hist))) from k $$;
revoke all on function public.tops_s4_career(jsonb), public.tops_fin_rank(text), public.tops_int(text), public.tops_s4_summary(jsonb) from public, anon, authenticated;

-- THE STANDINGS, one rule used by the preview (live tables) and the archive (frozen tables). One row per player: everyone with a save that was played, joined to their
-- leaderboard row by the save's own leaderboard id, plus anyone on the leaderboard with no save. The SAVE decides level, titles, Worlds and matches; the leaderboard
-- row supplies averages (face = the player model they picked, so the wall can draw them), high checkout, trophies and the best leg it kept across careers. Missing = null, never 0. 'You' (the placeholder) is never a name.
-- ORDER: World Championships won, furthest level, furthest at the Worlds, titles, average, name. Row 1 is the season's champion.
create or replace function public.tops_s4_standings(p_saves regclass, p_players regclass)
returns table (rank int, pid text, name text, tier int, worlds text, worlds_won int, titles int, trophies int, trophy_ids text[], avg numeric, best_avg numeric, best_leg int, matches int, wins int, t180 int, hf int, n9 int, face text)
language plpgsql stable security definer set search_path = '' as $$
begin return query execute format($q$
  with s as (select x.user_id, x.data, public.tops_s4_summary(x.data) j from %s x),
  r as (
    select md5('u:' || s.user_id::text) pid, coalesce(nullif(pl.name, 'You'), nullif(nullif(s.j ->> 'name', ''), 'You')) nm, (s.j ->> 'level')::int lv, s.j ->> 'worldsFurthest' w, coalesce((s.j ->> 'worldsWon')::int, 0) ww, (s.j ->> 'titles')::int ti,
      pl.trophies tr, pl.trophy_ids tids, nullif(pl.avg, 0) av, nullif(pl.best_avg, 0) bav, least(pl.best_leg, (s.j ->> 'bestLeg')::int) leg,
      greatest(nullif((s.j ->> 'matches')::int, 0), pl.matches) m, case when coalesce((s.j ->> 'matches')::int, 0) >= coalesce(pl.matches, 0) then (s.j ->> 'wins')::int else pl.wins end wi,
      nullif(greatest(pl.t180, (s.j ->> 'n180')::int), 0) n180, nullif(greatest(pl.hf, (s.j ->> 'hf')::int), 0) hf, nullif(pl.n9, 0) n9, substring(s.data #>> '{vlook,me}' from '^[a-z]{2,12}$') face
    from s left join %s pl on pl.id::text = (s.data #>> '{lb,id}')
    where coalesce((s.j ->> 'events')::int, 0) > 0 or coalesce((s.j ->> 'matches')::int, 0) > 0 or coalesce(pl.matches, 0) > 0
    union all
    select md5('l:' || pl.id::text), nullif(pl.name, 'You'), pl.tier, null, 0, null, pl.trophies, pl.trophy_ids, nullif(pl.avg, 0), nullif(pl.best_avg, 0), pl.best_leg, pl.matches, pl.wins, nullif(pl.t180, 0), nullif(pl.hf, 0), nullif(pl.n9, 0), null
    from %s pl where pl.matches > 0 and not exists (select 1 from s where (s.data #>> '{lb,id}') = pl.id::text))
  select (row_number() over (order by r.ww desc, r.lv desc nulls last, public.tops_fin_rank(r.w) desc, r.ti desc nulls last, r.av desc nulls last, r.nm nulls last, r.pid))::int,
    r.pid, r.nm::text, r.lv, r.w, r.ww, r.ti, r.tr, r.tids, r.av::numeric(5,1), r.bav::numeric(5,1), r.leg, r.m, r.wi, r.n180, r.hf, r.n9, r.face from r $q$, p_saves, p_players, p_players);
end $$;
revoke all on function public.tops_s4_standings(regclass, regclass) from public, anon, authenticated;

-- your own frozen Season 4 summary (never the raw save) and the identity the new career starts with. 'unavailable' until migration A has made the archive.
-- The look comes without the looks that cards earned: those belong to the season that earned them.
create or replace function public.tops_s4_mine() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid(); d jsonb; o jsonb; r record; j jsonb;
begin
  if uid is null then return jsonb_build_object('status', 'signed out'); end if;
  if to_regclass('public.tops_saves_s4_final') is null then return jsonb_build_object('status', 'unavailable'); end if;
  execute 'select data from public.tops_saves_s4_final where user_id = $1' into d using uid;
  o := d;
  if o is null and to_regclass('public.tops_saves_s3_final') is not null then execute 'select data from public.tops_saves_s3_final where user_id = $1' into o using uid; end if;   -- sat Season 4 out: still the same player
  j := jsonb_build_object('status', case when d is null then 'none' else 'found' end);
  if jsonb_typeof(o) = 'object' then j := j || jsonb_build_object('identity', jsonb_strip_nulls(jsonb_build_object('name', o -> 'name', 'lb', o -> 'lb', 'vlook', o -> 'vlook',
    'look', case when jsonb_typeof(o -> 'look') = 'object' then (o -> 'look') - 'wear' - 'cel' - 'tkit' - 'title' end))); end if;
  if d is null then return j; end if;
  execute 'select h.rank, h.pid, (select count(*) from public.tops_hof_s4) n from public.tops_hof_s4 h where h.pid = $1' into r using md5('u:' || uid::text);
  return j || jsonb_build_object('summary', public.tops_s4_summary(d) || jsonb_strip_nulls(jsonb_build_object('rank', r.rank, 'of', r.n, 'pid', r.pid)));
end $$;

-- ---------- what the server accepts ----------
-- a save the game can load (Season 4's rules: public.tops_s4_circuit_bad), and never a Season 4 save
create or replace function public.tops_s5_save_ok(p jsonb) returns text language plpgsql immutable set search_path = '' as $$
declare c jsonb := p -> 'career'; k jsonb; pk jsonb := p #> '{slots,career,career,circuit}';
begin
  if p is null or jsonb_typeof(p) <> 'object' then return 'not an object'; end if;
  if octet_length(p::text) > 1500000 then return 'too big'; end if;
  if p ? 'schema4' or p ? 'born4' then return 'a Season 4 save'; end if;                            -- last season's career never becomes this season's
  if coalesce(p ->> 'schema5', '') <> '1' then return 'schema'; end if;
  if jsonb_typeof(p -> 'composure') is distinct from 'number' then return 'composure'; end if;      -- game4 loads a save only with a number here
  if coalesce(p ->> 'season', '') <> '1' then return 'season'; end if;                              -- the game's own save stamp (SEASON = 1); Season 5 is schema5
  if jsonb_typeof(p -> 'look') is distinct from 'object' then return 'look'; end if;
  if p ? 'name' and jsonb_typeof(p -> 'name') not in ('string', 'null') then return 'name'; end if;
  if p ? 'slots' and jsonb_typeof(p -> 'slots') <> 'object' then return 'slots'; end if;
  if pk is not null and jsonb_typeof(pk) <> 'null' and public.tops_s4_circuit_bad(pk) is not null then return 'parked ' || public.tops_s4_circuit_bad(pk); end if;   -- a run's parked career
  if c is null or jsonb_typeof(c) = 'null' then return null; end if;                                -- no career yet (a fresh save) is fine
  if jsonb_typeof(c) <> 'object' then return 'career'; end if;
  k := c -> 'circuit';
  if k is null or jsonb_typeof(k) = 'null' then return null; end if;
  return public.tops_s4_circuit_bad(k);
end $$;
revoke all on function public.tops_s5_save_ok(jsonb) from public, anon, authenticated;

-- a seed is acceptable: 'archive' / 'none' = a brand-new career; 'guest' (started signed out) and 'offline' (started before the server answered) may have progress
create or replace function public.tops_s5_seed_ok(p jsonb, p_uid uuid) returns text language plpgsql stable security definer set search_path = '' as $$
declare kind text := p #>> '{born5,from}'; has_s4 boolean := false;
begin
  if p is null or jsonb_typeof(p) <> 'object' then return 'not an object'; end if;
  if octet_length(p::text) > 1500000 then return 'too big'; end if;
  if p ? 'schema4' or p ? 'born4' then return 'a Season 4 save'; end if;
  if coalesce(p ->> 'schema5', '') <> '1' then return 'schema'; end if;
  if kind is null or kind not in ('archive', 'none', 'guest', 'offline') then return 'born5'; end if;
  if to_regclass('public.tops_saves_s4_final') is null then return 'Season 4 is not archived'; end if;
  if kind in ('guest', 'offline') then return null; end if;
  execute 'select exists (select 1 from public.tops_saves_s4_final where user_id = $1)' into has_s4 using p_uid;
  if kind = 'none' and has_s4 then return 'none for an account with a Season 4 career'; end if;
  if kind = 'archive' and not has_s4 then return 'archive for an account without one'; end if;
  if coalesce(jsonb_array_length(case when jsonb_typeof(p #> '{career,circuit,history}') = 'array' then p #> '{career,circuit,history}' end), 0) > 0
     or coalesce(jsonb_array_length(case when jsonb_typeof(p #> '{career,circuit,titles}') = 'array' then p #> '{career,circuit,titles}' end), 0) > 0
     or coalesce(public.tops_int(p #>> '{career,circuit,level}'), 0) <> 0 then return 'not a fresh career'; end if;
  return null;
end $$;
revoke all on function public.tops_s5_seed_ok(jsonb, uuid) from public, anon, authenticated;

create or replace function public.tops_s5_wipes(stored jsonb, incoming jsonb, base bigint) returns text language plpgsql immutable set search_path = '' as $$
declare a jsonb := public.tops_s4_circuit(stored); b jsonb := public.tops_s4_circuit(incoming);
begin
  if a is null or jsonb_typeof(a) <> 'object' then return null; end if;          -- nothing started yet: a fresh save may follow
  if nullif(incoming ->> 'reset5', '')::bigint = base then return null; end if;   -- a deliberate new career
  if b is null or jsonb_typeof(b) <> 'object' then return 'the career would be lost'; end if;
  if public.tops_s4_circuit_bad(b) is not null then return 'incomplete career: ' || public.tops_s4_circuit_bad(b); end if;
  return null;
end $$;
revoke all on function public.tops_s5_wipes(jsonb, jsonb, bigint) from public, anon, authenticated;

create or replace function public.tops_init5(p_seed jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); st text; bad text; r record; made boolean := false; mine jsonb;
begin
  if uid is null then return jsonb_build_object('ok', false, 'err', 'signed out'); end if;
  if (p_seed ->> 'owner') is distinct from uid::text then return jsonb_build_object('ok', false, 'err', 'wrong account'); end if;   -- a seed made for another account (an auth change mid-request)
  p_seed := p_seed - 'owner';
  st := public.tops_s5_open();
  if st is distinct from 'S5_ACTIVE' then return jsonb_build_object('ok', false, 'err', case when st = 'S5_PAUSED' then 'paused' else 'not open' end, 'state', st); end if;
  select s.sv, s.data into r from public.tops_saves_s5 s where s.user_id = uid;
  if found then return jsonb_build_object('ok', true, 'created', false, 'sv', r.sv, 'data', r.data); end if;   -- a retry or a racing device: the save that exists
  bad := coalesce(public.tops_s5_seed_ok(p_seed, uid), public.tops_s5_save_ok(p_seed));
  if bad is not null then return jsonb_build_object('ok', false, 'err', 'bad seed', 'why', bad); end if;
  -- last season's summary is always the server's own (the frozen archive), whatever kind of career this is and whatever the client sent
  p_seed := p_seed - 's4sum'; mine := public.tops_s4_mine();
  if mine ->> 'status' = 'found' then p_seed := jsonb_set(p_seed, '{s4sum}', mine -> 'summary'); end if;
  insert into public.tops_saves_s5 (user_id, data, sv) values (uid, jsonb_set(p_seed - 'base', '{sv}', '1'::jsonb), 1)
    on conflict (user_id) do nothing returning true into made;
  select s.sv, s.data into r from public.tops_saves_s5 s where s.user_id = uid;
  return jsonb_build_object('ok', true, 'created', coalesce(made, false), 'sv', r.sv, 'data', r.data);
end $$;

create or replace function public.tops_save5_put(p_data jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); st text; base bigint; nv bigint; r record; bad text;
begin
  if uid is null then return jsonb_build_object('ok', false, 'err', 'signed out'); end if;
  st := public.tops_s5_open();
  if st is distinct from 'S5_ACTIVE' then return jsonb_build_object('ok', false, 'err', case when st = 'S5_PAUSED' then 'paused' else 'not open' end, 'state', st); end if;
  if (p_data ->> 'owner') is distinct from uid::text then return jsonb_build_object('ok', false, 'err', 'wrong account'); end if;   -- another account's career, sent after an auth change
  bad := public.tops_s5_save_ok(p_data);
  if bad is not null then return jsonb_build_object('ok', false, 'err', 'bad save', 'why', bad); end if;
  base := nullif(p_data ->> 'base', '')::bigint;
  if base is null then return jsonb_build_object('ok', false, 'err', 'no base'); end if;
  select s.data into r from public.tops_saves_s5 s where s.user_id = uid and s.sv = base;
  if found then bad := public.tops_s5_wipes(r.data, p_data, base); if bad is not null then return jsonb_build_object('ok', false, 'err', 'bad save', 'why', bad); end if; end if;
  -- the server's own fields stay the server's: the Season 4 summary and the birth stamp are carried from the stored save, whatever was sent
  update public.tops_saves_s5 s set sv = s.sv + 1,
      data = jsonb_set((p_data - 'base' - 'owner' - 'reset5' - 's4sum' - 'born5') || jsonb_strip_nulls(jsonb_build_object('s4sum', s.data -> 's4sum', 'born5', s.data -> 'born5')), '{sv}', to_jsonb(s.sv + 1)),
      updated_at = now()
    where s.user_id = uid and s.sv = base returning s.sv into nv;
  if nv is not null then return jsonb_build_object('ok', true, 'sv', nv); end if;
  select s.sv, s.data into r from public.tops_saves_s5 s where s.user_id = uid;
  if not found then return jsonb_build_object('ok', false, 'err', 'no save'); end if;
  return jsonb_build_object('ok', false, 'err', 'stale', 'sv', r.sv, 'data', r.data);
end $$;

-- a rejected save is kept (also while paused, so a pause never costs progress); 200 open per account, then 'full' (the client keeps it locally)
create or replace function public.tops_s5_conflict_put(p_data jsonb, p_reason text default null, p_server_sv bigint default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); st text; n int; nid bigint;
begin
  if uid is null then return jsonb_build_object('ok', false, 'err', 'signed out'); end if;
  select s.state into st from public.tops_season s where s.id = 1;
  if st is null or st not in ('S5_ACTIVE', 'S5_PAUSED') then return jsonb_build_object('ok', false, 'err', 'not open', 'state', st); end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 1500000 then return jsonb_build_object('ok', false, 'err', 'bad save'); end if;
  if (p_data ->> 'owner') is distinct from uid::text then return jsonb_build_object('ok', false, 'err', 'wrong account'); end if;
  perform pg_advisory_xact_lock(hashtextextended('tops_s5_conflict:' || uid::text, 0));   -- one at a time per player, so the limit holds
  select count(*) into n from public.tops_s5_conflict c where c.user_id = uid and c.resolved_at is null;
  if n >= 200 then return jsonb_build_object('ok', false, 'err', 'full'); end if;
  insert into public.tops_s5_conflict (user_id, reason, server_sv, data) values (uid, left(p_reason, 80), p_server_sv, p_data) returning id into nid;
  return jsonb_build_object('ok', true, 'id', nid);
end $$;

create or replace function public.tops_s4_late_put(p_data jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); st text; n int;
begin
  if uid is null then return jsonb_build_object('ok', false, 'err', 'signed out'); end if;
  select s.state into st from public.tops_season s where s.id = 1;
  if st is null or st not in ('S5_ACTIVE', 'S5_PAUSED') then return jsonb_build_object('ok', false, 'err', 'not open', 'state', st); end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 1500000 then return jsonb_build_object('ok', false, 'err', 'bad save'); end if;
  if (p_data ->> 'owner') is distinct from uid::text then return jsonb_build_object('ok', false, 'err', 'wrong account'); end if;
  perform pg_advisory_xact_lock(hashtextextended('tops_s4_late:' || uid::text, 0));   -- one at a time per player: two tabs, or a retry after a lost reply, never make two
  if exists (select 1 from public.tops_s4_late l where l.user_id = uid and l.data = p_data - 'owner') then return jsonb_build_object('ok', true, 'had', true); end if;
  update public.tops_s4_late l set data = p_data - 'owner', at = now() where l.user_id = uid and l.data ->> 'lateId' = nullif(p_data ->> 'lateId', '');   -- the same phone again (an old tab played on): its newest career, one row
  if found then return jsonb_build_object('ok', true, 'newer', true); end if;
  select count(*) into n from public.tops_s4_late l where l.user_id = uid;
  if n >= 5 then return jsonb_build_object('ok', false, 'err', 'full'); end if;   -- one per phone; five phones is plenty
  insert into public.tops_s4_late (user_id, data) values (uid, p_data - 'owner');
  return jsonb_build_object('ok', true);
end $$;

-- ---------- the Season 5 leaderboard (open only in S5_ACTIVE) ----------
create table if not exists public.tops_players_s5 (id uuid primary key, token text not null, name text not null, tier int not null default 0, matches int not null default 0,
  wins int not null default 0, avg numeric not null default 0, best_avg numeric not null default 0, best_leg int, t180 int not null default 0, hf int not null default 0,
  updated_at timestamptz not null default now(), season_avg numeric, title text, n9 int, best_leg_at timestamptz, trophies int, trophy_ids text[]);
alter table public.tops_players_s5 enable row level security;
drop policy if exists tops_s5_read on public.tops_players_s5;
create policy tops_s5_read on public.tops_players_s5 for select using (true);
revoke all on public.tops_players_s5 from anon, authenticated;
-- players read the board, never the secret token
grant select (id, name, tier, matches, wins, avg, best_avg, best_leg, best_leg_at, t180, hf, season_avg, title, n9, updated_at, trophies, trophy_ids) on public.tops_players_s5 to anon, authenticated;

create or replace function public.tops_upsert5(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid := (p->>'id')::uuid; v_token text := left(coalesce(p->>'token',''),64); v_existing text; v_leg int := nullif((p->>'best_leg')::int,0); st text;
  v_tr int := case when (p->>'trophies') ~ '^[0-9]{1,6}$' then least((p->>'trophies')::int,200) else null end; v_ids text[];
begin
  st := public.tops_s5_open(); if st is distinct from 'S5_ACTIVE' then raise exception 'season %', coalesce(st, '?'); end if;
  if v_id is null or length(v_token) < 16 then raise exception 'bad id or token'; end if;
  select pl.token into v_existing from public.tops_players_s5 pl where pl.id = v_id;
  if v_existing is distinct from v_token and v_existing is not null then raise exception 'token mismatch'; end if;
  if v_leg is not null and (v_leg < 9 or v_leg > 200) then v_leg := null; end if;
  if jsonb_typeof(p->'trophy_ids') = 'array' and jsonb_array_length(p->'trophy_ids') > 0 then
    select array_agg(left(x, 32)) into v_ids from (select x from jsonb_array_elements_text(p->'trophy_ids') with ordinality a(x, o) order by o limit 3) s;
  end if;
  insert into public.tops_players_s5 as t (id, token, name, tier, matches, wins, avg, best_avg, best_leg, best_leg_at, t180, hf, season_avg, title, n9, trophies, trophy_ids, updated_at)
  values (v_id, v_token, left(coalesce(p->>'name','You'),20), least(greatest(coalesce((p->>'tier')::int,0),0),6),
    greatest(coalesce((p->>'matches')::int,0),0), greatest(coalesce((p->>'wins')::int,0),0),
    least(greatest(coalesce((p->>'avg')::numeric,0),0),180), least(greatest(coalesce((p->>'best_avg')::numeric,0),0),180),
    v_leg, case when v_leg is not null then now() end,
    greatest(coalesce((p->>'t180')::int,0),0), least(greatest(coalesce((p->>'hf')::int,0),0),170),
    least(greatest(coalesce((p->>'season_avg')::numeric,0),0),180), left(coalesce(p->>'title',''),32),
    least(greatest(coalesce((p->>'n9')::int,0),0),9), v_tr, v_ids, now())
  on conflict (id) do update set
    name = excluded.name, tier = excluded.tier, matches = excluded.matches, wins = excluded.wins, avg = excluded.avg, best_avg = excluded.best_avg,
    best_leg = case when excluded.best_leg is not null and (t.best_leg is null or excluded.best_leg < t.best_leg) then excluded.best_leg else t.best_leg end,
    best_leg_at = case when excluded.best_leg is not null and (t.best_leg is null or excluded.best_leg < t.best_leg) then now() else t.best_leg_at end,
    t180 = excluded.t180, hf = excluded.hf, season_avg = excluded.season_avg, title = excluded.title,
    n9 = greatest(coalesce(t.n9,0), excluded.n9),
    trophies = case when v_tr is not null then v_tr else t.trophies end,   -- an older page that does not send them leaves them alone
    trophy_ids = case when v_ids is not null then v_ids else t.trophy_ids end, updated_at = now()
    where t.token = excluded.token;   -- asked again in the write itself: two first posts at once with different tokens can't both win
  if not found then raise exception 'token mismatch'; end if;
end $$;

create or replace view public.tops_bestleg_s5 as select name, best_leg as darts, best_leg_at as at, rank() over (order by best_leg) as rk
  from public.tops_players_s5 where best_leg is not null order by best_leg, best_leg_at;
revoke all on public.tops_bestleg_s5 from anon, authenticated; grant select on public.tops_bestleg_s5 to anon, authenticated;

-- ---------- friend results: each match belongs to the season it was played in ----------
-- THE MATCH decides, not the clock and not the page that happens to send it: the game writes the season into fmt.sn when the match is made. 4 is stored as Season 4 whoever sends it (a phone can hold a result for days).
-- 5 is taken from a Season 5 page only, while Season 5 is open. A match that says nothing belongs to the season of the page. While a season is paused nothing is taken: the phone keeps the result and sends it later.
-- The same match (fmt.mid) twice in one season is kept once, without an error. Rows before this file have season null until A marks them.
-- Season 5 pages read the view; it shows Season 5 only, so the head-to-heads start at 0-0. security_invoker: the table's own row rules hold for whoever reads it.
create or replace function public.tops_mp_season() returns trigger language plpgsql security definer set search_path = '' as $$
declare pg int := public.tops_page_season(); st text; sn int := case new.fmt ->> 'sn' when '4' then 4 when '5' then 5 end; mid text := nullif(new.fmt ->> 'mid', '');
begin
  if pg is null then return new; end if;   -- not a web request
  st := public.tops_s5_open(); sn := coalesce(sn, pg);
  if st like '%\_PAUSED' then raise exception 'season paused' using errcode = 'P0001'; end if;
  if sn = 5 and not (pg = 5 and coalesce(st, '') = 'S5_ACTIVE') then raise exception 'season closed' using errcode = 'P0001'; end if;
  if mid is not null then
    perform pg_advisory_xact_lock(hashtextextended('tops_mp:' || sn || ':' || mid, 0));   -- two phones send the same match at once
    if exists (select 1 from public.tops_mp_results r where coalesce(r.season, 4) = sn and r.fmt ->> 'mid' = mid) then return null; end if;
  end if;
  new.season := sn; return new;
end $$;
revoke all on function public.tops_mp_season() from public, anon, authenticated;
do $$ declare r text; begin
  if to_regclass('public.tops_mp_results') is not null then
    alter table public.tops_mp_results add column if not exists season int;
    drop trigger if exists tops_mp_results_season on public.tops_mp_results;
    create trigger tops_mp_results_season before insert on public.tops_mp_results for each row execute function public.tops_mp_season();
    create or replace view public.tops_mp_results_s5 with (security_invoker = true) as select created_at, players, winner, fmt from public.tops_mp_results where season = 5;
    revoke all on public.tops_mp_results_s5 from anon, authenticated;
    foreach r in array array['anon', 'authenticated'] loop   -- exactly who could read the results before
      if has_any_column_privilege(r, 'public.tops_mp_results', 'select') then
        execute format('grant select on public.tops_mp_results_s5 to %I', r); execute format('grant select (season) on public.tops_mp_results to %I', r); end if; end loop;
  end if;
end $$;

-- ---------- which season is open: the one thing a page asks before it decides (tc/s5/pick.js). One word, no player data ----------
create or replace function public.tops_season_now() returns text language sql stable security definer set search_path = '' as $$ select s.state from public.tops_season s where s.id = 1 $$;
revoke all on function public.tops_season_now() from public, anon, authenticated; grant execute on function public.tops_season_now() to anon, authenticated;

-- ---------- execute rights: nothing for public by default ----------
revoke all on function public.tops_init5(jsonb), public.tops_save5_put(jsonb), public.tops_s5_conflict_put(jsonb, text, bigint), public.tops_s4_mine(), public.tops_s4_late_put(jsonb),
  public.tops_upsert5(jsonb) from public, anon, authenticated;
grant execute on function public.tops_init5(jsonb), public.tops_save5_put(jsonb), public.tops_s5_conflict_put(jsonb, text, bigint), public.tops_s4_mine(), public.tops_s4_late_put(jsonb) to authenticated;
grant execute on function public.tops_upsert5(jsonb) to anon, authenticated;   -- guarded by its token, as every season

commit;
