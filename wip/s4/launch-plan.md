# Season 4 launch plan, v3 (Career with Q&D, 30 Nov): ChatGPT 9.3 APPROVE for implementation

**Goal:** one release turns Season 4 on for everyone. Every player starts exactly one fresh Season 4 career. Season 3 is closed, archived and shown in the Hall of Fame. No save is ever lost or overwritten.

ChatGPT review history:
- r1 scored v1 6.5, CHANGES REQUIRED, with 8 P1s; v2 answered them (marked **[P1-n]**).
- r2 scored v2 8.0, with 6 contract-level P1s; v3 answers them (marked **[r2-n]**).

## 0. What exists today (checked 30 Nov: src 6fb85d6 v4.45, Supabase thyirfwoqkshsaqowdpe)

| Piece | State |
|---|---|
| Save namespace | game4.js line 7 picks `TOPS_SAVE_NS` from `S3FLAG` (`S3_DEFAULT=true`): `doubleout_s3` / `tops_saves_s3` / `tops_save3_put` / `tops_players_s3` / `tops_upsert3`. |
| Save guard | `tops_save3_put(p_data)` rejects only if the stored `sv` is higher, or equal from another device. |
| Direct table writes | `tops_saves_s3` has RLS own-row INSERT/UPDATE policies, so a client can write the table directly and skip the guard. |
| S4 flag | v09.js reads localStorage `tops_s4 === '1'`. rb/s4hub.js, tc/town.js and tools/town/glue.js each re-read it. game4.js decides the namespace before v09 runs. |
| Hall of Fame | view `tops_history` (seasons 1-2 from frozen tables; anon can SELECT the view only). No Season 3 rows. |
| Snapshots | `tops_saves_s3_snap_20261129` and `tops_players_s3_snap_20261129` (RLS on, no policies). |
| Testers | Testers on `?s4=1` played S4 rules inside their Season 3 save. S4-only events are tagged `s4:true` in tc/circuit.js, so their wins can be told apart. |
| Offline app | No service worker or PWA cache, so a reload gets the new build. Home-screen tabs left open keep the old build until reloaded. |

## 1. The cut-over, as a state machine [P1-1, P1-8]

