"""Parametric dart: machined barrel (every grip is cut into the mesh), point, stem, printed flights. 1 unit = 1 cm, specs in mm. Axis +X, tip at -X."""
from proplib import *
MET = dict(  # name: (linear base, metallic, roughness, coat)
  tung=((.60, .585, .56), 1, .24, 0), dark=((.20, .20, .205), 1, .30, 0), black=((.030, .031, .035), 1, .30, .55), onyx=((.018, .019, .022), 1, .36, .35), brass=((.89, .65, .30), 1, .23, 0), gold=((1.0, .73, .29), 1, .18, 0),
  copper=((.83, .42, .24), 1, .24, 0), bronze=((.42, .21, .07), 1, .32, .2), blue=((.030, .13, .50), 1, .24, .5), ice=((.33, .60, .82), 1, .20, .3), slate=((.10, .17, .22), 1, .28, .4), teal=((.02, .30, .32), 1, .24, .5),
  red=((.55, .012, .018), 1, .26, .6), purple=((.17, .035, .38), 1, .25, .5), orange=((.86, .20, .025), 1, .28, .5), cream=((.75, .66, .46), 0, .38, .3), white=((.80, .80, .78), 0, .35, .3), steel=((.68, .69, .70), 1, .16, 0), rough=((.30, .295, .285), 1, .5, 0),
  pblack=((.010, .010, .011), 0, .42, 0), pred=((.52, .010, .016), 0, .35, .3), pyellow=((.85, .62, .015), 0, .4, .2), pgreen=((.02, .42, .09), 0, .4, .2), porange=((.86, .20, .02), 0, .4, .2), pblue=((.02, .12, .55), 0, .4, .2), ppurple=((.20, .04, .45), 0, .4, .2), pwhite=((.8, .8, .78), 0, .4, .1), pteal=((.02, .42, .42), 0, .4, .2), vial=((.45, .80, .05), 0, .08, 1))
FAT = 1.0       # real diameters: tungsten slim (6.2 to 7 mm), brass fat
def M4(n): return MET[n] if isinstance(n, str) else n

DEEP = dict(tung='rough', brass='dbrass', gold='dgold', copper='dcopper', black='dblack', onyx='dblack', orange='dorange', teal='dteal', red='pblack', ice='blue', slate='dblack')
for _k, _v in dict(dbrass=((.22, .11, .03), 1, .5, 0), dgold=((.34, .17, .03), 1, .45, 0), dcopper=((.22, .08, .03), 1, .5, 0), dblack=((.006, .006, .007), .6, .5, 0), dorange=((.22, .04, .005), .8, .5, 0), dteal=((.004, .06, .07), 1, .4, 0)).items(): MET[_k] = _v

def cuts(g, X, A, R, L):
    """depth (mm) and paint mask for one grip zone. X mm from the front, A angle 0..1, R radius mm"""
    ty, lo, hi = g[0], g[1] * L, g[2] * L; o = g[3] if len(g) > 3 else {}; d = o.get('d', .22); w = o.get('w', .8); p = o.get('p', 1.6); m = o.get('m', 12)
    U = X - lo; n = max(1, round((hi - lo) / p)); p = (hi - lo) / n; f = (U / p) % 1.; s = .10 / p; inside = (X >= lo) & (X <= hi); D = np.zeros_like(X)
    if ty == 'ring': k = w / p / 2; D = 1 - sstep(k - s, k + s, np.abs(f - .5))
    elif ty == 'micro': D = 1 - np.abs(f - .5) * 2; D = D ** 1.2
    elif ty == 'butt': D = np.where(f < .16, sstep(0, .16, f), 1 - sstep(.16, 1, f) ** .75)          # steep face then long ramp: razor / shark
    elif ty == 'shark': D = np.where(f < .8, (f / .8) ** 1.1, 1 - sstep(.8, 1, f))
    elif ty == 'scallop': D = .5 - .5 * np.cos(2 * np.pi * f); D = D ** 1.6
    elif ty == 'knurl':
        q = U / p; a = np.abs(((q + A * m) % 1.) - .5) * 2; b = np.abs(((q - A * m) % 1.) - .5) * 2; k = o.get('k', .34); D = np.maximum(sstep(1 - k, 1, a), sstep(1 - k, 1, b))
    elif ty == 'pixel':
        k = o.get('k', .30); g1 = 1 - sstep(k - s, k + s, np.abs(f - .5) * 2 * .999); g1 = sstep(1 - k - s, 1 - k + s, np.abs(f - .5) * 2); fa = np.abs(((A * m) % 1.) - .5) * 2; sa = .10 / (2 * np.pi * R.mean() / m); g2 = sstep(1 - k - sa, 1 - k + sa, fa); D = np.maximum(g1, g2)
    elif ty == 'dots':
        row = np.floor(U / p); fa = ((A * m + (row % 2) * .5) % 1.) - .5; pa = 2 * np.pi * R / m; rr = np.hypot((f - .5) * p, fa * pa); q = o.get('r', .45); D = np.clip(1 - (rr / q) ** 2, 0, 1) ** .6
    elif ty == 'axial': fa = np.abs(((A * m) % 1.) - .5) * 2; k = o.get('k', .4); D = (1 - sstep(k - .08, k + .08, fa)) * sstep(0, 1.2, U) * sstep(0, 1.2, hi - X)
    elif ty == 'helix': f = ((U / p) + A) % 1.; k = w / p / 2; D = 1 - sstep(k - s, k + s, np.abs(f - .5))
    elif ty == 'hammer':
        rs = np.random.RandomState(7); N = 150; cx = rs.rand(N) * (hi - lo); ca = rs.rand(N); D = np.zeros_like(X)
        for i in range(N):
            da = np.abs(A - ca[i]); da = np.minimum(da, 1 - da) * 2 * np.pi * R; rr = np.hypot(U - cx[i], da); D = np.maximum(D, np.clip(1 - (rr / (1.1 + .9 * rs.rand())) ** 2, 0, 1))
    D = np.where(inside, D, 0) * sstep(0, .25, U) * sstep(0, .25, hi - X); return D * d, D
