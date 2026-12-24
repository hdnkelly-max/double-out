"""Trophies. usage: props_trophies.py [n/m | id,id]. Writes trophies/<id>.webp (700x900, transparent, stands on the bottom edge). Level titles keep the game's ids, event trophies are ev_<event id>."""
import sys, os; os.system(sys.executable + ' -m pip install -q scipy') if os.environ.get('GITHUB_ACTIONS') else 0
if 'prev' in sys.argv: os.environ['PREV'] = '1'; sys.argv.remove('prev')
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'props'))
from trophylib import *
W_ = lambda n, **k: timber(n, *WOOD[n], **k)
CUPS = dict(   # outer (r, z) for a cup one unit high, then the lip and the inside
  loving=([(.335, 0), (.34, .012), (.325, .032), (.27, .052), (.17, .085), (.095, .135), (.066, .20), (.075, .232), (.112, .252), (.112, .266), (.075, .286), (.085, .318), (.17, .355), (.275, .425), (.335, .53), (.352, .65), (.34, .77), (.338, .87), (.37, .95), (.408, .992), (.415, 1.004)], [(.405, 1.010), (.375, .985), (.335, .92), (.315, .84), (.31, .6), (.22, .45), (.01, .40)]),
  bell=([(.29, 0), (.295, .012), (.28, .03), (.20, .055), (.10, .10), (.058, .18), (.052, .27), (.075, .305), (.105, .318), (.075, .335), (.11, .37), (.215, .43), (.28, .54), (.305, .68), (.325, .82), (.365, .94), (.41, .994), (.415, 1.004)], [(.405, 1.010), (.36, .97), (.315, .86), (.28, .66), (.20, .48), (.01, .43)]),
  bowl=([(.33, 0), (.335, .02), (.32, .045), (.23, .075), (.145, .13), (.115, .21), (.13, .25), (.17, .268), (.15, .29), (.23, .33), (.42, .43), (.545, .58), (.60, .76), (.598, .90), (.625, .975), (.64, 1.0)], [(.628, 1.012), (.595, .98), (.57, .90), (.56, .76), (.48, .58), (.30, .43), (.01, .38)]),
  urn=([(.28, 0), (.285, .012), (.27, .03), (.19, .055), (.10, .095), (.062, .155), (.075, .185), (.115, .20), (.08, .218), (.11, .25), (.23, .315), (.325, .42), (.352, .52), (.325, .63), (.245, .72), (.198, .775), (.195, .83), (.235, .91), (.315, .982), (.33, 1.002)], [(.32, 1.010), (.25, .95), (.175, .86), (.16, .78), (.01, .70)]),
  flute=([(.25, 0), (.255, .012), (.24, .03), (.15, .055), (.075, .10), (.048, .17), (.052, .25), (.085, .268), (.06, .29), (.085, .33), (.13, .42), (.165, .55), (.20, .72), (.255, .90), (.30, .992), (.305, 1.002)], [(.295, 1.008), (.24, .92), (.18, .72), (.14, .54), (.01, .42)]),
  wide=([(.36, 0), (.365, .012), (.35, .030), (.29, .048), (.19, .078), (.115, .125), (.085, .185), (.10, .215), (.15, .232), (.15, .246), (.10, .264), (.115, .295), (.24, .335), (.385, .41), (.46, .52), (.478, .64), (.462, .755), (.445, .84), (.47, .915), (.535, .975), (.555, 1.0)], [(.543, 1.010), (.49, .965), (.42, .87), (.42, .7), (.34, .48), (.01, .40)]))
def cup(kind, h, z, w=1., m=None, inner=GOLD, relief=None, gad=(), rs=.13, base=SIL, gilt=GOLD, hammered=0, anti=.75, bands=()):
    o, i = CUPS[kind]; k = h * w; m = m or metal('cup', base, rs, gilt, anti, True, hammered); body('cup', smooth([(r * k, z + q * h) for r, q in o]), m, relief, gad=gad); lip = [(o[-1][0] * k, z + o[-1][1] * h)] + [(r * k, z + q * h) for r, q in i]
    setm(lathe_z('in', smooth(lip, 8), 240 if D > 1 else 120), metal('inner', inner, .16, turned=True)); P = np.array(smooth(o, 14)); g = metal('band', gilt, .10)
    for q, d, hh in bands: r = np.interp(q, P[:, 1], P[:, 0]); setm(sweep('bd', np.array([[r * k * math.cos(a), r * k * math.sin(a), z + q * h] for a in np.linspace(0, 2 * np.pi, 181)]), hh, 12, d, up=(0, 0, 1)), g)
    return lambda q: np.interp(q, P[:, 1], P[:, 0]) * k
def lid(r, z, h, m, finial='ball', gm=None):
    p = smooth([(r * 1.04, z), (r * 1.05, z + h * .04), (r * .98, z + h * .10), (r * .86, z + h * .22), (r * .55, z + h * .42), (r * .20, z + h * .56), (r * .10, z + h * .66), (r * .16, z + h * .70), (r * .09, z + h * .74)]); body('lid', p, m); gm = gm or m
    if finial == 'ball': setm(lathe_z('fin', smooth([(r * .07, z + h * .72), (r * .17, z + h * .80), (r * .19, z + h * .88), (r * .11, z + h * .97), (r * .04, z + h * 1.03), (.001, z + h * 1.08)]), 64), gm)
    else: darts_top(0, 0, z + h * .72, finial, gm)
SH = [(-11, 0), (0, 0), (11, 0)]
def one_dart(L, m, seg=28):
    """a cast dart, tip down, length L, returns an empty"""
    k = L / 14; pr = [(.001, 0), (.05, .3), (.10, 2.6), (.10, 3.0), (.22, 3.2), (.34, 3.7)] + sum([[(.36, 3.9 + i * .42), (.36, 4.12 + i * .42), (.29, 4.16 + i * .42), (.29, 4.28 + i * .42)] for i in range(10)], []) + [(.34, 8.2), (.20, 8.4), (.17, 10.2), (.17, 13.6)]
    e = link(bpy.data.objects.new('dart', None)); o = setm(lathe_z('dt', rounded([(r * k, z * k) for r, z in pr], .03 * k, 2), seg), m); o.parent = e
    F = np.array(rounded([(.12, 9.6), (1.55, 11.3), (1.7, 13.2), (1.25, 14.2), (.12, 13.8)], .35, 5)) * k
    for q in range(4):
        a = q * math.pi / 2 + .5; V = [(r * math.cos(a), r * math.sin(a), z) for r, z in F]; f = poly_mesh('fl', V, [tuple(range(len(V)))]); solid(f, .07 * k, 0); bevel(f, .02 * k, 2); setm(f, m); f.parent = e
    return e
def darts_top(x, y, z, L, m, spread=15, n=3):
    """three darts, tips together, flights up"""
    L = float(L)
    for i in range(n): e = one_dart(L, m); t = math.radians((i - (n - 1) / 2) * spread * (2 if n == 3 else 1) * .75); e.location = (x + (i - 1) * .02 * L, y + (0 if i != 1 else -.05 * L), z); e.rotation_euler = (math.radians(-6 if i == 1 else 4), t, .4 * i)
