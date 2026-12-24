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
    m = K.picture('board', np_image('board', dartboard_img()), .85, bump=.12); n = 96; v = [(x, -.092, z)] + [(x + f * math.cos(2 * math.pi * k / n), -.092, z + f * math.sin(2 * math.pi * k / n)) for k in range(n)]
    mesh('face', v, [(0, k + 1, (k + 1) % n + 1) for k in range(n)][::1], m, uvs=[(.5, .5)] + [(.5 + .5 * math.cos(2 * math.pi * k / n), .5 + .5 * math.sin(2 * math.pi * k / n)) for k in range(n)]).data.flip_normals()
    wire = K.metal('wire', '#cfd2d4', .25); black = K.plain('bdedge', '#0b0b0b', .6)
    lathe([(f, .05), (f * 1.012, .055), (f * 1.012, .088), (f, .094), (f * .97, .0935)], (x, 0, z), black, 96, 'y')
    for q in (170, 107, 16): lathe([(q / 226 * f - .0012, .092), (q / 226 * f, .0955), (q / 226 * f + .0012, .092)], (x, 0, z), wire, 96, 'y')
    lathe([(202 / 226 * f + .012, .092), (202 / 226 * f + .0135, .097), (202 / 226 * f + .015, .092)], (x, 0, z), wire, 96, 'y')
    for i in range(20):
        a = math.radians(81 - i * 18); cyl((x + 16 / 226 * f * math.cos(a), -.094, z + 16 / 226 * f * math.sin(a)), (x + 172 / 226 * f * math.cos(a), -.094, z + 172 / 226 * f * math.sin(a)), .0010, wire, 6)
def frames(mat, back, th=.012, dep=.03):
    out = []
    for r in range(2):
        for c in range(3):
            x0 = CARD_X0 + c * (CARD_W + CARD_GX); y0 = CARD_Y0 + r * (CARD_H + CARD_GY); q = (x0, y0, x0 + CARD_W, y0 + CARD_H); d = dep
            a, b_ = P3(q[0], q[1], d), P3(q[2], q[3], d); X0, X1, Z1, Z0 = a.x, b_.x, a.z, b_.z
            box(X0, X1, -.012, 0, Z0, Z1, back, 0)
            for bx in ((X0, X1, Z1 - th, Z1), (X0, X1, Z0, Z0 + th)): box(bx[0], bx[1], -d, 0, bx[2], bx[3], mat, .003)
            for bx in ((X0, X0 + th), (X1 - th, X1)): box(bx[0], bx[1], -d, 0, Z0 + th, Z1 - th, mat, .003)
            i0, i1 = proj((X0 + th, -.013, Z1 - th)), proj((X1 - th, -.013, Z0 + th)); out.append([round(v, 4) for v in (*i0, *i1)])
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
    x, y = px2x(.672, .30), -.30; z = .30; box(x - .13, x + .13, y - .13, y + .13, 0, z, mat, .006); box(x - .137, x + .137, y - .137, y + .137, z - .012, z, trim, .002); box(x - .137, x + .137, y - .137, y + .137, 0, .03, trim, .002); spot((x, y - .5, 2.2), (x, y, z + .1), 26, WARM, 22, .5); p = proj((x, y - .02, z)); return {'x': round(p[0], 4), 'base': round(p[1], 4), 'w': .05, 'h': .125, 'cls': 'world', 'k': 'plinth'}
