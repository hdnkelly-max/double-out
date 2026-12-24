# Named finger shapes for the TOPS hand, solved on the figure's own hand so that pads really touch what they hold.
# A shape = 21 numbers (see handmodel.solve). things = what is in the hand, in hand lengths, hand frame.
import numpy as np
from scipy.optimize import least_squares
import handmodel as H
BASE = {
 'relax':   [18,28,16, 20,32,18, 24,36,20, 28,36,20,  1,0,-1,-2,   4,0,0,6,8],
 'loose': [40,50,24, 46,56,28, 52,60,30, 56,60,30,  5,1,-3,-8,  8,2,0,10,12],
 'fist':    [82,102,56, 84,104,57, 84,104,57, 82,100,56, -5,-1,4,9,  34,-10,10,30,40],
 'open':    [-3,4,2, -3,4,2, -3,5,3, -1,6,3,  6,1,-5,-11,  -14,10,0,-4,-4],
 'point':   [2,7,4, 78,102,56, 82,104,57, 82,100,56,  1,-1,4,9,  34,-10,10,30,40],
 'clap':    [5,9,5, 5,9,5, 6,10,6, 8,11,7, -5,-1,4,9,  4,4,0,4,4],
 'release': [6,8,4, 8,10,5, 12,14,7, 17,18,9,  5,1,-3,-8,  -6,5,0,2,2],
 'follow': [15,17,9, 17,19,10, 19,21,11, 21,22,12,  1,0,-1,-2,  2,2,0,6,8],
 'grip':    [44,52,30, 50,56,32, 62,74,42, 66,76,42,  0,0,2,5,  22,4,10,16,20],
 'spares':  [58,78,40, 62,80,42, 64,82,43, 66,80,42, -4,-1,3,7,  26,-6,8,22,30],
 'glass':   [22,34,22, 24,38,24, 26,40,25, 28,38,24,  4,1,-3,-7,  8,2,8,10,16],
 'cup':     [46,72,40, 50,74,41, 54,76,42, 56,74,40, -2,0,1,3,  30,-4,8,18,24]}
LO = np.array([-6,0,0]*4 + [-12]*4 + [-25,-30,-55,-4,-6], float); HI = np.array([88,108,60]*4 + [12]*4 + [60,35,55,60,70], float)
def pads(h, sh, R=None):
    """the middle of the five end pads and the way they face, posed"""
    R, P, O = h.solve(sh) if R is None else R; o = []
    for f in range(5): i = h.bi(f, 2); q = h.pad[f]; o.append((R[i] @ (q[0] - O[i]) + P[i], R[i] @ q[1]))
    return o
def balls(h, R, P, O, f):
    """the finger as a string of balls: centres and radii (bone 1 to 3)"""
    F = h.F[f]; c, r = [], []
    for j in range(3):
        i = h.bi(f, j); end = F['l'][j] - (F['r'][3] * .9 if j == 2 else 0)
        for t in ((.05, .35, .65) if j < 2 else (0, .5, 1.)): c.append(R[i] @ (F['X'][j] * end * t) + P[i]); r.append((F['r'][j] * (1 - t) + F['r'][j + 1] * t) * .97)
    return np.array(c), np.array(r)
def R_(RPO, h, f): return np.array([RPO[0][h.bi(f, j)] @ h.F[f]['P'][j] for j in (0, 0, 1)])
def prep(h):
    h.pad = []
    for f in range(5): F = h.F[f]; c = F['J'][2] + F['X'][2] * F['l'][2] * .52; h.pad.append((h.cast(c, F['P'][2][None], f, .16)[0], F['P'][2]))
def hits(h, R, P, O, pairs, slack=0.):
    o = []; B = [balls(h, R, P, O, f) for f in range(5)]
    for a, b in pairs: d = np.linalg.norm(B[a][0][:, None] - B[b][0][None], axis=2) - B[a][1][:, None] - B[b][1][None]; d = np.where(d < slack, d - slack, 0); d[:2] *= (0 if a == 4 else 1); o.append(np.sort(d.ravel())[:6])
    return np.concatenate(o)