def dartboard(cx, cy, cz, R, m1, m2, m3, th=.8, tilt=0):
    """a cast board facing the front: raised wedges, wires, number ring"""
    b, g = board(330); n = 420 if D > 1 else 200; u = np.linspace(-1.08, 1.08, n); X, Z = np.meshgrid(u, u); Rr = np.hypot(X, Z); k = np.minimum(1, 1.075 / np.maximum(Rr, 1e-6)); X, Z = X * k, Z * k; q = [np.clip(350 - Z * 330 * .985, 0, S - 1), np.clip(350 + X * 330 * .985, 0, S - 1)]; H = map_coordinates(b, q, order=1); G = map_coordinates(g, q, order=1); P = np.stack([X * R, -H * R * .07 - th / 2, Z * R], -1); C = np.stack([G, np.clip(.5 - H, 0, 1) * .9, 0 * G, 1 + 0 * G], -1); e = link(bpy.data.objects.new('bd', None))
    o = setm(grid_mesh('board', P, attrs={'Rel': C}), m1); o.parent = e; a = np.linspace(0, 2 * np.pi, 121); o = setm(sweep('rim', np.stack([np.cos(a) * R * 1.07, 0 * a, np.sin(a) * R * 1.07], -1), th * .62, 20, 1.0), m2); o.parent = e; bk = lathe_z('bk', [(.01, 0), (R * 1.07, 0), (R * 1.07, .1), (.01, .1)], 100); bk.rotation_euler = (math.radians(90), 0, 0); bk.location = (0, th * .4, 0); setm(bk, m3); bk.parent = e; e.location = (cx, cy, cz); e.rotation_euler = (math.radians(tilt), 0, 0); return e
def relief_panel(name, outline_pts, rel, sz, m, y, zc, depth=.35, bow=.0):
    """a cast metal panel (shield, disc) with relief. outline in unit coordinates, sz cm across the artwork square"""
    H, G = rel; i = Image.new('L', (S, S), 0); O = [(350 + x * 340, 350 - z * 340) for x, z in outline_pts]; ImageDraw.Draw(i).polygon(O, fill=255); m0 = arr(i) > .5; e = edt(m0) / 340; rim = np.clip(1 - ((e - .035) / .035) ** 2, 0, 1) ** .5; Hh = np.maximum(H * (e > .075), rim * 1.0); cav = np.clip(np.clip(gf(Hh, 9) - Hh, 0, 1) * 2, 0, 1); Gg = np.maximum(G * (e > .075), (rim > .1) * 1.); n = 520 if D > 1 else 240; u = np.linspace(-1.02, 1.02, n)
    # polar-free grid clamped to the outline: rows of constant z
    O2 = np.array(outline_pts); zs = np.linspace(O2[:, 1].min() + 1e-3, O2[:, 1].max() - 1e-3, n); xl, xr = [], []
    for z in zs:
        xs = [O2[j, 0] + (z - O2[j, 1]) / (O2[(j + 1) % len(O2), 1] - O2[j, 1]) * (O2[(j + 1) % len(O2), 0] - O2[j, 0]) for j in range(len(O2)) if (O2[j, 1] - z) * (O2[(j + 1) % len(O2), 1] - z) <= 0 and O2[j, 1] != O2[(j + 1) % len(O2), 1]]; xl.append(min(xs)); xr.append(max(xs))
    xl, xr = np.array(xl), np.array(xr); t = np.linspace(0, 1, n); X = xl[:, None] + (xr - xl)[:, None] * t; Z = np.repeat(zs[:, None], n, 1); q = [350 - Z * 340, 350 + X * 340]; h = map_coordinates(Hh, q, order=1); P = np.stack([X * sz / 2, y - h * depth - bow * (1 - X ** 2 * .8) * (1 - Z ** 2 * .6), zc + Z * sz / 2], -1); C = np.stack([map_coordinates(Gg.astype(np.float32), q, order=1), map_coordinates(cav, q, order=1), 0 * X, 1 + 0 * X], -1)
    o = setm(grid_mesh(name, P, attrs={'Rel': C}), m); return o
SHIELD = [(x, z) for x, z in rounded([(0, .98), (.40, .84), (.80, .86), (.84, .30), (.74, -.18), (.48, -.62), (0, -.98), (-.48, -.62), (-.74, -.18), (-.84, .30), (-.80, .86), (-.40, .84), (0, .98)], .10, 6)][:-1]
CIRC = [(math.cos(a), math.sin(a)) for a in np.linspace(0, 2 * np.pi, 180, endpoint=False)]
SCAL = [((.955 + .045 * abs(math.cos(a * 6)) ** .6) * math.cos(a), (.955 + .045 * abs(math.cos(a * 6)) ** .6) * math.sin(a)) for a in np.linspace(0, 2 * np.pi, 360, endpoint=False)]
def slab(name, pts, sz, th, y, zc, m, bev=.12):
    V = [(x * sz / 2, 0, z * sz / 2) for x, z in pts]; o = poly_mesh(name, V, [tuple(range(len(V)))]); solid(o, th, 0); bevel(o, bev, 4); o.location = (0, y, zc); return setm(o, m)
def prism(name, pts, d, m, bev=.12, y=0):
    """extrude a front outline (x, z) by d, bevelled: cut crystal"""
    n = len(pts); V = [(x, y - d / 2, z) for x, z in pts] + [(x, y + d / 2, z) for x, z in pts]; F = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]; o = poly_mesh(name, V, F); bpy.context.view_layer.objects.active = o; import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); bevel(o, bev, 2, 20); return setm(o, m)
def etched(rel, sz, y, zc, col=(1, 1, 1), k=.9):
    """white sub-surface engraving hanging inside the crystal"""
    H = rel[0] if isinstance(rel, tuple) else rel; i = Image.fromarray((np.clip(H * 1.25, 0, 1) * 255).astype(np.uint8)); P = np.array([[[-sz / 2, y, zc - sz / 2], [sz / 2, y, zc - sz / 2]], [[-sz / 2, y, zc + sz / 2], [sz / 2, y, zc + sz / 2]]]); o = grid_mesh('etch', P, uv=np.array([[[0, 0], [1, 0]], [[0, 1], [1, 1]]]), smooth=False); m = mat('etch', col, 0, .9, **{'Emission Color': (*col, 1), 'Emission Strength': .22 * k}); t = tex(m, i, None, True); mu_ = m.node_tree.nodes.new('ShaderNodeMath'); mu_.operation = 'MULTIPLY'; mu_.inputs[1].default_value = .72; m.node_tree.links.new(t.outputs[0], mu_.inputs[0]); m.node_tree.links.new(mu_.outputs[0], bs(m).inputs['Alpha']); setm(o, m); o.visible_shadow = False
def ribbon(path, w, m, th=.03): P = np.stack([path - w / 2, path + w / 2], 1); o = grid_mesh('rib', P); solid(o, th, 0); return setm(o, m)
def tie(x, y, z, cols, s=1.):
    """a silk ribbon tied on a handle: two tails"""
    for k, c in enumerate(cols):
        t = np.linspace(0, 1, 40); sg = 1 if x > 0 else -1; m = mat('silk', c, 0, .38, sheen=.6); L = (7.2 - k * 1.4) * s; P = np.stack([x + sg * (.25 + k * .75) * s * t + .28 * s * np.sin(t * 7 + k), y - .5 * s - .55 * s * np.sin(t * 5 + k * 1.5) * t, z - L * t], -1); W0 = np.stack([np.cos(t * 2.4 + k) * .62 * s, np.sin(t * 2.4 + k) * .62 * s, 0 * t], -1); Q = np.stack([P - W0, P - W0 / 3, P + W0 / 3, P + W0], 1); o = grid_mesh('silk', Q); solid(o, .025, 0); setm(o, m)
        a = np.linspace(0, 2 * np.pi, 30); setm(sweep('knot', np.stack([x + .42 * s * np.cos(a), y + .42 * s * np.sin(a) * 1.1, z + .10 * s * np.sin(a) + (k - .5) * .3 * s], -1), .20 * s, 12, .8), m)
def legs_stand(m, w, z, h, y=.8):
    for s in (1, -1): setm(sweep('leg', catmull([(s * w * .5, y + .8, z), (s * w * .52, y - 1.6, z + .05), (s * w * .50, y - 2.0, z + h * .10), (s * w * .48, y - .9, z + h * .14), (s * w * .44, y + .3, z + h * .30), (s * w * .40, y + .9, z + h * .62)], 12), .30, 16), m)
