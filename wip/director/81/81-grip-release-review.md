# 81 · Art review: Engine's grip release (doc 77)

Director (art), Sun 22 Nov.

**Builds:** rel-v3-r8c @ **3aec1c3**, which includes 024c478 (grip, thumb, cap, head cards, doc 79 framing) and Engine's later throw-seat ease; and rel-v2-grip77 @ **e446c3a**.

**Compared with:** r8c @ ea0f867 (before) and live 4.26 @ c6ca822 (before).

**How:** Hayden's look (save 2: Ray, heavy, cap, glasses, band) in a real Pub match vs Big Mal at 390. Plus `V.heroShot` and `V.portrait` from the game. Engine's before and after sheet wasn't on the branches, so these are my own captures.

**Sheet:** `grip81.jpg`.

## Verdict: **PASS for switch-on.** Doc 78 #1 is met on art. Three nits, none blocking.

| Check | Result |
|---|---|
| **Grip, match face pane** | **Met.** v2: today's open V pinch with the dart hanging is gone. It's a closed fist, with the point up and the flight showing past the knuckles. v3: a closed fist, thumb pressed over the top, the point and a flight edge showing |
| **Thumb on the barrel** | **Met.** It reads as pressing on the barrel from the face cam, on v2 and v3. Engine measured 9.1 mm |
| **Big Mal** (v2) | **Met.** A closed hand round the dart, the flight clear of the fist. v3 doesn't show the opponent in the face pane, so there's nothing to judge there |
| **Cap peak** (v2) | **Met.** A front peak at the rim, the glasses and eyes fully clear at the face cam. Live 4.26 drew a brimless dome |
| **Head cards** | **Met.** All five sha256s on 3aec1c3 match doc 79's set (e9907be) |
| **Hero** (Locker, New look card, level-up) | **Met.** The V pinch is gone: a closed fist with the dart, and the hand and dart sit inside the frame with margin |
| **Portrait** | **Fixed** (doc 79 flag b). The whole head now shows, with the cap and mouth in. At 44 px the cap, glasses and grin read as Hayden. Before, it cut at the forehead |

## Nits (after switch-on; Engine's call)

1. **v3 face cam: most of the dart is inside the fist.** You see the point and a flight edge, not the barrel. It reads as "holding a dart", which is the target, but it's the minimum. If Engine has a cheap win, rotate the seat a few degrees so the flight clears the knuckles by a few mm more. Not a blocker.
2. **v2 cap direction.** In the v2 match, Hayden's cap now has its peak at the front. His hero (and his v3 figure) wears the same cap backwards. A friend on the v2 rollback would see it flip between the Locker and the oche. Engine options: a backwards-cap look puts the peak at the back of the head, or leave it. **Rollback only**, so it's low priority.
3. **v2 peak shape.** At the face cam angle the peak reads wide and flat, more hat brim than cap peak. Narrowing it from 0.72× to about 0.6× the crown either side would fix it. Cosmetic.

## Not checked here

- Engine's own `s3-clip-game` and `s3-v2-clear` (theirs to report). They noted the throw-seat ease in 3aec1c3 fixed a flight-in-forearm at throw .95–1.
- The doc 79 player images (`images79` / `player79`) redo on the release build. That's the next thing I run, now that the grip has landed.

## Files

Artifact `5CBKFELN6mp6WBMRPXCuSG`, path `doc81/`. Local `director-wip`: `wip/director/81/`.
