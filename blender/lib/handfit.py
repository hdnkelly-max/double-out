# Puts the TOPS hand on a figure: the old hand is cut off above the wrist, the forearm tapers, the new hand is welded on, bones and weights follow, and a strip is added at the right of the pictures.
# Old points keep their number (dead hand points stay in the file, unused); new points go at the end of the part that held the hands. Head points are untouched.
import json, copy, struct, numpy as np, cv2, glb, gl, charseg
import handmodel as H, handshapes as HS
from handmodel import nz, ss, FN
from scipy.spatial import cKDTree
M178 = 1780.      # millimetres in one figure height
BIG = 1.15      # hands 15% over natural: a bobblehead's hand must read at phone size. In paint(): knuckles and nails stay, fine lines at half (a toy's hand)
STRIP = 256; CUT = .44; RD = (.33, .22, .12)      # the cut and two forearm rings, in hand lengths above the wrist
WOMEN = {'tshazza', 'tblair', 'trangi', 'tfallon', 'tmaree', 'taroha', 'tpriya'}
def quat(R):
    R = R / np.linalg.norm(R, axis=0); from scipy.spatial.transform import Rotation as Q; return Q.from_matrix(R).as_quat()
def fit(geo, key, pics, log=print):
    m = glb.mesh(geo); j, b = m['j'], m['b']; j = copy.deepcopy(j); names = list(m['names']); W0 = glb.worlds(m['j']); sk = m['j']['skins'][0]; IB = glb.acc(m['j'], b, sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype('f8'); JM = np.stack([W0[n] for n in sk['joints']]) @ IB
    A = JM[names.index('RightHand')]; used = np.unique(m['J'][m['W'] > 1e-4]); assert np.abs(JM[used] - A).max() < 2e-3 * np.abs(A[:3, :3]).max(), 'bind pose differs from rest pose'      # leaf joints without skin may differ
    P = m['P'].copy(); raw = m['raw'][0]; c, s_ = None, None
    G = np.linalg.lstsq(np.c_[raw, np.ones(len(raw))], P, rcond=None)[0].T; G = np.vstack([G, [0, 0, 0, 1]]); Gi = np.linalg.inv(G); C = G @ np.linalg.inv(A)      # raw -> canonical, and node world -> canonical
    B = m['bones']; Jn, Wt = m['J'], m['W'] / m['W'].sum(1, keepdims=True); N = m['N'].copy(); I = m['I']; wn = np.zeros((len(P), len(names))); np.add.at(wn, (np.arange(len(P))[:, None], Jn), Wt); sidx = {}; out = dict(shapes={}, frame={}); T = {}
    add = []; keep = np.ones(len(I), bool); nw = [n + t for n in ('Left', 'Right') for t in ('ForeArmTwist', 'ArmTwist')]; allw = np.hstack([wn, np.zeros((len(P), 4))]); names2 = names + nw; ix = {n: i for i, n in enumerate(names2)}; bones = {}; prims = m['prim']; U = m['U'].copy()
    if 'neutral_bone' in ix:      # an exporter's leftover joint that never moves: one point of David's hair hung on it and stood out of his head like a needle. Such a point follows its nearest neighbour
        nb = ix['neutral_bone']; q = np.flatnonzero(allw[:, nb] > 0); g_ = np.flatnonzero(allw[:, nb] == 0); _, n_ = cKDTree(P[g_]).query(P[q]) if len(q) else (0, []); allw[q] = allw[g_[n_]] if len(q) else allw[q]; log(key, 'points taken off neutral_bone', len(q)) if len(q) else None
    import bpy
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    for sd, sg in (('Right', -1), ('Left', 1)):
        E, Hd, Ar = B[sd + 'ForeArm'], B[sd + 'Hand'], B[sd + 'Arm']; u = nz(Hd - E); fl = np.linalg.norm(Hd - E); hi = [ix[n] for n in names if n.startswith(sd + 'Hand')]; aw = allw[:, hi].sum(1) + allw[:, ix[sd + 'ForeArm']]; region = aw + allw[:, ix[sd + 'Arm']] > .5; t = (P - E) @ u / fl
        # taper: the wrist is 60% of the thickest part of the forearm
        rad = lambda a, b2: (lambda q: np.percentile(np.linalg.norm((P[q] - E) - np.outer((P[q] - E) @ u, u) - 0, axis=1), 60))(region & (aw > .5) & (t > a) & (t < b2)); r1 = rad(.10, .45); r0 = rad(.80, 1.02); kw = float(np.clip(.60 * r1 / r0, .68, 1.06)); k = 1 + (kw - 1) * ss(.25, .95, t) * np.clip(aw, 0, 1); q = region & (t > .2); X = P[q] - E; al = np.outer(X @ u, u); rv = np.linalg.norm(X - al, axis=1) * k[q]; cap = r1 * np.interp(t[q], [.25, .60, 1.], [1.25, .98, .66]); kk = np.where(rv > cap, (cap + (rv - cap) * .15) / np.maximum(rv, 1e-9), 1) * aw[q] + 1 - aw[q]; P[q] = E + al + (X - al) * (k[q] * kk)[:, None]
        # the hand's own frame
        mid = B[sd + 'HandMiddle1']; f = nz(.55 * nz(mid - Hd) + .45 * u); pk = next(n for n in ('Pinky1', 'Ring1') if sd + 'Hand' + n in B); z = B[sd + 'HandIndex1'] - B[sd + 'Hand' + pk]; z = nz(z - f * (z @ f)); y = np.cross(z, f) * (1 if sd == 'Right' else -1); Fm = np.stack([f, y, z], 1)
        hp = P[allw[:, hi].sum(1) > .6]; old = np.percentile((m['P'][allw[:, hi].sum(1) > .6] - Hd) @ nz(mid - Hd), 99.5); L = float(np.clip(.45 * old + .063, .108, .124)) * (.95 if key in WOMEN else 1) * BIG; chub = float(np.clip((r1 - .0265) / .013, -.35, 1)) - (.25 if key in WOMEN else 0)
        tri = region[I].all(1); tv = BVHTree.FromPolygons([tuple(v) for v in P], [tuple(map(int, f3)) for f3 in I[tri]])
        def section(d, dirs):
            o = Hd - u * d; r = []
            for v in dirs: h = tv.ray_cast(Vector(o), Vector(v), .12); r.append(h[3] if h[0] is not None else np.nan)
            r = np.array(r); r = np.where(np.isnan(r), np.nanmedian(r), r); return r
        nn = nz(y - u * (y @ u)); bb = nz(z - u * (z @ u)); ry = np.mean(section(.10 * L, [nn, -nn])) / L; rz = np.mean(section(.10 * L, [bb, -bb])) / L; wr = (float(np.clip(ry, .098, .165)), float(np.clip(rz, .118, .200)))
        h = H.Hand(chub=chub, wid=1 + .04 * chub, wrist=wr, arm=Fm.T @ -u).build(); S, Th = HS.make(h, 1000. / (L * M178) / 1000.); T[sd] = (h, L)
        toW = lambda p: Hd + (p @ Fm.T) * L; HV = toW(h.V); HN = h.N @ Fm.T; rd = h.rdir @ Fm.T
        # cut
        d = -(P - Hd) @ u; side = region & (aw > .25); cut = CUT * L; below = side & (d < cut) & (P[:, 1] < E[1] + .02); T3 = I; nb = below[T3].sum(1); keep &= ~((nb > 0)); cross = np.flatnonzero((nb > 0) & (nb < 3)); newP, seg = [], []
        for ti in cross:
            v = T3[ti]; bl = below[v]; r = int(np.argmax(bl)) if bl.sum() == 1 else int(np.argmin(bl)); a, b1, c1 = v[r], v[(r + 1) % 3], v[(r + 2) % 3]      # a = the odd one out
            def mixv(p, q2): w = (cut - d[p]) / (d[q2] - d[p] + 1e-12); w = np.clip(w, 0, 1); newP.append((p, q2, w)); return len(newP) - 1
            e1, e2 = mixv(a, b1), mixv(a, c1); 
            if bl.sum() == 1: add.append(('old', sd, [(('o', b1), ('o', c1), ('c', e2)), (('o', b1), ('c', e2), ('c', e1))])); seg.append((e1, e2))
            else: add.append(('old', sd, [(('o', a), ('c', e1), ('c', e2))])); seg.append((e2, e1))
        T[sd] = dict(h=h, L=L, Fm=Fm, Hd=Hd, u=u, E=E, fl=fl, cutv=newP, seg=seg, S=S, Th=Th, HV=HV, HN=HN, rd=rd, sec=[section(x * L, rd) for x in RD], wr=wr, chub=chub, kw=kw, cut=cut, nn=nn, bb=bb, old=old)
        # weights: the forearm's turn runs out toward the elbow, the upper arm's toward the shoulder
        t = (P - E) @ u / fl; g = ss(.06, .92, t); wf = allw[:, hi].sum(1) + allw[:, ix[sd + 'ForeArm']]; q = region; allw[np.ix_(q, hi)] = 0; allw[q, ix[sd + 'ForeArm']] = (wf * (1 - g))[q]; allw[q, ix[sd + 'ForeArmTwist']] = (wf * g)[q]
        ua = nz(E - Ar); tu = (P - Ar) @ ua / np.linalg.norm(E - Ar); g = 1 - ss(.10, .80, tu); wa = allw[:, ix[sd + 'Arm']].copy(); allw[:, ix[sd + 'Arm']] = wa * (1 - g); allw[:, ix[sd + 'ArmTwist']] = wa * g
        log(key, sd, f'L {L:.3f} old {old:.3f} chub {chub:.2f} wrist {wr[0]:.3f} {wr[1]:.3f} taper {kw:.2f} grip gap', np.round(Th['grip']['gap'], 1))
    return dict(m=m, j=j, P=P, N=N, I=I, U=U, keep=keep, add=add, T=T, allw=allw, names=names2, ix=ix, G=G, Gi=Gi, C=C, sk=sk, W0=W0, A=A)
RINGX = [-CUT, *(-x for x in RD), -.03, .055, .145, .240, .335, .425, .505, .588]
px_ = lambda x: 6 + (np.asarray(x, float) + CUT) / (CUT + .588) * 240
py_ = lambda c: 8 + np.asarray(c, float) * 11.8      # c = 0..36 from the seam on the little finger's side
FY = lambda f: (6 + 126 * (f % 2), 462 + 136 * (f // 2))
def weld(r, sd):
    """new points and triangles of one hand: positions, normals, weights, picture places"""
    t = r['T'][sd]; h, L, u, Hd = t['h'], t['L'], t['u'], t['Hd']; V = list(t['HV']); N = list(t['HN']); nh = len(V); names = r['names']; ix = r['ix']; J17 = [ix[sd + 'ForeArmTwist'], ix[sd + 'Hand']] + [ix[f'{sd}Hand{f}{j}'] for f in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky') for j in (1, 2, 3)]; W = np.zeros((nh, len(names))); W[:, J17] = h.W; W = list(W)
    R0 = np.array(h.R[0]); r0 = np.linalg.norm(t['HV'][R0] - (Hd - u * .03 * L), axis=1); rings = []; fw = lambda d: ss(.06, .92, 1 - d / t['fl'])
    for x, sec, k in zip(RD, t['sec'], (.86, .58, .26)):
        q = Hd - u * x * L + t['rd'] * (sec * k + r0 * (1 - k))[:, None]; rings.append(list(range(len(V), len(V) + 36))); g = fw(x * L); w = np.zeros(len(names)); w[ix[sd + 'ForeArmTwist']] = g; w[ix[sd + 'ForeArm']] = 1 - g; V += list(q); N += list(t['rd']); W += [w] * 36
    # the cut: one ring of points from the old skin
    cv = t['cutv']; pq = np.array([(a, b) for a, b, _ in cv]); w = np.array([c for *_, c in cv])[:, None]; mix = lambda X: X[pq[:, 0]] * (1 - w) + X[pq[:, 1]] * w; CP, CN, CU, CW = mix(r['P']), nz(mix(r['N'])), mix(r['U']), mix(r['allw']); t['cut_attr'] = (CP, CN, CU, CW); _, first, inv = np.unique(np.round(CP * 1e6).astype(np.int64), axis=0, return_index=True, return_inverse=True); q = CP[first] - (Hd - u * t['cut']); th = np.arctan2(q @ t['bb'], q @ t['nn']); th = (th - h.wth[17]) % (2 * np.pi) + h.wth[17]; o = np.argsort(th); lo = first[o]; th = th[o]; base = len(V); V += list(CP[lo]); N += list(CN[lo]); W += list(CW[lo]); n = len(lo); wt = np.r_[h.wth[17], h.wth[18:] + 2 * np.pi, h.wth[:18] + 2 * np.pi]; assert (np.diff(wt) > 0).all(); lc = np.interp(th, wt, np.arange(37)); tri = []; uvt = []
    flip = sd == 'Left'
    def quad(vs, uv): tri.append((vs[0], vs[1], vs[2])); uvt.append((uv[0], uv[1], uv[2])); tri.append((vs[0], vs[2], vs[3])); uvt.append((uv[0], uv[2], uv[3]))
    allr = rings + h.R; X = px_(RINGX)      # X[0] = cut
    pal = {}; 
    for ri, row in enumerate(allr):
        for c, v in enumerate(row): pal[(v, ri)] = c
    rq = lambda ri, c: (X[ri + 1], py_((c - 17) % 36))
    for ri in range(len(RD)):
        for c in range(36): c2 = c + 1; y = (c - 17) % 36; a, b2 = (allr[ri], allr[ri + 1]); quad((a[c], a[c2 % 36], b2[c2 % 36], b2[c]), ((X[ri + 1], py_(y)), (X[ri + 1], py_(y + 1)), (X[ri + 2], py_(y + 1)), (X[ri + 2], py_(y))))
    a, i, k = rings[0], 0, 0      # zip the cut to the first ring
    vl = lambda i: base + i % n; ul = lambda i: (X[0], py_(lc[i % n] + 36 * (i // n))); vr = lambda k: a[(k + 17) % 36]; ur = lambda k: (X[1], py_(k))
    while i < n or k < 36:
        ta = lc[(i + 1) % n] + 36 * ((i + 1) // n) if i < n else 1e9; tb = k + 1 if k < 36 else 1e9
        if ta <= tb: tri.append((vl(i), vl(i + 1), vr(k))); uvt.append((ul(i), ul(i + 1), ur(k))); i += 1
        else: tri.append((vl(i), vr(k + 1), vr(k))); uvt.append((ul(i), ur(k + 1), ur(k))); k += 1
    tag = h.tag; ringof = {}; 
    for f in range(5):
        rg = h.rings[f]; J = np.array([np.mean(t['HV'][x], 0) for x in rg]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(J, axis=0), axis=1))]; s = s / s[-1] * 114; x0, y0 = FY(f)
        for a1 in range(len(rg) - 1):
            for q in range(12): c = (q - 7) % 12; quad((rg[a1][q], rg[a1][(q + 1) % 12], rg[a1 + 1][(q + 1) % 12], rg[a1 + 1][q]), tuple((x0 + s[aa], y0 + cc * 10.6) for aa, cc in ((a1, c), (a1, c + 1), (a1 + 1, c + 1), (a1 + 1, c))))
        g = rg[-1]; cc = [i for i in range(nh) if tag[i, 0] == 7 and tag[i, 1] == f]; pos = dict(zip(list(g) + cc, [(0, 0), (1, 0), (2, 0), (3, 0), (3, 1), (3, 2), (3, 3), (2, 3), (1, 3), (0, 3), (0, 2), (0, 1), (1, 1), (2, 1), (2, 2), (1, 2)])); ringof[f] = (pos, (8 + 48 * f, 874))
    tube = set(); 
    for f in range(5):
        for a1 in range(len(h.rings[f]) - 1):
            for q in range(12): tube.add(frozenset((h.rings[f][a1][q], h.rings[f][a1][(q + 1) % 12], h.rings[f][a1 + 1][(q + 1) % 12], h.rings[f][a1 + 1][q])))
    webs = 0
    for Q in h.Q:
        fs = frozenset(int(v) for v in Q)
        if fs in tube: continue
        fcap = next((f for f in range(5) if all(int(v) in ringof[f][0] for v in Q)), None)
        if fcap is not None: ps, (x0, y0) = ringof[fcap]; quad([int(v) for v in Q], [(x0 + ps[int(v)][0] * 13, y0 + ps[int(v)][1] * 13) for v in Q]); continue
        rr = [next((ri for ri in range(len(allr)) if (int(v), ri) in pal), None) for v in Q]
        if all(x is not None for x in rr) and len(set(rr)) == 2:
            cs = [pal[(int(v), x)] for v, x in zip(Q, rr)]; ys = [(c - 17) % 36 for c in cs]; ys = [36 if (yy == 0 and max(ys) > 30) else yy for yy in ys]; quad([int(v) for v in Q], [(X[x + 1], py_(yy)) for x, yy in zip(rr, ys)])
        else: x0, y0 = 10 + 26 * (webs // 3), 934 + 15 * (webs % 3); webs += 1; quad([int(v) for v in Q], [(x0, y0), (x0 + 16, y0), (x0 + 16, y0 + 15), (x0, y0 + 15)])
    V, N, W = np.array(V), np.array(N), np.array(W); tri = np.array(tri); uvt = np.array(uvt, float)
    fn = np.cross(V[tri[:, 1]] - V[tri[:, 0]], V[tri[:, 2]] - V[tri[:, 0]]); sgn = np.sign((fn * (N[tri].sum(1))).sum(1)); rev = np.full(len(tri), (sgn < 0).mean() > .5); tri[rev] = tri[rev][:, ::-1]; uvt[rev] = uvt[rev][:, ::-1]; fn = np.cross(V[tri[:, 1]] - V[tri[:, 0]], V[tri[:, 2]] - V[tri[:, 0]]); A = np.zeros_like(V); [np.add.at(A, tri[:, q], fn) for q in range(3)]; A = nz(A + 1e-15); rr = np.array(rings).ravel(); N[rr] = A[rr]; N[R0] = nz(N[R0] + A[R0])
    from collections import Counter
    ec = Counter((int(q[i]), int(q[(i + 1) % 3])) for q in tri for i in range(3)); assert max(ec.values()) == 1, 'triangles face both ways'      # a triangle facing in is a hole in the game
    t['rev'] = float(rev.mean()); return dict(V=V, N=N, W=W, tri=tri, uv=uvt, loop=(base, n), flip=int(rev.sum()))
def assemble(r, key, pics, tmp):
    """writes the figure with the new hands (still with its old pictures) and returns what the painter needs"""
    j, m, b = r['j'], r['m'], bytearray(r['m']['b']); names = r['names']; pr = m['prim']; hp = int(np.bincount(pr[~r['keep']]).argmax()); off = np.r_[0, np.cumsum([len(glb.acc(m['j'], m['b'], p['attributes']['POSITION'])) for p in m['j']['meshes'][0]['primitives']])]
    def put(a, ct, tp): 
        while len(b) % 4: b.append(0)
        o = len(b); b.extend(np.ascontiguousarray(a).tobytes()); j['bufferViews'].append(dict(buffer=0, byteOffset=o, byteLength=a.nbytes)); j['accessors'].append(dict(bufferView=len(j['bufferViews']) - 1, componentType=ct, count=len(a), type=tp)); return len(j['accessors']) - 1
    # bones
    nodes = j['nodes']; jt = list(r['sk']['joints']); C = r['C']; Ci = np.linalg.inv(C); W1 = {n: r['W0'][n].copy() for n in range(len(nodes))}; par = {c: i for i, n in enumerate(nodes) for c in n.get('children', [])}; nidx = {nm: jt[i] for i, nm in enumerate(names[:len(jt)])}; info = {}
    rc = Ci[:3, :3] / np.linalg.norm(Ci[:3, :3], axis=0)
    def setw(ni, Rw, p):
        M = np.eye(4); M[:3, :3] = rc @ Rw * np.linalg.norm(r['W0'][ni][:3, :3], axis=0); M[:3, 3] = (Ci @ np.r_[p, 1])[:3]; W1[ni] = M; loc = np.linalg.inv(W1[par[ni]]) @ M; s = np.linalg.norm(loc[:3, :3], axis=0); n = nodes[ni]; n.pop('matrix', None); n['translation'] = loc[:3, 3].tolist(); n['rotation'] = quat(loc[:3, :3]).tolist(); n['scale'] = [1., 1., 1.] if np.abs(s - 1).max() < 1e-3 else s.tolist()
    from scipy.spatial.transform import Rotation as Rn
    for sd in ('Right', 'Left'):
        t = r['T'][sd]; h, Fm, L, Hd = t['h'], t['Fm'], t['L'], t['Hd']; rest = {}
        for f in range(5):
            F = h.F[f]
            for q in range(3):
                Y = nz(Fm @ F['X'][q]); Z = Fm @ F['P'][q] * (1 if sd == 'Right' else -1); Z = nz(Z - Y * (Z @ Y)); Rw = np.stack([np.cross(Y, Z), Y, Z], 1); rest[(f, q)] = Rw; setw(nidx[f'{sd}Hand{FN[f]}{q + 1}'], Rw, Hd + Fm @ F['J'][q] * L)      # x = the curl axis (+ closes a right finger, - a left one, as on the old rigs); y along; z toward the palm on the right hand, out of the back on the left
            e = nidx.get(f'{sd}Hand{FN[f]}4') or next((i for i, n in enumerate(nodes) if glb.bname(n.get('name', '')) == f'{sd}Hand{FN[f]}4'), None)
            if e is not None: setw(e, rest[(f, 2)], Hd + Fm @ F['J'][3] * L)
        HW = C[:3, :3] @ W1[nidx[sd + 'Hand']][:3, :3]; HW = HW / np.linalg.norm(HW, axis=0); sh = {}
        for nm, s in t['S'].items():
            R, _, _ = h.solve(s); o = {}
            for f in range(5):
                p = HW
                for q in range(3): w = Fm @ R[h.bi(f, q)] @ np.linalg.inv(Fm) @ rest[(f, q)]; o[f'{FN[f]}{q + 1}'] = [round(float(x), 5) for x in quat(p.T @ w)]; p = w
            sh[nm] = o
        k = L * M178 / 1000; vec = lambda v, n=5: [round(float(x), n) for x in v]; th = lambda q: dict(seat=vec(q['seat'] * k), axis=vec(q['axis'])); info[sd] = dict(length=round(k, 4), x=vec(HW.T @ Fm[:, 0]), y=vec(HW.T @ Fm[:, 1]), restX=vec(Fm[:, 0]), restY=vec(Fm[:, 1]), shapes=sh, hold=dict(grip=th(t['Th']['grip']), spares=[th(q) for q in t['Th']['spares']], glass=dict(th(t['Th']['glass']), r=.037), cup=dict(th(t['Th']['cup']), r=.011)), pad_gap_mm=[round(x, 2) for x in t['Th']['grip']['gap']])
    pre = nodes[nidx['RightHand']]['name'].replace('RightHand', '')
    for nm in names[len(jt):]: base = nidx[nm.replace('Twist', '')]; nodes.append(dict(name=pre + nm)); nodes[base].setdefault('children', []).append(len(nodes) - 1); W1[len(nodes) - 1] = W1[base]; jt.append(len(nodes) - 1)
    sk = j['skins'][0]; sk['joints'] = jt; IBn = np.stack([np.linalg.inv(W1[n]) @ r['A'] for n in jt]); IB0 = glb.acc(m['j'], m['b'], r['sk']['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); keepb = [i for i, n in enumerate(names) if i < len(IB0) and not ('Hand' in n and n not in ('LeftHand', 'RightHand'))]; IBn[keepb] = IB0[keepb]; sk['inverseBindMatrices'] = put(IBn.transpose(0, 2, 1).reshape(-1, 16).astype('f4'), 5126, 'MAT4')
    # points: every old one first, then the cut edge of the old skin, then the hands
    SU = np.array([2048 / (2048 + STRIP), 1.]); g3 = np.linalg.inv(r['Gi'][:3, :3]); back = lambda p: np.c_[p, np.ones(len(p))] @ r['Gi'][:3].T; rn = r['Gi'][:3, :3] / np.linalg.norm(r['Gi'][:3, :3], axis=0)
    xP, xN, xU, xW, xT, hv = [], [], [], [], [], {}; n0 = len(r['P'][pr_mask(m, hp, off)]); cnt = n0
    for sd in ('Right', 'Left'):
        w = weld(r, sd); CP, CN, CU, CW = r['T'][sd]['cut_attr']; bas = cnt; xP.append(CP); xN.append(CN); xU.append(CU * SU); xW.append(CW); cnt += len(CP)
        for _, s2, ts in [a for a in r['add'] if a[1] == sd]:
            for tr in ts: xT.append([bas + i if k == 'c' else i - off[hp] for k, i in tr])
        key_ = np.c_[w['tri'].ravel(), np.round(w['uv'].reshape(-1, 2) * 100)].astype(np.int64); un, fi, inv = np.unique(key_, axis=0, return_index=True, return_inverse=True); v = un[:, 0]; uvp = w['uv'].reshape(-1, 2)[fi]; yo = 0 if sd == 'Right' else 1024; xP.append(w['V'][v]); xN.append(w['N'][v]); xU.append(np.c_[(2048 + uvp[:, 0]) / (2048 + STRIP), (yo + uvp[:, 1]) / 2048]); xW.append(w['W'][v]); tt = inv.reshape(-1, 3); xT += (tt + cnt).tolist(); hv[sd] = dict(P=w['V'][v], N=w['N'][v], uv=uvp, tri=tt, rev=w['flip'], off=cnt); cnt += len(v)
    Pa, Na, Ua, Wa = (np.concatenate(z) for z in (xP, xN, xU, xW)); k = np.argsort(-Wa, axis=1)[:, :4]; ww = np.take_along_axis(Wa, k, 1); ww /= ww.sum(1, keepdims=True); k2 = np.argsort(-r['allw'], axis=1)[:, :4]; w2 = np.take_along_axis(r['allw'], k2, 1); w2 /= w2.sum(1, keepdims=True); raw0 = m['raw'][0]; moved = np.abs(r['P'] - m['P']).max(1) > 1e-7; Pr = np.where(moved[:, None], back(r['P']), raw0); chg = np.abs(r['allw'][:, :m['W'].shape[1] * 0 + len(names)] - 0).sum(1) > 0
    for i, p in enumerate(j['meshes'][0]['primitives']):
        s, e = off[i], off[i + 1]; AA = p['attributes'] = dict(p['attributes']); sel = r['keep'] & (pr == i); tr = r['I'][sel] - s; ex = i == hp
        U0 = r['U'][s:e] * SU; AA['POSITION'] = put(np.concatenate([Pr[s:e]] + ([back(Pa)] if ex else [])).astype('f4'), 5126, 'VEC3'); AA['NORMAL'] = put(np.concatenate([m['raw'][1][s:e]] + ([nz(Na @ rn.T)] if ex else [])).astype('f4'), 5126, 'VEC3'); AA['TEXCOORD_0'] = put(np.concatenate([U0] + ([Ua] if ex else [])).astype('f4'), 5126, 'VEC2'); AA['JOINTS_0'] = put(np.concatenate([k2[s:e]] + ([k] if ex else [])).astype('u2'), 5123, 'VEC4'); AA['WEIGHTS_0'] = put(np.concatenate([w2[s:e]] + ([ww] if ex else [])).astype('f4'), 5126, 'VEC4'); tr = np.concatenate([tr, np.array(xT)]) if ex else tr; p['indices'] = put(tr.astype('u4').reshape(-1, 1), 5125, 'SCALAR')
    if j.get('animations'): j['animations'] = [a for a in j['animations'] if 'grip' not in a.get('name', '')] or j.pop('animations') and []      # the old hand's own finger clips do not fit the new bones
    if not j.get('animations'): j.pop('animations', None)
    j['buffers'] = [dict(byteLength=len(b))]; js = json.dumps(j).encode(); js += b' ' * (-len(js) % 4); b += b'\0' * (-len(b) % 4); open(tmp, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(b)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(b), 0x004E4942) + bytes(b)); return info, hv
def pr_mask(m, i, off): return slice(off[i], off[i + 1])

# ---- the paint: skin of this person, darker and lighter tones of the palm, nails, creases, knuckles, tendons, palm lines
def bump(d, w): return np.exp(-(d / w) ** 2)
def details(h, p, n, part):
    """height (hand lengths) and masks at hand-frame points p. part: 0..4 finger, 5 palm"""
    k = len(p); hg = np.zeros(k); nail = np.zeros(k); rim = np.zeros(k); red = np.zeros(k); dark = np.zeros(k)
    for f in range(5):
        F = h.F[f]; near = part == f
        if near.any():
            q = np.flatnonzero(near); P = p[q]; Nn = n[q]; J, X, Pd, Lt, l, r = (F[c] for c in 'JXPLlr'); a = (P - J[2]) @ X[2] / l[2]; b = (P - J[2]) @ Lt[2] / r[3]; up = Nn @ -Pd[2]; e = np.abs((a - .66) / .285) ** 3 + np.abs(b / .74) ** 3; fc = ss(-.05, .30, up); nl = (1 - ss(.88, 1.04, e)) * fc; rm = bump(e - 1.10, .16) * fc; nail[q] = nl; rim[q] = rm * ss(1.0, .7, a) ; hg[q] += .0030 * nl - .0036 * rm + .0022 * bump(e - 1.5, .28) * fc; free = nl * ss(.86, .93, a); dark[q] -= 1.1 * free; dark[q] -= .5 * nl * (1 - ss(.40, .50, a)) * (1 - np.abs(b)).clip(0)
            for i, amp in ((1, 1.), (2, .7)):
                t = nz(X[i] + X[i - 1]); d = (P - J[i]) @ t; back = ss(.15, .65, Nn @ -nz(Pd[i] + Pd[i - 1])); pal = ss(.10, .55, Nn @ nz(Pd[i] + Pd[i - 1])); w = .5 + .5 * np.cos(((P - J[i]) @ Lt[i]) / r[i] * 1.2)
                for o, g in ((-.020, .7), (-.009, .9), (.002, 1.), (.013, .8)): c = bump(d - o - .003 * np.sin((P - J[i]) @ Lt[i] * 60 + o * 400), .0030) * back * g * amp * w; hg[q] -= .0028 * c; dark[q] += .55 * c
                red[q] += .8 * bump(d, .035) * back * amp
                for o, g in ((-.004, 1.), (.010, .6)): c = bump(d - o, .0032) * pal * g; hg[q] -= .0042 * c; dark[q] += 1.0 * c; red[q] += .5 * c
            red[q] += .7 * ss(.45, 1.0, a) * (1 - nl) * ss(.2, -.4, up)
            if f < 4: d = (P - J[0]) @ X[0] - .102; pal = ss(.1, .6, Nn @ Pd[0]); c = bump(d, .0036) * pal; hg[q] -= .004 * c; dark[q] += c
    q = np.flatnonzero(part == 5)
    if len(q):
        P = p[q]; Nn = n[q]; pal = ss(.15, .6, Nn[:, 1]); back = ss(.1, .6, -Nn[:, 1]); xz = P[:, [0, 2]]
        def line(pts, w, g):
            pts = np.array(pts, float); from scipy.interpolate import CubicSpline; tt = np.linspace(0, 1, len(pts)); c = CubicSpline(tt, pts)(np.linspace(0, 1, 90)); d, i = cKDTree(c).query(xz); e = np.minimum(i, 89 - i) / 89; v = bump(d, w) * pal * ss(0, .16, e) * g; hg[q] -= .0052 * v; dark[q] += 1.15 * v; red[q] += .5 * bump(d, w * 3) * pal * g
        line([(.435, -.215), (.415, -.10), (.440, .02), (.500, .090)], .0042, 1.); line([(.395, .175), (.350, .09), (.290, -.02), (.225, -.13)], .0040, .85); line([(.400, .180), (.330, .080), (.215, .035), (.080, .030)], .0044, 1.)
        for x0, g in ((.005, .8), (-.022, .6)): c = bump(P[:, 0] - x0 - .05 * P[:, 2] ** 2, .0036) * pal * g; hg[q] -= .003 * c; dark[q] += .6 * c
        for f in range(4):
            J = h.F[f]['J'][0]; d = np.linalg.norm((P - J) * [1, .2, 1], axis=1); hg[q] += .0045 * bump(d, .045) * back; red[q] += 1.0 * bump(d, .052) * back; a = np.array([.02, 0, J[2] * .42]); v = J - a; ln = np.linalg.norm(v); v /= ln; t = (P - a) @ v; o = P - a - np.outer(t, v); hg[q] += .0016 * bump(np.hypot(o[:, 0], o[:, 2]), .013) * back * ss(.05, .16, t) * ss(ln - .02, ln - .10, t)
            c = bump(P[:, 0] - (J[0] + .078), .0038) * pal * bump(P[:, 2] - J[2], .05); hg[q] -= .0040 * c; dark[q] += .9 * c
        for pts in ([(.02, .055), (.14, .035), (.25, .075), (.36, .10)], [(.05, -.06), (.16, -.02), (.26, -.075), (.37, -.10)], [(.16, -.02), (.27, .015), (.38, -.005)]):      # veins, faint
            pts = np.array(pts, float); from scipy.interpolate import CubicSpline; c = CubicSpline(np.linspace(0, 1, len(pts)), pts)(np.linspace(0, 1, 60)); d, i = cKDTree(c).query(xz); hg[q] += .0000 * bump(d, .008) * back * ss(0, .2, np.minimum(i, 59 - i) / 59)
    return hg, nail, rim, red, dark
def paint(r, key, pics, hv):
    """pics: colour, normal, orm, mask (2048 square, 0..1) -> the same 2304 wide with the hands in the strip"""
    S = 2048; m = r['m']; out = {k: np.concatenate([v, np.zeros((S, STRIP, 3), 'f4')], 1) for k, v in pics.items()}; A, cov = gl.uvbake(r['U'], r['I'], np.hstack([r['P'], r['N']]), 1024); sm = {k: cv2.resize(v, (1024, 1024), interpolation=cv2.INTER_AREA) for k, v in pics.items()}; oldlab = charseg.lab(sm['color'].astype('f4')); rng = np.random.default_rng(4); tones = {}
    for sd in ('Right', 'Left'):
        t = r['T'][sd]; h, L, Hd, u, Fm, fl = t['h'], t['L'], t['Hd'], t['u'], t['Fm'], t['fl']; w = hv[sd]; Ub = w['uv'] / S; Tn = gl.tangents(w['P'], w['N'], np.c_[w['uv'][:, 0] / 2304, w['uv'][:, 1] / 2048], w['tri']); B, cv_ = gl.uvbake(Ub, w['tri'], np.hstack([w['P'], w['N'], Tn]), S); B, cv_ = B[:1024, :STRIP], cv_[:1024, :STRIP]; iy, ix = np.nonzero(cv_); Q = B[iy, ix]; Pw, Nw, Tw = Q[:, :3], nz(Q[:, 3:6]), Q[:, 6:10]; p = (Pw - Hd) @ Fm / L; n = Nw @ Fm; part = np.full(len(p), 5)
        for f in range(5): x0, y0 = FY(f); part[(iy > y0 - 4) & (iy < y0 + 129) & (ix > x0 - 5) & (ix < x0 + 119)] = f; part[(iy >= 871) & (iy < 922) & (ix >= 8 + 48 * f - 4) & (ix < 8 + 48 * f + 44)] = f
        for f in range(5): e = part == f; out_ = e & (np.linalg.norm(p - h.F[f]['J'][1], axis=1) > .6); assert out_.sum() == 0, (key, sd, f, int(out_.sum()), iy[out_].min(), iy[out_].max(), ix[out_].min(), ix[out_].max(), p[out_][:3].round(2).tolist(), float(np.linalg.norm(p[e] - h.F[f]['J'][1], axis=1).max()))
        # the person's own skin: forearm as it was, hand in his mean tones
        reg = cov & (np.abs((A[..., :3] - Hd) @ u) < .9 * L) & (np.linalg.norm(A[..., :3] - Hd, axis=2) < 1.3 * L) & (sm['mask'][..., 0] > .5); X = A[reg][:, :3]; Nx = A[reg][:, 3:6]; lab0 = oldlab[reg]; dq = -((X - Hd) @ u) / L; ny = (Nx @ Fm)[:, 1]; low = (dq > .25) & (dq < .8); md = lambda q, d: np.median(lab0[q], 0) if q.sum() > 200 else d; fore = md(low, np.median(lab0, 0)); td = md((dq < -.15) & (ny < -.45), fore); tp = md((dq < -.15) & (ny > .45), fore); td = .72 * fore + .28 * td; dl = float(np.interp(td[0], [35, 50, 65, 78], [13, 10, 4.5, 3])); tp = np.array([td[0] + dl, td[1] + (1.2 if td[0] > 58 else -1.0), td[2] - 1.5]); tones[sd] = [np.round(td, 1).tolist(), np.round(tp, 1).tolist()]
        tr = cKDTree(X); dd, qi = tr.query(Pw, k=6); wq = 1 / (dd + 1e-4); wq /= wq.sum(1, keepdims=True); own = (lab0[qi] * wq[..., None]).sum(1); omk = (sm['mask'][reg][qi] * wq[..., None]).sum(1); oorm = (sm['orm'][reg][qi] * wq[..., None]).sum(1)
        ht, nail, rim, red, dark = details(h, p, n, part); soft = np.where(nail + rim > .05, 1, .5); ht = ht * soft; dark = np.where(dark > 0, dark * .55, dark); g = ss(-.42, .30, p[:, 0]) * (part == 5) + (part < 5); pa = ss(-.35, .45, n[:, 1]); 
        for f in range(4): e = part == f; F = h.F[f]; pa[e] = ss(-.35, .45, n[e] @ F['P'][1])
        e = part == 4; pa[e] = ss(-.2, .5, n[e] @ h.F[4]['P'][1]); hand = td + (tp - td) * (pa * ss(-.05, .10, p[:, 0]))[:, None]; sc = np.clip(td[0] / 65, .6, 1); lowf = np.zeros(len(p))
        for a, b2, c, ph, am in ((21, 13, 17, .3, 1.), (9, 25, 11, 1.7, .8), (33, 8, 29, 4., .6)): lowf += am * np.sin(p[:, 0] * a + ph) * np.sin(p[:, 1] * b2 + 2 * ph) * np.sin(p[:, 2] * c + 3 * ph)
        Lb = own + (hand - own) * g[:, None]; Lb[:, 0] += lowf * 1.2 * g + rng.normal(size=len(p)) * .5; Lb[:, 1] += (3.0 * red + .8 * lowf) * sc * g; Lb[:, 0] -= (1.6 * red * sc + 6.5 * dark.clip(-1.5, 1.6) * sc + 7.5 * rim * sc) * g; Lb[:, 1] += (1.8 * dark.clip(0, 1.5) + 2.5 * rim) * g; nt = np.array([td[0] + (7 if td[0] > 55 else 13), max(td[1] - .5, 9) + (3 if td[0] > 58 else 0), td[2] * .72]); nt[0] = min(nt[0], 84); k = nail * .80; free = nail * (dark < -.6); Lb += (nt - Lb) * k[:, None]; Lb[:, 0] += 6 * free; Lb[:, 1:] *= (1 - .35 * free)[:, None]
        col = charseg.unlab(Lb[None].astype('f4'))[0]
        # shape in the normal picture: true surface against the coarse mesh, then the drawn detail, both in 3D
        who = lambda q: np.where(part[q][:, None] == 5, 0, 0); Gt = np.zeros_like(p); e = part == 5; Gt[e] = h.grad(p[e], -1); 
        for f in range(5): e = part == f; Gt[e] = h.grad(p[e], 5 + f)
        gg = ss(.60, .92, (Gt * n).sum(1)) * np.where(part == 5, ss(.0, .26, p[:, 0]), 1); nn = nz(n + (Gt - n) * gg[:, None] * .85)
        im = np.zeros((1024, STRIP), 'f4'); im[iy, ix] = ht; im = fill2(im, cv_); PX = 1; gx = cv2.Sobel(im, cv2.CV_32F, 1, 0, scale=1 / 8)[iy, ix]; gy = cv2.Sobel(im, cv2.CV_32F, 0, 1, scale=1 / 8)[iy, ix]; pim = np.zeros((1024, STRIP, 3), 'f4'); pim[iy, ix] = p; pim = fill2(pim, cv_); dx = cv2.Sobel(pim, cv2.CV_32F, 1, 0, scale=1 / 8)[iy, ix]; dy = cv2.Sobel(pim, cv2.CV_32F, 0, 1, scale=1 / 8)[iy, ix]; lx, ly = np.linalg.norm(dx, axis=1).clip(1e-3), np.linalg.norm(dy, axis=1).clip(1e-3)
        Tv = nz(Tw[:, :3]) @ Fm; Bv = nz(np.cross(Nw, Tw[:, :3]) * Tw[:, 3:4]) @ Fm; ntg = np.stack([(nn * Tv).sum(1), (nn * Bv).sum(1), (nn * n).sum(1)], 1); a = cv2.GaussianBlur(rng.normal(size=(1024, STRIP)).astype('f4'), (0, 0), 1.0); px = cv2.Sobel(a, cv2.CV_32F, 1, 0)[iy, ix] * .035; py = cv2.Sobel(a, cv2.CV_32F, 0, 1)[iy, ix] * .035; sgx = np.sign((dx * Tv).sum(1)); sgy = np.sign((dy * Bv).sum(1)); ntg[:, 0] += (-np.clip(gx / lx, -.7, .7) * 1.25 - px * (1 - nail)) * sgx; ntg[:, 1] += (-np.clip(gy / ly, -.7, .7) * 1.25 - py * (1 - nail)) * sgy; ntg[:, 2] = ntg[:, 2].clip(.45); ntg = nz(ntg)
        rough = .49 - .02 * pa + .05 * dark.clip(0, 1) - .03 * red.clip(0, 1); rough = rough * (1 - nail) + .30 * nail; orm = np.stack([1 - .16 * dark.clip(0, 1.2) - .12 * rim, rough, rough * 0], 1); orm = oorm * (1 - g[:, None]) + orm * g[:, None]; orm[:, 2] = 0; mk = np.stack([np.ones(len(p)), np.where(part < 5, .42, .16), np.where(part < 5, .50, .16 + .35 * bump(p[:, 0] - .33, .06) * ss(.12, .20, p[:, 2]))], 1); mk = omk * (1 - g[:, None]) + mk * g[:, None]; mk[:, 0] = 1
        y0 = 0 if sd == 'Right' else 1024
        for k, v in (('color', col), ('nrm', ntg * .5 + .5), ('orm', orm), ('mask', mk)): im = np.zeros((1024, STRIP, 3), 'f4'); im[iy, ix] = v; out[k][y0:y0 + 1024, S:] = fill2(im, cv_, 14)
    r['tones'] = tones; return out
def fill2(im, cov, n=10):
    from scipy.ndimage import distance_transform_edt as edt
    d, i = edt(~cov, return_indices=True); o = im[i[0], i[1]]; return o.astype('f4')
