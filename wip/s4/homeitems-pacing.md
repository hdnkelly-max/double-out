# House items: pacing with spending (Career, 30 Nov; ChatGPT economy review P2)

`node tools/pacesim-homeitems.js`: Q&D's harness (S4, 300 careers x 208 weeks, 5 player profiles) with three spending behaviours:

- **reno** (renovation first): buys the next stage whenever it can; items only once fully renovated.
- **bal** (balanced): buys the next stage when it can, otherwise the cheapest new item if it costs no more than 20% of spendable money.
- **cos** (cosmetic-heavy): buys the cheapest new item first, then the stage.

Every purchase keeps the tour reserve.

| profile | mode | flat wk (share) | villa wk (share) | bungalow wk (share) | lifestyle wk (share) | items @52/104/200 | $ on items | dead ends |
|---|---|---|---|---|---|---|---|---|
| beginner | reno | 30 (100%) | 175 (34%) | 167 (20%) | 178 (3%) | 0/0/0 | 0 | 0,0,0,0,0 |
| beginner | bal | 31 (100%) | 167 (31%) | 168 (18%) | - (0%) | 7/8/10 | 267 | 0,0,0,0,0 |
| beginner | cos | 107 (93%) | 169 (11%) | 169 (6%) | - (0%) | 12/14/18 | 822 | 0,0,0,0,0 |
| casual | reno | 7 (100%) | 88 (100%) | 100 (98%) | 125 (66%) | 0/0/0 | 0 | 0,0,0,0,0 |
| casual | bal | 11 (100%) | 85 (100%) | 99 (99%) | 174 (16%) | 10/18/36 | 14202 | 0,0,0,0,0 |
| casual | cos | 44 (100%) | 110 (99%) | 121 (87%) | 176 (4%) | 15/26/39 | 22902 | 0,0,0,0,0 |
| average | reno | 4 (100%) | 30 (100%) | 41 (100%) | 69 (100%) | 0/0/0 | 0 | 0,0,0,0,0 |
| average | bal | 4 (100%) | 33 (100%) | 44 (100%) | 112 (100%) | 22/38/45 | 70702 | 0,0,0,0,0 |
| average | cos | 10 (100%) | 45 (100%) | 63 (100%) | 118 (100%) | 29/41/46 | 88702 | 0,0,0,0,0 |
| good | reno | 2 (100%) | 13 (100%) | 22 (100%) | 59 (100%) | 0/0/0 | 0 | 0,0,0,0,0 |
| good | bal | 2 (100%) | 14 (100%) | 22 (100%) | 64 (100%) | 32/44/49 | 163702 | 0,0,0,0,0 |
| good | cos | 9 (100%) | 22 (100%) | 33 (100%) | 67 (100%) | 36/46/49 | 163702 | 0,0,0,0,0 |
| david | reno | 2 (100%) | 8 (100%) | 12 (100%) | 18 (100%) | 0/0/0 | 0 | 0,0,0,0,0 |
| david | bal | 2 (100%) | 8 (100%) | 13 (100%) | 22 (100%) | 45/49/49 | 163702 | 0,0,0,0,0 |
| david | cos | 6 (100%) | 13 (100%) | 15 (100%) | 29 (100%) | 46/49/49 | 163702 | 0,0,0,0,0 |


## Findings

1. **No dead ends.** Every behaviour and every profile has 0 of 300 careers stuck. The reserve keeps tonight's entry, so spending never strands a career.
2. **Balanced spending barely slows renovation for most players:**
   - flat, villa and bungalow move by 0-8 weeks;
   - the average player's lifestyle block moves from week 69 to 112, because they buy a lot of the $1-9k items first.
3. **Cosmetic-heavy is a real choice with a cost:**
   - a beginner's flat moves from week 30 to 107;
   - an average player's lifestyle block moves from week 69 to 118.

   Players choose it, and nothing breaks.
4. **The gap ChatGPT flagged is real for beginners.** A beginner on balanced spending owns 7 items by week 52, 8 by 104 and 10 by 200. That's about one new thing a year after the first. They sit at the flat (stage 1) for most of the career, and the stage-1 items ($70-300) take a big bite of a Pub/Club income.

   Stronger players buy almost everything by week 104:
   - casual: 36 items by week 200;
   - average: 45;
   - good and David: 49.

## Recommendation

**Not done; it needs Director art and the Producer's OK.** Add one more item per category at stage 0-1 in the $60-150 range, giving 10 more small wins for players who stay at the Pub and Club. Prices of existing items stay locked, as ChatGPT advised.

