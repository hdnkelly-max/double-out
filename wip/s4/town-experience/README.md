# Tūī Downs town experience (Experience, S4)

Hayden's steer: the town has to be **easy, intuitive and worth interacting with**. Hayden also wants an upgradable home, from a shack to a mansion.

ChatGPT scored it **8.2 in round 1 and 9.2 in round 2 (approved, design frozen)**. Easy scored 9.2, Intuitive 9.1, Worth interacting 9.0 and Home ladder 9.4.

- Prototype: https://claude.ai/artifact/7twqvhAtjji7yzznQs2V3f (add `?week=7` for the after-a-Cup-win state)
- Review board: https://claude.ai/artifact/E5kkAphiVVgwfDc3kPWB49 (#before #first #venues #home #week7)

## Build
```
python3 ../town-hud/patch_hud.py <town-art.html> /tmp/_hud.html
python3 patch_town.py /tmp/_hud.html out.html town_assets.json
```
Apply the patches on top of the Director's `s4/town/ref/town-art.html` (branch dir-s4-art). New S4 screens stay behind `?s4=1`.

## What it does
- **Street markers in three states.**
  - Tonight's event gets a wide red pill over the venue (event name and 7pm). It also gets a ring on the pavement and two locals at the door.
  - Something new gets an amber marker with the reason, e.g. "New bets" or "Move in".
  - Your rival shows as his face and name.
  - Everything else is a quiet chip, labelled only when you're close. Locked places show a small padlock.
- **Easy.**
  - On first run a coach mark says "Start here · League night 7pm". It takes 4 taps to reach the first match.
  - The dock has Circuit plus a red Tonight button. Tonight › Play › Step up is 3 taps from anywhere.
  - The walk speed is 7.5, with a skip button while walking.
  - Primary actions sit in a sticky footer above the safe area.
- **Venues.** Each venue card shows icons and one line.
  - Kauri Arms: tonight's match, challenge a local, money match with Deano.
  - RSA: club night (locked until Club level) and the honours board.
  - TAB: side bets in game money only. Your open bets are listed. Bets are never needed to move up.
  - Golden Fry: a quote from a rival or local, a tip with its data source, a feed with banter, a sponsor offer.
  - Arena: shows where you are on the road.
- **Home ladder.**
  - The card's hero image is the house you're saving for, with the current home inset.
  - A ladder shows the price of each tier, plus a savings bar.
  - Once you can afford it, the card shows your bank, the price and what's left. It warns if what's left is less than a night's entry.
  - The move-in moment shows the whole house in a gold frame, with your face and a key.
  - Inside, you preview each upgrade (Vinyl art), then fit it. Upgrades are looks only and move house with you.
  - After a prize, the goal line ("$150 more to the flat") turns gold with a Go home button once you cross the line.
  - The house on the street changes per tier. That is placeholder geometry for now.
- **Week to week** (`?week=7`): night time, a Kauri Cup champion banner across the street, the RSA lit up for tonight, your rival moved to the chippy, and an amber sponsor offer.
- **Test hooks:**
  - `window.TOWN_FIRST_MATCH_MS` is set when the first match starts.
  - `node flow.js <dir> <outprefix>` runs the whole flow and saves screenshots. The last run had 0 errors and 4 taps.

## Polish after Producer review (r3)
- **Markers never overlap.** Each frame they're placed by priority: tonight, rival, new, home, venue, then locked.
  - A marker that would hit a higher-priority one, the HUD or the champion banner slides sideways or up once. If there's still no room, it hides.
  - The champion banner is now shorter ("Cup champion · Leemo").
  - Checked at 360, 390 and 430 wide: 0 overlaps (`clutter.js`).
- **Chatter bubbles stay inside the 16 px gutter or the safe area.** The tail still points at the speaker.
  - Bubbles hide when a sheet is open, when the speaker is off-screen, or when they would cover the coach mark.
  - Checked at 360 and 430 wide: 0 frames out of bounds.

## Engine integration
1. Base it on the Director's town build (`dir-s4-art` → `s4/town/ref/town-art.html`). Apply `town-hud/patch_hud.py`, then `patch_town.py`. Both scripts assert their anchors, so a changed anchor fails loudly instead of silently.
2. Swap the prototype state for real data:
   - `ST` (tier, pts, next, bank, week, tonight, opponents, rival venue, titles) comes from the career save.
   - `HOME`, `UPG` and the bet markets (`MK`) come from Career's tables.
   - `G.home`, `G.up` and `G.bets` are saved in the career save.
   - Drop the `?week=` switch and the prototype buttons in `circuit()`.
