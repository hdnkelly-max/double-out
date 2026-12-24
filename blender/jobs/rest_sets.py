"""TOPS sets for the screens nobody else owns (branch look-rest, 24 Dec 2026).
  python jobs/rest_sets.py scene=<name>[,<name>] [px=<width>] [samples=192]
scenes  pick_<key> (six player models on the lit stand, the others behind)  pick_empty   mirror   wall   frame_<gold|silver|bronze>   bar   pen   parcel   vs
        mom_<kebab|telly|sugar|fridge|mow|cone>   link (1200x630)   icon   closed   drill_<doubles|scoring|rhythm|dbl9>
px = output width (default: the shipped width). Out: $OUT/<scene>.webp
Materials: lib/restkit.py (snapshot of the home kit). Figures: lib/castfig.py (snapshot of the cast studio), same skin, cloth and grade."""
import bpy, os, sys, math, random
import numpy as np
from mathutils import Vector
A = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); sys.argv = sys.argv[:1]
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'lib'))
import restkit as K, castfig as C
from restkit import box, cyl, lathe, tube, quad, sphere, wood, plain, emis, metal, fabric, area, spot, point, mesh, concrete, glass, picture
from castfig import D, aim, hand, curl, turn, rx, ry, rz, legs, roll_hand, thumb_over, wpos, SOFT, FIST, GRIP
OUT = os.environ.get('OUT', '/tmp/art/rest/bl'); os.makedirs(OUT, exist_ok=True)
SPP = int(A.get('samples', 256)); PX = int(A.get('px', 0)); random.seed(7)
SIZES = dict(pick=(1170, 1560), mirror=(1170, 1560), wall=(1170, 1700), frame=(420, 520), medal=(200, 200), bar=(1170, 1900), pen=(700, 260), parcel=(900, 760), vs=(1170, 1000), mom=(1170, 1060), link=(1200, 630), icon=(1024, 1024), closed=(1170, 1700), drill=(1170, 620))
CAP = dict(pick=190, mirror=170, wall=170, frame=60, medal=20, bar=210, pen=24, parcel=90, vs=120, mom=170, link=190, icon=400, closed=120, drill=95)
WARM, CREAM, NEUT, COOL = (1, .72, .46), (1, .86, .70), (1, .94, .87), (.62, .78, 1)

# ---------------------------------------------------------------- frame and light
def cam(loc, to, lens, focus=None, fstop=2.8, clear=False):
    sc = bpy.context.scene; c = bpy.data.cameras.new('cam'); o = K.link(bpy.data.objects.new('cam', c)); sc.camera = o; o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    c.lens = lens; c.sensor_width = 36; c.sensor_fit = 'VERTICAL' if False else 'AUTO'; c.clip_start = .01; c.clip_end = 200
    if focus is not None: c.dof.use_dof = True; c.dof.focus_distance = (Vector(focus) - Vector(loc)).length if hasattr(focus, '__len__') else focus; c.dof.aperture_fstop = fstop; c.dof.aperture_blades = 9
    return o