def spiral(m, r0, r1, z0, z1, turns, w, ph=0, th=.14):
    t = np.linspace(0, 1, 260); a = ph + t * turns * 2 * np.pi; r = r0 + (r1 - r0) * t ** .8; c = np.stack([r * np.cos(a), r * np.sin(a), z0 + (z1 - z0) * t], -1); ww = w * np.sin(np.pi * np.clip(t * .94 + .05, 0, 1)) ** .5; n = 9; v = np.linspace(-.5, .5, n); P = c[:, None] + np.stack([np.cos(a)[:, None] * (v ** 2 * w * .7), np.sin(a)[:, None] * (v ** 2 * w * .7), ww[:, None] * v], -1); o = grid_mesh('sp', P); solid(o, th, 0); return setm(o, m)
RED = (.42, .010, .014); GRN = (.012, .16, .06); YEL = (.90, .56, .03)

T = {}
def tro(scale, **k):
    def w(f): T[f.__name__] = (f, scale, k); return f
    return w
# =============================================================== the seven level titles: each one bigger and grander than the last
@tro(.70, tilt=9)
def club_night():          # Kauri Arms Pub League: a hammered pewter tankard with a brass board on a slab of rimu
    z, r = box_base(13, 11, 3.6, W_('rimu', axis='X'), bev=.35), 0; plate('KAURI ARMS|PUB LEAGUE', 8.4, 2.1, 0, 1.75, flat_y=-5.5, f='Bebas'); m = metal('pew', PEW, .24, BRASS, .9, True, 1.5); b = metal('br', BRASS, .16)
    pr = smooth([(4.9, z), (5.0, z + .35), (4.75, z + .8), (4.5, z + 1.1), (4.45, z + 1.7), (4.35, z + 4), (4.1, z + 8), (3.95, z + 11), (4.05, z + 11.8), (4.2, z + 12.2)]); body('tk', pr, m); setm(lathe_z('ti', [(4.2, z + 12.2), (3.9, z + 12.15), (3.75, z + 11), (3.7, z + 9.8)], 160), metal('pi', PEW, .3)); [ring(q, z + h, .32, .16, b) for q, h in ((4.42, 1.5), (4.0, 10.9))]
    p = smooth([(4.1, z + 12.3), (4.15, z + 12.6), (3.7, z + 13.1), (2.4, z + 13.8), (1.0, z + 14.15), (.5, z + 14.5), (.7, z + 14.9), (.45, z + 15.4), (.01, z + 15.5)]); body('lid', p, metal('pl', PEW, .2)); h = catmull([(4.2, 0, z + 2.6), (6.2, 0, z + 2.2), (7.6, 0, z + 4.4), (7.8, 0, z + 7.6), (6.6, 0, z + 10.2), (4.1, 0, z + 10.6)], 20); setm(sweep('h', h, .52 + .12 * np.sin(np.linspace(0, 3.14, len(h))), 24, .75), metal('ph', PEW, .2)); setm(sweep('th', catmull([(4.1, 0, z + 12.4), (5.1, 0, z + 12.7), (5.5, 0, z + 13.8), (5.0, 0, z + 14.6)], 10), np.linspace(.42, .2, 31), 16, .6), b)
    dartboard(0, -4.55, z + 6.3, 2.75, metal('bd', BRASS, .2, (.93, .75, .42), .95, True), b, b, .5, 2); shoot_h.v = z + 15.5
@tro(.77)
def club_champs():         # RSA Club Singles: the club's old two handled silver cup, bakelite base, silver collar
    z, r = round_base(8.2, 7.6, lacquer((.020, .010, .007))); plate('RSA CLUB SINGLES|CHAMPION', 9.4, 2.9, r, 4.0, col=SIL); f = cup('loving', 24, z, .94, relief=(emblem('darts'), z + 24 * .64, 11.5, .42, [0], 7.6), gad=[(z + 24 * .335, z + 24 * .50, 26, .34)], bands=((.80, .7, .16),)); handle(f(.45) - .2, z + 10.6, f(.88) - .1, z + 21.2, 5.0, metal('h', SIL, .12), .40, 'scroll'); shoot_h.v = z + 24
@tro(.83, tilt=5)
def regional():            # Regional Super League: honours shield, walnut, silver boss, a year shield for every winner
    z = box_base(20, 9, 4.6, W_('walnut', axis='X'), bev=.4); plate('REGIONAL SUPER LEAGUE', 13, 1.9, 0, 2.3, flat_y=-4.5, col=SIL); slab('wood', SHIELD, 36, 1.7, .4, z + 17.2, W_('mahog', sc=.8), .35); slab('trim', SHIELD, 33.4, .5, -.62, z + 17.2, metal('tr', GOLD, .14), .16); slab('w2', SHIELD, 32.2, .5, -.82, z + 17.2, W_('walnut', sc=.8), .1)
    m = metal('boss', SIL, .15, GOLD, .85, True, turned=False); relief_panel('boss', SHIELD, emblem('koru'), 17.5, m, -1.3, z + 18.6, .62, .5); g = metal('ys', SIL, .16)
    P = [(-.42, .5), (0, .43), (.42, .5), (.45, .1), (.30, -.28), (0, -.55), (-.30, -.28), (-.45, .1)]; o = catmull(P, 6, True)
    for x, q in ((-12.1, 27.2), (12.1, 27.2), (-12.2, 21.4), (12.2, 21.4), (-11.4, 15.6), (11.4, 15.6), (-8.6, 10.2), (8.6, 10.2), (0, 6.6), (-4.6, 7.4 - .2), (4.6, 7.2), (-5.6, 31.0), (5.6, 31.0)): yb = poly_mesh('ys', [(a * 3.6, 0, b * 3.6) for a, b in o], [tuple(range(len(o)))]); solid(yb, .22, 0); bevel(yb, .08, 3); yb.location = (x, -1.2, z + q - .6); setm(yb, g)
    shoot_h.v = z + 35
@tro(.88, exposure=.0)
def dpnz():                # DPNZ ProTour: a cut crystal tower with a red heart on black and steel
    z = box_base(15, 11, 5.2, lacquer(), bev=.25); plate('DPNZ PROTOUR|CHAMPION', 8.6, 2.5, 0, 2.6, flat_y=-5.5, col=SIL, f='Bebas'); box('st', 12.4, 8.4, .7, (0, 0, z + .35), .12); setm(bpy.context.scene.objects['st'], metal('s', SIL, .12, turned=False)); z += .7
    prism('cr', [(-4.7, z), (4.7, z), (5.9, z + 24), (1.4, z + 34), (-6.1, z + 27)], 4.6, crystal((.985, .995, 1)), .42); setm(prism('core', [(-3.0, z + .5), (-1.2, z + .5), (4.4, z + 27.2), (2.5, z + 28.6)], .5, None or mat('red', (.8, .012, .02), 0, .15, trans=.35, **{'Emission Color': (.9, .01, .02, 1), 'Emission Strength': .22}), .05, 1.4), mat('red', (.75, .010, .018), 0, .12, coat=1, **{'Emission Color': (.9, .01, .02, 1), 'Emission Strength': .18}))
    etched(compose((fern(), 1)), 8.8, -1.2, z + 15.5, k=1.5); shoot_h.v = z + 34
@tro(.90)
def trans_tasman():        # Trans-Tasman Championship: silver and gilt cup with both nations' ribbons
    z, r = round_base(10.4, 10.2, lacquer()); plate('TRANS-TASMAN|CHAMPIONSHIP', 12.4, 3.5, r, 5.2, col=SIL); [ring(9.25 - .1, q, .34, .14, metal('sb', SIL, .12)) for q in (2.35, 7.7)]; f = cup('wide', 33, z, .92, relief=[(emblem('ferns2'), z + 33 * .62, 15.5, .55, [0], 14.2)], gad=[(z + 33 * .30, z + 33 * .455, 32, .5)], bands=((.80, .7, .24), (.485, .7, .18))); handle(f(.44) - .3, z + 13.2, f(.90) - .2, z + 28.6, 6.6, metal('h', SIL, .11), .55, 'swan')
    tie(-(f(.44) - .3 + 6.6), 0, z + 20.6, ((.006, .006, .007), (.80, .80, .78)), 1.6); tie(f(.44) - .3 + 6.6, 0, z + 20.6, ((.012, .20, .06), (.92, .56, .02)), 1.6); shoot_h.v = z + 33
