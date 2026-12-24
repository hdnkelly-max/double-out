# Chars handover to look-anim and look-acting (24 Dec 2026)

Branch `look-chars-wip`. Pose work stops here; look-chars keeps the pictures (textures, eyes, hands, shirts, masks). Everything below runs in the game today (stills: out/look-chars-wip, group `cast`).

## What you can take
| Piece | File | What it does |
|---|---|---|
| Throw solver | `tc/look/20charpose.js`, `window.TOPS_LP` | One darts action for all 29 figures: side-on stance, elbow up and still, draw beside the eye, drive with the speed peak on the release frame, hand opens, arm runs on and dies away, soft return. Leg IK keeps both feet planted, spine lean and turn, head on the board, breathing, eye-line drift |
| Key poses | `K` (rest, set, back, rel, end), `MOOD` (celebrate, sig, miss, defeated) | 13 numbers a pose, in degrees and metres. The moods are placeholders for look-acting to replace |
| Grip | `darts()`, `reach()`, `spares()` | Thumb, index and middle are solved onto the barrel; the spares sit through the closed left fist. The solve is cached in hand space |
| Head clearance | `headBox()` | Head ellipsoid and belly depth measured from the skinned mesh, so no hand or flight enters a face |
| Standing pose | `stand()` | Home, title and hero pictures (called from `standRigged(fig, 'idle')`) |
| Launch point | `TOPS_LP.dartWorld(fig)` | `oppHandWorld` / `handWorld` use it: the dart leaves from the fingers |
| Timing | `window.TOPS_THROW` | Suggested ms. look-feel's `TOPS_FEEL.aiSeq` wins; follow and reset run on elapsed time, so any sequence blends |
| Walk clips | `tc/walkfix.js` (blocks marked LOOK) | Arms come in, elbows bend, fingers curl from the model's own rest |

Hooks in `game4.js`: `lkPose()` above `poseDarts`; one line in `poseRigged` (moments); one in `standRigged`; `handWorld`, `oppHandWorld`; `persHold` also fires for these figures. To take over the throw, replace `TOPS_LP.pose` and keep its signature `(fig, {phase, pull, k, pers, t0, big, empty, still}, target, {R, grip}) -> bool`; false falls back to the old pose.

## Rig facts that cost time to find
- Local +X is finger curl on every right hand, -X on every left hand. Rest fingers already carry 6 to 40 degrees of it: subtract the rest twist, or the hand clenches.
- Seven files (tgene, tbigmal, tdave, tgaz, tpete, tshazza, ttama) have a turned Armature. Use `RIG.rest` world rotations, never local ones across models.
- The wave 2 files have no HeadTop_End, so the old head aim did nothing on them: that is why Pita looked at the camera.
- `HeadTop_End`, finger 4 joints and `RightHandPinky1` can be missing. Joint counts are 53 to 66.
- Body forward is about 57 degrees left of the board; the solver adds 15 more for opponents.

## File contract from now on
`s4/look/chars/<key>.glb` and `m/<key>.glb` keep the vertex order, joints, bind matrices, UVs, triangles and clips of `assets/chars/<key>.glb`. Only normals of a few folded vertices and the four pictures differ. `tests/look-chars.js` proves it. Add weights and shape keys as a separate step keyed by vertex index, or run it after `blender/lib/charexport.py: pack()`: I will rebuild pictures again and overwrite whole files. `manifest.json` lists a hash per file.
If I repair hand geometry I will only move existing vertices, never add or reorder them, and I will list each figure in `manifest.json` under `moved`.

## Known faults for you
- Hayden's fingers are webbed together near the tips in the mesh, so open hands read as a paddle on him.
- Upper-arm skin twists a little inside the sleeve at full draw on Big Mal and Gaz.
- Miss and defeat are held poses, not performances.
- No blink or face movement. Eye masks are ready: ORM blue channel.

## Tools
Offline look at any pose without a browser: `docs/look/tools/pose_harness/` (node solves the bones with three r128, Python draws them with software GL in about a second a frame).
