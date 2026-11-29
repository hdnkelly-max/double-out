# Walk-on entrance: the TV-bug version (Experience → Engine, behind `?s4=1`)

This is a reskin of Engine's entrance screen in `tc/walkon.js` (branch `eng-s4-walksong`, 63b34da). **The behaviour stays exactly as built.** Only `entCSS()`, the markup in `walkStart()`, `gfx()`, `style()`, `house()` and `line()` change. Engine's tests in `tests/s4-walkon.js` (W, H, O) should pass unchanged.

**What stays:**
- It sits over the board and never over the player.
- It ends at your first throw, on Skip, on a tap anywhere, or after 14 s (7 s for a mate online).
- Club level and up.
- The YouTube song must report PLAYING within 3 s. Otherwise its style track plays, named as itself, and the song is never named.

**Review (ChatGPT):** round 1 8.8 → round 2 **9.2, approved, no design blockers** (frames 9.0–9.4; YouTube frames 9.0 on design, playback to be verified on a device). ChatGPT P3 suggested dropping `or tap`; kept, because in the split match view the game shows no "Tap to skip" (only the walk-out does).

**Files:**
- `sheet_walkon.jpg`
- `screens/*.png` (390 and `_360`, plus `trims.png`)
- `tpl.html`: the reference CSS and markup in one file
- `before/`: Engine's build now

## Why it changed
| Engine now | TV-bug version |
|---|---|
| A generic red-gradient card in Manrope; not part of the S4 broadcast system | A sibling of the score bug: same panel, the same title bar with a slash tab, and the same six level trims |
| Track name shown twice (big in the screen, then again in the caption line). The caption truncates at 360 (`TOPS walk-on t…`) | The track name appears once, on the plate. The foot says what kind of thing is playing. Nothing truncates at 390 or 360 |
| No sense of where you are | The plate is the level's own venue art (`s3/img/v{level}.jpg`). The header shows the round and opponent |
| Skip is a pill; no hint that throwing also ends it | Skip takes the score-cell slot (96 px, `SKIP` / `or tap`). A hairline drains along the bottom over the 14 s |

## Anatomy (top to bottom)
| Part | Spec |
|---|---|
| Panel `.wob.L{n}` | `#s4Ent` keeps its fixed position and width (`min(100vw - 24px, 440px)`). Radius 10. Background and line colours come from the score bug's trim tokens (`--bg --ink --mut --line --acc --accI --accS --cell --acc2`); copy `.L2`–`.L6` from `tpl.html` |
| Header `.hdr` (22 px) | Left: a slash tab with `WALK-ON` (Inter 800, 10 px, .14em, `--acc` fill, `--accI` text). For a mate online it reads `{FIRST}'S WALK-ON`. Then `.ev`: **round** in `--ink` plus `v {Opponent}` in `--mut`. The `v` is lowercase (`.v{text-transform:none}`). Ellipsis. Right: the 4-bar EQ (11 px, `--accS`), animated only while `.live` |
| Screen `.scr` | 16:9, `min-height:200px` (the test needs it). **YouTube:** the iframe, untouched. **Style / house:** `background:url(s3/img/v{level}.jpg) center/cover` with a bottom gradient (`tpl.html` `.scr:before`). Top-left chip (Inter 800, 9 px, caps, blurred black): `TOPS walk-on track` or `Venue house track`. Bottom-left title: Bebas 38 px, caps (`STYLE[mood]` or `venueName()`), with the big EQ bottom-right |
| Name row `.row` (54 px) | A score-bug player row: 16 px marker (▶ in `--accS`), then the name in Bebas 32 px/.95, then a small line (Inter 600, 11 px, `--mut`): `{event name} · {place}`. Right: a 96 px `button.sk` on `--cell` with a `--line` left border: `SKIP` in Bebas 22 px, then `or tap` (Inter 700, 8 px, caps) |
| Foot `.ft` (30 px) | A 16 px round icon, then one line. **YouTube:** `♪` + **TITLE** (Bebas 16) + artist. **Style:** **PLAYING A TOPS TRACK** + `Your song was unavailable` (outlined icon). **House:** **HOUSE TRACK** + place |
| Timer `.tm` | A 2 px line on the bottom edge in `--accS`. Its width goes from 100% to 0 over `W.max`, as a CSS transition started in `walkStart` (`transition: width ${W.max}ms linear`). Hide it under `prefers-reduced-motion` |

