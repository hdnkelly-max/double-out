# 77 · Engine handoff · the dart grip (aim, hero, title; v2 and v3) and the v2 cap peak

Director (art), Sun 22 Nov. Engine's P1:
- On live 4.26, Hayden's own player holds the dart as a loose open pinch: fingers splayed, the dart hanging off the fingertips. Big Mal looks right in the same aim pose.
- The same pinch shows on v3 in the hero render (Locker, New look card), worst on Ray and Tama.
- Separately, on v2 his cap draws as a brimless flat dome.

**Engine owns the fix.** This doc is the target. The reference patches below implement it behind toggles, so the target is unambiguous and renderable.

## Sheets

| Sheet | What |
|---|---|
| `grip77_v2.jpg` | Live 4.26 (v2). You (Dazza) and Big Mal in the game's aim pose, from the front 3/4 and the thumb side: today vs the doc 77 grip. Plus the hero render, today vs grip + cap peak |
| `grip77_v3.jpg` | rel-v3-r8. All five bases in the aim pose and the hero render (the Locker and New look image), today vs the grip |
| `targets77.jpg` | The targets: `hand_grip_a`, `hand_grip_b`, `hand_fist` (vinyl2 lab) |
| `live77.jpg` | Live 4.26 in a real match vs Big Mal, iPhone width: your face-cam aim, then Big Mal's |

All renders come from the game's own builder and pose code (`makeFigure` → `poseFigure` → `poseDarts`), in the Pub, through my lab harness `lab77.js`.

## Why your hand differs from Big Mal's: it doesn't, it's the camera

I checked the obvious suspects first: your own hand rig, and a pose override on your match figure. Neither is it.

| Check | You (`fpFig`) | Big Mal (`opp`) |
|---|---|---|
| Builder | `makeRigged` → `s3Rigged`, `leonard` rig, `v2fingers` (30 bones) | Same |
| Pose in split view | `poseRigged(fpFig, oa, boardC, !splitOn)`, so `fpv` = false, then `poseDarts` | `poseOpp` → `poseFigure` → `poseDarts` |
| Finger curls in aim, measured in game (index / middle per joint, degrees) | 22 / 23 / 17 and 30 / 28 / 16 | **Identical** (same `PD_RF`) |
| `userData.fpv` | true. It only gates `v2Grip`'s dart-in-fist under clips, not the aim | n/a |

**The real cause:** `PD_RF` and `PD_TH` give the same loose pinch to everyone.
- The curls are index .35, middle .45, ring .9 and pinky 1.0 rad at the base joint (×.8 on the next two), with a thumb that barely moves.
- They were tuned on the old lifelike rig. On the vinyl hands they leave **index and middle almost straight**: a "V" with the dart between thumb and index tips.
- `poseDarts` then seats the barrel at the midpoint of `Index2` and `Thumb3`, which with straight fingers is the fingertips.

**Why Big Mal looks right:** the face cam sees him from the back of the hand, where the curled ring and pinky hide the straight index and middle. It sees **you from the palm side**, where the V and the hanging dart are in full view.

In my lab, Big Mal seen from your camera angle has exactly your V (`grip77_v2.jpg`, row 2, today).

**So fix the shared grip, not your figure.** One change fixes your aim, every opponent, the hero render (the Locker, the New look card, the level-up) and the title portrait. `heroShot` poses with `poseDarts(fig, 0, …)`, the same code. v2 and v3 both go through it.

## The grip target (aim, hero and title; v2 and v3)

It matches `hand_grip_a` / `hand_grip_b`:
- the index hooked round the barrel;
- the middle under it;
- ring and pinky tucked into the palm;
- the thumb pad pressed down on the barrel against the index.

It's a closed, dart-forward hand. No straight fingers, no gaps between them.

**Fingers** (right hand; `rotateX` from the rest pose, + = curl, radians, per joint 1 / 2 / 3):

| Bone | Today (`PD_RF`, aim) | Target (`GRIP77`) |
|---|---|---|
| `RightHandIndex1/2/3` | .35 / .28 / .28 | **.75 / 1.0 / .55**: hooked; the barrel lies in the crook of joint 2 |
| `RightHandMiddle1/2/3` | .45 / .36 / .36 | **1.1 / 1.25 / .8**: under the barrel |
| `RightHandRing1/2/3` | .9 / .72 / .72 | **1.35 / 1.4 / .95**: tucked |
| `RightHandPinky1/2/3` | 1.0 / .8 / .8 | **1.4 / 1.4 / .95**: tucked |

