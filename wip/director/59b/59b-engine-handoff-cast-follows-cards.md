# 59b · Engine handoff · the v3 cast follows the card art (`TOPS_V3CAST` + `TOPS_V3CARD`)

Director (art), Sun 22 Nov.

**Producer's decision:** the opponent card art is canonical. Under v3, every seeded opponent who has a card is built to look like the card.

**This replaces doc 59's patch.** `r59b_cast_cards_game4.patch` is the whole cast against **4.21** (`origin/src` 1a89a88): doc 59 rebased onto 4.21, plus the card looks. Don't apply doc 59's patch as well.

**Sheet:** `cast59b.jpg` on TOPS Vinyl v2. Per figure: card | v2 today | v3 59b, full figure and face.

## Who changes

The match opponents who have a card in the Kauri Arms Regulars set.

| Opponent | Card | v3 look now (was v2 seed) | Kept off |
|---|---|---|---|
| **Big Mal** | bigmal | **Heavy build, near-shaved head, full black beard**, brown skin (nearest base: Tama), black TOPS polo with red stripe. Square bearded grin. Was a skinny, bald, clean-shaven, light-skinned man | Shoulder tattoo |
| **Shazza** | shazza | Female, **pale-blonde spiky crop** (new `spikyC` style), gold hoop, maroon polo with white stripe, knowing smirk. Was short black hair | Towel prop |
| **Pete the Plumber** | pete ("Pete's Stag") | **Ginger short hair and full ginger beard**, heavy build, black polo, and the **stag-do tiara** (silver band, five points, pink heart: his card's signature). Was grey curls, white cap, goatee | Pink boa, tutu |
| **Deano Marsh** (rival) | deano | **Blond mullet** (`mulletC`) **and blond walrus moustache**, standard build, maroon polo. Was a blond buzz with a full beard, heavy | Beer |
| **Jonno** (mate) | jonno | **Brown quiff, stubble**, black polo with red stripe. Was a black buzz, clean-shaven | Whistle lanyard |

**Unchanged:**
- **Tama Rewiri:** his card (bald, tattooed) clashes with the player character Tama. Seeded look kept until Hayden decides.
- **Kev Marsh:** the card's "Kev Mercer" is a different person (the squad mate in the messages). Kev Marsh stays seeded. **Flag:** if they're meant to be one man, say so and I'll map him to the card (grey hair, older).
- **Dave Hurring, Lisa Tane:** no card. Doc 59 recipe; Lisa's v3 fix stands.
- **Pros:** keep their v2 reads (doc 59). Re-rendering their cards is yours, later.

## How

- `V3CARD[name]`: the card's body, skin, hair, hair colour, facial hair, beard colour, shirt and stripe.
- `v3Cast` merges it over the seeded recipe **before** the skin, hair and beard mapping. So the card looks go through the same doc 59 path:
  - nearest-base skin (`V2SKIN`);
  - hair23-set styles;
  - `beardC` on the v3 face.
- New: `spikyC` (Shazza's crop) and `tiaraC` (Pete).
- `V3SIG` was retuned for Big Mal, Shazza, Deano and Jonno to the card expressions.
- **Switches:**
  - `TOPS_V3CAST` puts the cast on v3, as in doc 59;
  - `TOPS_V3CARD=0` keeps doc 59's seeded recipes under v3 for comparison.
- **v2 is untouched.** With V3CAST off, every opponent is exactly today's.

## Checks (in-game, 4.21 + this patch, `?v3=1&v3cast=1&s3pros=1`)

| Test | Result |
|---|---|
| Dart vs hair / beard / cap / tiara / hoops, k 0.01, 6 places, 12 figures (`s3-dart-cast.js`) | **PASS**, 25,968 samples. Big Mal 13.9 mm (beard), Pete 15.6 (beard), Jonno 24.7. **Price 9.2 mm**, see below |
| Clip test, 12 figures × 19 clips (`s3-clip-cast.js`) | **PASS**, 34.6M checks (Big Mal and Pete heavy builds included) |
| s3-match, knob off | **PASS** |
| Cost | Same as doc 59: 70–93 draw calls, 126–132k tris per figure. The tiara adds 2 meshes |

**Price, 9.2 mm.** His figure is unchanged by 59b (no card), but on 4.21 his closest dart is 9.2 mm. On 85179f4 it was 14.6 mm, so something in the 4.18–4.21 throw / V2POST path brought the dart nearer his beard. It still passes the 8 mm line. Watch it in round 8; if it drops below, trim his `beardC` full beard (`BEARD_P.chin`) like Humphries'.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG` (TOPS Vinyl v2), path `doc59b/`:
- `r59b_cast_cards_game4.patch`
- `s3-dart-cast.js`
- `s3-clip-cast.js`
- this doc

Sheet: `cast59b.jpg`.

Local branch `director-wip`: `wip/director/59b/` (pushes once push access is granted).

## Risk

LOW–MEDIUM, as doc 59. It's one more data table. The tiara is the only new prop near the head, and it sits on the crown, away from the dart band.
