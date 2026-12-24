"""Backdrops: the pub, the hall, stages, the coast, streets and houses. Subject stands near the origin, camera on -y."""
from props2 import *
import people as P
from people import person, crowd, Fig, CROWD, CC
from studio import *

def mats():
    wood('wd_dado', '#1b110a', '#4a3019', '#80592f', rough=(.2, .42), coat=.5, wear=.55, dirt=.6); wood('wd_bar', '#2d1b0c', '#754b22', '#b58446', rough=(.14, .34), coat=.8, wear=.7, dirt=.35, tone=.2); wood('wd_top', '#33200e', '#86592a', '#c08c4a', rough=(.1, .3), coat=1., wear=.6, dirt=.25, tone=.12); wood('wd_dark', '#130c07', '#372213', '#654526', rough=(.24, .45), coat=.4, wear=.9)
    wood('wd_beam', '#0f0a07', '#2b1d12', '#503820', rough=(.5, .75), coat=0., wear=.8, dirt=.6, rings=18, raw='#7a5a38'); wood('fr_dark', '#170e08', '#40281a', '#6b492b', rough=(.2, .4), coat=.6, wear=.5); wood('wd_table', '#26180c', '#664423', '#a1743f', rough=(.14, .38), coat=.7, wear=.9, dirt=.45, tone=.25); wood('wd_ceil', '#8a7c5c', '#b5a479', '#cfc196', rough=(.5, .7), coat=0., wear=.3, dirt=.55, tone=.12); wood('wd_pine', '#8a5a2c', '#b98448', '#d9ab6c', rough=(.35, .55), coat=.3, wear=.3, dirt=.3, tone=.14); wood('wd_grey', '#3a342c', '#6e6558', '#9a9080', rough=(.6, .85), coat=0., wear=.9, dirt=.5, tone=.25)
    metal('brass', '#b8863b', .2); metal('chrome', '#d8dadc', .08, '#5a5a5c', .2); vinyl('vin_ox', '#4a0d0e'); vinyl('vin_green', '#10301f'); simple('blk_paint', '#0d0c0b', .45, bump=.5); simple('void', '#020202', 1., spec=0., bump=0.); paint('wl_green', '#2c5640', .42, .25, .5, .8, low=1.0); paint('wl_cream', '#b79f70', .6, .2, .6, .7); paint('wb_white', '#d8d4c6', .55, .15, .5, .7); enamel('enamel_green', '#0d2b1c'); glass('gl_clear', '#f5fbf8', .0, 1.47, smudge=.35)
def new(seed=3): mats(); return World(seed)

PHOTO = {}
def photo(i):
    """little sepia pictures for the walls: team, boat, hills, pub"""
    n = 'ph%d' % i
    if n in MATS: return n
    r = np.random.default_rng(i + 3); h, w = 300, 420; im = Image.new('RGB', (w, h), (150, 132, 104)); d = ImageDraw.Draw(im); [d.line([(0, y), (w, y)], fill=tuple(int(v * (1.15 - .4 * y / h)) for v in (178, 160, 128))) for y in range(h)]
    if i % 3 == 0: [(d.ellipse([28 + c * 46 + q * 20, 86 + q * 62, 56 + c * 46 + q * 20, 116 + q * 62], fill=(196, 172, 138)), d.rounded_rectangle([18 + c * 46 + q * 20, 116 + q * 62, 66 + c * 46 + q * 20, 190 + q * 62], 10, fill=((40, 34, 28) if (c + q) % 2 else (70, 60, 48)))) for q in range(2) for c in range(8)]
    elif i % 3 == 1: d.polygon([(0, 190)] + [(x, 150 + 34 * math.sin(x / 60 + i) + 12 * math.sin(x / 19)) for x in range(0, w + 1, 8)] + [(w, 190)], fill=(84, 78, 62)); d.rectangle([0, 188, w, h], fill=(120, 112, 92)); d.polygon([(150, 215), (290, 215), (270, 238), (170, 238)], fill=(44, 36, 28)); d.line([(214, 215), (214, 130)], fill=(44, 36, 28), width=4)
    else: d.rectangle([90, 110, 330, 230], fill=(96, 82, 62)); d.polygon([(70, 112), (210, 50), (350, 112)], fill=(56, 46, 36)); [d.rectangle([x, 145, x + 34, 190], fill=(208, 188, 140)) for x in (112, 170, 270)]; d.rectangle([222, 150, 256, 230], fill=(40, 32, 26))
    return image(n, png(n, im.filter(ImageFilter.GaussianBlur(1.1))), .5, coat=.2)
def frames(W, spots, y):
    for i, (x, z, s) in enumerate(spots):
        with W.at(x, y, z): frame_pic(W, photo(i + int(abs(x) * 10) % 4), .30 * s, .215 * s, fw=.028 * s, mount=.022 * s)
