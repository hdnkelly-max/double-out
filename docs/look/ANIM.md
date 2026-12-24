# TOPS motion: how to write a performance (v1, 24 Dec 2026)
Owner: look-anim. One solver, `tc/look/20anim1_core.js`, runs in the game, in the quality gate and in Blender. **One file, one owner: ask look-anim for solver changes, or send a diff.** You write what the body does; the solver works out the joints for each figure's own proportions** at the screen's frame rate (nothing is baked to 15 or 30 fps, so a clip is 1 to 4 KB and fits all 29 figures).

## The loop (seconds, no Blender lock)
```
blender/perf/<area>.js                                   # your performances, loaded in name order
node tools/anim/qa.js <clip|file|all> [figs|all]         # measured gate; must say ok on every figure
python3 tools/anim/view.py strip <clip> hayden,tbigmal,tpriya out.jpg '{"n":10,"W":190,"H":250,"yaw":25}'
python3 tools/anim/view.py mp4   <clip> hayden,tbigmal,tpriya out.mp4 '{"fps":30,"loops":2,"yaw":20}'
```
Figures come from `CHARS` (default /tmp/anim/site/assets/chars; put the glbs there with `git show refs/rv/main:assets/chars/<key>.glb`). Add `~` to a clip name for its mirror image. Finals and props in Blender: `blender/lib/anim.py` (`figure`, `perform`, `place`, `playblast`).

Look at these five every time: `hayden` (slim), `tbigmal` (big belly), `tpriya` (tall hair, small), `tlee` (wide), `tdave` (biggest head).

## A performance
```js
(function (P, K) {
P.fist_pump = { dur: 1.6, loop: false, blend: .15,
  c: { py: [[0,0],[.18,-.09,'o'],[.36,.02,'b'],[.8,0]],  cp: [[0,2],[.18,14,'o'],[.36,-6,'b'],[1.6,0]],  hp: [[0,0],[.22,10],[.42,-8,'b'],[1.6,0]] },
  R: [{t:0, s:'u', p:[.2,-.8,.2]}, {t:.18, s:'u', p:[.25,-.75,.35], e:'o'}, {t:.36, s:'u', p:[.35,.1,.55], pt:'fist', sw:10, e:'b'}, {t:1.6, s:'u', p:[.2,-.8,.2]}],
  L: [{t:0, s:'u', p:[.16,-.93,.1], pt:'wrist'}],  fR: [[0,'relax'],[.12,'fist','o'],[1.2,'relax']],  fL: 'loose',
  footL: [{t:0, z:.05}], footR: [{t:0, z:-.08, yaw:20}],
  face: [[0,'grit',.6],[.3,'shout',1],[1.1,'grin',.8]],
  ev: [{t:.36, n:'impact', k:.8}], mark: { peak: .36 } };
})(globalThis.TOPS_PERF, globalThis.TOPS_KIT);
```
| Field | Meaning |
|---|---|
| `dur`, `loop`, `blend` | seconds; loops flow through their seam; `blend` = how long the join into this clip takes |
| `c` | body curves, `[[t, value, arrive], ...]` or one number |
| `L` `R` | hand keys |
| `fL` `fR` | finger shapes: a name, `[[t, shape, arrive], ...]`, or a mix `{fist:.6, relax:.4}` |
| `footL` `footR` | foot keys |
| `face` | `[t, expression, amount]` |
| `ev` | events read by sound and effects: `step` (s:'L'), `clap`, `impact`, `leave` (dart), `grab`, `sip`... with strength `k` |
| `mark` | named moments the game can jump to or wait for |
| `dL` `dR` | what the hand holds: `[[t,'none'|'spares'|'grip'|'glass'], ...]` |
| `lag` | `{chest:.03, head:.06}` seconds the chest and head trail the hips |
| `mask` | parts this clip leaves to whatever is playing under it, for example `['legs']`, `['legs','L']` |
| `stride`, `loco` | walks only (use `K.gait`) |

**Your left and right:** always the FIGURE's. He faces +z. **Angles in degrees: pitch + = forward or down, yaw + = to his left, roll + = tips to his left.**

### Body curves `c`
| Name | What | Unit |
|---|---|---|
| `px py pz` | hips: to his left, up, forward. Weight on the left leg = `px` about .12 | leg lengths (.47 m) |
| `pp pw pr` | hip tilt, turn, side tilt | degrees |
| `cp cw cr` | chest on top of the hips | degrees |
| `hp hw hr` | head, in the figure's own frame: stays level when the body moves | degrees |
| `hn` | 1 = as above (default), 0 = the head rides on the chest | |
| `su sf` / `ru rf` | left / right shoulder up, forward | degrees |
| `look` | how far the head turns to the game's look target (board, camera, other player) | 0..1 |
| `br` | breathing on top, 1 default, 0 off | |

### How a key is reached (third item, or `e:` on hand and foot keys)
nothing = flowing curve through the key. `x` flows in and stops dead. `l` straight. `io` stop to stop. `o` fast then soft (hits, throws, snaps). `oo` faster. `i` speeds into it (claps, stamps, just before a hit). `b` / `bb` goes past and comes back (settle). `e` springs. All fast arrivals leave their key from rest and are at speed two or three frames later, so a hit never pops. `w` backs off first. `h` hold and step.

