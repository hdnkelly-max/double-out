# 30 Venue tier progression spec (Director, 10 Dec 2026, TOPS 7)

Order: TOPS 0 22:03 NZ item 3. Evidence = real 390x844 match captures for each tier through `beginMatch({tier})` (`venue_ladder_390.png`, `venue_aiming_390.png`, `G0..G6_02_aiming.png`) and the hub capture for each tier (hub never changes, see below). Branch `tmp-stills-10dec-roster`, folder `tmp-stills/venues/`.

Tier map used by the game (`TIERS` 0 to 6) against the names in doc 153: Kauri Arms = 0, Club = 1, Opens = Regional = 2, DPNZ = 3, Tour = Trans-Tasman = 4, Pro Tour = Wigan = 5, Palace = Alexandra Palace = 6.

## Which tiers already differ in the plates (honest read of the captures)
| Tier | Plate today | Differs enough? |
|---|---|---|
| 0 Kauri Arms | warm amber pub, wood tables, candle lamps, seated punters, stained board | Yes. The strongest identity we have. |
| 1 Club | same pub family as tier 0: same table-and-chair room, cooler, blue-shirt punters, shuttered windows | NO. Reads as Kauri Arms with a filter. Weakest step in the ladder. |
| 2 Opens (Regional) | function hall: red stage curtain, plant, red barriers, framed notices, standing crowd | Yes, distinct architecture. |
| 3 DPNZ | dark stage: lighting truss, spot pools, purple haze, near-empty seats | Yes. Reads "event", but crowd is thin. |
| 4 Tour (Trans-Tasman) | walk-on lane: green and gold flags, pyro sparks, dense crowd either side | Yes, strongest colour identity after Kauri. |
| 5 Pro Tour (Wigan) | practice floor, rows of numbered boards, blue-violet, no crowd | Yes architecturally, but no crowd and no sponsors, so it reads quieter than DPNZ. Progression dips here. |
| 6 Palace | huge crowd, pyro, flags, purple and gold, stage board in the distance | Yes. Right payoff. |