def inpalm(h, R, P, O, f, k=3): c, r = balls(h, R, P, O, f); d = h.palm(c[k:]) - r[k:]; return np.minimum(d + .004, 0)
def solve(h, name, idx, fun, w=.010, extra=(), xw=None, cap=None):
    """least squares over the numbers idx (plus extra unknowns), staying near the drawn shape"""
    b = np.array(BASE[name], float); x0 = np.r_[b[idx], extra]; n = len(idx); lo = np.r_[LO[idx], np.full(len(extra), -9.)]; hi = np.r_[HI[idx], np.full(len(extra), 9.)]; hi[n - 5:n] = np.minimum(hi[n - 5:n], cap) if cap is not None else hi[n - 5:n]; sc = np.r_[np.full(n, 20.), np.full(len(extra), .08)]; ew = np.full(len(extra), .02) if xw is None else np.asarray(xw, float)
    def res(x): s = b.copy(); s[idx] = x[:n]; RPO = h.solve(s); return np.r_[fun(RPO, s, x[n:]), (x[:n] - x0[:n]) / 20 * w, (x[n:] - x0[n:]) * ew]
    q = least_squares(res, np.clip(x0, lo + 1e-6, hi - 1e-6), bounds=(lo, hi), x_scale=sc, max_nfev=60); s = b.copy(); s[idx] = q.x[:n]; return s, q.x[n:]
