# The modelled hands (look-chars): finger poses, dart seats and hand axes of every figure, packed small for the game.
#   python3 tools/anim/hands.py <dir with <key>.json> -> s4/look/anim/hands.json
# c: the shapes that are the same on everybody, first joints as a turn from `clap` | f: per figure: its clap joints, the shapes fitted to its own hand, the hand's axes at rest, what it holds
import sys, os, json, glob, numpy as np
R0 = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); FN = ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']; OWN = ['grip', 'spares', 'glass', 'cup']
def mul(a, b): x, y, z, w = a; X, Y, Z, W = b; return [w * X + x * W + y * Z - z * Y, w * Y - x * Z + y * W + z * X, w * Z + x * Y - y * X + z * W, w * W - x * X - y * Y - z * Z]
r = lambda v: [round(float(x), 4) + 0. for x in v]; inv = lambda q: [-q[0], -q[1], -q[2], q[3]]
J = {os.path.basename(p)[:-5]: json.load(open(p)) for p in sorted(glob.glob(sys.argv[1] + '/*.json'))}; ref = J['hayden']['hands']; out = {'v': 1, 'c': {}, 'f': {}}
for s in ('Left', 'Right'):
    S = ref[s]['shapes']; out['c'][s[0]] = {k: [r(mul(inv(S['clap'][f + '1']), v[f + '1']) + v[f + '2'] + v[f + '3']) for f in FN] for k, v in S.items() if k not in OWN}
    for k, j in J.items():
        h = j['hands'][s]; S = h['shapes']; out['f'].setdefault(k, {})[s[0]] = {'b': [r(S['clap'][f + '1']) for f in FN], 'own': {n: [r(S[n][f + '1'] + S[n][f + '2'] + S[n][f + '3']) for f in FN] for n in OWN}, 'len': h['length'], 'x': r(h['restX']), 'y': r(h['restY']),
            'grip': r(h['hold']['grip']['seat'] + h['hold']['grip']['axis']), 'spares': [r(q['seat'] + q['axis']) for q in h['hold']['spares']]}
s = json.dumps(out, separators=(',', ':')); open(R0 + '/s4/look/anim/hands.json', 'w').write(s); print(len(J), 'figures', len(s) // 1024, 'KB')
