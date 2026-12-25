"""One set face for a still, baked into a copy of the figure (look-cast, 25 Dec): look-acting's sculpted shapes (faceshape.py) plus, for the grin, a proper upper row of teeth that is fitted to the opening after the lips have moved:
it starts under the upper lip and stops just short of the lower one, so no black gap and no lower teeth show.
  python3 blender/lib/castface.py <key> <calm|grin|gut> <out.glb>      (no Blender needed; blender/jobs/cast.py calls it)"""
import os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import faceshape as fs
from scipy.ndimage import gaussian_filter1d
MIX = dict(calm=dict(smile=.10, squint=.05), grin=dict(smile=1.12, teeth=.50, open=.16, squint=.5, browUp=.28, cheeks=.0), roar=dict(fs.EXPR['shout']), gut=dict(browSad=1.05, frown=.72, squint=.22, lookD=.45))
OWN = dict(grin=dict(tlee=dict(smile=1.45, teeth=.36), tpita=dict(smile=1.5, open=.18), tgene=dict(smile=1.45), tbigmal=dict(smile=1.3, open=.24), tgraham=dict(smile=1.5, teeth=0, open=0, squint=.6, browUp=.6), ttama=dict(smile=1.6, browUp=.75, open=.22), ttane=dict(smile=1.5, browUp=.5), thone=dict(smile=1.45, browUp=.5), tbenrobb=dict(smile=1.4), tblair=dict(smile=1.4), tcody=dict(smile=1.4, browUp=.45),
                     tjosh=dict(smile=1.3), tmatt=dict(smile=1.3), tshazza=dict(browUp=.5), trangi=dict(browUp=.45), tdave=dict(smile=1.35, browUp=.45)),
           gut=dict(thaupai=dict(smile=-.7, frown=.95), tpete=dict(smile=-.75, frown=1.0), tmaree=dict(smile=-.6, frown=.95), tfallon=dict(smile=-.65, frown=.95), tkane=dict(smile=-.2), tgaz=dict(smile=-.5)))
CLOSED = {'tgraham'}      # his moustache is modelled across the lips: a closed, pleased smile
WIDTH = [.235, .190, .195, .165, .150, .14]      # central, side, eye tooth, two premolars, molar (shares of the half row, seen along the arch)


def curve(R, x, deg=4):      # a lip edge as one easy line: the sculpt leaves a point in the middle
    c, h = (R[:, 0].min() + R[:, 0].max()) / 2, np.ptp(R[:, 0]) / 2; return np.polyval(np.polyfit((R[:, 0] - c) / h, R[:, 1], deg), (x - c) / h)


def soften(f, P):
    """take the point out of the lower lip: the lip and the skin just under it follow the easy line"""
    R = P[f.lo][np.argsort(P[f.lo, 0])]; x = P[:, 0]; t = np.clip(1 - np.abs(x - f.mc[0]) / ((R[-1, 0] - R[0, 0]) / 2), 0, 1); d = (curve(R, x, 4) - np.interp(x, R[:, 0], R[:, 1])) * fs.ss(t / .25); w = (f.side < 0) * f.front() * (f.hw > .7) * np.exp(-(np.maximum(0, np.interp(x, R[:, 0], R[:, 1]) - P[:, 1]) / (.022 * f.q)) ** 2)
    P = P.copy(); P[:, 1] += d * w; return P


