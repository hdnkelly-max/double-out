# Season 4 first run + one reward screen (Experience → Engine, with Career) · behind `?s4=1`

**Source:** Q&D's first-time-player test on 4.46 (`wip/qa-s4`, `wip/s4/ftp/`, 390 px run).

**Today**
- **First match:** 40 s and 4 taps.
  - The creator's main button is off screen.
  - A mate's chat screen has no obvious button.
  - The player is dropped straight into a quarter-final without ever seeing the town, and gets no help on the first throw.
- **After the first result: 17 taps before match two:**
  - 2 forced level-up stat picks;
  - "Cards are here";
  - 3 rounds of pick, reveal and continue;
  - "3 cards claimed";
  - then the hub.

**Review (ChatGPT):** live 5.5 → round 1 8.8 → round 2 **9.3, approved**.

| Frame | Score |
|---|---|
| Welcome | 9.2 |
| Creator | 9.1 |
| Town toast | 9.2 |
| Town → pub | 9.4 |
| Kauri Arms card | 9.3 |
| First dart | 9.2 |
| Second dart | 9.1 |
| Win reward | 9.5 |
| Loss reward | 9.3 |
| Card intro | 9.2 |

**Files:** `sheet_first_run.jpg`, `screens/after_*.png` (390), `screens/before_first_run.jpg` + `screens/before_after_result.jpg` (Q&D's real run), `tpl.html`, `match_first_tpl.html` (the TV bug in its first-match state).

## Targets (Q&D re-runs `ftp.js` to check)
| | Today (4.46) | S4 |
|---|---|---|
| Taps to first match | 4 | **4** (Start, That's me, the Kauri Arms, Play your first match) |
| Time to first match | 40 s | **under 30 s** (load excluded, as Q&D measures) |
| Sees the town | no | **yes**, before match one |
| Help on the first throw | none | **2 prompts**: never blocking, never on the board |
| Taps from result 1 to match 2 | 17 | **2** (Continue, Next) |

## Job 1: the first run (Engine)
1. **Welcome, new players only** (`showTitle` with no career):
   - Full-bleed pub art and a `SEASON 4` tag. Headline: `EVERY CAREER / STARTS AT THE PUB.`
   - Copy: `Make your player, walk into the Kauri Arms and throw your first dart. About 30 seconds.`
   - Red `START YOUR CAREER`, and under it `Played before? Sign in`.
   - Returning players keep the Set 4 Season 4 welcome.
2. **Creator:** the approved Set 2 design.
   - `THAT'S ME` is **position: sticky at the bottom at every viewport** (Q&D: off screen at 390 today).
   - A 3-step chip: `Your player · Tūī Downs · First throw`.
3. **Replace `showMsg(STORY.intro, …)`** (called from the creator's That's me: `newCareer();showMsg(STORY.intro,act=>{playNext();})`) with **the town**.
   - `TOPS_TOWNVIEW.open({firstRun:true})` opens with the camera **already at the Kauri Arms**. No walk longer than 1.5 s.
   - **Beat 1 (0–2 s):** Jonno's text as a **toast**, not a screen: `We're one short at the Kauri tonight. 501, knockout. You in? First beer's on me.`
   - **Beat 2:** the toast shrinks to a pill (`You in? Kauri Arms, tonight`). Only the **Start here** pin on the Kauri Arms gets the red ring, with `◀ Tap the Kauri Arms`. The League night dock button also works.
   - Nothing blocks. Any tap on the pin or the dock goes on.
4. **The Kauri Arms card** (a bottom sheet over the street):
   - Pub art, `LEAGUE NIGHT · TONIGHT`, `THE KAURI ARMS`.
   - Jonno's line (`Fill in for us? Eight of us, knockout. First beer's on me.`).
   - The opponent row: Pete the Plumber, `Quarter-final · first to 2 legs · 501`, `Averages about 51`.
   - Red `PLAY YOUR FIRST MATCH` → `playNext()`. Same match as today.
5. **First throw:** two prompts, **only in the camera pane**, never on the board. Any touch fades them, and they show only while `save.totThrows < 2`.
   - **Dart 1:**
     - A chip at the top of the pane: `↑ Drag the board to aim`.
     - A ring on the player (the pull pad).
     - Coach line: `Hold your player to pull back / Let go to throw · pull straight for straight`.
     - This replaces today's `Aim on the board · then hold here` pad label.
   - **Dart 2:** a mini board icon with the T20 bed lit, plus `Aim higher for the big scores / Drag up until the cross sits in the red band at 20`. Gone after dart 2.
   - The match screen is the approved TV bug (`match_first_tpl.html`: `Pub League · Quarter-final · Leg 1`, 501 v 501).

## Job 2: one reward screen after a result (Engine + Career)
**Engine:** after the Match result's `CONTINUE`, show **one** screen in place of `showPerkPick(()=>afterResult(L),L.draftN,L)` and the card welcome queue.
- **Won** (`after_reward.png`):
  - `NIGHT ONE: THROUGH`.
  - The level ring (`Level up · 1 → 3`, `+550 XP`), with the line `2 skill points banked. Spend them in Locker whenever you like.`
  - Rows, where the right-hand actions are plain links:
    - `+2 SKILL POINTS · Spend ›`
    - `{unlock} · Fit ›`
    - `3 CARD PICKS · Open after your third match, win or lose · Later`
  - Cells: `Prize money · paid at the end` and `Winner takes $35`.
  - The next opponent row.
  - The **dominant** red `NEXT: SEMI-FINAL v SHAZZA` (64 px) → the walk-on; text link `Back to town`.
- **Lost** (`after_rewardloss.png`):
  - `NIGHT ONE: OUT, 1–2`, `You took a leg off Pete on your first night. The league runs every week.`
  - Level ring, `1 skill point banked`, and `2 MATCHES TO CARDS · Soon`.
  - Red `NEXT LEAGUE NIGHT / Kauri Arms · next week`; link `Practise the throw first`.
  - The loss frame's XP and level are placeholders. Fill them from the result.
- Later level-ups use the same screen. The forced pick never comes back; `btnHubPick` and Locker keep the spend.

**Career (rules):**
1. **Skill points bank by default.** `s.bank` already exists ("points to spend"). After a match, add to `bank` and **don't** set `L.draftN` to force a pick. Spending stays in Locker › Stats (`btnPlPick` / `btnHubPick`). The "Early points count most" copy stays where the spend happens.
2. **Card intro moves to after 3 completed matches, win or lose.** `welPend` today shows at the next hub after the backfill. Gate it on `career().matches >= 3` (or the S4 match log count). Picks earned before then stay in `TC_API.st().picks` and are counted on the reward screen.
3. **Nothing is ever lost by deferring.** Banked points, unopened picks and `welPend` live in the save that already syncs to the server (`tops_saves`). They never expire, and survive reload, reinstall and a device switch. (ChatGPT P1. Q&D to test: kill the app on the reward screen, reopen on another device, and the points and picks are still there.)
4. **Card intro screen** (`after_cards.png`):
   - Tag: `After three matches · win or lose`. Headline: `CARDS / ARE HERE.`
   - Copy: `You've earned 3 picks. Each pick shows three cards; keep one. Cards unlock looks and celebrations, never better darts.` (item 9)
   - Red `OPEN 3 PICKS / Takes about 20 seconds`, ghost `LATER · THEY'LL WAIT IN LOCKER`.

## Q&D re-test
- `ftp.js` at 360 / 390 / 430:
  - first match in 4 taps and under 30 s;
  - the town seen before match one;
  - 2 taps from result 1 to match 2;
  - no screen without an obvious button.
- First throw: no element over the board area while aiming. Prompts are gone by dart 3.
- Loss path: lose match one and you get the loss reward → next league night.
- Persistence: as in Career rule 3.
