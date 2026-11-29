# 95 · Real pros rebuilt with the face kit, plus the Littler trophy lift

Director, Sun 29 Nov, for Engine. This is item 12 on the S4 priority list (second half). Pros stay behind `?s3pros=1`. Branch `dir-s4-art`, folder `s4/pros/`.

Hayden on Littler r1 (doc 90): "not good enough". It had three faults:
- a generic face;
- the trophy floating above his hands;
- the plaque reading "H. KELLY".

All three are fixed, and the other 15 pros were rebuilt on the same kit.

## ChatGPT verdict

| | R1 | R2 |
|---|---|---|
| Pro cast recognisability | 7.6 | **8.4** |
| Littler | 7.2 | **8.3** |
| Trophy lift | 8.4 | **9.0** |
| Respectful caricature | 8.5 | **9.0** |
| **Overall** | | **8.6, approved** |

- ChatGPT: "The Smith/Dobey/Humphries lookalike group is sufficiently separated". On the lift: "now reads as a proper celebration ... the plaque reads WORLD CHAMPION / L. LITTLER".
- Its one P3 (Smith's brows slightly too heavy) is applied.
- Left as they are: Cross and Clayton are "slightly generic", which ChatGPT said to accept for now.

**Sheets** (`s4/pros/sheets/`):
- `pros-kit-before-after.jpg`;
- `pros-kit-front-34.jpg`;
- `littler-lift-r2.jpg`.

They are also on the Review Board as `#pros-r2-ba`, `#pros-r2-views` and `#pros-r2-lift`.

## 1. Policy change: the kit is now allowed on real pros

**This reverses doc 89 section 5 and doc 94 section 2** ("the kit is never applied to real-name pros"). That rule was mine, not Hayden's, and it is why Littler looked generic.

The new rule is caricature only:
- **Allowed:** widely known public traits, such as build, hair, beard, glasses, age and broad face shape.
- **Not allowed:** tattoos, sponsor marks, real kit designs or photo matching. Colours only.
- ChatGPT checked each face for anything mean-spirited. It flagged Barneveld's flat skull, Noppert's nose and Heta's compression in R1; all three were fixed in R2.

**Producer, please confirm with Hayden: using real players' likenesses in a public release normally needs image-rights permission.** The flag already keeps them out of launch (Hayden 10:32: "a patch after launch"), so the question can wait until that patch.

## 2. The 16 recipes (`s4/pros/pros_s4.json`)

Each entry holds:
- `look`: the S3PRO recipe with any hair or face change;
- `facex`: the doc 94 kit, including the eye pass;
- `headS`: the head bone scale (x, y);
- `face`: the resting mouth and brows.

| Pro | Read |
|---|---|
| Littler | Round full face, wide jaw, light stubble, swept dark hair, big grin. Purple with the yellow sweep |
| van Gerwen | Bald egg head, goatee, big grin, ears out |
| Humphries | Longer face, beard, friendly smile |
| Price | Square jaw, heavy brows, full beard, stern |
| Anderson | Swept pale-blond hair, long fuller face, blue squint |
| van Barneveld | Taller bald-top head (horseshoe), heavy dark frames |
| Taylor | Grey, double chin, small eyes, smirk |
| Wright | Spiky green crest, long face, wide grin |
| Smith | Heaviest square jaw, heavy brows, frown |
| Aspinall | Round, beard, restrained smile |
| Cross | Buzz cut, long narrow head, ears out |
| Clayton | Buzz cut, heart face, hooked nose, stubble |
| Bunting | Double chin, crescent smiling eyes, big smile |
| Heta | Square, bead eyes, goatee, grin |
| Noppert | Long face, pale hair, ears out, flat mouth |
| Dobey | Round face, stubble, smile |

Card heads: `s4/pros/heads/<id>.webp` (480×520). The recipe generator is `tools/pros99.py`.

**Engine port:**
1. Load `pros_s4.json` in place of the `S3PRO` block, or ship it as `s3/pros/pros.json`.
2. Give pros the same `facex` path as the cast (doc 94 section 3, `v3face`).
3. Use the head bone scale from `headS`.
4. Add every `facex` key to the face cache key.

## 3. Trophy lift (`s4/pros/lift_pose_s4.json`)

**Why it floated.** Vinyl arms can't reach above the big head. The r1 pose put the trophy base on top of a fist with an offset, so nothing held it.

**Fix: a one-hand raise with the fist round the stem.**
- The other hand is a fist pump.
- The trophy is moved out from the face and tilted out about 10°.
- The camera comes from the trophy side (yaw 20).

| Setting | Value | Meaning |
|---|---|---|
| `grip` | `0.32` | Stem height ÷ trophy height, so the fist sits on the neck between plinth and bowl |
| `prop.dx` | `0.05` | Moves the trophy out from the face |
| `prop.rz` | `-0.17` | Tilts the trophy out |

**Only `sid_waddell` is tuned.**
- **Engine, please check the in-game trophy card (doc 87).** It used the r1 pose, where every trophy has grip 0.02 on one hand, so player cards may float in the same way.
- **Each trophy needs its own stem fraction.** You can read it off its lathe profile in `trophies.js`: the narrowest point between the plinth and the bowl.
- I can do this pass if Engine prefers.

**Plaque.** The plaque shows the winner's name. "H. KELLY" was a hard-coded placeholder in my render script, and is now `sp.plate`. In game it is the player's name, or the pro's on a pro card.

**ChatGPT P3:** the trophy handle sits close to Littler's hair. Check the clearance once the lift is animated.

## 4. Files

| Path | What |
|---|---|
| `pros/pros_s4.json` | 16 pro recipes (look, facex, headS, face) |
| `pros/heads/*.webp` | Card heads, card camera (head93) |
| `pros/littler_head.png`, `littler_lift.png` | Littler r2 renders (they replace r1) |
| `pros/lift_pose_s4.json` | Stem-grip lift pose |
| `pros/sheets/` | Review sheets |
| `pros/tools/` | `pros99.py`, `liftp.js` (lift render with `plate`), `lift5.json` |

`littler_s4.json` (doc 90) is superseded by the `littler` entry in `pros_s4.json`.
