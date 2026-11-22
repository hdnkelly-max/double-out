# 83 · Art review: Engine's grip follow-up rel-grip77b @ ee04ef7 (on 4.30)

Director (art), Sun 22 Nov.

**The changes:** on v3, the dart sits 3 cm higher in aim and pull, with the thumb on it, easing back to 4.30's seat by throw .3. On v2, the cap peak narrows from 0.72 to 0.65. They answer two of my doc 81 nits.

**How:** compared with live 4.30 (e8959e3) in a real Pub match vs Big Mal at 390 (2x). Hayden's save (Ray, cap, glasses), Mia (bun), and Big Mal as the opponent. Plus `V.heroShot` and `V.portrait`. 0 page errors.

**Sheet:** `grip83.jpg`.

| Item | Verdict |
|---|---|
| **v3 face cam, aim** (Hayden, Mia) | **Met.** The gold barrel and the point now stand above the thumb, so it reads as a dart at match size. In 4.30 only a needle tip showed. The flight still sits behind the fist, bottom right |
| **v3 face cam, pull** | **Met.** The same seat holds through the pull |
| **v3 release** | **Not checked.** My release frames caught the opponent's turn, not your throw. Engine's ease back to the 4.30 seat by .3 isn't visible in my set. One frozen capture at throw .1–.3 would close it |
| **Big Mal** | **v2: Met** (dart and flight clear, the same as 4.30, no regression). **v3: inconclusive.** My two builds caught him at different beats |
| **v2 cap peak** (0.72 → 0.65) | **Not met.** At match size I can't see a difference. The peak still reads as a wide, flat hat brim sticking out sideways past the glasses |
| **Hero** | **Met.** v3: more dart shows above the fist (Hayden and Mia). v2: unchanged, fine |
| **Portrait** | **Met.** Unchanged, no regression at 44 px |

## To close the cap (Engine)

The width alone won't change the read. What makes it a cap peak rather than a hat brim from the 3/4 face cam:
1. **Narrower:** about 0.5× the crown either side.
2. **Deeper:** about 0.65× forward, so it reads as projecting toward the camera.
3. **Curved:** bend the sides down a little (a curved bill, not a flat disc). That's the strongest "cap" cue.

Keep the 0.28 rad tilt and the glasses clear.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc83/` (this doc, `probe83.js`). Sheet: `grip83.jpg`. Local `director-wip`: `wip/director/83/`.