def rug(kind, x0=-.42, x1=.42, y0=-.72, y1=-2.1, z=.008):
    m = K.picture('rug', np_image('rug', rug_img(kind)), .95, bump=.35); m.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = .4
    n = 24; v = []; uv = []; rr = random.Random(4)
    for j in range(n + 1):
        for i in range(n + 1): u, w = i / n, j / n; v.append((x0 + u * (x1 - x0), y0 + w * (y1 - y0), z + .004 * mnoise.noise((u * 4, w * 6, 1.3)))); uv.append((u, 1 - w))
    o = mesh('rug', v, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], m, True, uv); o.data.flip_normals(); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .009; s.offset = -1
    f = K.fabric('fringe', '#c9b991')
    for e, sg in ((y0, 1), (y1, -1)):
        for k in range(40): x = x0 + (k + .5) / 40 * (x1 - x0); cyl((x, e, z - .002), (x + rr.uniform(-.008, .008), e + sg * .035, .003), .0022, f, 5)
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
def schist(x0, x1, z0, z1, y, mats, h=(.035, .085), w=(.09, .30), dep=.05, seed=3):
    """dry-stacked NZ schist: thin, uneven courses, every stone its own box with a rough face"""
    rr = random.Random(seed); z = z0
    base = box(x0, x1, y - .012, y, z0, z1, mats[1], 0)
    while z < z1 - .008:
        hh = min(rr.uniform(*h), z1 - z); x = x0 - rr.uniform(0, .1)
        while x < x1:
            ww = rr.uniform(*w); a, b_ = max(x, x0), min(x + ww, x1); x += ww
            if b_ - a < .012: continue
            split = hh > .06 and rr.random() < .35; zs = [(z, z + hh * .5), (z + hh * .5, z + hh)] if split else [(z, z + hh)]
            for za, zb in zs:
                o = box(a + .002, b_ - .002, y - dep * rr.uniform(.45, 1), y, za + .002, zb - .002, mats[rr.randrange(len(mats))], .006, name='st'); me = o.data
                for q in me.vertices: q.co.x += rr.uniform(-.005, .005); q.co.z += rr.uniform(-.004, .004); q.co.y += rr.uniform(-.008, .004)
        z += hh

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
    area((XL - .7, -1.15, 1.75), (1.2, -.4, .75), 1.3, 210 if s < 6 else 120, (.66, .82, 1), 1.0, 90); mesh('sky', [(XL - 1.2, -4, 0), (XL - 1.2, 1, 0), (XL - 1.2, 1, 3), (XL - 1.2, -4, 3)], [(0, 1, 2, 3)], emis('grey', (.50, .60, .70), .8))
    # roof: corrugated iron on purlins and pine rafters, one clear sheet that lets the wet grey light in
    XM = .12; clear0, clear1 = (.42, 1.18)
    iron = K.metal('iron', '#8f9594', .4, .5); cm = K.plain('clear', '#cfe0e6', .35, trans=.4); cm = emis('clearem', (.56, .70, .84), 1.15 if s < 6 else .7)
    for sg, xe in ((-1, XL - .1), (1, XR + .1)):
        n = 74; ys = [YF, -3.6, -2.4, -1.2, .08]
        for a in range(n):
            y0 = YF + (0.08 - YF) * a / n; y1 = YF + (.08 - YF) * (a + 1) / n
        nx = 2; m = 330; v = []
        for k in range(m + 1): y = YF + (.08 - YF) * k / m; d = .010 * math.sin(2 * math.pi * k / 5.2); v += [(XM, y, RIDGE + d), (xe, y, EV + d)]
        clr = [k for k in range(m) if sg > 0 and -1.35 < YF + (.08 - YF) * k / m < -.62]; 
        mesh('roof', v, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(m) if k not in clr], iron, True)
        if clr: mesh('clr', v, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in clr], cm, True); area((1.35, -1.0, 2.33), (.95, -.55, 0), .62, 105 if s < 6 else 60, (.68, .83, 1), 1.3, 120)
        for t in (.16, .5, .84): xx = XM + (xe - XM) * t; zz = RIDGE + (EV - RIDGE) * t; box(xx - .035, xx + .035, YF, .02, zz - .075, zz - .015, piney, .004)
        for y in (-.10, -1.42, -2.75):   # rafters
            L = math.hypot(xe - XM, EV - RIDGE); an = math.atan2(EV - RIDGE, xe - XM) if sg > 0 else math.atan2(EV - RIDGE, xe - XM); c = ((xe + XM) / 2, y, (EV + RIDGE) / 2 - .13); o = box(c[0] - L / 2, c[0] + L / 2, y - .025, y + .025, c[2] - .05, c[2] + .05, pine, .004); o.rotation_euler = (0, -an, 0)
    for y in (-1.42, -2.75): box(XL - .05, XR + .05, y - .025, y + .025, EV - .09, EV + .03, pine, .005)
    box(XM - .04, XM + .04, YF, .02, RIDGE - .16, RIDGE - .03, piney, .004)
    # bench under the board, the phone on it
    bx0, bx1, bz = px2x(.345), px2x(.548), .60; top = pine if s >= 3 else ox
    for k in range(3): box(bx0, bx1, -.36 + k * .12 + .002, -.24 + k * .12 - .002, bz - .04, bz, top, .006)
    for x in (bx0 + .05, bx1 - .05):
        for y in (-.32, -.05): box(x - .032, x + .032, y - .032, y + .032, 0, bz - .04, oz if s < 3 else pinez, .004)
    box(bx0 + .05, bx1 - .05, -.34, -.30, bz - .12, bz - .04, ox if s < 3 else pine, .003); box(bx0 + .03, bx1 - .03, -.34, -.03, .16, .185, ox, .004)
    phone_old(px2x(.402), bz, y=-.19); mug(px2x(.452), -.24, bz, '#2f6d86' if s > 2 else '#b9b2a2')
    cr = K.plain('crate', '#b3322a', .4); 
    for k in range(3): box(bx0 + .12, bx0 + .47, -.30, -.29, .2 + k * .075, .25 + k * .075, cr, .003); box(bx0 + .12, bx0 + .13, -.30, -.06, .2 + k * .075, .25 + k * .075, cr, .003); box(bx0 + .46, bx0 + .47, -.30, -.06, .2 + k * .075, .25 + k * .075, cr, .003)
    for k in range(5):
        for j in range(3): bottle(bx0 + .16 + k * .067, -.265 + j * .075, .19, '#3a1f08', s=.95)
    tin = K.painted('tin', '#3b5a3e', '#9a9a92', .3); lathe([(0, 0), (.06, 0), (.06, .13), (.055, .13), (.055, .01), (0, .01)], (bx1 - .16, -.18, .185), tin, 28); lathe([(0, 0), (.045, 0), (.045, .10), (0, .10)], (bx1 - .29, -.2, .185), K.painted('tin2', '#c9a235', '#777', .3), 28)
    if s >= 3:
        jar = K.glass('jar', '#eef4ee', .03); lathe([(0, 0), (.033, 0), (.035, .09), (.028, .1), (.028, .11)], (px2x(.50), -.16, bz), jar, 24)
        for k in range(5): a = R.uniform(-.25, .25); cyl((px2x(.50) + a * .04, -.16, bz + .01), (px2x(.50) + a * .13, -.17, bz + .16), .003, steel, 8); fl_ = K.plain('fl%d' % (k % 3), ('#c12a2a', '#1d6a8a', '#d7b13c')[k % 3], .5); box(px2x(.50) + a * .13 - .012, px2x(.50) + a * .13 + .012, -.171, -.169, bz + .155, bz + .19, fl_, 0)
    # the fridge, left
    fx0, fx1, fz = px2x(.232), px2x(.325), 1.13; fc = '#d8d2bd' if s < 4 else '#2d6b7e'; fm = K.painted('fridge', fc, '#6b3d22', .22 if s < 4 else .0, .28); fm.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = .5
    bevel(box(fx0, fx1, -.42, -.02, .05, fz, fm, 0), .055, 5); chrome = K.metal('chr', '#d5d8da', .14); box(fx0 - .001, fx1 + .001, -.424, -.40, .80, .806, black, 0); cyl((fx0 + .05, -.445, .84), (fx0 + .05, -.445, 1.0), .009, chrome, 14); cyl((fx0 + .05, -.445, .52), (fx0 + .05, -.445, .74), .009, chrome, 14); box(fx0 + .02, fx1 - .02, -.38, -.06, 0, .05, black, .004)
    for (tx, bg, fg, u, z, wd, an) in ((('TUI', 1),) , '#12384a', '#e9c55a', .62, .67, .12, .06), ((('180', 1),), '#b3202a', '#f4efe4', .45, .93, .10, -.12), ((('KAURI', 1), ('ARMS', 1)), '#173a2a', '#e2c98a', .72, .99, .11, .04): 
        x = fx0 + u * (fx1 - fx0); o = quad([(-wd / 2, 0, wd * .36), (wd / 2, 0, wd * .36), (wd / 2, 0, -wd * .36), (-wd / 2, 0, -wd * .36)], K.picture('stk' + tx[0][0], np_image('stk' + tx[0][0], text_img(tx, 300, 216, bg, fg, .12, fg)), .5)); o.location = (x, -.4225, z); o.rotation_euler = (0, an, 0)
    if s >= 2:
        for k in range(3): bottle(fx0 + .10 + k * .075, -.2, fz, '#23480f' if k == 1 else '#3a1f08')
    # the enamel sign over the trophies and the board light
    sg = K.picture('sign', np_image('sign', text_img((('TUI SHED', 2.1), ('DARTS . COLD BEER . NO WHINGING', .62)), 1400, 430, (18, 58, 78), (236, 226, 200), .12, (226, 178, 70), .55 if s < 5 else .12)), .28, coat=.5)
    o = quad([(-.43, 0, .13), (.43, 0, .13), (.43, 0, -.13), (-.43, 0, -.13)], sg); o.location = (CM, -.03, 1.965); o.rotation_euler = (0, .02 if s < 3 else 0, 0); box(CM - .43, CM + .43, -.028, -.012, 1.836, 2.094, black, .002).rotation_euler = (0, .02 if s < 3 else 0, 0)
    # trophies
    if s <= 2 and not PACK: open_shelves(ox if s == 1 else pine, steel, None)
    elif s in (3, 4) and not PACK: open_shelves(pine, black, (1, .66, .34))
    else: cabinet({5: pinez, 6: K.wood('rimu', '#3a1a0d', '#5f2d16', '#8a4a26', 'z', .3, .5, .1)}.get(min(s, 6)), K.ply('cbk', stain=.2) if s == 5 else K.wood('cbk6', '#24140c', '#3a2114', '#51301d', 'z', .5), K.metal('brass', '#b8893c', .25) if s >= 6 else None, (1, .68, .36), doors=s >= 6, crown=s >= 7)
    fr = frames(ox if s < 3 else pine if s < 6 else K.metal('brf', '#b8893c', .3), K.fabric('cork', '#7a5230', '#8f6540', 1, .1) if s < 5 else K.fabric('felt', '#1d2b2b', '#243535'))
    dartboard({1: K.wood('plyr', '#6e4a28', '#98693a', '#b98a54', 'x', .7), 2: K.plain('tyre', '#101010', .8, bump=.5, bscale=30), 3: K.plain('tyre', '#101010', .8, bump=.5, bscale=30), 4: K.plain('tyre', '#101010', .8, bump=.5, bscale=30)}.get(s if not PACK else 5) or K.wood('surr', '#3a1a0d', '#5f2d16', '#8a4a26', 'x', .35, .4), K.metal('brass2', '#b8893c', .25) if s >= 6 else None)
    # lights
    bcol = (1, .66, .34); shade = K.painted('enam', '#24493a', '#1a1a1a', .1, .25) if s >= 3 else None
    bulb(.16, -.62, 1.80 if s >= 3 else 1.86, 2.55, 30 if s < 3 else 34, bcol, shade); 
    if s >= 4: bulb(px2x(.62), -.62, 1.80, 2.45, 20, bcol, shade)
    if s >= 3: spot((.0, -1.5, 2.0), (0, 0, py2z(.30)), 34, (1, .80, .58), 34, .8)
    if s >= 4 or bach:   # festoon along the wall top
        wm = K.plain('wire', '#111', .6); pts = []; N = 5
        for k in range(N * 6 + 1): u = k / (N * 6); x = XL + .15 + u * (XR - XL - .3); f = (u * N) % 1; pts.append((x, -.22, 2.0 - .11 * 4 * f * (1 - f) + (.0)))
        tube(pts, .004, wm, 2)
        for k in range(1, N * 3 * 2, 2): x, y, z = pts[k]; sphere((x, y, z - .035), .021, emis('fb', (1, .58, .22), 15), 14); cyl((x, y, z - .02), (x, y, z), .009, wm, 8); (point((x, y, z - .04), 1.6, (1, .6, .28), .02) if k % 4 == 1 else None)
    # odds and ends by stage
    if s == 1 and not PACK:
        bk = K.metal('bucket', '#9aa0a2', .35); lathe([(0, 0), (.085, 0), (.115, .2), (.121, .2), (.121, .208), (.112, .208), (.083, .01), (0, .01)], (px2x(.70, .55), -.55, 0), bk, 40); lathe([(0, .13), (.101, .13)], (px2x(.70, .55), -.55, 0), K.plain('water', '#24343c', .02, spec=1), 32)
        box(CX1 - .5, CX1 - .1, -.45, -.12, 0, .27, K.fabric('card', '#8c6a42', '#a07c50', 1, 0), .004); box(CX1 - .42, CX1 - .12, -.40, -.16, .27, .47, K.fabric('card2', '#7d5d38', '#94713f', 1, 0), .004).rotation_euler = (0, 0, .2)
    if s >= 2 and s < 7: rug({2: 'worn', 3: 'worn', 4: 'persian', 5: 'persian', 6: 'club'}[s] if not PACK else ('wool' if bach else 'club' if club else 'blue'))
    if s == 7: rug('blue')
    if s == 1: oche_line(K.painted('ochp', '#d8d3c4', '#6a665c', .5, .7))
    else: box(-.46, .46, -2.17, -2.12, 0, .03, pine if s < 6 else K.metal('brk', '#b8893c', .3), .004)
    if s in (2, 3, 4) and not PACK:   # below the wall shelves: a crate and an old speaker
        box(CX0 + .08, CX0 + .52, -.36, -.05, 0, .36, oz, .004); 
        for k in range(3): box(CX0 + .06, CX0 + .54, -.375, -.358, .02 + k * .12, .115 + k * .12, pine, .003)
        lathe([(0, 0), (.14, 0), (.145, .42), (0, .42)], (CX1 - .2, -.2, 0), K.painted('drum', '#1c4d66', '#5b2f1a', .4), 40)
    if s >= 5:
        neon = emis('neon', (.12, .62, 1), 9); xs = px2x(.615); zz = 1.90; tube([(xs - .24, -.03, zz), (xs - .12, -.03, zz + .07), (xs + .02, -.03, zz + .02), (xs + .18, -.03, zz + .09), (xs + .26, -.03, zz + .02)], .006, neon, 12) if not PACK else None; (point((xs, -.12, zz), 3, (.2, .6, 1), .05) if not PACK else None)
    pl = world_plinth(K.wood('plw', '#3a1a0d', '#5f2d16', '#8a4a26', 'z', .3, .5, .1), K.metal('brp', '#b8893c', .25)) if s >= 6 else None
    # left, for a wide screen: the door, a tool wall, an armchair
    dr0, dr1 = px2x(.075), px2x(.19); boards_wall(dr0, dr1, .02, 1.55, .095, K.painted('door', '#2f5a4c', '#8b6a45', .4), -.01, True, .003, .03); 
    for z in (.25, .8, 1.32): box(dr0 + .01, dr1 - .01, -.065, -.04, z - .05, z + .05, ox, .003)
    for q in ((dr0 - .05, dr0, 0, 1.6), (dr1, dr1 + .05, 0, 1.6), (dr0 - .05, dr1 + .05, 1.56, 1.62)): box(q[0], q[1], -.035, 0, q[2], q[3], ox, .004)
    sphere((dr1 - .05, -.075, .78), .02, K.metal('knob', '#8a7040', .3), 18)
    if s >= 6: armchair(px2x(.13, 1.2), -1.25, .55, '#4a2413')
    return fr, pl, dict(phone=(.402, .50), exposure=.35 if s < 3 else .1)

