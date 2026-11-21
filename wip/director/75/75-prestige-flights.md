# 75 · CAR-PRESTIGE flights for the close-up (`TOPS_FLT75`)

Director (art), Sun 22 Nov. Producer: a short close-up of your three darts on every 180, the match-winning double and any 9-darter (about 1.2 s, tap to skip), plus darts in hand on the walk-on. The editions have to read at 1x when the flights fill about a third of a 390 pane, end-on and 3/4.

**Patch:** `r75_flights.patch` against **car-prestige @ 8203f97**. It touches `tc/prestige.js` and `game4.js` (5 lines) and applies clean on 8203f97, and on rel-v3-r8 168b507 with car-prestige merged in.

## The count: six flights, not seven

`tc/prestige.js` has 7 editions, but **two of them are shirts** (Club shirt, Opens crest shirt) and have no flight. That leaves **5 edition flights plus the default**.

## One thing first: the r8 contact sheets show the opponent's darts

Career's `prestige-capture.js` keeps throwing until you've had 3 darts, then shoots. By then the AI has thrown and the board holds **its** darts (red `asp` set flights). That's why every edition looked the same red smudge.

I checked it: `TOPS_GEAR` was on your darts, and the darts in the shot were built with `mine:false`.

So the first-pass art wasn't tested at all. The sheets here use their own harness (`close75.js`): your three darts in T20, the game's own board, lights and `makeDart`, at a close-up camera.

## The designs

The rule: **one dominant colour per edition, plus one bold mark.**
- End-on, the wings are slivers, so the colour is what you see.
- At 3/4 the near wings open up, so the mark is what you see.
- No text is load-bearing, except your name on the Tour Card.

| Edition | Colour | Mark |
|---|---|---|
| **Default** | Your set or custom flight (black and red Harrows on a new career) | Unchanged |
| **Kauri Arms** | Amber rimu wood | A thick cream plank band across the wing, plus a pinstripe |
| **DPNZ fern** | Black | One big white silver fern, root to tip |
| **Trans-Tasman** | Green outer half, black root half | A gold seam on the split |
| **Tour Card** | Tour white | Your signature in thick black ink, with a big underline swoosh |
| **Worlds** | Gold leaf | A big black crown on the tall end, plus a black root band |

All six dominant colours are different: red, brown, black, green, white, gold. Nothing competes with the board's own red and green except Trans-Tasman's green, and the black and gold on it carry it.

**Why the default stays:** it's the set flight (or the player's custom colour). It's already a two-colour brand design, and it's the one thing an edition should look different from.

## Three fixes in how the flight is drawn

1. **The art was in the wrong place.** game4 maps the 256 px canvas at 1/.032 per metre. The front of each wing therefore shows only the **lower right of the canvas**:
   - the standard wing is a point at (0, 230);
   - its top edge runs to (144, 114) and (252, 166);
   - its root runs along y 230–256.

   The back of each wing shows the **mirror** of that. The old art put its text and crests in the middle and upper left, which is mostly off the wing.

   Doc 75 draws every mark into that region. All 8 flight shapes share the core x 150–250, y 170–250, so the key mark sits there.
2. **The back of the wing gets its own canvas** (`flightB`). Without it, the front's tall end and the back's tall end fight over the same pixels, and text reads backwards on half the wings.
   - `TOPS_GEAR()` now returns `flightB` too.
   - game4's new `gearTexB` reads it with the same mirror the cloned back map used.
3. **Edition flights are matte** (roughness .85, was .45). At the grazing end-on angle, the old sheen turned the black DPNZ grey-brown and the gold pale. Knob: `TOPS_FLT75R`.
4. **Under v3, every flight is matte** (Producer, 07:49), so the default Harrows red stays red end-on. **v2's own flights keep .45**, so v2 without an edition is byte-identical.
5. **Your spare darts are yours** (added with doc 76). The two darts in your left hand (walk-on, oche, cards) were always built as the *opponent's* darts. So the walk-on showed one edition dart and two strangers. `spareDart()` now builds them as yours:
   - under v3, always;
   - under v2, only when an edition is on (so v2 without one stays byte-identical).

