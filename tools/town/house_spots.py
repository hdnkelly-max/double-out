#!/usr/bin/env python3
"""Director's per-stage hotspots (dir-s4-art s4/house/spots.json, % of the 3:2 plate) -> the house hub's sidecars
tools/town/src/art/home/home_int_<id>.hot.json (fractions 0..1). usage: python3 tools/town/house_spots.py <spots.json>
 - glow: centred on the object (c), an ellipse rx/ry (fractions of the plate's width/height): static, soft, behind the marker
 - marker (x, y): on a corner of the object's box, never on the object (Producer 10:49): board top-left, cards top-right,
   shelf bottom-left, phone top-right; the hub nudges it inside the room if the phone's crop would cut it
 - at: where the game draws your cards (the object's centre) and trophies (Director's pin x: the visible part of the shelf)"""
import json, sys, os
src = json.load(open(sys.argv[1]))
OUT = os.path.join(os.path.dirname(__file__), 'src/art/home')
OFF = {'board': (-0.02, -0.01)}   # the Practice marker stands off the board's rim (Director P2)
CORNER = {'board': (0, 1), 'cards': (2, 1), 'shelf': (0, 3), 'phone': (2, 1)}   # (x index, y index) into box [x0,y0,x1,y1]
for st in src['stages']:
    spots = {}
    for k, v in st['spots'].items():
        b, c, g, pin = v['box'], v['c'], v['glow'], v['pin']
        xi, yi = CORNER[k]
        dx, dy = OFF.get(k, (0, 0))
        o = {'x': round(b[xi] / 100 + dx, 4), 'y': round(b[yi] / 100 + dy, 4), 'c': [round(c[0] / 100, 4), round(c[1] / 100, 4)],
             'gr': [round(g[0] / 100, 4), round(g[1] / 100, 4)], 'box': [round(x / 100, 4) for x in b]}
        if k == 'cards': o['at'] = [round(c[0] / 100, 4), round(c[1] / 100, 4)]
        if k == 'shelf': o['at'] = [round(pin[0] / 100, 4), round(c[1] / 100, 4)]
        spots[k] = o
    doc = {'plate': 'home_int_%s.webp' % st['id'], 'stage': st['stage'], 'name': st['name'],
           'note': "From Director's spots.json (house hub). x, y = the marker, on a corner of the object's box (never over it); c, gr = the static glow's centre and ellipse radii; box = the object; at = where the game draws your cards / trophies. All fractions of the plate (0..1). Regenerate with tools/town/house_spots.py.",
           'spots': spots}
    json.dump(doc, open(os.path.join(OUT, 'home_int_%s.hot.json' % st['id']), 'w'), indent=1)
    print(st['id'], {k: (v['x'], v['y']) for k, v in spots.items()})