Other things that are NOT different today:
- The house hub (Tui Shed) is identical at every tier (six hub captures `C01..C06` match). The room never reflects career progress. That is the hub plan (doc 154 L1) and not a venue job.
- Mean light is flat. I measured the plate band beside the figure on each capture: mean luminance 85 to 108 on a 0 to 255 scale for all seven, and the 95th percentile 196 to 219. The venues change hue and content, not brightness or temperature, so the ladder does not feel like getting brighter and bigger.
- The thrower is lit the same everywhere (doc 27's mismatch problem), so no venue sits the player in its light.
- Scoreboard headers already carry the tier (plain "PUB LEAGUE", "CLUB SINGLES", red tag for Regional and DPNZ, silver tag for Trans-Tasman, thin red for Pro Tour, gold hairline for the World Championship). That ladder works. Keep it.

## One-page spec: what must differ at each step
Rule: each step up changes at least three of the four axes, and nothing goes backward.

Axes: A architecture (room scale and structure), L light (temperature and contrast), C crowd (density and behaviour), S sponsor boards and graphics.

| Tier | A architecture | L light | C crowd | S sponsor boards and graphics |
|---|---|---|---|---|
| 0 Kauri Arms | low timber pub, one oche, mismatched tables | 2700K tungsten, warm pools, deep shadow | 10 to 20 seated, locals, pints | none; hand-painted Kauri Brewing sign, hand-written chalk fixtures |
| 1 Club | RSA hall: lino floor, honours boards, trestle and stacking chairs, a bar hatch | 3000K fluorescent over tungsten, flatter, brighter | 20 to 30, seated plus bar line, club shirts | club banners, raffle board, one local trade sponsor on the wall |
| 2 Opens | function hall with a low stage and a curtain, 2 boards in view | 3500K mixed, first coloured gel on the stage | 40 to 60 standing and seated, polite clapping | printed Northline Darts board, Westline Electrical banner, event name on the stage |
| 3 DPNZ | conference hall with a proper stage, truss, black drape, side screens | 4000K stage, spotlights on the oche, dark house | 80 to 120, rows, phones up | DPNZ branded boards all round, 3 sponsors on the stage skirt |
| 4 Tour (Trans-Tasman) | arena walk-on lane, barriers, flags, tiered seats | 4500K with saturated green and gold washes, pyro | 300+, flags, chanting, visible banners | national flags, Tour title board, 4 sponsor rings on the barrier |
| 5 Pro Tour (Wigan) | exhibition hall, boards in bays, TV rig overhead | 5000K cool white, even, TV standard | 150 to 250 behind rails, spectators at each bay | full TV sponsor set: Tungsten Works, Flightcraft, Summit Tools, Pacific Freight on bay boards |
| 6 Palace | proscenium stage, riser, cathedral ceiling, walk-on tunnel | 5600K white key, magenta and gold house haze, pyro and spotlights | 2000 look, tiered, banners, light sticks | premium set: Crown Precision title, gold-edged boards, LED ring |

Notes on the table:
- Light ladder: warm and dark at the pub, cooler and brighter every step, saturated colour only at Tour and Palace. Today the plates do not do that (mean luminance flat).
- Pro Tour must not read quieter than DPNZ. Either add a spectator ring to the Wigan plate or stage it as the "grind" tier on purpose and say so. My call: add the crowd, because tier 5 is the step before the Palace.
- Tier 1 needs a new plate (or at least a new room), not a filter. Highest value fix in this doc.
- Sponsors come from doc 31, one board per brand, each brand appearing at the tier where its contract unlocks.

## Build cost (plates are painted, doc 154 decision)
| Job | What | Cost |
|---|---|---|
| Tier 1 Club plate | new RSA hall plate, same camera and keep-clear box as the other plates | 3 to 4 h |
| Crowd pass tier 3 and tier 5 | thicker crowd, same plates repainted | 2 h each |
| Light recipe per venue | key colour, rim and fill numbers per tier (like doc 27's Tui Shed values), applied to the thrower | 2 h to measure, then Engine wires it |
| Sponsor boards | one flat board texture per brand per venue (doc 31) | 1 h per venue once the marks exist |
| Hub tied to tier | out of scope here (hub plan L1) | |
Total: about 12 to 15 h of art. These are my estimates, not measured.

## What I have not done
- No new plates drawn. This is a spec from captures.
- The player in these captures is the old toy figure, not the Tripo Hayden, so these shots cannot judge character-to-room fit.
- Not yet through ChatGPT.

## Update 11 Dec 03:10: plates built (TOPS 0 order 02:52)
All six plates are drawn: tier 1 RSA hall, tier 2 civic theatre, tier 3 DPNZ stage, tier 4 Trans-Tasman lane, tier 5 televised Pro Tour arena (crowd added), tier 6 Palace. Files, room descriptions, sponsor boards and checks in `venues/plates/README.md`. 
- ChatGPT ladder score 8.6 on the first pass (tier 2 too close to tier 1, tier 5 dipped below tier 4), both redrawn, second pass 9.1 with the 390 px phone crop: tiers 9.2, 9.0, 8.6, 9.1, 9.3, 9.4. Tier 3 is the weakest (audience size and stage width), non-blocking.
- The light ladder in the spec (warm and dark at the pub, brighter every step) did not hold: measured upper-55% luminance is 104, 55, 47, 63, 51, 71. ChatGPT says keep it: only the RSA hall is a daylight-style room, the rest are lit stage venues, and prestige comes from production and spectacle. Spec rule changed to: temperature cools every step, brightness does not have to rise.
- Not yet checked with the real 3D player in frame (feet, shadow, oche line). Engine or Experience should run that before wiring.
- Hub strip, light recipe for the thrower and sponsor board overlays are still open.
