# House exteriors (view: outside) · Hayden 30 Nov 19:17 "outside fixes and renovation and customisation options too"

Stage 3 (villa) is done first. Stages 1, 2 and 4 follow the same format.

## How it works
- **Two plates per stage, same camera:** `plates/villa_rundown.webp` (move-in day) and `plates/villa_bare.webp` (repaired, with no fence, letterbox, porch furniture or flowers, so the player's choices sit on top).
- **Repair jobs** swap regions of the plate from run-down to bare (10 px feathered rects/polys, plate fractions). See `jobs` in `exterior_stage3.json`.
- **Customise slots** are drawn only once their job is done (`unlock`): colour/door/lights/porch need `ex_paint`, garden/feature need `ex_garden`, path finish needs `ex_path`, fence/letterbox need `ex_fence`.
- Draw order: plate state → house colour and path finish (masks) → door → lights → porch set → garden → feature → fence + gate → letterbox.
- Reference renderer: `tools/ext.py` `render(S, fixed_ids, pick)`. Sheet: `sheets/stage3-exterior.jpg`.

## Stage 3 jobs
| Id | Job |
|---|---|
| ex_roof | Fix the roof |
| ex_paint | Repaint the house (walls, door, porch, steps) |
| ex_window | Fix the cracked window |
| ex_garden | Mow the lawn and weed the beds |
| ex_path | Relay the path |
| ex_fence | Fix the fence and letterbox |
| ex_rubbish | Clear the rubbish |

## Options (lib/*.webp, 4-6 each)
- House colour (mask, albedo model: paint × plate ÷ base albedo (118,136,104)): heritage_sage, cream, navy, charcoal, terracotta, duck_egg.
- Path finish (mask): concrete (as painted), brick, charcoal, sandstone.
- Door: door_villa_white, door_red, door_timber, door_black (fitted to the door rect).
- Fence + gate: picket, slat, brick, alu (`fence_*` tiled by bay, `gate_*` centred on the path; heights per type in ext.py).
- Letterbox: lb_classic, lb_rustic, lb_modern, lb_brick.
- Porch set: porch_wicker, porch_bench, porch_sofa, porch_deck.
- Lights: lt_lantern / lt_brass (one lamp each side of the door, `*_one`), lt_festoon (across the porch beam), lt_solar (either side of the path).
- Garden: gd_cottage, gd_natives, gd_buxus, gd_succulent (stretched to each bed).
- Feature: ft_flag (left lawn), ft_sign, ft_bunting, ft_lamp (right lawn).

Career: ids are placeholders; reconcile with the job/price list.
