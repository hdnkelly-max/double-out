# Season 5: The Great Hall. Launch runbook

Written 24 Dec 2026 by the season agent. Nothing in here has been run on the live database. TOPS 0 runs it, on Hayden's word.

## THE SWITCH IS OFF
Season 5 is in the code and does nothing until one line in `build.js` changes: `const SEASON5=false` to `true`. Off, the build carries today's Season 4 launch and save files (`tc/launch.js`, `tc/rollover.js`) byte for byte, and every season word and table is today's. So the new look can go live on Season 4 first, in any number of releases, and nobody's save is touched. On, it carries `tc/s5/launch.js` and `tc/s5/rollover.js`. `tests/s5-launch-build.js` checks both, on every CI run.

**Only Hayden starts the wipe.** The code clears nothing by itself: the server keeps Season 4 open until file A is run by hand, and A copies everything before it closes anything.

## The short version
1. Season 4's saves and leaderboard are closed, copied and never deleted. The wall gets Season 4 with its real champion.
2. Everyone's first open of the new release is a new career at the Kauri Arms: $60, a brass set, same name, same player.
3. An old phone or an old tab can't write anything: Season 5 lives in other tables, under other names, and the server refuses a Season 4 save in any dress.
4. If it goes wrong: pause it (progress is safe), or put Season 4 back exactly as it was.

About 45 minutes from the first closing step to Hayden's first match.

## How Season 4 launched, and what changed
| Season 4 (2 Dec) | Season 5 |
|---|---|
| `sql/s4` B (new tables), A (close and archive), then the switch `tops_season` | Same shape: `sql/s5` B, A, C, then the same switch with three new states |
| Season number typed by hand across the code | One number, `SEASON_NO` in `tc/s5/launch.js`. Slot, tables, functions, save stamps and words follow it |
| `LAUNCH_ON` in `tc/launch.js` | `SEASON5` in `build.js`. Tests: `tests/_season.js` reads the shared tests with this season's names in a Season 5 build, so no test is edited on launch day |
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
| Conflict copies (`tops_s4_conflict`) | Kept where they are | Not used |
| Career on the phone | The Season 4 slot stays on the phone, untouched | New slot `doubleout_s5:<account>` |
| Trophy photos on the phone | Put aside under `tops_s4_wall:s4` | Empty |
| Dart telemetry, logs, tuning | Not touched | Goes on |

**Carried over:** name, player model, look, leaderboard id. **Not carried:** card looks, money, kit, house, sponsors, records.

## The cases that could bite, and what happens
| Case | What happens | Test |
|---|---|---|
| A save lands while Season 4 closes | It finishes first and is archived, or it is refused. Never accepted and lost | s5-launch-sql 2 |
| An old tab, or a phone that was offline | Its save is refused, it says so, progress stays on the phone. When that phone opens Season 5, the unsent progress goes once to `tops_s4_late` for a person to look at | s5-launch-old 1 to 3 |
| An old page sends a Season 4 save to Season 5 | Refused by its stamps, even re-stamped | s5-launch-sql 4 |
| Two phones open Season 5 at once | One save, both on it | s5-launch-old 4 |
| Slow first open, the player starts before the server answers | That career becomes the account's career, even if the reply is lost | s5-launch-old 5 |
| Signed out | Fresh start, same player. The old career stays on the phone. Signing in later asks which to keep | s5-launch-old 6, s5-launch-guards 10 |
| Half-finished Season 4 match | Never offered. A match about to start in an old tab is dropped | s5-launch-old 2 and 7 |

## Who does what
| Who | Job |
|---|---|
| **Hayden** | Says go. Signs the standings preview. Says yes or no to clearing cards. Plays first |
| **TOPS 0** | Posts the window. Runs every SQL file and block marked WRITE, in this order. Calls go or no-go |
| **Delivery QA** | Builds and releases the pinned commit and the maintenance build. Checks the version on a phone |
| **Anyone** | May run the pause (block X) when data is at risk |

## Before the release is pinned
0. The launch commit is one line on top of the merged head: `const SEASON5=true`. Nothing else goes in with it. It is made only when Hayden says the date.
1. Merge order: `look-season` goes in before or after the others, it doesn't matter. After the last merge run every `s5-*` test again on the merged head.
2. The opening's third card promises a rival, a list and a wrap (branch `look-career`). If any of them doesn't ship, change that line in `tc/look/65season.js`.
3. No other branch may type a season by hand. Check: `git grep -nE "doubleout_s[45]|tops_(saves|players)_s[45]|born[45]" -- tc rb game4.js` shows only comments, `tc/launch.js`, `tc/rollover.js` and `tc/s5/`.
4. The opening uses the newest room pictures in the build. When `s4/look/diorama/palace_r000.webp` and on are there (branch `look-diorama`), the hall reveal plays them by itself.

