"""TOPS homes: the Tui Shed, the Lodge and the Penthouse as real sets, 7 upgrade stages each, plus the 9 room packs.
usage: python jobs/home_rooms.py <shed|lodge|penthouse> <1..7|pack id> [width=1800] [samples=160]
writes home_<home>_s<n>.webp / home_<pack>.webp (plate space: x 0..1, y T..B of the 3:2 stage) and home_geo.json (slot data measured off the geometry)."""
import sys, os, json, math, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
from homekit import *
import homekit as K
HOME, WHAT = sys.argv[1], sys.argv[2]; WIDTH = int(sys.argv[3]) if len(sys.argv) > 3 else 1800; SAMP = int(sys.argv[4]) if len(sys.argv) > 4 else 160
OUT = os.environ.get('OUT', '.'); PACK = None if WHAT.isdigit() else WHAT; ST = int(WHAT) if WHAT.isdigit() else 5; R = random.Random(11)
CAPS = [3, 5, 7, 9, 11, 13, 15]; FILL = {1: [0, 3, 0, 0], 2: [0, 3, 2, 0], 3: [0, 4, 3, 0], 4: [3, 3, 3, 0], 5: [4, 4, 3, 0], 6: [4, 3, 3, 3], 7: [4, 4, 4, 3]}
fill = FILL[ST] if not PACK else FILL[7]
CX0, CX1 = px2x(CAB[0]), px2x(CAB[1]); CM = (CX0 + CX1) / 2

# ------------------------------------------------------------------ shared furniture
def dartboard(surround, ring=None, lit=None):
    x, z = px2x(BOARD[0], .03), py2z(BOARD[1], .03); r = BOARD[2] * W; f = r * .70
    if surround: lathe([(0, .012), (r * .99, .012), (r, .02), (r, .052), (r * .985, .064), (f * 1.10, .064), (f * 1.06, .05), (0, .05)], (x, 0, z), surround, 96, 'y')
    if ring: lathe([(r * .965, .062), (r * .965, .072), (r * 1.0, .072), (r * 1.0, .03)], (x, 0, z), ring, 96, 'y')
    bi = dartboard_img(); nb = bi.shape[0]; yy, xx = np.mgrid[0:nb, 0:nb]; wr = np.clip(fbm2(nb, nb, 6, 8, 5) - .72, 0, 1); hot = np.exp(-(((xx - nb / 2) / (nb * .075)) ** 2 + ((yy - nb * .24) / (nb * .11)) ** 2)) + .55 * np.exp(-(((xx - nb * .37) / (nb * .07)) ** 2 + ((yy - nb * .78) / (nb * .09)) ** 2)); rg = np.random.default_rng(2); holes = (rg.random((nb, nb)) < .030 * hot).astype(np.float32); bi = bi * (1 - .42 * np.clip(hot * (wr + .35), 0, .8))[..., None] + .16 * np.clip(hot * wr, 0, 1)[..., None]; bi = np.clip(bi * (1 - .75 * holes)[..., None], 0, 1).astype(np.float32)
    m = K.picture('board', np_image('board', bi), .85, bump=.12); n = 96; v = [(x, -.092, z)] + [(x + f * math.cos(2 * math.pi * k / n), -.092, z + f * math.sin(2 * math.pi * k / n)) for k in range(n)]
    mesh('face', v, [(0, k + 1, (k + 1) % n + 1) for k in range(n)][::1], m, uvs=[(.5, .5)] + [(.5 + .5 * math.cos(2 * math.pi * k / n), .5 + .5 * math.sin(2 * math.pi * k / n)) for k in range(n)]).data.flip_normals()
    wire = K.metal('wire', '#cfd2d4', .25); black = K.plain('bdedge', '#0b0b0b', .6)
    lathe([(f, .05), (f * 1.012, .055), (f * 1.012, .088), (f, .094), (f * .97, .0935)], (x, 0, z), black, 96, 'y')
    for q in (170, 107, 16): lathe([(q / 226 * f - .0012, .092), (q / 226 * f, .0955), (q / 226 * f + .0012, .092)], (x, 0, z), wire, 96, 'y')
    lathe([(202 / 226 * f + .012, .092), (202 / 226 * f + .0135, .097), (202 / 226 * f + .015, .092)], (x, 0, z), wire, 96, 'y')
    for i in range(20):
        a = math.radians(81 - i * 18); cyl((x + 16 / 226 * f * math.cos(a), -.094, z + 16 / 226 * f * math.sin(a)), (x + 172 / 226 * f * math.cos(a), -.094, z + 172 / 226 * f * math.sin(a)), .0010, wire, 6)
    for dx, dz, yw, pt in ((-.012, .1195, -.10, .10), (.009, .122, .13, .04), (.001, .092, .02, .16)): dart3d((x + dx, -.094, z + dz), yw, pt, '#c3202a')
def dart3d(tip, yaw, pit, col):
    """a dart stuck in the board, tail toward the room"""
    d = Vector((math.sin(yaw) * math.cos(pit), -math.cos(yaw) * math.cos(pit), math.sin(pit))); q = lambda u: Vector(tip) + d * u; cyl(q(-.006), q(.032), .0011, K.metal('tip', '#d7d9db', .2), 8); cyl(q(.030), q(.082), .0036, K.metal('tung', '#8d9196', .3), 16, .0033); cyl(q(.082), q(.118), .0022, K.plain('stem', '#15171a', .4), 10); fm = K.plain('flt' + col, col, .4); up = Vector((0, 0, 1)); sd = d.cross(up).normalized(); up = sd.cross(d).normalized()
    for a in (sd, up): v = [q(.108) + a * .0, q(.118) + a * .019, q(.146) + a * .019, q(.150) + a * 0, q(.146) - a * .019, q(.118) - a * .019]; o = mesh('fl', v, [(0, 1, 2, 3, 4, 5)], fm); k = o.modifiers.new('s', 'SOLIDIFY'); k.thickness = .0006
def frames(mat, back, th=.012, dep=.046):
    out = []
    for r in range(2):
        for c in range(3):
            x0 = CARD_X0 + c * (CARD_W + CARD_GX); y0 = CARD_Y0 + r * (CARD_H + CARD_GY); q = (x0, y0, x0 + CARD_W, y0 + CARD_H); d = dep
            a, b_ = P3(q[0], q[1], d), P3(q[2], q[3], d); X0, X1, Z1, Z0 = a.x, b_.x, a.z, b_.z
            box(X0, X1, -.030, 0, Z0, Z1, back, 0)
            for bx in ((X0, X1, Z1 - th, Z1), (X0, X1, Z0, Z0 + th)): box(bx[0], bx[1], -d, 0, bx[2], bx[3], mat, .003)
            for bx in ((X0, X0 + th), (X1 - th, X1)): box(bx[0], bx[1], -d, 0, Z0 + th, Z1 - th, mat, .003)
            i0, i1 = proj((X0 + th, -.031, Z1 - th)), proj((X1 - th, -.031, Z0 + th)); out.append([round(v, 4) for v in (*i0, *i1)])
    return out
def slots():
    s = []
    for r, n in enumerate(fill):
        if not n: continue
        z = SHELF_Z[r]; wi = CX1 - CX0 - .07; pitch = wi / 4 if n > 2 else wi / 3
        for k in range(n):
            x = CM + (k - (n - 1) / 2) * pitch; p = proj((x, -SHELF_D, z)); s.append({'k': 'cab', 'row': r, 'pane': 0, 'x': round(p[0], 4), 'base': round(p[1], 4), 'w': .044, 'h': .094, 'cls': 'standard'})
    return s
def rows():
    return [{'top': round(proj((0, -.05, SHELF_Z[r] + .35))[1], 4), 'base': round(proj((0, -.05, SHELF_Z[r]))[1], 4)} for r in range(4) if fill[r]]
def open_shelves(mat, bracket, led=None, dep=.21, th=.028):
    for r in range(4):
        if not fill[r]: continue
        z = SHELF_Z[r]; box(CX0, CX1, -dep, 0, z - th, z, mat, .005)
        if bracket:
            for x in (CX0 + .12, CX1 - .12): box(x - .012, x + .012, -dep * .85, 0, z - th - .012, z - th, bracket, .002); box(x - .012, x + .012, -.012, 0, z - .2, z - th, bracket, .002); cyl((x, -.012, z - .17), (x, -dep * .7, z - th - .01), .007, bracket, 10)
        if led: shelf_led(z - th, led, dep)
def dress():
    bk = [K.fabric('bk%d' % k, c, c, 1, .1) for k, c in enumerate(('#5a2320', '#23404a', '#7a6a45', '#2d3b2a', '#a08a5e'))]; rr = random.Random(ST * 7 + len(HOME))
    for r, n in enumerate(fill):
        if not n or n > 3: continue
        z = SHELF_Z[r]; wi = CX1 - CX0 - .07; half = wi * (.375 if n == 3 else .34)
        for sd in (-1, 1):
            x0 = CM + sd * (half + .02); room_ = wi / 2 + .02 - half - .02; kind = (r + (sd > 0) + ST) % 4
            if room_ < .05: continue
            if kind == 0:
                x = x0
                for k in range(3): w = rr.uniform(.018, .03); hh = rr.uniform(.14, .19); a, b_ = sorted((x, x + sd * w)); box(a, b_, -.15, -.03, z, z + hh, bk[rr.randrange(5)], .003); x += sd * (w + .002)
            elif kind == 1: bottle(x0 + sd * .045, -.10, z, '#3a1f08' if HOME == 'shed' else '#5a2c08', s=.92)
            elif kind == 2: lathe([(0, 0), (.036, 0), (.04, .02), (.034, .07), (.02, .085), (.02, .1), (0, .1)], (x0 + sd * .05, -.10, z), K.painted('pot%d' % r, ('#6d7f73', '#8a5a34', '#22242a')[('shed', 'lodge', 'penthouse').index(HOME)], '#40352a', .1, .5), 30)
            else: lathe([(0, 0), (.042, 0), (.042, .055), (0, .055)], (x0 + sd * .05, -.10, z), K.metal('tinc', '#9a7a3a', .35), 30); lathe([(0, .056), (.043, .056), (.043, .066), (0, .066)], (x0 + sd * .05, -.10, z), K.metal('tinl', '#c9a75a', .3), 30)
def shelf_led(z, col, dep=.2, p=5.5):
    m = emis('led%.2f' % z, col, 7); box(CX0 + .05, CX1 - .05, -dep + .02, -dep + .03, z - .006, z - .001, m, 0); area((CM, -dep + .03, z - .012), (CM, -.02, z - .34), CX1 - CX0 - .1, p, col, .02)
def cabinet(mat, back, trim, led, doors=False, crown=False, plinth=None, dep=.24):
    zt = 1.76; t = .032
    for x in (CX0 - .02, CX1 - t + .02): box(x, x + t, -dep, 0, 0, zt, mat, .004)
    box(CX0, CX1, -.016, 0, .1, zt, back, 0); box(CX0 - .035, CX1 + .035, -dep - .02, 0, zt, zt + .045, mat, .008); box(CX0 - .02, CX1 + .02, -dep, 0, 0, .19, mat, .004); box(CX0 - .035, CX1 + .035, -dep - .02, 0, 0, .06, mat, .006)
    if trim: box(CX0 - .037, CX1 + .037, -dep - .024, -dep - .018, zt + .012, zt + .024, trim, .001); box(CX0 - .02, CX1 + .02, -dep - .003, -dep, .183, .19, trim, .001)
    for r in range(4):
        z = SHELF_Z[r]; box(CX0 + .01, CX1 - .01, -dep + .03, 0, z - .026, z, mat, .003)
        if trim: box(CX0 + .01, CX1 - .01, -dep + .026, -dep + .031, z - .024, z - .004, trim, .001)
        top = SHELF_Z[r - 1] - .026 if r else zt
        if fill[r]: shelf_led(top, led, dep - .02, 6.5)
        else:   # a bay you have not opened yet: shut behind a panel, never an empty hole
            for s in (0, 1): a = CX0 + .012 + s * (CM - CX0 - .012); b_ = a + CM - CX0 - .016; box(a, b_, -dep + .012, -dep + .03, z + .004, top - .004, mat, .004); box(a + .035, b_ - .035, -dep + .006, -dep + .014, z + .035, top - .035, mat, .004); sphere((CM + (-.02 if s == 0 else .02), -dep, z + .17), .008, trim or mat, 12)
    if doors:
        g = K.glass('cabglass', '#f7f5ee', .02); fr = trim or mat
        for s in (0, 1):
            a = CX0 + s * (CM - CX0) + .004; b_ = a + CM - CX0 - .008; z0, z1 = .2, zt - .006
            quad([(a, -dep - .006, z1), (b_, -dep - .006, z1), (b_, -dep - .006, z0), (a, -dep - .006, z0)], g)
            for q in ((a, a + .013, z0, z1), (b_ - .013, b_, z0, z1), (a, b_, z0, z0 + .013), (a, b_, z1 - .013, z1)): box(q[0], q[1], -dep - .014, -dep, q[2], q[3], fr, .002)
        for s in (-.022, .022): cyl((CM + s, -dep - .03, .86), (CM + s, -dep - .03, 1.06), .006, fr, 12)
    if crown:
        box(CX0 - .05, CX1 + .05, -dep - .04, 0, zt + .045, zt + .075, mat, .008); box(CX0 - .052, CX1 + .052, -dep - .044, -dep - .036, zt + .052, zt + .064, trim or mat, .001)
        n = 24; v = []; hh = .13
        for k in range(n + 1): u = k / n; x = CX0 + .06 + u * (CX1 - CX0 - .12); v += [(x, -dep + .02, zt + .075), (x, -dep + .02, zt + .075 + hh * math.sin(math.pi * u) ** .75)]
        o = mesh('ped', v, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(n)], mat); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .04; tube([(CX0 + .06 + (CX1 - CX0 - .12) * k / 10, -dep + .015, zt + .077 + hh * math.sin(math.pi * k / 10) ** .75) for k in range(11)], .006, trim or mat)
def world_plinth(mat, trim):
    x, y = px2x(.672, .30), -.30; z = .42; box(x - .13, x + .13, y - .13, y + .13, 0, z, mat, .006); box(x - .137, x + .137, y - .137, y + .137, z - .012, z, trim, .002); box(x - .137, x + .137, y - .137, y + .137, 0, .03, trim, .002); spot((x, y - .5, 2.2), (x, y, z + .1), 34, WARM, 20, .5); p = proj((x, y - .02, z)); return {'x': round(p[0], 4), 'base': round(p[1], 4), 'w': .05, 'h': .125, 'cls': 'world', 'k': 'plinth'}
def rug(kind, x0=-.42, x1=.42, y0=-.72, y1=-2.1, z=.008):
    m = K.picture('rug', np_image('rug', rug_img(kind)), .95, bump=.35); m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .15
    n = 24; v = []; uv = []; rr = random.Random(4)
    for j in range(n + 1):
        for i in range(n + 1): u, w = i / n, j / n; cu = max(0, (u - .80) / .20) * max(0, (w - .90) / .10); v.append((x0 + u * (x1 - x0) + .004 * mnoise.noise((w * 5, .3, 2)), y0 + w * (y1 - y0), z + .004 * mnoise.noise((u * 4, w * 6, 1.3)) + .030 * cu ** 1.5)); uv.append((u, 1 - w))
    o = mesh('rug', v, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], m, True, uv); o.data.flip_normals(); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .007; s.offset = -1
    f = K.fabric('fringe', '#c9b991')
    for e, sg in ((y0, 1), (y1, -1)):
        for k in range(40): x = x0 + (k + .5) / 40 * (x1 - x0); cyl((x, e, z - .002), (x + rr.uniform(-.008, .008), e + sg * .035, z - .005), .0022, f, 5)
