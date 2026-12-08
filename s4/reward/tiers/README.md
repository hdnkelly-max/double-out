# Reward-moment tier sprites v1 (doc 26). ChatGPT 8.9/10 SHIP.
Flat SVG plus PNG @1x/@2x/@3x, transparent. Palette red #E02A2A, ivory #F4E6C8, charcoal, gold #C9A24A (Major only).
| Tier | File | Size | Use |
|---|---|---|---|
| Micro | micro_toast.svg | 320x64 | corner toast, blank. Engine adds live text (cream condensed caps 18 px) and the value on the right |
| Medium | medium_180_plate.svg | 400x200 | 180 plate with outlined 180. medium_plate_blank.svg is the same plate with no number for checkouts and level ups, number punches in 130% to 100% |
| Major | major_banner.svg | 560x200 | full-width banner, blank. Title in Anton ivory 64 px+ with generous padding, one-line story under. Gold appears only here |
Motion and sound are in doc 26. Test micro and major with live text at 390 px before locking type.
Still to build: ton badge, rank badge layers, cup spotlight silhouette, confetti shapes.

## dir-tier-sprites (9 Dec): ton badge, rank badge layers, cup, confetti, green micro, major v2
Colour rules (TOPS 0): red primary, gold prestige only, green owned/success, ivory/white secondary. ChatGPT 8.8 SHIP (ton 9, rank 9, cup 8 then matte shading added, confetti 9, micro text 8.5, major text 9).

| File | Size | Use |
|---|---|---|
| ton_badge.svg / ton_badge_blank.svg | 112x112 | Micro. Red, never gold. Blank = no 100/TON text |
| micro_toast_green.svg | 320x64 | Micro for owned or success (item unlocked, cash). Red tick stays the default |
| rank_1_frame, rank_2_laurel, rank_3_number_plate, rank_4_gold_rim | 240x240 shared canvas | Stack in this order. Frame, laurel, plate, then live number (Anton italic, ivory, about 54 px, plate centre x 120, baseline y 144), then gold rim LAST. Gold only on the final badge |
| rank_composite_7.svg | 240x240 | Static reference, number outlined |
| cup_1_spotlight, cup_2_silhouette_dark, cup_3_gold_reveal, cup_plate_engraving_blank | 400x600 shared canvas | Spotlight on, dark cup rises, swap to gold on reveal, engraving plate types on (plate at x 140 to 260, y 432 to 470). Gold = Major trophy moments only. Matte two-tone, no gloss |
| confetti_default / confetti_major_gold / confetti_white_tint (.svg, .png) + confetti.json | sheets 192x144, cell 48 | 4 shapes (strip, square, triangle, ribbon) x 3 sizes (8, 14, 22 px long edge). default = red, ivory, white. major_gold adds gold (Major only). white_tint multiplies to the player shirt colour |
| major_banner_v2.svg | 560x200 | Replaces major_banner for text: the v1 gold rule crossed the sub line at 390 px. Gold rule moved to the bottom edge |
| major_banner_v2_plain.svg | 560x200 | Same with an ivory rule, for routine promotions. Keep gold for World Champion, trophy, nine-darter |

PNG @1x, @2x, @3x for every SVG.

### Live text rules (tested at 390 px, live_text_390.png, script live390_test.py)
- Micro: title Barlow Condensed 800, 18 px caps, letter-spacing .08em, left 24 px, width 270 px. Sub 14 px 600 at 70% opacity. Fits about 30 characters at 18 px, then shrink to a 14 px floor (38 characters). Copy rule: title 24 characters or fewer, put the detail in the sub line ("124 CHECKOUT" over "Finished on double 16").
- Major at 390 px: banner 358 px wide (scale .64), title Anton caps, text zone 262 px wide. 44 px fits to about 11 characters ("PROMOTED"), 36.8 px at 14 ("WORLD CHAMPION"), 30 px floor at about 17. Longer names go in the sub line. Title top 27 px, sub 13 px caps at top 76 px inside the 128 px tall banner. At 560 px and wider use the full 64 px title.
- Never put live text across the gold rule: the safe zone is y 20 to 120 in banner units.
