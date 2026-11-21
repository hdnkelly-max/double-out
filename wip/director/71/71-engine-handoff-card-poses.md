# 71 · Engine handoff · a pose and composition per pro card (`V3CARDPOSE`) + Mia call + a mood fix

Director (art), Sun 22 Nov. ChatGPT, 8D: the pro cards read templated (the same pose and body language).

**Patch:** `r71_cardposes_game4.patch` against **`rel-v3-r8` @ 9e34736**. It applies clean and adds 40 lines.

## Sheets

- `cards71.jpg`: the 9 cards. Row 1 is today's r8 art; row 2 is doc 71.
- `mood71.jpg`: the mood fix (below).

The nameplate text on the mocks is only for the sheet; the art files carry no text.

## 1. The 9 cards: one pose and composition each

**Where it lives:**
- `V3CARDPOSE[cardId]` holds each card's data:
  - `pose`: the PERS23 spec format (clip and moment, spine/head offsets, both arms aimed in the figure frame, hand shapes, dart, face mood);
  - `cam`: yaw, distance, height, look-at height, side shift, fov;
  - `plate`: the crop centre on `v6.jpg`.
- `window.TOPS_V3CARDPOSE.apply(fig, id)` poses a figure for its card.
- To make that work, `v3PersApply` takes an explicit spec, so any v3 figure can wear a pose without a PERS23 base.

**Your render:**
- Pose with `TOPS_V3CARDPOSE.apply(fig, id)`, not `cheer` at .4.
- Take the camera and the plate crop from `table[id]`.
- Everything else stays as the doc 67 spec: venue relight, the blur, the glow, 2×, no text.

| Card | Pose | Composition |
|---|---|---|
| **Littler** (`nuke`) | **Arms flung wide**, fists up, chest out, shouting | Front, low, fills the card. **The widest silhouette** |
| **van Gerwen** (`green`) | **Double fist pump**: elbows down, fists up by the shoulders, leaning in, shouting | Tight 3/4 from his right, waist-up |
| **Price** (`price`) | **The flex**: both arms out and bent up, square on, gritted grin | Dead front, low and wide. The second-biggest silhouette |
| **Humphries** | **Calm**: one finger to the sky, the other hand easy, small smile | From **his left** (the only one), figure right of centre |
| **Wright** | **The showman**: shimmy with the dart held high, hip out, head tilted, big grin | **High** camera, 3/4 |
| **Smith** | **Points at you**: leaning in, jaw set, smirk | Tight, near front |
| **van Barneveld** | **Arms up in a V**, open hands, face to the lights | **The wide shot**: smaller under the rig |
| **Anderson** | **Unbothered thumbs-up** at the chest, weight on one leg, small smile | 3/4 from his right, figure left |
| **Taylor** (`power`) | **One fist up** by the head, the other clenched low, chin up | Low 3/4 |

**What each card varies:**
- Silhouettes run from wide (Littler, Price) and open (van Barneveld) to compact (Anderson, Smith).
- Camera height ranges low / level / high, with Humphries the only one seen from his left.
- Faces range shout / grin / smile / smirk, so no two cards share a face.

**Likeness:** body language only. Each pro still carries just his recipe (hair, beard, build, colours). None of these are copies of anyone's trademark celebration.

**Checks:**
- **Clip check on every card pose** (`TOPS_S3CLIP`, about 18,000 checks a card): **0 fails** on all 9. Price's first flex put a fist into the skull (2 hits); the elbows came down and the forearms turned out.
- The dart is hidden on 8 of the 9 cards; Wright holds it up, and it clears.
- No runtime cost: the table is only used by the card render.

**Reference:** `card-render-ref71.js` renders a card with `NEWPOSE=1` (the alpha solved over black and white, as doc 67), and `mk71.py` / `mkcard.py` do the composite. Use your own 2× render for the shipped art.

## 2. Mia: no change this round

I looked for a tidy against the poster that would be a clear win, and there isn't one left in the current shape.
- Doc 68 took the volume out of the sides and lifted the crown.
- **What still separates her from the poster is a shape we don't have:** the loose S-curl strands hanging in front of each ear.
- A tidy (smoothing, colour, strand lines) would only shuffle doc 68's balance for a coin-flip score.

If you want the chase to 9, it's a scoped job, not a tidy:
- two front-of-ear curl strands;
- the throwing-side one routed through the dart keep-out;
- the dart check on all 6 places;
- a sheet against the poster.

About an hour. Your call.

## 3. Fix found on the way: moods wiped the painted beard work

`v3Mood` (PERS23 faces) refills the face rectangle with flat skin and redraws the sheet. That **erased doc 68's Dazza beard junction and the doc 67/70 painted stubble** whenever a mood played (`mood71.jpg`: Dazza celebrating, with the skin ring back around his mouth).

**Fix (`TOPS_DOC71=0` turns it off):**
- The skin-map paint passes are now one function, `v3SkinPaint`, used by the build and by moods.
- A mood redraws on a scratch copy, re-paints, and copies only the face rectangle back.
- Only figures that have stubble, or Dazza, take the scratch path; everyone else is unchanged.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG` (TOPS Vinyl v2), path `doc71/`:
- `r71_cardposes_game4.patch`
- `card-render-ref71.js`
- `mk71.py`
- `mkcard.py`
- this doc

Sheets: `cards71.jpg`, `mood71.jpg`.

Local `director-wip`: `wip/director/71/`.

## Note

The r8 cards were rendered with the look-alike recipes (`s3pros` on). The decision was that cards follow the shipping flags, where `s3pros` is off, so the shipped pro cards should show the seeded figures. These sheets follow your r8 renders for comparison. Re-render with the shipping flags, or confirm the change of plan.
