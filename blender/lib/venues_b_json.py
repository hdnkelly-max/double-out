# python lib/venues_b_json.py <opens|dpnz> <dir with <key>_lights.json> <out dir> <white 0..1>
import sys, json, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib
key, src, out, white = sys.argv[1:5]; V = importlib.import_module('venues_b_' + key); L = json.load(open(f'{src}/{key}_lights.json')); E = {k: v['power'] * max(v['color']) / v['dist'] ** 2 for k, v in L.items()}
f = lambda k, hi: dict(dir=L[k]['dir'], color=L[k]['color'], intensity=round(min(hi, 2.5 * E[k] / E['key']), 2))
c = V.SHOTS['pane']['cam']; P = V._P; import math as m
J = dict(curve=dict(type='exp', p=.5), groups=dict(rest='full', **V.JSON['groups']), envGain=1, key=f('key', 3), rim=f('rim', 3), fill=f('fill', .9), shadow=V.JSON['shadow'], exposure=1, haze=V.JSON['haze'], white=round(float(white), 3),
         camera={k: dict(height=round(V.SHOTS[k]['cam']['loc'][2] - (P.z if k != 'walk' else 0), 2), vfov=V.SHOTS[k]['cam']['lens_v'], lensEq=round(18 / (m.tan(m.radians(V.SHOTS[k]['cam']['lens_v']) / 2) * max(1, V.SHOTS[k]['size'][0] / V.SHOTS[k]['size'][1])))) for k in ('pane', 'walk', 'oche')})
J['walk'] = dict(key=dict(dir=[-.65, .24, .72] if key == 'opens' else [-.63, .21, .75], color=[1, .72, .5], intensity=3.4))   # on the walk the face is the brightest skin in the frame: warm key at head height, front left
json.dump(J, open(f'{out}/{key}.json', 'w'), separators=(',', ':')); print(json.dumps(J, indent=1))
