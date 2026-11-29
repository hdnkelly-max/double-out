# S4: the top level becomes a season, Q-School mid-year, no dead ends (behind ?s4=1)

Career, 29 Nov, branch `car-s4-top`. It's built on `car-s4-kit` (Slice 2) and src 4.35, and it carries Q&D's `tools/pacesim.js`. It answers the Producer's 15:25 brief, which came out of Q&D's pacing harness. Everything sits behind `?s4=1`. The page sets `window.TOPS_S4FLAG`, node uses `TOPS_S4=1`, and the engine has `setS4()`. With it off, Season 3 plays exactly as now. The one exception is fix 4, which is safe for everyone.

## What changes

1. **The Palace becomes a season.** These events sit between Worlds. The weeks are weeks of the year, and every one of them has something on.

   | Event | Weeks | Format | Field |
   |---|---|---|---|
   | Premier League nights | Every 2 weeks, weeks 6-21 | 8-player knockout | +1 |
   | World Cup of Darts, NZ pairs | Week 23 | 32 teams, pairs format | -6 |
   | Pro Tour floor event | Every 2 weeks | 128-player knockout | -8, played in the Tour Card (tier 5) band |
   | European Tour | Every 4 weeks | 48-player knockout | -5, played in the tier 5 band |
   | Grand Slam | Week 45 | Groups of 4, then a knockout | 0 |
   | World Championship | Week 52 (the finale) | Format field: sets | Unchanged |

   Only the Worlds moves you: losing it still sends you back to the DPNZ Tour. Every other Palace event pays prize money and gives you matches, nothing more.

   The Pro Tour and European Tour events play in the Tour Card band. That makes them the bridge into the Palace season. A player who just arrived isn't thrown straight into a 100-average field every week, and the Worlds stays at 100.
2. **Q-School moves to week 26 (78, 130 ...)** at the DPNZ Tour and the Trans-Tasman.
   - **Paid place:** a Trans-Tasman quarter-final now earns it, as well as the semi-final.
   - **Card rule:** reaching the last 16 of 128 wins a card (12.5%; the real Q-School is about 8-10%). Before, you had to reach the semi-final.
3. **Opponents stay fixed by level, event and round.** Nothing reads the player. Difficulty stays with the timing window per level (Slice 2).
4. **Dead end (fixed for everyone, not only S4).** Q&D's 1 in 300 "broke at DPNZ" happened like this:
   - an earned, free Q-School place made `broke()` false;
   - so no recovery entry was offered;
   - Play never books Q-School, and the advance was already used.

   The fix: `broke()` and the recovery offer now look at the level's own events only. With S4 off, dead ends go from 2/300 to 0/300 (casual, 4.35 vs this branch, game-band model).
   I tried a cheap local Saturday event first, then dropped it. It removed the dead end but slowed the climb by about 15 weeks, because broke players played it for money instead of taking recovery entries that earn points.

## Proof: Q&D's pacesim (300 careers x 156 weeks, seed 1)

The harness takes opponents raw from `nextOpp()`. The game plays every Circuit match in the tier band around the level's field centre (v11). So I added `tools/pacesim-s4-model.js`, which applies that same band (S4 centres, `o.tier`). Without it, the harness makes the DPNZ about 9 points harder than the game does.

| Profile | Palace week (4.35 → S4) | Longest idle weeks, median (4.35 → S4) | Dead ends /300 (4.35 → S4) | Worlds match win % (4.35 → S4) | Q-School entries / Tour Cards (S4, takes Q-School) |
|---|---|---|---|---|---|
| beginner | 132 → 131 | 1 → 1 | 0 → 0 | 0 → 0 | 36 / 1 |
| casual | 94 → 99 | 9 → 1 | 2 → 0 | 14 → 13 | 189 / 27 |
| average | 44 → 45 | 41 → 1 | 0 → 0 | 24 → 29 | 43 / 10 |
| good | 23 → 24 | 45 → 1 | 0 → 0 | 34 → 50 | 68 / 17 |
| david | 14 → 14 | 48 → 1 | 0 → 0 | 58 → 72 | 1 / 1 |

Win % entering → leaving each level, S4 (game-band opponents, average profile and david):

