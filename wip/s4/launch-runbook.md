# Season 4 launch-day runbook v3 FINAL (Career, 30 Nov). Read with wip/s4/launch-plan.md (v3, ChatGPT 9.3)

Cards SQL (C1/C2, C, C2R): ChatGPT cards review r2 9.3 SHIP; its two SQL hardening points (clash check, reconcile + freshness) are done.

ChatGPT runbook review: v1 scored 8.8, "approve with amendments; hold migration A until the P1s close". v2 answers them:
- the no-go rules;
- full V1 SQL, including a real S3 write refused under player permissions;
- the pause boundary tested (s4-launch-pause);
- backups and an export;
- Hayden as the canary;
- old tabs;
- fingerprints taken at the cut;
- pause authority;
- pinned commits;
- post-pause SQL;
- the all-clear;
- the Hall of Fame sign-off.

## LAUNCH CARD: Wednesday 2 December, morning Brisbane (final, Career 30 Nov 23:40)

Hayden's single OK covers every write on this card, run in this order by the Producer. Nothing here has run on live yet (checked 30 Nov 23:20: no Season 4 tables, functions or cards). The details for each step are further down; this card is the order.

**Pins.** Code: `car-s4-launch-rc` 55ea4679 (the launch branch merged onto src). SQL files at that commit, by sha256:
`B_s4_namespace.sql d44ea2fa77c077ff381121667badf59dd8fe791cd9c0282c6c4a77d8634be44c` ·
`C1_cards4_seed.sql 6c86ac0febc361f2346a1340e3e913c9102aa0317458069c5705522b1321dd41` ·
`A_close_s3.sql 4d51a99b56c7182576bd7b5212e636037ed71cebb67fc0ec6115388330fd3536` ·
`C2_cards4_on.sql 831cbf58afd4bbaa1f48ab412713d12dcfcd93a635fa9d7d41397d17dfb7d1b3`.
Check with `sha256sum sql/s4/*.sql` before running; a different hash means stop.

**Before the morning (no database)**
1. Hayden: on src, `git apply wip/s4/game4_launch.patch` (one line in game4.js), push. The launch build refuses to build without it.
2. Q&D: merge `car-s4-launch-rc` into src, run the full suite (flag-off paths included: see S4-PLAN 23:45), build with `LAUNCH_ON = false`, deploy. Players see no change.
3. Q&D: build the maintenance build (`TOPS_MAINT=1`) and keep it ready, not deployed.