def profile(kind, t, R, L, ns=('cone', 8)):
    X = t * L; r = np.full_like(t, 1.)
    if kind == 'torpedo': r = .84 + .16 * np.exp(-((t - .36) / .34) ** 2) - .05 * t
    elif kind == 'bomb': r = .82 + .18 * np.exp(-((t - .42) / .30) ** 2)
    elif kind == 'front': r = 1.0 - .20 * sstep(.3, 1, t)
    elif kind == 'bulge': r = .86 + .14 * np.exp(-((t - .30) / .22) ** 2) + .03 * np.exp(-((t - .85) / .1) ** 2)
    elif kind == 'hour': r = .9 + .10 * np.abs(2 * t - 1) ** 1.6
    # the nose tells one barrel from another: a long machined cone, a stepped cone, a bullet or a rounded shoulder
    nk, nose = ns; r = r * R; e0 = 1.42; k = np.clip(X / nose, 0, 1)
    f = {'cone': 1 - (1 - k) ** 1.35, 'long': k ** .92, 'step': np.where(k < .62, k / .62 * .74, np.where(k < .74, .74, .74 + (k - .74) / .26 * .26)), 'bullet': np.sqrt(1 - (1 - k) ** 2), 'round': (1 - (1 - k) ** 2.6)}[nk]
    r = np.where(X < nose, e0 + (r - e0) * f, r)
    tail = 3.2; y = np.clip((L - X) / tail, 0, 1); r = np.where(L - X < tail, 2.5 + (r - 2.5) * np.sqrt(1 - (1 - y) ** 2), r); return r

