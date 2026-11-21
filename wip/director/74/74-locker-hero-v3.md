# 74 · Locker hero under v3: the player's own figure at the locker (`TOPS_LK74`)

Director (art), Sun 22 Nov. Experience's v3 review: the women's Locker picture is a fixed photo of a brunette with a ponytail, not Mia's blonde bun. Asked for a v3-consistent Locker hero per base, or one neutral hero for all five.

## My call: neither. Use the player's own render.

| Option | Problem |
|---|---|
| 5 per-base pictures | Matches the base only. The doc 70 creator choices (hair, skin, cap, glasses, shirt) would still be wrong on 2 of the 3 live saves. The shirt still needs a recolour mask, which is what left the white blotches (doc 61 #3). And there's new art to keep in step with every face or hair round |
| One neutral hero (no person) | Always "right", but the Locker loses the player, which is the point of the screen |
| **The player's own `V.heroShot`** (doc 74) | **Always their character**, with every creator choice and their real shirt colour. No recolour and no masks. It's the same render the title and the level-up reward already use, so it's usually a cache hit, and it stays in step with every model round for free |

## What it is

- **Top layer:** `V.heroShot(save.look, name, tier, flight)`. That's the game's waist-up, three-quarter, transparent hero render (`TOPS_HERO8`, 2×), placed at `right 5% top 0 / auto 132%`, so the head and shoulders fill the right of the card and the name stays clear on the left.
- **Behind it:** **`lk_plate.jpg`** (new, 1200 × 800). It's the same Kauri Arms locker as `lk_m.jpg` (trophy, kit bag, hanging TOPS polo, towel, lamp) with the photo's person taken out. Engine's call is the same as today: `80% 30% / cover`.
  - **How I made it:** the mask is the difference between `lk_m` and `lk_f`, plus the shirt mask, closed and filled. The fill is an OpenCV inpaint.
  - **The inpainted area sits where the figure stands**, so it's always covered. It never shows alone: if the render isn't ready, the tier's venue shows, as today.
- **Behind that:** the tier venue (unchanged fallback).

## Where it applies (v3 only)

| Place | Today | Doc 74 |
|---|---|---|
| **Locker → Loadout hero** | `lk_m` / `lk_f` photo, shirt recoloured | Their render at the locker |
| **Level-up reward hero** (`img.rwhero`) | `rb.js` swaps career3's render for the recoloured photo | career3's own render is kept (their figure) |
| **Shirt reward tile** (incl. the first-level-up poster) | `rb.js` swaps career3's render (the figure in the reward shirt) for the `w_rw_shirt` recolour, which is the near-black "Racing green" square in doc 61 #6 | career3's render is kept. **This also closes doc 61 #6 under v3** |

With v3 off, or `TOPS_LK74=0`, it's exactly today's photos and recolour.

## Sheets

- `lk74.jpg`: today vs doc 74 for the 5 bases, the 2 live saves with creator choices, and Mia in a teal shirt pick. 390 width, mocked from the real renders.
- `lk74_ingame.jpg`: **in game**: r8 today | doc 74 Kai | doc 74 Mia (iPhone 13, `?v3=1`, the Locker tab).

## Patch

**`r74_locker_hero.patch`** against **rel-v3-r8 @ 168b507** (applies clean; also on 9e34736). It touches `rb/rb.js` (12 lines) and adds the plate to `s3/manifest.json` and `s3/have.json`.

**Asset:** `lk_plate.jpg` goes in `s3/assets/rb/` (that folder is gitignored on the branch, so the file is shipped separately here, like the other rb images).

**Code notes**
- `V` is a script-level const, so the check is `typeof V !== 'undefined'`; `window.V` is undefined. My first pass missed this and silently kept the photo.
- `heroShot` returns `''` while the hair library loads. The card then shows the venue and fills in on the next Locker render, the same behaviour as the title.

## Checks

| Test | Result |
|---|---|
| In game, Locker, Kai and Mia, `?v3=1` | Their own figures, no page errors (`lk74_ingame.jpg`) |
| `tests/rb-locker.js` (v2 path) | Same result as r8 without the patch. It **fails the same way on plain r8** locally (recolour reads the pending scene; a local asset path), so it's not caused by this patch. Please run it in your normal setup |
| `tests/asset-refs.js` | Only the local `img/` misses that plain r8 has too |
| Cost | `heroShot` is shared with the title and the reward (cached by look). One fewer recolour pass on the Locker |

## Not done here

- **A ChatGPT A/B on the composition** (figure size and placement). The knobs are the CSS position/size string in `v3LockerBg`.
- **The level-up reward overlay** wasn't driven in a capture. The code path is career3's own render, now simply not overridden.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc74/`:
- `r74_locker_hero.patch`
- `lk_plate.jpg`
- `herorender-ref74.js` (renders `V.heroShot` for any looks)
- this doc

Sheets: `lk74.jpg`, `lk74_ingame.jpg`.

Owner: Experience (`rb.js`), with Engine shipping the plate.
