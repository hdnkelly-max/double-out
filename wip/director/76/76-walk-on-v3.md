# 76 · The walk-on under v3: five bases × Pub, Club, Arena, with doc 75 darts in hand

Director (art), Sun 22 Nov. Producer: take the walk-on capture still open from doc 73. Under `?v3=1`, the five bases walking on at Pub, Club and Arena, with the doc 75 flights on the darts in hand, at 390. Say what reads and what doesn't.

**Build:** rel-v3-r8 @ 168b507 with car-prestige @ 8203f97 merged in (clean), plus `r75_flights.patch`. `?s3=1&v3=1`, iPhone 13 width (390 × 844).

**Venues:** Pub is tier 0, Club tier 1, and Arena tier 5.

**Each base wore an edition:**

| Base | Edition |
|---|---|
| Dazza | Kauri Arms |
| Mia | Tour Card |
| Tama | Trans-Tasman |
| Kai | DPNZ |
| Ray | Worlds |

**Capture:** `cap76.js` freezes the walk-on's own timeline (`TC_WALK_FREEZE`) at 4 beats:

| Beat | `k` | Time | Camera |
|---|---|---|---|
| Entrance | .18 | ~0.9 s | Low front 3/4 |
| Tracking close-up | .42 | ~2 s | |
| Arrival at the oche | .62 | | |
| Hero hold | .93 | | |

## Why doc 73 never caught it

The walk-on needs the S3 rig and the clip file (`anims.glb`). Loaded from `file://`, the rig never arrives locally. The walk then holds its 4 s establishing shot and skips, so it "went straight to the oche". Served over http, it plays.

**Worth a check on your side:** in my S3 runs, the hub didn't fetch the clip file by itself before the match. I had to ask for it. If that holds on a phone, the **first walk-on of a session holds 4 s on an empty room and skips**. Engine/Experience: confirm the hub preloads `anims.glb` under S3.

## Sheets

All at 390, 1x.

| Sheet | What |
|---|---|
| `walk76_pub.jpg` | 5 bases × 4 beats, Pub |
| `walk76_club.jpg` | Same, Club |
| `walk76_arena.jpg` | Same, Arena |
| `walk76_proposal.jpg` | Today's tracking shot vs a pulled-back one, and today's entrance hand vs a darts-in-hand insert (mock), 5 bases at the Club |

All 15 runs walked: the clip played on every frame, with no hold, no T-pose and no page errors.

## What reads

- **The entrance (k .18):** the best beat. Each base is clearly itself at 390 (face, hair, Ray's glasses, Mia's bun, Tama's curls) and reads as the v3 model.
- **The venues:** Pub (warm room), Club (wood, trophies, TOPS banner) and Arena (blue rig, walk-out lights) are distinct behind the figure.
- **Arrival and hero hold:** the board and "NOW WALKING ON HAYDEN" read. The Power walk-on's lightning fires on the hero hold.

## What doesn't

| # | Issue | Where | Fix | Owner |
|---|---|---|---|---|
| 1 | **The tracking close-up is inside the head.** For about a second, the frame is cap, hair and one cheek on every base and venue. The camera offsets (0.55 m forward, 1.15 m to the side, fov 41) were set for the old lifelike rig. v3 heads are about twice the size | k .29–.5, all 15 | **Pull back.** Mock in `walk76_proposal.jpg` col 2: 2.3× the distance, eye at 1.25 m, fov 38. It's the whole figure walking through the crowd. **Reads on all five** | Experience (`tc/core.js` walk cameras), under v3 only |
| 2 | **The darts in hand never read.** The spares are fingernail-sized at 390 in every beat. The entrance crops the hand at the frame edge; arrival and hero are from behind. You can't tell which edition anyone carries | All beats | **A 0.5–0.6 s darts-in-hand insert** at about k .30, cutting back to the walk. Mock: `walk76_proposal.jpg` col 4. **Worlds' crowns, the Tour Card signature and the DPNZ fern read**, but the framing isn't final (below) | Experience, with the camera spec below |
| 3 | **Your spare darts were the opponent's.** The two darts in your left hand were always built with `oppDart`, so the walk-on would show one edition dart and two strangers | Every figure that's you | **Fixed in doc 75's patch** (`spareDart`): yours under v3 always, and under v2 only with an edition on | Engine (in `r75_flights.patch`) |
| 4 | Once you reach the oche, your face is never seen again (arrival and hero are rear 3/4). That's by design, for the board in frame. Noted only | k ≥ .5 | No change | n/a |

## The insert, so it reads (spec for the real camera)

The mock aimed at the centre of the spare darts from 0.55 m. It shows the flights, but the v3 fist fills most of the frame, and on 3 of 5 the sleeve or torso was in the way until I moved the camera outward from the body.

The real one should:
- **Aim at the flight end** (the darts' +z end, out past the thumb), not the hand centre.
- **Place the camera outward from the body**: the hand minus the chest, flattened, plus a little toward the walk camera and slightly above, so the torso never blocks it.
- Sit **0.8 m away with fov 18**, so the flights fill about a third of the pane (the doc 75 target) and the fist is only part of the frame.
- **Scale the spare darts ×1.5 for the insert only.** The vinyl hands are 1.15× and the spares are true size, so the flights sit inside the fist's silhouette. A one-shot cheat, invisible at walking scale.

With that, it's the same read as the 180 close-up: the edition's colour first, then its mark.

## Not done

- **The real insert and the pulled-back tracking camera.** Both are mocks in my harness, overriding the camera after `TOPS_WALKFX`. They belong in Experience's walk camera, under v3 only, behind a toggle.
- **v2 walk-on:** not re-shot. The camera issue is v3-only (v2 heads are smaller).
- **ChatGPT's read** on the proposal sheet.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc76/`:
- this doc
- `cap76.js` (the capture; `KS` accepts `k/pull` and `k/flt` for the two mocks)

Sheets: `walk76_pub.jpg`, `walk76_club.jpg`, `walk76_arena.jpg`, `walk76_proposal.jpg`.

Local `director-wip`: `wip/director/76/`.
