# 28 Roster consistency audit and top-3 fix (Director, 10 Dec 2026, TOPS 7)

Order: TOPS 0 22:03 NZ item 1. Master style = the realistic bobblehead (the six playable Tripo models: Hayden, Matt, Aroha, Graham, Tane, Priya). Everything below was rendered, not guessed. Branch `tmp-stills-10dec-roster`, folder `tmp-stills/roster/`.

## Method
- 32 opponents (all 28 `AINAMES` for tiers 0 to 6 plus the four extra Kauri Arms names Gaz Tapsell, Mere Hohepa, Sione Fifita, Old Trev) plus the player, through the game's own portrait function `V.portrait` at 256 px, #1C1D21 ground, same crop.
- Run A: live default (`TOPS_TRIPO` on, Tripo cast picked by `trOppKey` name hash). Run B: toy path (`TOPS_TRIPO` off, which is also the fallback while a Tripo file loads).
- Master column: the six cast models through the Blender portrait rig (`master/`).
- Sheets: `roster_sheet_live.png`, `roster_sheet_toy.png`, `master/master_row.png`.

## What the sheets show
**Live path (what a player sees):**
1. 27 opponents share 3 faces. Matt x10 (Shazza, Old Trev, Kev Marsh, Lisa Tane, Shane Bell, Lance Odgers, Terry Jowett, Craig Caldwell, Ricky Evans, Luke Littler). Tane x10 (Pete the Plumber, Mere Hohepa, Ian Makuch, Haupai Puha, Raymond Smith, Warren Parry, Simon Whitlock, Joe Cullen, Gerwyn Price, Luke Humphries). Graham x7 (Tukina Weko, Ben Robb, Kayden Milne, Jonny Tata, Dirk van Duijvenbode, Nathan Aspinall, Michael van Gerwen). Aroha and Priya are never picked, because the portrait path does not pass `look.sex`, so no opponent is ever female.
2. Shazza, Lisa Tane and Mere Hohepa read as men. Shazza is the Matt model (orange hair), which is the exact AI tell the ChatGPT audit named. Engine's `eng-shazza-model` fix covers Shazza only. Lisa and Mere are the same bug.
3. Same shirt on everybody. The cast models wear the grey polo, so no opponent has a TOPS shirt colour, stripe, cap or prop. Pete lost his ginger beard and tiara, Big Mal his beard.
4. Five names (Big Mal, Dave Hurring, Gaz Tapsell, Sione Fifita, Tama Rewiri) came back as toys in this run because their Tripo file had not loaded. A player on a slow phone sees the toy first, then a pop to a different style. That is mixed styles inside one screen.

**Toy path:**
5. All 32 are the vinyl build: round glossy head, bead eyes, T-pose arms at the crop edge. Cartoon-vs-realistic mismatch with Hayden and the master models, in every portrait.
6. Black ground on all of them (engine ignores `scene.background`). I flood-fill it in my captures.

## Flag table (every opponent)
| # | Name | Tier | Live face | Flags |
|---|---|---|---|---|
| 1 | Big Mal | 0 | toy fallback | vinyl, T-pose, beard lost on cast, first-load pop |
| 2 | Shazza | 0 | Matt | reads male, wrong hair, vinyl on fallback |
| 3 | Pete the Plumber | 0 | Tane | no ginger beard or tiara, shares face with 9 others |
| 4 | Dave Hurring | 0 | toy fallback | vinyl, T-pose, first-load pop |
| 5 | Gaz Tapsell | 0 | toy fallback | vinyl, T-pose, first-load pop |
| 6 | Mere Hohepa | 0 | Tane | reads male, dup face |
| 7 | Sione Fifita | 0 | toy fallback | vinyl, T-pose |
| 8 | Old Trev | 0 | Matt | young ginger man for a name that means old, dup face |
| 9 | Tama Rewiri | 1 | toy fallback | vinyl, T-pose, the rival (high exposure) |
| 10 to 12 | Kev Marsh, Lisa Tane, Shane Bell | 1 | Matt | dup, Lisa reads male |
| 13 to 16 | Tukina Weko, Lance Odgers, Ian Makuch, Terry Jowett | 2 | Graham / Matt / Tane / Matt | dup |
| 17 to 20 | Haupai Puha, Ben Robb, Kayden Milne, Jonny Tata | 3 (DPNZ) | Tane / Graham x3 | dup |
| 21 to 24 | Raymond Smith, Craig Caldwell, Warren Parry, Simon Whitlock | 4 | Tane / Matt / Tane / Tane | dup |
| 25 to 28 | Ricky Evans, Joe Cullen, Dirk van Duijvenbode, Nathan Aspinall | 5 | Matt / Tane / Graham / Graham | dup, pros |
| 29 to 32 | Luke Littler, Michael van Gerwen, Gerwyn Price, Luke Humphries | 6 | Matt / Graham / Tane / Tane | dup, pros (real names, likeness rule applies) |

