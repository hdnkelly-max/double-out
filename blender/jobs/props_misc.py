"""Card packs, coins, cash, crate, medals, flights, stems, points, gear. usage: props_misc.py [n/m | name,name] [prev]"""
import sys, os; os.system(sys.executable + ' -m pip install -q scipy') if os.environ.get('GITHUB_ACTIONS') else 0
if 'prev' in sys.argv: os.environ['PREV'] = '1'; sys.argv.remove('prev')
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'props'))
from trophylib import *
import dartlib as DL
MARK = Image.open(f'{HERE}/tops_mark.png').convert('RGBA')
def mark(s, c=None):
    m = MARK.resize((s, s), Image.LANCZOS)
    if c: g = Image.new('RGBA', m.size, (*c, 255)); g.putalpha(m.split()[3]); return g
    return m
def objs(): return [o for o in bpy.context.scene.objects if o.type == 'MESH' and not o.name.startswith('sb')]
def table_light(R=10, k=1.):
    """one rig for every small object: strip key upper left, hairline, cool rim right, black between"""
    q = R / 10; sb = lambda p, w, h, P, c, **kw: softbox([a * q for a in p], (0, 0, 0), w * q, h * q, P * k, c, **kw)
    sb((-24, -22, 26), 18, 24, 5.6, (1, .95, .87), edge=.7); sb((-30, -8, 4), 4, 36, 7, (1, .93, .82), edge=.6); sb((26, 14, 14), 10, 34, 10, (.60, .76, 1), edge=.5); sb((-12, 26, 22), 26, 10, 6, (1, .80, .56), edge=.6); sb((4, -14, 34), 24, 20, 1.6, (1, .97, .92), edge=.8); sb((10, -40, 4), 30, 30, 1.5, (.95, .96, 1), edge=.95); world((.045, .048, .055), (.014, .013, .013))
def out(name, w=700, h=700, loc=(0, -60, 16), look=(0, 0, 0), fill=(.95, .95), kb=52, spp=640, lens=85, R=10, k=1., exposure=.1, folder='misc', fstop=None):
    P = objs(); table_light(R, k); camera(loc, look, lens, fstop=fstop); bpy.context.scene.view_settings.exposure = exposure; fit(P, fill); render(f'{OUT}/{folder}/{name}.webp', kb)
# ------------------------------------------------------------------ card pack
def pack_art(back=False):
    W, H = 1400, 2400; g = np.linspace(0, 1, H)[:, None]; x = np.linspace(-1, 1, W)[None]; r = np.hypot(x * 1.0, (g - .43) * 1.9); a = np.zeros((H, W, 3)); red = np.array([200, 22, 30.]); blk = np.array([13, 13, 15.]); k = np.clip(1.25 - r * 1.15, 0, 1)[..., None]; a = blk + (red - blk) * k ** 1.5; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im, 'RGBA'); cx, cy, R = W / 2, H * .43, 640
    for i in range(20):                              # a dartboard drawn as sunburst
        a0 = -99 + i * 18
        if i % 2 == 0: d.pieslice([cx - R, cy - R, cx + R, cy + R], a0, a0 + 18, fill=(0, 0, 0, 105))
        d.arc([cx - R * .80, cy - R * .80, cx + R * .80, cy + R * .80], a0 + .8, a0 + 17.2, fill=(232, 184, 74, 235) if i % 2 else (244, 236, 220, 200), width=34); d.arc([cx - R * .5, cy - R * .5, cx + R * .5, cy + R * .5], a0 + 1.2, a0 + 16.8, fill=(232, 184, 74, 235) if i % 2 else (244, 236, 220, 200), width=26)
    for q in (1.0, .83, .77): d.ellipse([cx - R * q, cy - R * q, cx + R * q, cy + R * q], outline=(232, 184, 74, 220), width=6)
    d.ellipse([cx - 330, cy - 330, cx + 330, cy + 330], fill=(13, 13, 15, 255), outline=(232, 184, 74, 255), width=14); m = mark(470); im.paste(m, (int(cx - 235), int(cy - 215)), m); F = font('Bebas', 330); d.text((cx, H * .775), 'TOPS', font=F, fill=(244, 236, 220, 255), anchor='mm'); d.text((cx, H * .862), 'CARD PICK' if not back else 'SERIES FOUR', font=font('Bebas', 130), fill=(232, 184, 74, 255), anchor='mm'); d.rectangle([W * .2, H * .905, W * .8, H * .907], fill=(244, 236, 220, 160)); d.text((cx, H * .928), 'SEASON FOUR  ·  214 CARDS', font=font('FiraB', 48), fill=(244, 236, 220, 220), anchor='mm'); d.text((cx, H * .105), 'WALK-ONS  ·  LEGENDS  ·  PUB STORIES', font=font('FiraB', 46), fill=(244, 236, 220, 200), anchor='mm'); return im
