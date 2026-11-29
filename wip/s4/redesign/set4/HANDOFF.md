# Older screens · Set 4: Setup & gear, Shafts, New look card, Season 4 welcome, Match loading (Engine handoff)

Item 8. Same Season 4 system as Sets 1–3. Setup & gear and Shafts use the hub frame from `wip/s4/hub` (top bar, bottom tabs, Shop active). Data and actions are unchanged except where item 9 (kit is looks-only) removes stat claims.

**Review (ChatGPT):** live 6.2 → round 1 8.9 → round 2 **9.3 APPROVED**.

| Screen | Score |
|---|---|
| Setup & gear | 9.3 |
| Shafts (parts list) | 9.3 |
| New look, same you | 9.3 |
| Season 4 welcome | 9.2 |
| Match loading | 9.5 |

**Files:** `screens/before_*.png` (Q&D's live captures), `screens/after_*.png` (390 and `_360`), `sheet_set4.jpg`, `tpl.html` + `frame.css` / `frame.js` (the template inlines them).

## Build order (priority)
| # | Screen | Why first |
|---|---|---|
| 1 | Setup & gear + parts lists | Item 9: removes stat bars and sway claims. Ship with Career's kit-neutral change |
| 2 | Match loading | Before every match |
| 3 | Season 4 welcome | Once, at S4 launch (item 15) |
| 4 | New look card | Once, at S4 launch |

## Setup & gear (Shop > Setup & gear)
- **Remove the stat bars** (Scoring / Finishing / Control / Rhythm / Composure). Kit is stat-neutral (item 9).
- **Hero:** your current dart render, `YOUR SETUP` kicker, the dart name (`CLUB BRASS`) in Bebas.
- **LOOKS ONLY note:** `Flights, shafts, points and gear change how your darts look, never how they throw.`
- **Part tiles:** Flights / Shafts / Points / Gear, each with the equipped item underneath (Gear shows `n new`). The selected tile has a white inset outline.
- **Options list for the selected part:** name, source line (`Set colours`, `Level 3 unlock`), and one pill: `EQUIPPED` (white), `NEW` (white), `OWNED` (grey) or `LV n` (grey, locked). Use **Equipped** everywhere, never "Using".

## Shafts (and the same pattern for Flights / Points)
- Back button + `SETUP · SHAFTS / SHAFTS`.
- **Preview = the whole assembled dart** (point, barrel, shaft, flight) with the **previewed shaft fitted and tinted `#9fd3ff`**, plus a bracket under it showing its length. Caption: `PREVIEW · WINMAU PRISM · LONG 48 MM`.
- **LOOKS ONLY note:** `Every shaft throws the same. Pick the length and finish you like.`
- **Rows:** name, `length · mm · material` only. **Delete every sway/forgiveness claim** ("Less sway", "Sway −4%", "Forgiving release"). Right side: `EQUIPPED` / `OWNED` pill or the price as plain text.
- **Tap a row = preview it** (row gets `#1c2330` fill and a 3px `#9fd3ff` left bar; preview updates). No per-row buy buttons.
- **One action:** red `BUY & EQUIP · $50` with `Leaves $10 in the bank` under it. For an owned part it reads `EQUIP`; for the equipped one the button is hidden.

## New look card (`010` new-look card)
- Full-bleed pub art (`pubwalk`) with the player's own v3 model large.
- `SEASON 4` red tag, `YOU` kicker, `NEW LOOK. / SAME YOU.` (second line red).
- Copy: `We've rebuilt every player and opponent: new faces, new hair, more personality. Your career, cards and stats haven't changed.`
- Red `LET'S GO`, ghost `TWEAK MY LOOK` (opens the creator Look tab).

## Season 4 welcome (`002` season welcome)
- Full-bleed Palace walkway art; the art leads.
- `SEASON 4` tag, `A NEW SEASON. / A NEW CAREER.`
- **Three short lines** with small Bebas badges: `1` Everyone starts again at the pub. · `7` Career levels, from the pub to the Palace. · `★` Your Seasons 1 to 3 records stay on the board.
- Red `START YOUR CAREER` / `Season 4 · The Kauri Arms`.

## Match loading
- **Background follows the venue level**: pub matches use the pub interior; Palace art only for Palace events. (Use the event's venue art.)
- Logo top; you vs opponent with real head crops in 120px rings; name in Bebas, `Avg · venue` under it; red `VS`.
- `NEXT UP · <event> · <round>` (gold), format in Bebas (`BEST OF 3 LEGS`).
- **Stakes cells:** `PRIZE $35 to the winner` · `POINTS +50 to the winner` · `ENTRY $5 already paid` (entry greyed). Hide cells that don't apply (practice, friendlies).
- Progress bar (red) with `Getting the players ready` and the %.
- No tips, no invented stats.

## Rules
- No change to data, rules or flows, except item 9: kit is looks only, so stat bars and performance claims go.
- Behind `?s4=1`.
- Tested at 360 and 390.
