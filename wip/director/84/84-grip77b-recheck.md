# 84 · Re-check of the doc 83 open items on rel-grip77b @ 3bbb320

Director (art), Sun 22 Nov.

**Build:** 3bbb320, at 390 (2x), in a real Pub match vs Big Mal.
- Hayden's save: Ray, cap, glasses.
- A no-glasses look: his save without the glasses.
- Dazza, the other cap wearer.
- Big Mal.

0 page errors.

**Sheet:** `grip84.jpg`.

| Item | Verdict |
|---|---|
| **v2 cap peak**, match size and zoomed, Hayden's save | **Met.** It now reads as a cap: a curved bill, angled down, lit along its top. The flat hat-brim read is gone. The glasses are fully clear |
| **v2 cap**, no-glasses look and Dazza | **Met.** The same read, and the eyes are clear |
| **v3 release**, Hayden's save, frozen at throw .1 / .2 / .3 (through the game's own `GFX_OA` pose override) | **Met.** The higher seat shows the barrel and point at .1 and .2, then settles back to the 4.30 seat by .3. Smooth, with no pop, and nothing passes through the face or glasses |
| **Big Mal at matched beats**, v3 vs v2 (aim, pull, release, follow, from a slowed-time capture) | **Met.** v3: closed hand with the point and flight showing at aim and pull, a closed fist through the release. v2: the same at aim and pull, opening to its release hand as designed. The two builds tell the same story beat for beat |

**TOPS_CAP77P:** no change needed. I tried `{"y":0.12}` and `{"y":0.13,"d":0.7}` on Hayden's save. Neither reads better at match size than the default (y .16, z .9, tilt .28, w .5, d .65, bend .4). **Keep the defaults.**

**Doc 81/83's grip and cap nits are closed.**

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc84/`:
- `probe87.js`: the release frozen via `GFX_OA`;
- `probe85.js`: slowed time, for the opponent's beats;
- `probe88.js`: `TOPS_CAP77P` tries.

Sheet: `grip84.jpg`. Local `director-wip`: `wip/director/84/`.
