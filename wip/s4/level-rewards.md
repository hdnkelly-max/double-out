# Level rewards (Career, 30 Nov)

Hayden, via the Producer at 19:42: "Level up animation and what you get with that level should be more exciting and more dopamine".

Experience rebuilds the animation; Career owns what each level gives.

- **Data:** `tc/levelrewards.js` (TOPS_LVREW, behind ?s4=1)
- **Working bees:** `tc/home.js`
- **The career3.js hook:** `wip/s4/levelrewards-career3.patch`. Hayden pushes it, since career3.js is protected.
- **Test:** `tests/s4-levelrewards.js` PASS

## ChatGPT debate ("Debate Level Rewards Track")

My draft scored **8.1, revise**; it projected **9.1** for its counterproposal.

| Its point | What I did |
|---|---|
| Players learn a fixed cycle by level 15 ("by level 40 another flight colour is socks for Christmas"). Keep the cycle but vary what's in it. | Taken: the flight level is now a choice of 3 colours you don't own, and every 4th card-pick level is a Lucky pick (2 picks). |
| Scale prestige, not cash. | Taken: level-only cosmetics at 20, 40, 60, 80, 90 and 100, never sold. Milestone cash stays at the normal bonus. |
| Working bees: a done-up house strands them, and a cap of 3 rewards hoarding. | Taken: cash one in for the bonus at any time. |
| Checks: multi-level jumps grant every reward once; level 100 stops; full collections don't dead-end. | Taken: `gainLevels` grants each level once and stops at 100. A full flight drop pays the cash bonus. |
| Every 4th card pick guarantees a higher rarity. | **Not yet.** Rarity is rolled by the server's drop table, so a guarantee is a live database write and waits for Hayden's OK. Until then it's 2 picks. |

## The track

Every level gives a stat point, as today, **plus one visible reward**. The type follows a 5-level cycle, so the player always knows what kind of reward is next but not exactly what. The next good thing is never more than 2 levels away.

