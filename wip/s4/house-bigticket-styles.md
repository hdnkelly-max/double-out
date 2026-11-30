# House v2: statement pieces, two renovation styles, prices by what you see (Career, 30 Nov, final after the ChatGPT debate)

Hayden, playtesting 4.56: "Some of the upgrades are small and aren't exciting, the renovations are too limited too. I'd like a few options at each level."

**Debate:** ChatGPT, "Debate House Design", scored my first draft 7.6 REVISE.

Taken from it:
- two styles across all six paid stages instead of three styles at stages 2–4: the same six plates, and nobody loses their style at the Lifestyle house;
- 2 new slots, not 4;
- styles owned for good;
- a capped style fee;
- prices by visible impact;
- a Mansion-only centrepiece;
- an art priority list.

Where I disagreed:
- the beer fridge stays a statement piece at $200, not $150;
- the third style isn't dropped, it's deferred until after a playtest, and the data shape already allows it.

ChatGPT's projected score for this version: 9.0. The prices below were then checked with the pacing sim (see the end).

## Prices: by what the player sees, not real-world cost

A **good night** is the net gain from one strong finish at the level a player usually has when that stage opens:

| Stage | Price | Usual level | Good night | Tour reserve (kept) |
|---|---|---|---|---|
| 1 Shack | free | Pub | $30–160 | $10 |
| 2 Flat | $60 | Pub → Club | $20–380 | $60 |
| 3 Villa | $700 | Club → Opens | $60–300 | $160 |
| 4 Bungalow | $2,500 | Opens → DPNZ | $250–800 | $360 |
| 5 Lifestyle | $20,000 | DPNZ → Tour | $2,000–4,600 | $1,140 |
| 6 Beach | $100,000 | Tour → Palace | $2,600–8,000 | $800 |
| 7 Mansion | $250,000 | Palace | $2,600–8,000+ | $800 |

| Kind | Costs | Examples |
|---|---|---|
| Finishing touch | 0.5–1 good night | plants, frames, paint, small decor |
| Noticeable upgrade | 1–2 good nights | boards, surrounds, lights, rugs, oche mats |
| Statement piece | 3–6 good nights | the big-ticket items below, the premium trophy cabinet, the stage oche |

## (A) Statement pieces: 13 (12 + one Mansion-only), each in a clear slot

There are two new floor slots, so the room stays composed and the board, cards and trophies are never covered:
- **entertainment**: floor, front left, beside the oche;
- **furniture**: floor, back right, under the trophy unit's side.

The wall pieces go in the existing **deco** slot. The cabinet and the stage oche upgrade their own slots.

**Room grows with the house:**
- the Flat gets the entertainment slot;
- the Villa adds the furniture slot;
- the Mansion gets an exclusive centrepiece.

