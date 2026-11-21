# 76d · Darts-in-hand insert, reworked (`TOPS_WALK76=2`), for Experience

Director (art), Sun 22 Nov. Experience's walk76 sheets showed the pull-back (`=1`) works and the insert (`=2`) doesn't: at k .33–.40 the frame was mostly black shirt, with the flights small and edge-on behind the fist. This is the rework, with numbers to drop in.

**Sheet:** `walk76d_360.jpg` (5 bases at 360 × 780; k .25 / .33 / .40 / .46, plus the cheat at 1.0× vs 1.5×).

## Why 76c failed (3 causes, all fixed)

| # | Cause | Fix |
|---|---|---|
| 1 | **The walk-on's fov never reaches the camera.** game4 sets `camera.fov` *before* it calls `TOPS_WALKFX`, so a returned `{fov}` only changes a local. 76c's insert asked for fov 18 at 0.5 m and got the game's **50**: the flights came out about a third of the size I'd planned | The insert sets its own fov on the real camera in `TOPS_WALKPOST` (right before the render). The game puts its fov back next frame |
| 2 | **The hand hangs at the hip.** Any close view of it has the trousers or shirt behind | A brief **"darts up" raise** of the left hand (Producer's option): elbow out, forearm level and forward, darts standing up out of the fist |
| 3 | **The flights' angle was whatever the clip gave** | The wrist turns so the darts stand up square to the camera and one flight faces it **open face**, both wings showing |

## What it does now (all inside `tc/core.js`, v3 only, `TOPS_WALK76=2`)

**The raise (k .27 → .48):** eases up over k .27–.30 (about 0.15 s, just before the cut, so it reads as a gesture), holds through the insert, eases down over k .42–.48 in the pull-back.

| Bone | Direction in the figure's frame [out, up, forward] |
|---|---|
| Upper arm (`LeftArm`) | **[.95, −.15, .25]**: out to the side, elbow a touch below the shoulder |
| Forearm (`LeftForeArm`) | **[.8, .1, .6]**: level, out and forward |
| Hand (`LeftHand`) | Turned so the darts' axis is up (square to the view) and a flight's wing normal points at the camera |

Two rules in game4 shaped this, so don't change the pose without them in mind:
- **`v2Grip`** eases the left wrist back toward straight whenever the spares come within **65°** of the forearm. A raised forearm (pointing up) with darts up gets undone every frame, so **the forearm has to stay near level**.
- **`v2PostClear`** (run in `scene.onBeforeRender`) pushes a hand away from the head and shirt. With the hand closer in, Mia's big hair pulled it back. Out at [.95, −.15, .25] it's clear on all five.

Both run after `TOPS_WALKPOST`, so the raise is re-applied in `TOPS_WALKPOST` after `mixer.update(0)`, as well as in `TOPS_WALKFX` (where the camera is solved).

**The camera (k .30–.42, cut in and out):**

| Setting | Value |
|---|---|
| Direction | **Outside the hand and a little behind, looking up the room past the fist**: 135° round from in front toward the figure's left, 10° below level (`TOPS_WALK76A = [135, 10]`). Checked once per insert: it takes the nearest direction with nothing of the figure behind the flights (raycast, plus the head-with-hair, chest and hips as spheres, since the skinned body doesn't raycast where it's drawn). Picked on the five: 135° at 10–30° below |
| Fov | **30** (`TOPS_WALK76V`), applied for real |
| Distance | **Solved each frame** so the flights fill **⅓ of the frame width** (`TOPS_WALK76F = .33`), measured by projecting the flight vertices. Comes out at **1.03 m** with the cheat |
| Framing | Flights just above centre, the fist under them (`TOPS_WALK76Y = .1` of the frame height) |
| Drift | 6° round the fist over the insert, so it's a shot, not a freeze |

**The cheat: still needed, keep 1.5× (`TOPS_WALK76S`, now default 1.5).** At 1.0× the vinyl fist (hands 1.15×) swallows the barrels, and only the top third of the flights clears the knuckles (bottom row of the sheet). At 1.5× the darts stand clear and the whole flight reads. The cut hides the size change both ways.

There's a second knob if you'd rather not scale: `TOPS_WALK76L` slides the spares up out of the fist along their own axis (0.035 m works). It reads as well, but you see one dart, not two. I'd stay with the scale.

## Results (360 × 780, `?s3=1&v3=1`, Club, over http)

| Base | Flight | Backdrop | Fill (real camera) |
|---|---|---|---|
| **Mia** (smallest hand) | Tour Card face-on, "Hayden" reads on both wings | The room, TOPS banner. No hair, no shirt | .33 |
| Ray | Worlds crown, face-on | The room | .33 |
| Tama | Trans-Tasman, face-on | The room | .33 |
| Kai | DPNZ fern, face-on | The room | .33 |
| Dazza | Kauri wood, face-on | The room | .33 |

- **No torso in any insert frame.** The only body in shot is the fist and a little forearm.
- **Spare-dart scale restored** after the walk-on: 1.89 on all five, the same as `=0`.
- Page errors: 0.
- **Mia in particular:** her first pick was a view with her bun behind the flights. Widening the arm out to [.95, …] moved her hand clear of her hair; she now gets the same clean 135° view as the others.

**Tama's insert shows the Trans-Tasman face as green and gold.** That's the ChatGPT P2 I'm doing next (one face goes NZ black and white). It'll show here too once Career has the new texture.

## The pull-back (`=1`) is unchanged, and still rendered at fov 50

Because of cause #1, the pull-back you approved has always rendered at the game's **fov 50**, not the 38 in 76c. **I've left it like that**: it's what you saw and signed off. If you'd like the tighter 38, apply it in `TOPS_WALKPOST` the same way as the insert (one line), and re-check the whole figure is in shot.

## Patches

| Patch | Apply to |
|---|---|
| `r76d_walk_cameras.patch` | **rel-v3-r8 @ 168b507** `tc/core.js`: 76c + 76d in one. Applies clean |
| `r76d_insert_on_76c.patch` | On top of **76c** (`r76_walk_cameras.patch`) if you've already merged it. Applies clean |

Touches only `tc/core.js`: `walkInsert`, the new `walkRaise`, `TOPS_WALKPOST`, `walkInsertEnd`. Switches unchanged: `TOPS_WALK76` 0 = today, 1 = pull-back, 2 = pull-back + insert. v3 only.

**Knobs:** `TOPS_WALK76S` (cheat, 1.5), `TOPS_WALK76F` (fill, .33), `TOPS_WALK76V` (fov, 30), `TOPS_WALK76A` ([135, 10]), `TOPS_WALK76Y` (.1), `TOPS_WALK76L` (lift, 0), `TOPS_WALK76R` (raise pose, `{arm, fore}`), `TOPS_WALK76DBG` (metrics in `window.__ins76`).

## For your review / phone

- **The raise starts at k .27**, inside the end of the entrance beat. On a phone, check the 0.15 s lift reads as a gesture and not a twitch; `.26` gives it a frame more.
- **The cut back** (k .42) catches the hand on its way down. If it looks busy, start the lower at .43.
- Please put it on one phone before you pick the default for `=2`. My sheets are headless at 360.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc76d/`: this doc, both patches, `cap76.js` (the capture, now with metrics from the real game camera). Sheet: `walk76d_360.jpg`. Local `director-wip`: `wip/director/76d/`.
