# 88 · S4 Slice 2 art: the circuit cast and Tui Downs

Director, Sun 29 Nov. This is for Engine and Experience to wire behind `?s4=1`.

- Branch: `dir-s4-art`. It holds art, data and reference code only; nothing is wired into the game yet.
- Live demo: the "Tui Downs Art" artifact. It is the Producer's town test build with this art wired in. `?tod=morning|day|golden|night`, `?art=0` shows the old boxes, `?blade=1` turns the blade signs back on.
- Review sheets: the TOPS Review Board artifact (`#cast-r3`, `#town-a`, `#town-b`, `#town-c`, `#town-assets`) and the Vinyl v2 artifact `s4/`.

## ChatGPT verdict

| Piece | R1 | R2 | R3 | Status |
|---|---|---|---|---|
| Circuit cast (50) | 7.2 | 8.3 | **8.7** | **Approved.** Roster, names, nicknames and tier palettes are locked. The last 0.3 needs builder work (below), not more recipe swaps. |
| Tui Downs town art | **8.4** | n/a | n/a | **Approved** at the 8 ship bar. The path to 9 is in section 3. |

Town sub-scores:

| Category | Score |
|---|---|
| NZ authenticity | 8.9 |
| Vinyl style match | 8.7 |
| Time-of-day mood | 8.6 |
| Phone readability | 7.9 |
| Integration | 7.8 |

## 1. The circuit cast: `s4/cast/`

**Files**
- `cast.json`: 50 fictional regulars.
  - By tier: pub 11, club 11, regional opens 10, DPNZ 10, Trans-Tasman Australians 8. Real pros stay at Tour and Palace.
  - Fields: `id`, `name`, `nick`, `level`, `home`, `style`, `line`, `sponsor`, `walkon`, `look`, `v3card`.
- `mkcast.py`: the generator.
  - Edit it and run it; don't hand-edit the json.
  - The `FIX`/`FIX3` blocks hold the ChatGPT round fixes.
- `cast_sheet.jpg`: rig headshots of all 50.

**Looks**
- `look` is a `look.s3` recipe for the v3 builder:
  ```js
  makeFigure(Object.assign(lookFor(name), { s3: p.look }), name, 0)
  ```
- The five names with `v3card: true` (Big Mal, Shazza, Pete the Plumber, Deano Marsh, Jonno) already have V3CARD looks, and those win.
- `nose`, `jaw` and `shW` still come from the name hash, so the name must be passed.
- Skins are already on the 8-tone table.

**Play style**
- `style` drives AI and banter: power, finisher, steady, streaky, grinder, nervy or showman.
- Suggested AI mapping:

| Style | Behaviour |
|---|---|
| power | higher treble-20 rate, worse doubles |
| finisher | better doubles |
| steady | low variance |
| streaky | variance plus hot streaks |
| grinder | better in deciders |
| nervy | worse when ahead |
| showman | big visits, sloppy finishing |

**Wiring**
- Under `?s4=1`, swap the career's `AINAMES` real NZ players for this cast by `level`. Real pros stay at Tour and Palace.
- `home` sets who appears in which building in the town.

**Reconciled names in the town build**
- The pub board is now Big Mal "The Hammer", Shazza "The Shark" and Kev "The Kettle" Marsh. Deano stays the rival at the bar.
- The RSA board is Tama "Te Kaha" Rewiri, Mia "The Professor" Tane and Bill "The Colonel" Hendry.
- The RSA bar sponsor is Raewyn from Kauri Savings. Anika is now a player.

**Player nicknames: `nicknames.json`**
- 15 nicknames you earn by how you play, each with a stat trigger and the line on its offer card. Examples:

| Nickname | Earned by |
|---|---|
| The Cannon | 10 career 180s |
| The Locksmith | five 100+ checkouts |
| Houdini | three wins from 2+ legs down |
| The Pride of Tui Downs | any title while based at the Kauri Arms |

- None of them clash with a cast nickname; `extras.py` checks this.
- The player can accept, keep the current one, or pick any earned nickname later.

