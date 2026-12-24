# Region masks for a Tripo figure in UV space: face landmarks projected through the front view, bone regions, trained colour models
import numpy as np, cv2, json, glb, gl
OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
REYE = [33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7]; LEYE = [263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249]
LIPS = [61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146]; LIPIN = [78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95]
RBROW = [70,63,105,66,107,55,65,52,53,46]; LBROW = [300,293,334,296,336,285,295,282,283,276]; NOSE = [168,193,245,188,174,217,126,142,97,2,326,371,355,437,399,412,465,417]
BALD = {'tgaz', 'tgraham', 'tscott'}
def lab(c): return cv2.cvtColor((np.asarray(c, 'f4') / 255 if c.dtype == np.uint8 else c.astype('f4')), cv2.COLOR_RGB2LAB)
_near = {}
def nearest(cov):
    k = hash(cov[::7, ::7].tobytes()); r = _near.get(k)
    if r is None:
        from scipy.ndimage import distance_transform_edt as edt
        d, ix = edt(~cov, return_indices=True); q = np.flatnonzero((~cov) & (d <= 5)); _near.clear(); r = _near[k] = (q, np.ravel_multi_index((ix[0].ravel()[q], ix[1].ravel()[q]), cov.shape))
    return r
def fillr(img, cov):
    """pull-push: colours or masks bled past the chart edges, so no filter ever mixes in the empty background"""
    one = img.ndim == 2; c = (img[..., None] if one else img).astype('f4') * cov[..., None]; w = cov.astype('f4'); lv = [(c, w)]
    while lv[-1][1].shape[0] > 4:
        c, w = lv[-1]; h = c.shape[0] // 2; C2 = c.reshape(h, 2, h, 2, -1).sum((1, 3)); W2 = w.reshape(h, 2, h, 2).sum((1, 3)); k = np.minimum(W2, 1); lv.append((C2 / np.maximum(W2, 1e-6)[..., None] * k[..., None], k))
    c, w = lv[-1]; cur = c / np.maximum(w, 1e-6)[..., None]
    for c, w in lv[-2::-1]: cur = c + np.repeat(np.repeat(cur, 2, 0), 2, 1) * (1 - w)[..., None]
    q, src = nearest(cov); f = cur.reshape(-1, cur.shape[-1]).copy(); f[q] = f[src]; cur = f.reshape(cur.shape)      # the first texels past an edge belong to the nearest chart, never to an average of its neighbours
    return cur[..., 0] if one else cur