def armchair(x, y, rot, col, s=1.):
    lea = K.plain('lea' + col, col, .38, coat=.15, bump=.25, bscale=90); leg = K.wood('leg', '#2a160c', '#40241a', '#5a3524', 'z', .4); p = bpy.data.objects.new('arm', None); link(p)
    obs = [bevel(box(-.33, .33, -.30, .30, .10, .30, lea, 0), .045, 5), bevel(box(-.24, .24, -.30, .22, .30, .40, lea, 0), .05, 6), bevel(box(-.33, .33, .18, .34, .28, .80, lea, 0), .07, 6), bevel(box(-.36, -.24, -.31, .30, .12, .54, lea, 0), .055, 6), bevel(box(.24, .36, -.31, .30, .12, .54, lea, 0), .055, 6)]
    for a in (-.27, .27):
        for b_ in (-.25, .27): obs.append(cyl((a, b_, 0), (a, b_, .12), .02, leg, 12))
    for o in obs: o.parent = p
    p.location = (x, y, 0); p.rotation_euler = (0, 0, rot); p.scale = (s, s, s)

# ------------------------------------------------------------------ THE LODGE
def vista_lodge():
    """Southern Alps at dusk, painted from ridged noise: sky, three ranges with snow and alpenglow, a lake"""
    w, h = 2000, 900; rng = np.random.default_rng(12); Y = np.linspace(0, 1, h)[:, None]; sky = np.array([.20, .29, .52]) * (1 - Y ** .8)[..., None] + np.array([.98, .62, .44]) * (Y ** .8)[..., None]; im = np.repeat(sky, w, 1); X = np.linspace(0, 1, w)
    def fbm(x, o0, o1, pw=.5, ridge=True):
        t = np.zeros_like(x); a = 1
        for o in range(o0, o1): n = 2 ** o + 2; g = rng.random(n); xi = x * (n - 2); k = xi.astype(int); f = xi - k; f = f * f * (3 - 2 * f); v = g[k] * (1 - f) + g[k + 1] * f; t += a * (1 - np.abs(2 * v - 1) if ridge else v); a *= pw
        return t
    cl = np.zeros((h, w))
    for k in range(6): cy = rng.uniform(.10, .42); cl += np.exp(-((Y - cy - .02 * np.sin(X * 9 + k)[None]) / .018) ** 2) * np.clip(fbm(X, 1, 6, .5, False)[None] - .85, 0, 1)
    im = im * (1 - .5 * np.clip(cl, 0, 1)[..., None]) + np.array([1., .68, .52]) * .5 * np.clip(cl, 0, 1)[..., None]
    for (b, amp, base, haze, snow) in ((.60, .34, (.32, .34, .47), .55, .9), (.70, .24, (.20, .22, .32), .28, .62), (.80, .13, (.07, .09, .12), .08, 0)):
        r = fbm(X, 2, 10, .48); r = (r - r.min()) / (r.max() - r.min()); top = b - amp * r ** 1.25; d = Y - top[None]; mask = np.clip(d * h / 1.5, 0, 1)
        sl = np.gradient(top) * w; n2 = np.stack([fbm((X * (1.7 + .2 * j) + .07 * j) % 1, 4, 10, .6) for j in range(12)]); ny = np.clip((Y - b + amp) / amp * 11, 0, 10.99); j0 = ny.astype(int)[:, 0]; ff = ny - j0[:, None]; tex = n2[j0] * (1 - ff) + n2[np.minimum(j0 + 1, 11)] * ff; tex = (tex - tex.mean()) / tex.std()
        lit = np.clip(.5 - .45 * np.tanh(sl[None] * .55) + tex * .20, 0, 1); alt = np.clip(1 - d / (amp * .75), 0, 1); sn = np.clip((alt - (1 - snow) + tex * .12) * 5, 0, 1)
        rock = np.array(base)[None, None] * (.55 + .7 * lit[..., None]); snowc = np.array([.34, .40, .60]) * (1 - lit[..., None]) + np.array([1.0, .66, .52]) * lit[..., None]; c = rock * (1 - sn[..., None]) + snowc * sn[..., None]; c = c * (1 - haze) + np.array([.72, .52, .52]) * haze; im = im * (1 - mask[..., None]) + c * mask[..., None]
    lk = Y[:, 0] > .83; im[lk] = np.array([.42, .36, .42]) * .75 + .25 * im[::-1][lk]; im[lk] *= (1 + .08 * rng.normal(0, 1, (lk.sum(), 1, 1)))
    return np.clip(im, 0, 1).astype(np.float32)
