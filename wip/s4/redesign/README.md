# Older-screen redesign (S4 item 8): Engine build order

All five sets passed ChatGPT at 9.2 or higher. Each folder has a `HANDOFF.md` (with its own build order), a `sheet_setN.jpg` (live on top, S4 below) and `screens/` (before plus after at 390 and 360). Everything sits behind `?s4=1` and uses the hub frame and tokens from `wip/s4/hub`.

## Build across sets in this order
| # | Screen | Set | Why |
|---|---|---|---|
| 1 | Creator (preview crop fix) | 2 | Item 1 hotfix bug lives here |
| 2 | Setup & gear + parts lists | 4 | Item 9: kit looks only. Ships with Career's change |
| 3 | Match result | 2 | After every match |
| 4 | Match loading | 4 | Before every match |
| 5 | Menu sheet | 1 | Every session |
| 6 | Title | 1 | First screen |
| 7 | Level-up reward | 2 | Every level-up |
| 8 | Locker Cards + Binder | 3 | Item 9 copy on loadout |
| 9 | Locker Trophies + Cabinet | 3 | |
| 10 | Play online | 1 | |
| 11 | Achievement tiers | 2 | |
| 12 | Season 4 welcome + New look card | 4 | Launch only (item 15) |
| 13 | Login | 1 | Once per device |
| 14 | Money match offer + bug | 5 | Today nothing says cash is on the line |
| 15 | Dart compare (buy + locked) | 5 | Item 9 looks only |
| 16 | Promotion card | 5 | Every level-up |
| 17 | Trans-Tasman + Q-School posters | 5 | Once-a-year decisions |
| 18 | Exhibition invite | 5 | |

| Set | Screens | ChatGPT |
|---|---|---|
| 1 | Title, Login, Play online, Menu | 5.9 → 9.3 |
| 2 | Creator, Level-up reward, Match result, Achievement tiers | 6.1 → 9.2 |
| 3 | Binder, Locker Cards, Cabinet, Locker Trophies | 6.5 → 9.2 |
| 4 | Setup & gear, Shafts, New look, Season 4 welcome, Match loading | 6.2 → 9.3 |
| 5 | Promotion card, Money match (offer + bug), Trans-Tasman + Q-School posters, Exhibition invite, Dart compare (buy + locked) | 6.1 → 9.0 |

Related handoffs: `wip/s4/hub` (item 5 hub), `wip/s4/match-screen` (item 5 TV bug), `wip/s4/big-stage` (item 10), `wip/s4/living-circuit` (item 13).
