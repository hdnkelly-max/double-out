-- SEASON 5 LAUNCH, CARDS 2 of 2: every player's card collection starts again (runbook: docs/look/SEASON5.md). Hayden's rule: nothing carries over between seasons.
-- THE ONLY FILE THAT EMPTIES ANYTHING, and the last one before the season opens. Run C0_cards_copy.sql and block CC first.
-- It checks again before it touches anything: every table must have its copy, equal by count and checksum, with writers locked out. One row different and nothing happens: run C0 again.
-- ALL of these first, before the first row goes: 12 tables, 12 copies, C0's own mark, the gates, nothing outside TOPS hanging on a card table (checked here, in the same transaction), and the word of the second export:
--   set tops.export_ok = '<the sum tools/launch/check_export.js printed for the file you downloaded>';   the same sum is worked out here from the copies. A file that is missing a row, or was never checked, and nothing happens.
-- Refuses at any other time, so it can never empty a Season 5 collection. ONE transaction. The cards themselves (the catalogue, sets, odds) are not touched.
-- An old page still open on a phone holds its Season 4 collection and would import it again: the gate from C0 refuses it. C checks the gate is on every table.
-- The count and checksum of every copy are written down (tops_s5_steps); the opening compares them again.

begin;
set local lock_timeout = '5s'; set local statement_timeout = '120s';   -- never waits long on a table somebody is using: it stops, changes nothing, and can be run again
set local timezone = 'UTC'; set local datestyle = 'ISO, MDY';   -- checksums are made of text: the same in every session

do $$ declare
  known text[] := array['tc_trade_items','tc_trades','tc_pick_options','tc_owned','tc_picks','tc_reward_events','tc_ach_awards','tc_ach_progress','tc_pick_state','tc_unlocks','tc_loadouts','tc_trophies'];   -- children before parents
  catalogue text[] := array['tc_cards','tc_card_sets','tc_drop_tables'];
  t text; a bigint; b bigint; ha text; hb text; unknown text; seen jsonb := '{}';
begin
  if to_regclass('public.tops_s5_undone') is not null then raise exception 'Season 5 C: this launch was undone. A second launch needs a new, reviewed set of files (docs/look/SEASON5.md)'; end if;
  foreach t in array known loop   -- the tables before the season row, in the order a card write takes them
    if to_regclass('public.' || t) is null then raise exception 'Season 5 C: % is missing', t; end if;
    if to_regclass('public.' || t || '_s4_final') is null then raise exception 'Season 5 C: % has no copy. Run C0_cards_copy.sql first', t; end if;
    execute format('lock table public.%I in access exclusive mode', t); execute format('lock table public.%I in share mode', t || '_s4_final');
  end loop;
  if (select state from public.tops_season where id = 1 for update) is distinct from 'S5_MAINTENANCE' then raise exception 'Season 5 C runs only between migration A and the opening (state must be S5_MAINTENANCE)'; end if;
  if exists (select 1 from public.tops_s5_steps where step = 'C') then raise exception 'Season 5 C has run already'; end if;
  if not exists (select 1 from public.tops_s5_steps where step = 'C0') then raise exception 'Season 5 C: C0_cards_copy.sql did not finish (no mark)'; end if;
  select string_agg(c.relname, ', ') into unknown from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') and c.relname like 'tc\_%' and c.relname not like '%\_s4\_final' and c.relname not like '%\_undone\_%' and not (c.relname = any (known || catalogue));
  if unknown is not null then raise exception 'Season 5 C: card tables this file does not know: %', unknown; end if;
  foreach t in array known loop
    execute format('select count(*), md5(string_agg(x::text, ''|'' order by x::text)) from public.%I x', t) into a, ha;
    execute format('select count(*), md5(string_agg(x::text, ''|'' order by x::text)) from public.%I x', t || '_s4_final') into b, hb;
    if a is distinct from b or ha is distinct from hb then raise exception 'Season 5 C: % has changed since it was copied (% rows, % copied). Run C0_cards_copy.sql again', t, a, b; end if;
    if not exists (select 1 from pg_trigger g where g.tgrelid = to_regclass('public.' || t) and g.tgname = 'tops_card_gate' and g.tgenabled in ('O', 'A')) then raise exception 'Season 5 C: % has no season gate. Run C0_cards_copy.sql again', t; end if;
    seen := seen || jsonb_build_object(t, jsonb_build_object('n', b, 'md5', hb));
  end loop;
  -- nothing outside TOPS may feel the emptying: a foreign key, a trigger or a view on a card table that isn't ours stops it
  select string_agg(x, '; ') into unknown from (
    select 'foreign key ' || k.conname || ' from ' || k.conrelid::regclass::text || ' to ' || k.confrelid::regclass::text from pg_constraint k join pg_class f on f.oid = k.conrelid join pg_namespace fn on fn.oid = f.relnamespace
      where k.contype = 'f' and k.confrelid in (select to_regclass('public.' || q) from unnest(known) q) and not (fn.nspname = 'public' and f.relname = any (known))
    union all select 'trigger ' || g.tgname || ' on ' || g.tgrelid::regclass::text from pg_trigger g where not g.tgisinternal and g.tgname <> 'tops_card_gate' and g.tgrelid in (select to_regclass('public.' || q) from unnest(known) q)
    union all select distinct 'view ' || r.ev_class::regclass::text || ' on ' || d.refobjid::regclass::text from pg_depend d join pg_rewrite r on r.oid = d.objid where d.classid = 'pg_rewrite'::regclass and d.refclassid = 'pg_class'::regclass and d.refobjid in (select to_regclass('public.' || q) from unnest(known) q) and r.ev_class <> d.refobjid) y(x);
  if unknown is not null then raise exception 'Season 5 C: something else hangs on the card tables: %', unknown; end if;
  -- the downloaded file holds exactly these copies
  unknown := null;
  foreach t in array array(select q from unnest(known || array['tops_saves', 'tops_players', 'tops_mp_results']) q order by (q || '_s4_final') collate "C") loop
    execute format('select count(*), md5(string_agg(to_jsonb(x)::text, ''|'' order by to_jsonb(x)::text collate "C")) from public.%I x', t || '_s4_final') into a, ha;
    unknown := concat_ws('|', unknown, t || '_s4_final:' || a || ':' || coalesce(ha, '-')); end loop;
  if coalesce(current_setting('tops.export_ok', true), '') <> md5(unknown) then raise exception 'Season 5 C: the second export has not been checked, or it is not what is in the copies (docs/look/SEASON5.md, E3)'; end if;
  foreach t in array known loop execute format('delete from public.%I', t); end loop;
  insert into public.tops_s5_steps (step, detail) values ('C', seen);
end $$;
insert into public.tops_season_log (from_state, to_state, note) values ('S5_MAINTENANCE', 'S5_MAINTENANCE', 'migration C: card collections emptied');

commit;