**Sponsors: `sponsors.json`**
- 10 fictional sponsors across tiers. Each lists what it pays (cosmetics plus a small weekly cash amount) and a target.

| Tier | Sponsors |
|---|---|
| Club (local) | Golden Fry, Kauri Savings, Rua's Dairy, Tui Downs Autos |
| Opens (regional brand) | Ridgeline Utes, Manuka Mile Honey, Paddock Boots |
| DPNZ (tour) | Longcloud Mobile, Kowhai Freight |
| Trans-Tasman | Ironsand Steel |

- Rules:
  - A sponsor drops you after two missed review windows in a row.
  - You can hold up to 1 sponsor at Club, 2 at Opens, and 3 at DPNZ and above.

**Path to 9 (builder work for Engine; ChatGPT says no more recipe rounds)**
1. Four face presets: round, narrow (head width −8%, height +5%), square (jaw +10%) and full (cheeks +12%). Assign them independently of gender, heritage and style.
2. Four resting expressions: friendly, determined, cheeky (asymmetric brow and smirk) and unflappable.
3. Per-player shirt branding on the shirt canvas texture: sponsor mark, shoulder panel and personal accent. This matters most at DPNZ, where the shirts are dark. It is the same system as the sponsor cosmetics, so build it once.
4. A shuffled 64 px portrait test, including three-quarter views.

## 2. Tui Downs town art: `s4/town/`

**All art is 0.77 MB of webp** (budget 1.5 MB). The demo runs at 14–20 draw calls and 53–58k triangles (budget 30 and 150k).

| File | Size | What |
|---|---|---|
| `art/town_facades.webp` | 2048² RGBA, 435 KB | 7 painted fronts: pub (Kauri Arms), rsa, tab, chip (Golden Fry), dairy, flat (No. 12, YOUR FLAT), arena |
| `art/town_facades_glow.webp` | 1024² RGB, 49 KB | Window, neon and lit-sign light for the same quads; draw it additively at night |
| `art/town_ground.webp` | 1024×832, 84 KB | 4 bands that tile left to right: footpath (y0, 256 px), kerb (y256, 64 px), road with centre dashes and yellow no-stopping line (y320, 256 px), zebra (y576, 256 px) |
| `art/town_sky.webp` | 1024², 36 KB | 4 bands of 256 px, each tiling left to right with hills along the bottom: morning, day, golden, night |
| `art/town_props.webp` | 1024² RGBA, 147 KB | pole, cabbage, pohutukawa, fence, tui_fly, tui_hop, tui_sing, tui_look, posts, flag, letterbox, bin |
| `town_art.json` | n/a | Atlas rects (pixels and UV, three.js flipY convention), aspects and band offsets |

