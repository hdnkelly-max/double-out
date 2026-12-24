#!/usr/bin/env python3
"""Your Place: put rendered plates into the game. usage: python3 tools/look/home_wire.py <dir of the look rig's output for look-home (blend-0, blend-1, ...)> [more dirs]
Copies every room plate, lamp-off plate, close-up, scaffold, base and style picture into s4/look/home, inlines house.json into tc/look/40home.js (HS) when one is there,
and rewrites the list of plates that exist (HV) so a level that is not rendered yet falls back to the nearest one that is, never to a hole. Safe to run again."""
import sys, os, re, json, glob, shutil
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); D = os.path.join(R, 's4/look/home'); JS = os.path.join(R, 'tc/look/40home.js'); n = 0
for src in sys.argv[1:]:
    for f in glob.glob(os.path.join(src, '**', '*.webp'), recursive=True):
        rel = os.path.relpath(f, src).split(os.sep); rel = rel[1:] if rel[0].startswith('blend-') else rel; rel = os.path.join(*rel)
        if re.match(r'^((shed|lodge|penthouse)/\w+_\d(_off)?|in/(shed|lodge|penthouse)_\w+_\d|base|look_(lodge|penthouse))\.webp$', rel): os.makedirs(os.path.dirname(os.path.join(D, rel)), exist_ok=True); shutil.copyfile(f, os.path.join(D, rel)); n += 1
    for f in glob.glob(os.path.join(src, '**', 'house.json'), recursive=True):
        t = open(JS).read(); a = t.index('/*HS*/'); b = t.index('/*HS*/', a + 1); open(JS, 'w').write(t[:a] + '/*HS*/' + json.dumps(json.load(open(f)), separators=(',', ':')) + t[b:]); print('house.json inlined')
hv = {s: sorted(os.path.basename(f)[:-5] for f in glob.glob(os.path.join(D, s, '*_[1-3].webp'))) for s in ('shed', 'lodge', 'penthouse')}
t = open(JS).read(); a = t.index('/*HV*/'); b = t.index('/*HV*/', a + 1); open(JS, 'w').write(t[:a] + '/*HV*/' + json.dumps(hv, separators=(',', ':')) + t[b:])
want = [(s, r, l) for s in hv for r in 'oche bar cards trophy workshop stage lounge up yard'.split() for l in ((1, 2) if s == 'shed' else (1, 2, 3))]; miss = ['%s/%s_%d' % q for q in want if '%s_%d' % q[1:] not in hv[q[0]]]
print('copied', n, '| plates', {s: len(v) for s, v in hv.items()}, '| still missing', len(miss), ' '.join(miss)); print('base' if os.path.exists(os.path.join(D, 'base.webp')) else 'NO base.webp')
