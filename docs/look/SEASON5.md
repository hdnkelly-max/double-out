# Season 5: The Great Hall. Launch runbook

Written 24 and 25 Dec 2026 by the season agent. Nothing in here has been run on the live database. TOPS 0 runs it. Hayden, 25 Dec 12:08 NZ, passed on by TOPS 0: "Do the season at the same time", so Season 5 goes out in the same release as the new look. A second review comes before any step marked WRITE.

## The order, on one page
Steps 1 to 5 change nothing for the players. Step 6 puts the release out; it plays Season 4. Steps 8 to 13 are one sitting, the same day.

| # | Step | Kind | Stop if |
|---|---|---|---|
| 1 | Block E, then ES: everything a player has, downloaded and checked with `tools/launch/check_export.js`. Block E2 | reads | the check says STOP, or E2 names a table |
| 2 | Block P: count and checksum what is there | reads | anything isn't what the block says, or the outside list has a row |
| 3 | File B: the empty Season 5 tables, the season check, and the one question a phone may ask | adds | an error (then nothing changed) |
| 4 | Block P again. Block N: does the server see which page is asking? | reads | a checksum moved with nobody playing, or N says anything but 4 and 5 |
| 5 | Block S: the final table, and block D: one person twice? Hayden signs | reads, Hayden | a wrong name or number, or D lists somebody and Hayden hasn't said which is theirs |
| 6 | Release the build with the switch on. It plays Season 4. Check it on live | the site | the version isn't on a phone, or a phone shows anything but its Season 4 career and Saved |
| 7 | File B2: three functions of file B, mended | changes three functions nobody uses yet | an error (then nothing changed) |
| 8 | Blocks P, S, E and ES once more (people may have played), then file A: close Season 4 and the cards in the same moment, copy every save and board row, write the final table to the wall | adds, and closes Season 4 for writing | an error. A compares each copy with its table inside the one transaction and undoes itself if one row differs |
| 9 | Blocks V1 and K: counts and checksums, checked again from outside | reads | a `differs` isn't 0, or a `verdict` isn't `SAME`. Then run the undo: Season 4 goes on |
| 10 | File C0: copy the card tables. Block CC | adds, reads | an error (then nothing changed), or a `verdict` isn't `SAME` |
| 11 | Block E3, downloaded. Block E4. `tools/launch/check_export.js` on the two | reads | it says STOP |
| 12 | **The line the check printed, then file C, in one session: empty the card tables. The only step that empties anything, on its own, the last before the opening.** It compares every copy with its table, and the copies with the checked file, and refuses if one row differs | empties | an error (then nothing changed) |
| 13 | Blocks VC and KC, then block V2: open Season 5 | reads, then flips the switch | a `live` isn't 0, or V2 doesn't answer ok. V2 checks A, C, the locks and every copy itself and stays closed if one thing is off |

- **Every file gives up by itself**: any single wait for a table ends after 5 seconds, any single statement after 2 minutes. A file has several of each, so the whole can take a little longer. When it gives up, nothing has changed: run it again.
- **Between step 6 and step 8 people play Season 4 under the new game's career rules.** Keep it to hours, not days. The table Hayden signs is from before the release; run block S again just before step 8 and tell him if a line moved.
- This database also holds Hayden's other projects. The files name TOPS objects only (`tops_`, `tc_`); `tests/s5-launch-sql.js` part 8 proves everything else is the same afterwards.
- **The release can go live at any point.** The page asks the server one question, "which season is open?" (`tops_season_now`), and plays Season 4 until the answer is Season 5. No table yet, no answer, offline or closed for the change-over: Season 4, no error. When it opens, each phone moves over by itself: on its next open, or within a minute if the game is open, never in the middle of a match (`tests/s5-pick.js`).
- C can't come after the opening: it would empty Season 5 cards. It refuses to run then.

## What clears what, and when
**No save is ever deleted, by the server or by a phone.** Season 5 reads and writes other tables and another slot on the phone, and those start empty. That is the fresh start.

| What | Who | When |
|---|---|---|
| Careers, leaderboard, best legs | Nobody clears them. File A closes the Season 4 tables and copies them; the Season 5 tables from file B are empty | From step 13 |
| Cards, picks, unlocks, trades | The server, file C, after file C0 copied them and the downloaded export was checked against the copies | Step 12 |
| Mates' head-to-heads | Nobody. Each match carries the season it was made in; file A marks the old ones Season 4. Season 5 counts from 0 | Step 8 |
| The career on a phone | Each phone, when it hears Season 5 is open: it uses a new slot, `doubleout_s5`. The old slot stays on the phone, untouched | Its next open after step 13 |
| Trophy photos (they only ever lived on the phone) | Nobody. Put aside and shown on the wall, Season 4 | The same moment |
| Little notes on a phone (last match, best leg notice, a match half set up) | Each phone, once | The same moment |

| A phone that... | What happens |
|---|---|
| has the new release open when Season 4 closes | Its next save is refused. It says "Season 4 is paused for a fix" once and keeps the progress on the phone. When Season 5 opens it moves over by itself, after the match |
| still runs the old version (7.10 or earlier), open or cached | The same message, for as long as it stays on the old version. It can't change Season 4 or Season 5: its saves and board posts go to closed tables, its cards are refused, and a friend match it finishes is kept as a Season 4 match. Closing the game and opening it again gets the new one |
| is offline | It plays on with what it has, in the season it was in. Back online it moves over: a fresh career, and the Season 4 progress it never sent goes once to `tops_s4_late` for a person to look at. It is not added to the final table |
| is a guest (never signed in) | Its career stays on the phone in the old slot. The new game starts a fresh one with the same name and player. If the guest signs in later they are asked which Season 5 career to keep. A guest's Season 4 career was never on the server, so it is not in the backup or on the wall |
| loses its connection in the middle of the first save | The first save lands once. Its own reply getting lost is recognised, and nothing played since is dropped |
| is the second phone of one account | One Season 5 save. The other phone picks it up |

