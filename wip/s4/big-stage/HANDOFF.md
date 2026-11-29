# The Big Stage v2: Engine handoff (Experience, S4 item 10, behind `?s4=1`)

How a match looks and sounds as you climb from the Pub to the Palace. v2 replaces v1 (`HANDOFF_v1.md`, kept for the audio and event tables). It's built on Director's locked art (doc 93, branch `dir-s4-art`, `s4/stage/art/`) and the approved TV score bug match screen (`wip/s4/match-screen`).

**Review (ChatGPT):** round 1 **8.7**, round 2 **9.2, design approved**: "Lock the design and hand it to Engine." Progression 9.3, who's talking 9.1, respect for the throw 9.8, buildability 8.8 (runtime proof outstanding). Per level: Pub 9.1, Club 9.0, Regionals 9.1, Trans-Tasman 9.2, Tour 9.3, Palace 9.5.

**Files**
- `sheet_bigstage.jpg`: all 12 frames. `screens/v2/*.png`: one per frame, 390×844 @2x. `screens/v2/live_before.jpg`: today's camera pane.
- `crowd.js`: **reference crowd composer**. 2D canvas, about 150 lines. It returns every sprite it places (`atlas`, `px`, `x`, `y`, `w`, `h`, `tint`, `blur`), so you can port it 1:1 to instanced quads.
- `tpl_v2.html`: the storyboard source. Shot functions: `crowd`, `pubIntro`, `mcCrowd`, `mcStage`, `replay` and `winner`.

## Build order (priority)
| # | Piece | Risk | Ship without the next? |
|---|---|---|---|
| 1 | **Caller ladder + voice line** (who speaks, by level) and crowd audio beds | Low | Yes |
| 2 | **Cut system** in the camera pane: cut rules, skip-tap swallow, camera restore | Medium | Yes |
| 3 | **Crowd shots** from the 6 atlases via `crowd.js` rules | Medium | Yes |
| 4 | **MC shots** (Regionals and up) on stage plates / over the crowd | Medium | Yes |
| 5 | **Replay** of the stored winning dart (Palace, then Tour) | High | Yes, it's optional |

## The rule above all (unchanged from v1)
**Nothing changes on or near the board while anyone aims.**
- Everything new lives in the **camera pane**, the lower half where the player render sits today. It shows only **between visits**.
- Every cut returns to the player shot **before control returns**.
- A tap that skips a cut is swallowed. A throw arms only on a fresh touch.
- No new render pass, image decode or audio decode during a throw. Preload each venue's atlases (≤ 2 × ~100 KB webp), MC (70 KB) and plates on match load.
- **Release gate:** on a real iPhone, across back-to-back matches with this on vs off, the throw's frame time doesn't move.

## When to cut (frequency rules)
| Moment | Cut | Length |
|---|---|---|
| Your 180 or ton-plus checkout | Crowd, `big` | 1.5 s |
| Leg won (either player) | Crowd, `yourleg` (or `big` for theirs, on their side at Trans-Tasman) | 1.5 s |
| Set/match won | Crowd `big`, then replay (where allowed) | 1.5 s + 3 s |
| Missed match dart | Crowd, `yourmiss` (groan; AUS end boos at Trans-Tasman) | 1 s |
| Routine ton, ordinary visit | **No cut.** Clap sound only | - |
| Set break (Tour, Palace) | Crowd, `routine` (sway row sings) | 2 s |

- At most one non-decisive cut every 3 visits. Decisive moments (leg/set/match) always cut.
- All cuts can be skipped with a tap. Sound continues under the next shot.