| Level | average 4.35 | average S4 | david S4 |
|---|---|---|---|
| Club | 52% → 54% | 52% → 53% | 85% → 85% |
| Opens | 53% → 64% | 42% → 58% | 83% → 84% |
| DPNZ | 45% → 74% | 47% → 80% | 82% → 95% |
| Trans-Tasman | 49% → 63% | 53% → 68% | 85% → 89% |
| Tour Card | - → - | 39% → 56% | 70% → 80% |
| Palace | 24% → - | 32% → - | 48% → - |

## Reading

- **The dead gap is gone.** The longest run without a match is 1 week for every profile; on 4.35 it was 41-48 weeks for the average, good and David-level profiles. David still reaches the Palace around week 14, but now he plays about 35 weeks of Palace season before the Worlds.
- **Q-School is a real route.** When players take it, 10-27 careers in 300 win a Tour Card (on 4.35: 0-6 entries and 0 cards). Default Play still never books it for you; the poster says "Tour Card on the line".
- **No dead ends** in any profile, across 3 seeds.
- **Average player difficulty.** Club 52% → 53%, Opens 42% → 58%, DPNZ 47% → 80%, Trans-Tasman 53% → 68%, Tour Card 39% → 56%. The Palace is 32% on entry, up from 24% on 4.35: the floor events in the Tour Card band soften the step without moving the Worlds.
- **The window can't hit 50% for both.** As the brief allows, the average player is the target and strong players move up faster: David is at 82-95% below the Palace.
- **Worlds win rate rises for strong players** (good 34% → 50%, David 58% → 72%). In this harness, players improve with every match they play, and the Palace season gives them about 30 more matches before the Worlds. The Worlds field itself is unchanged (100 in S4).

## Caveats

- The leg model is Q&D's synthetic one, not the in-game AI. Read the numbers relative to each other.
- The harness doesn't model the timing window. That is the in-game sim (`wip/s4/window-retune.md`).
- The pairs, groups and sets formats are not played match by match yet. The engine is on `car-s4-formats`, and the format fields on events are what the match screen will read.
- The UI shows the new events through the existing posters. Experience will add the scoreboards and the Palace season screen.

## Tests

- **New:** `tests/s4-top.js` (node, 6 checks). It covers:
  - every Palace week is filled;
  - only the Worlds moves you;
  - Q-School in week 26, the Trans-Tasman quarter-final place, the last-16 card;
  - the tier 5 band;
  - S4 off = Season 3;
  - the recovery fix.
- **Updated:** `tests/s4-qschool.js` (the paid place no longer hides the recovery entry; the "before" engine is pinned to 4.32).
- **Also pass:** circuit, s3-pace, s3-card, s3-opp, s3-worlds, s4-kit, s4-ttqs-save, s3-screens, s3-match, checkouts, s3-welcome.

## ChatGPT: 8/10, approved for the test flag

**P1-1: the recovery fix ships to everyone, so it needs a page test.** Done in `tests/s4-recover.js` (page, S4 off and on). The flow it checks:

1. You're broke with a free, earned Q-School place on the calendar.
2. A Tour-stop recovery entry is offered.
3. It books on debt.
4. A reload mid-event keeps the event, the debt and the place.
5. Half the prize repays the debt.
6. The place is still free afterwards.

On 4.35 it fails: `recover: null`.

**P1-2: the new formats must complete in the career engine.** `tests/s4-top.js` case 7 covers this:

- **Grand Slam:** one group loss doesn't knock you out, two do, and two wins take you to the last 16.
- **World Cup pairs and Premier League nights:** they finish, pay, log history and move the week on.
- **Not yet:** match-by-match pairs and sets play comes when `tc/formats.js` is wired in.

**P1-3: Worlds drift.** I ran the harness three ways, with `GROWTH=` in `tools/pacesim-s4-model.js`. Worlds match win % (4.35 → S4):

| Growth | average | good | david |
|---|---|---|---|
| Harness curve | 25 → 29 | 39 → 50 | 58 → 72 |
| Frozen at the Palace | 21 → 17 | 31 → 25 | 51 → 46 |
| A third of the rate at the Palace | 20 → 22 | 34 → 38 | 54 → 66 |

The calendar itself makes the Worlds harder: the S4 Palace field is 100. All the rise comes from the extra improvement over about 30 Palace matches. In game terms that improvement is XP levels, and the Palace window (0.6) and field are what keep it in check. I'll watch it in S4 data rather than cap growth.
