# Your Place: the data the home screen draws
Career owns the numbers and rules (`tc/club.js`, tests `tests/s5-club.js`, pacing `node tools/clubsim.js`). Branch look-home owns the picture and the screen. Everything comes from one call. Nothing here needs a save read or write from the screen.

## Read: `TOPS_CLUB.view()`
```
{ style: 'shed' | 'lodge' | 'penthouse',        // 'shed' until the big build
  built: 11, of: 26, done: false,
  rooms: [ { id, n, job, level: 0..3, word: '' | 'Rough' | 'Proper' | 'Dream',
             now:  null | { n, see, does },     // what stands there
             next: null | { room, level, word, n, see, does, price, open: bool, gate: null | 'Play four different Opens' } } ],
  choices: [ next + { can, wise, short } ],     // 0 to 3 to outline in chalk, with the price. can = money is there; wise = and two entries left; short = dollars missing
  bigBuild: { due: bool, style, choices: [ { id, n, d } ] },
  bar: null | { level, last, total, wk },
  visitors: [ { id, name, why, room, line, mate? } ],      // 0 to 4 figures. why: mate | rival | winner | beaten | regular
  lastNight: null | { kind: 'trophybox' | 'photo' | 'coat' | 'hungover', room, fin, n, line },
  yard: null | { open, used, why, year, legs, guests: [ { kind: 'rival'|'tour'|'legend', name, n, avg, gate, win } ], last },
  posters: [ { who, won, yr, score } ],
  perks: { frames, shelf, outfits, sponsor, offers, drills, flights, walkon, walks, yard } }
```
Room ids, and the plate names to use: `oche bar cards trophy workshop stage lounge up yard`. Plate = `s4/look/home/<style>/<room>_<level>.webp`. Levels 1 and 2 can be built in the shed style before the big build; level 3 of oche, bar, cards, trophy, workshop, lounge, up and yard only exists in lodge or penthouse style. The stage's level 3 waits for the Palace. After the big build every room is drawn in the chosen style at its own level; the shed corner stays.

## Do
| Call | Returns | Then |
|---|---|---|
| `TOPS_CLUB.buy(roomId)` | `{ ok, why }` or `{ ok, room, level, n, does, cost, bank, built, of, last }` | play the lowering-in; `last` = the 26th, make it a moment |
| `TOPS_CLUB.build('lodge' \| 'penthouse')` | `{ ok, style }` | once, free, on the DPNZ Tour. It replaces the old sponsor move offer: do not open `TOPS_MOVEOFFER` |
| `TOPS_CLUB.host(kind)` | `{ ok }` and a match starts | the gate is paid when it ends |
| `TOPS_CLUB.setMates(['David', 'Lee'])` | nothing | the friends board tells it who has played lately |
Set `window.TOPS_CLUBVIEW = 1` when your screen is in; the plain list in the career book then goes away.

## Events
`tops-club` with `detail.kind`: `built` (buy result), `style`, `bar` (`{ amt, wk, total, won, line }`, once per career week played, right after the event ends: show it in the week summary, no button), `yard` (`{ amt, who, won, line }`). `S.barTake` holds the same bar figure on the result screen.

## What each room is for
| Room | 1 Rough | 2 Proper | 3 Dream |
|---|---|---|---|
| Oche | free at the start | records on the wall | every drill, a crowd |
| Bar | regulars, first takings | double takings, opponents drop in | full house |
| Cards | frame 3 | frame 8 | frame 15 |
| Trophy hall | 3 cups | 9 and a diorama table | all of them, the Worlds plinth |
| Workshop | set up your darts | opens the flight studio | every finish and foil |
| Walk-on stage | opens the walk-on studio | more entrances | the full entrance |
| Sponsor lounge | pays 15% more | 30%, one more offer | 45% |
| Upstairs | 3 outfits | 6 | all |
| Yard | host your rival | a name off the tour | a legend |

Studios ask `TOPS_SPINE.opened('walkon')` and `TOPS_SPINE.opened('flights')`. `has()` = the career has earned it; `opened()` = and the room is built. `TOPS_SPINE.roomFor('flights')` names the room to send them to.

## Prices
Set by the rung an upgrade belongs to: $30, $70, $240, $540, $1,150, $2,300, $3,600, times a room factor of .8 to 1.35. A first level is 15% less, a dream level 25% more. Money never makes a throw better.

## Pace (300 simulated careers each; median match an upgrade is bought)
| Player | First | 5th | 10th | 15th | 20th | Last (26th) | Reaches the Palace | Median gap | 90% of gaps under |
|---|---|---|---|---|---|---|---|---|---|
| Casual (50 growing to 85) | 1 | 15 | 27 | 66 | 87 | 127 | 125 | 3 | 11 |
| Average (60 growing to 95) | 1 | 12 | 21 | 43 | 58 | 82 | 74 | 2 | 8 |
| Good (70 growing to 102) | 1 | 9 | 17 | 32 | 45 | 64 | 58 | 2 | 6 |

Average player, every upgrade: 1, 2, 6, 9, 12, 14, 17, 18, 19, 21, 28, 35, 39, 40, 43, 47, 51, 54, 57, 58, 60, 63, 69, 72, 76, 82. That is one every 3.2 matches.
