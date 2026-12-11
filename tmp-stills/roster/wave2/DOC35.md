# 35. Wave 2 Tripo cast: DPNZ rivals and women (Director, 11 Dec 2026)

Order from TOPS 0 (Hayden): more characters, Tripo models only, one distinct face per DPNZ ProTour rival, at least 4 women, mix of ages and builds.

## Result
14 new Tripo characters, all rigged Mixamo, all exported GLB. With Lisa Tane and Mere Hohepa from wave 1c there are 6 women in the Tripo cast (Blair, Rangi, Fallon, Maree, Lisa, Mere).
Cost: 65 credits each (generate 45 + rig 20). No retopo needed, Tripo H3.5 comes out at 19,300 to 19,990 triangles at polycount 20000. Balance 915 at start, 5 at the end. No retries were needed.

Settings (doc 13): HD Model, H3.5 Preview, Geometry and Texture 2K, PBR on, Ultra Mesh off, polycount 20000. Rig Humanoid, Mixamo preset. Export GLB, 2k, skeleton on.

## Table for TRK and the name pin table
Key is `t` + lowercase surname-led name. Sex is for `look.sex`. `scale` is the height ratio against the 1.78 m TRH convention (apply 1.78 x ratio to the 1.0 unit export height). These are casting hints from the look spec, engine can tune.

| Key | Pinned opponent name | Sex | Age | Build | Heritage | Hair / face | scale |
|---|---|---|---|---|---|---|---|
| tbenrobb | Ben Robb | m | 38 | lean | Pakeha | sandy side part, stubble | 1.02 |
| thaupai | Haupai Puha | m | 45 | heavy, stocky | Maori | black curly hair, goatee | 0.99 |
| tkayden | Kayden Milne | m | 24 | slim | Pakeha | bleached blond undercut, cocky | 1.00 |
| tjonny | Jonny Tata | m | 35 | slim | Indian-NZ | side part, short beard | 0.98 |
| thone | Hone Rata | m | 61 | tall, wiry | Maori | grey hair, moustache | 1.04 |
| tblair | Blair Simmons | f | 29 | athletic | Pakeha | auburn high bun | 0.96 |
| tpita | Pita Lelei | m | 36 | very heavy | Samoan | short curly hair, big smile | 0.97 |
| tscott | Scott Mabey | m | 51 | average | Pakeha | bald, white goatee, rimless glasses | 1.00 |
| trangi | Rangi Meihana | f | 47 | stocky | Maori | long dark wavy hair | 0.93 |
| tjosh | Josh Teddy | m | 22 | tall, lanky | Tongan-NZ | fade with curly top | 1.06 |
| tcody | Cody Harwood | m | 41 | muscular | Pakeha | brown wavy hair, thick moustache | 1.01 |
| tkane | Kane Lister | m | 63 | slim | Chinese-NZ | silver hair, clean shaven | 0.96 |
| tfallon | Fallon Sherrock style pro (pin any pro-circuit woman slot, suggest "Fallon Sherrock") | f | 32 | slim | Pakeha | long straight blonde | 0.95 |
| tmaree | Maree Cooper (regional slot, reuse for older regional women) | f | 56 | medium-heavy | Pakeha | silver-white bob | 0.92 |

Already in the cast from wave 1c: Lisa Tane (f), Mere Hohepa (f). They are not repeated here.

## Files
Raw Tripo exports, same status as wave 1 (no tint mask, meshopt or 512 px texture step yet).
- Branch `tmp-stills-10dec-roster`, folder `tmp-stills/roster/wave2/<key>/` holding `<key>.png` (casting image) and `<key>_rig.glb`.
- Lineup sheets: `tmp-stills/roster/wave2/lineup_casting.png` (the ChatGPT castings) and `tmp-stills/roster/wave2/lineup_3d.png` (renders of the actual GLBs).
- I did not drop the raw GLBs straight into `assets/chars` or `assets/m/chars`. Those folders hold the engine-processed files, and each raw export is 3.4 to 4.3 MB. The engine builder should run the tint mask, meshopt and 512 px step and write the results there. Same hand-off as wave 1.

## Checks run
- Triangle counts 19,324 to 19,990 (target 20,000). Joint count 53 or 54 (skin joints only, same as wave 1).
- Every GLB loads in three.js and renders upright, A-stance, feet on the ground (lineup_3d.png).
- Casting contact sheet shows 14 clearly different faces: no two share hair, build and heritage together.

## Open items for the engine builder
1. Wire the 14 keys into TRK and the name to model pin table with the sex column above.
2. Run tint mask, meshopt, 512 px textures. Check Blair's auburn hair and Fallon's blonde against the tint mask (hair colour must survive).
3. Blair has no visible freckles in the 3D model (casting asked for them, Tripo dropped them). Optional ray-cast paint like `grade1b.py` did for Gaz.
4. Fallon and Maree are generic names for the extra women slots. Rename pins freely.
