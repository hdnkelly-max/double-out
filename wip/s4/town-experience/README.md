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
