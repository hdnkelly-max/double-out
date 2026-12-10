# 29 Celebration pose and framed bust (Director, 10 Dec 2026, TOPS 7)

Order: TOPS 0 22:03 NZ item 2, for Experience. Branch `tmp-stills-10dec-roster`, folder `tmp-stills/celebration/`. Hayden model, lit by the Tui Shed rig from doc 27 (warm 2900K key, teal fill, amber rim, rug bounce). Transparent PNG, 776 to 987 px wide, cropped to the figure.

## v2 (after ChatGPT review): fist pump replaces the V
ChatGPT scored v1 (arms up in a V) 4 to 5.5 out of 10: "arms appear to be surrendering", claw hands, no weight. The neutral crops scored 7 to 8.5. v2 is a single bent-arm fist pump (right arm out, forearm up), torso turned 10 degrees, head tilted 8 degrees and turned 6, left arm relaxed, loose fists (curl cut to about half), key light cut from 260 to 215 to take the yellow and the forehead glare down. Files: `pump_A_full.png`, `pump_B_waist.png`, `pump_C_bust.png`. v1 files are in `v1_rejected/`. v2 has NOT been re-reviewed by ChatGPT. The skin still runs a little warm, and the bust is still a hard cut at the chest (needs the panel or frame to sit in, so it must not float on a plain ground). The framed celebration bust was dropped: use the unframed `pump_C_bust.png` in a panel, and the rest framed bust for the wall.

## v3 (after ChatGPT re-review of v2)
ChatGPT re-review of the fist pump (v2): full body 7/10, waist-up 8/10, bust 6/10, verdict FIX. Fixed: surrender look. Improved, not fixed: claw hands. Still open: skin too warm, forehead glare, hard torso crop. "Use waist-up for Match Won." Its top change: make the raised hand a real closed fist (it read as a dart grip).
v3 changes: fingers curled harder, thumb tucked (first try made the thumb stick out sideways, fixed by leaving the thumb at rest), and the waist and bust crops now fade out at the bottom instead of a hard cut. Files: `pump3_A_full.png`, `pump3_B_waist_fade.png` (and hard-cut `pump3_B_waist.png`), `pump3_C_bust_fade.png`, `sheet_pump3.png`. v2 is in `v2_superseded/`.
Not fixed: skin warmth. It comes from the Tui Shed key colour (2900K) on purpose, so on a cooler screen background it will look orange. Experience should grade it per screen. v3 not yet re-reviewed.

## What is in the folder (v1 list, rest-pose files are still current)
| File | Use |
|---|---|
| `cel_A_full.png` | celebration, full body, arms up in a V with fists |
| `cel_B_waist.png` | celebration, waist-up (match won, level-up, trophy) |
| `cel_C_bust.png` | celebration, bust with fists beside the head (result header, reward plate) |
| `rest_A_full.png`, `rest_B_waist.png` | the matching rest pose, same camera and light, so a swap rest to celebrate does not jump |
| `bust_rest_unframed.png`, `cel_C_bust.png` | unframed bust for lists and functional screens (ChatGPT: no frames there) |
| `bust_rest_framed.png`, `bust_cel_framed.png` | framed bust for the home wall and trophy shelf only: dark walnut frame, charcoal mat |
| `sheet_celebration.png` | everything on one sheet |
| `pose.py` | the Blender script that poses the Hayden rig by hand |

## How the pose was made, and what it is not
The animation clips in `anims.glb` are stored as node animation on empties, not on an armature, and did not bind to the Hayden rig in Blender. So this is NOT a clip frame. I posed the Mixamo bones by hand: upper arms rotated about 135 degrees to a V, forearms opened 12 degrees, fingers curled to fists, spine leaned back 4 degrees. It reads as a joyful "yes".

## Honest limits
- Mouth: was the rest smile in v1 to v4. v5 adds a smile deformation (see v5). There is no open-mouth shout, because the face has no morph targets I could drive. A real celebration frame wants an open mouth. Experience can take the in-game clip frame for that and use these stills as the layout guide.
- Fists are rough up close: the finger curl is a single angle and looks a little clawed at full size. Fine at hub scale and below.
- Rest and celebrate share one camera, so the head sits in the same place. The V-arms leave a lot of empty space beside the head, so a bust crop of the celebration is wider than a rest bust.
- Framed busts are for the home wall only. On match won, results and lists use the unframed ones.
- One character only (Hayden). The other five playable models need the same pose script run on their rigs: about 15 minutes each once the bone names are confirmed. Not done.
- v1 went through ChatGPT (chat 6b1a6f7a-...). v2 did not.

## v5 (10 Dec, after Experience and ChatGPT feedback)
- ChatGPT on v3: level-up plate 8/10 FIX, waist-up pump 7.5/10 FIX. Skin too yellow, mouth too relaxed, figure slightly big, gold level number breaks the gold-for-prestige rule.
- Level-up plate spec: figure slot is the right 40% of the plate, bottom and right anchored, bleeding off both edges. Figure height about 84% of plate height. Bust fades over its bottom 14%. Level number gets the left 60%, ivory (gold only on prestige milestones). Mock: `plate5_levelup_bust.png`, `plate5_levelup_waist.png`.
- Skin: cooler grade (red x0.94, green x0.95, blue x1.08, 8% desaturated) in `plate5.py`.
- Mouth: smile deformation (vertex lift on mouth corners, strength 1.0) in `pose_smile.py` (`SMILE=1.0`). Art: `pump5_*`, `pump5g_*` (graded).
