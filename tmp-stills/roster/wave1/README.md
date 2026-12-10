# Wave 1 rebuilds (Director, 10 Dec 2026)
Pipeline per doc 13: ChatGPT casting image (anchor 04_tane, doc 87 prompt), Tripo HD Model (20000 polys, 2K, PBR, Ultra Mesh off, 45 cr), Retopology triangle Smart Mesh 20000 (35 cr), Auto Rig Mixamo (20 cr), export GLB 2K with skeleton.
Raw Tripo exports, not yet through the engine tint mask, meshopt or 512 px texture step.
| Character | Casting image | GLB | Status |
|---|---|---|---|
| Big Mal | bigmal/01_bigmal.png | bigmal/07_bigmal_rig.glb | rigged, portraits rendered |
Portrait sheet: bigmal/bigmal_sheet.png (old stand-in Tane, new Big Mal at 256, 48, 24).
| Shazza | shazza/02_shazza.png | shazza/08_shazza_rig.glb | rigged, portraits rendered (reads female, spiky blonde) |
| Pete the Plumber | pete/03_pete.png | pete/09_pete_rig.glb | rigged, portraits rendered (ginger beard; tiara not built, template bans props) |

## Shazza v2 (11 Dec)
Regenerated after ChatGPT scored v1 7.5/10 (jaw androgynous). Softer jaw, fuller lips, lashes. Files in `shazza/v2/`. Cost 100 credits. Awaiting ChatGPT re-score; raw GLB still needs engine tint mask, meshopt, 512 px textures.

## Wave 1b (11 Dec): Dave Hurring, Gaz Pritchard, Tama Rewiri
Look specs from Experience (face kit and roster data). Casting art from ChatGPT (anchor: 03_pete), same Tripo pipeline, 100 credits each. Sheet: `wave1b_sheet.png` (256, 48, 24). Raw GLBs, same engine steps pending (tint mask, meshopt, 512 px, OPP_CAST, look.sex).
| Dave Hurring | dave/11_dave.png | dave/11_dave_rig.glb | rigged, portraits rendered |
| Gaz Pritchard | gaz/12_gaz.png | gaz/12_gaz_rig.glb | rigged, portraits rendered |
| Tama Rewiri | tama/13_tama.png | tama/13_tama_rig.glb | rigged, portraits rendered |

## Grade pass (11 Dec): `graded/`
Texture-level fixes baked into the GLBs (`*_g.glb`, base colour only, rig untouched). Script `graded/grade1b.py`: skin regrade by colour cluster sampled from cheek and forehead (soft mask, blurred), plus ray-cast UV painting for the Tama scar, Dave lids, Gaz freckles and Shazza roots. ChatGPT re-rate 9.2/10 overall: Shazza 9.2 SHIP, Gaz 9.6 SHIP, Tama 9.3 SHIP, Dave 8.8 FIX then P1 applied (warmth cut 25%, not re-rated). Engine can take these GLBs as the cast source instead of the raw ones.

## Wave 1c (11 Dec): Lisa Tane and Mere Hohepa
Look specs from Experience. Lisa (face kit): female, mid brown #a8693f, near-black ponytail, round glasses, silver earring, navy shirt. Mere (name-seeded): fair #f1c9a5, long grey hair, black shirt, older woman, beard flag overridden. Same Tripo pipeline, 100 credits each. Files in `lisa/` and `mere/` (casting, rig GLB, portraits 512 and 256). Lisa's skin came out too light, so `graded/lisa/14_lisa_rig_g.glb` has it regraded to #a8693f (`grade1b.py lisa`, wider cluster tolerance). Mere ships raw. Sheet: `score_sheet_lisa_mere_dave.png` (Lisa graded, Mere, Dave at warmth -25%).
| Lisa Tane | lisa/casting.png | graded/lisa/14_lisa_rig_g.glb | SHIP |
| Mere Hohepa | mere/casting.png | mere/15_mere_rig.glb | SHIP |
