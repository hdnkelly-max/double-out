# At-home poses for the house hub (Hayden 30 Nov 18:37) · ChatGPT 8.9 SHIP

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
