# 100 · Two-hand overhead trophy lift, plus Price, Cross and Bunting pushed apart

Director, Mon 30 Nov, for Engine. Brief: Producer 01:04.
1. Littler's lift still isn't held. Both hands should grip, with the trophy above the head, centred, with no gaps. Use the same grip system for every trophy and every pro.
2. Price, Cross and Bunting still read as the same head.

Branch `dir-s4-art`, folder `s4/pros/`.

## ChatGPT verdicts

| | Score |
|---|---|
| Old one-hand lift (doc 95/97) | 5.5 |
| Two-hand lift v1 | 7.8, "several smaller trophies look balanced on his head" |
| **Two-hand lift v2** | **8.7, ship.** "The trophy reads as a supported object rather than something resting on the player's head ... the original producer complaint has been addressed." 13/13 trophies held, no floating |
| Pros at 64pt, same grey shirts (doc 99 r4) | 8.2 |
| **Pros r5** (Price, Cross, Bunting) | **8.6, ship.** "3, 10 and 16 now occupy three different shape/emotion lanes" |

## 1. Why the lift floated, and the fix

**Why it floated: the hands can't physically reach above a Vinyl head.**

| Measurement | Height |
|---|---|
| Shoulder | 1.05 m |
| Upper arm | 0.21 m |
| Forearm | 0.16 m |
| Hands, at the highest | about 1.50 m |
| Top of the head | 1.62 m |

Any two-hand grip therefore put the plinth inside the head. That's why the r1 two-hand lift floated, and why I moved to a one-hand lift in doc 95. I tried tipping the head back (it drops the head top by only about 2 cm) and moving the hands behind the head (they disappear, and the trophy looks balanced on it).

**The fix: a pose-only arm stretch, plus a search.** `pros/lift2h.js` → `TOPS_LIFT2H(T, figure, trophyId, {plate, hair, face})`.

**The rule for every trophy and every pro:**

1. **Fists on both ends of the plinth**, 3.5% up the trophy. The fist centres sit just outside the plinth's half-width (`TOPS_LIFT2H.HALF`, measured from each trophy's shape in doc 97) plus 2.2 cm.
2. **Trophy centred** between the fists, upright.
3. **Clear air above the hair:** the plinth bottom sits at least 7 cm above the head top, plus a hair allowance per style (`TOPS_LIFT2H.HAIR`: quiff 6 cm, mohawk or spiky 9, buzz 1.5, and so on).
4. **Hands forward of the face plane**, so the forearms show beside the face rather than vanishing behind the head.
5. **Arm stretch, this pose only:** the forearm and hand bones are pushed out along the arm. The function picks the smallest stretch that meets rule 3, so each pro gets their own: k = 1.9 to 2.2. Most of the arm is hidden by the head, so it doesn't read as rubbery. ChatGPT: "slightly exaggerated arm length is an acceptable compromise for a clay-toy character". **Call `res.reset()` before using the figure in any other pose.**
6. The arm angles are searched over a small grid (upper-arm spread and lift, forearm bend, forward reach) to land the fists exactly on the plinth ends.

**Checked:**
- Littler with all 13 trophies: clearance 13–24 cm, fist spread within 1 cm of the plinth on 12 of 13.
- All 16 pros with the Sid Waddell trophy: clearance 8–20 cm.
- At phone size.
- The extracted function run in the game page reproduces the renders.

**ChatGPT P3 (later):** on Price, Smith and Aspinall the arms merge into the face silhouette a little. Worth a look when the lift is animated.

**Camera for the card:** yaw 12°, `dist` 6.2, `y` −0.05, `ly` 0.35, fov 32, portrait 1000×1500.

**This replaces** the one-hand pose and the `trophies` grip table in `lift_pose_s4.json` (doc 97). Keep that file only as a fallback. The doc 97 measurements are reused as `TOPS_LIFT2H.HALF`.

## 2. Price, Cross and Bunting

Each now takes a different extreme of shape and expression:

| Pro | Before (r4) | After (r5) |
|---|---|---|
| Price | Shaved, beard, glare | **Widest, squattest head**; narrowed glare, heaviest brow, frown, square black beard |
| Cross | Long head, sandy buzz | **Tallest, narrowest head**; big round close-set eyes, open toothy grin, clean-shaven |
| Bunting | Short hair, closed-eye smile | **Wide round head, brown hair, double chin**; crescent eyes, beaming smile |

ChatGPT checked these three against their nearest neighbours (Aspinall, Smith, Heta, Noppert): all separated.

## Files

| Path | What |
|---|---|
| `pros/lift2h.js` | **The lift**, for Engine to drop in (plinth half-widths, hair allowances and base pose included) |
| `pros/pros_s4.json` | **r5 recipes** (r4, plus Price, Cross and Bunting). Same format |
| `pros/heads/*.webp` | Card heads, r5 |
| `pros/lift2h/<pro>_world.webp` | All 16 pros lifting the World Championship trophy, 1000×1500 |
| `pros/littler_lift.png`, `littler_head.png` | Littler r5 |
| `pros/sheets/` | `lift2h-13-trophies.jpg`, `lift2h-16-pros.jpg`, `lift2h-phone-old-v1-v2.jpg`, `price-cross-bunting-r4-r5.jpg`, `pros-64-blind-sameshirt-r5.jpg` |
| `pros/tools/` | `liftz.js` (the render and search harness), `r5.py` |

## On the rest of the 01:04 note

"Then the eyes pass on the cast and the launch art":
- **Cast eyes pass:** shipped in doc 94.
- **Launch art:** shipped in doc 97. That covers the title splash in portrait and landscape, and the mates' chat image at 1600 wide and square (ChatGPT 8.9–9.4).

If Hayden has notes on either, send them and they're next.
