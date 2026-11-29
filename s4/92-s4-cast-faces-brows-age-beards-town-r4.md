# 92 · Cast faces: brows, age lines, facial hair density (plus town r4)

Director, Sun 29 Nov. For Engine, behind `?s4=1`. This adds three knobs to the builder spec in doc 89 and does not replace it.

- Branch `dir-s4-art`.
- Sheets:
  - cast: `s4/cast/sheets/`;
  - town: `s4/town/sheets/`.
  - The same sheets are on the Review Board as `#cast92b-compare`, `#cast92b-after` and `#town4`.

## Status of the Producer's 18:37 list

| # | Ask | Status |
|---|---|---|
| 1 | Builder spec: face shapes, resting expressions, kit branding | **Done in doc 89** (ChatGPT 9.0) |
| 1 | Builder spec: brows, age lines, facial hair density | **New, this doc.** Cast mock-up re-rendered: ChatGPT 7.8 > 8.7 > **9.1**; 64 px check **9.2, locked** |
| 2 | Vinyl Littler | **Done in doc 90** (8.5). `s4/pros/` |
| 3 | Five shop dart photos | **Done in doc 90** (8.7, four at 9.0–9.4). `s4/shop/` |
| 4 | Town: building sides, one sign shape per venue | **Done in doc 90** (town 9.1 locked) |
| 4 | Town: Arena bloom down 15–20% at golden hour | **New.** −18% measured. ChatGPT 9.3 |
| 4 | Town: light around the player at night | **New.** ChatGPT 8.8; softened as asked. Town holds **9.1** |

## 1. Cast faces: ChatGPT verdict

| Piece | R1 | R2 |
|---|---|---|
| Cast distinctness (before: 7.8) | 8.7 | **9.1** |
| Brows | 8.8 | **9.3** (the knob that does the most work) |
| Facial hair density | 8.6 | **9.1** |
| Age lines | 8.1 | **8.8** |

ChatGPT's verdict: "Lock the feature set."

**64 px acceptance test (shuffled, no names, front and 3/4): 9.0, then 9.2 after two recipe fixes. All 50 are locked.**

| Fix | Change |
|---|---|
| Age 1 vs age 2 | Age 1 is now light crow's feet only; under-eye creases and nasolabial folds start at age 2 |
| Nate looked like Dale | Brown quiff, no glasses (`mkcast.py` FIX4) |
| Greta looked like Deano | Golden bun with glasses, a combination no one else has. Platinum was tried first and twinned her with Ellie |

The sheet is `s4/cast/sheets/cast92-64px-check.jpg`. ChatGPT: "no new obvious twins; further recipe changes: none".

## 2. The three knobs

All three ride on systems the rig already has. There are no new meshes or art files. Each one is merged into `v3face`, the same way `faceShape` is.

### Brows (`brows`: soft | straight | heavy | arched)

Brows use the existing r18 brow stroke. The preset fills `v3face.b18`:

| Preset | T (thickness) | A (arch) | U (lift) | I / O (inner / outer drop) | tp (taper) |
|---|---|---|---|---|---|
| soft | 12 | 22 | 10 | | .85 |
| straight | 26 | −2 | 0 | 6 / −2 | .25 |
| heavy | 48 | 8 | −8 | 8 / 0 | .20 |
| arched | 16 | 52 | 12 | 0 / 10 | .90 |

Rules:
- Women get 78% thickness and never the heavy preset.
- Grey hair at age 2 or above gets grey brows (`C #8d8984`).
- **Brows are not tied to expression.** The assignment deliberately mixes them (determined + soft, cheeky + straight, and so on), as ChatGPT asked. Otherwise players learn the rule and the faces feel templated again.

### Age lines (`age`: 0–3)

Age lines are painted on the face sheet after the brows. They use a 50% darker skin tone, drawn as round-capped strokes.

| Age | Lines |
|---|---|
| 0 | None: a clean face |
| 1 | Light crow's feet only (2 rays) |
| 2 | Adds the under-eye crease, nasolabial folds, forehead lines and a third crow's-foot ray |
| 3 | Broader and stronger strokes (+3 px, +0.1–0.12 alpha), plus a frown pair between the brows |

### Facial hair density (`facialHairDensity`)

| Face | Grade | Value |
|---|---|---|
| Stubble | light / medium / heavy | `stubA` .22 / 1.0 / 2.0 |
| Full beard | trim / full / bushy | `beardD` .5 / 1.0 / 1.85 |

How each one is drawn:

- **Stubble** is a speckled jaw-and-cheek band on the **front face sheet**. On the chibi head, the old skull-map stubble sits under the chin where the camera can't see it. The skull-map pass also takes `stubA`, clamped at .92.
- **Beard density** scales the beard shell's thickness, so it changes the silhouette as well as the shade.

### Prototype code

The prototype is in `s4/builder/builder92-proto.js`. It has three small changes to the v3 rig, and each one is quoted.

## 3. Data

`s4/cast/cast.json` now also has `age`, `brows` and `facialHairDensity` for all 50 players. The generator is `assign92.py`.

| Field | Distribution |
|---|---|
| age 0 / 1 / 2 / 3 | 12 / 14 / 18 / 6 |
| brows straight / soft / arched / heavy | 16 / 13 / 11 / 10 |
| stubble light / medium / heavy | 2 / 2 / 2 |
| beards trim / full / bushy | 3 / 3 / 3 |

**How age is assigned.** Age comes from each player's bio:
- Veterans (age 3): Aunty Rua, the Colonel, Frank, Hemi, Nev, Deano.
- Young (age 0): Jonno, Kev, Ellie, Tia, Jake and others.

**Grades are spread evenly.** Stubble and beard grades rotate in order instead of coming from a hash, so all grades appear.

Presets are in `s4/builder/builder_presets.json`, under `brows`, `age` and `facialHairDensity`.

**Player creator.** Add Brows (4), Age (4) and Facial hair density (3) next to face shape and resting look. They are free, with no unlock.

**Real pros.** As in doc 89, these knobs are **never** applied to real-name pros. They stay recipe-only.

## 4. Acceptance criteria

1. The default face reproduces today's rig: no `age`, no `b18` override, no `stubA`, `beardD` 1.
2. Age lines and stubble sit on the face sheet, so they move with expressions and never draw over the eyes or mouth. Check `smirk`, `o` and a celebration face.
3. Stubble never paints on a clean-shaven face.
4. Texture cache keys include `age`, `b18`, `stubA` and `beardD`.
5. Run a 64 px cast check, shuffled with no names, after the builder lands.

## 5. Town r4 (`s4/town/ref/town-art.html`, round 11 in `town-art-patch.py`)

| Change | How | ChatGPT |
|---|---|---|
| Arena bloom at golden hour only | Glow layer ×0.72, beams ×0.82, and the Arena brightness lift at 60%. Bright energy over the Arena went from 12.9 to 10.5 (**−18%**). | 9.3, "not too dim" |
| Night light on the player | A warm additive ground pool, 4.2 m wide, that follows the player (1 draw call). Opacity is `(glow − .6) × 1.44`, so it only shows at night. Soft falloff. The figure's emissive is #382c22. | 8.8, then softened 18% with a softer edge, as asked |

Budget: 20–28 draw calls and 64–68k triangles, under the targets of 30 and 150k.
