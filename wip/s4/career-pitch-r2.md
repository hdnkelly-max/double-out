# Season 4 · Career systems pitch, round 2: a player-driven career

Career, Sun 29 Nov 2026. Replaces round 1 ("The Rivalry"). Planning only, no code.

**What changed since round 1:**
- Hayden rejected scripted story ("everyone wants to play darts their own way"), so round 1's fixed rival who stays one step ahead is gone.
- His two must-haves are in: finals as big moments, and a shop with a focus.
- This round slots under Engine's "The Big Stage" (every career match a broadcast). These are the systems that decide what the broadcast is about.

## The idea in one line

**You run your own career.** You pick your calendar and your path. Rivals come from your own results. A named circuit lives around you and reports on you every week. Finals are the peaks, with a trophy for every event. Winning the Worlds opens a real pro year.

Nothing is scripted. Every story comes from a match you played.

---

## 1. Your calendar, your path

Today: one week, one event, pick a poster. Season 4 adds a season calendar you plan.

- **A 52-week season view.** Every event at your level and the next one up, with entry, travel, prize, points and "who's in it" (section 3). You plan weeks ahead, e.g. "Waikato Open in 3 weeks, Kauri Cup in 5".
- **Routes, not one ladder.** Each level has two or three ways out, and you choose. Most already exist in tc/circuit.js:
  - **Pub:** the points route (league nights), or win the Kauri Cup.
  - **Club → Opens:** the association points route, or the Waitākere Open win.
  - **DPNZ:** the Order of Merit route, the 400-point route, or the Trans-Tasman.
  - **New, the Tour Card route:** from the DPNZ you can take Q-School in January (today it's unreachable). Win a card and you play the Pro Tour from a UK base, a different life with different money and events. Miss and you're back home with your DPNZ points. David-type players can take the hard road early.
- **Play up.** Any event one level above yours is open to you, marked clearly as tougher and paying more. That's a choice of opponent, which the rules allow. Strong and returning players skip the grind if they're good enough.
- **Off weeks are real.** A week with nothing on gives a money match, an exhibition (if your fame is high enough), or practice for XP. You can also skip it; it's never a dead tap.
- **Your season ends with a review:** results, money, best leg, ranking movement, and what you've qualified for next season.

## 2. Rivals that emerge (no script)

The game watches your results and promotes people into your story. Every rival is someone you actually played.

| Rival | How they become one | What they look like in the game |
|---|---|---|
| **Your nemesis** | Beat you twice, or beat you in a final | Tagged on their profile with the head-to-head. Their name in the draw gets a banner ("he's knocked you out twice"). Their banter line pack turns personal. |
| **Your victim** | You beat them in a final, or 3+ times | They want revenge. They call you out in the news, and the next meeting gets a rematch banner. |
| **Your shadow** | Within 2 places of you on the Order of Merit or points table for 3+ weeks | The week view shows the gap ("Kayden Milne 12 points behind"). When their results land, the news names the race. |
| **The mate** | One of your real mates is at your level (cloud, read-only) | Their real result is in your news and on your tables. No match against them, just the pressure of seeing it. |

- **It holds at most three rivals at a time.** Old ones fade if you stop meeting them, or get promoted past. A rival can follow you up a level if the field moves them up too (section 3).
- **Rival memory:** head-to-head, best and worst result against them, and one "moment" each way (a 170 out, a whitewash, a missed match dart). The banner, news and banter quote those, so a line never contradicts what happened.
- **Rules held.** A rival plays at the same static average as anyone at that round of that level. Rivals change the meaning of a match, never its difficulty.
- **Deano comes back** as the first Pub regular, not a scripted boss. If he beats you, he's your first nemesis. If you thrash him, he's your first victim. Same for Big Mal, Shazza and the rest.

## 3. A living circuit

Today there are 4 names per level, forever. The DPNZ table has 12 names you never play. The Worlds draws Littler from 4 pros.

### 3.1 The field

Every level gets a named field of real people (Season 3 thin spot 2):

| Level | Field |
|---|---|
| Pub | 10 |
| Club | 20 |
| Opens | 40 |
| DPNZ | 24 (replaces DPNZ_RIVALS) |
| Trans-Tasman | 16 Aussies |
| Pro | the real top 64, by name, nickname and walk-on song |

Each player has:
- a hometown;
- a rating (their level's centre ± a fixed spread);
- form: a seeded weekly walk;
- a small trait (fast thrower, slow, 180 machine, checkout king). The trait picks their banter and the news angle.

### 3.2 It moves without you

- Every week the game simulates the events you didn't enter. The whole field plays draws against each other, with seeded results, the same method as today's `rivalFinish`.
- People win events, climb tables and move up and down a level at the season's end.
- The Club player who beat you in March might be on the DPNZ Tour by spring. Your nemesis can rise with you or fall away.

### 3.3 Who you face

- The draw is real: you see your path through the bracket before you start (who you'd meet in the quarter, the semi and the final).
- The opponent's strength is still the static round average (rule held). The field decides *who* reaches the final, not how hard the final is.

### 3.4 The tables are real

- Kauri ladder, association points, NZ Opens ranking, DPNZ Order of Merit, Pro Order of Merit (two-year rolling prize money, like the real one).
- Each table shows the whole field with weekly movement arrows. Your mates sit on the same tables, from their real careers.

### 3.5 News about your matches

The **Oche Report** comes out weekly, 4-6 items, all generated from results:
- your event (lead item, with your average and big moments);
- your rivals' weeks;
- an upset in the field;
- your mates' real results;
- what's coming up.

Templates plus a no-repeat rule, written in the group's Kiwi voice and reviewed by ChatGPT. Engine's broadcast can read the same facts for its studio and caller lines.

## 4. Finals and trophies: the peaks

Hayden won a final in Season 3 and got money and nothing else. Season 4 makes the final the best moment of every event.

### 4.1 Before the final

- **A VS card** with both players, their path to the final, the head-to-head and the stakes ("win: Kauri Cup + promotion").
- A walk-on at every level from the Club up, and at the Pub for finals only (Engine's broadcast staging).

### 4.2 The match

- Finals are longer: two legs more than the event's rounds (Pub rounds Bo3, final Bo5). The Worlds final is already the longest match (Bo9).
- Pressure is staged, not added: crowd hush on match darts, the caller's "game shot and the match" call. The throw is unchanged.

### 4.3 Winning it

- A trophy lift scene: confetti or pyro at the level's scale, the trophy shown on a turntable.
- Then the result sheet with **the trophy you just won**, the prize and the points.

### 4.4 A trophy for every event

- Each event has its own trophy design, about 30 across the career:
  - Kauri Arms league night shield and the Kauri Cup jug;
  - Waitākere Open plate;
  - six Opens cups;
  - DPNZ city trophies;
  - the Trans-Tasman shield;
  - the Pro majors (Masters, Matchplay's Phil Taylor Trophy, the Grand Slam's Eric Bristow Trophy, the Premier League trophy);
  - the Sid Waddell Trophy at the Worlds.
- Art comes from ChatGPT in the Vinyl style (Director); the 3D cabinet is tc/cab3d.js.
- Runner-up medals and semi-final plaques are kept too, smaller.

### 4.5 The cabinet

- Front and centre on the career page (Hayden asked in Season 3; it's built behind `?s3x=1` and needs Season 4 titles).
- Every trophy has its date, the final's score, your average and the opponent's name.
- Repeat wins stack ("Kauri Cup ×3").
- Tap a trophy to see the final's stats.
- Your mates can view your cabinet read-only from the players list.

### 4.6 It feeds everything

The final writes the news lead, can create a rival (2.), raises fame, and unlocks that event's cosmetic (a flight in the trophy's colours, a walk-on extra). Losing a final earns a runner-up medal and probably a nemesis.

## 5. Life after the Worlds (for players like David)

A new level after the Palace: **the Pro Year**. It's open to the Worlds champion, the Pro Tour top 32, and anyone who wins a Tour Card through Q-School.

It's one compressed PDC year, picked by you from the calendar:

| Event | TOPS format | How you get in |
|---|---|---|
| Players Championships | Weekly 64-player knockout, Bo11 | Tour Card |
| European Tour | 48 players, 2-3 a season | Top 16 seeded, others via qualifiers |
| Masters | 24-32 player knockout | Top 24 Pro Order of Merit |
| UK Open | 64 open draw | Tour Card |
| **Premier League** | 8 players, 8 nights (pace), each night a quarter-final knockout, 5/3/2 points, Finals Night at the O2 | Worlds champion, the OoM top 4, wild cards |
| **World Matchplay** | 32-player knockout, long legs, Blackpool | Top 16 OoM + 16 from the Pro Tour |
| World Grand Prix | 32 players, double-in | Top 32 (needs Engine to support double-in) |
| **Grand Slam** | 16 groups of 3, then a knockout | Major finalists + qualifiers |
| Players Championship Finals | 64-player knockout | Pro Tour top 64 |
| Worlds defence | Champion's Year (exists) | Champion |

- The Pro OoM drives the seedings and entries. The real top 64 play every event in the simulation, so the table moves around you weekly.
- **The field strength is the real pros', about 97-101**, fixed by event and round. The window target there is ~45-50%: the top is meant to be the top.
- Lose the Worlds and you keep your Tour Card for the year. The way back runs through the Pro Tour, not the DPNZ. Today's drop to DPNZ is right for players without a card.

## 6. A shop that's clear and honest

Season 3 problems:
- you can't see what's good;
- changing darts is hard;
- David's "the shop said no" with no reason;
- kit still adds stats (v09.js `kitPts`), against the "money buys prestige, never stats" rule.

### 6.1 Resolving kit stats against the money rule

**Proposal: the stat comes from your level, the money buys the dart.**
- Kit stats stay, because they're part of the in-level growth (section 7), but they're tied to **kit tiers that unlock at player levels** (the level ladder Hayden approved: Lv1, 8, 15, 25, 40).
- Every barrel in a tier gives exactly the same stats. A Harrows and a Red Dragon at Tier 3 are equal; you pay for the brand, weight, colour and look.
- Reaching Lv15 lifts everyone to Tier 3 stats **for free, on whatever dart you own**. Buying a Tier 3 dart is optional and cosmetic.
- So money never buys a stat. Levels do, as progression already does. The shop says it plainly on every item: "Tier 3 · same stats as every Tier 3 dart".
- Shafts, flights and points stop carrying stats. They become pure looks, so they can't fail the money rule either.

**Rejected alternatives:**

| Option | Why not |
|---|---|
| Remove kit stats entirely | It also removes the "gear" half of the 50 → 65-70% climb inside a level. That's a big retune. |
| Keep stats on purchases | Breaks the rule David is the proof of: buying the best darts early made the top too easy. |

### 6.2 The honest shop screen

- **"Your kit" at the top:** what you throw now, its tier, and one tap to change it (owned items first).
- **"Next upgrade":** when your next tier unlocks ("Lv15 · 3 levels away") and what it changes, in plain numbers ("perfect window +6%").
- **Every item says why if you can't buy it:** "needs Lv25", "you need $120 more", "you own it", "not in stock at this level". No silent "no". This fixes David's bug class at the source: every buy path returns a reason the screen shows.
- **The prestige shop goes live** (`LUX`, all "soon" today): walk-on production, trophy cabinet upgrades, kit editions, a personal walk-on song, a pub sponsor banner. These are things money can buy once prize money swamps costs.
- **Sponsors** (S2 code, dormant in S3) come back as an earned shop. Sign with Target at the Opens and their exclusive darts show in their colours, with the same tier stats.

## 7. Difficulty: ~50% entering a level, 65-70% leaving it

### 7.1 Why Season 3 missed

The perfect window grows with stats and kit with no limit inside a level. David kept earning both at each level, so by the Worlds he was at 86% instead of ~50%. At the other end, the Pub was fitted to the weak profile at ~25-30% entering, and most of the group stopped there.

### 7.2 The fix: level-relative growth

The rules hold: the same table for everyone at a level, nothing reacts to live throwing, opponents stay fixed by tier.

- **Window = level base × (1 + in-level growth).** Growth is what you've earned **since entering this level**: XP stat points, plus the kit tier you hold above the tier you entered on. It's capped at a per-level ceiling.
- **Promotion** sets the base to the new level's (narrower) window and growth back to 0. You're the newcomer again.
- **The bases and ceilings live in `tops_tune`** (per level, Overseer-only write, already approved). They're fitted with `tests/pace-lever-sim.js` to Season 3's real timing profiles: weak (Hayden, Lee), mid, strong (David).

| Point | Mid profile | Strong | Weak |
|---|---|---|---|
| Pub, night one | ~60% (Hayden's hook) | ~75% | ~50% |
| Entering Club through the Palace | ~50% | ≤ 65% | ≥ 40% |
| Leaving a level | 65-70% | ≤ 80% | ~60% |
| Worlds late rounds | ~50% at ~100 average | | |
| Pro Year majors | ~45-50% | | |

- **Strong players still win more.** They're never capped. They promote faster, so they spend less time over-geared, and "play up" (1.) lets them leave early.
- **Night one is designed around the draw, not a script.** The first Pub night puts the weaker regulars in your half, the Pub's field stays at its static average, and the night's final is your first trophy shot. Every player leaves with a trophy or a nemesis.
- **Telemetry:** win% at level entry and exit per player on the Producer's dashboard, so the table is checked against real play in week one.

## 8. What changes in the code, and the size

| File | Change | Size |
|---|---|---|
| `tc/circuit.js` (283 lines) | Season calendar view. Routes, including the Tour Card entry (today unreachable). Play-up entries. Pro Year level and events (league kind for Premier League nights; groupko for the Grand Slam, both exist). Pro OoM. Longer finals. `levelProgress()` for the window. | +300 · M |
| **new `tc/field.js`** | Named field per level, ratings, form, weekly simulation of every event (generalises `rivalFinish`/`dpnzTable`), season-end movement, tables, real draws with your path. Deterministic per career seed. | ~400 · L |
| **new `tc/rivals.js`** | The emergence rules (nemesis, victim, shadow, mate), rival memory, at most 3 at a time, fade-out, the facts the banners, news and banter read. | ~200 · M |
| **new `tc/news.js`** | The Oche Report: templates, no-repeat, facts from the field, your matches, rivals and mates. Shared facts API for Engine's broadcast lines. | ~250 + ~300 text · M |
| `tc/data.js` + v041.js line packs | About 110 field players (name, nickname, hometown, trait). The pro top 64 with walk-on songs. About 30 trophies. Rival-aware banter (nemesis/victim lines per opponent pack). | +300 · M |
| `tc/s3.js` → `tc/s4.js` | Season 4 save key (`doubleout_s4`, full reset, two-tab guard kept). After-match wiring: field week, rivals, news, the trophy record. Season review. | +150 · M |
| `career3.js` (protected) | The shop rules: tier stats by level, a reason string on every buy path. `LUX` providers live. Sponsors as the earned shop. The dormant S2 revenge/contracts path removed. | +150 / −120 · M |
| `v09.js` `kitPts` | Read the tier you've unlocked by level, not the item you bought. Shafts, flights and points go to 0. | ~20 · S, but every tuning test re-runs |
| `tc/cab3d.js` | Season 4 titles, stacks, tap for the final's stats, read-only view of mates. | +120 · M |
| Supabase | `tops_players_s4` summary (level, rank, last result, titles) plus a read view for the mates' news and cabinets (RLS: read summaries, write your own). | S |
| Tests | `s4-field` (determinism; the opponent's average still static by round; the field moves). `s4-rivals` (emergence from results only). `s4-shop` (every blocked buy has a reason; same-tier stats are equal; money can't raise a stat). Refit `pace-lever-sim` to the section 7 table. | M |
| Screens (Experience) and art (Director) | Calendar, bracket path, rival banners, news, VS card, trophy lift, cabinet, honest shop, Pro Year calendar, Premier League table. Trophy art, field looks, pro looks. | their lanes |

**Career lane total: about 2,200 lines, 4 working days at Season 3's pace.** Order:
1. Difficulty and shop first (day 1). They fix what lost the group in Season 3.
2. Field, rivals and news (days 2-3).
3. Finals, trophies and the Pro Year (days 3-4).
4. The voice pass and ChatGPT review (day 4).

## 9. Questions for the debate

1. **Kit (6.1):** tier stats by level is my pick. Does Hayden accept "your Lv15 dart is as good as anyone's Lv15 dart"?
2. **Premier League:** 8 nights or the real 16?
3. **Mates on tables and in the news:** opt-out for anyone who'd rather not appear?
4. **Night one:** does a seeded draw (weaker regulars in your half) sit right with "opponents fixed by tier"? It changes who, never how strong.
5. **Q-School from the DPNZ:** open to everyone at the DPNZ, or only the OoM top 16?

Sources: research on s4-plan, `wip/s4/research-sports.md`, `research-darts.md` and `tops-state.md`, plus round 1's links:
- [NBA 2K26 MyCareer](https://nba.2k.com/2k26/game-guide/game-modes/mycareer/)
- [EA FC 26 Career](https://www.ea.com/en/games/ea-sports-fc/fc-26/news/pitch-notes-fc26-career-mode-deep-dive)
- [TopSpin 2K25](https://2k.com/games/topspin-2k/topspin-2k25/features/mycareer/)
- [PDC 2026 calendar](https://dartsnews.com/pdc/pdc-darts-calendar-2026-135-days-of-pdc-ranked-action-with-main-expansion-confirmed-on-two-fronts)
- [Premier League 2026 format](https://www.skysports.com/darts/news/12040/13490693/premier-league-darts-2026-schedule-venues-players-format-prize-money-as-luke-humphries-defends-title-against-luke-littler-and-other-rivals)
- [arXiv DDA review](https://arxiv.org/pdf/2007.07220)
