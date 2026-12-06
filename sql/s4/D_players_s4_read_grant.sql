-- The S4 leaderboard read 401 (6 Dec 2026): tops_players_s4 was created with "revoke all" and no column grant, so anon/authenticated could not read it
-- (PostgREST 401) while Season 3's table has a column-level grant that leaves out the secret `token`. Same grant here. Writes go through tops_upsert4 and are unaffected.
grant select (id, name, tier, matches, wins, avg, best_avg, best_leg, best_leg_at, t180, hf, season_avg, title, n9, updated_at) on public.tops_players_s4 to anon, authenticated;
-- Applied to prod 6 Dec 2026 15:4x NZ (migration tops_players_s4_read_grant). Checked: anon and authenticated can read name/avg, token is denied for both, no insert/update.
-- Rollback: revoke select (id, name, tier, matches, wins, avg, best_avg, best_leg, best_leg_at, t180, hf, season_avg, title, n9, updated_at) on public.tops_players_s4 from anon, authenticated;
