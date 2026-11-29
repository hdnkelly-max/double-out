# 97 · Trophy grips for every trophy, Season 4 launch art, dairy card

Director, Sun 29 Nov. Brief: Producer 22:32, items 1 and 3, plus the "dairy art (needs Director)" flag from Engine's town slice 2. Branch `dir-s4-art`. Gating as before: `?s4=1`, pros behind `?s3pros=1`.

## ChatGPT verdicts

| Asset | Score | Verdict |
|---|---|---|
| Trophy grips, all 13 | 8.9 | Approved; its polish notes (Players Championship, Sid, Interclub held deeper in the fist) applied |
| Title splash, landscape | 8.9 | Approved |
| Title splash, **portrait** (new) | **9.4** | Approved. "Better than the landscape original ... should be the primary Season 4 title screen on mobile" |
| Town launch, chat 1600 | 9.2 | Approved, "the strongest of the three" |
| Town launch, square r2 | 9.2 | Approved (up from 8.9 after the crop shift) |
| Dairy venue card | 9.1 | Approved |

Rules check on all of them: no readable text in the art, no brands, no likeness, no cultural marks. Pass.

## 1. Trophy grips (Engine)

**The fault:** the r1 trophy-card pose (doc 87) put every trophy at grip 0.02 on one hand, so most trophies floated above the fist. Doc 95 fixed only Sid Waddell.

**The fix:** every trophy now has its own grip, measured from its real silhouette.
- I built each `TOPS_TROPHY` in node, raycast a 60-slice width profile, and took the stem as the narrowest band between 10% and 70% of the height (`pros/tools/measure.js`, `prof.json`).
- Trophies with a stem are held round the stem. Flat shields, the salver and the mug block have no stem, so the fist holds the right-hand end of the plinth ("edge").

**Values** (`s4/pros/lift_pose_s4.json`, key `trophies`; the same values are in `pros/tools/lift_trophies.json`):

| Trophy | Mode | grip | dx | rz | dz |
|---|---|---|---|---|---|
| kauri_league | edge | 0.05 | 0.092 | -0.12 | |
| kauri_cup | edge | 0.05 | 0.075 | -0.12 | |
| rsa_shield | edge | 0.05 | 0.109 | -0.12 | |
| interclub | stem | 0.373 | 0.039 | -0.12 | +0.03 |
| waitakere_open | stem | 0.333 | 0.035 | -0.12 | |
| opens | stem | 0.367 | 0.044 | -0.12 | |
| opens_akl | stem | 0.300 | 0.043 | -0.12 | |
| dpnz | stem | 0.283 | 0.046 | -0.12 | |
| dpnz_oom | edge | 0.05 | 0.088 | -0.12 | |
| tt_shield | edge | 0.05 | 0.131 | -0.12 | |
| tour_card | card edge | 0.300 | 0.130 | -0.12 | |
| players_champ | stem | 0.477 | 0.027 | -0.12 | -0.035 |
| sid_waddell | stem | 0.365 | 0.050 | -0.17 | +0.03 |

**What the keys mean:**
- `grip`: height of the fist as a fraction of `TOPS_TROPHY.spec(id).h`.
- `dx`: metres after trophy scale. It moves the trophy out from the face so the fist shows.
- `rz`: roll in radians.
- `dz`: moves the trophy relative to the fist.
  - Positive puts the fist in front of the stem.
  - Players Championship is glass, so negative lets the fist show through it.
- Trophy scale stays `clamp(0.58/h, 1.3, 2.1)`. Use the same pose and camera as doc 95.

**Engine, please:**
1. Use this pose, with the per-trophy values, on the in-game trophy card (doc 87) and the pro cards.
2. **Replace "PDC" in your game copy of `trophies.js`.**
   - The Tour Card mount carried a real body's initials. It is now `TOPS`, set as `x.font='900 21px Arial Black, Arial'; fillText('TOPS',560,338)`.
   - The display name is now 'Tour Card in its mount'.
   - Mine is fixed in `s4/trophies.js`; the diff is 2 lines.