def pack(tilt=0, torn=False, art=None):
    w, h = 6.6, 11.4; nx, nz = (170, 280) if D == 1 else (420, 700); u = np.linspace(-1, 1, nx); v = np.linspace(0, 1, nz); U, V = np.meshgrid(u, v); sl = .085; body_ = np.clip((V - sl) / (1 - 2 * sl), 0, 1); T = 1.05 * np.clip(1 - np.abs(U) ** 3.2, 0, 1) ** .55 * np.clip(1 - np.abs(body_ * 2 - 1) ** 5, 0, 1) ** .6 * ((V > sl) & (V < 1 - sl)); rs = np.random.RandomState(3); n = np.zeros_like(U)
    for i in range(46):                              # pulled wrinkles that start at the seals and the side folds
        top = rs.rand() < .5; x0 = rs.uniform(-1, 1); L = rs.uniform(.08, .26); wd = rs.uniform(.03, .085); d0 = (V - sl) if not top else (1 - sl - V); n += rs.uniform(-.16, .16) * np.exp(-((U - x0 - rs.uniform(-.4, .4) * d0) / wd) ** 2) * np.exp(-np.clip(d0, 0, 9) / L) * (d0 > 0) * sstep(0, .02, d0)
    for i in range(16): z0, s = rs.rand(), rs.choice([-1, 1]); n += rs.uniform(-.10, .10) * np.exp(-((V - z0 - .1 * (1 - U * s)) / rs.uniform(.012, .03)) ** 2) * np.exp(-(1 - U * s) / rs.uniform(.15, .4))
    cr = .05 * np.sin(U * w * 7.5 * np.pi) * ((V <= sl) | (V >= 1 - sl)); zig = np.where(V < 1e-6, .10 * np.abs(((U * w * 1.6) % 1) - .5) * 2, 0) - np.where(V > 1 - 1e-6, .10 * np.abs(((U * w * 1.6) % 1) - .5) * 2, 0); xs = U * w / 2 * (1 - .030 * np.sin(np.pi * body_) ** .8 + .012 * np.sin(V * 23)); O = []; bend = .22 * np.sin(V * 3.0) + .10 * U * V
    for sg, bk in ((-1, False), (1, True)):
        y = sg * (T / 2 + n * (T > .1) * .9) + cr + bend; P = np.stack([xs, y, (V - .5) * h + zig], -1); o = grid_mesh('pk', P, uv=np.stack([(U * (-1 if bk else 1) + 1) / 2, V], -1)); o.data.flip_normals() if sg > 0 else None; m = mat('foil', metal=.62, rough=.27, coat=.5, coatr=.08); tex(m, art or pack_art(bk)); bump(m, (1, 1, 1), 5, .10, .02, 4); rough_noise(m, .16, .34, .9); setm(o, m); O.append(o)
    e = link(bpy.data.objects.new('pack', None)); [setattr(o, 'parent', e) for o in O]; return e, O
def card(face=False, art=None):
    a = [(math.cos(q), math.sin(q)) for q in np.linspace(0, np.pi / 2, 9)]; w, h, r = 3.05, 4.3, .28; pts = [(sx * (w - r) + (c if sx * sy > 0 else s) * r * sx, sy * (h - r) + (s if sx * sy > 0 else c) * r * sy) for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1)) for c, s in a]; o = poly_mesh('card', [(x, 0, z) for x, z in pts], [tuple(range(len(pts)))[::-1]]); L = o.data.uv_layers.new(name='UV')
    for lp in o.data.loops: v = o.data.vertices[lp.vertex_index].co; L.data[lp.index].uv = (v.x / (2 * w) + .5, v.z / (2 * h) + .5)
    solid(o, .07, 0); im = art
    if im is None:
        im = Image.new('RGB', (1000, 1410), (14, 14, 16)); d = ImageDraw.Draw(im); d.rounded_rectangle([34, 34, 966, 1376], 50, outline=(232, 184, 74), width=9); d.rounded_rectangle([56, 56, 944, 1354], 36, outline=(120, 16, 22), width=5)
        for i in range(20):
            a0 = -99 + i * 18; d.pieslice([130, 335, 870, 1075], a0, a0 + 18, fill=(150, 16, 24) if i % 2 else (24, 24, 27)); d.arc([200, 405, 800, 1005], a0, a0 + 18, fill=(232, 184, 74), width=16)
        d.ellipse([330, 535, 670, 875], fill=(14, 14, 16), outline=(232, 184, 74), width=8); m = mark(250); im.paste(m, (375, 588), m)
    m = mat('card', rough=.26, coat=.8, coatr=.08); tex(m, im); return setm(o, m)
