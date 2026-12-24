# The match shot: exact values (look-anim, 24 Dec). Brief: THROW.md
`tc/look/21animthrow.js`: `TOPS_SHOT` (camera), the throw, `TOPS_ANIM` underneath. look-light, look-hud, look-feel: change a number here first, then in the file.

## Camera (`TOPS_SHOT`, applied to `faceCam` in game4.js after every older camera rule)
| | Value |
|---|---|
| Direction | lens square to the line from player to board, 8 degrees round toward his face (`an`). He stands with his open side to us, so face, chest and throwing arm are all in view. Board is screen left |
| Lens | 65 mm on a 36 mm sensor: 31 degrees across; up and down follows the pane (27.3 at 1.14) |
| Level | camera height = middle of the frame, never tilted. 1.10 to 1.22 m, elbow to chin on every figure |
| Head | centre 59 to 63% across (`head`), top of hair 8% down (`top`) |
| Bottom | mid-thigh (`cut`), measured to the edge the score dock leaves visible |
| Distance | 2.45 to 2.95 m, worked out per figure from his own height, head and reach |
| Room for the arm | furthest hand in the follow-through lands 11 to 22% from the left edge on all 29 figures |
| Life | 1.2% breathing drift. A dart for the match: 8% closer over 2 s (`push`), frozen from the moment he pulls |
| Reaction close-up | look-feel, applied after `apply()` |
Same rule for you, the opponent and an online mate. The plate's own `camera.pane` should match: 65 mm, level, 1.16 m high, 2.8 m away.

## Stance and throw (`blender/perf/20_throw.js`; the root faces the board)
Chest 58 degrees round to his left, right foot forward with the weight, left heel up 9 degrees, lean about 8 degrees, head square and level.
| Mark | Second | Arm |
|---|---|---|
| `set` | .70 | elbow just above shoulder height, forearm 34 degrees forward of upright, dart nearly level (3 degrees nose up), three-finger grip |
| `back` | 1.16 | the forearm folds to upright, elbow out 24 so the flight slides past his cheek |
| `go` | 1.22 | the pause |
| `leave` | 1.33 | the dart is out on this frame |
| `hold` | 1.50 | arm straight, fingers open at the target, held to `down` (.3 s) |
| `down` | 1.80 | the arm falls, then takes the next dart from the left hand (2.42) |

Darts in the hands are drawn 1.4 times size (`TOPS_SHOT.dart`); the one in flight is not. The three darts differ in pace, head tilt and lean, the third is the slow one (`DART`); each man has his own pace (`PACE`). Spares: 2, then 1, then 0, counted at the hand-over.
The thumb: pull 0..1 is read straight into `set`..`back`, same frame. Release: `go`..`leave` over `TOPS_FEEL.REL`. After the release the arm runs on its own clock, so any `follow` / `reset` length works.
Draw depth stops in front of the mouth (approved): on these heads a hand further back disappears behind the face from this side.

## Checks
`node --expose-gc tests/look-anim.js`; `python3 tools/anim/shot.py strip|mp4 hayden,tpita out '{"W":300}'` films the shipped runtime offline; rig group `film 0 me,Pita_Lelei` steps a whole visit through the real game.

## How the two camera files fit together (integrator, 24 Dec)
`game4.js` makes one call, `TOPS_SHOT.cam()`. look-anim's numbers above frame every throw. look-light's `11shot.js` runs first underneath: it supplies the match-dart push, the reaction cut (`TOPS_SHOT.react(ms)`, 47 degrees, ends when a pull starts), and the whole framing for a figure that has no throw performance loaded yet.
Light on the profile: the key sits about 55 degrees round from the lens on the board side, 35 up; it draws the nose and cheekbone and lets the ear side fall to about a third. Edge light from behind, right.
