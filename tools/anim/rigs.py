# Measures every figure: rest skeleton (canonical frame: y up, faces +z, his left +x, feet at 0, metres at 1.78 m tall) and the proxies the solver uses.
#   python3 tools/anim/rigs.py <dir with glbs> -> s4/look/anim/rigs.json (proxies, shipped) and blender/data/anim_rest.json (skeletons, offline tools only)
import sys, os, json, glob, numpy as np
R0 = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path.insert(0, R0 + '/blender/lib'); import glb
H = 1.78
def quat(M):
    M = M / np.linalg.norm(M, axis=0); t = np.trace(M)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(M[2, 1] - M[1, 2]) / s, (M[0, 2] - M[2, 0]) / s, (M[1, 0] - M[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(M))); j = (i + 1) % 3; k = (i + 2) % 3; s = np.sqrt(1 + M[i, i] - M[j, j] - M[k, k]) * 2; q = [0] * 4; q[i] = s / 4; q[3] = (M[k, j] - M[j, k]) / s; q[j] = (M[j, i] + M[i, j]) / s; q[k] = (M[k, i] + M[i, k]) / s
    return np.array(q) / np.linalg.norm(q)
def load(p):
    """bind pose of a figure: vertices, triangles, joints and weights, bone rest matrices, all canonical"""
    m = glb.mesh(p); j = m['j']; W = glb.worlds(j); sk = j['skins'][0]; names = m['names']; bp = {n: W[q] for n, q in zip(names, sk['joints'])}
    d = bp['LeftUpLeg'][:3, 3] - bp['RightUpLeg'][:3, 3]; a = np.arctan2(d[2], d[0]); c, s = np.cos(a), np.sin(a); R = np.eye(4); R[:3, :3] = [[c, 0, s], [0, 1, 0], [-s, 0, c]]
    IB = glb.acc(j, m['b'], sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype('f8'); V = m['raw'][0]; JM = np.stack([W[n] for n in sk['joints']]) @ IB; w = m['W'] / m['W'].sum(1, keepdims=True)
    S = np.einsum('vk,vkab->vab', w, JM[m['J']]); P = (np.einsum('vab,vb->va', S[:, :3, :3], V) + S[:, :3, 3]) @ R[:3, :3].T; k = H / np.ptp(P[:, 1]); y0 = P[:, 1].min(); P[:, 1] -= y0; P *= k; B = {}
    for n in names: M = R @ bp[n]; B[n] = (np.r_[(M[:3, 3] - [0, y0, 0]) * k], quat(M[:3, :3]))
    par = {}; nm = {q: n for n, q in zip(names, sk['joints'])}
    for i, n in enumerate(j['nodes']):
        for c2 in n.get('children', []):
            if c2 in nm: par[nm[c2]] = nm.get(i)
    return dict(P=P, N=m['N'], I=m['I'], U=m['U'], J=m['J'], w=w, names=names, B=B, par=par, prim=m['prim'], j=j, b=m['b'], k=k, R=R)
AZ, EL = 24, 9
def measure(key, f, LM, VW):
    P, J, w, names, B = f['P'], f['J'], f['w'], f['names'], f['B']; ix = {n: i for i, n in enumerate(names)}
    def wt(*ns): s = np.zeros(len(P)); I = [ix[n] for n in ns if n in ix]; return (w * np.isin(J, I)).sum(1)
    r = lambda a, n=4: [round(float(x), n) for x in np.ravel(a)]; o = {}
    hd = wt('Head', 'HeadTop_End') > .6; hp = P[hd]; c = np.array([(hp[:, 0].min() + hp[:, 0].max()) / 2, (hp[:, 1].min() + hp[:, 1].max()) / 2, (hp[:, 2].min() + hp[:, 2].max()) / 2]); d = hp - c; L = np.linalg.norm(d, axis=1); az = np.degrees(np.arctan2(d[:, 0], d[:, 2])); el = np.degrees(np.arcsin(d[:, 1] / L)); M = np.zeros((EL, AZ))
    for i in range(EL):
        for k in range(AZ):
            e, a = -80 + i * 20, -180 + k * 15; da = np.abs((az - a + 180) % 360 - 180) * np.cos(np.radians(min(abs(e), 75))); q = (np.abs(el - e) < 12) & (da < 10); M[i, k] = np.percentile(L[q], 92) if q.sum() > 2 else np.nan
    for i in range(EL):
        q = np.isnan(M[i]); M[i, q] = np.nanmean(M[i]) if (~q).any() else np.nanmean(M)
    HB = B['Head'][0]; o['head'] = {'c': r(c - HB), 'r': r((hp.max(0) - hp.min(0)) / 2), 'map': r(M, 3)}
    # face points from the landmarks (front orthographic view of the unit-high figure centred on the head bone)
    v = VW[key]; lm = np.array(LM[key]); x = (lm[:, 0] / v['W'] * 2 - 1) * v['half'] * H + HB[0]; y = (v['cy'] - (lm[:, 1] / v['W'] * 2 - 1) * v['half']) * H; F = {}
    front = hp[(hp[:, 2] > c[2])]
    for n, ids in dict(mouth=[13, 14], chin=[152], nose=[1], eyeL=[386, 374], eyeR=[159, 145], brow=[9]).items():
        X, Y = x[ids].mean(), y[ids].mean(); q = np.hypot(front[:, 0] - X, front[:, 1] - Y); q = np.argsort(q)[:8]; F[n] = r(np.array([X, Y, np.percentile(front[q, 2], 80)]) - HB)
    if F['eyeL'][0] < F['eyeR'][0]: F['eyeL'], F['eyeR'] = F['eyeR'], F['eyeL']
    o['face'] = F; o['hy'] = round(float(B['Hips'][0][1]), 5)
    # torso cross sections: 9 levels from the crotch line to the neck base: front, back, half width about the spine line
    tw = wt('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'LeftShoulder', 'RightShoulder', 'LeftUpLeg', 'RightUpLeg') > .55; y0 = B['LeftUpLeg'][0][1]; y1 = B['Neck'][0][1]; T = []; sx = B['Hips'][0][0]
    for i in range(9):
        yy = y0 + (y1 - y0) * i / 8; q = P[tw & (np.abs(P[:, 1] - yy) < .035)]; T.append([np.percentile(q[:, 2], 97), -np.percentile(q[:, 2], 3), np.percentile(np.abs(q[:, 0] - sx), 96)] if len(q) > 12 else [np.nan] * 3)
    T = np.array(T); T[:, :2] = np.maximum(T[:, :2], .05)
    for c2 in range(3): k = ~np.isnan(T[:, c2]); T[:, c2] = np.interp(np.arange(9), np.arange(9)[k], T[k, c2])
    ax = (B['LeftArm'][0][0] - B['RightArm'][0][0]) / 2; T[:, 2] = np.where(np.arange(9) >= 4, np.minimum(T[:, 2], ax * np.interp(np.arange(9), [4, 6, 8], [1.12, .92, .62])), T[:, 2]) # the shoulders belong to the arms
    T = (np.vstack([T[:1], T[:-1]]) + 2 * T + np.vstack([T[1:], T[-1:]])) / 4
    o['torso'] = {'y0': round(y0, 4), 'y1': round(y1, 4), 's': r(T, 3)}
    for s, sg in (('L', 1), ('R', -1)):
        n = {'L': 'Left', 'R': 'Right'}[s]; hv = P[wt(*[q for q in names if q.startswith(n + 'Hand')]) > .6]; W0 = B[n + 'Hand'][0]; m1 = B[n + 'HandMiddle1'][0]; fd = m1 - W0; Lp = np.linalg.norm(fd); fd = fd / Lp
        i1 = B[n + 'HandIndex1'][0]; pk = n + ('HandPinky1' if n + 'HandPinky1' in B else 'HandRing1'); lat = i1 - B[pk][0]; lat -= fd * (lat @ fd); lat /= np.linalg.norm(lat); pn = np.cross(fd, lat) * sg
        # palm normal checked by the way the fingers already bend in the bind pose
        bend = 0
        for q in ('Index', 'Middle', 'Ring'):
            if n + 'Hand' + q + '3' in B: bend += (B[n + 'Hand' + q + '3'][0] - B[n + 'Hand' + q + '1'][0]) @ pn - .3 * 0
        t = (hv - W0) @ fd; pal = (t > .25 * Lp) & (t < 1.0 * Lp); q = (hv - W0) @ pn; o['h' + s] = {'n': r(pn), 'f': r(fd), 'len': round(float(np.percentile(t, 99.5)), 4), 'palm': round(float(Lp), 4), 'tp': round(float(np.percentile(q[pal], 95)), 4), 'tb': round(float(-np.percentile(q[pal], 5)), 4), 'w': round(float(np.ptp((hv - W0)[pal] @ lat) / 2), 4), 'bend': round(float(bend), 4)}
        fv = P[wt(n + 'Foot', n + 'ToeBase', n + 'Toe_End') > .6]; A = B[n + 'Foot'][0]; T0 = B[n + 'ToeBase'][0]; o['f' + s] = {'heel': round(float(A[2] - np.percentile(fv[:, 2], 1)), 4), 'toe': round(float(np.percentile(fv[:, 2], 99) - A[2]), 4), 'w': round(float(np.percentile(np.abs(fv[:, 0] - fv[:, 0].mean()), 97)), 4), 'top': round(float(np.percentile(fv[:, 1], 98)), 4), 'yaw': round(float(np.degrees(np.arctan2((T0 - A)[0], (T0 - A)[2]))), 2)}
        def rad(a, b2, *ns):
            q = P[wt(*ns) > .6]; A0, B0 = B[a][0], B[b2][0]; u = B0 - A0; l = np.linalg.norm(u); u /= l; t = (q - A0) @ u; k = (t > .3 * l) & (t < .9 * l); q = q[k] - A0; return round(float(np.percentile(np.linalg.norm(q - np.outer(q @ u, u), axis=1), 85)), 4) if len(q) > 5 else .05
        o['a' + s] = [rad(n + 'Arm', n + 'ForeArm', n + 'Arm', n + 'ArmTwist'), rad(n + 'ForeArm', n + 'Hand', n + 'ForeArm', n + 'ForeArmTwist')]
    return o
if __name__ == '__main__':
    src = sys.argv[1]; LM = json.load(open(R0 + '/blender/data/chars_landmarks.json')); VW = json.load(open(R0 + '/blender/data/chars_view.json')); out, rest = {}, {}
    for k in sorted(LM):
        f = load(f'{src}/{k}.glb'); out[k] = measure(k, f, LM, VW); rest[k] = {n: [round(float(x), 5) for x in np.r_[f['B'][n][0], f['B'][n][1]]] + [f['par'].get(n)] for n in f['names']}
        o = out[k]; print(k.ljust(9), 'head r', o['head']['r'], 'bellyF', max(o['torso']['s'][0::3]), 'w', max(o['torso']['s'][2::3]), 'hand', o['hR']['palm'], o['hR']['len'], o['hR']['tp'], o['hR']['tb'], 'bend', o['hL']['bend'], o['hR']['bend'], 'foot', o['fL'])
    json.dump(out, open(R0 + '/s4/look/anim/rigs.json', 'w'), separators=(',', ':')); json.dump(rest, open(R0 + '/blender/data/anim_rest.json', 'w'), separators=(',', ':')); print(os.path.getsize(R0 + '/s4/look/anim/rigs.json'))
