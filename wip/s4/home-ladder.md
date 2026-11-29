# S4 · THE HOME LADDER: spec (Career, 29 Nov)

Hayden: *"Your house should now become something you can upgrade with your money, from a run down shack to a mansion in the end."*

It's the money sink the economy needs. Money buys prestige and looks, never stats.

- **Branch:** `car-s4-home`.
- **Engine:** `tc/home.js`, pure functions over `career().home`.
- **Flag:** behind `?s4=1`. The page has `window.TOPS_HOME` only with the flag.

## Rules

1. **Zero effect on play.** Nothing the throw, the timing window, the opponents or any win chance reads ever looks at the home. `tests/s4-home.js` buys the whole ladder on the page and checks that these are byte-identical before and after:
   - effective levels;
   - kit points;
   - the opponent band;
   - the window scales.
2. **One step at a time.** You buy the next home only, from the tour budget.
3. **The tour reserve.** A purchase never takes the budget below two of the cheapest trips at your level, so a house can't strand a career. In Q&D's harness, a player who buys everything as soon as they can has 0 dead ends in 1,500 careers.
4. **The mansion needs a Worlds title**, whatever the bank holds. It's Champion's Year's reward, never before.
5. **Saved** in `career().home`: `{ tier, items, log }`. It survives a reload.

## The ladder

| # | Home | Price | What it is | Lands (harness median week; average / good / David-level players) |
|---|---|---|---|---|
| 0 | Run-down shack | start | A sleepout with a leaking roof, a board nailed to the door | week 1 |
| 1 | Rented flat | $60 | Two rooms above the dairy, your own board | 4 / 2 / 2 (casual 8): the first weeks at the Pub |
| 2 | Do-up villa | $700 | Peeling paint, a deck, room for a proper oche | 34 / 13 / 8: Club to Opens |
| 3 | Renovated bungalow | $2,500 | New kitchen, games room, garage | 46 / 23 / 13: DPNZ Tour to Trans-Tasman (DPNZ arrival 20 / 11 / 8, TT 27 / 17 / 12) |
| 4 | Lifestyle block | $20,000 | Five acres, a barn turned practice room | 74 / 63 / 20: the Palace season |
| 5 | Beach house | $100,000 | On the sand, deck over the water, trophy wall | 177 / 112 / 53: the late career |
| 6 | The mansion | $250,000 + a Worlds title | Gates, a practice room with a stage oche, the trophy hall | Champions only: 36 of 37 David-level champions within Champion's Year (median 2 weeks after the title) |

## Upgrades inside (optional, cosmetic)

Each step uses one of Director's props (dir-s4-art, `s4/home/home_art.json`). Each step needs a home tier and costs money. Upgrades are yours and move house with you.

| Upgrade | Steps (price, home needed) |
|---|---|
| Dartboard | Board nailed to the door → board in a cabinet, proper throw line ($40, flat) → LED ring and surround ($400, villa) → stage oche ($25,000, beach) |
| Lighting | Bare bulb → clamp lamp ($150, flat) → arm lights ($1,500, bungalow) → stage lighting truss ($12,000, beach) |
| Trophy display | Plank shelf, holds 3 → trophy shelf, holds 8 ($200, flat) → lit glass cabinet, holds 20 ($2,000, bungalow) → trophy wall, holds 50 ($15,000, beach) → trophy hall, holds all (comes with the mansion) |
| Car in the drive | Old ute → station wagon ($1,500, flat) → double-cab ute ($6,000, bungalow) → lifted 4x4 ($20,000, lifestyle) → electric SUV ($60,000, beach) → sports car ($150,000, mansion) |

There's no TV ladder: Director drew no TV props, so it waits on art.

Each home in the art has a default prop set. That set is the preview of a home you don't own yet; it never gives you a free step.

## Pricing evidence

Q&D's `tools/pacesim.js` was run with S4 on and the game's opponent band: 300 careers x 208 weeks per profile. In the test, a player buys the next home or upgrade whenever they can. The table above is that run. It's the real earnings curve: prize money minus entries and travel, with the tour reserve kept.

For a David-level player, the money arrives so fast that the title gate, not the price, holds the mansion back. The beach house is his pre-title goal (about week 53). For an average player, the beach house is the late-career goal, and the mansion only comes with a title.

