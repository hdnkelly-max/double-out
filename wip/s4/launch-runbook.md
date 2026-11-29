# Season 4 launch-day runbook (Career, 30 Nov). Read with wip/s4/launch-plan.md (v3, ChatGPT 9.3)

Every live database write goes to the Producer first, with the exact SQL below. Nothing here deletes data. Rollback never drops a Season 4 table and never reopens Season 3.

## Who does what

| Who | Job on the day |
|---|---|
| **Hayden** | OKs migration A. Pushes the game4.js launch edit (`wip/s4/game4_launch.patch`) before the day. Opens Season 4 first. |
| **Producer** | Go / no-go at each gate. Posts the window to the mates. Approves, then runs (or OKs Career to run) every live SQL block. Can call a rollback alone. |
| **Q&D** | Builds and releases: the launch release (LAUNCH_ON true) and the maintenance build (TOPS_MAINT=1). Runs the gates. Deploys to main. |
| **Career** | Prepares the SQL. Runs the read-only checks. Watches inits and saves player by player. Calls a rollback when a trigger fires. |
| **Engine** | On call for a client fix. Keeps the maintenance build current with the release. |

## The day before (T-1)

1. **Migration B on live** (additive, unused until launch). Producer runs `sql/s4/B_s4_namespace.sql` after the OK. Career then posts the read-only check: `tops_season` = `S3_ACTIVE`, the S3 functions' md5s unchanged, the S3 row fingerprints unchanged.
2. **Tests green on the release candidate.** These are the launch tests (CI runs them on Postgres 17, the same as live):
   - s4-launch-sql
   - s4-launch-flag
   - s4-launch-rollover
   - s4-launch-accounts
   - s4-launch-guards
   - s4-launch-conflict
   - s4-launch-hof
   - s4-launch-e2e
   - s4-launch-rollback
   - s4-launch-maint
   - s4-launch-build
3. **Hayden's game4.js edit is on src.** With LAUNCH_ON false the game is exactly today's: s4-launch-flag's "off" rows check this.
4. **The maintenance build is prebuilt and kept** (Q&D):
   - Build it: `TOPS_MAINT=1 node build.js` on the release commit, then copy the result to `maint/index.html` on a wip branch.
   - Check it on a phone. It must show the Season 3 archive and the "Season 4 is paused" banner.
5. **Device dry run on staging** (`TOPS_GAME4_LAUNCH=1` build, `?s4launch=1`):
   - Phones: an iPhone and a Pixel.
   - Accounts: an existing S3 player, a `?s4=1` tester, a signed-out guest, a guest who then signs in.
   - Two phones signing in to one account at once.
6. **Backups.** Producer confirms point-in-time recovery is on for the project and notes the time.

## Launch (T0 = the start of the posted window)

| When | Who | Step | Check before going on |
|---|---|---|---|
| T-30 min | Producer | Post the window. Every mate finishes their match and sees "Saved". | Mates confirm. |
| T-10 | Career | Run the read-only pre-check (block P below) and post it. | `S3_ACTIVE`, fingerprints as T-1. |
| T0 | Producer (Hayden OK) | Run **migration A** (`sql/s4/A_close_s3.sql`). Season 3 closes and the state becomes `MAINTENANCE`. | Block V1: the archive hashes match, S3 writes are refused, Hall of Fame rows posted. |
| T+5 | Q&D | Release: `tc/launch.js` `LAUNCH_ON = true` (one line). Run the gates, then deploy main. | The build gate passes (it refuses LAUNCH_ON without the game4 edit). |
| T+10 | Q&D | Open the site on a phone. | A plain open shows Season 4. `?s4=0` shows the archive. No maintenance banner. |
| T+12 | Producer | `select public.tops_season_set('S4_ACTIVE', 'launch');` | Returns ok. Block V2. |
| T+15 | Hayden, then the mates | Open the game. | Career watches each init live (block W): one `tops_saves_s4` row per player, the `s4_init` event, no `s4_init_fail`. |
| T+24 h | Career | Post the 24-hour report (block R). | |

## Rollback triggers (any one)