## Re-run with the 10 approved $60-150 items (Producer 13:07)

| profile | mode | flat wk (share) | villa wk (share) | bungalow wk (share) | lifestyle wk (share) | items @52/104/200 | $ on items | dead ends |
|---|---|---|---|---|---|---|---|---|
| beginner | reno | 30 (100%) | 175 (34%) | 167 (20%) | 178 (3%) | 0/0/0 | 0 | 0,0,0,0,0 |
| beginner | bal | 33 (100%) | 172 (33%) | 169 (17%) | - (0%) | 7/8/11 | 267 | 0,0,0,0,0 |
| beginner | cos | 168 (55%) | 168 (8%) | 172 (5%) | - (0%) | 11/14/19 | 867 | 0,0,0,0,0 |
| casual | reno | 7 (100%) | 88 (100%) | 100 (98%) | 125 (66%) | 0/0/0 | 0 | 0,0,0,0,0 |
| casual | bal | 10 (100%) | 86 (100%) | 101 (99%) | 174 (16%) | 10/20/46 | 15122 | 0,0,0,0,0 |
| casual | cos | 73 (100%) | 115 (99%) | 122 (86%) | 177 (5%) | 16/33/49 | 23822 | 0,0,0,0,0 |
| average | reno | 4 (100%) | 30 (100%) | 41 (100%) | 69 (100%) | 0/0/0 | 0 | 0,0,0,0,0 |
| average | bal | 4 (100%) | 34 (100%) | 45 (100%) | 114 (100%) | 25/48/55 | 71622 | 0,0,0,0,0 |
| average | cos | 28 (100%) | 51 (100%) | 64 (100%) | 118 (100%) | 36/51/56 | 89622 | 0,0,0,0,0 |
| good | reno | 2 (100%) | 13 (100%) | 22 (100%) | 59 (100%) | 0/0/0 | 0 | 0,0,0,0,0 |
| good | bal | 2 (100%) | 14 (100%) | 23 (100%) | 64 (100%) | 41/54/59 | 164622 | 0,0,0,0,0 |
| good | cos | 11 (100%) | 23 (100%) | 34 (100%) | 68 (100%) | 45/56/59 | 164622 | 0,0,0,0,0 |
| david | reno | 2 (100%) | 8 (100%) | 12 (100%) | 18 (100%) | 0/0/0 | 0 | 0,0,0,0,0 |
| david | bal | 2 (100%) | 9 (100%) | 13 (100%) | 22 (100%) | 55/59/59 | 164622 | 0,0,0,0,0 |
| david | cos | 8 (100%) | 13 (100%) | 15 (100%) | 30 (100%) | 56/59/59 | 164622 | 0,0,0,0,0 |


**Result:**

| Profile | Items by week 104, balanced spending |
|---|---|
| Casual | 18 → 20 |
| Average | 38 → 48 |
| Good | 44 → 54 |

- The new items land where intended for casual to good players.
- A beginner on balanced spending is unchanged: 8 items by week 104, 11 by week 200. A beginner's spare money rarely reaches 5x an item's price, which is what the sim's 20% rule needs.
- Cosmetic-heavy beginners now take longer to buy the flat (week 168, 55% of them), because there's more to tempt them in the shack.
- There are still no dead ends anywhere.
- To reach beginners, use the game itself rather than more items: a first-week "pick a free item" from the shack set, or a weekly cheap-item spotlight. Not done; it needs the Producer's call.

## Re-run 30 Nov 16:15 (Producer 15:26): the house items as on sale today + the 10 cheap items, with the career level added
Same harness (`node tools/pacesim-homeitems.js`, 300 careers × 208 weeks × 3 spending styles × 5 profiles). Every item is treated as buyable (art or not), so this is the most spending can bite.
- **No one stalls.** 0 dead ends in all 15 cells, and the **career level at weeks 52/104/200 is identical whatever the spending style** (beginner 2/3/3, casual 3/6/6, average/good/David 6/6/6). House items come out of money above the tour reserve, so they never slow the career.
- **House stages:** cosmetic-first spenders reach each stage later, by their own choice. The one to watch is **beginners who buy items first**: 55% have the flat by week 168, against 100% by week 30 if they renovate first. That's a choice, not a stall: every one of them can still enter tonight and keep playing. If Hayden wants it, the hub could nudge a beginner toward the next stage once they own 5+ items and still live in the shack.
- **Items owned @104 (balanced):** beginner 8, casual 20, average 48, good 54, David 59 (the catalogue holds 63 sellable items).
