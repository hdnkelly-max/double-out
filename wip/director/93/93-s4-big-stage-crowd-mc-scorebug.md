# 93 · Big Stage art: crowd layers, walk-ons and MC, TV score bug

Director, Sun 29 Nov, for Experience and Engine. This answers item 4 of the Producer's 19:42 brief. Items 1 to 3 were already delivered:

| Item | Doc | Where |
|---|---|---|
| Vinyl Littler | 90 | `s4/pros/` |
| Five shop dart photos | 90 | `s4/shop/` |
| Town to 9 | 92 | `s4/town/sheets/` |

- **Branch:** `dir-s4-art`. **Folder:** `s4/stage/`.
- **Gating:** everything sits behind `?s4=1`.
- **Sheets:** `s4/stage/sheets/stage2-*.jpg`.
- **Review Board:**
  - `#stage2-crowd`
  - `#stage2-ladder`
  - `#stage2-walkon-mc`
  - `#stage2-bug-a`
  - `#stage2-bug-b`

## ChatGPT verdict

| Piece | R1 | R2 |
|---|---|---|
| Crowd sprites | 9.1 | **9.4** |
| Crowd density ladder | 8.1 | **9.2** |
| Walk-on plates | 9.4 | **9.4** |
| MC | 8.8 | **9.5** |
| Score bug ladder | 9.0 | **9.3** |
| In-match fit | 8.4 | **8.9** (still needs on-device QA) |
| **Overall** | 8.7 | **9.3: approved, all art locked** |

ChatGPT's closing verdict: "No Round 3 required ... This is ready for Engine."

These are the R1 to R2 fixes:

| ChatGPT asked | What I did |
|---|---|
| P1: tā moko-style markings on 4 crowd sprites (a cultural risk) | Redrawn with clean faces. Three of the four were near-twins, so each is now a clearly different person. The set has no facial markings now. |
| P1: Palace state and readability | Header and bug now show the same match state: Set 7, sets 3–3, legs 2–1. Added SETS and LEGS labels. Small text 11.5 px, chips 16 px. |
| P2: crowd looked like repeated stickers | No repeat within 3 neighbours. ±6% size and height jitter. 75% calm poses in routine play; cards and cheers only on big moments. Distant tier band at the Palace. |
| P2: Pub bug numerals too distressed; Tour bug generic | Pub: clean hand-chalk numerals, plus a clear `1 – 0` leg score. Tour: TOPS roundel, a TOPS TOUR wordmark on a red slash, bigger averages. |
| P3: MC poses too alike | Redrawn as four distinct silhouettes. Added a venue-tinted contact shadow. |

## 1. Crowd sprite layers (`s4/stage/art/crowd_*.webp`, `crowd_art.json`)

There are 72 waist-up figures: six sets of 12, keyed. The waist cut hides behind a seat row or barrier.

| Set | Venue | What's in it |
|---|---|---|
| pub | Kauri Arms | Regulars with pints, claps, cheers, a walking stick raised |
| club | Club night | Blank signs, scarves, club blazer, bowls polo, hi-vis, beer jug |
| regional | Town hall | Plain team-colour flags, supporter tees, face-paint stripes, a scarf twirl |
| tasman | Test match | 6 NZ fans (black and white) and 6 AUS fans (green and gold, cheeky boos) |
| tour | Arena | Blank A3 cards, glow stick, light-up glasses, sequins, foam hand |
| palace | Worlds | Fancy dress (see below), blank cards, and a linked 4-person sway row |

The Palace fancy dress is all generic costumes: banana, Santa, elf, sheep, Viking, pirate, chicken, disco, astronaut, hot dog, kiwi and flamingo. None is a franchise character.

**Budget.** Each set is one 1024×512 webp of about 100 KB, with sprites 168 px tall. A level loads at most 2 atlases, about 200 KB.

**Data.** `crowd_art.json` holds the following:

| Key | Contents |
|---|---|
| `sprites[]` | Each sprite's uv/px, pose, team and `width_people` |
| `layers` | front / mid / back scale, tint and blur |
| `levels[]` | Atlases, visible range, rows, layout and reaction rules |

**Draw rules.** These rules are what took the ladder from 8.1 to 9.2:

1. Draw instanced flat quads with alpha-test: 1 to 2 draw calls per level.
2. Never repeat a sprite within 3 neighbours. Jitter size and baseline by ±6%.
3. **Routine play: 75% calm poses** (sit, clap, flag, sign, boo, sway). Switch to cards and cheers only for a 180, a ton-plus checkout or a leg win, then ease back over about 2 s.
4. Back rows: scale 0.52, tinted 45% toward the venue ambient light, slight blur. At the Palace, add 2 distant bands at scale 0.1 to 0.13, tinted 68%, to suggest thousands.
5. Trans-Tasman: NZ fans fill the left half and AUS fans the right half. The halves never mix. The AUS side boos your misses.
6. Never draw a figure over the board, the dart or the throw UI. The crowd lives only in the camera panel.

**Density ladder** (`levels[]`; the mock-ups are `crowd_<level>.jpg`):

| Level | Figures in the panel | Rows |
|---|---|---|
| Pub | 5–8 | 1 |
| Club | 12–18 | 2 |
| Town hall | 24–36 | 3 |
| Trans-Tasman | 30–44, split | 3 |
| Tour | 36–54 | 4, with an LED band |
| Palace | 44–64 | 4, plus distant tiers |

## 2. Walk-ons and the MC (`stage_art.json`)

**Plates.** There are three empty background plates (1280×853 webp, 64–88 KB each).

