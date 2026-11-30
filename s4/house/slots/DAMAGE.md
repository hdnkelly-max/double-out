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

## Ids follow Career (v2c, Producer 20:03)
Career's job table (`wip/s4/house-repairs.md` on rc-s4-housev2c) is the single source. The art ids in `damage_jobs.json` are Career's job ids, so `setRepairArt` can read them straight from the manifest. Where one Career job removes several pieces, Career lists them in `art[]` (shack and flat `dm_rubbish` = dm_rubbish + dm_grime + dm_cobweb; shack `dm_line` = dm_line + dm_paint).

## Stage 2 (flat)
| Art id | Career job | What it is |
|---|---|---|
| dm_floor | Lift the stained carpet | `tile_carpet_beige` warped over the floor (y > .738, chair, crate and chilly bin excluded), lit by the blurred floor light, plus a floor stain and the `carpet_curl` corner showing underlay and tack strip. Drawn first so rubbish and boxes sit on it |
| dm_ceiling | Fix the ceiling | plate band swap |
| dm_walls | Patch and paint the walls | peel patches + wall band swap to the stopped, painted finish |
| dm_rubbish, dm_grime, dm_cobweb | Clear out and clean | as before |

## Stage 3 (villa): 5 jobs
| Art id | Career job | What it is |
|---|---|---|
| dm_walls | Patch and paint the walls | `tile_wallpaper` over the paint mask + two torn `wallstrip`s + ceiling stain + wall streak |
| dm_grime | Deep clean | grime layer at 60% |
| dm_window | Re-glaze the sash windows | two `pane_taped` panes (cracked, taped X) in the upper-right and lower-left sashes + flaking paint on the frame. The old blind is gone |
| dm_floor | Re-lay the lifted boards | `boards_lifted` (warped boards, spirit level, hammer) + a `floorhole`. The old carpet layer is dropped |
| dm_boxes | Unpack the boxes | two box stacks |

## Stage 4 (bungalow): 4 jobs
| Art id | Career job | What it is |
|---|---|---|
| dm_boxes | Unpack the boxes | two box stacks |
| dm_mess | Clear the builders' mess | floor dulled + `mess` (drop sheet, paint tins, roller tray, stepladder) |
| dm_walls | Touch up the paint | two peel patches + pale tide mark + ceiling stain |
| dm_power | Fit the light fittings | pendant erased, `cable_socket` (bare socket on a cable) in its place, `power_point` hanging off the wall, `worklight` on a tripod, and the room dimmed (`dim`: RGB × (.80,.82,.88)). Dim goes before the work light so it still glows |

New sprites (`lib/damage/`): power_point, cable_socket, pane_taped, mess, worklight, carpet_curl, boards_lifted, tile_carpet_beige. QA: `sheets/stage{2,3,4}-each-job.jpg`, `sheets/rundown-stages-1-4.jpg`.

## Drawing rules (`tools/damage.py`)
- **Peel patches:** varied rotation and mirroring; stained plaster a shade darker than the wall under them; edges eroded and softened (2.2 px); a damp halo that fades into the wall, and a contact shadow under the lifted paint edge.
- **Window boards:** a soft drop shadow (offset 6, 9 px; blur 5; 55% alpha).
- **Grime:** corners and edges only.
- **Repeats:** mirror and rescale any repeated sprite.

## Sheets
- `sheets/old-new-rundown-stage1.jpg`: run-down → half fixed (rubbish, roof, window, walls lined) → fully fixed (painted Linen White by default, floor, clean) → furnished, plus the five paint options.
- `sheets/stage1-each-job.jpg`: QA, every job left undone on its own, to check each band swap separately.
- `sheets/rundown-stages-1-4.jpg`: move-in day and all-jobs-done for stages 1–4.