def oche_line(mat, y=-1.98): box(-.5, .5, y - .012, y + .012, .0, .004, mat, .001)
def phone_old(x, z, col='#d9cdb0', y=-.2):
    m = K.plain('bake', col, .22, coat=.6); dk = K.plain('dk', '#22201d', .4); s = 1.
    lathe([(0, 0), (.082, 0), (.085, .012), (.074, .03), (.05, .052), (.04, .056), (0, .056)], (x, y, z), m, 36).scale = (1.12, .85, 1); lathe([(0, 0), (.036, 0), (.036, .006), (.012, .009), (0, .009)], (x, y - .038, z + .047), K.metal('dial', '#d8d5cc', .2), 28).rotation_euler = (.75, 0, 0)
    for q in (-.042, .042): cyl((x + q, y + .02, z + .05), (x + q, y + .02, z + .078), .008, m, 12)
    tube([(x - .095, y + .02, z + .078), (x - .06, y + .02, z + .097), (x, y + .02, z + .103), (x + .06, y + .02, z + .097), (x + .095, y + .02, z + .078)], .0125, m)
    for q in (-.095, .095): lathe([(0, 0), (.024, 0), (.024, .015), (.015, .028), (0, .028)], (x + q, y + .02, z + .056), m, 24)
    tube([(x - .08, y + .03, z + .012), (x - .13, y + .05, z + .006), (x - .17, y + .09, z + .006), (x - .19, y + .16, z + .006)], .0035, dk)
def bottle(x, y, z, col, cap='#c8a03a', s=1.):
    g = K.plain('bottle' + col, col, .06, trans=.75, ior=1.5); lathe([(0, 0), (.030, 0), (.031, .012), (.031, .12), (.024, .15), (.0125, .175), (.0125, .215), (0, .215)], (x, y, z), g, 24).scale = (s, s, s); lathe([(0, 0), (.0145, 0), (.0145, .008), (0, .012)], (x, y, z + .214 * s), K.metal('cap' + cap, cap, .3), 18).scale = (s, s, s); lathe([(.0316, 0), (.0316, .055)], (x, y, z + .045 * s), K.plain('lab' + col, '#e8dcbb', .6), 24).scale = (s, s, s)
def mug(x, y, z, col): m = K.plain('mug' + col, col, .25, coat=.5); lathe([(0, 0), (.036, 0), (.038, .09), (.034, .09), (.033, .01), (0, .01)], (x, y, z), m, 28); tube([(x + .036, y, z + .07), (x + .06, y, z + .06), (x + .06, y, z + .03), (x + .036, y, z + .02)], .006, m)
def bulb(x, y, z, top, power=26, col=WARM, shade=None, cord=None, r=.034, glow=26):
    cord = cord or K.plain('cord', '#141210', .6); cyl((x, y, z + .06), (x, y, top), .0045, cord, 8); cyl((x, y, z + .028), (x, y, z + .075), .017, K.metal('sock', '#7a6238', .4), 18); sphere((x, y, z), r, emis('bulb', col, glow), 24, (1, 1, 1.15)); point((x, y, z), power, col, r)
    if shade: lathe([(.028, .10), (.05, .095), (.15, .015), (.155, .0), (.149, .0), (.146, .012), (.046, .088), (.026, .092)], (x, y, z - .005), shade, 48)
def boards_wall(x0, x1, z0, z1, wd, mat, y=0, vert=True, gap=.003, dep=.02):
    if vert:
        x = x0
        while x < x1 - .001: q = min(x + wd * R.uniform(.94, 1.06), x1); box(x + gap / 2, q - gap / 2, y - dep + R.uniform(0, .003), y, z0, z1, mat, .003); x = q
    else:
        z = z0
        while z < z1 - .001: q = min(z + wd * R.uniform(.94, 1.06), z1); box(x0, x1, y - dep + R.uniform(0, .003), y, z + gap / 2, q - gap / 2, mat, .003); z = q
def floorboards(x0, x1, y0, y1, wd, mat, L=1.6, gap=.002):
    x = x0; k = 0
    while x < x1:
        y = y0 - R.uniform(0, L)
        while y < y1: q = y + L * R.uniform(.75, 1.15); a, b_ = max(y, y0), min(q, y1); (box(x + gap / 2, x + wd - gap / 2, a + gap / 2, b_ - gap / 2, -.03, R.uniform(-.0008, 0), mat, .0015) if b_ > a + .02 else None); y = q
        x += wd
def schist(x0, x1, z0, z1, y, mats, h=(.045, .15), w=(.13, .46), dep=.06, seed=3):
    """dry-stacked NZ schist: thin, uneven courses, every stone its own box with a rough face"""
    rr = random.Random(seed); z = z0
    base = box(x0, x1, y - .012, y, z0, z1, mats[1], 0)
    while z < z1 - .008:
        hh = min(rr.uniform(*h), z1 - z); x = x0 - rr.uniform(0, .1)
        while x < x1:
            ww = rr.uniform(*w); a, b_ = max(x, x0), min(x + ww, x1); x += ww
            if b_ - a < .012: continue
            split = hh > .085 and rr.random() < .42; zs = [(z, z + hh * .5), (z + hh * .5, z + hh)] if split else [(z, z + hh)]
            for za, zb in zs:
                o = box(a + .002, b_ - .002, y - dep * rr.uniform(.45, 1), y, za + .002, zb - .002, mats[rr.randrange(len(mats))], .006, name='st'); me = o.data
                for q in me.vertices: q.co.x += rr.uniform(-.005, .005); q.co.z += rr.uniform(-.004, .004); q.co.y += rr.uniform(-.008, .004)
        z += hh

def boots(x, y, col, rot=0, h=.24):
    m = K.plain('boot' + col, col, .42, bump=.15, bscale=40); sl = K.plain('sole', '#1a1613', .8); p = bpy.data.objects.new('boots', None); link(p)
    for k in (0, 1):
        ox = -.052 + k * .108; t = [(.041, .07), (.040, .12), (.043, h * .8), (.047, h), (.043, h), (.036, .12)]; o1 = lathe(t, (ox, 0, 0), m, 28); o1.scale = (.86, 1.08, 1); o2 = bevel(box(ox - .038, ox + .038, -.150, .046, .014, .088, m, 0), .034, 6); o3 = bevel(box(ox - .040, ox + .040, -.155, .05, 0, .02, sl, 0), .008, 2)
        for o in (o1, o2, o3): o.parent = p
    p.location = (x, y, 0); p.rotation_euler = (0, 0, rot)
def darts_case(x, y, z, rot=0):
    lea = K.plain('case', '#1b1614', .45, bump=.2, bscale=120); p = bpy.data.objects.new('case', None); link(p); obs = [bevel(box(-.075, .075, -.045, .045, 0, .016, lea, 0), .006, 3)]; o = bevel(box(-.075, .075, -.004, .004, 0, .09, lea, 0), .004, 2); o.location = (0, .058, .058); o.rotation_euler = (-.30, 0, 0); obs.append(o)
    for k in range(3): yy = -.028 + k * .026; obs += [cyl((-.055, yy, .021), (.005, yy, .021), .0046, K.metal('tung', '#8d9196', .3), 14), cyl((.005, yy, .021), (.032, yy, .021), .0024, K.plain('stem', '#15171a', .4), 8), cyl((-.075, yy, .021), (-.055, yy, .021), .0011, K.metal('tip', '#d7d9db', .2), 6), box(.032, .062, yy - .0004, yy + .0004, .010, .032, K.plain('flt', '#b8202a', .4), 0), box(.032, .062, yy - .011, yy + .011, .0206, .0214, K.plain('flt', '#b8202a', .4), 0)]
    for o in obs: o.parent = p
    p.location = (x, y, z); p.rotation_euler = (0, 0, rot)
def carton(x0, x1, y0, y1, z0, z1, label=None, rot=0):
    c = K.fabric('ctn', '#8a6843', '#a57f54', 1, 0); tp = K.plain('tape', '#b79a62', .3, coat=.3); o = [box(x0, x1, y0, y1, z0, z1, c, .003), box((x0 + x1) / 2 - .024, (x0 + x1) / 2 + .024, y0 - .0012, y1, z1 - .06, z1 + .0012, tp, 0)]
    if label: w = (x1 - x0) * .5; h_ = w * .42; cx = x0 + (x1 - x0) * .62; cz = z0 + (z1 - z0) * .42; q = quad([(-w / 2, 0, h_ / 2), (w / 2, 0, h_ / 2), (w / 2, 0, -h_ / 2), (-w / 2, 0, -h_ / 2)], K.picture('lb' + label, np_image('lb' + label, text_img(((label, 1),), 320, 134, (222, 214, 196), (30, 30, 32), .16)), .7)); q.location = (cx, y0 - .0018, cz); q.rotation_euler = (0, .05, 0); o.append(q)
    return o
def chalkboard(x, z, w, h, mat, y=-.02):
    im = text_img((('HOME   AWAY', .8), ('501   501', 1), ('441   381', 1), ('316   284', 1), ('220   199', 1)), 560, int(560 * h / w), (26, 32, 30), (205, 208, 200), .08); n = fbm2(im.shape[0], im.shape[1], 6, 4, 3); im = np.clip(im * (.55 + .45 * (n / n.max()))[..., None] + .05 * (n / n.max())[..., None], 0, 1).astype(np.float32)
    quad([(x - w / 2, y - .012, z + h / 2), (x + w / 2, y - .012, z + h / 2), (x + w / 2, y - .012, z - h / 2), (x - w / 2, y - .012, z - h / 2)], K.picture('chalk', np_image('chalk', im), .9))
    for q in ((x - w / 2 - .02, x + w / 2 + .02, z + h / 2, z + h / 2 + .02), (x - w / 2 - .02, x + w / 2 + .02, z - h / 2 - .02, z - h / 2), (x - w / 2 - .02, x - w / 2, z - h / 2, z + h / 2), (x + w / 2, x + w / 2 + .02, z - h / 2, z + h / 2)): box(q[0], q[1], y - .025, y + .02, q[2], q[3], mat, .003)
    box(x - w / 2, x + w / 2, y - .055, y, z - h / 2 - .03, z - h / 2 - .018, mat, .002); cyl((x - .03, y - .035, z - h / 2 - .013), (x + .02, y - .037, z - h / 2 - .013), .005, K.plain('chk', '#ece8dc', .9), 10)

# ------------------------------------------------------------------ somebody lives here
TBL = (.628, .24, .34)      # the low table under the cards: where the newest venue diorama stands (plate x, depth, top height)
def photo_img(k):
    """a snap from a night out: a bobblehead in the light, arms up / at the oche / with his mates. Small, soft, warm"""
    from PIL import Image, ImageDraw, ImageFilter
    w, h = 480, 360; bg = [(44, 20, 12), (12, 18, 40), (30, 24, 14)][k]; im = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(im); lt = [(255, 176, 90), (150, 190, 255), (255, 206, 130)][k]
    for x in (60, 170, 300, 420): d.polygon([(x - 8, 0), (x + 8, 0), (w / 2 + (x - w / 2) * .35 + 74, h), (w / 2 + (x - w / 2) * .35 - 74, h)], fill=tuple(int(a * .72 + b * .28) for a, b in zip(bg, lt)))
    im = im.filter(ImageFilter.GaussianBlur(16)); d = ImageDraw.Draw(im); rr = random.Random(k)
    for _ in range(26): x, y, q = rr.uniform(0, w), rr.uniform(0, h * .45), rr.uniform(3, 9); d.ellipse([x - q, y - q, x + q, y + q], fill=tuple(int(c * rr.uniform(.4, 1)) for c in lt))
    im = im.filter(ImageFilter.GaussianBlur(2)); d = ImageDraw.Draw(im)
    def man(x, y, s, pose, sh): 
        sk = (206, 150, 118); d.rounded_rectangle([x - 30 * s, y, x + 30 * s, y + 92 * s], 18 * s, fill=sh); d.rectangle([x - 24 * s, y + 84 * s, x + 24 * s, y + 190 * s], fill=(22, 22, 26)); d.ellipse([x - 38 * s, y - 92 * s, x + 38 * s, y + 6 * s], fill=sk); d.pieslice([x - 40 * s, y - 98 * s, x + 40 * s, y - 4 * s], 180, 360, fill=(58, 38, 26)); W_ = int(17 * s)
        if pose == 'up': d.line([x - 26 * s, y + 18 * s, x - 62 * s, y - 40 * s, x - 48 * s, y - 104 * s], fill=sh, width=W_); d.line([x + 26 * s, y + 18 * s, x + 62 * s, y - 40 * s, x + 48 * s, y - 104 * s], fill=sh, width=W_); d.ellipse([x - 58 * s, y - 118 * s, x - 38 * s, y - 96 * s], fill=sk); d.rectangle([x + 34 * s, y - 150 * s, x + 62 * s, y - 104 * s], fill=(226, 180, 80))
        elif pose == 'throw': d.line([x + 24 * s, y + 18 * s, x + 66 * s, y + 6 * s, x + 52 * s, y - 42 * s], fill=sh, width=W_); d.ellipse([x + 42 * s, y - 58 * s, x + 64 * s, y - 36 * s], fill=sk)
        else: d.line([x - 28 * s, y + 16 * s, x - 40 * s, y + 78 * s], fill=sh, width=W_); d.line([x + 28 * s, y + 16 * s, x + 40 * s, y + 78 * s], fill=sh, width=W_)
    if k == 0: man(240, 178, 1.05, 'up', (28, 60, 48))
    elif k == 1: man(190, 190, 1.0, 'throw', (150, 32, 38)); d.ellipse([350, 96, 444, 190], fill=(20, 20, 20)); d.ellipse([362, 108, 432, 178], outline=(210, 196, 160), width=9)
    else: man(110, 214, .78, 'x', (38, 66, 110)); man(364, 212, .80, 'x', (150, 32, 38)); man(238, 206, .86, 'up', (28, 60, 48))
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(1.6)), np.float32) / 255; y, x = np.mgrid[-1:1:h * 1j, -1:1:w * 1j]; return np.clip(a * (1.12 - .5 * (x * x + y * y))[..., None] + .02, 0, 1).astype(np.float32)
def photos(mat, y=-.03):
    """three framed snaps under the cards: big win, a big arrow, the lads"""
    mt = K.plain('mount', '#d9d2c2', .8)
    for k in range(3):
        cx = .572 + k * .043; a, b_ = P3(cx - .0185, .405, .03), P3(cx + .0185, .458, .03); dz = (.004, -.003, .002)[k]; X0, X1, Z1, Z0 = a.x, b_.x, a.z + dz, b_.z + dz; box(X0, X1, y, 0, Z0, Z1, mat, .002); box(X0 + .009, X1 - .009, y - .001, y + .004, Z0 + .009, Z1 - .009, mt, 0); q = .020; quad([(X0 + q, y - .0022, Z1 - q), (X1 - q, y - .0022, Z1 - q), (X1 - q, y - .0022, Z0 + q), (X0 + q, y - .0022, Z0 + q)], K.picture('ph%d' % k, np_image('ph%d' % k, photo_img(k)), .35, coat=.4))
