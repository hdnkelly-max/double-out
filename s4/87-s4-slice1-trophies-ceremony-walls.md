# 87 · S4 Slice 1 art: trophies, the lift, the trophy card, the walls

Director, Sun 29 Nov. For Engine and Experience to wire behind `?s4=1`.

- Branch: `dir-s4-art`. It's art and reference code only; nothing is wired.
- Review sheets: the TOPS Review Board artifact and the Vinyl v2 artifact `s4/`.

## The ChatGPT verdict

| Piece | R1 | R2 | R3 | R4 | Status |
|---|---|---|---|---|---|
| Trophy set (13 models) | 6.5 | 8.6 | 9.2 | n/a | **Locked**. 12 locked at R3; the crystal locked at R4 (9.0) |
| Prestige ladder | 7.0 | 9.0 | 9.4 | n/a | **Locked** |
| Trophy card template | n/a | n/a | 8.6 | **9.3** | **Locked**. Cards 9.0 to 9.5; the Worlds card scores 9.5 |
| Ceremony gate (static poses) | n/a | n/a | PASS | PASS | One-hand hoist approved; motion QA is still to do |
| Photo wall · honours board · plate integration | 8.8 · 8.6 · 8.3 | **9.3 · 9.2 · 9.1** | n/a | n/a | **Locked** |

## 1. Trophies: `s4/trophies.js`

**What it is**
- A plain script that sets `window.TOPS_TROPHY = { EVENTS, LIST, build, spec }`.
- Built in code, with no glb. Each trophy is about 1–5k triangles of lathe, extrude and tube geometry, plus canvas plates.
- Usage:
  ```js
  const g = TOPS_TROPHY.build(THREE, eventId | trophyId, { name: 'H. KELLY', line2: 'SEASON 4', region });
  ```
- The result is a `THREE.Group`:
  - base on y=0;
  - front facing +z;
  - **real-world height in metres** (`spec(id).h`).
- `EVENTS` maps every `tc/circuit.js` event id to a trophy. The five regional Opens share one cup.
  - The region comes from the event id (`northland`, `waikato`, `bop`, `manawatu`, `hb`).
  - That sets the enamel collar, the base stripe and the plate badge.
- Materials are `MeshStandardMaterial` with colours converted from sRGB to linear (same as game4).
  - **They need an env map.** Use a RoomEnvironment PMREM like cab3d, or the match env.
  - The crystal and glass are transparent, with `depthWrite:false`.

**The ladder**

| Trophy | id | h (m) | Look |
|---|---|---|---|
| Kauri Arms League Night | kauri_league | .36 | Amber oak shield; the dartboard medallion breaks the top |
| The Kauri Cup | kauri_cup | .27 | Panelled pint stein, foam cap, gold dart in the plinth |
| RSA Club Night | rsa_shield | .38 | Stepped walnut heraldic shield, enamel poppy, brass plaques |
| Interclub | interclub | .26 | Squat warm-pewter cup, walnut drum |
| Waitākere Open | waitakere_open | .28 | Open gold chalice, kauri-cone knot, no lid |
| Regional Open ×5 | opens | .44 | Gold tulip bell, big loops, enamel colour per region + badge |
| Auckland Open | opens_akl | .62 | Deep-gold urn, gadroons, domed lid |
| DPNZ Tour ×6 | dpnz | .55 | Silver cup with fern-frond handles |
| DPNZ Order of Merit | dpnz_oom | .30 | Silver salver on a stand, charcoal ring, embossed fern |
| Trans-Tasman Shield | tt_shield | .57 | Enamel fern half and Southern Cross half, name arc on the rim |
| Q-School | tour_card | .19 | Navy Tour Card with a gold chip in a black and gold mount |
| Players Championship ×3 | players_champ | .47 | Octagonal ice-blue crystal with a gold dart inside |
| The Sid Waddell Trophy | sid_waddell | .95 | Monumental silver cup, scroll handles, dart finial, 3-tier plinth with plaques |

**The cabinet** (`tc/cab3d.js`)
- Under `?s4=1`, swap `trophy(M, tier, name)` for `TOPS_TROPHY.build(T, eventId, {name})`. Key it by event, not tier, so each event keeps its own trophy.
- Keep cab3d's fit scale, but normalise by `spec().h` so the Sid Waddell can stand about 1.5× a pub cup on the shelf. The true-scale shelf is on the review sheet.
- Repeat wins keep cab3d's ×N plate.

## 2. The lift (ceremony pose) and prop scale

**Pose**
- Applied through `TOPS_V3CARDPOSE`, which has the same spec format as the doc 71 card poses.
- Add it as table id `s4lift`:
  ```js
  { clip:'breathe', at:.3, spine:[-5,0,8], head:[14,-12,0],
    R:{u:[.15,.45,.88], f:[.2,.1,.97], h:[.15,0,1], c:'fist'},
    L:{u:[.25,-.6,.76], f:[.35,.05,.94], h:[.3,0,.95], c:'fist'},
    dart:{g:'none'}, face:{mouth:'shout', md:1.5, mw:1, sm:.8, bU:10} }
  ```
- **The spine z +8 matters**: without it the right arm sits low. The Vinyl head blocks a two-hand overhead lift (the arms get cleared into the head), so it's a one-hand hoist plus a fist pump. ChatGPT approved this.

