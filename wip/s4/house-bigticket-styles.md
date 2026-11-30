# House v2: big-ticket items, renovation styles, fairer small prices (Career, 30 Nov, draft for the ChatGPT debate)

Hayden, playtesting 4.56: "Some of the upgrades are small and aren't exciting, the renovations are too limited too. I'd like a few options at each level."

## What a player can spend: a "good night" by level

A good night is the net gain from one strong finish at the level a player usually sits at by that stage (from the pacing sim). It's what the prices are measured against.

| Stage | Price | Usual level then | Tour reserve | A good night nets |
|---|---|---|---|---|
| 1 Shack | free | Pub | $10 | $30 (win a league night) to $160 (Kauri Cup) |
| 2 Flat | $60 | Pub → Club | $60 | $20–70 (club night semi/final) to $380 (Waitākere Open final) |
| 3 Villa | $700 | Club → Opens | $160 | $60–300 (an Open semi/final) |
| 4 Bungalow | $2,500 | Opens → DPNZ | $360 | $250–800 (a DPNZ semi/final) |
| 5 Lifestyle | $20,000 | DPNZ → Tour | $1,140 | $2,000–4,600 (a Players Championship semi/final) |
| 6 Beach | $100,000 | Tour → Palace | $800 | $2,600–8,000 (a Floor event semi to a Premier League final) |
| 7 Mansion | $250,000 | Palace | $800 | as stage 6, plus the majors |

**The rule:**
- Small items cost 0.5–2 good nights at the level a player usually has by then.
- Big-ticket items cost 3–6 good nights.
- The tour reserve and tonight's entry always stay (unchanged).

## (A) Big-ticket items: 12, each in its own clear slot, each visibly changes the room

Four new slots. Each has one anchor per stage, shared by every style of that stage. The rest reuse existing slots.

| Slot (new = ★) | Where in the room | Items (stage it opens · price) |
|---|---|---|
| ★ games | floor, left of the oche | Arcade cabinet (2 · $450) · Pool table (3 · $1,800) · Pinball machine (4 · $3,800) |
| ★ bar | back corner | Beer fridge (2 · $250) · Jukebox (3 · $1,200) · Home bar with taps (5 · $12,000) |
| ★ lounge | floor, right | Leather couch (3 · $900) |
| ★ screen | wall above the lounge | Big TV showing darts (4 · $3,200) · Video wall (6 · $28,000) |
| deco (existing) | wall | Neon wall (4 · $2,400) |
| trophy (existing) | the trophy unit | Floor-to-ceiling trophy cabinet (5 · $15,000) |
| oche (existing) | the oche | Pro stage oche with lights (6 · $35,000); replaces oc_stage ($25,000, no art) |

- **Small spaces:** a slot that's empty, or has no room at the shack, simply isn't offered there. The shack gets no big-ticket items; they start at the flat.
- **Spending power only:** no stats, no bonuses, nothing a throw reads. Money buys looks.

## (B) Renovation styles: three per stage, same plot and camera

- **Styles:**
  - **Classic** (Kiwi bach: timber, warm, the current look);
  - **Modern** (white, concrete, black steel, LED);
  - **Sports bar** (dark wood, brick, team colours, neon).
- **At launch:** stages 2–4 get all three styles. That's 6 new plates, because Classic is today's plate. The shack has one style: everyone starts there, and choosing a style is the reward for the first renovation.
  Stages 5–7 keep Classic at launch; their Modern and Sports bar plates follow in a later release.
- **The cost of a style plate stays small:** each style of a stage keeps the same geometry. Only surfaces and architectural details change, so the slot anchors, hotspots and shadows in `house_slots.json` stay shared per stage. Director draws one plate and one paint mask per style.
- **How it plays:**
  - **Renovating:** the Renovation tab shows the next stage as three style cards, NOW vs NEXT for each, at the same price. The player picks one and renovates.
  - **Restyling later:** a style already owned at this stage is free to switch back to. A new style costs **30% of the stage's price** (min $25):
    - Flat $25; Villa $210; Bungalow $750;
    - Lifestyle $6,000; Beach $30,000; Mansion $75,000.
    - It's a choice, not a tax: renovating again keeps your items and your style.
  - **Items carry over** between styles and stages, same as now.

**Save shape** (career().home; migration-safe, cloud-safe; one writer, Career):

```js
home: { stage, tier, items, log, owned[], equipped{slot:id},
        style: 'classic' | 'modern' | 'sports',   // the current stage's style
        styles: { '<tier>': ['classic', 'modern', ...] } }   // styles owned per stage (free to switch back)
```

- **Old saves:** no `style` reads as `'classic'`, owned at the current tier.
- **A stage without that style's art yet:** draw Classic and keep the player's choice. When the art lands, their room changes to the style they picked, at no extra cost.

**Career's API:**
- `TOPS_HOME.renovate(c, {tonight, style})`: one stage, one charge, sets the style.
- `TOPS_HOME.restyle(c, style)`: free if owned, else 30% of the stage price. Reserve kept; fails closed.
- `TOPS_HOME.styles(c)`: `[{id, name, owned, fee, art}]` for the current stage.

## (C) Small items: repriced so early choices are reachable

| Item | Stage | Was | New | Why |
|---|---|---|---|---|
| Big monstera | 2 | $600 | $180 | Hayden's example: at the Opens with $147 to spend it needed $453 more, next to a $70 rug |
| Midnight navy paint | 2 | $200 | $120 | in line with the other stage-2 paints |
| Neon bullseye | 2 | $300 | $220 | |
| Walnut case | 2 | $230 | $180 | |
| Heritage oak surround | 2 | $240 | $190 | |
| Pro tournament board | 2 | $450 | $260 | |
| Statement palm | 4 | $5,000 | $1,200 | a plant |
| Heritage rug | 4 | $1,800 | $1,200 | |
| Black walnut surround | 4 | $6,500 | $2,400 | |
| Bullseye rug | 5 | $15,000 | $4,500 | |
| Championship board | 5 | $18,000 | $6,000 | |
| Champion frames | 6 | $20,000 | $9,000 | |
| Chandelier | 7 | $100,000 | $45,000 | |

The rule after repricing: no small item costs more than 2 good nights at the level a player usually has when that stage opens.
