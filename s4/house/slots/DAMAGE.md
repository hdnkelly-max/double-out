# Run-down houses: repair jobs (Hayden 30 Nov 18:49, r3 19:01)

Hayden: each house starts run-down and you pay to fix it before furniture goes in.
Hayden r3 (19:01): "That fully fixed screenshot still shows corrugated iron as part of the walls." Fixed now means finished: lined, painted walls in one even colour, clean skirting, a clean ceiling, no rust, no stains.

## How it works
There are two layers, and each job switches one part of one of them.
1. **Plate states (the room itself).** Stages 1 and 2 have two matched plates: the run-down plate and a finished plate rendered from the same camera (they line up within a pixel or two; the flat's was aligned with a SIFT affine fit). A job swaps one horizontal band of the room from run-down to finished, with a 6 px feathered seam on a beam or skirting line:
   - Stage 1 bands: ceiling `0–.108`, walls `.108–.684`, floor `.684–1`.
   - Stage 2 bands: ceiling `0–.132`, walls `.132–.735`.
   - Manifest: `damage_jobs.json` → `plates`. Reference code: `tools/plates.py` `plate()`.
2. **Damage overlays (sprites).** Rubbish, boxes, window boards, the floor hole, cobwebs, peel patches and the roof leak. Buying the job switches its overlay off. Manifest: `damage_jobs.json` → `jobs`. Anchors: `floor` (feet at y, contact shadow), `floor_flat`, `wall`, `ceil`, `corner_tr` (the web hangs down-left from x,y).

Draw order: plate state, then paint, then damage overlays, then every item slot.

## Stage 1 (shack) jobs
| Id | Job | What changes |
|---|---|---|
| dm_rubbish | Clear the rubbish | Two rubbish piles and two stacks of junk boxes go |
| dm_roof | Fix the roof leak | Ceiling band swaps to the lined white ceiling; the brown stain, the drip and the bucket go |
| dm_window | Fix the broken window | Boards come off the window |
| dm_line | Line the walls | Rusty iron and patchy ply swap to new lining, still unpainted: flat primer, plaster stopping down the joints, fixing dabs |
| dm_paint | Paint the walls | Needs dm_line. The player picks a paint option; it tints `paint/lining_shack.png` |
| dm_floor | Replace broken floorboards | Hole goes; floor band swaps to the swept boards |
| dm_cobweb | Get rid of the cobwebs | Web in the corner where the rafter meets the wall plate, clear of the board and cards |
| dm_grime | Deep clean | The grime layer |

**Default paint:** Linen White (ChatGPT r3: affordable first renovation, keeps stage 2 sage distinct). **Paint maths:** observed = albedo × light. The lining is primed linen white (236,228,214), so the light is the finished plate ÷ primer, and the painted wall is paint × that light. Sun patches, the warm cast and the sheet joints stay. The sheet's bottom strip shows all five paint options.

**Leak before lining:** if the roof is still leaking after the walls are lined, the drip runs down the new lining with a faint damp streak, and the bucket stays.

## Stage 2 (flat)
- **dm_ceiling** "Fix the ceiling" (new): the rusty tin and the missing panel swap to a finished white ceiling.
- **dm_walls** also swaps the wall band to the stopped, evenly painted finish (raw sheet joints go).
- Also dm_grime (65%), dm_rubbish, dm_cobweb.

## Stages 3 and 4 (H2, 20:20: 5 jobs each, Producer 19:17)
Stage 3 (villa) move-in reads as a dated 70s rental; stage 4 (bungalow) as a tired, scuffed one.
| Stage | Id | Job | What it is |
|---|---|---|---|
| 3 | dm_wallpaper | Strip the old wallpaper | `tile_wallpaper` tiled over the stage paint mask, lit by the plate (texture × plate ÷ wall median), plus two torn `wallstrip` pieces (anchor `hang`, top at y) |
| 3 | dm_carpet | Rip up the old carpet | `tile_carpet` perspective-warped over the floor (y > .735), lit by the floor luminance; chair and side table excluded |
| 3 | dm_stain | Fix the water stain | `stain_ceil` at 55% + `stain_wall` streak at 50% |
| 3 | dm_blind | Replace the broken blind | `blind` hung over the top of the window |
| 3 | dm_boxes | Unpack the boxes | two box stacks |
| 4 | dm_scuffs | Sand and polish the floor | floor dulled (desaturated, 90%) + five `scuffs` sprites at 70% |
| 4 | dm_light | Fix the light | the plate's pendant is erased (`erase` rect, row-wise refill) and `lamp_broken` hangs crooked in its place |
| 4 | dm_stain | Fix the water stain | `stain_wall_light` (pale tide mark that reads on dark green) + ceiling stain |
| 4 | dm_walls | Touch up the paint | two small peel patches |
| 4 | dm_boxes | Unpack the boxes | two box stacks |

All-jobs-done shows no leftover damage on any stage (`sheets/rundown-stages-1-4.jpg` bottom row). Per-job QA: `sheets/stage3-each-job.jpg`, `sheets/stage4-each-job.jpg`. Reference code: `tools/damage.py` `texjob()`.

## Drawing rules (`tools/damage.py`)
- **Peel patches:** varied rotation and mirroring; stained plaster a shade darker than the wall under them; edges eroded and softened (2.2 px); a damp halo that fades into the wall, and a contact shadow under the lifted paint edge.
- **Window boards:** a soft drop shadow (offset 6, 9 px; blur 5; 55% alpha).
- **Grime:** corners and edges only.
- **Repeats:** mirror and rescale any repeated sprite.

## Sheets
- `sheets/old-new-rundown-stage1.jpg`: run-down → half fixed (rubbish, roof, window, walls lined) → fully fixed (painted Linen White by default, floor, clean) → furnished, plus the five paint options.
- `sheets/stage1-each-job.jpg`: QA, every job left undone on its own, to check each band swap separately.
- `sheets/rundown-stages-1-4.jpg`: move-in day and all-jobs-done for stages 1–4.

Career: the ids are placeholders; reconcile with the job list once it is posted.