@tro(.93)
def pro_tour():            # Players Championship: a great silver bowl, gilt inside, fluted, on a silver banded drum
    z, r = round_base(12.5, 12.0, lacquer()); plate('PLAYERS|CHAMPIONSHIP', 15.5, 4.0, r, 6.3, col=SIL); [ring(11.1 - .1, q, .4, .16, metal('sb', SIL, .12)) for q in (2.8, 9.1)]; year_shields(r + .1, 6.3, 3, metal('y', SIL, .14), 3.0, 1.02, 1.62); year_shields(r + .1, 6.3, 3, metal('y', SIL, .14), 3.0, -1.62, -1.02)
    f = cup('bowl', 32, z, .92, relief=[(emblem('boardarts'), z + 32 * .67, 17.5, .60, [0], 17.0)], gad=[(z + 32 * .32, z + 32 * .56, 44, .62)], bands=((.94, .7, .26), (.255, .7, .2))); shoot_h.v = z + 32
@tro(1.0, tilt=5, dist=4.4)
def palace(name='WORLD|CHAMPION'):   # World Champion: the great silver cup. Lidded, gilt, swan handles, two tier plinth of winners
    lq = lacquer(); sv = metal('sb', SIL, .11); gd = metal('gd', GOLD, .12); z, r = round_base(18.6, 8.4, lq); [ring(18.6 * .885 - .1, q, .42, .18, sv) for q in (2.05, 6.2)]; year_shields(r + .1, 4.3, 15, metal('y', SIL, .14), 2.9, -1.5, 1.5)
    z2, r2 = round_base(14.4, 7.6, lq, z); plate(name, 13.4, 4.7, r2, z + 3.9, col=GOLD); [ring(14.4 * .885 - .1, z + q, .42, .18, gd) for q in (1.8, 5.6)]; z = z2; h = 54
    f = cup('wide', h, z, .96, relief=[(emblem('boardarts'), z + h * .625, 24, 1.0, [0], 23.6), (emblem('ferns'), z + h * .625, 17, .8, [1.9, -1.9], 23.6)], gad=[(z + h * .298, z + h * .455, 40, 1.0), (z + h * .035, z + h * .075, 44, .4)], bands=((.80, .7, .40), (.485, .7, .32), (.985, .6, .38), (.24, .7, .34)), rs=.10)
    handle(f(.44) - .4, z + h * .405, f(.90) - .3, z + h * .86, 8.8, metal('h', GOLD, .12), .95, 'swan'); bead_row(f(.865) + .18, z + h * .865, 72, .36, gd); R = f(.99); lid(R * .97, z + h * .995, 19, metal('ld', SIL, .10, attr=False), 'ball', gd); bead_row(R * 1.0, z + h * 1.004, 84, .32, gd); shoot_h.v = z + h + 20
class shoot_h: v = 40
# =============================================================== event trophies
@tro(.62, tilt=9)
def ev_pub_night():        # a small copper cup, the kind that lives behind the bar
    z, r = round_base(5.6, 4.2, W_('rimu')); plate('LEAGUE NIGHT', 6.0, 1.5, r, 2.2, f='Bebas'); f = cup('bell', 14, z, 1.0, base=COP, inner=COP, rs=.18, relief=(emblem('n180'), z + 14 * .66, 7.2, .28, [0], 4.4), gilt=BRASS, anti=.9); handle(f(.47) - .1, z + 6.4, f(.88) - .1, z + 12.2, 2.9, metal('h', BRASS, .16), .26, 'ear'); shoot_h.v = z + 14
@tro(.72)
def ev_kauri_cup():        # The Kauri Cup: turned kauri goblet, silver mounts, the tree on the front
    z, r = round_base(7.6, 5.0, lacquer((.012, .010, .008))); plate('THE KAURI CUP', 8.4, 2.0, r, 2.6, col=SIL); h = 25; o, i = CUPS['loving']; k = h * .86; m = timber('kau', (.42, .17, .052), (.20, .066, .018), .9, 1.2); setm(lathe_z('kc', smooth([(a * k, z + b * h) for a, b in o]), 260), m); setm(lathe_z('ki', smooth([(o[-1][0] * k, z + h)] + [(a * k, z + b * h) for a, b in i], 8), 160), m); s = metal('sm', SIL, .13); [ring(q * k - .05, z + zz * h, .5, .22, s) for q, zz in ((.405, .985), (.335, .0), (.105, .249))]
    relief_panel('pl', CIRC, emblem('tree'), 11.2, metal('tr', SIL, .16, GOLD, .9, True, turned=False), -.352 * k + .18, z + h * .64, .42, .7); shoot_h.v = z + h
@tro(.62, tilt=9)
def ev_pub_killer():       # killer: a brass skull-and-darts is too far, so a dark pewter pint pot
    z = box_base(11, 10, 2.8, W_('ebony', axis='X'), bev=.3); plate('KILLER NIGHT', 7, 1.5, 0, 1.4, flat_y=-5, f='Bebas'); m = metal('pw', (.20, .19, .18), .3, BRASS, .95, True, 0); pr = smooth([(3.7, z), (3.8, z + .3), (3.5, z + .7), (3.5, z + 2), (3.9, z + 6), (4.3, z + 10), (4.45, z + 10.6)]); body('pt', pr, m, (emblem('darts'), z + 5.6, 7.4, .3, [0], 3.9)); setm(lathe_z('pi', [(4.45, z + 10.6), (4.15, z + 10.6), (3.9, z + 9), (3.6, z + 5), (.01, z + 4)], 120), metal('i', PEW, .3)); h = catmull([(3.6, 0, z + 2.2), (5.6, 0, z + 2.0), (6.6, 0, z + 5), (6.2, 0, z + 8.4), (4.1, 0, z + 9.2)], 18); setm(sweep('h', h, .42, 20, .8), m); shoot_h.v = z + 11
@tro(.62, tilt=9)
def ev_pub_cricket():      # cricket: a hammered copper bowl
    z, r = round_base(6.4, 4.0, W_('oak')); plate('PUB CRICKET', 6.6, 1.5, r, 2.1, f='Bebas'); cup('bowl', 11.5, z, 1.02, base=COP, inner=COP, hammered=1.7, rs=.2, bands=((.96, .7, .16),)); shoot_h.v = z + 11.5
@tro(.66, tilt=6)
def ev_club_night():       # RSA club night: small table shield
    z = box_base(12.5, 6.4, 3.2, W_('mahog', axis='X'), bev=.3); plate('RSA CLUB NIGHT', 8.6, 1.6, 0, 1.6, flat_y=-3.2, f='Bebas'); slab('w', SHIELD, 17.5, 1.1, .2, z + 8.3, W_('mahog', sc=1.4), .25); relief_panel('b', SHIELD, emblem('darts'), 14.2, metal('b', BRASS, .16, GOLD, .9, True, turned=False), -.46, z + 8.4, .42, .4); shoot_h.v = z + 17
@tro(.68)
def ev_interclub():        # Interclub: the association's fluted silver cup
    z, r = round_base(7.0, 6.0, W_('mahog')); plate('INTERCLUB|AUCKLAND', 7.4, 2.4, r, 3.2, col=SIL); f = cup('flute', 24, z, 1.02, gad=[(z + 24 * .35, z + 24 * .66, 18, .30)], relief=(emblem('aa'), z + 24 * .80, 7.4, .3, [0], 5.6), bands=((.665, .7, .15),)); handle(f(.44) - .1, z + 10.6, f(.90) - .1, z + 21.8, 3.7, metal('h', SIL, .13), .30, 'loop'); shoot_h.v = z + 24
