# 94 · Face kit for the character builder (plus the score bug family)

Director, Sun 29 Nov, for Engine (builder) and Experience (match screen). Everything stays behind `?s4=1`. Branch `dir-s4-art`.

**Owning the miss.** Doc 92 and its "9.2" for the faces were wrong for Hayden's purpose. Brows, age lines and stubble live inside the same head, eyes, nose and mouth, so on a phone the 50 still read as one figure with different hair. The ChatGPT test was too soft. This round uses a grey-shirt, shuffled 64 px test, so shirt colour can't help, and it scored today's cast at **4.7/10**.

| Section | What |
|---|---|
| 1 | Face kit (new): head, eyes, lids, nose, mouth, ears, cheeks, freckles, scars, glasses frames |
| 2 | Recipes for the 20 review players, and how to assign the other 30 |
| 3 | Engine port: the prototype changes to the rig |
| 4 | Score bug family r2 (Hayden: retire the chalkboard) |

## ChatGPT verdict (faces)

| Round | Today (A) | Face kit (B) | Notes |
|---|---|---|---|
| R1 | 5.4 | 7.6 | Right system. Some heads "look like someone sat on them" (wide heads too far). Too many big-eye faces. Three twin pairs. |
| R2 (grey shirts) | 4.7 | 8.1 | Twin pairs gone. Four faces still under 8. |
| **R3 (grey shirts, plus 3/4)** | 4.7 | **8.5, approved** | 3/4 view **8.4**. "Lock the recipes and hand the face kit to Engine." |

R3 breakdown: facial diversity 8.9, individual personality 8.8, Vinyl consistency 8.3. ChatGPT picked Deano as the quality benchmark: "exaggerated but still belong together".

Sheets are in `s4/cast/facekit/sheets/`:
- `facekit-64px-grey.jpg`: the test;
- `facekit-front-34.jpg`;
- `facekit-before-after.jpg`;
- `facekit-vocabulary.jpg`: every option on one face.

They are also on the Review Board as `#kit-r3-64`, `#kit-r3-views` and `#kit-r3-ba`.

## 1. The face kit

**These are real rig changes, not paint-overs.** Every option below is rendered by the v3 rig with the prototype patch in section 3. Presets live in `s4/builder/facekit_presets.json`.

### Head shape

Head shape changes the head mesh (`v3HeadPoint`) plus the head bone scale. Only the lower face deforms, so the hair keeps fitting.

| Option | Mesh (`hs`) | Head scale | Note |
|---|---|---|---|
| round | `round 1` | [1.06, 0.95] | Fuller lower face, shorter |
| long | `long 0.7` | [0.90, 1.17] | The egg; the biggest single read |
| square | `sq 1` | – | Wide flat jaw |
| heart | `heart 1` | – | Narrow pointed chin |
| wide | `wide 1.1, sq 0.5` | [1.07, 0.98] | **Use sparingly.** ChatGPT flagged the "melted" look. Not on players who already have a big head or a beard. |
| double | `round 0.6, dchin 1`, cheek 1.5 | [1.04, 0.97] | Jowl bulge plus a painted chin crease |

### Eyes, lids and nose

| Option | Values |
|---|---|
| Eye size | big `eyeS 1.24` · small `0.56` |
| Eye spacing | wide-set `eyeDx 1.14` · close-set `0.80` |
| Almond eyes | `eyeH 0.72`, `eyeW 1.06` |
| Lids | open · sleepy `lidT 0.42` · squint `lidT 0.2, lidB 0.45` · wide `eyeH 1.08` |
| Nose (`nt`, scales the 3D nose ball) | button 0.62 · broad x1.6 · long y1.5 · hooked (y1.3, tilted, plus a bridge bump) · bulb 1.4 |

**Rules:**
- Big eyes go on **at most 1 in 6** players. Too many "wide-eyed mascots" was R1's main problem.
- Eye height for big eyes is ×0.74 to 0.9, so they stay oval, not saucers.

### Mouth: resting expression

| Option | Setting |
|---|---|
| grin | `grin` |
| gap tooth | `grin` plus `gap 1` |
| big smile | `beam` |
| smile | `smile` |
| smirk | `smirk` |
| flat | `flat` |
| frown | `frown` |

**Rules:**
- Grin, gap tooth and big smile get mouth width 1.0 to 1.2. Keep them under 1.25: ChatGPT said "permanently mid-animation" above that.
- Save the widest mouths for celebrations.

### Extras

