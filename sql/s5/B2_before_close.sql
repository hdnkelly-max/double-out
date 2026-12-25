-- SEASON 5 LAUNCH, FILE B2: what the review of file B asked for, on its own, because B is already on the server (runbook: docs/look/SEASON5.md). Runs any time after B and before A. ADDS NOTHING A PLAYER SEES.
-- Three functions of file B again, each with a small change:
--   tops_season_set     checksums read the same whatever time zone the session has; a player who deleted their account since the close doesn't keep the season shut
--   tops_s5_conflict_put, tops_s4_late_put   take the switch's lock, so a backup never slips in while the season is being changed; an older late career never replaces a newer one
-- A refuses to run without it. Can be run again.

begin;
set local lock_timeout = '5s'; set local statement_timeout = '120s';   -- never waits long on a table somebody is using: it stops, changes nothing, and can be run again

do $$ begin
  if to_regclass('public.tops_s5_undone') is not null then raise exception 'Season 5 B2: this launch was undone. A second launch needs a new, reviewed set of files (docs/look/SEASON5.md)'; end if;
  if to_regprocedure('public.tops_card_gate()') is null or to_regclass('public.tops_s5_steps') is null then raise exception 'Season 5 B2 needs file B first'; end if;
  if coalesce((select state from public.tops_season where id = 1), '?') not in ('S4_ACTIVE', 'S4_PAUSED') then raise exception 'Season 5 B2 runs before Season 4 closes'; end if;
end $$;

create or replace function public.tops_season_set(p_state text, p_note text default null) returns jsonb language plpgsql security definer set search_path = '' set timezone = 'UTC' set datestyle = 'ISO, MDY' as $$
declare here text; cur text; a bigint; n int; h text; d jsonb; t text; trg text;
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
      -- a player who deleted their account since is gone from the live table and still in the copy: that is not a difference
      here := case when t = 'tops_saves_s4' then 'where exists (select 1 from auth.users u where u.id = x.user_id)' else '' end;
      execute format('select count(*) from ((select x::text from public.%1$I x except all select x::text from public.%1$I_final x) union all (select x::text from public.%1$I_final x %2$s except all select x::text from public.%1$I x)) z', t, here) into a;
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

create or replace function public.tops_s5_conflict_put(p_data jsonb, p_reason text default null, p_server_sv bigint default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); st text; n int; nid bigint;
begin
  if uid is null then return jsonb_build_object('ok', false, 'err', 'signed out'); end if;
  st := public.tops_s5_open();   -- with the switch's own lock: never accepted while the season is being changed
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
declare uid uuid := auth.uid(); st text; n int; r record;
begin
  if uid is null then return jsonb_build_object('ok', false, 'err', 'signed out'); end if;
  st := public.tops_s5_open();   -- with the switch's own lock: never accepted while the season is being changed
  if st is null or st not in ('S5_ACTIVE', 'S5_PAUSED') then return jsonb_build_object('ok', false, 'err', 'not open', 'state', st); end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 1500000 then return jsonb_build_object('ok', false, 'err', 'bad save'); end if;
  if (p_data ->> 'owner') is distinct from uid::text then return jsonb_build_object('ok', false, 'err', 'wrong account'); end if;
  perform pg_advisory_xact_lock(hashtextextended('tops_s4_late:' || uid::text, 0));   -- one at a time per player: two tabs, or a retry after a lost reply, never make two
  if exists (select 1 from public.tops_s4_late l where l.user_id = uid and l.data = p_data - 'owner') then return jsonb_build_object('ok', true, 'had', true); end if;
  -- the same phone again (an old tab played on): its row takes the newer career. base is the server version it was played on, darts and matches only ever grow, so more of them is newer and fewer is older.
  -- The same counters and another career (gear bought, no dart thrown): nobody can say which is newer, so both are kept
  select l.id, (coalesce(public.tops_int(l.data ->> 'base'), 0), coalesce(public.tops_int(l.data ->> 'darts'), 0), coalesce(public.tops_int(l.data ->> 'matches'), 0)) > (coalesce(public.tops_int(p_data ->> 'base'), 0), coalesce(public.tops_int(p_data ->> 'darts'), 0), coalesce(public.tops_int(p_data ->> 'matches'), 0)) as ahead,
      (coalesce(public.tops_int(l.data ->> 'base'), 0), coalesce(public.tops_int(l.data ->> 'darts'), 0), coalesce(public.tops_int(l.data ->> 'matches'), 0)) < (coalesce(public.tops_int(p_data ->> 'base'), 0), coalesce(public.tops_int(p_data ->> 'darts'), 0), coalesce(public.tops_int(p_data ->> 'matches'), 0)) as behind
    into r from public.tops_s4_late l where l.user_id = uid and l.data ->> 'lateId' = nullif(p_data ->> 'lateId', '')
    order by coalesce(public.tops_int(l.data ->> 'base'), 0) desc, coalesce(public.tops_int(l.data ->> 'darts'), 0) desc, coalesce(public.tops_int(l.data ->> 'matches'), 0) desc, l.id desc limit 1 for update;
  if found and r.ahead then return jsonb_build_object('ok', true, 'older', true); end if;
  if found and r.behind then update public.tops_s4_late l set data = p_data - 'owner', at = now() where l.id = r.id; return jsonb_build_object('ok', true, 'newer', true); end if;
  select count(*) into n from public.tops_s4_late l where l.user_id = uid;
  if n >= 5 then return jsonb_build_object('ok', false, 'err', 'full'); end if;   -- one per phone; five phones is plenty
  insert into public.tops_s4_late (user_id, data) values (uid, p_data - 'owner');
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.tops_s5_conflict_put(jsonb, text, bigint), public.tops_s4_late_put(jsonb) from public, anon, authenticated;
grant execute on function public.tops_s5_conflict_put(jsonb, text, bigint), public.tops_s4_late_put(jsonb) to authenticated;

insert into public.tops_s5_steps (step) values ('B2') on conflict (step) do update set at = now();

commit;
