# Hub redesign (Circuit, Money, Shop, Locker, Practice, top bar): Engine handoff

Experience, S4, 29 Nov. Hayden on the Circuit screen in town slice 1:

> "This screen looks too old now and needs a redesign."

**What this is.** The whole hub family is redrawn in the Season 4 system, the same one as the match screen's TV score bug.

**What is unchanged:**
- the data;
- the rules;
- the tap targets' meaning.

**Shots:**
- `screens/before_*.png`: the live slice 1 at 390x844, captured headless with `cap.js`.
- `screens/after_*.png`, plus `after_circuit_full.png` scrolled full length.
- `*_360.png` for 360x740.
- Template: `hub_tpl.html`. Assets: venue art from `s3/assets/rb`, dart photos, and the v3 hero render from `V.heroShot`.

**Review:** ChatGPT scored the live hub 6.2, round 1 8.5, round 2 9.2, round 3 **9.4 (APPROVE)**:
- Circuit 9.4, Results 9.0, Money 9.2, Shop 9.4, Locker 9.5, Practice 9.4;
- navigation 9.4, top bar 9.2.

**Release gate (item 9, Career):**
- every barrel, shaft, flight and point is stat-neutral;
- old saves stop applying equipment bonuses;
- no performance claims are left in the compare sheets;
- the copy ships with the rule change.

## One system (shared with the match screen)
- **Ground.** `#0a0b0e` page, `#14161b` cards, hairlines `rgba(255,255,255,.08)`.
- **Type.** Bebas Neue for every title and number. Inter 600–800 for small text and uppercase kickers (letter-spacing .12–.16em).
- **Colour:**
  - **TOPS red** `#e1262d` is used for the one action per screen and the live tab only.
  - **Level accent** marks "you are here". It is white at the Pub, and the same ladder as the score bug: bronze, red, silver, red, gold.
  - **Gold** is for the Palace and the move-up prize only.
- **Number cells** are the score-bug cells: Bebas 28 number over a 9 px caps label, inside a hairline box. Entry always comes first: `$5 ENTRY · $35 WINNER · +50 POINTS`.

## Top bar and navigation
- **Top bar:** `[⌂ TOWN]` · level ring (XP progress, level number) + NAME + `PUB · WEEK 1` · coin + bank · menu.
  - The ring is player XP.
  - Career points live on the Circuit card, never in the bar.
- **Tabs move to a bottom bar.** Five icons with labels (Circuit, Money, Shop, Locker, Practice), 11 px, and a red notch on the live tab.
  - It keeps the same tab ids (`#rbTabs button[data-t]`), so tests and deep links still work.
  - Safe-area padding at the bottom.

## Circuit
1. **Career card.**
   - `YOUR CAREER · 1 OF 7`, the level name (Bebas 50), `POINTS TO CLUB 0/75` and a progress line.
   - **The ladder:** seven rising steps (heights 40→128 px; the Palace column 1.45x wide). Each step is filled with that level's `tn_t{i}` art.
     - Yours: outlined in the level accent, with a `YOU` tag and a red points fill from the bottom.
     - Locked levels keep their colour (slightly muted) and show a padlock.
     - The Palace has a gold outline, glow and cup.
     - Labels go under the steps.
   - Rule line: `Reach 75 points or win the Kauri Cup. Your best six nights count.` (`L.up` + `BEST_N`).
   - Engine extras:
     - The Q-School line (`qsLine`), the debt warning and the titles chip (`trChip`) go under the rule line, same style.
     - For the DPNZ level, the Order of Merit tab joins the segmented control.