Player (Hayden and the five other player models) is on the master style and matches itself. No mismatch.

## Ranking by how often the player sees them
Booked event 1 is always The Kauri Arms and the first-session draw is `names[(tierPlayed + hash) % 4]`, so:
1. Big Mal (the booked match in my inventory runs)
2. Shazza
3. Pete the Plumber
4. Dave Hurring
5. Gaz Tapsell
6. Tama Rewiri (first rival, appears in the circuit strip and tier 1)
7 to 9. Mere Hohepa, Sione Fifita, Old Trev
10 onwards: tier 1 to 6 by tier. Pros last, they are seen after ~20+ matches and the likeness rule limits what we can do with them anyway.

Top 3 to fix = Big Mal, Shazza, Pete. Reasons: all three are in the first session, all three are named in the ChatGPT audit or carry a signature (beard, spiky blonde, tiara), and Shazza is the worst visible error in the game.

## Top 3 fix, what is done and what is not
Done (stills, `top3_fix.png`, `top3_*_256.png`): each of the three rendered as an explicit named cast stand-in in the master style, same crop, readable at 48 and 24 px.
- Big Mal = Tane. Dark skin and strong jaw, but no beard and no big build.
- Shazza = Aroha. A woman, which is the point. Hair is brown not spiky blonde.
- Pete = Matt. Right hair colour, no beard, no tiara.
These are STAND-INS, not likenesses. They fix "male Shazza", "same face as nine others" and "vinyl pop" for three names. They do not make Big Mal, Shazza or Pete recognisable as themselves. Only a rebuild does that, and a rebuild needs a Tripo generation plus your approval, so I started none.

Engine ask (small, safe): replace the name hash for the named cast with an explicit table, and pass `look.sex` into the portrait path.
```
OPP_CAST = {'Big Mal':'ttane','Shazza':'taroha','Pete the Plumber':'tmatt','Dave Hurring':'tgraham',
            'Lisa Tane':'tpriya','Mere Hohepa':'tpriya','Old Trev':'tgraham'}   // fallback = existing hash
```
Dave to Graham and Lisa/Mere to Priya follow the same logic (not rendered here). I have not tested this in game, Engine should check it with the live harness.

## Plan and cost
The 4 to 5 h per character figure is from doc 154 (L4). I have not measured it myself, treat totals as extrapolation.
| Wave | Who | Count | Cost |
|---|---|---|---|
| 0 now | explicit cast table, sex pass-through, stand-ins for the top 3 | 3 | Engine ~1 h, stills done |
| 1 | Big Mal, Shazza, Pete, Dave, Gaz, Tama (true likeness rebuilds, in this order) | 6 | 24 to 30 h |
| 2 | Mere, Sione, Old Trev, Kev, Lisa, Shane | 6 | 24 to 30 h |
| 3 | tiers 2 to 6 (20 names, 12 of them real pros) | 20 | do NOT rebuild 20. Build a face kit of 8 base heads (4 m, 4 f), swap hair, skin tint and shirt per name: ~36 h for the bases plus ~1 h per swap |
Full unique rebuild of all 32 would be ~144 h. The wave plan is ~75 to 95 h and removes every visible duplicate. Waves 1 and 2 are the ones that change the first week of play.
Order inside a wave: Big Mal, Shazza, Pete, Dave, Gaz, Tama. Each one lands as its own push, with the portrait at 256/48/24 px and the creator and match shots compared against the master row before it goes live. ChatGPT review before each.

## Risks
- Cast reuse still shows the same six faces over and over once you play 30 matches. The kit in wave 3 is the real answer.
- Real pros (Littler, van Gerwen, Price, Humphries and others): doc 59 likeness rule means hair, build and colours only. Do not chase likeness there.
- The portrait crop of the master set is tighter than the live one. Engine should use one crop for both before anything ships.
- Toy ground clear colour and the `trOppKey` sex handling are still open engine bugs.

## Status
Not yet run past ChatGPT. Not live. Per project rules it goes to ChatGPT before any push to live; this is stills only.

## Update 10 Dec 23:30: what the Blender rig can do without image generation (TOPS 0 order 23:23)
Done, stills only (not engine models): `restyle/` has Big Mal and Pete re-rendered on the Hayden rig through the portrait camera. Method: material tints in Blender (skin multiply, hair and beard re-hued by luminance, polo to near-black), smile deformation, belly bulge for the heavy build (not visible in the portrait crop). Scripts: `restyle/restyle.py`, `restyle/r_style.py`. Sheet: `restyle/restyle_sheet.png` (stand-in, then restyle, for each).
- Big Mal: grey hair, grey beard, darker skin, black polo. Pete: ginger hair and beard.
- Limits: still the Hayden face shape. The side hair and lower hair layer stay brown (baked into the skin texture). Skin does not read olive under the warm key. Tiara, stripe and cap props are not built. These are a stopgap for portraits and cards, not a replacement for a rebuild.
- To ship in the game these need a GLB export with the tint baked into the texture (engine then maps a cast id). About 1 to 2 h per character to bake and test. Not done.