def pint(x, y, z, full=.22, beer='#7a3a08'):
    g = K.glass('pg', '#f4f7f5', .03); lathe([(.0, .0), (.029, 0), (.031, .010), (.036, .09), (.041, .125), (.041, .150), (.039, .150), (.039, .125), (.034, .09), (.029, .012), (0, .012)], (x, y, z), g, 36); lathe([(0, .012), (.029, .0125), (.029 + .06 * full * .13, .012 + .13 * full), (0, .012 + .13 * full)], (x, y, z), K.plain('beer', beer, .06, trans=.5, ior=1.34), 32)
    fo = K.plain('foam', '#efe6cf', .8, bump=.5, bscale=140); lathe([(0, .0), (.031, 0), (.031, .006), (0, .007)], (x, y, z + .012 + .13 * full), fo, 28); lathe([(.0375, .098), (.0383, .108)], (x, y, z), fo, 32); lathe([(.0352, .070), (.0356, .075)], (x, y, z), fo, 32)
    lathe([(.030, 0), (.036, 0), (.036, .0016), (.030, .0016)], (x + .10, y - .03, z), K.plain('ring', '#2a1a0e', .3), 36)       # the ring the last one left
def tumbler(x, y, z): lathe([(0, 0), (.036, 0), (.038, .075), (.035, .075), (.033, .012), (0, .012)], (x, y, z), K.glass('tg', '#f6f8f8', .02), 36); lathe([(0, .012), (.033, .0125), (.034, .032), (0, .032)], (x, y, z), K.plain('whisky', '#8a4408', .05, trans=.7, ior=1.35), 32); o = box(-.013, .013, -.013, .013, -.013, .013, K.plain('ice', '#dfe9ee', .1, trans=.6), .004); o.location = (x - .008, y, z + .034); o.rotation_euler = (.3, .4, .5)
def notes(x, y, z, n=5):
    jar = K.glass('nj', '#f0f4f0', .02); lathe([(0, 0), (.040, 0), (.042, .01), (.042, .095), (.034, .11), (.034, .122), (.031, .122), (.031, .11), (.039, .095), (.039, .012), (0, .012)], (x, y, z), jar, 32); cs = ('#5f8a4e', '#8a5a94', '#b06a3a', '#4e7f93', '#a8505a'); rr = random.Random(5)
    for k in range(n): a = rr.uniform(-.4, .4); cx, cy = x + rr.uniform(-.016, .016), y + rr.uniform(-.016, .016); cyl((cx, cy, z + .014), (cx + a * .03, cy + rr.uniform(-.01, .01), z + rr.uniform(.082, .13)), .009, K.plain('nt%d' % k, cs[k % 5], .7, bump=.4, bscale=90), 12)
def old_board(x, y, r, lean=.22, rot=.12):
    """the board he learned on: grey, chewed, a wedge missing its colour, leaning where he left it"""
    im = dartboard_img(900); n = 900; g = im.mean(2, keepdims=True); w = np.clip(fbm2(n, n, 7, 21, 4) - .55, 0, 1)[..., None]; im = np.clip((im * .45 + g * .4 + .03) * (1 - .8 * w), 0, 1).astype(np.float32); m = K.picture('oldb', np_image('oldb', im), .95, bump=.5); e = K.plain('oldbe', '#1a1715', .9); p = bpy.data.objects.new('ob', None); link(p); N = 72
    a = lathe([(0, 0), (r, 0), (r, .038), (0, .038)], (0, 0, 0), e, 72, 'y'); v = [(0, -.0385, 0)] + [(r * .985 * math.cos(2 * math.pi * k / N), -.0385, r * .985 * math.sin(2 * math.pi * k / N)) for k in range(N)]; f = mesh('of', v, [(0, k + 1, (k + 1) % N + 1) for k in range(N)], m, uvs=[(.5, .5)] + [(.5 + .5 * math.cos(2 * math.pi * k / N), .5 + .5 * math.sin(2 * math.pi * k / N)) for k in range(N)]); f.data.flip_normals()
    for o in (a, f): o.parent = p; o.rotation_euler = (0, .5, 0)
    p.location = (x, y, r * math.cos(lean) + .004); p.rotation_euler = (-lean, 0, rot)
def shirt(x, y, z, body, trim, name='TOPS', w=.40, h=.50):
    """his match shirt on a hanger: cut-out cloth over a folded sheet, so the light finds the creases"""
    from PIL import Image, ImageDraw
    W_, H_ = 960, 1200; im = Image.new('RGBA', (W_, H_), (0, 0, 0, 0)); d = ImageDraw.Draw(im); P = lambda pts: [(W_ * a, H_ * b_) for a, b_ in pts]; bc = tuple(int(body[i:i + 2], 16) for i in (1, 3, 5)); tc = tuple(int(trim[i:i + 2], 16) for i in (1, 3, 5))
    d.polygon(P([(.36, .03), (.16, .11), (.01, .40), (.17, .47), (.235, .33), (.215, .97), (.785, .97), (.765, .33), (.83, .47), (.99, .40), (.84, .11), (.64, .03), (.5, .075)]), fill=(*bc, 255))
    d.polygon(P([(.16, .11), (.01, .40), (.17, .47), (.235, .33), (.232, .20)]), fill=(*tc, 255)); d.polygon(P([(.84, .11), (.99, .40), (.83, .47), (.765, .33), (.768, .20)]), fill=(*tc, 255)); d.polygon(P([(.36, .03), (.41, .125), (.5, .075)]), fill=(*tc, 255)); d.polygon(P([(.64, .03), (.59, .125), (.5, .075)]), fill=(*tc, 255)); d.line(P([(.5, .08), (.5, .27)]), fill=tuple(int(c * .6) for c in bc) + (255,), width=5)
    for q in (.14, .20, .26): d.ellipse([W_ * .5 - 7, H_ * q - 7, W_ * .5 + 7, H_ * q + 7], fill=(*tc, 255))
    d.polygon(P([(.215, .80), (.785, .70), (.785, .76), (.215, .86)]), fill=(*tc, 255)); f = K._font(120); d.text((W_ * .5, H_ * .47), name, font=f, fill=(*tc, 255), anchor='mm'); a = np.asarray(im, np.float32) / 255
    img = np_image('shirt' + body, a); m = K.picture('shirt' + body, img, .88, alpha=True); b_ = m.node_tree.nodes['Principled BSDF']; b_.inputs['Sheen Weight'].default_value = .25; nx, ny = 60, 72; v, uv = [], []
    for j in range(ny + 1):
        for i in range(nx + 1): u, t = i / nx, j / ny; c = u - .5; dep = .055 * (1 - (2 * c) ** 2) * (.5 + .5 * t) + .013 * math.sin(c * 34 + 3 * mnoise.noise((c * 5, t * 2, 1))) * t ** .8 + .016 * mnoise.noise((c * 6, t * 5, 4)); v.append((x + c * w * (1 - .04 * t), y - dep, z - t * h)); uv.append((u, 1 - t))
    o = mesh('shirt', v, [(j * (nx + 1) + i, (j + 1) * (nx + 1) + i, (j + 1) * (nx + 1) + i + 1, j * (nx + 1) + i + 1) for j in range(ny) for i in range(nx)], m, True, uv); wd = K.wood('hang', '#6a4526', '#94683c', '#b58a58', 'x', .4, .3); tube([(x - w * .36, y - .012, z - .05), (x - w * .15, y - .012, z - .012), (x, y - .012, z + .002), (x + w * .15, y - .012, z - .012), (x + w * .36, y - .012, z - .05)], .008, wd); tube([(x, y - .012, z), (x, y - .012, z + .035), (x + .016, y - .012, z + .052), (x, y - .012, z + .066), (x - .012, y - .012, z + .056)], .0024, K.metal('hk', '#b9bcbe', .25)); return o
