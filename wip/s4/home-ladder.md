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

Each upgrade is a ladder. Every step needs a home tier and costs money.

| Upgrade | Steps (price, home needed) |
|---|---|
| Dartboard set-up | Board on the door → bristle board and throw line ($40, flat) → LED ring and surround ($400, villa) → pro set-up: raised oche, LED ring, scorer screen ($3,000, lifestyle) → stage replica ($25,000, beach) |
| Lighting | Bare bulb → downlights ($150, villa) → bar lighting ($1,500, bungalow) → stage rig ($12,000, beach) |
| Trophy display | Shelf, holds 3 → cabinet, holds 8 ($200, flat) → lit glass cabinet, holds 20 ($2,000, bungalow) → trophy wall, holds 50 ($15,000, beach) → trophy hall, holds all (comes with the mansion) |
| TV | Old telly → flat screen ($300, villa) → big screen with the darts channel ($2,500, bungalow) → cinema room ($30,000, mansion) |
| Car in the drive | Push bike → old ute ($500, flat) → tidy ute with a canopy ($4,000, bungalow) → lifted 4x4 ($20,000, lifestyle) → supercar ($150,000, mansion) |

The trophy display is the one upgrade with a link to the career. It sets how many of your real trophies stand on show; the rest go "in storage". It reads the trophy shelf, never the other way round.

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

## Not yet / open

- No selling and no rent: homes only go up.
- The mates sync needs a decision on which existing cloud row carries the card.