def T_pack(): e, O = pack(); e.rotation_euler = (0, math.radians(-7), math.radians(-24)); out('pack', 700, 900, (0, -60, 5), k=1.1)
def T_pack_open():
    for i, (x, z, r) in enumerate(((-1.5, 3.3, -13), (1.6, 3.0, 12), (0, 4.6, -1))): c = card(); c.location = (x, .55 - i * .16, z); c.rotation_euler = (0, math.radians(r), math.radians(-14))
    e, O = pack(); e.rotation_euler = (0, 0, math.radians(-14)); e.location = (0, -.6, -3.2)
    for o in O:                                      # torn along the top
        me = o.data; import bmesh; b = bmesh.new(); b.from_mesh(me); rs = np.random.RandomState(6); k = rs.rand(60); cut = lambda x: 3.2 + .42 * np.interp((x + 3.4) * 8, np.arange(60), k) + .18 * math.sin(x * 2); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z > cut(v.co.x)], context='VERTS'); b.to_mesh(me); b.free()
    out('pack_open', 700, 900, (0, -60, 8), k=1.1)
def T_cards():
    for i, r in enumerate((-19, -2, 15)): c = card(); c.location = (i * 1.9 - 1.9, -i * .3, .0 - abs(i - 1) * .3); c.rotation_euler = (0, math.radians(r), math.radians(-18))
    out('cards', 800, 700, (0, -60, 6))
# ------------------------------------------------------------------ money and prestige
def coin(z=0, x=0, y=0, rot=0, m=None, rm=None, face='one'):
    R, th = 2.0, .34; a = np.linspace(0, 2 * np.pi, 360 if D > 1 else 180, endpoint=False); pr = rounded([(R - .06, 0), (R, .05), (R, th - .05), (R - .06, th), (R - .22, th), (R - .28, th - .05)], .025, 3); rr = np.array([p[0] for p in pr]); zz = np.array([p[1] for p in pr]); mil = np.where((zz > .06) & (zz < th - .06), .028, 0)[:, None] * (np.abs(np.sin(a * 60)) ** .6)[None]; Rr = rr[:, None] - mil; o = grid_mesh('coin', np.stack([Rr * np.cos(a), Rr * np.sin(a), np.repeat(zz[:, None], len(a), 1)], -1), True); setm(o, rm); H, G = COIN; n = 260 if D > 1 else 130; t = np.linspace(0, 1, n); an = np.linspace(0, 2 * np.pi, n * 2, endpoint=False); q = [350 - np.outer(t, np.sin(an)) * 335, 350 + np.outer(t, np.cos(an)) * 335]; h = map_coordinates(H, q, order=1); cav = map_coordinates(np.clip(np.clip(gf(H, 9) - H, 0, 1) * 2, 0, 1), q, order=1); f = grid_mesh('face', np.stack([np.outer(t, np.cos(an)) * (R - .27), np.outer(t, np.sin(an)) * (R - .27), th - .06 + h * .10], -1), True, attrs={'Rel': np.stack([0 * h, cav, 0 * h, 1 + 0 * h], -1)}); setm(f, m); e = link(bpy.data.objects.new('coin', None)); o.parent = e; f.parent = e; e.location = (x, y, z); e.rotation_euler = (0, 0, rot); return e
COIN = None
def coin_setup():
    global COIN
    i = cv(); m = mark(330).split()[3]; i.paste(255, (185, 150), m); b = board(300)[0] * .34; COIN = (np.maximum(np.maximum(b * (arr(i.filter(ImageFilter.MaxFilter(21))) < .5), pillow(i, 16) * .95), 0), None); return metal('cf', GOLD, .17, GOLD, .8, True, turned=False), metal('cr', GOLD, .16)
def T_coins():
    m, r = coin_setup(); rs = np.random.RandomState(8); 
    for x, y, n in ((-2.4, .6, 7), (2.0, 1.4, 11), (.2, -2.6, 4)):
        for i in range(n): coin(i * .345, x + rs.uniform(-.09, .09), y + rs.uniform(-.09, .09), rs.rand() * 6, m, r)
    e = coin(2.0, 4.6, -2.0, 0, m, r); e.rotation_euler = (math.radians(74), math.radians(8), math.radians(26)); e.location = (4.4, -1.9, 1.85); out('coins', 700, 620, (6, -56, 26), (0, 0, 1.5), R=9)