def floorb(W, x0=-2.6, x1=2.6, y0=-2., y1=2.2, m='wd_dado', bw=.13): boards_floor(W, m, x0, x1, y0, y1, bw)
def pub(W, y=1.55, w=2.4, brd=None, lamps=((-.55, 1.05, 2.02),), pics='auto', wall='wl_green', floor=False, doors=True, dado=1.08, ferns=True, blue=True, hero=False):
    """the Kauri Arms wall: dado, green paint, small pictures, brass, a pendant or two; brd = (x, z, scale) puts the board cabinet up"""
    W._put(wall, [(-w, y, 0), (w, y, 0), (w, y, 3.1), (-w, y, 3.1)], [(0, -1, 0)] * 4, [[0, 1, 2, 3]]); W.st.append(W.st[-1] @ Matrix.Translation((0, y - .012, 0))); panel_run(W, -w, w, 0, dado); W.box('wd_dado', (2 * w, .03, .07), (0, -.014, 2.30), r=.01, seg=3); W.box('wd_dado', (2 * w, .05, .02), (0, -.024, 2.34), r=.006, seg=3); W.st.pop()
    bx = brd[0] if brd else 9
    if pics == 'auto': pics = [(x, z, s) for x, z, s in ((-1.75, 1.72, 1.1), (-1.18, 1.86, .85), (-1.2, 1.46, .8), (-.55, 1.70, 1.15), (.12, 1.88, .8), (.14, 1.48, .85), (.75, 1.72, 1.1), (1.32, 1.84, .8), (1.34, 1.45, .85), (1.9, 1.7, 1.1)) if abs(x - bx) > .62]
    if pics: frames(W, pics, y - .005)
    if brd:
        with W.at(bx, y - .02, brd[1], 0, 0, 0, brd[2]): cabinet(W, doors, hero)
    for x, yy, z in lamps: pendant(W, x, yy, 3., z, 95, .17, haze=.0)
    if ferns: fern(W, w * .62, y - .25, 2.36, 24, .40, pot=False, droop=1.3)
    if floor: floorb(W, -w, w, -2.2, y)
    light('AREA', (0, y - 1.1, 2.9), 26, kelvin(2900), 2.4, (0, y, 1.3), size_y=.6, name='wallwash')
    if blue: light('AREA', (w - .1, y - 1.2, 1.7), 20, (.30, .50, 1.), .9, (0, y - .2, 1.3), name='dusk')
def cabinet(W, doors=True, hero=False):
    simple('cab_in', '#15110e', .7, bump=.6, var=.5); wood('wd_cab', '#28130a', '#6a3a19', '#9c6230', rough=(.22, .5), coat=.4, wear=1.1, dirt=.5); cw, ch, cd = .60, .66, .095; W.box('cab_in', (cw, .012, ch), (0, -.012, 0), r=.002)
    for sx in (-1, 1): W.box('wd_cab', (.024, cd, ch + .048), (sx * (cw / 2 + .012), -cd / 2, 0), r=.004, seg=3)
    for sz in (-1, 1): W.box('wd_cab', (cw, cd, .024), (0, -cd / 2, sz * (ch / 2 + .012)), r=.004, seg=3)
    with W.at(0, -.062, 0): board(W, hero)
    if doors:
        for sx in (-1, 1):
            with W.at(sx * (cw / 2 + .030), -.050, 0, sx * .05): W.box('wd_cab', (.316, .022, ch), (sx * .158, -.008, 0), r=.004, seg=3); W.pic(score('cabscore%d' % sx, [501, 441, 341, 261, 121], [501, 401, 341, 281, 180]), .232, ch - .06, (sx * .158, -.0205, 0))
    with W.at(0, -.012, ch / 2 + .10): pic_lamp(W, .44, 22)
def backbar(W, y=2.4, x0=-1.7, x1=1.7, z0=.95, rows=4, name=None, st=.72):
    """lit shelves of bottles"""
    if 'backlit' not in MATS:
        m = Mat('backlit'); z = m.xyz(m.pos(), 2); f = m.math('FRACT', m.math('DIVIDE', m.math('SUBTRACT', z, .985), .31)); k = m.rng(m.math('POWER', f, 1.8), 0., 1., .16, 1.6); k = m.math('MULTIPLY', k, m.rng(m.noise(m.pos(), 1.1, 3.), .3, .7, .6, 1.2)); e = m.t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = kelvin(2150) + (1,); m._set(e.inputs[1], m.math('MULTIPLY', k, st)); m.surf(e.outputs[0]); MATS['backlit'] = m.m
    r = W.rs; W.pic('backlit', x1 - x0, .31 * rows + .1, ((x0 + x1) / 2, y, z0 + .155 * rows)); W.box('wd_dark', (x1 - x0, .46, z0), ((x0 + x1) / 2, y - .2, z0 / 2), r=.01); nb = max(1, round((x1 - x0) / 1.15)); bw = (x1 - x0) / nb
    for i in range(nb + 1): W.box('wd_bar', (.05, .27, .31 * rows + .12), (x0 + i * bw, y - .13, z0 + .155 * rows), r=.007, seg=3)
    W.box('wd_bar', (x1 - x0 + .1, .34, .12), ((x0 + x1) / 2, y - .15, z0 + .31 * rows + .1), r=.012, seg=3); name and W.text(metal('brass_pol', '#d09a45', .1, amt=.25), name, .10, ((x0 + x1) / 2, y - .325, z0 + .31 * rows + .1), font=CZ, ex=.004)
    for lv in range(rows):
        z = z0 + .012 + .31 * lv; lv and W.box('wd_bar', (x1 - x0, .22, .022), ((x0 + x1) / 2, y - .13, z - .012), r=.005)
        for i in range(nb):
            x = x0 + i * bw + .085; run = 0
            while x < x0 + (i + 1) * bw - .08:
                if run <= 0: k = r.choice(list(BOT)); mm = r.choice(['bt_amber', 'bt_amber', 'bt_amber', 'bt_green', 'bt_clear', 'bt_clear', 'bt_brown', 'bt_blue']); lb = r.choice(['lb_cream', 'lb_black', 'lb_red', 'lb_green', 'lb_white']); run = r.choice([1, 2, 2, 3, 4])
                bottle(W, x, y - .15 + W.jit(.025), z, k, mm, lb, r.uniform(.86, .93)); x += (.108 if k == 'squat' else .086) + abs(W.jit(.012)); run -= 1
