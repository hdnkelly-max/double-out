"""Faces for the figures (look-acting, 24 Dec). Builds, from one figure's glb and its 478 landmarks, everything a closed one-piece head needs to act:
  1. a finer mesh round eyes, brows and mouth (new points lie on the old triangles, so nothing changes at rest)
  2. a real cut along the lip line, corner to corner, and a mouth behind it (dark cavity, tooth rows, tongue)
  3. the shapes named in docs/look/ANIM.md, sculpted as smooth moves of the skin; the jaw turns as one piece, so beard and lip pictures never stretch
The figure's own vertices keep their order and values: new ones are written as mixes of old ones, so a rebuilt picture set still fits (tests/look-faces.js).
Frame: canonical (tools/anim/rigs.py): metres at 1.78 m, y up, faces +z, his left +x."""
import sys, os, io, json, numpy as np
R0 = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path[:0] = [R0 + '/tools/anim', R0 + '/blender/lib']
import rigs, gl, moderngl
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
NAMES = ['blinkL', 'blinkR', 'squint', 'wideEye', 'lookL', 'lookR', 'lookU', 'lookD', 'browUp', 'browDown', 'browSad', 'smile', 'frown', 'wide', 'pucker', 'open', 'teeth', 'cheeks', 'tongue']
REU = [33, 246, 161, 160, 159, 158, 157, 173, 133]; REL = [33, 7, 163, 144, 145, 153, 154, 155, 133]; LEU = [263, 466, 388, 387, 386, 385, 384, 398, 362]; LEL = [263, 249, 390, 373, 374, 380, 381, 382, 362]
RB = [70, 63, 105, 66, 107]; LB = [300, 293, 334, 296, 336]; RBL = [46, 53, 52, 65, 55]; LBL = [276, 283, 282, 295, 285]
INU = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308]; INL = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308]
ss = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1)); G = lambda d, r: np.exp(-(d / r) ** 2)
def image(j, b, i):
    t = j['textures'][i]; s = t.get('source', t.get('extensions', {}).get('EXT_texture_webp', {}).get('source')); q = j['bufferViews'][j['images'][s]['bufferView']]; o = q.get('byteOffset', 0); return np.asarray(Image.open(io.BytesIO(b[o:o + q['byteLength']])).convert('RGB'))
