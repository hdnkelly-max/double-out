# The Town ↔ career hook: API sketch (Career, 29 Nov)

For the Tūī Downs prototype (s4-plan `wip/s4/town/`). The town is a skin over the Circuit. It asks the career three things:

1. what's on this week;
2. who's at each venue;
3. "start this match from this door".

Nothing in the town keeps its own rules. Behind `?s4=1`.

## Shape

One read and three actions, on `window.TOPS_TOWN` (in tc/s3.js, next to `TOPS_S3`). Every call is pure over the save, like `TOPS_S3.view()`.

```js
TOPS_TOWN.week()          // what's on, venue by venue (read only, cheap: call on every door)
TOPS_TOWN.door(venueId)   // the card for one door: who's there, the one red button, why it's locked
TOPS_TOWN.go(venueId, actionId)  // do the red button: book + walk on, money match, challenge, rest
TOPS_TOWN.back()          // after a match reloads the page: which door to respawn at, and the result to show
```

### `week()`

```js
{ week: 37, level: 0, levelName: 'Pub league', bank: 145,
  venues: {
    kauri_arms: { open: true, tonight: 'League night', format: 'pairs', events: ['pub_night'], badge: 'On tonight' },
    rsa:        { open: false, lock: 'Club night opens at 75 Kauri points (you have 50)' },
    tab:        { open: true, tonight: 'Form guide' },
    chippy:     { open: true, tonight: 'Gossip' },
    flat:       { open: true, tonight: 'Trophies (1)' },
    arena_road: { open: false, lock: 'Reach the Regional Opens' } },
  next: { venue: 'kauri_arms', action: 'book:pub_night', label: 'League night · pairs v The RSA' }   // the "Play next" HUD button: one tap from anywhere
}
```

**Venue → Circuit mapping** (data, one table in tc/s3.js):

| Venue | Level | Hosts |
|---|---|---|
| kauri_arms | Pub | `pub_night`, `kauri_cup`; money matches; Killer and Cricket nights (formats) |
| rsa | Club | `club_night`, `interclub` |
| arena (road) | Opens and above | Opens, DPNZ league night, Trans-Tasman, Worlds, Q-School invite |
| tab | any | form guide, reads `oppAvg` and results; no matches |
| flat | any | rest week (`restWeek`) and trophies (`shelfData`) |

- **`open`:** a venue is open when its level is at or below `c.level`, or the calendar has one of its events this week.
- **`lock`:** the reason a venue is shut, in the words the Circuit already uses.

### `door(venueId)`

```js
{ id: 'kauri_arms', title: 'Kauri Arms', line: 'Pub league night tonight. 3 locals at the board.',
  people: [{ name: "Kev 'The Plumber' Marsh", avg: 54, line: 'Hasn't missed a Tuesday since 1998', rival: false }, ...],   // AINAMES pool for the level + form
  primary: { action: 'book:pub_night', label: 'League night · pairs · $5', cost: 5, canAfford: true, format: { kind: 'x01', legs: 2, pairs: true } },
  secondary: [{ action: 'money:20', label: 'Money match $20' }, { action: 'challenge:kev', label: 'Challenge Kev' }],
  lock: null }
```

- **`people`:** the Circuit's fixed field for that level and round. They are never scaled to the player, so opponents stay fixed by tier.
- **`format`:** comes from the event (the new `format` field on circuit events). The match uses it through `tc/formats.js`.

### `go(venueId, actionId)`

| Action | What it does | Calls |
|---|---|---|
| `book:<eventId>` | Books, then walks on | `TOPS_S3.book` then `TOPS_S3.play` (same as the Circuit tab) |
| `money:<stake>` | Money match | the existing back-room money match |
| `challenge:<who>` | Exhibition, no ranking points | `beginMatch` with that local's average |
| `rest` | Rest week | `TOPS_S3.rest` |

- **Returns:** `{ ok, why }`.
- **Before calling `beginMatch`,** it saves `{ venue, action }` into `TOPS_SAVE_NS`, because every match reloads the page (v16).

### `back()`

`{ venue: 'kauri_arms', result: { won, fin, prize, up } | null }`

- **Read:** once, on load. Respawn at that door with the result card.
- **Then:** cleared, so a later reload doesn't show it again.

## Format on events (Career's side, next)

Each Circuit event gets a `format`. The default is today's x01 legs, so nothing changes without `?s4=1`. Examples:

| Event | Format |
|---|---|
| `pub_night` | `{ kind: 'x01', legs: 2, pairs: true }` |
| Killer night | `{ kind: 'killer', lives: 3 }` |
| `club_night` | `{ kind: 'x01', sets: 2, legs: 3 }` |
| DPNZ league night | `{ kind: 'league', ... }` (group table + weekly playoff, part 4) |
| `worlds` | `{ kind: 'x01', sets: 3+, legs: 3 }` |

`nextOpp()` already returns `{ avg, legs }`. It grows `format`, and the match screen picks the rules engine by `format.kind`.

## Open questions for the Producer

- **Partner choice.** Who is the AI partner in pairs? I'd say the same local each league season, picked at the Kauri Arms (Experience/Director).
- **Format on/off.** Do Killer and Cricket nights award ranking points, or are they money and bragging only? I'd say money, XP and a trophy, with no Circuit points, so the ladder stays x01.
- **Build hookup.** `build.js` (protected) needs one line to inline `tc/formats.js` before tc/circuit.js wiring can use it in the page. That needs Hayden's push, or a decision to carry it inside tc/circuit.js.
