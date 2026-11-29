# 96 · Screen art for the redesign: event posters, level heroes, moments

Director, Sun 29 Nov, for Experience (item 5 hub redesign, item 8 older screens). This is item 14 on the S4 priority list. Branch `dir-s4-art`, folder `s4/screens/`. Gating is `?s4=1`, like the rest of S4.

**Brief (Producer 21:07).** Hayden says the Circuit hub and older screens look too old. Support the redesign with:
- poster-style key art for every event card;
- a hero per level for the hub;
- art for results, level-up and promotion.

## ChatGPT verdict: 9.0, approved

| Area | Score |
|---|---|
| Visual family and pub-to-TV progression | 9.3 |
| Each event reads as its own place | 8.6, then P2 fixes below |
| Hub heroes | 9.4 |
| Moments | 9.2 |
| Crop and title safety | 8.4, then P1 fix below |
| Brands, text, likeness, culture | 9.0 |

ChatGPT's closing note: "Approved for implementation ... Lock the art direction. The next review should assess the artwork inside the redesigned screens at actual phone size."

Its strongest picks were Hawke's Bay, Bay of Plenty, DPNZ Dunedin, Q-School, the Palace hero and the loss moment ("communicates disappointment through atmosphere without making defeat feel punitive").

**Fixes applied after review:**

| ChatGPT | Fix |
|---|---|
| P1: test titles across all crops; add a gradient on bright art | Measured the title zone of every crop; `screens_art.json` now flags where a scrim is needed (16 crops) and gives the gradient rule |
| P1: check full-res masters for logos, lettering, face markings | Checked. Removed a car-maker badge (pub ute) and a bus badge (DPNZ hero) by paint-out, and an airline-like tail by regen. No face markings anywhere; the style reference was also cleaned of an old crowd sprite that had one |
| P2: Club night and Interclub too alike | Interclub regenerated: orange v teal teams on opposite sides |
| P2: Premier League too like Worlds | Regenerated in icy blue and violet, no red and gold |
| P2: Waikato Open looks too prestigious for an Open | Regenerated as a riverside marquee with clip-lamp boards and a sausage sizzle |
| P2: Win and level-up have bright centres | Text colour for each moment is in the JSON (dark text on those two) |
| Also done before review | DPNZ Auckland first came out as a copy of Wellington; regenerated as a harbour-side wharf stage seen from the water |

## 1. What's in `s4/screens/`

| Set | Count | Size | Files |
|---|---|---|---|
| Event key art | 24 | 1536×1024 | `events/<id>.webp` |
| Hub hero per level | 7 | 1536×1024 | `heroes/h_<level>.webp` |
| Moments | 4 | 1024×1536 portrait | `moments/m_<moment>.webp` |

- **Weight:** 4.7 MB in total; the largest file is 277 KB. **Load per card or screen; never preload the set.**
- **No text in any art.** All titles are HTML.

**Event ids** follow `tc/circuit.js`:
- pub_night, kauri_cup, club_night, interclub, assoc_open;
- northland, waikato, bop, manawatu, hb, akl_open;
- dpnz_wlg, dpnz_ham, dpnz_akl, dpnz_rot, dpnz_chc, dpnz_dun;
- tt_bne, qschool, pc;
- premier_league, world_cup, grand_slam, worlds.

`pc` covers every `pc_*` floor event; use the same art for each.

**Heroes:**
- h_pub, h_club, h_opens, h_dpnz, h_tt, h_card, h_palace.
- Every hero shows the same player figure from behind, looking at their world, so the hub says "this is where you are now".
- Hero cast: a short dark curly-haired figure in a plain black shirt. Experience may want to tint the shirt to the player's kit colour at runtime. That's optional: the shirt is a flat dark area.

**Moments:**
- `m_win`: confetti, crowd cheering from below.
- `m_loss`: empty pub, a dart on the table, a quiet board on stage.
- `m_levelup`: a gold and teal burst, a glowing board, a podium.
- `m_promo`: doors opening onto a stage, a red carpet toward the viewer.

The player figure and text go in the calm middle third.

## 2. `screens_art.json`

For every image, the JSON holds:

| Key | Contents |
|---|---|
| `file`, `size`, `kb`, `name`/`level` | Basics |
| `focal` | Where the subject sits, as fractions |
| `crops` | Pixel rects for 16:9 (1536×864), 2:1 (1536×768) and 3:4 (768×1024), centred on the focal point |
| `title_safe` | Top-left 40% × 30%. The art keeps this area calm |
| `title_scrim` | Per crop: zone brightness and busyness, plus `scrim: true/false` |
| Moments: `text_safe` | The middle third |
| Moments: `text_zone` | Brightness and busyness of that zone |
| Moments: `text_colour` | Dark text on win and level-up, white on loss and promotion |

**Title rule** (also in the JSON):
- **Where `scrim` is true**, put a gradient behind the title: rgba(10,6,8,.62) at the corner, fading to 0 by 55% across and 45% down. This covers the bright regional Opens (Waikato, Bay of Plenty, Hawke's Bay), the sunset heroes (Opens, Palace) and Premier League in 3:4.
- **Elsewhere,** a 1 px text shadow is enough.

Crop demo: `sheets/crops.jpg`. Yellow is 16:9, cyan 2:1, pink 3:4 and white the title zone.

## 3. Style and safety rules (for any future art in this set)

**Style**
- Same Vinyl clay-toy world as the cast and crowd, with warm cinematic light.
- Progression runs from scruffy amber pub, to club wood panelling, to outdoor regional, to tour stages, to TV arenas, to the gold Palace.

**Content**
- No text, numbers, logos, brands, flags with emblems, or real people.
- Crowd figures always have full normal faces, and no facial markings.
- Clocks have no readable numbers.

**Variety**
- Not every big event gets the red-and-gold stage (ChatGPT P3). Premier League is now cool blue and Grand Slam purple and silver; keep that spread.

**Real places**
- Real landmarks are drawn as Vinyl caricatures: the Sky Tower, the harbour bridges, Mt Maunganui, Whangārei Falls, the Napier deco, the Dunedin station, Rotorua's geothermal area, Brisbane's Story Bridge, and London (Big Ben and the Eye in the Palace hero).
- Event names stay the working labels from doc 93. In-game copy uses Career's fictional names.

**MC:** she appears in the DPNZ Wellington, Rotorua and Waikato posters, consistent with doc 93 (she's there from Regionals up).

## 4. Hand-off

- **Experience:**
  - wire the art into the hub redesign (item 5) and the older-screen sets (item 8);
  - event cards use `crops['16x9']`; list rows use `2x1`; detail pages use `3x4`;
  - the hub top uses the current level's hero;
  - result, level-up and promotion screens use the moments;
  - once the screens exist, send me phone screenshots for the in-screen review ChatGPT asked for.
- **Q&D:** check load time on Hayden's phone with art on.

## 5. Files

| Path | What |
|---|---|
| `screens/events/`, `heroes/`, `moments/` | webp masters (q80) |
| `screens/screens_art.json` | Crops, focal points, title and scrim data |
| `screens/sheets/` | `events-1.jpg`, `events-2.jpg`, `heroes.jpg`, `moments.jpg`, `crops.jpg` |
| `screens/tools/` | Prompts (`prompts.json`, `prompts2.json`), `pack.py` (webp, crops, scrim analysis, sheets), stitching scripts and the ChatGPT helper |
