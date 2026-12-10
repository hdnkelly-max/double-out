# Venue plates v2 (Director, 11 Dec 2026)
Six 9:16 match plates, one per tier (doc 30, Experience doc 155). Same camera and style as `s4/venues/pub_oche_s4.webp`: side-on oche view, board in a lit surround on the left, red oche line bottom right, bottom-centre 40% empty floor for the 3D player. Files are 941x1672 (944x1667 for tiers 3, 4, 6), webp q88. Tier 0 stays `s4/venues/pub_oche_s4.webp`.

| Tier | File | Room | Sponsor boards (doc 31 names, unsearched) |
|---|---|---|---|
| 1 | tier1_rsa.webp | RSA club hall: lino, honours boards, trestles, bar hatch | Voltmere Electrical |
| 2 | tier2_theatre.webp | grand civic theatre: parquet, plaster ceiling, gallery, proscenium and red curtain | Northline Darts, Vanewright, event name REGIONAL SUPER LEAGUE |
| 3 | tier3_dpnz.webp | conference stage (v2 11 Dec: wider stage, about 150 phone-holding audience): black drape, truss, LED side screens, dark house | DPNZ Protour (fictional league), Tungsten Works, Northline Darts, Ridgeback Tools |
| 4 | tier4_tasman.webp | arena walk-on lane: invented green and gold flags, pyro, 300+ crowd | Tidewater Freight, Parallel Sportswear, Oxbow Darts, Tarnwick Boards, TRANS-TASMAN TOUR |
| 5 | tier5_arena.webp | televised Pro Tour arena: two-level grandstand, curved LED wall, camera jib | Skerry Darts, Corvane Cases, Lanyard Marine, PRO TOUR |
| 6 | tier6_palace.webp | Alexandra Palace style: vaulted hall, tiered crowd of about 2000, pyro, LED ring | Crown Precision (title board and rail boards) |

Superseded: `superseded/t2_regional_v1.webp` (read as the RSA hall with a curtain) and `superseded/t5_wigan_v1.webp` (trade-fair look, progression dipped after tier 4).

## Checks
- ChatGPT, ladder sheet v1: 8.6. Tier 2 FIX (too close to tier 1), tier 5 FIX (dip after tier 4). Both redrawn.
- ChatGPT, ladder sheet v2 plus 390 px phone crop: 9.1. Tier 1 9.2, 2 9.0, 3 8.6 FIX (audience and stage width, non-blocking), 4 9.1, 5 9.3, 6 9.4. Floor clearance 10/10, sponsor legibility 9/10 (Palace rail boards smallest), distinctness 9.3.
- Light ladder: mean luminance of the upper 55%: 104, 55, 47, 63, 51, 71 (tiers 1 to 6). Tier 1 is the only bright room, 2 to 6 are lit stage venues. ChatGPT: keep it, prestige comes from production and spectacle, not brightness. Only open check is thrower readability at tiers 3 and 5 against the real 3D player.

## For Engine and Experience
- Swap by `TIERS[i]` index, one webp per tier. Venue card thumbs (`venue_t{n}.jpg`) can be cropped from the top 55% of the same plate.
- Not tested with the real Tripo player in frame. Check feet and shadow against the empty floor, and the red oche line position, before wiring.
- All text on the boards is baked art. Brand names are unsearched placeholders (doc 31). If a name changes the plate needs a repaint or a board overlay.
- The tier 4 flags are invented (gold fern-like emblem on green). Do not swap in real national flags.


## 11 Dec update
- tier3_dpnz.webp redrawn (v2). ChatGPT 9.3 SHIP, up from 8.6. Old one in superseded/t3_dpnz_v1.webp. Optional note: brighten a few phone screens.
- Engine eng-vlit 61880370 (?vlit=1) check on tiers 3 and 6: plates load, floor stays clear, lights per tier apply. See doc 30 for the player check.
- vlit check (11 Dec, eng-vlit 61880370, plates swapped in locally, ?s3=1 and ?s3=1&s4=1, 390x844): plates load at all tiers with the flag on and off; floor stays clear, tier light colours apply (cool blue at 3, magenta and gold at 6). NOT judged: feet, shadow, oche line. The 3D player is hidden in the bull-off aim view, so the three vlit blobs report visible=false. Needs a frame with the figure on screen (throw or walk-on). Frames in vlit_check/.

- vlitview check (11 Dec, eng-vlit-view 116c72bb, tiers 3 and 6, plates swapped in locally): figure on screen. ChatGPT: feet grounded 8.5 and 8.5, contact shadow 7.8 and 7.5, lighting match 7.4 and 6.8, integration 7.8 and 7.2, scale and perspective 8.8 and 8.7. Overall 8.1 (tier 3) and 7.7 (tier 6), FIX. No plate change needed. All three fixes are engine: (P1) stronger directional rim in stage colours, magenta and gold at the Palace; (P2) cut neutral frontal fill 15 to 20 percent; (P3) tight shadow under each shoe, lighter connecting blob. Oche line is not in the review frame (only a red wedge at the bottom right), so it is not judged. Frames: vlit_check/vlitview_tier3.png and vlitview_tier6.png.
