-- SEASON 4 LAUNCH · MIGRATION B: the season switch and the Season 4 save namespace (Career, wip/s4/launch-plan.md §1-2).
-- Additive and inert: it creates new objects only, changes nothing Season 3 uses, and every Season 4 write refuses until the season
-- switch says S4_ACTIVE. Safe to apply ahead of launch. PRODUCTION: Producer first, then Hayden's OK. Idempotent (re-runnable).
--
-- Contracts (the client in tc/rollover.js relies on these):
--   tops_season                  one row: S3_ACTIVE | MAINTENANCE | S4_ACTIVE | S4_PAUSED (anyone can read it; only the owner changes it)
--   tops_init4(seed)             the account's one S4 save, created atomically; returns the save that exists (a racing device's too)
--   tops_save4_put(data)         compare-and-set on data.base; the SERVER advances sv (+1) and writes it into the JSON; stale -> the server save
--   tops_s4_conflict_put(...)    keeps a rejected save (own rows, insert only, never auto-deleted)
--   tops_s3_mine()               your own frozen Season 3 summary + identity: {status: found|none|unavailable, summary, identity}
--   tops_upsert4(p) + tops_players_s4 + tops_bestleg_s4: the Season 4 leaderboard, as Season 3's
-- Every function: security definer, search_path empty, fully qualified names, a null auth.uid() refused, ownership from auth.uid() only.

begin;

-- ---------- the season switch ----------
create table if not exists public.tops_season (
  id int primary key default 1 check (id = 1),
  state text not null check (state in ('S3_ACTIVE', 'MAINTENANCE', 'S4_ACTIVE', 'S4_PAUSED')),
  changed_at timestamptz not null default now(),
  note text);
insert into public.tops_season (id, state, note) values (1, 'S3_ACTIVE', 'migration B') on conflict (id) do nothing;
alter table public.tops_season enable row level security;
drop policy if exists tops_season_read on public.tops_season;
create policy tops_season_read on public.tops_season for select using (true);
revoke all on public.tops_season from anon, authenticated;
grant select on public.tops_season to anon, authenticated;
create table if not exists public.tops_season_log (at timestamptz not null default now(), from_state text, to_state text, note text, by_role text default current_user);
alter table public.tops_season_log enable row level security;
revoke all on public.tops_season_log from anon, authenticated;

