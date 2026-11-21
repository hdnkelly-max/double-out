# 61 · Switch-on art checklist: every place the player or opponent figure shows, 4.21 with `?v3=1`

Director (art), Sun 22 Nov.

**How I checked**
- Build: 4.21 (`origin/src` 1a89a88), built locally with the live asset set (main's `assets/` with `s3/` laid over it, as the release does).
- Device: iPhone 13 (390 px).
- Flags: `?s3=1&s3x=1&v3=1`. Base: Kai.
- Route: driven through the game's own UI: title, creator, hub tabs, Locker sub-tabs, cards and packs, a full Circuit match (intro poster, the oche, result, after-match), trophy shelf.

**Sheet:** `audit61.jpg` on TOPS Vinyl v2. One screenshot per item, numbered as below. Full screens are in `doc61/shots/` (named run_shot.jpg, e.g. `kb/02_creator` is `doc61/shots/kb_02_creator.jpg`).

## To fix before switch-on

| # | Where | What's wrong | Shot | Owner | Status |
|---|---|---|---|---|---|
| 1 | **Title** (returning player) | The 3D player figure behind the menu renders pale grey-white, washed out, with jagged edges on the hair. It doesn't read as the v3 player | `02_title_returning` (crop `t_ghost`) | **Engine** (render / light the title figure as the v3 env rig does) | Relayed (8B) |
| 2 | **Creator · Player cards** | The five base thumbnails (`s3/assets/creator/head_*.png`) are old flat low-poly renders: a moustached Ray, a bald goatee "Bruiser" Tama, a brown-haired Mia. None match v3. The live preview above them is v3 and correct | `kb/02_creator`, `kf/04_creator` | **Engine** (render 5 v3 heads from the game, same framing) | Relayed (8B) |
| 3 | **Locker · Loadout hero** | A painted generic player from behind (`lk_m.jpg`), not the player's character. The shirt recolour leaves white blotches. It shows a blue shirt while the v3 figure wears the black TOPS polo | `kai/09_tab_locker`, `kf/03_locker` | **Experience** (mask / recolour); art call on a per-base locker image | Relayed |
| 4 | **Match intro poster** | The opponent portrait is the card art (Pete's Stag: ginger beard, tiara). The 3D opponent you then play is today's v2 Pete (grey, white cap) | `kai/20_intro_0` | **Engine**: port doc 59 + **59b** (figures follow the card) | 59b delivered |
| 5 | **Match · opponent at the oche** | The opponent is a v2 figure next to the v3 player. Same scale and style mix as the doc 41 audit | `kc/13_match_opp_1` | **Engine**: V3CAST (doc 59 + 59b) | 59b delivered |
| 6 | **Level-up reward** ("Racing green shirt") | The shirt photo renders near-black: the dark-green recolour plus the luminance floor leaves an almost empty square | `kb/27_result` | **Experience** | Relayed |
| 7 | **Cards · player-name clash** | The Kauri Arms Regulars set has a card called "Tama" (a bald tattooed man). It clashes with the player character Tama | `kf/02_binder` | **Hayden** decision (Producer asking) | Open |
| 8 | **Cards · pros** | Humphries, Anderson, Barneveld, Price, Wright, Power and Smith are old flat v1 renders on a walkway | `c61_cards` (row 2) | **Engine** re-render, later (Producer) | Parked |

## Already right (no action)

| Where | Note | Shot |
|---|---|---|
| Hub / title avatar portrait | The v3 headshot (`V.portrait`) | `kai/02_title_returning` |
| Creator live preview | v3, updates live | `kb/02_creator` |
| Player at the oche (match pane) | v3 | `kb/09_pack_3` |
| Circuit / Money / Shop / Practice | Venue paintings and darts only, no figure | `kai/05`–`08`, `18` |
| Result screen | `w_win_t0.jpg` has no figure, so the opponent is text only | `kd/17_result` |
| Card binder art | The redone toy card art (`s3/` set). It's canonical now, and doc 59b follows it | `kf/02_binder` |
| Pack opening | Card backs only | `kf/01_pack_0` |
| Trophy shelf | Cups and text, no figure | `kai/16_locker_troph` |

## Not captured (please cover in Engine's round 8 captures)

- **Walk-on.** My headless runs never triggered it, even with a walk-on effect equipped and the walk-on session flag cleared; the match went straight to the oche. Engine's `walk-tpose.js` path drives it. Please capture it with `?v3=1` and V3CAST on.
- **Seasons 1–2 rows on the trophy shelf.** The "equals the Season 3 record" card covered the shelf after the match. The rows are text in s3-trophies, so there's no figure to check, but please glance at them in your capture.

## Dormant art (not shown with Season 3 on; retire or repaint before anyone switches it back)

Painted "generic toy player" images that predate v3:
- `tn_t0`–`t6` / `tn_t*f`: the old Tonight posters, player from behind;
- `t_hero.webp`;
- `result_win.jpg` / `result_loss.jpg`;
- `opp_bigmal.jpg`: the heavy bearded Big Mal, consistent with his card now.

## Risk

Items 1–5 are what a v3 player sees in the first two minutes: title, creator, Locker, first match. Switch-on should wait for 1, 2, 4 and 5. Items 3 and 6 are UI fixes that can ship either side of it.
