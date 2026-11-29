# Living circuit v2: Engine + Career handoff (Experience, S4 item 13, behind `?s4=1`)

The Back Page, Rivals, the Hall of Fame and First night back are rebuilt in the Season 4 hub frame and **wired to Career's real data** (`car-s4-living`, `tc/living.js`, `window.TOPS_LIVING`). v1 (invented data, old shell) is kept as `HANDOFF_v1.md`.

**How the screens were made.** I built `car-s4-living` and played 14 weeks of real matches headless through the game's own result path (`TOPS_S3.book` → `endLeg` → `careerAfterMatch`). That's 37 matches across the Pub, Club, Opens, DPNZ and Trans-Tasman. Every word and number on these screens comes from what `TOPS_LIVING` returned. The Hall of Fame runs Career's own `hallOfFame()` on the real `tops_history` rows (Season 1–2 for the actual mates) plus your Season 3 summary. The scripts are in `tools/` (`capliving.js`, `hof.js`, `portraits.js`). `hof.js` expects `hrows.json` = `select who,season,tier,title,best_leg,matches from tops_history`.

**Review (ChatGPT):** round 1 8.8 → round 2 **9.2, approved, no design blockers**. Scores: First night 9.3, Back Page 9.4, story 9.2, Rivals 9.2, rival profile 9.2, walk-on 9.1, Hall of Fame 9.0, plaque 9.3.

**Files:** `sheet_living.jpg` (all 8 frames), `screens/v2/*.png` (390 and `_360`), `tpl_v2.html`, `tools/`.

## Build order (priority)
| # | Screen | Data call | Owner |
|---|---|---|---|
| 1 | **First night back** (once per account) | `first()`, `summary()`, `markFirst()` on "Into Tūī Downs" | Engine |
| 2 | **The Back Page** (Circuit tab card + the dairy marker in town) | `latest()`, `editions()`, `seenEdition()`, `gazetteNew` | Engine |
| 3 | **Story page** | `latest().lead` / `.stories[i]` | Engine |
| 4 | **Rivals** (Locker → Rivals) + **rival profile** | `rivals()`, `RULE_TEXT` | Engine |
| 5 | **Walk-on v a rival** (the Set 4 loading screen + sledge + h2h bar) | `rivalFor(name)`, `sledge(name)` | Engine |
| 6 | **Hall of Fame** wall (Arena + shelf in your flat) + **mate's plaque** | `hof()` | Engine + Career (data P1s below) |

## Screen specs
- **Frame:** the hub top bar and bottom tabs from `wip/s4/hub`. The Back Page and story sit under **Circuit**, Rivals under **Locker** (segment Loadout · Stats · **Rivals** · Trophies), and the Hall of Fame under **Circuit**.
- **First night back:** full-bleed Arena art, `SEASON 4` tag.
  - Heading: `Welcome back, {name}` / `YOUR SEASON 3 / GOES ON THE WALL.`
  - Silver plaque: `Hall of Fame · Season 3 · {NAME} · {levelName}`. The stat line is built from what exists: titles, best leg, 180s, events. Leave out any null.
  - Line: `Same look, same darts. Everyone starts again at the pub.`
  - Red `INTO TŪĪ DOWNS / League night at the Kauri Arms`. It calls `markFirst()`.
- **Back Page:**
  - Header: `THE BACK PAGE` + `Week {n} · {editions} editions · earlier ›`.
  - The newsprint card: masthead `Tūī Downs Gazette · Sport · Week n`, then the lead photo.
  - The lead photo uses **the event level's venue art** (hub `v0`–`v6`), since Career's `photo` keys only cover the pub.
  - Then the headline and standfirst, "Also on the back page" (2 stories, deduped), "Who's on form · last 5 matches" (3 heads, average, ▲/▼/same/new; you in red) and a 3-line W/L ticker.
  - Red `BACK TO THE CIRCUIT`.
- **Story:** the photo, a 30 px serif headline, byline `Tūī Downs Gazette · Week n`, the standfirst in bold, the body lines, then a pull quote with `quote.who`. Buttons: `‹ THE GAZETTE` / `NEXT STORY ›`.
- **Rivals:**
  - Established rivals get a big card: head, kind badge, name, `Since the {event} · week {n}`, h2h, a win/loss bar and last-5 W/L chips.
  - Empty kinds collapse into compact rows: badge + `Nobody yet` + the rule (`RULE_TEXT`).
  - Footer: `One of each at most. The draw is never changed to make or feed a rivalry. Pairs and killer nights don't count.`
- **Rival profile:** back, head, badge, name, since. A kv grid (head to head, legs, your best average v him, his best v you). Last 5 meetings (W/L chip, event, note, score). `What he'll say at the oche` (the sledge).
- **Walk-on v a rival:** the event's venue plate, logo, the sledge bubble (`{who} · at the oche`), and a card with `Next up · {event} · {round}` + the kind badge.
  - Heads with `Best v him` / `Best v you`, then `YOU LEAD w–l · LEGS w–l` and the h2h bar.
  - Red `STEP UP TO THE OCHE`. `sledge()` is called once here; it rotates and persists.