def bartop(W, y=0., z=1.06, x0=-1.6, x1=1.6, d=.55, front=True):
    n = 3
    for j in range(n): W.box('wd_top', (x1 - x0, d / n - .003, .045), ((x0 + x1) / 2, y - d / 2 + (j + .5) * d / n, z - .022), r=.018 if j == 0 else .003, seg=4)
    if front: W.box('wd_bar', (x1 - x0, .03, z), ((x0 + x1) / 2, y - d / 2 + .05, z / 2 - .03), r=.004); [W.box('wd_bar', (.09, .04, z - .1), (x0 + .1 + i * .55, y - d / 2 + .035, z / 2), r=.008, seg=3) for i in range(int((x1 - x0) / .55) + 1)]
def tabletop(W, y=0., z=.75, x0=-1.2, x1=1.2, d=1., m='wd_table', n=6):
    for j in range(n): W.box(m, (x1 - x0, d / n - .002, .04), ((x0 + x1) / 2, y - d / 2 + (j + .5) * d / n, z - .02), r=.006, seg=3)
def rtable(W, x, y, r=.42, h=.75):
    with W.at(x, y): W.lathe('wd_table', [(0, h - .034), (r - .012, h - .034), (r - .002, h - .028), (r, h - .018), (r - .002, h - .006), (r - .010, h), (0, h)], seg=64, grain=True); W.lathe('blk_paint', [(.24, 0), (.245, .012), (.16, .03), (.04, .06), (.032, .1), (.030, h - .1), (.05, h - .06), (.14, h - .035)], seg=40)
def bokeh(W, spots, st=30.):
    """practical lights far behind: [(x, y, z, r, kelvin or rgb)]"""
    for i, (x, y, z, r, c) in enumerate(spots): col = kelvin(c) if isinstance(c, (int, float)) else c; n = 'bk_%s' % ''.join('%02x' % int(min(1, v) * 255) for v in col); emit(n, col, st * .2, st); NOSHADOW.add(n); ball(W, n, (x, y, z), r, 12)
def pubdeep(W, y=3.2, seed=4, ppl=0, keys=None, kind=('drink', 'stand', 'drink'), bar=True, x=1.9):
    """the room thrown well out of focus: bar shelves, lamps, a few drinkers"""
    r = random.Random(seed); bar and backbar(W, y + 1.1, -x, x, rows=4); W.box('wd_bar', (2 * x + 1.2, .5, 1.05), (0, y, .52), r=.02); W.box('wd_top', (2 * x + 1.3, .62, .05), (0, y, 1.07), r=.015, seg=3); W.box('wl_green', (9, .05, 1.4), (0, y + 1.15, 2.95)); W.box('wd_beam', (9, .22, .24), (0, y - .4, 2.66), r=.02); floorb(W, -3, 3, -1.5, y)
    for i in range(4): pendant(W, -1.7 + i * 1.13, y - .02, 2.6, 1.98, 95, .15)
    for i in range(5): q = -1.6 + i * .8; pint(W, q + r.uniform(-.1, .1), y - .12, 1.095, r.uniform(.4, .9), r.choice(['beer_ale', 'beer_lager', 'beer_stout']))
    ks = keys or r.sample(CROWD, ppl)
    for i in range(ppl): person(ks[i], -1.35 + 2.7 * (i + .5) / ppl + r.uniform(-.12, .12), y - .62 + r.uniform(-.25, .1), r.choice([-25, 20, 0, 150, 190]), r.choice(kind), r)
    light('AREA', (0, y - 1.2, 2.6), 60, kelvin(2900), 2.6, (0, y, .9), name='deep', size_y=1.)
def crowdrow(W, y, n=7, w=1.6, kinds=('cheer', 'one', 'clap'), seed=3, yaw=0, z=0., keys=None, rows=1, dz=.22, dy=.55, x=0.):
    """supporters behind the hero, all looking the hero's way"""
    r = random.Random(seed); ks = keys or r.sample(CROWD, len(CROWD)); q = 0
    for k in range(rows):
        m = n + k % 2
        for i in range(m): xx = x - w + 2 * w * (i + .5) / m + r.uniform(-.06, .06); person(ks[q % len(ks)], xx, y + k * dy + r.uniform(-.1, .1), yaw + r.uniform(-14, 14), kinds[q % len(kinds)], r, z=z + k * dz); q += 1