@tro(.74)
def ev_assoc_open():       # Waitakere Open: three bronze darts standing in a bronze board on river stone
    z = box_base(14, 10, 4, stone('green'), bev=.3); plate('WAITĀKERE OPEN', 9.6, 1.9, 0, 2, flat_y=-5, f='FiraB'); b = metal('bz', BRZ, .24, GOLD, .9, True, turned=False); b2 = metal('b2', BRZ, .2); dartboard(0, 0, z + 9.4, 8.0, b, b2, b2, 1.4, -8)
    for x, q, a in ((-1.2, 13.6, -17), (.2, 14.6, 3), (1.6, 13.4, 22)): e = one_dart(12.5, metal('gd', GOLD, .14)); e.location = (x, -1.2, z + q); e.rotation_euler = (math.radians(30), math.radians(a), .6)
    setm(sweep('st', [(-3.2, 1.2, z), (0, 1.0, z + 3), (3.2, 1.2, z)], .6, 16), b2); shoot_h.v = z + 25
@tro(.78)
def ev_northland():        # Northland Open: tall kauri panel with a silver tree
    z = box_base(15, 8, 4, W_('ebony', axis='X'), bev=.3); plate('NORTHLAND OPEN', 10, 1.9, 0, 2, flat_y=-4, col=SIL); a = np.linspace(0, np.pi, 40); arch = [(-.62, -1), (.62, -1)] + [(.62 * math.cos(q), .38 + .62 * math.sin(q)) for q in a]; slab('w', arch, 26, 1.6, .2, z + 13, timber('k', (.42, .17, .052), (.20, .066, .018), .9, .8), .3); relief_panel('t', CIRC, compose((tree(), 1), (laurel(318), 0)), 14.6, metal('s', SIL, .15, GOLD, .9, True, turned=False), -.75, z + 17.6, .55, .5); relief_panel('t2', CIRC, emblem('koru'), 5.4, metal('s', SIL, .15, GOLD, .9, True, turned=False), -.72, z + 5.0, .3, .2); shoot_h.v = z + 26
@tro(.76)
def ev_waikato():          # Waikato Open: a silver milk can, because of course it is
    z, r = round_base(8.4, 5.4, W_('rimu')); plate('WAIKATO OPEN', 9.2, 2.0, r, 2.9, col=SIL); m = metal('mc', SIL, .15, GOLD, .8, True); pr = smooth([(6.4, z), (6.5, z + .3), (6.35, z + .8), (6.3, z + 1.6), (6.3, z + 7), (6.3, z + 12.2), (6.0, z + 13.6), (4.4, z + 15.8), (3.7, z + 17), (3.7, z + 19.2), (4.1, z + 20.2), (4.5, z + 20.6)]); body('mc', pr, m, (emblem('river'), z + 7.4, 10.6, .42, [0], 6.3)); g = metal('g', GOLD, .12); [ring(6.3 - .05, z + q, .36, .2, g) for q in (1.2, 12.0)]; body('l', smooth([(4.6, z + 20.7), (4.7, z + 21.1), (4.2, z + 21.6), (2.0, z + 22.2), (1.0, z + 22.6), (1.1, z + 23.4), (.5, z + 23.9), (.01, z + 24)]), metal('l', SIL, .12))
    for s in (1, -1): setm(sweep('h', catmull([(3.7 * s, 0, z + 18.6), (6.4 * s, 0, z + 18.9), (7.0 * s, 0, z + 16.4), (5.6 * s, 0, z + 14.2)], 14), .34, 18), g)
    shoot_h.v = z + 24
@tro(.76)
def ev_bop():              # Bay of Plenty Open: lidded urn with the surf on it
    z, r = round_base(7.4, 6.0, lacquer((.006, .020, .032))); plate('BAY OF PLENTY|OPEN', 8.0, 2.6, r, 3.2, col=GOLD); f = cup('urn', 24, z, .98, relief=(emblem('waves'), z + 24 * .50, 11.5, .45, [0, 2.1, -2.1], 8.2), bands=((.72, .7, .15),)); handle(f(.36) - .2, z + 7.6, f(.86) - .1, z + 20.4, 4.2, metal('h', GOLD, .14), .36, 'ear'); lid(f(.99) * .96, z + 23.9, 5.4, metal('l', SIL, .12), gm=metal('f', GOLD, .12)); shoot_h.v = z + 30
@tro(.78)
def ev_manawatu():         # Manawatu Open: rose bowl with ferns
    z, r = round_base(9.6, 6.6, W_('mahog')); plate('MANAWATŪ OPEN', 10.6, 2.2, r, 3.5, col=SIL, f='FiraB'); cup('bowl', 20, z, .94, relief=(emblem('ferns2'), z + 20 * .68, 12.0, .45, [0, 1.6, -1.6], 11.2), bands=((.955, .7, .2),)); shoot_h.v = z + 20
def kiwi_bird(z, k, m):
    """a cast kiwi: soft volumes fused by a voxel remesh, feathers from stretched noise"""
    bpy.ops.object.select_all(action='DESELECT'); O = []
    def ball(p, s, r=(0, 0, 0)): bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1, location=[q * k for q in p] if 0 else (p[0] * k, p[1] * k, z + p[2] * k), rotation=r); o = bpy.context.object; o.scale = [q * k for q in s]; O.append(o)
    ball((.6, 0, 6.6), (4.1, 3.1, 3.3), (0, math.radians(-14), 0)); ball((2.6, 0, 6.2), (2.8, 2.7, 2.9)); ball((-2.7, 0, 8.4), (1.7, 1.45, 2.0), (0, math.radians(35), 0)); ball((-4.1, 0, 10.0), (1.35, 1.2, 1.2)); ball((1.4, -1.6, 4.3), (1.2, 1.0, 1.8)); ball((1.8, 1.4, 4.3), (1.2, 1.0, 1.8))
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in O]; bpy.context.view_layer.objects.active = O[0]; bpy.ops.object.join(); o = bpy.context.object; bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = (.11 if D > 1 else .2) * k; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .8; s.iterations = 14; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); r.use_smooth_shade = True
    m2 = metal('fe', BRZ, .26, turned=False); bump(m2, (.35, 1.6, 1.6), 2.6 / k, .9, .16 * k, 3); setm(o, m2); q = lambda P, rad: setm(sweep('p', catmull([(a * k, b * k, z + c * k) for a, b, c in P], 12), np.array(rad) * k, 18), m)
    q([(-5.0, 0, 10.0), (-7.2, 0, 8.6), (-8.6, 0, 6.0), (-9.1, 0, 4.2)], np.linspace(.36, .09, 37))
    for y in (-1.5, 1.4):
        q([(1.4, y, 4.0), (1.0, y, 2.6), (1.6, y, 1.0), (1.4, y, .3)], np.linspace(.42, .30, 37))
        for d in (-1, 0, 1): q([(1.4, y, .35), (.3, y + d * .5, .30), (-1.0, y + d * 1.1, .12)], np.linspace(.28, .07, 25))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=.16 * k, location=(-4.7 * k, -.95 * k, z + 10.3 * k)); setm(bpy.context.object, mat('eye', (.01, .01, .01), 0, .05, coat=1))
@tro(.78, tilt=6)
def ev_hb():               # Hawke's Bay Open: a bronze kiwi on limestone
    z = box_base(17, 11, 4.4, W_('walnut', axis='X'), bev=.35); plate("HAWKE'S BAY OPEN", 11, 2.1, 0, 2.2, flat_y=-5.5); setm(lathe_z('rk', rounded([(.01, z), (7.0, z), (6.6, z + 1.0), (6.7, z + 1.5), (5.8, z + 2.3), (.01, z + 2.5)], .4, 4), 60), stone('white')); kiwi_bird(z + 2.4, 1.32, metal('gd', GOLD, .16)); shoot_h.v = z + 17