def lodge():
    s = ST if not PACK else 6; rimu, sch, tro = PACK == 'pk_rimu', PACK == 'pk_schist', PACK == 'pk_trophy'
    XL, XR, WT, YF = -2.36, 2.42, 1.92, -4.9
    tim = ('#3a1c0e', '#6a3419', '#94532b') if not sch else ('#3c342b', '#64584a', '#8a7a66'); wx = K.wood('lx', *tim, 'x', .42, .15, .22, knots=.35); wz = K.wood('lz', *tim, 'z', .44, .12, .22, knots=.35); wy = K.wood('ly', *tim, 'y', .5, .1, .22, knots=.35); dk = K.wood('ldk', '#1c0f08', '#331b0f', '#4d2a18', 'x', .4, .2, .15); dkz = K.wood('ldkz', '#1c0f08', '#331b0f', '#4d2a18', 'z', .4, .2, .15); dky = K.wood('ldky', '#1c0f08', '#331b0f', '#4d2a18', 'y', .4, .2, .15)
    iron = K.metal('irn', '#1d1c1b', .5); brass = K.metal('br', '#a9782f', .3); st = [K.stone('sa'), K.stone('sb', ('#3c3a38', '#5d5a55', '#7f7a70', '#8d7f66')), K.stone('sc', ('#51453a', '#79664e', '#9a8667', '#6a6660')), K.stone('sd', ('#33322f', '#4f4c46', '#6d675c', '#5a5148'))]
    world(bpy.context.scene, (.30, .36, .6), .05)
    # floor: wide boards
    floorboards(XL, XR, YF, 0, .17, K.wood('lfl', '#2c160b', '#4e2914', '#6e3d20', 'y', .30, .35, .2, knots=.3) if s < 4 else K.wood('lfl', '#2a130a', '#4a2412', '#6b391d', 'y', .20, .6, .16), 1.9)
    # back wall: schist behind the burner and the board, timber to the right
    SX = px2x(.535); schist(XL, SX, 0, WT, 0, st, dep=.06); boards_wall(SX, XR, 0, WT, .14, wz, 0, True, .004, .022); box(SX - .055, SX + .055, -.085, 0, 0, WT, dkz, .008)
    boards_wall(SX + .055, XR, 0, .55, .28, dkz, -.022, True, .006, .016) if s >= 4 else None; (box(SX + .055, XR, -.055, 0, .55, .585, dk, .005) if s >= 4 else None)
    # the great beam and the glazed gable over it: the Alps at dusk
    box(XL - .1, XR + .1, -.10, .10, WT, WT + .16, dk, .014); VY = 9.; k = (D + VY) / D; vi = K.picture('vista', np_image('vista', vista_lodge()), emit=1.15 if s < 7 else 1.25)
    vx0, vx1 = -4.6 * k * .62, 4.6 * k * .62; zc = 3.6; quad([(vx0 - .3, VY, zc + 2.85), (vx1 - .3, VY, zc + 2.85), (vx1 - .3, VY, zc - 2.05), (vx0 - .3, VY, zc - 2.05)], vi)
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
            v2 = K.picture('vista2', bpy.data.images['vista'], emit=1.0); mesh('v2', [(XR + 3, -7, -.9), (XR + 3, 4, -.9), (XR + 3, 4, 3.6), (XR + 3, -7, 3.6)], [(3, 2, 1, 0)], v2, uvs=[(1, 0), (.1, 0), (.1, 1), (1, 1)]); area((XR + .5, -1.4, 1.5), (0, -1.6, .2), 2.2, 70, (.62, .66, 1), 1.6, 110)
    # the burner: cast iron on a stone hearth, flue up through the roof
    bx = px2x(.31, .30); by = -.34; hw = .195; schist(bx - .30, bx + .30, 0, .13, -.62, st, (.03, .06), (.08, .2), .03, 9); box(bx - .31, bx + .31, -.65, 0, .13, .165, K.stone('hearth', ('#2b2a29', '#45423e', '#5a5650', '#3a3836'), .55), .008)
    for a in (-hw + .04, hw - .04):
        for b_ in (-.14, .14): cyl((bx + a, by + b_, .165), (bx + a * .9, by + b_ * .9, .29), .017, iron, 12, .022)
    bevel(box(bx - hw, bx + hw, by - .17, by + .17, .28, .76, iron, 0), .016, 3); box(bx - hw - .02, bx + hw + .02, by - .19, by + .19, .755, .785, iron, .008); cyl((bx, by, .78), (bx, by, 3.4), .058, iron, 30); lathe([(.058, 0), (.072, 0), (.072, .03), (.058, .03)], (bx, by, 1.35), iron, 30)
    fw, fz0, fz1 = .145, .36, .66; f = np.zeros((300, 300, 3), np.float32); Y, X = np.mgrid[0:1:300j, 0:1:300j]; rr = np.random.default_rng(5); fl = np.zeros((300, 300))
    for q in range(11): cx = rr.uniform(.12, .88); hh = rr.uniform(.35, .9); wd = rr.uniform(.05, .11); y = 1 - Y; sway = .05 * np.sin(y * 9 + q); fl = np.maximum(fl, np.clip(1 - np.abs(X - cx - sway * y) / (wd * np.clip(1 - y / hh, 0, 1) ** .7 + 1e-3), 0, 1) * (y < hh))
    y = 1 - Y; em = np.clip(1 - y / .16, 0, 1); f[..., 0] = np.clip(fl * 1.25 + em, 0, 1); f[..., 1] = np.clip(fl ** 1.6 * .78 + em * .32, 0, 1); f[..., 2] = np.clip(fl ** 4 * .5, 0, 1); f += np.array([.10, .025, .005]) * np.clip(1.1 - y, 0, 1)[..., None]
    quad([(bx - fw, by - .1735, fz1), (bx + fw, by - .1735, fz1), (bx + fw, by - .1735, fz0), (bx - fw, by - .1735, fz0)], K.picture('fire', np_image('fire', np.clip(f, 0, 1)), emit=7.5))
    for q in ((bx - fw - .02, bx + fw + .02, fz0 - .02, fz0), (bx - fw - .02, bx + fw + .02, fz1, fz1 + .02), (bx - fw - .02, bx - fw, fz0, fz1), (bx + fw, bx + fw + .02, fz0, fz1)): box(q[0], q[1], by - .19, by - .165, q[2], q[3], iron, .004)
    cyl((bx + fw + .04, by - .20, .47), (bx + fw + .04, by - .20, .56), .007, brass, 12); area((bx, by - .22, .50), (bx + .25, -2.6, .1), .28, 34, (1, .42, .12), .28, 150); point((bx + .1, by - .45, .32), 7, (1, .40, .10), .1)
    # logs
    if s >= 2:
        rr = random.Random(2); end = K.wood('end', '#8a6238', '#b08450', '#cfa66e', 'y', .8, 0, .15); lx = px2x(.215)
        for r in range(6 if s >= 3 else 3):
            for c in range(4 - (r % 2)): xx = lx - .2 + c * .115 + (r % 2) * .057; cyl((xx, -.34 + rr.uniform(-.03, .03), .055 + r * .098), (xx, -.06, .055 + r * .098), .054 * rr.uniform(.85, 1.02), end, 14)
    # console under the board, the phone on it
    cx0, cx1, cz = px2x(.385), px2x(.525), .60; box(cx0, cx1, -.27, -.03, cz - .045, cz, wx, .012)
    for x in (cx0 + .06, cx1 - .06): box(x - .03, x + .03, -.24, -.06, 0, cz - .045, wz, .006)
    phone_old(px2x(.43), cz, '#1c1a18', -.16); 
    if s >= 3: lantern(px2x(.495), -.15, cz, iron)
    # trophies
    lc = (1, .66, .34); rz = K.wood('cab', '#321408', '#562610', '#7d401d', 'z', .3, .4, .1)
    if s <= 3 and not PACK: open_shelves(dk if s > 1 else wx, iron, lc if s >= 3 else None, th=.045)
    elif s == 4: cabinet(wz, wz, None, lc)
    else: cabinet(rz, K.wood('cbl', '#1f0f07', '#331a0d', '#4a2815', 'z', .5), brass if s >= 6 else None, lc, doors=s >= 6, crown=s >= 7)
    fr = frames(dkz if s < 5 else brass, K.fabric('lin', '#3a352c', '#4a4438')); dartboard(K.wood('lsur', '#241008', '#42200f', '#623418', 'x', .35, .4), brass if s >= 5 else None)
    # lights
    spot((.1, -1.6, 2.35), (0, 0, py2z(.31)), 42, (1, .78, .54), 36, .8); spot((px2x(.61), -1.5, 2.3), (px2x(.613), 0, py2z(.29)), 24, (1, .78, .54), 30, .8)
    if s >= 5: antlers(.30, -1.15, 2.12, 3.4, 1.0 if s < 7 else 1.18)
    else: 
        for x in (-.55, .75): lantern_h(x, -.9, 2.0 if s > 2 else 2.05, 3.2, iron) if s >= 2 or x > 0 else None
    area((0, -3.2, 2.9), (0, -.8, .4), 2.0, 46 if s > 1 else 34, (1, .74, .50), 1.4)
    if s >= 2: rug({2: 'wool', 3: 'wool', 4: 'persian', 5: 'persian', 6: 'persian', 7: 'club'}[s] if not PACK else ('club' if rimu else 'wool' if sch else 'persian'))
    if s == 1: oche_line(K.plain('chalk', '#d8d0bd', .9))
    else: box(-.46, .46, -2.17, -2.11, 0, .035, dk if s < 6 else brass, .005)
    if s >= 4: armchair(px2x(.10, 1.0), -1.0, .7, '#5a2c15'); 
    if s >= 5 or tro:   # stag mount over the cards
        stag(px2x(.614), -.02, 1.63 if not PACK else 1.63, .0) if False else None
    if s >= 6: 
        pot = K.plain('pot', '#2b2a28', .6, bump=.3); gx = px2x(.955, .3); 
        plant(gx, -.35, pot)
    if s == 1:
        box(CX0 + .1, CX0 + .5, -.45, -.12, 0, .26, wx, .005); box(CX0 + .56, CX0 + .86, -.42, -.15, 0, .2, K.fabric('cb', '#8c6a42', '#a07c50', 1, 0), .004)
    pl = world_plinth(dkz, brass) if s >= 6 else None
    d0, d1 = px2x(.075), px2x(.17); boards_wall(d0, d1, .0, 1.55, .12, wz, -.07, True, .003, .03)
    for z in (.3, 1.2): box(d0 + .02, d1 - .06, -.115, -.10, z - .02, z + .02, iron, .003)
    for q in ((d0 - .07, d0, 0, 1.62), (d1, d1 + .07, 0, 1.62), (d0 - .09, d1 + .09, 1.55, 1.66)): box(q[0], q[1], -.13, 0, q[2], q[3], dkz if q[2] == 0 else dk, .008)
    return fr, pl, dict(phone=(.43, .50), exposure=.15)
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
        if k % 2 == 0: p = q(.80, .02); cyl((p[0], p[1], p[2] - .03), (p[0], p[1], p[2] + .05), .012, K.plain('candle', '#e9dfc6', .5), 14); sphere((p[0], p[1], p[2] + .075), .019, emis('cb', (1, .60, .26), 22), 14, (1, 1, 1.5)); lathe([(.032, .115), (.062, .035)], (p[0], p[1], p[2] + .01), K.plain('shd', '#e8c890', .8, trans=.35), 28); point((p[0], p[1], p[2] + .075), 9, (1, .66, .36), .03)