# ------------------------------------------------------------------ hall
def hall(W, y=5.5, boards_=4, ppl=6, stage_=True, seed=2, w=4.2):
    """club or RSA hall: cream walls, timber dado, honours boards, trestles, a stage curtain at the end"""
    W._put('wl_cream', [(-w, y, 0), (w, y, 0), (w, y, 4.2), (-w, y, 4.2)], [(0, -1, 0)] * 4, [[0, 1, 2, 3]]); floorb(W, -w, w, -2.5, y, 'wd_pine', .11)
    for g in (-1, 1): W._put('wl_cream', [(g * w, -2.5, 0), (g * w, y, 0), (g * w, y, 4.2), (g * w, -2.5, 4.2)], [(-g, 0, 0)] * 4, [[0, 1, 2, 3]])
    with W.at(-w + .02, 0, 0, pi / 2): panel_run(W, -2.5, y, 0, 1.1, 'wd_pine')
    with W.at(w - .02, 0, 0, -pi / 2): panel_run(W, -y, 2.5, 0, 1.1, 'wd_pine')
    emit('tube', kelvin(4300), 5., 9.)
    for i in range(3): yy = .6 + i * 1.7; [(W.box('tube', (.10, 1.2, .03), (g * 1.5, yy, 3.55)), W.box('wb_white', (.22, 1.3, .04), (g * 1.5, yy, 3.59))) for g in (-1, 1)]; light('AREA', (0, yy, 3.5), 150, kelvin(4300), 2.6, (0, yy, 0), name='hall')
    for i in range(3): W.beam('wd_beam', (2 * w, .16, .22), (0, .2 + i * 2.1, 3.85), (0, 0, 0), .006)
    if stage_:
        cloth('curt', '#6e1016', '#3a070b', 500., sheen=.6); W.box('wd_dado', (4.4, .9, .8), (0, y - .45, .4)); hang_sheet(W, 'curt', -2.3, 2.3, y - .12, 3.4, 2.6, 14, .07); hang_sheet(W, 'curt', -2.4, 2.4, y - .30, 3.6, .5, 20, .05, 3)
    return W
def boardrow(W, x, y0, y1, n, side=1, z=1.73, player=True, seed=3, keys=None):
    """a line of boards down one wall (x), throwers in front of them"""
    r = random.Random(seed); ks = keys or r.sample(CROWD, len(CROWD))
    for i in range(n):
        y = y0 + (y1 - y0) * i / max(1, n - 1); W.box('blk_paint', (.05, .95, 1.9), (x, y, 1.55), r=.01); 
        with W.at(x - side * .03, y, z, -side * pi / 2): surround(W, r=.33, col='#15161a' if i % 2 else '#7c1217'); board(W)
        light('SPOT', (x - side * .9, y, 2.9), 60, kelvin(4300), .05, (x, y, 1.7), 60, .6)
        if player: thrower(ks[i], x - side * 2.0, y, side * 90, r)
def thrower(key, x, y, yaw=90, r=None, stage='aim', main=False, darts=True, **k):
    """a player at the line facing yaw, dart hand up by the eye"""
    r = r or random; k.setdefault('shirt', r.choice(CC)); F = Fig(key, x, y, yaw, main=main, **k); F.leg('R', .10, -F.leglen(), .20, toe=(35, 0)); F.leg('L', .10, -F.leglen(), -.22, toe=(35, 0)); F.lean(-7)
    if stage == 'aim': F.aimthrow()
    else: F.arm('R', .10, .22, .47, elbow=(.5, -.3, .3), fwd=(0, .1, 1), curl=P.OPEN)
    F.arm('L', .16, -.24, .20, elbow=(.8, -.5, -.6), axis=(0, 1, .2), curl=P.SOFT); F.look(0, 2); return F.settle()
PINCH_ = P.PINCH

# ------------------------------------------------------------------ stages
def led(name, im, k=2.2): return image('led_' + name, png('led_' + name, im), 0., k)
def burst(w, h, c, cols, n=22, fade=1.1, inner=.0, seed=1):
    """LED art behind the board: a deep glow, thin rings, blades of light at the sides, visible pixels. No sun rays"""
    y, x = np.mgrid[0:h, 0:w].astype(float); r = np.hypot(x - c[0], y - c[1]) / max(w, h); A, B = np.array(cols[0]) / 255., np.array(cols[1]) / 255.; k = np.exp(-(r * 2.5) ** 1.5) * .85; im = B[None, None] * .9 + A[None, None] * k[..., None]
    for q, wd, g in ((.250, .0035, 1.), (.305, .0015, .7), (.375, .0055, .55), (.46, .0015, .5), (.56, .004, .4)): a = np.arctan2(y - c[1], x - c[0]); gap = (np.sin(a * 3 + q * 40) > -.55); im += (np.exp(-((r - q) / wd) ** 2) * g * gap)[..., None] * (A * .6 + .4)
    for i in range(7): bx = w * (.03 + .055 * i); e = np.exp(-((np.abs(x - w / 2) - (w / 2 - bx)) / (w * .004)) ** 2) * np.clip((y / h - .12 * i - .02) * 4, 0, 1) * (.8 - .10 * i); im += e[..., None] * (A * .8 + .2)
    g = .80 + .20 * ((x % 7) > 1) * ((y % 7) > 1); return Image.fromarray((np.clip(im * g[..., None], 0, 1) * 255).astype('uint8'))
