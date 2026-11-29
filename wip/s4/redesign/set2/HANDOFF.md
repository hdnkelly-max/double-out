# Older screens · Set 2: Creator, Level-up reward, Match result, Achievement tiers (Engine handoff)

Item 8. Same Season 4 system as Set 1, the hub and the match screen. The data and actions are unchanged.

**Review (ChatGPT):** live 6.1 → round 1 8.8 → round 2 **9.2 APPROVE**.

| Screen | Score |
|---|---|
| Creator: Look | 9.3 |
| Creator: Game | 9.2 |
| Level-up | 9.2 |
| Result | 9.4 |
| Tiers | 9.0 |

**Files:** `screens/before_*.png`, `screens/after_*.png` (390 and `_360`), `sheet_set2.jpg`, `tpl.html`.

## Build order (priority)
| # | Screen | Why first |
|---|---|---|
| 1 | Match result (`TOPS_RB.showResult`) | After every match |
| 2 | Creator (`showCreator`) | Fixes the live cropped-head preview bug (item 1) |
| 3 | Level-up reward (`C3.showReward`) | Every level-up |
| 4 | Achievement tiers (`TC_API.tiersView`) | Opened from Locker |

## Creator (`#creator`, `showCreator`)
**Fixes the live bug:** the preview crops the player's head.

### The stage
- 330 px tall, on the `pub_walk` art.
- The figure is framed **whole with headroom**: top of hair at about 56 px. Use the same headroom-by-measured-top method as the Locker (`lkMeasure`). There's a floor shadow under the feet.
- Header: `CREATE YOUR PLAYER / THE KAURI ARMS` and a close button.
- Bottom-left: the chosen base (`Dazza · the Showman`) and the name with a pencil. Tapping the name focuses the existing name field (`#cName`).
- A `SPIN` chip rotates the preview, using the existing drag-to-rotate.

### Tabs
Look / Darts / Game in one segmented control. It sticks under the stage.

### Look tab
- `START FROM`: five base cards with portrait, name and role. Use `TOPS_S3_BASES` heads.
- Skin swatches.
- Build chips.
- Hair, facial hair and extras as chip rows, with a `More ›` that opens the full set.
- Selection is white. Red is for the main button only.

### Game tab
- Starter darts card, marked `looks only` (item 9).
- `YOUR DOUBLE`: 4x2 big targets, the selected one white.
- Rule line: routes can be picked "from the scoreboard during a match" (matches the new scoreboard).

### Main button
A sticky red `THAT'S ME` with a summary line, for example `Hayden · Dazza look · Big build`.

## Level-up reward (`#c3rw`, `C3.showReward`)
- **Background:** full screen, on the trophy-at-the-bar art (`w_win_t{level}`), darkened, with warm light and rays behind the ring.
- **Header:** kicker with the event and result, a level ring with the new level number, then `LEVEL UP`. When there's no level change, show `NICE WIN` / `UNLUCKY` and the same layout.
- **Gains:** two cells, prize and bonuses (green when positive) and career XP. Then the XP bar and `N XP to level n+1`.
- **One line per figure.** Don't show the breakdown (`Win +120`) next to a different total. The breakdown goes under Match details.
- **Unlock card:** the real unlock render (flight, shirt or darts from the Shop renderers), its name, and `Fit them in Shop · Setup & gear`.
- **Actions:** red `CONTINUE`, and `MATCH DETAILS` as a text link.

## Match result (`TOPS_RB.showResult`)
- **Top:** the venue win or loss art (`w_win_t*` / `result_loss`), the kicker `<event> · <round>`, and a giant `WON` / `LOST`.
- **Legs table:** two rows in the score-bug style used on the match screen: thrower arrow, name, `Avg · 180s`, and legs. The winner's legs cell is filled white.
- **Stats cells:** Average (`BEST` tag on a personal best), Checkout and Best visit. When there's no data, show `NONE`.
- **Rewards:** prize (`paid at the end` when it's a mid-event round) and career XP with level.
- **Unlock card:** same as the level-up screen.
- **Button:** red `CONTINUE`, with what's next (`Semi-final next · Kauri Arms`, `Back to the Circuit`).
- **Lost matches:** same quality and layout. Use `LOST` in grey-white with the loss art. Don't use red as a fill.

## Achievement tiers (`TC_API.tiersView`)
- **Header:** title `TIERS`, a close button, then bronze, silver and gold totals as medal chips. The line `Every tier earns a card pick` stays.
- **Grid:** two columns of cards. Each card has:
  - the Vinyl medal art (`assets/ui/bd_*.webp`; mapping in `tpl.html`): grey before any progress, colour once in progress or earned;
  - the name, in Bebas;
  - the next requirement;
  - three B/S/G pips (the current tier filling);
  - progress `n / target`.
- Earned tiers light their pip in its metal colour.

## Rules
- No change to data, rules or flows.
- Behind `?s4=1`.
- Tested at 360 and 390.
