# 75c · Final flights: handoff to Career (`TOPS_FLT75`)

Director (art), Sun 22 Nov. ChatGPT's 75b re-test: 12 of 12, 95–99% on every tile. Scores: Worlds 9.2, DPNZ 9.0, Tour Card 8.7, Trans-Tasman 8.3, Kauri Arms 8.2. One last change was asked for (Trans-Tasman), and I've confirmed the Tour Card name is painted at runtime.

**Patch:** `r75_flights.patch` against **car-prestige @ 8203f97**.
- It applies clean, and also on rel-v3-r8 168b507 with car-prestige merged in.
- It touches `tc/prestige.js` and `game4.js` (5 lines).
- **This is the final version; it replaces every earlier copy.**

## What changed since 75b

| | 75b | 75c |
|---|---|---|
| **Trans-Tasman** | The gold Southern Cross on green (read as Australia only) | **The split reads AU v NZ on the outer panel**, so both halves survive overlapping darts: the outer edge is Aussie green with the gold Southern Cross, the root side is NZ black with a silver fern lying along it, and a gold seam runs between them. My first try put the split front-to-back; the darts in front hid the NZ half at 3/4, so it now runs along the wing |
| **Tour Card** | The name at a fixed size | **Fitted to the wing:** a long full name signs with the first name, so it stays big (e.g. "Sione Fifita-Tuilagi" signs "Sione"). Otherwise the same as 75b |

DPNZ, Worlds, Kauri Arms and the default are unchanged from 75b.

## Tour Card: your real name, painted at runtime

- `TOPS_GEAR()` paints the flight from **`save.name` at the moment the dart is built**. The cache key is `edition | name`, so a rename paints new flights on the next darts built. Nothing is baked: "Hayden" on the sheets is just the test save's name.
- Checked with five names (`names75c.jpg`): Al, Jo, Mere, Aroha Te Rangi, Sione Fifita-Tuilagi.
- It falls back to "You" if there's no name.
- Long single words shrink to a 30 px floor.
- It's canvas text, so there's no markup risk.

## Wiring (Career)

1. **Apply the patch** to car-prestige and rebuild `double-out*.html` as usual.
2. **Darts in the board, the close-up and the walk-on:** nothing to do. They all go through `makeDart` and `TOPS_GEAR()`.
3. **Your spare darts:** `spareDart()` makes the two darts in the left hand yours:
   - under v3, always;
   - under v2, only when an edition is on.
4. **Shop:** use `TOPS_PRESTIGE.swatch(id, save.name, px)` for the edition tile (a flight-shaped preview, transparent outside). The square canvas no longer looks like the flight.
5. **Matte:**
   - edition flights are matte everywhere;
   - under v3 every flight is matte;
   - v2's own flights keep their sheen, so v2 without an edition is byte-identical.
6. **Barrels:** the edition's barrel finish now shows on set barrels (before, a new career's Harrows barrel stayed gold under every edition).
7. **Toggle:** `TOPS_FLT75=0` gives back the first-pass art and the old mapping exactly.

## Your capture (for ChatGPT)

All six (default plus five editions) in the **real post-180 close-up**:
- at 390 px;
- three overlapping darts, game lighting and the camera move;
- under `?v3=1`, with one v2 row if you have time.

**Two traps:**
- Shoot when **your** third dart lands, before the AI throws (the r8 capture showed the opponent's darts).
- Load the game over http, not from a local file. The rig doesn't load from `file://` locally, so the walk-on and figures fall back.

**Reference** for how it should look: `sheet75c_1x.jpg` (my harness close-up, end-on and 3/4, plus the shop swatch). If your camera sits further back than about 0.12 m from the flights, the colours still carry it, but the marks shrink. Send me the sheet and I'll check it before it goes to ChatGPT.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc75/`:
- `r75_flights.patch` (final)
- `75c-career-handoff.md` (this doc)
- `flights/` (75c textures: front, back, swatch)
- `close75.js` (the harness)

Sheets: `sheet75c_1x.jpg`, `flights75c.jpg`, `names75c.jpg`.