**Attaching the trophy**
- Grip = `lerp(RightHand, RightHandMiddle1, .7)`.
- Place the trophy base at the grip: `rotation.y = π`, `rotation.z = -.06`.
- Then add the per-prop offset (metres; +x is the figure's right):

| Props | dx | dy | ry | Extra |
|---|---|---|---|---|
| Small cups (kauri_cup, interclub, waitakere_open) | −.03 | +.06 | n/a | n/a |
| Big cups (opens, opens_akl, dpnz) | +.07 | n/a | n/a | n/a |
| Shields (league, rsa, oom, tt) | +.14 to .17 | +.04 to .08 | −.3 (to camera) | n/a |
| Crystal | +.06 | +.04 | n/a | upright (rz 0) |
| Tour Card | +.1 | −.22 | −.35 | n/a |
| Sid | +.12 | +.1 | n/a | n/a |

**Prop scale in the ceremony**
- `k = clamp(.58 / h, 1.3, 2.1)`. That's about 2× at the Pub and 1.3× at the Palace, so the ladder still reads in the hand.
- Real scale stays in the cabinet.

**Light**
- Multiply trophy envMapIntensity by 1.7 under the match rig. Otherwise the gold goes bronze and the beer goes stout.

**Reference harness**
- `s4/ref/lift.js`, the Playwright renderer used for every image in this doc. Run it as `node lift.js <built dir> <out> '<specs>' "$(cat pose.json)"`.
- The pose and offsets are in `s4/ref/pose.json`.

## 3. The trophy card: `s4/trophycard.js`

**Usage**
- Call `TOPS_TCARD.paint(canvas, d)` on a 1080×1620 canvas (share size).
- The full-screen ceremony overlay can use 1080×1920; everything scales from the width.
- `d` takes:
  - `fig` (alpha render of the lift) and `plate` (the level's `_walk` plate);
  - `tier` 0–6, `event`, `venue`, `tag`, `when`;
  - `name`, `nick`, `score`, `unit` (LEGS or SETS), `opp`;
  - `stats` (max 3), `seed`;
  - `figCrop` / `figTop` / `figScale` / `figDx`.
- The Palace uses `event:'World\nChampion'` (a two-line title; the venue moves into the tag).

**Tier intensity**

| Tier | Celebration |
|---|---|
| Pub | Warm lamp, no confetti |
| Club | One spotlight |
| Regional | Gold rays, light confetti |
| DPNZ | Cool stage beams, fern watermark |
| Trans-Tasman | Black and green split frame, crossing beams |
| Tour | Navy and gold rays |
| Palace | Arena beams, a dark halo behind the trophy, gold and white ticker tape, double foil border |

**Figure framing**
- Render the lift at 1000×1500, camera yaw −18, dist 5.6, fov 32 at head height; crop `{0,0,1000,1470}`.
- figTop per tier: pub −.06, club −.04, opens −.02, DPNZ 0, TT .01, tour 0, palace .165 (with figScale .84, figDx 30).

**Fonts**
- Barlow Condensed 600/700/800 plus 700 italic, which the game already loads.
- Wait for `document.fonts.load` before painting.

**Mint it** on every final win, together with the cabinet spot, the news line and the rival's reaction. Save it to the career save as a PNG blob or re-render it from the stored data.

## 4. The walls: `s4/walls.js`

**API**
- `TOPS_WALLS.photoWall(cv, {winners:[{name, when, img, nick, isYou, isNew}], slots:9})` paints the Kauri Arms "Kauri Cup champions" wall:
  - oldest to newest;
  - older photos fade toward sepia;
  - yours gets the lamp and a NEW tab;
  - empty frames say NEXT?.
  - Use it as the full-screen moment after a Kauri Cup win, and on the pub hub.
- `TOPS_WALLS.honours(cv, {rows:[{when, name, isYou, isNew}], max:12, patch?})` paints the RSA club champions board.
  - With `patch:1` it paints the board alone with a transparent arch, for the plate.
- `TOPS_WALLS.framePhoto(cv, {name, when, img})` paints a single framed photo patch.
- `TOPS_WALLS.PLATE_QUADS` gives plate-pixel quads (TL, TR, BR, BL) for drawing the patches in perspective on the S3 plates:

| Plate | Quad |
|---|---|
| pub_oche | big frame [314,234] [426,249] [426,383] [307,378] |
| pub_walk | frame [100,212]–[191,308] |
| club_oche | honours [397,295]–[513,473] |
| club_walk | honours [193,302]–[285,402]; honours2 [448,302]–[540,402] |

**Compositing**
- `TOPS_WALLS.plateComposite(ctx, patchCanvas, quad, {light:.55})` does it live on a 2D canvas holding the plate:
  - perspective warp (8×8 affine triangles);
  - a soft blur;
  - values pulled toward the wall colour;
  - the room's own blurred light multiplied over it.
- Honours uses `{light:.6}`, and `patch:1` paints the last 7 rows only.

**Headshots**
- The same harness with no trophy: arms down, smile, cam dist 2.6, fov 28.
- The circuit cast (Slice 2) fills the past winners; until then, use AINAMES regulars.

## Files on the branch

`s4/trophies.js`, `s4/trophycard.js`, `s4/walls.js`, and `s4/ref/`, which holds:
- `lift.js`, `pose.json`, `head.json`, `rt2.html`, `rt2.js`;
- `cards.html`, `cards.js`, `cards.json`;
- `walls.html`, `walls.js`, `plates_overlay.py`;
- `pub_oche_s4.jpg` and `club_oche_s4.jpg` (the plates with the patches applied).

Review sheets are on the artifacts.
