# The match shot: values (look-light with look-anim, 24 Dec 2026)
Rules: the art direction's throw page. Code: `tc/look/11shot.js` (camera), `tc/look/10light.js` (light). look-anim signs the shot off; change a number here and in `TOPS_SHOT.C` together.

| What | Value | Where |
|---|---|---|
| Lens | 65 mm on 36x24, vertical field 20.9 degrees | `C.fov` |
| Angle | 7 degrees off square toward the player's front, board side on screen left. Limit 10 | `C.square` |
| Height | the middle of the frame, which lands between elbow and chin on every body (1.16 m on a 1.78 m figure). Level | from the frame |
| Head | centre at 60% of the width | `C.headX` |
| Top / bottom | hair 8% under the top, cut at mid-thigh (hip bone less 13 cm at 1.78 m) | `C.air`, `C.thigh` |
| Arm | 98 cm in front of the head at 1.78 m always fits; a narrow pane steps back | `C.reach` |
| Per body | size from the bind-pose height and the hip bone, measured once per player, so an arm, a lean or the bobble never resizes the shot | `measure()` |
| Life | 1% breathing in size, under half a percent sideways | `cam()` |
| Match dart | 8% closer over 2 s, held through the throw | `s.m` |
| Timing a throw, dart in the air | nothing moves, not one pixel | `o.locked` |
| Reaction | `TOPS_SHOT.react(ms)`: cut to 47 degrees, head and shoulders, 0.5 to 1.5 s, creeping in 5%, cut back. A pull ends it at once | `C.react` |

What the camera expects from the body: head bone within 3 cm of the same place through address, draw and release (it follows only bigger moves, over about half a second, and never while a throw is timed). Chest 55 to 70 degrees off the board line, so it faces the lens.
Light on the profile: the key sits about 55 degrees round from the lens on the board side, 35 up; it draws the nose and cheekbone and lets the ear side fall to about a third. Edge light from behind, right.
Left-handers: not in the cast; mirror by giving `C.square` and `C.headX` their mirror (180 minus, 1 minus).
