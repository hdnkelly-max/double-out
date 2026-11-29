# Older screens · Set 5: promotion card, money match, event posters, dart compare (Engine handoff)

These are the four gaps Q&D's inventory couldn't capture. I captured the befores myself, headless, from main **v4.45** (`?s3=1` is what players see today; `?s4=1` for the dart compare). Same Season 4 system and hub frame as Sets 1–4, behind `?s4=1`. Every number comes from the game's data (`TOPS_CIRCUIT.LEVELS`, `promo()` grants, `MM_PAY`, the live posters, `TC_API.D.LEGENDS`, `BARRELS`).

**Review (ChatGPT):** live 6.1 → round 1 8.8 → round 2 **9.0, approved**.

| Screen | Score |
|---|---|
| Promotion card | 9.1 |
| Money match offer | 9.2 |
| Money match in play | 9.0 |
| Trans-Tasman poster | 9.1 |
| Q-School poster | 9.1 |
| Dart compare | 9.1 |
| Dart compare, locked state | 9.0 |
| Exhibition invite | 8.5 → given a typography pass after review (see below) |

**Files:** `sheet_set5.jpg` (live on top, S4 below), `screens/before_*.png` + `screens/after_*.png` (390 and `_360`), `tpl.html` (+ `frame.css` / `frame.js`).

## Build order (priority)
| # | Screen | Why first |
|---|---|---|
| 1 | Money match offer + in-play bug | Today a money match opens straight into a match labelled "Pub league", so nothing says cash is on the line |
| 2 | Dart compare (buy + locked) | Item 9: kit is looks only. Today the S4 dart page shows one dart with nothing to compare |
| 3 | Promotion card | Every level-up |
| 4 | Trans-Tasman + Q-School posters | The two big once-a-year decisions |
| 5 | Exhibition invite | Occasional |

## 1 Promotion card (`TOPS_S3` → `promo(c, up)`)
- Full-bleed level art **without readable place names**. Use the hub `v1` club room: `venue_t1.jpg` has a "WAITAKERE CLUB CHAMPIONSHIP" banner, which is a real local place. Red `PROMOTED` tag, then `UP TO / THE CLUB.` (second line red, Bebas 60).
- Under it: `LEVELS[to].blurb`, then the **level ladder**: 7 steps. Done steps are grey, and the new step is bigger, red and glowing.
- Three cells:
  - `Travel grant +$60` (gold; the `promo()` grant table `[0,60,450,900,850,0,3000]`, shown only when granted);
  - `Field avg {LEVELS[to].avg}` with `up from {LEVELS[from].avg}`;
  - `Matches · best of {legs}`.
- The move-up rule line from the level (`need` points, your best 6 nights).
- Red `SEE WHAT'S ON / Club nights start this week`. It keeps today's `seenSet` + `render` behaviour.
- Demotion / "Back on tour" variants keep the same layout. The tag is grey `NEW SEASON` / `BACK ON TOUR`, and the copy is from `promo()`.

## 2 Money match offer (new screen before `moneyMatch()`)
- Full-bleed `assets/rb/backroom.jpg` and a close button. Gold tag `MONEY MATCH · BACK ROOM`.
- Gold Bebas `$30` + `TO THE WINNER` (`MM_PAY[tier]`).
- The you v opponent card: heads, name, average. The opponent average is shown as "about", because `moneyMatch()` rolls it from `TIERS[tier].avg`, -4 to +2.
- **What winning and losing do:**
  - `Win +$30 · bank goes to ${bank+purse}`;
  - `Lose $0 · no entry fee · bank stays ${bank}`.
  - These match the code: there's no stake, and the purse is paid only on a win.
- Line: `Best of 3 legs. No points, no promotion: just the cash.`
- Red `PLAY MONEY MATCH / Free to play · $30 to the winner` (calls `moneyMatch()`), ghost `NOT TONIGHT`.

