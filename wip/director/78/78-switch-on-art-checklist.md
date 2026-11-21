# 78 · Switch-on art checklist (replaces doc 73)

Director (art), Sun 22 Nov. Every art item between today and switching the new models on for everyone. This is the go/no-go list.

**B** = blocker. **A** = after switch-on.

## Blockers

Each of these is something every friend sees in their first session.

| # | Item | Status | Owner | Proof to call it done |
|---|---|---|---|---|
| 1 | **Dart grip** (doc 77) | **Open.** The target and patch are with Engine. Today's open V pinch is on the hero image, so it's on the **New look card, the Locker, the title and the level-up**, and in the aim on the face cam | Engine | A release-build face cam (aim → release) and hero renders for all 5 bases, Big Mal and 2 pros, matching `grip77_v3.jpg` target. `s3-clip-game` and `s3-v2-clear` 0 fails |
| 2 | **New look card** | **Approved, 9.1** | Experience + Hayden (copy) | In the release build: it shows once on first open, with Hayden's final copy, using the **grip-fixed** hero (re-render after #1) |
| 3 | **Head cards** (creator) | **Check.** Wired since 4.25, behind v3. Doc 73 found them rendered from 8A2, before the doc 65 nose and mouth, the doc 66/68 hair and Kai's doc 68 eyes | Engine | Side by side: each head card vs the same base's r8 figure. Same nose, mouth, hair and eyes. If not, re-render from the release build |
| 4 | **Portraits** (hub, intro, match) | **Check** | Engine | One contact sheet of every v3 portrait from the release build: the 5 bases, the cast and the pros. Faces current (docs 65–68, 70), stubble and beard junction intact |
| 5 | **Hero colours** | **Check.** The hero renders run their own light rig, and on v2 they come out washed pink (`grip77_v2.jpg`) | Engine | The hero render vs the in-game face cam for each base: skin within the doc 51 targets and shirt hue matching. The New look card, Locker and title all use this render |
| 6 | **Mood fix** (doc 71: moods wiped Dazza's beard junction and painted stubble) | **Confirm it's in r8c** with the card poses | Engine | Dazza celebrating in a v3 match: no skin ring round the mouth |
| 7 | **Walk-on pull-back** (76c, `TOPS_WALK76=1`) | **Patch with Experience.** Today's tracking shot sits inside the v3 head for about 1 s on every walk-on | Experience | One phone run, 5 bases: the whole figure in shot. Plus Engine's `anims.glb` preload check (live 4.26 too). Without the preload, the first walk-on of a session is 4 s of empty room |
| 8 | **Rollback** | Default-off release pre-built | Engine (release) | The same commit with `TOPS_V3FLAG` off, built and parked. `?v3=0` tested on a device |

## Done / after switch-on

| # | Item | Status | Owner | Proof |
|---|---|---|---|---|
| 9 | **Pro cards** | **Done.** r8c, ChatGPT 8.8; doc 71 poses; shipping flags (`s3pros` off) | Engine | The cards in the release build's v3 layer, the same as the r8c sheet |
| 10 | **Locker framing** | **A.** ChatGPT 8.0: headroom and a contact shadow. It's already the player's own figure (doc 74), so nothing is wrong, just tighter than it could be | Experience | Locker at 390 with 10–12% headroom above the hair and a soft floor shadow. If it's a CSS tweak, take it in the switch-on build |
| 11 | **Darts-in-hand insert** (76c `=2`) | **A**, opt-in | Experience | Phone A/B, then ChatGPT. Needs `spareDart` (#13) |
| 12 | **Prestige flights** (75c) | **A**, not tied to the models | Career | Career's real post-180 close-up at 390 → Director → ChatGPT |
| 13 | **Own spare darts** (`spareDart`, in r75) | **A**, rides with #12 | Career / Engine | The walk-on and oche show three matching darts |
| 14 | **Matte flights under v3** (r75) | **A**, rides with #12 | Career | Close-up end-on: default red stays red |
| 15 | **Mia face-framing curls** (doc 72) | **A**: an A/B, off by default. Dart clearance is 17.9 mm either way (Engine) | Engine / ChatGPT | The A/B result |
| 16 | **v2 cap peak** (doc 77) | **A** for the switch (it's v2, the rollback look), but it's **a live 4.26 P1** | Engine | Face cam and hero of v2 Dazza with a visible front peak, eyes clear |
| 17 | **Darts-in-hand insert for Tama** | **A** | Experience | Retune on a phone (his hand turns in) |
| 18 | **"Tama" card vs player Tama** | **A** | Hayden | Decision |
| 19 | **Level-up shirt image** (doc 61 #6) | **A**, closed under v3 by doc 74 (career3's own render) | Experience | Level-up reward under `?v3=1` shows the figure in the shirt |

## Go when

**#1–#8 are closed**, with the proof above, on **one release build**.

#1 is the long pole: the grip fix has to land before the New look card and the hero images are re-rendered (#2–#5), since they all show the hand.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc78/`. Local `director-wip`: `wip/director/78/`.
