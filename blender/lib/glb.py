# Minimal GLB reader/writer + bind-pose helpers (numpy only)
import struct, json, io, numpy as np
CT = {5126: 'f4', 5123: 'u2', 5121: 'u1', 5125: 'u4', 5120: 'i1', 5122: 'i2'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def read(p):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); return j, b[28 + n:]
def acc(j, b, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; n = NC[a['type']]; d = np.dtype(CT[a['componentType']]); st = v.get('byteStride', 0); o = v.get('byteOffset', 0) + a.get('byteOffset', 0); c = a['count']
    if st and st != n * d.itemsize:
        raw = np.frombuffer(b, 'u1', st * (c - 1) + n * d.itemsize, o); ix = np.arange(c)[:, None] * st + np.arange(n * d.itemsize)[None]; r = raw[ix].copy().view(d).reshape(c, n)
    else: r = np.frombuffer(b, d, n * c, o).reshape(c, n)
    if a.get('normalized'): r = r.astype('f4') / np.iinfo(d).max
    return r
def image(j, b, i): v = j['bufferViews'][j['images'][i]['bufferView']]; return b[v.get('byteOffset', 0):][:v['byteLength']]
def nmat(n):
    if 'matrix' in n: return np.array(n['matrix'], 'f8').reshape(4, 4).T
    x, y, z, w = n.get('rotation', [0, 0, 0, 1]); R = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
    M = np.eye(4); M[:3, :3] = R * np.array(n.get('scale', [1, 1, 1])); M[:3, 3] = n.get('translation', [0, 0, 0]); return M
def worlds(j):
    N = j['nodes']; W = [None] * len(N)
    def go(i, P): W[i] = P @ nmat(N[i]); [go(c, W[i]) for c in N[i].get('children', [])]
    for r in j['scenes'][j.get('scene', 0)]['nodes']: go(r, np.eye(4))
    return W
def bname(s): return s.split(':')[-1] if ':' in s else s.replace('mixamorig', '')
def mesh(p):
    """bind-pose geometry in a canonical frame: y up, faces +z, his left on +x, feet at 0, height 1"""
    j, b = read(p); W = worlds(j); sk = j['skins'][0]; IB = acc(j, b, sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype('f8'); JM = np.stack([W[n] for n in sk['joints']]) @ IB
    names = [bname(j['nodes'][n].get('name', '')) for n in sk['joints']]; V, Nn, U, I, Jn, Wt, Pr, T = [], [], [], [], [], [], [], []; o = 0
    for k, pr in enumerate(j['meshes'][0]['primitives']):
        A = pr['attributes']; v = acc(j, b, A['POSITION']).astype('f8'); V.append(v); Nn.append(acc(j, b, A['NORMAL']).astype('f8')); U.append(acc(j, b, A['TEXCOORD_0']).astype('f8')); Jn.append(acc(j, b, A['JOINTS_0']).astype(int)); Wt.append(acc(j, b, A['WEIGHTS_0']).astype('f8'))
        i = acc(j, b, pr['indices']).astype(np.int64).reshape(-1, 3); I.append(i + o); Pr.append(np.full(len(i), k)); o += len(v)
    V, Nn, U, I, Jn, Wt, Pr = map(np.concatenate, (V, Nn, U, I, Jn, Wt, Pr)); S = np.einsum('vk,vkab->vab', Wt / Wt.sum(1, keepdims=True), JM[Jn])
    P = np.einsum('vab,vb->va', S[:, :3, :3], V) + S[:, :3, 3]; n = np.einsum('vab,vb->va', S[:, :3, :3], Nn); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    bp = {nm: W[jn][:3, 3] for nm, jn in zip(names, sk['joints'])}; d = bp['LeftUpLeg'] - bp['RightUpLeg']; a = np.arctan2(d[2], d[0]); c, s = np.cos(a), np.sin(a); R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    P = P @ R.T; n = n @ R.T; h = np.ptp(P[:, 1]); off = np.array([0, P[:, 1].min(), 0]); hd = R @ bp['Head']; off[0], off[2] = hd[0], hd[2]
    return dict(j=j, b=b, P=(P - off) / h, N=n, U=U, I=I, J=Jn, W=Wt, prim=Pr, names=names, bones={k: ((R @ v) - off) / h for k, v in bp.items()}, raw=(V, Nn), k=1 / h)
def fixnormals(P, N, I):
    """vertices whose stored normal points against the surface round them (folded corners): given the surface's own. Returns the new normals and which changed"""
    _, w = np.unique(np.round(P * 2e5).astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); W = np.zeros((w.max() + 1, 3)); [np.add.at(W, w[I[:, q]], f) for q in range(3)]; W /= np.linalg.norm(W, axis=1, keepdims=True) + 1e-12; bad = (N * W[w]).sum(1) < .15; return np.where(bad[:, None], W[w], N), bad
def allprims(j, b):
    P, N, I, o, c = [], [], [], 0, []
    for m in j['meshes']:
        for p in m['primitives']: v = acc(j, b, p['attributes']['POSITION']).astype('f8'); P.append(v); n = acc(j, b, p['attributes']['NORMAL']).astype('f8'); N.append(n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)); I.append(acc(j, b, p['indices']).astype(np.int64).reshape(-1, 3) + o); c.append(o); o += len(v)
    return np.concatenate(P), np.concatenate(N), np.concatenate(I), c + [o]