def scarf(x, y, z, c1, c2, w=.10, h=.52):
    a = np.zeros((700, 140, 3), np.float32); k1, k2 = [np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32) for c in (c1, c2)]; a[:] = k1; a[(np.arange(700) // 70) % 2 == 0] = k2; a *= (1 + .16 * np.sin(np.arange(140) * 1.4))[None, :, None]; m = K.picture('scarf', np_image('scarf', np.clip(a, 0, 1)), .95, bump=.4)
    for sd, hh in ((-1, h), (1, h * .82)):
        v, uv = [], []; 
        for j in range(41):
            for i in range(9): u, t = i / 8, j / 40; v.append((x + sd * (.035 + .012 * t) + (u - .5) * w * (.72 + .28 * t), y - .02 - .012 * math.sin(u * 6.3 + t * 5) - .02 * (1 - t), z - t * hh)); uv.append((u, 1 - t * hh / h))
        mesh('sc', v, [(j * 9 + i, (j + 1) * 9 + i, (j + 1) * 9 + i + 1, j * 9 + i + 1) for j in range(40) for i in range(8)], m, True, uv); f = K.fabric('scf', c2, c2, 1, .1); [cyl((x + sd * .047 + (k / 7 - .5) * w * .95, y - .02, z - hh), (x + sd * .047 + (k / 7 - .5) * w, y - .02, z - hh - .035), .003, f, 5) for k in range(8)]
    cyl((x, y, z + .01), (x, y - .06, z + .015), .008, K.metal('peg', '#2a2521', .5), 12)
def cap(x, y, z, col):
    m = K.fabric('cap' + col, col, col, 1, .2); o = lathe([(.082, 0), (.082, .02), (.074, .052), (.05, .078), (.02, .088), (0, .089)], (x, y, z), m, 36); lathe([(0, .088), (.007, .092), (0, .096)], (x, y, z), m, 12); v = []; n = 14
    for k in range(n + 1): t = math.pi * (k / n) + math.pi; v += [(x + .081 * math.cos(t), y + .081 * math.sin(t), z + .012), (x + .088 * math.cos(t), y + .150 * math.sin(t) , z + .002)]
    q = mesh('pk', v, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(n)], m, True); k = q.modifiers.new('s', 'SOLIDIFY'); k.thickness = .005
def cheque(x, y, amt, lean=.2):
    im = text_img((('KAURI ARMS PUB LEAGUE', .55), ('PAY THE WINNER', .5), (amt, 1.5), ('ONE GOOD NIGHT ONLY', .42)), 1000, 460, (233, 226, 200), (32, 58, 48), .09, (32, 92, 70), .05); o = quad([(-.29, 0, .135), (.29, 0, .135), (.29, 0, -.135), (-.29, 0, -.135)], K.picture('chq', np_image('chq', im), .5)); o.location = (x, y, .134); o.rotation_euler = (-lean, 0, .03); q = box(-.29, .29, .001, .010, -.135, .135, K.plain('fc', '#cfc7ae', .8), 0); q.location = Vector((x, y + .0055, .134)); q.rotation_euler = (-lean, 0, .03)
def low_table(kind, a, b=None):
    """where the newest venue diorama stands, with its own light. Returns its slot"""
    px, d, z = TBL; x = px2x(px, d); y = -d; w, dp = .30, .17
    if kind == 'crate':
        for k in range(3): box(x - w, x + w, y - dp, y - dp + .014, .02 + k * .105, .10 + k * .105, a, .003); box(x - w, x - w + .014, y - dp, y + dp, .02 + k * .105, .10 + k * .105, a, .003); box(x + w - .014, x + w, y - dp, y + dp, .02 + k * .105, .10 + k * .105, a, .003)
        for k in range(4): box(x - w - .006, x + w + .006, y - dp + k * .086, y - dp + .080 + k * .086, z - .018, z, a, .003)
        for q in (-w + .02, w - .02): box(x + q - .018, x + q + .018, y - dp + .014, y - dp + .05, 0, z - .018, a, .003)
    elif kind == 'table':
        box(x - w - .02, x + w + .02, y - dp - .02, y + dp, z - .03, z, a, .006); box(x - w, x + w, y - dp + .01, y + dp - .02, z - .075, z - .03, a, .003); box(x - w, x + w, y - dp + .02, y + dp - .02, .08, .10, a, .003)
        for q in (-w + .02, w - .02):
            for e in (-dp + .02, dp - .04): box(x + q - .018, x + q + .018, y + e - .018, y + e + .018, 0, z - .03, a, .004)
    else:
        box(x - w, x + w, y - dp, y + dp, .03, z - .02, a, .004); box(x - w - .012, x + w + .012, y - dp - .012, y + dp, z - .02, z, b or a, .003); box(x - w + .02, x + w - .02, y - dp + .02, y + dp - .02, 0, .03, K.plain('ks', '#0c0c0d', .5), 0)
    tg = K.metal('tg', '#b8893c', .25); box(x - .075, x + .075, y - dp - (.004 if kind == 'crate' else .024 if kind == 'table' else .016), y - dp + .004, z - .075, z - .045, tg, .002)
    s_ = spot((x + .15, y - .75, 1.95), (x, y, z + .08), 22, (1, .80, .56), 24, .6); p = proj((x, y - .06, z)); return {'x': round(p[0], 4), 'base': round(p[1], 4), 'w': .118, 'h': .148}

# ------------------------------------------------------------------ THE TUI SHED
def shed():
    s = ST if not PACK else 5; tidy = PACK == 'pk_tidy'; bach = PACK == 'pk_bach'; club = PACK == 'pk_club'
    XL, XR, EV, RIDGE, YF = -2.32, 2.50, 2.02, 2.72, -4.9
    pine = K.wood('pine', '#7d5630', '#a97c48', '#c99c64', 'x', .6, 0, .16, knots=.7); pinez = K.wood('pinez', '#6d4a28', '#97693a', '#b98a54', 'z', .62, 0, .16, knots=.7); piney = K.wood('piney', '#5e4024', '#856038', '#a37a4a', 'y', .66, 0, .2, knots=.6)
    ox = K.wood('oldx', '#3d2f22', '#66523c', '#8a745a', 'x', .72, 0, .2); oz = K.wood('oldz', '#3a2c20', '#5f4b36', '#84705a', 'z', .72, 0, .2); steel = K.metal('steel', '#8b8d8e', .42); galv = K.metal('galv', '#9ea3a4', .45, .5); black = K.plain('blk', '#131313', .5)
    world(bpy.context.scene, (.55, .68, .9), .03)
    # back wall: ply sheets on studs, the joints covered
    wallm = K.ply('ply', stain=.75 if s < 3 else .45) if not (bach or club or tidy) else (K.painted('bw', '#cfd6cf', chip=0) if bach else K.painted('cw', '#16382c', chip=0) if club else K.ply('ply', '#c09866', '#dcb884', stain=.15))
    if bach: boards_wall(XL, XR, 0, 2.8, .13, wallm, 0, True, .004)
    elif club:
        box(XL, XR, 0, .03, 0, 2.8, wallm, 0)
    else:
        x = XL
        for wd in (.95, 1.22, 1.22, 1.22, .6):
            q = min(x + wd, XR); box(x + .002, q - .002, -.012 if R.random() < .5 else -.008, .03, 0, 2.8, wallm, .002); 
            for z in (.25, .8, 1.35, 1.9):
                for xx in (x + .025, q - .025): cyl((xx, -.0135, z), (xx, -.0105, z), .006, steel, 8)
            x = q
    if s >= 2 or PACK:   # the dado: Tui blue, brushed on by hand and scuffed
        dm = K.painted('dado', '#17455c' if not (tidy or bach or club) else ('#1f3b46' if tidy else '#2f5f63' if bach else '#0f2a20'), '#a5794a', .42 if s < 4 else .18, .42)
        box(XL, XR, -.018, -.008, 0, .60, dm, .001) if s < 5 and not PACK else boards_wall(XL, XR, 0, .60, .11, dm, -.004, True, .003, .02)
        box(XL, XR, -.032, 0, .60, .635, pine if s < 5 else ox, .004)
    if s >= 6: boards_wall(XL, XR, .635, 2.8, .16, K.painted('navyw', '#1d3441', '#7c5f3e', .12, .46), -.002, True, .004, .018)
    # floor
    fl = K.concrete('slab', '#3d3b38', '#66625b', .58, .34) if s < 6 and not PACK else (K.concrete('slabp', '#33322f', '#56534c', .34, .22, .5) if not bach else None)
    if fl: box(XL, XR, YF, .05, -.05, 0, fl, 0)
    else: floorboards(XL, XR, YF, .0, .13, K.wood('bfl', '#8f7a5e', '#b59d7c', '#d0bb9a', 'y', .4, .3, .1))
    # side walls: corrugated iron on framing, a window on the left
    def corr(x, y0, y1, z0, z1, mat, side):
        n = int((y1 - y0) / .019); v = []
        for k in range(n + 1): y = y0 + (y1 - y0) * k / n; d = .010 * math.sin(2 * math.pi * k / 4); v += [(x + d, y, z0), (x + d, y, z1)]
        mesh('corr', v, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(n)], mat, True)
    rust = K.painted('corrm', '#6f7a7a', '#5b2f1a', .38 if s < 4 else .1, .42); rust.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .55
    corr(XR + .03, YF, .02, 0, 2.6, rust, 1)
    corr(XL - .03, YF, -1.75, 0, 2.6, rust, -1); corr(XL - .03, -.55, .02, 0, 2.6, rust, -1); corr(XL - .03, -1.75, -.55, 0, .85, rust, -1); corr(XL - .03, -1.75, -.55, 1.72, 2.6, rust, -1)
    for x in (XL, XR):
        for y in (-.04, -.6, -1.7, -2.6, -3.5): box(x - .04, x + .04, y - .025, y + .025, 0, EV + .1, oz, .003)
        for z in (.75, 1.78): box(x - .03, x + .03, YF, 0, z - .025, z + .025, piney, .003)
    for y in (-.55, -1.15, -1.75): box(XL - .03, XL + .02, y - .018, y + .018, .85, 1.72, pinez, .003)
    box(XL - .03, XL + .02, -1.75, -.55, 1.26, 1.29, piney, .003); quad([(XL, -1.75, 1.72), (XL, -.55, 1.72), (XL, -.55, .85), (XL, -1.75, .85)], K.glass('dirty', '#aeb8b6', .25))
    grp('b'); area((XL - .7, -1.15, 1.75), (1.2, -.4, .75), 1.3, 120, (.52, .74, 1), 1.0, 70); mesh('sky', [(XL - 1.2, -4, 0), (XL - 1.2, 1, 0), (XL - 1.2, 1, 3), (XL - 1.2, -4, 3)], [(0, 1, 2, 3)], emis('grey', (.34, .46, .62), .7)); grp('r')
    # roof: corrugated iron on purlins and pine rafters, one clear sheet that lets the wet grey light in
    XM = .12; clear0, clear1 = (.42, 1.18)
    iron = K.metal('iron', '#8f9594', .4, .5); cm = K.plain('clear', '#cfe0e6', .35, trans=.4); grp('b'); cm = emis('clearem', (.36, .52, .74), .85); grp('r')
    for sg, xe in ((-1, XL - .1), (1, XR + .1)):
        n = 74; ys = [YF, -3.6, -2.4, -1.2, .08]
        for a in range(n):
            y0 = YF + (0.08 - YF) * a / n; y1 = YF + (.08 - YF) * (a + 1) / n
        nx = 2; m = 330; v = []
        for k in range(m + 1): y = YF + (.08 - YF) * k / m; d = .010 * math.sin(2 * math.pi * k / 5.2); v += [(XM, y, RIDGE + d), (xe, y, EV + d)]
        clr = [k for k in range(m) if sg > 0 and -1.35 < YF + (.08 - YF) * k / m < -.62]; 
        mesh('roof', v, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(m) if k not in clr], iron, True)
        if clr: mesh('clr', v, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in clr], cm, True); grp('b'), area((1.35, -1.0, 2.33), (.95, -.75, 0), .62, 58, (.50, .72, 1), 1.3, 95), grp('r')
        for t in (.16, .5, .84): xx = XM + (xe - XM) * t; zz = RIDGE + (EV - RIDGE) * t; box(xx - .035, xx + .035, YF, .02, zz - .075, zz - .015, piney, .004)
        for y in (-.10, -1.42, -2.75):   # rafters
            L = math.hypot(xe - XM, EV - RIDGE); an = math.atan2(EV - RIDGE, xe - XM) if sg > 0 else math.atan2(EV - RIDGE, xe - XM); c = ((xe + XM) / 2, y, (EV + RIDGE) / 2 - .13); o = box(c[0] - L / 2, c[0] + L / 2, y - .025, y + .025, c[2] - .05, c[2] + .05, pine, .004); o.rotation_euler = (0, -an, 0)
    for y in (-1.42, -2.75): box(XL - .05, XR + .05, y - .025, y + .025, EV - .09, EV + .03, pine, .005)
    box(XM - .04, XM + .04, YF, .02, RIDGE - .16, RIDGE - .03, piney, .004)
    # bench under the board, the phone on it
    bx0, bx1, bz = px2x(.352), px2x(.548), .60; top = pine if s >= 3 else ox
    for k in range(3): box(bx0, bx1, -.36 + k * .12 + .002, -.24 + k * .12 - .002, bz - .04, bz, top, .006)
    for x in (bx0 + .05, bx1 - .05):
        for y in (-.32, -.05): box(x - .032, x + .032, y - .032, y + .032, 0, bz - .04, oz if s < 3 else pinez, .004)
    box(bx0 + .05, bx1 - .05, -.34, -.30, bz - .12, bz - .04, ox if s < 3 else pine, .003); box(bx0 + .03, bx1 - .03, -.34, -.03, .16, .185, ox, .004)
    phone_old(px2x(.402), bz, y=-.19); pint(px2x(.362), -.25, bz); notes(px2x(.548) - .05, -.13, bz, 2 + s)
    cr = K.plain('crate', '#b3322a', .4); 
    for k in range(3): box(bx0 + .12, bx0 + .47, -.30, -.29, .2 + k * .075, .25 + k * .075, cr, .003); box(bx0 + .12, bx0 + .13, -.30, -.06, .2 + k * .075, .25 + k * .075, cr, .003); box(bx0 + .46, bx0 + .47, -.30, -.06, .2 + k * .075, .25 + k * .075, cr, .003)
    for k in range(5):
        for j in range(3): bottle(bx0 + .16 + k * .067, -.265 + j * .075, .19, '#3a1f08', s=.95)
    tin = K.painted('tin', '#3b5a3e', '#9a9a92', .3); lathe([(0, 0), (.06, 0), (.06, .13), (.055, .13), (.055, .01), (0, .01)], (bx1 - .16, -.18, .185), tin, 28); lathe([(0, 0), (.045, 0), (.045, .10), (0, .10)], (bx1 - .29, -.2, .185), K.painted('tin2', '#c9a235', '#777', .3), 28)
    if s >= 3:
        jar = K.glass('jar', '#eef4ee', .03); lathe([(0, 0), (.033, 0), (.035, .09), (.028, .1), (.028, .11)], (px2x(.50), -.16, bz), jar, 24)
        for k in range(5): a = R.uniform(-.25, .25); cyl((px2x(.50) + a * .04, -.16, bz + .01), (px2x(.50) + a * .13, -.17, bz + .16), .003, steel, 8); fl_ = K.plain('fl%d' % (k % 3), ('#c12a2a', '#1d6a8a', '#d7b13c')[k % 3], .5); box(px2x(.50) + a * .13 - .012, px2x(.50) + a * .13 + .012, -.171, -.169, bz + .155, bz + .19, fl_, 0)
    # the fridge, left
    fx0, fx1, fz = px2x(.262), px2x(.345), 1.12; fc = '#d8d2bd' if s < 4 else '#2d6b7e'; fm = K.painted('fridge', fc, '#6b3d22', .22 if s < 4 else .0, .28); fm.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = .5
    bevel(box(fx0, fx1, -.42, -.02, .05, fz, fm, 0), .055, 5); chrome = K.metal('chr', '#d5d8da', .14); box(fx0 - .001, fx1 + .001, -.424, -.40, .80, .806, black, 0); cyl((fx0 + .05, -.445, .84), (fx0 + .05, -.445, 1.0), .009, chrome, 14); cyl((fx0 + .05, -.445, .52), (fx0 + .05, -.445, .74), .009, chrome, 14); box(fx0 + .02, fx1 - .02, -.38, -.06, 0, .05, black, .004)
    for (tx, bg, fg, u, z, wd, an) in ((('TUI', 1),) , '#12384a', '#e9c55a', .62, .67, .12, .06), ((('180', 1),), '#b3202a', '#f4efe4', .45, .93, .10, -.12), ((('KAURI', 1), ('ARMS', 1)), '#173a2a', '#e2c98a', .72, .99, .11, .04): 
        x = fx0 + u * (fx1 - fx0); o = quad([(-wd / 2, 0, wd * .36), (wd / 2, 0, wd * .36), (wd / 2, 0, -wd * .36), (-wd / 2, 0, -wd * .36)], K.picture('stk' + tx[0][0], np_image('stk' + tx[0][0], text_img(tx, 300, 216, bg, fg, .12, fg)), .5)); o.location = (x, -.4225, z); o.rotation_euler = (0, an, 0)
    if s >= 2:
        for k in range(3): bottle(fx0 + .10 + k * .075, -.2, fz, '#23480f' if k == 1 else '#3a1f08')
    # the enamel sign over the trophies and the board light
    sg = K.picture('sign', np_image('sign', text_img((('TUI SHED', 2.1), ('DARTS . COLD BEER . NO WHINGING', .62)), 1400, 430, (18, 58, 78), (236, 226, 200), .12, (226, 178, 70), .55 if s < 5 else .12)), .28, coat=.5)
    o = quad([(-.40, 0, .115), (.40, 0, .115), (.40, 0, -.115), (-.40, 0, -.115)], sg); o.location = (CM, -.03, 1.90); o.rotation_euler = (0, .02 if s < 3 else 0, 0); box(CM - .43, CM + .43, -.028, -.012, 1.77, 2.03, black, .002).rotation_euler = (0, .02 if s < 3 else 0, 0)
    # trophies
    if s <= 2 and not PACK: open_shelves(ox if s == 1 else pine, steel, None)
    elif s in (3, 4) and not PACK: open_shelves(pine, black, (1, .66, .34))
    else: cabinet({5: pinez, 6: K.wood('rimu', '#3a1a0d', '#5f2d16', '#8a4a26', 'z', .3, .5, .1)}.get(min(s, 6)), K.ply('cbk', stain=.2) if s == 5 else K.wood('cbk6', '#24140c', '#3a2114', '#51301d', 'z', .5), K.metal('brass', '#b8893c', .25) if s >= 6 else None, (1, .68, .36), doors=s >= 6, crown=s >= 7)
    fr = frames(ox if s < 3 else pine if s < 6 else K.metal('brf', '#b8893c', .3), K.fabric('cork', '#7a5230', '#8f6540', 1, .1) if s < 5 else K.fabric('felt', '#1d2b2b', '#243535'))
    dartboard({1: K.wood('plyr', '#6e4a28', '#98693a', '#b98a54', 'x', .7), 2: K.plain('tyre', '#101010', .8, bump=.5, bscale=30), 3: K.plain('tyre', '#101010', .8, bump=.5, bscale=30), 4: K.plain('tyre', '#101010', .8, bump=.5, bscale=30)}.get(s if not PACK else 5) or K.wood('surr', '#3a1a0d', '#5f2d16', '#8a4a26', 'x', .35, .4), K.metal('brass2', '#b8893c', .25) if s >= 6 else None)
    # lights
    bcol = (1, .66, .34); shade = K.painted('enam', '#24493a', '#1a1a1a', .1, .25) if s >= 3 else None
    grp('a'); bulb(.16, -.62, 1.80 if s >= 3 else 1.86, 2.55, 34, bcol, shade); 
    if s >= 4: bulb(px2x(.655), -.62, 1.86, 2.45, 20, bcol, shade)
    if s >= 3: spot((.0, -1.5, 2.0), (0, 0, py2z(.30)), 30, (1, .74, .48), 34, .8)
    if s >= 4 or bach:   # festoon along the wall top
        wm = K.plain('wire', '#111', .6); pts = []; N = 5
        for k in range(N * 6 + 1): u = k / (N * 6); x = XL + .15 + u * (XR - XL - .3); f = (u * N) % 1; pts.append((x, -1.36, 1.98 - .09 * 4 * f * (1 - f)))
        tube(pts, .004, wm, 2)
        for k in range(1, N * 3 * 2, 2): x, y, z = pts[k]; sphere((x, y, z - .035), .021, emis('fb', (1, .58, .22), 15), 14); cyl((x, y, z - .02), (x, y, z), .009, wm, 8); (point((x, y, z - .04), 1.6, (1, .6, .28), .02) if k % 4 == 1 else None)
    grp('r')
    # odds and ends by stage
    boots(px2x(.322, .62), -.62, '#2f4a35', -.35); darts_case(px2x(.447, .25), -.25, bz, -.15); photos(ox if s < 5 else pine); old_board(px2x(.352, .46), -.46, .215); shirt(px2x(.332), -.05, 1.80, '#16382c', '#e2b23f', 'TOPS'); cyl((px2x(.332), 0, 1.866), (px2x(.332), -.06, 1.872), .006, steel, 10); chalkboard(px2x(.232), 1.62, .44, .34, ox) if s >= 2 else None
    dio = low_table('crate' if s < 5 else 'table', ox if s < 3 else pine if s < 6 else K.wood('ltb', '#3a1a0d', '#5f2d16', '#8a4a26', 'x', .3, .5, .1)); (cheque(px2x(.80, .42), -.42, '$500') if s in (2, 3, 4) else None)
    if s == 1 and not PACK:
        bk = K.metal('bucket', '#9aa0a2', .35); lathe([(0, 0), (.085, 0), (.115, .2), (.121, .2), (.121, .208), (.112, .208), (.083, .01), (0, .01)], (px2x(.70, .55), -.55, 0), bk, 40); lathe([(0, .13), (.101, .13)], (px2x(.70, .55), -.55, 0), K.plain('water', '#24343c', .02, spec=1), 32)
        carton(CX1 - .5, CX1 - .1, -.45, -.12, 0, .27, 'HIS STUFF'); carton(CX1 - .42, CX1 - .12, -.40, -.16, .27, .47, 'XMAS')
    if s >= 2 and s < 7: rug({2: 'worn', 3: 'worn', 4: 'persian', 5: 'persian', 6: 'club'}[s] if not PACK else ('wool' if bach else 'club' if club else 'blue'))
    if s == 7: rug('blue')
    if s == 1: oche_line(K.painted('ochp', '#d8d3c4', '#6a665c', .5, .7))
    else: oche_line(K.painted('ochp', '#e4dcc4', '#6a665c', .3, .6) if s < 6 else K.metal('brk', '#b8893c', .3), -2.25)
    if s in (2, 3, 4) and not PACK:   # below the wall shelves: a crate and an old speaker
        box(CX0 + .08, CX0 + .52, -.36, -.05, 0, .36, oz, .004); 
        for k in range(3): box(CX0 + .06, CX0 + .54, -.375, -.358, .02 + k * .12, .115 + k * .12, pine, .003)
        lathe([(0, 0), (.14, 0), (.145, .42), (0, .42)], (CX1 - .2, -.2, 0), K.painted('drum', '#1c4d66', '#5b2f1a', .4), 40)
    if s >= 5:
        neon = emis('neon', (.12, .62, 1), 9); xs = px2x(.615); zz = 1.90; tube([(xs - .24, -.03, zz), (xs - .12, -.03, zz + .07), (xs + .02, -.03, zz + .02), (xs + .18, -.03, zz + .09), (xs + .26, -.03, zz + .02)], .006, neon, 12) if not PACK else None; (point((xs, -.12, zz), 3, (.2, .6, 1), .05) if not PACK else None)
    pl = dio
    # left, for a wide screen: the door, a tool wall, an armchair
    dr0, dr1 = px2x(.075), px2x(.19); boards_wall(dr0, dr1, .02, 1.55, .095, K.painted('door', '#2f5a4c', '#8b6a45', .4), -.01, True, .003, .03); 
    for z in (.25, .8, 1.32): box(dr0 + .01, dr1 - .01, -.065, -.04, z - .05, z + .05, ox, .003)
    for q in ((dr0 - .05, dr0, 0, 1.6), (dr1, dr1 + .05, 0, 1.6), (dr0 - .05, dr1 + .05, 1.56, 1.62)): box(q[0], q[1], -.035, 0, q[2], q[3], ox, .004)
    sphere((dr1 - .05, -.075, .78), .02, K.metal('knob', '#8a7040', .3), 18)
    if s >= 6: armchair(px2x(.13, 1.2), -1.25, .55, '#4a2413')
    return fr, pl, dict(phone=(.402, .50), exposure=.35 if s < 3 else .2)

