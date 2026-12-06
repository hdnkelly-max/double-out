-- Friends season leaderboard (doc 125, 6 Dec 2026): additive columns on tops_players_s4 and the write that fills them. All nullable, nothing existing changes meaning.
--   trophies   number of different trophies owned (replaced on every write)
--   trophy_ids the newest three trophy ids, newest first (replaced on every write)
-- (n9, the darts-into-a-nine-darter column, and season_avg and title are already written by the page, v10.js; nothing to add for them.)
-- The token column stays unreadable for anon and authenticated: the read grant lists columns (see D_players_s4_read_grant.sql) and adds only the new ones.
-- Rollback: revoke select (trophies, trophy_ids) on public.tops_players_s4 from anon, authenticated; and re-create tops_upsert4 from B_s4_namespace.sql. (Columns can stay: nullable and unused.)
alter table public.tops_players_s4 add column if not exists trophies int, add column if not exists trophy_ids text[];
grant select (trophies, trophy_ids) on public.tops_players_s4 to anon, authenticated;

create or replace function public.tops_upsert4(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid := (p->>'id')::uuid; v_token text := left(coalesce(p->>'token',''),64); v_existing text; v_leg int := nullif((p->>'best_leg')::int,0); st text;
  v_tr int := case when (p->>'trophies') ~ '^[0-9]{1,6}$' then least((p->>'trophies')::int,200) else null end; v_ids text[];
begin
  st := public.tops_s4_open(); if st is distinct from 'S4_ACTIVE' then raise exception 'season %', coalesce(st, '?'); end if;
  if v_id is null or length(v_token) < 16 then raise exception 'bad id or token'; end if;
  select pl.token into v_existing from public.tops_players_s4 pl where pl.id = v_id;
  if v_existing is not null and v_existing <> v_token then raise exception 'token mismatch'; end if;
  if v_leg is not null and (v_leg < 9 or v_leg > 200) then v_leg := null; end if;
  if jsonb_typeof(p->'trophy_ids') = 'array' and jsonb_array_length(p->'trophy_ids') > 0 then
    select array_agg(left(x, 32)) into v_ids from (select x from jsonb_array_elements_text(p->'trophy_ids') with ordinality a(x, o) order by o limit 3) s;
  end if;
  insert into public.tops_players_s4 as t (id, token, name, tier, matches, wins, avg, best_avg, best_leg, best_leg_at, t180, hf, season_avg, title, n9, trophies, trophy_ids, updated_at)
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
    trophy_ids = case when v_ids is not null then v_ids else t.trophy_ids end, updated_at = now();
end $$;
