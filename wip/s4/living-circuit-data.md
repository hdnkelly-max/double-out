# Living circuit: Career's data (S4, `?s4=1`)

This answers Experience's handoff (`wip/s4/living-circuit/HANDOFF.md`, branch `wip/s4/town-experience`).

- **Code:** `tc/living.js`. It has pure functions plus a small page hook. `build.js` loads it after `tc/s4match.js`.
- **Page API:** `window.TOPS_LIVING`. With `?s4=1` off, it is `{off: true}` and nothing runs.
- **Rule:** everything comes from real results. Nothing touches the Circuit's calendar, draw, opponents or the throw. A test proves the draw is identical with and without this data.

## Data sources

| Where | What it is |
|---|---|
| `career().circuit.mlog` | **Match log.** One line per Circuit match, written after the match. The last 300 are kept (about two seasons; ~80 KB of save with 8 editions). Each line has a stable `id` and a match id `mid`, so a repeated callback or a reload logs a match once. |
| `career().circuit.rivals` | Rival state, `{nemesis, banker, shadow}`. Updated after every match. |
| `career().circuit.gazette` | The last 8 Back Page editions. One is printed when a week ends with at least one match. |
| `career().circuit.gazetteNew` | The week of an unread edition. Drives the "new edition" marker. |

A match log line looks like this:

`{wk, ev, evn, lvl, rd, opp, oa, ma, lg:[me,them], won, hc, co, bl, t180, fmt, fin?, sets?, mate?}`

- `oa` and `ma` are their average and yours, x01 only.
- `hc` is your highest checkout. `co` is the checkout that won it. `bl` is your best leg in darts.
- `fmt` is one of `x01`, `sets`, `pairs`, `cricket` or `killer`.
- For pairs, `opp` reads "A & B" and `mate` is your partner.

## TOPS_LIVING (page)

| Call | Returns |
|---|---|
| `latest()` / `editions()` | The newest edition, or all editions. Shape: `{id:'s4w<week>', season:4, week, lead, stories[0..3], form[3], ticker[4..8]}`. |
| `seenEdition()` | Clears the "new edition" marker. |
| `rivals()` | `{nemesis, banker, shadow}`. Each is `{oppId, kind, since:{event,week}, h2h:{w,l}, legs:{w,l}, bestAvgMe, bestAvgThem, last5:[{event,res,score,note}]}` or null. |
| `rivalFor(name)` | The rival record for that opponent, or null. Use it for the badge on draws and the head-to-head bar. |
| `sledge(name)` | `{text, key, who}` for a rival's walk-on, or null if they aren't a rival. It rotates lines and never repeats one within 5 meetings. |
| `hof()` | Async. Returns `{mates[], records[], missing[]}`. See the Hall of Fame section below. |
| `summary()` | The Season 3 plaque: `{name, level, levelName, titles, bestLeg, n180, worldsFurthest, worldsName, events}`. |
| `first()` / `markFirst()` | `{show, played}`. Show the first night back once per account. Call `markFirst()` when the player taps "Into Tūī Downs", not when the card opens, so a crash mid-card shows it again. It saves `save.s4.firstNightSeen`. |

A `tops:living` window event fires after every logged match. Its detail is `{week, edition, rivals}`.

Each story is shaped like this:

`{kind:'win'|'upset'|'rival'|'record', sub, headline, standfirst, body[2..3], quote:{who,text}, photo, players[], src:{wk,ev,rd}}`

- `sub` is one of `final`, `semi`, `upset`, `rival`, `record` or `result`.
- `photo` is one of `p_lead`, `p_tl_rival` or `p_bigmal`.

## Rules as built

- **Story order.** One story per match, using its best angle:
  1. your final or semi;
  2. an upset (the averages are 8+ apart and the lower average won);
  3. a rival line (only from an existing rivalry);
  4. a record (your own best leg, highest checkout of 40+, two or more 180s, or best match average after 3+ matches);
  5. your other results.
- **Numbers.** Every number in the copy comes from the match log. A test checks every headline, standfirst, body line and ticker line.
- **Quotes.** Quotes come only from the game's own locals (Jonno, Shazza, Mack, a regular), never from the story's opponent. Some opponents carry real players' names, so nobody real gets words put in their mouth.
- **Form.** The top 3 by their average over their last 5 x01 matches. Players with 3+ matches are ranked first. Each entry shows ▲/▼/new against the last edition.
- **Rivals.**
  - **Nemesis:** 4+ meetings and they lead by 2+.
  - **Banker:** 4+ meetings and you've won 80%+.
  - **Shadow:** you've met in 4+ events in a row.
  - There's at most one of each kind, and one kind per opponent. The stronger kind wins, so a Shadow who becomes your Banker moves up.
  - A rivalry ends after its rule has been false for 6 meetings in a row. A Shadow ends after 4 events apart.
  - Pairs and killer nights don't count.

## Hall of Fame: data gap (Overseer/Q&D call)

The `tops_history` view (anon-readable) holds S1 and S2 only, with `who, season, tier, title, best_avg, best_leg, matches`. `tops_players_s3` is not readable with the anon key.

What works now:
- every mate's S1 and S2 rows;
- **your own** S3 season from your save (level, titles, best leg, 180s, highest checkout, Worlds).

The other mates' S3 seasons and their 180s, checkouts and Worlds runs need two DB changes:
1. a season-3 arm in `tops_history`, from `tops_players_s3_snap_20261129`;
2. `t180` and `hf` columns on it (`titles` and `worlds` if lbPost starts sending them).

`hallOfFame()` already reads `t180`, `hf`, `titles` and `worlds` when they're present. A record nobody has data for isn't shown; `missing[]` lists those records.

## Not in this piece

The Season 4 reset itself ("everyone starts at the Pub, look and darts kept"). It changes saves, so it needs its own go-ahead.