def armchair(x, y, rot, col, s=1.):
    lea = K.plain('lea' + col, col, .38, coat=.15, bump=.25, bscale=90); leg = K.wood('leg', '#2a160c', '#40241a', '#5a3524', 'z', .4); p = bpy.data.objects.new('arm', None); link(p)
    obs = [bevel(box(-.33, .33, -.30, .30, .10, .30, lea, 0), .045, 5), bevel(box(-.24, .24, -.30, .22, .30, .40, lea, 0), .05, 6), bevel(box(-.33, .33, .18, .34, .28, .80, lea, 0), .07, 6), bevel(box(-.36, -.24, -.31, .30, .12, .54, lea, 0), .055, 6), bevel(box(.24, .36, -.31, .30, .12, .54, lea, 0), .055, 6)]
    for a in (-.27, .27):
        for b_ in (-.25, .27): obs.append(cyl((a, b_, 0), (a, b_, .12), .02, leg, 12))
    for o in obs: o.parent = p
    p.location = (x, y, 0); p.rotation_euler = (0, 0, rot); p.scale = (s, s, s)

# ------------------------------------------------------------------ THE LODGE
def vista_lodge(w=1800, h=860, samples=96):
    """the Southern Alps at last light, a real terrain: ridged heightfield, snow by height and slope, low sun, a lake, beech forest on the near shore. Returns linear light."""
    sc = reset(); NX, NY, SX_, SY_ = 1000, 620, 60., 40.; big = fbm2(NY, NX, 3, 7, 3, .5); rid = fbm2(NY, NX, 9, 31, 4, .52, True); wx_ = fbm2(NY, NX, 4, 5, 5); rid2 = fbm2(NY, NX, 9, 77, 7, .55, True)
    N = lambda a: (a - a.min()) / (a.max() - a.min()); big, rid, rid2 = N(big), N(rid), N(rid2); X = np.linspace(-SX_ / 2, SX_ / 2, NX); Y = np.linspace(9, 9 + SY_, NY); yy = (Y - 9) / SY_; env = np.clip((yy - .10) / .30, 0, 1)[:, None]; env = env * env * (3 - 2 * env); val = 1 - .62 * np.exp(-((X - 2.5 - 5 * (yy[:, None] - .3)) / (4.2 + 7 * yy[:, None])) ** 2)
    Z = env * val * (1.0 + 9.5 * (rid ** 2.1) * (.45 + .8 * big) + 2.2 * rid2 ** 2) - .35 + .5 * env * (N(wx_) - .5)
    xx, yy2 = np.meshgrid(X, Y); me = bpy.data.meshes.new('ter'); v = np.stack([xx, yy2, Z], -1).reshape(-1, 3).astype(np.float32); idx = np.arange(NX * NY).reshape(NY, NX); f = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel().astype(np.int32)); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 4, dtype=np.int32)); me.update(); me.validate(); me.shade_smooth(); o = link(bpy.data.objects.new('ter', me))
    m, nt, b_ = K._mat('ter'); g = nt.nodes.new('ShaderNodeNewGeometry'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Position'], sp.inputs[0]); sn = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Normal'], sn.inputs[0]); nz = K._noise(nt, K._map(nt, (1, 1, 1), False), 2.2, 9, .65)
    def ma(op, a, b): q = nt.nodes.new('ShaderNodeMath'); q.operation = op; [nt.links.new(x, q.inputs[k]) if hasattr(x, 'is_output') else setattr(q.inputs[k], 'default_value', x) for k, x in enumerate((a, b))]; return q.outputs[0]
    hs = ma('ADD', ma('MULTIPLY', ma('SUBTRACT', sp.outputs[2], 1.7), .60), ma('MULTIPLY', ma('SUBTRACT', nz, .5), 1.9)); sl = ma('MULTIPLY', ma('SUBTRACT', sn.outputs[2], .42), 3.2); snow = ma('MINIMUM', ma('MAXIMUM', ma('MULTIPLY', hs, 1.), 0.), ma('MAXIMUM', sl, 0.))
    rock = K._ramp(nt, nz, [(.3, '#2d2a2c'), (.55, '#4c4643'), (.75, '#6a605a')]); low = K._mix(nt, ma('MULTIPLY', sp.outputs[2], .55), '#1c2418', rock); nt.links.new(K._mix(nt, snow, low, '#e9edf4'), b_.inputs['Base Color']); b_.inputs['Roughness'].default_value = .8; K._bump(nt, b_, nz, .5, .10); me.materials.append(m)
    lake = K.plain('lake', '#0b1118', .05, spec=.6); box(-60, 60, -4, 26, -.02, 0, lake, 0)
    rr = np.random.default_rng(4); tv, tf = [], []
    for k in range(2600):
        x, y = rr.uniform(-16, 16), rr.uniform(4.2, 6.2) + .0; y += .5 * math.sin(x * .9); ht = rr.uniform(.16, .42) * (1 if abs(x - 1.5) > 2.2 else .45); r = ht * .22; n0 = len(tv); tv += [(x + r * math.cos(a), y + r * math.sin(a), -.02) for a in np.linspace(0, 6.283, 6)[:-1]] + [(x, y, ht)]; tf += [(n0 + q, n0 + (q + 1) % 5, n0 + 5) for q in range(5)]
    mesh('trees', tv, tf, K.plain('tree', '#10180f', .9)); box(-30, 30, 3.2, 6.6, -.05, .03, K.plain('shore', '#1a1a12', .9), 0)
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 5.2; sun.color = (1, .50, .27); sun.angle = .01; so = link(bpy.data.objects.new('sun', sun)); so.rotation_euler = (math.radians(77), 0, math.radians(-62)); so['grp'] = 'r'
    world(sc, (.20, .30, .62), .75); wn = sc.world.node_tree; bg = next(q for q in wn.nodes if q.type == 'BACKGROUND'); tc = wn.nodes.new('ShaderNodeTexCoord'); sx = wn.nodes.new('ShaderNodeSeparateXYZ'); wn.links.new(tc.outputs['Generated'], sx.inputs[0]); wn.links.new(K._ramp(wn, sx.outputs[2], [(0, '#ffb48a'), (.10, '#e59a92'), (.24, '#8890be'), (.55, '#2c4687')]), bg.inputs[0])
    c = bpy.data.cameras.new('c'); co = link(bpy.data.objects.new('c', c)); sc.camera = co; co.location = (0, -2.5, 1.05); co.rotation_euler = (math.radians(96), 0, 0); c.lens = 27; c.clip_end = 300; sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.resolution_percentage = 100; finish(sc, samples); a = shoot(sc, os.path.join(OUT, 'vista.exr'))[..., :3]
    z, _ = depth_pass(sc, os.path.join(OUT, 'vz.exr'), 4., 70.); d = 1 / (z * (1 / 4. - 1 / 70.) + 1 / 70.); hz = np.where(d < 60, 1 - np.exp(-np.maximum(d - 9, 0) / 46.), 0)[..., None]; a = a * (1 - hz) + np.array([.55, .40, .44]) * hz * .62
    Y_ = np.linspace(0, 1, h)[:, None]; cl = np.clip(fbm2(h, w, 7, 9, 3)[:, ::1] - 1.02, 0, 1) * np.clip(1 - np.abs(Y_ - .16) / .24, 0, 1); sky = (d > 60)[..., None]; a = np.where(sky, a + cl[..., None] * np.array([1.0, .46, .30]) * 1.3, a); return disc_blur(a.astype(np.float64), 1.6).astype(np.float32)
def fire_img(n=420, seed=9):
    """a log fire behind the glass: warped noise rising and thinning, black-body colour (red, orange, a pale core), logs with ember cracks. Linear light."""
    y, x = np.mgrid[1:0:n * 1j, 0:1:n * 1j]; a = fbm2(n, n, 6, seed, 3); b = fbm2(n, n, 5, seed + 1, 3); a = (a - a.min()) / np.ptp(a); b = (b - b.min()) / np.ptp(b); xs = x + (b - .5) * .30 * y; iy = np.clip(((1 - y) * .55 * n).astype(int), 0, n - 1); ix = np.clip((xs * n).astype(int), 0, n - 1); t = a[iy, ix]
    env = np.zeros((n, n))
    for cx, hh, wd in ((.30, .62, .13), (.50, .92, .17), (.70, .70, .13), (.42, .74, .10), (.61, .80, .09)): u = np.clip(y / hh, 0, 1); env = np.maximum(env, np.clip(1 - np.abs(xs - cx) / (wd * (1 - u ** 1.6) * (.75 + .6 * u * (1 - u) * 4) + 1e-3), 0, 1) * (y < hh))
    q = np.clip(env * 1.35 - (1 - t) * .75 * (.35 + y), 0, 1); q = q * q * (3 - 2 * q); out = np.stack([q ** .8 * 2.4, q ** 1.7 * 1.15, q ** 4.2 * .55], -1); bed = np.clip(1 - y / .17, 0, 1) * (.35 + t); out += np.stack([bed * 1.5, bed * .32, bed * .03], -1); out += np.array([.055, .014, .003]) * np.clip(1.15 - y, 0, 1)[..., None]
    for (x0, y0, x1, y1, r_) in ((.12, .10, .80, .17, .075), (.25, .23, .92, .12, .062)):
        d = np.array([x1 - x0, y1 - y0]); k = np.clip(((x - x0) * d[0] + (y - y0) * d[1]) / (d @ d), 0, 1); ds = np.hypot(x - x0 - k * d[0], y - y0 - k * d[1]); m = np.clip((r_ - ds) / .012, 0, 1)[..., None]; cr = np.clip((b - .60) * 9, 0, 1) * np.clip(1 - np.abs(t - .5) * 5, 0, 1); lg = np.stack([.020 + cr * 1.1 + np.clip((ds / r_ - .72), 0, 1) * .9, .010 + cr * .22 + np.clip(ds / r_ - .72, 0, 1) * .2, .006 + cr * .02], -1); out = out * (1 - m) + lg * m
    rr = np.random.default_rng(3)
    for _ in range(26): ex, ey = int(rr.uniform(.2, .8) * n), int(rr.uniform(.05, .75) * n); out[ey:ey + 2, ex:ex + 2] = (3, 1.1, .2)
    return np.maximum(out, 0).astype(np.float32)