@tro(.80)
def ev_akl_open():         # Auckland Open: the tower in silver, darts at its foot
    z, r = round_base(8.0, 6.0, lacquer()); plate('AUCKLAND OPEN', 9.2, 2.1, r, 3.2, col=SIL); m = metal('t', SIL, .14); g = metal('g', GOLD, .12); H = 40
    pr = [(3.4, 0), (1.9, 2.2), (1.35, 5), (1.15, 12), (1.05, 21), (1.1, 21.6), (2.0, 23.0), (3.1, 23.8), (3.2, 24.3), (3.0, 24.9), (3.05, 25.5), (2.5, 26.2), (1.7, 26.6), (1.6, 27.6), (1.2, 28.0), (.85, 28.3), (.8, 31.2), (.5, 31.5), (.42, 34.4), (.22, 34.7), (.12, 39), (.001, 40)]; setm(lathe_z('tw', rounded([(a, z + b) for a, b in pr], .3, 4), 120), m); [ring(q, z + b, .22, .12, g) for q, b in ((2.95, 24.95), (1.55, 27.0))]
    for k in range(8): a = k * math.pi / 4 + .39; setm(sweep('leg', [(3.9 * math.cos(a), 3.9 * math.sin(a), z), (2.0 * math.cos(a), 2.0 * math.sin(a), z + 2.4), (1.3 * math.cos(a), 1.3 * math.sin(a), z + 5.4)], .3, 12), m)
    relief_panel('b', CIRC, emblem('waves'), 9.6, metal('s', SIL, .15, GOLD, .9, True, turned=False), -3.6, z + 6.0, .4, .4); shoot_h.v = z + 38
# the DPNZ Tour family: same black and steel foot, a different piece for each city
def dp(city, w=13): z = box_base(w, 10, 4.6, lacquer(), bev=.22); plate('DPNZ TOUR|' + city, 8.6, 2.4, 0, 2.3, flat_y=-5, col=SIL, f='Bebas'); o = box('st', w - 2, 8, .55, (0, 0, z + .27), .1); setm(o, metal('s', SIL, .13, turned=False)); return z + .55
@tro(.82)
def ev_dpnz_wlg():         # windy Wellington: a steel ribbon in a gale around three darts
    z = dp('WELLINGTON'); m = metal('s', SIL, .12, turned=False); g = metal('g', GOLD, .13); spiral(m, 1.6, 6.8, z, z + 21, 1.35, 5.0, -2.2, .22); darts_top(0, 0, z + 1.0, 25, g, 13); shoot_h.v = z + 27
@tro(.82, exposure=0)
def ev_dpnz_ham():         # Hamilton: crystal obelisk
    z = dp('HAMILTON'); s = 3.7; V = []; 
    for zz, w in ((z, 3.9), (z + 19, 3.0)): V += [(w * math.cos(a), w * math.sin(a), zz) for a in np.arange(6) * np.pi / 3]
    V.append((0, 0, z + 26)); o = poly_mesh('ob', V, [tuple(range(5, -1, -1))] + [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)] + [(6 + i, 6 + (i + 1) % 6, 12) for i in range(6)]); bevel(o, .16, 2, 10); setm(o, crystal()); etched(compose((laurel(315), 1), (place(tree(), .8, 0, -10), 1)), 6.0, 0, z + 10.5, k=1.6); shoot_h.v = z + 26
@tro(.82, exposure=0)
def ev_dpnz_akl():         # Auckland: crystal sail
    z = dp('AUCKLAND'); prism('s1', [(-4.6, z), (4.4, z), (4.9, z + 5), (2.2, z + 17), (-3.2, z + 27)] , 3.4, crystal(), .3); etched(compose((tower(), 1)), 9.0, -.6, z + 9.0, k=1.6); setm(prism('s2', [(5.2, z), (6.0, z), (3.4, z + 19), (-2.0, z + 29), (2.4, z + 18), (5.0, z + 7)], .7, metal('q', GOLD, .12, turned=False), .08, 0), metal('q', GOLD, .12, turned=False)); shoot_h.v = z + 28
@tro(.82, exposure=0)
def ev_dpnz_rot():         # Rotorua: a geyser in blown glass
    z = dp('ROTORUA'); rs = np.random.RandomState(5); g = crystal((.88, .96, 1))
    for k in range(6):
        a = k / 6 * 6.28 + .3; h = (25, 17, 21, 16, 23, 18)[k]; t = np.linspace(0, 1, 60); tw = a + t * 1.5; rr = .9 + 1.3 * np.sin(np.pi * t * .8) + 2.6 * t ** 4; P = np.stack([rr * np.cos(tw), rr * np.sin(tw), z + h * t], -1); setm(sweep('g', P, 1.75 * np.sin(np.pi * np.clip(t * .86 + .14, 0, 1)) ** .8 * (1 - t ** 5 * .7) + .10, 32), g)
    for k in range(9): bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=.25 + .35 * rs.rand(), location=(rs.uniform(-5, 5), rs.uniform(-2, 1), z + rs.uniform(18, 26))); o = bpy.context.object; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); setm(o, g)
    ring(3.2, z, .9, 1.0, metal('r', GOLD, .14)); shoot_h.v = z + 25
@tro(.82)
def ev_dpnz_chc():         # Christchurch: slim silver cup
    z = dp('CHRISTCHURCH'); f = cup('bell', 23, z, .96, relief=(emblem('fern'), z + 23 * .68, 9.6, .4, [0], 7.0), bands=((.95, .7, .16), (.42, .7, .14))); handle(f(.46) - .1, z + 10.4, f(.9) - .1, z + 20.6, 4.6, metal('h', SIL, .12), .34, 'loop'); shoot_h.v = z + 23
@tro(.82, tilt=5)
def ev_dpnz_dun():         # Dunedin: silver salver on a stand
    z = dp('DUNEDIN', 15); legs_stand(metal('l', GOLD, .14, turned=False), 11, z, 12); o = relief_panel('sv', SCAL, emblem('fern'), 24, metal('s', SIL, .13, GOLD, .85, True, turned=False), 0, z + 12.4, .55, .5); b = slab('bk', SCAL, 24, .3, .35, z + 12.4, metal('b', SIL, .2, turned=False), .1); shoot_h.v = z + 24.5
@tro(.92)
def ev_tt_bne():           # Trans-Tasman event: gold cup, green and gold against black and white
    z, r = round_base(9.6, 8.6, lacquer()); plate('TRANS-TASMAN|BRISBANE', 10.6, 3.2, r, 4.5); f = cup('loving', 31, z, .96, base=GOLD, gilt=SIL, inner=GOLD, relief=(emblem('ferns2'), z + 31 * .645, 13.6, .5, [0], 10.0), gad=[(z + 31 * .335, z + 31 * .50, 28, .42)], bands=((.80, .7, .2),)); handle(f(.45) - .2, z + 13.8, f(.9) - .1, z + 27.6, 6.0, metal('h', GOLD, .13), .5, 'scroll'); tie(-(f(.45) - .2 + 6.0), 0, z + 20.4, ((.006, .006, .007), (.80, .80, .78)), 1.4); tie(f(.45) - .2 + 6.0, 0, z + 20.4, ((.012, .20, .06), (.92, .56, .02)), 1.4); shoot_h.v = z + 31
