# Run-down houses: repair jobs (Hayden 30 Nov 18:49)

Hayden: each house starts run-down and you pay to fix it before furniture goes in.

## How it works
- **One overlay per repair job.** Each job is one or more damage sprites (`lib/damage/*.webp`) laid over the clean room. Buying the job switches its overlay off, so the clean plate underneath never changes.
- **Manifest:** `damage_jobs.json`, per stage. Each entry has `id`, `label`, `file`, `x`, `y`, `w` (plate fractions) and an anchor `a`:
  - `floor`: feet at y, plus a contact shadow.
  - `floor_flat`: centred, lying on the floor.
  - `wall` / `ceil`: centred.
  - `extra[]`: more sprites belonging to the same job.
- **Draw order:** damage draws after the base plate and before every item slot. Wall patches never cover the board, card wall or trophy shelf.
- **Grime** (`dm_grime`, "Deep clean") is a full-plate brown multiply layer: noise plus a vignette, at about 60% strength. Reference code: `tools/damage.py` `grime()`.
- **Sheet:** `sheets/old-new-rundown-stage1.jpg`: run-down → half fixed → fully fixed → furnished.

## Stage 1 (shack) jobs
| Id | Job | What it removes |
|---|---|---|
| dm_rubbish | Clear the rubbish | Two rubbish piles and two stacks of junk boxes |
| dm_roof | Fix the roof leak | Ceiling hole and the drip bucket |
| dm_window | Fix the broken window | Boards nailed over the window |
| dm_floor | Replace broken floorboards | The hole and splinters |
| dm_walls | Patch and paint the walls | Five peeling, stained patches |
| dm_cobweb | Get rid of the cobwebs | Cobweb at the window |
| dm_grime | Deep clean | The grime layer |

Career's job list and prices: reconcile when they're posted. The ids above are placeholders Career can rename.

## Stages 2–4
The same sprites, with fewer and lighter jobs per stage:
- **Stage 2:** rubbish, walls and cobwebs.
- **Stage 3:** walls and grime.
- **Stage 4:** one cosmetic job.

Manifests follow once the stage 1 look is approved.

## Known limit
The shack plate itself is painted run-down: rusty tin patches, a drip, a bucket. "Fully fixed" therefore still looks rough in places. The stage 1 style options (Kiwi bach, Garage man cave, rendering now) will give a clean fixed-up base.
