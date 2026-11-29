# Match screen redesign: Engine handoff

> **v2 supersedes the v1 scoreboard.** See "v2: one TV score bug at every level" below. Rule zero, input, data and acceptance still apply.

Experience, S4. Hayden asked for "a redesign pass on the actual match screen, see if there's anything we can improve".

- Before: live 4.37 captured headless at 390x844 (`cap.js`): pub, DPNZ and Palace, each at mid-leg, opponent throwing, checkout and match dart.
- After: the same 3D frames (canvas-only captures) with the new information layer on top (`after_tpl.html`). Same numbers, so it is like for like.
- Shots: `screens/before_*.jpg`, `screens/after_*.jpg`, `screens/ba_*.jpg` (before on top, after below), `screens/pair_*` (one state, side by side).

## Rule zero: the throw is sacred

- **The board pane gets nothing.** Remove the HR chip, the score/route chip and the Routes button from the board pane. Nothing is added on or near the board while aiming.
- **Aim, sway, timing and camera are unchanged.** That includes the match-dart zoom, which the live game already does.
- **No new frame cost.** The scoreboard is DOM, not canvas. It updates on visit events only (dart landed, visit end, leg/set end, turn change). Nothing runs in the render loop, and there are no CSS animations running while aiming.
- **Input.** `.sb`, `.st` (except the menu button, 44x40) and `.bt` are `pointer-events:none`. The only tappable thing in the scoreboard is the Routes button (`pointer-events:auto`).
  - The scoreboard top sits 24 px higher than today's (703 vs 727 at 844 tall). It only covers the player's shirt.
  - Please check that the hold-to-throw hit area still gets touches there. If it doesn't, shrink the hit area 24 px or keep the board at 727 by dropping the header line into the top strip.

## Layout at 390x844 (works 360 to 430; tested at 360 and 430 with no clipping)

| Band | Content |
|---|---|
| 0–44 top strip | TOPS mark · event (caps) · venue/round (small) · menu. **No score here** (it lives in one place). Palace: 2 px gold rule. |
| 44–402 board pane | Untouched canvas. |
| 402–703 camera pane | Clean. Only two optional lines, top-left at y≈410, 1 line max: **banter** `.bt` (between visits only, gone on first touch) (the old "X on a finish" caption is dropped; the turn bar says `needs 56 · T16 D4`). Remove the corner brackets. Show the "Aim on the board · then hold here" hint only on a player's first 3 visits ever. |
| 703–838 scoreboard `.sb` | Header/column line → two player rows → turn bar. |

### Scoreboard
- **Header line:** `SET 2 · FIRST TO 3 SETS` (or `LEG 3 · FIRST TO 2`), plus column labels `SETS LEGS TO GO`. The Sets column only appears for set formats.
- **Player row:** head (26 px), NAME (Barlow Condensed 18), a `LAST 85` pill (opponent only, while I throw; `LAST BUST` in red), `avg 99.0 · ♥ 98` (11 px), then sets, legs (24 px) and the score left (41 px). Long names: use the surname or a short display name before ellipsising.
  - The row of the player throwing has a 4 px bar (red; gold at the pub) and a tint. Their numbers are white; the other player's are grey.
  - Heart rate turns into a red outline pill at **≥110** (the same moment the live HR chip goes red).
- **Turn bar:**
  - My throw: `YOUR THROW`, then 3 slots (filled = dart scored, red outline = next dart), then the route for the darts left (double in gold), then the `ROUTES` button. The route only shows when I'm on a finish.
  - Their throw: `PHIL THROWING`, their slots in grey, `needs 56 · T16 D4`. **Never my route.**
  - One-dart chance to win the set/match: the bar goes **gold** with `MATCH DART` / `SET DART`, `Your throw · N left` under it, and the single double. Use it only when the remaining score is a one-dart finish *and* winning the leg wins the set/match.
  - Opponent's match dart: the bar stays dark with a gold left edge and reads `PHIL FOR THE MATCH`. Gold fill is only ever *your* chance.
  - Slots have three states: thrown (solid, shows the score), next (red outline and dot), unused (dimmed). Under the who-label: `N darts left`.
  - Routes button: at least 36 px tall touch area. Closing the routes sheet can never start a throw.
- **Tier skins:** pub (wood, gold thrower bar), DPNZ (broadcast red), Palace (gold rim and gold rule on the strip).

## Data it needs (all already in `S` / rules engine)
- Sets, legs and format: from the rules engine (Career `tc/formats.js`), not hardcoded.
- Averages, HR, last visit (`S.lastRec`), darts this visit, checkout route (`renderRoutes`).
- Banter: the existing `say()` lines move from the speech bubble to the `.bt` line. Who speaks: Mal at the pub, the opponent at DPNZ, the caller at the Palace. Big Stage decides frequency.

## v2 (Hayden, 29 Nov 20:45): one TV score bug at every level