def grids(sp, nt, na):
    L, R = sp['L'], sp['D'] / 2 * FAT; t = np.linspace(0, 1, nt); a = np.arange(na) / na; T, A = np.meshgrid(t, a, indexing='ij'); X = T * L
    r = np.repeat(profile(sp.get('shape', 'straight'), t, R, L, sp.get('nose', ('cone', 8)))[:, None], na, 1); base = M4(sp['base']); C = np.ones((nt, na, 4)); C[..., :3] = base[0]; Q = np.ones((nt, na, 4)); Q[..., 0], Q[..., 1], Q[..., 2] = base[1], base[2], base[3]
    def lay(k, m): m = M4(m); k = k[..., None]; C[..., :3] = C[..., :3] * (1 - k) + np.array(m[0]) * k; Q[..., :3] = Q[..., :3] * (1 - k) + np.array(m[1:4]) * k
    for lo, hi, m in sp.get('reg', []): lay(sstep(lo * L - .05, lo * L + .05, X) * (1 - sstep(hi * L - .05, hi * L + .05, X)), m)
    dep = np.zeros_like(X)
    for g in sp['g']:
        d, k = cuts(g, X, A, r, L); dep = np.maximum(dep, d); fill = (g[3] if len(g) > 3 else {}).get('fill', sp.get('fill', DEEP.get(sp['base'])))
        if fill: lay(sstep(.30, .75, k), fill)
    if sp.get('vial'):
        lo, hi = sp['vial']; k = sstep(lo * L - .1, lo * L + .1, X) * (1 - sstep(hi * L - .1, hi * L + .1, X)); dep = np.maximum(dep, k * 1.2); lay(k, 'vial')
    # narrow turned lines that separate the zones, as on every real barrel
    for x0 in sp.get('lines', []): k = 1 - sstep(.10, .20, np.abs(X - x0 * L)); dep = np.maximum(dep, k * .16); lay(k, sp.get('linec', 'pblack'))
    if sp.get('txt'):
        for tx, f, lo, hi, col, *ang in sp['txt']:
            pw = int((hi - lo) * L * 40); circ = 2 * np.pi * R; ph = int(circ * 40); im = Image.new('L', (pw, ph), 0); d = ImageDraw.Draw(im); s = 10
            while True:
                b = d.textbbox((0, 0), tx, font=font(f, s))
                if b[2] - b[0] > pw * .94 or b[3] - b[1] > ph * .27: break
                s += 2
            d.text((pw / 2, ph / 2), tx, font=font(f, s), fill=255, anchor='mm'); I = np.asarray(im.filter(ImageFilter.GaussianBlur(.7))).astype(float) / 255
            u = (X / L - lo) / (hi - lo) * pw; v = ((A + (ang[0] if ang else 0) + .5) % 1.) * ph; ok = (u >= 0) & (u < pw - 1); k = I[np.clip(v, 0, ph - 1).astype(int), np.clip(u, 0, pw - 1).astype(int)] * ok; lay(k, col); dep = np.maximum(dep, k * .03)
    return X, A, r, dep, C, Q
def barrel(sp):
    L, R = sp['L'], sp['D'] / 2 * FAT; nt, na = (620, 220) if PREV else (int(L / .031), 600); X, A, r, dep, C, Q = grids(sp, nt, na); base = M4(sp['base'])
    r = r - dep; ang = A * 2 * np.pi; P = np.stack([X - L / 2, -r * np.sin(ang) * -1, r * np.cos(ang)], -1) / 10
    # A = 0 faces +Z (roll later), text runs tip to tail and reads the right way round from outside
    P[..., 1] = -r * np.sin(ang) / 10
    ob = grid_mesh('barrel', P, True, attrs={'Col': C, 'Par': Q}); m = mat('barrel', aniso=.45); nt_ = m.node_tree; N = nt_.nodes; b = bs(m)
    c1 = N.new('ShaderNodeVertexColor'); c1.layer_name = 'Col'; c2 = N.new('ShaderNodeVertexColor'); c2.layer_name = 'Par'; sx = N.new('ShaderNodeSeparateColor'); nt_.links.new(c1.outputs[0], b.inputs['Base Color']); nt_.links.new(c2.outputs[0], sx.inputs[0]); nt_.links.new(sx.outputs[0], b.inputs['Metallic']); tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, .05, .05); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 60; nz.inputs['Detail'].default_value = 6; n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 1.6; ad = N.new('ShaderNodeMath'); ad.operation = 'ADD'; mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .7; mr.inputs[2].default_value = 1.3; mr.inputs[3].default_value = -.07; mr.inputs[4].default_value = .09; a2 = N.new('ShaderNodeMath'); a2.operation = 'ADD'; a2.use_clamp = True
    nt_.links.new(tc.outputs['Object'], mp.inputs[0]); nt_.links.new(mp.outputs[0], nz.inputs['Vector']); nt_.links.new(tc.outputs['Object'], n2.inputs['Vector']); nt_.links.new(nz.outputs[0], ad.inputs[0]); nt_.links.new(n2.outputs[0], ad.inputs[1]); nt_.links.new(ad.outputs[0], mr.inputs[0]); nt_.links.new(sx.outputs[1], a2.inputs[0]); nt_.links.new(mr.outputs[0], a2.inputs[1]); nt_.links.new(a2.outputs[0], b.inputs['Roughness']); nt_.links.new(sx.outputs[2], b.inputs['Coat Weight']); b.inputs['Coat Roughness'].default_value = .12
    tg = N.new('ShaderNodeTangent'); tg.direction_type = 'RADIAL'; tg.axis = 'X'; nt_.links.new(tg.outputs[0], b.inputs['Tangent'])
    bump(m, (1, .012, .012), 150, .22, .004, 5); bump(m, (1, .03, .03), 38, .12, .004, 3); bump(m, (1, 1, 1), 55, .05, .003, 5); setm(ob, m); out = [ob]
    # end faces
    r1 = r[0].min() / 10; out.append(setm(lathe_x('nose', [(-L / 20 - .0005, .001), (-L / 20 - .0005, r1 + .002)], 48), mat('n', (.35, .34, .33), 1, .35))); r2 = r[-1].min() / 10
    out.append(setm(lathe_x('tail', rounded([(L / 20 - .01, r2 + .003), (L / 20 + .008, r2 - .01), (L / 20 + .008, .12)], .006), 64), mat('tl', base[0], base[1], base[2])))
    if sp.get('vial'):
        lo, hi = sp['vial']; x0, x1 = lo * L / 10 - L / 20, hi * L / 10 - L / 20; rv = R / 10 * .985
        out.append(setm(lathe_x('vial', rounded([(x0, rv * .8), (x0 + .02, rv), (x1 - .02, rv), (x1, rv * .8)], .03), 96), mat('vial', (.50, .86, .06), 0, .05, trans=.75, ior=1.4, coat=1, **{'Emission Color': (.45, .9, .05, 1), 'Emission Strength': .12})))
        xc = (x0 + x1) / 2
        for q in (-.13, .13): out.append(setm(lathe_x('hl', [(xc + q - .012, rv * .9), (xc + q - .012, rv * 1.004), (xc + q + .012, rv * 1.004), (xc + q + .012, rv * .9)], 64), mat('hl', (.01, .01, .01), 0, .3)))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1); o = bpy.context.object; o.scale = (.10, .055, .03); o.location = (xc, 0, rv * .985); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); out.append(setm(o, mat('bub', (.92, 1, .7), 0, .05, coat=1)))
    return out

