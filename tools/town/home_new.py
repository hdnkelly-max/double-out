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
CAB = json.load(open(os.path.join(HERE, 'home_new', 'cabinet_raw.json')))   # tools/town/home_new/cabinet.py: panes, shelf lines, wall shelves (re-run it on replacement plates)
NAME = {'shed': 'Tui shed', 'penthouse': 'Penthouse', 'lodge': 'Lodge'}
# board plaque (the whole painted board incl. its backing), read off the 0.025 grid; the face is anchors.board.d
PLAQUE = {'shed': [.349, .176, .487, .396], 'penthouse': [.35, .34, .473, .523], 'lodge': [.357, .295, .49, .5]}
# phone: the painted phone where there is one; the penthouse has none, so its marker sits on the marble beside the arch
PHONE = {'shed': [.254, .463, .293, .502], 'penthouse': [.225, .40, .26, .45], 'lodge': [.185, .445, .23, .475]}
# the Card Room arrow: centre of the painted door; pin_y = where it sits on a phone-width crop that cuts the door off (on the floor line, clear of every marker) (the door stays the architectural cue)
# where the arrow sits when the crop cuts the door off (every phone and the narrow desktop room): level with the door, at or above its top, never over the floor, clear of the player-still box and the board/phone/cards markers (tests/s4-home-new-arrow.js)
PIN = {'shed': .063, 'penthouse': .21, 'lodge': .165}
# phone window, left edge: where the player's still stands left of the board (lodge) the window opens further left, the trophy unit's frame loses its right rim
BOARD_DY = {'shed': .05}   # shed: the board marker sits a little lower on the board's left edge so the Card Room arrow (pinned top-left on a phone) clears it
FOCUS_L = {'lodge': .255, 'penthouse': .23}
FOCUS_R = {'penthouse': .845}
def mid(b): return [round((b[0] + b[2]) / 2, 4), round((b[1] + b[3]) / 2, 4)]
def arrow(b): return [round((b[0] + b[2]) / 2, 4), round(b[1] + .20 * (b[3] - b[1]), 4)]   # upper part of the door: clear of the phone marker when a phone crop pins the arrow at the left edge
# clean upgrade zones, VERIFIED by eye on overlays (the art pass's first guesses overlapped objects on the final plates; see 'asked')
ZONES = {
 'penthouse': {'wall_above_arch': [.01, .25, .21, .30], 'floor_left_of_rug': [.02, .74, .14, .97], 'header_band_above_unit': [.12, .172, .64, .2],
               'ceiling_right_of_rings': [.73, 0, .875, .15], 'glass_view': [.885, .05, 1, .72], 'marble_below_cards': [.49, .515, .635, .70]},
 'shed': {'wall_left_of_board': [.20, .20, .32, .45], 'wall_between_board_and_cards': [.49, .45, .66, .66], 'floor_left_of_rug': [.02, .80, .14, .97], 'floor_below_rug': [.15, .96, .80, .995],
          'wall_below_cards': [.50, .34, .68, .53], 'rafters_left': [.0, .0, .30, .12]},
 'lodge': {'floor_left_of_rug': [.02, .70, .11, .97], 'floor_below_rug': [.02, .92, .34, .985], 'ceiling_left': [0, 0, .12, .09], 'alps_view': [.88, .14, 1, .70], 'stone_wall_above_wainscot': [.34, .50, .65, .565]},
}
ASKED = {'penthouse': 'asked: wall above arch .02-.15/.02-.25 (hits the mezzanine rail and soffit), floor left of rug .05-.25/.70-.95 (rug starts x .15), wall right of shelves .70-.80/.10-.60 (is the shelves and cabinet), ceiling .55-.90/0-.12 (hits the chandelier ring), glass .88-1/.05-.80 (floor from y .72), ledge under card grid (none painted)'}
# TROPHY ZONE: one data rectangle per home (not a hard-coded shelf width): the trophies render inside it, in `cols` columns, sized to its cells, so a bigger lit cabinet in the final
# art is a data change (Hayden 5 Dec: trophies must be a focal zone, about x .70-.97, y .15-.72 in the final plates). Today: the painted shelves + cabinet of each plate.
TROPHY = {'penthouse': {'zone': [.655, .2147, .8624, .708], 'plinth': {'x': .63, 'base': .78, 'w': .045, 'h': .105}}, 'shed': {'zone': [.7023, .2396, .9427, .7124], 'plinth': {'x': .66, 'base': .80, 'w': .045, 'h': .105}}, 'lodge': {'zone': [.6575, .2306, .8626, .69], 'plinth': {'x': .635, 'base': .78, 'w': .045, 'h': .105}}}   # per_pane / wall_n override the fit
# the player's still stands under the card frames, left of the trophy zone, a little smaller than on the old plates (h .40 of the plate, was .50) so it never covers the board, the frames or the cabinet
def inset(b, f=.1):
    w, h = b[2] - b[0], b[3] - b[1]; return [round(b[0] + w * f, 4), round(b[1] + h * f, 4), round(b[2] - w * f, 4), round(b[3] - h * f, 4)]
