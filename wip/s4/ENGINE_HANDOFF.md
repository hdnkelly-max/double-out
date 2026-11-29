# Season 4 · Experience → Engine: everything to build, in priority order

This is a single list of every Experience handoff. Each line points to the folder whose `HANDOFF.md` has the spec, the sheet and the screens. Everything ships behind `?s4=1`. Every piece passed ChatGPT at 9.0 or higher.

**How the order was set**
- Hayden's S4 list says item 8 (older screens), then 10 (Big Stage), then 13 (living circuit).
- Inside that, two things come first:
  - screens that must match a rule that's **already live** (item 9, kit is looks only, shipped in v4.44);
  - screens players see **every match or every session**.
- Launch-only screens are marked as needed before item 15.

Already shipped by Engine and not repeated here: the hub pieces 1–3 and the town, both in v4.45 (from `wip/s4/hub` and `wip/s4/town-experience`). The match screen TV bug (`wip/s4/match-screen`) is item 7's wiring.

## Tier 0: the first run (Q&D's first-time-player test on 4.46)
| # | Build | Folder | ChatGPT |
|---|---|---|---|
| 0a | First run: welcome → creator (That's me pinned) → town (Jonno toast, Kauri Arms) → league night card → 2 pane-only throw prompts. 4 taps, under 30 s | `first-run` | 9.3 |
| 0b | One reward screen after a result (win + loss), replacing the forced level-up picks and the card queue. Card intro after 3 matches. **Needs Career's 3 rules** | `first-run` | 9.5 / 9.3 |

## Tier 1: kit is looks only (rule live in v4.44, the screens must say so)
| # | Build | Folder | ChatGPT |
|---|---|---|---|
| 1 | Shop · Setup & gear: no stat bars, LOOKS ONLY note, part tiles | `redesign/set4` | 9.3 |
| 2 | Shop · parts list (shafts and the rest): assembled-dart preview, one Buy & equip, no sway claims | `redesign/set4` | 9.3 |
| 3 | Shop · dart compare, yours v this, looks only (buy, locked, can't afford, owned) | `redesign/set5` | 9.1 / 9.0 |
| 4 | Locker · Cards: loadout shown as cosmetic unlocks | `redesign/set3` | 9.2 |

## Tier 2: every match
| # | Build | Folder | ChatGPT |
|---|---|---|---|
| 5 | Match loading: venue art, you v them, Prize / Points / Entry cells | `redesign/set4` | 9.5 |
| 6 | Match result | `redesign/set2` | 9.2 |
| 7 | Money match: offer screen before `moneyMatch()` + money identity on the TV bug | `redesign/set5` | 9.2 / 9.0 |

## Tier 3: every session or every level-up
| # | Build | Folder | ChatGPT |
|---|---|---|---|
| 8 | Menu sheet | `redesign/set1` | 9.3 |
| 9 | Title | `redesign/set1` | 9.4 |
| 10 | Level-up reward | `redesign/set2` | 9.2 |
| 11 | Promotion card | `redesign/set5` | 9.1 |

## Tier 4: the Big Stage (item 10)
| # | Build | Folder | ChatGPT |
|---|---|---|---|
| 12 | Its own order: caller ladder + voice line → cut system → crowd shots (`crowd.js`) → MC → replay of the stored dart | `big-stage` (v2 handoff) | 9.2 |

Release gate: throw frame time on a real iPhone, with this on vs off.

## Tier 5: the living circuit (item 13). Data is live in v4.44, with no UI yet
| # | Build | Folder | ChatGPT |
|---|---|---|---|
| 13 | First night back → Back Page → story → Rivals + profile → walk-on v a rival → Hall of Fame (All + **Season 3** filter, standings, plaques) | `living-circuit` (v2 handoff) | 9.2, S3 additions 9.3 |

**Waits on Career P1s** (listed in that handoff): the readable `tops_history_s3` view, gold for a world champion, rivals that can actually form, and dedupe of the Back Page stories.

## Tier 6: the rest of item 8
| # | Build | Folder | ChatGPT |
|---|---|---|---|
| 14 | Locker · Trophies + Trophy cabinet | `redesign/set3` | 9.2 |
| 15 | Card binder | `redesign/set3` | 9.2 |
| 16 | Character creator (Look + Game). The crop bug was fixed in v4.39; this is the redesign | `redesign/set2` | 9.2 |
| 17 | Trans-Tasman + Q-School posters | `redesign/set5` | 9.1 |
| 18 | Play online | `redesign/set1` | 9.3 |
| 19 | Achievement tiers | `redesign/set2` | 9.2 |
| 20 | Exhibition invite | `redesign/set5` | 8.5 + polish |
| 21 | Login | `redesign/set1` | 9.2 |
| 22 | **Before launch (item 15):** Season 4 welcome + New look card | `redesign/set4` | 9.2 / 9.3 |

`redesign/README.md` has the per-set index.

## Place names (Producer, 30 Nov)
**Tūī Downs is fictional, so local places are always Tūī Downs.** Real places appear only on the wider circuit: Opens and DPNZ cities, Auckland v Sydney, Brisbane, the UK and Europe stops, the Palace in London. Never Hayden's real suburb or nearby real suburbs.

**My screens:** fixed and re-rendered.
- The Big Stage club strip now reads **TŪĪ DOWNS RSA · Club night**.
- The Big Stage v1 MC line, the living-circuit v1 copy, the legends prototype and the menus prototype data all now say Tūī Downs.
- Set 5's promotion card uses the clean club art.

**Still in main, outside my lane:**
| Where | What | Owner |
|---|---|---|
| Career event data | `club_night` and the local open both have `where: 'Henderson RSA'`. The local open is also named "Waitākere Open". Suggested: `Tūī Downs RSA` and `Tūī Downs Open` (the town already uses "Tūī Downs RSA") | Career |
| `assets/rb/venue_t1.jpg` (shown by `lvArt(1)` on promotion sheets and posters) | Banner reads "WAITAKERE CLUB CHAMPIONSHIP" | Director (repaint), Engine (use the clean `v1` club art meanwhile) |
| `assets/rb/venue_t3.jpg` + card `papakura` ("Papakura Hall", venues) | A DPNZ stop named after a south Auckland suburb. It's on the wider circuit, so it may stand, but it isn't a city like the other stops. Producer to rule | Producer → Director |
| `wip/s4/menus/n_*.png` (old captures, superseded by the hub) | Show the live data above | No action. Fixed at the source |
