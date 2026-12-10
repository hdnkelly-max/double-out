# 31 Fictional sponsor brand set (Director, 10 Dec 2026, TOPS 7)

Order: TOPS 0 22:03 NZ item 4. Ten invented brands with marks, wordmarks and colours, for the venue boards (doc 30), the shirt and kit, the shop and the weekly retainer system (doc 154 decision 5). Branch `tmp-stills-10dec-roster`, folder `tmp-stills/sponsors/`.

Files: `sponsor_sheet.png` (all ten), `svg/brand_<key>.svg` (lockup), `svg/mark_<key>.svg` (mark only), `marks_small.png` (48 and 24 px test), `brands.json` (data), `gen.py` (regenerates everything). Wordmarks are outlined paths, so the SVGs need no fonts. v2 uses eight type identities (Bebas, Barlow Condensed, Montserrat, Alfa Slab One, Rajdhani, Oswald, Archivo Black, Inter, Playfair Display, Josefin Sans) after ChatGPT said v1 looked like one designer's afternoon.

## Rules I set
1. Credible, not comic. Each mark is one flat shape plus one accent, readable at 24 px. No gradients, no gloss (ChatGPT audit: concept art was too ornate).
2. Each brand owns one colour world and no two share one: ice navy, gunmetal-orange, teal, kauri green-cream, violet, sienna, ocean-sand, lime-black, platinum-black, rose-aubergine.
3. Never use the TOPS semantic colours as a brand primary. No brand uses TOPS red #E2232A, and none uses gold #F2C14E, because gold means real prestige in the game (doc 153). Crown Precision, the top sponsor, is platinum silver for that reason.
4. Sector words are real darts or Kiwi pub-and-trade life, so the set reads as the world around the sport.

## The set (v3, 10 Dec 22:35 decision by TOPS 0)
Names are PLACEHOLDERS until a real trademark search. Code must use the brand `key`, never the name. The six names ChatGPT found as real businesses are replaced with the coined names from the list below; the other four stay.

| Key | Placeholder name | Sector | Colours | Unlocks (tier) | Where it shows |
|---|---|---|---|---|---|
| `brew` | Kauri Brewing Co | beer | #2E7A52 on #EADFBE | 0 | the pub brand: Kauri Arms bar sign, club banner |
| `electric` | Voltmere Electrical | electrical trade | #6D4AFF on #F4F2FF | 1 | first local trade sponsor, club wall board |
| `darts_premium` | Northline Darts | premium darts | #BFE3F5 on #0F2342 | 2 | title sponsor of the Opens and the equipment shop board |
| `flights` | Vanewright | flights and shafts | #19B3A6 on #0C2F2C | 2 | flights supplier, club and regional boards |
| `barrels` | Tungsten Works | barrels and metal | #FF7A1A on #2B2F36 | 3 | barrel supplier, DPNZ stage skirt |
| `tools` | Ridgeback Tools | tools | #B4532A on #D9D2C5 | 3 | tool trade sponsor, Tour lane barrier |
| `freight` | Tidewater Freight | shipping and logistics | #1B5E8A on #E8D9B0 | 4 | Trans-Tasman travel sponsor, flights and freight sponsor |
| `apparel` | Parallel Sportswear | apparel | #C6F135 on #111111 | 4 | shirt sponsor, the kit shop and the player shirt |
| `marine` | Lanyard Marine | boats and marine | #C86B85 on #2A2327 | 5 | Pro Tour bay board |
| `precision` | Crown Precision | precision darts | #C9CED6 on #16181D | 6 | Palace title sponsor (silver, not gold: gold stays TOPS prestige) |

Tier numbers line up with the venue spec (doc 30). The retainer amounts and the unlock rules belong to Engine; I only say where a brand can appear.

## Checks done
- All ten marks render at 48 and 24 px (`marks_small.png`). All read at 24 px. Halyard's sail is the weakest, its wave line thins out.
- All ten lockups render on their own background colour in the sheet.

## ChatGPT review (10 Dec, chat 6b1a6f7a-...): 7.5/10, SHIP WITH CHANGES; names HOLD
- Artwork: strongest Kauri (9), Crown and Tungsten (8.5). Weakest Meridian (6.5, lime too aggressive). Worst problem was one shared typographic hand. FIXED in v2 (eight type identities, `sponsor_sheet.png`).
- Meridian lime stays on advertising surfaces only: never in navigation, buttons or gameplay controls.
- Name risk as ChatGPT reported it from its own web check (treat as preliminary, not clearance): HIGH Flightcraft (a UK darts company of that name), Summit Tools (NZ tool supplier), Westline Electrical (AU electrician), Pacific Freight (Auckland freight business), Meridian Sportswear, Halyard Marine. MEDIUM Crown Precision, Kauri Brewing Co, Tungsten Works. Northline Darts: no obvious match. DECISION: HOLD all names, keep the artwork.
- Replacement names to try (coined, equally unchecked): Flightcraft to Vanewright, Summit Tools to Ridgeback Tools, Westline Electrical to Voltmere Electrical, Pacific Freight to Tidewater Freight, Meridian Sportswear to Parallel Sportswear, Halyard Marine to Lanyard Marine, Crown Precision to Regent Precision, Kauri Brewing Co to Puriri Brewing Co, Tungsten Works to Ballast Works. Each must be searched (IPONZ, Companies Office, web) before use. Marks need no change, only the lockup text: edit `brands.json`, run `gen.py`.

