"""Trophies: turned and cast metal with real relief (height maps cut into the mesh), timber, stone, crystal, engraved plates. 1 unit = 1 cm, front faces -Y, stands on z = 0."""
from proplib import *
from scipy.ndimage import gaussian_filter as gf, map_coordinates, distance_transform_edt as edt
D = 1 if PREV else 2                                   # mesh density
SIL = (.86, .855, .84); GOLD = (1.0, .74, .31); BRASS = (.80, .52, .19); PEW = (.40, .39, .375); BRZ = (.45, .22, .08); COP = (.86, .43, .25); BLK = (.012, .012, .014)
# ---------------------------------------------------------------- relief artwork: (height 0..1, gilt mask 0..1), 60 px per unit square side
S = 700
def cv(): return Image.new('L', (S, S), 0)
def arr(i): return np.asarray(i).astype(np.float32) / 255
def pillow(m, r=16): m = arr(m) if isinstance(m, Image.Image) else m; e = edt(m > .5); return np.sqrt(np.clip(1 - (1 - np.clip(e / r, 0, 1)) ** 2, 0, 1))
def leaf(d, x, y, ang, l, w, f=255):
    a = np.linspace(0, 1, 14); c, s = math.cos(ang), math.sin(ang); up = w * np.sin(np.pi * a ** .8); P = [(x + l * t * c - u * s, y + l * t * s + u * c) for t, u in zip(a, up)] + [(x + l * t * c + u * s, y + l * t * s - u * c) for t, u in zip(a[::-1], up[::-1])]; d.polygon(P, fill=f)
def laurel(R=300, n=11, cx=350, cy=350, a0=-60, a1=68, size=1.):
    H = np.zeros((S, S), np.float32)
    for sg in (-1, 1):
        for layer in (0, 1):
            i = cv(); d = ImageDraw.Draw(i)
            for k in range(n):
                t = k / (n - 1); a = math.radians(90 - (a0 + 0) - 0) if 0 else math.radians(90 + sg * (18 + t * 122)); x, y = cx + R * math.cos(a), cy + R * math.sin(a); tang = a + sg * math.pi / 2; leaf(d, x, y, tang + (-.55 if layer else .45) * sg, 74 * size * (1 - .3 * t), 15 * size * (1 - .2 * t))
            H = np.maximum(H, pillow(i, 14) * (.8 + .2 * layer))
        i = cv(); ImageDraw.Draw(i).arc([cx - R, cy - R, cx + R, cy + R], *((90 + 8, 90 + 140) if sg > 0 else (90 - 140, 90 - 8)), fill=255, width=7); H = np.maximum(H, pillow(i, 4) * .7)
    return H