- **Hall of Fame:** the `gen_hof.png` wall, filters S1 · S2 · S3 · S4 · All, and a 3-across frame grid.
  - Frames are gold, silver, bronze or live. A `YOU` tag goes on yours. The plate shows first name + the latest title (or `World champion`, or the level reached).
  - Below: the records card (holder head, label, `First · Season n`, value), then the frame rule line.
- **Mate's plaque:** the frame, name, `n seasons · n titles`.
  - **World champions get a gold `WORLD CHAMPION · SEASON n` banner.**
  - Trophy shelf, then the season table (Season, Reached, Title, Best, Matches).
- **Portraits:** opponents with no card art use the game's own `V.portrait(look, name, tier)`. Initials are the fallback only. Mates' Vinyl heads come from their saved looks.

## Season 3 in the Hall of Fame (Producer, 30 Nov)
**Review:** ChatGPT **9.3, approved**. First night 9.4, Hall of Fame S3 9.2, David's plaque 9.4, your plaque 9.2.

**Data:** the real Season 3 rows are in `tops_players_s3`: name, tier, matches, wins, avg, best_avg, best_leg, t180, hf, title. Only **2 mates played Season 3** (David: Palace, World Championship, 60–9; Hayden: Opens, Regional rep, 18–1).
- Career's `hallOfFame()` already handles them: `t180` → "Most 180s in a season", `hf` → "Highest checkout".
- I tested this by feeding the rows as season-3 history rows (`tools/hof3.js`, `tools/s3rows.json` = a copy of those two rows).
- `living.js` notes "S3 once it's in a readable view".

**Career (P1):** add the readable view so `hof()` picks Season 3 up. The view below is a suggestion; it isn't created.
```sql
create view public.tops_history_s3 as
select name as who, 3 as season, name, tier, title, best_avg, best_leg, matches, wins, avg, t180, hf
from public.tops_players_s3 where matches > 0;
-- grant select to anon; then hof() reads tops_history UNION tops_history_s3
```
- Don't show `n9`: it doesn't match the best leg (Hayden n9 = 3 with a best leg of 12), so its meaning is unclear.

**Screens (in `screens/v2/`):**
- `first.png`: first night back with your real S3 line: `HAYDEN · OPENS · Regional rep · won 18 of 19 · best leg 12 · 5 × 180`. It's built from `tops_players_s3` for your name, or `summary()` once your S3 save is linked.
- `hall_s3.png`: the S3 filter on.
  - Frames for the mates who played S3 (2-across when there are 2).
  - A **Season 3 · final standings** table (Player, Reached, W–L, Avg, Leg, 180s, High), sorted by tier then wins.
  - The S3 records.
  - The **All** filter keeps every mate (`hall.png`).
- `plaque.png` (David) and `plaque_mine.png` (you):
  - The frame, plus a gold `WORLD CHAMPION · SEASONS 2 & 3` banner when `title === 'World Championship'`.
  - A **Season 3** stat grid: W–L, Average, Best match (`best_avg`), Best leg, 180s, High out.
  - The S1–S3 table (Season, Reached, Title, Best leg, Matches).

## Career: what the real data exposed (fix before release)
| P | Issue (seen in the 14-week run) | Fix |
|---|---|---|
| **P1** | **No rival formed in 14 weeks.** You climb a level every 2–4 weeks, so you rarely meet anyone 4 times. Most players would never see a rival. | Add an **emerging** rival after 2 meaningful meetings (a final/semi, or a decider), confirmed by the current rules. **Carry rivalries across levels** (a rival can follow you up). Never touch the draw (keep the identical-draw test). |
| **P1** | **World champion isn't gold.** David Fraser won the World Championship in Season 2 **and Season 3** (`tops_history.title`). `hallOfFame()` gives him silver, and no Worlds record shows. | Treat `title === 'World Championship'` as `worlds: 'won'`, which makes the frame gold and adds the "Furthest at the Worlds" record. (The screens show the intended gold.) |
| **P1** | **Repeated stories in an edition.** Week 12 had "Hayden beaten at the Northland Open" twice; week 13 had "Best night yet: 59.6" and "Best night yet: 59.2". | Dedupe by match id and by angle. Only one "best night" per edition (the best), and one result story per opponent. |
| P2 | `Most 180s in a season: 0` is returned as a record. | Hide records whose value is 0 or null. (The screens hide them.) |
| P2 | Pairs headline grammar: "Champion: Hayden and Tama takes …". | Use the plural verb for pairs. |
| P2 | Rival `last5` entries have no week, so five rows reading "Northland Open" look the same. | Add `wk` (and round) to each `last5` entry. The profile shows `Northland Open · wk 13 · L16`. |
| P2 | `photo` keys are pub art only (`p_lead`, `p_tl_rival`, `p_bigmal`). | Add the event level, or let Engine map the level → venue art (as the screens do). |

## Engine polish (ChatGPT P2)
- Don't reuse the same lead photo in consecutive editions. Rotate venue art crops or alternate with the winner's portrait.
- Mates' portraits: render from their saved Vinyl look. Initials are only a fallback until that lands.

## Tests (Q&D)
- `tests/s4-living-page.js` (Career's) already passes on `car-s4-living`.
- Add a screen test: render each screen from a seeded save and check that every number on screen equals `TOPS_LIVING` output. `tools/capliving.js` shows how to drive a season.
- Add a Career test: a 14-week seeded run produces at least one emerging rival, and no edition repeats a story angle.
