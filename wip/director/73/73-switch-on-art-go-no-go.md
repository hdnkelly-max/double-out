# 73 · Switch-on art list, re-run on rel-v3-r8: go / no-go

Director (art), Sun 22 Nov. The doc 61 and 69 lists, checked against **rel-v3-r8 @ 9e34736** on iPhone 13 with `?v3=1` (V3CAST and PERS23 default on).

I drove the game's own UI: title, creator, Locker, the card binder, a full first match (intro, the oche, result).

**Sheet:** `switch73.jpg`.

## Verdict: NO-GO today, with 4 items to close

The figures themselves are ready: player, opponents, pros, creator choices.

What blocks is everything around them:
- the creator head cards;
- the "New look" card;
- the rollback release;
- one visible bug in the personality moments (doc 71's fix).

## The list

| # | Item | r8 state | Owner |
|---|---|---|---|
| 1 | Title figure (pale, jagged) | **Done.** The title shows the v3 portrait (`TOPS_HERO8`). No 3D figure stands on the 4.23 title, so the old ghost is gone | n/a |
| 2 | **Creator head cards** | **OPEN, blocker.** r8's creator still shows the old flat heads (moustached Ray, goatee Tama). Two problems with `head_v3_*.png` (eng-v3heads @ 57ec70b): **not merged or wired into r8**, and they were **rendered from 8A2**, before the doc 65 nose and mouth, the doc 66 and 68 hair, and Kai's doc 68 eyes. **Re-render from r8, then merge** | Engine |
| 3 | Locker hero (`lk_m.jpg`: white blotches, blue shirt) | **Open**, unchanged. Not a blocker: it can ship either side | Experience |
| 4 | Intro poster vs opponent | **Done.** The intro shows Pete's card; the 3D Pete is the card's Pete | n/a |
| 5 | Opponent at the oche | **Done.** v3 Pete (ginger beard, tiara) opposite the v3 player | n/a |
| 6 | Level-up shirt image near-black | **Open.** No fix on any branch. Not a blocker | Experience |
| 7 | "Tama" card clashes with player Tama | **Open** | Hayden |
| 8 | Pro cards | **Done in r8** (v3 art layer, 9 cards). Polish queued: doc 71 poses, with a re-render. **Decision open:** r8's cards use the look-alike recipes (`s3pros` on), but the agreed rule is "cards follow the shipping flags" (look-alikes off) | Engine; Producer to confirm |
| 9 | Cast skin | **Done** (8D `v3CastSkin8`) | n/a |
| 10 | Walk-on on v3 | **Open.** Still not captured: my runs go straight to the oche, as at 4.21. Engine's `walk-tpose.js` path can drive it | Engine |
| 11 | Players' creator choices | **Done** (doc 70 in r8) | n/a |
| 12 | PERS23 moments | **Done**, on by default. **But blocker:** every mood wipes Dazza's beard junction (doc 68) and painted stubble, so the skin ring is back around his mouth in every celebrate. Fixed in **doc 71**; port it | Engine |
| 13 | **"New look" first-open card** | **OPEN, blocker.** Not built. Copy is with Hayden | Experience + Hayden |
| 14 | **Rollback** | **OPEN, blocker.** The default-off release isn't pre-built yet. `?v3=0` per device works today | Engine (release) |
| 15 | The switch-on line itself (`TOPS_V3FLAG` default) | Waiting on 2, 12, 13, 14 | Engine |
| n/a | Mia face-framing curls (doc 72) | Opt-in, for ChatGPT's A/B. **Not a blocker** | ChatGPT A/B |

## Go when

1. **Head cards:** re-render from r8, merge and wire (2).
2. **Port doc 71:** the mood fix (12); the card poses ride along.
3. **The "New look" card:** built, with Hayden's copy (13).
4. **The rollback:** the default-off release built from the same commit (14).

Plus two things that aren't blockers but are worth doing in the same pass:
- **Walk-on:** capture it on v3 (10).
- **Pro cards:** confirm the `s3pros` question on the cards (8).

Items 3, 6 and 7 can ship either side of the switch.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc73/` (this doc). Sheet: `switch73.jpg`.

Raw captures are local (`c73/a`, `b`, `c`).
