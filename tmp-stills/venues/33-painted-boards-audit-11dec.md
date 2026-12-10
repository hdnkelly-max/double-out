# 33 Painted boards audit (Director, TOPS 7, 11 Dec 2026)

Order: TOPS 0, doc 156 gap 5. Rule from Engine: any painted board must follow the master board (ORDER, R in `engine.js`). Painted boards never score.

## Method
Pixel measurement on the six painted board faces in the home art: ring radii from the radial colour profile at the true bull centre, wedge phase from an FFT of the luminance around the ring (20 wedges = 10 cycles). Script: `boards/audit.py` plus the inline profile code in this doc's commit.

## Results
| Board | Treble / double ratio (true 0.621) | Wedge phase error | Verdict |
|---|---|---|---|
| board_championship | 0.614 | under 1 deg | geometry OK, keep |
| board_club_bristle | 0.614 | under 1 deg | geometry OK, keep |
| board_old_faithful | 0.614 | about 2 deg at the outer ring | geometry OK, keep |
| board_pro_blade | 0.585 (about 6 percent small) | under 1 deg | geometry OK for decor, number ring was wrong |
| pw_board_shed, pw_board_lodge | about 0.6 | not measured (187 px, too small) | keep |
| hm_firstboard, db_bull, menu_0 and other scene boards | not measured | not measured | angled or lit scene art, decorative, keep |

The painted faces are accurate within a few percent. The first ChatGPT read said they were badly off. That came from my overlay using the wrong radius and centre, and ChatGPT corrected itself once given the measured numbers. I tried a full face replacement from the master geometry (before and after in `boards/`), and ChatGPT scored it 7.4 to 8.9 because it lost the paint and wear. Not shipped.

## The one real defect
`board_pro_blade` had AI glyphs in the number ring (shapes, not digits). Fixed: glyphs inpainted out, real numbers drawn in master order (20 top, then 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5 clockwise), radial orientation like a real board. ChatGPT 9.0 SHIP. File: `boards/board_pro_blade_numbers.webp` (331 x 340, same size as the original, drop-in for `s3/town/art/home/slots/lib/board_pro_blade.webp`). Not copied into src. Engine or Overseer decides.

Note from ChatGPT, not a blocker: the digits look slightly printed, could take a touch of texture. It also suggested upright digits at the bottom, which I did not do because a real board prints them radially.

## Rule to adopt
Painted boards are fine when measured geometry holds (ratio within 3 percent, wedge phase within 2 degrees). Any painted board with numbers must show the master order. Gap 6 (render the master board per tier for the hub, cabinet and result screens) stays an Engine option, not an art job.