## The switch
Two locks, and both must be open before anybody plays Season 5: the line `const SEASON5_ON=true;` in `build.js`, and the season being open on the server (block V2).

- The release is built with the line **on**. Until V2 it is Season 4.
- **One-line off:** make it `false` and release. The build then carries only today's Season 4 launch and save files (`tc/launch.js`, `tc/rollover.js`), byte for byte, with the new look (`tests/s5-switch-off.js`). Before step 8 that is all it takes.
- After step 8 the season on the server is closed or changed over, so use the undo file. Phones on the new release then go back to Season 4 by themselves; no release needed.

## The short version
1. Season 4's saves and leaderboard are closed, copied and never deleted. The wall gets Season 4 with its real champion.
2. Everyone's first open of the new release is a new career at the Kauri Arms: $60, a brass set, same name, same player.
3. An old phone or an old tab can't write anything: Season 5 lives in other tables, under other names, and the server refuses a Season 4 save in any dress.
4. If it goes wrong: pause it (progress is safe), or put Season 4 back exactly as it was.

About 15 minutes from the first closing step to Hayden's first match.

## How Season 4 launched, and what changed
| Season 4 (2 Dec) | Season 5 |
|---|---|
| `sql/s4` B (new tables), A (close and archive), then the switch `tops_season` | Same shape: `sql/s5` B, A, C, then the same switch with three new states |
| Season number typed by hand across the code | One number, `SEASON_NO` in `tc/s5/launch.js`. Slot, tables, functions, save stamps and words follow it |
| `LAUNCH_ON` in `tc/launch.js` | `SEASON5_ON` in `build.js`. Tests: `tests/_season.js` reads the shared tests with this season's names in a Season 5 build, so no test is edited on launch day |
| No way back once closed | `U_undo_s5.sql` brings Season 4 back exactly, tested |
| Season 4's best leg table read Season 3's | Reads its own season |
| Cards carried over | Cards start again (needs Hayden's yes, below) |

## What is archived and what is cleared
| Thing | Before it is cleared | In Season 5 |
|---|---|---|
| Every raw save | `tops_saves_s4_final`: full copy, a hash and version per save in `tops_archive_meta`. The original table stays too, closed | Empty: `tops_saves_s5` |
| Leaderboard | `tops_players_s4_final` + the closed original | Empty: `tops_players_s5` |
| Final standings per player: rank, furthest level, titles, Worlds won and furthest round, trophies, average, best average, best leg, 180s, high finish, matches, wins | `tops_hof_s4`, shown through `tops_history` (Hall of Fame, the opening, the records board) | Seasons 1 to 4 stay viewable |
| Best leg record | In the standings | Empty: `tops_bestleg_s5` |
| Friend results and head-to-heads | `tops_mp_results_s4_final`; the rows stay, marked Season 4 | Start at 0-0 |
| Cards, picks, unlocks, loadouts, trades | One full copy per table: `tc_*_s4_final` | Empty. The catalogue and odds don't change |
| Conflict copies (`tops_s4_conflict`) | Kept where they are, and in the export | Not used |
| Career on the phone | The Season 4 slot stays on the phone, untouched | New slot `doubleout_s5:<account>` |
| Trophy photos on the phone | Put aside under `tops_s4_wall:s4` | Empty |
| Dart telemetry, logs, tuning | Not touched | Goes on |

**Carried over:** name, player model, look, leaderboard id. **Not carried:** card looks, money, kit, house, sponsors, records.

## Season 4 in the game after the launch
- **The opening**, once per returning player: the final table with the real champion crowned, titles, average, 180s and best leg for everyone.
- **Circuit, the wall, Season 4**, for good: the final table with where each player got to, titles, cups, average, 180s and best leg. Tap a player for their seasons. Records (best leg, best average, high finish) are under it.
- Champion means they won the Worlds. If nobody did, the top of the table is called the Season 4 winner.
- Your own trophy photos from Season 4 are under that table, on the phone that took them.
- The names of the cups each player won are in the archive (`tops_hof_s4.trophy_ids`); the game shows how many.

## The cases that could bite, and what happens
| Case | What happens | Test |
|---|---|---|
| A save lands while Season 4 closes | It finishes first and is archived, or it is refused. Never accepted and lost | s5-launch-sql 2 |
| An old tab, or a phone that was offline | Its save is refused, it says so, progress stays on the phone. When that phone opens Season 5, the unsent progress goes once to `tops_s4_late` for a person to look at | s5-launch-old 1 to 3 |
| An old page sends a Season 4 save to Season 5 | Refused by its stamps, even re-stamped | s5-launch-sql 4 |
| An old page earns, picks, wins, wears or trades a card | Refused on the card tables themselves, whichever function it calls | s5-launch-sql 3 and 4, s5-launch-save2 9 |
| Two tabs of the game on one phone | Each puts the other's unsent career aside before it writes. The next sign-in sends the copy to `tops_s5_conflict` | s5-launch-save2 3 |
| Two phones on the first night, one only looked around | The career started on the other one goes up | s5-launch-save2 8 |
| A cloud save is gone | The phone keeps its career and says so. "Keep my local career" puts it back | s5-launch-save2 5 |
| Two phones open Season 5 at once | One save, both on it | s5-launch-old 4 |
| Two phones save at the same moment | One wins. The other keeps a copy of its session, on the phone and the server, and carries on from the winner | s5-launch-conflict 1 |
| The connection drops after a save landed, then the player buys something and comes back | Nothing is lost or doubled, no copy set aside | s5-launch-conflict 2 and 3 |
| Slow first open, the player starts before the server answers | That career becomes the account's career, even if the reply is lost | s5-launch-old 5 |
| Signed out | Fresh start, same player. The old career stays on the phone. Signing in later asks which to keep | s5-launch-old 6, s5-launch-guards 10 |
| Half-finished Season 4 match | Never offered. A match about to start in an old tab is dropped | s5-launch-old 2 and 7 |

## Who does what
| Who | Job |
|---|---|
| **Hayden** | Said go (25 Dec). Signs the standings preview. Plays first |
| **TOPS 0** | Posts the window. Runs every SQL file and block marked WRITE, in this order. Calls go or no-go |
| **Delivery QA** | Builds and releases the pinned commit and the maintenance build. Checks the version on a phone |
| **Anyone** | May run the pause (block X) when data is at risk |

## Before the release is pinned
0. `build.js` says `const SEASON5_ON=true;` and `node tests/s5-launch-build.js` passes on the exact commit.
1. Merge order: `look-season` goes in before or after the others, it doesn't matter. After the last merge run every `s5-*` test again on the merged head.
2. The opening's third card promises a rival, a list and a wrap (branch `look-career`). If any of them doesn't ship, change that line in `tc/look/65season.js`.
3. No other branch may type a season by hand. Check: `git grep -nE "doubleout_s[45]|tops_(saves|players)_s[45]|born[45]" -- tc rb game4.js` shows only comments, `tc/launch.js`, `tc/rollover.js` and `tc/s5/`.
4. The opening uses the newest room pictures in the build. When `s4/look/diorama/palace_r000.webp` and on are there (branch `look-diorama`), the hall reveal plays them by itself.

## Before the window
(Steps 1 to 5. They can run while people play.)
1. **CI green** on the pinned commit, with every `s5-*` test, `s4-launch-sql` and the save tests in the run. Second review of `sql/s5/`, `tc/s5/rollover.js` and `tc/s5/pick.js` (project rule: saves get a second opinion).
2. **Block E**, downloaded, off the server and off the repo. **Block ES** after it, then `node tools/launch/check_export.js`. It must say `SAME`. **Block E2** must be empty.
3. **Block P** (read only). Anything unexpected stops here: it means live differs from what the files were tested on.
4. **WRITE: `sql/s5/B_s5_namespace.sql`.** Adds the empty Season 5 tables. Season 4 plays on. Block P again: the hashes don't move unless someone played. **Block N**, from any computer: it must say 4, then 5. Season 5 cards and friend matches depend on it.
5. **Block S and block D**: the standings as they would be, and anyone who may be in them twice. Send both to Hayden. Two entries with the same name show once on the wall, with the better career. Wrong name or number: fix the cause now, never the archive after it.
6. Delivery QA builds the release and `TOPS_MAINT=1 node build.js` (the maintenance build) from the pinned launch commit (switch on). Keep the maintenance build ready to copy to main.
7. Note the current live tag (24 Dec: `rel-7.10`). That, or the same head with the switch off, is the release to go back to.

Cards start again too: his word was "clear all saves and results", and his rule is that nothing carries over between seasons. The opening asks for file C. If he wants cards kept, that is a change to the files, not a step to skip.

## Launch window
| When | Step | Go on only if |
|---|---|---|
| the same day, first | Release the pinned commit (step 6) | Hayden's phone shows the new look and his Season 4 career, and saves. A second phone too |
| T-30 min | Post: "Season 4 closes at <time>. Finish your match and wait for Saved." | Everyone answers |
| T-20 | **WRITE: `sql/s5/B2_before_close.sql`** | It returns without an error |
| T-10 | Blocks P, S, E and ES again, and the check | `SAME`. S is what Hayden signed, or he knows what moved |
| T0 | **WRITE: `sql/s5/A_close_s4.sql`** (first `set tops.commit = '<sha>';`) | It returns without an error |
| T+2 | Blocks V1 and K | Every line of V1 is as written. K says `SAME` twice, and its `saves` count and checksum are the ones block P gave at T-10. **Anything else: stop, run the undo, Season 4 goes on** |
| T+4 | **WRITE: `sql/s5/C0_cards_copy.sql`**. Then block CC | Twelve times `SAME` |
| T+6 | Block E3, download it. Block E4. `node tools/launch/check_export.js export3.json sums3.json` | It says `SAME` and prints a line |
| T+12 | **WRITE: that line, then `sql/s5/C_cards_reset.sql`**, in one session. Then blocks VC and KC | Everything `left_over` is 0, `gates` is 12. In KC every `live` is 0 |
| T+14 | **WRITE: block V2** (open Season 5) | Returns ok |
| T+15 | Hayden opens the game. The opening shows, the champion is crowned, one tap into the pub. Play a match to the end. Buy something. Close, reopen: all there. Circuit, the wall, Season 4: the final table | Block W: his row, `sv` going up, no `s4_init_fail` |
| after | The others, one at a time. Block W after each | |
| T+24 h | Block R | |

TOPS 0 runs every step.

**No-go:** no A until everyone has closed the game, P matches and the export is on disk. After A, any failed check leaves the season closed: fix it, or run the undo. Never open Season 5 on a failed V1.

## If something breaks
| What you see | Do |
|---|---|
| A card or friend match problem | Block X. It stops cards, loadouts and friend results too; phones keep them and send them after block Z |
| A crash, a blank screen, a match that won't start | Block X. If the page itself is broken, Delivery QA puts the maintenance build on main: practice on the old Season 3 archive, a "Season 5 is paused" bar, no Season 5 save read or written. Fix, release, block Z |
| Only the new look is broken | Open with `?look=0` on that phone while you fix it. It lasts for that open only |
| A save going backwards, someone else's data, a missing career | Block X at once. Then look at `tops_s5_conflict` and `tops_s4_late` |
| The opening shows wrong standings | Not urgent: the wall reads `tops_hof_s4`. Fix the cause with a reviewed SQL file |
| Hayden wants Season 4 back | The undo, below |

The pause waits for any save already running. Phones keep unsent progress and send it when block Z runs.

### How to undo each step
| Step done | To undo it | What it costs |
|---|---|---|
| B | Nothing to do. It added empty tables; Season 4 can't see them. New friend matches get a season number, which Season 4 ignores | Nothing |
| A | The undo file, below. Works before the opening too | Nothing: nobody could play since A |
| C | The same undo file puts every card back, after checking all 12 archives against what C wrote down. One missing or changed and it stops with nothing touched: then the export (E3) is the way back. There is no separate undo for C alone | Nothing |
| The release | `SEASON5_ON=false` and release, or release the tag from "Before the window" step 7. After A it needs the undo file, and then no release | Nothing |
| B2 | Nothing to do | Nothing |
| C0 | The undo file: cards open again for Season 4, the copies are put aside | Nothing |
| V2, nobody has played | Block X, then the undo file | Nothing |
| V2, people have played | Block X, then the undo file | Season 5 careers are set aside, not deleted. Phones that played need the step 4 below |

### The undo
For ending Season 5, not for a bug. Tested before and after the opening.
1. TOPS 0, WRITE: `set tops.undo = 'bring back season 4';` then `sql/s5/U_undo_s5.sql`, in one session.
2. No release is needed: phones on the new release hear that Season 4 is open again and go back to it, on their next open or within a minute of coming back to the game. (Or make `SEASON5_ON` false and release.)
3. Season 4 is open with every save, card and board row as it was at the close. The wall's definition and rights are the old ones, from what file A wrote down. Season 5 (saves, board, cards, friend matches, the late box) is set aside under `*_undone_<time>`, not deleted, and never counted as Season 4. If the season was paused when it closed, it is paused again: `select public.tops_season_set('S4_ACTIVE', 'back');`
4. Look in `tops_s4_late_undone_<time>`: Season 4 progress from phones that had been offline. The phones still hold it too and send it themselves.

### Launching again
**Not with these files.** After an undo, B, A, C0, C and the opening refuse by themselves (`tops_s5_undone`). Phones still hold careers of the undone launch, and a save from one of those could fit a new one by its number. A second launch needs its own table and function names on the server, `GEN` in `tc/s5/launch.js` set to `'b'`, and a review of its own.

**Deleting an account** after the close works for Season 4: the save goes with it, the frozen copy stays, and the undo leaves that player out. Season 3's older lock still refuses a player who has a Season 3 save; that lock needs the same mend one day.

**Never:** drop or empty a `_final` table, restore a backup over the live database, copy an archived save into a live table by hand, or run C on its own.

## SQL blocks
Read only unless marked WRITE. `tests/s5-launch-runbook.js` runs these exact blocks in this order on a throwaway Postgres.

### P: before anything
```sql
select state from public.tops_season;                                                                  -- S4_ACTIVE
select count(*) as saves, md5(string_agg(user_id::text || sv::text || data::text, '|' order by user_id)) from public.tops_saves_s4;
select count(*) as players, md5(string_agg(t::text, '|' order by t::text)) from public.tops_players_s4 t;
select string_agg(column_name, ',' order by ordinal_position) as wall_columns from information_schema.columns where table_schema = 'public' and table_name = 'tops_history';   -- who,season,name,tier,title,best_avg,best_leg,matches,titles,worlds,t180,hf,mixed,pid
select string_agg(c.relname, ',' order by c.relname) as card_tables from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'tc\_%';   -- the 15 in C_cards_reset.sql, or C will stop
select to_regclass('public.tops_saves_s4_final') as must_be_null, to_regclass('public.tops_hof_s4') as must_be_null_too, (select count(*) from pg_trigger where tgname = 'tops_card_gate') as must_be_0, to_regclass('public.tops_s5_undone') as must_be_null_3;
select 'foreign key' as what, k.conrelid::regclass::text as from_what, k.confrelid::regclass::text as to_what from pg_constraint k join pg_class t on t.oid = k.confrelid join pg_namespace tn on tn.oid = t.relnamespace join pg_class f on f.oid = k.conrelid join pg_namespace fn on fn.oid = f.relnamespace
  where k.contype = 'f' and tn.nspname = 'public' and t.relname ~ '^(tc_|tops_)' and not (fn.nspname = 'public' and f.relname ~ '^(tc_|tops_)')
union all select 'trigger', g.tgname::text, g.tgrelid::regclass::text from pg_trigger g join pg_class t on t.oid = g.tgrelid join pg_namespace tn on tn.oid = t.relnamespace where not g.tgisinternal and tn.nspname = 'public' and t.relname ~ '^tc_' and g.tgname <> 'tops_card_gate'
union all select distinct 'view', r.ev_class::regclass::text, d.refobjid::regclass::text from pg_depend d join pg_rewrite r on r.oid = d.objid join pg_class t on t.oid = d.refobjid join pg_namespace tn on tn.oid = t.relnamespace where d.classid = 'pg_rewrite'::regclass and d.refclassid = 'pg_class'::regclass and tn.nspname = 'public' and t.relname ~ '^tc_' and r.ev_class <> d.refobjid;   -- NO ROWS. A row is something outside TOPS that would feel the card reset: STOP
select count(*) as friend_matches, count(*) filter (where nullif(fmt ->> 'mid', '') is null) as without_a_number, count(*) - count(distinct coalesce(nullif(fmt ->> 'mid', ''), 'row ' || t.ctid::text)) as already_there_twice from public.tops_mp_results t;   -- for the record. Old doubles stay as they are; only new ones are dropped
```
### N: does the server see which page is asking? (after B, from any computer; not SQL)
Changes nothing. The key is the public one in `game4.js` (`const LB={url,key}`). The first line must answer `4`, the second `5`.
```sh
curl -s "$URL/rest/v1/rpc/tops_page_season" -X POST -H "apikey: $KEY" -H "Content-Type: application/json" -d '{}'
curl -s "$URL/rest/v1/rpc/tops_page_season" -X POST -H "apikey: $KEY" -H "Content-Type: application/json" -H "x-client-info: tops-s5" -d '{}'
```
### S: the standings for Hayden to sign (after B)
```sql
select rank, name, tier, titles, worlds, worlds_won, trophies, avg, best_avg, best_leg, matches, wins, t180, hf from public.tops_s4_standings('public.tops_saves_s4', 'public.tops_players_s4') order by rank;
```
### D: one person twice? (after B)
No rows is good. `same name`: the wall shows that person once, with the better career. `same first name`: two people, or one person under two names; ask. Fix it before A, by asking the player which career is theirs.
```sql
with t as (select rank, trim(coalesce(name, '?')) as name, matches, titles, pid from public.tops_s4_standings('public.tops_saves_s4', 'public.tops_players_s4'))
select 'same name' as why, lower(name) as who, string_agg('#' || rank || ' ' || name || ' (' || coalesce(matches, 0) || ' matches, ' || coalesce(titles, 0) || ' titles)', ' | ' order by rank) as entries from t group by lower(name) having count(*) > 1
union all
select 'same first name', split_part(lower(name), ' ', 1), string_agg('#' || rank || ' ' || name || ' (' || coalesce(matches, 0) || ' matches, ' || coalesce(titles, 0) || ' titles)', ' | ' order by rank) from t group by split_part(lower(name), ' ', 1) having count(distinct lower(name)) > 1;
```
### E: the export
One line per table: every save, board row, card table, friend match, conflict copy and the wall. Download it all. Each row is kept as text, so the file can be checked to the letter: run ES after the download and compare the two with `node tools/launch/check_export.js export.json sums.json`.
```sql
set timezone = 'UTC';
select 'tops_saves_s4' as what, (select count(*)::int from public.tops_saves_s4) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_saves_s4 t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_saves_s4 t) as data
union all select 'tops_players_s4' as what, (select count(*)::int from public.tops_players_s4) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_players_s4 t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_players_s4 t) as data
union all select 'tops_s4_conflict' as what, (select count(*)::int from public.tops_s4_conflict) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_s4_conflict t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_s4_conflict t) as data
union all select 'tops_mp_results' as what, (select count(*)::int from public.tops_mp_results) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_mp_results t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_mp_results t) as data
union all select 'tc_owned' as what, (select count(*)::int from public.tc_owned) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_owned t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_owned t) as data
union all select 'tc_picks' as what, (select count(*)::int from public.tc_picks) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_picks t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_picks t) as data
union all select 'tc_pick_options' as what, (select count(*)::int from public.tc_pick_options) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_pick_options t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_pick_options t) as data
union all select 'tc_pick_state' as what, (select count(*)::int from public.tc_pick_state) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_pick_state t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_pick_state t) as data
union all select 'tc_unlocks' as what, (select count(*)::int from public.tc_unlocks) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_unlocks t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_unlocks t) as data
union all select 'tc_loadouts' as what, (select count(*)::int from public.tc_loadouts) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_loadouts t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_loadouts t) as data
union all select 'tc_trophies' as what, (select count(*)::int from public.tc_trophies) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_trophies t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_trophies t) as data
union all select 'tc_reward_events' as what, (select count(*)::int from public.tc_reward_events) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_reward_events t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_reward_events t) as data
union all select 'tc_ach_awards' as what, (select count(*)::int from public.tc_ach_awards) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_ach_awards t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_ach_awards t) as data
union all select 'tc_ach_progress' as what, (select count(*)::int from public.tc_ach_progress) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_ach_progress t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_ach_progress t) as data
union all select 'tc_trades' as what, (select count(*)::int from public.tc_trades) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_trades t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_trades t) as data
union all select 'tc_trade_items' as what, (select count(*)::int from public.tc_trade_items) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_trade_items t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_trade_items t) as data
union all select 'tops_history' as what, (select count(*)::int from public.tops_history) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_history t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_history t) as data
union all select 'tops_archive_meta' as what, (select count(*)::int from public.tops_archive_meta) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_archive_meta t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_archive_meta t) as data
union all select 'tops_season' as what, (select count(*)::int from public.tops_season) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_season t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_season t) as data
union all select 'tops_season_log' as what, (select count(*)::int from public.tops_season_log) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_season_log t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_season_log t) as data
union all select 'tops_s3_provenance' as what, (select count(*)::int from public.tops_s3_provenance) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_s3_provenance t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_s3_provenance t) as data;
```
### ES: the server's own counts and checksums for E (after the download)
```sql
set timezone = 'UTC';
select 'tops_saves_s4' as what, (select count(*)::int from public.tops_saves_s4) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_saves_s4 t) as md5
union all select 'tops_players_s4' as what, (select count(*)::int from public.tops_players_s4) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_players_s4 t) as md5
union all select 'tops_s4_conflict' as what, (select count(*)::int from public.tops_s4_conflict) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_s4_conflict t) as md5
union all select 'tops_mp_results' as what, (select count(*)::int from public.tops_mp_results) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_mp_results t) as md5
union all select 'tc_owned' as what, (select count(*)::int from public.tc_owned) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_owned t) as md5
union all select 'tc_picks' as what, (select count(*)::int from public.tc_picks) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_picks t) as md5
union all select 'tc_pick_options' as what, (select count(*)::int from public.tc_pick_options) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_pick_options t) as md5
union all select 'tc_pick_state' as what, (select count(*)::int from public.tc_pick_state) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_pick_state t) as md5
union all select 'tc_unlocks' as what, (select count(*)::int from public.tc_unlocks) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_unlocks t) as md5
union all select 'tc_loadouts' as what, (select count(*)::int from public.tc_loadouts) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_loadouts t) as md5
union all select 'tc_trophies' as what, (select count(*)::int from public.tc_trophies) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_trophies t) as md5
union all select 'tc_reward_events' as what, (select count(*)::int from public.tc_reward_events) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_reward_events t) as md5
union all select 'tc_ach_awards' as what, (select count(*)::int from public.tc_ach_awards) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_ach_awards t) as md5
union all select 'tc_ach_progress' as what, (select count(*)::int from public.tc_ach_progress) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_ach_progress t) as md5
union all select 'tc_trades' as what, (select count(*)::int from public.tc_trades) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_trades t) as md5
union all select 'tc_trade_items' as what, (select count(*)::int from public.tc_trade_items) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_trade_items t) as md5
union all select 'tops_history' as what, (select count(*)::int from public.tops_history) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_history t) as md5
union all select 'tops_archive_meta' as what, (select count(*)::int from public.tops_archive_meta) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_archive_meta t) as md5
union all select 'tops_season' as what, (select count(*)::int from public.tops_season) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_season t) as md5
union all select 'tops_season_log' as what, (select count(*)::int from public.tops_season_log) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_season_log t) as md5
union all select 'tops_s3_provenance' as what, (select count(*)::int from public.tops_s3_provenance) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_s3_provenance t) as md5;
```
### E2: is anything missing from the export?
TOPS tables with players' things in them that E leaves out. Must be empty. (Left out on purpose: the catalogue, older seasons' archives, telemetry, tuning, release notes.)
```sql
select c.relname as not_in_the_export from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and c.relname ~ '^(tops_|tc_)' and c.relname not in ('tops_saves_s4', 'tops_players_s4', 'tops_s4_conflict', 'tops_mp_results', 'tc_owned', 'tc_picks', 'tc_pick_options', 'tc_pick_state', 'tc_unlocks', 'tc_loadouts', 'tc_trophies', 'tc_reward_events', 'tc_ach_awards', 'tc_ach_progress', 'tc_trades', 'tc_trade_items', 'tops_history', 'tops_archive_meta', 'tops_season', 'tops_season_log', 'tops_s3_provenance')
  and c.relname not in ('tc_cards', 'tc_card_sets', 'tc_drop_tables', 'tops_darts', 'tops_log', 'tops_perf', 'tops_pipeline', 'tops_ref', 'tops_release_jti', 'tops_release_log', 'tops_tune', 'tops_tune_log', 'tops_players', 'tops_saves', 'tops_players_s3', 'tops_saves_s3', 'tops_hof_s3')
  and c.relname !~ '(_preseason[0-9]|_final|_snap_[0-9]+b?|_undone_[0-9]+)$' and c.relname not in ('tops_saves_s5', 'tops_players_s5', 'tops_s5_conflict', 'tops_s4_late', 'tops_s5_steps', 'tops_s5_undone') order by 1;
```
### V1: after A
```sql
select state from public.tops_season;                                                                  -- S5_MAINTENANCE
select count(*) as differs from public.tops_saves_s4 l full join public.tops_saves_s4_final f using (user_id) where l.user_id is null or f.user_id is null or row(l.*)::text is distinct from row(f.*)::text;   -- 0
select count(*) as differs from public.tops_players_s4 l full join public.tops_players_s4_final f using (id) where l.id is null or f.id is null or row(l.*)::text is distinct from row(f.*)::text;   -- 0
select count(*) as differs from public.tops_saves_s4_final s full join (select * from public.tops_archive_meta where season = 4 and kind = 'save') m on m.key = s.user_id where s.user_id is null or m.key is null or m.md5 <> md5(coalesce(s.data::text, '')) or m.sv is distinct from s.sv;   -- 0
select count(*) as open_triggers from pg_trigger where not tgisinternal and tgrelid in ('public.tops_saves_s4'::regclass, 'public.tops_players_s4'::regclass);   -- 4
select count(*) as card_gates from pg_trigger where tgname = 'tops_card_gate' and tgenabled in ('O', 'A');   -- 12: the cards closed with the careers
select rank, who, tier, title, titles, worlds, avg, best_leg, matches, t180, hf, trophies from public.tops_history where season = 4 order by rank;   -- what Hayden signed
select season, count(*) from public.tops_history group by season order by season;                       -- Seasons 1, 2, 3 and 4
```
### K: the backup, counted and checksummed (after A)
One row per table. `verdict` must say `SAME` twice. Anything else: **STOP**. It compares the live table, the copy and the hashes written when it closed, by count and by checksum. `saves` must also be the number block P gave, and `live_checksum` the hash block P gave.
```sql
select what, live, copy, hashes, live_checksum, copy_checksum, bad_hashes, case when live = copy and copy = hashes and live_checksum is not distinct from copy_checksum and bad_hashes = 0 then 'SAME' else 'STOP' end as verdict from (
  select 'saves' as what, (select count(*) from public.tops_saves_s4) as live, (select count(*) from public.tops_saves_s4_final) as copy, (select count(*) from public.tops_archive_meta where season = 4 and kind = 'save') as hashes,
    (select md5(string_agg(user_id::text || sv::text || data::text, '|' order by user_id)) from public.tops_saves_s4) as live_checksum, (select md5(string_agg(user_id::text || sv::text || data::text, '|' order by user_id)) from public.tops_saves_s4_final) as copy_checksum,
    (select count(*) from public.tops_saves_s4_final f left join public.tops_archive_meta m on m.season = 4 and m.kind = 'save' and m.key = f.user_id where m.md5 is distinct from md5(coalesce(f.data::text, '')) or m.sv is distinct from f.sv) as bad_hashes
  union all
  select 'leaderboard', (select count(*) from public.tops_players_s4), (select count(*) from public.tops_players_s4_final), (select count(*) from public.tops_archive_meta where season = 4 and kind = 'player'),
    (select md5(string_agg(t::text, '|' order by t::text)) from public.tops_players_s4 t), (select md5(string_agg(t::text, '|' order by t::text)) from public.tops_players_s4_final t),
    (select count(*) from public.tops_players_s4_final f left join public.tops_archive_meta m on m.season = 4 and m.kind = 'player' and m.key = f.id where m.md5 is distinct from md5(row(f.*)::text))) k;
select count(*) as careers_not_on_the_wall from public.tops_saves_s4_final s where public.tops_s4_career(s.data) is not null and not exists (select 1 from public.tops_hof_s4 h where h.pid = md5('u:' || s.user_id::text));   -- 0
```
### CC: the card copies, counted and checksummed (after C0, before C)
Twelve rows, each `SAME`. Anything else: **STOP**, run C0 again and then this block again.
```sql
select what, live, copy, case when live = copy and live_checksum is not distinct from copy_checksum then 'SAME' else 'STOP' end as verdict from (
  select 'tc_owned' as what, (select count(*) from public.tc_owned) as live, (select count(*) from public.tc_owned_s4_final) as copy, (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_owned x) as live_checksum, (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_owned_s4_final x) as copy_checksum
  union all select 'tc_picks', (select count(*) from public.tc_picks), (select count(*) from public.tc_picks_s4_final), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_picks x), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_picks_s4_final x)
  union all select 'tc_pick_options', (select count(*) from public.tc_pick_options), (select count(*) from public.tc_pick_options_s4_final), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_pick_options x), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_pick_options_s4_final x)
  union all select 'tc_pick_state', (select count(*) from public.tc_pick_state), (select count(*) from public.tc_pick_state_s4_final), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_pick_state x), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_pick_state_s4_final x)
  union all select 'tc_unlocks', (select count(*) from public.tc_unlocks), (select count(*) from public.tc_unlocks_s4_final), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_unlocks x), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_unlocks_s4_final x)
  union all select 'tc_loadouts', (select count(*) from public.tc_loadouts), (select count(*) from public.tc_loadouts_s4_final), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_loadouts x), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_loadouts_s4_final x)
  union all select 'tc_trophies', (select count(*) from public.tc_trophies), (select count(*) from public.tc_trophies_s4_final), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_trophies x), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_trophies_s4_final x)
  union all select 'tc_reward_events', (select count(*) from public.tc_reward_events), (select count(*) from public.tc_reward_events_s4_final), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_reward_events x), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_reward_events_s4_final x)
  union all select 'tc_ach_awards', (select count(*) from public.tc_ach_awards), (select count(*) from public.tc_ach_awards_s4_final), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_ach_awards x), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_ach_awards_s4_final x)
  union all select 'tc_ach_progress', (select count(*) from public.tc_ach_progress), (select count(*) from public.tc_ach_progress_s4_final), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_ach_progress x), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_ach_progress_s4_final x)
  union all select 'tc_trades', (select count(*) from public.tc_trades), (select count(*) from public.tc_trades_s4_final), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_trades x), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_trades_s4_final x)
  union all select 'tc_trade_items', (select count(*) from public.tc_trade_items), (select count(*) from public.tc_trade_items_s4_final), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_trade_items x), (select md5(string_agg(x::text, '|' order by x::text)) from public.tc_trade_items_s4_final x)) c;
```
### E3: the second export, from the frozen tables (after C0 and CC, before C)
Nothing can move any more: this is the file that has to be whole. Download it, off the server and off the repo.
```sql
set timezone = 'UTC';
select 'tops_saves_s4_final' as what, (select count(*)::int from public.tops_saves_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_saves_s4_final t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_saves_s4_final t) as data
union all select 'tops_players_s4_final' as what, (select count(*)::int from public.tops_players_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_players_s4_final t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_players_s4_final t) as data
union all select 'tops_mp_results_s4_final' as what, (select count(*)::int from public.tops_mp_results_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_mp_results_s4_final t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_mp_results_s4_final t) as data
union all select 'tc_owned_s4_final' as what, (select count(*)::int from public.tc_owned_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_owned_s4_final t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_owned_s4_final t) as data
union all select 'tc_picks_s4_final' as what, (select count(*)::int from public.tc_picks_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_picks_s4_final t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_picks_s4_final t) as data
union all select 'tc_pick_options_s4_final' as what, (select count(*)::int from public.tc_pick_options_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_pick_options_s4_final t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_pick_options_s4_final t) as data
union all select 'tc_pick_state_s4_final' as what, (select count(*)::int from public.tc_pick_state_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_pick_state_s4_final t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_pick_state_s4_final t) as data
union all select 'tc_unlocks_s4_final' as what, (select count(*)::int from public.tc_unlocks_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_unlocks_s4_final t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_unlocks_s4_final t) as data
union all select 'tc_loadouts_s4_final' as what, (select count(*)::int from public.tc_loadouts_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_loadouts_s4_final t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_loadouts_s4_final t) as data
union all select 'tc_trophies_s4_final' as what, (select count(*)::int from public.tc_trophies_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_trophies_s4_final t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_trophies_s4_final t) as data
union all select 'tc_reward_events_s4_final' as what, (select count(*)::int from public.tc_reward_events_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_reward_events_s4_final t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_reward_events_s4_final t) as data
union all select 'tc_ach_awards_s4_final' as what, (select count(*)::int from public.tc_ach_awards_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_ach_awards_s4_final t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_ach_awards_s4_final t) as data
union all select 'tc_ach_progress_s4_final' as what, (select count(*)::int from public.tc_ach_progress_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_ach_progress_s4_final t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_ach_progress_s4_final t) as data
union all select 'tc_trades_s4_final' as what, (select count(*)::int from public.tc_trades_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_trades_s4_final t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_trades_s4_final t) as data
union all select 'tc_trade_items_s4_final' as what, (select count(*)::int from public.tc_trade_items_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_trade_items_s4_final t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tc_trade_items_s4_final t) as data
union all select 'tops_hof_s4' as what, (select count(*)::int from public.tops_hof_s4) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_hof_s4 t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_hof_s4 t) as data
union all select 'tops_s4_conflict' as what, (select count(*)::int from public.tops_s4_conflict) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_s4_conflict t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_s4_conflict t) as data
union all select 'tops_history' as what, (select count(*)::int from public.tops_history) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_history t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_history t) as data
union all select 'tops_archive_meta' as what, (select count(*)::int from public.tops_archive_meta) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_archive_meta t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_archive_meta t) as data
union all select 'tops_s5_steps' as what, (select count(*)::int from public.tops_s5_steps) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_s5_steps t) as md5, (select jsonb_agg(to_jsonb(t)::text order by to_jsonb(t)::text collate "C") from public.tops_s5_steps t) as data;
```
### E4: the server's own counts and checksums for E3 (after the download)
```sql
set timezone = 'UTC';
select 'tops_saves_s4_final' as what, (select count(*)::int from public.tops_saves_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_saves_s4_final t) as md5
union all select 'tops_players_s4_final' as what, (select count(*)::int from public.tops_players_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_players_s4_final t) as md5
union all select 'tops_mp_results_s4_final' as what, (select count(*)::int from public.tops_mp_results_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_mp_results_s4_final t) as md5
union all select 'tc_owned_s4_final' as what, (select count(*)::int from public.tc_owned_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_owned_s4_final t) as md5
union all select 'tc_picks_s4_final' as what, (select count(*)::int from public.tc_picks_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_picks_s4_final t) as md5
union all select 'tc_pick_options_s4_final' as what, (select count(*)::int from public.tc_pick_options_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_pick_options_s4_final t) as md5
union all select 'tc_pick_state_s4_final' as what, (select count(*)::int from public.tc_pick_state_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_pick_state_s4_final t) as md5
union all select 'tc_unlocks_s4_final' as what, (select count(*)::int from public.tc_unlocks_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_unlocks_s4_final t) as md5
union all select 'tc_loadouts_s4_final' as what, (select count(*)::int from public.tc_loadouts_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_loadouts_s4_final t) as md5
union all select 'tc_trophies_s4_final' as what, (select count(*)::int from public.tc_trophies_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_trophies_s4_final t) as md5
union all select 'tc_reward_events_s4_final' as what, (select count(*)::int from public.tc_reward_events_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_reward_events_s4_final t) as md5
union all select 'tc_ach_awards_s4_final' as what, (select count(*)::int from public.tc_ach_awards_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_ach_awards_s4_final t) as md5
union all select 'tc_ach_progress_s4_final' as what, (select count(*)::int from public.tc_ach_progress_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_ach_progress_s4_final t) as md5
union all select 'tc_trades_s4_final' as what, (select count(*)::int from public.tc_trades_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_trades_s4_final t) as md5
union all select 'tc_trade_items_s4_final' as what, (select count(*)::int from public.tc_trade_items_s4_final) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tc_trade_items_s4_final t) as md5
union all select 'tops_hof_s4' as what, (select count(*)::int from public.tops_hof_s4) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_hof_s4 t) as md5
union all select 'tops_s4_conflict' as what, (select count(*)::int from public.tops_s4_conflict) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_s4_conflict t) as md5
union all select 'tops_history' as what, (select count(*)::int from public.tops_history) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_history t) as md5
union all select 'tops_archive_meta' as what, (select count(*)::int from public.tops_archive_meta) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_archive_meta t) as md5
union all select 'tops_s5_steps' as what, (select count(*)::int from public.tops_s5_steps) as rows, (select md5(string_agg(to_jsonb(t)::text, '|' order by to_jsonb(t)::text collate "C")) from public.tops_s5_steps t) as md5;
```
Then, on the computer with the file: `node tools/launch/check_export.js export3.json sums3.json`. It must say `SAME`. Its last line, `set tops.export_ok = '...';`, goes in front of `C_cards_reset.sql`, in the same session. C works the same sum out from the copies and refuses without it.
### KC: the card backup, counted (after C)
`copy` is what each player table held, the same numbers as in CC; `live` must be 0 in every row.
```sql
select 'tc_owned' as what, (select count(*) from public.tc_owned_s4_final) as copy, (select count(*) from public.tc_owned) as live
union all select 'tc_picks', (select count(*) from public.tc_picks_s4_final), (select count(*) from public.tc_picks)
union all select 'tc_pick_options', (select count(*) from public.tc_pick_options_s4_final), (select count(*) from public.tc_pick_options)
union all select 'tc_pick_state', (select count(*) from public.tc_pick_state_s4_final), (select count(*) from public.tc_pick_state)
union all select 'tc_unlocks', (select count(*) from public.tc_unlocks_s4_final), (select count(*) from public.tc_unlocks)
union all select 'tc_loadouts', (select count(*) from public.tc_loadouts_s4_final), (select count(*) from public.tc_loadouts)
union all select 'tc_trophies', (select count(*) from public.tc_trophies_s4_final), (select count(*) from public.tc_trophies)
union all select 'tc_reward_events', (select count(*) from public.tc_reward_events_s4_final), (select count(*) from public.tc_reward_events)
union all select 'tc_ach_awards', (select count(*) from public.tc_ach_awards_s4_final), (select count(*) from public.tc_ach_awards)
union all select 'tc_ach_progress', (select count(*) from public.tc_ach_progress_s4_final), (select count(*) from public.tc_ach_progress)
union all select 'tc_trades', (select count(*) from public.tc_trades_s4_final), (select count(*) from public.tc_trades)
union all select 'tc_trade_items', (select count(*) from public.tc_trade_items_s4_final), (select count(*) from public.tc_trade_items);
```
### VC: after C
```sql
select (select count(*) from public.tc_owned) as left_over, (select count(*) from public.tc_owned_s4_final) as archived_cards, (select count(*) from public.tc_pick_state) as left_over_state, (select count(*) from public.tc_unlocks) as left_over_unlocks, (select count(*) from public.tc_cards) as catalogue, (select count(*) from pg_trigger where tgname = 'tops_card_gate' and tgenabled in ('O', 'A')) as gates;
```
### V2: open Season 5 (WRITE)
```sql
select public.tops_season_set('S5_ACTIVE', 'launch');
```
### W: after each player
```sql
select user_id, sv, data -> 'name' as name, data -> 'born5' ->> 'from' as born, (data -> 's4sum') is not null as has_season4, data #>> '{career,circuit,level}' as level, created_at, updated_at from public.tops_saves_s5 order by updated_at desc;
select user_id, reason, at from public.tops_s5_conflict order by at desc limit 20;
select user_id, at from public.tops_s4_late order by at desc;
```
Logs, when `tops_log` is there: `s4_init`, `s4_init_fail`, `s4_save_err`, `s4_conflict` with `sn: 5` are Season 5's. `sn: 4` or none is an old tab.
### X: pause (WRITE, anyone when data is at risk)
```sql
select public.tops_season_set('S5_PAUSED', 'why');
```
### Z: open again (WRITE)
```sql
select public.tops_season_set('S5_ACTIVE', 'what was fixed');
```
### R: the day after
```sql
select count(*) as differs from public.tops_saves_s4 l full join public.tops_saves_s4_final f using (user_id) where l.user_id is null or f.user_id is null or l.data is distinct from f.data;   -- 0
select data -> 'born5' ->> 'from' as born, count(*) from public.tops_saves_s5 group by 1;
select from_state, to_state, note, at from public.tops_season_log order by at;
```