def T_coin(): m, r = coin_setup(); e = coin(0, 0, 0, 0, m, r); e.rotation_euler = (math.radians(74), 0, math.radians(24)); out('coin', 400, 400, (0, -40, 2), R=6, kb=30)
def note_art():
    W, H = 1500, 700; im = Image.new('RGB', (W, H), (206, 214, 190)); d = ImageDraw.Draw(im); g = (28, 84, 58)
    for k in range(0, 60): d.line([(x, 350 + 300 * math.sin(x / 170 + k * .105) * (.4 + k / 100)) for x in range(0, W, 12)], fill=(172, 194, 160), width=2)
    d.rectangle([24, 24, W - 24, H - 24], outline=g, width=10); d.rectangle([44, 44, W - 44, H - 44], outline=g, width=3); d.ellipse([W / 2 - 225, 125, W / 2 + 225, 575], fill=(188, 204, 172), outline=g, width=9); m = mark(300, g); im.paste(m, (W // 2 - 150, 205), m); [d.text((x, y), '100', font=font('Bebas', 170), fill=g, anchor='mm') for x, y in ((210, 150), (W - 210, 150), (210, H - 140), (W - 210, H - 140))]; d.text((W / 2, 84), 'TOPS PRIZE FUND', font=font('Cinzel', 52), fill=g, anchor='mm'); return im
def T_cash():
    rs = np.random.RandomState(2); A = note_art(); pm = mat('paper', (.55, .60, .48), 0, .8); em = mat('edge', (.42, .47, .37), 0, .9)
    def bundle(x, y, z, r, n=34):
        for i in range(n):
            u = np.linspace(-1, 1, 24); v = np.linspace(-1, 1, 6); U, V = np.meshgrid(u, v); cur = .10 * (np.abs(U) ** 2.4) * (i / n + .2); pinch = 1.55 * (1 - .10 * np.exp(-(U / .16) ** 2)); P = np.stack([U * 7.5, V * 3.5, i / n * pinch + cur * 1.4], -1); o = grid_mesh('nt', P, uv=np.stack([(U + 1) / 2, (V + 1) / 2], -1)); o.location = (x + rs.normal() * .05, y + rs.normal() * .05, z); o.rotation_euler = (0, 0, r + rs.normal() * .006)
            if i == n - 1: m = mat('nt', rough=.7); tex(m, A); setm(o, m)
            else: setm(o, pm if i % 2 else em)
        q = rounded([(-.95, -3.56, -.02), (-.95, -3.56, 1.45), (-.95, 3.56, 1.45), (-.95, 3.56, -.02)], .1) if 0 else None; b = box('band', 1.9, 7.16, 1.46, (x, y, z + .70), .05); b.rotation_euler = (0, 0, r); setm(b, mat('band', (.62, .012, .018), 0, .5))
    bundle(-.6, 1.4, 0, .10); bundle(.6, -.6, 1.62, -.16); bundle(0, .5, 3.24, .30); out('cash', 760, 560, (-14, -52, 34), (0, 0, 2), R=13)
def T_crate():
    w = W_('oak') if 'W_' in globals() else timber('oak', *WOOD['oak']); wm = [timber('p%d' % i, tuple(c * k for c in WOOD['oak'][0]), tuple(c * k for c in WOOD['oak'][1]), .12, .8, 'X') for i, k in enumerate((1, .82, 1.15))]; im = Image.new('RGBA', (1600, 1000), (0, 0, 0, 0)); d = ImageDraw.Draw(im); m = mark(420, (170, 20, 26)); im.paste(m, (590, 60), m); d.text((800, 640), 'TOPS', font=font('Bebas', 360), fill=(170, 20, 26, 255), anchor='mm'); d.text((800, 860), 'SPONSOR PARCEL', font=font('Bebas', 120), fill=(28, 22, 18, 255), anchor='mm'); W, H, Dp = 16, 10, 11
    for i in range(4):
        z = 1.25 + i * 2.5
        for sy, L in ((-1, W), (1, W)): setm(box('pl', L, .7, 2.34, (0, sy * (Dp / 2), z), .09), wm[i % 3])
        for sx in (-1, 1): o = box('pl', Dp - .7, .7, 2.34, (sx * (W / 2 - .35), 0, z), .09); o.rotation_euler = (0, 0, math.pi / 2); setm(o, wm[(i + 1) % 3])
    mt = metal('st', (.20, .20, .21), .42, turned=False)
    for sx in (-1, 1):
        for sy in (-1, 1):
            setm(box('an', 1.5, .14, 10.1, (sx * (W / 2 - .7), sy * (Dp / 2 + .40), 5), .04), mt); setm(box('an2', .14, 1.5, 10.1, (sx * (W / 2 + .06), sy * (Dp / 2 - .35), 5), .04), mt)
            for z in (1.2, 3.7, 6.2, 8.7): bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=.2, location=(sx * (W / 2 - .7), sy * (Dp / 2 + .47), z)); setm(bpy.context.object, metal('rv', (.6, .6, .6), .25, turned=False))
    P = np.array([[[-5.6, -Dp / 2 - .365, 1.2], [5.6, -Dp / 2 - .365, 1.2]], [[-5.6, -Dp / 2 - .365, 8.2], [5.6, -Dp / 2 - .365, 8.2]]]); o = grid_mesh('st', P, uv=np.array([[[0, 0], [1, 0]], [[0, 1], [1, 1]]]), smooth=False); sm = mat('st', rough=.8); t = tex(sm, im); mu = sm.node_tree.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = .88; sm.node_tree.links.new(t.outputs[1], mu.inputs[0]); sm.node_tree.links.new(mu.outputs[0], bs(sm).inputs['Alpha']); setm(o, sm); rs = np.random.RandomState(1); stw = mat('straw', (.62, .42, .16), 0, .7)
    for i in range(150): x, y = rs.uniform(-7, 7), rs.uniform(-4.6, 4.6); a = rs.rand() * 6.28; L = rs.uniform(1.5, 4); z = 9.2 + rs.rand() * 1.3; Q = catmull([(x, y, z), (x + L * .5 * math.cos(a), y + L * .5 * math.sin(a), z + rs.uniform(.2, 1.1)), (x + L * math.cos(a + .4), y + L * math.sin(a + .4) * .8, z - .3)], 5); Q[:, 0] = np.clip(Q[:, 0], -7.2, 7.2); Q[:, 1] = np.clip(Q[:, 1], -4.8, 4.8); setm(sweep('sw', Q, .06, 5), stw)
    e, O = pack(); e.location = (-3.4, .6, 11.6); e.rotation_euler = (math.radians(-10), math.radians(-16), math.radians(-12)); e.scale = (.82,) * 3; DL.FAT = 1.0
    from dartspecs import SPECS
    for k, (nm, x, r) in enumerate((('sp_loosescrew', 2.4, 10), ('razor', 4.6, 24))): e2, o2 = DL.dart(SPECS[nm]); e2.rotation_euler = (0, math.radians(-90 + r), 0); e2.location = (x, 1.0 - k, 12.0)
    out('crate', 760, 800, (-15, -56, 26), (0, 0, 7), R=16, k=1.05)
def star(R=3.0, r=1.32, th=.75, m=None, y=0, z=0):
    V = [((R if i % 2 == 0 else r) * math.sin(i * math.pi / 5), 0, (R if i % 2 == 0 else r) * math.cos(i * math.pi / 5)) for i in range(10)]; V = V + [(0, -th, 0), (0, th, 0)]; o = poly_mesh('star', V, [(i, (i + 1) % 10, 10) for i in range(10)] + [((i + 1) % 10, i, 11) for i in range(10)]); bevel(o, .06, 3, 10); o.location = (0, y, z); return setm(o, m)
def medal(col=(.45, .008, .012), centre='star', rib=False):
    g = metal('g', GOLD, .16); R = 4.4; o = setm(lathe_z('rim', rounded([(3.5, .1), (3.6, .55), (3.85, .62), (4.3, .60), (4.5, .35), (4.5, -.35), (4.3, -.5), (.01, -.5)], .08, 4), 200), g); en = setm(lathe_z('en', [(3.62, .30), (1.8, .22), (.01, .20)], 160), mat('en', col, .5, .16, coat=1, coatr=.02)); P = [o, en]
    for k in range(40): a = k / 40 * 6.2832; bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=.16, location=(4.08 * math.cos(a), 4.08 * math.sin(a), .62)); b = bpy.context.object; b.data.polygons.foreach_set('use_smooth', [True] * len(b.data.polygons)); setm(b, g); P.append(b)
    e = link(bpy.data.objects.new('m', None)); [setattr(q, 'parent', e) for q in P]; e.rotation_euler = (math.radians(90), 0, 0); s = star(2.9, 1.28, .85, metal('s', GOLD, .13, turned=False), -.30) if centre == 'star' else None; return e