SCH = dict(red=dict(l=((226, 35, 42), (50, 4, 8)), a=(1., .12, .10), b=(.55, .72, 1.), rim='#7c1217'), gold=dict(l=((232, 184, 74), (70, 12, 10)), a=(1., .62, .20), b=(1., .16, .12), rim='#7c1217'), green=dict(l=((30, 150, 70), (6, 40, 20)), a=(.12, 1., .32), b=(1., .80, .22), rim='#0f4a2a'), blue=dict(l=((40, 90, 220), (8, 14, 50)), a=(.25, .45, 1.), b=(1., .95, .9), rim='#15161a'), purple=dict(l=((120, 40, 200), (24, 6, 48)), a=(.62, .22, 1.), b=(1., .62, .25), rim='#15161a'))
def truss(W, a, b, s=.26, m='chrome'):
    A, B = V3(a), V3(b); d = (B - A); L = d.length; d.normalize(); u = V3((0, 0, 1)) if abs(d.z) < .9 else V3((0, 1, 0)); v = d.cross(u); C = [(u * i + v * j) * s / 2 for i in (-1, 1) for j in (-1, 1)]; [W.tube(m, [A + c, B + c], .018, 7) for c in C]; n = int(L / (s * 1.2))
    for i in range(n): p, q = A + d * L * i / n, A + d * L * (i + 1) / n; [W.tube(m, [p + C[x], q + C[y]], .009, 5) for x, y in ((0, 1), (1, 3), (3, 2), (2, 0))]
def mover(W, p, tgt, col=(1, 1, 1), w=0, st=.35, L=6., r1=.55):
    P_ = V3(p); T = V3(tgt); d = (T - P_).normalized(); W.lathe('blk_paint', [(0, -.16), (.08, -.15), (.10, -.04), (.10, .05), (.085, .06)], p, d.to_track_quat('Z', 'Y').to_euler(), 24); n = 'mv_%s' % ''.join('%02x' % int(v * 255) for v in col); emit(n, col, 20., 40.); NOSHADOW.add(n); W.lathe(n, [(0, .055), (.080, .055)], p, d.to_track_quat('Z', 'Y').to_euler(), 24); beam(W, P_ + d * .08, P_ + d * L, .08, r1, col, st)
    if w: light('SPOT', P_ + d * .1, w, col, .05, tgt, 32, .5)
def stage(W, sch='red', y=4.2, brd=True, bz=1.95, beams=6, haze=.9, floor=True, x=0., wall=True, bs=1.6, rig_=True, wings=True, pyro=False):
    """the oche end of a big stage: LED sunburst round the board, side screens, truss, moving heads; the board is raised and bigger, as a set piece"""
    S_ = SCH[sch]; simple('gloss', '#07070a', .12, coat=.8, bump=.05); cloth('drape_k', '#0a0a0c', None, 500., sheen=.3); metal('chrome', '#d8dadc', .08, '#5a5a5c', .2)
    if floor: W.box('gloss', (16, 12, .1), (0, 0, -.05), r=.002)
    if wall:
        W.pic(led(sch, burst(1200, 900, (600, 470), S_['l']), 1.9), 5.6, 4.2, (x, y, 2.0)); W.box('blk_paint', (5.8, .08, .5), (x, y - .06, 4.2), r=.01); p1, a1 = P.label('TOPS', (244, 240, 232), AN); W.pic(alpha_mat('hdr', Image.open(p1), 3.), .40 * a1, .40, (x, y - .12, 4.2)); hang_sheet(W, 'drape_k', -8, 8, y + .5, 6., 6., 40, .08)
        if wings: [W.pic(led(sch + 'w', burst(500, 900, (250, 900), (S_['l'][0], (0, 0, 0)), 12, .7), 1.5), 1.5, 3.4, (x + g * 3.9, y - .5, 1.9), (0, 0, -g * .5)) for g in (-1, 1)]
        for g in (-1, 1): n = emit('edge_' + sch, S_['a'], 4., 9.); W.box(n, (.05, .05, 4.2), (x + g * 2.84, y - .03, 2.0), r=.01)
        light('AREA', (x, y - .2, 2.2), 160, S_['a'], 4., (x, y - 3, .8), name='ledspill', size_y=2.5)
    if brd:
        with W.at(x, y - .12, bz, 0, 0, 0, bs): surround(W, r=.34, col=S_['rim']); board(W); light_ring(W, .37, (1., .95, .88), 7.)
        light('SPOT', (x, y - 2.6, 4.2), 260, kelvin(5000), .1, (x, y, bz), 30, .4)
    if rig_:
        truss(W, (-6, y - .9, 4.4), (6, y - .9, 4.4)); r = random.Random(3)
        for i in range(beams): q = -3.6 + 7.2 * i / max(1, beams - 1); c = (S_['a'], S_['b'], (1., .97, .92))[i % 3]; mover(W, (x + q, y - .9, 4.15), (x + q * .35 + r.uniform(-1.6, 1.6), y - 4.2, r.uniform(-.2, .8)), c, 60, haze)
    if pyro: [flame(W, x + g * a, y - .8, 0, .9, 2.6, 3 + i, 7.) for i, (g, a) in enumerate(((-1, 1.7), (1, 1.7), (-1, 2.7), (1, 2.7)))]
def audience(W, y0=1.4, rows=7, w=4.5, dz=.18, dy=.7, seed=4, yaw=0, kinds=('cheer', 'one', 'clap', 'cheer', 'stand', 'drink'), z=-.35, sp=.55, var=12, phones=.25, back=True, x=0.):
    """a proper crowd: instanced figures in rows; yaw 0 faces the camera"""
    r = random.Random(seed); S_ = [(x - w + sp * (i + .5 * (k % 2)) + r.uniform(-.08, .08), y0 + k * dy + r.uniform(-.12, .12), z + k * dz, yaw) for k in range(rows) for i in range(int(2 * w / sp))]; crowd(S_, kinds, var, seed); emit('phone', (.85, .92, 1.), 2., 26.); NOSHADOW.add('phone')
    for a, b, c, _ in S_:
        if r.random() < phones: ball(W, 'phone', (a + r.uniform(-.2, .2), b - .1, c + r.uniform(1.95, 2.25)), .010, 8)
