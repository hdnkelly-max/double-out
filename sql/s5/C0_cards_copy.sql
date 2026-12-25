-- SEASON 5 LAUNCH, CARDS 1 of 2: copy every player's card collection (runbook: docs/look/SEASON5.md). ADDS ONLY: no row is emptied or changed.
-- The cards have been closed since migration A (the season gate on every player table), so nothing moves while they are copied. C0 checks that all 12 tables and gates are there.
-- Runs in the window, after migration A. Each player table is copied whole to <table>_s4_final and the copy is compared with its table, by count and checksum, inside the ONE transaction.
-- Can be run again until file C has run: it makes the copies afresh. Then block CC and the second export (E3, tools/launch/check_export.js), then C_cards_reset.sql, which empties.
-- A tc_ table this file doesn't know stops it, so a table added later is never forgotten.

begin;
set local lock_timeout = '5s'; set local statement_timeout = '120s';   -- never waits long on a table somebody is using: it stops, changes nothing, and can be run again
set local timezone = 'UTC'; set local datestyle = 'ISO, MDY';   -- checksums are made of text: the same in every session

do $$ declare
  known text[] := array['tc_trade_items','tc_trades','tc_pick_options','tc_owned','tc_picks','tc_reward_events','tc_ach_awards','tc_ach_progress','tc_pick_state','tc_unlocks','tc_loadouts','tc_trophies'];   -- children before parents
  catalogue text[] := array['tc_cards','tc_card_sets','tc_drop_tables'];
  t text; a bigint; b bigint; ha text; hb text; unknown text;
begin
  if to_regclass('public.tops_s5_undone') is not null then raise exception 'Season 5 C0: this launch was undone. A second launch needs a new, reviewed set of files (docs/look/SEASON5.md)'; end if;
  foreach t in array known loop   -- the tables before the season row, in the order a card write takes them
    if to_regclass('public.' || t) is null then raise exception 'Season 5 C0: % is missing', t; end if;
    execute format('lock table public.%I in share row exclusive mode', t);
  end loop;
  if (select state from public.tops_season where id = 1 for update) is distinct from 'S5_MAINTENANCE' then raise exception 'Season 5 C0 runs only between migration A and the opening (state must be S5_MAINTENANCE)'; end if;
  if exists (select 1 from public.tops_s5_steps where step = 'C') then raise exception 'Season 5 C0: file C has run already; the copies are final'; end if;
  select string_agg(c.relname, ', ') into unknown from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') and c.relname like 'tc\_%' and c.relname not like '%\_s4\_final' and c.relname not like '%\_undone\_%' and not (c.relname = any (known || catalogue));
  if unknown is not null then raise exception 'Season 5 C: card tables this file does not know: %', unknown; end if;
  foreach t in array known loop
    if not exists (select 1 from pg_trigger g where g.tgrelid = to_regclass('public.' || t) and g.tgname = 'tops_card_gate' and g.tgenabled in ('O', 'A')) then raise exception 'Season 5 C0: % has no season gate (migration A puts it there)', t; end if;
  end loop;
  foreach t in array known loop
    execute format('drop table if exists public.%I', t || '_s4_final');
    execute format('create table public.%I as select * from public.%I', t || '_s4_final', t);
    execute format('alter table public.%I enable row level security', t || '_s4_final');
    execute format('revoke all on public.%I from anon, authenticated', t || '_s4_final');
    execute format('select count(*), md5(string_agg(x::text, ''|'' order by x::text)) from public.%I x', t) into a, ha;
    execute format('select count(*), md5(string_agg(x::text, ''|'' order by x::text)) from public.%I x', t || '_s4_final') into b, hb;
    if a is distinct from b or ha is distinct from hb then raise exception 'Season 5 C0: the copy of % differs (% rows, % copied)', t, a, b; end if;
  end loop;
end $$;
insert into public.tops_s5_steps (step) values ('C0') on conflict (step) do update set at = now();
insert into public.tops_season_log (from_state, to_state, note) values ('S5_MAINTENANCE', 'S5_MAINTENANCE', 'cards copied');

commit;
