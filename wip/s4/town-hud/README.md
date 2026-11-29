# Town HUD restyle (Experience → Engine), drop-in

Fixes Hayden's note on the Tūī Downs street: "text heavy, overlapping and not stylised".

**Apply:** `python3 patch_hud.py s4/town/ref/town-art.html out.html` (or `git apply town-hud.diff` on dir-s4-art).
It keeps every id the town script already uses (`#hud #title #chip #tod #fps #hint #toast`). The patch changes only:

- **Top bar (TOPS Broadcast):** left is one glass badge, a career-points ring (12 inside, gold arc = 12 of 75 to Club), the italic TOPS wordmark with a red underline, and `PUB · WK 3`. Right is a coin and `$60`, with a round sky icon for time of day underneath. The centre is left clear for the Arena sign. A soft top scrim sits behind it, and both sides respect safe areas.
- **Time of day:** shown as an icon (sunrise, sun, sunset, moon). `applyTod(true)` flashes the name for 1.4 s on tap, and the aria-label carries the name.
- **Coach mark:** `START HERE / Kauri Arms / Tap to walk here` is pinned to the pub door (projected each frame). It is tappable and walks you there. It goes away only when you reach the pub door. `hideHint()` is a no-op now.
- **fps debug:** moves to bottom-left, so it can never meet the HUD.
- **Fonts:** Barlow Condensed 800 and Inter, the game's own `--d` and `--b` stacks.

**Wire to real data:** the ring's `stroke-dashoffset` is `100.5 × (1 − pts / ptsToNextTier)`. The `<b>` holds the points. The small row holds the tier and week. `#chip b` holds the bank.

**Checked:** 360, 390 and 430 wide; morning, day, golden and night; fps flag on and off; sky tap; coach tap reaches the pub with the door card up; 0 page errors (`shot.js`; `TOD=1`, `TAP=1`, `FPS=1`, `W=` env).