AX = H.nz([-.23587, .69612, -.67807])      # the way the dart points in the hand: the same line on every figure
THG = np.array([16., -8, -25, 8, 8]); TW = .0011
def make(h, mm, axis=None):
    """mm = one millimetre in hand lengths. Returns shapes and what each holds"""
    prep(h); S = {k: np.array(v, float) for k, v in BASE.items()}; T = {}; th = [16, 17, 18, 19, 20]; fold = 2 + h.chub * 0
    # thumb across the outside of the fingers
    for nm, fs in (('fist', (0, 1)), ('point', (1, 2))):
        def fun(RPO, s, x):
            R, P, O = RPO; p, n = pads(h, s, RPO)[4]; g = [R[h.bi(f, 1)] @ (h.F[f]['X'][1] * h.F[f]['l'][1] * .92) + P[h.bi(f, 1)] for f in fs]; nn = [-(R[h.bi(f, 1)] @ h.F[f]['P'][1]) for f in fs]; tgt = np.mean([g[q] + nn[q] * h.F[fs[q]]['r'][1] * .98 for q in (0, 1)], 0); tip = R[h.bi(4, 2)] @ h.F[4]['X'][2]; return np.r_[(p - tgt) * 1., (n + H.nz(np.mean(nn, 0))) * .05, (tip - H.nz([.30, .15, -1])) * .10, hits(h, *RPO, [(4, f) for f in range(4)]) * 1.4]
        best = None
        for st in ([34, -10, 10, 30, 40], [50, 0, -30, 40, 40], [30, -10, -40, 50, 50]):
            BASE[nm][16:] = st; q, _ = solve(h, nm, th, fun, w=.003); e = np.sum(fun(h.solve(q), q, ()) ** 2); best = (e, q) if best is None or e < best[0] else best
        S[nm] = best[1]
    for nm in ('loose', 'relax', 'follow'): S[nm], _ = solve(h, nm, th, lambda RPO, s, x: hits(h, *RPO, [(4, f) for f in range(4)], .01), w=.02)
    # the dart: first and middle finger on one side, middle nearer the point, thumb on the other between them
    rb = 5.2 * mm; ax0 = AX if axis is None else np.asarray(axis, float); u = H.nz(np.cross(ax0, [1., 0, 0])); v = np.cross(ax0, u); fr = False; I = [0, 1, 2, 3, 4, 5, 12, 13] + th; c0 = np.array([.72, .30, .10]); al = (-10 * mm, 10 * mm, 0)
    def fun(RPO, s, x):
        a = H.nz(ax0 + (u * x[3] + v * x[4] if fr else 0)); c = x[:3]; p = pads(h, s, RPO); o = []
        for f, t in ((0, al[0]), (1, al[1]), (4, al[2])): o += [*((p[f][0] + p[f][1] * rb - c - a * t) * 7), (p[f][1] @ a) * (.10 if f == 4 else .03)]
        o.append((p[4][1] @ H.nz(p[0][1] + p[1][1]) + 1) * .06); k = np.arange(-120, 60, 8.) * mm; Q = c + a * k[:, None]; bal = [balls(h, *RPO, f) for f in range(5)]
        for f in range(5): d = np.linalg.norm(Q[:, None] - bal[f][0][None], axis=2) - bal[f][1][None] - rb * .8; far = np.ones(9); far[7:] = 0 if f in (0, 1, 4) else 1; o += np.minimum((d * far).min(0) - .0, 0).tolist()
        d = h.palm(Q) - rb; o += [np.minimum(d, 0).sum() * .5]; return np.r_[o, hits(h, *RPO, [(4, 0), (4, 1), (0, 1), (1, 2)]) * .7]
    best = None; f0 = fun; fun = lambda RPO, q, y: np.r_[f0(RPO, q, y), max(q[2] - q[1] * .8, 0) * .004, max(q[5] - q[4] * .8, 0) * .004, (q[16:] - THG) * np.array([.7, 1, .3, 1.6, 1.6]) * TW, (q[[12, 13]]) * .0006]      # the end joint never bends more than the middle one
    for st, fs in (([16, -8, -30, 6, 2], [56, 34, 22, 60, 44, 26]), ([24, -14, -45, 14, 10], [66, 26, 14, 70, 32, 20])):
        BASE['grip'][16:] = st; BASE['grip'][:6] = fs; q, y = solve(h, 'grip', I, fun, extra=[*c0, 0, 0] if fr else [*c0], w=.004, xw=[.02, .02, .02, .03, .03] if fr else None, cap=[60, 6, 0, 60, 40]); e = np.sum(fun(h.solve(q), q, y) ** 2)
        if best is None or e < best[0]: best = (e, q, y)
    S['grip'], x = best[1:]; a = H.nz(ax0 + (u * x[3] + v * x[4] if fr else 0)); T['grip'] = dict(seat=x[:3], axis=a, r=rb); p = pads(h, S['grip']); T['grip']['gap'] = [float((np.linalg.norm(np.cross(p[f][0] - x[:3], a)) - rb) / mm) for f in (0, 1, 4)]; T['grip']['along'] = [float((p[f][0] - x[:3]) @ a / mm) for f in (0, 1, 4)]
    # a bar through the fist: spare darts, trophy handle, glass
    def bar(nm, r, c0, a, fingers=(0, 1, 2, 3), hold=None):
        a = H.nz(a); xw = None
        if hold: y = np.linspace(0, .3, 61); Q = np.stack([np.full(61, hold), y, y * 0], 1); c0 = (hold, y[np.argmin(np.abs(h.palm(Q)))] + r * .97); xw = [.6, .6]
        def fun(RPO, s, x):
            c = np.array([x[0], x[1], 0.]); o = []
            for f in fingers:
                q, rr = balls(h, *RPO, f); d = np.linalg.norm(np.cross(q - c, a), axis=1) - rr * .98 - r; pq = R_(RPO, h, f); o += (np.minimum(np.einsum('ij,ij->i', c - q[[1, 2, 4]], pq) - (rr[[1, 2, 4]] + r) * .92, 0) * 2).tolist(); o += (np.minimum(d, 0) * 2).tolist(); o += [np.abs(d[1:4]).min() * .8, np.abs(d[4:6]).min() * .8, np.abs(d[7:]).min() * .8]
            z = np.linspace(-.16, .16, 9); Q = c + a * z[:, None]; d = h.palm(Q) - r; o += (np.minimum(d, 0) * 1.5).tolist(); o.append(d.min() * .5); q, rr = balls(h, *RPO, 4); d = np.linalg.norm(np.cross(q - c, a), axis=1) - rr * .98 - r; o += (np.minimum(d, 0) * 2).tolist(); o += [np.abs(d[6:]).min() * .8]
            return np.r_[o, hits(h, *RPO, [(4, 0), (4, 1), (4, 2)])]
        s, x = solve(h, nm, [i for f in fingers for i in (f * 3, f * 3 + 1, f * 3 + 2)] + th, fun, extra=[c0[0], c0[1]], w=.012, xw=xw); return s, dict(seat=np.array([x[0], x[1], 0.]), axis=a, r=r)
    S['cup'], T['cup'] = bar('cup', 11 * mm, None, (.10, 0, 1), hold=.555); S['glass'], T['glass'] = bar('glass', 37 * mm, (.56, .27), (.06, 0, 1))
    S['spares'], q = bar('spares', 8.2 * mm, None, (.16, -.05, 1), hold=.560); a = q['axis']; e = H.nz(np.cross(a, [0, 1., 0])); T['spares'] = [dict(seat=q['seat'] + e * 3.6 * mm * k + np.array([0, 1., 0]) * 2.2 * mm * k, axis=-H.nz(a + e * .10 * k), r=rb * .8) for k in (1, -1)]      # points out of the little finger's side, flights up past the thumb
    return S, T