def T_xp(): medal(); [setattr(o, 'rotation_euler', o.rotation_euler) for o in objs()]; out('xp', 500, 500, (15, -40, 9), R=7, kb=36)
def T_medal():
    medal()
    for s in (1, -1): t = np.linspace(0, 1, 30); c = np.stack([s * (.4 + 3.1 * t), .5 + .35 * np.sin(t * 5), 4.0 + 8.2 * t], -1); n = np.array([.92 * s * 1.0, 0, -.38]) * 1.35; q = np.array([[c_ + n * k for k in (-1, -.55, -.5, .5, .55, 1)] for c_ in c]); o = grid_mesh('rb', q); solid(o, .06, 0); o.data.materials.append(mat('r', (.42, .008, .012), 0, .42, sheen=.5)); o.data.materials.append(mat('w', (.80, .78, .72), 0, .42, sheen=.5)); o.data.polygons.foreach_set('material_index', np.tile([0, 0, 0, 0, 0], 29).astype(np.int32)); [setattr(p, 'material_index', 1) for i, p in enumerate(o.data.polygons) if i % 5 in (0, 4)]
    setm(sweep('lp', np.array([[.95 * math.cos(a), .2, 4.9 + .75 * math.sin(a)] for a in np.linspace(0, 6.2832, 40)]), .15, 12), metal('l', GOLD, .15)); out('medal', 560, 800, (13, -56, 8), (0, 0, 3), R=10)
