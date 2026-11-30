# Pre-match face-off (Hayden playtest, 30 Nov) · ChatGPT 8.9 SHIP, P1 + P2s applied

Hayden: "The image above the people here is boring." The pre-match screen (`walkIn()` in tc/town.js) showed an empty dark walkway. This turns the top half into the moment before a match: a TV fight-night face-off on the level's walk-on plate.

Mock: `faceoff.html` (open it with a `#<json>` hash, see `shoot.js`). Renders: `fo_{pub,opens,palace}_390.png`, `fo_opens_360.png`. Old/new: `old-new-faceoff.jpg`. The figures in the mock are stand-ins; the game uses its own renders.

## Layout (top to bottom)
1. **Stage**, height `max(300px, 100vh - 330px)`, so a short phone shrinks the room first and the buttons always fit.
   - Backdrop: the level's plate, `background-size: cover`, position `50% 36%`, `brightness(.82)`, plus a soft radial vignette. The bottom 46% fades into the page background.
   - Event strap: a pill under the status bar with "Venue · Event" and "· Round", and a dot in the plate's rim colour. Shorten long event names so the pill fits on one line at 360.
   - Two figures, each 61% of the stage height, feet 1% above the stage bottom. The player stands left at 1% and the opponent right at 1%, both front-facing. **Don't mirror either figure:** mirroring flips the shirt print into backwards text.
   - A spotlight behind each figure: a radial glow in the rim colour at 38% alpha.
   - The "V" sits in the centre at 58% of the stage height, 60px Bebas in a metallic gold gradient, with a thin gold rule above and below.
   - The opponent's sledge is a speech bubble, top right: `top: max(17%, 88px)`, `right: 4%`, max 164 px wide, tail toward the opponent. Keep sledges to about 40 characters so the bubble stays above the heads.
2. **Tape card**: the existing timber-and-chalk card, with the avatar circles removed (the figures replace them).
   - Name row: player name, gold "VS", opponent name.
   - Then three rows: Tier, Avg, Form (last 3 results as W/L chips). No more stats.
3. **Step up to the oche** (format underneath), then **Back home**.

## Figures
- Player: `V.heroShot(save.look, save.name, tier)`, the same render as the house hub and Locker.
- Opponent: the same call with the opponent's look. Use his card art cut-out only if there's no look.
- Lighting (see `light.py`):
  - Multiply by the plate's key colour at 45%.
  - Add a rim glow on the outer edge in `rim_rgb`, blurred, stronger on the side away from centre.
  - With no canvas pass, use CSS instead: `filter: drop-shadow(0 0 6px rgba(rim,.6)) drop-shadow(0 12px 16px rgba(0,0,0,.6))`.

## Plates per level
| Level | Plate | Key | Rim |
|---|---|---|---|
| Pub | walkon_pub | 255,206,150 | 255,160,80 |
| Club | walkon_club | 255,214,170 | 120,140,200 |
| Opens | walkon_regional | 230,240,245 | 64,214,204 |
| DPNZ | walkon_regional (no plate of its own yet) | 230,240,245 | 64,214,204 |
| Trans-Tasman | walkon_tasman | 255,226,170 | 120,200,90 |
| Tour Card | walkon_tour | 255,220,200 | 255,60,60 |
| Palace | walkway_palace | 255,214,170 | 255,184,60 |

Plates live in `s4/stage/art/`; `stage_art.json` has the rim and key colours for regional, tasman and tour.

## Also fix on this screen (Engine, S4-PLAN 17:55)
- Show the player's name, not "YOU".
- "Back to the street" becomes "Back home" and goes to the house hub.
