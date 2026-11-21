# 65 · Engine handoff · nose + mouth vs the poster (`TOPS_NOSE65`, `TOPS_MOUTH65`, v3 only)

Director (art), Sun 22 Nov.

Producer's ask:
- **Nose.** The poster nose is clear, round and bulbous, with its own highlight and a soft shadow under it. In game Kai's, Ray's, Mia's and Dazza's noses nearly vanish into the face at 390; only Tama's reads.
- **Mouth.** Check it against the poster: tooth shape and the dark mouth interior.

**Patch:** `r65_nose_mouth_game4.patch` against **your `eng-skin52` @ 91473b5 with the doc 64 patch applied** (doc 64 is being ported, so this sits on top of it). It's small: 16 lines changed.

**Sheet:** `sheet65.jpg`. One row per base: poster crop, then 8A vs 65 at front close-up, 3/4, mouth close-up and the 390 face cam. In game on your branch, `?v3=1`, 8A defaults on, doc 64 eyes on.

## 1. Nose (`TOPS_NOSE65`, default on under v3; `=0` gives 8A)

Why it vanished: the nose ball is the skin material with the same colour as the face, and the env-only light gives a sphere almost no shading. So it had no edge to read by at 390.

| | 8A | Doc 65 |
|---|---|---|
| Size | `0.058 × L.nose` ball | **+16%** (`k` 1.16), slightly deeper and taller (×1.08 / ×1.04), so it's rounder and more bulbous |
| Position | | **7 mm forward, 4 mm down**: it sits proud of the cheeks the way the poster's does |
| Form | none (flat skin colour) | **Shading baked into vertex colours**: darker underneath (down to 30%), a bright cap high on the front (+50%). Values are strong on purpose: your skin tone map squeezes vertex shading to about a third |
| Material | the face's skin | **Its own clone**: roughness ×0.62, clearcoat +.25, env ×1.3, so it catches its own highlight. A touch rosier (12% toward #d8604e), like the poster's |
| Shadow under it | none | **Painted on the face sheet**: a soft under-nose shadow plus a faint occlusion ring around the nose base |

Program: the clone gets its own `customProgramCacheKey` (`|nose65`). Without it, the clone reuses the skin program built without vertex colours and the shading doesn't show. One extra program total, not per figure.

**Knobs:** `TOPS_NOSE65P = {k, fw, gl, v0}` (size, forward offset, gloss/rose strength, underside darkness), for ChatGPT A/B without a rebuild.

**Read at 390:** the nose now reads on Kai, Ray, Mia and Dazza: a rounded ball with a lit top and a dark underside, and a shadow on the lip. Tama's still reads and is now more defined.

**Watch:** Tama's nose goes quite red in close-up (darker base skin + the rose tint). If ChatGPT flags it, `TOPS_NOSE65P.gl` .6 for Tama only, or I'll scale the tint by skin lightness.

## 2. Mouth (`TOPS_MOUTH65`, default on under v3; `=0` gives 8A)

Against the poster: the poster is a big bright upper row with distinct tooth shapes, a dark interior under it and a visible pink tongue. 8A was almost all white with a very thin dark line and only two faint incisor lines.

| | 8A | Doc 65 |
|---|---|---|
| Interior | #34090c | **#1e0608**, near-black red: reads as depth, not a red slot |
| Teeth | 66% of the opening | **60%**: still dominant, but a real dark band now shows under them |
| Tooth shapes | 3 faint lines (.28 alpha), short | **5 separators** (.42 alpha, 3 px), running down near the tooth edge: individual teeth read at close range, a soft row at 390 |
| Tongue | wide warm band (0.85 × mouth width) | **Narrower (0.62) and set lower**, a warmer pink (#c94e58 → #a1363f → #5e1620), so it reads as a tongue under the dark gap, not a red lip band |

Unchanged: mouth shape, width, smile, corners (r16 to r18), and the per-character grin width.

## Checks (your branch + doc 64 + this patch, `?v3=1`)

| Test | Result |
|---|---|
| Dart path vs the grown nose: `s3-dart-hair-g.js`, all 5 bases, k 0.01, 6 places, nose counted as a keep-out mesh (`TOPS_NOSETEST=1`, see below) | **PASS**, 10,820 samples. **Nose never within 60 mm** (the test's search radius) in any pose. Closest overall is unchanged: Mia 8.5 mm (hair), Dazza 22.2 (beard). Same numbers with the knobs off |
| Tag check | Confirmed the nose mesh is in the test set for all 5 bases |
| Cost | +1 shader program (shared), vertex colours on one 20×14 sphere per figure. Face sheet: a few extra canvas strokes at build. No runtime change |

**Test hook:** `TOPS_NOSETEST=1` tags the nose as a keep-out mesh, so `s3-dart-hair` measures it like a cap. Off by default, no effect in play. Run it like:

```
G='{"TOPS_NOSETEST":1,"TOPS_NOSE65":1,"TOPS_MOUTH65":1,"TOPS_MIA63":1}' node tests/s3-dart-hair-g.js <build> ray,kai,tama,mia,dazza 0.01
```

Please run your full 8A chain (parity, clip, collar) on the merge.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG` (TOPS Vinyl v2), path `doc65/`:
- `r65_nose_mouth_game4.patch`
- this doc

Sheet: `sheet65.jpg`. Dart test: `doc64/s3-dart-hair-g.js` (unchanged).

Local `director-wip`: `wip/director/65/` (pushes once push access is granted).

## Risk

LOW. Nose: one mesh, one material clone, one switch. Mouth: face-sheet texture only, one switch.
