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
from scipy.ndimage import gaussian_filter, map_coordinates, maximum_filter
gl.PF = gl.PF.replace('o=vec4(','if(orm.b>.95){c=al;}o=vec4(').replace('o=vec4(pow(c,vec3(1/2.2)),1);','o=vec4(pow(c,vec3(1/2.2)),texture(C,uv).a);')
NAMES = ['blinkL', 'blinkR', 'squint', 'wideEye', 'lookL', 'lookR', 'lookU', 'lookD', 'browUp', 'browDown', 'browSad', 'smileL', 'smileR', 'frown', 'wide', 'pucker', 'open', 'teeth', 'cheeks', 'tongue', 'lidS', 'lidL', 'lidR', 'lidML', 'lidMR']
REU = [33, 246, 161, 160, 159, 158, 157, 173, 133]; REL = [33, 7, 163, 144, 145, 153, 154, 155, 133]; LEU = [263, 466, 388, 387, 386, 385, 384, 398, 362]; LEL = [263, 249, 390, 373, 374, 380, 381, 382, 362]
RB = [70, 63, 105, 66, 107]; LB = [300, 293, 334, 296, 336]; RBL = [46, 53, 52, 65, 55]; LBL = [276, 283, 282, 295, 285]
INU = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308]; INL = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308]
lerp_ = lambda a, b, k: a + (b - a) * k
ss = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1)); G = lambda d, r: np.exp(-(d / r) ** 2)
def image(j, b, i):
    t = j['textures'][i]; s = t.get('source', t.get('extensions', {}).get('EXT_texture_webp', {}).get('source')); q = j['bufferViews'][j['images'][s]['bufferView']]; o = q.get('byteOffset', 0); return np.asarray(Image.open(io.BytesIO(b[o:o + q['byteLength']])).convert('RGB'))