**How it is wired (the reference is `ref/town-art.html`; `ref/town-art.diff` shows the change against the Producer's prototype)**

1. **Facades.** One quad per building, `w+0.3` wide and `width/aspect` tall, base on the ground, 0.07 in front of the wall.
   - All seven quads merge into one mesh with `MeshBasicMaterial`, `alphaTest 0.45`, and vertex colour for the tint.
   - The 3D door, windows, front sign plate, verandah, pub neon and flat fence/letterbox/bin are skipped, because the painting has them.
   - The box behind is lowered to 0.78× the facade height (0.5× for the house) and coloured from the painting (`ART_WALL`), and the roof sits just on top.
2. **Toe-in.** Each shopfront turns 0.36 rad (about 20°) toward the camera. This is what makes the names readable from the portrait 3/4 camera; it was the biggest single readability fix. Keep it for any new building on the main street.
3. **Blade signs** are off when a facade is present, because they doubled up on the turned fronts.
4. **Night glow.** It is the same geometry as the facades, drawn with `AdditiveBlending`, `depthFunc LessEqual`, `depthWrite false` and `renderOrder 2`. Opacity is `max(0, glow - .15) * 1.1` from the time-of-day table.
5. **Ground.** Each band is cut into its own canvas texture with `RepeatWrapping` on S.

| Ground piece | Mesh | Repeat |
|---|---|---|
| Road | 150×5.2 plane along z | ×7.2 along the length |
| Footpaths | 52×1.7 | ×7.6 |
| Zebra | 5.2×2.6 at z 9 | u 0.62 |

6. **Sky.** An open cylinder, radius 200 and height 78, BackSide, no fog, with the band repeated 3× around it.
   - `scene.background` and fog are set to the band's top colour, so the camera's tilt never shows a seam.
   - The time-of-day table (`TODS`) sets these per state:

| Setting | What it controls |
|---|---|
| hemi | hemisphere light colour, ground colour and intensity |
| sun | sun colour and intensity |
| fog / bg | fog and background colour |
| fac | facade tint |
| glow | night glow and lamp sprite strength |

7. **Props.** Billboards facing +z (the camera looks down −z), base on the ground, merged into one mesh with `MeshLambertMaterial`, `alphaTest`, DoubleSide.

| Prop | Placement |
|---|---|
| Power poles | 5.4 m tall at x 3.3 (right kerb), every 13.5 m |
| Lines | two catenaries per span (sag 0.45 m), merged into the static mesh |
| Perched tui | 0.56–0.7 m, feet on the wire (sprite base at `lineY − 0.1h`); 6 of them |
| Flying tui | one Sprite flying the length of the street every 22 s |
| Cabbage trees | 10, scattered |
| Rugby field | 17×40 at x −14.5, z −54 (left of the road past the Arena gate): mown stripes, lines, posts at both try lines, 4 corner flags |

**Places map (for `tc/circuit.js`; unchanged from the prototype)**
- pub = Kauri Arms (League Night, Kauri Cup)
- rsa = Tui Downs RSA (Club)
- tab = form guide
- chip = Golden Fry (gossip, local sponsor)
- dairy
- flat = No. 12 (trophy cabinet)
- arena = gate at z −27, building at z −100

**Rebuild pipeline (`ref/`)**
1. ChatGPT renders each piece on a flat purple backdrop (#a07c9a).
2. `stitch.py` assembles the captures.
3. `key.py` keys the backdrop: edge-connected purple goes to alpha with despill. `GLOWTOP` turns the Arena's spotlight beams into soft glow.
4. `mkground.py` cuts the seamless ground bands.
5. `pack.py` builds the atlases and `town_art.json`.
6. `shot.js` renders a portrait phone at each time of day.

## 3. Path to 9 (ChatGPT's list, in my priority order)

1. **Depth on the boxes (integration 7.8).**
   - A painted side-wall strip for the Kauri Arms, Golden Fry, RSA and Dairy: weatherboard or brick matching the front, with a darker value.
   - A soft painted contact shadow at the base of each front, and a parapet or awning lip in simple geometry.
   - I'll generate the side strips next, in the same style.
2. **Venue hierarchy and sign reads (readability 7.9).**
   - The Arena 15–20% brighter at distance: a stronger marquee glow, plus a beam sprite at golden hour and night.
   - The Kauri Arms and RSA own the near blocks.
   - One iconic shape per venue, read before any text: pub crest board, RSA poppy, Golden Fry fish, Arena marquee.
3. **Morning vs midday.** Morning should be cooler and lower; midday flatter and harsher with less warmth. This is a `TODS` table change.
4. **Lighting handshake.** Warm the upper facades and poles more at golden hour; cool the night ambient so the windows pop.
5. **Ground glue.** Slab variation, a crisper kerb edge, grime at the crossings.
6. **Thin the wires** in the busiest view, keep the tui as accents and the flyer as the hero.
7. **Your flat needs a stronger "yours" cue:** porch light and curtain glow, a bigger letterbox, and the YOUR FLAT sign at a readable scale.

## 4. Open question

The 15:04 brief mentions "the Vinyl Littler and the 5 dart photos you still owe". I can't find that request on the tracker, the project or my notes, so it is asked in the reply rather than guessed.
