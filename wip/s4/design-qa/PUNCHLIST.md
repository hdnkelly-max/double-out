# Design QA: Engine's built S4 screens v the approved designs (Experience, 30 Nov)

**Builds checked (`?s3=1&s4=1`, headless):**
- `eng-s4-screens` (42d0d05): town slices 1–3, hub pieces 1–3, TAB card, Set 1, Set 2 result + creator + tiers.
- `eng-s4-match` (994fab8): the TV score bug.

**Sizes:** 390×844 and 360×740. No page errors.

**Evidence** (built captures in `built390/` and `built360/`):
- Design (left) v built 390 v built 360: `cmp_set1.jpg`, `cmp_hub_a.jpg`, `cmp_hub_b_set2.jpg`.
- Close-ups: `z_title_menu.jpg`, `z_town_390.jpg`, `z_town_360.jpg`, `z_match.jpg`, `z_hub_360.jpg`.

**What's on target:** Circuit, Money, Shop, Locker, Practice, the match result, the creator, tiers and the score bug all match their designs. The result's PENDING prize is better than my design. Item 9's looks-only copy is right in Shop.

## Punch list, worst first
| # | P | Screen | Gap | Fix |
|---|---|---|---|---|
| 1 | **P1** | Match bug (all levels) | The opponent's name is **truncated to "PLUMBER"**. Cause: `tc/s4bug.js:21` `short()` takes the **last word** of any name over 13 chars. The design shows the display name. | Show the display name up to 16 chars (it fits at 390 and 360). Above that, use the file's own `first()` (skips the/big/old → "PETE"). Never the last word. |
| 2 | **P1** | Title footer | Reads **`TOPS V4.44 · SEASON 3`** under the S4 flag. | `Season 4`, and read the version from `version.json`. |
| 3 | P2 | Menu sheet | Five `Test:` switches plus an empty dashed row sit open under the player rows. They're deliberate: `game4.js:5106` says the home-screen app can't take a URL, so testers need them here. | Keep them, but behind one collapsed row at the bottom: `For testers ⌄`, closed by default, with the switches inside. Drop the empty dashed row. |
| 4 | P2 | Title @390×844, first ~2 s | For about 2 s after `showTitle()`, the three mode tiles **flash absolutely at the top over the logo** without art, and the figure and the `How to throw · Credits` row are missing. It settles by 4 s (`z_title_390_settled.jpg` is right). Players see the flash on every title open. | Keep the tiles in normal flow from the first paint (`.tl` is `position:absolute` until the art loads). Reserve the figure's box so nothing jumps. |
| 5 | P2 | Town door cards (all 7) | **Off-system type:** card titles use the old S3 heavy italic (KAURI ARMS, TAB, GOLDEN FRY, RUN-DOWN SHACK) and tile titles use Inter caps. Every other S4 surface uses Bebas. | Card title `--hd` Bebas 40/.9; tile titles Bebas 21 with Inter 11.5 subs (as the hub rows); the kicker chip as now. |
| 6 | P2 | Dairy door | **No header art** (every other door has some). A text line, a single tile and OK: it reads as unfinished. | Art header like the others (Director's dairy art, or the facade crop meanwhile); `Pie and a Coke` as a full-width row; drop OK (the ✕ closes). |
| 7 | P2 | Pub door (Kauri Arms) | **One tile in a 2-column grid** (The Circuit), leaving a dead half. | Make it a full-width row, or pair it with `Form guide` / `Honours` like the TAB card. |
| 8 | P2 | Home card | Runs below the fold (`Saving for`, the move-in price and bar sit under 740/844). It does scroll (`#card`), but there's **no hint**. Ladder labels (`Shack Home`, `Bung.`) are about 8 px. | A bottom fade + `More ⌄` when it scrolls; ladder labels 10.5 px minimum, one word each (`Shack`, `Flat`, `Villa`, `Bungalow`→`Bung` is fine at 10.5). |
| 9 | P2 | Login | **No background art**: a dark faded logo instead of the full-bleed pub art in the design. | The design's pub art (`walk` / pub plate) with the same gradient. |
| 10 | P2 | Play online | The name is a big input, and joining needs a separate `Have a room code?` field plus a JOIN button. The design has the name inline (`YOUR NAME · HAYDEN · Edit`) and **one code field with Join inside it**. | As designed: one row for the name, one field + inline Join. Saves about 90 px and a step. |
| 11 | P2 | Circuit @360×740 | The recommended event's **BOOK IT sits under the tab bar** on first view (needs a scroll). In the design it's in the first viewport. | Tighten the level card at ≤740 tall: ladder thumbs 64→54 px, card padding 14→10. |
| 12 | P2 | RSA locked card | `Club night is members only. You need Club level: 0 of 75 pts.` reads like an error. | `Members only. Reach the Club and you're in.` + a progress bar `0 / 75 Kauri points`. |
| 13 | P2 | Match top strip | A text `MENU` button and a large venue title. The design has the ≡ icon and two lines (`KAURI ARMS` / `Tūī Downs · first to 2 legs`). The town line is missing. | As designed (`tc/s4bug` strip spec in `wip/s4/match-screen/HANDOFF.md`). |
| 14 | P3 | Creator | The `SPIN` (random look) button beside the name is missing. | Add it as designed (top-right of the name block). |
| 15 | P3 | Top bar level ring | A **stray dot** to the left of the ring at 0 % progress. | Start the arc at 12 o'clock; hide the head dot at 0 %. |
| 16 | P3 | TAB card @360 | `BACK YOURSELF` / `FORM GUIDE` wrap to 2–3 lines. | Bebas tiles (#5) fix it; otherwise 1 line + 2-line sub. |

Data note for Career, not Engine: the Kauri Arms league night card shows `Pairs · 8 players`. Check it's meant to be pairs in week 1.