Hayden on Director's score-bug ladder (doc 93): "I don't like the chalkboard look but the other one is good." So:
- **The pub chalkboard bug is dropped.**
- **Every level uses the World Championship TV bug layout.** It replaces the scoreboard described above. Template: `after2_tpl.html`. Shots: `screens/v2/`.
- **Levels differ only in colour, trim and event title.** The layout is the same everywhere.

### Layout (390 x ~140, top at 698 of 844; same footprint as v1)
1. **Title bar (20 px).** Competition + match state on the left (`DPNZ PROTOUR · LEG 3`, `WORLD CHAMPIONSHIP · SET 3`). Column labels `SETS` / `LEGS` / `LEFT` on the right.
2. **Two player rows (44 px each).**
   - Thrower arrow, then the NAME (Bebas Neue 23).
   - A `LAST 121` pill on the opponent's row while you throw.
   - `Avg 85.0 · 180s 2 · ♥ 87` underneath. Heart rate is on your row only. It gets a red outline at 110+.
   - Then sets (set formats only), legs, and the big score left (Bebas 38). The thrower's score cell fills with the level accent.
3. **Footer (34 px).** Always shows whose throw and how many darts are left:
   - Your throw: `YOUR THROW / 3 darts left` + three slots (thrown = solid with the score, next = accent outline and dot, unused = dashed) + the checkout route when you're on a finish (double in the accent) + `ROUTES`.
   - Their throw: `JONNO THROWING / 2 darts left` + grey slots + `NEEDS 56 T16 D4` (never your route).
   - One-dart set/match chance: the whole footer fills with the accent: `MATCH DART / Your throw · 3 darts left` + slots + the double. Nothing else ever fills the footer.
4. **Top strip** = venue + location + format (`Hamilton Workingmen's Club / Last 16 · first to 3 legs`). The bug carries the competition and match state, so nothing is said twice.

### Level trims (same component, CSS variables `--bg --acc --accS --accI --mut --line`)
| Level | Trim | Thrower cell / accent |
|---|---|---|
| 1 Pub | Plain charcoal, no trim | White |
| 2 Club | Dark muted bronze, bronze top line | Bronze #8a6238 |
| 3 Regional / DPNZ | Navy, TOPS-red title slash | Red #e1262d |
| 4 Trans-Tasman | Black, brushed-silver title bar | Silver gradient |
| 5 Tour | Rich navy, silver rules, thin red title tab | Red gradient |
| 6 Palace / Worlds | Black and gold, Cinzel title, gold rules, static sheen | Gold gradient |

- Luminous gold is the Palace's alone.
- The sheen is a static gradient, so there is no animation and no frame cost.
- Fonts:
  - Bebas Neue for names and numbers;
  - Inter for small text;
  - Cinzel for the Palace title only.
- Tested at 360, 390 and 430 with no clipping. Titles stay short: the round ("Last 16") lives in the top strip.

### Review
ChatGPT scored the rounds as follows:
- R3 (first TV-bug pass): 9.0. It took away ownership and darts left, which R4 restored.
- **R4: 9.5, APPROVE.**
  - Readable 9.5, TV 9.7, completeness 9.6, clutter 9.3, ladder 9.3.
  - Pub 9.3, Club 9.1, DPNZ 9.6, Trans-Tasman 9.3, Tour 9.4, Palace 9.8.
- Its last P3 is applied: unused slots are a little brighter.
- Still open, as release gates:
  - iPhone input and frame-time tests;
  - slots, routes, busts and deciding-dart states checked against the rules engine;
  - supporting text checked on a physical 360 px phone.

## Ties to Big Stage (wip/s4/big-stage/)
- The TV score bug on broadcast cuts uses this same scoreboard's data and colours, so the screen and the cut-ins match.
- Walk-on (eng-s4-walksong) ends before the first throw, and the scoreboard fades in after it.
- The gold MATCH DART bar is when the crowd stands (Big Stage crowd rules).

## Acceptance
1. Aim, sway and timing are identical, verified by an A/B replay with a fixed seed.
2. Frame time on the throw is unchanged on a real iPhone (no DOM writes between visit events).
3. There is no text in the board pane in any state.
4. There is no clipping at 360, 390 and 430 wide.
5. The opponent's turn never shows my route.
6. Gold only shows on genuine one-dart set/match chances.

## Review
ChatGPT audited the live screen at **5.7** (readable 6.4, TV feel 4.8, completeness 6.5, clutter 5.2).
- Redesign round 1: **8.8**.
- Round 2: **9.3, APPROVE** (readable 9.3, TV 9.4, completeness 9.5, clutter 9.1; Pub 9.3, DPNZ 9.3, Palace 9.4).
- Remaining items are release gates, not design work: iPhone throw-region parity and frame-time tests, and checkout, opponent match-dart and bust states verified against real match events.
