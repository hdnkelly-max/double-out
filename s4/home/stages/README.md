# Home upgrade stage plates

`home_int_<shed|penthouse|lodge>_s<1..7>.webp`, 1280x853, same framing as `home_int_<home>.webp`.
Each is the base plate with only the trophy zone replaced (feature-matched alignment, median error about 1 px), so everything outside the trophy zone is pixel-identical to the base: hotspots and `home_new.json` anchors stay valid.

| Stage | Trophy slots | Look |
|---|---|---|
| S1 | 3 | one shelf |
| S2 | 4 | two shelves |
| S3 | 7 | three shelves |
| S4 | 8 | four shelves plus LED |
| S5 | 9 | glass-fronted unit |
| S6 | 11 | plus floor plinth and spotlight |
| S7 | 11 | premium finish |

`stages.json`: per-stage changed-region box in plate fractions `[x0,y0,x1,y1]`. S6 and S7 start at y=0 because the spotlight glow reaches the ceiling. Shelf positions differ per stage, so slot anchors for trophies should be read per stage; this file gives the unit's bounds, not individual slots.
Materials: Shed pine, tui-blue and brass; Penthouse black marble, brass, LED; Lodge stone, oak, antler.