def board(R=170, cx=350, cy=350):
    y, x = np.mgrid[0:S, 0:S]; r = np.hypot(x - cx, y - cy) / R; a = (np.degrees(np.arctan2(x - cx, -(y - cy))) + 9) % 360; seg = (a // 18).astype(int); H = np.where((r < 1.0), .34, 0.); alt = (seg % 2 == 0) & (r < .80) & (r > .10); H = np.where(alt, .62, H)
    for q, w in ((.80, .018), (.75, .012), (.485, .014), (.44, .012), (.10, .016), (.045, .02)): H = np.maximum(H, np.where(np.abs(r - q) < w, .85, 0))
    e = np.minimum(a % 18, 18 - a % 18) * np.pi / 180 * r * R; H = np.where((e < 2.2) & (r > .10) & (r < .80), .85, H); H = np.maximum(H, np.where((r > .93) & (r < 1.06), np.sqrt(np.clip(1 - ((r - .995) / .066) ** 2, 0, 1)), 0)); gl = (alt | (r > .92)) & (r < 1.07)
    return gf(H, 1.1).astype(np.float32), gf(gl.astype(np.float32), 1.)
def darts3(cx=350, cy=350, k=1., spread=17):
    H = np.zeros((S, S), np.float32)
    for q, an in enumerate((-spread, spread, 0)):
        i = cv(); d = ImageDraw.Draw(i); a = math.radians(an); f = lambda u, v: (cx + k * (u * math.cos(a) - v * math.sin(a)), cy + k * (u * math.sin(a) + v * math.cos(a)) + 0)
        d.polygon([f(*p) for p in ((-2, 210), (2, 210), (6, 130), (-6, 130))], fill=255); d.polygon([f(*p) for p in ((-11, 135), (11, 135), (14, 100), (13, 10), (8, -4), (-8, -4), (-13, 10), (-14, 100))], fill=255); d.polygon([f(*p) for p in ((-6, 0), (6, 0), (6, -70), (-6, -70))], fill=255)
        i2 = cv(); d = ImageDraw.Draw(i2); d.polygon([f(*p) for p in ((0, -40), (46, -92), (48, -160), (0, -184), (-48, -160), (-46, -92))], fill=255); h = np.maximum(pillow(i, 12) * .8, pillow(i2, 30) * .85); i3 = cv(); ImageDraw.Draw(i3).line([f(0, -40), f(0, -184)], fill=255, width=7); h = np.maximum(h, arr(i3) * .98)
        for g in range(7): i4 = cv(); ImageDraw.Draw(i4).line([f(-15, 20 + g * 13), f(15, 20 + g * 13)], fill=255, width=4); h = h - arr(i4) * .25 * (h > .3)
        H = np.where(h > .02, h * (.9 + .1 * (q == 2)), H)
    return H
def fern(x0=130, y0=620, x1=590, y1=70, n=14, w=185, bow=70):
    H = np.zeros((S, S), np.float32); P = catmull([(x0, y0), ((x0 + x1) / 2 - bow, (y0 + y1) / 2 - bow * .4), (x1, y1)], n); m = len(P); i = cv(); d = ImageDraw.Draw(i); d.line([tuple(p) for p in P], fill=255, width=9); H = pillow(i, 5)
    for sg in (-1, 1):
        i = cv(); d = ImageDraw.Draw(i)
        for k in range(3, m - 1):
            t = k / (m - 1); T = P[min(k + 1, m - 1)] - P[k - 1]; a = math.atan2(T[1], T[0]); L = w * math.sin(math.pi * (.12 + .88 * t) ** .8) ** .8 + 12; leaf(d, *P[k], a + sg * .98, L, 8.6)
        H = np.maximum(H, pillow(i, 8) * .85)
    return H
def silhouette(pts, r=30, lines=()):
    i = cv(); ImageDraw.Draw(i).polygon([tuple(p) for p in catmull(pts, 10, True)], fill=255); h = pillow(i, r)
    for L, w in lines: j = cv(); ImageDraw.Draw(j).line([tuple(p) for p in catmull(L, 10)], fill=255, width=w); h = np.maximum(h, pillow(j, w / 2) * .8)
    return h
def crossed(cx=350, cy=350, k=1.):
    """two crossed darts, flights up"""
    out = np.zeros((S, S), np.float32)
    for q, an in enumerate((-40, 40)): i = Image.fromarray((np.clip(one_flat(1.5 * k), 0, 1) * 255).astype(np.uint8)).rotate(an, Image.BICUBIC, translate=(cx - 350, cy - 350)); h = arr(i); out = np.where(h > .03, h * (.82 + .18 * q), out)
    return out
def one_flat(k): H = darts3(350, 350, k, 0); return H
def kiwi(): return silhouette([(300, 200), (430, 190), (540, 260), (570, 370), (510, 450), (400, 470), (290, 430), (240, 350), (215, 300), (180, 268), (178, 225), (215, 205), (255, 222)], 90, [([(185, 262), (120, 340), (82, 430)], 13), ([(380, 460), (372, 540), (400, 590), (330, 600)], 18), ([(460, 455), (470, 535), (500, 590), (430, 600)], 18)])
def tree():
    H = np.zeros((S, S), np.float32); rs = np.random.RandomState(2); i = cv(); d = ImageDraw.Draw(i); d.polygon([(318, 600), (382, 600), (366, 380), (372, 250), (330, 250), (336, 380)], fill=255); [d.line([(350, 330), (350 + dx, 330 - dy)], fill=255, width=14) for dx, dy in ((-150, 110), (150, 120), (-80, 170), (90, 170))]; H = pillow(i, 14) * .7
    for _ in range(85): a, r = rs.rand() * 6.28, rs.rand() ** .5; x, y, q = 350 + 215 * r * math.cos(a), 205 + 112 * r * math.sin(a), 24 + rs.rand() * 24; yy, xx = np.ogrid[:S, :S]; b = np.sqrt(np.clip(1 - ((xx - x) ** 2 + (yy - y) ** 2) / q ** 2, 0, 1)); H = np.maximum(H, b * (.72 + .28 * rs.rand()))
    return H
def type_(tx, f='Cinzel', s=120, cy=350, arc=0, h=1.):
    i = cv(); d = ImageDraw.Draw(i); F = font(f, s); L = tx.split('|')
    for k, l in enumerate(L): d.text((350, cy + (k - (len(L) - 1) / 2) * s * 1.05), l, font=F, fill=255, anchor='mm')
    return pillow(i, max(4, s * .045)) * h
def waves(y0=470, n=3):
    H = np.zeros((S, S), np.float32)
    for k in range(n):
        for j in range(7):
            x, y = 40 + j * 110 + (k % 2) * 55, y0 + k * 62; t = np.linspace(0, 1, 40); an = t * 9.5; r = 44 * (1 - t) ** .8 + 3; i = cv(); ImageDraw.Draw(i).line([(x + a * math.cos(b), y - a * math.sin(b)) for a, b in zip(r, an)], fill=255, width=9); H = np.maximum(H, pillow(i, 5) * .8)
    return H
def stars(n=12, R=270, r=30, cy=350, cx=350):
    i = cv(); d = ImageDraw.Draw(i)
    for k in range(n):
        a = k / n * 2 * math.pi; x, y = cx + R * math.sin(a), cy - R * math.cos(a); d.polygon([(x + (r if j % 2 == 0 else r * .42) * math.sin(j * math.pi / 5), y - (r if j % 2 == 0 else r * .42) * math.cos(j * math.pi / 5)) for j in range(10)], fill=255)
    return pillow(i, r * .45)
def place(H, k=1., dx=0, dy=0): i = Image.fromarray((np.clip(H, 0, 1) * 255).astype(np.uint8)); return arr(i.transform((S, S), Image.AFFINE, (1 / k, 0, 350 - (350 + dx) / k, 0, 1 / k, 350 - (350 + dy) / k), Image.BICUBIC))
def compose(*L):
    """layers (height, gilt 0/1 or mask, level) stacked by maximum"""
    H = np.zeros((S, S), np.float32); G = np.zeros((S, S), np.float32)
    for h, g, *k in L: h = h * (k[0] if k else 1); up = h > np.maximum(H, .04); G = np.where(up, g if np.isscalar(g) else g, G); H = np.maximum(H, h)
    return H, gf(G, .8)
def text_em(tx, s=150, f='Cinzel'): return compose((laurel(312), 1), (type_(tx, f, s, 345), 1))
def koru():
    i = cv(); t = np.linspace(0, 1, 120); r_ = 230 * (1 - t) ** .9 + 12; a = 1.6 + t * 11; ImageDraw.Draw(i).line([(350 + p_ * math.cos(b_), 350 + p_ * math.sin(b_)) for p_, b_ in zip(r_, a)], fill=255, width=46, joint='curve'); return pillow(i, 24)
def tower(): return silhouette([(350, 60), (356, 200), (372, 215), (392, 236), (392, 258), (372, 272), (362, 300), (366, 620), (334, 620), (338, 300), (328, 272), (308, 258), (308, 236), (328, 215), (344, 200)], 12)
def up():
    i = cv(); d = ImageDraw.Draw(i); [d.polygon([(350, 170 + k), (520, 340 + k), (520, 400 + k), (350, 235 + k), (180, 400 + k), (180, 340 + k)], fill=255) for k in (0, 130)]; return pillow(i, 26)
def emblem(n):
    b, bg = board(150, 350, 330)
    return dict(board=lambda: compose((laurel(300), 1), (place(b, 1.), bg)), darts=lambda: compose((laurel(312), 1), (crossed(350, 338, .98), 1)), boardarts=lambda: compose((laurel(318), 1), (place(b, 1.18, 0, 18), bg), (place(stars(1, 0, 46), 1, 0, -268), 1)), fern=lambda: compose((fern(), 1)), kiwi=lambda: compose((laurel(320), 1), (place(kiwi(), .72), 1)),
        tree=lambda: compose((laurel(315), 0), (place(tree(), .82, 0, -10), 1)), ferns2=lambda: compose((place(np.fliplr(fern()), .74, 178, 0), 1), (place(fern(), .74, -178, 0), 1), (stars(1, 0, 70, 320), 1)), river=lambda: compose((waves(300, 5), 1)), koru=lambda: compose((laurel(318), 1), (koru(), 1)), up=lambda: compose((laurel(318), 1), (up(), 1)), stars12=lambda: compose((stars(12, 270, 40), 1), (type_('1', 'Cinzel', 260, 345), 1)), rsa=lambda: text_em('RSA', 170), aa=lambda: text_em('A', 300), ferns=lambda: compose((place(np.fliplr(fern()), .74, 178, 0), 1), (place(fern(), .74, -178, 0), 1), (place(b, .74, 0, -20), bg)), waves=lambda: compose((waves(), 0), (darts3(350, 230, .9), 1)), stars=lambda: compose((stars(12, 285, 34), 1), (place(b, .95, 0, 20), bg)), one=lambda: compose((laurel(300), 1), (type_('1', 'Cinzel', 330, 345), 1)),
        n180=lambda: compose((laurel(300), 1), (type_('180', 'Anton', 190, 340), 1)), text=lambda: compose((laurel(300), 1)))[n]()

# ---------------------------------------------------------------- materials
def metal(name, base=SIL, rough=.13, gilt=GOLD, antique=.75, attr=False, hammered=0, turned=True, tarnish=.10):
    m = mat(name, base, 1, rough, aniso=.25 if turned else 0); nt = m.node_tree; N = nt.nodes; b = bs(m); lk = nt.links.new
    if attr:
        c = N.new('ShaderNodeVertexColor'); c.layer_name = 'Rel'; s = N.new('ShaderNodeSeparateColor'); lk(c.outputs[0], s.inputs[0]); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (*base, 1); mx.inputs[7].default_value = (*gilt, 1); lk(s.outputs[0], mx.inputs[0])
        m2 = N.new('ShaderNodeMix'); m2.data_type = 'RGBA'; m2.inputs[7].default_value = (.035, .028, .022, 1); k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = antique; lk(s.outputs[1], k.inputs[0]); lk(k.outputs[0], m2.inputs[0]); lk(mx.outputs[2], m2.inputs[6]); lk(m2.outputs[2], b.inputs['Base Color'])
        r = N.new('ShaderNodeMapRange'); r.inputs[3].default_value = rough; r.inputs[4].default_value = .5; lk(s.outputs[1], r.inputs[0]); lk(r.outputs[0], b.inputs['Roughness'])
    else: rough_noise(m, rough * .75, rough * 1.5 + .02, 1.1, detail=8)
    if turned:
        tg = N.new('ShaderNodeTangent'); tg.direction_type = 'RADIAL'; tg.axis = 'Z'; lk(tg.outputs[0], b.inputs['Tangent']); bump(m, (.02, .02, 1), 60, .035, .004, 5)
    bump(m, (1, 1, 1), 3.2, .05, .006, 6)
    if hammered: t = bump(m, (1, 1, 1), hammered, .55, .035, kind='voronoi'); t.feature = 'SMOOTH_F1'
    return m
def timber(name='wood', a=(.115, .030, .010), b=(.030, .008, .003), gloss=.8, sc=1.0, axis='Z'):
    m = mat(name, a, 0, .32, coat=gloss, coatr=.06); nt = m.node_tree; N = nt.nodes; lk = nt.links.new; tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); q = {'X': (.10, 1, 1), 'Y': (1, .10, 1), 'Z': (1, 1, .10)}[axis]; mp.inputs['Scale'].default_value = tuple(v * sc for v in q)
    n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 1.4; n1.inputs['Detail'].default_value = 3; n1.inputs['Distortion'].default_value = .6; w = N.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = .55; w.inputs['Distortion'].default_value = 5; w.inputs['Detail'].default_value = 4; w.bands_direction = {'X': 'Y', 'Y': 'X', 'Z': 'X'}[axis]
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 26; n2.inputs['Detail'].default_value = 4; r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (*b, 1); r.color_ramp.elements[1].color = (*a, 1); r.color_ramp.elements[0].position = .18; r.color_ramp.elements[1].position = .82; ad = N.new('ShaderNodeMix'); ad.inputs[0].default_value = .5; ad2 = N.new('ShaderNodeMix'); ad2.inputs[0].default_value = .28
    lk(tc.outputs['Object'], mp.inputs[0]); [lk(mp.outputs[0], x.inputs['Vector']) for x in (n1, w, n2)]; lk(n1.outputs[0], ad.inputs[2]); lk(w.outputs[1], ad.inputs[3]); lk(ad.outputs[0], ad2.inputs[2]); lk(n2.outputs[0], ad2.inputs[3]); lk(ad2.outputs[0], r.inputs[0]); lk(r.outputs[0], bs(m).inputs['Base Color'])
    return m