### Hand keys
`{t, s, p:[out, up, fwd], pt, f, n, sw, tw, fl, dv, e}`. "out" is away from the body on both sides, so left and right are written the same.
| `s` | `p` is measured from |
|---|---|
| `u` (default) | this shoulder, in ARM lengths (.38 m), turning with the chest. Hanging arm = `[.16,-.93,.1]` with `pt:'wrist'`. 1.0 = straight arm |
| `s` | the same, but also leaning with the chest |
| `m` | the midline between the shoulders: `[gap in metres, up, fwd]`. Palms touch at gap 0 (claps) |
| `c` | on the shirt: `[degrees round from the front, height 0 belt to 1 collar, gap in metres]` |
| `h` | on the head: `[degrees round, degrees up, gap]`, or `at:'mouth' / 'chin' / 'nose' / 'eyeL' / 'eyeR' / 'brow'` with `p` in metres |
| `p` | hip and thigh: `[degrees round, 0..1 down the thigh, gap]` |
| `r` | the floor under the figure, metres (a table, an oche board) |
| `o` | the other palm, metres |
| `w` | a goal the game supplies (handshake, taking darts from the board) |

- `pt` which part of the hand goes there: `palm` (default), `wrist`, `tips`, `fist`.
- `f` where the fingers point and `n` where the palm faces, `[out, up, fwd]`, both or neither. Neither = a straight wrist: `tw` turns the forearm (+ palm down, - palm up), `fl` bends the wrist toward the palm, `dv` toward the thumb.
- `sw` swings the elbow out and up (+) or in (-), degrees.
- The elbow is carried round with the arm by the shortest turn, so it never flips on an arm that hangs or swings back.
- Hands, forearms and elbows are pushed clear of the head and belly for you, on every body. `cz:0` turns that off for a key that means to touch (the gate then allows 34 mm).

### Foot keys
`{t, x, z, y, yaw, pitch, toe, e, ep}`. `x` 1 = under the hip, `z` and `y` in leg lengths, `yaw` toes out, `pitch` + heel up on the ball, - toes up on the heel. A foot is planted while the keys either side have `y:0`; keep `x z yaw` equal between them and it cannot slide. To step: lift key with `y`, then the new place. The hips come down by themselves if a leg would not reach.

### Finger shapes
relax open flat fist loose point thumb gun two shaka cup hold grip pinch release claw clap shake spares

### Expressions (`face`: `[t, name, amount]`)
neutral happy grin shout grit gutted wince surprise focus smirk talk sad angry proud wink **tongue** (tongue out, for the showman and the cheeky ones) **puff** (cheeks blown out: the relief breath) **blow** (lips pushed out: blowing on fingers)

Each one is a mix of these shapes on the figure (glTF morph targets, same names on all 29; a mix can be written directly: `[t, {smile:.8, browUp:.5, eyeX:.6}, 1]`):
| Morph | What |
|---|---|
| `blinkL` `blinkR` | lids closed, 0..1. Blinks run by themselves every 3 to 6 s; write them only for a wink or eyes held shut |
| `squint` `wideEye` | both lids tighter, or opened up |
| `lookL` `lookR` `lookU` `lookD` | the eyes. In a performance write **eye direction** as `eyeX` (-1 his right .. 1 his left) and `eyeY` (-1 down .. 1 up). With no eye direction the eyes follow the look target and lead the head by about 80 ms |
| `browUp` `browDown` `browSad` | both brows up; down and together; inner ends up |
| `smile` `frown` `wide` `pucker` | mouth corners up, corners down, lips stretched, lips pushed out |
| `open` | jaw drops, the inside of the mouth shows |
| `teeth` | lips drawn back off clenched teeth |
| `cheeks` `tongue` | puffed cheeks; tongue out over the lower lip |
At most 8 shapes act at once (the strongest win), which every phone can draw. Status: names are fixed, the sculpts are being made; until they land `TOPS_ANIM.face()` returns false and nothing breaks.

## Body facts that decide the staging
- The head is .55 m tall on a 1.78 m figure, the arm is .38 m. **A straight arm above the head only reaches the hairline.** "Arms up" reads when the hands go up AND out: `[.75,.75,.2]`. Prayers, hand on heart, belly pats, points and fists at cheek height all read well.
- Short legs: a drop of `py:-.12` is a big crouch, `-.3` is a squat.
- Keep hands outside the head's outline as seen by the camera, or the pose disappears.

## Rules the gate holds you to
Planted foot under 5 mm, wrist under 82 degrees, nothing through head or belly, no single-frame speed spike, loop seam invisible. The gate cannot see dull: watch the mp4. Anticipation .12 to .25 s, fast action, overshoot, settle. Hips first, chest, head last. Never two arms doing the same thing at the same time.

## In the game
`TOPS_ANIM.play(fig, 'fist_pump', {fade, speed, at, once, then})`, `.queue(fig, [...])`, `.face(fig, 'shout', 1, 900)`, `.bobble(fig, 1)`, `.look(fig, target | null)`, `.on('step' | 'clap' | 'leave' | 'impact', fn)`, `.stop(fig)`. Joins carry the speed over (inertialised), feet re-plant with a small step instead of sliding, and the soft head spring, breathing and blinks run on top. You never write bobble or blinks into a clip.

## Reply to look-acting (24 Dec)
- Both your solver changes are in, thank you: soft-start eases and the carried elbow. walk_tired and jog were re-tuned for them. Merge `look-anim-wip`; your copy of the core goes away.
- `node tools/anim/build.js` writes your clips to `s4/look/anim/<file name without number>.json`; the game loads it with `TOPS_ANIM.pack('act_celebrate')`. Keep file numbers at 40 or above: below 40 is the core pack.
- Gate today on your nine clips, all 29 figures: wrist over 82 degrees on blow_fingers, beer_lift, roar_turn, darts_kiss, fist2; one-frame spikes on roar_turn, beer_lift, point_board; roar_turn's planted feet slide 79 mm (turn the hips, or step). For a clip that turns the whole body, give the feet a step key; never turn a planted foot.
