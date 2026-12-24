"""The same darts for the live game: no rendering, just the studio model written out small. Writes s4/look/props/model/<id>_b.webp (barrel colour with the grip's shade),
_n.webp (its normal map), _f.webp (flight print) and tc/look/13dartkit.json-in-js data. usage: python3 props_dartkit.py  (from blender/, seconds)"""
import sys, os, json, types
for n_ in ('bpy', 'bpy_extras', 'bpy_extras.object_utils', 'mathutils'): sys.modules[n_] = types.ModuleType(n_)      # numbers and pictures only: Blender never starts
sys.modules['bpy_extras.object_utils'].world_to_camera_view = sys.modules['mathutils'].Vector = sys.modules['mathutils'].Matrix = None
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'props'))
from dartlib import *
from dartspecs import SPECS
from scipy.ndimage import gaussian_filter as gf
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); D = f'{ROOT}/s4/look/props/model'; os.makedirs(D, exist_ok=True); data = {}
s8 = lambda c: np.clip(np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 1e-9, None) ** (1 / 2.4) - .055), 0, 1)
hx = lambda c: '%02x%02x%02x' % tuple(int(v * 255 + .5) for v in s8(np.array(c[:3], float)))
for i, sp in SPECS.items():
    nt, na = 1024, 256; X, A, r, dep, C, Q = grids(sp, nt, na); wide = lambda a: np.concatenate([a] * 3, 1); mid = lambda a: a[:, na:2 * na]; h = mid(gf(wide(dep), (1.2, 1.2))); cav = np.clip(mid(gf(wide(dep), 7)) * 0 + h / max(dep.max(), .05), 0, 1)
    col = C[..., :3] * (1 - .22 * cav[..., None])                       # grooves read about 15% darker on screen, never a black gap
    px = sp['L'] / nt; py = 2 * np.pi * sp['D'] / 2 / na; gx = -(np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px); gy = -(np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * py); k = .55; N = np.stack([gx * k, gy * k, np.ones_like(h)], -1); N /= np.linalg.norm(N, axis=-1)[..., None]; N[..., 0] *= -1; N[..., 1] *= -1
    # image: x runs tip to tail, y round the barrel
    im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8).transpose(1, 0, 2)).resize((512, 128), Image.LANCZOS)
    im(s8(col)).save(f'{D}/{i}_b.webp', 'WEBP', quality=84, method=6); im(N * .5 + .5).save(f'{D}/{i}_n.webp', 'WEBP', quality=88, method=6)
    f = sp['fl']; sh = f.get('sh', 'std'); flight_art(f, sh, False).resize((384, 152), Image.LANCZOS).save(f'{D}/{i}_f.webp', 'WEBP', quality=84, method=6)
    pr = np.interp(np.linspace(0, 1, 40), np.linspace(0, 1, nt), profile(sp.get('shape', 'straight'), np.linspace(0, 1, nt), sp['D'] / 2, sp['L'], sp.get('nose', ('cone', 8)))); pt = sp.get('pt', {})
    data[i] = dict(L=sp['L'], r=[round(float(v), 2) for v in pr], m=round(float(Q[..., 0].mean()), 2), q=round(float(Q[..., 1].mean()), 2), c=hx(C[..., :3].mean((0, 1))), s=sp['stem']['c'][1:], sl=sp['stem'].get('len', 31), sm=1 if sp['stem'].get('ty') == 'ali' else 0, p=hx(M4(pt.get('m', 'steel'))[0]), pl=round(pt.get('len', 32) * .84, 1), f=sh, fb=f['bg'][1:])
out = {}
for k in SHAPES: ys, xl, xr = outline(k); q = np.r_[0:60:4, 59]; out[k] = [[round(float(v), 1) for v in a[q]] for a in (ys, xl, xr)]
js = f'{ROOT}/tc/look/13dartkit.js'; s = open(js).read(); a, b = s.index('/*DATA*/'), s.index('/*END*/'); s = s[:a] + '/*DATA*/' + json.dumps(dict(d=data, w=out), separators=(',', ':')) + s[b:]; open(js, 'w').write(s)
print(len(data), 'darts', sum(os.path.getsize(f'{D}/{f}') for f in os.listdir(D)) // 1024, 'KB')
