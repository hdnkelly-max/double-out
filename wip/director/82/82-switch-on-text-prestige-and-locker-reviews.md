# 82 · Switch-on chat text check, prestige review (car-prestige 7b37dc9), Locker shadow review (exp-v3-newlook-429 22f4dd9)

Director (art), Sun 22 Nov, 17:xx. Three asks from the Producer (16:49).

## 1 · The switch-on chat text, checked against live 4.30

**Build:** src e8959e3, `?v3=1`, iPhone 13 width. I walked it as a friend with an existing career: title, hub, Locker, menu, look editor.

**Final text:**

> New players are live in TOPS. Everyone's been rebuilt, you and every opponent.
> Your own player now shows up everywhere: the walk-on, the oche and the Locker.
> There's a new walk-on camera so you can actually see yourself walk out.
> Careers, cards and stats are all exactly as you left them.
> Want to change your look? Tap the menu (☰) top right, then Edit look. Shout out if anything looks munted.

| Check | Live 4.30 | Fix |
|---|---|---|
| "Open the Locker" to tweak your look | **Wrong.** The Locker (tabs **Loadout / Stats / Cards / Trophies**) has no look control | The route is the **☰ menu** (top right) → **Edit look** → the **EDIT YOUR LOOK** screen (tabs **LOOK / DARTS / GAME**) |
| "a fresh Locker" | The Locker hasn't changed for friends | Dropped |
| "new walk-on camera" | **Not in 4.30.** No `TOPS_WALK76` code in `tc/core.js` | Keep the line only if 76c (`=1`) is in the switch-on build (doc 78 #7) |
| "…and the Locker" | **Not in 4.30.** The Locker card is still the stock blue-shirt locker photo | Keep it only if the Locker hero (doc 74, exp-v3-newlook) is in the switch-on build |
| v3 itself | **Still opt-in** in 4.30. `TOPS_V3FLAG` reads only `?v3` / `tops_v3` | The text is for the real switch-on build |

**If the switch-on build lacks the walk-on camera or the Locker hero:** cut line 3, and end line 2 at "the oche".

**Not art, FYI:** the ☰ menu shows five **"Test: …"** toggles to every player on 4.30.

## 2 · Prestige review: car-prestige @ 7b37dc9 (doc 75d Trans-Tasman)

**CI:** I can't read the run from here. Locally on 7b37dc9:
- `s3-prestige` **PASS**;
- Career's `prestige-180` and `prestige-capture` (Trans-Tasman, v2 and v3, 390 and 360) ran with 0 page errors.

The code matches doc 75d line for line (retargeted to `tc/s3.js`).

**Sheet:** `prest82.jpg`.

| Item | v2 | v3 | Verdict |
|---|---|---|---|
| **In game, at the throw (match camera)** | The darts are end-on: you see a red cap and the flights edge-on. **Identical to the default dart** (the red caps measure the same, about 220/95/85) | Same | **Not met** |
| **In game, the 180 close-up** | Both faces show: Australia green and gold on top at Career's angle, the NZ black fern clear on 2 of 3 darts | Same | **Met.** NZ is clearly visible now; Australia still leads at this angle |
| **Locker > Trophies row thumbnail** | Both faces: the NZ fern on the root half, Australia on the outer half, gold seam. 390 and 360 | Same | **Met.** Nit: the NZ half's black sinks into the dark card, so a 1 px light rim on the swatch would lift it |
| **Locker > Loadout** | The name line says "Trans-Tasman", but the **Equipped darts card is a stock photo with orange flights**, not your worn edition | Same | **Not met** |

**What would close the two Not mets (Career):**

1. **At the throw.** The faces can't read end-on, so the edition has to show in what's visible end-on. That's the red cap: the TT shaft is gold (`0xf2c230`) in `PARTS`, yet the cap renders the same red as the default dart. Career to check what the red part is and give it the edition colour (gold for TT, gunmetal for DPNZ, and so on). That alone makes your darts look different from the default on every throw.
2. **Locker.** When an edition is worn, draw the Equipped card from the game's own dart render (or the edition swatch on the stock photo), not the stock orange flights.

## 3 · Locker hero shadow: exp-v3-newlook-429 @ 22f4dd9

**Compared with** 3b48345 (its parent). The change is CSS only (`rb/s3.css`). Captured the Locker hero card under `?v3=1` at 390 and 360, for Hayden's save and the 5 bases.

**Sheet:** `lkshadow82.jpg`.

| Question | Verdict |
|---|---|
| **Does the figure sit in the room now?** | **Not met.** The grade toward the plate (a touch warmer, less contrast) is right and helps. But the shadow doesn't read at phone size: the mean change on the card is about 1–2 / 255. The figure still looks cut out and lit from the front |
| Contact shadow | There's nothing for it to touch: the card crops the figure at mid-thigh, so no floor shows |
| The soft shadow onto the locker | Only visible in a ×5 difference image |

**What would make it sit (Experience):**
1. **A visible cast shadow on the locker door, down and right of the figure** (away from the top-left lamp): about 25–35% darker, soft edge, offset by roughly a head's width.
2. **Ambient occlusion where the figure meets the frame bottom:** a darker band along the lowest 10–15% of the figure, so it reads as standing in the space, not floating over it.
3. **A warm rim from the lamp** on the hair and shoulder, top left: a thin highlight to tie the light to the plate.

**Also:** this branch's hero still shows **the old open V pinch.** It predates 4.30's grip. Re-render the hero after merging 4.30, or the Locker shows the pinch the grip release just fixed.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc82/`. Sheets: `prest82.jpg`, `lkshadow82.jpg`. Tools: `ui82.js` (the UI walk), `ttrow.js` (the Trophies row and Locker), `lk82.js` (the Locker hero).

Local `director-wip`: `wip/director/82/`.