WOOD = dict(mahog=((.150, .034, .012), (.040, .009, .004)), walnut=((.085, .040, .018), (.022, .010, .005)), rimu=((.30, .105, .034), (.105, .030, .010)), oak=((.34, .185, .075), (.165, .075, .028)), ebony=((.018, .014, .012), (.006, .005, .005)))
def stone(kind='black'):
    base, vein = dict(black=((.010, .010, .012), (.38, .35, .30)), green=((.012, .055, .035), (.45, .55, .42)), white=((.72, .71, .69), (.25, .25, .27)), red=((.16, .020, .016), (.60, .42, .32)))[kind]
    m = mat('stone', base, 0, .12, coat=.6, coatr=.03); nt = m.node_tree; N = nt.nodes; lk = nt.links.new; tc = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .30; n.inputs['Detail'].default_value = 9; n.inputs['Roughness'].default_value = .62; n.inputs['Distortion'].default_value = 1.1; r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .47; e[0].color = (*base, 1); e[1].position = .53; e[1].color = (*base, 1); x = e.new(.50); x.color = (*vein, 1); x = e.new(.36); x.color = (*[c * 1.9 + .004 for c in base], 1); lk(tc.outputs['Object'], n.inputs['Vector']); lk(n.outputs[0], r.inputs[0]); lk(r.outputs[0], bs(m).inputs['Base Color']); return m