## Fix-forward r4 (ChatGPT 8.7 KEEP LIVE, P1s done)
- Bungalow `dm_power`: bare socket 50% bigger and doubled for weight, a dark ceiling hole where the fitting was, power point 50% bigger. Ceiling stain darker (80%).
- Villa `dm_window`: taped panes drawn at full strength and doubled so the tape X and cracks hold at 390.
- Flat `dm_walls`: peel patches keep more of their own broken-plaster edges (`tone` .45 instead of .85), so they stop reading as grey smudges.
- Open P2s: stronger curl and stains on the flat carpet, contact shadows under the villa boards, fewer small bits in the bungalow mess, vary the junk boxes between houses.

## Stages 5-7 (H8: Lifestyle, Beach, Mansion, Career v2c ids)
| Stage | Art id | Career job | What it is |
|---|---|---|---|
| 5 lifestyle | dm_floor | Polish the barn concrete | `tile_concrete_oil` (oil stains, tyre marks) over the floor, warm-lit, soft edges round the furniture |
| 5 | dm_barn | Clear out the barn | `barn_clutter`: hay bales, rusty wheelbarrow, rope, feed sacks |
| 5 | dm_doors | Rehang the barn doors | `barn_door` off its track, leaning on the wall |
| 5 | dm_power | Wire the barn | `wires` hanging from the ceiling, `power_point` off the wall, room dimmed |
| 6 beach | dm_floor | Lay the oiled hardwood floor | `tile_raw_timber` (raw boards, pencil marks) + `sealer_tins` |
| 6 | dm_sand | Sweep out the sand | two `sand_drift` piles (shells, seaweed, bucket) |
| 6 | dm_glass | Fit the sea-view glazing | `window_film` (protective film, peeling corner) over both sashes |
| 6 | dm_boxes | Unpack the boxes | two box stacks |
| 7 mansion | dm_grime | Builders' clean | light grime + `dust_sheet` over the armchair |
| 7 | dm_walls | Finish the feature walls | three `plaster_patch`es of bare skim plaster on the panels |
| 7 | dm_power | Complete the architectural lighting | the linear pendant erased, three `wires` bundles where it hangs, room dimmed |
| 7 | dm_boxes | Unpack the boxes | two box stacks |

Sheets: `sheets/rundown-stages-5-7.jpg`, `sheets/stage{5,6,7}-each-job.jpg`. Known P2s: the concrete tile repeats; the lifestyle pendant still glows with the power off.

## Fix-forward r5 (ChatGPT 8.3 FIX-NOW on stages 5-7, P1s done, no rollback)
- Lifestyle `dm_power`: pendant glow killed (`kill_glow` with alpha), two wire bundles, bigger power point, room dimmed harder (`dim` 1.4).
- Beach `dm_glass`: film made cloudy (pale, 82% opaque) so it reads at 390. `dm_sand`: drifts along the skirting and under the window as well as on the floor.
- Mansion `dm_walls`: the bare plaster now fills whole panel frames (`h` stretches a sprite to a set height) and is tone-matched to the room (`tm` .45), so it reads as stripped panels, not stickers. `dm_power`: room much darker (`dim` 1.8) and the ceiling cove lights off (`kill_band`), so fixing it is the big reveal.
- Open P2s: bigger barn door angle, stronger raw vs sealed floor contrast on the Beach, fuller dust sheet, stage-specific clutter instead of the shared boxes, too many sand buckets.

## Shack fully fixed r2 (Hayden 30 Nov: keep the fixed shack modest so house 2 is a real step up)
- `bare/fixed/home_fixed_shack.webp` redrawn and aligned to the run-down plate (same bands): plain sheet lining with timber cover battens, the corrugated iron ceiling stays exposed (patched, no rust), the same plain bulb, NO skirting, the old boards sound but worn.
- `paint/lining_shack.png` rebuilt for the new plate (battens, window frame, socket, couch, crate, chilly bin stay unpainted). `damage_jobs.json` plate 0 `primer_rgb` is now **[223,205,168]** (the new lining under the room's light), so paint colours land at the same strength as before.
- Style label for `st_default` is now "Plain lining". Sheets: `sheets/old-new-shack-fixed-inside.jpg`, `sheets/stage1-each-job.jpg`.
- r2b polish: the darkest floor joins softened 65% toward their local median (ChatGPT P2: they read as cracks). Same file, same alignment.
