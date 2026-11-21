# 68 · Engine handoff · the last per-character pass (`TOPS_DOC68`, v3 only)

Director (art), Sun 22 Nov. ChatGPT after 8C: Kai 8.9, Ray 8.8, Tama 9.0, Mia 8.6, Dazza 8.9, with one note per character.

**Patch:** `r68_lastpass_game4.patch` against **your `eng-skin52` @ 932ba1b**. It applies clean and adds 40 lines.

**Sheet:** `sheet68.jpg`. One row per character: the poster, then 8C vs 68 at front, the close-up of the area ChatGPT flagged, and the 390 face cam. In game on your branch, `?v3=1`, all 8C defaults on.

## Switches

- `TOPS_DOC68=0`: all five off (= 8C).
- `TOPS_D68_M`, `_R`, `_K`, `_D`, `_T` `=0`: turn one character off.
- `TOPS_D68P.<id> = {…}`: per-character values for ChatGPT A/B without a rebuild. The keys are listed below.

## Mia (the blocker): lighter, flowing, less volume

| | 8C | 68 |
|---|---|---|
| Side volume | Side masses at full depth; the shoulder-level pull-in at .19 | Side masses **10% shallower** front-to-back, and the shoulder-level pull-in raised to **.27**: the hair hangs closer below the ears |
| Crown | Crown shell at full height, one flat gold | Crown shell **6% lower**, and the bake **lifts the crown up to +10%**, so it reads lighter on top and darker into the lengths |
| Strands | Smooth panels (doc 66) | **Soft strand lines along every lock** (new generic bake option `strand`: 4 per lock, 13% deep), so the panels read as long strands |
| Width at the ears | | **Unchanged on purpose.** Narrowing the side masses even 8% (or the crown 4%) opens the hair over the ears |

**Dart margin: 17.9 mm**, up from 10.4 (the shallower sides).

**Knobs:** `TOPS_D68P.M = {sideZ, crownY, sl, strand, strandN, lift}`. `side`, `sideIn` and `crownX` exist, but leave them at 1 / 0 / 1 (ears).

**Honest read:** lighter and less blocky. But the poster's front-of-ear wave curls are a separate shape we don't have. If ChatGPT still says heavy, that's the next step: two loose S-curl strands in front of each ear (her left one sits in the dart band, so it needs the keep-out).

## Ray: depth behind the glasses

Painted on his face sheet inside each lens, plus satin frames:

| | 8C | 68 |
|---|---|---|
| Behind the lens | Flat painted eye under a bare rim | **The lens edge darkens toward the rim** (up to 60%), and there's a light lens tint (16%) |
| Lid / eye shadow | None | **The top rim casts a soft shadow** over the lid and the top of the eye (blurred, 70%) |
| Standing off the face | None | **A soft cast shadow of each rim on the skin**, down and out (6 / 16 px), so the frames read as standing proud of the face |
| Glass | None | A faint diagonal sheen (10%) |
| Glare | Glossy rims | **Satin frames**: roughness ≥ .62, env ×.45, no clearcoat |

**Knobs:** `TOPS_D68P.R = {lx, ly, edge, sh, tint, cast, castW, cdx, cdy, sheen, fr, fe}`.

## Kai only: eyes softer, less sticker (doc 64 kept for the others)

| | 8C (doc 64) | 68 Kai |
|---|---|---|
| Eye height | 1.0 | **0.89**: rounder, less tall |
| Lid, contour and lower-lid line | Crisp | **Lid ×.84, and lid and contour drawn with a 2.2 px blur. Contour lines at 55%**: the poster's soft edge |
| Iris | Fills 90% of the eye | ×1.05, so less white sliver |
| White slivers | Off-white | Warmed 30% |
| Catchlight | Main ×1, low glint .55 | Main ×.82 at 85%, low glint .3 |
| Lid shadow | .7 over 40% of the eye | .8 over 55% |
| Eye gloss patch (head roughness map) | Eye size | **×.84 of the eye size, so no bright reflection crescent rims it** |

**Knobs:** `TOPS_D68P.K = {ry, ik, lid, line, soft, cl, cla, glint, scl, shA, shH, gr}`.

## Dazza: the beard-to-mouth junction

| | 8C | 68 |
|---|---|---|
| Mouth hole in the beard | An ellipse ±.62 wide × ±.30 tall (rad) around the mouth: a ring of bare skin, cut edge | **Hugs the mouth: ±.45 × ±.21**, with a softer ramp (1.0 → 1.22), so the beard grows up to the lips |
| Junction | Hard edge | **A soft painted beard shadow in the skin map** between the lips and the beard (55%, grained), so the hair thins into the lip instead of stopping |

Dazza's own beard only (`L.base==='dazza'`): the cast beards are untouched.

**Knobs:** `TOPS_D68P.D = {hw, hh, cy, ramp, a, in, out, col}`.

## Tama (optional): less uniform top-curl sheen

Doc 66's three curl classes now set the **reflection strength** too:
- satin env ×.45;
- as 8A ×.8;
- glossy ×1.15.

**The top curls lean satin** (50% satin, 20% glossy on the crown). So the crown stops wearing one even grey sheen, and only a few curls flash.

**Knobs:** `TOPS_D68P.T = {nb, nd, env}`.

## Checks (932ba1b + this patch, `?v3=1`)

| Test | Result |
|---|---|
| `s3-dart-hair-g.js`, all 5 bases, k 0.01, 6 places, `TOPS_DOC68=1` | **PASS**, 10,820 samples. **Mia 17.9 mm** (10.4 off), Dazza 22.0, Tama 85.7, Ray / Kai nothing within 60 mm |
| Same, `TOPS_DOC68=0` | PASS, identical to 8C |
| Knob-off parity | Captures with `TOPS_DOC68=0` match 932ba1b. The only differences are single outline pixels and the idle hand (the idle sway varies run to run) |
| Cost | Painting at build only (Ray's lenses, Dazza's junction, the Mia bake option). Tama: the env value per curl mesh. No runtime cost |

Please run the full chain (parity, clip, collar, pers) on the merge.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG` (TOPS Vinyl v2), path `doc68/`:
- `r68_lastpass_game4.patch`
- this doc

Sheet: `sheet68.jpg`.

Local `director-wip`: `wip/director/68/`.

## Risk

LOW for every character: face-sheet painting, bake options, material values. The Mia shape change stays inside the old envelope (the dart margin grew).
