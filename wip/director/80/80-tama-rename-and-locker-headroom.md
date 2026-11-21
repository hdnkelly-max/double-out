# 80 · Renaming the "Tama" opponent + the Locker headroom check

Director (art), Sun 22 Nov.

## 1 · The "Tama" opponent: three names (for Hayden)

He's **Tama Rewiri**: the Club-tier regular, the "Tama" card (Regulars, uncommon), and the club skipper who talks to you at the season's end ("Selectors want you in the regional squad…"). He's also a sender in the messages ("Tama").

**All three options keep his surname**, so every story line, his role and the card stay the same and only the first name changes. I checked them against every name in the game (src: `game4.js`, `tc/data.js`, `rb/s3.js`, `career3.js`, `v041.js`): the bases, the opponents and regulars, the pros and their parody names, the S3 cast and the message senders. **None clashes**, including the nicknames.

| | Name | Why |
|---|---|---|
| **★ My pick** | **Wiremu "Wi" Rewiri** | A classic Māori name from a skipper's generation. "Wi" is the clubroom shorthand, like Kev, Dazza and Big Mal. It's one syllable on the card and in the messages, and reads nothing like Tama in a fixture list |
| 2 | **Tipene "Tip" Rewiri** | The Māori Stephen. "Tip" has a pub-nickname ring (and a darts pun). A touch less familiar to non-Kiwi players |
| 3 | **Nikau Rewiri** | A native palm, unmistakably NZ. It skews young, though, and he's the senior skipper |

**What the rename touches (for whoever does it):**

| Where | What |
|---|---|
| `game4.js` | `AINAMES` tier 1; the three season-end speaker lines (`mid`, `up`, `stay`); the card-look comment and recipe keyed to "Tama Rewiri's card" |
| `tc/data.js` | The card's display name `'Tama'`. Keep the id `tama`, so owned cards and saves stay valid |
| `career3.js` | The `FROM` sender `'Tama'` |
| `v041.js` | His personality key |

**Watch-out: his look is hashed from his name.** `lookFor(name)` and the S3 seeded look (`s3h(name)`) both use it, so a plain rename gives him a **new face, hair and shirt** that no longer match his card art. Pin the old look: map the new name to "Tama Rewiri" for the look hash only, or give him an explicit recipe like the other card regulars. Then the card art and the 3D figure still agree.

## 2 · Locker headroom (doc 78 #9): **met**

Experience landed the framing pass on `exp-v3-newlook-r8b` @ **0826d4a** (09:51): the figure's highest point is placed 10 px below the card top.

I measured it independently on screen, without using their alpha:
- the card shot with the figure on vs off, at 2×;
- the gap = the card's top edge to the highest pixel that changes (the visible hair, cap or bun edge);
- 5 bases + the 3 live saves, at 360 and 390, `?v3=1`.

| Look | Gap at 360 | Gap at 390 |
|---|---|---|
| Ray | 10.5 | 10.5 |
| Kai | 11.5 | 11.5 |
| Tama | 12 | 12 |
| Mia (bun) | 11.5 | 11.5 |
| Dazza (cap) | 12.5 | 12.5 |
| Save 1 | 11.5 | 11.5 |
| Save 2 (cap) | 13.5 | 13.5 |
| Save 3 (quiff) | 11.5 | 11.5 |

**Verdict: met.** Every figure clears the card top with room, none touches it, and it's the same at both widths.
- The two caps sit 0.5 and 1.5 px past the 12 px top of the range. Their alpha finds the cap's soft top edge, which is barely visible on screen.
- At 1x that's under a pixel and a half. I wouldn't hold switch-on for it.
- If you want it in range by the letter: place caps at 9 px, or have the alpha scan use opacity ≥ .5.

**Also seen:** the throwing hand and dart now sit inside the card (doc 79's crop concern doesn't show at the Locker framing). It's still today's open pinch, so it gets better when the grip (doc 77) lands.

Sheet: `locker80_360.jpg` (the 8 cards, with the measured top line).
Tool: `lkhead.js`. Re-run it on the release build.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc80/`. Local `director-wip`: `wip/director/80/`.
