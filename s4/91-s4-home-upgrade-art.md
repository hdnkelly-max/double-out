# 91 · Your home, from shack to mansion: the art pack

Director, Sun 29 Nov. Hayden's brief (Producer 16:48): your home upgrades with your money, "from a run-down shack to a mansion in the end". For Engine, behind `?s4=1`.

- Branch `dir-s4-art`, folder `s4/home/`.
- Live demo: the "Tui Downs Art" artifact, now with `?home=1..7` and `?car=ute|wagon|dualcab|4wd|ev|sports|none`. The **Home** pill (top right) steps through the tiers.
- Review sheets: Review Board `#home3-ext`, `#home3-int`, `#home3-town`, `#home3-ladder`, `#home-hero`, `#home-props`, `#home-crop`. Copies in `s4/home/sheets/`.
- **Career owns prices and unlock rules.** Career's ladder wasn't on S4-PLAN yet when I started, so I used the Producer's seven tiers. Ids are stable; rename the display names freely.

## ChatGPT verdict

| Round | Score | Notes |
|---|---|---|
| R1 | **8.7, approved** | Concept 9.5, Kiwi identity 9.3, exteriors 9.1, props 8.8, interiors 8.5, in-street 8.0. Weakest jump: flat to villa (7.8). |
| R2 | **9.0, approved** | Hero panel 9.5 (locked), interiors 9.4, style 9.2, props 9.1, in-street 8.4. The new villa overshot: villa to bungalow fell to 7.5 |
| R3 | **9.2, approved and locked** | Single-storey villa: flat to villa 9.2, villa to bungalow 9.3, tier ladder 9.2 |

**What's left is not art:**

| Item | Owner |
|---|---|
| Massing presets for the box behind each facade (section 2); street integration projected at 9.1 once done | Engine |
| Check all seven room pans, trophy slots and drive anchors on device | QA |

**R1 and R2 fixes, all done:**

| Priority | Fix | What I did |
|---|---|---|
| P1 | Baked trophies conflict with earned LEGENDS trophies | Every interior re-rendered with **empty** trophy shelves and cabinets. Live trophies go on the shelf rects in `home_art.json`. |
| P1 | Baked cars conflict with the car upgrade | Every exterior re-rendered with an **empty drive**. The car is a separate sprite on a per-tier drive anchor (live in the demo). |
| P1 | Show the real portrait crops | `#home-crop`. The hero panel shows the central ~62%, so it **pans** (section 3). |
| P2 | Flat to villa jump too small (R1), then villa outranking the bungalow (R2) | Final villa: single-storey classic double-bay villa, one bay restored and one peeling under scaffold, rusty half roof, skip bin, SOLD sign. Interior: normal stud, small ceiling rose, plain fire surround, bare scrim and studs. "The villa sells potential, the bungalow sells completion." |
| P2 | Home camera pose | The home is turned 0.62 rad toward the camera (shops use 0.36), set 1.0 m back (was 1.6), and the camera eases toward it on its footpath (section 2). |
| P2 | Vehicles too close to real models | The red sports car is replaced with a fictional front-engine GT. Badges are removed from the ute and wagon. |
| P3 | Board lettering and numbers | Interiors re-rendered with the standard number ring (20 at the top). |

## 1. The ladder

| # | id | Name | Exterior | Interior | Width (m) | Default props |
|---|---|---|---|---|---|---|
| 1 | shack | Run-down shack | Tyres and tarp on the roof, couch and chilly bin on the porch, long-drop, oil-drum letterbox, board on the porch post | Corrugated ceiling with a drip, board nailed to ply, CRT on a milk crate, plank-and-brick shelf | 6.2 | board_nail, cab_plank, light_bulb, car_ute |
| 2 | flat | Rented flat (No. 12) | Today's Your Flat No. 12 (unchanged) | Beige gib, board on a backboard, small flat-screen, flat-pack shelves | 7.0 | board_nail, cab_shelf, light_clamp, car_wagon |
| 3 | villa | Do-up villa | Single-storey double-bay villa: one bay restored (sage, cream, burgundy), one peeling under scaffold, rusty half roof, skip bin, SOLD sign | Normal stud, small ceiling rose, single sash window onto scaffold, plain fire surround, cabinet board, bare scrim and studs, half-sanded floor | 7.6 | board_cabinet, cab_shelf, light_clamp, car_wagon |
| 4 | bungalow | Renovated bungalow | Charcoal bungalow, fire-pit deck, garage dart room | Charcoal panel wall, LED-ring board and arm light, scoreboard, glass cabinet, sliding door to the deck | 8.4 | board_ring, cab_glass, light_arm, car_dualcab |
| 5 | lifestyle | Lifestyle block | White farmhouse, barn dart room, sheep, quad, boat, farm gate | Barn games room: two boards, bar with beer fridge, pool table, chesterfield | 9.6 | board_ring, cab_glass, light_arm, car_4wd |
| 6 | beach | Beach house | Cedar and glass, upstairs board, outdoor bar, surfboards, boat | Glass wall to the beach, ring-lit board alcove, long lit shelf wall | 9.8 | board_ring, cab_wall, light_arm, car_ev |
| 7 | mansion | Mansion | Glass trophy atrium, three-board practice room, pool and waterfall, gates with brass 12 | Pro stage with three boards and truss lights, cinema screen, floor-to-ceiling trophy hall | 11.4 | board_stage, cab_wall, light_truss, car_sports |

**Why each jump reads.** Every tier changes the silhouette, not just the paint:
- shack to flat: proper roof;
- flat to villa: ownership and character (a do-up with potential);
- villa to bungalow: completion (finished, dark, dedicated darts garage);
- bungalow to lifestyle block: land and barn;
- lifestyle block to beach house: glass and view;
- beach house to mansion: gates and atrium.