def r4(v): return round(v, 4)

# TROPHY SLOTS (Hayden 5 Dec: trophies must sit IN the display, each base ON a shelf line). Generated from the measured unit: `panes` (glass or open bays, x ranges), `shelf_lines`
# (y of each shelf's top edge), glass_top / floor_line, and the wall shelves. Per row and pane the slots are spread evenly with padding; a slot's height is capped to the gap above its
# shelf and its width to its slot, so a trophy can never cross a shelf or leave the unit. cls = size class (standard / premier / major) a trophy can ask for; one lit plinth slot is for World trophies.
MIN_GAP = .06; PAD = .10; SCALE = .94; ASPECT = .75       # padding inside a pane (fraction), height used of the gap, a trophy's w/h
def n_fit(w, gap): return max(1, int(w / max(.001, gap * (2 / 3) * ASPECT * .9)))   # how many trophies fit side by side (w in plate widths, gap in plate heights; plate is 1.5:1)
def build_slots(c, per_pane=None, wall_n=3):
    slots = []; rows = []; th = c['shelf_thick']
    lines = list(c['shelf_lines']) + [c['floor_line']]
    tops = [c['glass_top']] + [round(y + th, 4) for y in c['shelf_lines']]
    for r, (top, base) in enumerate(zip(tops, lines)):
        gap = base - top; rows.append({'top': top, 'base': base})
        if gap < MIN_GAP: continue   # a sliver bay (the shed's bottom board) holds nothing
        for pi, (x0, x1) in enumerate(c['panes']):
            w = x1 - x0; n = (per_pane or n_fit(w * (1 - 2 * PAD), gap)); sw = w * (1 - 2 * PAD) / n
            for k in range(n):
                cx = x0 + w * PAD + sw * (k + .5)
                slots.append({'k': 'cab', 'row': r, 'pane': pi, 'x': round(cx, 4), 'base': round(base - .001, 4), 'w': round(sw * .96, 4), 'h': round(gap * SCALE, 4), 'cls': 'standard'})
    wall = []; wl = c['wall_shelf_lines']; wx0, wx1 = c['wall_x']; above = c['wall_above']
    for i, base in enumerate(wl):
        top = above[0] if i == 0 else round(wl[i - 1] + th + .004, 4); gap = base - top; ww = wx1 - wx0; sw = ww * (1 - 2 * PAD) / wall_n
        wall.append({'x': [wx0, wx1], 'top': round(top, 4), 'base': base})
        for k in range(wall_n):
            slots.append({'k': 'wall', 'row': i, 'x': round(wx0 + ww * PAD + sw * (k + .5), 4), 'base': round(base - .001, 4), 'w': round(sw * .96, 4), 'h': round(gap * SCALE, 4), 'cls': 'premier'})
    inner = [round(min(p[0] for p in c['panes']), 4), c['glass_top'], round(max(p[1] for p in c['panes']), 4), c['floor_line']]
    return slots, {'inner': inner, 'panes': c['panes'], 'rows': rows, 'wall': wall}