class Face:
    def __init__(s, k, src=None, tune=None):
        s.k = k; src = src or f"{os.environ.get('CHARDIR', R0)}/s4/look/chars/{k}.glb"; f = s.f = rigs.load(src); s.tune = tune or TUNE.get(k, {}); LM = np.array(json.load(open(R0 + '/blender/data/chars_landmarks.json'))[k]); v = json.load(open(R0 + '/blender/data/chars_view.json'))[k]; HB = s.HB = f['B']['Head'][0]
        f['raw_n'] = [f['j']['accessors'][q_['attributes']['POSITION']]['count'] for me_ in f['j']['meshes'] for q_ in me_['primitives']]; f['raw0'] = rigs.glb.mesh(src or f'{R0}/s4/look/chars/{k}.glb')['raw'][0]; s.P, s.N, s.U, s.I, s.prim = f['P'].copy(), f['N'].copy(), f['U'].copy(), f['I'].astype(int).copy(), np.asarray(f['prim']).copy(); s.log = []; s.n0 = len(s.P); s.partn = [int(f['raw_n'][i]) for i in range(len(f['raw_n']))]; s.mix = [{i: 1.} for i in range(s.n0)]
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
        vb = C.buffer(np.hstack([P, s.U]).astype('f4').tobytes()); va = C.vertex_array(p, [(vb, '3f 2f', 'a', 'u')], C.buffer(I.astype('i4').tobytes())); t0 = C.texture((n, n), 4); t1 = C.texture((n, n), 4, dtype='f4'); fb = C.framebuffer([t0, t1], C.depth_renderbuffer((n, n))); fb.use(); fb.clear(0, 0, 0, 0); C.disable(moderngl.BLEND); C.enable(moderngl.DEPTH_TEST); tcol = gl.tex(s.col); tcol.use(0); p['c'].value = (s.cx, s.cyy, s.ext); va.render(); s.n = n
        s.alb = np.frombuffer(t0.read(), 'u1').reshape(n, n, 4)[..., :3].astype('f4'); d = np.frombuffer(t1.read(), 'f4').reshape(n, n, 4); s.cov = d[..., 3] > .5; s.UVp = d[..., 1:3].copy(); s.Z = np.where(s.cov, d[..., 0], np.nan); z = np.where(s.cov, d[..., 0], 0.); w = s.cov.astype('f4'); s.Zs = {r: gaussian_filter(z, r / 1000 / (2 * s.ext / n)) / np.maximum(gaussian_filter(w, r / 1000 / (2 * s.ext / n)), 1e-3) for r in (3, 6)}; s.Zf = np.where(s.cov, z, s.Zs[6])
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
        s.begin(); new = {}; T, pr = [], []; flip = []; s.log.append((list(marks.items()), flip))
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
                    out = [(m[0], b, m[1])]; d1 = np.linalg.norm(s.gP(a) - s.gP(m[1])); d2 = np.linalg.norm(s.gP(m[0]) - s.gP(c)); flip.append(d1 < d2); out += [(a, m[0], m[1]), (a, m[1], c)] if d1 < d2 else [(a, m[0], c), (m[0], m[1], c)]
            T += out; pr += [p] * len(out)
        s.commit(); s.I = np.array(T); s.prim = np.array(pr); return new
    def edges(s): e = np.sort(np.vstack([s.I[:, [0, 1]], s.I[:, [1, 2]], s.I[:, [2, 0]]]), 1); return np.unique(e, axis=0)
    def target(s, M): # wanted edge length at a point
        q = s.q; x, y = M[:, 0], M[:, 1]; o = np.full(len(M), .05); lx = s.L[INU][:, 0]; ly = (s.L[INU][:, 1] + s.L[INL][:, 1]) / 2; dm = np.hypot(np.maximum(0, np.maximum(lx.min() - x, x - lx.max())), y - np.interp(x, lx, ly)); o = np.minimum(o, .0046 + np.maximum(0, dm - .010 * q) * .20)
        for U, oc in ((REU, -1), (LEU, 1)):
            c = s.L[U].mean(0); d = np.hypot(x - (c[0] + oc * .046 * q), y - c[1]); o = np.minimum(o, .0036 + np.maximum(0, d - .013 * q) * .4); e = np.hypot((x - c[0]) / 1.55, y - c[1] + .002); o = np.minimum(o, .0029 + np.maximum(0, e - .024 * q) * .30)
        for B in (RB, LB): d = np.min(np.hypot(x[:, None] - s.L[B][:, 0], y[:, None] - s.L[B][:, 1]), 1); o = np.minimum(o, .0125 + np.maximum(0, d - .012) * .5)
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
        a, b = s.L[78], s.L[308]; t = s.tune.get('corner', .0); a = a + (b - a) * t; b = b - (b - a) * t; n = 160; xs = np.linspace(a[0], b[0], n); own_ = s.tune.get('ownteeth'); base = np.interp(xs, s.L[INU][:, 0], s.L[INL][:, 1] if own_ else (s.L[INU][:, 1] + s.L[INL][:, 1]) / 2); off = np.linspace(-.009, .009, 61) * s.q; lum = s.alb @ np.array([.3, .6, .1]); lum = gaussian_filter(lum, 1.0); g = np.array([map_coordinates(lum, s.px(np.c_[xs, base + o]), order=1) for o in off]).T
        g = (g - g.mean(1, keepdims=True)) / (g.std(1, keepdims=True) + 6) + (off / (.007 * s.q)) ** 2 * .55; w = np.abs(np.linspace(-1, 1, n)); g += (off / (.0025 * s.q)) ** 2 * ss((w - .82) / .18)[:, None] * .8; D = g.copy(); K = np.zeros(g.shape, int)
        for i in range(1, n):
            c = np.stack([np.pad(D[i - 1], 3, constant_values=9e9)[3 + k:3 + k + 61] + abs(k) * .12 for k in (-3, -2, -1, 0, 1, 2, 3)]); K[i] = c.argmin(0) - 3; D[i] += c.min(0)
        j = int(D[-1].argmin()); y = np.zeros(n)
        for i in range(n - 1, -1, -1): y[i] = base[i] + off[j]; j = int(np.clip(j + K[i][j], 0, 60))
        s.lx, s.ly = xs, gaussian_filter(y, 2.2, mode='nearest'); s.mc = np.array([(xs[0] + xs[-1]) / 2, np.interp((xs[0] + xs[-1]) / 2, s.lx, s.ly)]); s.mh = (xs[-1] - xs[0]) / 2; return xs, s.ly
    def yl(s, x): return np.interp(x, s.lx, s.ly)
    def cut(s):
        s.lipline(); x0, x1 = s.lx[0], s.lx[-1]; fr = ((s.P[:, 2] > s.zat(s.P[:, :2]) - .09) & (s.P[:, 2] > s.HB[2] + .05) if s.tune.get('ownteeth') else s.front()) & (np.abs(s.P[:, 1] - s.mc[1]) < .05) & (s.hw > .7); F = s.P[:, 1] - s.yl(s.P[:, 0]); near = np.abs(F) < .00035; e = s.edges(); e = e[fr[e[:, 0]] & fr[e[:, 1]]]; marks = {}; on = set(np.nonzero(near & fr & (s.P[:, 0] > x0) & (s.P[:, 0] < x1))[0].tolist())
        for a, b in e.tolist():
            if a in on or b in on or F[a] * F[b] >= 0: continue
            lo, hi = 0., 1.
            for _ in range(18): m = (lo + hi) / 2; p = s.P[a] * (1 - m) + s.P[b] * m; fm = p[1] - s.yl(p[0]); lo, hi = (m, hi) if fm * F[a] > 0 else (lo, m)
            p = s.P[a] * (1 - m) + s.P[b] * m
            if x0 < p[0] < x1: marks[(a, b)] = m
        new = s.split(marks); on |= set(new.values()); on = np.array(sorted(on)); xo = s.P[on, 0]; tip = (xo < xo.min() + 1e-5) | (xo > xo.max() - 1e-5); s.tips = on[tip]; rim = on[~tip]; s.x0, s.x1 = xo.min(), xo.max(); s.mh = (s.x1 - s.x0) / 2; s.mc = np.array([(s.x0 + s.x1) / 2, s.yl((s.x0 + s.x1) / 2)])
        C = s.P[s.I].mean(1); low = C[:, 1] < s.yl(C[:, 0]); s.begin(); dup = {}
        for i in rim.tolist(): dup[i] = s.add(i, i, 0.); s.np_[-1] = s.P[i].copy()
        s.commit(); s.n2 = len(s.P); I = s.I; mp = np.arange(len(s.P)); mp[list(dup)] = list(dup.values()); touch = np.isin(I, list(dup)).any(1); s.cutlog = (list(dup), low[touch]); s.I = np.where(low[:, None], mp[I], I); s.up, s.lo = rim, np.array([dup[i] for i in rim.tolist()]); s.side = np.zeros(len(s.P), int); y = s.P[:, 1] - s.yl(s.P[:, 0]); s.side = np.where(y >= 0, 1, -1); s.side[s.up] = 1; s.side[s.lo] = -1
        s.drop = np.zeros(0, int); s.dropv = np.zeros((0, 3), int)
        if s.tune.get('ownteeth'): # splinters: inner faces that still bridge the gap
            Y = s.P[:, 1] - s.yl(s.P[:, 0]); hi, lo_ = np.where(s.side[s.I] > 0, Y[s.I], -1).max(1), np.where(s.side[s.I] < 0, Y[s.I], 1).min(1); Xt = s.P[s.I][..., 0]; bad = (hi > .00012) & (lo_ < -.00012) & (Xt.min(1) > s.x0) & (Xt.max(1) < s.x1) & (np.abs(Y[s.I]).max(1) < .05) & (s.P[s.I][..., 2].min(1) > s.HB[2] + .04); s.drop = np.nonzero(bad)[0]; s.dropv = s.I[bad]; s.I, s.prim = s.I[~bad], s.prim[~bad]
        # welds: points at the same place (picture seams) must move as one
        return s
    # EYELIDS. The eye is painted on the skin, so the skin itself does what a lid does. Down each column: the painted lash band keeps its thickness and travels as one piece to the closing line, where it is
    # the lash line; only the bare skin between it and the brow stretches after it; the painted eye folds away under it; the lower lid comes up to meet it, three quarters of the way down.
    # The travelling skin is laid over a round ball, so it bulges and catches the light. Nothing is added, so there is no edge to see
    def lidsetup(s):
        q = s.q; s.eyes = {}; s.lid = np.zeros(len(s.P), bool); lumi = gaussian_filter(s.alb @ np.array([.3, .6, .1]), 1.2); lum = lambda xy: map_coordinates(lumi, s.px(np.atleast_2d(xy)), order=1)
        for sd_, U, Lw, BL in (('R', REU, REL, RBL), ('L', LEU, LEL, LBL)):
            o = lambda a_: a_[np.argsort(a_[:, 0])]; u, l, bw = o(s.L[U]), o(s.L[Lw]), o(s.L[BL]); e0, e1 = u[0, 0], u[-1, 0]; n = 25; X = np.linspace(e0, e1, n); cu, cl_ = np.poly1d(np.polyfit(u[:, 0], u[:, 1], 4)), np.poly1d(np.polyfit(l[:, 0], l[:, 1], 4)); yu, yd = np.maximum(cu(X), cl_(X)), np.minimum(cu(X), cl_(X)); yb = np.interp(X, bw[:, 0], bw[:, 1]) + .0015 * q; top = np.zeros(n)
            for i in range(n): lim = max(.003 * q, min(.0075 * q, yb[i] - yu[i] - .005 * q)); t = np.linspace(.0004 * q, lim, 20); v = lum(np.c_[np.full(20, X[i]), yu[i] + t]); k = np.nonzero(v < np.percentile(v, 85) * .74)[0]; top[i] = t[k[-1]] if len(k) else .002 * q
            top = np.convolve(np.pad(top, 3, mode='edge'), np.ones(7) / 7, 'valid'); s.eyes[sd_] = dict(X=X, yu=yu, yd=yd, yt=yu + top, yb=np.maximum(yb, yu + top + .004 * q), e0=e0, e1=e1, c=np.array([(e0 + e1) / 2, yu.mean()]))
    def shells(s, NU=112, NV=84, nx=29):
        """one lid per eye. The eye here is flat and sits deep under the brow, so the lid is built as what it covers: a ball. Its surface runs from the skin under the brow, over the ball, to the lower lid, and the
        lid SLIDES on that surface (lidM corrects the half-way point, so the edge stays on the ball all the way down). Below the lash edge a short skirt turns back to the eye: the lid's thickness and its soft shadow.
        The picture is the head's own clean skin carried across the eye (nothing painted near the eye is used), with a fold above, and it fades out at every edge, so there is no border to see"""
        q = s.q; n = s.n; mm = .001 * q; tn = s.tune.get('lid', {}); V, NN, UV, I, tiles = [], [], [], [], []; shown = []; HU = []; D = {k: [] for k in ('lidL', 'lidR', 'blinkL', 'blinkR', 'lidML', 'lidMR')}; res = 2 * s.ext / n; yy, xx = np.mgrid[0:n, 0:n]; gx = (xx + .5) / n * 2 - 1; gy = (yy + .5) / n * 2 - 1; gx, gy = gx * s.ext + s.cx, gy * s.ext + s.cyy
        # clean skin: everything but the eyes, lashes and brows, spread inward
        w = s.cov.astype(float)
        for sd_, B, BL in (('R', RB, RBL), ('L', LB, LBL)):
            E = s.eyes[sd_]; f = lambda k: np.interp(gx, E['X'], E[k]); w[(gx > E['e0'] - 11 * mm) & (gx < E['e1'] + 5 * mm if sd_ == 'R' else gx > E['e0'] - 5 * mm) & (gx < E['e1'] + 11 * mm) & (gy < f('yt') + 3.5 * mm) & (gy > f('yd') - 4 * mm)] = 0; o = lambda a_: a_[np.argsort(a_[:, 0])]; t_, l_ = o(s.L[B]), o(s.L[BL]); w[(gx > t_[0, 0] - 8 * mm) & (gx < t_[-1, 0] + 8 * mm) & (gy < np.interp(gx, t_[:, 0], t_[:, 1]) + 6 * mm) & (gy > np.interp(gx, l_[:, 0], l_[:, 1]) - 3 * mm)] = 0
        lumi = s.alb @ np.array([.3, .6, .1]); w[lumi < np.median(lumi[w > 0]) * .80] = 0; sg = 7 * mm / res; den = gaussian_filter(w, sg); den2 = gaussian_filter(w, sg * 3); far = np.stack([gaussian_filter(s.alb[..., i] * w, sg * 3) / np.maximum(den2, 1e-4) for i in range(3)], -1); med = np.median(s.alb[w > 0], 0) if (w > 0).any() else np.array([180, 130, 105.]); far = np.where((den2 > .01)[..., None], far, med); kq = np.clip(den / tn.get('reach', .015), 0, 1)[..., None]; clean = np.stack([gaussian_filter(s.alb[..., i] * w, sg) / np.maximum(den, 1e-4) for i in range(3)], -1) * kq + far * (1 - kq);   # deep sockets have no clean skin close by: reach further out, never black
        grain = lumi / np.maximum(gaussian_filter(lumi, 2.2 * mm / res), 1) - 1
        smp = lambda A, x, y: map_coordinates(A, s.px(np.c_[np.ravel(x), np.ravel(y)]), order=1, mode='nearest').reshape(np.shape(x))
        nz = (gaussian_filter(s.Zf, 2.5 * mm / res),); s.skin_patch(w, mm)
        hi_ = s.Zf if s.k in ('hayden', 'tdavid', 'tlee', 'tgene') else gaussian_filter(maximum_filter(np.where(s.cov, s.Zf, -1), size=2 * int(np.ceil(tn.get('over', 3.2) * mm / res)) + 1), 1.1 * mm / res)   # modelled lashes and lid edges stand proud: go over the highest point nearby (the four that passed the critic keep what passed)
        for si, sd_ in enumerate('RL'):
            E = s.eyes[sd_]; e0, e1 = E['e0'], E['e1']; oc = -1 if sd_ == 'R' else 1; f = lambda k, x: np.interp(x, E['X'], E[k]); xo, xi = (e0, e1) if oc < 0 else (e1, e0); io_ = (0, -1) if oc < 0 else (-1, 0); yo, yi = (E['yu'][io_[0]] + E['yd'][io_[0]]) / 2, (E['yu'][io_[1]] + E['yd'][io_[1]]) / 2; A_, B_ = np.array([xo + oc * 15 * mm, yo - .5 * mm]), np.array([xi - oc * 8 * mm, yi]); u = np.linspace(0, 1, nx); u = u - .06 * np.sin(2 * np.pi * u)
            def col(u): # one column of the lid: x, and the heights of its top, open edge and shut edge
                X = A_[0] + (B_[0] - A_[0]) * u; base = A_[1] + (B_[1] - A_[1]) * u; ix = np.clip(X, e0, e1); k = np.interp(np.minimum(np.abs(X - A_[0]) - 14 * mm, np.abs(B_[0] - X) - 8 * mm), [0, .26 * (e1 - e0)], [0, 1]); k = ss(k) ** .75; yu, yd, yt, yb = (gaussian_filter(np.interp(np.linspace(e0, e1, 200), E['X'], E[z]), 6, mode='nearest') for z in ('yu', 'yd', 'yt', 'yb')); g = lambda a: np.interp(ix, np.linspace(e0, e1, 200), a); op = g(yu) - g(yd); ka = np.maximum(1e-4, 1 - (2 * np.clip(u, 0, 1) - 1) ** 2) ** .62; top = base + np.maximum((g(yt) + tn.get('top', .86) * (g(yb) - g(yt)) - base) * (.10 + .90 * ka), 4 * mm); return X, top, base + (g(yu) - base) * k, base + (g(yd) + tn.get('line', .09) * op - base) * k - .3 * mm, k
            X, top, opn, line, kk = col(u); zt, zl = smp(nz[0], X, top), smp(nz[0], X, line)
            def ball(j, y): # depth of the lid's surface on column j
                t = np.clip((top[j] - y) / (top[j] - line[j]), 0, 1.3); return zt[j] + (zl[j] - zt[j]) * ss(t) ** 1.0 * .55 + (zl[j] - zt[j]) * .45 * t + tn.get('bulge', 5.) * mm * kk[j] ** .7 * np.sin(np.pi * np.clip(t, 0, 1) ** 1.25) + 1.1 * mm - .5 * mm * kk[j] * np.exp(-((t - .27) / .075) ** 2)
            vt = np.r_[np.linspace(0, 1, 20), 1.045, 1.11, 1.18]; sk = 24 * mm # rows: the lid, then the skirt (its v is only for the picture)
            def lay(b):
                G_ = np.zeros((len(vt), nx, 3)); bot = opn + (line - opn) * b
                for j in range(nx):
                    y = top[j] + (bot[j] - top[j]) * np.minimum(vt, 1); z = ball(j, y); ze = z[19]; over = np.maximum(vt - 1, 0) / .18; y = y - over * np.interp(b, [0, .5, 1], [3.5, 3.5, 3.]) * mm * (.25 + .75 * kk[j]); zs = np.maximum(smp(nz[0], np.full(len(y), X[j]), y), smp(hi_, np.full(len(y), X[j]), y)) + tn.get('out', 2.2) * mm; z = np.where(vt > 1, np.maximum(ze + (zs - ze) * np.minimum(1, over * .8), zs), np.maximum(z, zs)); G_[:, j] = np.c_[np.full(len(y), X[j]), y, z]
                return G_
            g0, gm, g1 = lay(0.), lay(.5), lay(1.); rest = g0 - np.array([0, 0, 24 * mm]); du, dv = np.gradient(g1, axis=1), np.gradient(g1, axis=0); nr = np.cross(du, dv); nr *= np.where(nr[..., 2:3] < 0, -1, 1); nr /= np.linalg.norm(nr, axis=2, keepdims=True) + 1e-12; nr[20:] = nr[19] * .6 + np.array([0, -.5, .5]); nr[..., 1] = np.where(np.arange(len(vt))[:, None] < 20, np.maximum(nr[..., 1], -.16), nr[..., 1]); nr[..., 2] = np.maximum(nr[..., 2], .25); nr /= np.linalg.norm(nr, axis=2, keepdims=True); nr = np.stack([gaussian_filter(nr[..., i], (.7, .8), mode='nearest') for i in range(3)], -1); nr /= np.linalg.norm(nr, axis=2, keepdims=True)
            # the picture
            uu, vv = np.meshgrid(np.interp((np.arange(NU) + .5) / NU, np.linspace(0, 1, nx), u), (np.arange(NV) + .5) / NV * 1.18); Xp, tp, _, lp, kp = col(uu.ravel()); Xp, tp, lp, kp = (a.reshape(uu.shape) for a in (Xp, tp, lp, kp)); yp = tp + (lp - tp) * np.minimum(vv, 1.); img = np.stack([smp(clean[..., i], Xp, yp) for i in range(3)], -1); cy_ = E['yd'].min() - 14 * mm; nose = np.array([s.L[168][0], s.L[168][1]]); hue = np.median(np.vstack([np.stack([smp(clean[..., i], np.linspace(e0 + .2 * (e1 - e0), e1 - .2 * (e1 - e0), 9), np.full(9, cy_)) for i in range(3)], -1), np.stack([smp(clean[..., i], np.full(5, nose[0]), nose[1] + np.linspace(-6, 6, 5) * mm) for i in range(3)], -1)]), 0); img = img * .25 + hue * (img.mean(-1, keepdims=True) / hue.mean()) * .75; ve = np.exp(-((vv - (.62 + .05 * np.sin(uu * 9 + 1) + .10 * uu)) / .012) ** 2) * ss((uu - .3) / .1) * ss((.72 - uu) / .1); img *= 1 - np.array([.05, .03, .015]) * ve[..., None]
            mid = ss((uu - .14) / .22) * ss((.86 - uu) / .22); sh = 1 - tn.get('crease', .20) * np.exp(-((vv - .36) / .045) ** 2) * mid; sh *= 1 + .05 * np.exp(-((vv - .60) / .18) ** 2) * kp - .07 * ss((vv - .78) / .22) - .06 * (1 - kp); sh *= tn.get('tone', 1.15) * (1 - tn.get('shade', .16) * (1 - ss(vv / .8))) * (1 - .08 * (1 - ss(np.minimum(uu / .30, (1 - uu) / .26)))); img = img * np.stack([sh, sh ** 1.05, sh ** 1.06], -1) * np.array(tn.get('tint', [1.0, 1.0, 1.02])); m_ = ss(np.sin(np.pi * np.clip(uu, 0, 1)) / .85); th = .004 + .058 * m_ ** 2.2; ls = ss((vv - (1.02 - th)) / .045) * ss((1.075 - vv) / .055) * ss(np.minimum((uu - .10) / .22, (.90 - uu) / .26)) * tn.get('lash', .93); below = ss((vv - 1.03) / .03); img = img * (1 - ls[..., None]) + np.array([60, 40, 32.]) * ls[..., None]; img = img * (1 - below[..., None]) + np.array([66, 44, 35.]) * below[..., None]
            al = ss(vv / .30) * ss(np.minimum(uu / .17, (1 - uu) / .15)); al = np.where(vv > 1.0, np.maximum(ls, .97 * ss((1.18 - vv) / .11) * (.45 + .55 * m_ ** 2)) * ss(np.minimum((uu - .10) / .22, (.90 - uu) / .26)), al); al[0] = 0; al[-1] = 0
            for q_, uq_ in enumerate(np.linspace(.30, .54, 8)): # a few lashes at the outer third break the edge
                t_ = np.clip((vv - .985) / (.10 + .025 * (q_ % 3)), 0, 1); ha = np.exp(-((uu - (uq_ - .035 * t_ ** 1.3)) / (.0062 * (1.15 - .7 * t_))) ** 2) * ((vv > .985) & (t_ < 1)) * (1 - t_ ** 3) * .85; img = img * (1 - ha[..., None]) + np.array([60, 40, 32.]) * ha[..., None]; al = np.maximum(al, ha)
            ratio = np.clip(img / s.skc / 1.3, 0, 1); tiles.append(np.clip(np.dstack([ratio * 255, al * 255]), 0, 255).astype('u1')); U_ = s.skw[0] + (uu - .5) * s.skw[2]; V_ = s.skw[1] + (vv / 1.18 - .5) * s.skw[3]; hh, ww = s.col.shape[:2]; tx_ = np.stack([map_coordinates(s.col[..., i].astype(float), [V_ * hh - .5, U_ * ww - .5], order=1, mode='wrap') for i in range(3)], -1); shown.append(np.clip(np.dstack([tx_ * ratio * 1.3, al * 255]), 0, 255).astype('u1'))
            b0, ny = len(V), len(vt); uv_u = np.linspace(0, 1, nx); oth = 'L' if sd_ == 'R' else 'R'; Z3 = np.zeros(3)
            for i in range(ny):
                for j in range(nx):
                    V.append(rest[i, j]); NN.append(nr[i, j]); UV.append([(uv_u[j] * (NU - 1) + .5) / NU / 2 + si / 2, (vt[i] / 1.18 * (NV - 1) + .5) / NV]); HU.append([s.skw[0] + (u[j] - .5) * s.skw[2], s.skw[1] + (vt[i] / 1.18 - .5) * s.skw[3]]); D['lid' + sd_].append(g0[i, j] - rest[i, j]); D['blink' + sd_].append(g1[i, j] - g0[i, j]); D['lidM' + sd_].append(gm[i, j] - (g0[i, j] + g1[i, j]) / 2)
                    for k in ('lid', 'blink', 'lidM'): D[k + oth].append(Z3)
            for i in range(ny - 1):
                for j in range(nx - 1): a_, b_, c_, d_ = b0 + i * nx + j, b0 + i * nx + j + 1, b0 + (i + 1) * nx + j, b0 + (i + 1) * nx + j + 1; I += [(a_, c_, b_), (b_, c_, d_)] if oc < 0 else [(a_, b_, c_), (b_, d_, c_)]
        E = s.eyes['R']; xy = np.c_[np.linspace(E['e0'], E['e1'], 12), np.full(12, E['yd'].min() - 14 * mm)]; fr = np.nonzero(s.front())[0]; nn_ = [fr[((s.P[fr, :2] - p) ** 2).sum(1).argmin()] for p in xy]; uv_ = np.array([s.U[i] for i in nn_]); pick = lambda im: [int(round(v)) for v in np.median([im[int((v_ % 1) * (im.shape[0] - 1)), int((u_ % 1) * (im.shape[1] - 1))] for u_, v_ in uv_], 0)]; m0 = s.f['j']['materials'][0]; s.lsk = pick(s.orm) + (pick(image(s.f['j'], s.f['b'], m0['emissiveTexture']['index'])) if 'emissiveTexture' in m0 else [255, 60, 0])
        s.sV, s.sN, s.sUV, s.sI = np.array(V), np.array(NN), np.array(UV), np.array(I); s.sR = np.hstack(tiles); s.sT = np.hstack(shown); s.sHU = np.array(HU); s.sD = {k: np.array(v) for k, v in D.items()}
        # the shell goes with the brow and cheek it hangs from: moves of the nearest skin along its top edge
        t0 = s.sV + s.sD['lidL'] + s.sD['lidR']; fr = np.nonzero(s.front())[0]
        for k in ('browUp', 'browDown', 'browSad'):
            mv = np.zeros_like(t0)
            for i in range(len(t0)): d = ((s.P[fr, :2] - t0[i, :2]) ** 2).sum(1); n_ = np.argpartition(d, 6)[:6]; w_ = 1 / (d[n_] + 1e-6); mv[i] = (s.D[k][fr[n_]] * w_[:, None]).sum(0) / w_.sum()
            s.sD[k] = mv
    def skin_patch(s, w, mm):
        """the biggest clean piece of front skin in the head's own picture: the lid wears it. skw = middle u, v and size in u, v; skc = its mean colour"""
        from scipy.ndimage import distance_transform_edt, binary_closing
        hh, ww = s.col.shape[:2]; k = 4; H_, W_ = hh // k, ww // k; m = np.zeros((H_, W_), bool); L_ = s.alb @ np.array([.3, .6, .1]); gx = ((np.arange(s.n) + .5) / s.n * 2 - 1) * s.ext + s.cx; gy = ((np.arange(s.n) + .5) / s.n * 2 - 1) * s.ext + s.cyy; X_, Y_ = np.meshgrid(gx, gy); med = np.median(L_[w > 0]); nose = s.L[1]; ok = (w > 0) & (np.abs(L_ - med) < med * .16) & (Y_ < s.L[168][1] - 8 * mm) & (Y_ > nose[1] - 25 * mm) & (np.abs(X_ - nose[0]) > 28 * mm) & (np.abs(X_ - nose[0]) < 120 * mm); uv = s.UVp[ok]; m[np.clip((uv[:, 1] % 1 * H_).astype(int), 0, H_ - 1), np.clip((uv[:, 0] % 1 * W_).astype(int), 0, W_ - 1)] = True; m = binary_closing(m, iterations=2); d = distance_transform_edt(np.pad(m, 1))[1:-1, 1:-1]; c = np.unravel_index(d.argmax(), d.shape); rad = d.max() * k * .66; s.skw = ((c[1] + .5) * k / ww, (c[0] + .5) * k / hh, 2 * rad / ww, 2 * rad / hh); a = s.col[int(c[0] * k - rad):int(c[0] * k + rad), int(c[1] * k - rad):int(c[1] * k + rad)].reshape(-1, 3); s.skc = a.mean(0); s.skr = rad
    def fold(s, sd_, down, up, bulge):
        """move of every point when the upper lid comes `down` and the lower lid `up` (shares of the opening)"""
        E, q = s.eyes[sd_], s.q; x, y, z = s.P.T; ew = E['e1'] - E['e0']; f = lambda k: np.interp(x, E['X'], E[k]); yu, yd, yt, yb = f('yu'), f('yd'), f('yt'), f('yb'); op = np.maximum(yu - yd, 1e-5); mid = (E['e0'] + E['e1']) / 2; out = np.maximum(0, np.abs(x - mid) - ew / 2); lat = ss(1 - out / (.012 * q)) * ss((s.hw - .55) / .35) * ss((z - s.HB[2]) / (.07 * q)); zs = s.zat(np.c_[x, y]); lat = lat * (z > zs - .014)
        lu, ll = yu - down * op, yd + up * op; tb = (yt - yu) * (1 - .45 * min(1, down)); Y = y.copy(); m = y >= yb; r1 = (y >= yt) & (y < yb); Y[r1] = (lu + tb + (yb - lu - tb) * np.clip((y - yt) / (yb - yt), 0, 1) ** .85)[r1]; r2 = (y >= yu) & (y < yt); Y[r2] = (lu + tb * (y - yu) / np.maximum(yt - yu, 1e-5))[r2]
        r3 = (y >= yd) & (y < yu); Y[r3] = (ll + np.maximum(lu - ll, 0) * (y - yd) / op)[r3]; bl_ = .020 * q; r4 = (y < yd) & (y > yd - bl_); Y[r4] = (y + (ll - yd) * ss(1 - (yd - y) / bl_))[r4]; dy = (Y - y) * lat; Y = y + dy
        dome = np.sqrt(np.maximum(0, 1 - ((x - mid) / (ew * .60)) ** 2)); cover = np.clip((yb - Y) / np.maximum(yb - ll, 1e-4), 0, 1); on = ss((yb - y) / (.006 * q)) * ss((y - yd + .010 * q) / (.010 * q)); ball = s.zat(np.c_[x, Y], 6) + bulge * q * dome * np.sin(np.pi * np.clip(cover, 0, 1) ** 1.15 * .80); wet = (y < yd) & (y > yd - .0032 * q); zn = ball + (z - zs) * .25; hide = np.where(r3 | wet, -.0030 * q * ss((.30 - (lu - ll) / op) / .30), 0) + np.where(r2, .0007 * q, 0); dz = np.clip(zn + hide - z, -.02, .02) * on * lat * min(1, (down + up) * 1.15); return np.c_[np.zeros(len(x)), dy, dz]
    # ---------- 3. the shapes. each is a move of every point (metres); amounts are for weight 1 and may be driven to about 1.3
    def shapes(s):
        P = s.P; x, y, z = P.T; q = s.q; n = len(P); cx, cy = s.mc; h = s.yl(np.clip(x, s.x0, s.x1)) - y; dx = np.abs(x - cx) - s.mh; sx = np.sign(x - cx); hw = ss((s.hw - .55) / .35); fz = ss((z - (s.HB[2] + .0)) / (.07 * q)); O = s.D = {k: np.zeros((n, 3)) for k in NAMES + ['smile']}; T = s.tune
        low = s.side < 0; top = ~low; c = np.clip(-dx / s.mh, 0, 1); prof = np.sqrt(np.maximum(0, 1 - (1 - c) ** 2)); ins = dx < 0
        # JAW: chin, lower lip and beard turn as one piece about an axis by the ears; above the corners it dies away into the cheek
        hinge = np.array([s.L[2][1] + .010 * q, s.HB[2] + .035 * q]); r = .026 * q + .75 * np.maximum(0, dx); slope = np.maximum(0, dx) * .30; H = h + slope; Lg = 1 / (1 + np.exp(-4 * (H / r - .12))); L0 = 1 / (1 + np.exp(.48)); g = (Lg - L0) / (1 - L0); w = np.where(ins & low, prof + (1 - prof) * np.maximum(g, 0) + (1 - prof) * L0 * (1 - np.maximum(g, 0)), np.where(ins, Lg * (1 - prof), Lg))
        chin = s.L[152][1]; under = ss((y - (chin - .075 * q)) / (.055 * q)); w = w * hw * np.where(y < chin + .01, under, 1) * ss((z - (hinge[1] - .055 * q)) / (.06 * q)); s.wj = w; th = np.radians(T.get('jaw', 17.)) * w; dy, dz = y - hinge[0], z - hinge[1]; cs, sn = np.cos(th), np.sin(th); O['open'][:, 1] = dy * cs - dz * sn - dy; O['open'][:, 2] = dz * cs + dy * sn - dz
        # the open mouth is an oval, not a letterbox: corners come in a little, the upper lip lifts, the cheeks go long
        O['open'][:, 0] += -sx * .010 * q * G(np.hypot(dx, h), .030 * q) * fz * hw; O['open'][:, 1] += np.where(top, .006 * q * prof * G(h, .020 * q) * ins, 0) * hw; ck = G(np.hypot((np.abs(x - cx) - s.mh * 1.12) / .8, h + .02 * q), .034 * q) * fz * hw; O['open'][:, 0] -= sx * ck * .006 * q; O['open'][:, 2] -= ck * .004 * q
        # LIPS OFF THE TEETH: a snarl, both lips drawn back
        d = np.maximum(0, np.abs(h)); fu, fl = G(d, .030 * q), G(d, .028 * q); O['teeth'][:, 1] += np.where(top, .0185 * q * prof * fu, -.0135 * q * prof * fl) * ins * fz * hw; O['teeth'][:, 2] -= .003 * q * prof * G(d, .012 * q) * ins * hw; cr = G(np.hypot(dx, h), .036 * q) * fz * hw; O['teeth'][:, 0] += sx * cr * .010 * q; nl = G(np.hypot((np.abs(x - s.L[1][0]) - .040 * q) / 1.1, y - (cy + .040 * q)), .026 * q) * fz * hw; O['teeth'][:, 1] += nl * .006 * q; O['teeth'][:, 2] += nl * .004 * q
        # SMILE: corners up, out and back into the cheek; the cheek rises and rounds; middle of the lips goes flatter
        cr = G(np.hypot(dx / 1.15, h), .042 * q) * fz * hw; O['smile'] += np.c_[sx * cr * .0135 * q, cr * .0165 * q, -cr * .007 * q]; ap = G(np.hypot((np.abs(x - s.L[1][0]) - .070 * q) / 1.15, y - (cy + .064 * q)), .034 * q) * fz * hw; O['smile'] += s.N * (ap * .0085 * q)[:, None]; O['smile'][:, 1] += ap * .007 * q + .0012 * q * prof * G(d, .024 * q) * ins * fz * hw
        sm = O.pop('smile'); hl = ss(.5 + (x - cx) / (.05 * q)); O['smileL'], O['smileR'] = sm * hl[:, None], sm * (1 - hl)[:, None]
        cr = G(np.hypot(dx, h), .036 * q) * fz * hw; O['frown'] += np.c_[sx * cr * .002 * q, -cr * .0165 * q, -cr * .002 * q]; mid = G(np.hypot((x - cx) / 1.8, h - .022 * q), .022 * q) * fz * hw; O['frown'][:, 1] += mid * .005 * q; O['frown'][:, 2] += mid * .003 * q
        cr = G(np.hypot(dx / 1.3, h), .042 * q) * fz * hw; O['wide'] += np.c_[sx * cr * .0165 * q, cr * 0, -cr * .006 * q]; sq = G(d, .016 * q) * prof * ins * fz * hw; O['wide'][:, 1] += np.where(top, -.0015, .0015) * q * sq * 0
        pk = G(np.hypot(np.maximum(0, dx + s.mh * .9) / 1.25, h / .9), .062 * q) * fz * hw; O['pucker'] += np.c_[-(x - cx) * .42 * pk, h * .05 * pk, .0175 * q * pk * G(np.hypot((x - cx) / 1.5, h), .034 * q)]
        cp = G(np.hypot((np.abs(x - cx) - s.mh * 1.18) / 1.0, (h + .008 * q) / 1.05), .040 * q) * fz * hw; sd = np.stack([sx * .75, np.zeros(n), np.full(n, .66)], 1); O['cheeks'] += sd * (cp * .025 * q)[:, None]; lp = G(np.hypot(dx * 0 + (x - cx) / 1.6, h), .024 * q) * fz * hw; O['cheeks'][:, 2] += lp * .003 * q; O['cheeks'][:, 0] -= (x - cx) * .12 * lp
        O['tongue'][:, :] = 0
        # EYES. The eye is painted on the skin, so a lid is the skin above it drawn down over the picture, and the picture folds away to a lash line
        for sd_, U, Lw, B in (('R', REU, REL, RBL), ('L', LEU, LEL, LBL)):
            u, l, b = s.L[U], s.L[Lw], s.L[B]; o = lambda a: a[np.argsort(a[:, 0])]; u, l, b = o(u), o(l), o(b); e0, e1 = u[0, 0], u[-1, 0]; ew = e1 - e0; ec = np.array([(e0 + e1) / 2, u[:, 1].mean()]); X = np.clip(x, e0, e1); yu, yd = np.interp(X, u[:, 0], u[:, 1]), np.interp(X, l[:, 0], l[:, 1]); yb = np.maximum(np.interp(x, b[:, 0], b[:, 1]), yu + .012 * q); near = (np.abs(x - ec[0]) < ew * .5 + .016 * q) & (np.abs(y - ec[1]) < .05 * q); lat = ss((ew * .5 + .015 * q - np.abs(x - ec[0])) / (.015 * q)) * fz * hw * near
            op = yu - yd; O['blink' + sd_] += s.fold(sd_, 0., T.get('lowup', .04), .0); O['lidS'] += s.fold(sd_, .30, .13, .0010)
            oc = -1 if sd_ == 'R' else 1; cx_ = e0 if oc < 0 else e1; cp_ = G(np.hypot((x - ec[0] - oc * .010 * q) / 1.5, y - (ec[1] - .036 * q)), .022 * q) * fz * hw * ~s.lid; O['squint'][:, 1] += cp_ * .0060 * q; O['squint'][:, 2] += cp_ * .0040 * q
            rx, ry = (x - cx_) * oc, y - (ec[1] - .002 * q); an = np.degrees(np.arctan2(ry, np.maximum(rx, 1e-5))); rr = np.hypot(rx, ry); cf = np.where((rx > .002 * q) & ~s.lid, G((rr - .017 * q) / (.011 * q), 1.) * G(an / 38., 1.), 0) * fz * hw; O['squint'][:, 2] += -cf * .0013 * q * np.cos(np.radians(an * 9.)) - cf * .0004 * q
            wu = np.where(y > (yu + yd) / 2, np.where(y > yu, ss(1 - (y - yu) / np.maximum(yb - yu, 1e-3)), ss((y - (yu + yd) / 2) / np.maximum(op / 2, 1e-3))), 0) * lat; wl = np.where(y <= (yu + yd) / 2, np.where(y < yd, ss(1 - (yd - y) / (.016 * q)), ss(((yu + yd) / 2 - y) / np.maximum(op / 2, 1e-3))), 0) * lat; O['wideEye'][:, 1] += (wu * .0062 - wl * .0028) * q
            # where he looks: the painted eye slides along its own surface (height read back from the depth map), so the relief stays and no picture seam opens
            inn = (y < yu + .0004) & (y > yd - .0004) & near & (op > .001) & (z > s.zat(np.c_[x, y]) - .004); wt = np.where(inn, ss(np.minimum(yu - y, y - yd) / np.maximum(op, 1e-4) / .10) * ss((ew * .5 - np.abs(x - ec[0])) / (ew * .17)), 0) * lat
            for nm, ax_, a_ in (('lookL', 0, ew * .135), ('lookR', 0, -ew * .135), ('lookU', 1, ew * .060), ('lookD', 1, -ew * .075)): t = np.c_[x, y]; wq = wt if nm != 'lookD' else np.where(inn, np.clip((y - yd) / np.maximum(.52 * op, 1e-4), 0, 1) * ss((yu - y) / np.maximum(op, 1e-4) / .10) * ss((ew * .5 - np.abs(x - ec[0])) / (ew * .17)), 0) * lat; t[:, ax_] += a_ * wq; O[nm][:, ax_] += a_ * wq; O[nm][:, 2] += np.where(wt > 0, s.zat(t) - s.zat(np.c_[x, y]), 0)
        # BROWS
        for B, BL, m in ((RB, RBL, -1), (LB, LBL, 1)):
            b = s.L[B]; b = b[np.argsort(b[:, 0])]; bl = s.L[BL]; bl = bl[np.argsort(bl[:, 0])]; xi = b[-1, 0] if m < 0 else b[0, 0]; xo = b[0, 0] if m < 0 else b[-1, 0]; X = np.clip(x, b[0, 0], b[-1, 0]); mid = (np.interp(X, b[:, 0], b[:, 1]) + np.interp(X, bl[:, 0], bl[:, 1])) / 2; ox = np.maximum(0, np.maximum(b[0, 0] - x, x - b[-1, 0])); v = y - mid; f = np.where(v > 0, G(v, .040 * q), G(v, .017 * q)) * G(ox, .022 * q) * fz * hw * (np.sign(x - s.L[1][0]) * m > -.2 * 0 - .5); t = np.clip((x - xo) / (xi - xo), 0, 1) # 0 outer, 1 inner
            half = ss(.5 + (x - s.L[168][0]) * m / (.018 * q)); f = f * half
            O['browUp'][:, 1] += f * .0165 * q * (.75 + .35 * np.sin(np.pi * np.clip(1 - t, 0, 1))); O['browUp'][:, 2] += f * .002 * q; O['browDown'][:, 1] -= f * .0125 * q * (.55 + .55 * t); O['browDown'][:, 0] -= f * m * .0065 * q * t; O['browDown'][:, 2] += f * .0045 * q * t; O['browSad'][:, 1] += f * q * (.0155 * ss((t - .35) / .65) - .0065 * (1 - t)); O['browSad'][:, 0] -= f * m * .004 * q * t
        if T.get('ownteeth'): cv = prof * ins * fz * hw; O['frown'][:, 1] += np.where(low, .0165 * q * cv * G(h, .030 * q), -.0095 * q * cv * G(h - .0 * q, .040 * q) * (h < 0)); O['frown'][:, 2] += np.where(low, .0060 * q * cv * G(h, .022 * q), 0)
        for k in O: O[k] *= T.get(k, 1.)
        s.weld()
        return O
    def weld(s):
        """points at one place but on different picture islands move alike, except across the lips"""
        key = np.c_[np.round(s.P / 2e-5).astype(int), s.side * (np.isin(np.arange(len(s.P)), np.r_[s.up, s.lo]))]; key[s.lid] = np.c_[np.arange(s.lid.sum()) + 10 ** 7, np.zeros((s.lid.sum(), 3), int)]; _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); cnt = np.bincount(inv); s.weldid = inv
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
        for dep, sc, col in ((-.0006, 1., GUM), (.0205, 1.06, GUM * .45), (.040, .95, DARK), (.066, .6, DARK * .5)):
            r = []
            for i, u in zip(ring, isup):
                p = s.P[i]; b = np.array([cx + (p[0] - cx) * sc, s.mc[1] + (p[1] - s.mc[1]) * sc, p[2] - dep * q]); f = np.exp(-dep / .02); mv = {k: s.D[k][i] * (1 if dep < .001 else f) for k in NAMES}; mv['open'] = s.D['open'][i] * (1. if dep < .03 else .85 if dep < .05 else .5); mv['teeth'] = s.D['teeth'][i] * (1. if dep < .001 else 1.15 if dep < .03 else .5); mv.update({a_: s.D[a_][i] * (1. if dep < .03 else .4) for a_ in ('smileL', 'smileR')}); r.append(put(b, col, mv))
            R.append(r)
        m = len(ring)
        for a, b in zip(R[:-1], R[1:]): I += [[a[i], b[i], a[(i + 1) % m]] for i in range(m)] + [[a[(i + 1) % m], b[i], b[(i + 1) % m]] for i in range(m)]
        c0 = put(np.mean([V[i] for i in R[-1]], 0), DARK * .4, {'open': np.mean([D['open'][i] for i in R[-1]], 0)}); I += [[R[-1][i], c0, R[-1][(i + 1) % m]] for i in range(m)]
        # teeth: two curved rows a little behind the lips; the upper stays on the skull, the lower goes with the jaw. Each tooth is a shallow facet with a darker joint, never a picket fence
        zc = lambda X: s.zat(np.c_[X, np.interp(X, s.lx, s.ly)], 3); hwid = s.mh * .99; xs = np.linspace(-1, 1, 57)
        for jw, hgt, tone in ((0, .0265 * q, .66), (1, .0135 * q, .56))[1 if s.tune.get('ownteeth') else 0:]: # a head modelled with its own upper teeth keeps them: the cut runs under them
            rows = []
            for a, rr in enumerate((0., .12, .72, 1.)):
                r = []
                for t in xs:
                    X = cx + t * hwid; zt = float(zc(np.array([cx + t * s.mh * .92]))[0]) - (.0085 + .0200 * t ** 2 + .010 * t ** 6 + (.0028 if jw else 0)) * q; yl = float(np.interp(cx + t * s.mh * .9, s.lx, s.ly)); f = (t * 5.0 + (.5 if jw else 0)) % 1.; j = np.exp(-(min(f, 1 - f) / .085) ** 2); yy = yl + (-.0062 * q + hgt * (1 - rr) + .0012 * q * j * (rr > .9) if not jw else -.0012 * q - hgt * rr - .0008 * q * j * (rr < .1)); col = np.array([1., .895, .715]) * (tone + .02) * (1 - .42 * j) * (1 - .86 * abs(t) ** 2.6) * (1. if 0 < a < 3 else .82); col = col if (a > 0 or jw) and (a < 3 or not jw) else GUM * 1.1
                    p = np.array([X, yy, zt - (.0012 * q * j) - .0025 * q * (rr if jw else 1 - rr) ** 2]); r.append(put(p, col, {'open': jaw(p)} if jw else {('smileL' if t > 0 else 'smileR'): np.array([.004 * t, .0125 * t * t, 0]) * q}))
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
    def build(s):
        s.refine(); s.cut(); s.lidsetup(); s.Pg, s.Ng = s.P.copy(), s.N.copy()
        for x, y, rad, k in s.tune.get('flat', []): s.flat(x, y, rad, k)
        s.shapes(); s.shells(); s.mouth(); s.rest(); return s
    def flat(s, x, y, rad, k):
        """press a stray lump back into the face: points and light both go to the smoothed surface"""
        d = np.hypot(s.P[:, 0] - x, s.P[:, 1] - y); w = k * ss((rad - d) / (rad * .45)) * (s.front() & ~s.lid); q = s.P[:, :2]; e = .002; z = s.zat(q, 6) - .0012; n = np.c_[-(s.zat(q + [e, 0], 6) - s.zat(q - [e, 0], 6)) / (2 * e), -(s.zat(q + [0, e], 6) - s.zat(q - [0, e], 6)) / (2 * e), np.ones(len(q))]; n /= np.linalg.norm(n, axis=1, keepdims=True); s.P[:, 2] += (z - s.P[:, 2]) * w; N = s.N + (n - s.N) * w[:, None]; s.N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9)
    def rest(s):
        """a resting face for heads that were modelled smiling: the mix is baked in, every shape then starts from there"""
        m = s.tune.get('rest')
        if not m: return
        m = {**m}; sm = m.pop('smile', 0)
        if sm: m['smileL'] = m['smileR'] = sm
        n0 = s.normals(s.P); d = sum(s.D[k] * a for k, a in m.items()); s.mV = s.mV + sum(s.mD[k] * a for k, a in m.items()); s.P = s.P + d; N = s.N + (s.normals(s.P) - n0) * ~s.lid[:, None]; s.N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9); s.ly = s.ly
    # ---------- look at it
    def posed(s, mix):
        P = s.P.copy(); m = s.mV.copy()
        mix = dict(mix); sm = mix.pop('smile', 0); mix['smileL'] = mix.get('smileL', 0) + sm; mix['smileR'] = mix.get('smileR', 0) + sm; o_ = min(1, max(0, (mix.get('open', 0) - .45) / .2)); mix['blinkL'] = mix.get('blinkL', 0) * (1 - o_); mix['blinkR'] = mix.get('blinkR', 0) * (1 - o_); b = max(mix['blinkL'], mix['blinkR']); mix['lookU'] = mix.get('lookU', 0) * max(0, 1 - b * 4); mix['lookD'] = max(mix.get('lookD', 0), min(1.1, b * 2.4)); [mix.__setitem__('lid' + c, min(1., mix.get('blink' + c, 0) * 30)) for c in 'LR']; [mix.__setitem__('lidM' + c, 4 * min(1, mix.get('blink' + c, 0)) * (1 - min(1, mix.get('blink' + c, 0)))) for c in 'LR']; mix['lidS'] = min(1, mix.get('squint', 0)) * (1 - min(1, b)); mix['wideEye'] = mix.get('wideEye', 0) * (1 - min(1, b)) # a shut eye is shut
        s.sP = s.sV + sum(s.sD[k] * mix.get(k, 0) for k in s.sD)
        for k, a in mix.items(): P += s.D[k] * a; m += s.mD[k] * a
        return P, m
    def normals(s, P):
        n = np.cross(P[s.I[:, 1]] - P[s.I[:, 0]], P[s.I[:, 2]] - P[s.I[:, 0]]); o = np.stack([sum(np.bincount(s.weldid[s.I[:, a]], n[:, c], s.weldid.max() + 1) for a in range(3)) for c in range(3)], 1)[s.weldid]; return o / (np.linalg.norm(o, axis=1, keepdims=True) + 1e-12)
    def shot(s, mix, W=460, H=540, yaw=0, el=0, fov=None, at=None, ss_=2, zoom=1.):
        P, m = s.posed(mix); U = s.U
        if not hasattr(s, 'n0g'): s.n0g = s.normals(s.P)
        n1 = s.normals(P); N = s.N + (n1 - s.n0g) * ~s.lid[:, None]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; T = gl.tangents(P, N, U, s.I); parts = [dict(P=P, N=N, U=U, I=s.I, T=T, col=s.col, orm=s.orm, nrm=s.nrm)]
        if mix.get('blinkL', 0) + mix.get('blinkR', 0) > 0: parts.append(dict(P=s.sP, N=s.sN, U=s.sUV, I=s.sI, T=gl.tangents(s.sP, s.sN, s.sUV, s.sI) * 0, col=s.sT, orm=np.full((4, 4, 3), tuple(s.lsk[:3]), 'u1'), nrm=np.full((4, 4, 3), (128, 128, 255), 'u1')))
        # the mouth: small swatch picture, one pixel a point
        fc = s.mC[s.mI].mean(1); m = m[s.mI].reshape(-1, 3); fi = np.repeat(np.arange(len(fc)), 3); k = len(m); w = 64; h = -(-len(fc) // w); im = np.zeros((h, w, 3), 'u1'); im.reshape(-1, 3)[:len(fc)] = np.clip(np.clip(fc, 0, 1) ** (1 / 2.2) * 255, 0, 255); uv = np.c_[(fi % w + .5) / w, (fi // w + .5) / h]; mn = np.tile([0, 0, 1.], (k, 1)); im = np.kron(im, np.ones((8, 8, 1), 'u1')); parts.append(dict(P=m, N=mn, U=uv, I=np.arange(k).reshape(-1, 3), T=np.zeros((k, 4)), col=im, orm=np.full((4, 4, 3), (60, 235, 255), 'u1'), nrm=np.full((4, 4, 3), (128, 128, 255), 'u1')))
        hd = s.P[s.hw > .6]; c = (hd.min(0) + hd.max(0)) / 2 if at is None else np.asarray(at, float); c = c + ([0, -.03, 0] if at is None else [0, 0, 0]); a, e = np.radians(yaw), np.radians(el); D = 3.2; eye = c + D * np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); s.__dict__.setdefault('_tx', {}); [q_.__setitem__('_t' + n_, s._tx.setdefault(id(q_[n_]), (gl.tex(q_[n_]), q_[n_]))[0] if id(q_[n_]) not in s._tx else s._tx[id(q_[n_])][0]) for q_ in parts[:1] for n_ in ('col', 'orm', 'nrm')]; gl.C.gc_mode = 'auto'; gl.C.enable(moderngl.BLEND); gl.C.blend_func = moderngl.SRC_ALPHA, moderngl.ONE_MINUS_SRC_ALPHA; return gl.draw(parts, eye, c, fov or 13.5 / zoom, W, H, ss=ss_, key=(-.55 * np.cos(a) + .7 * np.sin(a), .6, .7 * np.cos(a) + .55 * np.sin(a)))
    # ---------- out
    def deltas(s, k): # position and normal change of one shape
        if not hasattr(s, 'n0g'): s.n0g = s.normals(s.P)
        return s.D[k], (s.normals(s.P + s.D[k]) - s.n0g) * ~s.lid[:, None]
    def fitT(s): # canonical -> the file's own units. The head hangs on one bone, so one turn, scale and shift fits every point of it
        V0 = s.f['raw0'][:s.n0].astype('f8'); h = s.hw[:s.n0] > .9; A = np.c_[s.Pg[:s.n0][h], np.ones(h.sum())]; s.T, *_ = np.linalg.lstsq(A, V0[h], rcond=None); s.fit_err = float(np.abs(A @ s.T - V0[h]).max()); return s.T
    def pack(s, path):
        """the shipped file: gzip of [u32 header length][json][blocks]. The mesh is not in it: the splits are replayed on the figure's own points (tc/look/44face.js)"""
        import gzip; B = []; s.fitT(); H = dict(v=1, T=[float(x) for x in s.T.ravel()], names=NAMES, key=s.k, n0=s.n0, n=len(s.P), tris=len(s.I), bl={}); pos = 0
        def bl(n, a): nonlocal pos; a = np.ascontiguousarray(a); b = a.tobytes(); b += b'\0' * (-len(b) % 4); H['bl'][n] = [pos, a.dtype.str[1:], int(a.size)]; b = (a.ravel().view('u1').reshape(-1, a.dtype.itemsize).T.tobytes() + b'\0' * (-len(a.tobytes()) % 4)) if a.dtype.itemsize == 2 else b; B.append(b); pos += len(b)
        H['parts'] = s.partn; H['passes'] = [len(m) for m, _ in s.log]; E = np.array([e for m, _ in s.log for e, _ in m]); bl('ea', E[:, 0].astype('<u2')); bl('eb', E[:, 1].astype('<u2')); bl('et', np.round(np.array([t for m, _ in s.log for _, t in m]) * 65535).astype('<u2')); H['flips'] = [len(f) for _, f in s.log]; bl('fl', np.packbits(np.array([x for _, f in s.log for x in f], 'u1'), bitorder='little'))
        bl('cut', np.array(s.cutlog[0]).astype('<u2')); H['cutn'] = len(s.cutlog[1]); bl('drop', np.sort(s.dropv, 1).astype('<u2')); bl('low', np.packbits(s.cutlog[1].astype('u1'), bitorder='little')); L = np.nonzero(s.lid)[0]; M = [list(s.mix[i].items()) for i in L]; w = max([len(m) for m in M] + [1]); bl('lm', np.array([[a for a, _ in m] + [0] * (w - len(m)) for m in M], float).astype('<u2')); bl('lw', np.round(np.array([[b for _, b in m] + [0] * (w - len(m)) for m in M]) * 8000).astype('<i2')); H['lw'] = w
        bl('lp', np.round(s.P[L] * 20000).astype('<i2')); bl('ln', np.round(s.N[L] * 127).astype('i1')); bl('lt', s.I[np.isin(s.I, L).all(1)].astype('<u2')); H['lprim'] = int(s.prim[-1])
        F_ = np.nonzero((np.abs(s.P - s.Pg).max(1) > 1.5e-4) & ~s.lid)[0]; bl('fi', np.diff(np.r_[0, F_]).astype('<u2')); bl('fp', np.round(s.P[F_] * 20000).astype('<i2')); bl('fn', np.round(s.N[F_] * 127).astype('i1'))
        H['shapes'] = {}; ids, dv, sc = [], [], []; o = 0
        for k in NAMES:
            d = s.D[k]; i = np.nonzero(np.abs(d).max(1) > 2.5e-4)[0]
            if not len(i): continue
            q = max(np.abs(d).max() / 500, 5e-5); H['shapes'][k] = [o, len(i), q]; o += len(i); ids.append(np.diff(np.r_[0, i])); dv.append(np.round(d[i] / q))
        bl('si', np.concatenate(ids).astype('<u2')); V = np.concatenate(dv).astype('<i2'); [bl('s' + 'xyz'[a], V[:, a]) for a in range(3)]
        m = s.mV; bl('mp', np.round(m * 20000).astype('<i2')); bl('mc', np.round(np.clip(s.mC, 0, 1) ** (1 / 2.2) * 255).astype('u1')); bl('mt', s.mI.astype('<u2')); H['mshapes'] = {}; ids, dv = [], []; o = 0
        for k in NAMES:
            d = s.mD[k]; i = np.nonzero(np.abs(d).max(1) > 2.5e-4)[0]
            if not len(i): continue
            q = max(np.abs(d).max() / 500, 5e-5); H['mshapes'][k] = [o, len(i), q]; o += len(i); ids.append(np.diff(np.r_[0, i])); dv.append(np.round(d[i] / q))
        bl('xi', np.concatenate(ids).astype('<u2')); V = np.concatenate(dv).astype('<i2'); [bl('x' + 'xyz'[a], V[:, a]) for a in range(3)]
        bl('gp', np.round(s.sV * 20000).astype('<i2')); bl('gn', np.round(s.sN * 127).astype('i1')); bl('gu', np.round(s.sUV * 65535).astype('<u2')); bl('gt', s.sI.astype('<u2')); bl('gi', s.sR); bl('gh', np.round(s.sHU * 65535).astype('<u2')); u0 = s.f['U'][:s.n0]; ra = [int(u0[:, 0].argmin()), int(u0[:, 0].argmax()), int(u0[:, 1].argmin()), int(u0[:, 1].argmax())]; H['uref'] = [ra, [float(u0[ra[0], 0]), float(u0[ra[1], 0]), float(u0[ra[2], 1]), float(u0[ra[3], 1])]]; H['lsk'] = s.lsk; H['gi'] = [int(s.sT.shape[1]), int(s.sT.shape[0])]; H['gshapes'] = {}; ids, dv = [], []; o = 0
        for k, d in s.sD.items():
            i = np.nonzero(np.abs(d).max(1) > 1e-4)[0]
            if not len(i): continue
            q = max(np.abs(d).max() / 1000, 2e-5); H['gshapes'][k] = [o, len(i), q]; o += len(i); ids.append(np.diff(np.r_[0, i])); dv.append(np.round(d[i] / q))
        bl('hi', np.concatenate(ids).astype('<u2')); V = np.concatenate(dv).astype('<i2'); [bl('h' + 'xyz'[a], V[:, a]) for a in range(3)]
        h = json.dumps(H, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); z = gzip.compress(np.uint32(len(h)).tobytes() + h + b''.join(B), 9, mtime=0); os.makedirs(os.path.dirname(path), exist_ok=True); open(path, 'wb').write(z); return len(z)
    def glb(s, path, src=None):
        """a whole glb with the finer head, the mouth and true morph targets, for Blender and for our films (never shipped)"""
        import struct, copy; f = s.f; j = copy.deepcopy(f['j']); b = bytearray(f['b']); R = f['R'][:3, :3]; k = f['k']; m0 = f; raw = rigs.glb.mesh(src or f'{R0}/s4/look/chars/{s.k}.glb')['raw']; V0, N0 = raw[0].astype('f8'), raw[1].astype('f8')
        # canonical move -> file units: the skin is rigid to one bone at rest, so the same turn and scale fits every head point
        T = s.fitT(); L3 = T[:3]; W = np.zeros((len(s.P), 3)); Wn = np.zeros((len(s.P), 3)); JJ, WW = f['J'], f['w']; oj, ow = np.zeros((len(s.P), 4), 'u2'), np.zeros((len(s.P), 4), 'f4')
        for i, m in enumerate(s.mix):
            if i < s.n0: W[i], Wn[i], oj[i], ow[i] = V0[i], N0[i], JJ[i], WW[i]; continue
            d = {}
            for q, w in m.items():
                W[i] += V0[q] * w; Wn[i] += N0[q] * w
                for a, c in zip(JJ[q], WW[q]): d[a] = d.get(a, 0) + c * w
            t = sorted(d.items(), key=lambda x: -x[1])[:4]; oj[i, :len(t)] = [a for a, _ in t]; ow[i, :len(t)] = [c for _, c in t]; ow[i] /= ow[i].sum()
        s.fx = s.lid | (np.abs(s.P - s.Pg).max(1) > 1.5e-4); W[s.fx] = np.c_[s.P[s.fx], np.ones(s.fx.sum())] @ T; U3 = L3 / np.cbrt(abs(np.linalg.det(L3))); Wn[s.fx] = s.N[s.fx] @ U3; Wn /= np.linalg.norm(Wn, axis=1, keepdims=True) + 1e-9
        def acc(a, ct, ty, tgt=None):
            a = np.ascontiguousarray(a); b.extend(b'\0' * (-len(b) % 4)); j['bufferViews'].append(dict(buffer=0, byteOffset=len(b), byteLength=a.nbytes)); b.extend(a.tobytes()); d = dict(bufferView=len(j['bufferViews']) - 1, componentType=ct, count=len(a), type=ty)
            if ty == 'VEC3' and ct == 5126: d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
            j['accessors'].append(d); return len(j['accessors']) - 1
        prs = [p for me in j['meshes'] for p in me['primitives']]; DD = {k_: s.deltas(k_) for k_ in NAMES}
        for pi, p in enumerate(prs):
            t = s.I[s.prim == pi]; ids = np.unique(t); mp = np.zeros(len(s.P), int); mp[ids] = np.arange(len(ids)); p['attributes'] = dict(POSITION=acc(W[ids].astype('f4'), 5126, 'VEC3'), NORMAL=acc(Wn[ids].astype('f4'), 5126, 'VEC3'), TEXCOORD_0=acc(s.U[ids].astype('f4'), 5126, 'VEC2'), JOINTS_0=acc(oj[ids], 5123, 'VEC4'), WEIGHTS_0=acc(ow[ids], 5126, 'VEC4')); p['indices'] = acc(mp[t].ravel().astype('u4'), 5125, 'SCALAR'); p['targets'] = [dict(POSITION=acc((DD[k_][0][ids] @ L3).astype('f4'), 5126, 'VEC3'), NORMAL=acc((DD[k_][1][ids] @ U3).astype('f4'), 5126, 'VEC3')) for k_ in NAMES]
        hi = [i for i, n in enumerate(f['names']) if n == 'Head'][0]; nm = len(s.mV); j['materials'].append(dict(name=s.k + '_mouth', extensions={'KHR_materials_unlit': {}}, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.6))); z3 = np.zeros((nm, 3), 'f4'); jj = np.zeros((nm, 4), 'u2'); jj[:, 0] = hi; ww = np.zeros((nm, 4), 'f4'); ww[:, 0] = 1
        me = j['meshes'][0]; me['primitives'].append(dict(attributes=dict(POSITION=acc((np.c_[s.mV, np.ones(nm)] @ T).astype('f4'), 5126, 'VEC3'), NORMAL=acc(np.tile((np.array([[0, 0, 1.]]) @ U3), (nm, 1)).astype('f4'), 5126, 'VEC3'), COLOR_0=acc(s.mC.astype('f4'), 5126, 'VEC3'), JOINTS_0=acc(jj, 5123, 'VEC4'), WEIGHTS_0=acc(ww, 5126, 'VEC4')), indices=acc(s.mI.ravel().astype('u4'), 5125, 'SCALAR'), material=len(j['materials']) - 1, targets=[dict(POSITION=acc((s.mD[k_] @ L3).astype('f4'), 5126, 'VEC3')) for k_ in NAMES]))
        def pic(a):
            o_ = io.BytesIO(); Image.fromarray(a).save(o_, 'PNG'); v_ = o_.getvalue(); b.extend(b'\0' * (-len(b) % 4)); j['bufferViews'].append(dict(buffer=0, byteOffset=len(b), byteLength=len(v_))); b.extend(v_); j['images'].append(dict(mimeType='image/png', bufferView=len(j['bufferViews']) - 1)); j['textures'].append(dict(source=len(j['images']) - 1)); return len(j['textures']) - 1
        ns = len(s.sV); jj = np.zeros((ns, 4), 'u2'); jj[:, 0] = hi; ww = np.zeros((ns, 4), 'f4'); ww[:, 0] = 1; z_ = np.zeros((ns, 3)); j['materials'].append(dict(name=s.k + '_lids', normalTexture=dict(index=pic(np.full((4, 4, 3), (128, 128, 255), 'u1'))), pbrMetallicRoughness=dict(metallicFactor=0, baseColorTexture=dict(index=pic(s.sT)), metallicRoughnessTexture=dict(index=pic(np.full((4, 4, 3), tuple(s.lsk[:3]), 'u1'))))))
        me['primitives'].append(dict(attributes=dict(POSITION=acc((np.c_[s.sV, np.ones(ns)] @ T).astype('f4'), 5126, 'VEC3'), NORMAL=acc((s.sN @ U3).astype('f4'), 5126, 'VEC3'), TEXCOORD_0=acc(s.sUV.astype('f4'), 5126, 'VEC2'), JOINTS_0=acc(jj, 5123, 'VEC4'), WEIGHTS_0=acc(ww, 5126, 'VEC4')), indices=acc(s.sI.ravel().astype('u4'), 5125, 'SCALAR'), material=len(j['materials']) - 1, targets=[dict(POSITION=acc((s.sD.get(k_, z_) @ L3).astype('f4'), 5126, 'VEC3')) for k_ in NAMES]))
        for me in j['meshes']: me['extras'] = dict(targetNames=NAMES); me['weights'] = [0] * len(NAMES)
        b.extend(b'\0' * (-len(b) % 4)); j['buffers'] = [dict(byteLength=len(b))]; h = json.dumps(j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(b)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(b), b'BIN\0') + bytes(b)); return s.fit_err
