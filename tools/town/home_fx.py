#!/usr/bin/env python3
"""Writes the plate-space rectangles tc/s4homefx.js needs (walls, floor, rug, window, door, board, cards, cabinet) from
s3/town/art/home/home_new.json into tc/s4homefx.js between the FX-DATA markers. Run after tools/town/home_new.py."""
import json, re, os
R = os.path.join(os.path.dirname(__file__), '..', '..')
d = json.load(open(os.path.join(R, 's3/town/art/home/home_new.json')))['homes']
r4 = lambda v: [round(x, 4) for x in v]
out = {}
for k, h in d.items():
    a = h['anchors']
    out[k] = {'fj': a['floor_join'], 'rug': r4(a['rug']), 'win': r4(a['window']), 'door': r4(h['cardroom']['door']), 'board': r4(a['board']['plaque']), 'cards': r4(a['frames']['grid']),
              'phone': r4(a['phone']), 'oche': r4(a['oche']), 'cab': r4(h['trophy']['zone'])}
p = os.path.join(R, 'tc/s4homefx.js'); s = open(p).read()
s2 = re.sub(r'(/\*FX-DATA\*/).*?(/\*END-FX-DATA\*/)', lambda m: m.group(1) + ' const FX = ' + json.dumps(out, separators=(',', ':')) + '; ' + m.group(2), s, flags=re.S)
open(p, 'w').write(s2); print('FX data for', ', '.join(out))