def point(sp):
    L = sp['L'] / 20; k = sp.get('pt', {}); ln = k.get('len', 32) * .84 / 10; m = k.get('m', 'steel'); R = .115; prof = [(-L - ln, .004), (-L - ln + .06, .022), (-L - ln + .55, .062), (-L - ln + 1.25, R * .93)]
    if k.get('swiss'):
        x = -L - .62
        for i in range(4): prof += [(x, R), (x + .03, R * .82), (x + .07, R * .82), (x + .10, R)]; x += .13
    prof += [(-L - .06, R), (-L + .05, R)]; b = M4(m); M = mat('point', b[0], b[1], .32, aniso=.3); bump(M, (1, .03, .03), 90, .12, .003); return [setm(lathe_x('pt', rounded(prof, .012, 3), 40), M)]

def stem(sp):
    s = sp['stem']; L = sp['L'] / 20; n = s.get('len', 31) / 10; ty = s.get('ty', 'nylon'); c = hexc(s['c']); x0 = L; x1 = L + n - 1.05; out = []
    if ty == 'ali':
        m = mat('stem', c, 1, .24, aniso=.4); pr = [(x0, .24), (x0 + .05, .27), (x0 + .30, .27), (x0 + .33, .20), (x0 + .42, .20), (x0 + .45, .255), (x1 - .5, .235), (x1 - .46, .205), (x1 - .40, .205), (x1 - .36, .25), (x1 - .05, .27), (x1, .27)]
    elif ty == 'poly':
        m = mat('stem', c, 0, .10, trans=.7, ior=1.45, coat=.5); pr = [(x0, .25), (x0 + .06, .29), (x0 + .5, .29), (x0 + .6, .22), (x1 - .5, .20), (x1 - .1, .27), (x1, .27)]
    else:
        m = mat('stem', c, 0, .30, coat=.25, coatr=.2); bump(m, (1, 1, 1), 60, .04, .003); pr = [(x0, .25), (x0 + .05, .285), (x0 + .16, .285)]; x = x0 + .16
        for i in range(5): pr += [(x + .02, .245), (x + .07, .245), (x + .09, .28), (x + .15, .28)]; x += .15
        pr += [(x + .1, .235), (x1 - .7, .215), (x1 - .2, .27), (x1, .275)]
    out.append(setm(lathe_x('stem', rounded(pr, .018, 3), 64), m)); xb = L + n
    if ty == 'spin':
        rm = mat('ring', (.7, .71, .72), 1, .18); out.append(setm(lathe_x('ring', rounded([(x1 - .52, .20), (x1 - .52, .292), (x1 - .28, .292), (x1 - .28, .20)], .02), 64), rm))
    if s.get('ring'): out.append(setm(lathe_x('ring2', rounded([(x0 + .002, .20), (x0 + .002, .30), (x0 + .09, .30), (x0 + .09, .20)], .02), 64), mat('ring2', M4(s['ring'])[0], 1, .2)))
    # four prongs that grip the flight: a tube with a cross cut out of it
    for k in range(4):
        a = np.linspace(k * np.pi / 2 + .20, (k + 1) * np.pi / 2 - .20, 12); xs = np.array([x1, x1 + .5, xb - .12, xb - .03, xb]); rr = np.array([.275, .262, .245, .225, .19]); P = np.stack([np.repeat(xs[:, None], 12, 1), rr[:, None] * np.cos(a), rr[:, None] * np.sin(a)], -1); ob = grid_mesh('pr', P); solid(ob, .10, -1); setm(ob, m); out.append(ob)
    return out, xb

