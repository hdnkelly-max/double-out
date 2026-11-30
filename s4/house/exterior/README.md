# House exteriors (view: outside) · Hayden 30 Nov 19:17 "outside fixes and renovation and customisation options too"

All four stages ship in the same format: `exterior_stage{1..4}.json`, plates in `plates/`, sheets in `sheets/stage{n}-exterior.jpg`.
- Stage 1 shack: 6 jobs (no rubbish job; the couch and chilly bin go with the porch repaint). Stage 2 flat: shack layout + ex_rubbish. Stage 3 villa: 7 jobs. Stage 4 bungalow: villa layout, 7 jobs, lighter damage.
- Each manifest carries `defaults` (what a just-repaired house shows before the player customises).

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

## Fix-forward r1 (ChatGPT 8.8 KEEP SHIPPED, 20:25)
- P1 porch furniture floated: feet now .62 on the deck front, stronger double contact shadow, and a soft cast shadow on the weatherboards behind (sprite silhouette, +10,-6 px, blur 7, 42%).
- P1 window went dark with navy: the house-colour mask now excludes the window glass (`mask_exclude`).
- P2: fences and gates get a warm grade (R×.97, G×.92, B×.82); garden beds denser (second mirrored pass) and lower (h .088) so the deck edge stays visible; stronger ground shadows under the yard features and letterbox.

## Fix-forward r2 (ChatGPT P1: shack and flat too alike once repaired)
- Stage 1 now defaults to a **post-and-rail** fence and gate (`fence_rail`, `gate_rail`); a **post-and-wire** fence (`fence_wire`, `gate_wire`) is also offered. Both are the cheapest fence tier; picket, slat, brick and alu stay as upgrades. Heights: rail .15, wire .13 of plate height.
- Stage 1 bare roof gets a weathered grade (`weather_roof` rect in STAGE1: duller, slightly darker, faint rust streaks). Stage 2 does not inherit it.
- Duck egg calmed to (158,184,180). Porch furniture feet lowered to .638 on stage 1.
- Fixed: the pale rectangle in the sky left of the shack roof (the weathered-roof grade was a rect; now a roof-shaped `weather_poly`). The roof job is a poly too.

## v2c ids (Producer 20:03): Career's list is the source
- **Jobs** in `exterior_stage{1-4}.json` now use Career's ids (wip/s4/house-repairs.md). Where Career has fewer jobs than my first cut, the rects merge: the window and roof fold into `ex_paint` on stages 2-4, the yard rubbish folds into `ex_lawn` on stage 4, the overgrown garden folds into `ex_rubbish` on stage 2 (`garden_job`). Shack: ex_lawn, ex_rubbish (couch + chilly bin on the porch), ex_path, ex_fence, ex_paint (window included), ex_roof. Per-job QA: every job swaps cleanly on its own.
- **Gates** (`unlock` per stage) follow Career: colour waits on ex_paint, garden on ex_lawn (stage 2: ex_rubbish), fence and path on their jobs.
- **Options:** `career_options.json` maps Career's `x_*` option ids to the sprites here, lists what isn't drawn yet, and lists the art Career's catalogue doesn't use.
- **Content flags for Career:** "Hand-painted Oche sign" and "TOPS flag" must stay wordless (no readable text). The sign sprite is a blank board.
- Exterior art goes to **Career** (Producer 20:03), who builds the outside view.

## X2: the 18 missing outside options (all of Career's catalogue now has art)
Sprites in `lib/`: door_dart, door_pivot, fence_paling + gate_paling, fence_gates + gate_gates (brick piers + electric gates), lb_drum, lb_dart, gd_vege, gd_lawn, gd_pohutu, gd_nikau, path_gravel, path_board, po_chilly, po_bbq, po_firepit, lt_spots, lt_facade, ft_neon. Placement rules are in `tools/ext.py render()`:
- Paths `gravel` and `board` are textures warped into the path poly (`warp_path`), not colour fills.
- `gd_lawn` is procedural mown stripes on the lawn; `gd_pohutu` and `gd_nikau` stand one each side of the house; `gd_vege` tiles raised beds along the beds.
- `po_firepit` sits on the lawn (right), not the porch (`PORCH_AT`).
- `lt_spots` are two spike-light sets on the lawn; `lt_facade` is an LED strip under the eave.
- `ft_neon` hangs on the porch wall left of the door, with a soft glow. No letters anywhere.
Sheet: `sheets/new-options-x2.jpg` (one combination per stage).

