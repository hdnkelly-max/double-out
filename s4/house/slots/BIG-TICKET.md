# Big-ticket room items (Hayden playtest, 30 Nov 18:31)

Hayden: "Some of the upgrades are small and aren't exciting." Twelve new items you can see from across the room. Old/new: `sheets/old-new-big-ticket.jpg` (shack, villa and mansion: now, then three setups).

## Items (art in `lib/`, entries in `library.json`)
| Id | Item | Slot |
|---|---|---|
| ft_pooltable | Pool table | feature (forward on the floor) |
| ft_couch | Chesterfield couch | feature (forward) |
| ft_homebar | Home bar with three taps and two stools | feature (forward) |
| ft_tvstand | Big TV showing darts, on a media cabinet | feature |
| ft_jukebox | Jukebox (glows) | feature (tall) |
| ft_arcade | Arcade cabinet | feature (tall) |
| ft_pinball | Pinball machine (glows) | feature (tall) |
| ft_beerfridge | Glass-door beer fridge (lit) | feature (tall) |
| ft_trophycab | Floor-to-ceiling trophy cabinet (lit shelves) | feature (tall) |
| deco_neon_wall | Neon dartboard sign | deco (replaces the wall deco) |
| light_stage_truss | Stage lighting truss over the board | light (ceiling) |
| oche_pro_stage | Pro stage oche riser with an LED edge | oche |

## The new `feature` slot
- **Anchor:** one per stage in `slots.json` (`feature`): x .285, y = that stage's wall base, `ppm` .33 (plate height per metre), `w_max` .24. z is 45, so it draws above the wall items and below the floor plant.
- **Per-item overrides** in `library.json`: `x`, `w_max`, `scale`, `fwd` (feet this much lower than the wall base, so the item stands out on the floor), `wall` (adds a tight wall-contact shadow), and `glow` / `glow_rgb`.
- **Tall items** (jukebox, arcade, pinball, beer fridge, trophy cabinet) go in the right-hand corner: x .79, on the wall base, capped at `h_max` .34 of the plate height (`corner: true`).
  - This keeps them clear of the window, dartboard, card wall, trophy shelf, phone marker and the player.
  - While one is in, the floor plant moves to x .37 (`plant_floor_alt_x`).
  - Checked on stages 1, 4 and 7 with the player in place: `sheets/big-ticket-corner.jpg`.
- **Wide items** (pool table, couch, bar) stand forward at x .30–.31 and cover the side table.
- **Reference renderer:** `tools/compose.py`, branch `feature`.
- **Phone-safe:** everything sits inside the 390 crop and left of where the player stands (home poses, x .625).
- **One feature at a time:** owning several means choosing which one is displayed.

## For Engine
- **Phone marker:** when a wide feature covers the side table, move the phone marker onto the feature. The plate box is [x-.06, top+.02, x+.02, top+.08]; it reads as the phone lying on the bar top, pool rail or couch arm.
- **Glow:** items with `glow` add the soft radial glow, as the neon deco does.

## r4 (Director, 30 Nov): grounding + every room style
- **Leg contact (all features):** `compose.py feet()` finds each leg's own lowest pixels (columns that drop more than 2.5% of the sprite height below the median bottom) and puts a small dark pad under each one (alpha .7, blur up to 6 px). A flat base (jukebox, fridge, cabinet) gets one pad along its bottom. Pale floors (Bach, Scandi, Coastal white, Gallery white) showed the pool table floating without this.
- **Body shadow:** the soft ellipse now sits at the mean foot line (between back and front legs), alpha .5, plus a smaller one at .42. It used to sit on the front-leg line at .72, which read as a grey smudge in front of the table on pale floors.
- **Styles:** features use the same anchors on every style plate (a style is the same camera). Checked all 7 houses x every style with the player in place: `sheets/big-ticket-styles-wide.jpg` (pool table) and `sheets/big-ticket-styles-tall.jpg` (corner jukebox).

## r5 (ChatGPT r4 QA 8.8 KEEP, P1s fixed)
- **Couch** (Mid-century P1: touching the armchair, phone poking out behind it): x .33, w_max .31, fwd .09. It now stands forward of the side table with a clear gap to the plate's armchair; the side table and phone read as sitting behind it.
- **Pool table** (Scandi P1: crowding the armchair; P2: a little small): x .335, w_max .36, fwd .11. Forward and a touch larger, clear of the player.
- **Phone marker:** the pool table and couch no longer hide the phone, so the marker stays on the plate's phone. Only items with `covers_phone: true` in library.json (home bar, TV stand) move it onto the item, using the plate box above.
- Sheets re-rendered: `sheets/big-ticket-styles-wide.jpg`, `sheets/big-ticket-styles-tall.jpg`.
- Open P2s: faint marble reflections under the home bar (Gallery white) and jukebox (Midnight lacquer); player contact shadow a little firmer (the home-poses spec already asks for alpha .55).

## r6 (Producer 21:38: arcade/trophy cabinet off the window and dartboard)
- The tall items only sit off the window and board when they use the corner spot. If they use the shared `feature` anchor (x .285) they land on the window, right beside the board. That is the bug in the live frames.
- `slots.json` now gives every stage an explicit **`feature_corner`**: x .79, y = that stage's wall base, h_max .34, w_max .13, and the floor plant moves to x .37 while a corner item is in. Engine: any library item with `corner: true` (ft_arcade, ft_jukebox, ft_pinball, ft_beerfridge, ft_trophycab) must use `feature_corner`, never `feature`.
- Checked with the full wall kit (card wall, trophy shelf, deco) and the player at the r3 home-pose spot (x .635, h .50): `sheets/big-ticket-corner-r6.jpg`. Nothing overlaps the window, board, cards, trophy shelf or player.

## r7 polish: mansion marble reflections (QA P2)
- `slots.json` stage 7 has `glossy_floor: true`. On that stage every feature item gets a faint reflection: the sprite flipped under its foot line, alpha .12, fading out over 22% of its height, blur 1.5 px (`compose.py reflect()`). The sitting player gets the same (alpha .14, 20%). Sheet `sheets/mansion-reflections.jpg`.