def heads(W, y=-1.35, z=-.75, n=5, w=1.1, seed=7, yaw=180, kinds=('cheer', 'one', 'stand', 'cheer'), keys=None):
    """backs of heads at the bottom of the picture, out of focus"""
    r = random.Random(seed); ks = keys or r.sample(CROWD, n)
    for i in range(n): person(ks[i], -w + 2 * w * (i + .5) / n + r.uniform(-.05, .05), y + r.uniform(-.15, .15), yaw + r.uniform(-20, 20), kinds[i % len(kinds)], r, z=z)

# ------------------------------------------------------------------ outdoors
SUNSET = [(0., '#ff9a4a', '#ff7a4a'), (.05, '#ffb066'), (.14, '#e8808a'), (.32, '#8a6aa8'), (.62, '#3f4f8a'), (1., '#1f2f5c')]; DAY = [(0., '#cfe2ee', '#ffffff'), (.12, '#a8cbe6'), (.45, '#5a94cc'), (1., '#2f62a0')]; DUSK = [(0., '#5a6fa0', '#48507a'), (.10, '#3a4a80'), (.4, '#141d40'), (1., '#060a1a')]; GREY = [(0., '#b8bec4', '#d0d4d8'), (.2, '#98a2ac'), (1., '#69747f')]; NIGHT = [(0., '#1a2036', '#141a2c'), (.2, '#0a1022'), (1., '#03050c')]
def outside(W, kind='sunset', sun=True, sdir=None):
    if kind == 'sunset': sky(SUNSET, .75, ((sdir or (-.35, .85, .16)), 3.2, (1., .56, .28), 1.2) if sun else None, .8)
    elif kind == 'day': sky(DAY, .8, ((sdir or (-.6, -.55, .62)), 3.6, (1., .92, .80), .8) if sun else None, .7)
    elif kind == 'grey': sky(GREY, .75, None, .6)
    elif kind == 'dusk': sky(DUSK, .5, None, .5)
    else: sky(NIGHT, .5, None, .3)
def water(name='sea', col='#0d3f48', rough=.05, sc=1.):
    if name in MATS: return name
    m = Mat(name); P = m.pos(); a = m.noise(m.scale(P, (.9 * sc, 2.2 * sc, 1.)), 1.3, 7., .62); b = m.noise(m.scale(P, (3., 7., 1.)), 2.2 * sc, 5., .6); h = m.math('ADD', a, m.math('MULTIPLY', b, .22)); fo = m.rng(a, .70, .80); m.pbr(Base_Color=m.mix(fo, lin(col), (.7, .78, .8, 1)), Roughness=m.rng(fo, 0, 1, rough, .5), IOR=1.33, Specular_IOR_Level=.6, Normal=m.bump(h, .22 / sc, .65)); MATS[name] = m.m; return name
def sea(W, y0=-3., y1=160., z=0., amp=.0, near=8., sc=1., w=90.):
    water('sea', sc=sc); from mathutils import noise as N
    if amp: g = lambda u, v: (lambda x, y: (x, y, z + amp * (N.fractal(V3((x * .55, y * .9, 0)), 1., 2., 4) + .5 * math.sin(y * 1.6 + x * .5))))(-near + 2 * near * u, y0 + (near * 1.6 - y0) * v); W.grid('sea', g, 150, 170); W._put('sea', [(-w, near * 1.6 - .2, z - amp * .3), (w, near * 1.6 - .2, z - amp * .3), (w, y1, z), (-w, y1, z)], [(0, 0, 1)] * 4, [[0, 1, 2, 3]])
    else: W._put('sea', [(-w, y0, z), (w, y0, z), (w, y1, z), (-w, y1, z)], [(0, 0, 1)] * 4, [[0, 1, 2, 3]])
def hills(W, y=60., h=9., x0=-60., x1=60., z=0., seed=1, col='#22331f', col2='#46562c', right=True, m=None):
    from mathutils import noise as N
    m = m or 'hill%d' % seed
    if m not in MATS: q = Mat(m); P = q.pos(); n = q.noise(P, .55, 8., .7); q.pbr(Base_Color=q.mix(q.rng(n, .35, .65), lin(col), lin(col2)), Roughness=.95, Normal=q.bump(n, 1.2, 1.)); MATS[m] = q.m
    W.grid(m, lambda u, v: (lambda x: (x, y + 24 * v, z - .3 + h * math.sin(pi * min(1, v * 1.3)) ** .7 * max(0, .55 + .6 * N.fractal(V3((x * .035 + seed * 9, v, seed)), 1., 2., 5)) * ((.25 + .75 * u) if right else 1.)))(x0 + (x1 - x0) * u), 160, 24)
