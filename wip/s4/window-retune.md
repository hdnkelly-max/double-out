# S4 Slice 2: kit off + timing window retune (behind ?s4=1)

Career, 29 Nov. Branch `car-s4-kit`. Nothing here changes the live game: every change sits behind `?s4=1`.

## What changes with ?s4=1

1. **Kit adds no stat points.** This applies to the barrel, shaft, flight, point, case and coach. It follows Hayden's rule that money buys looks and prestige, never stats. On 4.32 the best kit adds 43 points: +10 to scoring, finishing, control and composure, and +3 to rhythm.
2. **The perfect window is narrower from the Club up.** These are the per-level scales (CAR-TUNE). The near-miss ramp scales with them, as on Season 3.

   | Level | Pub | Club | Opens | DPNZ | Trans-Tasman | Tour Card | Palace |
   |---|---|---|---|---|---|---|---|
   | Window scale | 1 | 0.7 | 0.45 | 0.45 | 0.5 | 0.5 | 0.6 |

   The `tops_tune` rows are Season 3's live values, so S4 does not read them.
3. **The Palace field plays 3 harder**, at 100 instead of 97. Every other level stays as Season 3. Opponents are still fixed by level and round, never by the player.

## The data

- **Real Season 3 darts** come from `tops_darts` (career mode, since 18 Nov). David has 1,025 Pub darts, 342 Club, 595 Opens, 1,068 DPNZ and 1,244 Palace. A second mate has 436 Pub and 781 Club.
- **David's timing got much better through the season.** His median timing error went from 33 ms at the Pub to 15 ms at the Palace, and his perfect releases from 20% to 62%.
- **The sim:** `tests/sim-player.js` uses the game's own throw model, so the real darts are replayed through it. New switches:
  - `CIRC=1` plays the Circuit field of each level, every event and every round, with the legs of that level.
  - `SWAY=1` scales the replayed lock offsets with the player's sway now.
  - `S4=1` loads the page with `?s4=1`.
  - `TUNEW` is a what-if window scale per level.
- **Profiles** are in `tests/profiles/s4-s3darts-*.json`, built by `tests/profiles/s4-mkprof.py`.

**Validation.** The sim at the levels Season 3 logged (kit included) reproduces Season 3:

| | Real | Sim |
|---|---|---|
| David at the DPNZ | 19/20, 102 average | 95%, 96 average |
| David at the Palace | 7/8, 115 average | 94%, 112 average |
| David at the Opens | 13/13 | 99% |
| Mate at the Club | 10/10, 80 average | 71%, 73 average |

The sim runs a few points low on average, so its win rates are, if anything, generous to the player.

## Results (300 matches a cell; levels minus kit for S4)

| Who, level | Season 3 live, win % (average) | S4, win % (average) | Target |
|---|---|---|---|
| Pub first night, 4 timing profiles at starter levels | 63-86 | 63-86 | a likely win |
| Mate entering the Club | 71 (73) | 49 (65) | ~50 |
| David at the Club | 87 (82) | 72 (75) | 65-70 leaving |
| David at the Opens | 99 (102) | 89 (83) | 65-70 |
| David at the DPNZ | 95 (96) | 67 (80) | 65-70 |
| David at the Palace | 94 (112) | 53 (99) | ~50 at a 100 average |

## The honest gaps (for ChatGPT and the Producer)

1. **Removing kit alone barely moves results.** It costs David about 3-4 points of average, and his DPNZ win rate stays about 94%. The real driver is that players learn the timing: David's perfect releases rose from 20% to 62%. So the window has to do the work.
2. **The windows are much tighter.**
   - At the DPNZ the perfect window goes from 19 ms to 8.6 ms, and David's perfect releases fall from 55% to 28%.
   - That is a big change in feel. It is the kind David called "fucked before", when darts flew off on slightly bad timing.
   - The near-miss ramp shrinks with it.
   - The Pub stays exactly as it is.
3. **The Opens can't hit 65-70% for David with the window alone.** Even at 0.45 (about 8 ms) he wins about 89%, because he arrives at the Opens with stats around 60 against a field of 70. Going below 8 ms is where I'd stop. The options are:
   - (a) accept it, since the Opens are a short stop for strong players;
   - (b) a tougher Opens field (FIELD_CEN 70 -> ~74);
   - (c) slower stat growth.
   I'd suggest (a) plus watching the S4 data.
4. **The data is thin.** It is one strong player across all levels, and one mid player at the Pub and Club. The Trans-Tasman and Tour Card scales (0.5) are interpolated. The recorded nerves are replayed as they were, so the composure lost with the coaches is not modelled; that loss would make S4 a little harder again.
5. **Before release,** this needs a feel check on a phone, not only the sim.
