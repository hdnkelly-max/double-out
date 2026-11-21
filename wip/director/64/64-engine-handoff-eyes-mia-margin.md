# 64 · Engine handoff · eye redesign (`TOPS_EYE64`) + the Mia doc 63 dart margin fix

Director (art), Sun 22 Nov. Round 8A: the eyes are the #1 blocker.

ChatGPT's read against the poster:
1. A light grey iris with a dot.
2. A weak outline and top lid.
3. A sticker catchlight.
4. Too much white, so the eyes read googly.

**Patch:** `r64_eyes_mia_game4.patch` against **your** `eng-skin52` @ 91473b5 (round 8A), so it drops straight onto your build. It sits alongside your 8A eye fixes (EYEW / DARKSPEC / EYE8) and doesn't touch them.

**Sheet:** `eyes64.jpg`. One row per base: the poster crop, then 8A close-up | doc 64 close-up | 8A at the 390 face cam | doc 64 at the 390 face cam. Built in-game on your branch, `?v3=1`, all 8A defaults on.

## 1. The eye (`v3Eye64`, drawn on the v3 face sheet; `TOPS_EYE64=0` gives the 8A eye)

| ChatGPT | 8A | Doc 64 |
|---|---|---|
| (1) Grey oval with a dot | Iris 0.97 × 92 px; core #241510, a warm-brown band, then a dark rim | **A dark eye mass.** The iris is 90% of the eye's width and 98% of its height, sitting a touch high. Gradient #5e3519 (low centre) → #3a2011 → #1d0f08 → #0f0704 → #070302 rim. Soft near-black pupil (52%). **Brown warmth only low in the iris**: a soft #964e28 glow, which is the poster's brown-inside-dark |
| (2) Weak outline / lid | 8 px arc | **A heavy top lid:** a filled tapered stroke over the top arc, ~45 px at its thickest across the middle and widening to the **outer corner, where it ends in a short wing**. A 6 px dark contour at the corners, a soft 4 px warm lower lid line, and the lid's shadow (a 0.7 → 0 gradient) on the top of the eye |
| (3) Sticker catchlight | Hard white ellipse 37 × 41 px (+22%) plus a 12 px dot | **Smaller, soft-edged:** a radial 23 px main light (0.97 alpha, edge fades out) high on the iris, and a faint 8 px low glint (0.55). Your EYEW still lets it skip ACES, so it stays crisp without washing out the iris |
| (4) Too much white | White fills the eye; the iris floats in it | **White only as slivers** at the sides and below the iris. The sclera is off-white (#efe6dc → #f8f3ec) and shaded under the lid (#c9b9ad at the top), so no bright pure-white band shows above the iris |

**Unchanged:**
- eye placement and size (`V3EYE`), so Ray's glasses still sit on the eyes;
- squint (`Fp.squint` lowers the lid the same way, and the lid line follows it);
- Mia's and Tama's lashes and Mia's flick (drawn after, on top of the new lid);
- brows, mouth.

**Tuning knob:** `TOPS_EYE64P = {ik, dark, lid, cl}` (iris size, extra darkening, lid weight, catchlight size), all 1 by default, for ChatGPT A/B without a rebuild.

**Read at 390:** the eyes now read as dark brown eye masses framed by a strong top lid, with one small gloss point, the poster's read. The close-up shows the warm brown low in the iris.

**Known limits**
- The eyes are still the 8A size. The poster's are a little larger in the face. If ChatGPT wants that, it's a `V3EYE` change (Ray's glasses refit) for 8B.
- There's a faint light rim just outside the eye outline at close range. It's the eye-region roughness ellipse in `v3HeadMaps` (`TOPS_V3EYER`), not the sheet. If it bothers ChatGPT, shrink that ellipse to the white's size × 0.95.

## 2. Mia doc 63: the 7.6 mm dart margin on your build (fixed)

**Reproduced on `eng-skin52` with `TOPS_MIA63=1`:** 7.6 mm at hero / sway1047, the same as yours.

**Cause confirmed: the shallower side valleys.**

| Variant | Closest (6 places, k 0.01) |
|---|---|
| doc 63 as shipped (valley .016 / side .021) | 7.6 mm FAIL |
| side valley back to .036 | 8.1 mm PASS |
| both valleys back to r15c | 8.1 mm |
| **doc 63 valleys + keep-out 2 mm further in on the throwing side (this patch)** | **8.5 mm PASS** |

**The fix**
- `V2MIACLEAR` takes an optional extra margin `m`. Mia's `bunL` passes 2 mm when `M63` is on (`MIA63_CLRM`, default .002).
- The clip only acts on the throwing side, inside the dart band. So the doc 63 look (broad panels, softer valleys) is kept everywhere, and the hair only gives way where the dart passes.
- `TOPS_MIA63` off is unchanged (the clip is called as before).
- The valley values are now knobs (`MIA63_V1`, `MIA63_V2`) for your A/B.

**Don't go to 4 mm.** At `MIA63_CLRM` .004 the test reports −104 mm at test-rig / throw0.42. That's the pseudo-normal sign artifact from doc 53 (a temple vertex), not a real clash. 2 mm stays clear of it. The sign fix proposed in doc 53 would let the margin go higher if ever needed.

**Suggest:** with this, `TOPS_MIA63` can go back to default-on.

## Checks (your branch + this patch, `?v3=1`)

| Test | Result |
|---|---|
| s3-dart-hair, Mia, `TOPS_MIA63=1`, k 0.01, 6 places | **PASS 8.5 mm** (was 7.6 FAIL) |
| Eyes | Texture only: no geometry, no shader. The face sheet is redrawn at build as before |

Please run your full 8A chain (parity, clip, collar) on the merge.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG` (TOPS Vinyl v2), path `doc64/`:
- `r64_eyes_mia_game4.patch`
- `s3-dart-hair-g.js` (the v3 dart test that takes globals via `G='{...}'`)
- this doc

Sheet: `eyes64.jpg`.

Local `director-wip`: `wip/director/64/`.

## Risk

- Eyes: LOW (texture only, one switch).
- Mia margin: LOW (2 mm on the throwing side only).