def bach(W, x, y, z=0., rz=0., s=1., lit=True, col='wb_white'):
    """a small weatherboard bach with lit windows"""
    rust('roof', '#5a2a26', '#3a1a14', .4); emit('winlit', kelvin(2700), 2., 6.); g = 'glow'
    with W.at(x, y, z, rz, 0, 0, s):
        W.box(col, (4.4, 3., 2.3), (0, 1.5, 1.15), r=.01); [W.box(col, (4.42, .03, .14), (0, -.012, .1 + i * .16), (.1, 0, 0), r=.003) for i in range(14)]
        for g in (-1, 1): W._put('roof', [(-2.7, 1.5, 3.3), (2.7, 1.5, 3.3), (2.7, 1.5 + g * 2., 2.25), (-2.7, 1.5 + g * 2., 2.25)], [(0, g * .45, .9)] * 4, [[0, 1, 2, 3]])
        for a, w in ((-1.3, 1.0), (1.2, 1.4)): W.pic('winlit' if lit else 'dkw', w, .9, (a, -.04, 1.4)) if lit or simple('dkw', '#0a0d10', .05, coat=1.) else 0; [W.box('wb_white', (.05, .04, .98), (a + q * w / 2, -.05, 1.4), r=.004) for q in (-1, 0, 1)]; [W.box('wb_white', (w + .1, .05, .06), (a, -.05, 1.4 + q * .47), r=.004) for q in (-1, 1)]
        W.box('wd_grey', (5.2, 1.6, .1), (0, -.8, .02))
def deck(W, y0=-1.6, y1=2.2, x0=-3, x1=3, z=0., rail=True, m='wd_grey'):
    boards_floor(W, m, x0, x1, y0, y1, .12)
    if rail: [W.box(m, (.07, .07, 1.), (x0 + .2 + i * 1.2, y1, .5), r=.008) for i in range(int((x1 - x0) / 1.2) + 1)]; W.box(m, (x1 - x0, .12, .035), ((x0 + x1) / 2, y1, 1.01), r=.008); [W.box(m, (x1 - x0, .03, .07), ((x0 + x1) / 2, y1, q), r=.005) for q in (.3, .62)]
def coast(W, kind='sunset', z=-2.2, tree=True, baches=True, dist=26., treez=2.45, sun=None):
    """Te Ngaere in December: bay, headland, baches, pohutukawa"""
    outside(W, kind, True, sun); sea(W, 3., 220., z); hills(W, 70., 11., -30., 80., z, 1); hills(W, 110., 8., -95., 10., z, 2, '#2a3340', '#4a5468'); 
    if baches: bach(W, 9., dist, z + .6, -.25, 1.1); hills(W, dist + 2, 5., 2., 30., z, 3, '#1c2a16', '#3c4a22'); bach(W, 15., dist + 6, z + 1.8, -.4, 1.)
    if tree: pohutukawa(W, .85, 1.35, treez, 1.5, 46, 2, .4); pohutukawa(W, -.95, 1.6, treez + .12, 1.2, 26, 4, .4)
def splash(p, n=60, s=.5, seed=2, up=1., wid=.5):
    """white water"""
    if 'foamw' not in MATS: m = Mat('foamw'); m.pbr(Base_Color=(.86, .92, .94, 1), Roughness=.18, Transmission_Weight=.55, IOR=1.33, Subsurface_Weight=.2, Subsurface_Scale=.05); MATS['foamw'] = m.m
    r = random.Random(seed); E = []
    for i in range(n): a = r.uniform(0, 2 * pi); t = r.random() ** .8; R = wid * s * (.3 + .9 * t); h = up * s * (1.6 * t - 1.1 * t * t) * r.uniform(.6, 1.5); E.append((p[0] + R * math.cos(a), p[1] + R * math.sin(a) * .7, p[2] + h, s * .085 * (1 - .75 * t) * r.uniform(.5, 1.5)))
    return blob('foamw', E, .016 * max(.6, s), 'splash', .5)
def bricks(W, w, h, loc, rot=(0, 0, 0), col='#5a2a20', col2='#7a3e2c', mortar='#4a4640', wet=0., name='brick'):
    if name not in MATS:
        m = Mat(name); P = m.gp(); v = m.comb(m.math('ADD', m.xyz(P, 0), 0.), m.xyz(P, 2), 0.); b = m.t.nodes.new('ShaderNodeTexBrick'); m._set(b.inputs['Vector'], v); b.inputs['Scale'].default_value = 1.; b.inputs['Brick Width'].default_value = .23; b.inputs['Row Height'].default_value = .078; b.inputs['Mortar Size'].default_value = .008; b.inputs['Mortar Smooth'].default_value = .3; b.inputs['Color1'].default_value = lin(col); b.inputs['Color2'].default_value = lin(col2); b.inputs['Mortar'].default_value = lin(mortar); n = m.noise(P, 34., 6., .7); c = m.mix(m.rng(n, .35, .75), b.outputs[0], m.mix(1., b.outputs[0], (.45, .42, .40, 1), 'MULTIPLY')); hh = m.math('ADD', m.math('MULTIPLY', m.math('SUBTRACT', 1., b.outputs[1]), 1.), m.math('MULTIPLY', n, .35)); m.pbr(Base_Color=c, Roughness=m.rng(n, .3, .7, .85 - .6 * wet, .95 - .4 * wet), Normal=m.bump(hh, .008, .8)); MATS[name] = m.m
    with W.m4(W.L(loc, rot)): W._put(name, [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(0, -1, 0)] * 4, [[0, 1, 2, 3]], [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)])
