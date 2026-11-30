# Big Stage, built (Experience) · branch `exp-s4-bigstage`, behind `?s4=1`

**Review:** ChatGPT scored the build **8.8, SHIP**:

| Level | Score |
|---|---|
| Pub | 9.0 |
| Club | 8.7 |
| DPNZ | 9.1 |
| Trans-Tasman | 8.5 |
| Palace | 8.9 |

All the P2 fixes are in.

**Sheets**
- `sheet_bigstage_built.jpg`: per level, the walk-on today, each new walk-on cut, and the match-winning dart.
- `sheet_bigstage_review.jpg`: the build v the review fixes.

**Turning it off:** `?bs=0` (it's remembered) or `localStorage tops_bs = '0'` switches Big Stage off and leaves the rest of S4 on.

## What's in it (launch scope)
- **Files:** `tc/bigstage.js` and `.css`, injected last by `build.js`. The art is Director's doc 93 in `s4/stage/art/`.
- **Walk-on cuts, in the camera pane only.** They run while the walk-on plays, then the pane goes back to the player.

  | Level | Cuts |
  |---|---|
  | Pub | Barman |
  | Club | Club ref |
  | DPNZ / Regionals | The MC on a lit riser over the crowd, then the Pro caller reads the format |
  | Trans-Tasman | The same, with NZ and AUS ends, an aisle and end banners |
  | Palace | The MC on the stage, then the MC over the crowd with gold beams |
  | Pro Tour floor | None (the quiet contrast) |

- **The match-winning dart.** The crowd goes up, with confetti when you win from Regionals up, and the level's caller line plays.
  - The result waits (`html.bs-hold`, never longer than 3.6 s).
  - The line names whoever won. A lost pub match gets the mate's "Unlucky, mate".
  - A final the player wins is left to Engine's championship ceremony.
- **The caller ladder.** The Mate calls at the pub and the Club ref at the club, using speech. From Regionals up it's the game's pro caller with its clips.
- **Skipping.** A tap on any cut skips it. The tap is swallowed: no pull starts and no dart is thrown.

## Performance (the release gate)
- **When things happen.** Art loads per match and per level: up to 2 atlases plus the MC or a plate. Tints are pre-baked in idle slices of 6 ms or less while the match loads. Each shot is drawn once, about 14 ms at CPU x4, and the motion is a CSS transform only.
- **Disposal.** Everything is disposed after the walk-on and after the win cut: canvases are zeroed, images dropped and the tint cache cleared.
- **Test:** `node tests/s4-bigstage.js .`
  - **Instrumented by call stack:** Big Stage has zero timers, intervals, rAF calls or observers pending during play.
  - **Frame time over 30 s of play, on v off:** median 266.7 v 283.2 ms, p95 316.7 v 316.7 (software GL, so only the difference counts).
- **Still needed: a real iPhone.** Play 3 back-to-back matches with this on and off, skip cuts, and throw straight after. The throw's frame time must not move.

## Not in this build
- Replays. They need Engine to record each dart's aim, landing, flight time and seed.
- Cuts during play: 180s and leg wins.
- Set-break sway shots.

## Replay (built; ChatGPT 8.8 SHIP, P2s applied) · exp-s4-bigstage 9ac511d
**Sheet:** `sheet_bigstage_replay.jpg`.

**Where it runs:** at the Palace, on the match-winning dart only. The crowd cut plays first, then the replay (3 s), then the result. The result is held for no longer than 6.8 s, and a tap skips.

**What it draws**
- **Recorded data only.** Each dart's landing comes from the game's own `S.log` row, plus the aim at release. Only the current leg is kept.
- **The flight.** The dart comes in along the line to where it was aimed and settles where it landed. No physics is invented.
- **The look.**
  - It's drawn on a 2D board whose geometry scores back to the game's label. Tested: every double at 3 radii × 3 angles, the bull, and 40 random darts.
  - It uses the thrower's own barrel finish and flight colour.
  - REPLAY ×0.25 chip, faint ghosts, then the D20 tag.
  - The referee says "Double 20, for the match."
- **When it's skipped:**
  - there's no record (an old save or an interrupted leg);
  - the last recorded dart isn't the winner's double or bull;
  - the level is below the Palace.

**Other changes**
- Achievement toasts raised during the win cut wait, then show one after another.

**Cost during play:** the only work is the dart record, 0.017 ms per dart on average (measured by the perf gate).