def lodge():
    s = ST if not PACK else 6; rimu, sch, tro = PACK == 'pk_rimu', PACK == 'pk_schist', PACK == 'pk_trophy'
    XL, XR, WT, YF = -2.36, 2.42, 1.92, -4.9
    tim = ('#3b2413', '#6d4727', '#95683c') if not sch else ('#3c342b', '#64584a', '#8a7a66'); wx = K.wood('lx', *tim, 'x', .42, .15, .22, knots=.35); wz = K.wood('lz', '#2f1f12', '#573a22', '#7a5533', 'z', .50, .10, .24, grain=2.3, knots=.3); wy = K.wood('ly', '#5a3d22', '#8a6238', '#b0834e', 'y', .55, .08, .26, knots=.35); dk = K.wood('ldk', '#1b110a', '#33210f', '#4b3219', 'x', .4, .2, .15); dkz = K.wood('ldkz', '#1b110a', '#33210f', '#4b3219', 'z', .4, .2, .15, grain=1.8); dky = K.wood('ldky', '#1b110a', '#33210f', '#4b3219', 'y', .4, .2, .15)
    iron = K.metal('irn', '#1d1c1b', .5); brass = K.metal('br', '#a9782f', .3); st = [K.stone('sa'), K.stone('sb', ('#3c3a38', '#5d5a55', '#7f7a70', '#8d7f66')), K.stone('sc', ('#51453a', '#79664e', '#9a8667', '#6a6660')), K.stone('sd', ('#33322f', '#4f4c46', '#6d675c', '#5a5148'))]
    world(bpy.context.scene, (.30, .36, .6), .05)
    # floor: wide boards
    floorboards(XL, XR, YF, 0, .17, K.wood('lfl', '#33200f', '#5c3d22', '#7f5933', 'y', .46, .12, .22, knots=.3) if s < 4 else K.wood('lfl', '#2c1a0d', '#523317', '#744d29', 'y', .30, .35, .18, knots=.2), 1.9)
    # back wall: schist behind the burner and the board, timber to the right
    SX = px2x(.535); schist(XL, SX, 0, WT, 0, st, dep=.06); boards_wall(SX, XR, 0, WT, .14, wz, 0, True, .004, .022); box(SX - .055, SX + .055, -.085, 0, 0, WT, dkz, .008)
    boards_wall(SX + .055, XR, 0, .55, .28, dkz, -.022, True, .006, .016) if s >= 4 else None; (box(SX + .055, XR, -.055, 0, .55, .585, dk, .005) if s >= 4 else None)
    # the great beam and the glazed gable over it: the Alps at dusk
    box(XL - .1, XR + .1, -.10, .10, WT, WT + .16, dk, .014); VY = 9.; k = (D + VY) / D; vi = K.picture('vista', lin_image('vista', ALPS), emit=1.15)
    vw = 17.; vh = vw * ALPS.shape[0] / ALPS.shape[1]; zb = 1.55; quad([(-vw / 2 + .2, VY, zb + vh), (vw / 2 + .2, VY, zb + vh), (vw / 2 + .2, VY, zb), (-vw / 2 + .2, VY, zb)], vi)
    RID = 3.62; 
    for x in (-1.72, -.86, 0, .86, 1.72): box(x - .035, x + .035, -.05, .06, WT + .16, RID - abs(x) * .62 + .1, dkz, .006)
    box(XL, XR, -.045, .055, WT + .62, WT + .68, dk, .006); mesh('gl', [(XL, .02, WT), (XR, .02, WT), (XR, .02, 3.8), (XL, .02, 3.8)], [(0, 1, 2, 3)], K.glass('gg', '#eef2f4', .0))
    for sg in (-1, 1):   # roof planes: boarding, rafters
        xe = XL - .15 if sg < 0 else XR + .15; ze = RID - abs(xe) * .62; an = math.atan2(ze - RID, abs(xe)); L = math.hypot(abs(xe), RID - ze); rows_ = int(L / .16)
        for q in range(rows_ + 1): a = q * .16 + .08; cx, cz = sg * a * math.cos(an), RID + a * math.sin(an) + .10; o = box(-.078, .078, YF, .1, -.012, .012, wy, .003); o.location = (cx, (YF + .1) / 2, cz); o.rotation_euler = (0, -sg * an, 0)
        for y in (-.06, -1.35, -2.65): o = box(-L / 2, L / 2, -.06, .06, -.09, .09, dk, .012); o.location = (sg * L / 2 * math.cos(an), y, RID + L / 2 * math.sin(an)); o.rotation_euler = (0, -sg * an, 0)
    box(-.08, .08, YF, .1, RID - .14, RID + .06, dky, .012)
    for y in (-1.35,): box(XL, XR, y - .07, y + .07, 2.36, 2.52, dk, .014) if s >= 9 else None
    # side walls, and the big window to the lake on the right
    for x, sg in ((XL, 1), (XR, -1)):
        if sg > 0: boards_wall_side(x, YF, 0, 0, 2.5, .2, wy)
        else:
            boards_wall_side(x, YF, -2.75, 0, 2.5, .2, wy); boards_wall_side(x, -2.75, 0, 0, .28, .2, wy)
            for y in (-.05, -.95, -1.85, -2.75): box(x - .04, x + .05, y - .035, y + .035, .28, 2.4, dkz, .006)
            for z in (.30, 1.25, 2.0): box(x - .035, x + .045, -2.75, 0, z - .025, z + .025, dky, .005)
            v2 = K.picture('vista2', bpy.data.images['vista'], emit=1.0); mesh('v2', [(XR + 3, -7, -.6), (XR + 3, 5, -.6), (XR + 3, 5, 5.1), (XR + 3, -7, 5.1)], [(3, 2, 1, 0)], v2, uvs=[(1, 0), (.1, 0), (.1, 1), (1, 1)]); area((XR + .5, -1.4, 1.5), (0, -1.6, .2), 2.2, 70, (.62, .66, 1), 1.6, 110)
    # the burner: cast iron on a stone hearth, flue up through the roof
    bx = px2x(.31, .30); by = -.34; hw = .195; schist(bx - .30, bx + .30, 0, .13, -.62, st, (.03, .06), (.08, .2), .03, 9); box(bx - .31, bx + .31, -.65, 0, .13, .165, K.stone('hearth', ('#2b2a29', '#45423e', '#5a5650', '#3a3836'), .55), .008)
    for a in (-hw + .04, hw - .04):
        for b_ in (-.14, .14): cyl((bx + a, by + b_, .165), (bx + a * .9, by + b_ * .9, .29), .017, iron, 12, .022)
    bevel(box(bx - hw, bx + hw, by - .17, by + .17, .28, .76, iron, 0), .016, 3); box(bx - hw - .02, bx + hw + .02, by - .19, by + .19, .755, .785, iron, .008); cyl((bx, by, .78), (bx, by, 3.4), .058, iron, 30); lathe([(.058, 0), (.072, 0), (.072, .03), (.058, .03)], (bx, by, 1.35), iron, 30)
    grp('a'); fw, fz0, fz1 = .145, .36, .66; f = fire_img()
    quad([(bx - fw, by - .1735, fz1), (bx + fw, by - .1735, fz1), (bx + fw, by - .1735, fz0), (bx - fw, by - .1735, fz0)], K.picture('fire', lin_image('fire', f), emit=2.6))
    for q in ((bx - fw - .02, bx + fw + .02, fz0 - .02, fz0), (bx - fw - .02, bx + fw + .02, fz1, fz1 + .02), (bx - fw - .02, bx - fw, fz0, fz1), (bx + fw, bx + fw + .02, fz0, fz1)): box(q[0], q[1], by - .19, by - .165, q[2], q[3], iron, .004)
    cyl((bx + fw + .04, by - .20, .47), (bx + fw + .04, by - .20, .56), .007, brass, 12); fa = area((bx, by - .24, .50), (bx + .5, -2.6, .75), .30, 9, (1, .40, .11), .30, 175); fa.visible_glossy = False; fp = point((bx + .05, by - .42, .50), 1.5, (1, .38, .09), .14); fp.visible_glossy = False; grp('r')
    # logs
    if s >= 2:
        rr = random.Random(2); end = K.wood('end', '#8a6238', '#b08450', '#cfa66e', 'y', .8, 0, .15); lx = px2x(.215)
        for r in range(6 if s >= 3 else 3):
            for c in range(4 - (r % 2)): xx = lx - .2 + c * .115 + (r % 2) * .057; cyl((xx, -.34 + rr.uniform(-.03, .03), .055 + r * .098), (xx, -.06, .055 + r * .098), .054 * rr.uniform(.85, 1.02), end, 14)
    # console under the board, the phone on it
    cx0, cx1, cz = px2x(.385), px2x(.525), .60; box(cx0, cx1, -.27, -.03, cz - .045, cz, wx, .012)
    for x in (cx0 + .06, cx1 - .06): box(x - .03, x + .03, -.24, -.06, 0, cz - .045, wz, .006)
    phone_old(px2x(.428), cz, '#1c1a18', -.16); tumbler(px2x(.398), -.20, cz); 
    if s >= 3: lantern(px2x(.512), -.12, cz, iron)
    # trophies
    lc = (1, .66, .34); rz = K.wood('cab', '#2c1609', '#4f2b13', '#744523', 'z', .3, .4, .1)
    if s <= 3 and not PACK: open_shelves(dk if s > 1 else wx, iron, lc if s >= 3 else None, th=.045)
    elif s == 4: cabinet(wz, wz, None, lc)
    else: cabinet(rz, K.wood('cbl', '#1f0f07', '#331a0d', '#4a2815', 'z', .5), brass if s >= 6 else None, lc, doors=s >= 6, crown=s >= 7)
    fr = frames(K.wood('fro', '#6a4a28', '#93703f', '#b8925a', 'z', .4, .2) if s < 5 else brass, K.fabric('lin', '#20302a', '#293b33')); dartboard(K.wood('lsur', '#241008', '#42200f', '#623418', 'x', .35, .4), brass if s >= 5 else None)
    # lights
    grp('b'); spot((.1, -1.6, 2.35), (0, 0, py2z(.31)), 40, (1, .76, .50), 34, .8); spot((px2x(.61), -1.5, 2.3), (px2x(.613), 0, py2z(.29)), 24, (1, .76, .50), 28, .8)
    if s >= 5: antlers(.30, -1.15, 2.12, 3.4, 1.0 if s < 7 else 1.18)
    else: 
        for x in (-.55, .75): lantern_h(x, -.9, 2.0 if s > 2 else 2.05, 3.2, iron) if s >= 2 or x > 0 else None
    for x in (-1.5, -.2, 1.2): u = area((x, -.55, WT + .22), (x * .8, -1.1, 3.4), .5, 11, (1, .70, .42), .12, 150); u.visible_glossy = False
    grp('r'); area((-1.2, -3.4, 2.6), (.2, -.6, .5), 1.2, 30, (.62, .72, 1), 1.0); area((0, -2.4, 1.5), (0, -1.4, 3.4), 1.8, 26, (1, .74, .50), 1.4)
    if s >= 2: rug({2: 'wool', 3: 'wool', 4: 'persian', 5: 'persian', 6: 'persian', 7: 'persian'}[s] if not PACK else ('club' if rimu else 'wool' if sch else 'persian'))
    if s == 1: oche_line(K.plain('chalk', '#d8d0bd', .9))
    else: oche_line(K.plain('chalk', '#d8d0bd', .9) if s < 6 else brass, -2.25)
    if s >= 4: armchair(px2x(.10, 1.0), -1.0, .7, '#5a2c15'); q = shirt(0, 0, 0, '#22303e', '#d8cfb8', 'TOPS'); q.location = (px2x(.118, .80), -.80, .86); q.rotation_euler = (.12, 0, .7)
    if s >= 5 or tro:   # stag mount over the cards
        stag(px2x(.614), -.02, 1.63 if not PACK else 1.63, .0) if False else None
    if s >= 6: 
        pot = K.plain('pot', '#2b2a28', .6, bump=.3); gx = px2x(.955, .3); 
        plant(gx, -.35, pot)
    if s == 1:
        carton(CX0 + .1, CX0 + .5, -.45, -.12, 0, .29, 'TROPHIES?'); carton(CX0 + .56, CX0 + .86, -.42, -.15, 0, .2, 'KITCHEN')
    boots(px2x(.368, .34), -.34, '#4a3420', .3, .19); darts_case(px2x(.466), -.18, cz, .12); photos(dkz); old_board(px2x(.408, .42), -.42, .205, .2, -.1); scarf(px2x(.356), -.03, 1.62, '#7a1c22', '#e6dcc4'); cap(px2x(.488), -.13, cz, '#22382e') if s < 3 else None
    dio = low_table('crate' if s < 4 else 'table', wx if s < 4 else dk); (cheque(px2x(.80, .42), -.42, '$500') if s in (2, 3) else None)
    pl = dio
    d0, d1 = px2x(.075), px2x(.17); boards_wall(d0, d1, .0, 1.55, .12, K.painted('ldoor', '#2c4038', '#5b3d22', .38, .5), -.07, True, .003, .03)
    for z in (.3, 1.2): box(d0 + .02, d1 - .06, -.115, -.10, z - .02, z + .02, iron, .003)
    for q in ((d0 - .07, d0, 0, 1.62), (d1, d1 + .07, 0, 1.62), (d0 - .09, d1 + .09, 1.55, 1.66)): box(q[0], q[1], -.13, 0, q[2], q[3], dkz if q[2] == 0 else dk, .008)
    return fr, pl, dict(phone=(.428, .50), exposure=.35)
def boards_wall_side(x, y0, y1, z0, z1, wd, mat):
    z = z0
    while z < z1: q = min(z + wd, z1); box(x - .015, x + .015, y0, y1, z + .002, q - .002, mat, .003); z = q
def lantern(x, y, z, m, s=1.):
    lathe([(0, 0), (.05, 0), (.05, .02), (.035, .03), (0, .03)], (x, y, z), m, 24); sphere((x, y, z + .075), .022, emis('lf', (1, .55, .2), 14), 14, (1, 1, 1.5)); lathe([(.035, .03), (.043, .07), (.035, .12)], (x, y, z), K.glass('lg', '#fff4e0', .02), 24); lathe([(0, .16), (.012, .155), (.038, .125), (.038, .118), (0, .118)], (x, y, z), m, 24); tube([(x - .04, y, z + .12), (x - .035, y, z + .19), (x, y, z + .215), (x + .035, y, z + .19), (x + .04, y, z + .12)], .003, m); point((x, y, z + .075), 4, (1, .6, .26), .03)
def lantern_h(x, y, z, top, m): cyl((x, y, z + .2), (x, y, top), .005, m, 8); lantern(x, y, z, m); point((x, y, z + .07), 14, (1, .66, .34), .04)
def antlers(x, y, z, top, s=1.):
    a = K.wood('antler', '#6a553c', '#a38c68', '#d8c7a4', 'x', .5, .1, .1); ir = K.metal('ai', '#2a2521', .5); cyl((x, y, z), (x, y, top), .008, ir, 10); rr = random.Random(8); sphere((x, y, z), .035, ir, 18)
    for k in range(8):
        t = k / 8 * 2 * math.pi + .2; c, d = math.cos(t), math.sin(t); r = .46 * s; q = lambda u, h, w=0: (x + c * r * u - d * w, y + d * r * u + c * w, z + h)
        tube([q(.05, -.02), q(.35, -.11), q(.72, -.09), q(1., .03), q(1.12, .20)], .017, a, taper=[1, 1.1, .95, .7, .25])
        for u, h, ln, w in ((.36, -.10, .15, .05), (.62, -.10, .17, -.05), (.86, -.04, .15, .04)): tube([q(u, h), q(u + .04, h + ln * .6, w * .7), q(u - .01, h + ln, w)], .011, a, taper=[1, .8, .25])
        if True: p = q(.80, .02); cyl((p[0], p[1], p[2] - .03), (p[0], p[1], p[2] + .05), .012, K.plain('candle', '#e9dfc6', .5), 14); sphere((p[0], p[1], p[2] + .075), .019, emis('cb', (1, .60, .26), 22), 14, (1, 1, 1.5)); lathe([(.032, .115), (.062, .035)], (p[0], p[1], p[2] + .01), K.plain('shd', '#e8c890', .8, trans=.35), 28); point((p[0], p[1], p[2] + .075), 5.5, (1, .64, .33), .03)
def plant(x, y, pot, h=.75, n=16, seed=3):
    lathe([(0, 0), (.09, 0), (.115, .22), (.105, .22), (.1, .19), (0, .19)], (x, y, 0), pot, 36); lf = K.plain('leaf', '#1d3a1c', .38, sheen=.2); rr = random.Random(seed)
    for k in range(n):
        t = rr.uniform(0, 6.28); L = h * rr.uniform(.6, 1); b_ = rr.uniform(.10, .30); wd = rr.uniform(.025, .05); v = []
        for j in range(9): u = j / 8; rad = b_ * u ** 1.4; z = .19 + L * u * (1 - .18 * u); ww = wd * math.sin(math.pi * min(1, .12 + u * .95)) ; v += [(x + math.cos(t) * rad - math.sin(t) * ww, y + math.sin(t) * rad + math.cos(t) * ww, z), (x + math.cos(t) * rad + math.sin(t) * ww, y + math.sin(t) * rad - math.cos(t) * ww, z)]
        mesh('lf', v, [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(8)], lf, True)