## Day before
1. **CI green** on the pinned commit, with every `s5-launch-*` test, `s5-opening`, `s4-launch-sql` and the save tests in the run. ChatGPT review of `sql/s5/` and `tc/s5/rollover.js` (project rule: saves get a second opinion).
2. **Block P** (read only). Anything unexpected stops here: it means live differs from what the files were tested on.
3. **WRITE: `sql/s5/B_s5_namespace.sql`.** Adds the empty Season 5 tables. Season 4 plays on. Run block P again: the hashes don't move unless someone played.
4. **Block S**: the standings as they would be. Send them to Hayden. Wrong name or number: fix the cause before the window, never the archive after it.
5. **Hayden decides on cards** (file C). Default is clear them: his rule is that nothing carries over.
6. Delivery QA builds the release and `TOPS_MAINT=1 node build.js` (the maintenance build) from the pinned launch commit (switch on). Keep the maintenance build ready to copy to main.
7. Note the current live tag (24 Dec: `rel-7.10`). That, or the same head with the switch off, is the release to go back to.

## Launch window
| When | Who | Step | Go on only if |
|---|---|---|---|
| T-30 min | TOPS 0 | Post: "Season 4 closes at <time>. Finish your match, wait for Saved, then close the game fully. If an old tab says it's paused for a fix, that's the new season landing." | Everyone answers |
| T-10 | TOPS 0 | Block P. Then block E: download the result, keep it off the repo | The export has as many saves as P counted |
| T0 | TOPS 0 | **WRITE: `sql/s5/A_close_s4.sql`** (first `set tops.commit = '<sha>';`) | It returns without an error |
| T+2 | TOPS 0 | Blocks V1 and K | Every line is as written. In K the three numbers match, and match P and the export |
| T+4 | TOPS 0 | **WRITE: `sql/s5/C_cards_reset.sql`** if Hayden said yes. Then blocks VC and KC | Everything `left_over` is 0. In KC every `live` is 0 |
| T+6 | Delivery QA | Release the pinned commit | The version shows on a phone. A signed-in phone says it can't load Season 5 yet: right, it isn't open |
| T+20 | TOPS 0 | **WRITE: block V2** (open Season 5) | Returns ok |
| T+21 | Hayden | Close the game, open it. The opening shows, David or whoever won is crowned, one tap into the pub. Play a match to the end. Buy something. Close, reopen: all there | Block W: his row, `sv` going up, no `s4_init_fail` |
| after | the others | One at a time | Block W after each |
| T+24 h | TOPS 0 | Block R | |

**No-go:** no A until everyone has closed the game, P matches and the export is on disk. After A, any failed check leaves the season closed: fix it, or run the undo. Never open Season 5 on a failed V1.

## If something breaks
| What you see | Do |
|---|---|
| A crash, a blank screen, a match that won't start | Block X. If the page itself is broken, Delivery QA puts the maintenance build on main: practice on the old Season 3 archive, a "Season 5 is paused" bar, no Season 5 save read or written. Fix, release, block Z |
| Only the new look is broken | Open with `?look=0` on that phone while you fix it. It lasts for that open only |
| A save going backwards, someone else's data, a missing career | Block X at once. Then look at `tops_s5_conflict` and `tops_s4_late` |
| The opening shows wrong standings | Not urgent: the wall reads `tops_hof_s4`. Fix the cause with a reviewed SQL file |
| Hayden wants Season 4 back | The undo, below |

The pause waits for any save already running. Phones keep unsent progress and send it when block Z runs.

### How to undo each step
| Step done | To undo it | What it costs |
|---|---|---|
| B | Nothing to do. It added empty tables; Season 4 can't see them | Nothing |
| A | The undo file, below. Works before the opening too | Nothing: nobody could play since A |
| C | The same undo file puts every card back. There is no separate undo for C alone | Nothing |
| The release | Release the tag from "Day before" step 7. If A has run and Season 4 isn't open again, players see "Season 4 is paused" until the undo | Nothing |
| V2, nobody has played | Block X, then the undo file | Nothing |
| V2, people have played | Block X, then the undo file | Season 5 careers are set aside, not deleted. Phones that played need the step 4 below |