## Per level
| Level | Crowd shot (`crowd.js` level) | Voice line / caller | MC | Replay |
|---|---|---|---|---|
| Pub | `pub`: 5 regulars **hand-placed at tables** over the `walkon_pub` plate | **Barman** intro ("You're up, Hayden!" + bell), **Mate** calls ("Ton-eighty! Get in!") | None (text only) | No |
| Club | `club`: 12, two rows, **empty seats** (gap 20–25%), timber panels + honours board | **Club ref** ("Game shot, first leg, Hayden.") | None (secretary text) | No |
| Regionals / DPNZ | `regional`: ~40 in 3 rows, flags on big moments, lighting truss | **Pro caller** | **First appearance**: `mc_introduce` over the crowd on a lit riser, at the walk-on | No |
| Trans-Tasman | `tasman`: ~45, **NZ left, AUS right, never mixed**. `yourmiss` = AUS boos; `yourleg` = NZ up | Pro caller | `mc_card` reads the format | No |
| Tour | `tour`: ~60 in 4 rows, cards up, LED band shows `180` / `TOPS TOUR` | Pro caller | Yes | Match finish only |
| Palace | `palace`: ~65 in 4 rows + 3 distant tiers over `walkway_palace`, fancy dress, sway row between legs | **Formal referee** ("Game shot, and the match!") | `mc_announce` on `stage_palace` before the walk-on; `mc_celebrate` + confetti for the winner | Set and match finishes |
| Pro Tour floor | None (the quiet contrast) | Pro caller | None | No |

- `S.tier.caller` today is `pub`/`pro`. Extend it to `pub` (mate), `club` (ref), `pro` and `formal`.
- MC lines are the MC's own and invented. Never use a real announcer's catchphrase.
- The MC is an original character (Director doc 93).

## Voice line (the caption in the camera pane)
- Top-left of the pane: role in the level accent (`--acc2` of the bug trim), words in white, **13.5 px** Inter 600. Max width 330 px, so it wraps cleanly at 360.
- Roles: `Barman`, `Mate`, `Club ref`, `Pro caller`, `Referee`, `MC`, `Crowd`.
- It shows with the cut and clears with it. It never shows over the board pane.
- Shot type and length tags are **dev-only** (`?dev=1`). They're on the storyboard captions, not in the game.

## Crowd composer (`crowd.js`): rules implemented
1. Rows back to front with layer scale, tint toward the venue ambient (`back` .55, `mid` .78, `front` 1) and back-row blur (Director's `layers`).
2. No sprite repeats within 3 neighbours in a row. Height and baseline jitter ±6%.
3. Mood per figure: `routine` = 75% calm poses (sit/clap/flag/sign/sway); `big` = loud (cheer/card/wild); `yourmiss` / `yourleg` drive the Trans-Tasman sides.
4. Palace: 3 distant bands (16–24 px figures, 68% toward ambient). The `palace_sway_row` (4 people wide) only appears in routine shots.
5. Trans-Tasman: team filter per half. The halves never mix.
6. Density ladder (figures): Pub 5 → Club 12 → Regionals ~40 → Trans-Tasman ~45 → Tour ~60 → Palace ~65 + tiers. Foreground figures shrink as the room grows, so scale reads as distance, not as more of the same heads.
7. Seeded (`seed`): the same moment draws the same crowd. Pick a new seed per cut.
- **Port:** draw `placed[]` as instanced quads with alpha-test, 1–2 draw calls per shot. Pre-bake tinted/blurred variants per venue at load, never during a throw.

## Replay (Tour and Palace only)
- Render **only the recorded winning dart**: its stored release, trajectory and landing point. **Never re-simulate.**
- **Engine needs to record** per dart: `aim`, `landing {x, y}`, flight time and seed. That's one small object per dart, kept for the current leg only.
- If no record exists (old save, interrupted leg), **skip the replay entirely**.
- Shot: a zoom of the real board on the landing bed, ×0.25, 3 s. The `REPLAY ×0.25` chip is red. Ghost darts trace the path. The referee's line goes in the voice caption.

## Audio (from v1, unchanged)
- Separate sliders for crowd, caller and music.
- Crowd beds per level: murmur / clap / groan / roar / chant. Use the existing `sfxCheer(big)`, `sfxClap()`, `sfxGroan()`, `cheer()`, `say()` and `callVisit()`.
- Nine-darter: show "Nine-darter on" only while a legal 9-dart finish is still possible, and not before dart 4 (v1 rule).

## QA checklist (Q&D)
- Throw frame time with this on vs off: iPhone, 3 back-to-back matches.
- Skip-tap never throws. The camera is always the player shot when control returns.
- Cut frequency: a 30-visit leg at Tour has no more than about 6 cuts.
- Trans-Tasman halves never mix (seeds 1–200).
- Replay matches the scoreboard's winning dart, or doesn't show.