**Thumb** (Euler ZYX from rest, the same form as `PD_TH`):

| Bone | Today | Target (`GRIP77T`) |
|---|---|---|
| `RightHandThumb1` | (-.3, 0, -.5) | **(-.75, 0, -.5)**: swings across onto the barrel; the tip doesn't point out like a thumbs-up |
| `RightHandThumb2` | (.3, 0, 0) | **(.5, 0, 0)** |
| `RightHandThumb3` | (.2, 0, 0) | **(.4, 0, 0)**: the pad presses down |

**The barrel and the shaft:**
- **The barrel sits inside the hook**, at the midpoint between the `Index2`–`Index3` midpoint and `Thumb3`, plus `palm × .008` as today. Today it sits midway between `Index2` and `Thumb3`, which is off the fingertips.
- **The shaft direction is unchanged:** along the aim (`P.dart` pitch toward the board, plus `v2DartPitch` on v2), point to the board, flights back toward the eye line. The release keeps its current timing.

**Release:** unchanged in feel.
- v2: the grip blends to `V2OPEN` with `vo` as today.
- v3 (r8's r19 fist): the grip eases 22% as the dart leaves, as today.

**Where it applies:** every `poseDarts` call. That covers the aim, pull and throw (before release) for you and every opponent, the hero render (Locker, New look card, level-up reward), the title portrait (`TOPS_HERO8` uses the same hero render) and the creator preview's dart idle.

## The v2 cap

**Today** (`game4.js`, the `L.cap` block in the v2 head):
- The crown is a hemisphere at 1.08× the head.
- The "bill" is a 0.2-radius half-disc set at **−0.95 R behind the head**, rotated π. It sits mostly inside the dome, so from the front the cap is a **brimless dome**, with a sliver at the back.

**Target** (it's a peaked cap, like v3's Dazza and the s3 v1 cap):
- **A front peak at the rim:** a half-disc on the face side (+z in the v2 head space; the front half of a cylinder, theta −π/2 to π/2).
- **Size:** 0.72× the crown radius either side, 0.56× deep, 0.03 thick.
- **Position:** at y +.05 (the crown rim), z +0.9 R, **tilted 0.28 rad down**.
- **Colour:** the cap's own (Dazza red, or `capC` / shirt for players).
- **The button on top:** keep it.
- **It must not cover the eyes at the face cam.** At this tilt it shades the brow line only (`grip77_v2.jpg`, hero target).

## Reference patches (toggles; Engine to own)

| Patch | Base | Notes |
|---|---|---|
| `r77_grip_cap_game4.patch` | **live 4.26 @ c6ca822** | Applies clean |
| `r77_grip_cap_game4_r8.patch` | **rel-v3-r8 @ 168b507** | Applies clean. It keeps r19's release fist |

**Switches:**
- `TOPS_GRIP77=0`: today's pinch.
- `TOPS_CAP77=0`: today's cap.

Both are **on in the reference**, so you can see the target. Pick your own default when you ship.

**What they change:**
- `GRIP77` / `GRIP77T` constants;
- the finger and thumb loops in `poseDarts`;
- the barrel seat;
- the v2 cap's bill line.

No other code path. The left hand (spares) is untouched.

## Checks

| Test | Result |
|---|---|
| Lab: you, Big Mal, and 5 v3 bases × aim (2 angles) and hero, today vs target | `grip77_*.jpg`. The grip closes on every figure; the dart sits in the hook |
| `s3-dart-hair` (v3, dart vs hair/beard/cap/hoops, 8 mm margin), grip on vs off | **PASS both ways**, 17,312 samples each. **Grip on:** closest Mia 39.2 mm, Dazza 39.3, Big Mal 45.7. **Off (today):** Mia 17.9, Big Mal 18.1, Dazza 22. The dart sits inside the hand now, so it clears the hair by about twice as much |
| Page errors | 0 |

**Please run on your side:**
- `s3-clip-game` (the fist is fuller near the chin in the aim);
- `s3-v2-clear`;
- a face-cam capture of aim → release for all five, plus Big Mal and the pros.

The aim margin to watch is Ray's glasses and Mia's hoop.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc77/`:
- this doc
- the two patches
- `lab77.js` (lab renders), `probe77.js` (the in-match capture)

Sheets: `grip77_v2.jpg`, `grip77_v3.jpg`, `targets77.jpg`, `live77.jpg`.

Local `director-wip`: `wip/director/77/`.
