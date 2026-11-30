# Pre-match face-off (Hayden playtest, 30 Nov) · r3 ChatGPT 9.4 SHIP (real players)

Hayden: "The image above the people here is boring." The pre-match screen (`walkIn()` in tc/town.js) showed an empty dark walkway. This turns the top half into the moment before a match: a TV fight-night face-off on the level's walk-on plate.

Mock: `faceoff.html` (open it with a `#<json>` hash, see `shoot.js`). Renders: `fo_{pub,opens,palace}_390.png`, `fo_opens_360.png`. Old/new: `old-new-faceoff.jpg`. The figures are the REAL in-game figures, rendered headless from Engine's build by `fx.js` (Hayden's actual save look; opponents by name).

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

## Figures (r3: real players, Producer 18:05)
Engine adds `V.faceOffShot(look, name, tier, {pose, turn, key, rim, rimSide})`, a sibling of `heroShot`. It uses the same figure builder and cache, but does these:
- **Full body, not the head framing.** The camera fits the figure's bounding box: fov 22, distance = height × 1.08 / (2·tan 11°). It renders at 2× and scales down, on a transparent background.
- **Facing camera, turned in.** `rotation.y = π + turn`: the player gets +0.35 (toward the right) and the opponent -0.35. Never mirror a figure; the shirt print would read backwards.
- **Poses**, using the ceremony's `aimBone` on upper arm and forearm. Directions are in the figure's frame [S its left, U up, F toward camera]:
  - `fists` (boxer guard): r `[[-.32,-.55,.77],[-.08,.72,.69]]`, l mirrored.
  - `point` (right arm at the other player): r `[[-.25,.1,.97],[-.1,.15,.98]]`, l relaxed `[[.35,-.85,.25],[.2,-.6,.75]]`.
  - `pointL`: the same with the left arm.
  - Each level picks one pose per side; the mock uses Pub fists/point, Opens point/fists, Palace fists/point.
  - ChatGPT P2: relax the wrists a little in the real build.
- **Light.**
  - Key: a directional light from the front at 0.8 in the plate's key colour, plus a hemisphere at 0.45.
  - Rim: the scene rim set to the plate's rim colour at 1.1, behind and to the outside (`rimSide` -1 for the left figure, +1 for the right).
- **Inputs.**
  - Player: `save.look` + `save.vlook`.
  - Opponent: his look as in the match (`oppLookFor`).
  - Real pros at Tour/Palace keep the game's existing caricature rules.
- **Cost:** two renders per pre-match screen, cached by key like `heroShot`.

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
- Show the player's name, not "YOU". Note: Hayden's cloud save stores name = "You", so the creator or welcome step should ask for (or keep) the name.
- "Back to the street" becomes "Back home" and goes to the house hub.