class Face:
    def __init__(s, k, src=None, tune=None):
        s.k = k; f = s.f = rigs.load(src or f'{R0}/s4/look/chars/{k}.glb'); s.tune = tune or {}; LM = np.array(json.load(open(R0 + '/blender/data/chars_landmarks.json'))[k]); v = json.load(open(R0 + '/blender/data/chars_view.json'))[k]; HB = s.HB = f['B']['Head'][0]
        s.P, s.N, s.U, s.I, s.prim = f['P'].copy(), f['N'].copy(), f['U'].copy(), f['I'].astype(int).copy(), np.asarray(f['prim']).copy(); s.n0 = len(s.P); s.mix = [{i: 1.} for i in range(s.n0)]
        nR = f['R'][:3, :3]; W = np.stack([np.eye(3)] * 1); s.N = s.N / (np.linalg.norm(s.N, axis=1, keepdims=True) + 1e-9)
        if abs(nR[0, 0]) < .9: s.N = s.N @ nR.T
        ix = {n: i for i, n in enumerate(f['names'])}; s.hw = (f['w'] * np.isin(f['J'], [ix[n] for n in ('Head', 'HeadTop_End') if n in ix])).sum(1)
        m = f['j']['materials'][0]; s.col = image(f['j'], f['b'], m['pbrMetallicRoughness']['baseColorTexture']['index']); q = m['pbrMetallicRoughness'].get('metallicRoughnessTexture'); s.orm = image(f['j'], f['b'], q['index']) if q else np.full((4, 4, 3), (255, 140, 0), 'u1'); s.nrm = image(f['j'], f['b'], m['normalTexture']['index'])
        # landmarks: that view is a mild perspective from 8 body heights away; undo it with the depth under each point
        px = LM[:, 0] / v['W'] * 2 - 1; py = LM[:, 1] / v['W'] * 2 - 1; x = px * v['half'] * 1.78 + HB[0]; y = (v['cy'] - py * v['half']) * 1.78; cy = v['cy'] * 1.78; s.L = np.c_[x, y]; s.maps(); d = v['d'] * 1.78
        for _ in range(2): z = s.zat(s.L); s.L = np.c_[HB[0] + (x - HB[0]) * (d - z) / d, cy + (y - cy) * (d - z) / d]
        s.io = np.linalg.norm(s.L[REU].mean(0) - s.L[LEU].mean(0)); s.q = s.io / .158
    def maps(s, n=900):
        """straight-on pictures of the head: depth and colour, half a millimetre a pixel"""
        P, I = s.P, s.I; h = s.hw > .5; c = P[h]; s.cx = (c[:, 0].min() + c[:, 0].max()) / 2; s.cyy = (c[:, 1].min() + c[:, 1].max()) / 2; s.ext = max(np.ptp(c[:, 0]), np.ptp(c[:, 1])) / 2 * 1.02; C = gl.C
        p = C.program(vertex_shader='#version 330\nin vec3 a;in vec2 u;uniform vec3 c;out vec2 v;out float z;void main(){v=u;z=a.z;gl_Position=vec4((a.x-c.x)/c.z,(a.y-c.y)/c.z,-a.z,1);}', fragment_shader='#version 330\nin vec2 v;in float z;uniform sampler2D T;layout(location=0) out vec4 o;layout(location=1) out vec4 d;void main(){o=texture(T,v,-1.);d=vec4(z,v,1);}')
        vb = C.buffer(np.hstack([P, s.U]).astype('f4').tobytes()); va = C.vertex_array(p, [(vb, '3f 2f', 'a', 'u')], C.buffer(I.astype('i4').tobytes())); t0 = C.texture((n, n), 4); t1 = C.texture((n, n), 4, dtype='f4'); fb = C.framebuffer([t0, t1], C.depth_renderbuffer((n, n))); fb.use(); fb.clear(0, 0, 0, 0); C.enable(moderngl.DEPTH_TEST); gl.tex(s.col).use(0); p['c'].value = (s.cx, s.cyy, s.ext); va.render(); s.n = n
        s.alb = np.frombuffer(t0.read(), 'u1').reshape(n, n, 4)[..., :3].astype('f4'); d = np.frombuffer(t1.read(), 'f4').reshape(n, n, 4); s.cov = d[..., 3] > .5; s.Z = np.where(s.cov, d[..., 0], np.nan); z = np.where(s.cov, d[..., 0], 0.); w = s.cov.astype('f4'); s.Zs = {r: gaussian_filter(z, r / 1000 / (2 * s.ext / n)) / np.maximum(gaussian_filter(w, r / 1000 / (2 * s.ext / n)), 1e-3) for r in (3, 6)}; s.Zf = np.where(s.cov, z, s.Zs[6])
    def px(s, xy): return ((xy[:, 1] - s.cyy) / s.ext * .5 + .5) * s.n - .5, ((xy[:, 0] - s.cx) / s.ext * .5 + .5) * s.n - .5
    def zat(s, xy, m=None): r, c = s.px(xy); return map_coordinates(s.Zf if m is None else s.Zs[m], [r, c], order=1, mode='nearest')
    # ---------- 1. finer where it moves
    def front(s): z = s.zat(s.P[:, :2]); return (s.P[:, 2] > z - .012) & (s.P[:, 2] > s.HB[2] + .02)
    def add(s, a, b, t): # a point on the edge a-b
        m = {}; [m.__setitem__(i, m.get(i, 0) + w * (1 - t)) for i, w in s.mix[a].items()]; [m.__setitem__(i, m.get(i, 0) + w * t) for i, w in s.mix[b].items()]; s.mix.append(m); s.np_.append(s.gP(a) * (1 - t) + s.gP(b) * t); return s.n1 + len(s.np_) - 1
    def gP(s, i): return s.P[i] if i < s.n1 else s.np_[i - s.n1]
    def begin(s): s.n1 = len(s.P); s.np_ = []
    def commit(s):
        if s.np_:
            Q = np.array(s.np_); M = s.mix[s.n1:]; N = np.array([sum(s.f_N[i] * w for i, w in m.items()) for m in M]); U = np.array([sum(s.f['U'][i] * w for i, w in m.items()) for m in M]); s.P = np.vstack([s.P, Q]); s.N = np.vstack([s.N, N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9)]); s.U = np.vstack([s.U, U]); s.hw = np.r_[s.hw, [sum(s.f_hw[i] * w for i, w in m.items()) for m in M]]
    def split(s, marks): # marks {(lo, hi): t from lo}; every triangle is cut to fit, so no gaps
        s.begin(); new = {}; T, pr = [], []
        for e, t in marks.items(): new[e] = s.add(e[0], e[1], t)
        def E(a, b): return new.get((a, b) if a < b else (b, a))
        for (a, b, c), p in zip(s.I.tolist(), s.prim):
            m = [E(a, b), E(b, c), E(c, a)]; k = sum(x is not None for x in m)
            if k == 0: out = [(a, b, c)]
            elif k == 3: out = [(a, m[0], m[2]), (m[0], b, m[1]), (m[2], m[1], c), (m[0], m[1], m[2])]
            else:
                while m[0] is None or (k == 2 and m[1] is None): a, b, c = b, c, a; m = m[1:] + m[:1]
                if k == 1: out = [(a, m[0], c), (m[0], b, c)]
                else:
                    out = [(m[0], b, m[1])]; d1 = np.linalg.norm(s.gP(a) - s.gP(m[1])); d2 = np.linalg.norm(s.gP(m[0]) - s.gP(c)); out += [(a, m[0], m[1]), (a, m[1], c)] if d1 < d2 else [(a, m[0], c), (m[0], m[1], c)]
            T += out; pr += [p] * len(out)
        s.commit(); s.I = np.array(T); s.prim = np.array(pr); return new
    def edges(s): e = np.sort(np.vstack([s.I[:, [0, 1]], s.I[:, [1, 2]], s.I[:, [2, 0]]]), 1); return np.unique(e, axis=0)
    def target(s, M): # wanted edge length at a point
        q = s.q; x, y = M[:, 0], M[:, 1]; o = np.full(len(M), .05); lx = s.L[INU][:, 0]; ly = (s.L[INU][:, 1] + s.L[INL][:, 1]) / 2; dm = np.hypot(np.maximum(0, np.maximum(lx.min() - x, x - lx.max())), y - np.interp(x, lx, ly)); o = np.minimum(o, .0040 + np.maximum(0, dm - .010 * q) * .16)
        for U in (REU, LEU): c = s.L[U].mean(0); e = np.hypot((x - c[0]) / 1.55, y - c[1] + .002); o = np.minimum(o, .0034 + np.maximum(0, e - .024 * q) * .22)
        for B in (RB, LB): d = np.min(np.hypot(x[:, None] - s.L[B][:, 0], y[:, None] - s.L[B][:, 1]), 1); o = np.minimum(o, .008 + np.maximum(0, d - .012) * .3)
        return o * s.tune.get('fine', 1.)
    def refine(s, passes=5):
        s.f_N = s.N.copy(); s.f_hw = s.hw.copy()
        for _ in range(passes):
            e = s.edges(); fr = s.front() & (s.hw > .7); e = e[fr[e[:, 0]] & fr[e[:, 1]]]; A, B = s.P[e[:, 0]], s.P[e[:, 1]]; l = np.linalg.norm(A - B, axis=1); k = l > s.target((A + B) / 2) * 1.35
            if k.sum() < 8: break
            s.split({(a, b): .5 for a, b in e[k].tolist()})
    # ---------- 2. the cut
    def lipline(s):
        """darkest path from corner to corner, near the landmarks"""
        a, b = s.L[78], s.L[308]; t = s.tune.get('corner', .0); a = a + (b - a) * t; b = b - (b - a) * t; n = 160; xs = np.linspace(a[0], b[0], n); base = np.interp(xs, s.L[INU][:, 0], (s.L[INU][:, 1] + s.L[INL][:, 1]) / 2); off = np.linspace(-.009, .009, 61) * s.q; lum = s.alb @ np.array([.3, .6, .1]); lum = gaussian_filter(lum, 1.0); g = np.array([map_coordinates(lum, s.px(np.c_[xs, base + o]), order=1) for o in off]).T
        g = (g - g.mean(1, keepdims=True)) / (g.std(1, keepdims=True) + 6) + (off / (.007 * s.q)) ** 2 * .55; w = np.abs(np.linspace(-1, 1, n)); g += (off / (.0025 * s.q)) ** 2 * ss((w - .82) / .18)[:, None] * .8; D = g.copy(); K = np.zeros(g.shape, int)
        for i in range(1, n):
            c = np.stack([np.pad(D[i - 1], 3, constant_values=9e9)[3 + k:3 + k + 61] + abs(k) * .12 for k in (-3, -2, -1, 0, 1, 2, 3)]); K[i] = c.argmin(0) - 3; D[i] += c.min(0)
        j = int(D[-1].argmin()); y = np.zeros(n)
        for i in range(n - 1, -1, -1): y[i] = base[i] + off[j]; j = int(np.clip(j + K[i][j], 0, 60))
        s.lx, s.ly = xs, gaussian_filter(y, 2.2, mode='nearest'); s.mc = np.array([(xs[0] + xs[-1]) / 2, np.interp((xs[0] + xs[-1]) / 2, s.lx, s.ly)]); s.mh = (xs[-1] - xs[0]) / 2; return xs, s.ly
    def yl(s, x): return np.interp(x, s.lx, s.ly)
    def cut(s):
        s.lipline(); x0, x1 = s.lx[0], s.lx[-1]; fr = s.front() & (np.abs(s.P[:, 1] - s.mc[1]) < .05) & (s.hw > .7); F = s.P[:, 1] - s.yl(s.P[:, 0]); near = np.abs(F) < .00035; e = s.edges(); e = e[fr[e[:, 0]] & fr[e[:, 1]]]; marks = {}; on = set(np.nonzero(near & fr & (s.P[:, 0] > x0) & (s.P[:, 0] < x1))[0].tolist())
        for a, b in e.tolist():
            if a in on or b in on or F[a] * F[b] >= 0: continue
            lo, hi = 0., 1.
            for _ in range(18): m = (lo + hi) / 2; p = s.P[a] * (1 - m) + s.P[b] * m; fm = p[1] - s.yl(p[0]); lo, hi = (m, hi) if fm * F[a] > 0 else (lo, m)
            p = s.P[a] * (1 - m) + s.P[b] * m
            if x0 < p[0] < x1: marks[(a, b)] = m
        new = s.split(marks); on |= set(new.values()); on = np.array(sorted(on)); xo = s.P[on, 0]; tip = (xo < xo.min() + 1e-5) | (xo > xo.max() - 1e-5); s.tips = on[tip]; rim = on[~tip]; s.x0, s.x1 = xo.min(), xo.max(); s.mh = (s.x1 - s.x0) / 2; s.mc = np.array([(s.x0 + s.x1) / 2, s.yl((s.x0 + s.x1) / 2)])
        C = s.P[s.I].mean(1); low = C[:, 1] < s.yl(C[:, 0]); s.begin(); dup = {}
        for i in rim.tolist(): dup[i] = s.add(i, i, 0.); s.np_[-1] = s.P[i].copy()
        s.commit(); s.n2 = len(s.P); I = s.I; mp = np.arange(len(s.P)); mp[list(dup)] = list(dup.values()); s.I = np.where(low[:, None], mp[I], I); s.up, s.lo = rim, np.array([dup[i] for i in rim.tolist()]); s.side = np.zeros(len(s.P), int); y = s.P[:, 1] - s.yl(s.P[:, 0]); s.side = np.where(y >= 0, 1, -1); s.side[s.up] = 1; s.side[s.lo] = -1
        # welds: points at the same place (picture seams) must move as one
        return s
    # ---------- 3. the shapes. each is a move of every point (metres); amounts are for weight 1 and may be driven to about 1.3
    def shapes(s):
        P = s.P; x, y, z = P.T; q = s.q; n = len(P); cx, cy = s.mc; h = s.yl(np.clip(x, s.x0, s.x1)) - y; dx = np.abs(x - cx) - s.mh; sx = np.sign(x - cx); hw = ss((s.hw - .55) / .35); fz = ss((z - (s.HB[2] + .0)) / (.07 * q)); O = s.D = {k: np.zeros((n, 3)) for k in NAMES}; s.DU = {k: np.zeros((n, 2)) for k in ('lookL', 'lookR', 'lookU', 'lookD')}; T = s.tune
        low = s.side < 0; top = ~low; c = np.clip(-dx / s.mh, 0, 1); prof = np.sqrt(np.maximum(0, 1 - (1 - c) ** 2)); ins = dx < 0
        # JAW: chin, lower lip and beard turn as one piece about an axis by the ears; above the corners it dies away into the cheek
        hinge = np.array([s.L[2][1] + .010 * q, s.HB[2] + .035 * q]); r = .014 * q + .62 * np.maximum(0, dx); slope = np.maximum(0, dx) * .30; H = h + slope; Lg = 1 / (1 + np.exp(-4 * (H / r - .12))); L0 = 1 / (1 + np.exp(.48)); g = (Lg - L0) / (1 - L0); w = np.where(ins & low, prof + (1 - prof) * np.maximum(g, 0) + (1 - prof) * L0 * (1 - np.maximum(g, 0)), np.where(ins, Lg * (1 - prof), Lg))
        chin = s.L[152][1]; under = ss((y - (chin - .075 * q)) / (.055 * q)); w = w * hw * np.where(y < chin + .01, under, 1) * ss((z - (hinge[1] - .055 * q)) / (.06 * q)); s.wj = w; th = np.radians(T.get('jaw', 17.)) * w; dy, dz = y - hinge[0], z - hinge[1]; cs, sn = np.cos(th), np.sin(th); O['open'][:, 1] = dy * cs - dz * sn - dy; O['open'][:, 2] = dz * cs + dy * sn - dz
        # the open mouth is an oval, not a letterbox: corners come in a little, the upper lip lifts, the cheeks go long
        O['open'][:, 0] += -sx * .010 * q * G(np.hypot(dx, h), .030 * q) * fz * hw; O['open'][:, 1] += np.where(top, .006 * q * prof * G(h, .020 * q) * ins, 0) * hw; ck = G(np.hypot((np.abs(x - cx) - s.mh * 1.12) / .8, h + .02 * q), .034 * q) * fz * hw; O['open'][:, 0] -= sx * ck * .006 * q; O['open'][:, 2] -= ck * .004 * q
        # LIPS OFF THE TEETH: a snarl, both lips drawn back
        d = np.maximum(0, np.abs(h)); fu, fl = G(d, .030 * q), G(d, .028 * q); O['teeth'][:, 1] += np.where(top, .0135 * q * prof * fu, -.0135 * q * prof * fl) * ins * fz * hw; O['teeth'][:, 2] -= .003 * q * prof * G(d, .012 * q) * ins * hw; cr = G(np.hypot(dx, h), .036 * q) * fz * hw; O['teeth'][:, 0] += sx * cr * .010 * q; nl = G(np.hypot((np.abs(x - s.L[1][0]) - .040 * q) / 1.1, y - (cy + .040 * q)), .026 * q) * fz * hw; O['teeth'][:, 1] += nl * .006 * q; O['teeth'][:, 2] += nl * .004 * q
        # SMILE: corners up, out and back into the cheek; the cheek rises and rounds; middle of the lips goes flatter
        cr = G(np.hypot(dx / 1.15, h), .042 * q) * fz * hw; O['smile'] += np.c_[sx * cr * .0135 * q, cr * .0165 * q, -cr * .007 * q]; ap = G(np.hypot((np.abs(x - s.L[1][0]) - .070 * q) / 1.15, y - (cy + .064 * q)), .034 * q) * fz * hw; O['smile'] += s.N * (ap * .0085 * q)[:, None]; O['smile'][:, 1] += ap * .007 * q - .0025 * q * prof * G(d, .02 * q) * ins * fz * hw
        cr = G(np.hypot(dx, h), .036 * q) * fz * hw; O['frown'] += np.c_[sx * cr * .002 * q, -cr * .0165 * q, -cr * .002 * q]; mid = G(np.hypot((x - cx) / 1.8, h - .022 * q), .022 * q) * fz * hw; O['frown'][:, 1] += mid * .005 * q; O['frown'][:, 2] += mid * .003 * q
        cr = G(np.hypot(dx / 1.3, h), .042 * q) * fz * hw; O['wide'] += np.c_[sx * cr * .0165 * q, cr * 0, -cr * .006 * q]; sq = G(d, .016 * q) * prof * ins * fz * hw; O['wide'][:, 1] += np.where(top, -.0015, .0015) * q * sq * 0
        pk = G(np.hypot(np.maximum(0, dx + s.mh * .9) / 1.25, h / .9), .062 * q) * fz * hw; O['pucker'] += np.c_[-(x - cx) * .42 * pk, h * .05 * pk, .0175 * q * pk * G(np.hypot((x - cx) / 1.5, h), .034 * q)]
        cp = G(np.hypot((np.abs(x - cx) - s.mh * 1.18) / 1.0, (h + .008 * q) / 1.05), .040 * q) * fz * hw; sd = np.stack([sx * .75, np.zeros(n), np.full(n, .66)], 1); O['cheeks'] += sd * (cp * .025 * q)[:, None]; lp = G(np.hypot(dx * 0 + (x - cx) / 1.6, h), .024 * q) * fz * hw; O['cheeks'][:, 2] += lp * .003 * q; O['cheeks'][:, 0] -= (x - cx) * .12 * lp
        O['tongue'][:, :] = 0
        # EYES. The eye is painted on the skin, so a lid is the skin above it drawn down over the picture, and the picture folds away to a lash line
        for sd_, U, Lw, B in (('R', REU, REL, RBL), ('L', LEU, LEL, LBL)):
            u, l, b = s.L[U], s.L[Lw], s.L[B]; o = lambda a: a[np.argsort(a[:, 0])]; u, l, b = o(u), o(l), o(b); e0, e1 = u[0, 0], u[-1, 0]; ew = e1 - e0; ec = np.array([(e0 + e1) / 2, u[:, 1].mean()]); X = np.clip(x, e0, e1); yu, yd = np.interp(X, u[:, 0], u[:, 1]), np.interp(X, l[:, 0], l[:, 1]); yb = np.maximum(np.interp(x, b[:, 0], b[:, 1]), yu + .012 * q); near = (np.abs(x - ec[0]) < ew * .5 + .016 * q) & (np.abs(y - ec[1]) < .05 * q); lat = ss((ew * .5 + .015 * q - np.abs(x - ec[0])) / (.015 * q)) * fz * hw * near
            op = yu - yd; line = yd + .20 * op; k = .07; yc = np.where(y > yu, (line + k * (yu - line)) + (y - yu) * (yb - (line + k * (yu - line))) / np.maximum(yb - yu, 1e-4), np.where(y >= yd, line + (y - line) * k, y)); yc = np.where(y >= yb, y, yc); lb = (y < yd) & (y > yd - .020 * q); yc = np.where(lb, y + (line - k * (line - yd) - yd) * ss(1 - (yd - y) / (.020 * q)), yc); m = (yc - y) * lat; Y = y + m; dzv = s.zat(np.c_[x, Y], 6) - s.zat(np.c_[x, y], 6); lid = ss((yb - y) / (.02 * q)) * ss((y - yd + .004 * q) / (.006 * q)); O['blink' + sd_][:, 1] = m; O['blink' + sd_][:, 2] = np.clip(dzv, -.02, .02) * lat + .0045 * q * lat * lid * G((x - ec[0]) / (ew * .5), 1.0) * (op > .001)
            sq_ = np.where((y > yu) | (y >= (yu + yd) / 2), .30, .0) ; mU = O['blink' + sd_][:, 1] * np.where(y > (yu * .5 + yd * .5), .36, 0); lo = np.where(y <= yu, ss(1 - np.abs(y - yd) / np.where(y > yd, np.maximum(op, .002), .024 * q)), 0) * lat * .0050 * q; O['squint'][:, 1] += mU + lo; O['squint'][:, 2] += (O['blink' + sd_][:, 2] * .36 + lo * .35)
            wu = np.where(y > (yu + yd) / 2, np.where(y > yu, ss(1 - (y - yu) / np.maximum(yb - yu, 1e-3)), ss((y - (yu + yd) / 2) / np.maximum(op / 2, 1e-3))), 0) * lat; wl = np.where(y <= (yu + yd) / 2, np.where(y < yd, ss(1 - (yd - y) / (.016 * q)), ss(((yu + yd) / 2 - y) / np.maximum(op / 2, 1e-3))), 0) * lat; O['wideEye'][:, 1] += (wu * .0062 - wl * .0028) * q
            # where he looks: the picture slides under still lids (UV), never the mesh
            inn = (y < yu + .0005) & (y > yd - .0005) & near & (op > .001); wt = np.where(inn, ss(np.minimum(yu - y, y - yd) / np.maximum(op, 1e-4) / .16) * ss((ew * .5 - np.abs(x - ec[0])) / (ew * .20)), 0); s.eye = getattr(s, 'eye', []) + [dict(c=ec, w=ew, wt=wt)]
        s.uvslide()
        # BROWS
        for B, BL, m in ((RB, RBL, -1), (LB, LBL, 1)):
            b = s.L[B]; b = b[np.argsort(b[:, 0])]; bl = s.L[BL]; bl = bl[np.argsort(bl[:, 0])]; xi = b[-1, 0] if m < 0 else b[0, 0]; xo = b[0, 0] if m < 0 else b[-1, 0]; X = np.clip(x, b[0, 0], b[-1, 0]); mid = (np.interp(X, b[:, 0], b[:, 1]) + np.interp(X, bl[:, 0], bl[:, 1])) / 2; ox = np.maximum(0, np.maximum(b[0, 0] - x, x - b[-1, 0])); v = y - mid; f = np.where(v > 0, G(v, .040 * q), G(v, .017 * q)) * G(ox, .022 * q) * fz * hw * (np.sign(x - s.L[1][0]) * m > -.2 * 0 - .5); t = np.clip((x - xo) / (xi - xo), 0, 1) # 0 outer, 1 inner
            half = ss(.5 + (x - s.L[168][0]) * m / (.018 * q)); f = f * half
            O['browUp'][:, 1] += f * .0165 * q * (.75 + .35 * np.sin(np.pi * np.clip(1 - t, 0, 1))); O['browUp'][:, 2] += f * .002 * q; O['browDown'][:, 1] -= f * .0125 * q * (.55 + .55 * t); O['browDown'][:, 0] -= f * m * .0065 * q * t; O['browDown'][:, 2] += f * .0045 * q * t; O['browSad'][:, 1] += f * q * (.0155 * ss((t - .35) / .65) - .0065 * (1 - t)); O['browSad'][:, 0] -= f * m * .004 * q * t
        for k in O: O[k] *= T.get(k, 1.)
        s.weld(); return O
    def uvslide(s):
        """per point inside an eye: how the picture coordinate changes for a small move across and up (local map of UV on the surface)"""
        P, U, I = s.P, s.U, s.I
        for e in s.eye:
            idx = np.nonzero(e['wt'] > .02)[0]; tr = I[np.isin(I, idx).any(1)]; J = {i: [] for i in idx}
            for t in tr:
                a = (P[t[1]] - P[t[0]])[:2]; b = (P[t[2]] - P[t[0]])[:2]; M = np.array([a, b]); d = np.linalg.det(M)
                if abs(d) < 1e-9: continue
                K = np.linalg.solve(M, np.array([U[t[1]] - U[t[0]], U[t[2]] - U[t[0]]])); [J[i].append((abs(d), K)) for i in t if i in J]
            for i in idx:
                if not J[i]: continue
                w = np.array([a for a, _ in J[i]]); K = (np.array([k for _, k in J[i]]) * w[:, None, None]).sum(0) / w.sum(); g = e['wt'][i]; mx, my = e['w'] * .16, e['w'] * .085
                s.DU['lookL'][i] -= K[0] * mx * g; s.DU['lookR'][i] += K[0] * mx * g; s.DU['lookU'][i] -= K[1] * my * g; s.DU['lookD'][i] += K[1] * my * g
    def weld(s):
        """points at one place but on different picture islands move alike, except across the lips"""
        key = np.c_[np.round(s.P / 2e-5).astype(int), s.side * (np.isin(np.arange(len(s.P)), np.r_[s.up, s.lo]))]; _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); cnt = np.bincount(inv); s.weldid = inv
        for k in s.D: s.D[k] = np.stack([np.bincount(inv, s.D[k][:, a]) / cnt for a in range(3)], 1)[inv]
    # ---------- the mouth behind the lips: own points, own colours. part: 0 follows the lips, 1 skull, 2 jaw, 3 tongue
    def mouth(s):
        q = s.q; o = lambda i: i[np.argsort(s.P[i, 0])]; up, lo = o(s.up), o(s.lo)
        def uq(i): k = np.r_[True, np.diff(s.P[i, 0]) > 4e-4]; return i[k]
        up, lo = uq(up), uq(lo); tl, tr = s.tips[np.argsort(s.P[s.tips, 0])][[0, -1]]; cx = s.mc[0]; V, Cc, I, D = [], [], [], {k: [] for k in NAMES}; zl = s.P[up, 2].max(); DARK = np.array([.030, .008, .009]); GUM = np.array([.20, .045, .045])
        jaw = lambda p: s.jawmove(p)
        def put(p, c, mv): V.append(p); Cc.append(c); [D[k].append(mv.get(k, np.zeros(3))) for k in NAMES]; return len(V) - 1
        # cavity: ring at the lips, then rings that narrow and go back
        ring = np.r_[[tl], up, [tr], lo[::-1]]; isup = np.r_[[1], np.ones(len(up)), [1], np.zeros(len(lo))]; R = []
        for dep, sc, col in ((-.0006, 1., GUM), (.012, .97, GUM * .8), (.034, .82, DARK), (.060, .5, DARK * .5)):
            r = []
            for i, u in zip(ring, isup):
                p = s.P[i]; b = np.array([cx + (p[0] - cx) * sc, s.mc[1] + (p[1] - s.mc[1]) * sc, p[2] - dep * q]); f = np.exp(-dep / .02); mv = {k: s.D[k][i] * (1 if dep < .001 else f) for k in NAMES}; mv['open'] = s.D['open'][i] * (1. if dep < .02 else .8 if dep < .05 else .5); mv['teeth'] = s.D['teeth'][i] * (1. if dep < .001 else .6 * f); r.append(put(b, col, mv))
            R.append(r)
        m = len(ring)
        for a, b in zip(R[:-1], R[1:]): I += [[a[i], b[i], a[(i + 1) % m]] for i in range(m)] + [[a[(i + 1) % m], b[i], b[(i + 1) % m]] for i in range(m)]
        c0 = put(np.mean([V[i] for i in R[-1]], 0), DARK * .4, {'open': np.mean([D['open'][i] for i in R[-1]], 0)}); I += [[R[-1][i], c0, R[-1][(i + 1) % m]] for i in range(m)]
        # teeth: two curved rows a little behind the lips; the upper stays on the skull, the lower goes with the jaw. Each tooth is a shallow facet with a darker joint, never a picket fence
        zc = lambda X: s.zat(np.c_[X, np.interp(X, s.lx, s.ly)], 3); hwid = s.mh * .80; xs = np.linspace(-1, 1, 57)
        for jw, hgt, tone in ((0, .0150 * q, .60), (1, .0125 * q, .52)):
            rows = []
            for a, rr in enumerate((0., .28, .72, 1.)):
                r = []
                for t in xs:
                    X = cx + t * hwid; zt = float(zc(np.array([cx + t * s.mh * .92]))[0]) - (.0105 + .0035 * t * t) * q; yl = float(np.interp(cx + t * s.mh * .9, s.lx, s.ly)); f = (t * 5.0 + (.5 if jw else 0)) % 1.; j = np.exp(-(min(f, 1 - f) / .085) ** 2); yy = yl + (.0012 * q + hgt * (1 - rr) - .0012 * q * j * (rr > .9) if not jw else -.0018 * q - hgt * rr + 0 * j); col = np.array([1., .93, .82]) * tone * (1 - .30 * j) * (1 - .55 * abs(t) ** 2.2) * (1. if 0 < a < 3 else .82); col = col if (a > 0 or jw) and (a < 3 or not jw) else GUM * 1.1
                    p = np.array([X, yy, zt - (.0012 * q * j) - .0025 * q * (rr if jw else 1 - rr) ** 2]); r.append(put(p, col, {'open': jaw(p)} if jw else {}))
                rows.append(r)
            for a, b in zip(rows[:-1], rows[1:]): I += [[a[i], b[i], a[i + 1]] for i in range(56)] + [[a[i + 1], b[i], b[i + 1]] for i in range(56)]
        # tongue: a soft low mound behind the lower teeth; 'tongue' sends it out over the lip and down
        nu, nv = 13, 9; g = np.zeros((nv, nu), int); zf = float(zc(np.array([cx]))[0]); ty = s.mc[1] - .0125 * q
        for b in range(nv):
            for a in range(nu):
                u = a / (nu - 1) * 2 - 1; v_ = b / (nv - 1); wdt = .034 * q * np.sqrt(max(.02, 1 - max(0, v_ - .55) ** 2 / .2116)); p = np.array([cx + u * wdt, ty + (.007 * (1 - u * u) - .002 * np.exp(-(u / .16) ** 2)) * q - .006 * q * v_ ** 3, zf - (.052 - .034 * v_) * q]); out = p + np.array([0, .010 * q, (.012 + .052 * v_) * q]) ; out[1] -= .040 * q * max(0, v_ - .45) ** 1.5; g[b, a] = put(p, np.array([.46, .115, .115]) * (.55 + .45 * v_) * (1 - .22 * np.exp(-(u / .13) ** 2)), {'open': jaw(p) * .92, 'tongue': out - p})
        I += [[g[b, a], g[b + 1, a], g[b, a + 1]] for b in range(nv - 1) for a in range(nu - 1)] + [[g[b, a + 1], g[b + 1, a], g[b + 1, a + 1]] for b in range(nv - 1) for a in range(nu - 1)]
        s.mV, s.mC, s.mI, s.mD = np.array(V), np.array(Cc), np.array(I), {k: np.array(v) for k, v in D.items()}; return s
    def jawmove(s, p):
        th = np.radians(s.tune.get('jaw', 17.)); hy, hz = s.L[2][1] + .010 * s.q, s.HB[2] + .035 * s.q; dy, dz = p[1] - hy, p[2] - hz; return np.array([0, dy * np.cos(th) - dz * np.sin(th) - dy, dz * np.cos(th) + dy * np.sin(th) - dz])
    def build(s): s.refine(); s.cut(); s.shapes(); s.mouth(); return s
    # ---------- look at it
    def posed(s, mix):
        P = s.P.copy(); U = s.U.copy(); m = s.mV.copy()
        for k, a in mix.items(): P += s.D[k] * a; m += s.mD[k] * a; U += s.DU[k] * a if k in s.DU else 0
        return P, U, m
    def normals(s, P):
        n = np.cross(P[s.I[:, 1]] - P[s.I[:, 0]], P[s.I[:, 2]] - P[s.I[:, 0]]); o = np.stack([sum(np.bincount(s.weldid[s.I[:, a]], n[:, c], s.weldid.max() + 1) for a in range(3)) for c in range(3)], 1)[s.weldid]; return o / (np.linalg.norm(o, axis=1, keepdims=True) + 1e-12)
    def shot(s, mix, W=460, H=540, yaw=0, el=0, fov=None, at=None, ss_=2, zoom=1.):
        P, U, m = s.posed(mix)
        if not hasattr(s, 'n0g'): s.n0g = s.normals(s.P)
        n1 = s.normals(P); N = s.N + (n1 - s.n0g); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; T = gl.tangents(P, N, U, s.I); parts = [dict(P=P, N=N, U=U, I=s.I, T=T, col=s.col, orm=s.orm, nrm=s.nrm)]
        # the mouth: small swatch picture, one pixel a point
        k = len(m); w = 64; h = -(-k // w); im = np.zeros((h, w, 3), 'u1'); im.reshape(-1, 3)[:k] = np.clip(np.clip(s.mC, 0, 1) ** (1 / 2.2) * 255, 0, 255); uv = np.c_[(np.arange(k) % w + .5) / w, (np.arange(k) // w + .5) / h]; mn = np.tile([0, 0, 1.], (k, 1)); im = np.kron(im, np.ones((8, 8, 1), 'u1')); parts.append(dict(P=m, N=mn, U=uv, I=s.mI, T=np.zeros((k, 4)), col=im, orm=np.full((4, 4, 3), (255, 150, 0), 'u1'), nrm=np.full((4, 4, 3), (128, 128, 255), 'u1')))
        hd = s.P[s.hw > .6]; c = (hd.min(0) + hd.max(0)) / 2 if at is None else np.asarray(at, float); c = c + ([0, -.03, 0] if at is None else [0, 0, 0]); a, e = np.radians(yaw), np.radians(el); D = 3.2; eye = c + D * np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); return gl.draw(parts, eye, c, fov or 13.5 / zoom, W, H, ss=ss_, key=(-.55 * np.cos(a) + .7 * np.sin(a), .6, .7 * np.cos(a) + .55 * np.sin(a)))
