# 67 · Engine handoff · the 4 pros on v3 (`TOPS_CAST67`) + the card-render spec

Director (art), Sun 22 Nov. Producer, from the doc 61 audit:
- The pro cards are old flat renders.
- The pros keep their v2-era reads under V3CAST.

Asked for:
1. v3 looks for the 4 pros, kept recognisable from their current reads, with no closer likeness than now.
2. A card-render spec Engine can run with the v3 figure, so the opponent and pro cards match the in-game figures.

**Patch:** `r67_cast_game4.patch` against **eng-skin52 a69e8a8 + the doc 66 patch** (one hunk sits next to doc 66's Dazza lines). It's 17 added lines.

**Sheets:**
- `pros67.jpg`: per pro, the card today | v2 in game | v3 doc 59/59b | v3 doc 67 | a card mocked up to this spec.
- `cards67_opp.jpg`: Big Mal's painted card next to the same card rendered to this spec, plus Humphries' old flat render.

All in game on a69e8a8 + doc 66, `?v3=1&v3cast=1&s3pros=1`.

## 1. The 4 pros (Littler, van Gerwen, Price, Humphries)

**Likeness rule held:** the pros still carry only their v2 recipe:
- hair style and colour;
- beard type;
- build;
- shirt colours;
- the v2 jaw and nose numbers.

There's no face caricature and no signature (`V3SIG` still has no pro entries). Doc 67 only fixes three things that were rendering wrong on the v3 cast:

| Fix | Before (doc 59/59b on a69e8a8) | Doc 67 | Who it touches |
|---|---|---|---|
| **Dazza's beard signature leaked onto the cast** | `beardL` turns on Dazza's r21b signature (handlebar tips curling up, strand grooves, richer colours) from global flags. So every cast member with a full beard wore **Dazza's moustache** | The signature is off for the cast (`!L._cast`). The cast gets the plain r15 trimmed beard with a straight moustache | Price, Humphries, and also Big Mal and Pete |
| **Stubble showed as a pale patch with a hard top edge** | A 2.2 mm shell in a skin-beard mix. It rendered lighter than the calibrated v3 skin, with a visible step on the cheek | **Painted into the skull's skin map** (`v3Stubble67`): a soft speckled shadow over the same beard area, with a wide soft edge, in the skin material. No shell, no edge | Littler, and also Jonno, Dave Hurring, Kev Marsh |
| **The goatee didn't read from the front** | The chin patch started under the mouth hole (θ > 2.66), so from the front only a moustache showed | The mouth hole is smaller for the goatee, so the patch starts just under the lower lip and reads as a goatee | van Gerwen |

**Recognisable from the current reads:**
- **Littler:** heavy, short dark hair, stubble, black shirt with red-orange trim.
- **van Gerwen:** bald, dark goatee, green shirt.
- **Price:** big build, black buzz, full black beard, blue shirt.
- **Humphries:** short brown hair, full brown beard, blue shirt.

**Switches:**
- `TOPS_CAST67=0` gives doc 59/59b exactly.
- `TOPS_CAST67P = {stubble:{a, edge, grain}}` tunes the painted stubble.
- v3 only. The five player bases are untouched: Dazza keeps his signature beard because he isn't `_cast`.

## 2. Card-render spec

### What a card shows

**Rule: a card shows the figure the game builds for that name, under the shipping flags.** Engine renders it with the game's own `makeFigure(lookFor(name), name)`, so the card and the match can't drift.

Two consequences:
1. **`s3pros` is off by default** (Hayden 10:32: the look-alikes are a post-launch patch). With it off, the game builds the pros as seeded Vinyl figures, so **shipping cards show those seeded figures, not the look-alike recipes**. This sheet shows the recipes (`s3pros=1`) because that's what Producer asked to see. When the look-alike patch ships, re-render the cards with it.
2. A card re-renders whenever its figure changes: a style patch, a V3CARD edit, a skin calibration. Add the render to the release checklist.

### Which cards

| Set | Cards | Do |
|---|---|---|
| **Ally Pally Legends**, game-built pros | Price, Wright, Smith, van Barneveld, Humphries, Anderson, Power (old flat renders today); Littler, van Gerwen, Taylor (**no art shipped**) | **Render to this spec** |
| Legends, painted | Sherlock | Keep (painted like the regulars) |
| **Kauri Arms Regulars**, opponents with a card | Big Mal, Shazza, Pete, Deano, Jonno | **Keep the painted cards.** Producer's ruling: the card art is canonical, and doc 59b builds their 3D from the card, so they already match. Rendering these would replace canonical art with a weaker read (see `cards67_opp.jpg`) |
| Regulars, open | Tama (bald tattooed card vs the player Tama), Kev (the card is Kev Mercer, not opponent Kev Marsh) | Hayden's call first |
| Seeded opponents with no card | Dave Hurring, Lisa Tane, Kev Marsh | No card today. If one gets added, render it to this spec with the Regulars background |

So the full set of 12 matches the game like this:
- 5 opponents through 59b (the 3D follows the card);
- 4 pros through this render;
- 3 opponents who have no card.

### Render settings

| | Spec |
|---|---|
| **Figure** | `makeFigure(lookFor(name), name, 0)`, flags as shipped, `?v3=1` + V3CAST. Dart hidden (`fig.userData.dt.visible=false`) |
| **Pose** | Clip `cheer` at t = 0.40 of its length (both fists up, face to camera, mouth open). When doc 60 `PERS23` lands, a character with a `V3PERS.sig` signature uses that instead. The pros have none, so `cheer` |
| **Camera** | Perspective, fov 30°. Placed 4.4 m from the head bone at yaw −22° (the figure's right 3/4), 0.30 m below the head bone, looking at a point 0.42 m below it. Figure facing +z, root at origin |
| **Output** | 700 × 1050 webp (q90) at `s3/assets/cards/art/<id>.webp`. Render at 2× (1400 × 2100) and downsample |
| **Safe area** | The card shows the art with `cover` into a 606 × 775 window, then ×1.04 for tilt. Visible art is about **x 15–685, y 95–955**. Keep the head top and fists inside **y ≥ 120**. The legs run out of the bottom edge; nothing important goes below y 900 |
| **Lighting** | The v3 env rig of the card's venue: `TOPS_V2LIGHT.relight` with `stage` for Legends and `pub` for Regulars, at match-cam exposure. No extra card lights, so the card colours match the match |
| **Background** | The **figure-free match venue paintings**: Legends use `s3/img/v6.jpg` (the Palace stage), Regulars use `v0.jpg` (Kauri Arms). Crop 2:3 from the full height, centred at x ≈ 1000 (v6) or 520 (v0), so the board sits behind the figure's raised fist. Gaussian blur 3 px at 700 wide, brightness ×0.82 |
| **Composite** | Figure over the plate with a real alpha (render to an alpha target, or render twice over black and white and solve the alpha). A soft warm glow behind the figure: the figure's alpha blurred 28 px, warm white at 35%. No floor shadow (feet are out of frame) |
| **Frame and text** | Unchanged: `frame_<rarity>.webp` from `tc/cards.css`. **The art file carries no text**: the nameplate is live in the card UI |

**Reference implementation** (what made the mock):
- `card-render-ref.js`: Playwright harness. With `CARD=1` it renders the figure at 460 × 690 with the alpha solved over black and white.
- `card-composite-ref.py`: plate crop, blur, glow and frame.

Engine's version should render at 2× and use the game's venue relight.

## Checks (a69e8a8 + doc 66 + this patch)

| Test | Result |
|---|---|
| `s3-dart-cast.js`, 12 figures, k 0.01, 6 places, `TOPS_CAST67=1` | **PASS**, 25,968 samples. Price 14.6 mm (15.6 off), Big Mal 18.1 (19.3), Pete 20.2 (21.5), Humphries 24.1 (24.8). Stubble wearers have nothing within 60 mm (the shell is gone) |
| Same, `TOPS_CAST67=0` | PASS, as doc 59b |
| Cost | Stubble: one canvas pass over about a third of the skull map at build, and one fewer mesh per stubble wearer. Goatee and beard: no change |

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG` (TOPS Vinyl v2), path `doc67/`:
- `r67_cast_game4.patch`
- `s3-dart-cast.js` (now takes `G='{...}'`)
- `card-render-ref.js`
- `card-composite-ref.py`
- this doc

Sheets: `pros67.jpg`, `cards67_opp.jpg`.

Local `director-wip`: `wip/director/67/`.

## Decisions for Producer / Hayden

1. **Confirm that the cards follow the shipping flags**, so the look-alike reads stay off the cards until the look-alike patch ships.
2. **Confirm the Regulars stay painted.** I recommend it.
3. Tama and Kev cards, as before.

## Risk

LOW: cast-only facial hair, one switch. The card render is new Engine tooling with no runtime cost.