SHAPES = dict(  # one wing in mm: x along the dart, y out from the stem
  std=[(0, 0), (19, 16.6), (38, 18.2), (44.5, 14), (42, 0)], kite=[(0, 0), (18, 17.6), (25, 17.8), (46, 4.5), (43, 0)], pear=[(0, 0), (9, 8.5), (20, 14.8), (31, 17), (40, 13.5), (44, 6), (42, 0)], slim=[(0, 0), (24, 10.8), (43, 12.2), (47, 8.5), (43.5, 0)],
  vapor=[(0, 0), (15, 7.2), (30, 14.6), (42, 16), (47, 11), (43, 0)], shot=[(0, 0), (20, 17.6), (44, 17.6), (38, 8.5), (43, 0)], ar=[(0, 0), (14, 15.5), (24, 18), (35, 16), (45, 5), (43, 0)], tenx=[(0, 0), (25, 14.2), (39, 16.4), (47, 6), (43, 0)])
def outline(sh):
    P = rounded(SHAPES[sh], 5.0 if sh in ('std', 'pear', 'ar') else 3.0, 8); H = P[:, 1].max(); ys = H * (1 - (1 - np.linspace(0, 1, 60)) ** 1.8) * .9995; xl, xr = [], []
    for y in ys:
        xs = [P[i, 0] + (y - P[i, 1]) / (P[i + 1, 1] - P[i, 1]) * (P[i + 1, 0] - P[i, 0]) for i in range(len(P) - 1) if (P[i, 1] - y) * (P[i + 1, 1] - y) <= 0 and P[i, 1] != P[i + 1, 1]]
        xl.append(min(xs)); xr.append(max(xs))
    return ys, np.array(xl), np.array(xr)

def wrap_words(tx, n=9):
    L, c = [], ''
    for w in tx.split():
        if c and len(c + ' ' + w) > n: L.append(c); c = w
        else: c = (c + ' ' + w).strip()
    return L + [c]
