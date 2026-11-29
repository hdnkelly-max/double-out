# 99 · Pros: recognisable at 64 px

Director, Mon 30 Nov, for Engine. This is queue item 2 (Producer 23:59): the face-kit eyes pass, then rebuild the pros, Littler included, so they're "recognisable at 64 px". The eyes pass and the first rebuild are docs 94 and 95. This doc is the 64 px pass on top of them. Branch `dir-s4-art`, folder `s4/pros/`. Pros stay behind `?s3pros=1`.

## Result: ChatGPT blind test, 5.5 → 8.2, ship

ChatGPT saw unnamed, shuffled heads at about 64pt and scored how distinct each was from the rest. It won't name real people from images, and distinctiveness is the right test anyway: on a 64 px card the job is telling 16 people apart.

| Round | Condition | Score |
|---|---|---|
| Doc 95 heads | Their own shirt colours | **5.5**: "too many look like cousins at the same family reunion" |
| r3 | **All in the same grey shirt** (stricter) | 7.8: "head geometry is now doing the work, not shirt colours" |
| r4 | Same grey shirts | **8.2: ship.** "Reads like a set of individual heads ... the remaining ambiguity is family resemblance, not confusion" |

The ship threshold was 8. With their real shirt colours back, the heads read better still.

## What changed

Doc 95 had seven bearded brown-haired heads built on near-identical shapes. Each collision group now has its own silhouette: hair shape, beard type and head shape, all from public caricature traits.

| Pro | Before | After |
|---|---|---|
| **Littler** | Swept hair, stubble, average head | **Quiff, clean-shaven baby face**, fuller cheeks, bigger eyes, big grin. Locked by ChatGPT as "pronounced swept quiff, high" |
| Aspinall | Like Humphries | Buzz cut, the widest round head, thick beard, flat mouth |
| Humphries | Like Aspinall | Swept lighter-brown hair, tall narrow face, neat beard |
| Price | Buzz and beard, like Smith | Shaved head, square black beard, glare |
| Smith | Like Price | Short dark hair, wider square jaw, heaviest brows, frown |
| Dobey | Like Smith | Stubble only, widest jowls, smirk |
| Heta | Read as Price | Bigger open grin, fuller cheeks (goatee as before) |
| Clayton | Like Dobey and Cross | Darker short hair, narrow heart-shaped chin, heavier stubble, older |
| Cross | Like Clayton | Brown buzz cut, very long head, big ears out |
| Noppert | Like Cross and Anderson | Pale blond with a fringe, long narrow head, ears out |
| Anderson | Like Taylor | Swept pale hair, taller head, heavy-lidded squint |
| Taylor | Like Anderson | Short grey hair, wide low head, double chin |

**Unchanged:** van Gerwen, van Barneveld, Wright and Bunting were already distinct.

**Eyes:** size, spacing and lids now differ across the cast (`eyeS` from .55 to .95, plus `eyeDx` and `lidT`). That's the doc 94 kit pushed further, not new code.

**Same policy as doc 95:** caricature only; colours only, no kit designs; nothing mean-spirited. The image-rights question for public release still stands (doc 95 §1).

## Files

| Path | What |
|---|---|
| `pros/pros_s4.json` | **The 16 recipes, r4.** Same format as doc 95 (look, facex, headS, face). Drop-in |
| `pros/heads/*.webp` | Card heads re-rendered (480×520, head93 camera) |
| `pros/littler_head.png`, `littler_lift.png` | Littler r4. The lift uses the doc 97 grip values (Sid Waddell trophy), held in the fist |
| `pros/sheets/pros-64-before-after.jpg` | Doc 95 vs r4 at 64pt, in their own colours |
| `pros/sheets/pros-64-sameshirt.jpg` | r4 in identical shirts (the blind-test condition) |
| `pros/sheets/littler-lift-r4.jpg` | The lift |
| `pros/tools/` | `r3.py` and `r4.py` (the changes, as edits over r2), `sheet.py`, `pros_s4_r2.json` (the old set, for rollback) |

## Engine

1. Replace your `pros_s4.json` with this one; the doc 95 port steps still apply. Every hair and beard style used already exists in the rig (`quiff`, `buzz`, `short`, `swept`, `bald`, `clean`, `stubble`, `goatee`, `full`).
2. Replace the card heads.
3. Check one card at real size on a phone. ChatGPT judged from screenshots.

## Queue status (Producer 23:59)

| # | Item | Status |
|---|---|---|
| 1 | Per-trophy grips | **Done**, doc 97 (Engine has the values on the tracker) |
| 2 | Eyes pass and pro rebuild, recognisable at 64 px | **Done**: docs 94/95, and this doc |
| 3 | Season 4 launch art | **Done**, doc 97 (portrait and landscape title, chat image 1600 and square) |
| 4 | Art for Experience's redesign sets | No requests yet |