The footprint widens on the street too (6.2 m to 11.4 m).

## 2. Exteriors: `s4/home/art/home_ext_<id>.webp`

- **Files.** Seven RGBA webp files, 490 px tall (the same texel density as `town_facades`), 83–133 KB each.
- **Load only the current tier.** In the town that is about 130 KB on top of the 0.83 MB town pack, still well under 1.5 MB.
- **Data.** `home_art.json` holds `tiers[].ext`:

| Field | Meaning |
|---|---|
| `file`, `size`, `aspect` | The texture and its shape |
| `width_m` | Street footprint |
| `drive` | `[u, v, w]` car slot in facade UV: centre from left, bottom from top, width |

**How the demo wires it** (`ref/town-art.html`, `HOMES` and `HOME_T`; the round 10 patch is in `ref/town-art-patch.py`):
1. The flat building uses the tier: `o.w = width_m`, wall and roof tint per tier, facade quad `w + 0.3` wide by `w / aspect` tall, in its **own mesh and material** (1 draw call).
2. The side-wall strip is cut from the tier's own texture (same 9% strip rule as doc 90).
3. **Toe-in 0.62 rad** for the home (shops stay 0.36), and `set` 1.0 m (was 1.6). This was the biggest in-street fix.
4. **Camera:** when the player is within 6 m of the home's z and on the right half of the street, ease `cx` toward 3.6 and look 0.9 m further right. This replaces the ±1 clamp only near home. A pull-back made it worse (roof dominates), so don't add one.
5. **Car:** `?car=` or the tier's default. One quad from `home_props.webp` at the drive anchor, 0.09 m in front of the facade, tinted like the facade. Total in the demo: 22–23 draw calls, 66k triangles.

**Engine follow-up (ChatGPT P2, not art):** four simple massing presets for the box behind the facade, so the silhouette also changes in 3D:

| Tiers | Massing |
|---|---|
| shack, flat | low |
| villa, bungalow | pitched |
| lifestyle block | wide and low |
| beach house, mansion | tall and articulated |

Today the box is one scaled shape.

## 3. Interiors: `s4/home/art/home_int_<id>.webp`

- Full-bleed 1280×853 webp, 120–205 KB. Load only the current tier.
- **Locked template.** Every tier has the same layout, so the player always knows where things are:

| Where | What |
|---|---|
| Back wall, left of centre | Dartboard, with the oche on the floor in front |
| Back wall, right of centre | TV |
| Far right | Trophy shelves |
| Front right | Seat |

**Hero panel and pan (the portrait crop answer).** On a 390×844 phone, the interior fills the top ~420 px, which is the central 62% of the width. That fits the board and TV but cuts the trophies. So:
- The panel opens framed on **board + TV** (`focus.board_tv` in the json).
- A swipe or the trophy button pans right to **trophies** (`focus.trophies`).
- Tapping the board starts practice; tapping the TV opens the form guide.

**Live trophies.** Shelves are painted **empty**.
- `int.trophy_rects` lists each shelf as `[x, y, w, h]` in image fractions.
- Draw the player's real LEGENDS trophies there (doc 87 cards), largest first, bottom shelf first.
- The cabinet upgrade (section 4) decides how many slots exist. It never adds trophies the player didn't win.

**Rules (ChatGPT):**
- Practice uses the real match board, so home upgrades stay cosmetic.
- In the barn and mansion, only the board left of centre is interactive; the extra boards are decor.

## 4. Upgrade props: `s4/home/art/home_props.webp` (2048×1024, 313 KB)

| Group | Items, cheap to top | Where it shows |
|---|---|---|
| board | board_nail, board_cabinet, board_ring, board_stage | Shop cards. In-room, the tier art already shows that tier's board |
| cabinet | cab_plank, cab_shelf, cab_glass, cab_wall | Shop cards. Sets the trophy slot count: 1 / 3 / 8 / 16+ |
| light | light_bulb, light_clamp, light_arm, light_truss | Shop cards |
| car | car_ute, car_wagon, car_dualcab, car_4wd, car_ev, car_sports | Shop cards **and** the drive slot on the exterior |

- Rects and aspects are in `home_art.json` `props`.
- `default_props` per tier is what you get with the house. Buying a prop from a higher tier while you live in a lower one is Career's call.
- Cars are fictional designs with no badges. Keep it that way if more are added.

## 5. Handover checklist for Engine

1. Copy `s4/home/art/*` and `home_art.json`. Hash them through build.js and Cache Storage, like the town pack.
2. Town: port the round 10 blocks from `ref/town-art.diff`:
   - `HOMES`;
   - the `HOME_T` facade swap;
   - toe-in and `set`;
   - camera ease;
   - the car quad.

   The tier comes from the save (`home.tier`, Career), not the query string.
3. Home screen (the flat's door card): the interior hero panel with the two focus stops, live trophies on `trophy_rects`, and the board / TV / trophies hotspots.
4. Shop: four prop groups as cards. The car choice updates the drive sprite.
5. Device check on Hayden's iPhone: town draw calls ≤ 30 with the home and car, and only one exterior and one interior texture resident.

## 6. Pipeline

1. ChatGPT renders on the flat purple (#a07c9a) backdrop.
2. Edits use the original as the uploaded reference.
3. `c92/stitch.py` assembles the captures.
4. `key2.py` keys the backdrop. It adds `POCKETS` / `POCKY` (pocket keying only above a row) and `MAXY`.
5. `split.py` cuts the prop sheets.
6. `pack_home.py` writes the webps and `home_art.json`.
7. `sheets.py` builds the review sheets.
