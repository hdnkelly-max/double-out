# Shirt craft: panels, piping, stitching, buttons, crest and back print, all placed from the body in 3D (never from the texture layout)
import numpy as np, cv2, os, charseg, castkit
from PIL import Image
from scipy.spatial import cKDTree
DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../data/')
BTN = dict(hayden=(.635, [(154, 129), (150, 190)]), taroha=(.721, [(147, 137), (148, 183)]), tbenrobb=(.666, [(151, 124), (149, 168)]), tbigmal=(.686, [(153, 137), (153, 182)]), tblair=(.663, [(153, 125), (151, 166)]), tcody=(.666, [(150, 120), (148, 165)]), tdave=(.639, [(149, 99), (147, 145)]), tdavid=(.635, [(154, 126), (154, 170)]),
 tfallon=(.678, [(151, 114), (151, 155)]), tgaz=(.686, [(151, 147), (151, 190)]), tgene=(.663, [(152, 122), (149, 167)]), tgraham=(.709, [(156, 137), (156, 196)]), thaupai=(.670, [(149, 112), (149, 160)]), thone=(.670, [(147, 129), (147, 174)]), tjonny=(.663, [(149, 91), (150, 138)]), tjosh=(.674, [(148, 116), (148, 161)]), tkane=(.682, [(146, 124), (145, 175)]), tkayden=(.663, [(150, 115), (147, 161)]),
 tlee=(.635, [(136, 197)]), tmaree=(.706, [(151, 153), (150, 197)]), tmatt=(.666, [(147, 117), (147, 162)]), tpete=(.678, [(147, 112), (148, 160)]), tpita=(.709, [(151, 142), (149, 182)]), tpriya=(.674, [(157, 87), (155, 139)]), trangi=(.682, [(146, 114), (144, 157)]), tscott=(.666, [(149, 98), (148, 140)]), tshazza=(.655, [(153, 102), (150, 145)]), ttama=(.651, [(150, 108), (147, 160)]), ttane=(.666, [(150, 106), (150, 155)]))
# kit cut per figure: (cut, second colour). The mates stay plain and dark
CUT = dict(tbigmal=('sides', '#141b22'), tshazza=('sides', '#4a1229'), tpete=('hoop', '#e9dcc0'), tdave=('plain', None), tgaz=('sides', '#0f3a1c'), ttama=('yoke', '#4b0e16'), tbenrobb=('sides', '#142242'), thaupai=('hoop', '#0f1518'), tkayden=('yoke', '#c3bd3e'), tjonny=('sides', '#17181c'), thone=('pin', '#ead9b8'), tblair=('yoke', '#4e1413'), tpita=('sides', '#4d0d13'), tscott=('pin', '#b9c0c8'), trangi=('hoop', '#e6b9a0'), tjosh=('yoke', '#f2f2ee'), tcody=('sides', '#2f361a'), tkane=('hoop', '#f2f2ee'), tfallon=('sides', '#134a66'), tmaree=('pin', '#efe9da'), tmatt=('hoop', '#e3c26a'), taroha=('sides', '#123f42'), tgraham=('yoke', '#4a1b22'), ttane=('sides', '#5c2a12'), tpriya=('yoke', '#2c2150'))
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def band(x, c, w, f=.0006): return ss(-w - f, -w + f, x - c) * (1 - ss(w - f, w + f, x - c))
def over(L, lab, w): L += (lab - L) * w[..., None]
def edgewear(b):
    """signed convexity per vertex: + on ridges and garment edges, - in creases"""
    import scipy.sparse as sp
    I = b.weld[b.m['I']]; e = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); d = b.wp[e[:, 0]] - b.wp[e[:, 1]]; l = np.linalg.norm(d, axis=1) + 1e-9; c = np.bincount(e[:, 0], (d * b.wn[e[:, 0]]).sum(1) / l ** 1.0, b.nw) / np.maximum(np.bincount(e[:, 0], minlength=b.nw), 1); return c