# per figure: flat = lumps to press in (x, y, radius, amount); rest = a mix baked into the resting face; the rest are strengths
TUNE = {'hayden': dict(flat=[(.0985, 1.281, .021, 1.)]), 'tpita': dict(rest=dict(smile=-.62, squint=-.2)), 'tgene': dict(rest=dict(smile=-.6, squint=-.15)), 'tdavid': dict(lid=dict(line=-.02)), 'tlee': dict(lid=dict(line=-.02)), 'ttama': dict(lid=dict(out=4.2)), 'taroha': dict(lid=dict(out=3.4)), 'tpete': dict(rest=dict(smile=-.55, squint=-.15)), 'thaupai': dict(lid=dict(out=3.8), rest=dict(smile=-.5), teeth=.85), 'tmaree': dict(rest=dict(smile=-.4, squint=-.1), teeth=.85), 'tblair': dict(teeth=.62, smileL=.85, smileR=.85), 'tpriya': dict(teeth=.62, smileL=.85, smileR=.85), 'tkane': dict(teeth=.62, smileL=.85, smileR=.85), 'tmatt': dict(lid=dict(out=3.8), teeth=.62, smileL=.85, smileR=.85), 'ttane': dict(teeth=.62, smileL=.85, smileR=.85), 'tbenrobb': dict(teeth=.62, smileL=.85, smileR=.85), 'tjonny': dict(teeth=.62, smileL=.85, smileR=.85), 'tkayden': dict(teeth=.62, smileL=.85, smileR=.85), 'tscott': dict(teeth=.62, smileL=.85, smileR=.85), 'thone': dict(teeth=.62, smileL=.85, smileR=.85), 'tfallon': dict(teeth=.62, smileL=.85, smileR=.85), 'tjosh': dict(teeth=.62, smileL=.85, smileR=.85), 'tgaz': dict(ownteeth=1, rest=dict(smile=-.35), teeth=.5, open=.50, browDown=1.35, browUp=1.3, cheeks=1.2, smileL=1.15, smileR=1.15)}
EXPR = { # the shared expressions as mixes (docs/look/ANIM.md names)
    'neutral': {}, 'happy': dict(smile=.75, squint=.25, browUp=.15), 'grin': dict(smile=1.1, teeth=.55, open=.10, squint=.45, browUp=.2), 'shout': dict(open=1.05, teeth=.45, browUp=.95, wideEye=.9, wide=.25, smile=.2), 'grit': dict(teeth=1.0, wide=.45, browDown=1., squint=.6), 'gutted': dict(browSad=1., frown=.8, squint=.25, lookD=.7, open=.08), 'wince': dict(blinkL=.58, blinkR=.72, squint=1.3, teeth=.28, browDown=1.1, wide=.2, frown=.7), 'surprise': dict(browUp=1.1, wideEye=1., open=.45, pucker=.25), 'focus': dict(browDown=.85, squint=.75, frown=.22), 'pleased': dict(smile=.42, squint=.3, browUp=.3), 'proud': dict(smile=.5, frown=.15, browUp=.35, squint=.3), 'sad': dict(browSad=.8, frown=.6, lookD=.4), 'angry': dict(browDown=1.1, squint=.35, frown=.45, teeth=.15), 'talk': dict(open=.3, wide=.15), 'tongue': dict(tongue=1., open=.42, smile=.7, squint=.4, browUp=.4), 'puff': dict(cheeks=1., pucker=.25, browUp=.6), 'blow': dict(pucker=1., open=.08, browUp=.3), 'blink': dict(blinkL=1., blinkR=1.)}