| State | Season 3 | Season 4 | How you get there |
|---|---|---|---|
| **S3 ACTIVE** | writable | flag-only testing | today |
| **MAINTENANCE** | closed: the server rejects all S3 writes | not live | Producer posts the window. Every mate finishes their match and syncs (the game shows "Saved"). Then migration A runs. |
| **S4 ACTIVE** | read-only archive | live: init once, resume ever after | archive verified, then the release goes out |
| **S4 PAUSED (rollback)** | still read-only (no reopening, so there's one timeline) | saves kept and untouched | revert the static site. The old build can play but can't save to S3; it says so. Relaunch resumes every S4 save. |

**The state lives on the server [r2-6].** `tops_season(state)` is one row, and every write function checks it:

| state | S3 writes | `tops_init4` | `tops_save4_put` / `tops_upsert4` |
|---|---|---|---|
| S3_ACTIVE | allowed | refused | refused |
| MAINTENANCE | refused | refused | refused |
| S4_ACTIVE | refused | allowed | allowed |
| S4_PAUSED | refused | refused | refused |

- **Rollback = flip the state to S4_PAUSED first.** Open clients stop saving at once: their next save is refused with `paused`, the game shows "Season 4 is paused for a fix, your progress is safe", and unsent progress is kept locally under the account key.
- If the client itself is broken, a prepared **maintenance build** goes up instead of the old release. It shows the S3 archive read-only and the paused notice, so it never relies on an old build understanding the new server rules.
- **Relaunch:** set S4_ACTIVE. Every client resumes its S4 save from the server.

Migrations are additive only. A rollback never drops S4 tables or un-archives S3.

## 2. Server

### Migration A: close and archive Season 3 (Hayden approves) [P1-1, P1-6]
1. **Close writes, in one transaction [r2-4]:**
   1. `lock table tops_saves_s3, tops_players_s3 in exclusive mode`. Reads continue. A save already running finishes first and is in the archive; a save arriving later waits.
   2. Add a `BEFORE INSERT OR UPDATE OR DELETE` trigger on both tables that raises `season closed`. A waiting save runs into the trigger after the commit, so it's rejected and never accepted then left out.
   3. `tops_save3_put` and `tops_upsert3` return `{ok:false, err:'season closed'}`. Drop the INSERT/UPDATE policies; revoke insert/update/delete from anon/authenticated.
   4. Audit: every function whose body touches an S3 table is listed in the migration notes and closed.
   5. Copy the final tables (step 2), record the hashes, set `tops_season.state = 'MAINTENANCE'`, commit.
   - An old cached client, a reconnecting device or `?s4=0` can't change the season after this. Its local copy stays on the device.
   - **Test:** two real connections, one saving while the other runs the cut-off. The save is either in the archive or rejected, never accepted and missing.
2. Archive:
   - `tops_saves_s3_final` and `tops_players_s3_final`, plus `tops_archive_meta(season 3, cut_at, migration version, deploy commit, per-row user_id, sv, md5(data))`;
   - RLS on, no policies, no grants, so nobody reads the raw save JSON;
   - Q&D compares the hashes with the live tables before step 3 of section 1.
3. Hall of Fame, Season 3:
   - Source: the frozen save is the authority. Every player with a frozen save gets a row, even with no leaderboard row. Leaderboard stats are joined in.
   - Fields: who, season 3, name, top level reached, titles, Worlds furthest (from `circuit.history` id `worlds`), World champion (Worlds `fin='W'`), best avg, best leg, matches, 180s (`t180`), highest checkout (`hf`). Missing values are null, not 0.
   - Titles = `fin='W'` on Season 3 events only. Events tagged `s4:true` (PL nights, Killer, Cricket, groups, play-offs) are excluded. The list of Season 3 event ids is written into the view.
   - Exposed only through `tops_history` (aggregates). Seasons 1-2 rows are unchanged (checked by hash in the test).
4. **Testers' archives [P1-5, r2-5]:** no clean pre-test snapshot exists (the 29 Nov snapshot is after S4 testing began). So the policy is to label, not rebuild:
   - The full saves are kept as they are, test play included.
   - A player whose save holds any `s4:true` event, or whose match log has S4-rule matches, gets `mixed = true` on their Season 3 row.
   - The Hall of Fame shows their records with a "includes Season 4 test play" note. Titles still count only Season 3 events.
   - The First Night Back card uses the same row and the same note, so the two never disagree.
   - Before S4 ACTIVE, Career posts a per-player table on S4-PLAN covering every Hall of Fame record (titles, Worlds, best leg, best avg, 180s, checkout, level) and where each came from. The Producer and Hayden sign it off by hand (five players).

### Migration B: the Season 4 namespace [P1-2, P1-3]
1. `tops_saves_s4(user_id pk, data, sv, updated_at)`. RLS: own-row SELECT only, with no insert/update/delete policy or grant. Every write goes through the functions below (security definer, `auth.uid()`).
2. `tops_init4(p_seed jsonb)` creates the account's one S4 save atomically:
   - `insert ... on conflict (user_id) do nothing`, then return the row that exists;
   - **the server sets `sv = 1`**;
   - two devices racing both get the same save, and the loser adopts it before any career play;
   - a retry, including after a lost response, returns the committed save; it never resets.
   - The seed is validated: schema4, an allow-listed identity, and a fresh-career shape (Pub, starting bank, no history).
3. `tops_save4_put(p_data jsonb)` is a compare-and-set write. **The server owns the version [r2-1]:**
   - The client sends `base` (the `sv` the server last acknowledged) inside `p_data`, so the call signature doesn't change in v11/v16/game4.
   - The server runs `update ... set data = p_data with sv := sv+1, sv = sv+1 where user_id = uid and sv = base`. Any `sv` the client wrote into the JSON is ignored and overwritten, so the column and the JSON always agree.
   - It returns `{ok:true, sv}`, and the client takes that as its new base. Only now does the game say "Saved".
   - A stale base returns `{ok:false, err:'stale', sv, data}`.
     - The losing device stops saving.
     - It sends its rejected save to `tops_s4_conflict_put(p_data)`, a server table, own-row and insert-only. A local copy goes under `tops_s4_conflict:<uid>:<time>` (the last 5 are kept).
     - It adopts the server save and never retries the stale payload against the new base.
     - The player sees "Your other device was ahead. This device's last session is saved for review."
4. **Status:** `tops_init4`, `tops_save4_put` and `tops_upsert4` refuse unless `tops_season.state = 'S4_ACTIVE'`, so migration B can go in early and stay inert.
5. `tops_players_s4` + `tops_upsert4` (the S3 token check and best-leg range); view `tops_bestleg_s4`.
6. `tops_s3_mine()` returns `{status: 'found'|'none', summary}`: the caller's own frozen S3 summary fields (not the JSON). The rollover uses it.
7. **Acceptance (security):**
   - Every security-definer function sets `search_path = public` and uses schema-qualified names, rejects a null `auth.uid()`, and takes ownership only from `auth.uid()`.
   - Execute is revoked from public and granted to `authenticated` only.
   - Raw archive JSON is unreadable by anon and authenticated; `tops_history` exposes only the listed fields.
   - Nobody can write another player's leaderboard row.
   - All of this is tested through the real Supabase roles (anon key + two test users), not as the Postgres owner.

## 3. Client

### One launch decision, made first [P1-7]
- A small inline script at the top of the page (build.js head, before game4.js) resolves `window.TOPS_LAUNCH = Object.freeze({season, s4, ns})` once.
- game4.js (one line, Hayden pushes) takes `TOPS_SAVE_NS` from it. v09, rb/s4hub.js, tc/town.js and tools/town/glue.js read `TOPS_LAUNCH.s4`; their own copies go.
- So S4 rules always mean the S4 namespace. "S4 rules in the S3 save" can't happen after launch.
- Season-4 tuning only: an S4 career never reads S3 remote tuning.

| URL / stored | Result |
|---|---|
| fresh install, no param | S4 |
| old `tops_s4='0'` | S4 (the launch ignores the old key) |
| old `tops_s4='1'` | S4 |
| `?s4=0` | S3 archive, read-only (plays offline, saves rejected, says so) |
| `?s4=1` | S4 |

### The once-only rollover: tc/rollover.js [P1-2, P1-4]
It runs before any S4 career screen.

1. **Signed in, in this order [r2-2]:**
   1. Read your S4 row (select own row). If it exists, adopt it and stop. A save with progress is never reset, even without a `born4` stamp.
   2. Confirmed absent (the query succeeded with no row): call `tops_s3_mine()`. `found` gives the summary; `none` gives `born4.from='none'`.
   3. Build the seed from the identity allow-list (name, creator look, settings: sound, caller, accessibility) and the summary. No kit, money, home, records or old objects.
   4. Call `tops_init4(seed)` and adopt what it returns, which may be another device's save. Only then can career play start.
   - **Any failure, timeout or unauthorised result at any step creates nothing:** "Can't reach the server, try again". A network error is never taken as "no S4 save" or "no history".
   - A timeout after the server committed is covered by step 1 on the retry.
2. **Signed out:**
   - local init from local `doubleout_s3` (`born4.from='local'`);
   - S4 saves to `doubleout_s4:guest` locally.
3. **Sign in later (guest to account) [r2-3]:**

   | The account has | What happens |
   |---|---|
   | an S4 save | adopt it; the guest career is kept under `doubleout_s4:guest:<time>` as "an offline career on this device" |
   | S3 history, no S4 save | a fresh init from the account's S3 archive (step 1); the guest career is kept, not imported |
   | no history at all (a new account) | the player is asked "Use the career you started offline?"; yes = `tops_init4` with it, no = fresh |
   | unclear (the archive read failed) | nothing is adopted; the guest career is kept; retry |

4. **Another account's local S3** isn't a source: signed-in players use the server archive only. Every local key Season 4 writes is account-scoped (`<purpose>:<uid>` or `:guest`), so switching accounts on a device never mixes them.
5. **Crash safety:** the seed is written locally under `doubleout_s4_pending:<uid>` before the RPC.
   - A crash before the RPC re-runs the same seed: the same result, idempotent.
   - A crash after it is covered by step 1.
6. **Stamps:** `save.born4 = {at, from, v:1}` plus `save.schema4 = 1`. These are metadata, not a lock.
7. **First night back:** reads `save.s3sum` and is marked seen only when dismissed.

### Kit looks-only for everyone
Every career starts fresh, so the mid-season balance worry is gone. A carried look grants no kit: the look is cosmetic, and stats come from kit points, which reset.

### Pending at the cut-off
- Live S3 events and open TAB bets stay in the archive as they are. Nothing is settled or refunded into S4.
- The welcome card says "your Season 3 ended mid-event at X".

## 4. Release checklist (Q&D)
- [ ] car-s4-wire released; Engine's TAB card released.
- [ ] Migration B applied early (additive, unused until launch) and the SQL tests pass.
- [ ] tc/rollover.js, the launch config, the game4.js line (Hayden), the v09 and 3 re-reads, firstNight on `s3sum`; all tests below PASS.
- [ ] Device dry run on a staging build against a copy: iPhone + Pixel; fresh install; existing S3 player; `?s4=1` tester; signed out; guest then sign-in; two phones signing in at once.
- [ ] Rollback rehearsal on staging: launch, play, buy, flip to S4_PAUSED (open clients stop saving and keep progress), put up the maintenance build, relaunch. S4 is intact and S3 unchanged.
- [ ] The maintenance build prepared and tested against S4_PAUSED.
- [ ] Producer posts the maintenance window; the mates sync.
- [ ] Migration A (Hayden OK): S3 closed, archive hashes match, Hall of Fame Season 3 rows posted; the per-player archive table signed off.
- [ ] ChatGPT 8/10 on the release, then Q&D PASS, then release.
- [ ] At launch, check each player's init as it happens (five players), not just after 24 h. After 24 h: post init sources, stale rejections, conflicts stored, init failures (tops_log `s4_init`, `save_stale`), S3 hashes unchanged, S4 rows = players who have opened the game.

## 5. Tests
| Test | Proves |
|---|---|
| **s4-launch-flag.js** | The URL/stored matrix above. Every S4 module is on with the S4 namespace, or every one is off with the S3 namespace. No mixed state in any row. |
| **s4-launch-rollover.js** (page, mocked RPCs) | Signed-in S3 player: seed from `tops_s3_mine`, identity allow-list only, fresh Pub career, local S3 byte-identical. Existing S4 without `born4`: adopted, never reset. A failed or timed-out `tops_s3_mine`/`tops_init4`: nothing created and a retry message. Two tabs racing: both end on one save. Crash after the pending write: the same result. Guest then sign-in, both ways. A newer cloud S3 with an older local copy: the summary is the cloud's. A local S3 from another account: ignored. A pending S3 event at the cut-off: shown, not settled. `?s4=0`: S3 plays and a save is rejected with the message. |
| **s4-launch-sql.js** (real Postgres via the real Supabase roles: anon key + two test users; two connections) | `tops_init4` from two sessions at once gives one row, `sv = 1`. Two `tops_save4_put` with the same base: one ok and `sv+1`, one `stale` with the server save. A client-written `sv` is ignored. A direct INSERT/UPDATE on `tops_saves_s4`/`tops_saves_s3` is denied. Another user's row can't be read or written; nor can their leaderboard row. Each state in `tops_season` gates the functions as in its table. **The cut-off race:** a save running while migration A runs is archived or rejected, never accepted and lost. After migration A, `tops_save3_put` gives 'season closed'. |
| **s4-launch-conflict.js** (page, two contexts on one account) | Two devices make different purchases and play different matches at the same time. One save wins; the loser stops saving, its session lands in `tops_s4_conflict` and its local conflict key, it adopts the winner, and it never retries the stale payload. A response lost after the server accepted the save: the retry sees the committed `sv` and doesn't double a purchase. |
| **s4-launch-hof.js** (real SQL on fixtures) | Representative frozen saves (an S3 title, a tester with PL/Killer wins, a Worlds final, a player with no leaderboard row, a renamed player, two players with the same name) give the Hall of Fame rows expected field by field: test wins excluded, `mixed` set for testers, nulls kept. First Night Back shows the same row. Seasons 1-2 are unchanged by hash. |
| **s4-launch-e2e.js** | A fresh S4 career: match, buy a home step, a TAB bet, reload, a second "device" adopts the cloud copy, all intact. |
| Existing tests | S3 tests pinned to `?s4=0`; S4 tests run with no param. |

## 6. P2 (in scope, not blocking)
- Storage quota or unavailable localStorage: no crash, cloud only, pending and conflict data kept where possible; never claim success.
- Save schema check: a malformed server payload is refused, not adopted.
- Archive naming by season, cut-off time, migration version and commit.
- `tops_s4cer` (ceremonies) audited in the flag matrix.
- `?s4=0` practice after launch goes to a separate local key, so the preserved S3 local save is never changed.
- First Night Back dismissal survives a cloud adoption and an interrupted start.
- S3 regression: gameplay parity tests kept apart from the new read-only checks.

## 7. Decisions for the Producer and Hayden (recommendation first)
1. Carry the identity allow-list and reset everything else, the same as Season 3.
2. Season 3 titles = Season 3 events only; tester S4 wins excluded; mixed-rule records labelled, not removed; full saves kept. Signed off per player.
3. `?s4=0` after launch is a read-only S3 archive (no reopening).
4. Hayden approves migrations A and B and the `tops_season` switch, and pushes the one game4.js line.
5. Launch after car-s4-wire and the TAB card, in a short maintenance window the Producer arranges with the mates.

## 8. Implementation acceptance (ChatGPT r3; a failure here that threatens saves is a P1)
1. **Pause vs in-flight saves:** `tops_season` changes take the same row lock the S4 write functions take (`select ... for share` in the writers, `for update` in the switch). A save either commits before the pause or is refused; it never commits unnoticed after.
2. **One save in flight per client:** the next save waits for the last acknowledgement, so acknowledgements can't arrive out of order.
3. **Conflict data first:** the rejected payload must be stored (server, or else local) before the server save replaces local state. If both writes fail, the client stops and keeps its state rather than discarding it.
4. **Guest seeds:** the seed validator has two shapes: fresh (rollover) and validated-progressed (a genuinely new account adopting its offline career). The fresh check must not refuse a legitimate guest adoption.
5. **Security definer:** an empty `search_path` with fully qualified names; schema create rights audited.
6. **Provenance:** where evidence is incomplete, records say "may include Season 4 test play". No log entry doesn't prove a player never tested.

P2:
- the Producer can list and read stored conflicts (a view for the pipeline);
- conflicts are kept until resolved, never auto-deleted;
- two signed-out tabs initialising at once;
- a response for a previous account (switched mid-request) is ignored;
- unsent progress from a pause is offered on relaunch through the conflict path, never auto-uploaded on a newer base;
- a one-line note on why S4 test titles aren't counted;
- launch watch = each player's first successful save, not just init.

**Release standard:**
- 9/10 on the implementation review;
- 0 open save-integrity P1s;
- real database concurrency and permission tests passing;
- every player's Season 3 archive checked by hand;
- the rollback and relaunch rehearsal done;
- physical devices tested.
