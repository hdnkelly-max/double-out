# Season 4 · Director pitch: three headline concepts for an immersive career

Director (art and creative), Sun 29 Nov. For the Producer's debate round.

## The problem, in one line

Season 3 built a great ladder, and only David climbed it. Lee, Gene, Joel and Phil never started.

More ladder won't fix that. They need a reason to open the app that isn't "start again at the Pub and grind 60 matches".

So every concept below changes **what a career is about**, not just how long it is. The throw, the timing window, tier-fixed opponents and cosmetic-only money all stay exactly as they are.

## What the research says

| Game | What it does | What TOPS should take |
|---|---|---|
| **Fight Night Champion** (Champion Mode) | Opens with your boxer beaten up in a prison bathroom after a bout, then flashes back four years. About 5 hours, movie-style. Most fights carry a special condition: stay on the outside vs a body puncher, protect an injured hand | **A cold open that shows the fall before the rise.** Matches with **story objectives** instead of just "win" |
| **F1 25** (Braking Point 3) | A linear story with chapters, each race with a set objective ("recover from a collision", "get ahead of Norris within N laps"). Some events let you pick which driver to play, and that changes the ending. Finishing it unlocks a team for the main career | **Chapters with one clear objective each.** A choice that changes the ending. **Finishing the story feeds the free career** |
| **NBA 2K26** (MyCareer "Out of Bounds") | You leave a small town in Vermont. 16 "Key Games", each with its own storyline (MVP chase after your dad is hospitalised, a reporter predicting you'll choke). Your mum fights trolls. Finals wins unlock backstory cutscenes | **Small-town origin. Family and locals as a cast.** Media that predicts you'll choke. **Key matches, not every match, carry the story** |
| **MLB The Show 25** (Road to the Show) | Now starts in high school: your last school games decide whether scouts or college come calling, then the Draft | **The first matches decide your path.** Early results open different doors |
| **PGA Tour 2K25** (MyCareer) | Pros message you after events with rivalry invites. Press conferences where you stay bold, reserved or composed to grow popularity. "Dilemmas" that affect your next event. Start at Q-School, Korn Ferry or the PGA Tour | **Rivals who message you.** A media voice you choose and keep. Dilemmas between matches |
| **TopSpin 2K25** (MyCareer) | Energy drains with travel and events, injuries if you overdo it, and **you pick your own calendar** | **Your own calendar.** Travel as a cost |
| **EA FC 26** (Career) | Unexpected events (injury crisis, a club in money trouble) and personal storylines ("Homesick Player" needs action now) | **Things happen to you** between matches |
| **Football Manager 26** (match day) | Broadcast-style cameras. Highlights that show more of close games. Pre and post-match cutscenes for big occasions: "the theatre of the big occasion" | **Ceremony for the big nights.** The Palace should feel nothing like a Tuesday at the Kauri Arms |
| **Golf Story** (Switch) | A washed-up golfer comes back after 20 years to make the tour and win back his wife. RPG areas, side quests and local characters around every course. Critics loved the characters "between rounds" | **A comeback story with funny locals.** Side quests in each venue |
| **PDC World Championship Darts** (2008–Pro Tour) | Career follows the real PDC calendar in recreated venues. Reviewers: "a welcome addition, plenty of drama", but it "lacks the depth of other games' career modes" | **The darts games never went beyond the calendar.** That's the gap TOPS can own |
| **Premier League Darts, Darts Up, Top Darts** | Arcade modes, party games and tournaments vs the pros; no real career. Premier League Darts' one-button timed throw "frustrates players during long tournaments" | **A timing throw wears thin over long single-player runs.** Short, varied, story-driven matches keep it fresh. Lee's frustration is the same lesson |

**Real darts for flavour:** PDC Q-School (January, Milton Keynes and Kalkar) has nearly 900 players fighting for 29 Tour Cards over a week. That's real, brutal, perfect drama for a finale.

**The takeaway:** every darts game stops at "here is the calendar". Every career mode that people remember has **a person, a rival and a reason**.

TOPS already has the best-looking darts players on a phone. Season 4 should give them a story.

## What changes after the research (round 2)

From the Producer's research on `s4-plan` (`research-darts.md`, `research-sports.md`, `tops-state.md`).

**1. Pixel Darts (Jul 2026) already did "pub origin + rival bosses". The Comeback beats it like this:**

| Pixel Darts | The Comeback |
|---|---|
| You inherit your late dad's pub | **No inheritance.** You start at the top and fall: the Palace cold open and the bounce-out. Nobody else opens a darts game at the World final |
| The Garrison family as three boss matches | **One rival, and he's one of your mates' looks.** No family, no "boss" framing |
| Bosses are "beat this harder opponent" | **Every key match has an objective** (Fight Night), and **losses branch** instead of blocking |
| 2D pixel art | 3D Vinyl figures, your walk-on, your venue plates, on a phone |

Two things we drop to stay clear of it: a pub you own, and a family of rivals.

**2. Things the research adds**

- **Pick why you stopped.** After the cold open, choose one: the yips, an injury, or "life got in the way". It changes Chapter 1's scene and one line from the rival all season. This is EA FC's Origin Stories, and it's cheap: three panel sets.
- **Chapter 1 is the welcome-back flow** (Hearthstone's returning-player model). Shaz re-teaches the throw over three short legs, says what's new, and gives you a quick win. This is Lee's way back in.
- **The rival lives when you don't play.** A weekly "on the telly" post with his result and a sledge, so opening the app always has news (Braking Point episodes, FM press).
- **A caller who grows with you.** A casual pub chalker at the Kauri Arms, the club ref by Regionals, the full rising "one hundred and eighty" at the Palace. It's the darts research's top idea, and today S3 has one formal voice everywhere. We write our own lines, with no Sid Waddell impersonation.
- **Pressure on the big darts, without touching the throw.** Crowd hush, the heartbeat and a tighter camera on match darts in story chapters. Reviewers said darts games make doubles feel like any other dart.

**3. Things to avoid (from reviews of other games)**

- **Repeated or unskippable cutscenes** (NBA 2K18, FC, the Pro Tour MC). Panels are tap-through, skippable, and never shown twice.
- **Story that ignores your result** (the Braking Point criticism). Every post-match panel has a win and a loss version, and quotes a real stat from the match ("three 180s and still lost").
- **Too many words** (Sports Story). 3 to 6 panels per beat, and the whole story is 4 to 6 hours. Fight Night's 3 to 4 hours is the right scale.
- **Practice that buys a bigger window.** Out, under the throw rule. Scouting info is fine ("he's weak on D16").

**4. Things `tops-state.md` changes in the build**

- **The rival is new build, not reuse.** Deano and the rival code aren't in S3, so the cast system is new work. **Size goes from L to L+.**
- **Act 3 runs through Q-School, so the Tour Card level needs a real entry path** (it's unreachable today). Career's lane, and a dependency for us.
- **The story fills S3's biggest thin spot:** it ends at the Pub door, with no texts and no rival. The four faces per level become the cast.
- **The finale doubles as Champion's Year,** which is one tap today. A win leads to an epilogue chapter: defend the title vs the rival's comeback.
- **The page reloads between matches,** so story state lives in the save and the panels play after the reload, before the hub.
- **Prerequisite, not headline:** kit still adds stats against the S3 rule, so it has to come off before S4. Otherwise "losses branch, throw untouched" isn't true.
- **Folds in:**
  - the hidden S3 trophy shelf (chapter medals);
  - the prestige shop, which can't sell today: the comeback kit you buy along the way, and the walk-on production as a story unlock;
  - the pro look-alikes (16 cameos, needs `pros.json` shipped).

**Net:** The Comeback is still my pick, and the research makes it stronger. The pick-why-you-stopped choice, the welcome-back Chapter 1 and the growing caller are now part of it.

---

## Concept 1 · **THE COMEBACK** ★ my pick

> **"You blew the World final eight years ago. Now you're pulling pints at the Kauri Arms, and the bloke who beat you is on the telly."**

A **story career**: Fight Night Champion's structure in a darts world.

The cast: you, the fallen prodigy, and the rival who took your title. Around you:
- your old coach;
- Shaz the publican;
- a sharp young manager;
- a darts reporter who thinks you're finished.

About **24 chapters over 4 acts**: Pub, Regional, the Tour, the Palace. Each chapter is one key match with one objective, plus short illustrated story panels in the Vinyl style. Between chapters, the Season 3 circuit runs as normal for anyone who wants to grind.

**The first 10 minutes**

1. **Cold open, Alexandra Palace.** The World final, last leg, your walk-on, the crowd. You need 40.
   - You throw one dart at D20.
   - Wherever it lands, it **bounces out**. It's the scripted cold open, the one scene that isn't a real match, so it never counts as your throw.
   - The rival steps up and checks out. Freeze frame. Title card: *"Eight years later."*
2. **Kauri Arms, Tuesday.** You're behind the bar.
   - The creator happens here: "what does he look like now?"
   - Shaz is short a player for the pub team. "You used to be decent at this, didn't you?" (Hayden's original brief: a friend asks you to fill in.)
3. **Chapter 1, "Rusty".** A 3-leg match vs the pub's loudmouth. The objective is just to **win a leg**.
   - The caller is casual.
   - The rival is on the telly behind the bar, winning a Euro Tour event.
4. **First panel after the match.** Your old coach texts: "Saw you're throwing again. Ring me."

You've seen the Palace, the fall, the pub and your rival before the first match ends. That's the hook.

**What makes a chapter**

- **One objective**, shown on the walk-on and kept on screen:
  - win from 2–0 down;
  - check out on D16 (your old coach's double);
  - beat the heckler with the crowd against you;
  - win in under 18 darts;
  - finish on the bull, Ally Pally style.
- Objectives change **what you aim at**, never how the throw works. Opponents stay tier-fixed.
- **A loss doesn't stall the story** (Braking Point and Fight Night both let the story carry on). Key chapters branch:
  - win, and the reporter eats his words;
  - lose, and you get a "back to the grind" chapter that's just as good.
  - A few gate chapters need a win and can be replayed.
- **Two choices that matter**, both Braking Point style:
  - stay with your old coach or sign with the slick manager (it changes who's in your corner and the ending);
  - a press line: humble or cocky. The caller and rival react all season.
- **The finale:** the World final again, same rival, same 40 left. This time it's your throw.

**Why it brings back Lee, Gene, Joel and Phil**

- **No grind wall.** Chapters are 1 to 5 legs. A chapter a night is a fine pace, and the story is about 4 to 6 hours.
- **Losses keep moving.** Lee's timing frustration stops being "I'm stuck at the Pub". A bad night is just a different chapter. The throw stays as hard as it should be.
- **Something to talk about in the chat:** "did you go with the coach or the manager?", "what happened at Q-School?". That's the conversation Season 3 never got.
- **David** gets harder objectives at the top (finish on a set double, win without a 180 against a tier-4 opponent), so the 86%-win problem becomes a challenge.
- **Short, frequent milestones** suit casual players who've never touched the ladder.

**What it steals**

| From | What |
|---|---|
| Fight Night Champion | Cold open on the fall; objectives per fight |
| F1 Braking Point | Chapter objectives; a choice that changes the ending; the story unlocks something in the main career |
| NBA 2K MyCareer | Small-town origin; a reporter who predicts you'll choke |
| Golf Story | A comeback with funny locals |
| PGA 2K | The press voice you pick and keep |

**Rough size: L+** (raised in round 2: the rival is new build and the Tour Card needs an entry path).
- A chapter and objective system on top of the existing match code (objective checker, branch table, replay gate).
- A story-panel viewer.
- About 24 chapters of writing.
- Roughly **60 to 70 Vinyl story panels** from ChatGPT, plus 6 cast portraits.

Reuse:
- Season 3's venues, walk-ons, caller, messages and circuit.
- The v3 figures and the 16 pro look-alikes as the cameos.

Leftovers that fold in:
- trophies and achievements (chapter medals);
- walk-on unlocks (earned by story beats);
- venue plates;
- the prestige spends (the comeback kit you buy along the way).

**ChatGPT concept image prompt**

> Vinyl toy style 3D render (designer vinyl figure, Fall Guys–like soft rounded proportions, glossy plastic, big rounded arms, clean subtle polygon facets). Split-scene poster for a darts video game called "TOPS: The Comeback". Left half: a packed world-championship darts arena, a vinyl darts player in a black shirt frozen mid-stance, one dart bouncing off the board at double 20, crowd in silhouette, stage lights. Right half, eight years later: the same player, older and heavier, behind the bar of a cosy New Zealand pub with wood panels and a dartboard on the wall, pulling a pint, a TV on the wall showing a smug rival lifting a trophy. Warm amber pub light vs cold blue arena light, a diagonal split. Title "THE COMEBACK" in chrome lettering, small "TOPS Season 4" tag. Portrait 9:16, phone wallpaper framing, no text other than the title and tag.

---

## Concept 2 · **NEMESIS**: your mates are the cast

> **"Joel's in your career. He's sledging you at the Kauri Arms, he's turned pro, and he's already won the Grand Slam."**

**The career remembers people.** Every career gets a recurring cast of about 12 named rivals, built from the mates' own saved looks (Lee, Gene, Joel, Phil, David, Hayden) plus a few locals. They live through your whole career:
- they move up tiers with you;
- they turn up at tournaments;
- they message you after matches;
- they hold grudges.

The caller knows the history: "These two have history. Phil beat him at the Kauri Arms in week three."

**The first 10 minutes**

1. **The pub board** has a **"Regulars" wall**: six vinyl faces, and you'll recognise them all, because they're your mates' looks.
2. **First match vs "Gene"**, a cheerful sledger (personality assigned).
   - He sledges you at the oche: "Bit of a nervous wobble there?"
   - Win, and he messages you: "Rematch Friday. Bring cash."
3. **The rivalry card** opens, PGA 2K style: head-to-head, best leg vs each other and a grudge meter. One win to "settle it", three to "own him".
4. **The week board** shows who's playing where. Joel has already moved up to Regional. You want to catch him.

**Why it brings back Lee, Gene, Joel and Phil**

- **The strongest pull there is: you're in your mates' games.**
  - David's chat post: "Joel's my nemesis and I've beaten him 7 times."
  - Joel opens the app to see what his vinyl self looks like and what he's been saying.
- **A real reason to tweak your look:** it's how you'll appear in everyone else's career.
- If a mate plays, his **real best leg, average and walk-on music** show up on his character in everyone else's game ("Lee, season best 14 darts"). Their own matches give their character weight without any multiplayer.
- **Character, not difficulty:** the mates' characters play at the tier's fixed level, so no one's real skill makes anyone's career harder.

**What it steals**

| From | What |
|---|---|
| PGA 2K25 | Rivalry invites, head-to-head cards |
| NBA 2K | Rival Ruckus |
| Football Manager | Dynamics; characters with memory |
| Shadow of Mordor's Nemesis system (outside the sports list, but it's the model) | Rivals who remember you, get promoted and come back |

**Rough size: M–L.**
- A cast system: personality, memory, grudge meter and tier movement.
- About 200 sledge and message lines.
- Caller history lines.
- Rivalry cards.
- Pulling the mates' looks and season stats from Supabase.
- Art: 12 cast portraits and rivalry card frames.

Risks:
- It needs every mate to have a look on file; generate one for anyone without, so they can "claim" it.
- Some mates may not want to be the villain, so let a player opt out of being a nemesis.

**ChatGPT concept image prompt**

> Vinyl toy style 3D render (designer vinyl figures, soft rounded proportions, glossy plastic, big rounded arms). A darts "rivals wall" in a New Zealand pub: a corkboard covered in polaroid-style photos of six distinct vinyl darts players (different builds, skin tones, hair: a cheeky sledger with a cap, a tall quiet one with glasses, a big bearded showman, a young blonde woman with a high bun, a skinny lad in a bucket hat, a heavy-set bloke in a polo), red string connecting them like a detective board, handwritten notes "BEAT HIM 3-2", "OWES ME $20", "TURNED PRO??". A single dart pins the top photo. Warm pub lighting, wood panels, a dartboard out of focus behind. Title "NEMESIS" in chrome lettering, small "TOPS Season 4" tag. Portrait 9:16.

---

## Concept 3 · **ON THE ROAD**: a season in the life

> **"Buy a clapped-out van, pick your towns, and darts your way from Kaitaia to Bluff, then to Q-School."**

The career becomes **a year on the road**.
- **A map of NZ:** each town is a venue with locals, side challenges and a pub character.
- **Your own calendar:** you choose where to go next. Travel costs **energy and money**, and resting is a choice.
- **Sponsors** come through media moments.
- **The year ends at Q-School:** a 4-day, ~900-player week for a Tour Card, then the pro circuit beyond the Palace, as Hayden asked in Season 3.

**The first 10 minutes**

1. **The van:** a rusty Hiace and $300.
2. **The map:** three nearby pubs, each with a "tonight" card ("Raffle night: $50 and a meat pack", "Beat the landlord, free tab").
3. **First stop:** a side challenge first (Round the Clock for the meat pack), then the pub's real fixture.
4. **The first dilemma:** the bloke at the bar offers a sponsorship ("wear our builder's logo for a week") or a lift to a bigger town tomorrow.

**Why it brings back Lee, Gene, Joel and Phil**

- **Variety beats grind:** side challenges, travel and choices break up the 501. That helps players frustrated by timing over long runs.
- **The map as a scoreboard:** "I've done the whole North Island" in the chat. Visible progress for casual players.
- **The Q-School week** is the big story, and the pros beyond it.

**What it steals**

| From | What |
|---|---|
| TopSpin 2K25 | Calendar, energy, travel |
| PGA 2K25 | Q-School start, sponsors and media, dilemmas |
| Golf Story | Areas with locals and side quests |
| Road to the Show | Early results decide your path |
| Real PDC Q-School | The finale |

**Rough size: L–XL.**
- A map UI, travel and energy economy, side-challenge modes, about 20 town plates, sponsor and dilemma system, and Q-School and Pro Tour brackets.
- **The weakest of the three for lapsed players:** it's still "a long career", just with nicer scenery. It also overlaps Season 3's circuit.

**ChatGPT concept image prompt**

> Vinyl toy style 3D render (designer vinyl figures, soft rounded proportions, glossy plastic). A darts player leaning on a rusty white 90s Toyota Hiace van parked outside a small-town New Zealand pub at golden hour, a dartboard strapped to the van's roof rack, a hand-drawn map of New Zealand on the van's side with towns ticked off (Kaitaia, Rotorua, Palmerston North, Greymouth, Bluff), rolling green hills and a lone cabbage tree behind. Title "ON THE ROAD" in chrome lettering, small "TOPS Season 4" tag. Warm, nostalgic, cinematic. Portrait 9:16.

---

## Ranking

| Rank | Concept | Brings back the lapsed | Immersion | Size | Risk |
|---|---|---|---|---|---|
| **1** | **The Comeback** | **High:** short chapters, losses keep moving, a story to talk about | **Highest:** a person, a rival, a reason | L | Writing quality. A bad script is worse than none, so ChatGPT critiques every chapter |
| 2 | Nemesis | **Highest pull to open the app**, lower pull to keep playing | High | M–L | Mates' consent; it needs looks on file |
| 3 | On the Road | Medium | High | L–XL | Overlaps Season 3; still a long career |

## What I'd ship: **The Comeback**, with Nemesis's best idea folded in as its cast

Within the "one headline" rule, **the rival and the locals are played by the mates' looks.**
- The rival who beat you in the final is whoever's look you pick at the start, or a random mate.
- Shaz's pub team are the others.

That's not a second headline. It's casting.

It gives The Comeback Nemesis's "open the app to see yourself" pull for a fraction of the build.

**Why this over the others:**
1. **It changes what a career is about**, which is the bar the Producer's first list missed.
2. **It fixes the real retention problem without touching the throw:** losses stop being a wall, sessions are short, and each chapter is a goal.
3. **It reuses almost everything Season 3 built** (venues, walk-ons, caller, v3 figures, 16 pros, the circuit), so the new spend is story, not systems.
4. **It's a launch you can tell in one image and one line.** The bounce-out at the Palace is the poster.

**The announcement line for the TOPS chat:**

> "Season 4's out. You lost the World final eight years ago and now you're pulling pints at the Kauri Arms. Get back to the Palace. (Yes, the rival looks like one of you.)"

## Notes for the debate

- **The rules hold.**
  - Objectives only change the target. The timing window is untouched.
  - Story opponents use the tier's fixed level.
  - Money stays cosmetic.
  - The season reset holds: the story starts every player at the Pub.
- **Career's circuit stays** as the free-play spine between chapters. The story sits on top.
- **Engine needs:** an objective checker (target, darts count, comeback state), a branch table, and caller lines keyed by chapter.
- **Experience needs:** a chapter map, the panel viewer (swipe, 3 to 6 panels per beat) and the objective banner on the walk-on.

## Sources

- [Fight Night Champion, Wikipedia](https://en.wikipedia.org/wiki/Fight_Night_Champion)
- [Kotaku: the boxing game that starts in prison](https://kotaku.com/the-boxing-game-that-starts-in-prison-should-be-the-bet-5763500)
- [F1 25: Braking Point returns (GTPlanet)](https://www.gtplanet.net/f1-25-braking-point-returns-20250424/)
- [NBA 2K26 MyCareer guide (2K)](https://nba.2k.com/2k26/game-guide/game-modes/mycareer/)
- [MLB The Show 25 Road to the Show deep dive](https://theshow.com/news/deep-dive-rtts/)
- [PGA Tour 2K25 MyCareer (2K)](https://2k.com/games/pgatour-2k/pgatour-2k25/up-your-game/mycareer/)
- [TopSpin 2K25 MyCareer (2K)](https://2k.com/games/topspin-2k/topspin-2k25/features/mycareer/)
- [EA FC 26 Career](https://www.ea.com/en/games/ea-sports-fc/fc-26/features/fc-26-career-mode)
- [FM26 match day storytelling](https://www.footballmanager.com/fm26/features/where-storytelling-evolves-fm26s-match-day-experience)
- [Golf Story, Wikipedia](https://en.wikipedia.org/wiki/Golf_Story)
- [PDC World Championship Darts: Pro Tour review (Push Square)](https://www.pushsquare.com/games/ps3/pdc_world_championship_darts_pro_tour/review)
- [PDC World Championship Darts 2008 features (WorthPlaying)](https://worthplaying.com/article/2008/7/24/news/53224-pdc-world-championship-darts-2008-all-facts-features)
- [Premier League Darts review (Pocket Gamer)](https://www.pocketgamer.com/premier-league-darts/review/)
- [Darts Up review (Nintendo World Report)](https://www.nintendoworldreport.com/review/38588/darts-up-review)
- [Top Darts, Wikipedia](https://en.wikipedia.org/wiki/Top_Darts)
- [PC Gamer: sports games need more stories](https://www.pcgamer.com/au/madden-and-fifa-prove-that-sports-games-need-more-stories)
- [DartsNews: PDC Q-School explained](https://dartsnews.com/faq/explanation-pdc-q-school-2025-what-do-you-have-to-do-to-win-a-pdc-tour-card-and-what-can-you-do-with-it)