def lacquer(c=(.008, .008, .009)): m = mat('lacq', c, 0, .22, coat=1, coatr=.03); rough_noise(m, .16, .30, 1.3); return m
def crystal(tint=(1, 1, 1), rough=0): return mat('crystal', tint, 0, rough, trans=1, ior=1.52, **{'Transmission Dispersion Scale': .12, 'Specular IOR Level': .55})

# ---------------------------------------------------------------- turned bodies
def body(name, prof, m, relief=None, seg=0, gad=(), rib=None, attr=True, zscale=1):
    """revolved outer profile [(r, z)] (already smooth) with relief = (H, G, z centre, size cm, depth cm, [angles])  and gadroons (z0, z1, lobes, depth)"""
    p = np.array(prof, float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; nz = min(900, int(s[-1] * 34 * D)); t = np.linspace(0, s[-1], nz); r = np.interp(t, s, p[:, 0]); z = np.interp(t, s, p[:, 1]); na = seg or min(1100, int(r.max() * 2 * np.pi * 15 * D)); na = max(na, 160)
    a = np.linspace(0, 2 * np.pi, na, endpoint=False); R, A = np.meshgrid(r, a, indexing='ij'); Z = np.repeat(z[:, None], na, 1); H = np.zeros_like(R); G = np.zeros_like(R); C = np.zeros_like(R)
    for z0, z1, n, d in gad:
        k = sstep(z0, z0 + (z1 - z0) * .18, Z) * (1 - sstep(z1 - (z1 - z0) * .30, z1, Z)); w = np.abs(np.sin(A * n / 2)) ** .7; H += k * w * d; C = np.maximum(C, k * (1 - sstep(0, .32, w)) * .7)
    for rel in (relief if isinstance(relief, list) else [relief] if relief else []):
        (h, g), zc, sz, dep, angs = rel[0], rel[1], rel[2], rel[3], (rel[4] if len(rel) > 4 else [0]); rc = np.interp(zc, z[np.argsort(z)], r[np.argsort(z)]) if len(rel) < 6 else rel[5]
        ic = np.argmin(np.abs(z - zc) + (r < r.max() * .25) * 9); arc = t - t[ic]; cav = np.clip(gf(h, 9) - h, 0, 1) * 2.0; cav = np.clip(cav, 0, 1)
        for an in angs:
            da = (A + np.pi / 2 - an + np.pi) % (2 * np.pi) - np.pi; u = 350 + da * rc / sz * S; v = 350 - np.repeat(arc[:, None], na, 1) / sz * S; ok = (u > 0) & (u < S - 1) & (v > 0) & (v < S - 1) & (np.abs(da) < 1.5); q = [np.clip(v, 0, S - 1), np.clip(u, 0, S - 1)]
            H += map_coordinates(h, q, order=1) * ok * dep; G = np.maximum(G, map_coordinates(g, q, order=1) * ok); C = np.maximum(C, map_coordinates(cav, q, order=1) * ok)
    dr, dz = np.gradient(r, t), np.gradient(z, t); nr, nzv = dz, -dr; sg = 1; R2 = R + H * nr[:, None]; Z2 = Z + H * nzv[:, None]; P = np.stack([R2 * np.cos(A), R2 * np.sin(A), Z2], -1); X = np.stack([G, C, np.zeros_like(G), np.ones_like(G)], -1)
    ob = grid_mesh(name, P, True, attrs={'Rel': X}); return setm(ob, m)
def smooth(cp, n=14): return catmull(cp, n)
def ring(r, z, h, d, m, name='ring', round_=.45):
    """a turned moulding: band of height h standing d proud of radius r"""
    p = [(r - .15, z), (r + d, z), (r + d, z + h), (r - .15, z + h)]; return setm(lathe_z(name, rounded(p, min(h, d) * round_, 5), 200 if D > 1 else 120), m)
def bead_row(r, z, n, q, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=q); o = bpy.context.object; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); setm(o, m); o.location = (r, 0, z)
    for k in range(1, n): c = o.copy(); link(c); a = k / n * 2 * math.pi; c.location = (r * math.cos(a), r * math.sin(a), z)