3. Wire the actions:
   - `play` / `oche` start the real match.
   - `full` opens the real Circuit.
   - `hof` opens the Hall of Fame (living-circuit HANDOFF.md).
   - `kit` opens the Locker.
   - Settle bets after the event.
   - Fold the `#go` overlay's goal line into the approved LEGENDS celebration screen.
4. When Director's per-tier house art lands, replace the `buildHome()` placeholder geometry.
5. Keep the test hooks: `window.TOWN`, `window.TOWN_FIRST_MATCH_MS` and `window.TOWN_BN`. Run `flow.js` and `clutter.js` in CI behind `?s4=1`.

## First night back (`?back=1`)
- **Who sees it:** a returning Season 3 player, on their first Season 4 load.
- **Welcome card:** "Season 4 · Legends · Welcome back, {name}" with their S3 Hall of Fame plaque (level, titles, best leg, 180s). The button reads "Into Tūī Downs".
- **On the street:**
  - They land with a coach mark showing Big Mal's face: "Big Mal's waiting · League night 7pm".
  - Big Mal stands at the Kauri Arms door in 3D, bigger and in a maroon shirt.
- **Pub card:** Big Mal's door line ("Oi, Hayden! Board's free. Loser shouts the jug."), **Play Big Mal**, and **Pick someone else**.
- **Walk-on:** a different sledge ("Back again, Hayden? Season 4, same old Fridge.") and "Lv 1 · S3 Club" under your name.
- **4 taps** from load to the oche. Run `node back.js town2 x`.
- **Career supplies:** `s3Summary` and the once-per-account flag (see living-circuit HANDOFF.md).
- ChatGPT scored it **9.4 in round 1 and 9.5 in round 2 (approved, freeze)**. Shot: `screens/first_night_back.jpg`.

## Walking: never stuck (Hayden's playtest, 29 Nov)
Hayden said: "I would get stuck behind cars, it should auto walk around them". This is fixed in the prototype. The code is in `nav_block.py`, which is applied inside `patch_town.py`.
1. **Path-finding.** Every tap, and every building or door, path-finds with A* on a 0.25 m grid built from the same solids as `blocked()` (buildings, parked cars, posts, signs, trees, fences).
   - The path is smoothed to its corners.
   - Footpaths and the zebra cost less than walking down the road.
2. **Moving traffic gives way.** There is 1 car in week 3 and 2 in week 7, compacts on the centre line made from the same shapes as the parked cars.
   - A car brakes for you when you're on the road, crossing it, or about to cross it, and stops about 3 m short.
   - It waits about 0.6 s after you're clear, then carries on.
   - The player never waits on a car. Cars turn off before the arena barrier.
3. **Taps on something solid** (a car, a building, a fenced yard) walk to the nearest reachable spot.
   - If a car was sitting on the spot when you tapped, you finish the walk once it moves.
4. **No standing still pushing.** After 0.5 s with no progress the player re-paths from where they are (up to 3 times), then glides past for 0.6 s.

**Test: `node walktest.js town2`.** It runs 50 random screen taps through the real tap handler, 50 random world spots (including inside buildings and cars) and every door twice. It does this for morning, golden hour, night, week 7 traffic and first night back.
- **Result: 570 walks, 0 fails.** The longest pause was 0.25 s, and the player was never inside a solid.
- Road crossings in front of a car, from 5 m and 9 m, in both directions: the car stops 4.2 m or more away, with no overlap.
- `flow.js` (4 taps) and `back.js` (4 taps) still pass.
- Hooks: `window.TOWN_NAV.sim(seconds)` steps the walk and traffic at a fixed rate for tests. `window.TOWN_NAV.state()`, `tapWorld(x,z)` and `findPath()` are also exposed.

**Engine:** take `walkTick` / `trafficTick` / `findPath` as they are. Rebuild the nav grid (`navBuild()`) if the Director's art changes any solids. Keep `walktest.js` in CI.

## Handoffs
- **Career:**
  - Real tier prices; the ones in `HOME` are placeholders. Keep enough money for entry fees after buying.
  - Upgrade prices.
  - Tip text must come from recorded data with a minimum sample. Tips are information only and never change the AI or the player's throw.
  - Rotate rival lines from real results.
  - Bet markets and settlement.
- **Director:**
  - Per-tier house art on the street, to replace `buildHome()` geometry.
  - Interior art for each home tier.
  - Arena bloom −15–20% at golden hour.
  - Keep the rival and home markers apart in week 7.
- **Engine:** fold the win-screen goal line into the approved LEGENDS celebration screen. The `#go` overlay here is a stand-in.
- **Q&D:** run a first-time player test: time to first match, number of taps, anything confusing.
