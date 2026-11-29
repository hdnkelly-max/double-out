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

## Round 2 (after ChatGPT 7.5/10: test-flag approved, P1s fixed here)

**Changes**

| Level | Pub | Club | Opens | DPNZ | Trans-Tasman | Tour Card | Palace |
|---|---|---|---|---|---|---|---|
| Perfect window scale | 1 | 0.7 | 0.45 | 0.45 | 0.5 | **0.6** (was 0.5) | 0.6 |
| Near-miss ramp scale (new, own) | 1 | 0.7 | **0.7** | **0.7** | **0.7** | **0.7** | **0.7** |
| Field centre | 54.5 | 65.5 | **74** (was 70) | 76 | 84 | 91 | 100 |

- **P1-1 (forgiveness cut twice).** The near-miss ramp no longer shrinks with the perfect window and never goes under 0.7. A slightly late dart costs a little, not a lot. I tested three ramp versions on 42 cells (ramp = window, ramp ≥ 0.7, ramp 1). Ramp ≥ 0.7 is the middle one: it adds about 2 points of average and 3-8 points of win rate at the top.
- **P1-2 (entry, mid and exit).** The sim now runs an entry and an exit for every level at 3 timing skills.
  - **Low** = the second mate's Club timing.
  - **Mid** = David's Club timing, held fixed.
  - **High** = David's real timing at that level.
  - Levels at entry and exit follow David's Season 3 path, with kit removed.
- **P1-3 (Trans-Tasman and Tour Card guesses).** Both now run the full grid on synthetic timing: the mid profile, plus David's DPNZ timing as high. The Tour Card was a wall at 0.5 (mid player 28-31%), so it moves to 0.6, the same as the Palace. Later levels getting more forgiving is on purpose. From the Trans-Tasman up, the field's averages climb faster than the window could follow without making every match a coin flip.
- **P2 (Opens).** I tested field 70, 72 and 74 with the window held at 0.45:
  - **Field 74:** mid 52% → 74%.
  - **Field 70:** mid 70% → 84%.
  - **Choice:** 74, which is a believable regional Opens average.

**Final grid (300 matches a cell, win % entering → leaving, average in brackets)**

| Level (perfect window ms, field) | Low timing | Mid timing | High timing |
|---|---|---|---|
| Pub (15, 55) | 77.7 → 82.7 (63.2 → 65.8) | 61.3 → 63.7 (57.4 → 58.8) | 64.7 → 72 (57 → 60) |
| Club (10.9, 66) | 39.7 → 54.7 (60.9 → 66.1) | 58.3 → 72.7 (68.7 → 74.6) | 63.7 → 78.7 (69.8 → 75.1) |
| Opens (7.7, 74) | 27.3 → 50.3 (64.9 → 72.3) | 48 → 73 (72.2 → 79.9) | 83.3 → 93 (81.3 → 88.8) |
| DPNZ (8.5, 76) | 43.3 → 55 (72 → 76.5) | 65 → 76.7 (79.3 → 82.9) | 74 → 84.7 (81.5 → 85.2) |
| Trans-Tasman (9.9, 83) | 31.3 → 40 (76.3 → 78.5) | 60.3 → 60.3 (83 → 84.7) | 60.3 → 70.7 (85.2 → 87.4) |
| Tour Card (12.1, 91) | 16 → 23 (78.6 → 82) | 35 → 53.3 (86.2 → 88.9) | 51.7 → 59.7 (89.1 → 92) |
| Palace (12.4, 100) | 11.3 → 17.7 (86.2 → 90.5) | 28 → 42.3 (93 → 97.1) | 52.7 → 66 (100.8 → 103.3) |

**What the grid says**

- **Pub first night: a likely win** for every profile (61-83%).
- **Mid player:** the Club and Opens are right on target (48-58% in, 73% out). The DPNZ is 65% in, 77% out. The Trans-Tasman is 60%, the Tour Card 35% → 53%, and the Palace 28% → 42%. A mid player can reach the Worlds but rarely wins it.
- **High player (David's real timing):** the Palace is 53% → 66% at a 101-103 average, which is the target. David still wins 83-93% at the Opens. He arrives there with far better timing than the level expects, and the field can't be pushed further and still be a believable Opens.
- **Low player:** stalls at the Club to the DPNZ (40-55%). That's where the climb should start to bite for a low-timing player.
- **Noise:** about ±6 points at 300 matches (95% interval). Cells were not seeded the same, so read trends, not single cells.
- **Still open:** the phone feel check (ChatGPT §5) and nerves sensitivity. Composure lost with the coaches is still not modelled.

## ChatGPT round 2: 8.5/10, APPROVE for the test flag (no balance P1s)

**Scores by level:** Pub 9, Club 9, Opens 8, DPNZ 7 (slightly easy), Trans-Tasman 8, Tour Card 7 (possible wall), Palace 9.

**Before S4 goes on by default,** three blockers:

1. A phone feel check (7.7 ms at the Opens).
2. Flag and save isolation: switching S4 on and off can't corrupt progression or touch S3 players through cloud saves.
3. Career viability, measured as events to advance each level, not only match wins. This is the next sim.

**P2s:**
- Tour Card low-skill exit is 23%: measure events to qualify.
- DPNZ mid entry is 65%: accept for now.
- Seeded sims.
- Define profiles by timing, not by player.
- Nerves sensitivity.
