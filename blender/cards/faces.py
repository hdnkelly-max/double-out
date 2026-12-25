"""Faces that act, for the card shoot. faces.get('tpita', 'gutted') -> path of a glb with that expression baked in (made once per figure, kept in TMP).
The sculpted moves are look-acting's (faceshape.py). Here the one step that needs a graphics card, the straight-on picture of the head, is drawn in numpy, so it runs on any machine."""
import sys, os, json, struct, types, subprocess
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); TMP = os.environ.get('FACETMP', '/tmp/cards_faces')
EXPR = dict(happy=dict(smile=.75, squint=.25, browUp=.15), grin=dict(smile=1.1, teeth=.55, open=.10, squint=.45, browUp=.2), laugh=dict(open=.75, teeth=.6, smile=1.05, squint=.7, browUp=.35, wide=.25), roar=dict(open=1.15, teeth=.35, wide=.5, browUp=.6, wideEye=.5, smile=.25), shout=dict(open=1.05, teeth=.45, browDown=.75, squint=.45, wide=.25), grit=dict(teeth=1., wide=.45, browDown=1., squint=.6),
            gutted=dict(browSad=1., frown=.9, squint=.25, lookD=.7, open=.08), wail=dict(browSad=1.1, open=.75, frown=.5, wide=.3, squint=.3), wince=dict(blinkL=.96, blinkR=.96, teeth=.75, browDown=.8, wide=.5, smile=.15), surprise=dict(browUp=1.1, wideEye=1., open=.55, pucker=.25), focus=dict(browDown=.85, squint=.75, frown=.22), smirk=dict(smileL=1.15, smileR=.1, squint=.3, browUp=.35),
            proud=dict(smile=.55, browUp=.35, squint=.3), sad=dict(browSad=.9, frown=.7, lookD=.4), angry=dict(browDown=1.1, squint=.35, frown=.45, teeth=.15), blow=dict(pucker=1., open=.08, browUp=.3), puff=dict(cheeks=1., pucker=.25, browUp=.6), tongue=dict(tongue=1., open=.42, smile=.7, squint=.4, browUp=.4), wink=dict(blinkL=1., smile=.75, browUp=.2), bliss=dict(blinkL=1., blinkR=1., smile=.7, browUp=.4), asleep=dict(blinkL=1., blinkR=1., open=.22, frown=.1), sing=dict(blinkL=.96, blinkR=.96, open=.9, browSad=.7, browUp=.4), tired=dict(blinkL=.40, blinkR=.40, browSad=.5, frown=.35), cringe=dict(teeth=.9, wide=.7, browSad=.9, browUp=.5, wideEye=.4), ooh=dict(pucker=.8, open=.45, browUp=1., wideEye=.8), spew=dict(open=.9, cheeks=.6, browSad=.8, blinkL=.85, blinkR=.85))
_F = None
def _load():
    global _F
    if _F: return _F
    try: import scipy.ndimage
    except ImportError: subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'scipy'], check=True)
    for m in ('gl', 'moderngl'): sys.modules.setdefault(m, types.ModuleType(m))
    sys.path[:0] = [ROOT + '/blender/lib', ROOT + '/tools/anim']; src = open(HERE + '/faceshape.py').read().replace("R0 = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))", 'R0 = %r' % ROOT); _F = types.ModuleType('faceshape_cards'); _F.__file__ = HERE + '/faceshape.py'; exec(compile(src, 'faceshape.py', 'exec'), _F.__dict__); _F.Face.maps = maps; return _F
def maps(s, n=900):
    from scipy.ndimage import gaussian_filter, map_coordinates
    P, I = s.P, s.I; h = s.hw > .5; c = P[h]; s.cx = (c[:, 0].min() + c[:, 0].max()) / 2; s.cyy = (c[:, 1].min() + c[:, 1].max()) / 2; s.ext = max(np.ptp(c[:, 0]), np.ptp(c[:, 1])) / 2 * 1.02; s.n = n
    X = ((P[:, 0] - s.cx) / s.ext * .5 + .5) * n - .5; Y = ((P[:, 1] - s.cyy) / s.ext * .5 + .5) * n - .5; Zb = np.full((n, n), -9., 'f4'); UV = np.zeros((n, n, 2), 'f4'); T = np.stack([X, Y, P[:, 2], s.U[:, 0], s.U[:, 1]], 1)[I]
    lo = np.floor(T[:, :, :2].min(1)).astype(int).clip(0, n); hi = (np.ceil(T[:, :, :2].max(1)).astype(int) + 1).clip(0, n)
    for t, (x0, y0), (x1, y1) in zip(T, lo, hi):
        if x1 <= x0 or y1 <= y0: continue
        (ax, ay), (bx, by), (cx, cy) = t[:, :2]; det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if abs(det) < 1e-9: continue
        gx, gy = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1)); v = ((gx - ax) * (cy - ay) - (cx - ax) * (gy - ay)) / det; w = ((bx - ax) * (gy - ay) - (gx - ax) * (by - ay)) / det; u = 1 - v - w; m = (u >= -1e-6) & (v >= -1e-6) & (w >= -1e-6)
        if not m.any(): continue
        z = u * t[0, 2] + v * t[1, 2] + w * t[2, 2]; o = Zb[y0:y1, x0:x1]; m &= z > o
        if m.any(): o[m] = z[m]; q = UV[y0:y1, x0:x1]; q[m] = (u[..., None] * t[0, 3:] + v[..., None] * t[1, 3:] + w[..., None] * t[2, 3:])[m]
    H, W = s.col.shape[:2]; s.cov = Zb > -8.9; uu, vv = (UV[..., 0] % 1.) * W - .5, (UV[..., 1] % 1.) * H - .5; s.alb = np.stack([map_coordinates(s.col[..., k].astype('f4'), [vv, uu], order=1, mode='nearest') for k in range(3)], -1) * s.cov[..., None]
    s.Z = np.where(s.cov, Zb, np.nan); z = np.where(s.cov, Zb, 0.); w = s.cov.astype('f4'); r_ = lambda r: r / 1000 / (2 * s.ext / n); s.Zs = {r: gaussian_filter(z, r_(r)) / np.maximum(gaussian_filter(w, r_(r)), 1e-3) for r in (3, 6)}; s.Zf = np.where(s.cov, z, s.Zs[6])
