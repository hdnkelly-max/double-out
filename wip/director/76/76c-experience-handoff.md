# 76c · Walk-on cameras for v3: patch to `tc/core.js`, for Experience to own and ship (`TOPS_WALK76`)

Director (art), Sun 22 Nov. Producer agreed all three doc 76b fixes. I've written both camera branches because Experience is on the New look rebuild. **Experience owns it from here:** review, merge, ship. Engine is checking the `anims.glb` preload, including on live 4.26.

**Patch:** `r76_walk_cameras.patch` against **rel-v3-r8 @ 168b507** `tc/core.js`.
- It applies clean. `tc/core.js` is the same on car-prestige.
- It adds about 30 lines and touches only the walk-on.

## Switches

| `TOPS_WALK76` (or `?walk76=`) | What you get |
|---|---|
| unset / 0 | **Today's walk-on, exactly** |
| **1** | **The pull-back tracking camera** |
| **2** | The pull-back **plus the darts-in-hand insert** |

It's **v3 only**: `walk76()` returns 0 unless `TOPS_V3FLAG === true`, so v2 is untouched whatever the switch says. The default is off; you choose the default when you ship.

## What it does

**1 · Pull-back (k .29–.5, the tracking beat).** Today's tracking camera, moved back:

| Setting | Value |
|---|---|
| Distance | The same direction from its target, at **2.3×** |
| Eye height | **1.25 m** |
| Look-at height | **1.15 m** |
| Field of view | **38** |

It shows the whole figure walking through the crowd. Today's shot sits inside the v3 head (the camera was set for the old rig, and v3 heads are about twice the size).

**2 · Darts-in-hand insert (k .30–.42, about 0.55 s, cut in and cut out).** It takes its time from the start of the tracking beat, so the walk-on stays 4.8 s. `walkInsert()` works like this:
- **Target:** the flights of your two spare darts (the `ShapeGeometry` meshes under `B.LeftHand` children with `userData.spare`).
- **Camera direction:** outward from the body (the flights minus `Spine2`, flattened), plus 0.7× toward the walk camera, slightly above (y .25). This keeps the torso and sleeve out of the shot.
- **Distance:** **0.5 m** (`TOPS_WALK76D`), **fov 18**.
- **Drift:** a slow 5° over the insert.
- **The cheat:** it **scales the spare darts ×1.5 for the insert only.** `walkInsertEnd()` puts them back when the insert ends, when the walk-on completes, and in `walkAbort()` (quit, back to the hub, or the next match).

The spare darts are yours, with your edition, through doc 75's `spareDart()` in `r75_flights.patch` (Engine / Career). Without that patch, the insert shows opponent-coloured spares.

## Checks (r8 + car-prestige + r75 + this patch, `?s3=1&v3=1`, 390 × 844, over http)

| Test | Result |
|---|---|
| 5 bases at the Club, `TOPS_WALK76=2`, frames at k .2, .33, .4, .46, .6 (`walk76c.jpg`) | All 5 walked (the clip played on every frame, no hold). **The pull-back reads on all five.** **The insert reads on 4 of 5:** Kauri Arms' wood, the Tour Card's blue and silver, the DPNZ ferns and Worlds' gold crowns are clear at 390. **Tama:** the flights sat at the frame edge, half behind the fist (his walk pose turns the hand in), and his run had the 75b flight art, not the final 75c. That's the one to tune on a phone; `TOPS_WALK76D` 0.6 or a small target offset toward the thumb is the next try |
| Spare-dart scale after the walk-on | **Restored.** 1.89 after the walk-on on all 5, the same as a `TOPS_WALK76=0` run (1.89) |
| v2 (`TOPS_WALK76=2` without `?v3=1`) | `walk76()` returns 0, so it's today's code path. Checked by reading the code (the v3 gate is the first line) |
| Page errors | 0 across all runs |

## For your review

- **Timing:** the insert takes k .30–.42. If it feels abrupt on a phone, `.31`–`.43` with a 2-frame blend is the next try.
- **Overlay:** your `tc-wk-*` overlay classes key off `dataset.shot` (0 entrance, 1 tracking, 2 oche). The insert sits inside shot 1, so no CSS change. If you'd like the banner to hold off during the insert, add shot 3 there.
- **Phones:** please put it on one phone before you pick the default. The 0.5 m distance and ×1.5 cheat came from my 390 sheets, not a device.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc76/`:
- `r76_walk_cameras.patch`
- this doc
- `cap76.js` (the capture: `W76=1|2`; `KS` beats)

Sheet: `walk76c.jpg`.