| Item (id) | Slot | Opens at | Price | Art priority |
|---|---|---|---|---|
| Arcade cabinet (`bt_arcade`) | entertainment | 2 Flat | $300 | **P0** (the first exciting buy) |
| Beer fridge (`bt_fridge`) | furniture* | 2 Flat | $200 | P1 |
| Leather couch (`bt_couch`) | furniture | 3 Villa | $600 | P1 |
| Pool table (`bt_pool`) | entertainment | 3 Villa | $1,200 | **P0** |
| Jukebox (`bt_jukebox`) | entertainment | 3 Villa | $800 | P2 |
| Big TV showing darts (`bt_tv`) | deco | 4 Bungalow | $1,500 | **P0** |
| Neon wall (`bt_neon`) | deco | 4 Bungalow | $900 | P2 |
| Pinball machine (`bt_pinball`) | entertainment | 4 Bungalow | $2,000 | P2 (an alternative to the pool table, not an upgrade) |
| Home bar with taps (`bt_bar`) | furniture | 5 Lifestyle | $10,000 | **P0** |
| Floor-to-ceiling trophy cabinet (`bt_cabinet`) | trophy | 5 Lifestyle | $12,000 | **P0** (shows your real trophies) |
| Video wall (`bt_videowall`) | deco | 6 Beach | $22,000 | P2 |
| Pro stage oche with lights (`bt_stage`) | oche | 6 Beach | $35,000 | **P0** (replaces oc_stage) |
| Private championship stage (`bt_champstage`) | oche | 7 Mansion only | $60,000 | P1 (the Mansion's own) |

\* The beer fridge is the one furniture piece that fits the Flat. Director gives the Flat a small furniture anchor (the back corner, fridge-sized); the full furniture anchor comes with the Villa.

None of these touch a throw. Money buys looks.

## (B) Renovation styles: two at every paid stage

- **Classic Kiwi** (today's plates): timber, warm light, character.
- **Modern Sports**: dark surfaces, concrete and steel, sports lighting, a broadcast feel.
- **The shack** has one style. Everyone starts there; picking a style is the reward for the first renovation.

**Art:** one new plate and one paint mask per paid stage = 6 plates. Each Modern plate keeps its stage's geometry, so the slot anchors, hotspots and shadows in `house_slots.json` stay shared.

**Order:** the Flat first, to prove the geometry, masks, lighting and phone crop, then the Villa through the Mansion. A third style only after a playtest.

**The rules:**
- **Renovating:** pick the style for the new stage at the same price. Each available style is previewed free (NOW vs NEXT).
- **Owning a style:** your first renovation's style is yours for good. It carries to every later stage you renovate.
- **A second style:** a one-time fee of **10% of the current stage's price, capped at $5,000**:

  | Stage | Fee |
  |---|---|
  | Flat | $6 |
  | Villa | $70 |
  | Bungalow | $250 |
  | Lifestyle | $2,000 |
  | Beach and Mansion | $5,000 |

  Then switch between owned styles free, at any stage that has the art. The fee is about choice, not a money sink.
- **Missing art:** a style is never offered where its art isn't in yet. No paying for Modern and getting Classic. Your preference stays in the save and applies when the art lands; you're never charged twice.

**Save shape** (career().home, one writer: Career; migration-safe and cloud-safe):

```js
home: { tier, stage, items, log, owned[], equipped{slot:id},
        style: 'classic' | 'modern',     // what you want your rooms to be
        styles: ['classic', 'modern'] }  // styles you own (any stage, for good)
```

- **Old saves:** `style` = 'classic', `styles` = ['classic'].
- **The room drawn:** `style` if that stage has its art, else Classic. Engine reads `TOPS_HOME.styleOf(c)`.

**Career's API (tc/home.js):**
- `renovate(c, {tonight, style})`: one stage, one charge (the stage price). A style you don't own costs its fee on top, in the same charge.
- `buyStyle(c, style)`: the one-time fee; the reserve and tonight's entry are kept; fails closed.
- `setStyle(c, style)`: free, owned styles only.
- `styles(c)`: `[{id, name, owned, fee, art, on}]` for the current stage.
- `setStyleArt({'<stage id>': ['classic', 'modern']})`: Engine passes which plates have landed.

## (C) Small items repriced by impact

The rule: finishing touches cost 0.5–1 good night, noticeable upgrades 1–2.

| Item | Stage | Was | Now |
|---|---|---|---|
| Big monstera | 2 | $600 | $150 |
| Midnight navy paint | 2 | $200 | $90 |
| Neon bullseye | 2 | $300 | $180 |
| Walnut case | 2 | $230 | $160 |
| Heritage oak surround | 2 | $240 | $180 |
| Pro tournament board | 2 | $450 | $220 |
| Brass oche plate | 1 | $80 | $60 |
| Kiwi fern | 2 | $150 | $90 |
| Statement palm | 4 | $5,000 | $600 |
| Heritage rug | 4 | $1,800 | $800 |
| Black walnut surround | 4 | $6,500 | $1,200 |
| Brushed gold frames | 4 | $2,900 | $900 |
| Shadow-free halo light | 4 | $2,600 | $1,100 |
| Championship board | 5 | $18,000 | $4,000 |
| Bullseye rug | 5 | $15,000 | $3,500 |
| Champion frames | 6 | $20,000 | $5,000 |
| Chandelier | 7 | $100,000 | $25,000 (a statement piece at the Mansion) |

## Engine: the UI change

- **Slots:** two new kit slots, `entertainment` and `furniture`, in the Customise sheet's groups (Living: Entertainment / Furniture). They're drawn from Director's per-stage anchors, with contact shadows. Each new slot is shown only on stages whose anchors include it.
- **The Renovation tab:**
  - the next stage shows one card per style with its art: picture, name, "Yours" or the style fee, and the price;
  - picking one and tapping Renovate calls `TOPS_HOME.renovate(c, {style})`;
  - below, **Your style** lists owned styles (free to switch: `setStyle`) and any other style with art for this stage (its fee: `buyStyle`).
- **The plate:** `home_int_<stage>_<style>.webp` when `styleOf(c)` is not Classic, else today's plate. Pass the landed plates to `setStyleArt`.

## Director: art briefs (in this order)

1. **Modern Sports, the Flat**: the same plot, camera and geometry as `home_int_flat`. Dark charcoal walls and polished concrete floor; black steel trim and an LED strip at the ceiling line; a broadcast-blue accent wall behind the board; the window kept. Plus a paint mask.
2. **P0 statement pieces**, as transparent overlays in the room's light (from the left), each with a contact-shadow footprint:
   - arcade cabinet (retro darts-themed art on the side, no logos);
   - pool table (green baize, timber frame);
   - big TV showing a darts match (a generic broadcast frame, no real logos or players);
   - home bar with taps (a timber or steel counter, 3 taps, a back shelf);
   - floor-to-ceiling trophy cabinet (glass, lit, with empty shelves: the game fills it with the player's real trophies);
   - pro stage oche (a raised black stage, an LED edge, two light stands).
3. **Modern Sports for the Villa, Bungalow, Lifestyle, Beach and Mansion**, then the **P1** pieces:
   - beer fridge (glass door, lit, cans inside, no brands);
   - leather couch (brown chesterfield);
   - private championship stage (a Mansion-sized walk-on stage with a truss and a stage-ring board).
4. **The P2 pieces:** jukebox, pinball (a darts theme, no logos), neon wall (a TOPS-style bullseye in lime and red, no text), video wall.
5. **Anchors:** per stage, an `entertainment` anchor from the Flat (front-left floor, clear of the board's sightline and the oche line) and a `furniture` anchor from the Villa (back-right floor, never in front of the card wall or the trophy unit), in `house_slots.json`. At the Flat, the fridge sits at the entertainment anchor's back corner.

## Checked with the pacing sim

`node tools/pacesim-homeitems.js`: 300 careers × 208 weeks; every item buyable, including the 13 statement pieces; the new prices.

- **Nobody stalls.** 0 dead ends in all 15 cells, and the career level at weeks 52/104/200 is identical for every spending style (beginner 2/3/3, casual 3/6/6, average/good/David 6/6/6).
- **Renovations aren't starved (ChatGPT's worry).** For an average player, balanced spending reaches the Villa at week 32 (30 when renovating first) and the Bungalow at week 44 (41). The Lifestyle house, at $20,000, is where spenders wait: week 116 vs 69. It was the same before the statement pieces, so they don't cause it.
- **Owned by week 104** (balanced): beginner 8, casual 19, average 57, good 65, David 70 of 75 sellable items.

(The style picker isn't in the sim. A style is free on your first pick, and at most $5,000 for a second one.)