## Known problems and open calls
- NAMES ARE NOT CLEARED. I ran three web searches and they returned nothing useful for or against these names, which is not clearance. Most are generic words, so collisions with real NZ and AU businesses are likely. I noticed "Halyard" already names a yachting distributor, "Crown" is a heavily used mark, and Meridian is a big NZ energy brand in another sector. Someone needs to run an IPONZ and Companies Office search before anything ships. The brand data is one file, so a rename is cheap.
- Pacific Freight's navy bands vanish on a dark ground. It needs a reversed version (sand mark on navy) if a board is dark. Not drawn yet.
- Kauri's tree-ring mark looks like a dartboard. I like that for a pub brand, but it could fight the real board in a close-up. Check on a venue plate.
- No retainer numbers, no contract copy, no hover or motion. No physical board textures yet: the next step is to drop these lockups onto the venue plates as flat boards in perspective.
- Wordmark and lockup are not a full identity: no clear-space rule, no one-colour version.

## v3 change log
- Keys are now role-based and stable: darts_premium, barrels, flights, brew, electric, tools, freight, apparel, precision, marine. SVG files use them.
- Renamed: Flightcraft to Vanewright, Summit Tools to Ridgeback Tools, Westline Electrical to Voltmere Electrical, Pacific Freight to Tidewater Freight, Meridian Sportswear to Parallel Sportswear, Halyard Marine to Lanyard Marine. Kept: Northline Darts, Tungsten Works, Kauri Brewing Co, Crown Precision (ChatGPT rated Crown, Kauri and Tungsten medium risk). None of the new names are searched.

## v4 (11 Dec): five darts-sector brands added (TOPS 0 order 01:31 NZ, from Engine doc 157)
Why: Engine sponsors Shot, Harrows, Red Dragon, Unicorn, Bull's, Target, Winmau and Target Signature are real dart brands with no logo, and apparel, freight and marine do not fit tiers 4 and 5 as darts sponsors. Five new invented brands, same style and rules as above (flat mark plus one accent, readable at 24 px, no TOPS red, no gold, own colour world). Names are PLACEHOLDERS, unsearched, code uses the key.

| Key | Placeholder name | Sector | Colours | Tier | Role |
|---|---|---|---|---|---|
| `darts_mono` | Oxbow Darts | steel-tip barrels and sets | #F1ECE2 on #15151A | 4 | set sponsor, Unicorn slot. The only monochrome brand |
| `boards` | Tarnwick Boards | bristle and electronic boards | #D6409F on #1A1020 | 4 | board sponsor, Bull's slot |
| `darts_pro` | Skerry Darts | pro-grade barrels and flights | #9BAA5E on #1D2216 | 5 | barrel sponsor, Target slot |
| `cases` | Corvane Cases | cases, wallets and kit | #7C93A8 on #E6EAEE | 5 | second tier 5 sponsor, Winmau slot. Light ground |
| `darts_spare` | Larkhill Darts | all-round darts | #2F6BFF on #0A0E1F | 4 or 5 | SPARE, unassigned |

### Proposed engine id to key map (replaces the doc 157 forced matches)
| Tier | Engine id | Key |
|---|---|---|
| 2 | `shot` | `darts_premium` |
| 3 | `harrows` | `barrels` |
| 3 | `reddragon` | `flights` |
| 4 | `unicorn` | `darts_mono` |
| 4 | `bulls` | `boards` |
| 5 | `target` | `darts_pro` |
| 5 | `winmau` | `cases` |
| 6 | `targetpro` | `precision` |
Fictional engine sponsors with art stay as they are. `apparel`, `freight` and `marine` leave the sponsor list and stay as venue boards and the player shirt (doc 30), which is what they fit. `brew`, `electric`, `tools` are venue only. `darts_spare` is free for a tier 4 or 5 swap.

Files: `sponsor_sheet_v4.png` (all 15), `sheet_new5.png`, `marks_small_new5.png` (48 and 24 px), `svg/brand_<key>.svg`, `svg/mark_<key>.svg`, `brands.json`, `gen.py`.

### ChatGPT review (11 Dec, chat 6b1a9f34-...): 8.4/10 for the five
Oxbow 9.2 SHIP, Skerry 9.0 SHIP, Corvane 8.4 SHIP, Tarnwick 8.2 FIX, Larkhill 7.6 FIX. Visual resemblance to real dart brands: low for all except Tarnwick (moderate to Target and Bull's through bullseye imagery) and Larkhill (mild Harrows through arrow and naming). Not trademark clearance.
Fixes applied exactly as asked, not re-rated: Oxbow centre bar lightened; Tarnwick ring cut to eight thick segments with the inner ring dropped (also removes the clash with Kauri's rings); Skerry bottom strokes thickened; Corvane briefcase replaced by a rounded wallet; Larkhill arrow replaced by an angular L, which also ends the Northline clash.
Open: Tarnwick still carries a board-ring idea, so keep it off any surface that shows a real board. The fifteen names are unsearched.

## Update 11 Dec 03:10: reversed Tidewater lockup, board checks
- Reversed Tidewater Freight drawn: sand bars and wordmark on navy `#10384F`, wave line light ocean `#5E9EC4`. Files `svg/brand_freight_rev.svg` and `svg/mark_freight_rev.svg`, preview `tidewater_reversed.png`. Use it on any dark board.
- Bug fixed in the normal Tidewater lockup: the wave line was sand on a sand ground, so it never showed. It is now `#5E9EC4` in `gen.py` and both SVGs.
- Boards on the venue plates: Voltmere (tier 1), Northline and Vanewright (2), Tungsten, Northline, Ridgeback (3), Tidewater, Parallel, Oxbow, Tarnwick (4), Skerry, Corvane, Lanyard (5), Crown (6). All drawn by ChatGPT into the plates from the brand colours, text legible at 390 px. See doc 30 update.
- The Club plate and Pro Tour crowd items from the earlier list are the tier 1 and tier 5 plates in doc 30, now done.