def plant(x, y, pot, h=.75, n=16, seed=3):
    lathe([(0, 0), (.09, 0), (.115, .22), (.105, .22), (.1, .19), (0, .19)], (x, y, 0), pot, 36); lf = K.plain('leaf', '#1d3a1c', .38, sheen=.2); rr = random.Random(seed)
    for k in range(n):
        t = rr.uniform(0, 6.28); L = h * rr.uniform(.6, 1); b_ = rr.uniform(.10, .30); wd = rr.uniform(.025, .05); v = []
        for j in range(9): u = j / 8; rad = b_ * u ** 1.4; z = .19 + L * u * (1 - .18 * u); ww = wd * math.sin(math.pi * min(1, .12 + u * .95)) ; v += [(x + math.cos(t) * rad - math.sin(t) * ww, y + math.sin(t) * rad + math.cos(t) * ww, z), (x + math.cos(t) * rad + math.sin(t) * ww, y + math.sin(t) * rad - math.cos(t) * ww, z)]
        mesh('lf', v, [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(8)], lf, True)

# ------------------------------------------------------------------ THE PENTHOUSE
def vista_city():
    """Auckland-ish at blue hour: harbour, lit towers, the big needle; soft because the lens throws it out of focus"""
    w, h = 2400, 1100; rng = np.random.default_rng(21); Y = np.linspace(0, 1, h)[:, None, None]; top, mid, hor = np.array([.035, .075, .20]), np.array([.13, .22, .47]), np.array([.86, .47, .40]); t = np.clip(Y / .72, 0, 1); im = np.repeat(np.where(t < .62, top + (mid - top) * (t / .62), mid + (hor - mid) * ((t - .62) / .38) ** 1.7), w, 1).astype(np.float32); H0 = int(h * .74)
    def bld(x, bw, bh, base, tone, lit, cw=9, ch=13):
        y0 = H0 + base - bh; y1 = H0 + base; x0, x1 = max(0, x), min(w, x + bw)
        if x1 <= x0: return
        g = np.linspace(1.25, .8, y1 - y0)[:, None, None]; im[y0:y1, x0:x1] = np.array(tone) * g; im[y0:y1, x0:x0 + max(2, bw // 14)] *= 1.5
        for yy in range(y0 + 8, y1 - 8, ch):
            run = rng.random() < .16
            for xx in range(x0 + 5, x1 - 6, cw):
                if rng.random() < (lit * (2.4 if run else 1)): c = np.array(((1, .80, .50), (1, .90, .72), (.78, .88, 1))[rng.integers(3)]) * rng.uniform(.45, 1.1); im[yy:yy + ch - 6, xx:xx + cw - 4] = np.clip(c, 0, 1)
    for k in range(120): bld(int(rng.uniform(-60, w)), int(rng.uniform(30, 90)), int(rng.uniform(40, 200)), 0, (.10, .13, .24), .16, 7, 10)
    for k in range(60): bld(int(rng.uniform(-60, w)), int(rng.uniform(50, 130)), int(rng.uniform(90, 430) * (1 if rng.random() < .5 else .6)), 20, (.06, .08, .15), .26)
    cx = 1050; 
    for (a, b_, hw) in ((H0, 330, 13), (330, 300, 46), (300, 268, 36), (268, 180, 8), (180, 70, 4)): im[b_:a, cx - hw:cx + hw] = np.array([.16, .16, .26])
    im[318:326, cx - 48:cx + 48] = (1, .74, .42); im[296:301, cx - 38:cx + 38] = (.3, .8, 1); im[330:H0:26, cx - 6:cx + 6] = (.55, .5, .8); im[70:78, cx - 4:cx + 4] = (1, .2, .15)
    for k in range(26): bld(int(rng.uniform(-60, w)), int(rng.uniform(70, 170)), int(rng.uniform(60, 210)), 60, (.035, .045, .085), .30, 11, 15)
    wy = H0 + 60; ref = im[wy - (h - wy):wy][::-1]; g = np.linspace(.55, .22, h - wy)[:, None, None]; im[wy:] = ref * g + np.array([.02, .03, .07]); im[wy:] *= (1 + .3 * rng.normal(0, .5, (h - wy, 1, 1)))
    return np.clip(im, 0, 1).astype(np.float32)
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
    fl = K.marble('mfl', '#26252a', '#4a4650', .10, .7, .010, '#3a3840') if s >= 3 else K.concrete('pfl', '#4d4c4c', '#6f6d6b', .42, .22, .3)
    if gal: fl = K.marble('mfl', '#c9c4bb', '#8d8274', .12, .7, .010)
    n = 6; ts = .9
    for i in range(-3, 4):
        for j in range(0, 7): box(i * ts - ts / 2 + .001, i * ts + ts / 2 - .001, .9 - (j + 1) * ts + .001, .9 - j * ts - .001, -.03, 0, fl, .0008)
    if s >= 6:
        for x in (-.52, .52): box(x - .006, x + .006, -4.4, -.06, -.001, .0015, brass, 0)
    # the glass facade and the city behind it
    VY = 14.; ci = K.picture('city', np_image('city', vista_city()), emit=1.25 if s >= 1 else 1); quad([(-13.5, VY, 11.2), (10.5, VY, 11.2), (10.5, VY, .2), (-13.5, VY, .2)], ci)
    GY = 1.15; mesh('g', [(XL, GY, 0), (XR, GY, 0), (XR, GY, CE), (XL, GY, CE)], [(0, 1, 2, 3)], K.glass('fg', '#dfe8f2', 0))
    for x in (-2.5, -1.62, -.74, .14, 1.02, 1.90, 2.72): box(x - .022, x + .022, GY - .05, GY + .05, 0, CE, dkm, .004)
    box(XL, XR, GY - .05, GY + .05, 0, .07, dkm, .004); box(XL, XR, GY - .04, GY + .04, 2.30, 2.34, dkm, .004)
    area((0, GY - .05, 1.9), (0, -2, .5), 4.6, 42, (.40, .56, 1), 1.8)
    # ceiling: white plane, a slot of light, downlights
    ce = K.plain('ceil', '#d9d6d0' if not mid_ else '#17181c', .7); box(XL, XR, YF, .30, CE, CE + .05, ce, 0); box(XL, XR, .30, GY + .1, CE - .10, CE + .05, ce, 0)
    if s >= 2: box(XL, XR, .27, .295, CE - .06, CE - .045, emis('cove', (1, .72, .44), 9), 0); area((0, .24, CE - .05), (0, -1.5, CE), 4.8, 16, (1, .74, .48), .05)
    for x in (-1.7, -.85, 0, .85, 1.7):
        for y in (-.62, -2.0): lathe([(.05, 0), (.04, .0), (.036, .012), (0, .012)], (x, y, CE - .001), emis('dl', (1, .84, .64), 10), 24); (spot((x, y, CE - .02), (x, y + .30, 0), 26 if s > 1 else 15, (1, .82, .62), 62, .7, .03) if y > -1 else spot((x, y, CE - .02), (x, y, 0), 16, (1, .82, .62), 60, .8, .03))
    for x, sg in ((XL, 1), (XR, -1)): box(x - .03, x + .03, YF, GY, 0, CE, K.plain('sw', '#6e6a66' if not mid_ else '#1b1c22', .6), 0) if sg > 0 else [box(x - .03, x + .03, y, y + .044, 0, CE, dkm, .003) for y in (-2.9, -2.0, -1.1, -.2, .7)]
    mesh('c2', [(XR + 9, -9, -1), (XR + 9, 9, -1), (XR + 9, 9, 9), (XR + 9, -9, 9)], [(3, 2, 1, 0)], K.picture('city2', bpy.data.images['city'], emit=1.2), uvs=[(1, 0), (0, 0), (0, 1), (1, 1)])
    # the monolith: a free-standing slab with the board, the cards and the cabinet
    slab = {1: K.concrete('plas', '#6c6863', '#8f8a83', .7), 2: K.concrete('plas', '#6c6863', '#8f8a83', .7)}.get(s) or K.marble('slab', '#19171a', '#c6a06a', .13, .9, .016, '#39332f')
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
    else: cabinet(wal if not mid_ else K.plain('lac', '#0e1118', .16, coat=.8), K.wood('cbp', '#1a0e08', '#2c190e', '#412718', 'z', .4, .2) if s < 7 else K.metal('bbk', '#6a4d22', .42), brass, lc, doors=s >= 6, crown=False)
    if s >= 7: box(CX0 - .06, CX1 + .06, -.31, 0, 1.805, 1.90, K.marble('crm', '#17161a', '#c6a06a', .1, 2), .004); box(CX0 - .063, CX1 + .063, -.314, -.306, 1.84, 1.852, brass, 0); box(CX0 - .07, CX1 + .07, -.33, 0, 0, .10, K.marble('crm2', '#17161a', '#c6a06a', .1, 2), .004)
    fr = frames(brs if s >= 2 else dkm, K.fabric('sil', '#1c1b1d', '#262428')); dartboard(K.plain('sur', '#0d0d0f', .28, coat=.6) if not gal else K.wood('surw', '#22130b', '#3b2314', '#5a3820', 'x', .3, .4), brass if s >= 2 else None)
    if s >= 4: x, z = px2x(BOARD[0]), py2z(BOARD[1]); lathe([(BOARD[2] * W * 1.02, .01), (BOARD[2] * W * 1.035, .01), (BOARD[2] * W * 1.035, .018), (BOARD[2] * W * 1.02, .018)], (x, 0, z), emis('halo', (1, .76, .48), 10), 96, 'y')
    # overhead
    tp = CE
    if s >= 3: ring_light(.35, -.95, 2.42, .40, tp, 22, brass, .10)
    if s >= 5: ring_light(-.28, -1.30, 2.62, .27, tp, 13, brass, -.12)
    if s >= 7: ring_light(1.02, -1.25, 2.70, .22, tp, 9, brass, .14)
    if s >= 4 and s < 9: rug({4: 'black', 5: 'black', 6: 'silk', 7: 'silk'}[s] if not PACK else ('blue' if mid_ else 'wool' if gal else 'club'))
    if s < 4: oche_line(K.plain('wl', '#e8e4da', .4) if s < 3 else brass)
    else: box(-.46, .46, -2.17, -2.12, 0, .022, brass, .003)
    if s == 1:
        cb = K.fabric('cbx', '#8c6a42', '#a07c50', 1, 0); box(CX0 + .05, CX0 + .48, -.55, -.16, 0, .34, cb, .004); box(CX0 + .10, CX0 + .42, -.50, -.2, .34, .56, cb, .004).rotation_euler = (0, 0, .15); box(CX0 + .56, CX0 + .92, -.48, -.18, 0, .26, cb, .004)
    if s >= 4: plant(px2x(.292, .25), -.28, K.plain('pp', '#17171a' if not gal else '#c8c2b6', .3, coat=.4), .95, 22, 6)
    if s >= 6: sofa(px2x(.10, .9), -.9)
    pl = world_plinth(K.marble('plm', '#17161a', '#c6a06a', .1, 2), brass) if s >= 6 else None
    return fr, pl, dict(phone=(.418, .49), exposure=.25 if s < 3 else .1)
def sofa(x, y):
    f = K.fabric('sofa', '#4b4742', '#5a554f'); 
    for q in ((-.75, .75, -.36, .36, .08, .26, .03), (-.75, .75, .20, .38, .24, .62, .06), (-.75, -.60, -.36, .38, .2, .48, .05), (.60, .75, -.36, .38, .2, .48, .05), (-.60, 0, -.36, .22, .26, .38, .045), (0, .60, -.36, .22, .26, .38, .045)): bevel(box(x + q[0], x + q[1], y + q[2], y + q[3], q[4], q[5], f, 0), q[6], 5)

# ------------------------------------------------------------------ go
if __name__ == '__main__':
    sc = reset(); camera(sc, WIDTH); fr, pl, o = {'shed': shed, 'lodge': lodge, 'penthouse': penthouse}[HOME](); finish(sc, SAMP, exposure=o['exposure'])
    nm = f'home_{HOME}_s{ST}' if not PACK else f'home_{PACK}'; sc.render.filepath = os.path.join(OUT, nm + '.png'); bpy.ops.render.render(write_still=True)
    from PIL import Image
    im = Image.open(sc.render.filepath).convert('RGB'); q = 82
    while True:
        im.save(os.path.join(OUT, nm + '.webp'), quality=q, method=6)
        if os.path.getsize(os.path.join(OUT, nm + '.webp')) <= 198000 or q < 40: break
        q -= 4
    os.remove(sc.render.filepath); im.resize((900, round(900 * im.height / im.width)), Image.LANCZOS).save(os.path.join(OUT, nm + '_look.jpg'), quality=86); print(nm, im.size, q, os.path.getsize(os.path.join(OUT, nm + '.webp')))
    I0, I1 = proj((CX0, -.03, 1.74)), proj((CX1, -.03, .22)); b = BOARD; R2 = AR
    geo = {'home': HOME, 'stage': WHAT, 'plate': [T, B], 'frames': fr, 'plinth': pl, 'slots': slots(), 'rows': rows(), 'inner': [round(v, 4) for v in (*I0, *I1)], 'board': [round(v, 4) for v in (b[0] - b[2], b[1] - b[2] / R2, b[0] + b[2], b[1] + b[2] / R2)], 'phone': o['phone']}
    json.dump(geo, open(os.path.join(OUT, nm + '.json'), 'w'), separators=(',', ':'))