def unlab(l): return np.clip(cv2.cvtColor(l.astype('f4'), cv2.COLOR_LAB2RGB), 0, 1)
class Seg:
    def __init__(s, k, m, col, lm, meta, S=2048):
        s.k, s.m, s.S = k, m, S; P, N, U, I = m['P'], m['N'], m['U'], m['I']
        nm = m['names']; grp = np.zeros((len(nm),), int)     # 0 torso 1 head 2 hand 3 arm 4 legs 5 neck 6 foot
        for i, n in enumerate(nm): grp[i] = 1 if n.startswith('Head') or 'Eye' in n else 5 if n == 'Neck' else 2 if 'Hand' in n else 3 if 'Arm' in n else 6 if ('Foot' in n or 'Toe' in n) else 4 if 'Leg' in n else 0
        G = np.zeros((len(P), 7)); [np.add.at(G, (np.arange(len(P)), grp[m['J'][:, j]]), m['W'][:, j]) for j in range(4)]; s.G = G
        A, s.cov = gl.uvbake(U, I, np.hstack([P, N, G]), S); s.pos, s.nor, s.g = A[..., :3], A[..., 3:6], A[..., 6:]; s.nor = s.nor / (np.linalg.norm(s.nor, axis=2, keepdims=True) + 1e-9)
        W, d, half, cy = meta['W'], meta['d'], meta['half'], meta['cy']; f = W / 2 * d / half; s.scale = f / d; s.meta = meta
        z = d - s.pos[..., 2]; s.px = W / 2 + s.pos[..., 0] * f / z; s.py = W / 2 - (s.pos[..., 1] - cy) * f / z; s.W = W
        # front depth map -> what the front view really sees
        V = P; zz = d - V[:, 2]; Q = np.stack([(W / 2 + V[:, 0] * f / zz) / W, (W / 2 - (V[:, 1] - cy) * f / zz) / W], 1); dm = s._depth(Q, V[:, 2], I, W)
        ix = np.clip(s.px.astype(int), 0, W - 1); iy = np.clip(s.py.astype(int), 0, W - 1); s.ix, s.iy = ix, iy; s.vis = s.cov & (s.nor[..., 2] > .05) & (s.pos[..., 2] > dm[iy, ix] - .012) & (s.px > 0) & (s.px < W) & (s.py > 0) & (s.py < W)
        s.lm = np.array(lm)[:, :2]; s.Lab = fillr(lab(col), s.cov); s.masks()
    @staticmethod
    def _depth(Q, z, I, W):
        import moderngl; C = gl.C; p = C.program(vertex_shader='#version 330\nin vec2 q;in float z;out float v;void main(){v=z;gl_Position=vec4(q*2.-1.,-z,1);}', fragment_shader='#version 330\nin float v;out float o;void main(){o=v;}')
        va = C.vertex_array(p, [(C.buffer(np.column_stack([Q, z]).astype('f4').tobytes()), '2f 1f', 'q', 'z')], C.buffer(I.astype('i4').tobytes())); t = C.texture((W, W), 1, dtype='f4'); fb = C.framebuffer([t], C.depth_renderbuffer((W, W))); fb.use(); fb.clear(-9, depth=1); C.enable(moderngl.DEPTH_TEST); va.render(); C.disable(moderngl.DEPTH_TEST); return np.frombuffer(t.read(), 'f4').reshape(W, W)
    def poly(s, idx, grow=0, blur=0):
        """polygon of landmarks drawn in the front view and looked up per texel (0..1)"""
        im = np.zeros((s.W * 2, s.W * 2), 'u1'); cv2.fillPoly(im, [np.round(s.lm[idx] * 2).astype('i4')], 255)
        if grow: r = int(abs(grow) * 2); e = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2); im = cv2.dilate(im, e) if grow > 0 else cv2.erode(im, e)
        im = im.astype('f4') / 255; im = cv2.GaussianBlur(im, (0, 0), blur * 2) if blur else im
        return cv2.remap(im, (s.px * 2).astype('f4'), (s.py * 2).astype('f4'), cv2.INTER_LINEAR) * s.vis
    def disc(s, i, r):
        c = s.lm[i]; return s.vis & ((s.px - c[0]) ** 2 + (s.py - c[1]) ** 2 < r * r)
    def masks(s):
        g = s.g; y = s.pos[..., 1]; hy = s.m['bones']['Head'][1]; hh = 1 - hy; s.hh = hh; s.hy = hy; fw = np.linalg.norm(s.lm[454] - s.lm[234]); s.fw = fw
        s.head = s.cov & (g[..., 1] + g[..., 5] > .5); s.eye = np.maximum(s.poly(REYE), s.poly(LEYE)); s.lips = np.clip(s.poly(LIPS) - s.poly(LIPIN) * 0, 0, 1); s.brow = np.maximum(s.poly(RBROW, 2), s.poly(LBROW, 2)); s.oval = s.poly(OVAL)
        seed = np.zeros_like(s.cov)
        for i in (50, 280, 205, 425, 117, 346, 151, 9, 108, 337, 4, 5, 195, 101, 330): seed |= s.disc(i, fw * .035)
        s.faceseed = seed & (s.eye < .1) & (s.brow < .1); L = s.Lab; hand = s.cov & (g[..., 2] > .8)
        c0 = np.median(L[s.faceseed], 0); ok = np.abs(L[hand][:, 1:] - c0[1:]).max(1) < 14; s.handtone = np.median(L[hand][ok] if ok.sum() > 500 else L[hand], 0)
        sk = np.concatenate([L[s.faceseed][::7], L[hand][ok][::23]]) if ok.sum() > 500 else L[s.faceseed][::5]
        z = s.pos[..., 2]
        if s.k in BALD: hs = s.head & (y > hy + .25 * hh) & (y < hy + .75 * hh) & (z < .01) & (np.linalg.norm((L - c0)[..., 1:], axis=2) > 5)
        else: hs = s.head & ((y > hy + .9 * hh) | ((z < -.35 * hh) & (y > hy + .5 * hh)))
        hr = L[hs][::11]; torso = s.cov & (g[..., 0] > .85) & (y < s.m['bones']['Spine1'][1] + .03 if 'Spine1' in s.m['bones'] else y < .45); cl = L[torso][::17]; s.hairtone = np.median(hr, 0); s.clothtone = np.median(cl, 0); s.skintone = np.median(sk, 0)
        def q(X, A, reg=(30, 8, 8)):
            mu = np.median(A, 0); D = A - mu; D = D[(np.abs(D) < np.array([28, 14, 16])).all(1)]; Cv = np.cov(D.T) + np.diag(reg); iv = np.linalg.inv(Cv); d = X - mu; return -.5 * np.einsum('...i,ij,...j->...', d, iv, d) - .5 * np.log(np.linalg.det(Cv))
        ls, lh, lc = q(L, sk), q(L, hr), q(L, cl); sgm = lambda a: 1 / (1 + np.exp(-np.clip(a, -40, 40)))
        inface = s.poly(OVAL, -int(fw * .04), 6); cr = np.hypot(L[..., 1], L[..., 2]) / max(np.hypot(c0[1], c0[2]), 1); inface = inface * (1 - s.brow) * np.clip((cr - .45) / .25, 0, 1)      # pale or grey hair on the chin is not skin
        ph = sgm((ls - lh) + 2.5 * inface); pc = sgm(ls - lc + .0); arm = g[..., 2] + g[..., 3]
        skin = np.where(s.head, ph, np.where(g[..., 4] + g[..., 6] > .5, 0, pc)); skin = np.where(g[..., 2] > .5, 1, skin); up = (g[..., 0] > .5) & (y < s.m['bones']['Neck'][1] - .06); skin[up] = 0
        skin = cv2.medianBlur((fillr(np.nan_to_num(skin), s.cov) * 255).clip(0, 255).astype('u1'), 5).astype('f4') / 255; s.skin = cv2.GaussianBlur(fillr(skin, s.cov), (0, 0), 1.2)
        s.skin = s.skin * (1 - s.eye); notsk = 1 - s.skin; s.cloth = notsk * fillr(((~s.head) & (g[..., 4] + g[..., 6] < .5)).astype('f4'), s.cov); s.pants = fillr((g[..., 4] > .5).astype('f4'), s.cov); s.shoe = fillr((g[..., 6] > .5).astype('f4'), s.cov); s.hair = fillr(s.head.astype('f4'), s.cov) * notsk * (1 - s.eye) * (1 - s.lips)
        s.sleeves()
    def sleeves(s):
        """one clean hem per sleeve: no skin specks inside it, no cloth specks past it"""
        B = s.m['bones']; s.hem = {}
        for sd in ('Right', 'Left'):
            a, e = B[sd + 'Arm'], B[sd + 'ForeArm']; ax = e - a; L = np.linalg.norm(ax); ax /= L; side = -1 if sd == 'Right' else 1; q = (s.g[..., 3] > .5) & (np.sign(s.pos[..., 0]) == side); t = ((s.pos[q] - a) @ ax) / L; sk = s.skin[q]; bins = np.linspace(-.6, 2.4, 61); ix = np.digitize(t, bins); f = np.array([sk[ix == i].mean() if (ix == i).sum() > 20 else np.nan for i in range(1, 61)]); c = (bins[1:] + bins[:-1]) / 2; ok = ~np.isnan(f); f, c = f[ok], c[ok]
            if len(f) < 8: continue
            f = np.convolve(np.pad(f, 1, 'edge'), [.25, .5, .25], 'valid'); up = [i for i in range(len(f) - 1) if f[i] < .5 <= f[i + 1] and c[i] > -.1]
            if not up: continue
            h = c[up[0]] + .025; s.hem[sd] = h; tol = .16; v = np.where(t < h - tol, 0, np.where(t > h + tol, 1, sk)); s.skin[q] = v; cl = s.cloth[q]; s.cloth[q] = np.where(t < h - tol, 1, np.where(t > h + tol, 0, cl)); s.armt = getattr(s, 'armt', np.full(s.cov.shape, 9.)); s.armt[q] = t - h
        s.skin = fillr(s.skin, s.cov); s.cloth = fillr(s.cloth, s.cov)