## Data for the other screens

| Function | Use |
|---|---|
| `TOPS_HOME.view(career())` | The Home screen. `home`; `homes[]` with `state` ('owned', 'home', 'next', 'locked'), `price`, `canBuy`, `why`; `items[]` with `now`, `next {n, price, needsHome, canBuy}` and `holds`; `spendable`, `reserve`, `bank`, `value`, `log`. |
| `TOPS_HOME.buyHome(career(), id)` / `buyItem(career(), cat)` | Actions. Each returns `{ ok, why }`; call `persist()` after. |
| `TOPS_HOME.card(career())` | The short public card: `{ tier, id, n, street, car, display }`. No prices. Used for the town, the career card and mates. |

## For Director (art)

7 homes, each in two views:
1. **The town street plot.** The street key is the `street` field: shack, flat, villa, bungalow, lifestyle, beach, mansion. In the Tūī Downs town, your plot shows your current home. The lifestyle block and the beach house are off the main street, so the plot shows a "Moved out: lifestyle block / beach house" sign and the road opens.
2. **A card thumbnail** for the career card and mates.

Plus the car in the drive (5) and an interior strip for the Home screen (board, lighting, display, TV). Vinyl style through ChatGPT, as for all new art.

## For Experience (screens)

- **Home screen.** The current home hero art. The next home as the one red button, with its price, or the locked reason. Upgrades as 5 short ladders. The "tour money stays $X" line.
- **Career card.** A "Lives in: Beach house" line with the thumbnail.
- **Mates list.** The same line. Sending the card to the cloud is not built yet: it's one field on the existing profile or best-leg row, Q&D's call.
- **Town.** Your plot shows `card().street`.

## Wired to Experience's town and Director's art

- **Town.** `wip/s4/town-experience/patch_home.py` runs after Experience's `patch_town.py`. It swaps the placeholder `HOME` (4 homes, $250 / $1,500 / $20,000) and `UPG` (board, cabinet, kit wall) for Career's tables, generated from tc/home.js and tc/circuit.js. It also applies the rules:
  - the next home only;
  - the tour reserve per level (Pub $10);
  - the mansion only for a World Champion (`ST.champion`);
  - "Needs the <home>" on upgrade steps.

  Every anchor must match once, or the script stops. Tested in `tests/s4-home-town.js`.
- **Art.** Exteriors and interiors are `home_ext_<id>.webp` and `home_int_<id>.webp` (`TOPS_HOME.art(id)`, `card().art`). Props per step are `TOPS_HOME.props(career())`, and a home's preview is `TOPS_HOME.preview(id)`. A test checks these against `home_art.json`: every step's prop is in the atlas, every home has its files, and the previews match the art defaults.
- **Experience's side:**
  - The ladder row now has 7 rungs, so check it at 360 px.
  - The town's upgrade images still use the prototype's `upg_*` pictures until the props atlas is in `town_assets.json`.

## Not yet / open

- No selling and no rent: homes only go up.
- The mates sync needs a decision on which existing cloud row carries the card.

## ChatGPT: 8.5/10, approved for the test flag

**P1s, now tested** (`tests/s4-home.js` case 1b and page case 4):
- **Transactions.** A double tap buys once and charges once. Exactly at the reserve, the purchase is allowed; one dollar under, it's refused. You can't skip a tier, and items need their home. The mansion without a title charges nothing. A broken save reads as the shack, never a free mansion.
- **Flag and save.** The test buys on S4, plays a Circuit result with S4 off, then turns S4 back on. The home, its items and the bank arithmetic are intact.
- **Not covered:** purchases on two devices at once. That depends on the save-merge work in CAR-TABS, which is parked.

**P2s, open:**
1. **The mansion arrives about 2 weeks after a David-level title.** ChatGPT says it should be a Champion's Year ambition instead. Options: a higher price, or Champion's Year goals inside it (the cinema room and supercar are mansion-only).
2. **Mates cloud sync** isn't built yet.
3. **The average player waits about 30 weeks between the flat and the villa.** Interior upgrades fill that gap, and the Home screen should point at them.
4. **The Home screen** should say purchases are permanent.
5. **The trophy display** should put major titles first.
6. **More buying policies** to test in the harness: home first, upgrades first, a saver.