**Level → trim, using the score bug classes:**
| Level | Trim | Description |
|---|---|---|
| 1 Club | `L2` | brass |
| 2 Opens | `L3` | navy and TOPS red |
| 3 DPNZ | `L3` | navy and TOPS red |
| 4 Trans-Tasman | `L4` | silver |
| 5 Tour | `L5` | navy and red slash |
| 6 Palace | `L6` | Cinzel gold event text, gold rule over the name row, warm gold name |

**Data, all real:**
- **Round:** what the top strip already shows (`QUARTER-FINAL`, `LAST 32` …).
- **Opponent:** `S.p[1].name`.
- **Event and place:** `tc/circuit.js` `n` and `where`.
- **House track names:** `TOPS_MUSIC_API.TRACKS[venue()].n`.
- **Style track names:** `STYLE[mood]`.
- **Online:** `who` is the mate's display name.

## Position
- **In the match (split view):** keep `top: calc(52px + safe-area)`. The card is 312 px tall at 390 (bottom 364, limit 439) and 306 px at 360 × 740 (bottom 358, limit 385).
- **During the tc walk-out:** Engine's `top: calc(9vh + 44px)` puts the bottom at 411 at 360 × 740, which is over the 52% line. Clamp it:
  `body.tc-walking #s4Ent{top:min(calc(9vh + 44px), calc(52vh - var(--wobH, 312px)))}`
  Set `--wobH` from `offsetHeight` once it's built. That measured 436/439 at 390 and 382/385 at 360.
- Desktop (`feel-desk`) and short landscape rules stay as they are.

## The markup
```html
<div id="s4Ent" class="wob L2" role="region" aria-label="Walk-on">
  <div class="hdr"><span class="t">Walk-on</span><span class="ev"><b>Quarter-final</b> <span class="v">v</span> Tama Rewiri</span>EQ</div>
  <div class="scr" style="background-image:url(s3/img/v1.jpg)"><span class="chip">TOPS walk-on track</span><div class="ti"><b>Terrace singalong</b></div>EQ.big</div>
  <div class="row"><span class="mk"><i></i></span><div class="nm"><b>Hayden Kelly</b><small>RSA club night · Tūī Downs RSA</small></div>
    <button type="button" class="sk"><b>Skip</b><small>or tap</small></button></div>
  <div class="ft fb"><span class="nt">♪</span><span class="tx"><b>Playing a TOPS track</b>Your song was unavailable</span></div>
  <i class="tm"></i>
</div>
```
`line()` now writes the foot, and still updates the walk-out banner as before.

## Acceptance (Q&D)
- `tests/s4-walkon.js` passes as is: the screen is at least 200 px, the bottom stays under 52%, the style track is named and the song never is.
- **New:** in a `tc-walking` frame at 360 × 740, the bottom of `#s4Ent` is at or under `0.52 × innerHeight`.
- **New:** nothing in `#s4Ent` overflows its box at 360 (`scrollWidth > clientWidth` on the ellipsis elements is allowed only for `.ev` when the opponent's name is long).
- **Real device, once:** an iPhone at 360-class width with a real YouTube song. Check that the player and its controls fit the 16:9 frame, and that the 3 s fallback and the 14 s cap behave. Headless captures can't load YouTube.

## Notes for others
- **Career:** `club_night.where` is still `Henderson RSA`. The screens show **Tūī Downs RSA** (Producer rule, 30 Nov). This is already on the master handoff.
- **Director:**
  - The Opens plate (`s3/img/v2.jpg`) reads like the Club room.
  - The Trans-Tasman and Palace plates (`v4`, `v6`) are near twins.
  - A distinct regional hall and a Palace plate would lift the venue progression. This is optional.
