# TOPS look: material rebuild for one Tripo figure. Geometry, skeleton, weights, UVs and clips are copied bit for bit in value; only the textures and their packing change.
# usage: python3 charbuild.py <geometry.glb> <texture source.glb> <key> <landmarks.json> <meta.json> <out dir>
import sys, os, io, json, struct, numpy as np, cv2, glb, gl, charseg, tailor, castkit
from PIL import Image
from scipy.spatial import cKDTree
import scipy.sparse as sp
S = 2048
def hx(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], 'f4') / 255
# shirt: the figure's polo colour (None = keep the baked one). trim: collar / sleeve band. skin: [L, C, h] of the face in Lab, None = own value. hair/beard fixes by name
CFG = {
 'hayden': dict(iris=(42, -2, 1), shirt='#22252a', trim=None, skin=[70, 25.5, 55], beard='chin'), 'tdavid': dict(iris=(39, -3, -5), shirt='#1f2227', trim=None, skin=[69, 26, 53], beard='neutral'), 'tlee': dict(iris=(38, -4, 1), shirt='#22252a', trim=None, skin=[67, 29, 51]), 'tgene': dict(iris=(23, 7, 12), shirt='#1e2125', trim=None, skin=[70, 26, 50]),
 'tbigmal': dict(shirt='#24303a', trim='#c8a24a'), 'tshazza': dict(iris=(38, -3, 9), shirt='#8e2a4c', trim='#f0e6e8'), 'tpete': dict(iris=(44, -3, -6), shirt='#1f5a55', trim='#e9dcc0'), 'tdave': dict(iris=(24, 9, 14), shirt=None, trim=None, skin=[59, 37, 52]), 'tgaz': dict(iris=(42, -5, 4), shirt=None, trim='#e7dfcb', skin=[66, 35, 48]), 'ttama': dict(shirt=None, trim='#e7dfcb', skin=[49, 32, 55]),
 'tbenrobb': dict(iris=(38, -4, 1), shirt='#22365e', trim='#e8e4da'), 'thaupai': dict(shirt='#1d5c66', trim='#0f1518'), 'tkayden': dict(iris=(42, -3, -7), shirt='#26272b', trim='#d8d24a'), 'tjonny': dict(shirt='#a8751a', trim='#17181c'), 'thone': dict(shirt='#6b3f22', trim='#ead9b8'), 'tblair': dict(iris=(42, -6, 10), shirt='#7a2320', trim='#e9dccb'),
 'tpita': dict(shirt='#8c1f27', trim='#f2ede2'), 'tscott': dict(iris=(28, 7, 12), shirt='#46525f', trim='#b9c0c8', skin=[62, 30, 49]), 'trangi': dict(shirt='#5b2550', trim='#e6b9a0'), 'tjosh': dict(shirt='#1d49a0', trim='#f2f2ee'), 'tcody': dict(iris=(38, -4, 2), shirt='#4f5a2c', trim='#e2d7b4'), 'tkane': dict(shirt='#5d82a3', trim='#f2f2ee'),
 'tfallon': dict(iris=(28, 8, 13), shirt='#2f7fa8', trim='#f4f2ee'), 'tmaree': dict(iris=(42, -3, -8), shirt='#2f6a45', trim='#efe9da'), 'tmatt': dict(iris=(42, -9, 8), shirt='#2a3b63', trim='#e3c26a', skin=[70, 28, 50]), 'taroha': dict(shirt='#1c5a5c', trim='#ecd9b0'), 'tgraham': dict(iris=(44, -3, -7), shirt='#76303a', trim='#e9dcc0', skin=[68, 27, 51]), 'ttane': dict(shirt='#8f421b', trim='#17181c'), 'tpriya': dict(iris=(20, 9, 13), shirt='#4b3a80', trim='#e9b949'),
}
HEM = dict(hayden=(.358, 0), tdavid=(.353, .008), tlee=(.3225, .004), tgene=(.389, .006))
CLEAN = {'ttane', 'tjosh', 'tkane', 'tkayden', 'tblair', 'tmatt', 'tlee', 'tfallon', 'tshazza', 'trangi', 'tmaree', 'taroha', 'tpriya'}      # clean-shaven: a dark patch on the jaw is baked shade, not hair
LONGHAIR = {'tdave', 'trangi', 'tfallon', 'tpriya'}
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def blur(a, s): return cv2.GaussianBlur(a, (0, 0), s)
fillr = charseg.fillr
def fill(img, cov, n=24): return charseg.fillr(img, cov)
def tosrgb8(a): return (np.clip(a, 0, 1) * 255 + .5).astype('u1')
def key_is_mate(k): return k in ('hayden', 'tdavid', 'tlee', 'tgene')
class Build:
    def __init__(b, geo, texs, key, lm, meta):
        b.key = key; b.cfg = CFG[key]; b.kit = key in castkit.KIT; b.cfg = dict(b.cfg, shirt=castkit.KIT[key][0], trim=None) if b.kit else b.cfg; m = b.m = glb.mesh(geo); t = glb.read(texs); j, bn = t; mt = j['materials'][0]; g = lambda i: np.array(Image.open(io.BytesIO(glb.image(j, bn, j['textures'][i]['source']))).convert('RGB'))
        def rz(a):
            if a.shape[0] == S: return a
            n = a.shape[0]; cv = gl.uvbake(m['U'], m['I'], np.ones((len(m['P']), 1)), n)[1]
            return np.clip(cv2.resize(charseg.fillr(a.astype('f4'), cv), (S, S), interpolation=cv2.INTER_CUBIC), 0, 255).astype('u1')
        col = g(mt['pbrMetallicRoughness']['baseColorTexture']['index']); b.lowres = col.shape[0] < S; b.col0 = rz(col); b.nrm0 = rz(g(mt['normalTexture']['index'])).astype('f4') / 127.5 - 1
        r = mt['pbrMetallicRoughness'].get('metallicRoughnessTexture'); b.rgh0 = rz(g(r['index']))[..., 1].astype('f4') / 255 if r else None
        b.s = charseg.Seg(key, m, b.col0, lm, meta, S); b.s.Lab0 = b.s.Lab.copy(); b.nrm0 = fillr(b.nrm0, b.s.cov); b.rgh0 = fillr(b.rgh0, b.s.cov) if b.rgh0 is not None else None; b.T = gl.tangents(m['P'], m['N'], m['U'], m['I'])
        P = np.round(m['P'] * 2e5).astype(np.int64); _, b.weld = np.unique(P, axis=0, return_inverse=True); b.weld = b.weld.ravel(); b.nw = b.weld.max() + 1; b.wp = np.zeros((b.nw, 3)); b.wp[b.weld] = m['P']; b.wn = np.zeros((b.nw, 3)); np.add.at(b.wn, b.weld, m['N']); b.wn /= np.linalg.norm(b.wn, axis=1, keepdims=True) + 1e-9
        b.fixnormals()
        b.aomap = b.ao(); b.underarm()
        b.hairref = None
        if key == 'hayden':     # his approved hair colour is the shipped file's; the older file only lends its finer detail
            g2 = glb.read(geo); j2 = g2[0]; a = charseg.fillr(charseg.lab(rz(np.array(Image.open(io.BytesIO(glb.image(j2, g2[1], j2['textures'][j2['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']))).convert('RGB')))), b.s.cov); q = b.s.Lab; b.hairref = blur(a, 4) + (q - blur(q, 4))
        b.fixmask()
    def fixnormals(b):
        """a few folded corners (mouth, collar) carry normals that point into the figure and draw as black specks: those take the surface's own normal"""
        m = b.m; m['N'], bad = glb.fixnormals(m['P'], m['N'], m['I']); b.nfix = int(bad.sum())
    def raster(b, v): v = v[:, None] if v.ndim == 1 else v; a, _ = gl.uvbake(b.m['U'], b.m['I'], v, S); return a[..., 0] if v.shape[1] == 1 else a
    def sample(b, img, uv=None):
        uv = b.m['U'] if uv is None else uv; q = cv2.remap(img.astype('f4'), (uv[:, 0] * S - .5).astype('f4')[None], (uv[:, 1] * S - .5).astype('f4')[None], cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); return q[0]
    def fixmask(b):
        """hair that hangs over the shirt, and the shirt collar behind the neck, belong to their own class"""
        s = b.s; L = s.Lab; y = s.pos[..., 1]; neck = s.m['bones']['Neck'][1]
        d = lambda c: np.sqrt((((L - c) * [.5, 1, 1]) ** 2).sum(-1))
        if b.key in HEM:
            q = (s.g[..., 0] + s.g[..., 4] > .5) & (y < s.m['bones']['Hips'][1] + .1); v = fillr(ss(-.0008, .0008, y - HEM[b.key][0] - HEM[b.key][1] * (np.abs(s.pos[..., 0]) / .1) ** 2).astype('f4'), s.cov); s.cloth = np.where(q, v, s.cloth).astype('f4'); s.pants = np.where(q, 1 - v, s.pants).astype('f4')
        if b.key in CLEAN:
            hy, hh = s.hy, s.hh; h = blur(fillr((s.head & (y > -1)).astype('f4'), s.cov), 1) * (1 - ss(hy + .36 * hh, hy + .42 * hh, y)) * ss(-.012, .006, s.pos[..., 2] - (.022 if b.key in ('tblair', 'tfallon', 'tshazza', 'trangi', 'tmaree', 'taroha', 'tpriya') else 0)) * ss(neck + .006, neck + .02, y) * (1 - s.brow) * (1 - s.lips) * (1 - s.eye); s.skin = np.maximum(s.skin, h * (1 - s.cloth)); s.hair = s.hair * (1 - h)
        if b.key in LONGHAIR:
            sh = s.m['bones']['RightArm'][1]; ax, z = np.abs(s.pos[..., 0]), s.pos[..., 2]
            where = {'tpriya': (ax < .07) & (z < -.03) & (y > neck - .14), 'tfallon': (ax < .15) & (((z < .0) & (y > neck - .16)) | ((z < -.03) & (y > neck - .27))), 'trangi': ((z < -.02) | (y > sh - .05)) & (ax > .03) & (y > neck - .24) & (s.g[..., 3] < .6), 'tdave': ((z < -.02) | ((ax > .055) & (y > sh - .07))) & (y > neck - .20) & (s.g[..., 3] < .7)}[b.key]
            h = s.cov & (~s.head) & (s.g[..., 2] < .1) & where & ((s.armt > 5) | (s.armt < -.15)) & (d(s.hairtone) < d(s.clothtone) - 1.5) & (d(s.hairtone) < 30)
            h = cv2.morphologyEx(cv2.medianBlur((fillr((h | ((s.hair > .5) & s.cov)).astype('f4'), s.cov) * 255).astype('u1'), 9), cv2.MORPH_CLOSE, np.ones((15, 15), 'u1')).astype('f4') / 255; h = blur(h, 1.2) * ((~s.head) | (s.hair > .3)); s.hair = np.maximum(s.hair, h); s.cloth = s.cloth * (1 - h); s.skin = s.skin * (1 - h)
        pt = np.median(L[(s.pants > .9) & (y < s.m['bones']['LeftUpLeg'][1] - .06)], 0); s.pantstone = pt
        if np.linalg.norm(pt - s.clothtone) > 12:
            h = (s.pants > .5) & (y > s.m['bones']['LeftUpLeg'][1] - .12) & (d(s.clothtone) < d(pt)); h = blur(cv2.medianBlur((fillr(h.astype('f4'), s.cov) * 255).astype('u1'), 9).astype('f4') / 255, 1.2); s.cloth = np.maximum(s.cloth, h); s.pants = s.pants * (1 - h)
            h = (s.g[..., 0] > .5) & (y < s.m['bones']['Hips'][1] + .06) & (d(pt) < d(s.clothtone) - 4) & (s.cloth > .3); h = blur(cv2.medianBlur((fillr(h.astype('f4'), s.cov) * 255).astype('u1'), 9).astype('f4') / 255, 1.2); s.pants = np.maximum(s.pants, h); s.cloth = s.cloth * (1 - h)
        if b.key not in HEM: b.hemline()
        c = s.head & (y < neck + np.where(s.pos[..., 2] < .0, .075, .02)) & (d(s.clothtone) < d(s.skintone)) & (d(s.clothtone) < d(s.hairtone) + 2) & (np.abs(L[..., 1:] - s.clothtone[1:]).max(-1) < 9)
        if b.key not in LONGHAIR and b.key != 'tmaree': c = blur(fillr(c.astype('f4'), s.cov), 1.5); s.cloth = np.maximum(s.cloth, c); s.hair = s.hair * (1 - c); s.skin = s.skin * (1 - c)
        if b.key in ('taroha',): pass
    def hemline(b):
        """one hem round the body: at every angle a single height parts shirt from trousers. A dark fold in the shirt is not trousers, and the hem stitching no longer draws a line round it"""
        s = b.s; X, Y, Z = s.pos[..., 0], s.pos[..., 1], s.pos[..., 2]; hip = s.m['bones']['Hips'][1]; q = s.cov & (s.g[..., 0] + s.g[..., 4] > .5) & (Y > s.m['bones']['LeftLeg'][1]) & (Y < hip + .16); ii = np.flatnonzero(q); x, y, z = X.ravel()[ii], Y.ravel()[ii], Z.ravel()[ii]; t = y > hip - .06; cx, cz = np.median(x[t]), (np.percentile(z[t], 3) + np.percentile(z[t], 97)) / 2; n = 72
        a = ((np.arctan2(x - cx, z - cz) / (2 * np.pi) + 1) * n).astype(int) % n; P = s.pants.ravel()[ii] > s.cloth.ravel()[ii]; g = np.linspace(y.min(), y.max(), 241); h = np.full(n, np.nan)
        for k in range(n):
            m = a == k
            if m.sum() < 60: continue
            yi = np.searchsorted(g, y[m]); pu, cl = np.bincount(yi[P[m]], minlength=242), np.bincount(yi[~P[m]], minlength=242); cost = pu.sum() - np.cumsum(pu)[:241] + np.cumsum(cl)[:241]; h[k] = g[np.argmin(cost)]      # trousers above the line plus shirt below it
        ok = ~np.isnan(h); h = np.interp(np.arange(n), np.flatnonzero(ok), h[ok], period=n); w = np.pad(h, 6, 'wrap'); w = np.array([np.median(w[i - 3:i + 4]) for i in range(3, len(w) - 3)]); w = np.convolve(w, [.1, .2, .4, .2, .1], 'valid'); o = (len(w) - n) // 2; h = w[o:o + n]; b.hem_h = h
        f = (np.arctan2(x - cx, z - cz) / (2 * np.pi) + 1) * n - .5; line = np.interp(f % n, np.arange(n), h, period=n); d = y - line; S1, C1 = s.pants.ravel(), s.cloth.ravel(); up, dn = d > .009, d < -.009; b.hem_fixed = int((up & (S1[ii] > .5)).sum() + (dn & (C1[ii] > .5)).sum()); pv, cv = S1[ii].copy(), C1[ii].copy(); body = s.skin.ravel()[ii] < .5; cv[up & body] = 1; pv[up] = 0; pv[dn] = 1; cv[dn] = 0; S1[ii] = pv; C1[ii] = cv; s.pants = fillr(S1.reshape(s.pants.shape), s.cov); s.cloth = fillr(C1.reshape(s.cloth.shape), s.cov)
    def lowfield(b, img, w, r=.03, k=160, n=60000, seed=1):
        """low-frequency of an image along the surface: for every welded vertex a normal-aware gaussian mean of nearby texels with weight w"""
        s = b.s; ii = np.flatnonzero((w > .6) & s.cov); rng = np.random.default_rng(seed); ii = rng.choice(ii, min(n, len(ii)), replace=False); X = s.pos.reshape(-1, 3)[ii]; Nn = s.nor.reshape(-1, 3)[ii]; V = img.reshape(S * S, -1)[ii]
        t = cKDTree(X); d, q = t.query(b.wp, k=min(k, len(ii)), workers=2); W = np.exp(-(d / r) ** 2) * np.clip(np.einsum('vkc,vc->vk', Nn[q], b.wn), .02, 1) + 1e-9; return (V[q] * W[..., None]).sum(1) / W.sum(1, keepdims=True), W.sum(1)
    def seams(b, lab, mask=None):
        """level the colour across UV seams: the difference at each split vertex is spread smoothly into both charts"""
        m = b.m; U, I = m['U'], m['I']; n = len(U); c = U[I].mean(1); acc = np.zeros((n, 2)); ct = np.zeros(n)
        for q in range(3): np.add.at(acc, I[:, q], c); np.add.at(ct, I[:, q], 1)
        d = acc / np.maximum(ct, 1)[:, None] - U; ln = np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; uv = U + d / ln * np.minimum(ln, 3.5 / S); col = b.sample(cv2.GaussianBlur(lab, (0, 0), 1.6), uv)
        cnt = np.bincount(b.weld, minlength=b.nw); av = np.zeros((b.nw, 3)); np.add.at(av, b.weld, col); av /= cnt[:, None]; brd = cnt[b.weld] > 1; tgt = np.where(brd[:, None], av[b.weld] - col, 0); tgt = np.sign(tgt) * np.clip(np.abs(tgt) - np.array([4.5, 3, 3]), 0, 8)      # only real mismatches; sampling noise at a split vertex must not paint a wedge
        e = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); A = sp.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)); A = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A; x = tgt.copy()
        for _ in range(26): x = np.where(brd[:, None], tgt, (A @ x) * .93)
        return lab + fillr(b.raster(x), b.s.cov)
    def underarm(b):
        """the crease between arm and side was never seen by the picture maker: black noise that opens up when the arm lifts. There the hem is a clean ring round the arm: skin past it, shirt before it"""
        s = b.s; ao = b.aomap; g = s.g; B = b.m['bones']; at = getattr(s, 'armt', None); b.occ = np.zeros((S, S), 'f4'); b.occA = b.occ
        if at is None: return
        sm = fillr(blur(fillr(ao, s.cov), 2), s.cov); near = 1 - ss(.095, .125, np.minimum(np.linalg.norm(s.pos - B['RightArm'], axis=2), np.linalg.norm(s.pos - B['LeftArm'], axis=2))); arm = ss(.47, .53, g[..., 3]) * (at < 5) * near; y, x = s.pos[..., 1], np.abs(s.pos[..., 0]); ay = B['RightArm'][1]; A = ss(.58, .40, sm) * arm; sk = ss(-.012, .012, np.where(at < 5, at, 0)) * ss(.80, .93, g[..., 3]);      # where the weights change hands the pixels stretch: all shirt
        s.skin = (s.skin + (sk - s.skin) * A).astype('f4'); s.cloth = (s.cloth + (1 - sk - s.cloth) * A).astype('f4')
        T_ = ss(.50, .34, sm) * (g[..., 0] + g[..., 3] > .6) * (1 - ss(.47, .53, g[..., 3])) * ss(.045, .06, x) * ss(ay - .16, ay - .13, y) * (1 - ss(ay + .0, ay + .02, y))
        tr = ss(.06, .14, g[..., 3]) * (1 - ss(.86, .93, g[..., 3])) * (1 - ss(ay - .035, ay - .022, y)) * ss(.93, .80, sm) * ss(.045, .06, x) * ss(.85, .65, np.abs(s.nor[..., 2])); T_ = np.maximum(T_, tr) * near
        s.skin = (s.skin * (1 - T_)).astype('f4'); s.cloth = np.maximum(s.cloth, T_).astype('f4'); b.occA = A.astype('f4'); b.occ = np.maximum(A, T_).astype('f4'); b.armpit(sm); b.aomap = ao + (np.maximum(ao, .66) - ao) * b.occ
    def armpit(b, sm):
        """the hidden crease under the arm: skin and shirt are spread into it along the surface from where the picture is sure (a harmonic field), so their border is one smooth line whatever the arm does"""
        import scipy.sparse.linalg as sl
        s, m = b.s, b.m; B = m['bones']; w = b.weld; n = b.nw; av = lambda im: np.bincount(w, b.sample(fillr(im.astype('f4'), s.cov)), n) / np.maximum(np.bincount(w, minlength=n), 1); sk, cl, ao = av(s.skin), av(s.cloth), av(sm); near = np.minimum(np.linalg.norm(b.wp - B['RightArm'], axis=1), np.linalg.norm(b.wp - B['LeftArm'], axis=1)) < .135
        free = near & ~((ao > .60) & (np.maximum(sk, cl) > .9)); val = (sk > cl).astype('f8'); I = w[m['I']]; e = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); d = np.linalg.norm(b.wp[e[:, 0]] - b.wp[e[:, 1]], axis=1); k = d > 1e-7; A = sp.csr_matrix((1 / d[k], (e[k, 0], e[k, 1])), (n, n)); fi = np.flatnonzero(free)
        if not len(fi): return
        D = np.asarray(A.sum(1)).ravel(); M = sp.diags(D[fi] + 1e-9) - A[fi][:, fi]; x = val.copy(); fx = np.flatnonzero(~free); x[fi] = sl.spsolve(M.tocsc(), A[fi][:, fx] @ val[fx]); r = fillr(b.raster(x[w]), s.cov); z = fillr(blur(fillr(b.raster(free[w].astype('f8')), s.cov), 1.5), s.cov) * (1 - ss(.52, .66, sm)); f = ss(.44, .56, r); s.skin = (s.skin + (f - s.skin) * z).astype('f4'); s.cloth = (s.cloth + (1 - f - s.cloth) * z).astype('f4'); b.occ = np.maximum(b.occ, z).astype('f4')
    def slivers(b, L):
        """UV slivers that lie under another chart took that chart's colour: a triangle corner that now disagrees with the same point's other triangles, where the source agreed, gets their colour"""
        m = b.m; U, I = m['U'], m['I']; n = 0; T = U[I]; pts = np.concatenate([T[:, k] * .8 + T[:, (k + 1) % 3] * .1 + T[:, (k + 2) % 3] * .1 for k in range(3)] + [T.mean(1)]); w = np.concatenate([b.weld[I[:, k]] for k in range(3)] + [b.weld[I[:, 0]]]); chunk = lambda im: np.concatenate([b.sample(im, pts[i:i + 30000]) for i in range(0, len(pts), 30000)]); A, B0 = chunk(L), chunk(b.s.Lab0); o = np.argsort(w, kind='stable'); ws = w[o]; st = np.flatnonzero(np.r_[True, ws[1:] != ws[:-1]]); med = lambda X: np.stack([np.array([np.median(v) for v in np.split(X[o, c], st[1:])]) for c in range(3)], 1); MA, MB = med(A), med(B0); g = np.searchsorted(ws[st], w)
        X = m['P'][I]; true = np.concatenate([X[:, k] * .8 + X[:, (k + 1) % 3] * .1 + X[:, (k + 2) % 3] * .1 for k in range(3)] + [X.mean(1)]); got = chunk(fillr(b.s.pos, b.s.cov)); bad = (np.linalg.norm(got - true, axis=1) > .006) & (np.abs(A[:, 0] - MA[g, 0]) > 5)      # another chart owns these texels
        for i in np.flatnonzero(bad):
            x, y = int(pts[i, 0] * S), int(pts[i, 1] * S); L[max(0, y - 1):y + 2, max(0, x - 1):x + 2] = MA[g[i]]; n += 1
        b.nsliver = n
    def ao(b):
        s = b.s; H = 1024; ys, xs = np.nonzero(s.cov[::2, ::2]); P = s.pos[::2, ::2][ys, xs]; N = s.nor[::2, ::2][ys, xs]; a = np.ones((H, H), 'f4'); a[ys, xs] = _ao(b.m['P'], b.m['I'], P, N); a = fill(a, s.cov[::2, ::2]); return cv2.resize(blur(a.astype('f4'), .8), (S, S), interpolation=cv2.INTER_LINEAR)
    def thickness(b):
        import bpy
        from mathutils.bvhtree import BVHTree
        from mathutils import Vector
        t = BVHTree.FromPolygons([tuple(v) for v in b.wp], [tuple(int(z) for z in f) for f in b.weld[b.m['I']]]); rng = np.random.default_rng(3); o = np.zeros(b.nw)
        dirs = rng.normal(size=(12, 3))
        for i in range(b.nw):
            n = b.wn[i]; q = b.wp[i] - n * .0015; a = []
            for d in dirs:
                v = -n + d * .33; v /= np.linalg.norm(v); h = t.ray_cast(Vector(q), Vector(v), .3); a.append(h[3] if h[3] is not None else .3)
            o[i] = np.median(a)
        return o
    def curvature(b):
        I = b.weld[b.m['I']]; e = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); d = np.linalg.norm(b.wp[e[:, 0]] - b.wp[e[:, 1]], axis=1); ok = d > 1e-5; e = e[ok]; d = d[ok]; n = b.wn.copy(); A = sp.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (b.nw,) * 2); A = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
        n = .5 * n + .5 * (A @ n); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; k = np.linalg.norm(n[e[:, 0]] - n[e[:, 1]], axis=1) / d; c = np.bincount(e[:, 0], k, b.nw) / np.maximum(np.bincount(e[:, 0], minlength=b.nw), 1)
        for _ in range(4): c = .5 * c + .5 * (A @ c)
        return c
    def run(b):
        s, c = b.s, b.cfg; L = s.Lab.copy(); y = s.pos[..., 1]; s.skin, s.cloth, s.hair, s.pants, s.shoe, s.lips, s.eye = (np.clip(np.nan_to_num(v), 0, 1).astype('f4') for v in (s.skin, s.cloth, s.hair, s.pants, s.shoe, s.lips, s.eye)); skin, cloth, hair = s.skin, s.cloth, s.hair; rng = np.random.default_rng(7)
        # 1. skin: take the baked light out, one exposure from forehead to fingertip, the person's own tone kept (hue pulled into the human band)
        f = np.median(L[s.faceseed], 0); C0, h0 = np.hypot(f[1], f[2]), np.degrees(np.arctan2(f[2], f[1])); t = c.get('skin') or [f[0], min(C0 * .85, 25.5 if f[0] > 62 else 27.5), h0 + (52 - h0) * .45]; tl = np.array([t[0], t[1] * np.cos(np.radians(t[2])), t[1] * np.sin(np.radians(t[2]))]); b.tone = (f, tl)
        lo, _ = b.lowfield(L, np.where(s.lips > .3, 0, skin), .028); G = np.zeros((b.nw,)); np.maximum.at(G, b.weld, b.m['bones']['Head'][1] - .0 < b.m['P'][:, 1]); nk = b.m['bones']['Neck'][1]; isf = ss(nk - .01, nk + .05, y)      # from height on the body, never blurred in the picture: charts are neighbours there by accident
        lo = fillr(b.raster(lo[b.weld]), s.cov); al = .55 * isf + .86 * (1 - isf); tgtL = tl[0] - 2.5 * (1 - isf); dL = np.clip((tgtL - lo[..., 0]) * al, -10, 30); dab = (tl[1:] - lo[..., 1:]) * (.62 * isf + .85 * (1 - isf))[..., None]
        k = skin ** 1.3 * (1 - s.lips * .85); L[..., 0] += dL * k; L[..., 1:] += dab * k[..., None]; st = hair * isf * ss(-1, 1, s.pos[..., 2] / .02) * 0
        # a little life: cheeks, nose tip, ears and knuckles run slightly redder
        r = s.fw; red = sum(np.exp(-(((s.px - s.lm[i][0]) ** 2 + (s.py - s.lm[i][1]) ** 2) / (r * w) ** 2)) for i, w in ((50, .13), (280, .13), (4, .09))) * s.vis; b.red = red; L[..., 1] += 3.0 * np.clip(red, 0, 1) * skin; L[..., 0] -= .8 * np.clip(red, 0, 1) * skin
        L[..., 1] += .6 * s.lips
        if b.hairref is not None: L += (b.hairref - L) * (s.lips * .8)[..., None]
        if b.hairref is not None: L += (b.hairref - L) * (hair * ss(b.m['bones']['Head'][1] + .30 * s.hh, b.m['bones']['Head'][1] + .42 * s.hh, y))[..., None] * np.array([.75, 1, 1])
        if b.hairref is not None: lowb = (1 - skin ** 1.5) * s.head * (1 - s.lips) * (1 - s.eye) * (1 - ss(b.m['bones']['Head'][1] + .30 * s.hh, b.m['bones']['Head'][1] + .42 * s.hh, y)); L += (b.hairref - L) * lowb[..., None] * np.array([.5, .95, .95])
        # 2. beard repairs
        if c.get('beard'): b.beard(L, c['beard'])
        if b.key == 'tdavid':      # short grey sides printed near white, in blue blocks: one quiet salt and pepper
            hl, _ = b.lowfield(L, np.clip(s.hair, 0, 1), .012, 60); hl = fillr(b.raster(hl[b.weld]), s.cov); w = s.hair * np.maximum(ss(.24, .34, (y - b.m['bones']['Head'][1]) / s.hh), ss(.015, -.02, s.pos[..., 2])); t0 = np.minimum(hl[..., 0], 40 + (hl[..., 0] - 40) * .35); L[..., 0] += (t0 - hl[..., 0]) * w; L[..., 1] += (.8 - L[..., 1]) * w * .9; L[..., 2] += (3.2 - L[..., 2]) * w * .9
            # the corner of the hairline: skin and hair met in a hard zigzag; there they fade into each other. The forehead's scratches (in the normal picture) are calmed in normal()
            rel = (y - b.m['bones']['Head'][1]) / s.hh; tz = ss(.42, .50, rel) * (1 - ss(.80, .88, rel)) * ss(.055, .070, np.abs(s.pos[..., 0])) * ss(-.01, .015, s.pos[..., 2]) * s.head; hb, _ = b.lowfield(np.repeat(np.clip(s.hair, 0, 1)[..., None], 3, 2).astype('f4'), s.head.astype('f4'), .0075, 90, 120000); hb = np.clip(fillr(b.raster(hb[b.weld]), s.cov)[..., 0], 0, 1); band = 4 * hb * (1 - hb); fl, _ = b.lowfield(L, s.head.astype('f4'), .006, 60, 120000); fl = fillr(b.raster(fl[b.weld]), s.cov); hv = np.array([36., .8, 3.2]); tgt = tl * (1 - hb[..., None]) + hv * hb[..., None]; L += (tgt + (L - fl) * .6 - L) * (tz * band)[..., None]
            b.calm = fillr((ss(.50, .56, rel) * ss(.0, .03, s.pos[..., 2]) * s.skin).astype('f4'), s.cov)
        # 3. cloth: folds stay, broad baked shading goes, then the shirt's own colour
        cm = np.median(L[(cloth > .8) & (y < b.m['bones']['Neck'][1])], 0); clo, _ = b.lowfield(L, cloth, .035); clo = fillr(b.raster(clo[b.weld]), s.cov); hi = L[..., 0] - clo[..., 0]; mid = clo[..., 0] - cm[0]
        T = charseg.lab(hx(c['shirt'])[None, None])[0, 0] if c['shirt'] else cm; g = np.clip(T[0] / 45, .38, 1.15); N = L.copy(); N[..., 0] = T[0] + hi * g * .95 + mid * g * .22; N[..., 1:] = T[1:] * (N[..., :1] / max(T[0], 1)).clip(.5, 1.25) + (L[..., 1:] - clo[..., 1:]) * (.5 if c['shirt'] is None else .0)
        L += (N - L) * cloth[..., None]
        plo, _ = b.lowfield(L, s.pants, .035); plo = fillr(b.raster(plo[b.weld]), s.cov); pm = np.median(L[s.pants > .8], 0); L[..., 0] += (17 + (plo[..., 0] - pm[0]) * .3 - plo[..., 0]) * s.pants * .85 * (plo[..., 0] < 32)
        b.hgt = np.zeros((S, S), 'f4'); b.nail = np.zeros((S, S), 'f4')
        if key_is_mate(b.key): b.hands(L)
        ao = b.aomap; o = b.occ[..., None]; clean = tl * s.skin[..., None] + T * (1 - s.skin[..., None]); L += (clean - L) * o * .97
        # 4. seams, then crispness
        L = fillr(L, s.cov); L = b.seams(L); L = fillr(L, s.cov); x = L[..., 0]; amt = (.55 if b.lowres else .28); b.edge = ed = ss(.55, .95, blur(s.cov.astype('f4'), 1.2)); L[..., 0] = x + (x - blur(x, 1.6 if b.lowres else 1.1)) * amt * (1 - s.eye) * ed + (x - blur(x, 5)) * .10 * hair * ed
        if b.lowres:     # 1K originals: give back the fine grain the upscale cannot invent (skin mottling, single hairs along the local flow)
            n = rng.normal(size=(S, S)).astype('f4'); mott = blur(n, 1.0) * 3.4 + blur(n, 3) * 5; L[..., 0] += mott * .55 * skin; L[..., 1] += blur(rng.normal(size=(S, S)).astype('f4'), 4) * 9 * skin; L[..., 0] += b.flow(s.Lab[..., 0], n) * 3.2 * hair * ed
        L = tailor.tailor(b, L, ao, hx); L = fillr(L, s.cov); b.slivers(L)
        b.eyes(L)
        # 5. maps
        rgb = charseg.unlab(L); rgb = np.where(s.cov[..., None], rgb, 0); rgb *= (1 - .16 * (1 - ao) ** 1.0)[..., None]
        b.color = fill(rgb, s.cov); b.rough(ao); b.normal(); wk = b.curvature(); th = b.thickness(); b.mask = np.stack([skin, np.clip(b.raster(wk[b.weld]) / 80, 0, 1), np.exp(-b.raster(th[b.weld]) / .02) * skin], -1); b.mask = fill(b.mask, s.cov); return b
    def flow(b, x, n):
        """grain stretched along the hair direction found in the colour map"""
        g = blur(x.astype('f4'), 1.5); gx = cv2.Sobel(g, cv2.CV_32F, 1, 0); gy = cv2.Sobel(g, cv2.CV_32F, 0, 1); a, d, o = blur(gx * gx, 6), blur(gy * gy, 6), blur(gx * gy, 6); th = .5 * np.arctan2(2 * o, a - d) + np.pi / 2; dx, dy = np.cos(th).astype('f4'), np.sin(th).astype('f4'); Y, X = np.mgrid[0:S, 0:S].astype('f4'); acc = np.zeros_like(x)
        n = blur(n, .7) * 2.2
        for k in range(-7, 8): acc += cv2.remap(n, X + dx * k, Y + dy * k, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
        return acc / 15 * 3.2
    def corner(b, L):
        """the torn yellow nick beside the mouth corners in the source picture: filled with the stubble round it"""
        s = b.s; w = sum(np.exp(-(((s.px - s.lm[i][0] - o * s.fw * .012) ** 2 + (s.py - s.lm[i][1] - s.fw * .012) ** 2) / (s.fw * .030) ** 2) ** 2) for i, o in ((61, -1), (291, 1))) * s.vis * (1 - np.clip(s.poly(charseg.LIPS, 0, 1), 0, 1)); lo, _ = b.lowfield(L, np.clip(s.vis * (1 - s.lips) * (1 - w), 0, 1), .009, 80); lo = b.raster(lo[b.weld]); L += (lo + (L - lo) * .25 - L) * np.clip(w * 1.2, 0, 1)[..., None]; b.nick = np.clip(w, 0, 1)
    def beard(b, L, how):
        s = b.s; b.corner(L) if how == 'chin' else None; pt = lambda i: np.median(s.pos[s.disc(i, s.fw * .025)], 0); c0, l0 = pt(152), pt(17); fw3 = s.fw / s.scale; X, Y, Z = s.pos[..., 0], s.pos[..., 1], s.pos[..., 2]; zone = np.exp(-(((X - c0[0]) / (fw3 * .30)) ** 2 + ((Y - c0[1] - fw3 * .06) / (fw3 * .22)) ** 2) ** 2) * ss(c0[2] - .060, c0[2] - .030, Z) * (1 - ss(l0[1] - .002, l0[1] + .001, Y)); zone = zone.astype('f4') * (1 - s.lips)
        low = s.head & (s.pos[..., 1] < b.m['bones']['Head'][1] + .32 * s.hh); side = low & (s.hair > .8) & (zone < .15) & (s.pos[..., 2] > -.02); bt = np.median((b.hairref if b.hairref is not None else s.Lab0)[side], 0); lo, _ = b.lowfield(L, np.clip(s.hair + s.skin, 0, 1) * (1 - s.lips), .010, 60); lo = b.raster(lo[b.weld]); b.bt = bt
        if how == 'chin':     # the bleached patch on the chin goes back to his own beard brown, the same brown as the rest, single hairs kept
            w = zone * ss(bt[0] + 1, bt[0] + 8, lo[..., 0]) * np.maximum(s.hair, .85); tg = np.array([bt[0] + 1.5, bt[1], bt[2]]); D = L - lo; N = tg + D * [.6, .4, .4]; L += (N - L) * np.clip(w * 1.15, 0, .97)[..., None]; s.skin *= 1 - w * .6; s.hair = np.maximum(s.hair, w * .6)
        else:     # real salt and pepper: only the blue-white cast goes
            h = s.hair * ss(0, 1, 1); warm = np.array([0, 1.2, 5.0]); L[..., 1:] += (warm[1:] - L[..., 1:]) * (h * .55)[..., None] * (L[..., 2] < 4)[..., None]; w = zone * ss(48, 66, lo[..., 0]); tg = np.array([50, 3.5, 11]); L += ((tg + (L - lo) * .9) - L) * (w * .7)[..., None]
    def hands(b, L):
        """the four mates' source hands are bare mitts: nails, knuckle creases, tendons and finger-gap shade, placed from the finger bones"""
        s, m = b.s, b.m; B = m['bones']; names = m['names']; P = s.pos; g = np.exp
        for sd in ('Right', 'Left'):
            h = B[sd + 'Hand']; nf = [f for f in ('Index', 'Middle', 'Ring', 'Pinky') if sd + 'Hand' + f + '1' in B]; mid = np.mean([B[sd + 'Hand' + f + '1'] for f in nf], 0); ax = mid - h; ax /= np.linalg.norm(ax); lat = B[sd + 'Hand' + nf[0] + '1'] - B[sd + 'Hand' + nf[-1] + '1']; dor = np.cross(ax, lat); dor /= np.linalg.norm(dor); dor *= np.sign(dor @ np.array([-1 if sd == 'Right' else 1, .25, 0])) or 1
            for f in nf + ['Thumb']:
                J = [B[sd + 'Hand' + f + str(k)] for k in (1, 2, 3)]; own = np.isin(m['J'], [names.index(sd + 'Hand' + f + str(k)) for k in (1, 2, 3, 4) if sd + 'Hand' + f + str(k) in names]); wv = (m['W'] * own).sum(1); w = b.raster(wv); fv = m['P'][wv > .6]
                if len(fv) < 12: continue
                a3 = J[2] - J[1]; a3 /= np.linalg.norm(a3); tip = J[2] + a3 * ((fv - J[2]) @ a3).max(); q = w > .45; X = P[q]; Nn = s.nor[q]; dd = lat / np.linalg.norm(lat) if f != 'Thumb' else dor * .35 + lat / np.linalg.norm(lat) * .9
                d3 = dor if f != 'Thumb' else dd; d3 = d3 - a3 * (d3 @ a3); d3 /= np.linalg.norm(d3); sx = np.cross(a3, d3); Ld = np.linalg.norm(tip - J[2]); rv = fv[((fv - J[2]) @ a3 > .1 * Ld)]; rad = np.percentile(np.abs((rv - J[2]) @ sx), 88) if len(rv) > 5 else .006
                al = (X - J[2]) @ a3 / Ld; la = (X - J[2]) @ sx / rad; fc = ss(.12, .45, Nn @ d3); e = (np.abs((al - .70) / .27) ** 3.2 + np.abs(la / .70) ** 3.2); nl = (1 - ss(.86, 1.05, e)) * fc; rim = np.exp(-((e - 1.06) / .20) ** 2) * fc
                Lq = L[q]; hq = b.hgt[q]; Lq += (np.array([L[s.skin > .9][:, 0].mean() + 5, 13, 13]) - Lq) * (nl * .55)[:, None]; Lq[:, 0] += 5 * nl * ss(.90, .97, al) + 3 * nl * (1 - ss(.44, .54, al)); Lq[:, 0] -= 9 * rim; Lq[:, 1] += 3 * rim; hq += 1.5 * nl * (1 - .5 * la ** 2) - 1.6 * rim; b.nail[q] = np.maximum(b.nail[q], nl)
                for k, (j, wd) in enumerate(((J[1], 1.), (J[2], .8))):
                    ak = (J[1] - J[0]) if k == 0 else a3; ak = ak / np.linalg.norm(ak); t = (X - j) @ ak; dk = d3 - ak * (d3 @ ak); up = ss(.0, .5, Nn @ dk); pal = ss(.1, .5, -(Nn @ dk))
                    for o, a in ((-.0021, .7), (0, 1.), (.0021, .7)): c = np.exp(-((t - o - .0004 * np.sin(la * 5 + o * 900)) / .00065) ** 2) * a * wd; hq -= 1.25 * c * up; Lq[:, 0] -= 4.5 * c * up; Lq[:, 1] += 1.5 * c * up
                    c = np.exp(-(t / .0008) ** 2) * pal; hq -= 1.6 * c; Lq[:, 0] -= 6 * c; Lq[:, 1] += 3 * c; Lq[:, 1] += 3.2 * np.exp(-(t / .0045) ** 2) * up; hq += .9 * np.exp(-(t / .004) ** 2) * up
                L[q] = Lq; b.hgt[q] = hq
                if f != 'Thumb':      # knuckle and tendon on the back of the hand
                    q = (s.g[..., 2] > .5) & (s.skin > .5) & (s.nor @ dor > .15) & (np.sign(P[..., 0]) == (-1 if sd == 'Right' else 1)); X = P[q]; k1 = J[0]; v = k1 - (h + ax * .012); lv = np.linalg.norm(v); v = v / lv; t = np.clip((X - k1) @ v, -lv, 0); dist = np.linalg.norm((X - k1 - t[:, None] * v) - dor * ((X - k1 - t[:, None] * v) @ dor)[:, None], axis=1); r = np.linalg.norm(X - k1, axis=1)
                    kn = np.exp(-(r / .0062) ** 2); td = np.exp(-(dist / .0016) ** 2) * ss(-lv, -lv * .6, t) * (1 - kn); b.hgt[q] += 2.2 * kn + .45 * td; Lq = L[q]; Lq[:, 1] += 4 * kn; Lq[:, 0] -= 1.5 * kn - 1.0 * td; L[q] = Lq
        b.hgt = blur(b.hgt, .9)
    def trim(b, L, hexc, T):
        """team-shirt trim: a band round each sleeve and along the collar edge"""
        s = b.s; cl = s.cloth > .5; y = s.pos[..., 1]; arm = s.g[..., 3] > .5; at = getattr(s, 'armt', None); arm = arm & (np.abs(at) < .5) if at is not None else arm; ii = np.flatnonzero((s.skin > .8) & arm & s.cov); X = s.pos.reshape(-1, 3); o = np.zeros((S, S), 'f4')
        q = np.flatnonzero(cl & arm & s.cov); d, _ = cKDTree(X[ii][::7]).query(X[q], distance_upper_bound=.04, workers=2); o.reshape(-1)[q] = ss(.0052, .0062, d) * (1 - ss(.0118, .0128, d))
        nk = np.flatnonzero((s.skin > .8) & (s.g[..., 5] + s.g[..., 0] + s.g[..., 1] > .6) & (y < b.m['bones']['Head'][1] + .02)); q = np.flatnonzero(cl & ~arm & (y > b.m['bones']['Neck'][1] - .08)); 
        t = charseg.lab(hx(hexc)[None, None])[0, 0]; w = blur(fillr(o, s.cov), 1.0) * s.cloth; N = L.copy(); N[..., 0] = t[0] + (L[..., 0] - T[0]) * .9; N[..., 1:] = t[1:]; L += (N - L) * w[..., None]; b.trimw = w
    def eyes(b, L):
        s = b.s; b.eyeb = np.zeros((S, S), 'f4'); b.eyeN = np.zeros((S, S, 2), 'f4'); rng = np.random.default_rng(5)
        both = []
        for P, ci, rim in ((charseg.REYE, 468, range(469, 473)), (charseg.LEYE, 473, range(474, 478))):
            c = s.lm[ci]; r = np.mean([np.linalg.norm(s.lm[i] - c) for i in rim]); d = np.hypot(s.px - c[0], s.py - c[1]) / r; both.append(s.Lab[(s.poly(P, -1) > .6) & (d > .45) & (d < .85)])
        both = np.concatenate(both); iris = np.median(both, 0) if len(both) > 40 else np.array([22, 6, 10.]); b.iris0 = iris.copy(); iris = np.array(b.cfg.get('iris') or iris, 'f8')
        if not b.cfg.get('iris'):
            if iris[0] < 34: iris = np.array([max(iris[0] * .8, 15), 8., 12.])          # dark eyes are brown, not grey
            else: iris[1:] *= 1.5
        for P, ci, rim in ((charseg.REYE, 468, range(469, 473)), (charseg.LEYE, 473, range(474, 478))):
            m0 = s.poly(P, 0, 0); q = m0 > .02
            if q.sum() < 60: continue
            c = s.lm[ci]; r = np.mean([np.linalg.norm(s.lm[i] - c) for i in rim]) * .98; ey = s.lm[P]; w = np.ptp(ey[:, 0]); top = ey[1:8]; o = np.argsort(top[:, 0]); px, py = s.px[q], s.py[q]; dx, dy = (px - c[0]) / r, (py - c[1]) / r; d = np.hypot(dx, dy); an = np.arctan2(dy, dx)
            upper = np.interp(px, np.r_[ey[0, 0], top[o, 0], ey[8, 0]][np.argsort(np.r_[ey[0, 0], top[o, 0], ey[8, 0]])], np.r_[ey[0, 1], top[o, 1], ey[8, 1]][np.argsort(np.r_[ey[0, 0], top[o, 0], ey[8, 0]])]); lid = (py - upper) / r
            src = L[q]; it = iris.copy()
            sc = np.tile(np.array([69., 3.5, 6.0]), (len(px), 1)); xn = np.abs(px - ey[:, 0].mean()) / (w / 2); sc[:, 0] -= 16 * ss(.45, 1.05, xn); sc[:, 1] += 6 * ss(.6, 1.05, xn)
            fb = np.sin(an * 23 + 3 * np.sin(an * 5)) * .5 + np.sin(an * 41 + 1.7) * .35; ir = np.tile(it, (len(px), 1)); ir[:, 0] += 7 * fb * ss(.35, .55, d) * (1 - ss(.75, .95, d)) + 9 * ss(-.2, .9, dy) * (1 - ss(.7, .95, d)) - 15 * ss(.74, 1.0, d) + 5 * (1 - ss(.4, .62, d)); ir[:, 1:] *= (1 - .35 * ss(.74, 1, d))[:, None]
            pu = 1 - ss(.34, .43, d); ir = ir * (1 - pu[:, None]) + np.array([4, 0, 0]) * pu[:, None]; wi = 1 - ss(.93, 1.07, d); e = sc * (1 - wi[:, None]) + ir * wi[:, None]; e[:, 0] *= 1 - .60 * (1 - ss(-.05, .75, lid)); e[:, 0] -= 5 * (1 - ss(0, .3, (np.interp(px, *(lambda z: (z[:, 0], z[:, 1]))(ey[9:][np.argsort(ey[9:, 0])])) - py) / r))
            mm = s.poly(P, -max(.6, r * .06), max(.6, r * .07))[q]; bl = np.clip(mm * 1.05, 0, 1) * .9; L[q] = src + (e - src) * bl[:, None]; b.eyeb[q] = np.maximum(b.eyeb[q], np.clip(mm, 0, 1))
    def rough(b, ao):
        s = b.s; p = lambda i, w: np.exp(-(((s.px - s.lm[i][0]) ** 2 + (s.py - s.lm[i][1]) ** 2) / (s.fw * w) ** 2)) * s.vis; tz = np.clip(p(151, .20) + p(9, .12) + p(195, .09) + p(4, .08) + p(205, .06) * .4 + p(425, .06) * .4 + p(199, .09) * .7, 0, 1)
        r0 = b.rgh0 if b.rgh0 is not None else np.full((S, S), .6, 'f4'); det = np.clip(r0 - blur(r0, 14), -.2, .2) * (1 - b.occ) * (1 - .8 * getattr(b, 'calm', 0)); f = s.skin; r = np.full((S, S), .8, 'f4'); H = s.head
        r = r * (1 - f) + (.50 - .08 * tz) * f; r = r * (1 - s.hair) + .45 * s.hair; r = r * (1 - s.cloth) + .86 * s.cloth; r = r * (1 - s.pants) + .84 * s.pants; r = r * (1 - s.shoe) + .58 * s.shoe; r = r * (1 - s.lips) + .43 * s.lips
        r += det * (.40 * f + .45 * s.hair + .35 * s.cloth + .4 * s.shoe); cn = sum(np.exp(-(((s.px - s.lm[i][0]) ** 2 + (s.py - s.lm[i][1]) ** 2) / (s.fw * .045) ** 2) ** 2) for i in (61, 291)) * s.vis; r = r + (np.maximum(r, .6) - r) * np.clip(cn, 0, 1); r = r * (1 - b.nail) + .34 * b.nail; r = r * (1 - b.glossy) + .30 * b.glossy; r = np.clip(r, .3, .97); r = r * (1 - b.eyeb) + .08 * b.eyeb; b.orm = fill(np.stack([ao, r, b.eyeb], -1), s.cov)
    def normal(b):
        s = b.s; n = b.nrm0.copy(); n[..., :2] *= ((1 - b.occ) * (1 - .8 * getattr(b, 'calm', 0)))[..., None]; lx, ly = n[..., 0], n[..., 1]; rng = np.random.default_rng(11); w = lambda q: rng.normal(size=(S, S)).astype('f4')
        soft = b.eyeb[..., None]; 
        def grad(h): return cv2.Sobel(h, cv2.CV_32F, 1, 0) / 8, cv2.Sobel(h, cv2.CV_32F, 0, 1) / 8
        a = blur(w(0), 1.1); pore = -np.clip(a / a.std() - .7, 0, 3); fine = blur(w(0), 2.4); fine = fine / fine.std(); h = pore * .55 + fine * .22; gx, gy = grad(h.astype('f4')); amp = s.skin * (1 - s.lips) * (.55 + .5 * np.clip(b.red, 0, 1)) * (1 - s.eye) * .42
        p = .0052; X, Y, Z = s.pos[..., 0], s.pos[..., 1], s.pos[..., 2]; na = np.abs(s.nor); top = (na[..., 1] > na[..., 0]) & (na[..., 1] > na[..., 2]); u = np.where(top | (na[..., 2] > na[..., 0]), X, Z); Y = np.where(top, Z, Y); row = np.floor(Y / p * 2); wv = np.cos(2 * np.pi * (u / p + .5 * (row % 2))) * np.abs(np.sin(np.pi * Y / p * 2)); wv = fillr(np.where(s.cov, wv, 0).astype('f4'), s.cov); wx, wy = grad(wv); wx, wy = np.clip(wx, -.5, .5), np.clip(wy, -.5, .5); cw = np.clip(s.cloth + s.pants * .4, 0, 1) * .8
        hx_, hy_ = grad(fillr(b.hgt.astype('f4'), s.cov)); n[..., 0] = lx * (1 + .1 * s.hair) - np.clip(hx_, -.8, .8) * 1.3 - gx * amp - wx * cw * .22; n[..., 1] = ly * (1 + .1 * s.hair) + np.clip(hy_, -.8, .8) * 1.3 + gy * amp + wy * cw * .22
        n[..., :2] *= (1 - .35 * s.lips)[..., None]; n[..., :2] *= 1 - soft; cn = sum(np.exp(-(((s.px - s.lm[i][0]) ** 2 + (s.py - s.lm[i][1]) ** 2) / (s.fw * .045) ** 2) ** 2) for i in (61, 291)) * s.vis; n[..., :2] *= (1 - .92 * np.clip(cn, 0, 1))[..., None]; tilt = np.linalg.norm(n[..., :2], axis=2, keepdims=True); lim = (.95 - .43 * np.clip(s.skin + s.lips, 0, 1))[..., None]; n[..., :2] *= np.minimum(1, lim / np.maximum(tilt, 1e-6)); n[..., 2] = np.sqrt(np.clip(1 - (n[..., :2] ** 2).sum(2), .06, 1)); n /= np.linalg.norm(n, axis=2, keepdims=True); b.nrm = fill(n * .5 + .5, s.cov)
_c = {}
def _ao(P, I, Q, N, n=180, res=1024):
    import moderngl; C = gl.C; p = C.program(vertex_shader='#version 330\nin vec3 a;uniform mat3 R;uniform vec3 c;uniform float s;out float z;void main(){vec3 q=R*(a-c)*s;z=q.z;gl_Position=vec4(q.xy,-q.z*.5,1);}', fragment_shader='#version 330\nin float z;out float o;void main(){o=z;}')
    va = C.vertex_array(p, [(C.buffer(P.astype('f4').tobytes()), '3f', 'a')], C.buffer(I.astype('i4').tobytes())); t = C.texture((res, res), 1, dtype='f4'); fb = C.framebuffer([t], C.depth_renderbuffer((res, res))); c = (P.min(0) + P.max(0)) / 2; s = 1 / (np.linalg.norm(P - c, axis=1).max() * 1.02); ga = np.pi * (3 - 5 ** .5); occ = np.zeros(len(Q), 'f4'); tot = np.zeros(len(Q), 'f4'); Q = ((Q + N * .003 - c) * s).astype('f4'); N = N.astype('f4')
    for i in range(n):
        y = 1 - 2 * (i + .5) / n; r = np.sqrt(1 - y * y); a = ga * i; d = np.array([np.cos(a) * r, y, np.sin(a) * r], 'f4'); w = np.clip(N @ d, 0, None); R = gl._lookdir(d); fb.use(); fb.clear(-9, depth=1); C.enable(moderngl.DEPTH_TEST); p['R'].write(R.T.astype('f4').tobytes()); p['c'].value = tuple(c); p['s'].value = s; va.render(); z = np.frombuffer(t.read(), 'f4').reshape(res, res); R = R.astype('f4'); q = Q @ R.T
        ix = np.clip(((q[:, 0] + 1) / 2 * res).astype('i4'), 0, res - 1); iy = np.clip(((q[:, 1] + 1) / 2 * res).astype('i4'), 0, res - 1); occ += w * (z[iy, ix] <= q[:, 2] + .004); tot += w
    C.disable(moderngl.DEPTH_TEST); return np.clip(occ / np.maximum(tot, 1e-6), 0, 1)
