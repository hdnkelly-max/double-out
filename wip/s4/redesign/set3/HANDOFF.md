# Older screens · Set 3: Card binder, Locker Cards, Trophy cabinet, Locker Trophies (Engine handoff)

Item 8. Same Season 4 system. The two Locker tabs use the hub frame from `wip/s4/hub` (top bar and bottom tabs). The data and actions are unchanged.

**Review (ChatGPT):** live 6.5 → round 1 8.7 → round 2 **9.2 APPROVE**.

| Screen | Score |
|---|---|
| Binder | 9.2 |
| Locker Cards | 9.3 |
| Cabinet | 9.2 |
| Locker Trophies | 9.3 |

**Files:** `screens/before_*.png`, `screens/after_*.png` (390 and `_360`), `sheet_set3.jpg`, `tpl.html`.

## Build order (priority)
| # | Screen | Why first |
|---|---|---|
| 1 | Locker > Cards | Locker tab, item 9 looks-only copy |
| 2 | Card binder (`TC_API.binder`) | Collection |
| 3 | Locker > Trophies | Locker tab |
| 4 | Trophy cabinet (`TC_API.cabinet`) | Opened from Trophies |

## Binder (`TC_API.binder`)
- **Header:** `CARDS · COLLECTION / YOUR CARDS` and a close button.
- **Collection meter card:**
  - `2 / 142` in big type.
  - Per-set progress for Regulars, Venues and Big Moments, from `D.CARDS` by set.
  - `How cards work` link to the existing intro.
- **Set chips:** All plus one chip per set.
- **Grid:** 3 columns of real cards using `s3/assets/cards/art/*`.
  - Each collected card has an edge and glow in its rarity colour: common `#9aa0a8`, uncommon `#5fbf7a`, rare `#4d8ff0`, epic `#b06cf0`, legendary `#e9c46a`. Epic and up get a sheen.
  - Under the art: name, `NO. 001` and the rarity.
  - Uncollected cards show the card back (`assets/cards/back.webp`) at 38% brightness with `NO. 002 · NOT COLLECTED`.
- **Trades:** unchanged.

## Locker > Cards (`rb.js` locker, `cards` view)
- **Pack panel:** fanned card backs.
  - With picks waiting: `OPEN n PICKS` as the red action, which runs the existing `openPicks`.
  - With none: `NOTHING TO OPEN`, the line `Win matches to earn picks. Every tier and title earns one too.`, and a ghost `PLAY YOUR NEXT MATCH ›` that opens the Circuit.
- **Tiles:**
  - `BINDER · 2 / 142 · sets · trades`, opens `TC_API.binder`.
  - `LOADOUT · Wear your unlocks`, opens `TC_API.loadout`.
- **What cards unlock · LOOKS ONLY:** the loadout slots from `D.SLOTS`. Six are shown (Walk-on, 180 celebration, Match win, Hat, Flights, Title), each with the equipped item name or `NOT EQUIPPED`. They open `pickSlot`.
- **Line:** `Cards unlock wearables, celebrations and walk-ons. They never change how you throw.` This is item 9 wording.

## Trophy cabinet (`TC_API.cabinet` / `cabinet2D`)
- **Header:** `TROPHY CABINET / YOUR TITLES`, the count `0/7` in gold, and a close button.
- **Case:** a framed, bevelled wooden case with three lit shelves and one spotlight per trophy.
- **Trophies:** the seven real models (`assets/cards/tr_*.webp`), Pub to Palace: club_night, club_champs, regional, dpnz, trans_tasman, pro_tour, palace.
  - Won: full colour.
  - Next to win: lit at about 60%, recognisable, with a gold `NEXT TITLE` tag.
  - Future: black silhouettes.
- **Cards beside trophies:** the live 3D cabinet shows your best cards beside the trophies. Keep that as a side panel (or a card stand on the bottom shelf) once there are cards.
- **Footer line:** unchanged.

## Locker > Trophies
- **Hero:** cabinet art, `TROPHY CABINET / 0 OF 7 TITLES` (the count in gold), and a ghost `OPEN THE CABINET ›`.
- **Title rows:** trophy silhouette, state kicker, title name (Bebas), level code on the right, and a chevron that opens the title's details.
- **This season's title:** the row is gold-outlined with `TO WIN · THIS SEASON` and the trophy lit.
- **Won titles:** full colour, with the year and the final score.

## Rules
- No change to data, rules or flows.
- Behind `?s4=1`.
- Tested at 360 and 390.
