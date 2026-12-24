# Poses a fitted figure offline (numpy skinning) for proof sheets: finger shapes from hands/<key>.json, arm bones aimed by direction.
import io, json, numpy as np, glb
from PIL import Image
from scipy.spatial.transform import Rotation as Q
def nz(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def arc(a, b):
    a, b = nz(a), nz(b); c = np.cross(a, b); s = np.linalg.norm(c)
    return np.eye(3) if s < 1e-9 else Q.from_rotvec(c / s * np.arctan2(s, a @ b)).as_matrix()
class Fig:
    def __init__(s, f, info):
        s.m = m = glb.mesh(f); j, b = m['j'], m['b']; s.j = j; s.nodes = j['nodes']; sk = j['skins'][0]; s.jt = sk['joints']; s.names = m['names']; s.W0 = glb.worlds(j); s.IB = glb.acc(j, b, sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype('f8')
        A = s.W0[s.jt[0]] @ s.IB[0]; raw = m['raw'][0]; G = np.linalg.lstsq(np.c_[raw, np.ones(len(raw))], m['P'], rcond=None)[0].T; s.C = np.vstack([G, [0, 0, 0, 1]]) @ np.linalg.inv(A); s.Cr = s.C[:3, :3] / np.cbrt(np.linalg.det(s.C[:3, :3])); s.par = {c: i for i, n in enumerate(s.nodes) for c in n.get('children', [])}; s.ni = {nm: n for nm, n in zip(s.names, s.jt)}
        s.order = []; st = list(j['scenes'][j.get('scene', 0)]['nodes'])
        while st: i = st.pop(); s.order.append(i); st += s.nodes[i].get('children', [])
        s.info = info; s.ims = [np.asarray(Image.open(io.BytesIO(glb.image(j, b, i))).convert('RGB')) for i in range(3)]
    def pose(s, shapes=None, aim=None, hand=None):
        """shapes {'Right': name}; aim: list of (bone, child, direction) in canonical space, in order from the shoulder; hand {'Right': (x direction, y direction)} -> points, normals, bone worlds (canonical)"""
        Wn = {}; loc = {}
        for sd, nm in (shapes or {}).items():
            for bn, q in s.info[sd]['shapes'][nm].items(): loc[s.ni[f'{sd}Hand{bn}']] = Q.from_quat(q).as_matrix()
        delta = {}
        def run():
            for i in s.order:
                M = glb.nmat(s.nodes[i]).copy()
                if i in loc: sc = np.linalg.norm(M[:3, :3], axis=0); M[:3, :3] = loc[i] * sc
                W = (Wn[s.par[i]] if i in s.par else np.eye(4)) @ M
                if i in delta: W[:3, :3] = s.Cr.T @ delta[i] @ s.Cr @ W[:3, :3]
                Wn[i] = W
        run(); can = lambda i: (s.C @ Wn[i])[:3, 3]; rot = lambda i: s.Cr @ (Wn[i][:3, :3] / np.linalg.norm(Wn[i][:3, :3], axis=0)) @ (s.Cr @ (s.W0[i][:3, :3] / np.linalg.norm(s.W0[i][:3, :3], axis=0))).T
        for bone, child, d in (aim or []): a, c = s.ni[bone], s.ni[child]; delta[a] = arc(can(c) - can(a), d) @ delta.get(a, np.eye(3)); run()
        for sd, (x, y) in (hand or {}).items():
            hi = s.ni[sd + 'Hand']; R = rot(hi); x0 = R @ np.array(s.info[sd]['restX']); y0 = R @ np.array(s.info[sd]['restY']); x = nz(x); y = nz(np.array(y, float) - x * (x @ np.array(y, float))); F0 = np.stack([x0, y0, np.cross(x0, y0)], 1); F1 = np.stack([x, y, np.cross(x, y)], 1); D = F1 @ F0.T; delta[hi] = D
            fa = nz(can(hi) - can(s.ni[sd + 'ForeArm'])); rv = Q.from_matrix(D).as_rotvec(); tw = Q.from_rotvec(fa * (rv @ fa)).as_matrix(); ti = s.ni.get(sd + 'ForeArmTwist')
            if ti is not None: delta[ti] = tw
            run()
        m = s.m; S = np.stack([s.C @ Wn[n] @ s.IB[k] for k, n in enumerate(s.jt)]); w = m['W'] / m['W'].sum(1, keepdims=True); T = np.einsum('vk,vkab->vab', w, S[m['J']]); P = np.einsum('vab,vb->va', T[:, :3, :3], m['raw'][0]) + T[:, :3, 3]; N = np.einsum('vab,vb->va', T[:, :3, :3], m['raw'][1]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
        s.rot = rot; s.can = can; return P, N
    def held(s, sd, q):
        """a held thing's middle and line in canonical space after pose()"""
        hi = s.ni[sd + 'Hand']; R = s.rot(hi); x = np.array(s.info[sd]['restX']); y = np.array(s.info[sd]['restY']); z = np.cross(x, y) * (1 if sd == 'Right' else -1); F = R @ np.stack([x, y, z], 1); return s.can(hi) + F @ np.array(q['seat']) / 1.78, F @ np.array(q['axis'])
