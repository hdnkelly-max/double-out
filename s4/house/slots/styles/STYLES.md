# Room style options (interior)

A style is an alternate FINISHED plate for a stage, rendered from the same camera as the repair plates. It swaps in once every repair job is done (it replaces the finished plate `B` in `tools/plates.py`; the run-down plate and the repair band swaps are unchanged). All item slots (board, cards, trophy, deco, feature, rug, plants, phone) stay where they are; the middle and right of the back wall are kept clear.

- **Paint:** the paint options apply to the default style only. A style carries its own finish, so the paint picker hides while a style is active.
- **Manifest:** `styles.json` → per stage, a list of `{id, label, plate}`. `default` = the stage's own finished plate.
- **Sheet:** `sheets/stage{n}-styles.jpg` (top: empty finished room, bottom: the same furnished set).

## Stage 1 (shack)
| Id | Label | Plate | Look |
|---|---|---|---|
| st_default | Fresh lining | bare/fixed/home_fixed_shack.webp | lined, painted (paint options) |
| st_bach | Kiwi bach | styles/shack_bach.webp | white-washed tongue-and-groove, limed floor, sea-blue window frame |
| st_cave | Garage man cave | styles/shack_cave.webp | charcoal ply, polished concrete floor, black trim |

Stages 2-4 follow in the same format.