def render(name, clear=False, curve=None):
    base = name.split('_')[0]; w, h = SIZES[base]
    if PX: h = round(h * PX / w); w = PX
    sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; r.film_transparent = clear; r.resolution_x, r.resolution_y = w, h; r.resolution_percentage = 100
    r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '16'; sc.view_settings.view_transform = 'Standard'
    c = sc.cycles; c.device = 'CPU'; c.samples = SPP; c.use_adaptive_sampling = True; c.adaptive_threshold = .012; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'ACCURATE'
    c.max_bounces = 7; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.transmission_bounces = 5; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 6; c.caustics_reflective = False; c.caustics_refractive = False
    a = K.shoot(sc, os.path.join(OUT, '_' + name + '.exr')); from PIL import Image
    al = np.clip(a[..., 3:4], 0, 1); x = a[..., :3]
    if clear: x = np.where(al > .003, x / np.maximum(al, 1e-4), 0)
    lum = x.mean(-1); hi = np.percentile(x, 99.95)
    if not clear:      # a little lens glow from the practicals only, then the cast studio's filmic curve, vignette, fine grain
        g = np.maximum(x - 1.6, 0); g = np.minimum(g, 6); q = 4; gs = g[::q, ::q]; k = max(2, w // 60)
        def box1(z, r, ax):
            r = max(1, int(r)); z = np.moveaxis(z, ax, 0); p = np.concatenate([np.repeat(z[:1], r + 1, 0), z, np.repeat(z[-1:], r, 0)]); c_ = np.cumsum(p, 0, dtype=np.float64); return np.moveaxis(((c_[2 * r + 1:] - c_[:-2 * r - 1]) / (2 * r + 1)).astype(np.float32), 0, ax)
        def blur(z, rad):
            for _ in (0, 1): z = box1(box1(z, rad, 0), rad, 1)
            return z
        gl = blur(gs, k / q * 2) * .20 + blur(gs, k / q * 7) * .10; up = np.stack([np.asarray(Image.fromarray(gl[..., i].astype(np.float32), 'F').resize((w, h), Image.BICUBIC)) for i in range(3)], -1); x = x + up
    v = C.curve(x)
    if not clear:
        yy, xx = np.mgrid[0:h, 0:w]; d = np.hypot((xx - w / 2) / (w * .62), (yy - h / 2) / (h * .62)); v = v * (1 - .22 * np.clip(d - .55, 0, 1) ** 1.6)[..., None]; v = v + np.random.default_rng(3).normal(0, .0045, (h, w, 1)); blk = np.array([.043, .046, .053]); v = blk + np.clip(v, 0, 1) * (1 - blk)
    v = np.clip(v, 0, 1); p = os.path.join(OUT, name + '.webp')
    if base == 'icon': Image.fromarray(C.srgb8(v), 'RGB').save(os.path.join(OUT, name + '.png')); print('OUT', name, 'png'); return
    if base == 'link': Image.fromarray(C.srgb8(v), 'RGB').save(os.path.join(OUT, name + '.png'))
    if clear:
        Image.fromarray(np.dstack([C.srgb8(v), C.srgb8(al[..., 0])]), 'RGBA').save(p, quality=88, method=6, alpha_quality=88)
    else: K.save_webp(v, p, CAP[base] * 1024, 88)
    print('OUT', name, w, h, os.path.getsize(p) // 1024, 'KB', 'p99.95 %.2f' % hi, flush=True)

def black(name='blk', rough=.5): return plain(name, '#0c0c0e', rough)
def ring(c, r, tr, mat, seg=96, ts=14):      # torus facing -Y
    V, F = [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        for j in range(ts): b = 2 * math.pi * j / ts; q = r + tr * math.cos(b); V.append((q * math.cos(a), tr * math.sin(b), q * math.sin(a)))
    for i in range(seg):
        for j in range(ts): F.append((i * ts + j, ((i + 1) % seg) * ts + j, ((i + 1) % seg) * ts + (j + 1) % ts, i * ts + (j + 1) % ts))
    o = mesh('ring', V, F, mat, True); o.location = c; return o

def fig(key, kind=None, at=(0, 0, 0), face=0, fresh=False, custom=None, eyesfix=True):
    F = C.load(key, fresh=fresh); C.pose(F, 'bust' if custom else kind)
    if custom:
        for o in F.darts: bpy.data.objects.remove(o)
        F.darts = []
        for pb in F.arm.pose.bones: s = pb.scale.copy(); pb.matrix_basis = C.Matrix(); pb.scale = s
        F.root.rotation_euler = (0, 0, 0); C.up(); custom(F); ground(F)
    r0 = F.root.rotation_euler.z; L0 = F.root.location.copy(); a = math.radians(face)
    ds = [(o, F.root.matrix_world.inverted() @ o.matrix_world) for o in F.darts]
    F.root.location = Vector(at) + Vector((0, 0, L0.z)); F.root.rotation_euler.z = r0 + a; C.up()
    for o, m in ds: o.matrix_world = F.root.matrix_world @ m
    C.up(); dg = bpy.context.evaluated_depsgraph_get(); dg.update(); C.eyes(F, dg); return F

def ground(F):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); z = min((o.matrix_world @ v.co).z for o in F.meshes for v in o.evaluated_get(dg).data.vertices); F.root.location.z -= z; C.up()

# ---------------------------------------------------------------- the stand
TEAM = ['hayden', 'tmatt', 'taroha', 'tgraham', 'ttane', 'tpriya']
def stand(x, y, r=.56, plate=True):
    wal = wood('walnut', '#1c0f08', '#3a2213', '#5c3a22', 'x', .34, .5, .1, 1.6, .15); br = metal('brass', '#b98a3e', .22, .2); fe = plain('felt', '#101113', .95, sheen=.35, bump=.25, bscale=420)
    lathe([(0, 0), (r + .10, 0), (r + .10, .012), (r + .085, .03), (r + .085, .075), (r + .07, .088), (0, .088)], (x, y, 0), wal, 96); lathe([(r + .058, .088), (r + .062, .092), (r + .062, .108), (r + .055, .112)], (x, y, 0), br, 96)
    lathe([(0, .110), (r + .04, .110), (r + .045, .118), (r + .045, .158), (r + .03, .172), (r - .02, .176)], (x, y, 0), wal, 96); lathe([(0, .1765), (r - .02, .1765)], (x, y, 0), fe, 96)
    # a small brass plate on the front edge, two pins: every figure in the range has one
    if plate: box(x - .115, x + .115, y - r - .098, y - r - .088, .028, .078, metal('plate', '#c49a4c', .30, .3), .002); [sphere((x + s_ * .104, y - r - .098, .053), .0035, metal('pin', '#7a5a26', .35), 12) for s_ in (-1, 1)]
    return .1765

def led_(a=(1, .56, .26), b=(.84, .91, 1), s=1.05):
    m = bpy.data.materials.new('led'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
    mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 1; nt.links.new(tc.outputs['Object'], sx.inputs[0]); nt.links.new(sx.outputs[0], mr.inputs[0]); nt.links.new(mr.outputs[0], mx.inputs['Factor']); q = [i for i in mx.inputs if i.type == 'RGBA']; q[0].default_value = (*a, 1); q[1].default_value = (*b, 1); nt.links.new([i for i in mx.outputs if i.type == 'RGBA'][0], e.inputs[0]); e.inputs[1].default_value = s; nt.links.new(e.outputs[0], o.inputs[0]); return m
def stage(led=True):
    fl, nt, b = K._mat('floor'); b.inputs['Base Color'].default_value = (.007, .007, .008, 1); b.inputs['Specular IOR Level'].default_value = .32; v = K._map(nt, (1, 1, 1), False); n = K._noise(nt, v, 1.7, 9, .7); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .22; mr.inputs[4].default_value = .5; nt.links.new(n, mr.inputs[0]); nt.links.new(mr.outputs[0], b.inputs['Roughness'])
    quad([(-9, 6, 0), (9, 6, 0), (9, -9, 0), (-9, -9, 0)], fl); wall = plain('wall', '#1b1c20', .82, bump=.25, bscale=9); quad([(-9, 4.1, 7), (9, 4.1, 7), (9, 4.1, 0), (-9, 4.1, 0)], wall)
    # the board's ring light, two metres wide: the thing every darts player stands in front of
    hs = plain('housing', '#0d0d0f', .35, coat=.3); ring((0, 3.45, 1.52), 1.18, .075, hs); ring((0, 3.40, 1.52), 1.115, .012, led_()); point((-.9, 3.2, 1.7), 9, (1, .60, .30), .2); point((.9, 3.2, 1.7), 9, (.80, .88, 1), .2)
    for a in (90, 210, 330): t = math.radians(a); cyl((1.18 * math.cos(t), 3.45, 1.52 + 1.18 * math.sin(t)), (1.18 * math.cos(t), 4.1, 1.52 + 1.18 * math.sin(t)), .02, hs)

def pick(key):
    F = fig(key, 'hero', fresh=True) if key != 'empty' else None
    if key == 'empty': bpy.ops.wm.read_factory_settings(use_empty=True)
    K.world(bpy.context.scene, (.4, .5, .7), .015); stage(); h = stand(0, 0)
    if F:
        for o in [F.root] + F.darts: o.location.z += h
        C.up(); C.eyes(F, bpy.context.evaluated_depsgraph_get())
    i = TEAM.index(key) if key in TEAM else 0; spots = [(1.12, 1.35, 1), (-1.12, 1.35, -1), (1.02, 2.75, 2), (-1.02, 2.75, -2)]
    for x, y, d in spots:
        z = stand(x, y, .5); G = fig(TEAM[(i + d) % 6], 'hero', (x, y, z), -8 * d if abs(d) == 1 else -5 * d)
        spot((x * 1.25, y - .5, 3.3), (x, y, .9), 16, CREAM, 34, .8, .12); area((x * 1.5, y + .9, 2.1), (x, y, 1.2), .5, 11, COOL, 1.4)
    area((-1.7, -2.4, 2.9), (0, 0, 1.25), 1.3, 125, CREAM); area((.6, -3.4, .7), (0, 0, 1), 2.4, 9, (.9, .94, 1))
    area((-1.55, 1.2, 2.3), (0, 0, 1.25), .5, 62, COOL, 1.8); area((1.55, 1.2, 2.3), (0, 0, 1.25), .5, 95, WARM, 1.8); spot((0, .2, 4.4), (0, 0, 0), 120, CREAM, 30, .5, .1)
    cam((0, -7.6, 1.42), (0, 0, 1.03), 88, (0, -.12, 1.3), 1.6)

# ---------------------------------------------------------------- the changing room mirror
def shirtshape(x, y, z, col, trim, w=.46):
    f = fabric('jersey' + col, col, None, 1, .3); t = fabric('trim' + trim, trim); n = 26
    out = [(-.10, 0), (-.23, -.05), (-.36, -.22), (-.27, -.29), (-.215, -.22), (-.22, -.72), (.22, -.72), (.215, -.22), (.27, -.29), (.36, -.22), (.23, -.05), (.10, 0), (.06, -.05), (-.06, -.05)]
    V = [(a * w / .46, yy + .012 * math.sin(a * 40), b * w / .46) for yy in (-.035, .035) for a, b in out]; m = len(out); Fc = [tuple(range(m)), tuple(range(2 * m - 1, m - 1, -1))] + [(i, m + i, m + (i + 1) % m, (i + 1) % m) for i in range(m)]
    o = mesh('shirt', V, Fc, f); K.bevel(o, .016, 4); o.location = (x, y, z); st = metal('hook', '#9a9a9c', .3); tube([(x - .13, y, z - .015), (x, y, z + .05), (x + .13, y, z - .015)], .006, st); tube([(x, y, z + .05), (x + .01, y, z + .10), (x - .015, y, z + .115)], .004, st); return o
def mirror():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; K.world(sc, (.5, .55, .7), .02)
    pan = wood('panel', '#16211c', '#1f3029', '#2a4138', 'z', .5, .2, .10, .8, .25); y0 = 1.0
    for i in range(26): box(-2.6 + i * .2, -2.405 + i * .2, y0, y0 + .03, 0, 3.4, pan, .006)
    fr = wood('frame', '#120a06', '#2a180d', '#4a2d19', 'z', .35, .4, .05); W, Z0, Z1 = .66, .62, 2.36; b = .085
    for x in (-W - b, W): box(x, x + b, y0 - .07, y0, Z0 - b, Z1 + b, fr, .012)
    frx = wood('framex', '#120a06', '#2a180d', '#4a2d19', 'x', .35, .4, .05)
    for z in (Z0 - b, Z1): box(-W, W, y0 - .07, y0, z, z + b, frx, .012)
    gl = plain('silver', '#e9ecee', .015, 1); quad([(-W, y0 - .02, Z1), (W, y0 - .02, Z1), (W, y0 - .02, Z0), (-W, y0 - .02, Z0)], gl)
    bulb = emis('bulb', (1, .78, .52), 26); cup = metal('cup', '#b98a3e', .25)
    for i in range(6):
        z = Z0 + .12 + i * (Z1 - Z0 - .24) / 5
        for x in (-W - b / 2, W + b / 2): cyl((x, y0 - .07, z), (x, y0 - .10, z), .026, cup); sphere((x, y0 - .135, z), .040, bulb); point((x, y0 - .22, z), 2.6, (1, .76, .50), .04)
    # what the glass sees: a rail of shirts and lockers, soft
    lk = K.painted('locker', '#26343d', '#7c8790', .3, .42)
    for i in range(9): box(-2.2 + i * .5, -1.72 + i * .5, -6.6, -6.15, .1, 2.15, lk, .01); [box(-2.13 + i * .5, -1.79 + i * .5, -6.145, -6.14, 1.75 + j * .06, 1.775 + j * .06, black(), 0) for j in range(4)]
    cyl((-3.2, -4.7, 2.06), (3.2, -4.7, 2.06), .018, metal('rail', '#88898c', .28)); cols = [('#7a1a20', '#f4f0e8'), ('#18283f', '#e8b84a'), ('#1f4a35', '#f4f0e8'), ('#202126', '#e2232a'), ('#c9b98f', '#1a1a1c'), ('#3b2352', '#f4f0e8')]
    for i in range(12): x = -2.6 + i * .47; (abs(x) > .28) and shirtshape(x, -4.7, 1.95, *cols[i % 6]).rotation_euler.__setitem__(2, math.radians(52 + random.uniform(-16, 16)))
    for x in (-1.5, 1.5): area((x, -4.0, 3.1), (x, -4.9, 1.2), .7, 60, WARM)
    quad([(-6, 1, 0), (6, 1, 0), (6, -8, 0), (-6, -8, 0)], wood('boards', '#1a100a', '#35210f', '#523518', 'y', .42, .3, .2, .5)); quad([(-6, -6.7, 4), (6, -6.7, 4), (6, -6.7, 0), (-6, -6.7, 0)], plain('back', '#20262a', .8))
    # the shelf: hats, glasses, a dart case, tape
    sh = wood('shelf', '#1a0e07', '#3b2314', '#5e3c22', 'x', .32, .5, .05); box(-1.3, 1.3, y0 - .34, y0, .44, .49, sh, .008); top = .49
    def cap(x, y, z, col, r=.105, a=0):
        m = fabric('cap' + col, col); prof = [(r * math.cos(t) * (1 if t < 1.2 else 1), .115 * math.sin(t)) for t in np.linspace(0, math.pi / 2, 12)]; o = lathe(prof, (x, y, z), m, 40); o.scale = (1, 1.12, 1); n = 16; V, Fc = [], []
        for k in range(n + 1): t = math.pi * (k / n); V += [(r * .98 * math.cos(t), -r * 1.05 * math.sin(t), .006), (r * 1.02 * math.cos(t), -(r * 1.05 + .085) * math.sin(t), -.004 + .010 * abs(math.cos(t)))]
        for k in range(n): Fc.append((2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1))
        q = mesh('peak', V, Fc, m); so = q.modifiers.new('s', 'SOLIDIFY'); so.thickness = .006; q.location = (x, y, z); q.rotation_euler = o.rotation_euler = (0, 0, math.radians(a)); sphere((x, y, z + .114), .007, m)
    cap(-.86, y0 - .18, top + .006, '#8d1b20', a=24); cap(-.55, y0 - .22, top + .006, '#1b1c20', a=-14)
    lens = plain('lens', '#0b0c0e', .06, coat=1); wire = metal('wire', '#c9a14a', .2)
    for s in (-1, 1): e = ring((.36 + s * .034, y0 - .26, top + .032), .027, .003, wire, 40, 8); lathe([(0, 0), (.026, 0)], (.36 + s * .034, y0 - .26, top + .032), lens, 32, 'y')
    tube([(.353, y0 - .26, top + .04), (.36, y0 - .262, top + .045), (.367, y0 - .26, top + .04)], .0022, wire); [tube([(.36 + s * .061, y0 - .26, top + .038), (.36 + s * .064, y0 - .17, top + .038), (.36 + s * .062, y0 - .13, top + .024)], .002, wire) for s in (-1, 1)]
    cs = plain('case', '#17181b', .55, bump=.3, bscale=300); box(.62, .86, y0 - .27, y0 - .13, top, top + .045, cs, .012); me = C.dart_mesh()
    for i in range(3): o = bpy.data.objects.new('d%d' % i, me); K.link(o); o.scale = (1.6,) * 3; o.location = (.62 + i * .012, y0 - .30 + i * .022 - .02, top + .012); o.rotation_euler = (0, math.radians(90), math.radians(4 + 5 * i))
    tw = fabric('towel', '#c9c4b8', '#b4ae9f', 1, .8); box(.98, 1.24, y0 - .29, y0 - .08, top, top + .05, tw, .022); box(.99, 1.23, y0 - .28, y0 - .09, top + .05, top + .095, tw, .022)
    area((-1.6, -1.5, 2.8), (0, y0, 1.1), 1.0, 16, CREAM)
    cam((0, -3.55, 1.50), (0, y0, 1.40), 62, (0, y0 - .1, 1.5), 3.2)

# ---------------------------------------------------------------- hall of fame wall and frames
def wall():
    bpy.ops.wm.read_factory_settings(use_empty=True); K.world(bpy.context.scene, (.6, .6, .7), .03); oak = [wood('oak%d' % i, '#221108', '#432614', '#653f23', 'z', .52, .08, .22, 1.6, .2, .3) for i in range(2)]; rl = wood('rail', '#1d0f07', '#3d2312', '#5f3c20', 'x', .34, .5, .05)
    for i in range(12): box(-1.8 + i * .3, -1.504 + i * .3, 1, 1.04, 0, 4, oak[i % 2], .006)
    box(-2, 2, .95, 1.0, 3.42, 3.52, rl, .015); box(-2, 2, .97, 1.0, 1.02, 1.09, rl, .012); box(-2, 2, .955, 1.0, .02, .16, rl, .015)
    br = metal('brass', '#b98a3e', .2, .2)
    for x in (-.62, 0, .62):
        tube([(x, 1.0, 3.30), (x, .84, 3.36), (x, .74, 3.28)], .010, br); cyl((x - .13, .73, 3.27), (x + .13, .73, 3.27), .030, br); area((x, .72, 3.235), (x, 1.04, 2.2), .26, 8.5, (1, .74, .46), .05, 130); lathe([(0, 0), (.035, .002), (.035, .012), (.0, .014)], (x, 1.0, 3.30), br, 32, 'y')
    area((-1.6, -2.4, 4.0), (0, 1, 1.7), 1.4, 60, CREAM); cam((0, -3.9, 2.05), (0, 1, 2.05), 62)

def patina(m, col):      # dark in the grooves, bright on the edges
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .014; ao.samples = 8; base = tuple(b.inputs['Base Color'].default_value)[:3]; n = K._noise(nt, K._map(nt, (1, 1, 1), False), 22, 8, .7); c = K._ramp(nt, ao.outputs['AO'], [(.45, '#000000'), (.95, '#ffffff')]); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; q = [i for i in mx.inputs if i.type == 'RGBA']; q[0].default_value = (*K.lin(col), 1); q[1].default_value = (*base, 1); nt.links.new(c, mx.inputs['Factor']); nt.links.new([i for i in mx.outputs if i.type == 'RGBA'][0], b.inputs['Base Color']); K._bump(nt, b, n, .18, .0008)
def frame(kind):
    bpy.ops.wm.read_factory_settings(use_empty=True); K.world(bpy.context.scene, (.6, .68, .8), .25)
    m = dict(gold=metal('g', '#a87c46', .30, .35), silver=metal('s', '#aeb2b8', .28, .3), bronze=metal('b', '#6e4630', .38, .35))[kind]; patina(m, dict(gold='#3a2010', silver='#1d1f23', bronze='#1f120b')[kind]); W, H = .355, .455; prof = [(0, 0), (.0, .020), (.006, .030), (.018, .034), (.026, .026), (.034, .028), (.042, .022), (.050, .010), (.054, .006), (.054, 0)]   # in from the outer edge, height off the wall
    P = []; n = len(prof)
    for sx, sz in ((-1, 1), (1, 1), (1, -1), (-1, -1)): P += [(sx * (W / 2 - i), -h, sz * (H / 2 - i)) for i, h in prof]
    Fc = [(c * n + j, ((c + 1) % 4) * n + j, ((c + 1) % 4) * n + j + 1, c * n + j + 1) for c in range(4) for j in range(n - 1)]; o = mesh('f', P, Fc, m); K.bevel(o, .0012, 2)
    pl = metal('plate', '#c49a4c', .26, .35); box(-.075, .075, -.030, -.024, -H / 2 + .008, -H / 2 + .040, pl, .003)
    area((-.7, -1.2, 1.1), (0, 0, 0), .5, 16, CREAM); area((.0, -.4, 1.2), (0, 0, 0), .4, 7, WARM); area((.9, -.7, -.2), (0, 0, 0), .4, 4, COOL)
    c = cam((0, -3, 0), (0, 0, 0), 85); c.data.type = 'ORTHO'; c.data.ortho_scale = .47 if True else 1

def medal(kind):
    """the medal an achievement is struck on: a milled edge, a ring of dots, a dished middle for the icon"""
    bpy.ops.wm.read_factory_settings(use_empty=True); K.world(bpy.context.scene, (.6, .68, .8), .25); m = dict(gold=metal('g', '#d0a04a', .26, .3), silver=metal('s', '#c8ccd2', .24, .25), bronze=metal('b', '#96603a', .34, .3), black=metal('k', '#3c3f46', .34, .3))[kind]
    lathe([(0, .030), (.60, .030), (.66, .036), (.70, .062), (.74, .072), (.90, .072), (.96, .060), (.985, .030), (.985, -.03), (0, -.03)], (0, 0, 0), m, 120, 'y')
    for i in range(72): a = 2 * math.pi * i / 72; sphere((.82 * math.cos(a), -.072, .82 * math.sin(a)), .016, m, 10)
    for i in range(140): a = 2 * math.pi * i / 140; cyl((.985 * math.cos(a), -.028, .985 * math.sin(a)), (.985 * math.cos(a), .03, .985 * math.sin(a)), .010, m, 6)
    area((-2.6, -3.2, 3.2), (0, 0, 0), 1.4, 260, CREAM); area((.4, -3, 2.6), (0, 0, 0), .6, 40, NEUT); area((2.8, -1.6, -.6), (0, 0, 0), 1.0, 70, COOL); c = cam((0, -8, 0), (0, 0, 0), 85); c.data.type = 'ORTHO'; c.data.ortho_scale = 2.06

# ---------------------------------------------------------------- the bar top, seen from above: the paper, the contract and the cards all lie on it
def bar():
    bpy.ops.wm.read_factory_settings(use_empty=True); K.world(bpy.context.scene, (.55, .62, .8), .03); random.seed(3)
    m = wood('bar', '#1b0d06', '#3d2110', '#633b1e', 'y', .46, .16, .16, 1.7, .22, .35)
    for i in range(9): box(-1.0 + i * .222, -.783 + i * .222, -2, 2, -.04, 0, m, .004)
    def wet(x, y, r, k):      # rings from wet glasses, worn into the varnish
        w = plain('wet%d' % k, '#120a05', .10, coat=.6); lathe([(r - .0035, .0002), (r - .002, .0007), (r + .002, .0007), (r + .0035, .0002)], (x, y, 0), w, 90)
    wet(.30, .60, .041, 0); wet(.335, .565, .041, 1); wet(-.36, -.63, .038, 2)
    beer = plain('beer', '#b8651a', .02, trans=1, ior=1.34); gl = plain('gls', '#ffffff', .02, trans=1, ior=1.45); hd = plain('head', '#f1e4c6', .7, bump=.5, bscale=120); g = (.345, .70)
    lathe([(.033, 0), (.034, .008), (.043, .15), (.0445, .152), (.036, .006), (0, .006)], (*g, 0), gl, 64); lathe([(0, .008), (.0345, .008), (.0405, .115), (0, .115)], (*g, 0), beer, 64); lathe([(0, .128), (.034, .127), (.0405, .120), (.0405, .115), (0, .115)], (*g, 0), hd, 64)
    mt = plain('mat', '#8f1a20', .8, bump=.1); box(-.42, -.325, .60, .695, 0, .0016, mt, .0005, (0, 0, .3)); box(-.405, -.34, .615, .68, .0014, .0018, plain('mat2', '#e8ddc4', .8), 0, (0, 0, .3))
    me = C.dart_mesh()
    for i, (x, y, a) in enumerate(((-.33, -.70, 38), (-.295, -.735, 52), (.36, -.74, 118))): o = bpy.data.objects.new('d%d' % i, me); K.link(o); o.scale = (1.0,) * 3; o.location = (x, y, .0205); o.rotation_euler = (0, math.radians(94), math.radians(a))
    area((-1.7, 1.5, 1.15), (0, .15, 0), .55, 46, CREAM); area((1.8, .2, 1.3), (0, -.2, 0), 1.0, 8, COOL); area((-.3, 2.3, .9), (0, .5, 0), .5, 14, WARM)
    c = cam((0, 0, 4), (0, 0, 0), 85); c.data.type = 'ORTHO'; c.data.ortho_scale = 1.62; c.rotation_euler = (0, 0, 0)

def pen():
    bpy.ops.wm.read_factory_settings(use_empty=True); K.world(bpy.context.scene, (.6, .68, .8), .2); b = plain('barrel', '#111114', .12, coat=1); g = metal('trim', '#d0a04a', .18, .1); s = metal('nib', '#d8dade', .16, .1)
    L = [(0, 0, s), (.0007, .001, s), (.0028, .012, s), (.0042, .016, g), (.0046, .020, b), (.0056, .045, b), (.0060, .070, b), (.0064, .0702, g), (.0064, .074, g), (.0062, .0742, b), (.0060, .120, b), (.0048, .134, b), (.0046, .1342, g), (.0040, .139, g), (0, .140, g)]
    for i in range(len(L) - 1): lathe([(L[i][0], L[i][1]), (L[i + 1][0], L[i + 1][1])], (0, 0, 0), L[i + 1][2], 48)
    tube([(0, -.0062, .131), (0, -.0088, .126), (0, -.0084, .098), (0, -.0068, .094)], .0011, g)
    for o in [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE')]: o.rotation_euler = (0, math.radians(90), 0); o.location.x -= .07; o.location.z = .0066
    f = quad([(-.4, .4, 0), (.4, .4, 0), (.4, -.4, 0), (-.4, -.4, 0)], plain('sh', '#888888', .8)); f.is_shadow_catcher = True
    area((-.3, .35, .4), (0, 0, 0), .10, 2.4, CREAM); area((.3, .1, .4), (0, 0, 0), .3, .5, COOL); c = cam((0, 0, 1), (0, 0, 0), 85); c.data.type = 'ORTHO'; c.data.ortho_scale = .165; c.rotation_euler = (0, 0, 0)

def parcel(opened=False):
    bpy.ops.wm.read_factory_settings(use_empty=True); K.world(bpy.context.scene, (.55, .62, .8), .06); cb = plain('card', '#a87a4a', .86, bump=.25, bscale=90); tp = plain('tape', '#c79b62', .22, coat=.6); lb = plain('label', '#efe8da', .7)
    W, Dp, H = .42, .30, .24; t = .006
    if opened:
        for a in ((-W / 2, W / 2, -Dp / 2, -Dp / 2 + t), (-W / 2, W / 2, Dp / 2 - t, Dp / 2), (-W / 2, -W / 2 + t, -Dp / 2, Dp / 2), (W / 2 - t, W / 2, -Dp / 2, Dp / 2)): box(*a, 0, H, cb, .001)
        box(-W / 2, W / 2, -Dp / 2, Dp / 2, 0, t, cb, .001)
        L = .146; hinge = lambda a_, b_, out, deg: quad([a_, b_, tuple(Vector(b_) + (Vector(out) * math.cos(math.radians(deg)) + Vector((0, 0, math.sin(math.radians(deg))))) * L), tuple(Vector(a_) + (Vector(out) * math.cos(math.radians(deg)) + Vector((0, 0, math.sin(math.radians(deg))))) * L)], cb)
        w_, d_ = W / 2, Dp / 2; fl = [hinge((-w_, -d_, H), (w_, -d_, H), (0, -1, 0), -38), hinge((w_, d_, H), (-w_, d_, H), (0, 1, 0), 64), hinge((-w_, d_, H), (-w_, -d_, H), (-1, 0, 0), 22), hinge((w_, -d_, H), (w_, d_, H), (1, 0, 0), 38)]
        for f_ in fl: so = f_.modifiers.new('s', 'SOLIDIFY'); so.thickness = .005; so.offset = 0
        tw = plain('tissue', '#f1ede4', .9, bump=.9, bscale=30); sphere((0, 0, H - .05), .19, tw, 40, (1, .7, .32)); point((0, 0, H + .02), 1.6, (1, .82, .55), .1)
    else:
        box(-W / 2, W / 2, -Dp / 2, Dp / 2, 0, H, cb, .004); box(-W / 2 - .001, W / 2 + .001, -.026, .026, H - .0005, H + .0012, tp, 0); box(-.026, .026, -Dp / 2 - .0012, -Dp / 2 + .001, H - .07, H, tp, 0)
    box(-.11, .11, -Dp / 2 - .0016, -Dp / 2 + .001, .035, .150, lb, 0)
    f = quad([(-3, 3, 0), (3, 3, 0), (3, -3, 0), (-3, -3, 0)], plain('sh', '#888888', .8)); f.is_shadow_catcher = True
    area((-1.1, -1.0, 1.3), (0, 0, .1), .5, 24, CREAM); area((1.1, .7, .9), (0, 0, .1), .5, 20, COOL); area((.2, -1.6, .4), (0, 0, .1), 1, 3, NEUT); cam((-.30, -1.75, .86), (0, 0, .125), 85)

# ---------------------------------------------------------------- two men, one oche
def vs():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; K.world(sc, (.4, .5, .7), .02); quad([(-6, 5, 0), (6, 5, 0), (6, -5, 0), (-6, -5, 0)], fabric('carpet', '#16171b', '#0f1013', .5, .4))
    n = 220; V = [((-3.4 + 6.8 * i / n), 2.6 + .085 * math.sin(i * .62) + .03 * math.sin(i * .23), z) for z in (3.8, 0) for i in range(n + 1)]; mesh('drape', V, [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], fabric('velvet', '#1c1c21', '#121216', .6, 1.), True)
    st = plain('oche', '#e8e2d4', .5); box(-.62, .62, -.30, -.262, 0, .038, wood('ochew', '#3a2413', '#6d4526', '#9a6a3c', 'x', .4, .3), .006); hs = plain('housing', '#0d0d0f', .35)
    ring((0, 2.3, 1.62), .37, .028, hs); ring((0, 2.27, 1.62), .345, .009, emis('led', (1, .84, .64), 7)); area((0, 1.75, 1.95), (0, 2.31, 1.62), .25, 5, CREAM); board((0, 2.31, 1.62))
    spot((-2.6, .6, 3.4), (-1.0, 1.6, .4), 210, (1, .16, .12), 46, .8, .1); area((-2.2, .2, 3.2), (-1.2, 2.5, 1.4), .6, 42, (1, .20, .15)); area((2.2, .2, 3.2), (1.2, 2.5, 1.4), .6, 42, (.45, .66, 1)); spot((2.6, .6, 3.4), (1.0, 1.6, .4), 160, (.45, .66, 1), 46, .8, .1); spot((0, -1, 3.8), (0, 0, 0), 60, CREAM, 44, .9, .1)
    cam((0, -5.4, 1.25), (0, 0, 1.12), 62, (0, .3, 1.2), 2.2)

# ---------------------------------------------------------------- the boys are round: six rooms, one culprit each
def lounge(night=False, warm=1.):
    sc = bpy.context.scene; K.world(sc, (.35, .45, .7), .03); quad([(-5, 3, 0), (5, 3, 0), (5, -.92, 0), (-5, -.92, 0)], wood('boards', '#1d1009', '#3f2614', '#643f22', 'x', .4, .3, .2, .5))
    slab(); w = K.painted('wallp', '#35443b', '#2c382f', .1, .8); quad([(-5, 2, 3.2), (5, 2, 3.2), (5, 2, 0), (-5, 2, 0)], w); box(-5, 5, 1.96, 2, 0, .13, K.painted('skirt', '#d6cfbf', '#8b7a5c', .2), .01)
def slab(y=-.92, w=2.6, grass=False):
    wl = wood('base', '#1c0f08', '#3f2414', '#64402a', 'x', .32, .55, .06, .9, .15); box(-w, w, y - .10, y + .02, -.20, -.012 if not grass else -.004, wl, .018); box(-w, w, y - .125, y - .02, -.235, -.16, wl, .022)
    box(-.17, .17, y - .108, y - .098, -.125, -.065, metal('plate', '#c49a4c', .28, .3), .003); [sphere((s * .155, y - .108, -.095), .005, metal('pin', '#7a5a26', .35), 12) for s in (-1, 1)]; quad([(-9, y - .10, -.235), (9, y - .10, -.235), (9, -9, -.235), (-9, -9, -.235)], plain('table', '#0c0b0b', .35))
def picframe(x, z, w, h, col, y=1.985):
    fr = wood('pf%s' % col, '#120a06', '#2a180d', '#4a2d19', 'x', .4, .3, .1); [box(a, b, y - .025, y, c, d, fr, .004) for a, b, c, d in ((x - w / 2, x + w / 2, z + h / 2 - .025, z + h / 2), (x - w / 2, x + w / 2, z - h / 2, z - h / 2 + .025), (x - w / 2, x - w / 2 + .025, z - h / 2, z + h / 2), (x + w / 2 - .025, x + w / 2, z - h / 2, z + h / 2))]; box(x - w / 2 + .02, x + w / 2 - .02, y - .008, y - .002, z - h / 2 + .02, z + h / 2 - .02, plain('mount' + col, '#ded6c4', .8), 0); box(x - w / 2 + .06, x + w / 2 - .06, y - .012, y - .006, z - h / 2 + .06, z + h / 2 - .06, plain('pic' + col, col, .5, coat=.5), 0)
def lamp(x, y, z, p=26, col=WARM):
    br = metal('lbr', '#9a7436', .3); cyl((x, y, 0), (x, y, z - .1), .012, br); lathe([(0, 0), (.14, 0), (.14, .015), (.02, .03)], (x, y, 0), br, 40); sh, nt, b = K._mat('shade'); b.inputs['Base Color'].default_value = (.80, .55, .30, 1); b.inputs['Transmission Weight'].default_value = 0; b.inputs['Emission Color'].default_value = (1, .62, .30, 1); b.inputs['Emission Strength'].default_value = 1.7
    lathe([(.12, .26), (.19, 0)], (x, y, z - .12), sh, 48); point((x, y, z), p, col, .05)
def key(k=1., x=-1.6, col=CREAM): area((x, -2.3, 2.6), (0, 0, 1.2), 1.2, 95 * k, col); area((.7, -3.2, .8), (0, 0, 1), 2.2, 8 * k, (.9, .94, 1))
def hugs(F):      # both arms wrapped round something on the chest
    legs(F, ((-.08, -1, .0), (-.03, -1, -.04)), ((.12, -1, .05), (.06, -1, -.05)));
    for s, k in (('Right', -1), ('Left', 1)): aim(F, s + 'Arm', s + 'ForeArm', D(k * .34, -.86, .34)); aim(F, s + 'ForeArm', s + 'Hand', D(-k * .74, .42 if s == 'Right' else .16, .56)); hand(F, s, D(-k * .9, .30, .12)); roll_hand(F, s, D(0, 1., .1)); curl(F, s, SOFT)
    turn(F, 'Neck', ry(4)); turn(F, 'Head', ry(9) @ rx(-5))
def shrug(F):
    legs(F, ((-.12, -1, .03), (-.05, -1, -.04)), ((.15, -1, .06), (.08, -1, -.05)))
    for s, k in (('Right', -1), ('Left', 1)): aim(F, s + 'Arm', s + 'ForeArm', D(k * .44, -.88, .10)); aim(F, s + 'ForeArm', s + 'Hand', D(k * .74, .28, .62)); hand(F, s, D(k * .85, .12, .50)); roll_hand(F, s, D(0, .2, -1.), .5); curl(F, s, dict(Index=(8, 14, 8), Middle=(12, 16, 10), Ring=(16, 20, 12), Pinky=(20, 24, 14)))
    turn(F, 'Neck', ry(-3)); turn(F, 'Head', ry(-7) @ rx(2))
def proud(F):
    legs(F, ((-.17, -1, .03), (-.08, -1, -.04)), ((.18, -1, .04), (.09, -1, -.05)))
    for s, k in (('Right', -1), ('Left', 1)): aim(F, s + 'Arm', s + 'ForeArm', D(k * 1., .34, .10)); aim(F, s + 'ForeArm', s + 'Hand', D(k * .42, 1., .18)); hand(F, s, D(k * .22, 1., .16)); roll_hand(F, s, D(-k, .2, .25)); curl(F, s, FIST); thumb_over(F, s)
    turn(F, 'Head', rx(5) @ rz(5))
def hold(F):      # one hand up at the mouth, the other arm down
    legs(F, ((-.10, -1, .03), (-.03, -1, -.04)), ((.14, -1, .06), (.07, -1, -.05))); aim(F, 'RightArm', 'RightForeArm', D(-.46, -.74, .52)); aim(F, 'RightForeArm', 'RightHand', D(.30, .86, .52)); hand(F, 'Right', D(.45, .80, .30)); roll_hand(F, 'Right', D(.6, .1, .6)); curl(F, 'Right', dict(Index=(48, 60, 34), Middle=(52, 62, 36), Ring=(56, 64, 38), Pinky=(60, 66, 40)))
    aim(F, 'LeftArm', 'LeftForeArm', D(.50, -.80, .20)); aim(F, 'LeftForeArm', 'LeftHand', D(.45, -.2, .85)); hand(F, 'Left', D(.5, .1, .85)); curl(F, 'Left', SOFT); turn(F, 'Head', rz(-6) @ rx(1))
def blame(F):      # one hand on the chest, the other pointing at the telly: it was like that
    legs(F, ((-.12, -1, .03), (-.05, -1, -.04)), ((.15, -1, .06), (.08, -1, -.05))); aim(F, 'LeftArm', 'LeftForeArm', D(.80, -.55, .30)); aim(F, 'LeftForeArm', 'LeftHand', D(.95, -.10, .28)); hand(F, 'Left', D(1., -.12, .18)); roll_hand(F, 'Left', D(0, .9, -.3)); curl(F, 'Left', dict(Index=(4, 6, 4), Middle=(62, 78, 44), Ring=(66, 80, 46), Pinky=(68, 82, 46)))
    aim(F, 'RightArm', 'RightForeArm', D(-.42, -.84, .34)); aim(F, 'RightForeArm', 'RightHand', D(.62, .40, .62)); hand(F, 'Right', D(.80, .45, .30)); roll_hand(F, 'Right', D(0, .1, -1.)); curl(F, 'Right', SOFT); turn(F, 'Neck', ry(3)); turn(F, 'Head', ry(6) @ rx(2) @ rz(-12))
def munch(F):      # caught with it at chest height, elbow out, the other hand on the belly
    legs(F, ((-.10, -1, .03), (-.03, -1, -.04)), ((.14, -1, .06), (.07, -1, -.05))); aim(F, 'RightArm', 'RightForeArm', D(-.62, -.70, .48)); aim(F, 'RightForeArm', 'RightHand', D(.34, .62, .80)); hand(F, 'Right', D(.42, .62, .55)); roll_hand(F, 'Right', D(.7, .1, .5)); curl(F, 'Right', dict(Index=(44, 52, 30), Middle=(46, 54, 32), Ring=(50, 56, 34), Pinky=(54, 58, 36)))
    aim(F, 'LeftArm', 'LeftForeArm', D(.62, -.74, .22)); aim(F, 'LeftForeArm', 'LeftHand', D(-.52, -.06, .85)); hand(F, 'Left', D(-.8, .05, .5)); roll_hand(F, 'Left', D(0, .1, -1.)); curl(F, 'Left', SOFT); turn(F, 'Neck', ry(4)); turn(F, 'Head', ry(9) @ rx(-3))
def push(F):
    legs(F, ((-.10, -1, .22), (-.05, -1, -.30)), ((.12, -1, -.12), (.06, -1, -.30)), 4, -6); turn(F, 'Spine', rx(-9))
    for s, k in (('Right', -1), ('Left', 1)): aim(F, s + 'Arm', s + 'ForeArm', D(k * .20, -.80, .52)); aim(F, s + 'ForeArm', s + 'Hand', D(-k * .06, -.10, 1.)); hand(F, s, D(0, -.15, 1.)); roll_hand(F, s, D(k * 1., .0, 0)); curl(F, s, GRIP)
    turn(F, 'Head', rx(9) @ rz(7))
def splat(F):      # chilli sauce down the front: thick drops lying on the cloth
    sc_ = plain('sauce', '#a81c10', .18, coat=.8); dg = bpy.context.evaluated_depsgraph_get(); dg.update(); t = torso(F); rg = random.Random(12)
    for dx, dz, r_ in ((.035, -.02, .016), (.055, -.075, .011), (.03, -.13, .013), (.065, -.045, .006), (.02, -.075, .007), (.048, -.17, .008), (.075, -.11, .005)):
        hit, loc, nor, *_ = bpy.context.scene.ray_cast(dg, Vector((t.x + dx, -3, t.z + dz)), Vector((0, 1, 0)))
        if hit: sphere(loc, r_, sc_, 20, (1, .32, 1.5))
def torso(F, up_=.0): return (wpos(F, 'Spine2') + wpos(F, 'Neck')) / 2 + Vector((0, 0, up_))
def cone(x, y, z, a=0, tilt=(0, 0)):
    m = plain('orange', '#e2541a', .45, coat=.2, bump=.05); w = plain('reflect', '#eeece6', .35, coat=.5); o = [box(-.17, .17, -.17, .17, 0, .03, m, .006)]; R = lambda h: .125 - .100 * h / .46
    for h0, h1, mm in ((.03, .17, m), (.17, .27, w), (.27, .34, m), (.34, .40, w), (.40, .49, m)): o.append(lathe([(R(h0 - .03), h0), (R(h1 - .03), h1)], (0, 0, 0), mm, 40))
    e = K.link(bpy.data.objects.new('cone', None))
    for q in o: q.parent = e
    e.location = (x, y, z); e.rotation_euler = (math.radians(tilt[0]), math.radians(tilt[1]), math.radians(a))
def lawn(dawn):
    slab(grass=True); sc = bpy.context.scene; K.world(sc, (.12, .20, .42) if not dawn else (.55, .45, .50), .16 if not dawn else .30); g = K._mat('grassb')[0]; n = 9000; rg = np.random.default_rng(4); V, F, cx = [], [], 0
    quad([(-9, 9, 0), (9, 9, 0), (9, -.93, 0), (-9, -.93, 0)], plain('soil', '#121a0c', .95)); xs = rg.uniform(-3.2, 3.2, n * 6); ys = rg.uniform(-.93, 5, n * 6); 
    for x, y in zip(xs, ys):
        a = rg.uniform(0, 6.28); h = rg.uniform(.025, .055) * (1.5 if (int((x + 20) / .5) % 2) else 1); w = .0045; dx, dy = math.cos(a) * w, math.sin(a) * w; lx, ly = rg.normal(0, .014), rg.normal(0, .014) + (.016 if int((x + 20) / .5) % 2 else -.016); V += [(x - dx, y - dy, 0), (x + dx, y + dy, 0), (x + lx, y + ly, h)]; F.append((cx, cx + 1, cx + 2)); cx += 3
    m, nt, b = K._mat('grass'); c = K._ramp(nt, K._noise(nt, K._map(nt, (1, 1, 1), False), 3, 5), [(.3, '#24401a'), (.7, '#4c7a2c')]); nt.links.new(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .55; mesh('grass', V, F, m)
    wb = K.painted('weather', '#8f9a94' if dawn else '#5c6a6e', '#6b5a44', .35, .6)
    for i in range(26): box(-4, 4, 4.6 + (i % 2) * .004, 4.66, i * .17, i * .17 + .185, wb, .006, (math.radians(3), 0, 0))
    box(1.15, 2.05, 4.5, 4.62, 0, 2.05, K.painted('door', '#7a1a20', '#e8d9c0', .15), .01); box(-1.9, -.7, 4.52, 4.62, .95, 2.05, K.painted('wfr', '#e4ded0', '#8b7a5c', .2), .01); quad([(-1.83, 4.515, 1.98), (-.77, 4.515, 1.98), (-.77, 4.515, 1.02), (-1.83, 4.515, 1.02)], emis('winlit', (1, .60, .28), 1.15 if not dawn else .5)); [box(-1.83 + i * .068, -1.77 + i * .068, 4.500, 4.512, 1.02, 1.98, fabric('curt', '#b5532e', '#8a3a20', 1, .4), .012) for i in (0, 1, 2, 13, 14, 15)]; box(1.36, 1.84, 4.485, 4.5, 1.25, 1.82, emis('fan', (1, .62, .30), .9), .004); cyl((1.24, 4.46, .98), (1.24, 4.50, .98), .035, metal('knob', '#c9a14a', .2)); box(1.05, 2.15, 4.15, 4.60, 0, .09, concrete('step'), .01); box(2.25, 2.55, 4.3, 4.5, 0, .32, plain('pot', '#a4552f', .7), .03); box(-1.315, -1.285, 4.50, 4.53, .95, 2.05, K.painted('wfr2', '#e4ded0', '#8b7a5c', .2), .004); area((-1.3, 4.3, 1.5), (-1.3, 1, .4), .9, 22, WARM)

def mom(k):
    if k == 'kebab':
        F = fig('tgaz', custom=munch, fresh=True, face=-10); lounge(); lamp(1.05, 1.35, 1.62, 34); key(.85)
        c = (wpos(F, 'RightHandMiddle2') + wpos(F, 'RightHandThumb2')) / 2; foil = metal('foil', '#cfd2d6', .24, .3); nt = foil.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); K._bump(nt, b, K._noise(nt, K._map(nt, (1, 1, 1)), 46, 8, .7), .9, .012); wr = plain('wrap', '#d9a866', .75, bump=.4, bscale=60); ax = Vector((.30, -.14, 1)).normalized(); q = lambda t: c + ax * (-.13 + .33 * t)
        cyl(q(0), q(.72), .040, foil, 48, .056); cyl(q(.70), q(1.0), .052, wr, 48, .062); splat(F); rg = random.Random(2)
        for i in range(46): p = q(1.0) + Vector((rg.uniform(-.045, .045), rg.uniform(-.045, .045), rg.uniform(-.02, .035))); sphere(p, rg.uniform(.012, .024), plain('fil%d' % (i % 4), ('#6b3a1c', '#8a4d26', '#5d8a34', '#c0392b')[i % 4], .5, coat=.3), 10, (1, 1, .7))
        sf = fabric('sofa', '#6b2a22', '#4a1b16', 1, .8); box(-2.6, -.72, .75, 1.55, .10, .34, sf, .05); box(-2.6, -1.52, .70, 1.45, .32, .50, sf, .08); box(-1.50, -.74, .70, 1.45, .32, .50, sf, .08); box(-2.6, -.72, 1.40, 1.75, .28, .96, sf, .12); box(-.86, -.62, .72, 1.6, .10, .66, sf, .09); box(-1.36, -.98, 1.12, 1.30, .50, .82, fabric('cush', '#c79a3c', '#a87f2c', 1, .7), .09, (.35, .12, .25)); picframe(-1.0, 1.72, .56, .44, '#7a2a22'); picframe(.42, 1.86, .34, .42, '#27465c'); box(.55, 1.6, .85, 1.45, -.004, .008, fabric('rug', '#7d2f26', '#5a4a34', 1, .5), .003); cam((0, -5.3, 1.34), (0, 0, 1.01), 82, (0, -.2, 1.35), 2.4)
    elif k == 'telly':
        F = fig('ttama', custom=blame, at=(-.62, 0, 0), face=14, fresh=True); lounge(); lamp(-1.55, 1.4, 1.75, 30); key(1.25); area((-1.0, -2.0, 1.9), (-.62, 0, 1.45), .5, 26, CREAM)
        board((.62, 1.945, 1.72)); spot((.45, 1.2, 2.7), (.62, 1.95, 1.7), 26, CREAM, 34, .7, .04)
        me = C.dart_mesh(); rg = random.Random(5)
        def dart(p, d, s=1.35): o = bpy.data.objects.new('d', me); K.link(o); o.scale = (s,) * 3; o.location = p; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(Vector(d).normalized())
        for x, z in ((.20, 1.92), (.98, 1.60), (1.06, 1.93), (.30, 1.42), (.92, 2.12), (.16, 1.66)): dart((x, 1.985, z), (rg.uniform(-.12, .12), -1, rg.uniform(.02, .2)))
        blk = plain('tv', '#0d0d0f', .3, coat=.4); box(.10, 1.20, 1.20, 1.26, .56, 1.19, blk, .008); quad([(.12, 1.196, 1.17), (1.18, 1.196, 1.17), (1.18, 1.196, .58), (.12, 1.196, .58)], plain('scr', '#06070a', .05, coat=1)); box(.0, 1.30, 1.12, 1.55, .10, .46, wood('unit', '#2b1a0e', '#54351c', '#7c5430', 'x', .4, .3), .008); box(.55, .75, 1.15, 1.35, .46, .56, blk, .005)
        cr = plain('crack', '#cfd8e2', .25, emit=.35); cx, cz = .74, .95; clip = lambda u, w: (min(1.17, max(.13, u)), 1.193, min(1.16, max(.59, w))); shards = []
        for i in range(15):      # long jagged runs, some fork, thick at the hole and hair-thin at the rim
            t = i * .419 + rg.uniform(-.13, .13); p = [(cx, 1.193, cz)]; st = rg.uniform(.035, .06)
            for j in range(rg.choice((3, 5, 7, 11))): t += rg.uniform(-.16, .16); p.append(clip(p[-1][0] + math.cos(t) * st, p[-1][2] + math.sin(t) * st)); st *= 1.08
            tube(p[:3], .0021, cr, 1); tube(p[1:], .0010, cr, 1); shards.append(p)
            if len(p) > 4: q0 = p[3]; t += rg.choice((-.6, .6)); tube([q0, clip(q0[0] + math.cos(t) * .07, q0[2] + math.sin(t) * .07), clip(q0[0] + math.cos(t + .2) * .15, q0[2] + math.sin(t + .2) * .15)], .0008, cr, 1)
        for i in range(15):      # broken arcs between neighbours, never a full ring
            if rg.random() < .55: a_, b_ = shards[i], shards[(i + 1) % 15]; k_ = min(len(a_), len(b_), rg.choice((2, 3))) - 1; tube([a_[k_], b_[k_]], .0009, cr, 1)
        lathe([(0, 0), (.011, 0), (.017, .002), (0, .003)], (cx, 1.1925, cz), plain('hole', '#d9e2ea', .4, emit=.3), 14, 'y'); dart((cx, 1.188, cz), (-.14, -1, .16), 1.6)
        cam((.02, -5.9, 1.40), (.06, 0, 1.02), 82, (-.4, 0, 1.4), 4)
    elif k == 'sugar':
        F = fig('tkayden', custom=shrug, at=(-.18, .35, 0), face=4, fresh=True); lounge(); key(.95); ln = wood('bench', '#3a2413', '#74502e', '#a87a4a', 'x', .34, .5, .1, .6); box(-1.6, 1.6, -.55, .10, .83, .88, ln, .008); [box(-1.6 + i * .53, -1.08 + i * .53, -.50, .05, .02, .82, K.painted('cup%d' % i, '#2c4a5a', '#c9b98f', .12), .008) for i in range(6)]; top = .881
        su = plain('sugar', '#f6f4ee', .6, sheen=.6, bump=1., bscale=900); rg = np.random.default_rng(2)
        for i in range(3):
            x = .06 + i * .075; V, Fc = [], []; n, m = 90, 10
            for a in range(n + 1):
                t = a / n; w = .0085 * min(1, 9 * min(t, 1 - t) + .15) * (1 + .12 * math.sin(a * .9 + i)); 
                for b in range(m + 1): s = b / m * 2 - 1; V.append((x + s * w, -.44 + .19 * t, top + max(0, (1 - s * s)) * .0062 * (1 + rg.normal(0, .10))))
            for a in range(n):
                for b in range(m): j = a * (m + 1) + b; Fc.append((j, j + 1, j + m + 2, j + m + 1))
            mesh('line', V, Fc, su, True)
        pg = plain('bag', '#e9e2d2', .75, bump=.3, bscale=14); box(.42, .56, -.33, -.23, top, top + .19, pg, .02); box(.421, .559, -.332, -.329, top + .05, top + .13, plain('band', '#1f4f8f', .6), 0); mg = plain('mug', '#f0ebe0', .18, coat=.7)
        for x, y in ((-.62, -.30), (-.80, -.14)): lathe([(0, .004), (.036, .004), (.040, .012), (.041, .092), (.038, .092), (.036, .014), (0, .012)], (x, y, top), mg, 48); tube([(x - .040, y, top + .075), (x - .068, y, top + .068), (x - .064, y, top + .034), (x - .040, y, top + .026)], .0055, mg)
        cardm = plain('cc', '#8f1a20', .3, coat=.6); box(-.03, .055, -.24, -.186, top, top + .0012, cardm, .0004, (0, 0, .5)); st = metal('spoon', '#c9ccd0', .15); o = sphere((-.20, -.40, top + .006), .020, st, 24, (1, .7, .22)); tube([(-.21, -.39, top + .005), (-.27, -.34, top + .009), (-.33, -.30, top + .004)], .0026, st)
        spot((.0, -.7, 2.6), (.1, -.3, .88), 46, CREAM, 40, .8, .06); lamp(1.2, 1.5, 1.7, 26); picframe(-.95, 1.78, .5, .4, '#8a6a2c'); box(-1.5, -.62, 1.90, 1.99, 1.30, 1.33, wood('shelf', '#3a2413', '#74502e', '#a87a4a', 'x', .4, .3), .004); [lathe([(0, 0), (.045, 0), (.05, .10), (.03, .13), (0, .135)], (-1.42 + i * .13, 1.86, 1.33), plain('jar%d' % i, ('#b9472f', '#d9b45a', '#e8e0cc', '#4a6b4a', '#7c4a2a')[i], .3, coat=.5), 28) for i in range(5)]; cam((.05, -3.5, 1.98), (.05, 0, 1.13), 80, (0, .0, 1.3), 5.6)
    elif k == 'fridge':
        F = fig('tbigmal', custom=hold, at=(-.20, 0, 0), face=16, fresh=True); lounge(); wh = plain('enam', '#e6e6e2', .28, coat=.5); X0, X1, Y0, Y1, Z = .42, 1.12, .05, .72, 1.86
        for a in ((X0, X0 + .04, Y0, Y1, 0, Z), (X1 - .04, X1, Y0, Y1, 0, Z), (X0, X1, Y1 - .04, Y1, 0, Z), (X0, X1, Y0, Y1, Z - .05, Z), (X0, X1, Y0, Y1, 0, .10)): box(*a, wh, .01)
        gl = glass('sh', '#dfeef2'); rg = random.Random(3)
        for i, z in enumerate((.46, .80, 1.14, 1.46)): box(X0 + .04, X1 - .04, Y0 + .05, Y1 - .04, z, z + .008, plain('shf', '#dfe8ec', .1, trans=.6), .002)
        cols = ['#c0392b', '#2e7d46', '#e8b84a', '#d9d4c6', '#7a4a22', '#335c8f', '#eee7d6']
        for z in (.10, .468, .808, 1.148, 1.468):
            x = X0 + .09
            while x < X1 - .10:
                r = rg.uniform(.026, .046); h = rg.uniform(.08, .24); y = rg.uniform(Y0 + .16, Y0 + .36); mm = plain('it%d' % rg.randint(0, 6), cols[rg.randint(0, 6)], .3, coat=.4)
                (lathe([(0, 0), (r, 0), (r, h * .7), (r * .45, h * .86), (r * .45, h), (0, h)], (x, y, z), mm, 28) if rg.random() < .6 else box(x - r, x + r, y - .05, y + .05, z, z + h * .7, mm, .004)); x += r * 2 + rg.uniform(.012, .04)
        dr = box(X1 - .02, X1 + .05, Y0 - .66, Y0 + .0, .02, Z, wh, .02); cyl((X1 - .05, Y0 - .60, .9), (X1 - .05, Y0 - .60, 1.35), .010, metal('hdl', '#b9bcc0', .2)); area((.77, .30, 1.78), (.62, -.4, .8), .5, 26, (.84, .93, 1), .3); area((.77, .55, 1.0), (-.2, -.2, 1.1), .6, 46, (.80, .92, 1), 1.5); 
        c = (wpos(F, 'RightHandMiddle2') + wpos(F, 'RightHandThumb2')) / 2; ch = plain('cheese', '#e7a92e', .42, coat=.2, bump=.12, bscale=40); ch2 = next(n for n in ch.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); ch2.inputs['Subsurface Weight'].default_value = .3; box(c.x - .06, c.x + .085, c.y - .045, c.y + .035, c.z - .035, c.z + .055, ch, .006, (.2, .15, .3))
        area((-1.9, -2.2, 2.4), (-.2, 0, 1.2), 1.4, 15, (.55, .68, 1)); area((.42, -1.15, 1.52), (-.2, -.1, 1.45), .55, 17, (.86, .94, 1), .9, 120); area((-1.4, 1.3, 2.0), (-.2, 0, 1.3), .4, 26, WARM, 1.4); lamp(-1.5, 1.6, 1.55, 9); area((-1.2, -2.6, 2.2), (-.2, 0, 1.45), 1.1, 26, (1, .84, .68)); picframe(-1.15, 1.75, .44, .56, '#6b2a22'); cam((.10, -5.6, 1.38), (.16, 0, 1.0), 82, (-.2, -.15, 1.5), 2.8)
    elif k == 'mow':
        F = fig('tpete', custom=push, at=(.15, .55, 0), face=-24, fresh=True); lawn(False); dk = K.painted('deck', '#b3202a', '#777777', .12, .35); bl = plain('blk', '#141416', .55); a = math.radians(-24); f = Vector((math.sin(a), -math.cos(a), 0)); r = Vector((math.cos(a), math.sin(a), 0)); o = Vector((.15, .55, 0)) + f * .86
        hm = (wpos(F, 'LeftHandMiddle1') + wpos(F, 'RightHandMiddle1')) / 2; hy, hz = (o - hm).dot(f), hm.z; e = K.link(bpy.data.objects.new('mower', None)); parts = [box(-.26, .26, -.32, .30, .10, .22, dk, .05), box(-.13, .13, -.20, .10, .22, .37, bl, .04), lathe([(0, 0), (.095, 0), (.095, .03), (.03, .05), (0, .05)], (0, -.06, .37), dk, 40)] + [cyl((s * .27, y, .085), (s * .325, y, .085), .085, bl, 40) for s in (-1, 1) for y in (-.25, .24)] + [cyl((s * .20, .28, .20), (s * .20, hy, hz), .013, bl) for s in (-1, 1)] + [cyl((-.30, hy, hz), (.30, hy, hz), .017, bl)] + [sphere((s * .12, -.34, .20), .035, emis('hl', (1, .93, .78), 40), 20, (1, .4, 1)) for s in (-1, 1)]
        for q in parts: q.parent = e
        e.location = o; e.rotation_euler = (0, 0, a); spot(o + f * .37 + Vector((0, 0, .20)), o + f * 2.4, 90, (1, .92, .76), 62, .7, .03); area((-2.0, -2.2, 2.5), (.1, .5, 1.25), .9, 120, (1, .76, .50)); area((2.4, 2.6, 3.2), (0, .4, 1.2), .8, 85, (.45, .62, 1)); area((-.4, -3.6, 1.2), (0, .3, 1.1), 2, 9, (.7, .8, 1)); cam((-.05, -5.6, 1.45), (-.02, .3, .80), 74, (.1, .3, 1.3), 3)
    elif k == 'cone':
        F = fig('tcody', custom=proud, at=(-.52, .1, 0), face=8, fresh=True); lawn(True); rg = random.Random(8)
        for i, x in enumerate((.10, .47, .84, 1.21)): cone(x, .62, 0, rg.uniform(-12, 12))
        for i, x in enumerate((.285, .655, 1.025)): cone(x, .62, .47, rg.uniform(-14, 14), (rg.uniform(-2, 2), rg.uniform(-2, 2)))
        for i, x in enumerate((.47, .84)): cone(x, .62, .94, rg.uniform(-14, 14), (rg.uniform(-3, 3), rg.uniform(-3, 3)))
        cone(.655, .62, 1.41, 10, (2, -4)); cone(-1.25, .3, .13, 40, (88, 0)); area((-2.3, -2.0, 2.4), (-.2, 0, 1.1), 1.0, 120, (1, .72, .48)); area((2.2, 2.4, 2.4), (0, 0, 1.2), .8, 70, (1, .56, .30)); area((.8, -3.4, 1), (0, 0, 1), 2.4, 16, (.7, .8, 1)); cam((.10, -6.0, 1.42), (.13, 0, 1.0), 76, (-.4, 0, 1.4), 3.2)

# ---------------------------------------------------------------- the link picture, the app icon, the shut pub
def link():
    F = fig('tmatt', 'win', fresh=True); K.world(bpy.context.scene, (.4, .5, .7), .015); stage(); h = stand(0, 0, .62)
    for o in [F.root] + F.darts: o.location.z += h
    C.up(); C.eyes(F, bpy.context.evaluated_depsgraph_get())
    for x, y, k, kd in ((-1.35, .55, 'taroha', 'hero'), (1.35, .55, 'ttane', 'hero'), (-2.45, 1.3, 'tgraham', 'hero'), (2.45, 1.3, 'tpriya', 'hero')): z = stand(x, y, .5); fig(k, kd, (x, y, z), -9 if x > 0 else 14); area((x * .9 - .6, y - 2.0, 2.7), (x, y, 1.2), .8, 48, CREAM); area((x * 1.15, y + .9, 2.2), (x, y, 1.2), .5, 40, COOL if x < 0 else WARM, 1.5)
    area((-1.4, -2.4, 2.9), (0, 0, 1.3), 1.3, 120, CREAM); area((-1.4, 1.2, 2.4), (0, 0, 1.3), .5, 60, COOL, 1.8); area((1.4, 1.2, 2.4), (0, 0, 1.3), .5, 90, WARM, 1.8); cam((0, -8.6, 1.35), (0, 0, 1.18), 72, (0, -.1, 1.3), 2.4)

MM = .001
def board(at=None, d1=170):
    """the whole face in real parts: dyed sisal beds (fibre ends as cells), round wire, the number ring. at = centre; the back board comes with it"""
    had = set(bpy.data.objects)
    def sisal(name, col, dk):
        m, nt, b = K._mat(name); v = K._map(nt, (1, 1, 1), False); n = nt.nodes.new('ShaderNodeTexVoronoi'); n.inputs['Scale'].default_value = 2100; nt.links.new(v, n.inputs['Vector']); n2 = K._noise(nt, v, 60, 8, .7); c = K._mix(nt, K._ramp(nt, n2, [(.35, '#000000'), (.7, '#ffffff')]), dk, col); c = K._mix(nt, .7, c, K._ramp(nt, n.outputs['Distance'], [(.0, '#ffffff'), (.55, '#6a6a6a')]), 'MULTIPLY'); nt.links.new(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .88; b.inputs['Sheen Weight'].default_value = .25; iv = nt.nodes.new('ShaderNodeMath'); iv.operation = 'SUBTRACT'; iv.inputs[0].default_value = 1; nt.links.new(n.outputs['Distance'], iv.inputs[1]); K._bump(nt, b, iv.outputs[0], .9, .0007); return m
    red, grn, blk, crm = sisal('red', '#c01c24', '#8a1018'), sisal('grn', '#137a4a', '#0a4a2c'), sisal('blk', '#1c1a19', '#0c0b0b'), sisal('crm', '#dfcda2', '#b59d6c'); nr = plain('numring', '#0d0d0e', .7)
    def wedge(r0, r1, i, mat, n=16):      # seg i: 0 = the 20, straight up; plane XZ facing -Y
        V = []
        for k in range(n + 1): a = math.radians(90 - i * 18 + 9 - 18 * k / n); V += [(r0 * MM * math.cos(a), 0, r0 * MM * math.sin(a)), (r1 * MM * math.cos(a), 0, r1 * MM * math.sin(a))]
        mesh('w', V, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(n)], mat)
    for i in range(20): a = i % 2 == 0; wedge(99, 107, i, red if a else grn); wedge(15.9, 99, i, blk if a else crm); wedge(107, 162, i, blk if a else crm); wedge(162, d1, i, red if a else grn); wedge(d1, 226, i, nr); wedge(6.35, 15.9, i, grn); wedge(0, 6.35, i, red)
    st = metal('wirew', '#d4d7da', .16, .12)
    for r in (6.35, 15.9, 99, 107, 162, d1): tube([(r * MM * math.cos(math.radians(t)), -.0011, r * MM * math.sin(math.radians(t))) for t in range(0, 360, 6)], .00072 if r > 20 else .0009, st, 3, closed=True)
    for i in range(20): a = math.radians(9 + 18 * i); tube([(r * MM * math.cos(a), -.0013, r * MM * math.sin(a)) for r in (15.9, 60, 110, d1 + 2)], .00072, st, 2)
    from PIL import Image, ImageDraw; f = K._font(300)
    for i, n in enumerate((20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5)):
        im = Image.new('L', (460, 330), 0); d = ImageDraw.Draw(im); d.text((230, 150), str(n), font=f, fill=255, anchor='mm'); a = np.asarray(im).astype(np.float32) / 255; arr = np.dstack([np.full(a.shape, .93), np.full(a.shape, .91), np.full(a.shape, .86), a]).astype(np.float32); t = math.radians(90 - 18 * i); x, z = .1962 * math.cos(t), .1962 * math.sin(t); quad([(x - .022, -.0012, z + .0158), (x + .022, -.0012, z + .0158), (x + .022, -.0012, z - .0158), (x - .022, -.0012, z - .0158)], picture('n%d' % n, K.np_image('n%d' % n, arr), .4, alpha=True))
    lathe([(0, .0005), (.226, .0005), (.231, .010), (.231, .038), (0, .038)], (0, .0385, 0), plain('bk', '#111113', .6), 96, 'y')
    if at is not None:
        for o in bpy.data.objects:
            if o not in had: o.location += Vector(at)
def stick(x, z, lean=(.18, .10), spin=0):
    o = bpy.data.objects.new('dart', C.dart_mesh()); K.link(o); o.location = (x * MM, .006, z * MM); o.rotation_mode = 'QUATERNION'; from mathutils import Quaternion; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(Vector((lean[0], -1, lean[1])).normalized()) @ Quaternion((0, 0, 1), spin); return o
def icon():
    """the double 20 filling the tile, a dart in it: the thing the game is named after"""
    bpy.ops.wm.read_factory_settings(use_empty=True); K.world(bpy.context.scene, (.55, .65, .85), .10); board(d1=177); o = stick(5, 169.5, (.20, .13)); o.scale = (.78,) * 3
    area((-.35, -.32, .52), (0, 0, .170), .10, 6.0, CREAM); area((.4, -.3, .05), (0, 0, .165), .22, 1.2, COOL); area((0, -.6, .2), (0, 0, .165), .4, .8, NEUT)
    cam((-.02, -.60, .190), (.006, 0, .1805), 330, (0, 0, .170), 22)
def drill(k):
    """what you throw at tonight, close enough to see the fibres"""
    bpy.ops.wm.read_factory_settings(use_empty=True); K.world(bpy.context.scene, (.55, .65, .85), .06); board(); p = lambda a, r: (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)))
    tx, tz, D3 = dict(doubles=(*p(90, 166), [(p(91, 166), (.16, .10))]), scoring=(*p(90, 103), [((-4, 103.5), (.10, .12)), ((3, 102.5), (.16, .08)), ((9.5, 104), (.22, .14))]), rhythm=(0, 0, [((1, 1), (.12, .10))]), dbl9=(*p(216, 166), [(p(217.5, 166), (.10, .12)), (p(214, 165), (.18, .10))]))[k]
    for q, l in D3: stick(q[0], q[1], l, q[0])
    T = Vector((tx * MM, 0, tz * MM)); area(T + Vector((-.45, -.40, .45)), T, .10, 6.5, CREAM); area(T + Vector((.5, -.35, -.1)), T, .3, 1.3, COOL); cam(T + Vector((-.17, -.52, -.05)), T + Vector((.030, 0, .002)), 112, T, 5.6)

def closed():
    bpy.ops.wm.read_factory_settings(use_empty=True); K.world(bpy.context.scene, (.30, .42, .75), .05); br = wood('pl', '#1a1310', '#2f2119', '#4a3527', 'z', .5, .2, .2, .7)
    for i in range(20): box(-2 + i * .2, -1.804 + i * .2, 1, 1.03, 0, 4, br, .006)
    hs = plain('housing', '#0d0d0f', .35, coat=.3); ring((0, .90, 1.73), .36, .028, hs); ring((0, .885, 1.73), .335, .010, plain('ledoff', '#bdb7a8', .3)); board((0, .955, 1.73))
    wh = plain('cable', '#e8e4da', .4); tube([(.25, .90, 1.47), (.32, .88, 1.25), (.22, .86, 1.02), (.30, .80, .82), (.18, .74, .74), (.02, .72, .80), (-.06, .72, .92)], .0065, wh, 12); 
    box(-.095, -.035, .695, .745, .92, .985, wh, .010); [box(-.083 + i * .028, -.075 + i * .028, .717, .723, .985, 1.012, metal('pin', '#c9a14a', .25), .001) for i in range(2)]
    box(.44, .56, .985, 1.0, .72, .84, plain('sock', '#e6e1d6', .3, coat=.3), .008); [box(.475 + i * .03, .482 + i * .03, .982, .986, .775, .80, black(), 0) for i in range(2)]
    area((-1.6, -1.6, 3.2), (0, 1, 1.6), .5, 42, (.50, .68, 1), .9, 60); area((1.4, -1.0, .9), (0, 1, 1.2), .8, 5, WARM); cam((0, -2.9, 1.40), (0, 1, 1.40), 62, (0, .9, 1.6), 4)

for s in A['scene'].split(','):
    K.G[0] = 'r'
    if s.startswith('pick_'): pick(s[5:])
    elif s.startswith('frame_'): frame(s[6:])
    elif s.startswith('mom_'): mom(s[4:])
    elif s.startswith('medal_'): medal(s[6:])
    elif s.startswith('drill_'): drill(s[6:])
    elif s.startswith('parcel'): parcel(s.endswith('open'))
    else: globals()[s]()
    render(s, clear=s.startswith(('frame', 'pen', 'parcel', 'medal')))
print('REST SETS DONE', flush=True)
