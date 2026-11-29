# 102 · Full 50-player cast: recognisable at 64 px

Director, Mon 30 Nov, for Engine (builder and cards). Brief: Producer 02:51. Run the main 50-player cast through the same 64 px blind test in identical shirts, fix whatever fails (aim 8/10), including the players still on the reused eye set, and post a before/after sheet for Hayden.

Branch `dir-s4-art`, folder `s4/cast/facekit/`. Behind `?s4=1`, like the rest of the builder work.

## Result: 6.4 → 8.8, all 50 locked

ChatGPT was shown all 50 at about 64pt, in identical grey shirts, shuffled into a new order every round, and asked to list every pair it could confuse.

| Round | Score | Collisions |
|---|---|---|
| Today's cast | **6.4, fail** | 9 major groups, 8 minor. "Several characters look like alternative customisation options for the same person" |
| r1: face kit on the 30 untouched players | 7.8 | 5 major, 6 minor. 22 locked |
| r2: 22 targeted fixes | 8.4, pass | No major. 5 minor pairs |
| **r3: the 5 minor pairs fixed** | **8.8, ship** | "No meaningful collision ... lock all 50 characters." |

**ChatGPT's scorecard, before → after:**

| Category | Before | After |
|---|---|---|
| Head shape variety | 5.7 | 8.2+ |
| Eye variety | 5.4 | 8.0+ |
| Nose and mouth variety | 5.8 | 7.3+ |
| Expression variety | 6.2 | 7.8+ |
| Art style consistency | 9.2 | 9.2 |

Art style consistency held: the cast still reads as one Vinyl world.

## What was wrong

Doc 94 built the face kit and gave recipes to the 20 review players. The other 30 were left for "Engine or Director, before the cast ships", so they were still on the default head, eyes, nose and mouth. That's the reused eye set.

## What changed

**The 30 (`recipes30.json`)** now have face-kit recipes: head, eyes, lids, nose, mouth, ears, extras and eye style. They follow doc 94's caps across all 50:

| Rule | Cap | Result |
|---|---|---|
| Big eyes | 1 in 6 | 7 |
| Wide heads | 1 in 10 | 5 |
| Bead + crescent eye styles | 1 in 4 | 9 |
| Crescent with a frown | Never | None |

- **New glasses frames, each one distinct:**
  - Kurt: thin green wire;
  - Cole: silver square wire;
  - Trev: small heavy black round;
  - Nikau: thick clear;
  - Greta: blue round;
  - Bazza: small grey wire.
- **The 20 doc 94 players are untouched.** Every collision involving them was solved by changing the other face, so their approved recipes stand.

## Files

| Path | What |
|---|---|
| `cast/facekit/recipes50.json` | **All 50 for Engine:** `facex`, `face` and head scale per player. Same keys as doc 94 |
| `cast/facekit/recipes30.json` | The 30 new recipes in builder terms (head, eyes, lids, nose, mouth, extras, eye) |
| `cast/facekit/heads50/*.webp` | Card heads for all 50 in their own kit, card camera (`head93`) |
| `cast/facekit/sheets/cast50-before-after.jpg` | **For Hayden:** before (6.4) and after (8.8), in test conditions. Grey names are the 20 doc 94 players, unchanged |
| `cast/facekit/sheets/cast50-kit.jpg` | All 50 in their own kits |
| `cast/facekit/tools/` | `assign105.py`, `r2.py`, `r3.py` (the passes as edits), `sheet.py` |

**Engine:**
1. Load `recipes50.json` into the cast, using the doc 94 port. No new rig features are needed; everything uses existing kit keys.
2. Add the new keys to the face cache key, as before.
3. Check a few at real size on a phone, including the in-match camera. ChatGPT judged card screenshots.