## X2 fix-forward (ChatGPT 8.6 KEEP LIVE, P1s done)
- Electric gates at least .32 of the plate width so they read as driveway gates, not a side gate.
- Pivot door reads closed: tinted glass, reflection streaks, a stronger frame and a long bar handle.
- Fire pit 20% bigger and moved left of the tree trunk (x .67).
- Dartboard knocker: a real dartboard emblem on the green door, readable at 390.
- BBQ 15% bigger. Open P2: make the paling gate stand out from the fence.

## Shack ghost box, final fix (Producer 21:05: still open)
The weathered-roof grade was a runtime step (`weather_roof` / `weather_poly` in the manifest). Any renderer that applied the rect version drew a pale box in the sky. It is now baked into a plate: `plates/shack_bare_w.webp` is the shack's finished plate, and the manifest no longer has `weather_roof`/`weather_poly`. Career: point stage 1's bare plate at `shack_bare_w.webp` (exterior_stage1.json already does) and drop any weather-grade code.

## P2 fix-forward (ChatGPT X2 review 8.6 KEEP), Director 30 Nov
- **Paling gate:** posts, a Z-brace frame and a latch are now baked into `lib/gate_paling.webp` (same size and placement), so the gate stands apart from the fence. Pink fringe removed from both paling sprites.
- **Kettle BBQ:** porch height .185 → .213 of the plate (+15%).
- **LED facade strip:** drawn at 68% alpha so it sits in daylight.
- **Mown lawn stripes:** gentler bands (light ×1.065/1.075/1.015, dark ×.925/.945/.925).
- **Pōhutukawa and nīkau:** stronger ground contact (ellipse .85 of width at alpha .55, plus a tight trunk pad .28 at .6).
- Check sheet: `sheets/exterior-p2.jpg`. Reference maths in `tools/ext.py render()`.

## Shack fully fixed r2 (Hayden 30 Nov: the fixed shack stays a modest shack)
- New bare plate `plates/shack_bare_r2.webp` (manifest `exterior_stage1.json` points at it): the SAME old porch posts and boards repaired and painted white, a few patched weatherboards, plain galvanised tin roof with no new fascia or trim, flat off-white paint, lawn mown but patchy, the old path with its cracks filled. Aligned to the run-down plate, so every job region is unchanged.
- Default fence stays `rail` (simple rail fence), door `door_timber`, letterbox `lb_rustic`. `shack_bare_w.webp` is retired (its roof weathering also goes; the new plate has no runtime grade, so no ghost box).
- Sheets: `sheets/stage1-exterior.jpg` (move-in, each job undone, all done), `sheets/old-new-shack-fixed-outside.jpg`.

## Stages 5-7 outside (Producer 22:03 item 5), on Career's v2c ids
- New: `exterior_stage5.json` (lifestyle), `exterior_stage6.json` (beach), `exterior_stage7.json` (mansion), plates `plates/{lifestyle,beach,mansion}_{rundown,bare}.webp`. The bare plate is the finished house (same picture as `home_ext_*.webp`); the run-down plate is aligned to it.
- Jobs (Career ids): lifestyle ex_lawn "Top the paddock", ex_path "Grade the driveway", ex_paint "Prep the barn cladding", ex_fence "Fix the farm fence"; beach ex_rubbish "Clear the driftwood", ex_fence "Fix the dune fence", ex_path "Rebuild the boardwalk", ex_paint "Wash and seal the salt-worn cladding"; mansion ex_lawn "Finish the landscaped grounds", ex_fence "Install the gated entrance", ex_path "Lay the sealed drive", ex_paint "Restore the stone frontage".
- `baked: true`: the finished plate already has its own fence, porch, door and garden, so these stages are job swaps only (`render()` returns right after the swaps). No customise overlays at 5-7 for launch; they would sit on top of the baked items.
- Sheets: `sheets/stage{5,6,7}-exterior.jpg` (move-in, each job undone, all done).
- **r2 fix-forward (ChatGPT 8.8 / 8.9 / 9.3, P1 = repair independence):** a repaired area no longer goes back to run-down because a different job is still open. Paddock stops above the fence and skips the letterbox; fence jobs skip the drive/boardwalk column; the boardwalk stops above the gate; the mansion's green wrap belongs to the frontage only. The gate over the drive is a `shared` region (run-down while fence OR path is undone). Sheets re-rendered.
- r2c polish: two older, duller tin sheets on the shack roof (ChatGPT P2: roof too uniform and new). Same plate file and alignment.
- r3: Lifestyle 'Prep the barn cladding' no longer touches the new roof or the porch chairs (QA P2); only the weatherboards, extension cladding and trim go back to weathered.
- r3: beach driftwood lifted and given ground shadows on the run-down plate so it reads as storm debris, not general neglect (QA P2). Same file and alignment.
