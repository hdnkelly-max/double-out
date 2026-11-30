# House v2b: move-in repairs (Career, 30 Nov, after one ChatGPT debate round)

Hayden, via the Producer at 18:49: "when you move into a house it's rundown and you can spend money to fix it up - patchy old walls you pay to paint, holes in the roof and floor, rubbish to be removed - so you get the satisfaction of improving the house, and then you pay to bring in new furniture".

**Debate:** one round on ChatGPT ("Debate House Hub Design"). My draft scored 7.8 HOLD; ChatGPT projected 9.2 for its counterproposal.

Taken from it:
- **Physical gates only.** I had proposed a hard gate on every area; now only the gates that make physical sense.
- **Owned items are never hidden.** I dropped my "moving boxes" idea; damage draws *under* the kit.
- **A condition curve that eases off as you climb.** The Mansion arrives ready.
- **Lower Flat, Villa and Bungalow work:**

  | Stage | My draft | Now |
  |---|---|---|
  | Flat | $150 | $60 |
  | Villa | $700 | $350 |
  | Bungalow | $1,000 | $500 |

- **The renovation card shows the move-in work**, so the $60 Flat is honest.
- **Repair state belongs to the stage, not the style.** My "no overlay = done" rule was a loophole: switch to Modern, skip the repairs. Now a style can't be drawn or chosen on a stage until its overlays cover the open jobs.
- **Later stages read as unfinished building work**, not another trashed house. Every stage looks better than the last, even before repairs.
- **The condition shows as a line in the existing property strip**, not a new panel.

What I kept from my draft:
- the six-job, $150 Shack, which ChatGPT called the strongest early-game hook;
- one charge for "Fix + buy";
- no money reward for repairs;
- you can move house at any condition.

The pacing sim result is at the end.

## The loop: Repair → Restore → Personalise

These steps overlap. None is compulsory, and you can personalise while repairing wherever it makes physical sense.

1. **Repair:** pay for a job.
2. **Restore:** its damage overlay comes off the stage's clean plate, with a before/after reveal.
3. **Personalise:** buy furniture and styles (House v2).

## Jobs and prices

Each job is one damage overlay, in one of six areas: clutter, walls, floor, ceiling, window and power.

| Stage | Feel on arrival | Job (id) | Area | Price |
|---|---|---|---|---|
| 1 Shack | major restoration | Clear the rubbish (`sh_rubbish`) | clutter | $10 |
| | | Patch the walls (`sh_walls`) | walls | $20 |
| | | Fix the broken window (`sh_window`) | window | $20 |
| | | Fix the floor holes (`sh_floor`) | floor | $30 |
| | | Rewire the lights (`sh_power`) | power | $30 |
| | | Fix the roof leak (`sh_roof`) | ceiling | $40 |
| 2 Flat | tired interior | Clear the last tenant's junk (`fl_junk`) | clutter | $10 |
| | | Scrub and patch the walls (`fl_walls`) | walls | $15 |
| | | Lift the stained carpet (`fl_floor`) | floor | $15 |
| | | Replace the dodgy wiring (`fl_power`) | power | $20 |
| 3 Villa | character do-up | Skip the old rubbish (`vi_rubbish`) | clutter | $25 |
| | | Re-glaze the windows (`vi_window`) | window | $40 |
| | | Strip and patch the walls (`vi_walls`) | walls | $60 |
| | | Re-pile the sagging floor (`vi_floor`) | floor | $70 |
| | | Rewire the villa (`vi_power`) | power | $70 |
| | | Fix the roof (`vi_roof`) | ceiling | $85 |
| 4 Bungalow | finishing | Clear the builders' mess (`bu_mess`) | clutter | $100 |
| | | Finish the plastering (`bu_walls`) | walls | $150 |
| | | Fit the light fittings (`bu_power`) | power | $250 |
| 5 Lifestyle | finishing touches (after launch) | Clear out the barn (`ls_barn`) | clutter | $600 |
| | | Wire the barn (`ls_power`) | power | $1,400 |
| 6 Beach | small improvements (after launch) | Clean the salt off the glass (`be_window`) | window | $1,500 |
| | | Replace the weathered deck boards (`be_floor`) | floor | $3,500 |
| 7 Mansion | championship-ready | none | | |