-- the owner flips the switch. The row lock (for update) waits for any Season 4 write holding its share lock, so a save commits before a
-- pause or is refused after it, never in between. Allowed moves only (S3_ACTIVE -> MAINTENANCE is migration A's own step).
create or replace function public.tops_season_set(p_state text, p_note text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare cur text;
begin
  select s.state into cur from public.tops_season s where s.id = 1 for update;
  if not ((cur = 'MAINTENANCE' and p_state = 'S4_ACTIVE') or (cur = 'S4_ACTIVE' and p_state = 'S4_PAUSED') or (cur = 'S4_PAUSED' and p_state = 'S4_ACTIVE')) then
    raise exception 'tops_season: % -> % is not allowed', cur, p_state; end if;
  if p_state = 'S4_ACTIVE' and to_regclass('public.tops_saves_s3_final') is null then raise exception 'tops_season: Season 3 is not archived'; end if;
  update public.tops_season set state = p_state, changed_at = now(), note = p_note where id = 1;
  insert into public.tops_season_log (from_state, to_state, note) values (cur, p_state, p_note);
  return jsonb_build_object('ok', true, 'from', cur, 'to', p_state);
end $$;
revoke all on function public.tops_season_set(text, text) from public, anon, authenticated;

-- a Season 4 write may go ahead only in S4_ACTIVE; the share lock serialises it against the switch (see tops_season_set)
create or replace function public.tops_s4_open() returns text language plpgsql security definer set search_path = '' as $$
declare st text;
begin
  select s.state into st from public.tops_season s where s.id = 1 for share;
  return st;
end $$;
revoke all on function public.tops_s4_open() from public, anon, authenticated;

-- ---------- the Season 4 save ----------
create table if not exists public.tops_saves_s4 (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  sv bigint not null check (sv >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());
alter table public.tops_saves_s4 enable row level security;
drop policy if exists tops_saves_s4_own_select on public.tops_saves_s4;
create policy tops_saves_s4_own_select on public.tops_saves_s4 for select using ((select auth.uid()) = user_id);
revoke all on public.tops_saves_s4 from anon, authenticated;
grant select on public.tops_saves_s4 to authenticated;      -- read your own (RLS); every write goes through the functions

create table if not exists public.tops_s4_conflict (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now(),
  reason text,
  server_sv bigint,
  data jsonb not null,
  resolved_at timestamptz);
alter table public.tops_s4_conflict enable row level security;
drop policy if exists tops_s4_conflict_own_select on public.tops_s4_conflict;
create policy tops_s4_conflict_own_select on public.tops_s4_conflict for select using ((select auth.uid()) = user_id);
revoke all on public.tops_s4_conflict from anon, authenticated;
grant select on public.tops_s4_conflict to authenticated;
revoke all on sequence public.tops_s4_conflict_id_seq from anon, authenticated;

-- Season 4-only events (tc/circuit.js s4:true): their wins are never Season 3 titles, and having them marks test play (mixed)
create or replace function public.tops_s4_only_events() returns text[] language sql immutable set search_path = '' as $$
  select array['pub_killer','pub_cricket','pl_night','pl_playoffs','wc_pairs','pt_floor','pt_euro','grand_slam']::text[] $$;

-- a Season 3 save -> its summary (tc/living.js s3Summary, with titles limited to Season 3 events and the test-play markers)
create or replace function public.tops_s3_summary(d jsonb) returns jsonb language sql immutable set search_path = '' as $$
  with k as (select d #> '{career,circuit}' as c, d -> 'career' as car),
  hist as (select h from k, jsonb_array_elements(coalesce(k.c -> 'history', '[]'::jsonb)) h),
  tit as (select t from k, jsonb_array_elements(case when jsonb_typeof(k.c -> 'titles') = 'array' then k.c -> 'titles' else '[]'::jsonb end) t),
  wf as (select h ->> 'fin' as fin from hist where h ->> 'id' = 'worlds'
         order by array_position(array['G','L128','L64','L32','L16','QF','SF','F','W'], h ->> 'fin') desc nulls last limit 1)
  select jsonb_strip_nulls(jsonb_build_object(
    'name', d ->> 'name',
    'level', coalesce((k.c ->> 'level')::int, 0),
    'titles', (select count(*) from tit where t ->> 'finish' = 'W' and coalesce((t ->> 'season')::int, 3) = 3 and not ((t ->> 'ev') = any (public.tops_s4_only_events()))),
    'bestLeg', (select case when (k.car #>> '{best,leg}')::numeric > 0 and (k.car #>> '{best,leg}')::numeric < 99 then (k.car #>> '{best,leg}')::int end),
    'n180', coalesce((k.car ->> 't180')::int, 0),
    'worldsFurthest', (select fin from wf),
    'events', (select count(*) from hist),
    'mixed', (exists (select 1 from hist where (h ->> 'id') = any (public.tops_s4_only_events()))
              or exists (select 1 from tit where (t ->> 'ev') = any (public.tops_s4_only_events()))
              or (k.car -> 'home') is not null or (k.c -> 'pl') is not null or (d -> 's4') is not null)))
  from k $$;

-- a seed is acceptable: a Season 4 save object, not too big; 'fresh' = a brand-new career (no history, no titles, level 0);
-- 'guest' = a career started offline, accepted only for an account with no Season 3 archive (a genuinely new player)
create or replace function public.tops_s4_seed_ok(p jsonb, p_uid uuid) returns text language plpgsql stable security definer set search_path = '' as $$
declare kind text := p #>> '{born4,from}'; has_s3 boolean := false;
begin
  if p is null or jsonb_typeof(p) <> 'object' then return 'not an object'; end if;
  if octet_length(p::text) > 1500000 then return 'too big'; end if;
  if coalesce(p ->> 'schema4', '') <> '1' then return 'schema'; end if;
  if kind is null or kind not in ('archive', 'none', 'guest') then return 'born4'; end if;
  if to_regclass('public.tops_saves_s3_final') is not null then
    execute 'select exists (select 1 from public.tops_saves_s3_final where user_id = $1)' into has_s3 using p_uid; end if;
  if kind = 'guest' then
    if has_s3 then return 'guest seed for an account with a Season 3 career'; end if;
    return null; end if;
  if kind = 'none' and has_s3 then return 'none for an account with a Season 3 career'; end if;
  if kind = 'archive' and not has_s3 then return 'archive for an account without one'; end if;
  if coalesce(jsonb_array_length(case when jsonb_typeof(p #> '{career,circuit,history}') = 'array' then p #> '{career,circuit,history}' end), 0) > 0
     or coalesce(jsonb_array_length(case when jsonb_typeof(p #> '{career,circuit,titles}') = 'array' then p #> '{career,circuit,titles}' end), 0) > 0
     or coalesce((p #>> '{career,circuit,level}')::int, 0) <> 0 then return 'not a fresh career'; end if;
  return null;
end $$;
revoke all on function public.tops_s4_seed_ok(jsonb, uuid) from public, anon, authenticated;

-- a save the game can load (ChatGPT impl r1 P1-5): the shape every Season 4 save has, so a truncated or wrong payload can't replace a
-- career. Not every dart or trophy: the fields the game needs to load and the Circuit's spine. null = fine, else why not.
-- a Circuit the game can carry on from: level 0-6, week >= 1, a numeric bank, a history array. null = fine, else why not
create or replace function public.tops_s4_circuit_bad(k jsonb) returns text language plpgsql immutable set search_path = '' as $$
begin
  if k is null or jsonb_typeof(k) <> 'object' then return 'no circuit'; end if;
  if jsonb_typeof(k -> 'level') is distinct from 'number' or (k ->> 'level')::numeric not between 0 and 6 or (k ->> 'level')::numeric <> trunc((k ->> 'level')::numeric) then return 'circuit.level'; end if;
  if jsonb_typeof(k -> 'week') is distinct from 'number' or (k ->> 'week')::numeric < 1 or (k ->> 'week')::numeric <> trunc((k ->> 'week')::numeric) then return 'circuit.week'; end if;
  if jsonb_typeof(k -> 'bank') is distinct from 'number' then return 'circuit.bank'; end if;
  if jsonb_typeof(k -> 'history') is distinct from 'array' then return 'circuit.history'; end if;
  return null;
end $$;
revoke all on function public.tops_s4_circuit_bad(jsonb) from public, anon, authenticated;

create or replace function public.tops_s4_save_ok(p jsonb) returns text language plpgsql immutable set search_path = '' as $$
declare c jsonb := p -> 'career'; k jsonb; pk jsonb := p #> '{slots,career,career,circuit}';
begin
  if p is null or jsonb_typeof(p) <> 'object' then return 'not an object'; end if;
  if octet_length(p::text) > 1500000 then return 'too big'; end if;
  if coalesce(p ->> 'schema4', '') <> '1' then return 'schema'; end if;
  if jsonb_typeof(p -> 'composure') is distinct from 'number' then return 'composure'; end if;      -- game4 loads a save only with a number here
  if coalesce(p ->> 'season', '') <> '1' then return 'season'; end if;                              -- the game's own save stamp (SEASON = 1); Season 4 is schema4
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
revoke all on function public.tops_s4_save_ok(jsonb) from public, anon, authenticated;

-- the main career's Circuit (a run, save.slot 'run', parks the career in slots.career), and whether a save would wipe it (ChatGPT impl r2
-- P1-4, r3): ANY stored Circuit (history or not: an entry fee paid, kit bought, a bet open are progress too) may only be replaced by a
-- complete Circuit, or by anything when the player deliberately started a new career (the client's reset4 = the base it's replacing)
create or replace function public.tops_s4_circuit(d jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select case when d ->> 'slot' = 'run' then d #> '{slots,career,career,circuit}' else d #> '{career,circuit}' end $$;
create or replace function public.tops_s4_wipes(stored jsonb, incoming jsonb, base bigint) returns text language plpgsql immutable set search_path = '' as $$
declare a jsonb := public.tops_s4_circuit(stored); b jsonb := public.tops_s4_circuit(incoming);
begin
  if a is null or jsonb_typeof(a) <> 'object' then return null; end if;          -- nothing started yet: a fresh save may follow
  if nullif(incoming ->> 'reset4', '')::bigint = base then return null; end if;   -- a deliberate new career
  if b is null or jsonb_typeof(b) <> 'object' then return 'the career would be lost'; end if;
  if public.tops_s4_circuit_bad(b) is not null then return 'incomplete career: ' || public.tops_s4_circuit_bad(b); end if;
  return null;
end $$;
revoke all on function public.tops_s4_circuit(jsonb), public.tops_s4_wipes(jsonb, jsonb, bigint) from public, anon, authenticated;

create or replace function public.tops_init4(p_seed jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); st text; bad text; r record; made boolean := false;
begin
  if uid is null then return jsonb_build_object('ok', false, 'err', 'signed out'); end if;
  if (p_seed ->> 'owner') is distinct from uid::text then return jsonb_build_object('ok', false, 'err', 'wrong account'); end if;   -- a seed made for another account (an auth change mid-request)
  p_seed := p_seed - 'owner';
  st := public.tops_s4_open();
  if st is distinct from 'S4_ACTIVE' then return jsonb_build_object('ok', false, 'err', case when st = 'S4_PAUSED' then 'paused' else 'not open' end, 'state', st); end if;
  select s.sv, s.data into r from public.tops_saves_s4 s where s.user_id = uid;
  if found then return jsonb_build_object('ok', true, 'created', false, 'sv', r.sv, 'data', r.data); end if;   -- a retry or a racing device: the save that exists
  bad := coalesce(public.tops_s4_seed_ok(p_seed, uid), public.tops_s4_save_ok(p_seed));
  if bad is not null then return jsonb_build_object('ok', false, 'err', 'bad seed', 'why', bad); end if;
  -- the Season 3 summary in a seed is always the server's own (the frozen archive), never what the client sent
  if p_seed #>> '{born4,from}' = 'archive' then p_seed := jsonb_set(p_seed, '{s3sum}', public.tops_s3_mine() -> 'summary'); else p_seed := p_seed - 's3sum'; end if;
  insert into public.tops_saves_s4 (user_id, data, sv) values (uid, jsonb_set(p_seed - 'base', '{sv}', '1'::jsonb), 1)
    on conflict (user_id) do nothing returning true into made;
  select s.sv, s.data into r from public.tops_saves_s4 s where s.user_id = uid;
  return jsonb_build_object('ok', true, 'created', coalesce(made, false), 'sv', r.sv, 'data', r.data);
end $$;

create or replace function public.tops_save4_put(p_data jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); st text; base bigint; nv bigint; r record; bad text;
begin
  if uid is null then return jsonb_build_object('ok', false, 'err', 'signed out'); end if;
  st := public.tops_s4_open();
  if st is distinct from 'S4_ACTIVE' then return jsonb_build_object('ok', false, 'err', case when st = 'S4_PAUSED' then 'paused' else 'not open' end, 'state', st); end if;
  if (p_data ->> 'owner') is distinct from uid::text then return jsonb_build_object('ok', false, 'err', 'wrong account'); end if;   -- another account's career, sent after an auth change
  bad := public.tops_s4_save_ok(p_data);
  if bad is not null then return jsonb_build_object('ok', false, 'err', 'bad save', 'why', bad); end if;
  base := nullif(p_data ->> 'base', '')::bigint;
  if base is null then return jsonb_build_object('ok', false, 'err', 'no base'); end if;
  select s.data into r from public.tops_saves_s4 s where s.user_id = uid and s.sv = base;
  if found then bad := public.tops_s4_wipes(r.data, p_data, base); if bad is not null then return jsonb_build_object('ok', false, 'err', 'bad save', 'why', bad); end if; end if;
  -- the server's own fields stay the server's: the Season 3 summary and the birth stamp are carried from the stored save, whatever was sent
  update public.tops_saves_s4 s set sv = s.sv + 1,
      data = jsonb_set((p_data - 'base' - 'owner' - 'reset4' - 's3sum' - 'born4') || jsonb_strip_nulls(jsonb_build_object('s3sum', s.data -> 's3sum', 'born4', s.data -> 'born4')), '{sv}', to_jsonb(s.sv + 1)),
      updated_at = now()
    where s.user_id = uid and s.sv = base returning s.sv into nv;
  if nv is not null then return jsonb_build_object('ok', true, 'sv', nv); end if;
  select s.sv, s.data into r from public.tops_saves_s4 s where s.user_id = uid;
  if not found then return jsonb_build_object('ok', false, 'err', 'no save'); end if;
  return jsonb_build_object('ok', false, 'err', 'stale', 'sv', r.sv, 'data', r.data);
end $$;

-- a rejected save is kept (also while paused, so a pause never costs progress); 200 open per account, then 'full' (the client keeps it locally)
create or replace function public.tops_s4_conflict_put(p_data jsonb, p_reason text default null, p_server_sv bigint default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); st text; n int; nid bigint;
begin
  if uid is null then return jsonb_build_object('ok', false, 'err', 'signed out'); end if;
  select s.state into st from public.tops_season s where s.id = 1;
  if st not in ('S4_ACTIVE', 'S4_PAUSED') then return jsonb_build_object('ok', false, 'err', 'not open', 'state', st); end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 1500000 then return jsonb_build_object('ok', false, 'err', 'bad save'); end if;
  if (p_data ->> 'owner') is distinct from uid::text then return jsonb_build_object('ok', false, 'err', 'wrong account'); end if;
  select count(*) into n from public.tops_s4_conflict c where c.user_id = uid and c.resolved_at is null;
  if n >= 200 then return jsonb_build_object('ok', false, 'err', 'full'); end if;
  insert into public.tops_s4_conflict (user_id, reason, server_sv, data) values (uid, left(p_reason, 80), p_server_sv, p_data) returning id into nid;
  return jsonb_build_object('ok', true, 'id', nid);
end $$;

-- your own frozen Season 3 summary (never the raw save). 'unavailable' until migration A has made the archive
create or replace function public.tops_s3_mine() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid(); d jsonb;
begin
  if uid is null then return jsonb_build_object('status', 'signed out'); end if;
  if to_regclass('public.tops_saves_s3_final') is null then return jsonb_build_object('status', 'unavailable'); end if;
  execute 'select data from public.tops_saves_s3_final where user_id = $1' into d using uid;
  if d is null then return jsonb_build_object('status', 'none'); end if;
  -- the identity the rollover carries (an allow-list: name, look, leaderboard id) comes from the archive too, never from a device
  return jsonb_build_object('status', 'found', 'summary', public.tops_s3_summary(d) || jsonb_build_object('mixed', public.tops_s3_mixed(uid, d)),
    'identity', jsonb_strip_nulls(jsonb_build_object('name', d -> 'name', 'look', d -> 'look', 'lb', d -> 'lb')));
end $$;

-- test play: the save's markers, or the hand sign-off (tops_s3_provenance, filled by migration A's sign-off step) when it says so
create table if not exists public.tops_s3_provenance (user_id uuid primary key, mixed boolean not null, note text, signed_at timestamptz default now());
alter table public.tops_s3_provenance enable row level security;
revoke all on public.tops_s3_provenance from anon, authenticated;
create or replace function public.tops_s3_mixed(p_uid uuid, d jsonb) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.mixed from public.tops_s3_provenance p where p.user_id = p_uid), (public.tops_s3_summary(d) ->> 'mixed')::boolean, false) $$;
revoke all on function public.tops_s3_mixed(uuid, jsonb) from public, anon, authenticated;

-- ---------- the Season 4 leaderboard (Season 3's rules, open only in S4_ACTIVE) ----------
create table if not exists public.tops_players_s4 (id uuid primary key, token text not null, name text not null, tier int not null default 0, matches int not null default 0,
  wins int not null default 0, avg numeric not null default 0, best_avg numeric not null default 0, best_leg int, t180 int not null default 0, hf int not null default 0,
  updated_at timestamptz not null default now(), season_avg numeric, title text, n9 int, best_leg_at timestamptz);
alter table public.tops_players_s4 enable row level security;
drop policy if exists tops_s4_read on public.tops_players_s4;
create policy tops_s4_read on public.tops_players_s4 for select using (true);
revoke all on public.tops_players_s4 from anon, authenticated;

create or replace function public.tops_upsert4(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid := (p->>'id')::uuid; v_token text := left(coalesce(p->>'token',''),64); v_existing text; v_leg int := nullif((p->>'best_leg')::int,0); st text;
begin
  st := public.tops_s4_open(); if st is distinct from 'S4_ACTIVE' then raise exception 'season %', coalesce(st, '?'); end if;
  if v_id is null or length(v_token) < 16 then raise exception 'bad id or token'; end if;
  select pl.token into v_existing from public.tops_players_s4 pl where pl.id = v_id;
  if v_existing is not null and v_existing <> v_token then raise exception 'token mismatch'; end if;
  if v_leg is not null and (v_leg < 9 or v_leg > 200) then v_leg := null; end if;
  insert into public.tops_players_s4 as t (id, token, name, tier, matches, wins, avg, best_avg, best_leg, best_leg_at, t180, hf, season_avg, title, n9, updated_at)
  values (v_id, v_token, left(coalesce(p->>'name','You'),20), least(greatest(coalesce((p->>'tier')::int,0),0),6),
    greatest(coalesce((p->>'matches')::int,0),0), greatest(coalesce((p->>'wins')::int,0),0),
    least(greatest(coalesce((p->>'avg')::numeric,0),0),180), least(greatest(coalesce((p->>'best_avg')::numeric,0),0),180),
    v_leg, case when v_leg is not null then now() end,
    greatest(coalesce((p->>'t180')::int,0),0), least(greatest(coalesce((p->>'hf')::int,0),0),170),
    least(greatest(coalesce((p->>'season_avg')::numeric,0),0),180), left(coalesce(p->>'title',''),32),
    least(greatest(coalesce((p->>'n9')::int,0),0),9), now())
  on conflict (id) do update set
    name = excluded.name, tier = excluded.tier, matches = excluded.matches, wins = excluded.wins, avg = excluded.avg, best_avg = excluded.best_avg,
    best_leg = case when excluded.best_leg is not null and (t.best_leg is null or excluded.best_leg < t.best_leg) then excluded.best_leg else t.best_leg end,
    best_leg_at = case when excluded.best_leg is not null and (t.best_leg is null or excluded.best_leg < t.best_leg) then now() else t.best_leg_at end,
    t180 = excluded.t180, hf = excluded.hf, season_avg = excluded.season_avg, title = excluded.title,
    n9 = greatest(coalesce(t.n9,0), excluded.n9), updated_at = now();
end $$;

create or replace view public.tops_bestleg_s4 as select name, best_leg as darts, best_leg_at as at, rank() over (order by best_leg) as rk
  from public.tops_players_s4 where best_leg is not null order by best_leg, best_leg_at;
revoke all on public.tops_bestleg_s4 from anon, authenticated; grant select on public.tops_bestleg_s4 to anon, authenticated;

-- ---------- execute rights: nothing for public by default; the client functions for signed-in players; the leaderboard as Season 3 ----------
revoke all on function public.tops_init4(jsonb), public.tops_save4_put(jsonb), public.tops_s4_conflict_put(jsonb, text, bigint), public.tops_s3_mine(),
  public.tops_upsert4(jsonb), public.tops_s3_summary(jsonb), public.tops_s4_only_events() from public, anon, authenticated;
grant execute on function public.tops_init4(jsonb), public.tops_save4_put(jsonb), public.tops_s4_conflict_put(jsonb, text, bigint), public.tops_s3_mine() to authenticated;
grant execute on function public.tops_upsert4(jsonb) to anon, authenticated;   -- as tops_upsert3: the leaderboard row is guarded by its token

commit;
