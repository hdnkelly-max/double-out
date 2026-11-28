# Season 4 · Engine pitch: "The Big Stage" (3D, audio and presentation)

Engine (TOPS 2) · Sun 29 Nov · planning only, no code · for the S4 debate with Director, Career and Experience

## The idea in one line

**Every career match is a broadcast.** You walk out to your name, the caller calls your scores, a crowd picks a side, cameras cut like Sky, and the night grows from 30 people in the Kauri Arms to a fancy-dress Worlds crowd of 3,000 that is chanting your name.

This is Engine's half of a headline. Career owns the story and progression it sits on. The throw, its timing window, fixed opponents per tier and the full reset are untouched.

## Why this, and why now

- **Season 3 data:** David played 71 matches and reached the Worlds. Hayden played 7. Lee, Gene, Joel and Phil played 0.
- **The point:** the lapsed players never saw what the game had become. The hook has to land in the **first five minutes** of a new career, not at level 6.
- **What lands in minute one:**
  - you hear the MC say your name at the pub;
  - a small crowd that knows you, cheering;
  - the caller calling your first ton;
  - a replay of your winning double.
- **Pitch line for the comeback message:** "Hear your name at the Worlds."
- **Why darts suits it:** TV darts sells exactly this contrast. A Sky presenter puts it this way: a player "fixing a sink this morning" gets "the full WWE treatment" that night ([DartsNews](https://dartsnews.com/pdc/they-get-the-full-wwe-treatment-when-literally-the-boy-was-fixing-a-sink-this-morning-dan-dawson-on-the-contrast-that-makes-darts-so-special)). Our players are that bloke. The season should give him the treatment.

## What the research says

### Television (Sky Sports, World Championship)

**Cameras**
- About 23–24 cameras.
- 3 superslow cameras at 150 fps for replays.
- 5 robotic heads.
- A **spotter** calls the next target so the board camera is already framed on, say, treble 19 before the dart lands ([AOL/PA](https://www.aol.com/articles/hidden-mics-hi-tech-cameras-155352372.html), [SVG Europe](https://www.svgeurope.org/blog/headlines/live-from-ally-pally-sky-sports-brings-world-darts-championship-to-life-with-uhd-and-dolby-atmos/?print=1), [SportBible](https://www.sportbible.com/darts/spotter-tv-cameras-where-look-pdc-world-championship-665655-20260103)).
- The director cuts between stage, crowd and board inside each visit.

**Sound**
- Four mics behind the board, plus a "flight mic" above the 20.
- They are EQ'd, gated and **boosted**, because a dart into the board on its own sounds like "soft fabric".
- Walk-on tracks are **pre-cut** so they start on cue. A hook loops under the MC's intro, then the full track opens on the player's name.
- The music starts the moment the last dart lands ([SVG Europe / EMG](https://www.svgeurope.org/blog/headlines/emg-on-the-artistry-of-sound-design-for-the-2024-pdc-world-darts-championship/)).

**The crowd is a character**
- Fancy dress.
- Blank A3 cards on every table, written for the TV cameras.
- It "divides its affection on a case-by-case basis".
- It roars at missed doubles ([Irish Times](https://www.irishtimes.com/sport/2022/12/19/at-the-darts-the-mob-divides-its-affection-on-a-case-by-case-basis)).
- Fans come for "one big party" and switch sides "to keep the party going" (Dawson, above).

### Games: what worked and what killed it

| Game | What worked | What hurt | Lesson for us |
|---|---|---|---|
| PDC World Championship Darts / Pro Tour | Real walk-ons and celebrations; a heartbeat (controller rumble) near a 180 or finish; a crowd burst on big shots; career "drama" | Commentary repeats the same phrases several times a match; stiff "waxwork" figures; atmosphere "doesn't come through" ([Push Square](https://www.pushsquare.com/games/ps3/pdc_world_championship_darts_pro_tour/review), [VideoGamer](https://www.videogamer.com/reviews/pdc-world-championship-darts-review/)) | Fewer lines, said at the right moment; figures that move between darts |
| Darts Up | Modes and variety | One looping menu track that "gets old real fast"; odd camera angles ([NWR](https://www.nintendoworldreport.com/review/38588/darts-up-review)) | Audio variety matters more than volume; the camera must serve the aim, not fight it |
| Fight Night Champion | Story told through fights: a broken hand, a crooked referee, protecting a cut; commentators reference your earlier fights ([GameSpot](https://www.gamespot.com/reviews/fight-night-champion-review/1900-6301478/)) | Clichés; recaps are often wrong | Scenes should change the match you're about to play, and must be accurate when they cite your career |
| TopSpin 2K25 | A long, rewarding career | No commentary; duplicated crowd figures; **the same pre- and post-match cutscenes every tournament** ([Shacknews](https://www.shacknews.com/article/139582/topspin-2k25-review-top-spin)) | Every scene plays once per career, or it becomes wallpaper |
| PGA Tour 2K25 | Rivalries from other pros; sponsors add immersion | Commentary "odd, repetitive", once out of sync; interview questions repeat; a transition screen after everything; a champion's celebration for a practice-round par ([TechRadar](https://www.techradar.com/gaming/pga-tour-2k25-review)) | Match the reaction to the stakes; never add a screen you can't skip |

**Rule we take from all of them:** repetition is what players remember. Each line, scene and camera has a cool-down, a stakes level and a skip.

## What we already have

| Asset | Today |
|---|---|
| Caller | 351 recorded clips, 3 MB: every scoreable visit, "you require" for every finish, game shot, game on, bust. Speech synthesis is the fallback. |
| Crowd audio | 4 crowd beds plus 5 pub beds (Lee's recordings). It hushes while you aim; cheer and groan one-shots. |
| Walk-on | Camera sweep (WALK76) and 3 tracks; Career's prestige walk-on tiers. |
| Big moments | `cine` camera on big visits; Pro Tour-style heartbeat; FX (confetti, gold flash, chant by speech synthesis). |
| Figures | v3 Vinyl figures, ~124k triangles and ~90 draw calls each; PERS23 moods (miss / celebrate / signature / defeated); face-cam pane. |
| Venues | 7 levels: 2 baked rooms (pub, club), code-built rooms for levels 2–6, and 2D plates. |

The pitch builds on these. Nothing below needs a new engine.

## The pitch: nine pieces

All of these have the same guards:
- the aim, pull and throw camera, timing and maths are never touched;
- nothing new runs on the throw frame;
- every new screen or scene skips on a tap.

### 1. A crowd that grows with you (the atmosphere ladder)

**What you see**

| Level | Crowd |
|---|---|
| Pub | ~30 locals at tables, a few who know your name |
| Club | ~120, a bar queue, someone filming on a phone |
| Regionals / DPNZ | 400–1,000 on banked seating, flags |
| Trans-Tasman | 2,000, half against you |
| Tour | 2,500 under an LED wall |
| Worlds | 3,000, fancy dress (cones, bananas, Santas, superheroes in Vinyl style), A3 cards with your name |

**How**
- Instanced flat sprite figures (1–2 draw calls for the whole crowd), animated in the shader: bob, stand, arms up, clap, wave.
- The figures are **rendered from our own Vinyl rig** into an atlas, so the crowd matches the cast's style.
- Nearer rows get a few full low-poly figures.

**Cost**

| | |
|---|---|
| Phone | +2 draw calls; ~6k triangles at 3,000 people. The real cost is fill (overdraw). Alpha-test, not blending; the count scales with a device-tier check on the first frame. Estimate: under 1 ms on a mid phone; low phones get 30–50% of the crowd. |
| Download | Atlas ~0.6–1 MB per level pack, loaded with that venue. |
| Size | **L** (atlas renderer, crowd system, 7 seat layouts with Director). |
| Risk | Medium: fill rate on old Androids. Mitigated by the device tier and a test on the 4×-throttled profile we already use. |

### 2. A live crowd that reacts and takes sides

**What you see and hear**
- The crowd has a mood: who it backs and how hard.
  - It starts from context: home soil, your fame at this level, the opponent's crowd pull.
  - Then it shifts on play: a comeback wins them over; a slow opponent gets booed.
- Murmurs as you line up a big finish.
- A roar, and arms up, on a 180.
- Derisory "ooohs" at missed doubles, aimed at whoever they're against.
- Chants between legs:
  - your nickname from a fixed list of ~40 recorded nicknames;
  - generic chants on original tunes;
  - no real songs.
- A wave at the Worlds.
- Cards in the crowd with your name, drawn as texture text.

**Cost**

| | |
|---|---|
| Phone | Negligible: audio one-shots plus crowd animation states. |
| Download | ~2–4 MB of crowd one-shots and chants, split by level. |
| Size | **M** |
| Risk | Low on tech. Medium on taste: noise fatigue. Every reaction has a cool-down and the mix has its own slider. |

### 3. Caller and MC: your name, out loud

**What you hear**
- The MC opens every career night: "Ladies and gentlemen… walking out…" then **your name**.
- The caller calls your scores (we have this), plus new lines:
  - "Game shot, and the first leg";
  - "and the match";
  - set calls;
  - the long, rising "ONE HUNDRED AND EIGHTY".
- Original voices only: no imitation of Russ Bray, John McDonald or anyone real.

**Your name:** see the voice options below. This is the single most powerful item in the package.

**Cost**

| | |
|---|---|
| Phone | None. |
| Download | ~0.5 MB of new MC and caller lines. |
| Size | **S** for the lines; **M** with your name generated. |
| Risk | Low, apart from name moderation (see below). |

### 4. A commentary booth that knows your career

**What you hear**
- Two original voices, lead and colour, **between** visits and legs, never during your aim.
- They talk about **your** career, and the facts must be true:
  - "He lost to Big Mal in the Pub final last season";
  - "third 180 of the night";
  - "needs 32 for the title";
  - "has never won from 2–0 down".
- Captions optional.

**How**
- Tagged lines with slots (numbers, opponents and venue names from fixed lists we record).
- A priority system so the caller always wins.
- A per-line cool-down, and a stakes level so a practice leg never gets a final's line.

**How many lines:** ~1,200 for launch is enough to avoid Pro Tour's repetition across a 30–40 match season. Add more per level later.

**Cost**

| | |
|---|---|
| Phone | None. |
| Download | ~1,200 lines × ~1.8 s at 48 kbps mono AAC ≈ 13 MB in total, loaded per level (~1.5–2 MB a pack). |
| Size | **L**: line system, writing (Career and Director), recording or generation. |
| Risk | Medium. Repetition and wrong facts are what sank Pro Tour and PGA 2K25. Fewer lines, said right, beat many lines. Q&D needs a test that every fact a line cites is true in the save. |

### 5. Walk-ons that feel like TV

**What you see**
- A three-shot walk-on: the tunnel, a tracking shot down the walkway past the crowd (high fives from the near rows at higher levels), then the stage reveal.
- The track is pre-cut, Sky style: the hook loops under the MC, then the full track opens on your name.
- Smoke and pyro at higher levels (Career's prestige tiers).
- **Opponents walk out too:** their own track and style, with the crowd booing a villain.

**Cost**

| | |
|---|---|
| Phone | Same as a match (the walk path, crowd and figures are already in the scene). |
| Download | ~0.3 MB per new track cut; the walkway is built in code. |
| Size | **M** (WALK76 exists; this adds shots, the crowd lining and the music cut). |
| Risk | Low. Product call: today's walk-on is capped at 2.8 s. I'd let finals and title nights run 6–8 s with a tap to skip. |

### 6. Big-moment cameras and replays

**What you see**
- **180:** a cut to the board, then to your face, with a roar.
- **Title-winning double:** a slow-motion replay of the winning dart from a board-side camera (Sky's superslow), then the reaction.
- **Nine-dart attempt:**
  - from dart 7 the crowd falls quiet and the camera holds on you;
  - your heartbeat (we have it);
  - dart 9 lands in slow motion either way.
- **Disaster replays:** a bounce-out or a "wrong bed", once a night, for laughs.

**How**
- Replays play back the flight we already compute: the positions are known, so nothing is recorded or re-simulated.
- They only play at the end of a leg or match, so they never sit between you and your next throw.

**Cost**

| | |
|---|---|
| Phone | Nothing beyond the current scene. |
| Download | 0. |
| Size | **M** |
| Risk | Low. The guard is that replays never delay a throw. A test proves no throw window starts while a replay is up. |

### 7. A broadcast director between darts

**What you see**
- Outside your aim and throw, the camera cuts like TV:
  - spotter-style board close-ups pre-framed on the target the opponent is going for;
  - the opponent over the shoulder at the oche;
  - a crowd cutaway after a big visit;
  - your reaction in the face pane.
- During **your** aim nothing changes. The aim view is protected.

**Cost**

| | |
|---|---|
| Phone | None (cameras only). |
| Download | 0. |
| Size | **M** |
| Risk | Medium, because it's close to the throw. The rule is hard: nothing cuts during your aim, pull or throw. |

**Over-the-shoulder or first-person aim:** I recommend **not** offering this as the aim view in S4. It changes how the board looks while you aim, which is the protected throw. Offer it only for the opponent's turn and the walk to the oche.

### 8. Opponents with personality

**What you see**
- Each level's fixed opponents have:
  - a walk-on;
  - an oche routine (the slow starer, the quick thrower, the dart twirler);
  - a celebration;
  - a reaction to your 180;
  - a crowd standing (favourite or villain).
- **One rival** follows you up two or three levels, and the booth and crowd remember your history.
- This builds on PERS23 moods and our clip library.
- The opponent's pace between darts is their AI timing, not your throw window.

**Cost**

| | |
|---|---|
| Phone | None (existing figures). |
| Download | ~0.2 MB per opponent of audio and data. |
| Size | **M** with Career's list. |
| Risk | Low. Opponents stay fixed by level. |

### 9. Scenes between matches (the road)

**What you see**
- Short in-engine scenes, 5–15 s, each one **earned and played once**:
  - the practice board at home the night before your first final;
  - the car park at the RSA;
  - a backstage corridor with the rival;
  - the interview room after a title (presenter questions in text);
  - the flight to Australia for the Trans-Tasman;
  - the dressing room with the trophy.
- Fight Night's lesson: a scene sets up the next match. "The crowd's against you tonight" means the crowd **is** against you.

**How**
- A small stage system: set (venue and props), figures with poses and moods, a camera path, captions and optional voice.
- Everything is in Vinyl style. v3 faces hold up in close-up (doc 79).

**Cost**

| | |
|---|---|
| Phone | Same as the hub. |
| Download | Props built in code; ~0.1 MB per scene of data, plus voice if used. |
| Size | **L** (system M, content L with Career and Director writing). |
| Risk | Medium. Scope creep and uncanny close-ups. Cap launch at ~8 scenes. |

## Voice options and costs

| Option | What you get | Cost | Download | Risks |
|---|---|---|---|---|
| **A. Browser speech** (today's fallback) | Robotic; differs by phone | Free | 0 | Breaks immersion. Keep as a fallback only. |
| **B. Our own recordings** (Lee, Hayden, mates) | Authentic and personal; the current caller is this | Free (time) | ~9 KB a line | Quality varies; slow to make 1,200 lines; no help with players' names |
| **C. AI voices generated once and shipped as files** (e.g. ElevenLabs) | Broadcast-quality original voices (MC, caller, two in the booth) | API $0.04–0.08 per 1,000 characters ([ElevenLabs](https://elevenlabs.io/pricing/api)). 1,500 lines × 60 characters ≈ 90k characters ≈ **$4–8**. Commercial use needs a paid plan; Starter is about **$6 a month** ([CloudZero](https://www.cloudzero.com/blog/elevenlabs-pricing/)). | ~13 MB for the booth, ~0.5 MB for MC and caller, all loaded per level | Original voices only, never a cloned real person. FC 26 already uses an AI version of a real commentator's voice, with his consent ([VGC](https://www.videogameschronicle.com/news/ea-sports-fc-commentator-lets-ea-use-an-ai-version-of-his-voice-to-record-some-lines-its-revealed)). |
| **D. Your name, generated once per player** | The MC and caller say "Hayden 'The Hammer' Kelly" | One generation per new name, a fraction of a cent, via a Supabase function that keeps the key server-side; the file is cached in storage | ~30 KB per player | Name moderation (block list); needs network the first time (the generic line plays offline); a privacy note |
| E. Live speech from an API during matches | Anything, any time | Pay per play | Streams | **No:** latency on the throw clock, cost per match, breaks offline |

**My recommendation:** C for the MC, caller and booth, plus D for your name. B stays for Lee's existing clips and fun cameos (a mate as the pub MC). Total voice spend for the season: tens of dollars.

## Phone budget for the whole package

| Budget | Target |
|---|---|
| Frame rate | 60 fps on a mid phone in a full Worlds crowd; 30 fps floor on our 4×-throttled test profile |
| Draw calls in a match | ≤ 200 (two figures ~180 + crowd 2 + venue) |
| Triangles | ≤ 450k |
| First load | Page stays ~4 MB. A new career needs **≤ 2 MB** more before the first pub match (pub crowd, MC and caller with your name, pub booth pack). |
| Whole season | ~20–25 MB more, all loaded per level as you climb |

Tests to build alongside:
- `s4-fps` (frame rate in a full Worlds crowd, throttled);
- `s4-throwguard` (no cut, replay or scene while a throw window is open);
- `s4-lines` (every fact a booth line cites is true in the save);
- a download-size check per level pack.

## Suggested order

1. **Night one:** MC with your name, caller additions, pub crowd that reacts, walk-on with the music cut, the title replay. That's the hook a returning player sees first.
2. **Climb:** the crowd ladder per level, the booth, opponent personalities and the rival.
3. **Big stage:** the Worlds fancy-dress crowd, nine-dart sequence, scenes between matches.

## Calls for the debate

1. **Voice:** C + D, or B only?
2. Generating each player's **name** server-side (D): yes or no? (moderation and privacy)
3. **Walk-on length:** 6–8 s for finals and title nights, with tap to skip?
4. **Over-the-shoulder view:** opponent turns only (my recommendation), or as an aim option (touches the protected throw)?
5. **Who writes** the booth lines and scenes? Career and Director, with Engine owning the systems.
6. **Season name:** "The Big Stage", "Walk-On" or "Under the Lights".