@tro(.84, exposure=0)
def ev_qschool():          # Q-School: the tour card itself, in gold, set in a crystal block
    z = box_base(15, 9, 4.4, lacquer(), bev=.25); plate('Q-SCHOOL', 8, 1.9, 0, 2.2, flat_y=-4.5, f='Bebas'); prism('bl', [(-6.2, z), (6.2, z), (6.2, z + 19), (-6.2, z + 19)], 4.4, crystal(), .45); g = mat('g', (1.0, .78, .38), 1, .34); bump(g, (1, 40, .3), 9, .10, .01); o = box('cd', 8.4, .22, 13.0, (0, 0, z + 9.7), .09); o.rotation_euler = (0, math.radians(-7), 0); setm(o, g); sv = metal('sv', SIL, .22, turned=False); bs(sv).inputs['Emission Color'].default_value = (1, 1, 1, 1); bs(sv).inputs['Emission Strength'].default_value = .30
    H_, G_ = compose((type_('TOUR|CARD', 'Bebas', 200, 470), 1), (place(board()[0], .80, 0, -215), 1)); n_ = 700 if D > 1 else 350; q_ = np.linspace(1, S - 2, n_).astype(int); h_ = gf(H_, 1)[np.ix_(q_, q_)]; X_, Z_ = np.meshgrid(np.linspace(-4.0, 4.0, n_), np.linspace(6.0, -6.0, n_)); F_ = []; idx = np.arange(n_ * n_).reshape(n_, n_); kp = h_ > .06; f_ = kp[:-1, :-1] | kp[1:, 1:] | kp[:-1, 1:] | kp[1:, :-1]; F_ = np.stack([idx[:-1, :-1][f_], idx[1:, :-1][f_], idx[1:, 1:][f_], idx[:-1, 1:][f_]], -1)
    e_ = poly_mesh('em', np.stack([X_, -.115 - h_ * .16, Z_], -1).reshape(-1, 3).tolist(), F_.tolist(), True); e_.location = (0, 0, z + 9.7); e_.rotation_euler = (0, math.radians(-7), 0); setm(e_, sv); shoot_h.v = z + 19
@tro(.82)
def ev_pc_wigan():         # Players Championship, Wigan: tall plain silver, all shape
    z, r = round_base(7.6, 7.2, lacquer()); plate('WIGAN|PLAYERS CHAMPIONSHIP', 8.8, 2.6, r, 3.8, col=SIL, f='Bebas'); f = cup('urn', 29, z, .92, relief=(emblem('one'), z + 29 * .5, 9.6, .4, [0], 8.8), rs=.09); handle(f(.36) - .2, z + 9.6, f(.86) - .1, z + 24.6, 5.0, metal('h', SIL, .1), .36, 'loop'); shoot_h.v = z + 29
@tro(.82)
def ev_pc_mk():            # Milton Keynes: modern polished bowl
    z, r = round_base(9.2, 7.0, lacquer()); plate('MILTON KEYNES|PLAYERS CHAMPIONSHIP', 11, 2.8, r, 3.7, col=SIL, f='Bebas'); cup('bowl', 21, z, .92, relief=(emblem('one'), z + 21 * .69, 11.6, .42, [0], 11.4), rs=.09, bands=((.955, .7, .18),)); shoot_h.v = z + 21
@tro(.82, exposure=0)
def ev_pc_hild():          # Hildesheim: crystal column in gold fins
    z, r = round_base(7.0, 7.0, lacquer()); plate('HILDESHEIM|PLAYERS CHAMPIONSHIP', 8.2, 2.5, r, 3.7, f='Bebas'); g = metal('g', GOLD, .13, turned=False)
    for s in (1, -1): prism('fin', [(s * 1.8, z), (s * 3.6, z), (s * 6.4, z + 26), (s * 4.0, z + 21), (s * 3.0, z + 10)], 1.6, g, .14)
    prism('cr', [(-2.6, z), (2.6, z), (3.9, z + 20), (0, z + 25), (-3.9, z + 20)], 3.2, crystal(), .3); etched(emblem('one'), 5.4, -.4, z + 13, k=1.6); shoot_h.v = z + 26
@tro(.86)
def ev_pl_night():         # Premier League night: gold flute
    z, r = round_base(7.4, 7.4, lacquer()); plate('PREMIER LEAGUE|NIGHT WINNER', 8.4, 2.8, r, 3.9, f='Bebas'); f = cup('flute', 30, z, 1.02, base=GOLD, gilt=SIL, relief=(emblem('darts'), z + 30 * .72, 9.6, .4, [0], 6.4), gad=[(z + 30 * .33, z + 30 * .55, 16, .3)], bands=((.965, .7, .2),)); handle(f(.44) - .1, z + 13.2, f(.92) - .1, z + 27.8, 5.4, metal('h', GOLD, .13), .40, 'swan'); shoot_h.v = z + 30
@tro(.94)
def ev_pl_playoffs():      # Premier League: tall silver and gold column cup with radiating blades
    z, r = round_base(10.6, 9.4, lacquer()); plate('PREMIER LEAGUE|CHAMPION', 11.8, 3.4, r, 4.9, f='Bebas'); s = metal('s', SIL, .1, turned=False); g = metal('g', GOLD, .12)
    for k in range(14): a = k / 14 * 2 * math.pi; P = catmull([(3.4, 0, z), (2.0, 0, z + 7), (2.6, 0, z + 14), (5.0, 0, z + 21), (7.6, 0, z + 27.5)], 10); c, q = math.cos(a), math.sin(a); setm(sweep('bl', np.stack([P[:, 0] * c, P[:, 0] * q, P[:, 2]], -1), np.linspace(.62, .30, len(P)), 14, .8, up=(-q, c, 0)), s)
    ring(2.4, z + 9.4, .8, .5, g); ring(6.8, z + 26.4, 1.1, .9, g); ring(3.4, z, .8, .9, g); bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=5.2, location=(0, 0, z + 30.4)); bpy.context.object.data.polygons.foreach_set('use_smooth', [True] * len(bpy.context.object.data.polygons)); setm(bpy.context.object, metal('bl', GOLD, .10)); relief_panel('b', CIRC, emblem('one'), 9.6, metal('q', SIL, .14, GOLD, .9, True, turned=False), -5.0, z + 30.4, .4, 1.0); shoot_h.v = z + 36
@tro(.94)
def ev_wc_pairs():         # World Cup pairs: two cups on one base
    z = box_base(27, 12, 6.4, W_('mahog', axis='X'), bev=.5); plate('WORLD CUP OF DARTS|PAIRS CHAMPIONS', 14, 3.4, 0, 3.2, flat_y=-6)
    for s in (1, -1):
        B = set(bpy.context.scene.objects); f = cup('loving', 26, z, .80, relief=(emblem('fern' if s < 0 else 'stars12'), z + 26 * .645, 9.6, .4, [0], 7.0), gad=[(z + 26 * .335, z + 26 * .5, 22, .32)], bands=((.80, .7, .16),)); handle(f(.45) - .2, z + 11.4, f(.9) - .1, z + 23.0, 3.6, metal('h', GOLD, .13), .34, 'ear')
        for o in set(bpy.context.scene.objects) - B: o.location.x += s * 7.4 * 1.02; o.location.y += (s > 0) * 1.2
    shoot_h.v = z + 26
@tro(.84, tilt=5)
def ev_pt_floor():         # Pro Tour floor: black and gold shield
    z = box_base(14, 8, 4.4, lacquer(), bev=.3); plate('PRO TOUR|WIGAN', 8.4, 2.4, 0, 2.2, flat_y=-4, f='Bebas'); slab('w', SHIELD, 25, 1.4, .3, z + 12, mat('rd', (.24, .006, .010), 0, .25, coat=1, coatr=.03), .3); relief_panel('b', SHIELD, emblem('darts'), 21.5, metal('b', GOLD, .13, SIL, .92, True, turned=False), -.5, z + 12.1, .55, .5); shoot_h.v = z + 24
@tro(.86)
def ev_pt_euro():          # European Tour: gold ribbon with twelve stars around a crystal heart
    z, r = round_base(7.6, 6.6, lacquer((.004, .010, .040))); plate('EUROPEAN TOUR|HILDESHEIM', 8.6, 2.6, r, 3.5, f='Bebas'); g = metal('g', GOLD, .12, turned=False); spiral(g, 2.2, 6.4, z, z + 25, 1.25, 5.4, -2.0, .24); relief_panel('st', CIRC, emblem('stars12'), 9.6, metal('s', SIL, .13, GOLD, .9, True, turned=False), -.6, z + 17.5, .4, .6); slab('sb', CIRC, 9.6, .5, -.2, z + 17.5, metal('b', SIL, .2, turned=False)); setm(sweep('ps', [(0, 0, z), (0, .2, z + 8), (0, 0, z + 13)], .7, 20), metal('p', SIL, .12)); shoot_h.v = z + 27
