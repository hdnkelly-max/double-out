# Puts the TOPS hand on a figure: the old hand is cut off above the wrist, the forearm tapers, the new hand is welded on, bones and weights follow, and a strip is added at the right of the pictures.
# Old points keep their number (dead hand points stay in the file, unused); new points go at the end of the part that held the hands. Head points are untouched.
import json, copy, struct, numpy as np, cv2, glb, gl, charseg
import handmodel as H, handshapes as HS
from handmodel import nz, ss, FN
from scipy.spatial import cKDTree
M178 = 1780.      # millimetres in one figure height
STRIP = 256; CUT = .26; RD = (.18, .10)      # the cut and two forearm rings, in hand lengths above the wrist
WOMEN = {'tshazza', 'tblair', 'trangi', 'tfallon', 'tmaree', 'taroha', 'tpriya'}
def charts(h, nl):
    """picture places (pixels, 256 x 1024) for every corner of every quad: palm and forearm tube, five finger tubes, five tips, three webs"""
    uv = {}; X = [6 + 236 * k for k in np.linspace(0, 1, len(RD) + 1 + len(h.RX))]; return X
def quat(R):
    R = R / np.linalg.norm(R, axis=0); from scipy.spatial.transform import Rotation as Q; return Q.from_matrix(R).as_quat()
def fit(geo, key, pics, log=print):
    m = glb.mesh(geo); j, b = m['j'], m['b']; j = copy.deepcopy(j); names = list(m['names']); W0 = glb.worlds(m['j']); sk = m['j']['skins'][0]; IB = glb.acc(m['j'], b, sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype('f8'); JM = np.stack([W0[n] for n in sk['joints']]) @ IB
    A = JM[names.index('RightHand')]; assert np.abs(JM - A).max() < 2e-3 * np.abs(A[:3, :3]).max(), 'bind pose differs from rest pose'
    P = m['P'].copy(); raw = m['raw'][0]; c, s_ = None, None
    G = np.linalg.lstsq(np.c_[raw, np.ones(len(raw))], P, rcond=None)[0].T; G = np.vstack([G, [0, 0, 0, 1]]); Gi = np.linalg.inv(G); C = G @ np.linalg.inv(A)      # raw -> canonical, and node world -> canonical
    B = m['bones']; Jn, Wt = m['J'], m['W'] / m['W'].sum(1, keepdims=True); N = m['N'].copy(); I = m['I']; wn = np.zeros((len(P), len(names))); np.add.at(wn, (np.arange(len(P))[:, None], Jn), Wt); sidx = {}; out = dict(shapes={}, frame={}); T = {}
    add = []; keep = np.ones(len(I), bool); nw = [n + t for n in ('Left', 'Right') for t in ('ForeArmTwist', 'ArmTwist')]; allw = np.hstack([wn, np.zeros((len(P), 4))]); names2 = names + nw; ix = {n: i for i, n in enumerate(names2)}; bones = {}; prims = m['prim']; U = m['U'].copy()
    import bpy
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    for sd, sg in (('Right', -1), ('Left', 1)):
        E, Hd, Ar = B[sd + 'ForeArm'], B[sd + 'Hand'], B[sd + 'Arm']; u = nz(Hd - E); fl = np.linalg.norm(Hd - E); hi = [ix[n] for n in names if n.startswith(sd + 'Hand')]; aw = allw[:, hi].sum(1) + allw[:, ix[sd + 'ForeArm']]; region = aw + allw[:, ix[sd + 'Arm']] > .5; t = (P - E) @ u / fl
        # taper: the wrist is 60% of the thickest part of the forearm
        rad = lambda a, b2: (lambda q: np.percentile(np.linalg.norm((P[q] - E) - np.outer((P[q] - E) @ u, u) - 0, axis=1), 60))(region & (aw > .5) & (t > a) & (t < b2)); r1 = rad(.10, .45); r0 = rad(.80, 1.02); kw = float(np.clip(.60 * r1 / r0, .68, 1.06)); k = 1 + (kw - 1) * ss(.25, .95, t) * np.clip(aw, 0, 1); q = region & (t > .2); X = P[q] - E; al = np.outer(X @ u, u); P[q] = E + al + (X - al) * k[q, None]
        # the hand's own frame
        mid = B[sd + 'HandMiddle1']; f = nz(.55 * nz(mid - Hd) + .45 * u); pk = next(n for n in ('Pinky1', 'Ring1') if sd + 'Hand' + n in B); z = B[sd + 'HandIndex1'] - B[sd + 'Hand' + pk]; z = nz(z - f * (z @ f)); y = np.cross(z, f) * (1 if sd == 'Right' else -1); Fm = np.stack([f, y, z], 1)
        hp = P[allw[:, hi].sum(1) > .6]; old = np.percentile((m['P'][allw[:, hi].sum(1) > .6] - Hd) @ nz(mid - Hd), 99.5); L = float(np.clip(.45 * old + .063, .108, .124)) * (.95 if key in WOMEN else 1); chub = float(np.clip((r1 - .0265) / .013, -.35, 1)) - (.25 if key in WOMEN else 0)
        tri = region[I].all(1); tv = BVHTree.FromPolygons([tuple(v) for v in P], [tuple(map(int, f3)) for f3 in I[tri]])
        def prof(d, D): o = Hd - u * d; r = []; 
        def section(d, dirs):
            o = Hd - u * d; r = []
            for v in dirs: h = tv.ray_cast(Vector(o), Vector(v), .12); r.append(h[3] if h[0] is not None else np.nan)
            r = np.array(r); r = np.where(np.isnan(r), np.nanmedian(r), r); return r
        nn = nz(y - u * (y @ u)); bb = nz(z - u * (z @ u)); ry = np.mean(section(.10 * L, [nn, -nn])) / L; rz = np.mean(section(.10 * L, [bb, -bb])) / L; wr = (float(np.clip(ry, .098, .150)), float(np.clip(rz, .118, .180)))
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
