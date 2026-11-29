# The Big Stage: Engine handoff (Experience, S4, behind ?s4=1)

This covers how a match looks and sounds as you climb, from the Pub to Club, Opens, DPNZ, Trans-Tasman and the Palace.

- Storyboard: https://claude.ai/artifact/WqT9wkLvsEAns3Vtd4vK34
- Board: https://claude.ai/artifact/B5shsWJcgkKpmWxi1tyV5w
- Shots: `screens/*.jpg`
- ChatGPT scored round 1 **8.7** and round 2 **9.2 (APPROVE)**: progression 9.6, visual-first 9.3, respects the throw 9.7, buildable 8.3.
- The only open P1 is proof: Engine must show input isolation and no frame cost on a real iPhone before release.

## The rule above all
**Nothing new on or near the board while anyone aims.** That means no change to aim, sway or timing, and no new frame cost on a throw.
- New things appear only in the **camera pane** (where "Big Mal throwing" sits today), **between visits** or **on the other player's throw**, or as **sound**.
- The **walk-on screen** (eng-s4-walksong) is the one existing exception, and it already ends at your first dart.
- **P1 build rules:**
  - Every presentation overlay is cancelled before player control returns.
  - A tap that dismisses a replay or crowd shot must never start a throw. Swallow that pointer event, and arm the throw only on a fresh touch.
  - Preload the crowd art and audio per venue. Add no render pass during a throw.
  - Benchmark with this on and off on a real iPhone across back-to-back matches. The frame time on the throw must not move.
  - No pyro, flashes or shaking while anyone's throw is live.

## Per level (hooks that exist today: `S.tier.crowd`, `S.tier.caller`, `sfxCheer`/`sfxGroan`/`sfxClap`, `say()`, `callVisit()`, `cheer()`, crowd sprite atlas)
| Level | Crowd (size · behaviour) | MC / intro | Walk-on | Caller | TV |
|---|---|---|---|---|---|
| Pub | 8 regulars · banter, takes sides (your mates v Deano's), "ohh" on a miss | Barman rings the bell: "You're up, {name}!" | None, the jukebox plays the venue track | A mate on the chalk ("ton forty, get in") | None |
| Club | 40 members · seated, claps a ton, polite hush on doubles | Club secretary, one mic, reads the sheet | First walk-on, small screen | Club referee, plain | None |
| Opens | 150 · groans on missed doubles, home-town cheers | Compere, handheld | Walk-on + a spotlight | Club referee | A "Streamed" badge after a win |
| DPNZ | 400 · flags, sings your name, stands for big finishes | Tour MC ("Number three in New Zealand…") | Walk-on + lights | Pro caller | Score bug on **their** throw only, LIVE |
| Trans-Tasman | 1,200 split · takes sides, "Kiwi, Kiwi" v "Aussie Aussie" | MC works both ends | Walk-on + pyro (before the first dart only) | Pro caller | Bug, camera cuts, sides meter. No replays |
| Palace | 3,000 in fancy dress · chants, hush on the throw, stands for match darts | Full "Ladies and gentlemen…" | Full walk-on, the tunnel | Formal referee ("Game shot, and the match") | Bug, cuts, slow-mo replay, nine-darter sequence |
| (Pro Tour floor, Wigan) | No crowd (crowd .08 today) · board noise only | None | None | Pro caller | None (the quiet contrast) |

## Events → reactions (from authoritative match events, never from art)
- **Score bug, caller, crowd and nine-darter** all read the match state. The bug always matches the scoreboard under it.
- **Importance tiers, with cooldowns and variation:**
  - **Routine:** ton, 100+ visit (a light clap, cooldown 2 visits).
  - **Big:** 180, ton-plus checkout, a missed double at match dart (groan).
  - **Decisive:** leg/set/match dart (hush → roar).
  - **Historic:** nine-darter.
  - A routine ton never fires the same response as a deciding checkout.
- **Lengths:** reactions run 1–2 s, a replay 3 s at ×0.25. **Replays are only for set/match finishes and historic moments (a nine-darter, a 170 out), not every leg.**
- **The sides meter** is information only. It never touches performance.
- **Nine-darter celebration:** the player and the crowd erupt. Trophy lifts are kept for titles. All are skippable with a tap, following the swallow rule above.
- **Nine-darter:** show "Nine-darter on" in the camera pane only while a legal 9-dart finish is still possible. That's 501 after 6 darts at 141 or less, through 180+180 or any combination that still allows it; take the check from the checkout table, not hard-coded 180s. Don't announce it before dart 4.

## Build order (ChatGPT's, agreed)
| Phase | Scope | Risk |
|---|---|---|
| 1 | Crowd audio per level, the caller ladder, MC lines, reactions with importance + cooldowns | Low–medium |
| 2 | Crowd art, camera-pane cuts, walk-on spotlight/lights (reusing the walk-on screen) | Medium |
| 3 | Score bug, sides meter, nine-darter detection | Medium |
| 4 | Slow-mo replay of the real recorded winning dart (replay the stored trajectory, never re-simulate), plus Palace celebration effects | High: ship without it if needed |

## Audio
- Separate volume sliders for crowd, caller and music.
- Crowd beds per level (murmur / clap / groan / roar / chant).
- The mate, club ref, pro and formal caller voices map to `S.tier.caller` (pub/club/pro), plus a new `formal` for the Palace.
