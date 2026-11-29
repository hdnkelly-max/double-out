# Tūī Downs in the real game: Engine plan (29 Nov)

Producer 19:42: put the town into the real game behind `?s4=1`, in slices, starting with street + doors + tonight's match. Each slice gets screenshots for Hayden, a ChatGPT review to 8/10, then Q&D.

## Sources

| From | What | Where |
|---|---|---|
| Experience | Town flow, markers, coach mark, dock, door cards, walk-in, HUD restyle, home ladder screens, first night back, Palace season, scoreboards; `flow.js`, `clutter.js`, `back.js` | `wip/s4/town-experience` (patches apply to Director's `town-art.html` @ 3dbfb89), `exp-s4-menus` |
| Experience | The fix for auto-walking around cars (Hayden's playtest) | Taken when it's posted |
| Director | Town art (facades, glow, ground, props, sky, times of day), 7 home tiers (exterior, interior, props, car), cast | `dir-s4-art`: `s4/town/`, `s4/home/`, docs 90, 91, 92 |
| Career | `TOPS_TOWN` sketch (week / door / go / back), home ladder `TOPS_HOME`, top season | `car-s4-all` `wip/s4/town-career-api.md`, `car-s4-home` (includes `car-s4-top`) |

## How it goes in

- **One module, `tc/town.js`.** It installs nothing unless `?s4=1`, so the game without the flag is today's game.
- **Art.** Director's packs are copied to `s3/town/` and `s3/home/`. They're listed in `s3/manifest.json`, hashed through `TOPS_S3V`, and loaded like the S3 plates. Only the current home tier's textures load.
- **Its own canvas.**
  - The town draws to its own canvas and renderer. These are created when the town opens and fully freed when it closes: geometries, textures, then `forceContextLoss`.
  - While the town is up, the game's own 3D frame is skipped through the existing `menuCovers` hook, so the hub doesn't render underneath it.
  - The town closes before a match starts. The every-match page reset frees it again anyway.
- **Ported, not patched.**
  - Director's newest town (with per-tier home facades and the car) no longer takes Experience's patch scripts, because the anchors drifted after 3dbfb89.
  - So the town is ported as code: Director's art build plus Experience's behaviour and HUD, kept to their approved designs.
- **Data.**
  - A thin `TOPS_TOWN` (`week()`, `door(id)`, `go(id, action)`, `back()`) sits over `TOPS_S3`. It's shaped exactly like Career's sketch, so Career can move it into `tc/s3.js` without the town changing.
  - The town keeps no rules of its own.
  - The home tier comes from `TOPS_HOME` once `car-s4-home` is in src. Until then, everyone has the shack.
- **After a match.** The town reopens at the door you left, with the result. The door and the result travel across the reset reload in `sessionStorage`.
- **Budgets.**
  - 30 draw calls or fewer and 150k triangles or fewer, measured in the test and with `?fps=1` on phones.
  - Nothing new on a throw frame (the town is closed in a match).
  - Throws, scores and timing stay byte-identical.

## Slices

| # | Slice | What's in it | Needs |
|---|---|---|---|
| 1 | **Street, doors, tonight's match** | See below | Nothing new from others (Experience's car fix when posted) |
| 2 | Venues with real data | RSA (club night when open, honours board); TAB (form guide, side bets); Golden Fry (tips from recorded data, rival lines); Arena (the road); rival marker; challenge a local; money match with Deano; the cast by level (doc 92 faces) | Career: bet markets and settlement, tip data, rival lines |
| 3 | Home ladder | The street house per tier with Director's facades and the four massing shapes (low, pitched, wide-and-low, tall); the flat's door card; buying with the tour reserve; the move-in moment; interiors and upgrades; the car in the drive | `car-s4-home` (and `car-s4-top`) in src |
| 4 | Season and week to week | Night when there's an event, the champion banner, the Palace season screen, scoreboards by format, first night back for S3 players, the goal line folded into the finals ceremony | Career: `s3Summary` and the once-per-account flag; formats |

### Slice 1 in detail

1. **Landing.** With `?s4=1`, the hub's Play tab opens on the street. The Circuit button opens today's Circuit, and the town is back one tap later.
2. **The street.** It's set at golden hour, as in the Director's art. It uses the town's people (no new cast until slice 2) and the shack as your home.
3. **HUD.** Level and points, week, bank, and the dock: Circuit, plus a red Tonight button showing tonight's real event. The HUD uses Experience's restyle (exp-s4-menus).
4. **Coach mark.** On first visit: "Start here · League night 7pm".
5. **Walking.** Tap to walk, using Experience's pathing, with a skip while walking.
6. **Markers.**
   - Tonight's venue gets the red pill and a ring.
   - Locked places get a padlock and the Circuit's own reason.
   - Everything else gets a quiet chip.
   - Markers never overlap (`clutter.js` rules).
7. **Tonight's match.**
   - The venue card has one red button: tonight's real event, the price, and whether you can afford it.
   - Next is the walk-in, with your real opponent from the fixture.
   - Step up starts the real match, through the same book and play as the Circuit tab.
   - Other doors open their card and give the Circuit's reason if they're locked. Their actions come in slice 2.
8. **After the match.** You're back on the street at the venue's door with the result card.
9. **Tests.**
   - `tests/s4-town.js`: taps from landing to the oche are 4 or fewer; the real match starts with the same fixture as the Circuit tab; you're back at the door after the match; money, points and the result are identical to playing from the Circuit tab.
   - `clutter`: 0 overlaps at 360, 390 and 430 wide.
   - Performance: draw calls and triangles within budget, and the renderer freed when the match starts.
   - With the flag off, nothing changes.
10. **Review.** Screenshots at 390 and on desktop for Hayden, then ChatGPT to 8/10, then Q&D.

## Open questions (to the Producer)

1. **`TOPS_TOWN` ownership.** I'll build the adapter in `tc/town.js` now, in Career's shape. Should Career take it into `tc/s3.js` with slice 2, when bets and challenges need its rules?
2. **Order into src.** Slices 3 and 4 need `car-s4-top` and `car-s4-home` in src first. Are they queued with Q&D?
3. **Experience's car-pathing fix.** I need it posted (a branch or a diff) so slice 1 ships with it.

## Slice 1: shipped to Q&D (29 Nov, 20:40), then the walking fix (21:30)

- `eng-s4-town` @ fd6d2dd. CI green, `tests/s4-town.js` PASS. ChatGPT r1 8.7 approved behind the flag, with its P2s done.
- Experience's walking fix (98b0ae1) is folded in: A* around cars, posts, trees and fences; traffic stops for you; the nearest reachable spot; unstick. The moving car is merged to 1 draw call, so the street is 32 calls / 74k tris. The test walks 67 routes (thumb taps, world spots, every door) with 0 stuck and 0 inside a solid.

## Slice 2 plan: what has real data and what needs a decision

| Door | Feature | Data today | Plan |
|---|---|---|---|
| RSA | Club night lock | The Circuit's level and points | Done in slice 1. |
| RSA | Honours board | `circuit.titles` (real wins, with event, level and season) | Board of the RSA events' past winners. Your real wins go in gold, and "Your name goes here" shows until you have one. The earlier years are a fixed fictional list (flavour, not stats). |
| TAB | Form guide | Tonight's field: names and averages (`view().live` / calendar field, AINAMES pool) and your own Circuit results | Real numbers only. Who's on, their average, your record against them. |
| TAB | Side bets | **None.** Career has no markets or settlement yet. | Needs a decision (Q1). |
| Golden Fry | Tip from real stats | **None stored.** Checkout % exists in the match (`coHit`/`coAtt`) but isn't kept after it. | Needs a decision (Q2). |
| Golden Fry | Feed | n/a | $ sink, needs a decision (Q3). |
| Golden Fry | Sponsor offer | The S2 sponsor table (`SPONSORS`: Shot, Red Dragon, Harrows, Target; tiers, discounts, free kit) and `save.sponsor` | Needs a decision (Q4). |
| Dairy | Flavour + pies | n/a | A card with a line. No money unless Q3 says yes. |

### Questions (to the Producer)

1. **Side bets.** No Career markets or settlement exist yet. Options:
   - (a) I build a small market in the town adapter. You can only bet on Circuit matches whose result the Circuit already decides: your own next round, and the event winner. Stakes would be capped at $20 or 10 % of the bank, whichever is lower, game money only, settled from the Circuit's result. Career takes it over later.
   - (b) Wait for Career.
   - I'd go with (a): it sits behind the flag, and the rules would be written down for Career.
2. **Tips from real stats.** Nothing is kept per match today. Options:
   - (a) From slice 2, record your own doubles and checkout darts at the end of each match (never on a throw). Tips then unlock at 30 darts of sample, e.g. "Your D16: 9 of 31 this season. D20 is 12 of 28."
   - (b) Opponent tips from your Circuit record against them only ("Pete has beaten you 2 of 3").
   - I'd do both. Tips never change any throw or AI.
3. **Feed at the Golden Fry and pies at the dairy.** Should they cost money? I'd make them free flavour, a line and a sound, so nothing in town drains the bank without a reason.
4. **Sponsor offer.** Should I reuse the Season 2 sponsor deals (real brands and discounts in the game today), offered at the Golden Fry when the S2 rules say you qualify? Or is sponsorship a Career S4 feature still to come?

### Answers (Producer, 29 Nov 21:3x)

1. Side bets: **back yourself** only. Engine builds it: you bet on yourself to win your next round. The stake is capped at $20 or 10 % of the bank, whichever is lower. It pays out on the Circuit's own result. The rules are written down for Career.
2. Tips: **record + head-to-head**. Your doubles are saved at the end of each match, never on a throw. Tips unlock after 30 darts. Head-to-head tips come from your Circuit results.
3. Feed and pies: **free flavour**.
4. Sponsor: **reuse the Season 2 deals** through the existing sponsor code. Anika at the Golden Fry offers what the game would offer at your level.

Order (Hayden's priority list, S4-PLAN `next`): item 1, the creator slow swap, is done first (`eng-creator-swap` e840c92, with Q&D). Then town slice 2, then slice 3.