### The undo
For ending Season 5, not for a bug. Tested before and after the opening.
1. TOPS 0, WRITE: `set tops.undo = 'bring back season 4';` then `sql/s5/U_undo_s5.sql`, in one session.
2. Delivery QA releases the last Season 4 tag.
3. Season 4 is open with every save, card and board row as it was at the close. Season 5 is set aside under `*_undone_<time>`, not deleted.
4. To launch again later: B, A, C, V2. A phone that played the first Season 5 will say its cloud save is missing and keep its career on hold until the player starts a new one.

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
select to_regclass('public.tops_saves_s4_final') as must_be_null, to_regclass('public.tops_hof_s4') as must_be_null_too, to_regprocedure('public.tc_import(jsonb)') as card_import;
```
### S: the standings for Hayden to sign (after B)
```sql
select rank, name, tier, titles, worlds, worlds_won, trophies, avg, best_avg, best_leg, matches, wins, t180, hf from public.tops_s4_standings('public.tops_saves_s4', 'public.tops_players_s4') order by rank;
```
### E: the export
```sql
select jsonb_build_object('at', now(), 'saves', (select jsonb_agg(to_jsonb(s) order by s.user_id) from public.tops_saves_s4 s), 'players', (select jsonb_agg(to_jsonb(p) order by p.id) from public.tops_players_s4 p),
  'cards', (select jsonb_agg(to_jsonb(o) order by o.id) from public.tc_owned o), 'unlocks', (select jsonb_agg(to_jsonb(u)) from public.tc_unlocks u)) as export;
```
### V1: after A
```sql
select state from public.tops_season;                                                                  -- S5_MAINTENANCE
select count(*) as differs from public.tops_saves_s4 l full join public.tops_saves_s4_final f using (user_id) where l.user_id is null or f.user_id is null or l.data is distinct from f.data or l.sv is distinct from f.sv;   -- 0
select count(*) as differs from public.tops_players_s4 l full join public.tops_players_s4_final f using (id) where l.id is null or f.id is null or row(l.*)::text is distinct from row(f.*)::text;   -- 0
select count(*) as differs from public.tops_saves_s4_final s full join (select * from public.tops_archive_meta where season = 4 and kind = 'save') m on m.key = s.user_id where s.user_id is null or m.key is null or m.md5 <> md5(coalesce(s.data::text, '')) or m.sv is distinct from s.sv;   -- 0
select count(*) as open_triggers from pg_trigger where not tgisinternal and tgrelid in ('public.tops_saves_s4'::regclass, 'public.tops_players_s4'::regclass);   -- 4
select rank, who, tier, title, titles, worlds, avg, best_leg, matches, t180, hf, trophies from public.tops_history where season = 4 order by rank;   -- what Hayden signed
select season, count(*) from public.tops_history group by season order by season;                       -- Seasons 1, 2, 3 and 4
```
### K: the backup, counted (after A)
Three numbers per row and they must be the same: the live table, its copy, and the hashes written down for it. Also compare `saves` with the number block P gave and the number in the export file.
```sql
select 'saves' as what, (select count(*) from public.tops_saves_s4) as live, (select count(*) from public.tops_saves_s4_final) as copy, (select count(*) from public.tops_archive_meta where season = 4 and kind = 'save') as hashes
union all select 'leaderboard', (select count(*) from public.tops_players_s4), (select count(*) from public.tops_players_s4_final), (select count(*) from public.tops_archive_meta where season = 4 and kind = 'player');
select count(*) as careers_not_on_the_wall from public.tops_saves_s4_final s where public.tops_s4_career(s.data) is not null and not exists (select 1 from public.tops_hof_s4 h where h.pid = md5('u:' || s.user_id::text));   -- 0
```
### KC: the card backup, counted (after C)
`copy` is what each player table held; `live` must be 0 in every row. File C compares each copy with its table before it empties it, and stops if one row is missing.
```sql
select 'tc_owned', (select count(*) from public.tc_owned_s4_final), (select count(*) from public.tc_owned)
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
select (select count(*) from public.tc_owned) as left_over, (select count(*) from public.tc_owned_s4_final) as archived_cards, (select count(*) from public.tc_pick_state) as left_over_state, (select count(*) from public.tc_unlocks) as left_over_unlocks, (select count(*) from public.tc_cards) as catalogue;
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