| Stage | Totals |
|---|---|
| Shack | $150 |
| Flat | $60 |
| Villa | $350 |
| Bungalow | $500 |
| Lifestyle | $2,000 |
| Beach | $5,000 |

**First session:** a new career starts with $60 and the Shack's tour reserve is $10–20, so the $10 rubbish job and the $20 walls job land straight away. The whole Shack takes about two good nights.

## The rules

**Moving in**
- A new career's Shack arrives rundown.
- Every move brings the next stage's work.
- You can move at any condition. Unfinished jobs stay behind, with no prompt and no refund.

**Condition** (`condition(c)`)
- The line reads like *Getting there · 3/6 repairs*.
- The four words: Rundown, Getting there, Tidy, Done up.
- When the last job is done, *"<stage> done up"* goes into the house log once. Engine shows a stamp and the before/after.
- No reminders, badges or pop-ups.

**Gates**
- Gates only apply when buying a new item:

  | Item | Waits on |
  |---|---|
  | paint | walls |
  | light | power |
  | rug or oche | floor |
  | plug-in pieces: arcade, jukebox, pinball, big TV, video wall, neon wall, beer fridge | power |

- Ungated: plants, cards, trophies, the board, the surround, the couch, the bar and deco without a plug.
- A gated item says *"Patch the walls first ($20)"*. **Fix + buy** is one charge for both, with the reserve checked on the total.
- Owned items are never gated and always shown. Damage draws under the kit.

**Nothing blocks tonight's match**
- Every charge keeps the tour reserve and tonight's entry, and fails closed.
- Nothing gates renovating.

**Art**
- A stage's jobs go live only when Director's Classic overlays for *all* of them have landed (`setRepairArt`).
- Each stage's job list is fixed when you move in, so art landing later never adds work to a room you live in.

**Styles**
- A style is only drawn or offered on a stage with open jobs when that style's overlays cover them.
- Once the stage is done up, any style with a plate is fine.

**Old saves**
- Any house progress (a stage past the Shack, a purchase, an equipped item or a log line) keeps the current room as it is: no work.
- A Shack save with nothing done starts rundown.

## Save shape (career().home; one writer: Career)

```js
home: { ..., rv: 1,
        repair: { shack: { jobs: ['sh_rubbish', ...], done: ['sh_rubbish'] },   // jobs fixed at move-in
                  flat:  { jobs: [...], done: [] } } }
```

## API (tc/home.js, TOPS_HOME)

| Call | Returns or does |
|---|---|
| `repairs(c, {tonight})` | `[{id, area, n, price, done, canBuy, why}]` for the current stage, cheapest first. `[]` when there's no work. |
| `repair(c, id, {tonight})` | One job, one charge. Returns `{ok, charged, job, area, doneUp, condition}`. A second tap charges $0. |
| `condition(c)` | `{done, total, pct, word, line}`. `line` is null when there's no work. |
| `gateOf(c, itemId, slot)` | The job a new purchase waits on, or null. |
| `nextWork(c)` | `{jobs, total}` for the Renovation card. |
| `setRepairArt({shack: {classic: [...], modern: [...]}, ...})` | Engine passes the landed overlays. |
| `fixedArea(c, area)` | Whether an area has no open job. |

`renovate()` now also returns `work: {jobs, total}`.

Catalogue changes (tc/homeitems.js):
- `buy(c, id, {fix: true})` / `buyCosmetic(c, id, {fix: true})` does Fix + buy in one charge.
- Without `fix`, a gated item returns `{ok: false, needsFix, fixPrice, why}`.
- Each item in `view()` carries `fix: {id, n, price}` or null.

## Engine: the UI change

- **A Repairs tab** beside Customise and Renovation. It's the first tab while the stage has open jobs.
  - It lists the job cards (name, price, Fix button) from `repairs()`.
  - On a tap, reframe on the job's area (the existing floor and wall bands; window, ceiling and power use the wall band), play a short dust wipe that removes the overlay, then show "<job> done".
  - On `doneUp`: the "Done up" stamp, plus a before/after pair (the plate with every overlay vs the clean plate) in the house log.
