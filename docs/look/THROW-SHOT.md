# The match shot: values (look-anim leads, look-light lights it)
Code: `tc/look/21animthrow.js` (`TOPS_SHOT`, camera and throw), `tc/look/10light.js` (light, room, final pass).

| What | Value | Where |
|---|---|---|
| Lens | 65 mm on a 36 mm wide sensor | `TOPS_SHOT.lens` |
| Angle | 8 degrees off square toward his face, board side on screen left | `an` |
| Head | centre at 60% of the width | `head` |
| Top / bottom | hair 8% under the top, cut at mid-thigh | `top`, `cut` |
| Arm | the straight arm plus 5% always fits; a narrow pane steps back | `pad` |
| Match dart | 8% closer over 2 s, never while he draws | `push`, `tick()` |
| Room behind him | pushes in at half that rate; drifts under 1% of the width; no real board edge-on in the pane | `plateZ()`, `pre()` |
| Key light | 45 to 55 degrees round from the lens on the side he faces, 37 up, half way to neutral white | `aimKey()` |
| Fill / edge | at most .24 and 1.5 of the key before the edge falloff; the edge light takes a third of its colour from the room and most of the skin's own on skin; none in a beard | `use()`, shader |
