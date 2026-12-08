# Cast fit review at the match camera (Director, 9 Dec)
Stills: match_{matt,aroha,graham,tane,priya,gene}.png (780x652 = 390x326 pane at 2x, FOV 50, 3/4 view, head to toe like framing A). match_sheet_current.png (all six). lineup_current_vs_proposed.png (top row today, bottom row proposed). Matt is the graded 1.36 MB file. Render lights are neutral, so colours read flatter and lighter than in the pub. Judge scale and build, not colour. The throw clips are not in these stills.

## Finding 1 (the big one)
All six raw rigs are exported 2.0 units tall and the game sets every character to 1.78 m: `TRH={hayden:1.78, tdavid:1.78, tlee:1.78, tgene:1.78, tmatt:1.78, taroha:1.78, tgraham:1.78, ttane:1.78, tpriya:1.78}` in game4.js. So Graham (63), Aroha, Priya and Tane stand at the same height. The personality sheets (doc 26) lose height as a cue for free.

## Proposed heights (uniform scale only, one number each in TRH)
| Character | Today | Proposed | Build in the model (shoulder line width / height, head share neck to crown) | Notes |
|---|---|---|---|---|
| Matt | 1.78 | 1.80 | 0.147 / 0.184 | Slimmest, big head. Keep. Copper hair reads orange in neutral light, fine in pub |
| Aroha | 1.78 | 1.70 | 0.199 / 0.157 | Widest, smallest head share. Reads stout and warm. Shorter helps |
| Graham | 1.78 | 1.72 | 0.171 / 0.163 | Older, glasses and moustache read at pane size. Slight height loss is enough |
| Tane | 1.78 | 1.86 | 0.177 / 0.184 | Reads lean in a polo for "calm powerhouse". Taller and widen shoulders 6%, upper arms +10 to 15% (ChatGPT). Only one needing a mesh tweak |
| Priya | 1.78 | 1.68 | 0.154 / 0.180 | Smallest. Round glasses read well |
| Gene | 1.78 | 1.78 | 0.151 / 0.181 | Friend model, leave |
| Hayden, David, Lee | 1.78 | 1.78 | | Unchanged |
ChatGPT: SHIP, keep the spread (18 cm top to bottom), Tane needs the shoulder and arm change, verify the scaling risks below. The spread is Director's proposal and needs Hayden's nod because it changes every opponent.

## Framing notes (match pane, doc 139 framing A or B)
- At 1.86 Tane fills about 4% more of the pane height than today. Keep a 4% top margin so his crown clears the pane edge, or move the pane camera up 2 cm for him.
- At 1.68 Priya has more headroom. Do not re-centre per character, it would make the scale cue vanish.
- Landscape is the tight case (doc 139). Test Tane there first.

## Risks for Engine (scale only, no retime)
1. Dart origin: the dart must spawn at the hand bone, not a fixed height, or Tane's darts leave from his thigh and Priya's from the air. A ±5% height moves the hand about 8 cm.
2. Feet: scale about the feet, root at floor, so nobody floats or sinks.
3. Oche distance and board height stay fixed. A shorter player still throws at 1.73 m board height. Check the release arc at 1.68 does not look like a reach.
4. 660 ms throw untouched. Clips are shared, only the rig scale changes.
5. Grip frames: recheck at 1.68 and 1.86 (doc 134 grip work).

## Walk-on frame (390x844 @2x): walkon_390x844.png
Aroha on the Tui Shed pub plate (s4/venues/pub_oche_s4.webp), cutout walkon_aroha_cutout.png (rest pose, so no walk motion in the still). Lower-third: red tick, Anton name 52 px, sub 15 px, catchphrase 20 px italic, three stat chips (sample numbers only). Colours: red primary, ivory and white secondary, no gold (gold stays for prestige moments). Built by walkon.py. Figure is graded warm (brightness .8, sepia .3) with a soft amber rim so it sits in the plate. Cast scale is the proposed 1.70 m.
