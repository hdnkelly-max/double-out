# 27 Character scale and framing (10 Dec)

Branch for art: `tmp-stills-10dec-char27` (sha 14504f33), folder `tmp-stills/char27/`. Mocks are PIL composites of a Blender render on the real plates, so label them unverified. Engine checks in game. Plate colours below are measured from `home_int_shed_s4.webp`.

## Answer first
- **Hub: A (full body, room scale).** Not B.
- **Match won and match lost: B (waist-up, cropped by the stat panel).**
- **Debrief: compact waist-up beside the insight. Lists, rivals, standings, locker header: unframed head-and-shoulders bust, 40 to 48 px.**

ChatGPT run on the mocks (8/10, SHIP WITH CHANGES): A 6/10 B 4/10 C 6 to 7/10 for the hub with A preferred, B 7.5/10 for match won. It agrees with A for the hub and B for match won. It overrules my C: no picture frames on functional screens, so I drop the framed bust. Its added fixes are folded in below.
Challenge to the B-for-hub lean: the hub is a navigation room. Phone, Practice, Card Room and Trophies are hotspots on the plate. A foreground figure big enough to be B hides the room, the hotspots and the scale cue that tells the player this is HIS shed. In the mock at head 30% of plate height it already covers the board and the phone table. B belongs where the room is only a backdrop and the face is the point: the win.

## 1. Lighting values for the Tui Shed plate
Measured plate: wall (186,105,49), left wall (181,117,72), floor and rug (131,85,65), blue dado (51,64,67), locker (103,73,52), bulb core (253,233,202), whole plate mean (124,83,56). One bulb at x .60, y .12 (above and right of the keep-clear box). Teal comes only from the dado and window.

| Item | Value |
|---|---|
| Key | Warm bulb, about 2900K, RGB (1.00, 0.71, 0.42). From above and front, 55 degrees up, 25 degrees toward the bulb side. Treat as 1.0. |
| Fill | Teal from the left and low, RGB (0.45, 0.62, 0.66), 17% of key. Lifts the shadow side toward #2B3A3D, not grey. |
| Rim | Amber #E8A04A, 70% of key (the earlier 35% reads too weak on skin), from behind on the side away from the key. Edge only, about 3 px at 390 wide. |
| Bounce | Rug bounce RGB (1.00, 0.50, 0.28) at 11% of key from below, so the underside of the chin, jaw and trouser hem pick up warm. |
| White balance | 3000K overall. Highlights toward #FDE9CA, shadows toward #2B3A3D. |
| Tint | Multiply the figure by the plate mean at 14%. This is what stops the pasted look more than any one light. |
| Saturation | Skin: leave at 100%, the warm key does the work. Cloth: +10%. Do not push the whole figure up, the plate is already saturated (wall S is about 74%). |
| Surface | Cloth roughness 0.80, skin 0.65 to 0.70, metalness 0. Env intensity 0.45. |
| Contact shadow | Two blobs on the floor. Tight: 68% of shoe span wide, 10% of that tall, opacity 85%, blur 9 px at 2x. Cast: 124% of shoe span, opacity 55%, blur 9 px, offset 12 px away from the bulb. Colour (18,8,4). |
| Edge softness | Blur the figure 0.7 px at 2x and grain 5 levels over the whole plate so a sharp 3D render does not sit on a painted plate. |

Shirt: the hub figure wears a flat grey polo. Use the TOPS kit (charcoal with the red trim) so he matches the creator, match and cards. Grey is the single biggest "pasted" cue after the shadow.

### Scale and floor line (option A)
- Height 47% of plate height (was 42%, doc 25 asked for +12%). Feet y .935.
- Feet x .56, inside the plate's keep-clear box. The current x .265 stands him on the phone table and hides the Phone chip once he grows.
- Keep the floor line on the rug's front third so the oche line (y .76) sits behind him.

## 2. Director opinion, A vs B vs C
| | Hub | Match won | Debrief |
|---|---|---|---|
| A full body | **Pick.** Right scale, keeps hotspots, reads as a room with a person in it. | Wrong: the header is 250 px tall, a full body is 60 px and unreadable. | Wrong. |
| B waist-up | Wrong: covers the room and the hotspots. | **Pick.** The face is the reward. Right half of the header, cut by the stat panel. | Too big beside tables. |
| C bust | Weak: a face on the wall is a profile chip, not a person. | Fine but small. | Lists only, unframed (40 to 48 px). Debrief uses a compact waist-up instead. |

The one thing that makes each look wrong:
- **A, hub:** a floating figure. Without both shadow blobs, the 14% plate tint and the kit shirt he looks stuck on. Also check the feet sit on the rug, not on the strip in front of it.
- **B, match won:** the crop line. Cut at the panel edge with the panel in front, never a fade. In the mock the figure collides with the kicker ("KAURI ARMS LEAGUE NIGHT . QUARTER-FINAL"), so the kicker must wrap to two lines or the figure sits lower. Needs a celebration pose from the in-game rig; my render is the rest pose.
- **C, lists:** no frame (ChatGPT: a frame reads as an ID photo and collides with the card display). Keep head size the same as the opponent portraits (about 70% of height).

### Added from ChatGPT
- Hub A: lower face brightness 15 to 20% to match the overhead bulb, turn the body 10 to 15 degrees off dead-on, height +8 to 10% (it asked for 8 to 10, I measured 12 in doc 25, test 8 and 12 side by side). Keep all four hotspots clear.
- Match won B: extend the figure behind the stat panel so the panel masks the crop (the mock does this, check it in game), face darker and warm side light to match the venue, widen the figure about 10% if text clearance allows, existing smile is fine, a celebration clip is not a ship blocker.
- Existing bug it spotted: the prize text collides with the XP bar on the result screen.
- Blur on the plate behind B makes the composite more obvious: use a darkening vignette, not blur, for B.

Hub plus match-won use one face, so keep one lighting rig (table above) for the A, B and C art. It is one Blender script (`r27.py`).

## 3. Art made
`tmp-stills-10dec-char27`: A_full.png, B_waist.png (946x997, head top to hip), C_bust.png (520x548), hub and match-won mocks, the Blender script. All transparent. Hayden only, rest pose. Not made: the other cast, a floor-crop plate, a foreground vignette (the bottom vignette is in the B mock: 150 levels over the last 60 px).

## 4. Open
- Celebration pose for B: Engine to give a victory frame from the in-game rig (Blender did not bind the anims clips to the Hayden rig).
- ChatGPT review done (above). Debrief and Match Lost were scored as concepts, no mock exists.
