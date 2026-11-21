# 76b · Walk-on fixes: recommendation and owners

Director (art), Sun 22 Nov. Producer asked for my recommendation on doc 76's two fixes, and who should build them.

## Recommendation: build both under v3, in this order

| # | Fix | My call | Owner | Size |
|---|---|---|---|---|
| 0 | **The hub preloads `anims.glb` under S3** (prerequisite) | **Check first.** In my runs the S3 hub didn't fetch the clip file before the match. If that holds on a phone, the first walk-on of every session is 4 s of empty room and a skip, and neither fix below is ever seen | **Engine** (`game4.js`: call `loadAnims()` when the S3 hub opens) | Small |
| 1 | **Pull back the tracking camera** | **Ship it.** It's a clear win on all five bases and three venues. Same timing, no new beat, low risk | **Experience** (`tc/core.js`, the `k < WA` tracking camera) | Small: one camera branch |
| 2 | **A darts-in-hand insert** | **Build it, behind its own toggle, then a ChatGPT A/B.** It's the only beat that shows the edition you paid for, but it's a new shot, so judge it in motion | **Experience** (the camera and the cut). It needs no Engine change: the spare darts are reachable from `me.userData.B.LeftHand` | Medium |

All of it goes under v3 only, behind a toggle (`TOPS_WALK76`; or `TOPS_WALK76=1` for the pull-back and `=2` for both). v2's walk-on is untouched.

## 1 · Pull-back tracking (spec)

Replace the `k < WA` tracking camera under v3:

| Setting | Value |
|---|---|
| Distance | The same direction as today's camera from its target, at **2.3× the distance** |
| Eye height | **1.25 m** |
| Look-at height | **1.15 m** |
| Field of view | **38** (was 41) |

That's the whole figure walking through the crowd: face, kit and both hands. Proof: `walk76_proposal.jpg`, column 2, all five at the Club. Fix the numbers in Experience's build after one look on a phone.

## 2 · The darts-in-hand insert (spec)

| Setting | Value |
|---|---|
| **When** | k ≈ .30 to .42 (about 0.55 s), cut in and cut out. It takes the time from the start of the tracking beat, so the walk-on stays **4.8 s** |
| **Target** | The flight end of the spare darts: the darts' +z end, out past the thumb. Not the hand's centre |
| **Camera direction** | Outward from the body: the hand minus the chest, flattened, plus 0.7× toward today's walk camera, and slightly above (y .25, normalised). This keeps the torso and sleeve out of the shot. My first mock, aimed from the walk camera, hit the shirt on 3 of 5 |
| **Distance and field of view** | **0.8 m, fov 18**, so the flights fill about a third of the pane (the doc 75 target) |
| **Cheat** | **Scale the spare darts ×1.5 for the insert only**, then back. The vinyl hands are 1.15× and the darts are true size, so at 1.0 the flights sit inside the fist's silhouette |
| **Motion** | A slow 5° drift round the hand over the 0.55 s, so it reads as a shot, not a freeze |
| **Who sees it** | Every v3 player. With the default darts it's still a nice beat, and with an edition it's the payoff |

The mock code is in `cap76.js` (the `flt` mode), ready to lift into `TOPS_WALKFX`.

## 3 · What I'll do

- Once Experience has a build: re-run `cap76.js` on it (5 bases × 3 venues, plus the insert frames) as a review sheet for ChatGPT.
- If you want it faster, I can write both camera branches as a patch to `tc/core.js` for Experience to take. That's about an hour. Your call, since it's Experience's file.

## Why not other options

| Option | Why not |
|---|---|
| Show the darts by moving the entrance camera lower | The hand sits at the frame edge, and the flights are still fingernail-sized |
| Give the insert to the throw close-up only (doc 75's 180 shot) | That already shows the flights. The walk-on is where you show off what you bought, before the match |
| Bigger darts in the hand all the time | They would read as toy darts at the oche and in cards. The cheat belongs in one shot |