**Sheet:** `trophy-sheets/trophy-grip-r3.jpg` shows all 13 on Nev with the final values. It is also on the Review Board as `#trophy-grip-r3`. The `r2` sheet is the pre-polish round.

## 2. Season 4 launch art (`s4/launch/`)

| File | Size | Use |
|---|---|---|
| `s4_splash_portrait.webp` | 1024×1536 | **Title screen on phones.** A dedicated portrait composition, not a crop |
| `s4_splash.webp` | 1536×1024 | Title screen, landscape and desktop |
| `title_mock_portrait.jpg`, `title_mock.jpg` | | How the HTML title sits on each |
| `town_launch.webp` | 1600×1066 | Clean town art (no text) for the chat image |
| `chat_town_1600.jpg` | 1600×1066 | **Mates' chat announcement**, ready to post |
| `chat_town_1080sq.jpg` | 1080×1080 | Square version, for chats that crop square |
| `phone_390x844_crops.jpg` | | The portrait splash at a 390×844 viewport |
| `tools/` | | `launch.html` (overlay layouts, Barlow Condensed 800/600), `shot.js` (renders), `phone.html` |

**Title screen.** All text is HTML over the art:
- **TOPS** in gold gradient;
- **SEASON 4**;
- *From the pub to the Palace*;
- **TAP TO PLAY**.

Engine should add a gentle pulse on TAP TO PLAY (ChatGPT P2).

**Phone crop (ChatGPT P2: "test on the actual 390×844 viewport").** I rendered it:
- Use `object-fit: cover; object-position: 60% 50%`.
- That keeps the Palace, the arena, the player and two of the three locals.
- At 50% the Palace gets clipped. At 72% the locals go.
- Keep the logo inside the top 22% of the art (calm sky) and TAP TO PLAY inside the bottom 10%.

**Chat copy:**
> TOPS · SEASON 4
> THE TOWN IS HERE
> Walk the main street. Meet the locals. Play darts.

ChatGPT preferred this to the "Pop into the Kauri Arms" line because it sells play, not a venue.

**Who posts it:** Producer or Hayden. I don't post anywhere.

**Safety passes done:**
- The ute badge is painted out.
- The arena lettering is blanked.
- The woman in pink on the splash porch has a full face (the first pass was blank).

**P3, not done:**
- animate the Palace fireworks and pub lights;
- road glow 15% less saturated;
- the TAB storefront needs a racing cue. That goes to the next town art pass.

## 3. Dairy card (`s4/town/card/v_dairy.jpg`)

**What was missing.** The dairy door sheet in `tc/town.js` is the only venue with no header art: there is no `VART.dairy`, and it falls back to text with padding.

**The card:**
- **Size:** 720×420, 73 KB, matching the other `s3/town/card/v_*.jpg`.
- **Style:** the older yellow-skin clay style, so it sits with the set.
- **Content:**
  - the dairy owner behind the counter;
  - the pie warmer;
  - a lolly jar;
  - a scratch-ticket rack (blank cards);
  - the drinks fridge (no labels);
  - a dart player with a pie and a can.
- A carved post was replaced with plain timber.

**Master:** `v_dairy_master.webp`, 1274×744.

**Engine, to wire it:**
1. Copy it to `s3/town/card/v_dairy.jpg`.
2. Add `"v_dairy":"card/v_dairy.jpg"` to `IMG`.
3. Add `dairy:'v_dairy'` to `VART`.
4. Render the dairy sheet with `art('dairy', ...)` like the other venues, and drop the `padding-top:18px`.

ChatGPT P2: keep the name chip compact; it sits over the customer's torso, which is fine.

**One flag, Producer:** the existing chippy card `v_chip.jpg` has a koru-style arm tattoo on the left customer. My rule covers facial markings only, but this is close to the line. Do you want it repainted plain? It's a quick edit.

## 4. Sets 2–4 for Experience

No requests yet.
- Results, level-up and promotion already have their moments (doc 96).
- I'll do backgrounds for the cards binder, trophy cabinet and leaderboard on request, in the doc 96 style rules.