- **The condition line** goes in the property strip: `condition(c).line`.
- **Drawing:** the stage plate, then the overlays of the open jobs (`repairs(c).filter(x => !x.done)`), then the kit. Damage always sits under owned items.
  - The `power` overlay is a dim tint plus a dangling bulb. Lift the tint when it's fixed.
- **Customise:** an item with `fix` shows "<job> first ($X)" and one button, "Fix + buy $total", which calls `buyCosmetic(c, id, {fix: true})`.
- **Renovation card:** under the price, add "Move-in work: N jobs, $X" from `nextWork(c)`.
- **Art:** call `setRepairArt` with the overlays that have landed. Use the path `home_dmg_<stage>_<job>[_<style>].webp`, with no suffix for Classic.

## Director: damage overlays (transparent, same geometry and light as each Classic plate)

**Drawing rules for every overlay:**
- Keep clear of the board, the card wall and the trophy unit.
- Floor damage goes where a rug or oche mat will cover it.
- Every overlay must be obvious before and after at 360 px; if it isn't, the job isn't worth including.
- Later stages show unfinished work (plaster dust, bare fittings, drop sheets), not a trashed house.

**Stage 1, Shack** (6 overlays, heaviest):
1. A rubbish pile: bottles, a busted chair, newspapers, a tyre.
2. Peeling wall patches, a hole punched in the plywood and a water stain.
3. A cracked window pane taped with a bin bag.
4. Two holes in the floorboards with a plank across one.
5. Dangling wires, a bare bulb on flex and a dim tint layer.
6. A hole in the tin roof with a light shaft, plus a drip bucket on the floor.

**Stage 2, Flat** (4 overlays):
1. The last tenant's boxes and a mattress against the wall.
2. Scuffed, marked walls with Blu Tack ghosts.
3. A stained, curled-up carpet.
4. An exposed switch plate, a hanging fluoro and the dim tint.

**Stage 3, Villa** (6 overlays, a character do-up):
1. A skip-worthy pile: old lino, timber offcuts.
2. Old sash windows with cracked panes and flaking paint.
3. Stripped wallpaper and blown plaster.
4. A sagging floor with a level and lifted boards.
5. Old round-pin sockets, a cloth-flex pendant and the dim tint.
6. A ceiling stain with a bucket and a missing ceiling rose.

**Stage 4, Bungalow** (3 overlays, finishing):
1. Builders' mess: a drop sheet, paint tins, a stepladder.
2. Unsanded plaster patches.
3. Bare light fittings (wires capped), a work light on a stand and the dim tint.

**Stages 5–6, after launch** (4 overlays):
- Lifestyle: barn clutter (hay bales, an old trailer), bare barn wiring and a work light.
- Beach: salt-hazed glass and weathered deck boards.

**Moving-boxes art:** not needed. Owned items are never boxed.

**Modern Sports:** overlays come with each Modern plate; until they land, Modern isn't offered on a stage with open jobs. Flat Modern first, with the plate already in the House v2 brief.

**Production order:** Shack overlays first (every new career sees them), then the Flat, Villa and Bungalow. That's 19 overlays for launch.

## Pacing sim

`node tools/pacesim-homeitems.js`, with repairs bought like items (cheapest first; Fix + buy when an item waits on a job). Results:
- **Nobody stalls:** 0 dead ends in all 15 cells (5 profiles x 3 spending styles). The career level at weeks 52, 104 and 200 is the same as before.
- **Renovation timing barely moves** for an average player spending a bit on everything, against House v2 without repairs:

  | Stage | Week, with repairs | Week, House v2 |
  |---|---|---|
  | Villa | 33 | 32 |
  | Bungalow | 44 | 44 |
  | Lifestyle | 115 | 116 |

- **A beginner gets the Flat at week 33** and spends $387 on the house by week 200. The Shack's $150 of work is most of it, and it's the first thing they buy.