# ------------------------------------------------------------------ THE PENTHOUSE
CITY_H = .60       # the horizon row: eye level, we are twenty floors up
def windows_mat(name, wall, lit, warm, cu=.34, cv=.36, rough=.25, seed=0., s=5.):
    """a tower's skin: glass bays in a grid, whole floors lit or dark, each window its own level (object space, so every tower differs)"""
    m, nt, b = K._mat(name); L_ = nt.links.new; N = nt.nodes.new
    def ma(op, a, b_=0., c=None):
        q = N('ShaderNodeMath'); q.operation = op
        for k, x in enumerate((a, b_) if c is None else (a, b_, c)):
            if hasattr(x, 'is_output'): L_(x, q.inputs[k])
            else: q.inputs[k].default_value = x
        return q.outputs[0]
    tc = N('ShaderNodeTexCoord'); sp = N('ShaderNodeSeparateXYZ'); L_(tc.outputs['Object'], sp.inputs[0]); oi = N('ShaderNodeObjectInfo'); g = N('ShaderNodeNewGeometry'); sn = N('ShaderNodeSeparateXYZ'); L_(g.outputs['Normal'], sn.inputs[0]); side = ma('LESS_THAN', ma('ABSOLUTE', sn.outputs[2]), .5)
    u = ma('DIVIDE', ma('ADD', ma('ADD', sp.outputs[0], sp.outputs[1]), 500.), cu); v = ma('DIVIDE', ma('ADD', sp.outputs[2], 500.), cv); fu, fv = ma('FRACT', u), ma('FRACT', v); iu, iv = ma('FLOOR', u), ma('FLOOR', v); rd = ma('MULTIPLY', oi.outputs['Random'], 91.7)
    def wn(x, y, z): c = N('ShaderNodeCombineXYZ'); [L_(q, c.inputs[k]) if hasattr(q, 'is_output') else setattr(c.inputs[k], 'default_value', q) for k, q in enumerate((x, y, z))]; w = N('ShaderNodeTexWhiteNoise'); w.noise_dimensions = '3D'; L_(c.outputs[0], w.inputs['Vector']); return w.outputs['Value']
    r1 = wn(iu, iv, rd); fl = wn(iv, rd, 3.3); th = ma('ADD', ma('MULTIPLY', ma('GREATER_THAN', fl, .87), .62), lit); on_ = ma('LESS_THAN', r1, th); on_ = ma('MULTIPLY', on_, ma('GREATER_THAN', wn(iv, rd, 8.1), .16)); win = ma('MULTIPLY', ma('MULTIPLY', ma('GREATER_THAN', fu, .16), ma('LESS_THAN', fu, .86)), ma('MULTIPLY', ma('GREATER_THAN', fv, .30), ma('LESS_THAN', fv, .82))); lv = ma('ADD', ma('POWER', wn(iu, iv, ma('ADD', rd, 5.)), 2.2), .12)
    e = ma('MULTIPLY', ma('MULTIPLY', ma('MULTIPLY', on_, win), side), ma('MULTIPLY', lv, s)); hue = wn(iu, iv, ma('ADD', rd, 9.)); col = K._ramp(nt, hue, [(0, '#ffb066' if warm else '#cfe2ff'), (.55, '#ffd2a0' if warm else '#fff0dc'), (1, '#fff3e0' if warm else '#a9ccff')]); L_(col, b.inputs['Emission Color']); L_(e, b.inputs['Emission Strength'])
    c2 = K._mix(nt, ma('MULTIPLY', win, side), wall, '#0a1220'); L_(c2, b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = .7; return m
def vista_city(w=2200, h=1008, samples=160):
    """Auckland-like at blue hour, a real 3D city: 400 towers with setbacks and crowns, the needle, the harbour, a volcano on the skyline, haze. Returns linear light."""
    sc = reset(); rr = random.Random(17); CZ_ = 9.; ms = [windows_mat('w%d' % k, wl, lt, wm, cu, cv, ro) for k, (wl, lt, wm, cu, cv, ro) in enumerate((('#2a2f3a', .16, 1, .34, .36, .2), ('#4a4642', .13, 1, .42, .34, .6), ('#1c2432', .22, 0, .30, .38, .12), ('#5a564f', .10, 1, .50, .33, .7), ('#232a36', .20, 1, .26, .36, .15), ('#38404c', .15, 0, .36, .35, .3)))]; dk = K.plain('roofd', '#15181e', .8)
    crown = [emis('cr%d' % k, c, q) for k, (c, q) in enumerate((((1, .62, .28), 5), ((.35, .75, 1), 5), ((1, .16, .12), 6), ((.7, .5, 1), 4)))]
    def tower(x, y, wx, wy, ht, m, cap=None, rot=0):
        z = 0; parts = rr.choice((1, 1, 2, 3)) if ht > 7 else 1; f = 1.
        for k in range(parts): h1 = ht if k == parts - 1 else ht * (.55 + .22 * k); o = box(-wx * f / 2, wx * f / 2, -wy * f / 2, wy * f / 2, z, h1, m, 0, name='tw'); o.location.x += x; o.location.y += y; o.rotation_euler = (0, 0, rot); z = h1; f *= rr.uniform(.68, .84)
        fr_ = f / .76; t = box(x - wx * fr_ * .22, x + wx * fr_ * .22, y - wy * .2, y + wy * .2, ht, ht + rr.uniform(.2, .8), dk, 0); t.rotation_euler = (0, 0, rot)
        if cap is not None: q = box(-wx * fr_ * .40, wx * fr_ * .40, -wy * fr_ * .40, wy * fr_ * .40, ht - .10, ht + .06, crown[cap], 0); q.location = (x, y, ht); q.rotation_euler = (0, 0, rot)
        if ht > 13 and rr.random() < .6: cyl((x, y, ht), (x, y, ht + rr.uniform(1.2, 3)), .05, dk, 6); sphere((x, y, ht + 1.6), .07, crown[2], 8)
    for k in range(330):   # the city floor, thinning toward the water
        y = 16 + 62 * rr.random() ** 1.15; x = rr.uniform(-.95, .95) * (y * .92 + 6); big = math.exp(-((x - 4) / 26) ** 2 - ((y - 44) / 26) ** 2); ht = rr.uniform(1.6, 5) + big * rr.uniform(0, 13) ** 1.02
        if abs(x) < 1.6 and y < 26: continue
        ht = min(ht, 7.6) if y < 26 else ht; tower(x, y, rr.uniform(1.7, 3.6), rr.uniform(1.7, 3.4), ht, rr.choice(ms), rr.randrange(4) if ht > 13.5 and rr.random() < .5 else None, rr.choice((0, .12, -.2, .35)))
    for x, y, ht, wd, c in ((-24, 46, 21, 3.2, 0), (-13.5, 52, 25, 3.0, None), (-6, 47, 18.5, 3.8, 1), (17.5, 50, 22, 3.1, None), (25.5, 48, 26.5, 2.9, 0), (34, 56, 21, 3.8, 1), (-34, 58, 22, 3.6, 3)): tower(x, y, wd, wd * .9, ht, ms[rr.choice((0, 2, 4))], c, rr.uniform(-.3, .3))
    con = K.plain('conc', '#8f8d92', .7); nx, ny = 6.2, 46.
    lathe([(1.0, 0), (.62, 2.5), (.56, 18.6), (.70, 19.0), (1.9, 19.9), (2.05, 20.4), (2.05, 21.5), (1.75, 21.9), (1.35, 22.6), (1.1, 23.1), (.55, 23.4), (.42, 25.6), (.30, 25.7), (.24, 28.4), (.12, 28.5), (.05, 32.6)], (nx, ny, 0), con, 40); lathe([(2.07, 20.55), (2.07, 20.95)], (nx, ny, 0), emis('pod', (1, .70, .40), 7), 48); lathe([(2.07, 21.15), (2.07, 21.35)], (nx, ny, 0), emis('pod2', (.35, .70, 1), 6), 48); sphere((nx, ny, 32.7), .16, crown[2], 10)
    for z in np.arange(3, 18, 1.0): spot((nx + 2.4, ny - 3.6, z), (nx, ny, z + 2.), 60, (.42, .30, 1), 70, 1., .2)
    spot((nx, ny - 6, 16), (nx, ny, 26), 900, (.55, .40, 1), 40, 1., .4)
    sea = K.plain('sea', '#04080f', .10, spec=.6, bump=.35, bscale=1.6); box(-400, 400, 78, 420, -.3, 0, sea, 0); box(-400, 400, -20, 78, -.3, 0, K.plain('grnd', '#0b0c10', .9), 0)
    v = []; n = 160
    for k in range(n + 1): x = -330 + 660 * k / n; zz = 3.5 + 3.5 * mnoise.noise((x * .012, 1.7, 0)) + 23 * max(0, 1 - abs(x - 74) / 105) ** 1.45; zz -= 2.0 * max(0, 1 - abs(x - 74) / 7); v += [(x, 300, 0), (x, 300, max(1.2, zz))]
    mesh('hill', v, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(n)], K.plain('hillm', '#1b2233', .9)); 
    for k in range(260): x = rr.uniform(-190, 200); sphere((x, rr.uniform(286, 298), rr.uniform(.3, 3.4)), .32, crown[0], 6)
    for k in range(900): y = rr.uniform(15, 76); x = rr.uniform(-.9, .9) * (y * .9 + 6); sphere((x, y, rr.uniform(.15, .8)), .055, crown[rr.choice((0, 0, 0, 2, 1))], 6)
    world(sc, (1, 1, 1), 1.); wn = sc.world.node_tree; bg = next(q for q in wn.nodes if q.type == 'BACKGROUND'); tc = wn.nodes.new('ShaderNodeTexCoord'); sx = wn.nodes.new('ShaderNodeSeparateXYZ'); wn.links.new(tc.outputs['Generated'], sx.inputs[0]); wn.links.new(K._ramp(wn, sx.outputs[2], [(0, '#d98a70'), (.045, '#b07a8c'), (.13, '#5a6bb0'), (.30, '#2c4a98'), (.65, '#14224e')]), bg.inputs[0]); bg.inputs[1].default_value = .55
    c = bpy.data.cameras.new('c'); co = link(bpy.data.objects.new('c', c)); sc.camera = co; co.location = (0, 0, CZ_); co.rotation_euler = (math.pi / 2, 0, 0); c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; c.lens = 36 * 18.6 / 28.4; c.shift_y = (CITY_H - .5) * h / w; c.clip_end = 900; sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.resolution_percentage = 100; finish(sc, samples); a = shoot(sc, os.path.join(OUT, 'city.exr'))[..., :3]
    z, _ = depth_pass(sc, os.path.join(OUT, 'cz.exr'), 10., 500.); d = 1 / (z * (1 / 10. - 1 / 500.) + 1 / 500.); hz = np.where(d < 480, 1 - np.exp(-np.maximum(d - 14, 0) / 95.), 0)[..., None]; a = a * (1 - hz * .82) + np.array([.15, .13, .24]) * hz
    Y_ = np.linspace(0, 1, h)[:, None]; cl = np.clip(fbm2(h, w, 7, 14, 3) - 1.0, 0, 1) * np.clip(1 - np.abs(Y_ - .36) / .26, 0, 1); sky = (d >= 480)[..., None]; a = np.where(sky, a + cl[..., None] * np.array([.80, .34, .26]) * .8, a)
    return disc_blur(a.astype(np.float64), 2.1 * w / 2200).astype(np.float32)
def ring_light(x, y, z, r, top, p, brass, tilt=0):
    o = lathe([(r - .014, -.022), (r + .014, -.022), (r + .014, .022), (r - .014, .022), (r - .014, -.022)], (x, y, z), brass, 96); e = lathe([(r - .012, -.0225), (r + .012, -.0225), (r + .012, -.030), (r - .012, -.030), (r - .012, -.0225)], (x, y, z), emis('rl', (1, .78, .52), 11), 96)
    for q in (o, e): q.rotation_euler = (tilt, 0, 0)
    for k in range(3): t = k * 2.094 + .4; cyl((x + r * math.cos(t), y + r * math.sin(t), z + r * math.sin(t) * tilt), (x, y, top), .0018, brass, 6)
    for k in range(5): t = k * 1.2566; point((x + r * math.cos(t), y + r * math.sin(t), z - .05), p / 5, (1, .80, .56), .05)