def asphalt(W, y0=-4, y1=30, wet=.7, w=20, name='asph', z=0.):
    if name not in MATS: m = Mat(name); P = m.pos(); n = m.noise(P, 1.1, 5., .6); g = m.voro(P, 120.); pd = m.rng(n, .50 - .1 * wet, .58, 0., 1.); m.pbr(Base_Color=m.mix(g, (.012, .012, .014, 1), (.05, .05, .052, 1)), Roughness=m.math('SUBTRACT', .85, m.math('MULTIPLY', pd, .80 * wet), clamp=True), Specular_IOR_Level=.6, Normal=m.bump(m.math('MULTIPLY', g, m.math('SUBTRACT', 1., m.math('MULTIPLY', pd, wet))), .004, .7)); MATS[name] = m.m
    W._put(name, [(-w, y0, z), (w, y0, z), (w, y1, z), (-w, y1, z)], [(0, 0, 1)] * 4, [[0, 1, 2, 3]])
def grass(W, y0=-3, y1=60, w=40, z=0., col='#3f5a22', col2='#7a8a3a', name='grass', blades=0, bx=1.6):
    if name not in MATS: m = Mat(name); P = m.pos(); n = m.noise(P, .8, 7., .7); f = m.noise(P, 60., 4., .7); m.pbr(Base_Color=m.mix(m.rng(n, .35, .65), lin(col), lin(col2)), Roughness=.95, Normal=m.bump(f, .03, 1.)); MATS[name] = m.m
    W._put(name, [(-w, y0, z), (w, y0, z), (w, y1, z), (-w, y1, z)], [(0, 0, 1)] * 4, [[0, 1, 2, 3]])
    if blades: g = np.random.default_rng(2); R = np.c_[g.uniform(-bx, bx, blades), g.uniform(-1.2, 2.5, blades), np.full(blades, z)]; fur('grass', col, R, np.tile([0, 0, 1.], (blades, 1)), .07, 5, .3, .0016, .9, col2=col2, rough=.6)
def streetlight(W, x, y, z=4.6, k=2700, p=300): W.tube('blk_paint', [(x, y, 0), (x, y, z), (x - .3, y, z + .25), (x - .9, y, z + .28)], .04, 8); emit('stl', kelvin(k), 20., 40.); W.box('stl', (.35, .14, .04), (x - .95, y, z + .24)); light('SPOT', (x - .95, y, z + .2), p, kelvin(k), .08, (x - .95, y - .4, 0), 110, .7)
def room(W, wall='wl_cream', floor='wd_pine', y=1.8, w=2.4, h=2.7, skirting='wb_white', bw=.12, dado=False):
    W._put(wall, [(-w, y, 0), (w, y, 0), (w, y, h), (-w, y, h)], [(0, -1, 0)] * 4, [[0, 1, 2, 3]]); floorb(W, -w, w, -2.4, y, floor, bw); W.box(skirting, (2 * w, .02, .13), (0, y - .012, .065), r=.004)
    for g in (-1, 1): W._put(wall, [(g * w, -2.4, 0), (g * w, y, 0), (g * w, y, h), (g * w, -2.4, h)], [(-g, 0, 0)] * 4, [[0, 1, 2, 3]])
def daywindow(W, x, y, z, w=1.1, h=1.2, k=6., m='wb_white', power=120, view=None, col=(1., .93, .82), side=None):
    """a bright window with a garden behind it, light coming in"""
    im = Image.new('RGB', (400, 420)); d = ImageDraw.Draw(im); [d.line([(0, q), (400, q)], fill=(int(214 - q * .15), int(226 - q * .1), int(236 - q * .22))) for q in range(420)]; r = random.Random(3); [d.ellipse([a - s, b - s * .8, a + s, b + s * .8], fill=c) for a, b, s, c in [(r.uniform(0, 400), r.uniform(230, 420), r.uniform(20, 60), r.choice([(92, 122, 58), (68, 98, 46), (128, 148, 78), (52, 80, 40)])) for _ in range(90)]]; vm = image('dayview', png('dayview', view or im.filter(ImageFilter.GaussianBlur(9))), 0., k)
    with W.at(x, y, z): W.pic(vm, w * 1.5, h * 1.4, (0, .55, 0)); [W.box(m, (.07, .05, h + .14), (g * (w / 2 + .03), -.012, 0), r=.006, seg=3) for g in (-1, 1)]; [W.box(m, (w + .16, .05, .07), (0, -.012, g * (h / 2 + .03)), r=.006, seg=3) for g in (-1, 1)]; W.box(m, (.035, .04, h), (0, .01, 0), r=.004); W.box(m, (w, .04, .035), (0, .01, 0), r=.004); W.box(m, (w + .22, .14, .03), (0, -.05, -h / 2 - .07), r=.006, seg=3)
    light('AREA', (x, y - .06, z), power, col, w, (x * .3, y - 2.5, .4), size_y=h, name='win')
def wallhole(W, wall, y, w, h, hole):
    """wall with a window hole (cx, cz, hw, hh)"""
    cx, cz, a, b = hole; [W._put(wall, [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], [(0, -1, 0)] * 4, [[0, 1, 2, 3]]) for x0, x1, z0, z1 in ((-w, cx - a / 2, 0, h), (cx + a / 2, w, 0, h), (cx - a / 2, cx + a / 2, 0, cz - b / 2), (cx - a / 2, cx + a / 2, cz + b / 2, h))]