@tro(.95)
def ev_grand_slam():       # Grand Slam: tall gold cup, lid, scroll handles
    z, r = round_base(11, 10, stone('black')); plate('GRAND SLAM|OF DARTS', 12.4, 3.6, r, 5.2); f = cup('urn', 38, z, .96, base=GOLD, gilt=SIL, relief=[(emblem('boardarts'), z + 38 * .5, 14.5, .6, [0], 12.4)], gad=[(z + 38 * .235, z + 38 * .36, 26, .5)], bands=((.72, .7, .24), (.985, .6, .24))); handle(f(.36) - .3, z + 12.6, f(.88) - .1, z + 32.6, 7.4, metal('h', GOLD, .12), .60, 'swan'); lid(f(.99) * .96, z + 37.9, 9.5, metal('l', GOLD, .11), gm=metal('f', SIL, .1)); shoot_h.v = z + 48
@tro(.95)
def ev_matchplay():        # World Matchplay, Blackpool: the Tower in silver lattice, waves at its foot
    z, r = round_base(10.4, 9.0, lacquer()); plate('WORLD MATCHPLAY|BLACKPOOL', 11.6, 3.4, r, 4.7, col=SIL, f='Bebas'); m = metal('t', SIL, .14, turned=False); g = metal('g', GOLD, .12); H = 38
    hw = lambda t: 4.9 * (1 - t) ** 1.75 + .95; L = np.linspace(0, .80, 9); at = lambda sx, sy, t: (sx * hw(t), sy * hw(t), z + t * H)
    for sx in (1, -1):
        for sy in (1, -1): T_ = np.linspace(0, .84, 30); setm(sweep('leg', np.array([at(sx, sy, t) for t in T_]), np.linspace(.46, .20, 30), 14), m)
    for i in range(len(L) - 1):
        a, b = L[i], L[i + 1]
        for f_ in range(4):
            c = [((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))][f_]
            for p_, q_ in ((c[0], c[1]), (c[1], c[0])):
                if not (i == 0 and f_ in (0, 2)): setm(sweep('br', [at(*p_, a), at(*q_, b)], .13, 8), m)
            setm(sweep('br', [at(*c[0], b), at(*c[1], b)], .15, 8), m)
    arch = catmull([(-hw(0) + .2, -hw(.02), z + .3), (-3.2, -hw(.06), z + 2.6), (0, -hw(.10), z + 3.9), (3.2, -hw(.06), z + 2.6), (hw(0) - .2, -hw(.02), z + .3)], 12); setm(sweep('ar', arch, .3, 12), g)
    for q, rr in ((.20, 0), (.84, 1.9), (.885, 1.55)): [setm(lathe_z('pf', rounded([(.01, z + q * H), (rr, z + q * H), (rr + .12, z + q * H + .35), (rr - .2, z + q * H + .7), (.01, z + q * H + .7)], .08), 80), m) for _ in (0,) if rr]
    setm(lathe_z('sp', rounded([(1.2, z + .905 * H), (1.0, z + .95 * H), (.55, z + .985 * H), (.30, z + 1.03 * H), (.10, z + 1.12 * H), (.001, z + 1.14 * H)], .1), 60), m); bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=.55, location=(0, 0, z + 1.05 * H)); setm(bpy.context.object, g)
    relief_panel('wv', CIRC, emblem('one'), 6.6, metal('s', SIL, .15, GOLD, .9, True, turned=False), -hw(.28) - .5, z + .30 * H, .35, .4); ring(8.6, z, .8, .5, g); shoot_h.v = z + H * 1.14
@tro(.95)
def ev_champ_inv():        # Champions Invitational, Circus Tavern: a gold cup under a striped big top
    z, r = round_base(10.6, 9.4, lacquer()); plate('CHAMPIONS INVITATIONAL|CIRCUS TAVERN', 11.8, 3.5, r, 4.9, f='Bebas'); h = 30; g = metal('g', GOLD, .12); en = mat('en', (.50, .008, .014), .55, .14, coat=1, coatr=.02); wh = mat('wh', (.80, .77, .70), .2, .16, coat=1, coatr=.03)
    f = cup('wide', h, z, .92, base=GOLD, gilt=SIL, relief=(emblem('darts'), z + h * .625, 14.4, .55, [0], 12.8), gad=[(z + h * .298, z + h * .455, 32, .55)], bands=((.80, .7, .24), (.485, .7, .2))); handle(f(.44) - .3, z + h * .405, f(.90) - .2, z + h * .87, 6.4, metal('h', GOLD, .12), .60, 'swan')
    R = f(.99) * 1.03; zt = z + h; n = 16; v = np.linspace(0, 1, 26); prof = [(R * (1 - t) ** .74 * (1 - .10 * math.sin(t * 3.1)) + .28, zt + .5 + 12.0 * t ** 1.05) for t in v]
    for k in range(n):         # sixteen enamelled gores with a scalloped valance
        a = np.linspace(k / n * 2 * np.pi, (k + 1) / n * 2 * np.pi, 14); P = np.array([[(q * (1 + .012 * math.sin((x - a[0]) / (a[-1] - a[0]) * math.pi)) * math.cos(x), q * (1 + .012 * math.sin((x - a[0]) / (a[-1] - a[0]) * math.pi)) * math.sin(x), zz) for x in a] for q, zz in prof]); o = grid_mesh('gore', P); solid(o, .12, 0); setm(o, en if k % 2 else wh)
        s = np.sin(np.linspace(0, np.pi, 14)); o = grid_mesh('val', np.array([[(R * 1.045 * math.cos(x), R * 1.045 * math.sin(x), zt + .75 - t * (.7 + 1.0 * q)) for x, q in zip(a, s)] for t in (0, .5, 1)])); solid(o, .14, 0); setm(o, wh if k % 2 else en); m_ = [(R * (1 - t) ** .74 * (1 - .10 * math.sin(t * 3.1)) + .36, zt + .5 + 12.0 * t ** 1.05) for t in v]; setm(sweep('rope', [(q * math.cos(a[0]), q * math.sin(a[0]), zz) for q, zz in m_], .11, 8), g)
    ring(R * .98, zt + .55, .34, .75, g); bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=.72, location=(0, 0, zt + 13.0)); setm(bpy.context.object, g); setm(sweep('pole', [(0, 0, zt + 12.6), (0, 0, zt + 17.6)], .14, 12), g); u = np.linspace(0, 1, 24); fl = np.array([[(x * 4.2, .35 * math.sin(x * 6), zt + 17.4 - y * 2.3 * (1 - x * .55) - .3 * x) for x in u] for y in np.linspace(0, 1, 6)]); o = grid_mesh('flag', fl); solid(o, .06, 0); setm(o, en); shoot_h.v = zt + 17.8
@tro(.80, tilt=3)
def promo_plaque():        # promotion plaque
    slab('w', [(-.72, -1), (.72, -1), (.72, 1), (-.72, 1)], 30, 1.8, .4, 15, W_('mahog', sc=.8), .5); relief_panel('b', CIRC, emblem('up'), 17, metal('s', SIL, .15, GOLD, .9, True, turned=False), -.75, 18.4, .55, .5); plate('PROMOTED', 14, 3.6, 0, 5.0, flat_y=-.5); shoot_h.v = 30

if __name__ == '__main__':
    a = sys.argv[1] if len(sys.argv) > 1 else ''; ids = list(T)
    if '/' in a: n, m = map(int, a.split('/')); ids = ids[n::m]
    elif a: ids = a.split(',')
    bad = []
    for i in ids:
        try:
            f, sc, k = T[i]; reset(700, 900, k.get('spp', 384), ss=1.4); f(); shoot(i, shoot_h.v, sc, k.get('tilt', 7), k.get('k', 1.), dist=k.get('dist', 5.), exposure=k.get('exposure', .1), yaw=k.get('yaw', 0))
        except Exception: import traceback; traceback.print_exc(); bad.append(i)
    if bad: print('FAILED', bad); sys.exit(1)