| Level | Reward |
|---|---|
| 5k+1 | **Payday:** this career level's cash bonus (career3.js's own amounts, unchanged: $10 Pub, $25 Club, $60 Opens, $200 DPNZ, $500 Trans-Tasman, $1,500 Tour, $4,000 Palace). |
| 5k+2 | **Card pick:** one pick of three cards, through the game's own pack screen (`TC_API.award`, kind `level`). Every 4th card-pick level (17, 37, 57, 77, 97) is a **Lucky pick** of 2. |
| 5k+3 | **Flight drop:** pick 1 of 3 flight colours you don't own (career3.js's rotation). If you own all three, you get the cash bonus instead. |
| 5k+4 | **Working bee:** your mates do one quick repair on the house, free. It only covers jobs at or under the stage's quick-win cap, so the big jobs stay a money sink. You hold up to 3, and can cash one in for the bonus any time. |
| 5k+5 | **Milestone:** a shirt colour (career3.js's rotation), 2 card picks and the cash bonus. |

**Milestone extras:**

| Levels | Extra |
|---|---|
| every 10 | a title (career3.js's own) |
| 25 / 50 / 75 / 100 | a level-only celebration: a gold confetti burst on a win; fireworks over the oche; your name in lights; and at 100 a legend walk-on with smoke, spotlights and the crowd on its feet |
| 20 / 40 / 60 / 80 / 90 / 100 | a prestige cosmetic, never sold: a signature shirt, signature dart design, premium walk-on track, champion outfit, signature victory animation, and at 100 a gold name trim for good |

**Working bee caps** (each stage has 3 or more jobs at or under its cap):

| Stage | Cap |
|---|---|
| Shack | $25 |
| Flat | $100 |
| Villa | $210 |
| Bungalow | $900 |
| Lifestyle | $1,500 |
| Beach | $2,500 |
| Mansion | $4,000 |

**Teaser:** every level-up shows the next level and the next milestone, for example "Next level: Card pick · Level 10: Title: The Fill-in + Purple haze shirt + 2 card picks + $25 bonus".

**Money:** cash comes on 2 levels in 5 (40 in 100). Today's track pays it on 47 in 100, at the same amounts. The sim compares the two below.

## Levels 1–30 (at Club level)

| Level | Reward | Teaser shown on this level-up |
|---|---|---|
| 1 | $25 bonus | Next level: Card pick · Level 5: Racing green shirt + 2 card picks + $25 bonus |
| 2 | Card pick | Next level: Flight drop: pick 1 of 3 · Level 5: Racing green shirt + 2 card picks + $25 bonus |
| 3 | Flight drop: pick 1 of 3 (Blackout / Chalk / Hot pink) | Next level: Working bee: a quick repair on the house · Level 5: Racing green shirt + 2 card picks + $25 bonus |
| 4 | Working bee: a quick repair on the house | Next level: Racing green shirt + 2 card picks + $25 bonus |
| 5 **milestone** | Racing green shirt + 2 card picks + $25 bonus | Next level: $25 bonus · Level 10: Title: The Fill-in + Purple haze shirt + 2 card picks + $25 bonus |
| 6 | $25 bonus | Next level: Card pick · Level 10: Title: The Fill-in + Purple haze shirt + 2 card picks + $25 bonus |
| 7 | Card pick | Next level: Flight drop: pick 1 of 3 · Level 10: Title: The Fill-in + Purple haze shirt + 2 card picks + $25 bonus |
| 8 | Flight drop: pick 1 of 3 (Chalk / Hot pink / Teal) | Next level: Working bee: a quick repair on the house · Level 10: Title: The Fill-in + Purple haze shirt + 2 card picks + $25 bonus |
| 9 | Working bee: a quick repair on the house | Next level: Title: The Fill-in + Purple haze shirt + 2 card picks + $25 bonus |
| 10 **milestone** | Title: The Fill-in + Purple haze shirt + 2 card picks + $25 bonus | Next level: $25 bonus · Level 15: Old gold shirt + 2 card picks + $25 bonus |
| 11 | $25 bonus | Next level: Card pick · Level 15: Old gold shirt + 2 card picks + $25 bonus |
| 12 | Card pick | Next level: Flight drop: pick 1 of 3 · Level 15: Old gold shirt + 2 card picks + $25 bonus |
| 13 | Flight drop: pick 1 of 3 (Teal / Silver / Gold leaf) | Next level: Working bee: a quick repair on the house · Level 15: Old gold shirt + 2 card picks + $25 bonus |
| 14 | Working bee: a quick repair on the house | Next level: Old gold shirt + 2 card picks + $25 bonus |
| 15 **milestone** | Old gold shirt + 2 card picks + $25 bonus | Next level: $25 bonus · Level 20: Title: Pub Hero + Signature shirt + Slate shirt + 2 card picks + $25 bonus |
| 16 | $25 bonus | Next level: Lucky pick: 2 card picks · Level 20: Title: Pub Hero + Signature shirt + Slate shirt + 2 card picks + $25 bonus |
| 17 | Lucky pick: 2 card picks | Next level: Flight drop: pick 1 of 3 · Level 20: Title: Pub Hero + Signature shirt + Slate shirt + 2 card picks + $25 bonus |
| 18 | Flight drop: pick 1 of 3 (Gold leaf / Claret / Royal) | Next level: Working bee: a quick repair on the house · Level 20: Title: Pub Hero + Signature shirt + Slate shirt + 2 card picks + $25 bonus |
| 19 | Working bee: a quick repair on the house | Next level: Title: Pub Hero + Signature shirt + Slate shirt + 2 card picks + $25 bonus |
| 20 **milestone** | Title: Pub Hero + Signature shirt + Slate shirt + 2 card picks + $25 bonus | Next level: $25 bonus · Level 25: Ocean shirt + 2 card picks + $25 bonus + Gold confetti burst on a win |
| 21 | $25 bonus | Next level: Card pick · Level 25: Ocean shirt + 2 card picks + $25 bonus + Gold confetti burst on a win |
| 22 | Card pick | Next level: Flight drop: pick 1 of 3 · Level 25: Ocean shirt + 2 card picks + $25 bonus + Gold confetti burst on a win |
| 23 | Flight drop: pick 1 of 3 (Claret / Royal / Lime) | Next level: Working bee: a quick repair on the house · Level 25: Ocean shirt + 2 card picks + $25 bonus + Gold confetti burst on a win |
| 24 | Working bee: a quick repair on the house | Next level: Ocean shirt + 2 card picks + $25 bonus + Gold confetti burst on a win |
| 25 **milestone** | Ocean shirt + 2 card picks + $25 bonus + Gold confetti burst on a win | Next level: $25 bonus · Level 30: Title: Club Hustler + Oxblood shirt + 2 card picks + $25 bonus |
| 26 | $25 bonus | Next level: Card pick · Level 30: Title: Club Hustler + Oxblood shirt + 2 card picks + $25 bonus |
| 27 | Card pick | Next level: Flight drop: pick 1 of 3 · Level 30: Title: Club Hustler + Oxblood shirt + 2 card picks + $25 bonus |
| 28 | Flight drop: pick 1 of 3 (Lime / Grape / Signal) | Next level: Working bee: a quick repair on the house · Level 30: Title: Club Hustler + Oxblood shirt + 2 card picks + $25 bonus |
| 29 | Working bee: a quick repair on the house | Next level: Title: Club Hustler + Oxblood shirt + 2 card picks + $25 bonus |
| 30 **milestone** | Title: Club Hustler + Oxblood shirt + 2 card picks + $25 bonus | Next level: $25 bonus · Level 35: Bone shirt + 2 card picks + $25 bonus |

## API (TOPS_HOME and TOPS_LVREW)

**TOPS_LVREW**

| Call | Returns or does |
|---|---|
| `at(L, tier)` | `{lv, k, n, v, parts: [{k, n, v, options?, lucky?, prestige?}], milestone, big}`, where `big` is 0 normal, 1 milestone, 2 title, 3 celebration or prestige. Experience scales the animation by `big`. |
| `teaser(L, tier)` | `{next, milestone, inLevels, line}` |
| `apply(r, {noCash, owns})` | The page: card picks through `TC_API.award('lvl:<L>:<i>', 'level', …)`, the working bee, celebrations and prestige cosmetics into `TC.st().unl`, the milestone's extra cash, and the flight drop skipping owned colours |
| `choose(r, hex, v3)` | The level-up card's flight pick |
| `cashVoucher(c)` | Cash in a working bee |

**TOPS_HOME**
- `grantVoucher(c)`
- `useVoucher(c, jobId)`: free; quick jobs only.
- `cashVoucher(c, amount)`
- `vouchers(c)` → `{held, cap}`
- Each job in `repairs(c)` carries `voucher: true` when a working bee can do it.

## The career3.js hook (Hayden pushes: `wip/s4/levelrewards-career3.patch`, 2 lines)

- **Reward lookup:** `gainLevels` asks `TOPS_LVREW.at(lv, tier)` when the module is there. Otherwise it uses the old `rewardAt`, so the game with the flag off is unchanged.
- **Unlocks:** each extra shirt, flight or title part goes into `v.unl` and `v.title`, then `TOPS_LVREW.apply(r, {noCash, owns: FLIGHTS.includes})` runs.
- **Cash:** career3.js's own cash and title handling is unchanged.

## Experience (the animation)

- One card per level, scaled by `r.big`.
- Show `r.parts` as chips.
- For a flight drop, show 3 flights to tap (`TOPS_LVREW.choose`).
- For a card pick, a "Open now / Later" button, using the existing pack screen.
- For a working bee, "Use it now" opens the Repairs tab with the eligible jobs lit; "Cash it in" calls `cashVoucher`.
- Teaser line at the foot: `teaser(L).line`.
- Multi-level jumps: one card per level, quick-fire, with the biggest last.

## Director / Experience: new cosmetics (owned when earned, shown when drawn)

- **Celebrations:** `cel_lv25`, `cel_lv50`, `cel_lv75`, `cel_lv100`.
- **Prestige cosmetics:** `shirt_sig`, `flight_sig`, `walk_prem`, `wear_champ`, `cel_sigwin`, `trim_gold`.

## Pacing sim (`LVTRACK=new|old tools/pacesim-homeitems.js --careers 120 --modes bal,fix`)

The sim now models player XP (career3.js `lvNeed` and `XPMUL`) and each level's rewards.

| Measure | New track | Today's track |
|---|---|---|
| Level-up cash over 4 years (average player) | $122k | $119k |
| Working bees used | 5–9 | none |

**Arrival weeks, average balanced player:**

| Track | Villa | Bungalow | Lifestyle |
|---|---|---|---|
| New | 31 | 42 | 111 |
| Today's | 30 | 43 | 112 |

- **0 dead ends** in every cell; career level unchanged.
- **Player level** at weeks 52/104/200 (average): 39/63/91. A strong player reaches level 100 by about week 150.
