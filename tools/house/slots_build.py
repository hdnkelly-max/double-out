#!/usr/bin/env python3
"""Director's house slot kit (dir-s4-art s4/house/slots) -> the game's files. usage: python3 tools/house/slots_build.py <slots dir>
Copies bare plates, paint masks and library sprites into tools/town/src/art/home/slots/ (tools/town/build.py ships them to
s3/town/art/home/slots/) and writes one manifest, house_slots.json: Director's slots.json (stages, anchors, z, shadows, grade, paints,
defaults) + library.json, with each sprite's pixel size and, for surrounds, the board disc (centre and radius as fractions of the
sprite) that tools/compose.py finds at run time, so the page can place them with the same maths and no image analysis."""
import json, os, sys, shutil
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'town', 'src', 'art', 'home', 'slots')
OUT = os.path.normpath(OUT)
slots = json.load(open(os.path.join(SRC, 'slots.json'))); lib = json.load(open(os.path.join(SRC, 'library.json')))

def disc_of(im):
    a = np.asarray(im.convert('RGBA')).astype(np.int16); r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    m = (al > 200) & (abs(r - g) < 14) & (abs(g - b) < 14) & (r > 35) & (r < 95)
    lab, n = ndimage.label(m)
    if not n: return None
    sz = ndimage.sum(m, lab, range(1, n + 1)); i = int(np.argmax(sz)) + 1; ys, xs = np.nonzero(lab == i)
    cx, cy, rr = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, (xs.max() - xs.min() + ys.max() - ys.min()) / 4
    return [round(cx / im.width, 5), round(cy / im.height, 5), round(rr / im.width, 5)]

if os.path.isdir(OUT): shutil.rmtree(OUT)
for d in ('bare', 'paint', 'lib', 'lib/prints'): os.makedirs(os.path.join(OUT, d))
for st in slots['stages']:
    shutil.copy2(os.path.join(SRC, st['bare']), os.path.join(OUT, st['bare']))
    # the paint mask as an 8-bit webp (lossless): the page reads its pixels on a canvas
    Image.open(os.path.join(SRC, st['paint_mask'])).convert('L').save(os.path.join(OUT, st['paint_mask'].replace('.png', '.webp')), lossless=True)
    st['paint_mask'] = st['paint_mask'].replace('.png', '.webp')
for k, v in lib.items():
    p = os.path.join(SRC, v['file']); im = Image.open(p); shutil.copy2(p, os.path.join(OUT, v['file']))
    v['size'] = [im.width, im.height]
    if v['slot'] == 'surround': v['disc'] = disc_of(im)
# the starter prints for empty card frames (slots['prints'], paths under lib/): copied and sized like the library sprites
prints = []
for f in slots.get('prints', []):
    p = os.path.join(SRC, 'lib', f); im = Image.open(p); shutil.copy2(p, os.path.join(OUT, 'lib', f)); prints.append({'file': 'lib/' + f, 'size': [im.width, im.height]})
doc = dict(slots); doc['lib'] = lib; doc['prints'] = prints
doc['_built'] = 'tools/house/slots_build.py from Director dir-s4-art s4/house/slots (do not edit by hand)'
json.dump(doc, open(os.path.join(OUT, 'house_slots.json'), 'w'), separators=(',', ':'))
print('stages', len(slots['stages']), 'lib', len(lib), 'surround discs', {k: v.get('disc') for k, v in lib.items() if v['slot'] == 'surround'})