def _src(key):
    for d in (os.environ.get('CHARS', ''), ROOT + '/s4/look/chars'):
        if d and os.path.exists(os.path.join(d, key + '.glb')): return os.path.join(d, key + '.glb')
def morph(key):
    p = os.path.join(TMP, key + '_m.glb')
    if not os.path.exists(p): os.makedirs(TMP, exist_ok=True); src = _src(key); f = _load().Face(key, src=src); f.build(); f.glb(p + '~', src=src); os.replace(p + '~', p)
    return p
def get(key, face, k=1.):
    """face: a name in EXPR or a dict of moves; k = how much"""
    mix = {}
    for n, v in (EXPR[face] if isinstance(face, str) else face).items():
        for q in (('smileL', 'smileR') if n == 'smile' else (n,)): mix[q] = mix.get(q, 0) + v * k
    out = os.path.join(TMP, '%s_%08x.glb' % (key, hash(tuple(sorted(mix.items()))) & 0xffffffff))
    if os.path.exists(out): return out
    d = open(morph(key), 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); b = d[28 + n:]; names = j['meshes'][0]['extras']['targetNames']; B = bytearray(); bv = []
    def rd(i): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); return np.frombuffer(b, 'f4', a['count'] * 3, o).reshape(-1, 3)
    new = {}
    for me in j['meshes']:
        for p in me['primitives']:
            for at in ('POSITION', 'NORMAL'):
                v = rd(p['attributes'][at]).astype('f8').copy()
                for nm, t in zip(names, p.get('targets', [])):
                    if mix.get(nm) and at in t: v += rd(t[at]) * mix[nm]
                if at == 'NORMAL': v /= np.linalg.norm(v, axis=1, keepdims=True) + 1e-9
                new[p['attributes'][at]] = v.astype('f4')
            p.pop('targets', None)
        me.pop('weights', None); me.pop('extras', None)
    used = {i for me in j['meshes'] for p in me['primitives'] for i in [*p['attributes'].values(), p['indices']]} | {s['inverseBindMatrices'] for s in j.get('skins', [])}; ren = {}; acc = []
    def put(raw): B.extend(b'\0' * (-len(B) % 4)); bv.append(dict(buffer=0, byteOffset=len(B), byteLength=len(raw))); B.extend(raw); return len(bv) - 1
    for i in sorted(used):
        a = dict(j['accessors'][i]); v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0)
        if i in new: a['min'], a['max'] = new[i].min(0).tolist(), new[i].max(0).tolist(); a.pop('byteOffset', None); a['bufferView'] = put(new[i].tobytes())
        else: st = v.get('byteStride'); a['bufferView'] = put(b[o:o + v['byteLength']]); st and bv[-1].update(byteStride=st)
        ren[i] = len(acc); acc.append(a)
    for me in j['meshes']:
        for p in me['primitives']: p['attributes'] = {k_: ren[i] for k_, i in p['attributes'].items()}; p['indices'] = ren[p['indices']]
    for s in j.get('skins', []): s['inverseBindMatrices'] = ren[s['inverseBindMatrices']]
    for im in j.get('images', []): v = j['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0); im['bufferView'] = put(b[o:o + v['byteLength']])
    j.pop('animations', None); j['accessors'] = acc; j['bufferViews'] = bv; B.extend(b'\0' * (-len(B) % 4)); j['buffers'] = [dict(byteLength=len(B))]; h = json.dumps(j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
    open(out, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(B)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B)); return out
if __name__ == '__main__':
    import time
    for k in sys.argv[1:]: t = time.time(); print(k, get(k, 'gutted'), get(k, 'roar'), round(time.time() - t, 1), flush=True)