def handle(r0, z0, r1, z1, out, m, th=.32, style='scroll', rise=0):
    """pair of cast handles between (r0, z0) low and (r1, z1) high"""
    h = z1 - z0; e = r0 + out
    if style == 'scroll': P = [(r0 - .1, z0), (r0 + out * .34, z0 - h * .05), (r0 + out * .74, z0 + h * .08), (e, z0 + h * .36), (e * 1.0, z0 + h * .66), (r1 + out * .80, z0 + h * .92), (r1 + out * .40, z1 + h * .06), (r1 + out * .10, z1 + h * .01), (r1 - .15, z1 - h * .05)]
    elif style == 'loop': P = [(r0 - .1, z0), (r0 + out * .5, z0 + h * .02), (e, z0 + h * .36), (r1 + out * .98, z0 + h * .74), (r1 + out * .55, z1 + h * .06), (r1 - .1, z1)]
    elif style == 'swan': P = [(r0 - .1, z0), (r0 + out * .46, z0 - h * .03), (r0 + out * .96, z0 + h * .16), (r0 + out * 1.02, z0 + h * .44), (r1 + out * .72, z0 + h * .70), (r1 + out * .70, z1 - h * .02), (r1 + out * .52, z1 + h * .13), (r1 + out * .20, z1 + h * .10), (r1 - .12, z1 - h * .04)]
    elif style == 'ear': P = [(r0 - .1, z0), (r0 + out * .7, z0 + h * .12), (r0 + out * 1.0, z0 + h * .50), (r1 + out * .78, z1 - h * .10), (r1 + out * .40, z1 + h * .02), (r1 - .1, z1 - h * .05)]
    Q = catmull([(x, 0, z) for x, z in P], 14 * D); n = len(Q); t = np.linspace(0, 1, n); rad = th * 1.28 * (1.30 - .52 * t) * (.86 + .14 * np.sin(np.pi * t)) * np.where(t > .9, 1 - (t - .9) * 4, 1); L = []
    for s in (1, -1): L.append(setm(sweep('handle', Q * (s, 1, 1), rad, 24, .8), m))
    if style in ('scroll', 'swan'):       # a cast curl springs from the shoulder, a smaller one under the elbow
        def curl(i, dx, dz, R, turn=1, w=.8):
            tt = np.linspace(0, 1, 50); c0 = Q[i] + np.array([dx, 0, dz]); a0 = math.atan2(Q[i][2] - c0[2], Q[i][0] - c0[0]); aa = a0 + turn * tt * 7.6; rr = math.hypot(dx, dz) * (1 - tt) ** .8 + th * .5
            C = np.stack([c0[0] + rr * np.cos(aa), 0 * aa, c0[2] + rr * np.sin(aa)], -1); ra = th * w * (1 - .55 * tt); ra[-3:] *= 1.35
            for s in (1, -1): L.append(setm(sweep('curl', C * (s, 1, 1), ra, 16, .8), m))
        curl(int(n * .60), out * .21, h * .055, 0, -1); curl(int(n * .22), -out * .17, h * .085, 0, 1, .7)
    for s in (1, -1):
        for (x, z) in ((r0, z0),) + ((r1, z1 - (h * .045 if style != 'loop' else 0)),): bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=th * 1.5, location=(x * s, 0, z)); o = bpy.context.object; o.scale.x = .5; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); L.append(setm(o, m))
    return L