# ------------------------------------------------------------------ flights, stems, points
FL = {h[1:]: n for h, n in [['#ff8a00', 'Blaze'], ['#1f1f1f', 'Blackout'], ['#e9e4d8', 'Chalk'], ['#ff3ea5', 'Hot pink'], ['#00c2a8', 'Teal'], ['#c0c0c0', 'Silver'], ['#d4af37', 'Gold leaf'], ['#7a0019', 'Claret'], ['#2b59ff', 'Royal'], ['#9be15d', 'Lime'], ['#5b2a86', 'Grape'], ['#ff2d2d', 'Signal'], ['#00e5ff', 'Ice'], ['#ffd400', 'Taxi'], ['#ff7b9c', 'Flamingo'], ['#3d3d3d', 'Gunmetal'], ['#0a7d46', 'Bottle'], ['#ff5500', 'Hi-vis'], ['#a0d8ef', 'Sky'], ['#f5f5dc', 'Ivory'], ['#f0b23a', ''], ['#ff5c5c', ''], ['#4cd2ff', ''], ['#ffffff', ''], ['#36a364', ''], ['#b26bff', '']]}
FL.update({'c6f36b': 'Club', '9aa7a5': 'Steel', 'c49a52': 'Nine-Dart', 'e0a030': 'Jug', '7b2fbe': 'Palace', 'd8282f': 'Double Top', '1a1a1a': 'All Black', '2c8cff': 'Tour', 'f2b705': 'Cruiser', 'e8564a': 'Snapper', 'ff7a1a': 'Flame', 'c9554a': 'Lantern'})
def dart_part(kind, sp, name, folder, zoom=(560, 420), dl=30, off=0):
    obs = []
    if kind == 'flight': s, xb = DL.stem(sp); obs = s + DL.flights(sp, xb)
    elif kind == 'stem': s, xb = DL.stem(sp); obs = s
    elif kind == 'point': obs = DL.point(sp)
    M, x, v, u = DL.frame(27, dl, 24); e = link(bpy.data.objects.new('p', None)); P = objs(); c = (max(o.data.vertices[i].co.x for o in P for i in range(0, len(o.data.vertices), 7)) + min(o.data.vertices[i].co.x for o in P for i in range(0, len(o.data.vertices), 7))) / 2
    for o in P: o.parent = e; o.location.x -= c
    e.matrix_world = M; DL.studio(x, v, u, [o for o in P if not DL.is_print(o)], [o for o in P if DL.is_print(o)] or P, 1., 60); camera((0, -26, 0), (0, 0, 0), 90); fit(P, (.94, .94)); render(f'{OUT}/{folder}/{name}.webp', 30)
def flight_id(h):
    L = sum(c * w for c, w in zip(rgb8(h), (.3, .59, .11))); d = '%02x%02x%02x' % tuple(int(c * .62) for c in rgb8(h)); li = '%02x%02x%02x' % tuple(int(c + (255 - c) * .45) for c in rgb8(h)); keys = list(FL); ps = ['band', 'chev', 'stripes', 'wave', 'split', 'gem', 'pin', 'bolt']; ac = '#' + (li if L < 90 else d)
    return dict(L=20, D=7, base='tung', g=[], stem=dict(c='#17181a' if L > 60 else '#c8ccd2', ty='ali', len=26), fl=dict(bg='#' + h, ac=ac, a2='#' + (d if L < 90 else li), p=ps[keys.index(h) % 8], tx='TOPS', tc='#ffffff' if L < 165 else '#141416', sh='std', f='Bebas'))
