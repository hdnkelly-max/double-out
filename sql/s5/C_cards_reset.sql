-- SEASON 5 LAUNCH, MIGRATION C: every player's card collection starts again (runbook: docs/look/SEASON5.md). Hayden's rule: nothing carries over between seasons.
-- Runs once, in the window, after migration A and before S5_ACTIVE (it refuses at any other time, so it can never wipe a Season 5 collection). ONE transaction.
-- Each player table is copied whole to <table>_s4_final first and the copy is checked, then emptied. The cards themselves (the catalogue, sets, odds) are not touched.
-- An old page still open on a phone holds its Season 4 collection and would import it again: tc_import now takes only a Season 5 page's call.
-- A tc_ table this file doesn't know stops it (nothing changes), so a table added later is never half-reset.

begin;

do $$ declare
  known text[] := array['tc_trade_items','tc_trades','tc_pick_options','tc_owned','tc_picks','tc_reward_events','tc_ach_awards','tc_ach_progress','tc_pick_state','tc_unlocks','tc_loadouts','tc_trophies'];   -- children before parents
  catalogue text[] := array['tc_cards','tc_card_sets','tc_drop_tables'];
  t text; a bigint; b bigint; unknown text;
begin
  if (select state from public.tops_season where id = 1 for update) <> 'S5_MAINTENANCE' then raise exception 'Season 5 C runs only between migration A and the opening (state must be S5_MAINTENANCE)'; end if;
  if to_regprocedure('public.tc_import(jsonb)') is null then raise exception 'Season 5 C: tc_import(jsonb) is not here'; end if;
  select string_agg(c.relname, ', ') into unknown from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') and c.relname like 'tc\_%' and c.relname not like '%\_s4\_final' and c.relname not like '%\_undone\_%' and not (c.relname = any (known || catalogue));
  if unknown is not null then raise exception 'Season 5 C: card tables this file does not know: %', unknown; end if;
  foreach t in array known loop
    if to_regclass('public.' || t) is null then continue; end if;
    execute format('lock table public.%I in access exclusive mode', t);
  end loop;
  foreach t in array known loop
    if to_regclass('public.' || t) is null then continue; end if;
    execute format('create table public.%I as select * from public.%I', t || '_s4_final', t);
    execute format('alter table public.%I enable row level security', t || '_s4_final');
    execute format('revoke all on public.%I from anon, authenticated', t || '_s4_final');
    execute format('select (select count(*) from public.%I), (select count(*) from public.%I)', t, t || '_s4_final') into a, b;
    if a <> b then raise exception 'Season 5 C: the copy of % has % rows, not %', t, b, a; end if;
  end loop;
  foreach t in array known loop
    if to_regclass('public.' || t) is not null then execute format('delete from public.%I', t); end if;
  end loop;
end $$;

-- the one-time import takes this season's pages only
do $$ begin
  if to_regprocedure('public._tc_import_core(jsonb)') is null then alter function public.tc_import(jsonb) rename to _tc_import_core; end if;
end $$;
revoke all on function public._tc_import_core(jsonb) from public, anon, authenticated;
create or replace function public.tc_import(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(p ->> 'season', '') <> '5' then raise exception 'season closed' using errcode = 'P0001'; end if;
  return public._tc_import_core(p - 'season');
end $$;
revoke all on function public.tc_import(jsonb) from public, anon, authenticated;
grant execute on function public.tc_import(jsonb) to authenticated;
insert into public.tops_season_log (from_state, to_state, note) values ('S5_MAINTENANCE', 'S5_MAINTENANCE', 'migration C: card collections archived and reset');

commit;
