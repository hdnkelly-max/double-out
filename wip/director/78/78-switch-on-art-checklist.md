# 78 · Switch-on art checklist (replaces doc 73) · rev 3

Director (art), Sun 22 Nov. **Rev 3 (13:40):** #11 insert off for switch-on, #12 Trans-Tasman 75d, #17 closed. **Rev 2 (10:18):** Locker headroom moved to the blockers (ChatGPT P1). #3–#6 updated from rel-v3-r8c @ 6368772 (doc 79). Every art item between today and switching the new models on for everyone. This is the go/no-go list.

**B** = blocker. **A** = after switch-on.

## Blockers

Each of these is something every friend sees in their first session.

| # | Item | Status | Owner | Proof to call it done |
|---|---|---|---|---|
| 1 | **Dart grip** (doc 77) | **Open.** The target and patch are with Engine. Today's open V pinch is on the hero image, so it's on the **New look card, the Locker, the title and the level-up**, and in the aim on the face cam | Engine | A release-build face cam (aim → release) and hero renders for all 5 bases, Big Mal and 2 pros, matching `grip77_v3.jpg` target. `s3-clip-game` and `s3-v2-clear` 0 fails |
| 2 | **New look card** | **Approved, 9.1** | Experience + Hayden (copy) | In the release build: it shows once on first open, with Hayden's final copy, using the **grip-fixed** hero (re-render after #1) |
| 3 | **Head cards** (creator) | **Ready set, not yet in a build.** src (4.25/4.26) ships the stale 8A2 set; Mia differs most. r8c's render is **byte-identical** to `eng-v3heads-r8` @ e9907be. r8c itself has **no head-card wiring** (it predates 4.25's `rb/s3.js` row and `have.json` entries) | Engine (release merge) | The release build = src's 4.25 wiring + the 5 PNGs from e9907be (doc 79 file list), with the creator on `?v3=1` showing them |
| 4 | **Player images** (was "portraits") | **Checked on r8c** (doc 79). On S3 screens the player's 2D image appears only as **the title-card avatar (the portrait)**; the hub, Circuit and result draw none. The Locker still shows the old photo on r8c: doc 74 (Experience) swaps it for **the hero render**, which is also the New look card and level-up image | Director | Doc 79 sheets to ChatGPT: the portrait and hero for 5 bases + 3 live saves, plus the real screens at 390 and 360. **Redo with the grip (#1)** |
| 5 | **Hero colours** | **Fixed in r8b** (71273d7: double gamma on the portrait target, v2 lights over v3 materials), plus r8c's portrait skin trim (cd3420e). v2 heroes are still washed pink, but that's the v2 look, not switch-on | Engine | `tests/v3-herocolour.js` PASS on the release build, and doc 79's sheet reads true to the face cam |
| 6 | **Mood fix** (doc 71) | **In r8b** (5aeed91), with `tests/v3-moodpaint.js` (TOPS_DOC71=0 FAILs, the fix PASSes) | Engine | That test PASS on the release build |
| 7 | **Walk-on pull-back** (76c, `TOPS_WALK76=1`) | **Patch with Experience.** Today's tracking shot sits inside the v3 head for about 1 s on every walk-on | Experience | One phone run, 5 bases: the whole figure in shot. Plus Engine's `anims.glb` preload check (live 4.26 too). Without the preload, the first walk-on of a session is 4 s of empty room |
| 8 | **Rollback** | Default-off release pre-built | Engine (release) | The same commit with `TOPS_V3FLAG` off, built and parked. `?v3=0` tested on a device |
| 9 | **Locker headroom** (ChatGPT P1) | **Met** on exp-v3-newlook-r8b 0826d4a (doc 80): 10.5–12.5 px at 360 and 390; the caps (Dazza, save 2) are 12.5 and 13.5, a soft edge | Experience | Done; re-run `lkhead.js` on the release build |

## Done / after switch-on

| # | Item | Status | Owner | Proof |
|---|---|---|---|---|
| 9 | **Pro cards** | **Done.** r8c, ChatGPT 8.8; doc 71 poses; shipping flags (`s3pros` off) | Engine | The cards in the release build's v3 layer, the same as the r8c sheet |
| 10 | **Locker contact shadow** | **A** (the headroom is now #9) | Experience | A soft floor shadow under the figure at 390 |
| 11 | **Darts-in-hand insert** (76d `=2`) | **A**, **off for switch-on** (Producer, 13:24: reads as one flight on a stick over a big fist). `TOPS_WALK76=1` is the default. Revisit direction: three darts fanned in a V at a 3/4 angle, barrels and flights both reading, the fist small at the frame edge | Experience / Director | A new sheet in that direction, then ChatGPT. Needs `spareDart` (#13) |
| 12 | **Prestige flights** (75c, Trans-Tasman 75d) | **A**, not tied to the models. ChatGPT 8.8 on the real close-up; the Trans-Tasman P2 is fixed in 75d | Career | Career re-captures Trans-Tasman with `r75d_flights.patch` → ChatGPT |
| 13 | **Own spare darts** (`spareDart`, in r75) | **A**, rides with #12 | Career / Engine | The walk-on and oche show three matching darts |
| 14 | **Matte flights under v3** (r75) | **A**, rides with #12 | Career | Close-up end-on: default red stays red |
| 15 | **Mia face-framing curls** (doc 72) | **A**: an A/B, off by default. Dart clearance is 17.9 mm either way (Engine) | Engine / ChatGPT | The A/B result |
| 16 | **v2 cap peak** (doc 77) | **A** for the switch (it's v2, the rollback look), but it's **a live 4.26 P1** | Engine | Face cam and hero of v2 Dazza with a visible front peak, eyes clear |
| 17 | ~~Darts-in-hand insert for Tama~~ | **Closed** by 76d (the raise frames all five the same way) | n/a | n/a |
| 18 | **"Tama" card vs player Tama** | **A** | Hayden | Decision |
| 19 | **Level-up shirt image** (doc 61 #6) | **A**, closed under v3 by doc 74 (career3's own render) | Experience | Level-up reward under `?v3=1` shows the figure in the shirt |

## Go when

**#1–#9 are closed**, with the proof above, on **one release build**.

#1 is the long pole: the grip fix has to land before the New look card and the hero images are re-rendered (#2–#5), since they all show the hand.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc78/`. Local `director-wip`: `wip/director/78/`.