SHAFT = dict(short=dict(c='#1a1c1f', len=26), med=dict(c='#b3141b', len=36), long=dict(c='#6fb6e2', ty='poly', len=48), carbon=dict(c='#26282b', ty='ali', len=36), spin=dict(c='#2a4a86', ty='spin', len=38))
PT = dict(std=dict(len=32), long=dict(len=41, swiss=1), black=dict(len=36, m='black', swiss=1), gold=dict(len=36, m='gold', swiss=1)); FSH = dict(standard=('std', '#17181b', '#d4202a', 'NO.2'), slim=('slim', '#16407f', '#8fd3ff', 'SLIM'), kite=('kite', '#2a7d46', '#d8f5dd', 'KITE'), pear=('pear', '#7a1220', '#f2c14e', 'PEAR'))
def T_board():
    m = mat('sis', (.5, .5, .5), 0, .85); im = Image.new('RGB', (2000, 2000), (14, 14, 15)); d = ImageDraw.Draw(im); nums = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]; c = 1000; f = lambda r, a0, col: d.pieslice([c - r, c - r, c + r, c + r], a0, a0 + 18, fill=col); K, W, RD, GR = (20, 20, 21), (222, 205, 168), (178, 30, 34), (20, 104, 62); u = 750 / 170
    for i in range(20): a0 = -99 + i * 18; dk = i % 2 == 0; [f(r * u, a0, col) for r, col in ((170, RD if dk else GR), (162, K if dk else W), (107, RD if dk else GR), (99, K if dk else W))]; a = math.radians(-90 + i * 18); d.text((c + 860 * math.cos(a), c + 860 * math.sin(a)), str(nums[i]), font=font('Bebas', 150), fill=(226, 224, 218), anchor='mm')
    d.ellipse([c - 15.9 * u, c - 15.9 * u, c + 15.9 * u, c + 15.9 * u], fill=GR); d.ellipse([c - 6.35 * u, c - 6.35 * u, c + 6.35 * u, c + 6.35 * u], fill=RD); tex(m, im); bump(m, (1, 1, 1), 26, .5, .03, 4); R = 22.5; P = np.array([[[x * R, 0, z * R] for x in (-1, 1)] for z in (-1, 1)], float); a = np.linspace(0, 2 * np.pi, 160, endpoint=False); t = np.array([0.001, .5, .98, 1.0]); G = np.stack([np.outer(t, np.cos(a)) * R, np.repeat(np.array([0, 0, 0, .3])[:, None], 160, 1), np.outer(t, np.sin(a)) * R], -1); o = grid_mesh('bd', G[:, ::-1], True, uv=np.stack([np.outer(t, np.cos(a)) * .5 + .5, np.outer(t, np.sin(a)) * .5 + .5], -1)[:, ::-1]); setm(o, m); s = metal('wire', (.75, .75, .74), .22, turned=False); q = R / 1000 * u
    for r in (170, 162, 107, 99, 15.9, 6.35): setm(sweep('w', np.array([[r * q * math.cos(b), -.10, r * q * math.sin(b)] for b in np.linspace(0, 6.2832, 121)]), .075, 8), s)
    for i in range(20): b = math.radians(9 + i * 18); setm(sweep('w', [(r * q * math.cos(b), -.12, r * q * math.sin(b)) for r in (15.9, 60, 110, 170)], .07, 6), s)
    k = lathe_z('rim', rounded([(R, .2), (R + .5, .2), (R + .5, -3.6), (.01, -3.6)], .15), 200); k.rotation_euler = (math.radians(90), 0, 0); setm(k, mat('blk', (.012, .012, .013), 0, .5)); setm(sweep('num', np.array([[21.9 * math.cos(b), -.3, 21.9 * math.sin(b)] for b in np.linspace(0, 6.2832, 161)]), .11, 8), s); out('board', 560, 560, (50, -150, 26), R=40, folder='gear', kb=52)
def T_case():
    lm = mat('lea', (.020, .018, .018), 0, .5, coat=.2); bump(lm, (1, 1, 1), 5, .5, .03, 5); setm(box('c1', 19, 9.5, 1.5, (0, 0, .75), .55), lm); lid_ = box('c2', 19, 9.5, 1.2, (0, 0, 0), .5); lid_.location = (0, 6.5, 4.4); lid_.rotation_euler = (math.radians(66), 0, 0); setm(lid_, lm); setm(box('fo', 17.4, 8.0, .5, (0, 0, 1.45), .12), mat('foam', (.10, .008, .010), 0, .95, sheen=.5)); g = metal('z', (.75, .74, .72), .22, turned=False)
    P = [(x, y, 1.62) for x, y in ((-9.1, 4.3), (-9.1, -4.0), (-8.6, -4.5), (8.6, -4.5), (9.1, -4.0), (9.1, 4.3))]; setm(sweep('zip', catmull(P, 8), .09, 8), g); pl = plate('TOPS', 4.4, 1.5, 0, 0, flat_y=0, col=GOLD, f='Bebas'); 
    for o in [o for o in bpy.context.scene.objects if o.name.startswith(('plate', 'pe', 'pin'))]: o.matrix_world = Matrix.Translation((0, 5.4, 5.0)) @ Matrix.Rotation(math.radians(-24), 4, 'X') @ o.matrix_world
    from dartspecs import SPECS
    for i, y in enumerate((-2.4, 0, 2.4)): e, o = DL.dart(SPECS['power']); e.location = (0, y, 2.3); e.rotation_euler = (math.radians(12), 0, 0)
    out('case', 700, 560, (-22, -52, 34), (0, 1, 2), R=14, folder='gear', kb=52)
