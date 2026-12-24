-- NOT APPLIED. Proposed 24 Dec 2026 by the online work (tc/look/61online.js). The game works without it.
-- Why: any player still in the room may now save a match (before, only the host did, so a match was lost whenever the host left first).
-- Two phones can therefore write the same match. Every reader already counts a match once, by its id in fmt->>'mid'
-- (TOPS_NETCORE.clean). This index makes the database hold it once as well, so the table stays small and other tools can count rows.
-- Effect on a phone: the second writer gets a duplicate error (23505) and keeps the row in its own queue; the next time the queue runs
-- it sees the match is already there and drops it. Nothing is shown to the player.
-- Old rows have no mid and are not touched. No policy, column or permission changes.
-- The first query should return no rows. If it returns any, apply the delete below first (it keeps the earliest copy).
--
--   select fmt->>'mid' as mid, count(*) from public.tops_mp_results where fmt->>'mid' is not null group by 1 having count(*) > 1;
--
--   delete from public.tops_mp_results a using public.tops_mp_results b
--    where a.fmt->>'mid' is not null and a.fmt->>'mid' = b.fmt->>'mid' and (a.created_at, a.ctid) > (b.created_at, b.ctid);

create unique index if not exists tops_mp_results_mid_once
  on public.tops_mp_results ((fmt->>'mid'))
  where fmt->>'mid' is not null;

-- To undo:  drop index if exists public.tops_mp_results_mid_once;