### Blocked on image generation (needs a new casting image, then Tripo, cost from doc 154 about 4 to 5 h each)
- Shazza: must read female. The Hayden mesh is male, so no restyle can fix it.
- Lisa Tane, Mere Hohepa: same reason (female reads).
- Dave Hurring, Gaz Tapsell, Tama Rewiri: no card spec in `V3CARD`, so a restyle has nothing to aim at. They need a one-line look from Experience (hair, beard, skin, build) first; then Hayden-rig restyle is about 1 h each, or a rebuild 4 to 5 h each.
- Retry of ChatGPT image generation is scheduled every 20 minutes.

## Update 11 Dec 00:15: wave 1 rebuilds landed (ChatGPT image generation came back)
Big Mal, Shazza and Pete the Plumber are real rebuilds now: casting image, Tripo HD (20000 polys, 2K, PBR, 45 cr), retopo triangle 20000 (35 cr), Mixamo rig (20 cr), GLB with skeleton. 100 credits each, 300 total (1815 to 1515). Files and portrait sheets (256, 48, 24 against the old stand-in) in `wave1/`. Raw Tripo exports: the engine still needs its tint mask, meshopt and 512 px texture step, then explicit cast ids (`OPP_CAST`). Pete has no tiara (the template bans props; add it as a separate mesh later). Dave Hurring, Gaz Tapsell and Tama Rewiri wait on a one-line look spec each. The Hayden-rig restyles for Big Mal and Pete are superseded.

## Update 11 Dec: wave 1 complete (Shazza v2, Dave, Gaz Pritchard, Tama)
Look specs came from Experience. All rebuilt through the Tripo pipeline (100 credits each, balance about 1115). ChatGPT score (sheet `wave1/score_sheet_1b.png`), overall 9.0/10:
| Character | Identity | Distinct | 48 px | 24 px | Verdict | Fix |
|---|---|---|---|---|---|---|
| Shazza v2 | 9.2 | 9.5 | 8.8 | 7.8 | SHIP | darker roots (engine grade, non-blocking) |
| Dave Hurring | 8.5 | 9.3 | 8.5 | 7.5 | SHIP | stronger half-squint, skin runs paler than #b97a4b |
| Gaz Pritchard | 9.8 | 10 | 9.5 | 9.0 | SHIP | stronger freckles (non-blocking) |
| Tama Rewiri | 8.2 | 9.0 | 8.7 | 7.8 | FIX | skin too light, deepen to #8a5634; scar barely visible |
ChatGPT: lock the set, no more regeneration cycles for marginal gains. Gaz is the benchmark.
Fixes are engine tint and grade work, not new art: per-character skin multiplier for Tama and Dave, root darken for Shazza, freckle overlay for Gaz.
Wave 1 total: Big Mal, Shazza v2, Pete, Dave, Gaz, Tama. Still blocked on image generation: Lisa Tane, Mere Hohepa (retry every 20 minutes; generation is working now, so these are next on the Director list once Experience sends look specs).

## Update 11 Dec 02:00: grade pass done
Grade fixes baked into texture (`wave1/graded/`). ChatGPT 9.2/10: Shazza 9.2, Dave 8.8 (P1 skin 25% less warm, applied), Gaz 9.6, Tama 9.3, all SHIP. Tama skin deepened toward #8a5634 and scar painted; Shazza roots darker; Dave half squint stronger; Gaz freckles stronger. Engine can use the `_g.glb` files as the cast source, so the per-character tint list shrinks to the shirt colour and the female flag.

## Update 11 Dec 02:30: Lisa, Mere, Dave re-rate
ChatGPT 9.2/10 overall, all SHIP. Lisa 9.3 (identity), Mere 9.6, Dave 9.2 (up from 8.8 after the 25% warmth cut). Both Lisa and Mere read clearly female; set distinct at 24 px (glasses, silver hair, dark bearded silhouette). Non-blocking notes: Lisa skin slightly red, Mere forehead 10% bright, Dave hair a touch darker. Roster is now 9 characters: Big Mal, Shazza v2, Pete, Dave, Gaz, Tama, Lisa, Mere plus the earlier cast. Engine: use `_g.glb` for Shazza, Dave, Gaz, Tama, Lisa; Mere raw. Mia Tane (brown bun, smirk, same skin and shirt as Lisa) not built, not ordered.
