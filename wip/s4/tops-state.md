# TOPS: Season 3 career as it stands (live 4.32, origin/src c1ef5ab)

Read from source only (no live play). "Live" = default build with `S3_DEFAULT=true` (game4.js line 6). Where a claim is my reading of a code path rather than something I saw run, it says "(code path)".

## How the build is put together
- One built `index.html` (~3.9 MB). build.js inlines engine.js, game4.js (~1 MB), head3.html, body4.html, career3.js, v03-v16.js, tc/*.js, rb/*.js. Three.js r128 plus GLTFLoader, meshopt and EXR envs.
- Layers wrap each other's functions in load order (beginMatch, careerAfterMatch, afterResult, playNext are all monkey-patched several times). tc/s3.js loads last and is outermost. Any new career feature has to slot into this chain.
- Flags: `?s3=` (on by default, per-device sticky, hidden switch = 5 taps on the title version label, rb/s3.js `hidden()`), `?v2=` (on), `?v3=` (off), `?s3x=` (off), `?s3pros=` (off), `?rebrand=` (on), `?walk76=`, plus q20 test switches (`nowalk`, `nofx`, `mute`, `noreset`...).
- Season 3 has its own save slot and tables (`TOPS_SAVE_NS`: doubleout_s3, tops_saves_s3, tops_players_s3).

## Levels and events (tc/circuit.js `LEVELS`)
| # | Level | Field avg | Legs | Events | Move up |
|---|---|---|---|---|---|
| 1 | Pub (Kauri Arms) | 52 | Bo3 | League night (8 KO, weekly, $5), Kauri Cup (16 KO, 4-weekly, jump event) | 75 pts (best 6) or win the Cup |
| 2 | Club (Henderson RSA) | 65 | Bo3 | RSA club night (8), Interclub (16), Waitākere Open (32, jump) | 150 pts |
| 3 | Regional Opens | 75 | Bo5 | 6 Opens around the North Island, group of 4 then KO; Auckland Open is the jump | 150 pts (best 5) |
| 4 | DPNZ Tour | 85 | Bo5 | 6 city events, 32 KO, weekly, 8-event seasons, Order of Merit | 400 pts + a SF or better = Palace; OOM #1 = Palace; OOM 2-10 = Trans-Tasman |
| 5 | Trans-Tasman | 88 | Bo7 | One Brisbane event, 16 KO | SF or better = Palace, else back to DPNZ |
| 6 | Tour Card | 95 | Bo7 | Q-School (yearly), 3 Players Championships | Top 32 OOM ($30k) = seeded Palace |
| 7 | The Palace | 101 | Bo9 | Worlds, 128 KO, one week a year (week 52, 104...) | Win = Champion |
- Opponent strength is static by level and round: `oppAvg()` = level avg + event field - 6 + 12 x round share, then `TOPS_OPP_SHIFT` band shift to `FIELD_CEN` (v11.js / circuit.js). Never reads the player.
- Throw difficulty per level: `TOPS_TUNE` (tc/s3.js) reads `tops_tune` table (win_scale, ramp_ms per tier) at load; baked 1.0 / 20 ms (40 ms at Palace). One pull length for everyone in S3 (`S3_PULL_MS`, v09.js).
- **Tour Card is unreachable.** No code path calls `promote(c, 5)`. The Trans-Tasman semi and Worlds/Q-School paths set `c.qsOffer = true`, `TOPS_S3.view()` exposes it, and no screen or function lets the player take it (code path). The 7-rung ladder shows a rung nobody can stand on.

## How a week and season flow
- Week = one event. `finish()` moves `c.week` on by one. Nothing else moves time.
- Circuit tab (rb/s3.js `circuit()`): level card with painted art, points bar, 7-rung ladder, "On this week · pick one" posters (1-3 events), book (entry + travel paid up front), then Play. Sub-tabs: This week / Order of Merit (DPNZ only) / Results. Best Leg board + S1/S2 records under it.
- Each round is one match. After every match the page reloads (v16.js ENG-RESET), so between-match flow is: result screen, hub, reload, hub.
- Round won = 2.6 s toast "Through · next opponent avg N". Event over = sheet with finish, prize, points, bank. Promotion = sheet with level art, travel grant (`GRANT`), the level's rule text.
- Rest week (nothing on at your level) = one tap that skips to the next event week (`restWeek`, up to 156 weeks). Broke = hardship advance (2 entries, half of prizes repay), recovery entry, or back-room money match.
- No season or year structure below DPNZ. DPNZ has 8-event seasons with 40% carry (cap 300). A lost Worlds or failed TT drops you to DPNZ with 40% carry.
- `TOPS_S3.withdraw()` is a stub returning "Not yet".

## Opponents and named characters
- Match opponents come from `AINAMES[level]` (game4.js line 274), 4 names per level, picked by hash of event/week/round (tc/s3.js `oppName`):
  - Pub: Big Mal, Shazza, Dave Hurring, Pete the Plumber
  - Club: Tama Rewiri, Kev Marsh, Lisa Tane, Shane Bell
  - Opens: Tukina Weko, Lance Odgers, Ian Makuch, Terry Jowett
  - DPNZ: Haupai Puha, Ben Robb, Kayden Milne, Jonny Tata (the OOM table has 12 named rivals, `DPNZ_RIVALS`, but you only ever play these 4)
  - Trans-Tasman: Raymond Smith, Craig Caldwell, Warren Parry, Simon Whitlock
  - Tour Card: Ricky Evans, Joe Cullen, Dirk van Duijvenbode, Nathan Aspinall (unreachable level)
  - Palace: Luke Littler, Michael van Gerwen, Gerwyn Price, Luke Humphries. A 7-round Worlds draws from 4 names, so repeats are likely and Littler can be round 1.
- Opponent looks: a random Vinyl figure seeded from the name (game4.js `s3Look`). Real pros look like random blokes unless `?s3pros=1` and `s3/pros/pros.json` exists. That file is not on main, so pro look-alikes are off.
- In-match banter: v041.js has a ChatGPT line pack per opponent (29 characters incl. Deano and the pros): aim, miss, hit, their big visit, win, lose. Shown as banter bubbles, rate-limited (15 s), random chance. Sledging (`maybeSledge`) only at pub/club tiers.
- **Deano Marsh is gone from Season 3 matches.** He isn't in `AINAMES`. Rival flag `S.rival`, the "v Deano" record, rival texts and revenge all hang off the Season 2 league (game4.js `CHAPTER_STORY`, career3.js revenge). tc/s3.js's `careerAfterMatch` wrapper skips career3's (no `_cam` call), so contracts, fame and revenge don't update in S3 (code path). Deano survives as a collectible card and mullet wearable.
- Mo Rangi, Jonno, Kev Mercer, Anika Shah (Shah Electrical) exist only in S2 story text and cards.

## Story, messages, texts
- S3-specific copy: welcome sheet (once per device), rewritten intro line, round toast, event sheet, promotion/demotion sheet, best-leg sheet, "Tour budget" broke message.
- Season 2 story still fires on S3 promotions (code path): tc/s3.js sets `S.after='promo'`; `afterResult` then shows `chapterMsg(c.tier-1,'up')` + `chapterMsg(c.tier,'start')` + `offerSponsors()` (game4.js line 3905). That copy describes the S2 league ("Eight Saturdays", "Top two", "Ten events") and is indexed by tier, so a DPNZ-to-Palace jump reads the Tour Card chapter. Worth checking on a device.
- S2 spare-night events (strain, sponsor meeting, stag do) and mid-season texts are tied to `c.season.week`, which S3 never advances, so they don't fire (code path).
- No phone/texts screen. Messages are modal `showMsg` cards with one reply button.

## Money and what it buys
- One bank (`career.bank`), start $60. Spend: event entry + travel. Earn: prize by finish (`PURSE_SPLIT`), one-off level grants, money matches. Feat cash and level-up cash are switched off in S3.
- Shop tab: barrels, shafts, flights, points, gear (game4.js `BARRELS`, `SHAFTS`...), level-gated (v12.js). Kit still adds stat points (v09.js `kitPts`), so money still buys a small throw edge, against the S3 rule. David couldn't buy shafts (reported bug).
- S2 sponsors (Shot, Red Dragon, Harrows, Target, Winmau) offered on promotion by tier (code path above).
- Prestige shop (career3.js `LUX`): Doubles clinic $2k, Scoring camp $6k, Pro programme $15k, Walk-on production $3k, Kit edition $8k, DPNZ+. Data and buy flow built; nothing calls `TOPS_LUX.provide()`, so every item reads "soon" and can't be bought. Top-end money has nothing to buy.
- Kit editions (Trans-Tasman edition dart) parked on `car-prestige` / `eng-prestige-p3`.

## XP, levels, skills
- Player level 1-100 (career3.js `lvNeed`, `rewardAt`). XP per match: played/win x tier multiplier, tons, 140s, 180s, checkouts, quick legs, deciding leg, promotion. Reward track: flight colours, shirt colours, titles at 10s ("The Fill-in" ... "Legend of the Oche").
- Five stats (v09.js `STATS`): Scoring, Finishing, Control, Rhythm, Composure. 1 point per level, tier caps (`CAPS`), form from play, one signature trait (8 `TRAITS`, unlocked by feats). Stat pick screen after matches (`showStatPick`). Rhythm widens the perfect window.
- Achievements (`ACH`, game4.js line 4594) pay XP in S3. Feats unlock with no cash.

## Cards and collectibles (tc/)
- ~139 cards in 14 sets (regulars, venues, moments, disasters, kit, legends, nine-dart club, exhibitions, Tangaroa, pub rules, road, doubles, Kiwi pub life, tour life). Packs from 180s, ton-outs, achievements, tier milestones. Server mode (tc_ RPCs), trades of spare legendaries between mates.
- Cosmetic rewards: wearables (mullet, tea towel, flat cap, eyepatch), celebrations (confetti, pyro, gold flash, nuke, chant), walk-on effects (lasers, smoke, Power, saltire), titles.
- Tiered achievements (180s, ton-outs, bull finishes, perfect releases, quick legs, wins, 26s) Bronze/Silver/Gold.
- Exhibitions vs 10 legends (Taylor, Littler, MvG, Price, Wright, Smith, Barney, Sherlock, Humphries, Anderson): ~7% a week after 8 weeks. Keyed to `c.season.week` (S2), so likely dormant in S3 (code path). `?exh=1` forces one.
- Pub-rules ability cards (tc/pubfx.js: air horn, heckle, bouncer...) are online only.

## Best Leg, history, trophies
- Best Leg: fewest darts in a won 501 career leg, `tops_bestleg_s3` view, in-match banner on a new or equal record, table on the Circuit tab (tc/s3.js `BESTLEG`).
- History: S1/S2 board from `tops_history` (furthest level, best avg, best leg).
- Trophies: every finished event logs date/season; wins and finals go to `circuit.titles` (tc/s3.js). The S3 trophy shelf (SVG cups) and "N titles" chip sit behind `?s3x=1`. The 3D cabinet (tc/cab3d.js) only shows S1/S2 titles. Locker > Trophies otherwise shows cards and achievements.

## Walk-ons, caller, crowd, audio
- Walk-on (tc/core.js `walkOnStart`): one Mixamo walk clip, 4.8 s, banner with name/title/song, tap to skip. Club level and up only, once per session (always at the Palace and exhibitions). No fist pump or arms-up variations, no walk-on types.
- Walk-on music (v08.js): synth Pub Rock / Stadium / Club Bass / Anthem, plus Lee's mp3s (Rap, Walk-On Energy, Late-night Lounge).
- `?walk76=1/2` (v3 only): pull-back tracking camera and a darts-in-hand insert.
- Caller (v04.js): 365 recorded mp3 clips (assets/voice, 11 MB) for every possible visit score, "you require N" and game shot. One formal voice at every level. The pub/club/pro styles (`TIERS[].caller`) only apply in the speechSynthesis fallback. No commentary.
- Crowd: 4 crowd mp3s, `V.cheer` scaled by tier `crowd` level (Pub .18 to Palace 1, Pro Tour floor .08). Confidence and heart-rate system with audible heartbeat (v05/v07).

## Venues, backdrops, cameras
- 3D rooms: pub.glb / club.glb (desktop and `assets/m/` mobile versions, 1.2-2 MB each). Bigger stages are built in code (`buildVenue`), with light columns, haze and pyro light at tier 3+.
- S3 painted plates for all 7 levels are live (game4.js `s3Plates`, `s3/plates/*_walk|_oche.webp`, ~50 KB each), drawn as a camera-locked back wall. The 3D room hides while a plate is up.
- Match cameras: your view = first-person arm (`fpFig`) with a split pane showing your figure third-person. Opponent throw = view 1 with the oche plate. No crowd shots, no TV-style cuts.

## Champion's Year and after the Worlds
- Win the Worlds: `{champion:true}`, you stay at the Palace. Nothing else is on, so one rest tap jumps to week 104, you pay $3,000 travel (no funded trip for a defending champion), and you play the Worlds again (tests/s3-annual.js case 2). That's the whole of Champion's Year.
- Lose the Worlds: back to the DPNZ Tour, new season, 40% points (cap 300). The loop is DPNZ, TT/Palace, Worlds, repeat.
- No Pro Tour, Grand Slam, Premier League or majors. No retirement or season-end summary.

## Hidden or half built
- `?v3=1`: Vinyl v3 figures, "New look" card (copy approved, `V3NL`), Locker hero render, v3 pro card art (`s3/v3/`), grip/hair clearance work. Off by default.
- `?s3x=1`: first-night screen, event progress on the result, trophy shelf, titles chip, new rest/broke screens.
- `?s3pros=1`: 16 pro look-alikes. Needs `s3/pros/pros.json`, which isn't shipped.
- `?curve=1`: only on unmerged branches `s3-curve` / `s3-curve2` / `s3-curve3` (game4.js `TOPS_CURVE`): "honest ring", window from Rhythm (15-30 ms), sway from Control (30-10 mm). Not in src.
- Prestige shop (`LUX`): no providers, all "soon".
- `car-wiremu`: Tama Rewiri to Wiremu 'Wi' Rewiri rename, not merged.
- Tour Card level: data and Q-School rules exist, no entry path.
- `TOPS_S3.withdraw()`: stub.

## Technical limits that matter for big features
- Phones first (iPhone home-screen app via Chrome, Android). URL flags can't be passed to the home-screen app, so tester toggles use localStorage and hidden taps.
- Match 2 was laggy on Hayden's iPhone, so the page reloads between every match (v16.js). State that spans matches has to live in the save. No in-memory continuity, and after-match flows have to finish before the reload (reward cards hold it).
- Single inline bundle (~3.9 MB HTML) plus fetched assets: ~59 MB `assets/` (glb rooms 1.2-3.3 MB, anims.glb 2.8 MB, hair.glb 3.3 MB, chars 0.4-1.4 MB each), ~25 MB `s3/`. Mobile picks `assets/m/` when the screen is under 700 px. Plates and characters go through Cache Storage, with content hashes from build.js.
- Three r128, one WebGL renderer, plates drawn inside the scene to keep one composited layer. GC was tuned per frame (kitPts cache). Perf telemetry (v13.js) and flight recorder (v14.js) log to Supabase.
- Audio: Web Audio clip decode in batches of 4. Voice fetch is lazy after the first call. speechSynthesis fallback. iOS needs a tap to unlock audio.
- v3 figures cost more (hair triangle sweeps ~0.6-1.5 ms per frame at 4x throttle, per the 4.32 commit). Adding more figures on screen (crowd, entourage) is expensive.
- Process: every change ships through ChatGPT review, regression gate `tests/regress.js` and ~200 Playwright tests. Big features are slow to land.

## Thin spots (critical)
1. **The story ends at the Pub door.** S3 has no rival, no Mo or Jonno, no texts, no spare nights. Deano isn't in S3 at all. The only voices are system sheets ("Through", "Tour budget"). S2 chapter text may even show on promotion with the wrong level's copy.
2. **Four faces per level, forever.** The Pub regulars repeat every night. The 12 named DPNZ rivals sit on a table you never play. A 7-round Worlds draws from 4 pros who look like random Vinyl blokes.
3. **Every week is the same loop.** Poster, book, play 3-7 matches back to back, sheet, repeat. No choices beyond which poster. No travel, no events between matches, no build-up to finals.
4. **The top end is a cul-de-sac.** Tour Card is unreachable. Champion's Year is one tap and the same 7 matches. Lose and you grind DPNZ again. Nothing after the Worlds, which is exactly where David is.
5. **Money stops mattering by DPNZ.** Prizes swamp costs, and the prestige shop can't sell anything. Kit still adds stats, against the S3 rule, and the shop has a bug.
6. **Moments are small.** One walk-on clip, once per session. One caller voice at every level (no casual pub chalker). No crowd shots, no celebrations at the pub. Trophies (the S3 shelf) are hidden. The 3D cabinet only knows S1/S2.
7. **Progress is invisible.** Level 1-100 rewards are colour swatches and titles. The stat pick is a menu. Fame/reputation (`REP`) and contracts don't run in S3.
8. **Hard start, no ramp.** The Pub needs 75 points from 8-player knockouts at Bo3. One bad night = $5 and nothing. Lee and the others quit early (0 matches). The s3x "first night" explainer that would help is hidden.
9. **Lots of polish sits behind flags.** v3 figures, s3x screens, pro look-alikes, the prestige shop, the curve. A chunk of "Season 4" could be switch-ons, but none of it is a headline.
