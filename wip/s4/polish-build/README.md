# Experience builds: exp-s4-polish (behind ?s4=1)

Branch `exp-s4-polish` = `eng-s4-screens` (6847b7c) + merges of `eng-s4-match` (score bug) and `eng-s4-walksong` (walk-ons).

| Piece | ChatGPT | Old v new | Q&D test |
|---|---|---|---|
| A · design-QA punch list (16 items + Best leg offline) | 9.1, ship | `sheet_polish.jpg` | `tests/s4-polish.js` |
| B · TV-bug walk-on (`tc/walkon.js`) | 9.2, ship | `sheet_walkon_built.jpg` | `tests/s4-walkon.js` (updated) |

**Where the code is:**
- `tc/s4polish.js` and `tc/s4polish.css`: all the punch-list fixes that sit on Engine's screens. The town door cards are styled inside `#s4Town`'s shadow root.
- `tc/polish/v_dairy.jpg`: the dairy header, inlined by `build.js`.
- Small edits to Engine's files:
  - `tc/s4bug.js`: `short()` and the Tūī Downs RSA name in the strip.
  - `tc/s4set1.js`: Season 4 footer, tile catch, testers fold.
  - `rb/s4hub.js`: empty ring.
  - `tc/walkon.js`: the TV-bug entrance.

**Release gates still open (ChatGPT, Q&D):**
- Real-device YouTube playback at 360.
- Skip input safety: a skip tap never starts a throw.
- Throw frame time with the walk-on up.
