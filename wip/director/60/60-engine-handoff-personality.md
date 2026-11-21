# 60 · Engine handoff · PERSONALITY: creator idles, match-moment expressions, signature celebrations (`TOPS_PERS23`, v3 only)

Director (art), Sat 21 Nov. Producer: in 4.20 all five v3 bases make the same OK-hand gesture with the same grin. The poster sells personality.

**Sheet:** `pers60.jpg` on TOPS Vinyl v2. One row per character:
- the poster crop;
- today in 4.20;
- creator idle, celebrate, miss, defeated, signature.

Each shows the full figure (3/4 front) and a face close-up. All in-game on 4.20 (`origin/src` 44768c3) + this patch, `?v3=1&pers23=1`.

**Patch:** `claude/director/clearance/r60_pers_game4.patch` against 44768c3. Knob off = today's behaviour.

## The five

| | Creator idle (pose + gesture + face) | Celebrate | Miss | Defeated | Signature |
|---|---|---|---|---|---|
| **Ray**, veteran calm | Leans back a touch. Dart held up in a loose fist at the chest, the other arm hanging. Closed calm smile, heavy lids | Polite clap (`clap`). Warm grin | Head turned slightly away, one brow up, mouth pressed flat (a wry "hm") | Slumped (`defeated`). Small frown, lids half down, eyes down | **The knowing wink:** points at the board, one eye shut, smirk |
| **Kai**, cocky | Weight on a hip (`shift`), chin up. The dart pointed straight at you, other fist on the hip. Lopsided grin, one brow up | Bicep flex (`victory`). Wide-open shout | Hand to the head (`argue`), eye-roll (eyes up), smirk | Looks away, frown, brows pulled down | **Finger guns:** both hands, wink, big grin |
| **Tama**, big and steady | Square stance, the poster's grip: dart up out of a fist at the chest. Broad calm grin | One fist raised high and held. Eyes-shut beam | A quiet "oh": round mouth, inner brows up | Head down (`disappointed`), soft sad smile, worried brows | **Hand on heart:** an open hand to the chest, slow nod, beam |
| **Dazza**, showman | The dart raised high like a trophy, thumbs-up with the other hand, head cocked. Huge open grin | Double fists up (`cheer`). Shout | Palms up, "what was that?!" (`argue`). Open-mouth "oh no", worried brows | Head down (`disappointed`), big frown | **Conducting the crowd:** both arms up and out, eyes shut, shouting |
| **Mia**, focused ace | Both hands together at the chest, dart pinched and ready. Narrowed eyes, inner brows down, small closed smile | A small, controlled fist pump (`happy` base). The poster's eyes-shut beam | Dart lowered, lips pressed, brows knit | Head down, flat mouth, lids down, eyes away | **The eyes-shut beam:** a fist held up close, head tilted, beaming |

The clip names in brackets are existing clips. Everything else is additive offsets on top of them.

## How it works (one data table + one function)

**`V3PERS[base][moment]`:** the clip, its time, additive offsets, arms, fingers, the dart and the face.
1. **Clip:** an existing clip, sampled at a set time. Legs, hips and spine keep the clip.
2. **Additive offsets:** spine and head in degrees on the figure's own axes, plus optional per-bone extras.
3. **Arms:** aimed outright in the figure's frame, with your `aimBone` / `aimFrame` / `curl` (the same helpers `standRigged` uses).
4. **Fingers:** shapes `fist`, `point`, `thumb`, `gun`, `open`, `relax`, `pinch`.
5. **Dart:** in the fist (up out of it, like the poster), pinched, or put away.
6. **Face:** a mood.

**Face moods on the existing v3 face controls (`v3FaceSheet`, `L.v3ex`):**
- **Mouths:** `grin`, `beam`, `shout` (deeper / wider grin) and the new closed mouths `smile`, `smirk`, `flat`, `frown`, `o`. `ohno` is an open mouth with the corners down.
- **Eyes:** upper and lower lids per eye, shut smiling eyes per eye (wink or beam), gaze offset.
- **Brows:** lift (both or one), inner drop (minus = worried), outer drop, arch.
- **Swap:** `v3Mood(fig, mood)` redraws the face sheet into the skull's existing map (skin fill, then the sheet into its rect) and sets `needsUpdate`. Sheets are cached per mood. `null` restores the base face.

**Wired:**
- **Creator preview:** `preview()` uses the character's idle when the switch is on. This is the screen Hayden saw.
- **Match celebrate:** `poseRigged` routes `phase:'celebrate'` to the character's celebration. A big celebration (`oa.big`) plays the signature.
- **Any moment:** `oa.pers = 'miss' | 'defeated' | …` poses that moment on any pose call.
- Leaving a moment restores the base face.

**Not wired (yours, since you own the match flow):**
- Miss: the `sfxGroan` path.
- Defeated: the loser at match end / result.
- The player's own celebrate (`tcCelebrate` plays `pump` on `me`).

`V._qa.pers(fig, moment, t)` / `V._qa.mood` / `V._qa.persReset` are the test hooks.

## Checks (in-game, 4.20 + patch)

| Test | Result |
|---|---|
| **Clip clearance** (`tests/s3-pers-clear.js`: every base × idle, celebrate, miss, defeated, signature, at t 0 / .4 / .8 s, through `TOPS_S3CLIP` like s3-clip-game) | **PASS:** 5 figures, 75 poses, 1.63M checks. Closest fist 13.5 mm, head 66 mm |
| Dart vs hair, wherever the dart shows in a moment | ≥ 99 mm on all five (the moment grips sit low or away from the head) |
| s3-match, knob off | **PASS** |

## Cost

- **Poses:** the same per-frame bone work as `standRigged` and the celebrate pose. No new meshes, no new materials.
- **A mood change:**
  - the first time: one 1024×640 sheet draw (cached after);
  - every time: one upload of the head map (2048×1024 full, 1536×768 phone).
  - That's a few per match, never per frame. **Please time it on a phone.** If it hitches, pre-draw the match moods for the two match figures while the walk-on plays.
- **Memory:** about 2.6 MB of CPU canvas per cached mood, per figure.

## Known gaps (for round 7 feedback)

1. **Static moments.** Each moment is one held pose sampled from its clip. There's no timeline yet: the signature doesn't "play". The data takes a time (`t`, `speed`), so Engine can drive it from `oa.t0` as the celebrate phase does now. Keyframed signatures are the next step if ChatGPT wants motion.
2. **Tama's raised fist** hides behind his curls from the creator's 3/4 camera. It reads from your match camera (behind / right). If it doesn't, push the arm further out.
3. **Dazza's mouth moods** sit under the moustache. His read comes from the brows and eyes.
4. **Mia's idle** keeps the dart pinched at the chest, both hands ready. It's still a "holding the dart" pose, but not the OK-hand.

## Risk

LOW–MEDIUM. One switch, v3 bases only. Opponents and pros (doc 59) are untouched: they have no `persBase`.
