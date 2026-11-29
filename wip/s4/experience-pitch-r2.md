# Season 4 · Experience pitch, round 2: YOUR CAREER, ON AIR

TOPS 5 Experience · Sun 29 Nov 2026 · for the Producer and Hayden
Lane: player-facing screens and flow. Planning only, no code.
Builds on: Engine's "The Big Stage" (every career match a broadcast), Hayden's two must-haves (finals as big moments, a focused shop), and his "no script" call. Research: `wip/s4/research-*.md`, `tops-state.md`.

## The idea in one line
**Nothing is scripted. Everything you do is covered.** You play darts your own way, and the game reacts like a TV channel and a sports page that only follow you:

- the career home reports on last night;
- whoever beats you becomes the rival;
- every match is a broadcast that gets bigger with the level;
- every final ends in a ceremony and a trophy that lands in your cabinet.

Round 1's cold open and chapters are gone. What stays from round 1 is the screens that react to you.

## 1. The career home reacts to what you did
The home is a set of tiles in the calm studio style (FM26's Portal pattern). Tonight's match is always the top tile, and Walk on is the one red button. Everything below it is written from your own save.

| Tile | What it shows | Written from |
|---|---|---|
| **Your cabinet** (front and centre, under Tonight) | A shelf of the real trophies you've won, newest lit, runner-up medals beside them. Tap a trophy: the night's card (opponent, score, your average, the winning double) | `circuit.titles`, which S3 already logs but hides behind `?s3x` |
| **The Back Page** | 3 headlines about you since you last opened it: *"Kelly's three tons not enough at the RSA"*, *"Shield goes to Henderson: Kelly wins on D8"*, *"Eight straight: is anyone stopping Kelly?"* | Your match records: result, average, 180s, checkout, streak, opponent. Template bank per level, each line quoting a real number |
| **Rival posts** | Short posts from your rival (see Big idea 1): *"Lucky on D8. See you Thursday."* | The head-to-head record, last result, next meeting |
| **Order of Merit** | Your rank, the line you're chasing, the 2 names above and below you, an arrow for this week's move | Level points (DPNZ's real table, and a simple ranking at the levels below) |
| **The Wire** | The rest of the world, a line or two: who won the event you skipped; a mate's big public moment (promotion, Worlds, nine-darter, Best Leg) | Fixed event results plus the mates' history table |

**Rules:**
- Nothing pops over Tonight. New items show as a dot on the tile.
- No story text unless you earned it. A quiet week gets a quiet page.
- Every line quotes a real stat, so it never reads as canned. Braking Point was criticised for stories that ignore your result.

## 2. The TV broadcast in matches (Experience's half of The Big Stage)
Engine owns the cameras and sound. Experience owns the graphics package, one visual identity that scales by level. **Nothing goes over the board, the aim circle or the visit score.**

| Graphic | Pub/Club | Regionals/DPNZ | Trans-Tasman/Tour/Palace |
|---|---|---|---|
| **Walk-on card**: your nickname, song, hometown, average | Chalkboard | Lower third | Full card with the stat strip |
| **Tale of the tape** before the first dart | 2 stats | 3 stats | 5 stats plus head-to-head |
| **Checkout route** when you're on a finish | No | Small strip | Broadcast strip |
| **Between legs**: averages, 180s, checkout % | Score only | Strip | Full panel |
| **"ON A NINE"** after 6 perfect darts | Yes | Yes | Yes, with the crowd building |
| **Match-dart banner** ("MATCH DART · D16") | Yes | Yes | Yes |
| **Player of the Match** card after the match | No | Yes | Yes |

## 3. Finals: from pub shield to Palace trophy lift
**The fix for Hayden's S3 final:** money and nothing else. Every final gets the same 5-beat ceremony, scaled so the Palace feels nothing like the Kauri Arms. Wins and losses both get a beat.

| Beat | What you see (about 20–40 s, tap to skip any beat) |
|---|---|
| **1. Final build-up** | A "THE FINAL" sting, the tale of the tape and the trophy shown on a plinth. The walk-on always plays for a final, whatever today's once-a-session rule says |
| **2. Match dart** | The match-dart banner, a crowd hush and the tighter camera (Engine). The throw is untouched |
| **3. The win** | Your figure's celebration (arms up), then the trophy moment for the level (table below) |
| **4. Into the cabinet** | The trophy flies to its shelf on the home screen and lights up. The night's card is written: opponent, score, average, the winning double |
| **5. The photo** | A square "champions' photo" card: your Vinyl figure with the trophy, the venue plate behind, the event name and date. **Save it or share it to the group** |

| Level | Trophy | The moment |
|---|---|---|
| Pub (Kauri Cup) | The Kauri Arms shield | The barman hands it over; your name is chalked on the board; a free pint on the bar |
| Club | RSA plaque | The club president presents it; your name goes on the honours board |
| Regional Opens | Silver cup plus a big cheque | The podium, the cheque photo |
| DPNZ Tour | Tour trophy | A podium with your Order of Merit jump shown live |
| Trans-Tasman | Trans-Tasman Cup | Two flags, the anthem sting |
| Tour Card / Q-School | The Tour Card itself | Opening the envelope: *"You're a professional darts player"* |
| The Palace | The world trophy | The full lift: ticker tape, the gold flash, the crowd chant, the winning double replayed |

- **Lose a final:** a runner-up medal, a short "so close" card, and the medal still goes in the cabinet (silver, smaller). Losing a final is still a moment.
- The cosmetic unlocks promised in S3 (confetti, pyro, music) plug into beat 3 as the player's own celebration.

## 4. The shop with a focus
**Today's problems:**
- the shop lists every dart at once;
- equipping is buried;
- you can't see what's better for you;
- "no" gives no reason (David's shafts).

**The rework:** one page called **Your Darts**, in this order:

1. **Your setup now**, big: your dart, shaft, flight and point, each with a one-line plain read.
2. **Best for you next**: one pick, with why ("You hit doubles well; this one rewards a firm, steady throw") and what it takes ("Lv 15 · $180").
3. **Compare**: tap any dart and it sits side by side with yours, in plain words, not stat bars: *"Heavier: holds its line better · Grippier: harder to release cleanly · Same price class"*. If kit still moves a stat in S4, the compare says how much, honestly (Career's call, see Risks).
4. **Browse**: barrels, shafts, flights, points as rows, each with one button.

**One-tap equip:** the row's button is **Equip** if you own it, **Buy & equip** if you can, or a reason if you can't. No second screen.

**Every "no" says why and how close you are:**
- *Unlocks at Lv 15 · you're Lv 12 · about 9 matches*
- *$40 short · one Club night win covers it*
- *Already yours · Equip*
- *Needs the Red Dragon deal · sign at Regionals*

The reason replaces the greyed-out row. That's the fix for "the shop said no", along with the actual shafts bug (Career).

**Try before you buy:** 3 darts at the practice board with it, no charge. This is the one place a "feel" test belongs.

## 5. Three big ideas only Experience would bring
### Big idea 1: The Nemesis is whoever earns it
- No scripted rival. The game watches your results and promotes a real opponent to **your Nemesis**:
  - the first one who beats you in a final;
  - or whoever beats you twice;
  - or the one you beat in a decider after a 180-for-180 fight.
- From then on:
  - **His face on the home screen.**
  - **He posts about you**, from the real head-to-head.
  - **He shows up in your draws more often**, picked from the same tier-fixed field. His average never changes to suit you.
  - **The crowd knows**, so the walk-on card says "NEMESIS".
  - **The broadcast tags every meeting:** "Head to head: 3–2 Tipene".
- Beat him in a final and he's **settled**: a "Rivalry won" card goes in the cabinet and someone new can rise.
- Every mate ends up with a different Nemesis, a story they made themselves.
- It's Shadow of Mordor's nemesis idea applied to a pub darts league. It needs no writing team, because the stats write it.

### Big idea 2: The Champions' Photo, your career in the group chat
- Beat 5 of the ceremony makes a square image every time you win (or lose) a final:
  - your figure;
  - the trophy;
  - the venue;
  - the score and the winning double;
  - a TOPS strap.
- One tap saves it or opens the phone's share sheet to the Messenger group.
- **Why it brings mates back:** Lee sees David's Palace photo in the chat, not a stat table. Hayden asked for no multiplayer focus. This is social pull with zero multiplayer: the career itself becomes the brag.
- The photos also stack into a **"Story so far" strip** under the cabinet.
- It reuses the Locker hero render and venue plates we already ship.

### Big idea 3: Your Walk-on, your brand
- Early in the career, at the first Club walk-on, you pick:
  - a **nickname** from a list or typed (*"The Henderson Hammer"*);
  - a **walk-on song** from the ones we have;
  - a **routine** (fist pump, arms up, spin, the crowd point: Hayden's S3 ask).
- That identity runs through everything:
  - the walk-on card;
  - the caller's intro from Regionals up;
  - the Back Page headlines ("The Hammer strikes again");
  - the Champions' Photo;
  - your opponents' posts.
- **Why:** real darts runs on nickname plus song plus routine. It's the cheapest way to make every player's career look and sound like their own. The research ranked it near the top.

## 6. Clickable prototype for Hayden
**One artifact, phone first.** Studio-style screens, with the full Broadcast look only on the ceremony and walk-on cards. It has 5 taps-through, and every button answers.

1. **The home after a final win, then after three losses.** A toggle flips the same save between a good and a bad week: the Back Page, the Nemesis post, the cabinet, the Order of Merit arrow. Hayden sees the world react both ways.
2. **Ceremony at the Pub vs the Palace.** Run the 5 beats for the Kauri Cup, then for the World final: shield and chalkboard vs the trophy lift. It ends on the Champions' Photo with a Share button.
3. **The shop.** Your setup, the best pick, tap a dart to compare in plain words, one-tap Equip, and 4 rows that show each "can't buy" reason. A before/after against today's Kit screen.
4. **Match broadcast overlay.** The Palace oche still with the graphics stack switched on in sequence: walk-on card, tale of the tape, checkout strip, ON A NINE, match dart, Player of the Match. A Pub version beside it.
5. **The Nemesis is born.** You lose a final to Wi Rewiri. His card turns into "NEMESIS", his first post lands, and the next draw shows him.

**Plan:**
- Built with real names and real S3 numbers.
- Art: Vinyl figures, plates and trophies (new trophy stills from Director).
- Every screen gets a ChatGPT critique, then fixes, and is checked at 390 and 360 before Hayden sees it.
- About half a day once the debate settles the scope.

## Size and owners (rough)
| Piece | Owner | Size |
|---|---|---|
| Reacting home: tiles, Back Page templates, Wire | Experience (Career supplies the event records) | M |
| Nemesis: rules and stored head-to-head | Career (rules, draw weighting) + Experience (screens) | M |
| Broadcast graphics package | Experience + Engine (cameras, sound, stings) | M–L |
| Final ceremony, 7 levels | Experience (flow) + Director (trophies, plates) + Engine (lift and arms-up animation) | L |
| Champions' Photo and share | Experience | S–M |
| Walk-on identity | Experience (screens) + Engine (routines) + caller lines (Director) | M |
| Shop rework, plus the shafts bug | Experience (screens) + Career (rules, bug) | M |

## Risks and guards
| Risk | Guard |
|---|---|
| Headlines repeat by match 40 | ~150 lines per level and never the same line twice in 20 matches; every line carries a real number |
| Ceremonies get old | Every beat skippable; the full lift only for finals, and a final is a few times per level. A setting for short ceremonies |
| Nemesis feels rigged | He's drawn more often from the fixed field; his average never moves. The card shows the real head-to-head |
| The compare must be honest | S3's rule is that money never buys accuracy, but kit still adds stat points today (`kitPts`). Career decides before S4: if kit gives nothing, the compare says "feel only"; if it gives something, the compare shows exactly how much |
| Sharing on iPhone home-screen app | Web Share with a saved image as fallback; tested on Hayden's phone and David's Android |
| More screens means more load | Tiles and ceremony cards are DOM and images, not 3D. The trophy lift reuses the walk-on scene. Perf gate on Hayden's phone, as in S3 |

## Sources (new for round 2)
- Team research on `s4-plan`: `wip/s4/research-darts.md` (walk-ons, nicknames, caller, Order of Merit, reviewer complaints), `research-sports.md`, `tops-state.md` (trophies hidden behind `?s3x`, kit stats, shop and shafts bug, page reload between matches).
- Round 1 pitch: `exp-review-0722` → `wip/s4/experience-pitch.md` (FM26 Portal, EA FC events, Braking Point interviews, Retro Bowl trade-offs, Sky's spotter).
