# S4 formats → Experience's scoreboards: the data contract (Career, 29 Nov)

The mocks live on `exp-s4-menus`, in `wip/s4/scoreboards/tpl.html`. Today they hard-code their numbers. Swap those for these sources. Everything here exists only with `?s4=1`.

## Live match: `window.TOPS_S4MATCH.view()`

The page also fires a window `tops:s4board` event, with the view as its `detail`, after every visit and every leg. Redraw on the event; there's no need to poll.

| Mock field | View field |
|---|---|
| Strip format (Pairs · Leg 2 / Sets) | `format` ('pairs', 'sets' or 'legs') and `id` (the event) |
| Side names ("You + Tama", "Kev + Shazza") | `sides[i].name` |
| Big remaining score | `sides[i].score` |
| team avg | `sides[i].avg` |
| Legs pips, Legs this set | `sides[i].legs`, `legsToWin` |
| Sets pips, Sets · first to N | `sides[i].sets`, `setsToWin`, `setNo` |
| Red "on" bar | `sides[i].on` |
| Pairs rotation row (Throwing / Next) | `rotation[0..3]`, each `{ name, on, next }` |
| Leg / set / match dart flag | `flag`: `{ kind: 'leg' \| 'set' \| 'match', who, remaining, route: null }`. Take the route from the game's checkout picker. |
| "Tama threw 140 · Kev and Shazza next" | `on` plus `rotation[1].name` |
| Match over | `over` |

## Formats engine views

These are for the screens outside the 3D match, and for Killer and Cricket, which aren't in the live match yet. They come from `window.TOPS_FORMATS` (tc/formats.js).

| Function | What it gives |
|---|---|
| `x01View(m, {title, sub})` | The same shape as above, plus per-player averages in pairs (`sides[i].playerAvgs`) and a `bust` flag (`{ kind: 'bust', who, darts }`). |
| `cricketView(m)` | `numbers` ('20' to '15', 'Bull'), `sides[i].marks` (0-3 per number), `points`, `mpr`, and `open[k]` (`mine`, `theirs`, `dead`) for the green, open and grey numbers. |
| `killerView(m)` | `players[i]`: `{ name, number, lives, killer, out, on, target }`; `flag` is `killer` or `out`. |
| `groupView(g, {title})` | `rows[]`: `{ pos, name, p, w, l, diff ('+6'), pts, through, cut }`, plus `next` fixtures and `done`. |
| `leagueTable(L)` | `rows[]`: `{ pos, name, pts, nights, legs, playoff }`. `leagueDraw(L)` gives tonight's quarter-finals. |
| `partnerOptions(career().circuit)` | The 3 Kauri Arms partners (`name`, `style`, `avg`, `line`, `rivalMate`), plus `current`, `locked`, `swapFrom`. `choosePartner(k, id)` sets one, then `persist()`. |

## In the game today, until the scoreboards land

A small chip sits under the game's scoreboard:

- **Sets match:** "Set 2 · Sets 1–0 · first to 3".
- **Pairs match:** "Tama Ngata to throw · Dave Hurring next".

The leg intro says "Set N · Leg M" and "Sets a–b · legs c–d".

## Cricket and Killer in the live match

`TOPS_S4MATCH.view()` returns a different shape for these two Pub nights.

**Cricket** (`format: 'cricket'`) gives the same fields as `cricketView`:
- `numbers`
- `sides[i]`: `{ name, points, marks[7], legs, on, mpr }`
- `open[k]`: `{ mine, theirs, dead }`
- `legsToWin`, `on`, `over`

**Killer** (`format: 'killer'`) gives:
- `lives`
- `players[i]`: `{ name, number, lives, killer, out, on, target }`
- `flag`: `killer` or `out`
- `on`, `over`

The game's own scoreboard number is the format's own: cricket points, or killer lives. Checkout hints are hidden. Until the Cricket and Killer boards land, the chip shows one line for each:
- Cricket: "Cricket · You 40 – 20 Kev · closed 3/7 · scoring on 20"
- Killer: "Killer · you're 11, 3 lives · KILLER · Kev 2 · …"