def tailor(b, L, ao, hx):
    s = b.s; X, Y, Z = s.pos[..., 0], s.pos[..., 1], s.pos[..., 2]; N = s.nor; cl = s.cloth; B = b.m['bones']; neck = B['Neck'][1]; g = s.g; torso = cl * (g[..., 3] < .5); P = s.pos.reshape(-1, 3); S = L.shape[0]; H = b.hgt; c = b.cfg; lab = lambda h: charseg.lab(hx(h)[None, None])[0, 0].astype('f4'); base = lab(c['shirt']) if c['shirt'] else np.median(L[cl > .8], 0); trim = lab(c['trim']) if c.get('trim') else base * [1, 1, 1] + [13, 0, 0]
    hi = L[..., 0] - charseg.fillr(cv2.GaussianBlur(charseg.fillr(L[..., 0], s.cov), (0, 0), 14), s.cov); shade = np.clip(hi, -14, 10); ink = lambda col, w, k=.7: over(L, np.stack([col[0] + shade * k, np.full_like(X, col[1]), np.full_like(X, col[2])], -1), w); stitch = lambda u: .5 + .5 * np.sign(np.sin(u * 2 * np.pi / .0044)); b.glossy = np.zeros((S, S), 'f4'); far = lambda sel, q, lim: _near(P, sel, q, lim, S)
    # a rival wears the shirt of his portrait (castkit: the same drawing, placed in 3D), with this figure's own folds on it
    if b.kit:
        warm = g[..., 2] + g[..., 3]; tz = (cl > .8) & s.cov & (warm < .25) & (Y > .50) & (Y < .60); K = castkit.kit(b.key, X, -Z, Y, warm, np.percentile(np.abs(X[tz]), 97), neck, 1.); K = np.clip(K, 0, 1); K = np.where(K <= .0031308, K * 12.92, 1.055 * np.maximum(K, 1e-6) ** (1 / 2.4) - .055); K = charseg.lab(K.astype('f4')); sh = (L[..., 0] - base[0]) * np.clip(K[..., 0] / 45, .45, 1.15) / np.clip(base[0] / 45, .38, 1.15); K[..., 0] = np.clip(K[..., 0] + sh, 3, 97); K = charseg.fillr(np.where(s.cov[..., None], K, 0), s.cov); L += (K - L) * cl[..., None]
    dl = 12 if base[0] < 45 else -14; thread = lambda w: L.__setitem__((..., 0), L[..., 0] + np.where(L[..., 0] < 45, 11, -13) * w) if b.kit else ink(np.array([base[0] + dl, base[1] * .8, base[2] * .8]), w, .3)
    # panels
    cut, sec = ('plain', None) if b.kit else CUT.get(b.key, ('plain', None)); lo = Y[(cl > .8) & (g[..., 3] < .3)].min(); hiy = neck - .035; ay = B['RightArm'][1]; crest_y = neck - .098; piping = None
    t0 = (torso > .8) & s.cov; zc = (np.percentile(Z[t0], 4) + np.percentile(Z[t0], 96)) / 2; wx, wz = np.percentile(np.abs(X[t0]), 92), (np.percentile(Z[t0], 96) - np.percentile(Z[t0], 4)) / 2; az = np.degrees(np.arctan2(np.abs(X) / wx, (Z - zc) / wz)); v = np.clip((Y - lo) / max(ay - .05 - lo, .05), 0, 1)
    if cut == 'sides': f = (24 - 13 * np.sin(np.pi * np.clip(v * .9 + .05, 0, 1))) - np.abs(az - 92); low = 1 - ss(ay - .050, ay - .046, Y); w = ss(-.5, .5, f) * torso * low; ink(lab(sec), w); piping = band(f, 0, 1.0, .35) * torso * low
    if cut == 'yoke': f = Y - np.where(Z > zc, ay - .004 - .040 * np.clip(np.abs(X) / .12, 0, 1.2), neck - .052) ; w = ss(-.0006, .0006, f) * np.maximum(torso, cl * (g[..., 3] > .4) * 0) ; ink(lab(sec), w); piping = band(f, 0, .0016) * torso; crest_y = neck - .112
    if cut == 'hoop': y0 = neck - .165; w = np.clip(band(Y, y0, .016) + band(Y, y0 - .026, .0035), 0, 1) * torso; ink(lab(sec), w)
    if cut == 'pin': w = band(np.mod(X + .009, .018) - .009, 0, .00075, .0005) * torso * (np.abs(N[..., 2]) > .35); ink(lab(sec), w * .85); crest_y = neck - .10
    if piping is not None and c.get('trim'): ink(trim, np.clip(piping, 0, 1)); H += piping * .8
    # bottom hem and cuffs: groove and twin needle
    ps = np.flatnonzero((s.pants > .7) & s.cov & (g[..., 6] < .3)); hq = np.flatnonzero((torso > .5) & s.cov & (Y < B['Hips'][1] + .10)); d = far(ps, hq, .05); arc = np.arctan2(X, Z) * .13; st = stitch(arc); H -= band(d, .0118, .0007) * 1.6 * torso; 
    for q in (.0098, .0138): w = band(d, q, .00055, .0004) * st * torso; H += w * 1.3; thread(w * .75)
    at = getattr(s, 'armt', np.full((S, S), 9.)); sk = np.flatnonzero((s.skin > .8) & (np.abs(at) < .5) & s.cov); cq = np.flatnonzero((cl > .5) & (at < .1) & (at > -.36) & s.cov); d = far(sk, cq, .04); La = np.linalg.norm(B['RightForeArm'] - B['RightArm']); d = np.where((b.occA > .5) & (at < .012) & (g[..., 3] > .85), np.maximum(-at * La, 0) + .0003, np.where(b.occ > .5, 9., d)); b.cuffd = d; clear = np.maximum(ss(.24, .46, ao), b.occA)
    if c.get('trim'): w = ss(.0052, .0060, d) * (1 - ss(.0118, .0126, d)) * cl * clear; ink(trim, w); H += (band(d, .0056, .0006) + band(d, .0122, .0006)) * -1.2 * cl
    u = np.zeros((S, S)); 
    for sd in ('Right', 'Left'):
        a = B[sd + 'Arm']; ax = B[sd + 'ForeArm'] - a; ax /= np.linalg.norm(ax); r = s.pos - a; e1 = np.cross(ax, [0, 0, 1]); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1); sel = np.sign(X) == (-1 if sd == 'Right' else 1); u[sel] = (np.arctan2(r @ e2, r @ e1) * .05)[sel]
        if b.key in ('hayden', 'tdavid', 'tlee', 'tgene'):      # the mates' source has no armhole seam
            xs = abs(a[0]) - .006 + .010 * np.clip((ay - Y) / .05, -.5, 1) ** 2; t = np.abs(X) - xs; q = cl * sel * ss(ay - .062, ay - .050, Y) * (np.abs(N[..., 0]) < .93); w = band(t, 0, .0008) * q; H -= w * 2.0; L[..., 0] -= 2.5 * w; w = band(t, -.0034, .0005, .0004) * q * stitch(Y); H += w * 1.1; ink(np.array([base[0] + 11, 0, 0]), w * .6, .3)
    w = band(d, .0155, .00055, .0004) * stitch(u) * cl * clear; H += w * 1.3; thread(w * .75)
    # collar: the free edge carries a line of piping, the fold a crease
    k = b.raster(np.clip(edgewear(b)[b.weld] * 900, -4, 4)) if False else b.raster(edgewear(b)[b.weld]); col = cl * (g[..., 3] < .6) * ss(neck - .055, neck - .045, Y) * (np.hypot(X, Z - B['Neck'][2]) < .115); ref = np.percentile(k[(col > .5) & s.cov], 88) if ((col > .5) & s.cov).sum() > 500 else 1; w = ss(ref, ref * 1.6 + 1e-6, k) * col; L[..., 0] += 5 * w; b.collar = w
    # buttons: pearl discs with a dished face, four holes and a thread
    top, pts = BTN[b.key]; bc = lab('#d9d4c8') if base[0] < 50 or c.get('trim') is None else lab('#efe9dc'); bc = lab('#55585e') if c.get('trim') is None else bc
    for px, py in pts:
        x0, y0 = (px - 150) * .0005 * .96, top - py * .0005; r = np.hypot(X - x0, Y - y0); f = (N[..., 2] > .25) & (Z > 0) & (cl > .3); R = .0048; w = (1 - ss(R - .0004, R + .0004, r)) * f; L[..., 0] -= 9 * (1 - ss(R, R + .0022, r)) * f * (1 - w); H[...] = H * (1 - (1 - ss(R, R + .001, r)) * f); ink(bc, w, .15); H += (3.2 * w - 1.7 * (1 - ss(R * .55, R * .75, r)) * w)
        for a in (.8, 2.37, 3.94, 5.5): h = (1 - ss(.0005, .0009, np.hypot(X - x0 - .0013 * np.cos(a), Y - y0 - .0013 * np.sin(a)))) * f; L[..., 0] -= 34 * h; H -= 1.5 * h
        b.glossy = np.maximum(b.glossy, w)
    # crest over the heart, wordmark across the back: satin stitch
    def embroider(img, x0, y0, wid, back, patch=None, r=1.):
        nonlocal H
        im = np.asarray(Image.open(DATA + img).convert('RGBA')).astype('f4') / 255; a = im[..., 3]; bb = np.argwhere(a > .1); im = im[bb[:, 0].min():bb[:, 0].max() + 1, bb[:, 1].min():bb[:, 1].max() + 1]; h, wd = im.shape[:2]; k = wd / wid; xs = -X if back else X; uu = (xs - x0) * k + wd / 2; vv = h / 2 - (Y - y0) * k; f = (N[..., 2] < -.2 if back else N[..., 2] > .2) & (cl > .5) & (Z < 0 if back else Z > 0); fil = im[..., :3] * im[..., 3:] + im[..., 3:4] * 0; sg = max(k / (S * .9), .5) * .6; q = cv2.GaussianBlur(np.dstack([fil, im[..., 3]]), (0, 0), sg) if sg > .4 else np.dstack([fil, im[..., 3]]); smp = cv2.remap(q, uu.astype('f4'), vv.astype('f4'), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0); al = smp[..., 3] * f
        if patch is not None: dx, dy = np.abs(xs - x0), np.abs(Y - y0); hw = wid * .72; e = np.hypot(np.maximum(dx - hw * .55, 0), np.maximum(dy - hw * .55, 0)) - hw * .45; w = (1 - ss(-.0005, .0005, e)) * f; ink(patch, w, .2); rim = band(e, -.0012, .0007) * f; ink(lab('#F4E6C8'), rim * .9, .1); H[...] = H * (1 - w) + w * 1.6 + rim * 1.0
        rgb = np.where(al[..., None] > .02, smp[..., :3] / np.maximum(smp[..., 3:], .02), 0); lb = charseg.lab(np.clip(rgb, 0, 1).astype('f4')); th = np.sin((xs + Y * .35) * 2 * np.pi / .0016); lb[..., 0] += th * 3 + shade * .4; over(L, lb, al); H += al * (1.5 + .35 * th)
    crest_x = .052 * (np.percentile(np.abs(X[(torso > .8) & (np.abs(Y - crest_y) < .01) & (Z > 0)]), 95) / .095 if ((torso > .8) & (np.abs(Y - crest_y) < .01)).sum() > 200 else 1); dark = base[0] < 26 and abs(base[1]) < 8
    if not b.kit: embroider('crest.png', crest_x, crest_y, .024, False, None if dark else lab('#0E1413'))
    if b.key not in ('tfallon', 'trangi', 'tdave', 'tpriya', 'tblair'): embroider('word_dark.png', 0, neck - (.108 if cut == 'yoke' else .085), .115, True, None)
    b.hgt = H; return L
def _near(P, src, q, lim, S):
    o = np.full(S * S, 9.)
    if len(src) and len(q): d, _ = cKDTree(P[src][::max(1, len(src) // 60000)]).query(P[q], distance_upper_bound=lim, workers=2); o[q] = np.minimum(d, 9)
    return o.reshape(S, S)