| Trigger | Response |
|---|---|
| Data at risk: a Season 4 save's `sv` goes down, `born4` changes, a save is replaced by another account's, or a Season 3 archive hash changes. | Pause at once. Producer or Career acts without waiting. |
| A broken client: a blank screen, a crash loop, or a match that won't start, for any mate on a current phone. | Pause, then put up the maintenance build. |
| Init failures: 2 or more players with `s4_init_fail`, or anyone stuck on "Can't reach the server" for 10+ minutes while the database is up. | Pause, then decide whether the client is broken. |
| Saves: more than 3 `s4_save_err` in 15 minutes that aren't `stale` or `paused`, or a conflict copy stored for a player using one device. | Pause, then decide. |

The call: Career or Q&D raises it, and the Producer confirms. When data is at risk, whoever sees it pauses first.

## Rollback steps

1. **Pause (Producer):**

   ```sql
   select public.tops_season_set('S4_PAUSED', '<reason>');
   ```

   - Open clients stop saving and say "Season 4 is paused for a fix, your progress is safe".
   - Unsent progress stays on each phone.
   - Nobody new can start.
2. **If the client is broken (Q&D):** deploy the prebuilt maintenance build to main. Everyone then gets:
   - the Season 3 archive, read-only, with no way to get out of it from the address bar;
   - the paused banner.

   It never touches a phone's Season 4 progress. Tested by s4-launch-maint.
3. **Tell the mates (Producer):** "Season 4 is paused for a quick fix. Your progress is safe on your phone and on the server. Don't clear your browser data. We'll say when it's back."
4. **Fix, then relaunch:**
   1. Fix, test and get ChatGPT's review.
   2. Q&D releases with LAUNCH_ON still true and checks it on a phone.
   3. Producer runs `select public.tops_season_set('S4_ACTIVE', 'relaunch');`.
   4. Phones send their waiting progress once (s4-launch-rollback and s4-launch-maint test this).
5. **Never:**
   - drop or truncate a `tops_*s4*` table;
   - reopen Season 3;
   - copy an archive save back over anything;
   - run DELETE on saves.

   Every fix moves forward on the one timeline.

## SQL blocks (all read-only unless marked)

**P: pre-check (T-10).**

```sql
select state from public.tops_season;
select count(*), md5(string_agg(user_id::text || data::text, '|' order by user_id)) from public.tops_saves_s3;
select count(*), md5(string_agg(t::text, '|' order by t::text)) from public.tops_players_s3 t;
select proname, md5(prosrc) from pg_proc where proname in ('tops_save3_put','tops_upsert3','tops_save4_put','tops_init4','tops_season_set') order by 1;
```

**V1: after migration A.**

```sql
select state from public.tops_season;  -- MAINTENANCE
select (select count(*) from public.tops_saves_s3) live, (select count(*) from public.tops_saves_s3_final) final,
  (select count(*) from public.tops_archive_meta where season = 3 and kind = 'save') meta;
select count(*) from public.tops_archive_meta m join public.tops_saves_s3_final s on s.user_id = m.key
  where m.kind = 'save' and m.md5 <> md5(coalesce(s.data::text, ''));  -- 0
select who, tier, title, titles, worlds, t180, mixed from public.tops_history where season = 3 order by who;
```

**V2: after S4_ACTIVE.**

```sql
select state, changed_at, note from public.tops_season;
select count(*) from public.tops_saves_s4;
```

**W: watch, every few minutes for the first hour.**

```sql
select user_id, sv, data #>> '{born4,from}' as born, (data -> 's3sum') is not null as s3sum, updated_at
  from public.tops_saves_s4 order by updated_at desc;
select user_id, reason, at from public.tops_s4_conflict order by at desc limit 20;
select l.user_id, l.at, e ->> 'k' as kind, e -> 'd' as detail
  from public.tops_log l, jsonb_array_elements(l.events) e
  where l.at > now() - interval '1 hour' and e ->> 'k' in ('s4_init', 's4_init_fail', 's4_conflict', 's4_adopt', 's4_save_err', 's4_paused', 's4_stopped', 's4_broken_build')
  order by l.at desc;
```

**R: the 24-hour report.**

- Inits by source (`born4.from`): archive, none or local.
- Stale rejections (`s4_conflict`, `s4_adopt` with why=conflict) and `s4_save_err`.
- Conflict copies stored.
- Init failures.
- Season 3 hashes: block P again, plus the `_final` tables. Unchanged since migration A.
- Season 4 rows = the players who opened the game.
