# 75d · Trans-Tasman flight: one face NZ, one face Australia (ChatGPT P2), for Career

Director (art), Sun 22 Nov. ChatGPT approved the prestige flights in Career's real post-180 close-up (8.8 overall). The one P2: **Trans-Tasman still reads Australian first.** In 75c, each wing carried both flags, with green on the outer panel and NZ squeezed toward the root. When the flights overlap, the outer panels are what you see, so NZ got lost.

**Sheet:** `tt75d.jpg` (75c vs 75d in the close-up: 3/4 and end-on at 390, 3/4 at 360, v3 and v2, plus the textures).

## The change: split by face, not inside the face

| Face | Treatment |
|---|---|
| **Back of every wing: NZ** | Black, a big white fern root to tip (the DPNZ fern), and a thin **gold root band** that ties it to the kit and keeps it apart from DPNZ |
| **Front of every wing: Australia** | Green, a **bigger gold Southern Cross** on the outer panel, a gold root band |

**Why it works in the close-up:** game4 turns each of the four wings 90° round the shaft, so the two wings in each plane face opposite ways. From any angle, every plane shows **one NZ wing and one Aussie wing side by side**. In the 180 close-up's 3/4 view, the back faces are the ones on top, so **NZ black and white leads on all three darts, with green and gold under it**. End-on, both show on every dart.

I tried it the other way round first (NZ on the front). Australia then took the top faces again, so I swapped them.

**Not mistaken for DPNZ:** the NZ face shares DPNZ's fern by design (it's the same NZ symbol). Trans-Tasman also has a gold shaft, a gold root band and green wings in every view. DPNZ is all black, white and gunmetal.

**Shop swatch:** it used to show the front only, which would now be pure Australia. For Trans-Tasman it now shows both faces: NZ on the root half, Australia on the outer half, with a gold seam.

## For Career

| File | What |
|---|---|
| `r75d_flights.patch` | **Replaces `r75_flights.patch`.** The full r75 against car-prestige @ 8203f97, with 75d in. Applies clean |
| `r75d_tt_on_75c.patch` | Just the 75d change to `tc/prestige.js`, on top of 75c if you've merged it. Applies clean |
| `tex/tt_front_australia.png`, `tex/tt_back_nz.png`, `tex/tt_swatch.png` | The textures as the game paints them (256 × 256; the back is laid out mirrored, as game4 reads it) |

Only `tc/prestige.js` changes: the `tt` entry in `D75`, and the swatch for `tt`. It's behind `TOPS_FLT75`, as before. game4 is unchanged from 75c.

**Please re-capture** your real post-180 close-up for Trans-Tasman (v3 and v2, 390 and 360) and send it back for ChatGPT.

## Checks

| Test | Result |
|---|---|
| Close-up harness, Trans-Tasman, v2 and v3, 390 and 360 | NZ black and white with the fern on the top faces of all three darts; green and gold below. Both read without inspecting each dart |
| DPNZ, same shot | Unchanged |
| Page errors | 0 |

## Also from today

The walk-on insert (doc 76d) stays **off** for switch-on (Producer's call): `TOPS_WALK76=1` is the default. It's on the after list, with the direction for a revisit: three darts fanned in a V at a 3/4 angle, so the barrels and flights both read, with the fist small at the frame edge.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc75d/`. Local `director-wip`: `wip/director/75d/`.