def penthouse():
    s = ST if not PACK else 6; mid_, gal, ply_ = PACK == 'pk_midnight', PACK == 'pk_gallery', PACK == 'pk_players'
    XL, XR, WT, CE, YF = -2.6, 2.75, 1.96, 3.05, -4.9; SX0, SX1 = px2x(.333), px2x(.945)
    brass = K.metal('br', '#b58a45', .22); brs = K.metal('brs', '#b58a45', .32); dkm = K.metal('dkm', '#1a1a1c', .35); wal = K.wood('wal', '#22130b', '#3b2314', '#5a3820', 'z', .32, .4, .08, knots=0); walx = K.wood('walx', '#22130b', '#3b2314', '#5a3820', 'x', .32, .4, .08)
    world(bpy.context.scene, (.16, .24, .5), .10)
    fl = K.marble('mfl', '#2b2a2c', '#59544e', .30, .7, .007, '#403d3d') if s >= 3 else K.concrete('pfl', '#4d4c4c', '#6f6d6b', .42, .22, .3)
    if gal: fl = K.marble('mfl', '#c9c4bb', '#8d8274', .28, .7, .007)
    n = 6; ts = .9
    for i in range(-3, 4):
        for j in range(0, 7): box(i * ts - ts / 2 + .001, i * ts + ts / 2 - .001, .9 - (j + 1) * ts + .001, .9 - j * ts - .001, -.03, 0, fl, .0008)
    if s >= 6:
        for x in (-.52, .52): box(x - .006, x + .006, -4.4, -.06, -.001, .0015, brass, 0)
    # the glass facade and the city behind it
    VY = 14.; grp('b'); ci = K.picture('city', lin_image('city', CITY), emit=1.7); ph = 13.; zb = H - (1 - CITY_H) * ph; quad([(-15.2, VY, zb + ph), (13.2, VY, zb + ph), (13.2, VY, zb), (-15.2, VY, zb)], ci); grp('r')
    GY = 1.15; mesh('g', [(XL, GY, 0), (XR, GY, 0), (XR, GY, CE), (XL, GY, CE)], [(0, 1, 2, 3)], K.glass('fg', '#dfe8f2', 0))
    for x in (-2.5, -1.62, -.74, .14, 1.02, 1.90, 2.72): box(x - .022, x + .022, GY - .05, GY + .05, 0, CE, dkm, .004)
    box(XL, XR, GY - .05, GY + .05, 0, .07, dkm, .004); box(XL, XR, GY - .04, GY + .04, 2.30, 2.34, dkm, .004)
    grp('b'); area((0, GY - .05, 1.9), (0, -2, .5), 4.6, 46, (.34, .52, 1), 1.8); grp('r')
    grp('a')
    # ceiling: white plane, a slot of light, downlights
    ce = K.plain('ceil', '#d9d6d0' if not mid_ else '#17181c', .7); box(XL, XR, YF, .30, CE, CE + .05, ce, 0); box(XL, XR, .30, GY + .1, CE - .10, CE + .05, ce, 0)
    if s >= 2: box(XL, XR, .27, .295, CE - .06, CE - .045, emis('cove', (1, .72, .44), 9), 0); area((0, .24, CE - .05), (0, -1.5, CE), 4.8, 16, (1, .74, .48), .05)
    for x in (-1.7, -.85, 0, .85, 1.7):
        for y in (-.62, -2.0): lathe([(.05, 0), (.04, .0), (.036, .012), (0, .012)], (x, y, CE - .001), emis('dl', (1, .84, .64), 10), 24); (spot((x, y, CE - .02), (x, y + .30, 0), 40, (1, .80, .58), 58, .7, .03) if y > -1 else spot((x, y, CE - .02), (x, y, 0), 15, (1, .80, .58), 60, .8, .03))
    for x, sg in ((XL, 1), (XR, -1)): box(x - .03, x + .03, YF, GY, 0, CE, K.plain('sw', '#6e6a66' if not mid_ else '#1b1c22', .6), 0) if sg > 0 else [box(x - .03, x + .03, y, y + .044, 0, CE, dkm, .003) for y in (-2.9, -2.0, -1.1, -.2, .7)]
    mesh('c2', [(XR + 9, -9, -1), (XR + 9, 9, -1), (XR + 9, 9, 9), (XR + 9, -9, 9)], [(3, 2, 1, 0)], (grp('b'), K.picture('city2', bpy.data.images['city'], emit=1.4), grp('r'))[1], uvs=[(1, 0), (0, 0), (0, 1), (1, 1)])
    grp('r')
    # the monolith: a free-standing slab with the board, the cards and the cabinet
    slab = {1: K.concrete('plas', '#7d7770', '#a19a90', .7), 2: K.concrete('plas', '#7d7770', '#a19a90', .7)}.get(s) or K.marble('slab', '#1d1a1b', '#a88758', .16, .8, .007, '#4a413a')
    if mid_: slab = K.marble('slab', '#0d1424', '#8fa6cf', .1, .9, .014, '#1b2640')
    if gal: slab = K.marble('slab', '#d8d3ca', '#8a7a64', .16, .9, .013, '#c2bbb0')
    if ply_: slab = K.wood('slabw', '#22130b', '#3b2314', '#5a3820', 'z', .34, .35, .08)
    pw = (SX1 - SX0) / (3 if not ply_ else 12)
    for k in range(3 if not ply_ else 12): box(SX0 + k * pw + .001, SX0 + (k + 1) * pw - .001, 0, .22, 0, WT, slab, .002)
    if s >= 3: box(SX0 - .008, SX1 + .008, -.006, .226, WT, WT + .014, brass, .001); box(SX0 - .012, SX0, -.006, .226, 0, WT, brass, .001); box(SX1, SX1 + .012, -.006, .226, 0, WT, brass, .001)
    if s >= 2: box(SX0 + .02, SX1 - .02, .02, .06, WT + .016, WT + .022, emis('topl', (1, .74, .46), 6), 0); area(((SX0 + SX1) / 2, .26, 1.7), ((SX0 + SX1) / 2, 1.1, 1.2), SX1 - SX0 - .2, 9, (1, .72, .44), .1)
    if s >= 3: area(((SX0 + SX1) / 2 - .1, -.16, CE - .3), ((SX0 + SX1) / 2 - .1, -.0, .5), SX1 - SX0 - .1, 34, (1, .80, .58), .05, 70)
    # floating console and the phone
    cx0, cx1, cz = px2x(.372), px2x(.534), .575; box(cx0, cx1, -.25, 0, cz - .075, cz, walx if s >= 2 else K.plain('wh', '#a9a49c', .4), .004); 
    if s >= 3: box(cx0, cx1, -.252, -.248, cz - .012, cz - .004, brass, 0); box(cx0 + .03, cx1 - .03, -.2, -.19, cz - .08, cz - .076, emis('cled', (1, .74, .46), 7), 0); area(((cx0 + cx1) / 2, -.12, cz - .085), ((cx0 + cx1) / 2, -.05, 0), cx1 - cx0 - .1, 5, (1, .74, .46), .1)
    px = px2x(.418); dock = K.metal('dock', '#c9c9cc', .25); cyl((px, -.14, cz), (px, -.14, cz + .012), .045, dock, 32); o = bevel(box(px - .042, px + .042, -.145, -.133, cz + .012, cz + .19, K.plain('ph', '#0b0b0d', .12, coat=1), 0), .006, 4); quad([(px - .038, -.1475, cz + .184), (px + .038, -.1475, cz + .184), (px + .038, -.1475, cz + .02), (px - .038, -.1475, cz + .02)], K.picture('scr', np_image('scr', text_img((('19:47', 1.2), ('NEXT MATCH', .5), ('TONIGHT', .7), ('', 1.6)), 300, 620, (18, 30, 62), (240, 240, 245), .1)), emit=1.5))
    if s >= 3: vx = px2x(.498); lathe([(0, 0), (.03, 0), (.05, .05), (.045, .10), (.02, .14), (.024, .17), (.02, .17), (0, .02)], (vx, -.13, cz), K.plain('vase', '#d9d4c9' if not gal else '#23252b', .2, coat=.6), 40); [tube([(vx, -.13, cz + .15), (vx + a * .4, -.13 + b_, cz + .25), (vx + a, -.13 + b_ * 2, cz + .33)], .002, wal) for a, b_ in ((-.07, .01), (.02, -.02), (.08, .02))]
    # trophies
    lc = (1, .76, .50)
    if s <= 2 and not PACK: open_shelves(K.marble('shm', '#17161a', '#a98a5c', .12, 1.4), None, lc if s == 2 else None, .2, .032); (box(CX0 - .03, CX1 + .03, -.004, 0, .05, 1.8, wal, 0) if False else None)
    elif s in (3, 4): box(CX0 - .03, CX1 + .03, -.02, 0, .0, 1.8, wal, .002); open_shelves(K.marble('shm', '#17161a', '#a98a5c', .12, 1.4), None, lc, .2, .032); [box(x - .005, x + .005, -.2, -.19, .0, 1.8, brass, .001) for x in (CX0 + .004, CX1 - .004)]
    else: cabinet(wal if not mid_ else K.plain('lac', '#0e1118', .16, coat=.8), K.wood('cbp', '#1a0e08', '#2c190e', '#412718', 'z', .4, .2) if s < 7 else K.metal('bbk', '#5e4a30', .42), brass, lc, doors=s >= 6, crown=False)
    if s >= 7: box(CX0 - .06, CX1 + .06, -.31, 0, 1.805, 1.90, K.marble('crm', '#17161a', '#c6a06a', .1, 2), .004); box(CX0 - .063, CX1 + .063, -.314, -.306, 1.84, 1.852, brass, 0); box(CX0 - .07, CX1 + .07, -.33, 0, 0, .10, K.marble('crm2', '#17161a', '#c6a06a', .1, 2), .004)
    fr = frames(brs if s >= 2 else dkm, K.fabric('sil', '#1c1b1d', '#262428')); dartboard(K.plain('sur', '#0d0d0f', .28, coat=.6) if not gal else K.wood('surw', '#22130b', '#3b2314', '#5a3820', 'x', .3, .4), brass if s >= 2 else None)
    darts_case(px2x(.462), -.16, cz, .1); tumbler(px2x(.392), -.17, cz); photos(brs); old_board(px2x(.408, .40), -.40, .205, .2, .1)
    vx = px2x(.300, .30); bs = K.metal('valet', '#2a2724', .4); cyl((vx, -.30, .0), (vx, -.30, 1.30), .010, bs, 12); cyl((vx - .13, -.30, .012), (vx + .13, -.30, .012), .011, bs, 12); cyl((vx, -.42, .012), (vx, -.16, .012), .011, bs, 12); shirt(vx, -.31, 1.24, '#15171c', '#c9a052', 'TOPS'); boots(vx + .05, -.52, '#e9e6df', .4, .13)
    dio = low_table('block', K.marble('dt', '#1a181a', '#a88758', .2, 1.4, .007) if not gal else wal, brass)
    if s < 3: grp('a'); spot((0, -1.3, 2.6), (0, 0, py2z(.32)), 44, (1, .74, .46), 40, .7); spot((px2x(.614), -1.3, 2.6), (px2x(.614), 0, py2z(.30)), 26, (1, .74, .46), 32, .8); grp('r')
    if s >= 4: x, z = px2x(BOARD[0]), py2z(BOARD[1]); lathe([(BOARD[2] * W * 1.02, .01), (BOARD[2] * W * 1.035, .01), (BOARD[2] * W * 1.035, .018), (BOARD[2] * W * 1.02, .018)], (x, 0, z), emis('halo', (1, .76, .48), 10), 96, 'y')
    # overhead
    tp = CE; grp('a')
    if s >= 3: ring_light(.35, -.95, 2.42, .40, tp, 22, brass, .10)
    if s >= 5: ring_light(-.28, -1.30, 2.62, .27, tp, 13, brass, -.12)
    if s >= 7: ring_light(1.02, -1.25, 2.70, .22, tp, 9, brass, .14)
    grp('r')
    if s >= 4 and s < 9: rug({4: 'black', 5: 'black', 6: 'silk', 7: 'silk'}[s] if not PACK else ('blue' if mid_ else 'wool' if gal else 'club'))
    if s < 4: oche_line(K.plain('wl', '#e8e4da', .4) if s < 3 else brass)
    else: oche_line(brass, -2.25)
    if s == 1:
        carton(CX0 + .05, CX0 + .48, -.55, -.16, 0, .34, 'TROPHIES'); carton(CX0 + .10, CX0 + .42, -.50, -.2, .34, .56, 'FRAGILE'); carton(CX0 + .56, CX0 + .92, -.48, -.18, 0, .26, 'DARTS')
    if s >= 4: plant(px2x(.245, .25), -.28, K.plain('pp', '#17171a' if not gal else '#c8c2b6', .3, coat=.4), .95, 22, 6)
    if s >= 6: sofa(px2x(.10, .9), -.9)
    pl = dio
    return fr, pl, dict(phone=(.418, .49), exposure=.4 if s < 3 else .25)
def sofa(x, y):
    f = K.fabric('sofa', '#4b4742', '#5a554f'); 
    for q in ((-.75, .75, -.36, .36, .08, .26, .03), (-.75, .75, .20, .38, .24, .62, .06), (-.75, -.60, -.36, .38, .2, .48, .05), (.60, .75, -.36, .38, .2, .48, .05), (-.60, 0, -.36, .22, .26, .38, .045), (0, .60, -.36, .22, .26, .38, .045)): bevel(box(x + q[0], x + q[1], y + q[2], y + q[3], q[4], q[5], f, 0), q[6], 5)

# ------------------------------------------------------------------ go
def main():
    global CITY, ALPS
    q = WIDTH < 1200; V = 0 if WIDTH == 0 else 1; ALPS = vista_lodge(*( (900, 430, 40) if q else (2000, 960, 128))) if HOME == 'lodge' and V else np.zeros((430, 900, 3), np.float32); CITY = vista_city(*((1100, 504, 48) if q else (2200, 1008, 160))) if HOME == 'penthouse' and V else np.zeros((504, 1100, 3), np.float32)
    if SAMP == 1:
        from PIL import Image; Image.fromarray(to8(curve((ALPS if HOME == 'lodge' else CITY) * 1.3))).save(os.path.join(OUT, 'vista_' + HOME + '.jpg'), quality=90); return
    sc = reset(); camera(sc, WIDTH or 400); fr, pl, o = {'shed': shed, 'lodge': lodge, 'penthouse': penthouse}[HOME](); dress(); finish(sc, SAMP)
    nm = f'home_{HOME}_s{ST}' if not PACK else f'home_{PACK}'; pre = os.path.join(OUT, nm)
    if WIDTH == 0: print('built', HOME, WHAT, len(bpy.data.objects)); return
    ex = 2 ** o['exposure']; raw = pre + '.exr'
    # three renders, one per light group; light adds up in linear, so rest + a + b IS the full room
    only('r'); L0 = shoot(sc, raw)[..., :3] * ex; sc.render.resolution_percentage = 50 if WIDTH >= 1200 else 100; only('a'); La = shoot(sc, raw)[..., :3] * ex; only('b'); Lb = shoot(sc, raw)[..., :3] * ex; only(None); sc.render.resolution_percentage = 100
    from PIL import Image
    hh, ww = L0.shape[:2]
    def up(a): return a if a.shape[:2] == (hh, ww) else np.stack([np.asarray(Image.fromarray(a[..., c]).resize((ww, hh), Image.BICUBIC)) for c in range(3)], -1)
    # the plate is the FULL room (it must look right with no script at all); a and b let the page take light out or push it (k - 1)
    sc.cycles.samples = SAMP; full = shoot(sc, raw)[..., :3] * ex; summ = L0 + up(La) + up(Lb); err = np.abs(curve(full) - curve(summ)); print('additivity: mean %.4f  p99 %.4f' % (err.mean(), np.percentile(err, 99)))
    vf = curve(full); im, q1 = save_webp(vf, pre + '.webp', 290000, 88); hf = lambda a: np.stack([np.asarray(Image.fromarray(a[..., c]).resize((ww // 2, hh // 2), Image.BOX)) for c in range(3)], -1)
    _, qa = save_webp(curve(hf(up(La))), pre + '_a.webp', 70000, 82); _, qb = save_webp(curve(hf(up(Lb))), pre + '_b.webp', 70000, 82)
    z, zw = depth_pass(sc, raw); z8 = to8(hf(np.repeat(z[..., None], 3, -1))[..., :1])[..., 0]; Image.fromarray(z8, 'L').save(pre + '_d.webp', quality=60, method=6)
    im.resize((900, round(900 * im.height / im.width)), Image.LANCZOS).save(pre + '_look.jpg', quality=88)
    if WHAT in ('4', '7'): Image.fromarray(to8(np.concatenate([curve(hf(L0)), curve(hf(up(La))), curve(hf(up(Lb))), np.repeat(hf(np.repeat(z[..., None], 3, -1))[..., :1], 3, -1)], 1))).resize((1600, round(400 * hh / ww))).save(pre + '_groups.jpg', quality=84)
    I0, I1 = proj((CX0, -.03, 1.74)), proj((CX1, -.03, .22)); b = BOARD; G_ = {'shed': ({'name': 'bulbs', 'idle': .05, 'rate': .5}, {'name': 'rain light', 'idle': .06, 'rate': .12}), 'lodge': ({'name': 'fire', 'idle': .22, 'rate': 2.4}, {'name': 'lamps', 'idle': .03, 'rate': .3}), 'penthouse': ({'name': 'interior', 'idle': .02, 'rate': .15}, {'name': 'city', 'idle': .05, 'rate': .3})}[HOME]
    geo = {'home': HOME, 'stage': WHAT, 'plate': [T, B], 'curve': {'type': 'exp', 'p': K.P_}, 'groups': {'rest': 'full', 'a': G_[0], 'b': G_[1]}, 'wall': round(zw, 4), 'frames': fr, 'dio': pl, 'slots': slots(), 'rows': rows(), 'inner': [round(v, 4) for v in (*I0, *I1)], 'board': [round(v, 4) for v in (b[0] - b[2], b[1] - b[2] / AR, b[0] + b[2], b[1] + b[2] / AR)], 'phone': o['phone']}
    json.dump(geo, open(pre + '.json', 'w'), separators=(',', ':')); print(nm, im.size, 'q', q1, qa, qb, {k: os.path.getsize(pre + k) for k in ('.webp', '_a.webp', '_b.webp', '_d.webp')}, 'mean', round(float(vf.mean()), 3), 'p99', round(float(np.percentile(vf, 99)), 3))
if __name__ == '__main__': main()