2. **Section line:** `ON THIS WEEK · PICK ONE`, with the This week / Results segmented control.
3. **Event posters** (`poster()`):
   - Full-bleed level art, poster title (Bebas 40), one meta line (`8 players · best of 3 · field avg 54`), a **reason line** and the three cells.
   - **The recommended event** gets a white `RECOMMENDED` tag and the red `BOOK IT · $5` with `leaves $55`. It is the cheapest affordable event this week, unless a move-up event is affordable and your form beats its field average.
   - **Every other event** gets an outline `BOOK · $10`.
   - Tags: `Win it to move up` (gold) for `e.jump`, `Tour Card on the line` for `e.card`.
   - Reason lines come from data only:
     - smaller field or cheaper;
     - `Your first average comes tonight` when there's no form yet;
     - `Win it and you go straight to <next level>` for jump events.
   - The whole poster stays tappable for today's event sheet.
   - At 390x844 the first poster's Book button sits inside the first screen.
   - Can't afford: the button greys to `NEED $X · you have $Y`. The broke and rest-week flows (`brokeX` / `restX`) keep their logic and take the poster style.
4. **Best leg:** a slim row. The table is unchanged when online.
5. **Results:** a compact career header (no ladder), then the results list. Empty state: a dashed trophy shelf, `NO RESULTS YET` and `SEE THIS WEEK`.

## Money
- **Header:** `TOUR BUDGET`, then the bank in Bebas 92.
- **Trips row:** ten ticket cells, one filled per trip at this level's average cost, capped at 10. `About N trips at this level (costs vary) · Avg trip $X`.
- **Next entry line:** the recommended event and its cost.
- **Three tiles** for the money rules:
  - Pay to play: entry and travel come out when you book.
  - Win it back: prize money grows the further you go.
  - Move up: a new level pays a one-off travel grant.
- **In and out:** today's ledger rows on a dotted timeline. Empty state: `BOOK ON THE CIRCUIT`.

## Shop
- **Segmented control:** Darts / Setup & gear. Setup & gear, its parts and the assembled-dart preview are unchanged in function; restyle only.
- **Hero:** the equipped dart, full width (photo if `DART_PHOTO`, else `V.dartShot`).
  - `EQUIPPED` tag, name (Bebas 44), `brand · weight · line`.
- **Looks-only note** above the grid (priority item 9): `LOOKS ONLY · Every set throws the same. Pick the one you like the look of.`
- **All darts grid** (2 columns):
  - photo or render;
  - name;
  - `brand · weight`;
  - state: `EQUIPPED / Owned`, or `🔒 LV n` and the price.
  - Tap opens today's compare sheet.
- **Product photography:** only seven darts have photos. The rest use `V.dartShot` as today. Director: more product shots would lift this screen; ChatGPT's last open P2.

## Locker
- **Segmented control:** Loadout / Stats / Cards / Trophies.
- **Hero:** the v3 figure over `lk_plate`, as today (`lkFig`/`lkPlace`). The name is in Bebas 52 top-left, the level ring with XP to next is bottom-left, and the next unlock line sits beside it.
- **How you throw:** five bars (your skill, gold cap marker) and the number. Footer: `Your skill` (it grows with XP and practice), `Cap 40 at the Pub`.
  - Kit is stat-neutral (priority list item 9, Career). There is no kit share on the bars.
  - Both kit tiles say `looks only`.
  - Keep the point-spend `+` chips when `st.bank > 0`.
- **Kit:** two tiles (darts, shirt).

## Practice
- **Header poster:** venue art, `DRILLS`, white tag `This week your drill earns XP`.
- **Drill rows:** a drawn icon (finishing / scoring / rhythm), kicker, name (Bebas 24), one line and a play button.
  - The XP drill has a white outline and the red play button.
  - The other play buttons stay clearly available.
  - Add personal bests on the row when recorded.

## Rules
- No change to rules, prices, points, the economy or the throw.
- Copy follows Hayden's priority list item 9: kit is stat-neutral (looks only). Ship the Locker and Shop copy together with Career's car change, not before.
- Behind `?s4=1` until Hayden signs off, like the town slice.
- No clipping at 360, 390 or 430. Screens scroll inside the area between the top bar and the tab bar.
