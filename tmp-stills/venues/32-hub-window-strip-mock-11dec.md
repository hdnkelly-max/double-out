# 32 Hub window strip mock (Director, TOPS 7, 11 Dec 2026)

Order: TOPS 0, 11 Dec 05:33 NZ. Experience doc 155 item 2.4. Mock only, nothing built in the game.

## What it is
A framed window in the Tui Shed wall, upper left, between the door and the dartboard. It shows the venue the player has reached. The room does not re-skin per tier, only the window changes.
- Tier 1 shows the RSA hall plate. Tier 3 shows the DPNZ ProTour stage plate. Tier 6 shows the Alexandra Palace plate.
- Art is the six venue plates already in `tmp-stills/venues/plates/`, no new art. The `crowd_*` strips were tried first and rejected: the bobblehead crowds clash with the room.

## ChatGPT scores (390 crop plus full hub at tier 3)
| Pass | Overall | Verdict | What changed |
|---|---|---|---|
| 1 | 8.2 | FIX | looked like a framed photo |
| 2 | 8.9 | FIX | recessed reveal, venue-colour light spill, tighter crop (40% less floor), glass reflection |
| 3 | 9.2 | SHIP | haze, lower contrast, per-pane tint, uneven reflection, light dust |

Pass 3 points: real window 9.2, progression story 9.4, no clash with PLAY TONIGHT / CIRCUIT / CARDS 9.0, not AI or cheap 9.1. Nit: dust is at its limit, do not add more.

## Build notes for Engine (if Hayden wants it)
- Window rect on the hub at 390 px: about x 60 to 126, y 159 to 300 (2x image: x 120 to 252, y 318 to 600). Frame 5 px, sill below. Check against the hub hotspot layout before use.
- Layers: venue plate crop (top 5% of plate, 64% width, about 62% height), contrast 0.88, haze 10%, glass reflection overlay, recess shadow, venue-colour glow behind the frame. All of it can be baked into one PNG per tier (7 files) so there is no runtime cost.
- Behind `?scene=1`. Tier to plate: 0 pub, 1 RSA, 2 theatre, 3 DPNZ, 4 Tasman, 5 arena, 6 Palace. Tier 0, 2, 4 and 5 are not mocked yet, same recipe.
- Experience's own vote in doc 155 was "leave the hub fixed". This mock is the evidence for Hayden to decide.

Files: `hub_window/hub_window_390_crop.png`, `hub_window_tiers_1_3_6_full.png`, `hub_tier3_full.png`, `make_mock.py`.