# ---------------------------------------------------------------- bases
def plate(text, w, h, r, z, m=None, flat_y=None, col=BRASS, dark=True, f='Cinzel', cr=.12):
    """engraved plate, wrapped on radius r (or flat at y = flat_y), pinned at the corners. text lines split by |"""
    if 'WORLD' not in text: h = h * 1.15
    if flat_y is None: w = min(w, 1.22 * r)
    # the event in the top 58%, a hairline, then a clear strip where the game engraves the winner's own name (TOPS_PROPS.engraved)
    pw, ph = 1200, int(1200 * h / w); im = Image.new('L', (pw, ph), 0); d = ImageDraw.Draw(im); L = [l for l in text.split('|') if l not in ('CHAMPION', 'WINNER', 'NIGHT WINNER', 'CHAMPIONS')] or [text]; lim_ = pw * (.84 if flat_y is not None else .72); box_ = ph * .50; sz = []
    if text == 'WORLD|CHAMPION': L = ['WORLD', 'CHAMPION']
    for i, l in enumerate(L):
        s = 20; mx = box_ * (.86 if len(L) == 1 else .56 if i == 0 else .42)
        while d.textlength(l, font=font(f, s + 2)) < lim_ and s < mx: s += 2
        sz.append(s)
    tot = sum(sz) * 1.08; y = ph * .08 + (box_ - tot) / 2
    for l, s in zip(L, sz): d.text((pw / 2, y + s * .54), l, font=font(f, s), fill=255, anchor='mm', stroke_width=max(1, s // 26) if f == 'Cinzel' else 0, stroke_fill=255); y += s * 1.08
    d.line([(pw * .24, ph * .615), (pw * .76, ph * .615)], fill=190, width=4)
    d.rounded_rectangle([18, 18, pw - 18, ph - 18], 34, outline=170, width=5)
    if flat_y is None: w = min(w, 1.22 * r)          # never further round than the lens can see
    n = 60; u = np.linspace(-.5, .5, n); v = np.linspace(-.5, .5, 24); U, V = np.meshgrid(u, v); c = cr * 1.0; X = U * w; Zp = V * h; lim = np.clip(np.abs(Zp) - (h / 2 - c), 0, c); ex = w / 2 - (c - np.sqrt(np.clip(c * c - lim * lim, 0, None))); X = U * 2 * ex
    if flat_y is None: A = X / r; P = np.stack([r * np.sin(A), -r * np.cos(A), z + Zp], -1); nrm = np.stack([np.sin(A), -np.cos(A), 0 * A], -1)
    else: P = np.stack([X, 0 * X + flat_y, z + Zp], -1); nrm = np.broadcast_to(np.array([0, -1., 0]), P.shape)
    uv = np.stack([X / w + .5, V + .5], -1); th = .05; f_ = grid_mesh('plate', P + nrm * th, uv=uv); M = mat('plate', col, 1, .22, aniso=.4); bump(M, (.02, 1, 1), 50, .06, .004); nt = M.node_tree; N = nt.nodes; t = tex(M, im, None, True); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (*col, 1); mx.inputs[7].default_value = (.012, .010, .008, 1); nt.links.new(t.outputs[0], mx.inputs[0]); nt.links.new(mx.outputs[2], bs(M).inputs['Base Color']); iv = N.new('ShaderNodeMath'); iv.operation = 'SUBTRACT'; iv.inputs[0].default_value = 1; nt.links.new(t.outputs[0], iv.inputs[1]); nt.links.new(iv.outputs[0], bs(M).inputs['Metallic']); mr = N.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .34; mr.inputs[4].default_value = .65; nt.links.new(t.outputs[0], mr.inputs[0]); nt.links.new(mr.outputs[0], bs(M).inputs['Roughness']); setm(f_, M)
    B = np.concatenate([P[0], P[1:, -1], P[-1, ::-1][1:], P[::-1, 0][1:]]); NN = np.concatenate([nrm[0], nrm[1:, -1], nrm[-1, ::-1][1:], nrm[::-1, 0][1:]]); setm(grid_mesh('pe', np.stack([B - NN * .02, B + NN * (th * .6), B + NN * th], 1)), mat('pe', col, 1, .2))
    for i, j in ((2, 2), (2, -3), (-3, 2), (-3, -3)): bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=min(.1, h * .05), location=tuple(P[i, j] + nrm[i, j] * th)); setm(bpy.context.object, mat('pin', col, 1, .15))
def round_base(R, H, m, z=0, top=None, steps=2, foot=True):
    """turned plinth: ogee foot, straight drum, stepped shoulder. returns top z and drum radius"""
    p = [(.01, z)] + [(R, z), (R, z + H * .10), (R * .965, z + H * .13), (R * .955, z + H * .17), (R * .90, z + H * .24), (R * .885, z + H * .27), (R * .875, z + H * .76), (R * .90, z + H * .79), (R * .905, z + H * .84), (R * .86, z + H * .88), (R * .80, z + H * .92)]; p += [(top or R * .74, z + H * .955), (top or R * .74, z + H)] + [(.01, z + H)]
    setm(lathe_z('base', rounded(p, .09, 4), 260 if D > 1 else 140), m); return z + H, R * .885
def box_base(w, d, h, m, z=0, bev=.18, foot=.0):
    o = box('base', w, d, h, (0, 0, z + h / 2), bev); setm(o, m); return z + h
def year_shields(R, z, n, m, h=1.7, a0=-1.25, a1=1.25):
    """the small winners' shields round a drum"""
    P = [(-.42, .5), (0, .43), (.42, .5), (.45, .1), (.30, -.28), (0, -.55), (-.30, -.28), (-.45, .1)]; o = np.array(catmull(P, 5, True))
    for k in range(n):
        a = a0 + (a1 - a0) * k / (n - 1); c = [(0, 0, 0)]; V = [(x * h, 0, y * h) for x, y in o]; F = [tuple(range(len(V)))]; ob = poly_mesh('ys', V, F); solid(ob, .10, 0); bevel(ob, .035, 2); ob.location = (R * math.sin(a), -R * math.cos(a) - .02, z); ob.rotation_euler = (0, 0, a); setm(ob, m)

# ---------------------------------------------------------------- studio and output
def trophy_studio(H, warm=(1, .87, .70), cool=(.52, .70, 1), k=1.0):
    """warm key high left, cool rim behind right, tall strips both sides for the long lines, black between"""
    c = (0, 0, H * .5); q = H / 20; sb = lambda p, w, h, P, col, **kw: softbox((p[0] * q, p[1] * q, p[2] * q), c, w * q, h * q, P * k, col, **kw)
    sb((-21, -24, 27), 16, 22, 5.2, warm, edge=.7); sb((-26, -9, 9), 5, 34, 7.0, (1, .92, .80), edge=.6); sb((-13, -30, 9), 1.6, 26, 5.5, (1, .95, .86), edge=.5)
    sb((25, 10, 15), 11, 34, 11, cool, edge=.5); sb((27, -12, 8), 3.2, 28, 5.0, (.86, .92, 1), edge=.6); sb((-17, 22, 20), 9, 26, 8.0, (1, .74, .46), edge=.6)
    sb((0, -14, 42), 40, 26, 2.6, (1, .95, .88), edge=.85); sb((8, -42, 10), 30, 26, 1.4, (1, .93, .85), edge=.95); sb((0, -20, -14), 34, 14, .5, (.9, .62, .42), edge=.9)
    pl = [o for o in bpy.context.scene.objects if o.name.startswith(('plate', 'ys', 'pe'))]
    if pl: only([softbox((34 * math.sin(a_) * q, -34 * math.cos(a_) * q, 1.5 * q), (0, 0, 1.5 * q), 40 * q, 22 * q, 1.25 * k, (1, .95, .87), edge=.35) for a_ in (-1.05, 0, 1.05)], pl, 'plates')
    gl = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.data.materials and o.data.materials[0] and o.data.materials[0].name.startswith('crystal')]
    ld = [o for o in bpy.context.scene.objects if o.name.startswith('lid')]
    if ld: only([softbox((-6 * q, 20 * q, H + 26 * q), (0, 0, H * .86), 40 * q, 7 * q, 7 * k, (1, .97, .92), edge=.6), softbox((16 * q, 8 * q, H + 24 * q), (0, 0, H * .86), 5 * q, 26 * q, 6 * k, (.72, .84, 1), edge=.6)], ld, 'lid')
    if gl: only([softbox((s_ * 24 * q, 5 * q, H * .5), (0, 0, H * .5), 3.4 * q, 34 * q, 26 * k, c_, edge=.4) for s_, c_ in ((-1, (1, .96, .9)), (1, (.74, .86, 1)))], gl, 'edges')
    if gl: bpy.context.scene.cycles.film_transparent_glass = False; [sb((-5, 34, 14), 70, 60, .42, (.80, .88, 1), edge=.98)]
    world((.030, .032, .038), (.018, .014, .011))
def shoot(name, H, scale=1.0, tilt=7, k=1.0, spp=640, dist=5.0, exposure=.1, yaw=0):
    trophy_studio(H, k=k); obs = [o for o in bpy.context.scene.objects if o.type == 'MESH' and not o.name.startswith('sb')]; a = math.radians(tilt); d = H * dist; ya = math.radians(yaw); camera((math.sin(ya) * d * math.cos(a), -d * math.cos(a) * math.cos(ya), H * .5 + d * math.sin(a)), (0, 0, H * .5), 85); bpy.context.scene.view_settings.exposure = exposure
    fit(obs, (.94, .965), (.5, 0), scale); pl = [o for o in obs if o.name.startswith('plate')]
    if pl: import json; x0, y0, x1, y1 = bounds2d(pl); os.makedirs(f'{OUT}/trophies', exist_ok=True); json.dump([round(x0, 4), round(1 - y1, 4), round(x1 - x0, 4), round(y1 - y0, 4)], open(f'{OUT}/trophies/{name}.json', 'w'))
    render(f'{OUT}/trophies/{name}.webp', 90, thumb=240)
