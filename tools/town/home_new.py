#!/usr/bin/env python3
"""New homes (Shed, Penthouse, Lodge): per-home anchors measured by pixel -> hub data. Hayden 5 Dec; doc 101.
usage (repo root): python3 tools/town/home_new.py [plates_dir]     plates_dir holds shed.png penthouse.png lodge.png (ChatGPT finals, 1536x1024)
 1. tools/town/home_new/anchors.py measures each plate (Sobel edge snap on grid-read boxes) -> anchors_raw.json (checked in)
 2. this script turns anchors_raw.json into:
      home_new.json              every anchor, the clean upgrade zones, the Card Room arrow spot (the data; slots can grow)
      home_int_<id>.hot.json     the hub's markers (same shape and corner rules as tools/town/house_spots.py)
    written to tools/town/src/art/home/ and s3/town/art/home/ (the build copies one to the other), and the same hot spots are printed
    for the inline first-paint table in tc/s4house.js (HOT).
 3. plates: webp 1280x853 q82 (Pillow) as home_int_<id>.webp in both folders, when plates_dir is given."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
raw = json.load(open(os.path.join(HERE, 'home_new', 'anchors_raw.json')))
NAME = {'shed': 'Tui shed', 'penthouse': 'Penthouse', 'lodge': 'Lodge'}
# board plaque (the whole painted board incl. its backing), read off the 0.025 grid; the face is anchors.board.d
PLAQUE = {'shed': [.3386, .241, .4857, .467], 'penthouse': [.354, .343, .470, .517], 'lodge': [.3561, .301, .4671, .468]}
# phone: the painted phone where there is one; the penthouse has none, so its marker sits on the marble beside the arch
PHONE = {'shed': [.24, .50, .292, .548], 'penthouse': [.23, .52, .275, .58], 'lodge': [.145, .592, .204, .643]}
# the Card Room arrow: centre of the painted door; pin_y = where it sits on a phone-width crop that cuts the door off (on the floor line, clear of every marker) (the door stays the architectural cue)
def mid(b): return [round((b[0] + b[2]) / 2, 4), round((b[1] + b[3]) / 2, 4)]
def arrow(b): return [round((b[0] + b[2]) / 2, 4), round(b[1] + .20 * (b[3] - b[1]), 4)]   # upper part of the door: clear of the phone marker when a phone crop pins the arrow at the left edge
# clean upgrade zones, VERIFIED by eye on overlays (the art pass's first guesses overlapped objects on the final plates; see 'asked')
ZONES = {
 'penthouse': {'wall_above_arch': [.01, .25, .21, .30], 'floor_left_of_rug': [.02, .74, .14, .97], 'slat_wall_above_cabinet': [.66, .215, .87, .30],
               'ceiling_right_of_rings': [.73, 0, .875, .15], 'glass_view': [.885, .05, 1, .72], 'marble_below_cards': [.49, .515, .635, .70]},
 'shed': {'wall_left_of_board': [.20, .20, .32, .45], 'wall_between_board_and_cards': [.49, .45, .66, .66], 'floor_left_of_rug': [.02, .80, .14, .97], 'floor_below_rug': [.15, .93, .74, .99],
          'wall_below_shelves': [.70, .48, .81, .66], 'rafters_left': [.0, .0, .30, .12]},
 'lodge': {'floor_left_of_rug': [.02, .70, .11, .97], 'floor_below_rug': [.02, .86, .34, .97], 'ceiling_left': [0, 0, .12, .09], 'alps_view': [.865, .14, 1, .70], 'stone_wall_above_wainscot': [.34, .50, .72, .56]},
}
ASKED = {'penthouse': 'asked: wall above arch .02-.15/.02-.25 (hits the mezzanine rail and soffit), floor left of rug .05-.25/.70-.95 (rug starts x .15), wall right of shelves .70-.80/.10-.60 (is the shelves and cabinet), ceiling .55-.90/0-.12 (hits the chandelier ring), glass .88-1/.05-.80 (floor from y .72), ledge under card grid (none painted)'}
# TROPHY ZONE: one data rectangle per home (not a hard-coded shelf width): the trophies render inside it, in `cols` columns, sized to its cells, so a bigger lit cabinet in the final
# art is a data change (Hayden 5 Dec: trophies must be a focal zone, about x .70-.97, y .15-.72 in the final plates). Today: the painted shelves + cabinet of each plate.
TROPHY = {'penthouse': {'zone': [.6556, .3078, .8625, .714], 'cols': 3}, 'shed': {'zone': [.6992, .2666, .9674, .7627], 'cols': 3}, 'lodge': {'zone': [.7065, .186, .825, .670], 'cols': 3}}
# the player's still stands under the card frames, left of the trophy zone, a little smaller than on the old plates (h .40 of the plate, was .50) so it never covers the board, the frames or the cabinet
def inset(b, f=.1):
    w, h = b[2] - b[0], b[3] - b[1]; return [round(b[0] + w * f, 4), round(b[1] + h * f, 4), round(b[2] - w * f, 4), round(b[3] - h * f, 4)]
def r4(v): return round(v, 4)
homes = {}
for hid, a in raw.items():
    fr = a['frames']; gx0, gy0 = min(b[0] for b in fr), min(b[1] for b in fr); gx1, gy1 = max(b[2] for b in fr), max(b[3] for b in fr); grid = [gx0, gy0, gx1, gy1]
    sh = a['shelves']; sx0, sy0 = min(b[0] for b in sh), min(b[1] for b in sh); sx1, sy1 = max(b[2] for b in sh), max(b[3] for b in sh)
    cab = a['cabinet']; ph = PHONE[hid]; pq = PLAQUE[hid]
    # trophies stand on the top shelf (or on the top of the unit when the shelf is above it): 'at' is the centre of the row, about one trophy above the surface
    tz = TROPHY[hid]['zone']; shelf_box = tz; tro_at = mid(tz)
    spots = {
      'board': {'x': r4(pq[0] - .02), 'y': r4(pq[1] - .01), 'c': a['board']['c'], 'gr': [r4((pq[2] - pq[0]) * .6), r4((pq[3] - pq[1]) * .6)], 'box': pq},
      'cards': {'x': r4(gx1), 'y': r4(gy0), 'c': mid(grid), 'gr': [r4((gx1 - gx0) * .6), r4((gy1 - gy0) * .6)], 'box': [r4(v) for v in grid], 'at': mid(grid)},
      'shelf': {'x': r4(shelf_box[0] - .015), 'y': r4((shelf_box[1] + shelf_box[3]) / 2), 'c': mid(shelf_box), 'gr': [r4((shelf_box[2] - shelf_box[0]) * .6), r4((shelf_box[3] - shelf_box[1]) * .6)], 'box': [r4(v) for v in shelf_box], 'at': tro_at},
      'phone': {'x': r4(ph[2]), 'y': r4(ph[1]), 'c': mid(ph), 'gr': [r4((ph[2] - ph[0]) * .6), r4((ph[3] - ph[1]) * .6)], 'box': ph}}
    homes[hid] = {'id': hid, 'name': NAME[hid], 'plate': 'home_int_%s.webp' % hid, 'plate_size': [1280, 853], 'measured_on': [1536, 1024],
      'anchors': {'board': {'c': a['board']['c'], 'd': a['board']['d'], 'plaque': pq},
                  'frames': {'cols': 3, 'rows': 2, 'order': 'row-major', 'grid': [r4(v) for v in grid], 'boxes': fr, 'inner': [inset(b) for b in fr]},
                  'shelves': sh, 'cabinet': cab, 'door': a['door'], 'phone': ph, 'rug': a['rug'], 'oche': a['oche'], 'floor_join': a['join'], 'window': a['window']},
      'cardroom': {'at': arrow(a['door']), 'pin_y': r4(a['join'] + .06), 'door': a['door'], 'label': 'Card Room'},
      'figure': {'x': .55, 'h': .40}, 'focus_x': [r4(pq[0] - .02), r4(tz[2] + .02)], 'trophy': {'zone': tz, 'cols': TROPHY[hid]['cols'], 'max': 6}, 'zones': ZONES[hid], 'spots': spots}
    if hid in ASKED: homes[hid]['zones_note'] = ASKED[hid]
doc = {'note': 'Per-home anchors measured by pixel on the final ChatGPT plates (tools/town/home_new/anchors.py). Fractions of the plate (0..1). Plates differ from the shared guide: use these, not the guide. Frame slots and the Card Room arrow live here so slots can grow.', 'homes': homes}
for d in ('tools/town/src/art/home', 's3/town/art/home'):
    out = os.path.join(ROOT, d); os.makedirs(out, exist_ok=True)
    json.dump(doc, open(os.path.join(out, 'home_new.json'), 'w'), indent=1)
    for hid, h in homes.items():
        json.dump({'plate': h['plate'], 'stage': 0, 'name': h['name'], 'note': "New home (tools/town/home_new.py). x, y = the marker on a corner of the object's box; c, gr = glow centre and ellipse radii; box = the object; at = where the game draws your cards / trophies. Fractions of the plate.", 'spots': h['spots']},
                  open(os.path.join(out, 'home_int_%s.hot.json' % hid), 'w'), indent=1)
if len(sys.argv) > 1:
    from PIL import Image
    for hid in homes:
        im = Image.open(os.path.join(sys.argv[1], hid + '.png')).convert('RGB').resize((1280, 853), Image.LANCZOS)
        for d in ('tools/town/src/art/home', 's3/town/art/home'): im.save(os.path.join(ROOT, d, 'home_int_%s.webp' % hid), 'WEBP', quality=82, method=6)
# the inline first-paint tables in tc/s4house.js (same numbers; tests/s4-home-new.js checks they match)
import re
J = lambda o: json.dumps(o, separators=(',', ':'))
sp = os.path.join(ROOT, 'tc', 's4house.js'); src = open(sp).read()
new = ('const NH = %s, NH_CR = %s, NH_FO = %s, NH_FG = %s, NH_TZ = %s, NH_FR = %s;' % (J({k: h['spots'] for k, h in homes.items()}), J({k: h['cardroom']['at'] + [h['cardroom']['pin_y']] for k, h in homes.items()}),
       J({k: h['focus_x'] for k, h in homes.items()}), J({k: h['figure'] for k, h in homes.items()}), J({k: h['trophy'] for k, h in homes.items()}), J({k: h['anchors']['frames']['inner'] for k, h in homes.items()})))
src2, n = re.subn(r'const NH = \{.*?\}, NH_CR = .*?, NH_FR = \{.*?\};\n', lambda m: new + '\n', src, count=1, flags=re.S)
if n != 1: raise SystemExit('inline table not found in tc/s4house.js')
open(sp, 'w').write(src2); print('inline tables updated in tc/s4house.js')