EXPR = { # the shared expressions as mixes (docs/look/ANIM.md names)
    'neutral': {}, 'happy': dict(smile=.75, squint=.25, browUp=.15), 'grin': dict(smile=1.1, teeth=.55, open=.10, squint=.45, browUp=.2), 'shout': dict(open=1.05, teeth=.45, browDown=.75, squint=.45, wide=.25), 'grit': dict(teeth=1.0, wide=.45, browDown=1., squint=.6), 'gutted': dict(browSad=1., frown=.8, squint=.25, lookD=.7, open=.08), 'wince': dict(blinkL=.96, blinkR=.96, teeth=.75, browDown=.8, wide=.5, smile=.15), 'surprise': dict(browUp=1.1, wideEye=1., open=.45, pucker=.25), 'focus': dict(browDown=.45, squint=.42), 'smirk': dict(smile=.55, squint=.2, browUp=.35), 'proud': dict(smile=.5, frown=.15, browUp=.35, squint=.3), 'sad': dict(browSad=.8, frown=.6, lookD=.4), 'angry': dict(browDown=1.1, squint=.35, frown=.45, teeth=.15), 'talk': dict(open=.3, wide=.15), 'tongue': dict(tongue=1., open=.42, smile=.7, squint=.4, browUp=.4), 'puff': dict(cheeks=1., pucker=.25, browUp=.6), 'blow': dict(pucker=1., open=.08, browUp=.3), 'blink': dict(blinkL=1., blinkR=1.)}
