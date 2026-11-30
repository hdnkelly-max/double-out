-- LOCAL TEST ONLY: the Season 3 objects exactly as they are on the live project today (read from it 30 Nov), plus the Season 1-2 Hall of
-- Fame view, so migration A is tested against the real starting point. Never run this against production.
create table public.tops_saves_s3 (user_id uuid primary key references auth.users(id) on delete cascade, data jsonb, updated_at timestamptz default now());
alter table public.tops_saves_s3 enable row level security;
create policy tops_saves_s3_own_insert on public.tops_saves_s3 for insert with check (auth.uid() = user_id);
create policy tops_saves_s3_own_select on public.tops_saves_s3 for select using (auth.uid() = user_id);
create policy tops_saves_s3_own_update on public.tops_saves_s3 for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.tops_players_s3 (id uuid primary key, token text not null, name text not null, tier int not null default 0, matches int not null default 0,
  wins int not null default 0, avg numeric not null default 0, best_avg numeric not null default 0, best_leg int, t180 int not null default 0, hf int not null default 0,
  updated_at timestamptz not null default now(), season_avg numeric, title text, n9 int, best_leg_at timestamptz);
alter table public.tops_players_s3 enable row level security;
create policy tops_s3_read on public.tops_players_s3 for select using (true);

create or replace function public.tops_save3_put(p_data jsonb) returns jsonb language plpgsql set search_path to 'public' as $function$
declare uid uuid := auth.uid(); cur jsonb; nv bigint; cv bigint;
begin
  if uid is null then return jsonb_build_object('ok',false,'err','signed out'); end if;
  select data into cur from tops_saves_s3 where user_id = uid for update;
  nv := coalesce((p_data->>'sv')::bigint, 0);
  cv := coalesce((cur->>'sv')::bigint, 0);
  if cur is not null and (cv > nv or (cv = nv and coalesce(cur->>'dev','') <> coalesce(p_data->>'dev','') and cv > 0)) then
    return jsonb_build_object('ok',false,'err','older','sv',cv,'data',cur);
  end if;
  insert into tops_saves_s3(user_id,data,updated_at) values (uid,p_data,now())
    on conflict (user_id) do update set data = excluded.data, updated_at = now();
  return jsonb_build_object('ok',true,'sv',nv);
end $function$;

create or replace function public.tops_upsert3(p jsonb) returns void language plpgsql security definer set search_path to 'public' as $function$
declare v_id uuid := (p->>'id')::uuid; v_token text := left(coalesce(p->>'token',''),64); v_existing text; v_leg int := nullif((p->>'best_leg')::int,0);
begin
  if v_id is null or length(v_token) < 16 then raise exception 'bad id or token'; end if;
  select token into v_existing from public.tops_players_s3 where id = v_id;
  if v_existing is not null and v_existing <> v_token then raise exception 'token mismatch'; end if;
  if v_leg is not null and (v_leg < 9 or v_leg > 200) then v_leg := null; end if;
  insert into public.tops_players_s3 (id, token, name, tier, matches, wins, avg, best_avg, best_leg, best_leg_at, t180, hf, season_avg, title, n9, updated_at)
  values (v_id, v_token, left(coalesce(p->>'name','You'),20), least(greatest(coalesce((p->>'tier')::int,0),0),6),
    greatest(coalesce((p->>'matches')::int,0),0), greatest(coalesce((p->>'wins')::int,0),0),
    least(greatest(coalesce((p->>'avg')::numeric,0),0),180), least(greatest(coalesce((p->>'best_avg')::numeric,0),0),180),
    v_leg, case when v_leg is not null then now() end,
    greatest(coalesce((p->>'t180')::int,0),0), least(greatest(coalesce((p->>'hf')::int,0),0),170),
    least(greatest(coalesce((p->>'season_avg')::numeric,0),0),180), left(coalesce(p->>'title',''),32),
    least(greatest(coalesce((p->>'n9')::int,0),0),9), now())
  on conflict (id) do update set
    name = excluded.name, tier = excluded.tier, matches = excluded.matches, wins = excluded.wins,
    avg = excluded.avg, best_avg = excluded.best_avg,
    -- the best leg only improves; its time is when it was first set (ties: the first to set it holds it)
    best_leg = case when excluded.best_leg is not null and (tops_players_s3.best_leg is null or excluded.best_leg < tops_players_s3.best_leg) then excluded.best_leg else tops_players_s3.best_leg end,
    best_leg_at = case when excluded.best_leg is not null and (tops_players_s3.best_leg is null or excluded.best_leg < tops_players_s3.best_leg) then now() else tops_players_s3.best_leg_at end,
    t180 = excluded.t180, hf = excluded.hf, season_avg = excluded.season_avg, title = excluded.title,
    n9 = greatest(coalesce(tops_players_s3.n9,0), excluded.n9), updated_at = now();
end $function$;

-- Seasons 1-2 (frozen tables + the view as live)
create table public.tops_players_preseason1 (id uuid, token text, name text, tier int, matches int, wins int, avg numeric, best_avg numeric, best_leg int, t180 int, hf int, updated_at timestamptz);
create table public.tops_players_preseason3 (id uuid, token text, name text, tier int, matches int, wins int, avg numeric, best_avg numeric, best_leg int, t180 int, hf int, updated_at timestamptz, season_avg numeric, title text, n9 int, archived_at timestamptz);
alter table public.tops_players_preseason1 enable row level security; alter table public.tops_players_preseason3 enable row level security;
revoke all on public.tops_players_preseason1, public.tops_players_preseason3 from anon, authenticated;
create view public.tops_history as
 SELECT CASE tops_players_preseason1.name WHEN 'Leemus'::text THEN 'Lee McKenzie'::text WHEN 'PhillipCallard'::text THEN 'Phillip Callard'::text ELSE tops_players_preseason1.name END AS who,
    1 AS season, tops_players_preseason1.name, tops_players_preseason1.tier, NULL::text AS title, tops_players_preseason1.best_avg, tops_players_preseason1.best_leg, tops_players_preseason1.matches
   FROM tops_players_preseason1 WHERE (tops_players_preseason1.matches > 0)
UNION ALL
 SELECT tops_players_preseason3.name AS who, 2 AS season, tops_players_preseason3.name, tops_players_preseason3.tier, tops_players_preseason3.title, tops_players_preseason3.best_avg,
    tops_players_preseason3.best_leg, tops_players_preseason3.matches
   FROM tops_players_preseason3 WHERE (tops_players_preseason3.matches > 0);
revoke all on public.tops_history from anon, authenticated; grant select on public.tops_history to anon, authenticated;
revoke all on public.tops_players_s3 from anon, authenticated;
create view public.tops_bestleg_s3 as select name, best_leg as darts, best_leg_at as at, rank() over (order by best_leg) as rk from public.tops_players_s3 where best_leg is not null order by best_leg, best_leg_at;
revoke all on public.tops_bestleg_s3 from anon, authenticated; grant select on public.tops_bestleg_s3 to anon, authenticated;