CLASS = {'standard': 1.0, 'premier': 1.0, 'major': 1.0}   # size classes the 36-trophy plan (doc 104) will fill; a class can widen its slot later, the cap to the gap always wins
# the player's still (eng-home-char reads this): x = centre, feet_y = where the feet stand (floor, plate fraction), h = height (plate-height fraction), box = approx w x h on the plate
FIG = {'x': .55, 'h': .40, 'feet_y': .945, 'box': [.49, .545, .61, .945]}
homes = {}
for hid, a in raw.items():
    fr = a['frames']; gx0, gy0 = min(b[0] for b in fr), min(b[1] for b in fr); gx1, gy1 = max(b[2] for b in fr), max(b[3] for b in fr); grid = [gx0, gy0, gx1, gy1]
    sh = a['shelves']; sx0, sy0 = min(b[0] for b in sh), min(b[1] for b in sh); sx1, sy1 = max(b[2] for b in sh), max(b[3] for b in sh)
    cab = a['cabinet']; ph = PHONE[hid]; pq = PLAQUE[hid]
    # trophies stand on the top shelf (or on the top of the unit when the shelf is above it): 'at' is the centre of the row, about one trophy above the surface
    slots, boxes = build_slots(CAB[hid], TROPHY[hid].get('per_pane'), TROPHY[hid].get('wall_n', 3))
    plin = TROPHY[hid]['plinth']
    trophy = {'zone': TROPHY[hid]['zone'], 'boxes': boxes, 'slots': slots, 'plinth': dict(plin, cls='world', k='plinth'), 'classes': CLASS, 'pad': PAD, 'scale': SCALE, 'overflow': 'chip'}
    tz = TROPHY[hid]['zone']; shelf_box = tz; tro_at = mid(tz)
    spots = {
      'board': {'x': r4(pq[0] - .02), 'y': r4(pq[1] + BOARD_DY.get(hid, -.01)), 'c': a['board']['c'], 'gr': [r4((pq[2] - pq[0]) * .6), r4((pq[3] - pq[1]) * .6)], 'box': pq},
      'cards': {'x': r4(gx1), 'y': r4(gy0), 'c': mid(grid), 'gr': [r4((gx1 - gx0) * .6), r4((gy1 - gy0) * .6)], 'box': [r4(v) for v in grid], 'at': mid(grid)},
      'shelf': {'x': r4(shelf_box[0] - .015), 'y': r4((shelf_box[1] + shelf_box[3]) / 2), 'c': mid(shelf_box), 'gr': [r4((shelf_box[2] - shelf_box[0]) * .6), r4((shelf_box[3] - shelf_box[1]) * .6)], 'box': [r4(v) for v in shelf_box], 'at': tro_at},
      'phone': {'x': r4(ph[2]), 'y': r4(ph[1]), 'c': mid(ph), 'gr': [r4((ph[2] - ph[0]) * .6), r4((ph[3] - ph[1]) * .6)], 'box': ph}}
    homes[hid] = {'id': hid, 'name': NAME[hid], 'plate': 'home_int_%s.webp' % hid, 'plate_size': [1280, 853], 'measured_on': [1536, 1024],
      'anchors': {'board': {'c': a['board']['c'], 'd': a['board']['d'], 'plaque': pq},
                  'frames': {'cols': 3, 'rows': 2, 'order': 'row-major', 'grid': [r4(v) for v in grid], 'boxes': fr, 'inner': [inset(b) for b in fr]},
                  'shelves': sh, 'cabinet': cab, 'door': a['door'], 'phone': ph, 'rug': a['rug'], 'oche': a['oche'], 'floor_join': a['join'], 'window': a['window']},
      'cardroom': {'at': arrow(a['door']), 'pin_y': PIN[hid], 'door': a['door'], 'label': 'Card Room'},
      'figure': FIG, 'still': FIG, 'focus_x': [FOCUS_L.get(hid, r4(pq[0] - .01)), FOCUS_R.get(hid, r4(tz[2]))], 'trophy': trophy, 'zones': ZONES[hid], 'spots': spots}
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
        import io
        q = 82
        while True:   # the busiest plate (lodge) goes a notch lower so all sit in the size band of the existing plates (<= 215 KB)
            b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6)
            if len(b.getvalue()) <= 215000 or q <= 60: break
            q -= 2
        for d in ('tools/town/src/art/home', 's3/town/art/home'): open(os.path.join(ROOT, d, 'home_int_%s.webp' % hid), 'wb').write(b.getvalue())
        print(hid, 'q', q, len(b.getvalue()))
# the inline first-paint tables in tc/s4house.js (same numbers; tests/s4-home-new.js checks they match)
import re
J = lambda o: json.dumps(o, separators=(',', ':'))
sp = os.path.join(ROOT, 'tc', 's4house.js'); src = open(sp).read()
new = ('const NH = %s, NH_CR = %s, NH_FO = %s, NH_FG = %s, NH_TZ = %s, NH_FR = %s;' % (J({k: h['spots'] for k, h in homes.items()}), J({k: h['cardroom']['at'] + [h['cardroom']['pin_y']] for k, h in homes.items()}),
       J({k: h['focus_x'] for k, h in homes.items()}), J({k: h['figure'] for k, h in homes.items()}), J({k: h['trophy'] for k, h in homes.items()}), J({k: h['anchors']['frames']['inner'] for k, h in homes.items()})))
src2, n = re.subn(r'const NH = \{.*?\}, NH_CR = .*?, NH_FR = \{.*?\};\n', lambda m: new + '\n', src, count=1, flags=re.S)
if n != 1: raise SystemExit('inline table not found in tc/s4house.js')
open(sp, 'w').write(src2); print('inline tables updated in tc/s4house.js')
