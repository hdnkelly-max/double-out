# At-home poses for the house hub (Hayden 30 Nov 18:37) · r2 READY (Producer 21:38)

Hayden: "Why is my character in the house posed to throw?" The hub reuses the match still (`V.heroShot`: head-and-chest framing, dart raised) as a big bust over the floor. This swaps it for the player's real figure in a relaxed pose, full body, standing in the room.

Old/new: `old-new-home-poses.jpg`. Renders: `h_cuppa.png`, `h_phone.png`, `h_relaxed.png` (Hayden's real save look). Script: `fx.js` + `jobs3.json` (headless, local build).

## Renderer
Use the same `V.faceOffShot` as the pre-match face-off (s4/stage/faceoff/README.md) with `match: true`. That keeps the hub portrait's lights, rim and sRGB target exactly, so the figure looks like `heroShot` with no extra key or rim light.
- **Framing:** full body, bounding-box fit, fov 22, 2× then scaled down, transparent background.
- **Facing:** the figure stays at rotation 0 with `turn` -0.3 (slightly toward the room's centre). The camera sits on the -z side, as in `heroShot`.
- **Hide the match dart** (`userData.dt` and spare hand items) in every home pose.

## Poses
Arm directions use the ceremony's `aimBone`, in the figure's frame [S its left, U up, F toward camera].

| Pose | Right arm (upper, fore) | Left arm (upper, fore) | Extra |
|---|---|---|---|
| `cuppa` | `[-.25,-.75,.6]`, `[-.15,.55,.82]` | `[.2,-.97,.12]`, `[.15,-.88,.42]` | Mug prop in the right hand. Engine can swap in a real mesh. |
| `phone` | `[-.22,-.8,.55]`, `[.3,.35,.88]` | mirrored | Head tips down 0.35 rad; phone prop in hand, screen toward him. |
| `relaxed` | `[-.22,-.96,.15]`, `[-.12,-.88,.45]` | mirrored | None. Use this as the fallback. |

Choose the pose by time of day, or cycle it on each hub open. The phone pose suits the moment a new message dot shows.

## Placement (fractions of the 3:2 plate; the same on all 7 stages)
- **Feet:** x .625, y .935. The figure's height is .55 of the plate height.
- **Shadow:** a soft contact ellipse under the feet, .84 × figure width, alpha .43.
- **Clearance:** this keeps him right of the board and below the card wall and trophy unit (phone-safe layout, slots.json `phone_safe`), and inside the 390 crop (x .165–.835).
- **Replaces** the old `.s4hh-me` rule (left 66%, bottom -3%, height 64%/57%). The room no longer needs the bottom fade to hide his legs.

## While customising
When the Upgrade or Renovate sheet is open, slide him out of the way: 240 ms ease, x .625 → .90 (mostly off the right edge), opacity → .35. Bring him back when the sheet closes. Nothing behind him stays covered while the player is choosing items.

## ChatGPT P2s (all poses ship)
- **Cuppa** (weakest, 8.5): the mug should be about 15% smaller and sit in the closed fingers, not beside them. A real mug mesh from Engine fixes both.
- **Shadow:** a stronger contact shadow under the shoes, alpha about .55.
- **Mansion:** a faint floor reflection under him: the figure flipped, 12% alpha, fading out over 20% of its height.
- **Light:** a little warmer key from the window side (the left) so he sits in the room's light.
- Scores: phone 9.2, relaxed 9.0, cuppa 8.5.

## r2 (Producer 21:38): two clean poses READY, real props, lit per room
Sheet: `home-poses-r2-rooms.jpg` (all 7 rooms, the real rig, full body). Renders: `h_beer.png`, `h_cuppa.png` (replaces the r1 cuppa). Script: `fx.js` + `jobs5.json`; room composite + light table: `roomfit.py`, `room_light.json`.

**Ship these two; drop the rest for now.** `beer` and `cuppa` are READY. `phone` is retired (its screen was the blue square). `relaxed` stays only as the fallback if a prop fails to load. Lean and sit-on-the-couch-arm come next.

| Pose | Right arm (upper, fore) | Left arm | Prop |
|---|---|---|---|
| `beer` | `[-.2,-.9,.38]`, `[-.12,.3,.95]` | `[.2,-.97,.1]`, `[.14,-.9,.4]` | Brown stubbie held by the neck: body r .023 h .065, shoulder .03, neck r .009 h .02, gold cap, cream label band (no text). |
| `cuppa` | `[-.25,-.75,.6]`, `[-.15,.55,.82]` | `[.2,-.97,.12]`, `[.15,-.88,.42]` | Red ceramic mug r .041 h .085 (15% smaller than r1), cream inside and rim, tea surface, C handle on the outside. |

Sizes are fractions of the figure's height. **Grip:** start at the RightHand bone, move along forearm→hand by .035 (beer) / .03 (mug), then offset [x, y, z] = beer [-.05, -.045, 0], mug [-.004, -.005, -.005] (x is the camera's left, z toward camera). The fingers then wrap the bottle neck and the mug body.

**Props must be shaded, not flat.** The hub's lights do not reach added meshes, which is why r1's mug read as a flat grey shape. Use `MeshMatcapMaterial` with a small canvas matcap per colour (radial highlight top-left, darker rim), as in `fx.js` `MC()`; or put the props on the lit layer if Engine prefers.

**Placement (replaces r1):** feet x .635, y .945, figure height .50 of the plate. His head now starts at y ~.445, well under the card wall (bottom row ends ~.356) and right of the dartboard (ends x .483) on every stage. Never stand him in front of either.

**Room light:** grade the figure per stage from `room_light.json`: multiply by `tint` × `gain`, then a left-to-right key ramp toward `key` (window side is always the left): `rgb *= 1 + .16*(1-u)*(key-1) + .10*((1-u)-.5)`, u = 0 at his left edge, 1 at his right. Contact shadow: soft ellipse .84 × his width at alpha .55 plus a tight one .27 × width at .7. Mansion (stage 7) adds the floor reflection: flipped, 12% alpha, fading over 20% of his height.

**Still applies from r1:** V.faceOffShot match mode, hide the match dart, slide to x .90 at 35% opacity while customising.

## r3 fix-forward (ChatGPT r2 QA 8.9 KEEP)
- **Grip (P1):** the right-hand finger bones (`RightHand(Index|Middle|Ring|Pinky)*`) curl about their local X: beer 1.05 rad, mug .8 rad, so the fist closes round the stubbie neck and the mug body. Beer offset is now [-.025, -.06, -.004] (neck in the fist, body below). Jobs: `jobs6.json`.
- **Left hand:** its fingers curl .55 rad in both poses, so the free hand hangs relaxed instead of pointing.
- **Beach light (P1):** stage 6 key ramp strength .28 (others .16) and gain ×1.04 in `room_light.json` (`ks`).
- **Floor bounce:** the bottom 30% of the figure takes up to 12% of the floor's colour (`bounce` per stage).
- **Contact shadow:** firmer, .65 for the wide ellipse and .8 for the tight one.

## r4 (Producer 22:03): lean and sit-on-the-couch-arm, plus the beer pose replaces Engine's neutral stopgap
Renders `h_lean.png`, `h_sit.png`; jobs `jobs7.json`; sheets `home-poses-lean-rooms.jpg`, `home-poses-sit-rooms.jpg`, `review-lean-sit.jpg`. Legs are now posed with the same `aimBone` method (fx.js `P.lr` / `P.ll` = [UpLeg dir, Leg dir] in the figure frame), plus `P.lean` (a small sideways spine roll).

| Pose | Arms (R upper, fore / L upper, fore) | Legs (R / L: upleg, leg) | Prop | Where |
|---|---|---|---|---|
| `lean` | `[-.2,-.9,.38]`,`[-.12,.3,.95]` / `[.24,-.95,-.12]`,`[-.38,-.82,.32]` (thumb at the pocket) | `[-.03,-1,.02]`,`[0,-1,0]` / `[.1,-.96,.22]`,`[.02,-.92,-.36]` (weight on the right, left knee loose); spine roll .07 | stubbie, same grip as `beer` | the standard spot: feet x .635 y .945, h .50 |
| `sit` | `[-.2,-.82,.5]`,`[.08,-.15,.98]` / `[.22,-.82,.5]`,`[-.06,-.3,.95]` (forearms on the thighs) | `[-.1,-.2,.97]`,`[-.02,-1,.05]` / `[.12,-.2,.97]`,`[.04,-1,.05]` | stubbie resting on his knee | **only when the player owns `ft_couch`**: perched on its right arm, hips at x .452, y = stage feature.y + .09 − .095; scale so his head is the size it would be at standing height .42; soft foot shadow under the shoes |

Pose choice: `beer` and `cuppa` everywhere; add `lean` to the rotation; use `sit` when the couch is in. Retire Engine's neutral standing stopgap.

## r5 (ChatGPT r4 QA 7.7 FIX-NOW, P1s fixed)
- **Sit (P1: read as squatting in front of the couch):** he now sits ON the Chesterfield's seat, right of centre, back against the backrest, knees apart, forearms on his thighs, stubbie on his knee. Hips at x .40, y = stage feature.y + .09 − .088 (the seat cushion); head scaled as standing h .42; foot shadow. Pose `sit2` in fx.js, `jobs8.json`.
- **Couch scale (P1):** ft_couch is 15% bigger: library x .35, w_max .355 (still clear of the plate armchair and the standing spot).
- **Lean (P1: read as plain standing):** pose `lean3`: hips roll .13 over the right (supporting) leg, which comes in under his centre; the left knee bends out with the toe down; shoulders counter-tilt (spine −.24). Same standard spot.
- Still only shown as: `sit2` when ft_couch is owned; `lean3` in the standing rotation with beer and cuppa.

## r6 (ChatGPT r5 QA 8.4: lean KEEP, sit FIX)
- **`lean3` is READY** (8.7 shack, 8.6 beach): use it in the standing rotation with beer and cuppa.
- **Sit r6:** pose `sit3`, rendered at turn −.7 (three-quarter), so the thighs read horizontal instead of pointing at the camera; hips deeper into the seat: x .40, y = feature.y + .09 − .10; head scaled as standing h .40. `jobs9.json`, sheet `home-poses-sit-rooms.jpg`, `review-sit-r6.jpg`. Still only when ft_couch is owned; QA running.

## r7 (Producer 22:23: "small and squashed on the couch")
- **Scale:** head now matches standing h **.47** (was .40), so he reads as the same size as when standing.
- **Legs:** pose `sit4`: knees apart (upper legs ±.36 sideways), shins and feet spread; rendered at turn −.5 (was −.7) so he faces the room more.
- **Couch:** ft_couch bigger again, library x .365, w_max .41, so he fits it.
- **Place:** hips x .45 (right cushion, clear of the dartboard), y = feature.y + .09 − .10. Jobs `jobs10.json`, sheets `home-poses-sit-rooms.jpg`, `review-sit-r7.jpg`.

## r8 polish: stubbie grip (QA P2)
- Right-hand fingers curl 1.25 rad (was 1.05) and the thumb wraps .6 rad about its local Z (`RightHandThumb*`), so the fist closes round the stubbie neck instead of looking fused. Applied to beer, lean and sit; re-rendered h_beer, h_lean, h_sit (`jobs11.json`, `jobs12.json`).
- r7b (ChatGPT r7 8.9 KEEP, 'clears the small and squashed concern'): hips 1.2% lower (y = feature.y + .09 − .088) so he settles into the cushion; mansion reflection on (glossy_floor).