**Fix found on the way:** the edition **barrel finish never showed on set barrels**. The painted lathe (`BSPEC`) forces the colour to white and uses its vertex colours, so a new career's Harrows barrel stayed gold under DPNZ (gunmetal), Tour Card (silver) and Worlds. Under `TOPS_FLT75`, the edition's finish now wins.

## Sheets

All at **1x CSS px**, three darts in T20.

| Sheet | What |
|---|---|
| `sheet75_1x.jpg` | Each edition: first-pass art (end-on, 3/4) vs doc 75 at 390 and at 360 |
| `doc75/name75_end_blind.jpg` | **The blind naming check, end-on**, under v3: the 6 shuffled, letters only, no key |
| `doc75/name75_q34_blind.jpg` | The same at 3/4, in a different order |
| `doc75/name75_key.txt` | The answer key (keep it away from ChatGPT) |
| `flights75.jpg` | The textures: front canvas, back canvas, and the shop swatch, per edition |

**Camera** (`close75.js`):
- Aimed at the flights' centre, 0.12 m out, fov 30.
- End-on is 10° side and 8° up from the board normal.
- 3/4 is 42° side and 12° up.
- Each flight is then about a third of the pane.

Career owns the real close-up camera. If it sits further back, the colours still carry it, but the marks shrink.

**My read at 1x:**
- **3/4:** all six can be named.
- **End-on:** colour alone separates them. Kauri Arms vs the default is the closest pair (both warm), but the cream band splits them.
- **The weak spot:** your name on the Tour Card only reads at 3/4. End-on it's "white with black ink", which is still unique.

## Wiring note for Career

- **Code:** apply the patch, then rebuild `double-out*.html` as usual. `TOPS_PRESTIGE.paint(id, name, back)` and `TOPS_GEAR()` keep their shapes; `TOPS_GEAR()` adds `flightB`. Nothing to change on your side for the in-board darts or the walk-on darts in hand: both go through `makeDart`.
- **Shop:** `TOPS_PRESTIGE.swatch(id, name, px)` returns a flight-shaped preview: the front of one standard wing, transparent outside. Use it for the shop card instead of the square canvas, which no longer looks like the flight.
- **Tour Card font:** the signature asks for Snell Roundhand first (on every iPhone), then Brush Script, Segoe Script and Bradley Hand. These sheets ran in headless Chromium without them, so the device looks better than the sheet.
- **Toggle:** `TOPS_FLT75=0` gives the first-pass art and the old mapping exactly. The cache key includes the toggle.
- **Capture:** fix `prestige-capture.js` to shoot when **your** third dart lands (`S.cur===0 && d0>=3`), before the AI throws. Or use `close75.js`.
- **Walk-on:** not captured (doc 73 item 10, still open). The darts in hand are `makeDart` with `mine:true`, so they get the same flights.

## Checks

| Test | Result |
|---|---|
| `tests/dart-free.js` | **Couldn't run here.** It loads the game from `file://`, where the rig never loads locally (it times out on **plain 8203f97 too**), so it's my setup, not the patch. Please run it in your normal setup, plus once with `TOPS_GEAR_PREVIEW='dpnz'` |
| My stand-in for it: the edition flight textures (front and back) are never disposed through 5 clear-and-restick cycles, DPNZ, Tour Card and Worlds | **PASS**, 0 freed |
| Page errors in the close-up harness (12 runs) | 0 |
| Off-state (`TOPS_FLT75=0`) | The `old` column in `sheet75_1x.jpg` is that run |
| Cost | Five more 256 px canvases, painted once per edition per name, plus one more texture per edition. Nothing per dart |

## Not done here

- **ChatGPT's blind read**: Producer runs it with the two blind sheets.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc75/`:
- `r75_flights.patch`
- `close75.js`
- `flights/flt75_<id>_front|back|swatch.png` (reference renders; the game paints them at runtime)
- this doc

- `name75_end_blind.jpg`, `name75_q34_blind.jpg`, `name75_key.txt`

Sheets: `sheet75_1x.jpg`, `flights75.jpg`.

Local `director-wip`: `wip/director/75/`.
