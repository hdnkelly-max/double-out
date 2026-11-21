# 79 · Doc 78 #3 and #4: head cards (ready set) + the player's images on r8c

Director (art), Sun 22 Nov. Producer: close two of the switch-on blockers myself.
1. Head-card freshness, rendered from **rel-v3-r8c @ 6368772** under the shipping flags.
2. The player's images in their real spots, for the 5 bases and the 3 live saves, at 390 and 360.

## 1 · Head cards: a ready set exists; the release build has to pick it up

I re-rendered with Engine's own renderer (`tests/v3-heads-render.js` from 57ec70b) on r8c, under the shipping flags (v3 on, everything else default).

| Set | Where | Result |
|---|---|---|
| **8A2** (doc 64 era) | **src**: shipped in 4.25 and 4.26, behind v3 | **Stale.** Mia differs most (mean pixel diff 21 against r8c: doc 68 hair). Ray, Kai and Tama differ by 3–5 (the doc 65 nose and mouth, the doc 66/68 hair, Kai's eyes); Dazza by 1 |
| **r8** | `origin/eng-v3heads-r8` @ **e9907be** (168b507) | **Current.** Byte-identical to my r8c render (sha256 below) |
| **r8c** | My render | = e9907be |

**r8c has no head-card wiring.** It branched before 4.25, so it lacks `rb/s3.js`'s `heads()` row swap and the `have.json` / `manifest.json` entries. src has both.

**Ready set: drop-in files for the release build** (it needs src's 4.25 wiring plus these 5 files; `have.json` and `manifest.json` on src already list them):

| File | sha256 (first 16) |
|---|---|
| `s3/assets/creator/head_v3_dazza.png` | 1ca1650217101672 |
| `s3/assets/creator/head_v3_kai.png` | 89e62837ae515fad |
| `s3/assets/creator/head_v3_mia.png` | 91beba01d8a25cb1 |
| `s3/assets/creator/head_v3_ray.png` | e63de63fd6026e96 |
| `s3/assets/creator/head_v3_tama.png` | 6fdb7bdaf7b436bc |

The source is `origin/eng-v3heads-r8` @ e9907be (identical copies are in `doc79/head_v3/`). Spec, unchanged: 512 × 512 RGBA, transparent, front, idle, default look, head top 13 px, mid-torso cut.

**Owner:** Engine, in the release merge. **Proof:** the creator under `?v3=1` on the release build shows these five (the sha256s match), not the 8A2 set.

**The grip (doc 77) doesn't touch them:** the idle clip, no dart, hands below the crop. No redo needed when the grip lands.

Sheet: `heads79.jpg` (src | e9907be | r8c, per base).

## 2 · The player's images on r8c: where they actually show

I drove the real UI on r8c (`?s3=1&v3=1`; iPhone 13 at 390 × 844; 360 × 780): title, hub/Circuit, Locker, a full Pub match to the result, and the level-up reward. I did it for the 5 bases and the 3 live saves (from `looks70.json`).

| Spot | What a friend sees on r8c |
|---|---|
| **Title card** | **The portrait** (`V.portrait`) as the career avatar, about 44 px |
| **Hub / Circuit** (incl. Money, Practice) | **No player image.** The old hub's portrait and hero still render underneath the S3 layer, hidden |
| **Result** (top and level-up reward) | **No player image.** The reward card is text ("Racing green shirt") |
| **Locker** | **The old photo** (the male `lk_m` locker shot in a blue shirt, for every base, Mia included). Doc 74 (Experience, `exp-v3-newlook-424`) replaces it with **the hero render** |
| **New look card, level-up reward (doc 74), title hero** | The **hero render** (`V.heroShot`) |

So for switch-on, the player's 2D images are **the portrait** and **the hero render**. Both are in `images79.jpg`, straight from the game for all 8 looks, with the portrait also at its real 44/36 px.

**Sheets:**

| Sheet | What |
|---|---|
| `images79.jpg` | **For ChatGPT.** Portrait (big and 1x) + hero render, 5 bases + 3 live saves |
| `player79_390.jpg` / `player79_360.jpg` | The real screens per look: title, Locker, result (top), level-up reward, Circuit |

**What I'd flag before ChatGPT does:**

| # | Finding | Owner |
|---|---|---|
| a | **The hero cuts off the dart hand.** In every hero render, the raised throwing hand sits on the frame's left edge and is cropped. With doc 74 putting the hero on the Locker, that cut edge shows. Widen the hero frame, or shift the figure, so the hand and dart are inside. Do it with the grip fix: it's the same image | Engine (`heroShot` framing) |
| b | **The portrait crops the top of the hair** (forehead up). At 44 px the face reads, but each base's hair identity is mostly lost (Mia's bun, Ray's quiff, Tama's curls) | Engine (portrait framing). Not a blocker; worth one try |
| c | **The Locker photo is wrong for every base** on r8c. That's doc 74's job: it has to land in the switch-on build | Experience |
| d | **Live save 2:** his cap follows his dark shirt (doc 70), so it reads near-black at 44 px. It's his choice, so no change | n/a |

## Redo with the grip

When Engine posts the grip commit:
- re-run `shots79.js` (portrait + hero, 8 looks) and `cap78.js` (real screens) on that build;
- re-issue `images79.jpg` and `player79_*.jpg`.

The head cards don't need a redo.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc79/`:
- this doc
- `head_v3/` (the 5 PNGs)
- `v3-heads-render.js`, `cap78.js` (real screens), `shots79.js` (portrait + hero)

Sheets: `heads79.jpg`, `images79.jpg`, `player79_390.jpg`, `player79_360.jpg`.