| Plate | What it is |
|---|---|
| `walkon_pub` | Kauri Arms: carpet runner to the cabinet board, blank chalkboard, bar, jukebox |
| `walkway_palace` | Tunnel mouth, gold-trim barriers, flame and confetti cannons, empty stands |
| `stage_palace` | Gold-ring board surround, oche, water table, LED arches, empty front rows |

- The game composites crowd sprites, the player and the MC onto these plates.
- `stage_art.json` gives rough anchors in plate fractions: player path, stands, MC spot and board. Treat them as starting points to tune on device.
- ChatGPT rated the walkway 9.6 and called it "the hero asset of this entire package".

**MC.** The MC is an original character: a Pasifika woman in an emerald sequin blazer with a gold mic. She is not based on any real presenter.

`mc.webp` (70 KB) has four poses:

| Pose | When she uses it |
|---|---|
| `mc_announce` | Opening line |
| `mc_introduce` | Calling the player's name as the walk-on starts |
| `mc_card` | Reading the match format |
| `mc_celebrate` | Announcing the winner |

She appears from Regionals up. At the pub and the club, the barman or club secretary line stays text only.

**Copy.** Use the MC's own voice and invented catchphrases. Never use a real announcer's lines.

## 3. TV score bug ladder (`s4/stage/bug/score-bug.html`)

> **Superseded by doc 94 §4.** Hayden retired the chalkboard. All six bugs are now one TV-broadcast family on the World Championship layout. The ladder below is kept for history only, in `bug/r1-retired/`.

The six bugs are real HTML and CSS: one component, six skins.

**Size.** Each bug is **390 × 118 px**, a drop-in for today's in-match scoreboard.

**Data.** Every level shows the same fields:
- name and remaining score;
- legs, plus sets from the Tour up;
- 3-dart average;
- darts in hand;
- who is throwing;
- checkout route.

| # | Level | Look | ChatGPT |
|---|---|---|---|
| 1 | Pub | Chalkboard in a wood frame. Old scores struck through, as a chalker does. Clean hand-chalk numerals | 9.3 |
| 2 | Club | Veneer panel, brass name plaques, amber dot-matrix with unlit `888` ghosts, a red throw lamp | 9.2 |
| 3 | Regional | Livestream look: flat white rows, player colour chips, a LIVE dot | 9.0 |
| 4 | Trans-Tasman | NZ black and silver v AUS green and gold, angled caps, `NZ` and `AUS` text codes (no crests) | 9.3 |
| 5 | Tour | TOPS roundel and TOPS TOUR wordmark, sets and legs, averages, checkout chips | 9.2 |
| 6 | Palace | Black and gold, Cinzel title, gold thrower cell, SETS and LEGS labels, slow sheen | 9.6 ("the benchmark") |

**Fonts** (Google Fonts):

| Font | Bugs |
|---|---|
| Cabin Sketch, Patrick Hand | Pub |
| Doto | Club |
| Barlow Condensed | Regional, Club, Tour |
| Teko | Trans-Tasman |
| Bebas Neue, Cinzel | Palace |
| Inter | Shared |

**From Regionals up, the layout switches to TV rows** (one row per player). That is the broadcast convention, and it is where the bug starts to feel like television.

**Rules:**
- The header line and the bug must read the same match state.
- No broadcaster or PDC look-alike graphics.

**Engine acceptance** (ChatGPT's in-match items, all QA):
1. Check readability at 360 and 390 px on Hayden's iPhone.
2. Check bottom safe-area clearance.
3. Check the Palace bug against the finished Palace venue.
4. Check crowd reactions never cover the player, the dart or the throw UI.
5. Benchmark matches with the crowd on and off.

## 4. Cultural and naming notes

| Item | Status |
|---|---|
| Tā moko-style facial markings | Removed. Don't add facial markings without Māori cultural advice. |
| Pasifika-style arm sleeves on 2 sprites | ChatGPT: low residual risk, keep. Replace them with original designs if anyone flags the pattern. |
| RSA and DPNZ | Working labels only. In-game copy uses fictional names (Career's call): for example "the Kauri Club" and "the Nationals". |
| Palace | Reads as a fictional venue, not a copy of the Ally Pally. Keep it that way. |

## 5. Files

| Path | What |
|---|---|
| `art/crowd_{pub,club,regional,tasman,tour,palace}.webp` and `crowd_art.json` | Crowd atlases and level ladder |
| `art/walkon_pub.webp`, `walkway_palace.webp`, `stage_palace.webp` | Walk-on plates |
| `art/mc.webp` and `stage_art.json` | MC poses and plate anchors |
| `bug/score-bug.html` (plus `bg_*.jpg`) | The six bugs as live HTML and CSS. Mockup PNGs: `bug_l1..l6.jpg`, `phone_l1/l6.jpg` |
| `sheets/` | Review sheets, crowd mock-ups (`crowd_*.jpg`), hero mock-ups (`hero_*.jpg`) |
| `src/` | Stitched ChatGPT originals, for re-keying |
| `tools/` | Pipeline scripts (see below) |

The art totals **918 KB**. A level loads only its own plates and atlases, about 350 KB.

The pipeline scripts in `tools/`:

| Script | Job |
|---|---|
| `pack_crowd.py` | Builds the crowd atlases and `crowd_art.json` |
| `compose.py` | Crowd mock-ups |
| `heroes.py` | Hero mock-ups |
| `sheets.py` | Review sheets |
| `mkbug.py`, `shotbug.js` | Score bug page and its screenshots |
| `st3.py` | Stitches two ChatGPT tiles by overlap match |
| `pack_stage.py` | Packs the plates and MC, and copies everything into `s4/stage/` |

Keying uses `c95/split.py`, the same pipeline as doc 91.
