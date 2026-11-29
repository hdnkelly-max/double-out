# Living circuit: handoff to Engine and Career (Experience, S4)

This covers four screens: the Back Page, Rivals, the Hall of Fame and First night back.

ChatGPT approved round 1 and round 2 polish is in `tpl.html` (4e14697): Back Page 9.2, First night back 9.0, Rivals 8.7, Hall of Fame 8.5.

- Prototype: https://claude.ai/artifact/XHx92XSzwPT3YFSfQsP7Jx
- Board: https://claude.ai/artifact/DYJpRnsQiv9JnARh5S35c9

**Rule for all four:** everything shown comes from real saves and results. Nothing is staged, nothing rigs a draw, and nothing changes a throw. New S4 screens stay behind `?s4=1`.

## Who owns what
| Piece | Career (data + rules) | Engine (screens + wiring) |
|---|---|---|
| First night back | Season 4 reset (everyone starts at the Pub, look and darts kept), S3 plaque data | Intro card → town coach mark → first match. Target: first dart under 30 s |
| The Back Page | Story generator from the week's results | Gazette screen, story pages, ticker, "earlier editions" |
| Rivals | Rival detection + head-to-head store | Rivals list, badges on draws, walk-on sledge, rival profile |
| Hall of Fame | Mates' career records (all seasons) | Wall in the Arena + copy in your flat, records, plaque |

## 1. First night back (S3 → S4 players)
- **Card 1, at 0:00:**
  - It reads "Season 4 · Legends · Welcome back, {name}. Your Season 3 goes on the wall."
  - It shows a plaque with the S3 level, titles, best leg and number of 180s. Career supplies the `s3Summary` below.
  - The button reads "Into Tūī Downs". The small line under it reads "Same look, same darts. Everyone starts at the pub."
- **Card 2, at 0:12:** the town opens with the coach mark on tonight's venue (town-experience patch). There's no other tutorial.
- **Card 3, at 0:20:** the pick screen pre-selects the softest local ("Suggested"). It takes one tap to play.
- **Card 4, at 0:30:** the walk-on has a sledge that knows you're back ("Back again, {name}?").
- **Shown once per account.** Store `s4.firstNightSeen=true` in the save.
- Career supplies `s3Summary`: `{level, titles, bestLeg, n180, worldsFurthest}`, read from the existing S3 save.

## 2. The Back Page (Tūī Downs Gazette, one edition per career week)
- **Career generates** `edition = {week, lead, stories[2..3], form[3], ticker[4..8]}`.
  - `lead` and each story are `{kind: 'win'|'upset'|'rival'|'record', headline, standfirst, body[2..3], quote:{who, text}, photo, players[]}`.
  - Story picking, in priority order:
    1. the player's own result in a final or semi
    2. an upset (an average gap of 8+ and the lower average won)
    3. a rival line (only from an existing rivalry)
    4. a record broken
  - Headlines come from templates with name and nickname slots. Every number in the copy comes from the match log (score, average, checkout double, head-to-head).
  - `form` is the top 3 by the average of their last 5 visits, with a ▲/▼ change. It includes you if you qualify.
  - Keep the last 8 editions. The screen shows "earlier ›".
- **Engine builds** the Gazette screen and story pages to match `tpl.html` (BACK[0..2]).
  - Entry points: a Circuit tab card, plus a "new edition" amber marker on the dairy in the town.
  - The primary button at the bottom is always your next fixture.
- **Photos:** use the venue/player art keys already in `assets.json` (`p_lead`, `p_bigmal`, `p_tl_rival`). Director owns any new ones.

## 3. Rivals (made from results, never assigned)
- **Career detects** three kinds, with at most one of each:
  - **Nemesis:** at least 4 meetings and they lead the head-to-head by 2 or more.
  - **Banker:** at least 4 meetings and you've won 80% or more.
  - **Shadow:** in your draw or group in 4+ consecutive events.
  - Each rival is stored as `{oppId, kind, since:{event, week}, h2h:{w,l}, legs:{w,l}, bestAvgMe, bestAvgThem, last5:[{event, res, score, note}]}`.
  - A rivalry ends when its rule stops being true for 6 meetings. Shadow ends after 4 events apart.
- **Draws are never altered to create or feed a rivalry.** Q&D should test this: a seeded draw is identical with rivals on and off.
- **Engine builds:**
  - The Rivals list (Locker tab).
  - A badge next to a rival's name on draws. The badge shows only for existing rivals.
  - The walk-on sledge plus the head-to-head bar for rival matches.
  - The rival profile (the kv grid plus the last 5 meetings).
- **Town tie-ins:**
  - Your top rival's face is the street marker wherever they "hang out" that week (Career picks the venue).
  - Their lines at the Golden Fry come from the rival record.
- **Sledge pool:** Career owns the line pool, keyed by `kind` and recent result (won last / lost last / streak). Rotate lines and don't repeat one within 5 meetings.

## 4. Hall of Fame (every mate, every season)
- **Career supplies** `mates[] = {id, name, head, seasons:[{s, level, titles, bestLeg, n180, hiCheckout, worldsFurthest}], frame: 'bronze'|'silver'|'gold'|'live'}`.
  - Frame rules: bronze for every finished career. Silver for a record or a Worlds final. Gold for a world champion. Live for your current season.
  - Records: best leg, most titles, highest checkout, furthest at the Worlds, most 180s in a season. Each record shows the holder and the season.
  - Source: the shared mates' saves that S3 already reads. No new personal data.
- **Engine builds:**
  - The wall in the Arena, with season filters S1–S4 / All.
  - A copy on the shelf in your flat from day one. The town's "Hall of Fame" tile on Your place opens it.
  - The records card and the mate's plaque (trophy shelf plus per-season table).
- **Art:** the wall background is `gen_hof.png` (ChatGPT Vinyl). The trophy renders come from `s4/trophies.js`.

## Tests to add (Engine/Career, with Q&D)
- `s4-firstnight.js`: an S3 save shows card 1 once, the plaque numbers match the save, and the first dart happens in under 30 s headless.
- `s4-gazette.js`: a seeded week produces the expected lead story, and every number in the copy matches the match log.
- `s4-rivals.js`: the detection rules fire at the right thresholds, and a draw with rivals on is identical to the same draw with rivals off.
- `s4-hof.js`: frame rules and records are computed from mates' saves, and the shelf copy in the flat matches the Arena wall.
