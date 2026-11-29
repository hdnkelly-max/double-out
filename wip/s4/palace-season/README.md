# Palace season screen (Experience, S4, behind ?s4=1)

This is the top level as a year. It uses Career's `car-s4-top` calendar and runs the real `tc/circuit.js` (`onWeek`, `calendar`, `costFor`, `prizeFor`) in the page. Nothing on it is hard-coded except the copy and the prototype's season-so-far history.

ChatGPT scored it **8.6 in round 1 and 9.1 in round 2 (APPROVE)**.

- Prototype: https://claude.ai/artifact/5xN5MNBAaHzJf6wgd5hA8a (the slider scrubs weeks 1-52)
- Board: https://claude.ai/artifact/U7FRPZx2oxRnSx7LqaeaJA#palace
- Shots: `screens/week9.jpg`, `week23`, `week44` and `week52` (390 wide)

## What's on it
- **HUD**, plus a **season so far** row: titles, prize money this year and best finish. Engine reads these from `c.history`; `DEMO` stands in for it in the prototype.
- **Year strip:**
  - Premier League nights show as one bar. The World Cup, Grand Slam and Worlds show as labelled pins.
  - The Pro Tour and European Tour are a quiet dotted lane, with a You marker on top.
  - Tapping the bar, a pin or a Highlights row previews that event in the hero, with a "Back to now" chip.
- **Next up hero:**
  - Art, plus three icon facts: field or format, legs or sets, and prize pool.
  - **"Win it: a title for your shelf · winner $Xk"** (the Worlds says World Champion and Champion's Year).
  - One "why it matters" line, and a cost line: "Entry + travel · Leaves $X".
  - One red button, plus "Skip to {next big night}" (rest weeks, nothing compulsory) when the hero is a routine tour event.
- **Highlights:** 3 rows, big nights first, each with the winner's prize. Then the Worlds countdown card.

## Engine wiring
- Build: `git show origin/car-s4-formats:tc/circuit.js > circuit.js && python3 b.py`. Shots: `FONTS=<woff2 dir> node shot.js`.
- In the game, use the live career instead of `newCareer(...)` and `c.history` instead of `DEMO`.
  - Play / Book: `TOPS_S3.book` then `play`.
  - Skip: Career's rest weeks (`restWeek` / `advance`), up to that event's week.
- **Career to check:** skipping must never skip the Worlds week, duplicate prize money, or leave the player unable to afford the Worlds. ChatGPT asked for a guard on this.
- Art keys are `ev_<eventId>`, from s3 card art (palace, rd_bigscreen, rd_handshake, wigan, rd_travel, rd_crowd). The Director can replace any of them.
