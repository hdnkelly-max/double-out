# Scoreboards wired to Career's formats (Experience, S4, behind ?s4=1)

`boards.js` (`window.TOPS_BOARDS`) draws every format board from **Career's view objects**. It has no rules and no numbers of its own.

ChatGPT scored the engine-driven boards **9.2 in round 1 (APPROVE) and 9.3 in round 2**.

- Live demo: https://claude.ai/artifact/SRyW4sbUZBuzawafqhgWF4. It runs real `tc/formats.js` matches with a seeded thrower. Use Next visit, or the jump buttons to reach bust, leg/set/match dart, killer, group done or play-offs.
- Shots: `screens/live_pairs_sets.jpg` and `screens/live_killer_cricket_group_league.jpg`.

## API
```js
TOPS_BOARDS.render(view, ctx)  // HTML for one board, by view.format: pairs | sets | legs | cricket | killer | group | league
TOPS_BOARDS.mount(el, ctx)     // redraws el on every window 'tops:s4board' event (TOPS_S4MATCH fires it after each visit and leg)
TOPS_BOARDS.leagueView(L, TOPS_FORMATS, prevTable)  // league night: indexes -> names, ▲▼ moves, tonight's QF draw or the play-off semis
// ctx = { me: 'You', bg: matchBackgroundUrl, head: name => imageUrl || '' }  (initials are drawn when there's no head)
```
The CSS is the same as `tpl.html` (the approved mocks). `live_tpl.html` carries it.

## Rules the boards apply (presentation only)
- **Flags:**
  - A gold **Set/Match dart** (or cream **Leg dart**) shows only on a one-dart finish (≤40 even, or 50), with the double shown (D16 or Bull).
  - A bigger outshot gets a small dark chip, "161 for the match".
  - A bust gets a red visit card.
  - When the game's checkout picker fills `flag.route`, the route replaces the double.
- **Pairs:** a 4-step rotation (Throwing / Next), per-player averages, and the thrower's head lifts out of the pair.
- **Killer:** the white doubles are your targets, and status banners stay neutral.
- **Cricket:** the points lead shows, and the tip colour follows whoever is scoring.

## Asks for Career (small)
- `killerView`: add `lives` (the board reads it from the sub-title today).
- Every view: an optional `{title, sub}` like `x01View`, so headers can be shortened per event.
- `leagueView` lives in `boards.js` for now. Move it into `formats.js` if you prefer.
- The killer rule changed from the old mock: **one** hit on your own double makes you a killer. The boards follow Career.

## Build
`git show origin/car-s4-formats:tc/formats.js > formats.js && python3 bl.py`
`assets.json` holds the s3 creator heads and the board background (the same as `b.py`).
Shots: `FONTS=<woff2 dir> node lshot.js`.