def flight_art(f, sh, mirror, turn=False):
    """print for one wing, 48 x 19 mm at 26 px/mm. mirror: the back of the sheet, so its type still reads"""
    S = 26; W, H = 48 * S, 19 * S; bg, ac, tc = rgb8(f['bg']), rgb8(f['ac']), rgb8(f['tc']); a2 = rgb8(f.get('a2', f['ac'])); im = Image.new('RGB', (W, H), bg); d = ImageDraw.Draw(im); p = f['p']; X = lambda v: v * S; Y = lambda v: H - v * S
    dk = tuple(int(c * .62) for c in bg); lt = tuple(min(255, int(c * 1.0 + 26)) for c in bg)
    def poly(pts, c): d.polygon([(X(a), Y(b)) for a, b in pts], fill=c)
    # quiet ground: fine diagonal hatch in a slightly different shade, so the sheet never reads as flat plastic
    for k in range(-20, 60, 1): d.line([(X(k), Y(0)), (X(k + 19), Y(19))], fill=tuple((a * 5 + b) // 6 for a, b in zip(bg, lt)), width=5)
    if p == 'band': poly([(17, 0), (27, 0), (46, 19), (36, 19)], ac); poly([(29, 0), (31, 0), (50, 19), (48, 19)], a2)
    elif p == 'stripe': poly([(0, 11.2), (48, 11.2), (48, 12.4), (0, 12.4)], ac); poly([(0, 2.6), (48, 2.6), (48, 5.6), (0, 5.6)], ac)
    elif p == 'stripes':
        for k in range(6): poly([(10 + k * 6, 0), (12.4 + k * 6, 0), (31.4 + k * 6, 19), (29 + k * 6, 19)], ac if k % 2 == 0 else a2)
    elif p == 'chev':
        for k in range(4): x = 22 + k * 6.5; poly([(x, 0), (x + 3, 0), (x - 6, 9.5), (x + 3, 19), (x, 19), (x - 9, 9.5)], ac if k % 2 == 0 else a2)
    elif p == 'wave':
        for k in range(7): d.line([(X(i / 4), Y(1.5 + k * 2.7 + 1.5 * math.sin(i / 4 / 4.2 + k * .8))) for i in range(0, 200)], fill=tuple(int(b + (a - b) * (.35 + .1 * k)) for a, b in zip(ac, bg)), width=20, joint='curve')
    elif p == 'split': poly([(12, 0), (48, 0), (48, 19), (31, 19)], ac); poly([(9.2, 0), (10.8, 0), (29.8, 19), (28.2, 19)], a2)
    elif p == 'snake':
        pts = [(X(i / 4), Y(9 + 5.2 * math.sin(i / 4 / 5.2))) for i in range(0, 200)]; d.line(pts, fill=ac, width=92, joint='curve')
        for i in range(0, 200, 7): x, y = pts[i]; d.regular_polygon((x, y, 30), 4, fill=a2)
    elif p == 'cross': d.line([(X(6), Y(-4)), (X(48), Y(21))], fill=ac, width=84); d.line([(X(6), Y(23)), (X(48), Y(-2))], fill=ac, width=84)
    elif p == 'bolt': poly([(20, 0), (31, 9), (26.5, 9.6), (40, 19), (48, 19), (36.5, 9.4), (41, 8.8), (30, 0)], ac); poly([(16.4, 0), (18, 0), (37, 19), (35.4, 19)], a2)
    elif p == 'flame':
        for k, c in enumerate((ac, a2)): poly([(12 + k * 7, 0)] + sum([[(18 + k * 7 + j * 6.2, 15 - k * 3 + (j % 2) * 3), (17 + k * 7 + j * 6.2 + 2, 6 - k * 2)] for j in range(6)], []) + [(48, 0)], c)
    elif p == 'dots':
        for i in range(0, 28):
            for j in range(0, 12): r = .16 + .028 * i; x, y = 6 + i * 1.6 + (j % 2) * .8, j * 1.65 + .4; d.ellipse([X(x - r), Y(y + r), X(x + r), Y(y - r)], fill=ac)
    elif p == 'bubbles':
        rs = np.random.RandomState(4)
        for i in range(60): x, y, r = rs.rand() * 46 + 2, rs.rand() * 19, .4 + rs.rand() ** 3 * 2.6; d.ellipse([X(x - r), Y(y + r), X(x + r), Y(y - r)], outline=ac, width=max(5, int(r * 7))); d.ellipse([X(x - r * .5), Y(y + r * .6), X(x - r * .1), Y(y + r * .2)], fill=a2)
    elif p == 'hazard':
        for k in range(9): poly([(6 + k * 6, 0), (9 + k * 6, 0), (13 + k * 6, 4.4), (10 + k * 6, 4.4)], ac)
        poly([(0, 4.9), (48, 4.9), (48, 5.5), (0, 5.5)], ac)
    elif p == 'gem':
        for i in range(12):
            for j in range(6): x, y = i * 4.4 + (j % 2) * 2.2, j * 3.4; d.line([(X(x), Y(y - 1.7)), (X(x + 2.2), Y(y)), (X(x), Y(y + 1.7)), (X(x - 2.2), Y(y)), (X(x), Y(y - 1.7))], fill=tuple((a * 2 + b * 3) // 5 for a, b in zip(ac, bg)), width=7)
        poly([(0, 0), (48, 0), (48, 1.4), (0, 1.4)], ac)
    elif p == 'pin':
        for k in range(3): poly([(8 + k * 1.6, 0), (8.5 + k * 1.6, 0), (27.5 + k * 1.6, 19), (27 + k * 1.6, 19)], ac)
    # brand in type
    L = wrap_words(f['tx'], f.get('n', 9)); fn = f.get('f', 'Anton'); s = 20; ht = SHAPES[sh]; top = max(y for _, y in ht); box_w = {'kite': 20, 'ar': 20, 'shot': 17.5, 'vapor': 19, 'slim': 22, 'tenx': 21}.get(sh, 22) * S; box_h = min(8.6, top * .54) * S
    while s < 400:
        F = font(fn, s + 4); bw = max(d.textlength(l, font=F) for l in L); bh = (s + 4) * .98 * len(L)
        if bw > box_w or bh > box_h * (1.0 if len(L) > 1 else .92): break
        s += 4
    F = font(fn, s); lay = Image.new('L', (W, H), 0); dl = ImageDraw.Draw(lay); cx = X({'kite': 25, 'ar': 26, 'pear': 28, 'shot': 26, 'vapor': 32, 'slim': 32, 'tenx': 31}.get(sh, 30)); cy = Y(top * .50)
    for i, l in enumerate(L): dl.text((cx, cy + (i - (len(L) - 1) / 2) * s * .98), l, font=F, fill=255, anchor='mm')
    if f.get('it', 1): lay = lay.transform(lay.size, Image.AFFINE, (1, .16, -.16 * cy, 0, 1, 0), Image.BICUBIC)
    if turn: lay = lay.transform(lay.size, Image.AFFINE, (-1, 0, 2 * cx, 0, -1, 2 * cy), Image.BICUBIC)
    halo = lay.filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.GaussianBlur(1.5)); im = Image.composite(Image.new('RGB', im.size, rgb8(f.get('hc', f['bg']))), im, halo) if f.get('halo', 0) else im
    if mirror: lay = lay.transform(lay.size, Image.AFFINE, (-1, 0, 2 * cx, 0, 1, 0)); h2 = halo.transform(lay.size, Image.AFFINE, (-1, 0, 2 * cx, 0, 1, 0)); im = Image.composite(Image.new('RGB', im.size, rgb8(f.get('hc', f['bg']))), im, h2) if f.get('halo', 0) else im
    im = Image.composite(Image.new('RGB', im.size, tc), im, lay); return im
LOW = (2, 3)
def flights(sp, xb):
    f = sp['fl']; sh = f.get('sh', 'std'); ys, xl, xr = outline(sh); nx = 46; s = np.linspace(0, 1, nx); XX = xl[:, None] + (xr - xl)[:, None] * s; YY = np.repeat(ys[:, None], nx, 1); uv = np.stack([XX / 48, YY / 19], -1); out = []; x0 = xb - .98
    ms = []
    for mir, fl_ in ((0, 0), (1, 0), (0, 1), (1, 1)):
        m = mat('fl%d' % mir, rough=f.get('ro', .5), coat=.55, coatr=.09, spec=.12); tex(m, flight_art(f, sh, bool(mir), bool(fl_))); b = bs(m); N = m.node_tree.nodes; lk = m.node_tree.links
        if f.get('metal'): b.inputs['Metallic'].default_value = f['metal']
        bump(m, (1, 1, 1), 1.6, .10, .05, 2); t = N.new('ShaderNodeBsdfTranslucent'); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .22; im = [n for n in N if n.type == 'TEX_IMAGE'][0]; lk.new(im.outputs[0], t.inputs[0]); o = [n for n in N if n.type == 'OUTPUT_MATERIAL'][0]; lk.new(b.outputs[0], mx.inputs[1]); lk.new(t.outputs[0], mx.inputs[2]); lk.new(mx.outputs[0], o.inputs[0]); ms.append(m)
    edge = mat('fle', tuple(min(1, c * 1.1 + .34) for c in hexc(f['bg'])), 0, .4)
    sx = np.linspace(x0 + .02, x0 + (xr[0] / 10) - .03, 30); sp_ = lathe_x('edge_sp', [(x_, .052 - .018 * i / 29) for i, x_ in enumerate(sx)], 20); setm(sp_, ms[0].copy()); [setattr(n_, 'image', img(Image.new('RGB', (8, 8), rgb8(f['bg'])))) for n_ in sp_.data.materials[0].node_tree.nodes if n_.type == 'TEX_IMAGE']; out.append(sp_)
    for k in range(4):
        a = k * np.pi / 2; u = np.array([0, np.cos(a), np.sin(a)]); n = np.array([0, -np.sin(a), np.cos(a)]); r = .035 + YY / 10; bend = .055 * np.sin(XX / 44 * 2.6 + k) * (YY / 17) ** 2 + .02 * (YY / 17) * math.cos(k * 2.1)
        C = np.stack([x0 + XX / 10, 0 * XX, 0 * XX], -1) + r[..., None] * u + bend[..., None] * n; th = .009
        for side in (1, -1):
            ob = grid_mesh('wing%d' % (k % 2), C + n * th * side, uv=uv); setm(ob, ms[(0 if side > 0 else 1) + (2 if k in LOW else 0)]); out.append(ob)
            if side < 0: ob.data.flip_normals()
        # cut edge of the sheet
        E = np.concatenate([C[:, 0], C[-1, 1:], C[::-1, -1][1:]]); E = np.stack([E + n * th, E - n * th], 1); out.append(setm(grid_mesh('edge', E, smooth=False), edge))
    return out

def dart(sp):
    obs = barrel(sp) + point(sp); s, xb = stem(sp); obs += s + flights(sp, xb); cx = -(-sp['L'] / 20 - sp.get('pt', {}).get('len', 32) / 10 + xb + 3.4) / 2
    e = link(bpy.data.objects.new('dart', None))
    for o in obs: o.parent = e; o.location.x += cx
    return e, obs
def copy_dart(obs):
    e = link(bpy.data.objects.new('dart', None)); R = []
    for o in obs: c = o.copy(); link(c); c.parent = e; R.append(c)
    return e, R
def frame(alpha, delta, roll):
    """matrix whose X axis runs tip to tail: alpha up the screen, delta away from the lens (camera looks along +Y)"""
    a, d, r = map(math.radians, (alpha, delta, roll)); x = Vector((math.cos(d) * math.cos(a), math.sin(d), math.cos(d) * math.sin(a))); v = Vector((0, -1, 0)); v = (v - x * v.dot(x)).normalized(); u = v.cross(x); 
    if u.z < 0: u = -u
    # local +Z towards the lens at roll 0
    z = v * math.cos(r) + u * math.sin(r); y = z.cross(x); return Matrix((x, y, z)).transposed().to_4x4(), x, v, u
def studio(x, v, u, metal, print_, k=1.0, span=70, wings=()):
    """watch-campaign set: long gradient softboxes parallel to the dart with black between them, so each is one clean line down the barrel.
    The angle is where the card sits around the axis (0 lens, 90 above). The flights have their own softer lights (light linking), so strips never burn the print."""
    def card(phi, dist, w, p, c, edge=.35, off=0, ln=span, lf=.45): f = math.radians(phi); d = v * math.cos(f) + u * math.sin(f); return softbox(d * dist + x * off, x * off, ln, w, p * k, c, edge=edge, along=x, long_fade=lf)
    A = [card(68, 32, 21, 6.0, (1, .945, .87), .75, -4),      # key: wide gradient, warm, above the lens
         card(37, 34, 2.0, 20, (1, .98, .95), .35, -5),        # hot hairline: the watch-advert glint
         card(152, 30, 7, 13, (.62, .78, 1), .45, 4),          # cool rim from behind and above
         card(-130, 30, 9, 6.0, (.72, .84, 1), .5, 2),         # under rim lifts the lower edge off a dark screen
         card(-46, 40, 5, .7, (1, .88, .76), .8, 0)]           # low warm fill
    only(A, metal, 'metal')
    def spot(d, w, h, p, c): d = Vector(d); return softbox(d, x * 5, w, h, p, c, edge=.6)
    B = [spot((-16, -30, 26), 34, 30, 7.5 * k, (1, .96, .90)), spot((26, 22, 20), 26, 26, 5.0 * k, (.70, .82, 1)), spot((14, -26, -20), 30, 24, 2.4 * k, (1, .93, .86))]
    for b_ in B: b_.visible_glossy = False       # these shape the colour only; the gloss is the one streak below
    for w in wings[:1]:
        n = Vector(w).normalized(); vw = Vector((0, -1, 0)); n = n if n.dot(vw) > 0 else -n; d = (2 * n.dot(vw) * n - vw).normalized(); c = x * 7 + d * 34; t_ = (x + n.cross(x) * .9).normalized(); B.append(softbox(c, x * 7, 44, 2.2, 7.0 * k, (1, .985, .96), edge=.8, along=t_))
    only([b_ for b_ in B if b_.visible_glossy], [o for o in print_ if o.name.startswith('wing0')] or print_[:1], 'gloss'); only([b_ for b_ in B if not b_.visible_glossy], print_, 'print')
    world((.055, .06, .07), (.010, .010, .012))
def wing_dirs(M): return [M.to_3x3() @ Vector((0, 0, 1)), M.to_3x3() @ Vector((0, 1, 0))]
def parts(): return [o for o in bpy.context.scene.objects if o.type == 'MESH' and not o.name.startswith('sb')]
def is_print(o): return o.name.startswith(('wing', 'edge'))
