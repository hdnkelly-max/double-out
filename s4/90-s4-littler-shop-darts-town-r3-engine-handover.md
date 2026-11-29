# 90 · Vinyl Littler, shop dart photos, Tui Downs to 9: the Engine handover

Director, Sun 29 Nov. All of this is on branch `dir-s4-art`, for Engine to wire behind `?s4=1`.

- The builder spec is doc 89.
- Cast and town round 1 are doc 88.
- Live town demo: the "Tui Downs Art" artifact (v2). Query switches:
  - `?tod=morning|day|golden|night`
  - `?art=0` (old boxes)
  - `?blade=1` (text blade signs)
  - `?fps=1`

## ChatGPT verdicts

| Piece | Score | Status |
|---|---|---|
| Circuit cast, integrated (builder applied to all 50) | 7.2 → 8.3 → 8.7 → **9.1** | **Locked**: roster, recipes, presets, kits |
| Character builder spec (doc 89) | **9.0** (implementation 9.1) | **Locked** |
| Vinyl Littler | **8.5**, about 8.8 after the jaw fix | Approved |
| Shop dart photos (5) | **8.7**; micro-grip redone | Four images locked at 9.0–9.4 |
| Tui Downs town art | 8.4 → 8.8 → **9.1** | **Locked**: all six categories at 9 or above, golden hour 9.4 |

## 1. Vinyl Littler: `s4/pros/`

- `littler_s4.json` replaces `S3PRO.littler`. It can also ship in `s3/pros/pros.json`.
- The recipe follows the doc 59 likeness rule (recipe only):

| Property | Value |
|---|---|
| Hair | swept, #3a2416 |
| Facial hair | stubble |
| Build | heavy (`big: true`) |
| Jaw | 1.16 |
| Shirt | purple #4b2a8a |
| `stripe` (sweeps) | yellow #f2c230 |

- **`stripe` is new on a pro recipe.** It works today because `s3Look` copies every S3PRO key into the look.
- Renders: `littler_head.png`, `littler_lift.png` (with the Sid Waddell trophy), and `littler_r1_sheet.jpg` (the four candidates next to the other pros).
- Pro look-alikes stay behind `?s3pros=1`. Hayden said at 10:32 that they're a patch after launch.

## 2. Shop dart photos: `s4/shop/`

**The five photos** are 1024² product shots on slate, plus 384 px thumbnails, in webp, 460 KB in total. The shop sells real branded darts, so each photo shows an **unbranded barrel type**, shared by the darts of that type:

| Photo | Shop darts |
|---|---|
| brass | Winmau Neutron |
| straight | Unicorn Core XL, Gary Anderson Phase 5 |
| micro | Harrows Supergrip, Target Vapor8, Littler Gen 1 |
| razor | Red Dragon Razor Edge, Aspinall G2, Shot Zen |
| heritage | MvG Exact, Taylor Power 9Five |

- The mapping is in `dart_photos.json`.
- **ChatGPT requirements**
  - Show "Illustrative barrel type" on the product detail screen.
  - Nothing in the photos may suggest a throw advantage.

## 3. Tui Downs rounds 2 and 3: what changed since doc 88

Everything is in `ref/town-art.html`. The diff against the Producer's prototype is in `ref/town-art.diff`, and the patch script is `ref/town-art-patch.py`. The art is `art/*.webp`, **0.83 MB** in total (budget 1.5 MB).

| Fix | How |
|---|---|
| Side walls | The camera-facing side wall is a quad textured with a 9% strip cut from that facade's own edge (inset 5%, from 30% to 90% of its height), tinted #a9a6a8. The same atlas and mesh are used, so there are no new files. |
| Trim lip and fascia | A thin trim cap on top of each front, plus dark fascia strips around the roof edge, merged into the static mesh. |
| Roofs | One procedural 256² corrugated-iron canvas, weathered, `RepeatWrapping`. UVs repeat every 1.6 m. It is tinted per building by vertex colour (`ART_WALL.roof`). 1 draw call. |
| Contact shadows | A soft dark gradient strip (1.1 m) on the footpath along every front. 1 call, `depthWrite false`. |
| Arena | Its own mesh. `fog: false`, but its colour is lerped 25% toward the fog colour so it still sits in the haze. Brightness is ×(1 + .18·glow). Glow layer opacity is `.12 + .88·glow`, so it is quiet by day. Four searchlight beams live in **one** merged mesh and only show when glow > .3 (golden and night). |
| Venue icon signs | No text, hung where the text blade signs were. Pub crest (pint, board, crossed darts) 1.55 m; RSA poppy 1.45; Golden Fry fish 1.15; Dairy cone 1.05; TAB shield 1.0; flat house 0.62 at the gate. They are in `town_props.webp` as `icon_*`. |
| Time of day | Morning is cool and soft, midday flat and harsh, golden warmer, night cooler. Values are in `TODS`; golden hour is the hero state for promo shots. |
| Night readability | Player emissive #2c241e, prop and sign emissive #3a2c1c, ground emissive #15151c, porch-light glow at the flat door. |
| Wires | 0.018 m. |

**Budget in the demo:** 21–26 draw calls, 66–68k triangles. The 20 fps on the sheets comes from the headless software renderer, not a phone.

**One layout note (Engine, not art).**
- The camera clamps x to ±1, so the flat, set back 1.6 m, only shows at the right edge.
- Either bring the flat 1 m forward or let the camera ease toward it when you are near.

## 4. Handover checklist for Engine

1. Copy `s4/town/art/*.webp` and `town_art.json` into the build. Hash them through build.js and load them via Cache Storage, like the S3 plates.
2. Port the `ART` blocks from `ref/town-art.html` into the town scene (diff in `ref/town-art.diff`):
   - facade, glow, side wall, roof, shadow and arena meshes;
   - `TODS` and `applyTod`;
   - props and icons;
   - ground bands;
   - sky cylinder.
3. Keep the prototype's places, door cards and walk logic. The art changes no gameplay geometry beyond lower boxes and new obstacles at the poles.
4. Cast:
   - swap AINAMES for `s4/cast/cast.json` by level;
   - apply `faceShape`, `expression` and `kit` per doc 89;
   - reconcile the town's place cards to the cast names (already done in the demo).
5. Builder: doc 89, with the prototype diff in `s4/builder/builder-proto.diff`.
6. Shop: `s4/shop/`, plus the caption.
7. Littler: `s4/pros/littler_s4.json`, behind `?s3pros=1`.
8. Device check on Hayden's iPhone and David's Android with `?fps=1`. Targets are 30 draw calls and 150k triangles or fewer, and the town freed before a match starts.