def T_coach():
    b = box('cb', 15, .7, 21, (0, 0, 10.5), .35); setm(b, timber('cb', *WOOD['oak'], .3, .7)); im = Image.new('RGB', (1000, 1400), (240, 236, 226)); d = ImageDraw.Draw(im); d.text((500, 120), 'PRACTICE PLAN', font=font('Bebas', 130), fill=(24, 24, 27), anchor='mm')
    for i, t in enumerate(('60 AT TREBLE 20', 'ROUND THE CLOCK', 'DOUBLES: 32, 16, 8', '121 TO FINISH', 'BOB\'S 27')): y = 290 + i * 150; d.rectangle([90, y - 36, 162, y + 36], outline=(24, 24, 27), width=7); d.text((210, y), t, font=font('FiraB', 74), fill=(30, 30, 34), anchor='lm'); (d.line([(102, y - 4), (124, y + 26), (176, y - 52)], fill=(200, 24, 30), width=14) if i < 3 else 0)
    d.ellipse([360, 1080, 640, 1360], outline=(60, 60, 66), width=6); d.ellipse([485, 1205, 515, 1235], fill=(200, 24, 30)); d.line([(500, 1080), (500, 1360)], fill=(60, 60, 66), width=4); d.line([(360, 1220), (640, 1220)], fill=(60, 60, 66), width=4); o = grid_mesh('pp', np.array([[[x, -.42 - .12 * abs(x) / 6 * (z > 15), z] for x in (-6.6, 0, 6.6)] for z in (1.0, 10, 19.0)]), uv=np.array([[[u, v] for u in (0, .5, 1)] for v in (0, .5, 1)])); m = mat('pp', rough=.75); tex(m, im); solid(o, .05, 0); setm(o, m); s = metal('cl', (.80, .80, .79), .18, turned=False); setm(box('cl', 6.4, .8, 2.2, (0, -.75, 19.7), .28), s); r = setm(sweep('rg', np.array([[1.0 * math.cos(a), -.9, 21.0 + 1.0 * math.sin(a)] for a in np.linspace(0, 6.2832, 40)]), .16, 12), s)
    w = setm(lathe_x('pen', rounded([(-6, .01), (-5.4, .14), (-4.6, .36), (5, .36), (5.3, .28), (5.3, .01)], .05), 40), mat('pen', (.62, .010, .016), 0, .2, coat=1)); w.location = (6.6, -.95, 9); w.rotation_euler = (0, math.radians(-76), 0); [setattr(q, 'rotation_euler', q.rotation_euler) for q in ()]; out('coach', 560, 700, (24, -70, 22), (0, 0, 10.5), R=16, folder='gear', kb=52)
def finish(n, b): from dartspecs import SPECS; sp = dict(SPECS['razor']); sp['base'] = b; sp['reg'] = []; sp['stem'] = dict(c='#17181a', ty='ali'); e, obs = DL.dart(sp); [bpy.data.objects.remove(o) for o in list(bpy.context.scene.objects) if o.name.startswith(('wing', 'edge', 'pr'))]; M, x, v, u = DL.frame(27, 40, 24); e.matrix_world = M; P = objs(); DL.studio(x, v, u, P, P[:1]); camera((0, -27, 0), (0, 0, 0), 90); fit(P, (.94, .94)); render(f'{OUT}/parts/{n}.webp', 40)
JOBS = {k[2:]: (v, 760 if k in ('T_cash',) else 700) for k, v in list(globals().items()) if k.startswith('T_')}
for h_ in FL: JOBS['fl_' + h_] = ((lambda h=h_: dart_part('flight', flight_id(h), h, 'flights')), 0)
for k_ in SHAFT: JOBS['shaft_' + k_] = ((lambda k=k_: dart_part('stem', dict(L=20, stem=dict(SHAFT[k])), 'shaft_' + k, 'parts')), 0)
for k_ in PT: JOBS['point_' + k_] = ((lambda k=k_: dart_part('point', dict(L=20, pt=PT[k]), 'point_' + k, 'parts')), 0)
for k_ in FSH: JOBS['flight_' + k_] = ((lambda k=k_: dart_part('flight', dict(L=20, stem=dict(c='#17181a', len=24), fl=dict(bg=FSH[k][1], ac=FSH[k][2], a2='#ffffff', p='pin', tx=FSH[k][3], tc='#ffffff', sh=FSH[k][0], f='Bebas')), 'flight_' + k, 'parts')), 0)
JOBS['barrel_gold'] = ((lambda: finish('barrel_gold', 'gold')), 0); JOBS['barrel_black'] = ((lambda: finish('barrel_black', 'black')), 0)
DIM = dict(pack=(700, 900), pack_open=(700, 900), cards=(800, 700), coins=(700, 620), coin=(400, 400), cash=(760, 560), crate=(760, 800), xp=(500, 500), medal=(560, 800), board=(560, 560), case=(700, 560), coach=(560, 700))
if __name__ == '__main__':
    a = sys.argv[1] if len(sys.argv) > 1 else ''; ids = list(JOBS)
    if '/' in a: n, m = map(int, a.split('/')); ids = ids[n::m]
    elif a: ids = [i for q in a.split(',') for i in JOBS if i == q or (q.endswith('*') and i.startswith(q[:-1]))]
    bad = []
    for i in ids:
        w, h = DIM.get(i, (560, 420) if i.startswith(('fl_', 'flight_')) else (560, 360))
        try: reset(w, h, 512); JOBS[i][0]()
        except Exception: import traceback; traceback.print_exc(); bad.append(i)
    if bad: print('FAILED', bad); sys.exit(1)
