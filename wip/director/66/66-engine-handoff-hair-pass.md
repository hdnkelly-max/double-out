# 66 · Engine handoff · hair pass, one switch per character (`TOPS_HAIR66`, v3 only)

Director (art), Sun 22 Nov. ChatGPT after 8A2: Kai 8.8, Ray 8.7, Tama 8.9, Mia 8.5, Dazza 8.8. What stands between each character and a 9 is mostly hair.

**Patch:** `r66_hair_game4.patch` against **your `eng-skin52` @ a69e8a8**. It applies clean. It's 36 added lines.

**Sheet:** `sheet66.jpg`. One row per character: the poster crop, then 8A2 vs 66 at front, 3/4, a close-up of the area ChatGPT flagged, and the 390 face cam. All in game on your branch with `?v3=1` and every 8A2 default on.

## Switches

- `TOPS_HAIR66=0`: all five off (= 8A2).
- `TOPS_H66_M`, `_K`, `_R`, `_T`, `_D` `=0`: turn one character off.
- `TOPS_H66P = {M:{…}, K:{…}, …}`: per-character values for ChatGPT A/B without a rebuild. The keys are listed below.

All five are default-on under v3 and do nothing on v2.

## 1. Mia (main issue): one clean mass

**Cause:** the shell's surface carried the small bumps of ~20 lock crests and valleys, plus the creases where the envelope ellipsoids meet. Up close it read as lumps, not a few big waves.

| | 8A2 | 66 |
|---|---|---|
| Shell shape | Every crest and valley in the geometry | **The radius is low-passed over the grid** (new generic groove option `rSmooth`: 7 passes, 0.55). Small lumps go and the big lock forms stay. The hairline rows don't move, and the **bun is masked out** (`rSmoothMask`), so it keeps its round shape and crease |
| Seams / floor | .74 / .30 | **.80 / .48**: the painted gaps between locks no longer show as flat brown patches on the clean shape |
| Lock streaks | .75 | **.95**, with the highlight noise eased to .45, so each lock's sheen carries the flow down the side hair |

**Outline:** the outline is the same envelope with a slightly smoother edge. **The dart keep-out is applied again after the smoothing**, so the throwing side can't creep back in.

**Knobs:** `TOPS_H66P.M = {rSmooth:[passes, k, start, end], floor, seam, streak, hiVar}`.

## 2. Kai: softer front, broken streaks

| | 8A2 | 66 |
|---|---|---|
| Lock seams | .40 seam, .12 floor, r20 darkening .30 | **.64 / .20 / .14**: lock edges stop drawing dark stripes |
| Valleys | .036 | **.028** |
| Crown streaks | One unbroken glossy streak per lock | **Broken into soft uneven runs** (new generic bake option `streakBrk` .75: low-frequency noise along the streak) plus `hiVar` .55 |

**Knobs:** `TOPS_H66P.K = {seam, floor, seamD, valley, hiVar, streakBrk}`.

## 3. Ray: a softer crown

| | 8A2 | 66 |
|---|---|---|
| Crown surface | Glassy, smooth sculpted waves | **Soft irregular lumps** over the mass (new generic option `tousle`: 1 cm low-frequency noise in the shape, ±24% in the bake) |
| Highlights / streaks | Even | `hiVar` .6, `streakBrk` .65 |
| Comb lines | .22 | **.12** |

I tried finer comb strands first. They read as corduroy, more controlled rather than less, so I dropped them.

**Knobs:** `TOPS_H66P.R = {tousle, tousleT, hiVar, streakBrk, combT}`.

## 4. Tama: varied curl highlights

**Cause:** every curl had the same material and the same painted highlight, so the env reflection hit each lobe identically.

**66:**
- **Each curl gets a class** from a fixed hash, then goes into one of three meshes:
  - **glossy** (24%: roughness .28, clearcoat .3);
  - **as 8A2** (42%);
  - **satin** (34%: roughness .44, clearcoat .08).
- The painted highlight follows the class: ×1.5 glossy, ×.35 satin, with the spread 25% stronger on the top curls.
- Base tone varies ±12% curl to curl.

So now a few curls flash, most sit mid and some stay matte, which is the poster's read. **Cost: +2 draw calls** for Tama.

**Knobs:** `TOPS_H66P.T = {nb, nd, hi, lo, top, tone, mr}`.

## 5. Dazza: softer beard and moustache

| | 8A2 | 66 |
|---|---|---|
| Beard edge on the cheek | A 0.12 rad ramp to full thickness, so a hard step | **0.2 rad ramp**, and the thin edge **blends toward his skin tone** (up to 32%), so it melts into the cheek |
| Strand grooves | Regular stripes (±21% tone) | Strand flow wanders (noise in the flow) and contrast is **±8%**, with the average tone kept dark |
| Partings | depth .58, darkening .45 | **.46 / .36** |
| Tone | Even | ±10% soft variation |
| Moustache | Thickness ×1 | **×0.8**: less of a graphic tube |

**Knobs:** `TOPS_H66P.D = {edge, skin, sv, lv, dk, gd, noise, mt}`.

## Checks (your branch + this patch, `?v3=1`)

| Test | Result |
|---|---|
| `s3-dart-hair-g.js`, all 5 bases, k 0.01, 6 places, `TOPS_HAIR66=1` | **PASS**, 10,820 samples. **Mia 10.4 mm** (was 8.5), Dazza 22.0 (was 22.2), Tama 85.7, Ray / Kai nothing within 60 mm |
| Same, `TOPS_HAIR66=0` | PASS, identical to 8A2 (Mia 8.5, Dazza 22.2) |
| Knob-off parity | Captures with `TOPS_HAIR66=0` match a69e8a8 on the hair (the only pixel differences are the idle hand, which varies run to run) |
| Cost | Tama +2 draw calls. Mia's smoothing runs at build only (7 passes over a 97 × 51 grid). No runtime change |

**New generic groove options:** `rSmooth`, `rSmoothMask`, `streakBrk`, `tousle`, `tousleT`. `K.paint` gets a new `hiF`. All are off unless a style passes them, so the other hair and cast styles are unchanged.

Please run your full 8A chain (parity, clip, collar) on the merge. The doc 65 nose trim is independent of this patch.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG` (TOPS Vinyl v2), path `doc66/`:
- `r66_hair_game4.patch`
- this doc

Sheet: `sheet66.jpg`. Dart test: `doc64/s3-dart-hair-g.js`.

Local `director-wip`: `wip/director/66/`.

## Risk

- LOW for Kai, Ray, Tama and Dazza (texture plus small shape noise, one switch each).
- LOW–MEDIUM for Mia (shape change). The dart margin improved, and the bun and hairline are held.
