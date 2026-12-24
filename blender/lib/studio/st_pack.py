# Light groups -> the game's files: <name>.webp (base), _a _b _c _s (light on black, half size), <name>.json (camera, floor and screen in view space).
import os, json, sys, math, numpy as np, cv2
from PIL import Image
import sk_post as K
OUT = os.environ.get('OUT', '/tmp/venc/out')
GR = dict(ev=-1.2, hz=.0025, bk=.5, gk=1., bl=.07, sat=1.06, vig=.16, ev_c=.35, ev_s=.35)
LV = {}     # per picture exposure and air
import math as _m
def _lv(base=.82, a=.5, b=.9, c=.62, s=.85, bk=.45): l = lambda k: _m.log2(k); return dict(hz=.0004, bk=bk, ev_base=l(base), ev_a=l(a), ev_b=l(b), ev_c=.35 + l(c), ev_s=.35 + l(s))
for _n in ('palace', 'tt'): LV[_n + '_gate'] = _lv(); LV[_n + '_hall'] = _lv(.85, .8, .9, .62, .85, .65); LV[_n + '_ramp'] = _lv(.80, .75, .8, .62, .75, .65)
def curve(x): return K.T_(x)
def geo(n):
    s = json.load(open(os.path.join(OUT, n + '.set.json'))); M = np.array(s['cam']); R = M[:3, :3]; o = M[:3, 3]; v = lambda p: [round(float(a), 4) for a in R.T @ (np.array(p) - o)]
    t = 12 / s['lens']; w = [v(p) for p in s['walk']]; xs = [abs(p[0]) for p in w]; zs = [p[2] for p in w]
    return dict(vfov=round(math.degrees(2 * math.atan(t)), 3), hz=round(.5 + s['shift'], 4), ch=round(-w[0][1], 4), asp=9 / 16, floor=[max(xs), round(min(-.3, max(zs)), 3), min(zs)], wall=[v(p) for p in s['wall']] if s.get('wall') else None)
def lin(n, **kw):
    d = dict(GR, **LV.get(n, {})); d.update(kw); out = {}
    for g in ('base', 'a', 'b', 'c', 's'):
        if os.path.exists(os.path.join(OUT, f'{n}_{g}.npz')):
            e = dict(d); e['ev'] = d['ev'] + d.get('ev_' + g, 0.); e.pop('ev_' + g, None); [e.pop(k, None) for k in list(e) if k.startswith('ev_')]; out[g] = K.group(OUT, n, g, **e)[0]
    return out
def pack(n, dst=None, **kw):
    dst = dst or OUT; L = lin(n, **kw); j = geo(n); caps = dict(base=140, a=40, b=30, c=45, s=30)
    for g, im in L.items(): K.webp(curve(im), os.path.join(dst, n + ('' if g == 'base' else '_' + g) + '.webp'), caps[g])
    j['groups'] = [g for g in L if g != 'base']; json.dump(j, open(os.path.join(dst, n + '.json'), 'w')); full = sum(cv2.resize(L[g], (540, 960), interpolation=cv2.INTER_AREA) for g in L); Image.fromarray((np.clip(curve(full), 0, 1) * 255).astype('uint8')).save(os.path.join(dst, n + '_full.jpg'), quality=90)
    # a small linear copy of each group, so exposure can be tuned without another render
    sm = lambda im: cv2.resize(im, (432, 768), interpolation=cv2.INTER_AREA).astype(np.float16); Z = {}
    for g in L:      # picture without air, haze alone, beams alone (each times 1): any mix can be tried later
        a = K.group(OUT, n, g, hz=0, bk=0, bl=.07, vig=.16)[0]; Z[g] = sm(a); Z[g + '_h'] = sm(K.group(OUT, n, g, hz=.01, bk=0, bl=.07, vig=.16)[0] - a); Z[g + '_k'] = sm(K.group(OUT, n, g, hz=0, bk=1, bl=.07, vig=.16)[0] - a)
    np.savez_compressed(os.path.join(dst, n + '.lin.npz'), **Z)
    for g in L:
        if os.environ.get('KEEP') != '1':
            try: os.remove(os.path.join(OUT, f'{n}_{g}.npz'))
            except OSError: pass
if __name__ == '__main__': pack(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