## 3 Money match in play (`S.money` / `S_money`)
- The approved TV score bug, with a money identity:
  - The top strip reads `MONEY MATCH · BACK ROOM` / `{venue} · first to 2 legs`, with a gold `$30` chip and a gold underline.
  - A gold `$30 TO THE WINNER` tab sits on the bug.
  - The bug label reads `MONEY MATCH · LEG n` (replacing "Pub league").
- Nothing else on the match screen changes.

## 4 Trans-Tasman Championship poster (Circuit, level 4)
- Full-bleed `assets/cards/art/transtasman.webp`, close button, gold `ONCE A YEAR · BRISBANE`.
- `TRANS-TASMAN / CHAMPIONSHIP` (second line red). Selling line: `REACH THE SEMIS. GO TO THE PALACE.`, with the second sentence in gold.
- Cells: `Winner $11,200` (gold) · `Semi-final PALACE · your place there` · `Format 16 · KO · best of 7`.
- A cost row: `Entry $150 + travel $700` · `Field avg 83 · knockout from round one` → `$850`.
- Red `BOOK IT · $850 / Leaves ${bank−cost} in the tour budget`. When you can't afford it, use today's disabled `Need $850 · You have $X`.

## 5 Q-School poster (Circuit, when waiting for Q-School)
- Full-bleed `assets/cards/art/rd_qschool.webp`, tag `WEEK 52 · IN {n} WEEKS`, `Q-SCHOOL / ONE TOUR CARD.`
- Line: `Optional. Reach the semi-finals and you're on the Pro Tour from a UK base.`
- Cells: `Semi-final TOUR CARD · Pro Tour, UK` · `Played at YOUR LEVEL` · `Cost $3,700 with travel`.
- Saving row: `You have ${bank} in the tour budget` → `${cost−bank} to go`, with a gold progress bar.
- Disabled `OPENS IN WEEK 52`, then the red `BACK TO THE DPNZ TOUR / Q-School place kept · keep earning` (today's action).

## 6 Exhibition invite (`TC_API.poster(ex, L)`)
- `exh_poster.webp` art, gold `JUST ANNOUNCED · EXHIBITION NIGHT`.
- Name `L.name` (Bebas 30), then **the nickname as the hero** (`L.nick`, gold Bebas 76), then `L.avg` big + `his average · {L.blurb}`.
- Cells: `Best of 3 legs` · `{ex.tries} tries in {ex.weeksLeft} weeks` · `Beat him FOIL CARD · {card}`.
- `No entry fee, no points. A night you tell people about.`
- Red `ACCEPT INVITE / Played at your local`, ghost `NOT TONIGHT`.
- **Don't use the legend card art (`assets/cards/art/{id}.webp`) as the hero.** It's a photoreal likeness of a real player. When Director's face kit lands (item 12), a Vinyl legend figure can stand in front of the board.

## 7 Dart compare (Shop → Darts → a dart), with `TOPS_KIT_NEUTRAL` on
- Back + `COMPARE · SIDE BY SIDE` / dart short name. A lock pill `Level n` shows when it's locked.
- **Yours v This** renders (`ds_{id}.jpg`) at the same scale, one above the other, with a 10 px tick scale.
- LOOKS ONLY note: `Same accuracy. Same release window. Your levels decide your darts; this only changes how you look on the oche.`
- Spec table (Yours | This): Maker, Weight (from the name), Barrel/material and Grip (from `s`), Price. Differences show in gold.
- **States:**
  - Buyable: red `BUY & EQUIP · $120 / Leaves $92 in the bank`.
  - Locked: a level progress strip, then disabled `UNLOCKS AT LEVEL 18 / Then $150 · you have $212`.
  - Can't afford: disabled `NEED $150 / You have $X`.
  - Owned: `EQUIP` (or hidden when it's already equipped).
- No stat bars anywhere under S4.

## Rules
- No change to data or rules. The money match offer is a new step in front of `moneyMatch()`.
- Behind `?s4=1`. Tested at 360 and 390.
