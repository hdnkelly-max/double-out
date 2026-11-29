# Older screens · Set 1: Title, Login, Play online, Menu (Engine handoff)

Item 8 on the S4 priority list. These are the four oldest-looking screens in the live v4.39 inventory (`../inventory/INVENTORY.md`).

**What changes:** the look only. The data, the actions and what each tap does are unchanged.

**Shared system:** the same one as the hub (`wip/s4/hub/HANDOFF.md`) and the match screen.

**Review (ChatGPT):** live 5.9 → round 1 8.8 → round 2 **9.3 APPROVE**. Title 9.4, Login 9.2, Play online 9.3, Menu 9.3.

**Files:**
- `screens/before_*.png`: live captures.
- `screens/after_*.png`: the redesign at 390x844, plus `*_360.png`.
- `sheet_set1.jpg`: contact sheet.
- `tpl.html`: the template.

## Build order (priority)
| # | Screen | Why first |
|---|---|---|
| 1 | Menu (`#rbMenu` sheet) | Every session; Sound/Caller switches used often |
| 2 | Title (`showTitle`) | First thing every player sees |
| 3 | Play online (`openMultiplayer`) | One code field fixes the main join confusion |
| 4 | Login (`showLogin`) | Seen once per device |

## Title (`#title`, `showTitle`)
- **Background:** `s3/plates/palace_walk.webp`, full bleed, with a dark fade into the bottom third.
- **Figure:** the player's own v3 figure (`V.heroShot`), 250 px wide and centred on the walkway. Until the render is ready, the walkway shows alone.
- **Top corners:** Sound and Caller as 40 px icon buttons, with `aria-label`s that say On/Off.
- **Logo:** `assets/ui/logo_tops.webp`, 230 px wide, with the tagline `FROM THE KAURI TO THE PALACE`.
- **Main button:**
  - With no career: `NEW CAREER` / `Start at the Kauri Arms · Season 4`.
  - With a career: `CONTINUE` / `<level> · Week n`.
- **Mode tiles** (three, art-led):
  - Play a mate: `s3/assets/ui/th_local.webp`.
  - The Run: a fan of three card arts (crowd, gang, heckle) on dark.
  - Have a throw: `th_practice.webp`.
  - Each tile shows a name (Bebas 21) and one line.
- **Footer** (12.5 px, 36 px tall rows):
  - `How to throw ›`, which replays the lesson.
  - Guest state: `Guest · sign in to save`. When signed in, show the first name instead.
  - `Credits`.
  - The version line under the footer.
- **Removed from this screen:** the old dartboard background, the boxed tiles and the "Tap timing" text link. Tap timing moves to the Menu if it's still needed.

## Login (`#login`, `showLogin`)
- **Background:** `pub_walk.webp`, dimmed.
- **Text:** the logo, the headline `START AT THE LOCAL. AIM FOR THE PALACE.`, and the line `A darts career from the Kauri Arms to the Palace.`
- **Perks:** three icons with captions: Saves to the cloud / Any device / Records with your mates.
- **Google button:** the standard white button, following Google's brand rules.
- **Fine print:** `Season 4. Your career follows you to any device.`

## Play online (`#friends`, `openMultiplayer`)
- **Header:** an art band (`th_local`) with the kicker `Live online · 2 to 5 players`, the title `PLAY ONLINE` and the rule line `Invite mates. Everyone plays a pro, not their career player, so it's fair.` The back button sits top-left.
- **Name field:** one row, `YOUR NAME · HAYDEN · Edit`, still backed by `mpNameInit`.
- **Create:** a big red `CREATE A ROOM` button with the line `You set the rules, then share the invite link`.
- **Join:** an `or` divider, then `JOIN A MATE`.
  - **One** code input: auto-uppercase, paste fills it, Enter joins. It is the same `#roomCode` element and join logic.
  - A secondary `JOIN` button.
- **Records:** the empty state is a dashed trophy shelf, `NO RECORDS YET`. With data it uses the season board (`renderRecords`) as today, restyled to the hub's table.
- **In a room:** the lobby, pro picker and rules (`renderLobby`, `renderProPicker`) aren't in this set. They take the same card style; Q&D still needs to capture a live room.

## Menu (`#rbMenu` sheet)
- **Layout:** a bottom sheet over the blurred screen, with a grab handle.
- **Profile row:** avatar (the v3 head), name, `Level n · <level> · Week n`, and an `EDIT LOOK` outline button.
- **Switches:** Sound and Caller, with `ON`/`OFF` text. They persist to the save, the same flags as the title buttons.
- **Rows:**
  - How to throw (replays the lesson);
  - Sign in with Google (guests only);
  - Credits;
  - Main menu.
- **Dev toggles:** the `Test: …` rows are **dev only**. Hide them unless `?dev=1` or localhost.

## Rules
- No change to data, rules or flows.
- Behind `?s4=1` until Hayden signs off.
- Tested at 360 and 390 with no clipping.
