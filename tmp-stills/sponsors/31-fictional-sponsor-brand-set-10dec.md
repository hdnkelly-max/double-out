# 31 Fictional sponsor brand set (Director, 10 Dec 2026, TOPS 7)

Order: TOPS 0 22:03 NZ item 4. Ten invented brands with marks, wordmarks and colours, for the venue boards (doc 30), the shirt and kit, the shop and the weekly retainer system (doc 154 decision 5). Branch `tmp-stills-10dec-roster`, folder `tmp-stills/sponsors/`.

Files: `sponsor_sheet.png` (all ten), `svg/brand_<slug>.svg` (lockup), `svg/mark_<slug>.svg` (mark only), `marks_small.png` (48 and 24 px test), `brands.json` (data), `gen.py` (regenerates everything). Wordmarks are outlined paths, so the SVGs need no fonts. v2 uses eight type identities (Bebas, Barlow Condensed, Montserrat, Alfa Slab One, Rajdhani, Oswald, Archivo Black, Inter, Playfair Display, Josefin Sans) after ChatGPT said v1 looked like one designer's afternoon.

## Rules I set
1. Credible, not comic. Each mark is one flat shape plus one accent, readable at 24 px. No gradients, no gloss (ChatGPT audit: concept art was too ornate).
2. Each brand owns one colour world and no two share one: ice navy, gunmetal-orange, teal, kauri green-cream, violet, sienna, ocean-sand, lime-black, platinum-black, rose-aubergine.
3. Never use the TOPS semantic colours as a brand primary. No brand uses TOPS red #E2232A, and none uses gold #F2C14E, because gold means real prestige in the game (doc 153). Crown Precision, the top sponsor, is platinum silver for that reason.
4. Sector words are real darts or Kiwi pub-and-trade life, so the set reads as the world around the sport.

## The set
| Brand | Sector | Mark | Colours | Unlocks (tier) | Where it shows |
|---|---|---|---|---|---|
| Kauri Brewing Co | beer | tree rings, doubles as a target | #2E7A52 on #EADFBE | 0 Kauri Arms | bar sign, chalk fixtures, club banner |
| Westline Electrical | electrical trade | bolt in a ring | #6D4AFF on #F4F2FF | 1 Club | first local trade board, club wall |
| Northline Darts | premium darts | north arrow over a line | #BFE3F5 on #0F2342 | 2 Opens | title board at the Opens, shop board |
| Flightcraft | flights and shafts | kite flight with two stripes | #19B3A6 on #0C2F2C | 2 Opens | club and regional boards, shop |
| Tungsten Works | barrels | hex with a W | #FF7A1A on #2B2F36 | 3 DPNZ | stage skirt, barrel shop |
| Summit Tools | tools | two peaks, snow cap | #B4532A on #D9D2C5 | 3 DPNZ | Tour lane barrier |
| Pacific Freight | shipping | stacked containers over a wave | #1B5E8A on #E8D9B0 | 4 Tour | Trans-Tasman travel and freight |
| Meridian Sportswear | apparel | circle with a meridian arc | #C6F135 on #111111 | 4 Tour | player shirt sponsor, kit shop |
| Halyard Marine | boats | sail and wave | #C86B85 on #2A2327 | 5 Pro Tour | bay boards at Wigan |
| Crown Precision | precision darts | crown over a bar | #C9CED6 on #16181D | 6 Palace | Palace title board, TV ring |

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