| Extra | Values | How much it counts |
|---|---|---|
| Ears | `earK` 0.85–1.4 (size), `earOut` 0–0.7 rad (stick-out) | Strong in 3/4 |
| Cheeks | `cheek` 1–1.9 (puff), `cheekW` 0.9–1.4 | Medium |
| Freckles | `freck` 0–1.2 | Low at 64 px |
| Blush | `blush` 0–1 | Low at 64 px |
| Scar | `scar` ±1: a pale line through the brow and the cheek, skipping the eye | Low at 64 px |
| Glasses frames | `gl.c` colour, `t` rim weight 0.45–2.2, `w` and `h` lens size, `sq` square, `metal` | Medium |

ChatGPT: freckles, blush and scars are personality, not recognition; it scored them P3. Glasses split the "dark hair + glasses" group: thick black round (Kev), red square (Lisa), tortoiseshell (Mia), gold wire (Aunty Rua, Anika, Nev), heavy black square (Ricky).

## 2. Recipes

`s4/cast/facekit/recipes20.json` holds each of the 20 review players: the recipe plus the exact `facex`, head scale and resting face. Examples:

| Player | Head | Eyes / lids | Nose | Mouth | Extras |
|---|---|---|---|---|---|
| Big Mal | square (+wide 0.3) | small, sleepy | broad | flat | |
| Pete the Plumber | double | small, squint | bulb | big smile | freckles, blush |
| Deano Marsh | round | close-set, squint | bulb | smirk | big stick-out ears |
| Kev Marsh | long | close-set | long | smile | big ears, thick black round frames |
| Mo Abdullah | square | almond | hooked | frown | tight beard |
| Tia Fonoti | heart (taper 0.8) | big, eye height 0.9 | button | big smile | freckles, blush, cheeks 1.65 |
| Nev Doherty | long + heart | small | hooked (short) | smile | biggest ears, gold wire frames |
| Bill "Colonel" Hendry | square, tall | small, sleepy | long | frown | big ears |

**The other 30 (Engine or Director, before the cast ships).** Assign with the same rule the 20 pass:
1. No two players in the same hair style and colour share a head **and** an eye recipe.
2. Big eyes at most 1 in 6.
3. Wide heads at most 1 in 10.
4. Rerun the grey-shirt 64 px shuffle on all 50, and the 3/4 view.

ChatGPT made the 50-player and in-match camera check the remaining QA item.

**Player creator.** Add the following, all free, next to the doc 92 Brows, Age and Facial hair options:
- Head (6), Eyes (5), Lids (4), Nose (5), Mouth (7);
- sliders for ears and cheeks;
- toggles for freckles, blush and scar;
- a glasses frame picker.

**Real pros.** Recipe-only, as in doc 89. The kit is never applied to real-name pros.

## 3. Engine port (`s4/builder/builder94-facekit-proto.py`)

The prototype is 17 small find-and-replace patches (13 kit plus 4 eye-style patches, see section 5) on the doc 92 build, each commented. To port them:

1. **Eyes:** `V3EYE` dx/rx/ry/v become per-figure. The prototype reads `window.__FK`, set before each build. **The real version must read them from the figure's `v3face`**, in all four places that use them: the face sheet, `v3EyeOnHead`, the eye roughness map and the glasses lens size.
2. **Head:** `v3HeadPoint` takes `FP.hs` (lower face only). The double chin is a radial bulge, plus a painted crease on the face sheet. Head scale is the head bone's scale (x, y).
3. **Nose:** the doc 65 nose ellipsoid takes an `nt` size, offset and tilt. Hooked adds a bridge ball, using the **skin** material: the nose material uses vertex colours and renders black without them.
4. **Lids:** resting `lidT` and `lidB` fold into the eye's existing squint and lower-lid inputs. Mood lids still win when they are bigger.
5. **Mouth:** resting mouths use the existing moods (doc 60). `gap` paints a dark tooth gap on the open grin.
6. **Ears:** `earOut` adds to the ear yaw.
7. **Glasses:**
   - `gl` sets frame colour, rim weight, lens size and square;
   - a square frame is a 4-segment torus rotated **in the geometry**, so non-uniform lens scale keeps it square.
8. **Face sheet:** freckles, blush and scar paint after the age lines, before the mouth.

**Cache:** the face texture cache key must include all new keys.

**Default face:** the default face (no kit keys) renders exactly as today.

**Card camera.** The 20 were shot with the card camera 7 cm lower (`head93.json`: y −0.09, look −0.09, yaw −10). That shows the mouth and jaw that the doc 92 camera half hides behind the nose and collar. Use it for player cards.

## 4. Score bug family r2 (`s4/stage/bug/score-bug.html`)