**Launch (Producer runs each line after Hayden's one OK; Career watches)**
4. Block P (read-only): `S3_ACTIVE`, fingerprints recorded.
5. Block E (read-only): download the Season 3 export; keep it private, off the repo.
6. Run `sql/s4/B_s4_namespace.sql`: adds the Season 4 tables and functions, unused. Season 3 untouched.
7. Run `sql/s4/C1_cards4_seed.sql`: adds the 60 new cards, inactive. Then block C: `60, 0, 0, 144`.
8. Run `sql/s4/A_close_s3.sql`: **closes Season 3** (archive + Hall of Fame rows as Hayden signed off) → `MAINTENANCE`. Forward only.
9. Block V1 (read-only, plus the rolled-back S3 write attempt): all expected values. Any miss = stay in MAINTENANCE and fix forward.
10. Q&D: set `LAUNCH_ON = true` in `tc/launch.js` (one line), release, open on a phone: release version, plain open = Season 4, `?s4=0` = archive.
11. **Switchover:** `select public.tops_season_set('S4_ACTIVE', 'launch');` → `S4_ACTIVE`.
12. Run `sql/s4/C2_cards4_on.sql`: the new cards drop in packs. Then block C: `60, 60, 4, 144`.
13. Hayden canaries (open, sign in, play a match, reload), then the mates. Career runs block W after each player.

**Rollback (one line each; no new OK needed when data is at risk)**
- Pause: `select public.tops_season_set('S4_PAUSED', '<reason>');` then block Y. Saves stop; progress waits on each phone.
- Broken client: Q&D deploys the maintenance build (Season 3 archive, read-only, paused notice).
- Cards wrong: block C2R (cards off, Season 4 keeps running).
- Relaunch after a fix: `select public.tops_season_set('S4_ACTIVE', 'relaunch: <fix>');`.
- Never: reopen Season 3, drop a Season 4 table, restore a backup over live, delete saves.

**Level-up cash:** S4 launches without it (career3 pays no level cash in S4). If Hayden applies `wip/s4/levelrewards-career3.patch` first, it switches on; without it, flag-on is safe (live since 4.84: level-ups show card picks, working bees and cosmetics; the never-pay-twice guard is live from 4.85).

## Launch scope (Hayden, 30 Nov 21:49)

**Target: Wednesday 2 December, morning, Brisbane time.**

**Not blocking: these follow after launch.**
- **Tangaroa's Book (cards 217–228):** wired on `car-s4-tangaroa` (dd9d21ce). Keep that branch out of the pinned launch commit; it ships in a later release (C1/C2 card SQL is unchanged: Nos. 145–204).
- **The new face-off image** (Director's home poses / face-off shot): a later release.

**Still blocking the pin:**
- Engine's and Experience's flag lines on the launch decision.
- Every launch test green on the pinned commit.
- `s4-house-gates` 9/9: G9 is open. A broke player can't reach money matches or the recovery entry from the Phone; Experience is on it.

Every live database write goes to the Producer first, with the exact SQL below. Nothing here deletes data. Rollback never drops a Season 4 table and never reopens Season 3.

## What Hayden must OK, and when

Nothing below runs without Hayden's OK, passed on by the Producer with the exact SQL. Nothing has been applied to the live database yet.

| When | Hayden OKs | Who runs it | What it does | Undo |
|---|---|---|---|---|
| **Before T-1** | His game4.js launch edit (`wip/s4/game4_launch.patch`) pushed to src | Hayden | Lets the launch build switch Season 4 on; with LAUNCH_ON false the game is exactly today's | Revert the commit |
| **T-1 (the day before)** | **Migration B** (`sql/s4/B_s4_namespace.sql`) | Producer | Adds the Season 4 tables and functions, unused until launch. Season 3 untouched (block P md5s) | Not needed: additive and unused |
| **T-1** | **Cards C1** (`sql/s4/C1_cards4_seed.sql`, with B) | Producer | Adds the 60 new cards and 5 sets INERT: nobody can roll, own or complete them yet | Not needed: inert |
| **T-1** | The Season 3 Hall of Fame rows, player by player (staging copy) | Hayden | Signs off what Season 3's history will say | Fix the rows on staging first |
| **Launch day, T0** | **Migration A** (`sql/s4/A_close_s3.sql`) | Producer | Closes Season 3 for good, writes the Hall of Fame, state → MAINTENANCE | Forward only (Season 3 never reopens) |
| **Launch day, ~T+12** | **The switchover**: block V2, `S4_ACTIVE` | Producer | Season 4 opens | Pause (block X) |
| **Launch day, ~T+13** | **Cards C2** (`sql/s4/C2_cards4_on.sql`) | Producer | The new cards drop in packs (half the rolls within each rarity), the 4 set rewards switch on | Block C2R |

Suggested timing: T-1 the evening before, T0 in an evening window when all five mates can close the app (the Producer posts it). Hayden is the first to play after the switchover (the canary).

## Same-day launch (Hayden 30 Nov: "as soon as all the changes are made")

Yes, migrations B and A and the switchover can all happen on the same day. B and C1 are additive and unused, so they don't need a night to settle. The T-1 split existed to leave time for checks, and those checks are now done ahead of time or folded in below.

**Before the OK (no live writes)**
1. The launch candidate passes on the pinned commit: every launch test, s4-house-gates 9/9, s4-bigstage. Q&D follows `wip/s4/release-candidate-recipe.md`.
2. The maintenance build is prebuilt from the same commit.
3. **Hall of Fame preview, for Hayden to sign in the same message.** Career ran migration A on a local copy of today's live Season 3 rows. The wall gets 2 rows:
   - **David Fraser:** World Championship, tier 6, best avg 131.1, best leg 9, 9 titles, 70 × 180, high finish 161.
   - **Hayden Kelly:** Regional rep, tier 2, best avg 98, best leg 12, 4 titles, 7 × 180, high finish 157, flagged mixed (test play).
   - The third Season 3 save (named 'You', no player row) gets no row: nothing blank on the wall.
4. Phone smoke test on the staging build (`?s4launch=1`), iPhone and Android: it loads, Season 4 dress, menus, no crash. Saves say Season 4 isn't open yet, which is expected while live is still Season 3.

**ONE OK from Hayden (through the Producer) covers this whole sequence.** Any failed gate stops it there.

| ~When | Step | Gate to go on |
|---|---|---|
| T-60 min | Migration B + cards C1 (additive, unused) | Block P: S3_ACTIVE, Season 3 md5s unchanged. Block C: 60 cards / 0 active. |
| T-30 | Post the window. Every mate finishes, sees "Saved", closes the app fully. | All confirm. |
| T-10 | Block P, then backups: check PITR (Database → Backups). Run block E (the export) and match its counts to P. | Counts match. |
| T0 | Migration A | Block V1 all green. The Hall of Fame equals the preview signed above. |
| T+5 | Q&D deploys the release (LAUNCH_ON) | Version on a phone; Season 4 on a plain open. |
| T+12 | Block V2: S4_ACTIVE | ok |
| T+13 | Cards C2, then block C | 60 / 60 / 4 / 144 |
| T+15 | Hayden canaries, then the others one at a time | Block W after each |

Total: about 75 minutes from the first write to the canary. B + C1 can also run earlier the same day.

**Covered by the same OK, for the undo path:**
- block X (pause): anyone may run it anyway;
- block C2R (cards off);
- block Z (relaunch), only after a fix has passed its tests.

**Hayden's own steps:** push the game4.js launch edit (`wip/s4/game4_launch.patch`) before the sequence; reply "OK" to the one message; be the canary.

## Launch-day risk review (Career, 30 Nov 17:10)

Ranked; each with what closes it. Open items block pinning the launch commit.

| # | Risk | Status | What closes it |
|---|---|---|---|
| 1 | **The first-open Season 4 dress ignored the launch.** src 4.54's `tc/s4boot.html` decides the look in the page head from `?s4`/`tops_s4` alone. On launch day a plain open would have shown the old Season 3 loader with undressed screens, and `?s4=0` with a saved `1` would have dressed the archive. | **Fixed** on car-s4-launch-r 297f1cc4: launch.js moves into the head before s4boot, and s4boot follows `TOPS_LAUNCH`. Test: s4-launch-boot. | Q&D: keep this order when merging. |
| 2 | **The pinned commit must contain every Season 4 branch at its gated version.** src 4.54 still has the house catalogue from before the shared-save contract. Releasing Engine's hub with that file would fill defaults into the hub's slots. | Open | Pin only a commit that includes car-s4-living2 ≥ e2ac6283, eng-s4-screens with Engine's last two gates closed (no fallback purchase writer; compare defaults by kit id), exp-s4-bigstage and car-s4-launch-r. Then run the merged gates (T-1 step 2). |
| 3 | **No point-in-time recovery** (Pro plan, add-on not confirmed). The recovery point would be up to 24 h old. | Open (Producer to check Database → Backups) | If PITR is off: block E's export is the recovery point; check its row counts against P before migration A (T-10 updated). |
| 4 | **Server packs before C2.** Between S4_ACTIVE and C2 (~1 min), packs roll only the 144. | Accepted | Harmless: Hayden canaries after C2. |
| 5 | **A phone keeps the old build** (CDN or HTTP cache). The service worker is a no-op, so it isn't the cause. | Covered | Close the app fully; version check in the menu; old tabs can't write Season 3 or Season 4. |
| 6 | **The Hall of Fame blank name** (a Season 3 save named 'You' with no player row). | **Resolved** | The preview on today's live rows: that save gets no row. The wall has 2 rows (David, Hayden). |
| 7 | **A late card HOLD.** | Covered | s4-cards4-sql fails on stale files; C2 reconciles. |
| 8 | **The maintenance build drifts from the release.** | Covered | Built from the pinned commit (T-1 step 4); s4-launch-maint and s4-launch-boot cover it. |
| 9 | **Migration A can't be undone.** | Covered | The no-go list, then V1, before any Season 4 step. |

## Who does what

| Who | Job on the day |
|---|---|
| **Hayden** | Pushes the game4.js launch edit (`wip/s4/game4_launch.patch`) before the day. Signs off the Season 3 Hall of Fame rows. OKs migration B + C1 (T-1), migration A, the switchover and C2 (launch day). Is the canary: plays first. |
| **Producer** | Calls go / no-go at every gate. Posts the window, the pause and the all-clear to the mates. Runs every live SQL block (or OKs Career to run it). |
| **Q&D** | Builds and releases the launch release (LAUNCH_ON true) and the maintenance build (TOPS_MAINT=1). Runs the gates. Deploys to main. |
| **Career** | Prepares the SQL. Runs the read-only checks. Watches every player's init and saves. Raises a rollback when a trigger fires. |
| **Engine** | On call for a client fix. Rebuilds the maintenance build with any release change. |

**Pause authority:** anyone on the team may run the pause (block X) without approval when data is at risk. That's the only live write allowed without the Producer's OK. Every other trigger: Career or Q&D raises it, and the Producer decides.

## No-go rules

- **No migration A** until all of these are true:
  - all five players confirmed a final "Saved";
  - block P matches;
  - the backup steps are done;
  - the release and maintenance builds are both built from the pinned commit and pass their gates;
  - Hayden signed off the Hall of Fame rows (staging copy).
- **After migration A, any failed gate leaves the server in MAINTENANCE.** Nobody plays Season 4 and Season 3 stays closed. Fix forward, then carry on from the failed gate.
- **No S4_ACTIVE** until block V1 is all green and the deployed release is verified on a phone.
- **Times are guides, not deadlines.** GitHub Pages can be slow, and each step waits for its check.

## The day before (T-1)

1. **Migration B on live** (additive, unused until launch). Producer runs `sql/s4/B_s4_namespace.sql` after the OK. Career posts block P: `S3_ACTIVE`, the S3 functions' md5s unchanged.
1a. **Cards C1 on live** (same OK, right after B). Producer runs `sql/s4/C1_cards4_seed.sql`. Before that, Career re-runs `python3 tools/cards4-sql.py` and `node tests/s4-cards4-sql.js`: the test fails if the files are stale against today's catalogue, so a card Director holds late can't slip through. C1 checks every Season 4 row against the manifest and rolls back whole on a clash. C2 reconciles to the manifest (held cards off, rewards exact), so it is safe to re-run after a late HOLD. Career then runs block C (read-only): 60 S4 cards, 0 active, 0 rewards; the 144 unchanged.
2. **Tests green on the pinned release candidate.** The pinned commit is the launch commit, written into the release notes. CI runs the launch tests on Postgres 17, the same as live:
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
   - s4-launch-pause
   - s4-launch-build
   - s4-cards4-sql (the cards SQL: inert seed, switch-on, a later HOLD reconciled, a clash rolls back, and the files are fresh for today's catalogue)
   - s4-launch-boot (the first-open Season 4 dress follows the launch decision)
   - the merged Season 4 gates on the same commit: s4-homecat-page (required, must not SKIP), s4-house, s4-house-custom, s4-homeitems, s4-homecat, s4-cards4, s4-cards4-page, s4-introcard, s4-bigstage, s4-hub
3. **Hayden's game4.js edit is on src.** With LAUNCH_ON false the game is exactly today's: s4-launch-flag's "off" rows check this.
4. **The maintenance build is prebuilt from the pinned commit** (Q&D):
   - Build it: `TOPS_MAINT=1 node build.js`, kept on a wip branch ready to copy to main.
   - On a phone it must show the Season 3 archive and the paused banner, with no way out from the address bar.
5. **Device dry run on staging** (`TOPS_GAME4_LAUNCH=1`, `?s4launch=1`):
   - Phones: iPhone and Pixel.
   - Accounts:
     - an existing S3 player;
     - a `?s4=1` tester;
     - a signed-out guest;
     - a guest who then signs in.
   - Two phones on one account at once.
   - An old tab left open from the day before (see "old tabs").
6. **Hall of Fame sign-off.**
   - On the staging copy, run migration A and post the Season 3 rows: `select * from tops_history where season = 3`.
   - Hayden signs them off player by player.
   - Any test play to mark: Producer adds `tops_s3_provenance` rows (exact SQL from Career) before launch day.

## Launch (T0 = the start of the posted window)

| ~When | Who | Step | Must be true to go on |
|---|---|---|---|
| T-30 min | Producer | Post the window. Every mate finishes their match, sees "Saved", then **closes the app fully** (home-screen apps too). | All five confirm. |
| T-15 | Career | Block P. | `S3_ACTIVE`; counts and hashes recorded. |
| T-10 | Producer | **Backups:** the project is on Supabase **Pro**: daily backups (7 days); point-in-time recovery is a paid add-on. Check Database → Backups. **If PITR is off, the block E export IS the recovery point:** run it, check its row counts equal block P's, and keep the file off the repo. Note the time. | Export done and counts match P. |
| T0 | Producer (Hayden OK) | Run **migration A** (`sql/s4/A_close_s3.sql`, pinned commit). Season 3 closes and the state becomes MAINTENANCE. | Block V1 all green. The fingerprints taken now are the cut-off baseline. |
| ~T+5 | Q&D | Release: `tc/launch.js` `LAUNCH_ON = true` (one line, on the pinned commit). Run the gates, then deploy main. | The build gate passes (it refuses LAUNCH_ON without the game4 edit). |
| ~T+10 | Q&D | Open the site on a phone (a fresh tab). | The menu shows the release version. A plain open shows Season 4. `?s4=0` shows the archive. No maintenance banner. |
| ~T+12 | Producer | Block V2: `S4_ACTIVE`. | Returns ok. |
| ~T+13 | Producer | **Cards C2** (`sql/s4/C2_cards4_on.sql`), then Career runs block C again. | 60 active (minus any HOLD), the 4 rewards set, Home Sweet Home none, `_tc_roll` md5 = the tested one. |
| ~T+15 | **Hayden (canary)** | Open the game. Sign in. Play a match to the end. Make a purchase. Open a pack (a new Season 4 card can show). Close the app fully, reopen, and check it's all there. | Block W: one `tops_saves_s4` row; `s4_init`, no `s4_init_fail`; `sv` going up; the reload shows the same bank and match. |
| after the canary | The other four, one at a time | Open the game (fresh, app closed first) and check the version in the menu. | Block W after each player: an init, then saves. |
| T+24 h | Career | Block R (the 24-hour report). | |

**Old tabs:** a tab left open from before the release keeps the old game until it's closed. The server protects the data either way:
- Season 3 is closed, so an old tab's save is refused and the player is told.
- An old tab can't write Season 4.

The window message and the all-clear both say to close the app fully. Each player checks the version in the menu. The dry run tries a stale tab on purpose.

## Rollback triggers

| Trigger | Response |
|---|---|
| **Data at risk:** any of these: <br>• a Season 4 `sv` goes down <br>• `born4` changes after init <br>• a save holds another account's data <br>• a Season 3 hash differs from the cut-off baseline <br>• V1 finds a missing or extra archive row | Pause at once (block X). Anyone may. |
| **A broken client:** a blank screen, a crash loop, or a match that won't start, for any player on a current phone. | Pause, then put up the maintenance build. |
| **Any reproducible init failure** (`s4_init_fail`, or "Can't reach the server" while the database is up) for any player. | Stop the rollout (nobody else opens). Pause if it repeats after one retry. |
| **Cards wrong** (a pack error, a card with no art, a set reward unlocked without the cards) | Block C2R (cards off; Season 4 keeps running). Fix, then C2 again. |
| **Any unexplained failed save** (`s4_save_err` that isn't `stale` or `paused`), or a conflict copy for a player using one device. | Stop the rollout. Investigate. Pause if it's not a network blip. |

With five players we watch every account, so one unexplained failure is enough to stop.

## Rollback steps

1. **Pause (block X).** Then run block Y to check the pause holds:
   - open clients stop saving and say "Season 4 is paused for a fix, your progress is safe";
   - unsent progress stays on each phone;
   - nobody new can start.

   The pause waits for any save already in flight, so once it returns, nothing earlier can still land (s4-launch-pause).
2. **If the client is broken (Q&D):** copy the prebuilt maintenance build to main. Everyone then gets:
   - the Season 3 archive, read-only, with no way out of it from the address bar;
   - the paused banner.

   It never touches a phone's Season 4 progress. Tested by s4-launch-maint.
3. **Tell the mates (Producer):** "Season 4 is paused for a quick fix. Your progress is safe on your phone and on the server. Don't clear your browser data or reinstall. We'll say when it's back."
4. **Fix, then relaunch:**
   1. Fix, run the tests and get ChatGPT's review.
   2. Q&D releases (LAUNCH_ON still true) and checks the version on a phone.
   3. Producer runs block Z.
   4. Hayden canaries again: open, check that his waiting progress arrived, play, reload.
   5. Then the others.

   Phones send their waiting progress once (s4-launch-rollback, s4-launch-maint).
5. **All-clear (Producer):** "Season 4 is back. Close the app fully and open it again. Check the version in the menu reads <version>."
6. **Never:**
   - drop or truncate a `tops_*s4*` table;
   - reopen Season 3;
   - restore a backup over the live database;
   - copy an archive save over anything;
   - run DELETE on saves.

   Recovery from a backup goes to a separate project or branch and is read from there, so it never overwrites newer Season 4 progress. Every fix moves forward on the one timeline.

## SQL blocks (read-only unless marked)

**P: pre-check (T-15).**

```sql
select state from public.tops_season;  -- S3_ACTIVE
select count(*), md5(string_agg(user_id::text || data::text, '|' order by user_id)) from public.tops_saves_s3;
select count(*), md5(string_agg(t::text, '|' order by t::text)) from public.tops_players_s3 t;
select proname, md5(prosrc) from pg_proc where proname in ('tops_save3_put','tops_upsert3','tops_save4_put','tops_init4','tops_season_set') order by 1;
```

**E: the Season 3 export (T-10).** Producer downloads the result as a file and keeps it private, off the repo. It holds the players' raw saves.

```sql
select jsonb_build_object('at', now(), 'saves', (select jsonb_agg(to_jsonb(s) order by s.user_id) from public.tops_saves_s3 s),
  'players', (select jsonb_agg(to_jsonb(p) order by p.id) from public.tops_players_s3 p));
```

**V1: after migration A.** Every query must give the expected result.

```sql
select state from public.tops_season;                                                    -- MAINTENANCE
-- the archive = the live tables, row for row (missing or extra keys show up; a plain join would hide them)
select count(*) from public.tops_saves_s3 l full join public.tops_saves_s3_final f using (user_id)
  where l.user_id is null or f.user_id is null or l.data is distinct from f.data;        -- 0
select count(*) from public.tops_players_s3 l full join public.tops_players_s3_final f using (id)
  where l.id is null or f.id is null or row(l.*)::text is distinct from row(f.*)::text;   -- 0
select count(*) from public.tops_saves_s3_final s full join (select * from public.tops_archive_meta where season = 3 and kind = 'save') m on m.key = s.user_id
  where s.user_id is null or m.key is null or m.md5 <> md5(coalesce(s.data::text, ''))
     or m.sv is distinct from nullif(s.data ->> 'sv', '')::bigint;                         -- 0
select count(*) from public.tops_players_s3_final p full join (select * from public.tops_archive_meta where season = 3 and kind = 'player') m on m.key = p.id
  where p.id is null or m.key is null or m.md5 <> md5(row(p.*)::text);                     -- 0
-- the cut-off baseline (record it; R compares against it)
select md5(string_agg(user_id::text || data::text, '|' order by user_id)) from public.tops_saves_s3_final;
select md5(string_agg(t::text, '|' order by t::text)) from public.tops_players_s3_final t;
-- the Hall of Fame rows = the signed-off staging rows
select who, tier, title, titles, worlds, t180, mixed from public.tops_history where season = 3 order by who nulls first, pid;
```

V1 also includes a **Season 3 write attempt under a player's permissions** (marked as a write; it is rolled back, and the Producer runs it). Use Hayden's user id:

```sql
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"<hayden user id>","role":"authenticated"}', true);
select public.tops_save3_put('{"sv": 999999}'::jsonb);  -- expect {"ok":false,"err":"season closed"} or the error 'season closed'
update public.tops_saves_s3 set data = data where user_id = '<hayden user id>';  -- expect: permission denied / season closed
rollback;
```

**V2 (marked: a write): open Season 4 (Producer).**

```sql
select public.tops_season_set('S4_ACTIVE', 'launch');
select state, changed_at, note from public.tops_season;  -- S4_ACTIVE
```

**W: watch after each player, then every few minutes for the first hour.**

```sql
select user_id, sv, data -> 'born4' as born4, (data -> 's3sum') is not null as s3sum, created_at, updated_at
  from public.tops_saves_s4 order by updated_at desc;
select user_id, reason, at from public.tops_s4_conflict order by at desc limit 20;
select l.user_id, l.at, e ->> 'k' as kind, e -> 'd' as detail
  from public.tops_log l, jsonb_array_elements(l.events) e
  where l.at > now() - interval '1 hour' and e ->> 'k' in ('s4_init', 's4_init_fail', 's4_conflict', 's4_adopt', 's4_save_err', 's4_paused', 's4_stopped', 's4_broken_build')
  order by l.at desc;
```

Career keeps each run's `(user_id, sv, born4)`. An `sv` lower than the last run, or a different `born4`, is a data trigger.

**X (marked: a write): pause.** Anyone may run it when data is at risk.

```sql
select public.tops_season_set('S4_PAUSED', '<reason>');
```

**Y: after a pause.**

```sql
select state, changed_at, note from public.tops_season;  -- S4_PAUSED
select user_id, sv, updated_at from public.tops_saves_s4 order by updated_at desc;  -- no updated_at after changed_at
```

**Z (marked: a write): relaunch.**

```sql
select public.tops_season_set('S4_ACTIVE', 'relaunch: <fix>');
select state from public.tops_season;  -- S4_ACTIVE
```

**R: the 24-hour report.**

- Inits by source (`born4.from`): archive, none or local.
- Stale rejections (`s4_conflict`, `s4_adopt` with why=conflict) and `s4_save_err`.
- Conflict copies stored.
- Init failures.
- Season 3: the two `_final` hashes equal the V1 cut-off baseline, and the live S3 tables still equal the archive (V1's full joins return 0).
- Season 4 rows = the players who opened the game, each with an `sv` that only went up.

**C: the cards check (read-only; after C1 and after C2).**
```sql
select (select count(*) from tc_cards where set_id like 's4\_%') s4_cards,
       (select count(*) from tc_cards where set_id like 's4\_%' and active) s4_active,
       (select count(*) from tc_card_sets where id like 's4\_%' and completion_cosmetic is not null) s4_rewards,
       (select count(*) from tc_cards where set_id not like 's4\_%') old_cards,       -- 144
       (select md5(pg_get_functiondef('public._tc_roll(numeric,jsonb)'::regprocedure))) roll_md5;
-- after C1: 60, 0, 0, 144, the live md5. After C2: 60 (minus HOLD), 60 (minus HOLD), 4, 144, the md5 of C2's function.
```

**C2R: cards off (live write, Producer OK; anyone may run it when a card bug puts data at risk).** Cards already owned stay owned; packs go back to the 144.
```sql
begin;
update public.tc_cards set active = false where set_id like 's4\_%';
update public.tc_card_sets set completion_cosmetic = null where id like 's4\_%';
-- the Season 3 _tc_roll body, as read from live on 30 Nov
create or replace function public._tc_roll(p_leg numeric, p_odds jsonb) returns text language plpgsql set search_path to 'public' as $function$
declare r numeric := random(); v_rar text; acc numeric := 0; rest numeric; k text;
begin
  if r < p_leg then v_rar := 'legendary';
  else
    rest := 1 - (p_odds->>'legendary')::numeric;
    r := (r - p_leg) / (1 - p_leg) * rest;
    foreach k in array array['common','uncommon','rare','epic'] loop
      acc := acc + (p_odds->>k)::numeric;
      if r < acc then v_rar := k; exit; end if;
    end loop;
    v_rar := coalesce(v_rar, 'epic');
  end if;
  return (select id from tc_cards where rarity = v_rar and active and not exclusive order by random() limit 1);
end $function$;
commit;
```

## Android (Producer: a tester from the TOPS chat on the launch build)

| # | Risk | What the tester checks |
|---|---|---|
| A1 | **Sign-in from the home-screen app.** Google sign-in can open in a Chrome tab and leave the session in the browser, not the installed app. | Sign in from the installed app. Back in the app, the career is there and "Saved" shows after a match. |
| A2 | **The system back button.** It can close the app or skip a sheet's own close, for example mid-renovate or mid-buy. | Back during the Customise sheet, the renovate confirm, a match and the walk-on. Nothing is charged twice; the app doesn't exit with unsaved progress. |
| A3 | **Clearing site data or storage.** This wipes the local Season 4 slot. | Only after the first cloud save: reopen, sign in, and the cloud copy comes back. |
| A4 | **Battery saver and background tabs** throttle timers, which can delay the save push. | Play a match, switch apps at once, come back. It saves once; no conflict copy. |
| A5 | **The address bar and keyboard resize the viewport** (vh units, the fixed bottom nav, the Tonight card). | 360 × 640-class phone: Play tonight above the fold; the nav isn't covered by the keyboard. |
| A6 | **WebGL on low and mid-range GPUs** (Mali/Adreno): the room plate, the 3D match and Big Stage FX. | Frame rate in a match; no black room; Big Stage on and with `?bs=0`. |
| A7 | **Samsung Internet** (if the tester uses it): storage and WebGL differences. | The same checks as A1–A6 in Samsung Internet, if that's their browser. |
| A8 | **Font size / display size set larger.** Text overflow on chips and buttons. | A system font at 115–130%: the Tonight card, Customise chips, money lines. |

The service worker is a no-op, so no stale-build risk beyond the usual HTTP cache.