def teeth(f, P):
    """upper row for the posed lips -> points, triangles, colours"""
    q = f.q; o = lambda i: i[np.argsort(P[i, 0])]; up, lo = o(f.up), o(f.lo); x0, x1 = P[f.tips, 0].min(), P[f.tips, 0].max(); cx = f.mc[0]; hw = max(cx - x0, x1 - cx)
    ed = np.cumsum([0] + WIDTH); ed = ed / ed[-1] * 1.0; X, tid, loc = [], [], []
    for sg in (-1, 1):
        for i in range(len(WIDTH)):
            for u in np.linspace(0, 1, 13): X.append(sg * (ed[i] + (ed[i + 1] - ed[i]) * u)); tid.append(i); loc.append(u * 2 - 1)
    ordr = np.argsort(np.array(X) + np.array([.0] * len(X)), kind='stable'); X = np.array(X)[ordr]; tid = np.array(tid)[ordr]; loc = np.array(loc)[ordr]; xs = cx + X * hw * 1.02
    sm = lambda y: gaussian_filter1d(y, 3, mode='nearest'); yu = curve(P[up], xs); yl = curve(P[lo], xs); zu = sm(np.interp(xs, P[up, 0], P[up, 2])); mid = np.abs(X) < .5; gap = np.maximum(yu - yl, 0)
    top = yu + .0042 * q; full = np.percentile(gap[mid], 60); H = np.minimum(gap + .0042 * q - np.where(True, .0004 * q, 0) - .06 * gap, .0250 * q)      # crown height to just above the lower lip
    H = np.maximum(H, .0052 * q); short = np.array([0., .0012, .0002, .0010, .0016, .0022])[tid] * q
    V, C, rows, n = [], [], [], 11; arch = lambda t: (.0060 + .0165 * t ** 2 + .012 * t ** 6) * q
    for r in np.linspace(0, 1, n):      # 0 gum, 1 biting edge
        w = np.sqrt(np.clip(1 - np.abs(loc) ** (2.2 + 5 * (1 - abs(2 * r - .9))), 0, 1)); corner = np.where(r > .8, ((r - .8) / .2) ** 2 * np.abs(loc) ** 6 * .0014, 0) * q
        y = top - H * r + (short + corner) * r; bul = (.0016 * w + .0008 * np.sin(np.pi * min(r * 1.1, 1))) * q; z = zu - arch(np.abs(X)) + bul - .0012 * q * r ** 2
        tone = np.array([.70, .675, .60, .57, .52, .46])[tid]; joint = np.exp(-((1 - np.abs(loc)) / .10) ** 2); shade = (1 - .38 * joint) * (1 - .42 * np.clip(np.abs(X), 0, 1) ** 2.4) * (1 - .16 * (1 - r) ** 2); c = np.array([1., .93, .80])[None] * (tone * shade)[:, None]
        g = np.clip(1 - r / .10, 0, 1)[None] if 0 else 0
        rows.append(np.arange(len(xs)) + len(V) * len(xs)); V.append(np.c_[xs, y, z]); C.append(c)
    V = np.concatenate(V); C = np.concatenate(C); m = len(xs); I = []
    for a in range(n - 1):
        for i in range(m - 1): p = a * m + i; I += [[p, p + m, p + 1], [p + 1, p + m, p + m + 1]]
    k = len(V); back = V[-m:].copy(); back[:, 2] -= .006 * q; back[:, 1] += .002 * q; V = np.vstack([V, back]); C = np.vstack([C, C[-m:] * .5]); I += [t for i in range(m - 1) for t in ([k - m + i, k + i, k - m + i + 1], [k - m + i + 1, k + i, k + i + 1])]      # the edge has a thickness
    print('TEETH gap mm', round(full * 1000, 1), 'crown', round(float(np.median(H[mid])) * 1000, 1), flush=True); return V, np.array(I), C


def face(key, mood, src=None):
    f = fs.Face(key, src).build(); mix = {**MIX[mood], **OWN.get(mood, {}).get(key, {})}; own = f.tune.get('ownteeth') or key in CLOSED; n0 = f.normals(f.P); P, m = f.posed(mix); lips = {tuple(np.round(P[i], 7)) for i in np.r_[f.lo]} if 0 else None; Q = soften(f, P) if mood == 'grin' and not own else P; rim = np.abs(m[:, None] - P[f.lo][None]).max(2) if mood == 'grin' and not own else None
    if rim is not None: k = rim.argmin(1); hit = rim[np.arange(len(m)), k] < .0012 * f.q; m[hit] += (Q - P)[f.lo[k[hit]]]; P = Q
    N = f.N + (f.normals(P) - n0) * ~f.lid[:, None]; f.N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9)
    if mood == 'grin' and not own:
        lab = np.zeros(len(m), int); par = np.arange(len(m))      # drop the old rows and the tongue, keep the cavity: it is the first connected piece
        def root(i):
            while par[i] != i: par[i] = par[par[i]]; i = par[i]
            return i
        for a, b, c in f.mI.tolist(): par[root(a)] = root(b); par[root(b)] = root(c)
        lab = np.array([root(i) for i in range(len(m))]); I = f.mI[lab[f.mI[:, 0]] == lab[0]]; ring = (np.nonzero(lab == lab[0])[0].max()) // 4; cav = np.arange(ring, ring * 4 + 1); m[cav, 2] -= .012 * f.q; V, J, C = teeth(f, P); f.mI = np.vstack([I, J + len(m)]); m = np.vstack([m, V]); f.mC = np.vstack([f.mC, C])
    if mood != 'gut':      # splinters that still bridge the opening
        T = f.I; Y = P[:, 1]; inn = (np.abs(P[T, 0] - f.mc[0]).max(1) < f.mh) & (f.side[T].max(1) > 0) & (f.side[T].min(1) < 0) & f.front()[T].any(1); ln = lambda V: np.linalg.norm(V[T] - V[T[:, [1, 2, 0]]], axis=2).max(1); bad = inn & (ln(P) > 2.2 * ln(f.Pg) + .002); print('SPLINTERS', int(bad.sum()), flush=True); f.I, f.prim = f.I[~bad], f.prim[~bad]
    f.P, f.mV = P, m; f.D = {k: np.zeros_like(P) for k in f.D}; f.mD = {k: np.zeros_like(m) for k in f.mD}; f.n0g = f.normals(P); return f


def bake(key, mood, path, src=None):
    f = face(key, mood, src); keep = fs.NAMES; fs.NAMES = []
    try: e = f.glb(path, src)
    finally: fs.NAMES = keep
    print('FACE', key, mood, 'fit', round(e, 6), 'KB', os.path.getsize(path) // 1024, flush=True); return path


if __name__ == '__main__': bake(*sys.argv[1:5])