Hayden, via Producer 20:45: "I don't like the chalkboard look but the other one is good." The chalkboard is retired, along with the LED club board and the livestream rows. **All six are now one TV-broadcast component: the World Championship layout.** Each level changes only colour, trim, title and the thrower cell.

| # | Level | Skin |
|---|---|---|
| 1 | Pub | Flat charcoal, no trim, no sheen, plain white thrower cell, legs only |
| 2 | Club | Navy, thin pewter edge, pale-blue cell |
| 3 | Regionals | Deep teal, silver trim and title rules, silver cell, LIVE dot |
| 4 | Trans-Tasman | Near-black and silver, NZ/AUS team stripes and codes, silver cell |
| 5 | Tour | TOPS oxblood and red, roundel mark, red cell, sets appear, faint sheen |
| 6 | Palace | Black and gold, Cinzel title, gold cell, slow sheen (unchanged, locked at 9.6) |

**Build.** It is one component in CSS variables. A level skin is about 15 values (`.l1`–`.l6` in the file), so Experience folds it into the match-screen redesign as **one bug plus six themes**.

**Same data every level:** names, remaining, legs (sets from the Tour up), averages, thrower, checkout route, format. Size stays 390 × 118.

**Header:** the match header line reads the same state as the bug.

**ChatGPT: family 9.4.** "Reads as one broadcast product that matures as you climb"; "plain but not cheap".

| Bug | Score |
|---|---|
| Pub | 9.1 |
| Club | 9.0 |
| Regionals | 8.8, then fixed (brighter silver rules, lighter silver cell, bigger LIVE cue, as asked) |
| Trans-Tasman | 9.3 |
| Tour | 9.4 |
| Palace | 9.7 |

The old ladder is kept in `bug/r1-retired/` for reference only. Sheet: `s4/stage/sheets/score-bug-family-r2.jpg`. Review Board: `#bug2-a`, `#bug2-b`.

**Hand-off.** Experience owns placement in the redesigned match screen.

## 5. Eye pass r4 (Producer 21:07: "the eyes are still the same style on everyone")

The kit r3 eyes varied in size, spacing and lids, but every player still had the same white-iris-pupil eye. This pass changes the eye itself.

| New option | Values | Used on |
|---|---|---|
| Eye style | `normal` · `bead` (dark glossy toy eye, no white) · `crescent` (smiling closed arc) | Bead: Big Mal, Sione, Colonel, Tama. Crescent: Pete, Aunty Rua, Dale |
| Iris colour | brown, dark, hazel, green, blue, grey (`iris`) | Everyone; blue and green only where they help a pair split |
| Tilt | `eyeTilt` -0.3 to +0.3 rad (+ = outer corner up) | Shazza, Lisa, Ricky up; Deano, Colonel, Aunty Rua down |
| Lid line weight | `lidW` 0.7 to 1.45 | Heavy liner on Shazza, Lisa, Tia; thin on Kev, Colonel |
| Iris size | `irisK` 0.8 to 1.0 | Smaller irises (more white) on Jonno, Gaz, Kev, Rangi, Nev |

**ChatGPT (grey shirts, 64 px shuffle plus 3/4):** eyes 6.8 (kit r3) to **8.8**, approved. Its round-4 polish was applied: Gaz iris 0.8, Tia lid 0.12 and eye height 0.84, Ricky liner 1.15.

**Rules for the other 30:**
- Bead and crescent together on at most 1 in 4 players. They are the strongest reads, so they stop working if they get common.
- Never put crescent on a player whose resting mouth is a frown.
- Iris colour is a tiebreaker, not a recognition tool: at 64 px only blue and green read.

**Engine checks before the builder ships (ChatGPT):**
1. **Crescent and bead are resting styles.** Crescent must open to the normal eye for negative moods (miss, bust, loss); bead needs blink and gaze.
2. Check the eye texture never clips the lids or brows at the extreme tilts.
3. Check heavy liner against glasses frames (Lisa, Ricky) so the two lines don't merge.
4. Check the 3/4 view and the match camera, not only the card camera.

**Files:**
- `builder/builder94-facekit-proto.py` now has all 17 patches. The eye-style one adds `V3IRIS` and the bead and crescent branches in `v3Eye64`.
- `builder/facekit_presets.json` adds `eyeStyle`, `iris` and `eyeSliders`.
- `cast/facekit/recipes20.json` adds `recipe.eye` and the full `facex` per player.
- Sheets: `cast/facekit/sheets/eyes-r4-before-after.jpg`, `eyes-r4-front-34.jpg`, `eyes-r4-64px-grey.jpg`.

**Player creator:** add Eye style (3), Iris (6) and sliders for tilt, liner and iris size next to the section 2 options.
