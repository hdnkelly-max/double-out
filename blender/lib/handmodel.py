# The TOPS hand: one modelled right hand (left = mirror). Fixed topology with clean rings, sculpted as a smooth volume.
# Frame: x = wrist to fingers, y = out of the palm, z = toward the thumb. Unit = one hand length (wrist to the tip of the straight middle finger).
import numpy as np
D = np.pi / 180
FN = ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']
# knuckle, fan (deg toward the thumb), phalanx lengths, half widths at knuckle / middle joint / end joint / tip, rest curl of the three joints
FING = [dict(k=(.492, -.030, .172), fan=7, l=(.215, .138, .108), r=(.067, .062, .056, .049), c=(16, 22, 13)), dict(k=(.520, -.040, .058), fan=1.5, l=(.236, .157, .114), r=(.068, .063, .057, .050), c=(18, 25, 14)),
        dict(k=(.498, -.034, -.056), fan=-4, l=(.219, .146, .110), r=(.066, .060, .055, .048), c=(21, 28, 15)), dict(k=(.452, -.016, -.158), fan=-11, l=(.176, .112, .098), r=(.058, .053, .048, .043), c=(24, 28, 16))]
THUMB = dict(k=(.100, .045, .098), d=((.70, .30, .645), (.86, .27, .43), (.93, .22, .29)), l=(.232, .165, .142), r=(.082, .070, .066, .054))
def nz(v): v = np.asarray(v, float); return v / np.linalg.norm(v, axis=-1, keepdims=True)
def rot(ax, a): ax = nz(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * h * k / 6
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
class Hand:
    """chub 0..1 thickens, slim < 0 thins; wid scales the palm's width; wrist = (half thickness, half width) of the forearm end; wx = where the arm axis meets, for a bent rest wrist"""
    def __init__(s, chub=0., wid=1., wrist=(.115, .135), fl=1., arm=(-1, 0, 0)):
        s.chub, s.wrist, s.arm = chub, wrist, nz(arm); s.fat = 1.08 + .16 * chub; s.F = []      # fat: a little chunkier than life, so fingers read at phone size
        for f in FING:
            k = np.array(f['k']) * [1, 1, wid * (1 + .05 * chub)]; a = f['fan'] * D; d0 = np.array([np.cos(a), 0, np.sin(a)]); lat = np.array([-np.sin(a), 0, np.cos(a)]); J, X, Pn = [k], [], []; q = 0      # lat = toward the thumb side
            for i in range(3): q += f['c'][i] * D; d = np.cos(q) * d0 + np.sin(q) * np.array([0, 1, 0]); X.append(d); Pn.append(np.cross(lat, d) * -1); J.append(J[-1] + d * f['l'][i] * fl)
            Pn = [p * np.sign(p[1] if abs(p[1]) > .1 else -p[0]) for p in Pn]; s.F.append(dict(J=np.array(J), X=np.array(X), P=np.array(Pn), L=np.array([lat] * 3), r=np.array(f['r']) * s.fat, l=np.array(f['l']) * fl))
        J, X, Pn, Lt = [np.array(THUMB['k']) * [1, 1, wid]], [], [], []
        for i in range(3): d = nz(THUMB['d'][i]); pad = np.array([.02, .60, -.80]); pad = nz(pad - d * (pad @ d)); X.append(d); Pn.append(pad); Lt.append(np.cross(d, pad)); J.append(J[-1] + d * THUMB['l'][i] * fl)
        s.F.append(dict(J=np.array(J), X=np.array(X), P=np.array(Pn), L=np.array(Lt), r=np.array(THUMB['r']) * s.fat, l=np.array(THUMB['l']) * fl))
    # ---- the volume
    @staticmethod
    def cone(p, a, b, ra, rb, up=None, sq=1.):
        ab = b - a; l = np.linalg.norm(ab); u = ab / l; q = p - a
        t = np.clip(q @ u / l, 0, 1); v = q - np.outer(t * l, u)
        if up is not None and sq != 1: v = v + np.outer(v @ up, up) * (1 / sq - 1)
        return np.linalg.norm(v, axis=1) - (ra + (rb - ra) * t)
    @staticmethod
    def ell(p, c, ax, rad): q = (p - c) @ np.stack(ax).T / rad; k = np.linalg.norm(q, axis=1); return (k - 1) * np.min(rad) * np.clip(k, .6, 1) ** 0
    def finger(s, p, f):
        F = s.F[f]; J, X, P, L, r, l = (F[k] for k in 'JXPLrl'); th = f == 4; d = None; g = s.fat
        for i in range(3):
            e = J[i + 1] - X[i] * (r[3] * .92 if i == 2 else 0); c = s.cone(p, J[i], e, r[i], r[i + 1], P[i], .93 if not (th and i == 2) else .80); d = c if d is None else smin(d, c, .022)
        for i in range(3):      # finger pads: full between the joints, pinched at the creases
            if th and i == 0: continue
            t = (.52, .50, .50)[i]; rr = r[i] * (1 - t) + r[i + 1] * t; h = (.30, .27, .30)[i]; c = J[i] + X[i] * l[i] * t + P[i] * rr * h; d = smin(d, s.ell(p, c, (X[i], P[i], L[i]), np.array([l[i] * (.40 if i < 2 else .43), rr * .78, rr * (.97 if i < 2 else .93)])), .020)
        for i in (1, 2):      # knuckles stand up a little on the back
            rr = r[i]; d = smin(d, np.linalg.norm(p - (J[i] - nz(P[i] + P[i - 1]) * rr * .26), axis=1) - rr * (.84 if i == 1 else .78), .025)
        return d
    def palm(s, p):
        g = s.fat; F = s.F; w = s.wrist; d = None; zz = (.082, .028, -.030, -.082); yy = (-.004, -.016, -.014, 0)
        for i in range(4):
            c = s.cone(p, np.array([.03, yy[i], zz[i] * w[1] / .135]), F[i]['J'][0] + [0, .008, 0], .066 * g, F[i]['r'][0] * 1.02, np.array([0, 1., 0]), 1.0); d = c if d is None else smin(d, c, .075)
        E = np.eye(3); T = F[4]; tx = T['X'][0]; tn = nz(np.array([0, 1, 0]) - tx * tx[1]); tb = np.cross(tx, tn)
        d = smin(d, s.ell(p, T['J'][0] + tx * .115 + tn * .024 - tb * .0, (tx, tn, tb), np.array([.165, .096 * g, .094 * g])), .070)      # ball of the thumb
        d = smin(d, s.cone(p, np.array([.10, .034, -.098 * w[1] / .135]), np.array([.37, .026, -.140]), .068 * g, .060 * g), .080)     # heel on the little finger's side
        d = smin(d, s.ell(p, np.array([.485, .020, .004]), (E[0], E[1], E[2]), np.array([.105, .056 * g, .205])), .050)      # the row of pads under the fingers
        d = smin(d, s.cone(p, np.array([.17, .015, .125]), np.array([.390, .000, .215]), .050 * g, .034 * g), .070)      # skin between thumb and first finger
        for i in range(4): k = F[i]['J'][0]; d = smin(d, np.linalg.norm((p - (k + [-.004, -.020, 0])) * [.72, 1, 1], axis=1) - F[i]['r'][0] * .74, .045)      # knuckles
        # the end of the arm: an oval that runs into the palm
        a = s.arm; n = nz(np.array([0, 1., 0]) - a * a[1]); b = np.cross(a, n); q = p; t = np.clip(q @ -a, -.6, .10); v = q + np.outer(t, a); vy, vz = v @ n, v @ b; k = np.sqrt((vy / w[0]) ** 2 + (vz / w[1]) ** 2 + 1e-12); c = (k - 1) * np.minimum(*w); c = np.where(q @ -a > .10, np.maximum(c, np.linalg.norm(v, axis=1) - .08), c); return smin(d, c, .10)
    def field(s, p, who):
        """who: -1 = palm with every finger's root, 0..4 = that finger alone, 5 + f = finger blended into the palm"""
        if who >= 5: return smin(s.finger(p, who - 5), s.palm(p), .055)
        if who >= 0: return s.finger(p, who)
        d = s.palm(p); o = None
        for f in range(4): c = s.finger(p, f); o = c if o is None else smin(o, c, .012)
        d = smin(d, o, .055); return smin(d, s.finger(p, 4), .095)
    def grad(s, p, who, e=.002): return nz(np.stack([s.field(p + v, who) - s.field(p - v, who) for v in np.eye(3) * e], 1) + 1e-12)
    def cast(s, c, d, who, far=.2):
        lo = np.zeros(len(d)); hi = np.full(len(d), far)
        for _ in range(26): m = (lo + hi) / 2; q = s.field(c + d * m[:, None], who) < 0; lo = np.where(q, m, lo); hi = np.where(q, hi, m)
        return c + d * lo[:, None]
    # ---- the mesh
    def build(s):
        V, tag = [], []; Q = []      # tag = (part, ring, slot): part 0..4 finger, 5 palm, 6 web, 7 cap
        def add(p, t): V.append(np.asarray(p, float)); tag.append(t); return len(V) - 1
        RX = [-.03, .055, .145, .240, .335, .425, .505, .588]; s.RX = RX; F = s.F; PH = np.radians([-45, -15, 15, 45, 75, 105, 135, 165, 195, 225, 255, 285])
        # palm rings: 16 across the back, 2 down the outside, 16 across the palm, 2 up the thumb side
        hw = lambda x: np.interp(x, [-.03, .055, .145, .24, .335, .425, .505, .588], [s.wrist[1], .150, .175, .195, .215, .226, .232, .225])
        R = []
        for ri, x in enumerate(RX):
            row = []; w = hw(x); zf = np.linspace(1, -1, 16); u = ss(.05, .45, x); fz = np.concatenate([[F[f]['J'][0][2] + np.sin(F[f]['X'][0][2]) * 0 + o * F[f]['r'][0] for o in (.72, .25, -.25, -.72)] for f in range(4)]); z = zf * w * .80 * (1 - u) + fz * u; xs = x + (0 if ri < 5 else 1) * np.interp(z, [-.16, -.056, .058, .172], [-.045, -.004, .010, -.012]) * ss(.33, .5, x)
            for i in range(16): row.append(add([xs[i], -.10, z[i]], (5, ri, i)))
            for i, y in enumerate((-.025, .025)): row.append(add([xs[15], y, -w], (5, ri, 16 + i)))
            for i in range(15, -1, -1): row.append(add([xs[i], .10, z[i]], (5, ri, 18 + 15 - i)))
            for i, y in enumerate((.025, -.025)): row.append(add([xs[0], y, w], (5, ri, 34 + i)))
            R.append(row)
        B = lambda r, i: R[r][i]; Pm = lambda r, i: R[r][33 - i]; hole = set((r, c) for r in (1, 2, 3) for c in (33, 34, 35))
        for r in range(len(RX) - 1):
            for c in range(36):
                if (r, c) in hole: continue
                Q.append((R[r][c], R[r][(c + 1) % 36], R[r + 1][(c + 1) % 36], R[r + 1][c]))
        web = []
        for w in range(3):
            q = []
            for side, f in ((0, w), (1, w + 1)):
                for y in (-.03, .03): q.append(add([.588, y, F[f]['J'][0][2] + (-.9 if side == 0 else .9) * F[f]['r'][0]], (6, w, len(q))))
            a1, a2, b1, b2 = q; web.append(q); Q += [(B(7, 4 * w + 3), B(7, 4 * w + 4), b1, a1), (a1, b1, b2, a2), (a2, b2, Pm(7, 4 * w + 4), Pm(7, 4 * w + 3))]
        def tube(f, base, plan):
            fr = F[f]; prev = base; rings = [base]
            for k, (i, t, blend) in enumerate(plan):      # ring centre on bone i at t; blend = the plane is half way between two bones
                X, Pn, Lt = fr['X'], fr['P'], fr['L']; c = fr['J'][i] + X[i] * t
                if blend: d = nz(X[i] + X[i - 1]); pn = nz(Pn[i] + Pn[i - 1])
                else: d, pn = X[i], Pn[i]
                pn = nz(pn - d * (pn @ d)); lt = np.cross(d, pn); lt = lt * np.sign(lt @ Lt[i]); dirs = np.outer(-np.cos(PH), pn) - np.outer(np.sin(PH), lt); pts = s.cast(c, dirs, f, .16); rg = [add(p, (f, k + 1, q)) for q, p in enumerate(pts)]
                for q in range(12): Q.append((prev[q], prev[(q + 1) % 12], rg[(q + 1) % 12], rg[q]))
                prev = rg; rings.append(rg)
            i = 2; X, Pn, Lt = fr['X'][2], fr['P'][2], fr['L'][2]; e = fr['J'][3]; r = fr['r'][3]; cc = []      # the end: a 3 x 3 patch
            for a, b2 in ((-1, 1), (-1, -1), (1, -1), (1, 1)): p = e - X * r * .9 + nz(X * 1.0 + Pn * a * .34 + Lt * b2 * .34)[None] * 0; dr = nz(X * 1.0 + Pn * a * .36 + Lt * b2 * .36)[None]; cc.append(add(s.cast(p, dr, f, .2)[0], (7, f, len(cc))))
            a, b, c, d = cc; g = prev; Q.extend([(g[0], g[1], a, g[11]), (g[1], g[2], b, a), (g[2], g[3], g[4], b), (g[4], g[5], c, b), (g[5], g[6], g[7], c), (g[7], g[8], d, c), (g[8], g[9], g[10], d), (g[10], g[11], a, d), (a, b, c, d)]); return rings
        s.rings = []
        for f in range(4):
            l = F[f]['l']; e = .036 * s.fat; ul = [R[7][16], R[7][17]] if f == 3 else web[f][:2]; ra = [R[7][34], R[7][35]] if f == 0 else [web[f - 1][3], web[f - 1][2]]
            base = [B(7, 4 * f + i) for i in range(4)] + list(ul) + [Pm(7, 4 * f + i) for i in (3, 2, 1, 0)] + list(ra)
            s.rings.append(tube(f, base, [(0, l[0] * .62, 0), (0, l[0] - e, 0), (1, 0, 1), (1, e, 0), (1, l[1] * .5, 0), (1, l[1] - e * .9, 0), (2, 0, 1), (2, e * .9, 0), (2, l[2] - F[f]['r'][3] * .95, 0), (2, l[2] - F[f]['r'][3] * .32, 0)]))
        T = F[4]; hb = [R[4][0], R[4][35], R[4][34], R[4][33], R[3][33], R[2][33], R[1][33], R[1][34], R[1][35], R[1][0], R[2][0], R[3][0]]; l = T['l']; e = .040 * s.fat
        ang = lambda p: np.arctan2(-(p @ T['L'][0]), -(p @ T['P'][0])); hp = np.array([ang(V[i] - T['J'][0] - T['X'][0] * .05) for i in hb]); best = min(((np.abs(np.angle(np.exp(1j * (np.array([hp[(o + sg * q) % 12] for q in range(12)]) - PH)))).sum(), o, sg) for o in range(12) for sg in (1, -1))); s.holefit = best; o, sg = best[1:]; hb = [hb[(o + sg * q) % 12] for q in range(12)]
        s.rings.append(tube(4, hb, [(0, l[0] * .72, 0), (0, l[0] - e, 0), (1, 0, 1), (1, e, 0), (1, l[1] * .5, 0), (1, l[1] - e * .9, 0), (2, 0, 1), (2, e * .9, 0), (2, l[2] - T['r'][3] * .95, 0), (2, l[2] - T['r'][3] * .32, 0)]))
        V, tag, Q = np.array(V), np.array(tag), np.array(Q); used = np.zeros(len(V), bool); used[Q.ravel()] = True; new = np.cumsum(used) - 1; s.Q = new[Q]; s.V = V[used]; s.tag = tag[used]; mp = lambda a: [[int(new[i]) for i in r] for r in a]
        s.R = [[int(new[i]) if used[i] else -1 for i in r] for r in R]; s.web = mp(web); s.rings = [mp(r) for r in s.rings]; s.hb = [int(new[i]) for i in hb]; s.relax(); s.normals(); s.weights(); return s
    def normals(s):
        N = s.grad(s.V, -1)
        for f in range(5): q = (s.tag[:, 0] == f) | ((s.tag[:, 0] == 7) & (s.tag[:, 1] == f)); N[q] = s.grad(s.V[q], 5 + f)
        s.N = N
    # ---- the skeleton: 0 arm, 1 hand, then thumb, index, middle, ring, little finger x 3
    BN = ['ForeArm', 'Hand'] + [f + str(j) for f in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky') for j in (1, 2, 3)]
    @staticmethod
    def bi(f, j): return 2 + (0 if f == 4 else f + 1) * 3 + j
    def weights(s):
        n = len(s.V); W = np.zeros((n, 17)); T = s.tag; V = s.V; F = s.F; bi = s.bi; plan = {1: (0, 0.), 2: (1, .12), 3: (1, .50), 4: (1, .88), 5: (1, 1.), 6: (2, .12), 7: (2, .50), 8: (2, .88), 9: (2, 1.), 10: (2, 1.)}
        for f in range(5):
            q = np.flatnonzero(T[:, 0] == f)
            for v in q:
                j, w = plan[T[v, 1]]
                if j == 0: W[v, bi(f, 0)] = 1
                else: W[v, bi(f, j)] = w; W[v, bi(f, j - 1)] = 1 - w
            W[(T[:, 0] == 7) & (T[:, 1] == f), bi(f, 2)] = 1
        q = np.isin(T[:, 0], (5, 6)); P = V[q]; w = np.zeros((len(P), 17)); left = np.ones(len(P))      # palm: the fingers' roots fold about the knuckle line on the back and the finger creases in front
        zt = np.zeros((len(P), 4)); zk = np.array([F[f]['J'][0][2] for f in range(4)]); u = np.interp(P[:, 2], zk[::-1], [3, 2, 1, 0]); 
        for f in range(4): zt[:, f] = np.clip(1 - np.abs(u - f), 0, 1)
        zt = zt / zt.sum(1, keepdims=True); kx = np.interp(P[:, 2], zk[::-1], [F[f]['J'][0][0] for f in (3, 2, 1, 0)]); back = ss(.05, -.05, P[:, 1]); a = (P[:, 0] - kx); fw = back * ss(-.085, .095, a) + (1 - back) * ss(-.02, .150, a); th = F[4]; x = th['X'][0]; r = P - th['J'][0]; t = r @ x; dist = np.linalg.norm(r - np.outer(t, x), axis=1); tw = ss(-.07, .165, t) * ss(.20, .085, dist) * .96 * (1 - fw)
        for f in range(4): w[:, bi(f, 0)] = fw * zt[:, f]
        w[:, bi(4, 0)] = tw; w[:, 1] = 1 - fw - tw; ar = ss(.07, -.10, P[:, 0]); w[:, 0] = w[:, 1] * ar; w[:, 1] *= 1 - ar; W[q] = w
        # one pass of smoothing between palm, thumb root and finger roots, then at most four bones a point
        e = np.concatenate([s.Q[:, [i, (i + 1) % 4]] for i in range(4)]); e = np.concatenate([e, e[:, ::-1]]); cnt = np.bincount(e[:, 0], minlength=n)[:, None]; near = q | ((T[:, 0] < 5) & (T[:, 1] == 1))
        for _ in range(3): A = np.zeros_like(W); np.add.at(A, e[:, 0], W[e[:, 1]]); W[near] = .5 * W[near] + .5 * (A / cnt)[near]
        k = np.argsort(-W, axis=1)[:, :4]; M = np.zeros_like(W); np.put_along_axis(M, k, np.take_along_axis(W, k, 1), 1); s.W = M / M.sum(1, keepdims=True)
    def frames(s):
        """rest frames of the 17 bones: origin and columns (across = the curl axis toward the little finger, along, out of the back)"""
        O = np.zeros((17, 3)); B = np.zeros((17, 3, 3)); B[0] = B[1] = np.stack([[0, 0, -1], [1, 0, 0], [0, -1, 0]], 1)
        for f in range(5):
            for j in range(3): i = s.bi(f, j); O[i] = s.F[f]['J'][j]; y = s.F[f]['X'][j]; z = -s.F[f]['P'][j]; B[i] = np.stack([np.cross(y, z), y, z], 1)
        return O, B
    PAR = [-1, 0] + [1 if j == 0 else 2 + f * 3 + j - 1 for f in range(5) for j in range(3)]
    def solve(s, sh):
        """a shape: 4 x [knuckle, middle, end] curl from straight, spread x 4 (deg toward the thumb), then the thumb [flex across the palm, lift away from the palm, turn, middle joint, end joint], each from rest. -> rotation (3x3, hand frame) and origin of every bone"""
        O, B = s.frames(); R = np.tile(np.eye(3), (17, 1, 1)); P = O.copy(); a = np.asarray(sh, float)
        for f in range(5):
            for j in range(3):
                i = s.bi(f, j); p = s.PAR[i]
                if f < 4:
                    c = (a[f * 3 + j] - FING[f]['c'][j]) * D; L = rot(s.F[f]['L'][0], c) if j else rot([0, 1, 0], -(a[12 + f]) * D) @ rot(s.F[f]['L'][0], c)
                elif j == 0: T = s.F[4]; L = rot(T['X'][0], a[18] * D) @ rot(T['L'][0], a[16] * D) @ rot(T['P'][0], a[17] * D)
                else: L = rot(s.F[4]['L'][j], a[18 + j] * D)
                R[i] = R[p] @ L; P[i] = P[p] + R[p] @ (O[i] - O[p])
        return R, P, O
    def pose(s, sh, V=None, N=None, W=None):
        R, P, O = s.solve(sh); V = s.V if V is None else V; N = s.N if N is None else N; W = s.W if W is None else W; v = np.zeros_like(V); n = np.zeros_like(N)
        for i in range(17): w = W[:, i:i + 1]; v += w * ((V - O[i]) @ R[i].T + P[i]); n += w * (N @ R[i].T)
        return v, nz(n)
    def relax(s, n=60):
        """the palm's net is drawn tight over the volume; finger rings stay where the joints want them"""
        V = s.V; m = len(V); free = np.isin(s.tag[:, 0], (5, 6)) & ~((s.tag[:, 0] == 5) & (s.tag[:, 1] == 0)); fi = np.flatnonzero(free); e = np.concatenate([s.Q[:, [i, (i + 1) % 4]] for i in range(4)]); e = np.concatenate([e, e[:, ::-1]]); import scipy.sparse as sp
        A = sp.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (m, m)); A.data[:] = 1; A = sp.diags(1 / np.asarray(A.sum(1)).ravel()) @ A; r0 = np.array(s.R[0]); 
        a = s.arm; nn = nz(np.array([0, 1., 0]) - a * a[1]); bb = np.cross(a, nn); c0 = -a * s.RX[0]; th = np.concatenate([np.linspace(-1.05, 1.05, 16) + np.pi, [np.pi + 1.05 + .35, np.pi + 1.05 + .70], np.linspace(-1.05, 1.05, 16) , [1.40, 1.75]]); s.wth = th
        q = np.outer(np.cos(th), nn) + np.outer(-np.sin(th), bb); s.rdir = nz(q); V[r0] = s.cast(c0, nz(q), -1, .3)
        for it in range(n):
            L = A @ V; k = .5; P = V[fi] + (L[fi] - V[fi]) * k
            for _ in range(2): P = P - s.grad(P, -1) * np.clip(s.field(P, -1), -.04, .04)[:, None]
            V[fi] = P
        s.V = V
