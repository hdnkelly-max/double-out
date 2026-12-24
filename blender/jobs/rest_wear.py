"""What cards unlock to wear, fitted to each player model in the cast studio's hero frame (branch look-rest).
  python jobs/rest_wear.py keys=hayden,tmatt [items=flatcap,aviators,eyepatch,ciggie,mullet,towel] [w=<height px>] [samples=128]      -> on_<key>_<item>.webp  (900x1350, only the item, cut by the head in front of it)
  python jobs/rest_wear.py thumbs=1                                                                                                   -> it_<item>.webp        (240x210, the item on its own)
Fit: everything is measured from the posed head (eye line, eye distance, skull and hair box), so a cap sits on the hair it covers."""
import os, sys, math
ARGS = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); sys.argv = sys.argv[:1] + (['chars=' + ARGS['chars']] if 'chars' in ARGS else [])
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
import bpy, numpy as np, random
from mathutils import Vector, Matrix
from PIL import Image
import restkit as K, castfig as C
OUT = os.environ.get('OUT', '/tmp/art/rest/bl'); os.makedirs(OUT, exist_ok=True); SPP = int(ARGS.get('samples', 160)); H = int(ARGS.get('w', 1350)); W = round(H * 2 / 3)
ITEMS = ARGS.get('items', 'flatcap,aviators,eyepatch,ciggie,mullet,towel').split(',')

KEY = 'hayden'
class Head: pass
def measure(F):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); C.eyes(F, dg); h = Head(); q = (F.arm.matrix_world @ F.B['Head'].matrix).to_quaternion() @ F.headrest.inverted(); h.f, h.u, h.l = q @ Vector((0, -1, 0)), q @ Vector((0, 0, 1)), q @ Vector((1, 0, 0)); h.m = (F.eyew[0] + F.eyew[1]) / 2; h.d = (F.eyew[0] - F.eyew[1]).length
    P = []; B = []
    for o in F.meshes:
        ev = o.evaluated_get(dg).data; n = len(ev.vertices); a = np.empty(n * 3, np.float32); ev.vertices.foreach_get('co', a); M = np.array(o.matrix_world); a = a.reshape(n, 3) @ M[:3, :3].T + M[:3, 3]; w = np.empty(n, np.float32); o.data.attributes['whead'].data.foreach_get('value', w); P.append(a[w > .6]); B.append(a[w < .3])
    P = np.concatenate(P) - np.array(h.m); h.P = np.stack([P @ np.array(h.l), P @ np.array(h.u), P @ np.array(h.f)], 1) / h.d; h.B = np.concatenate(B); return h
def at(h, x, y, z): return h.m + (h.l * x + h.u * y + h.f * z) * h.d
def place(h, o): C.up(); o.matrix_world = Matrix.Translation(h.m) @ Matrix((h.l, h.u, h.f)).transposed().to_4x4() @ Matrix.Scale(h.d, 4) @ o.matrix_world; return o      # local axes: x = his left, y up, z forward, unit = eye distance
def loc(h, x, y, w=.16): s = h.P[(abs(h.P[:, 0] - x) < w) & (abs(h.P[:, 1] - y) < w)]; return float(s[:, 2].max()) if len(s) else .3      # how far forward the face is there

def tweed():
    m, nt, b = K._mat('tweed'); v = K._map(nt, (1, 1, 1), False); w = nt.nodes.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 7; w.inputs['Distortion'].default_value = 1.2; nt.links.new(v, w.inputs['Vector']); w2 = nt.nodes.new('ShaderNodeTexWave'); w2.bands_direction = 'Z'; w2.inputs['Scale'].default_value = 7; w2.inputs['Distortion'].default_value = 1.2; nt.links.new(v, w2.inputs['Vector']); n = K._noise(nt, v, 60, 6, .8)
    c = K._mix(nt, K._ramp(nt, w.outputs[0], [(.35, '#000000'), (.6, '#ffffff')]), '#2f2a24', '#5c5142'); c = K._mix(nt, K._ramp(nt, w2.outputs[0], [(.80, '#000000'), (.94, '#8a8a8a')]), c, '#8c5a34'); c = K._mix(nt, .55, c, K._ramp(nt, n, [(.3, '#6a6a6a'), (.7, '#ffffff')]), 'MULTIPLY'); nt.links.new(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .92; b.inputs['Sheen Weight'].default_value = .5; K._bump(nt, b, n, .8, .03); return m
def flatcap(h):
    P = h.P[h.P[:, 1] > .72]; x0, x1, z0, z1 = P[:, 0].min(), P[:, 0].max(), P[:, 2].min(), P[:, 2].max(); top = P[:, 1].max(); cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; rx, rz = (x1 - x0) / 2 * 1.07, (z1 - z0) / 2 * 1.07; y0 = .86; hh = (top - y0) * 1.06; m = tweed(); V, F = [], []; n, r = 72, 18
    for j in range(r + 1):
        t = j / r * math.pi / 2; k = math.cos(t) ** .62; y = y0 + hh * math.sin(t) ** .9
        for i in range(n): a = 2 * math.pi * i / n; bulge = 1 + .05 * math.sin(math.pi * j / r) * (1 + .4 * math.sin(a)); fr = max(0, math.sin(a)); u = j / r; V.append((cx + rx * k * bulge * math.cos(a) * (1 + .05 * math.sin(math.pi * u)), y - .10 * math.sin(a) * (1 - u) - hh * .20 * fr ** 1.4 * math.sin(math.pi * min(1, u * 1.15)) + .02 * math.sin(3 * a + 1) * (j > 0), cz + rz * k * bulge * math.sin(a) + .34 * fr * math.sin(math.pi * u * .9) + .10 * u))
    for j in range(r): F += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    o = K.mesh('crown', V, F, m, True); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = -.05; out = [o]
    V, F = [], []; n = 40      # the peak: short, dropped at the front, stitched to the crown
    for i in range(n + 1):
        a = math.pi * (.10 + .80 * i / n); s = math.sin(a)
        for q in (0, .5, 1): V.append((cx + rx * (1 + .02 * q) * math.cos(a) * (1 - .03 * q), y0 - .06 - .10 * s - .20 * q * s ** 1.5, cz + rz * math.sin(a) + q * .52 * s ** 1.3))
    F = [(3 * i + q, 3 * i + q + 1, 3 * i + q + 4, 3 * i + q + 3) for i in range(n) for q in (0, 1)]; o = K.mesh('peak', V, F, m, True); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .055; so.offset = 0; K.bevel(o, .02, 2); out.append(o); out.append(K.sphere((cx, y0 + hh * 1.03, cz), .06, m, 20, (1, .5, 1))); return out
def aviators(h):
    g = K.metal('gold', '#d0a04a', .16, .1); ln = K.plain('lens', '#0d0a07', .04, coat=1, spec=.9); out = []; zz = max(loc(h, -.5, 0, .22), loc(h, .5, 0, .22), loc(h, 0, .12, .1)) + .06
    for s in (-1, 1):
        pts = []
        for i in range(40): a = 2 * math.pi * i / 40; x, y = .43 * math.cos(a), .36 * math.sin(a); x *= 1 + .10 * math.sin(a); x += -.05 * s * (1 - math.sin(a)) * .5; pts.append((s * .53 + x, y - .10, zz - .10 * abs(s * .53 + x) ** 2))
        c = (s * .53, -.10, zz - .02); out.append(K.mesh('lens', [c] + pts, [(0, 1 + i, 1 + (i + 1) % 40) for i in range(40)], ln, True)); out.append(K.tube([p for p in pts[::2]], .024, g, 3, closed=True)); ex = h.P[(abs(h.P[:, 1]) < .3)][:, 0]; w = max(abs(ex.min()), abs(ex.max())) * .98; out.append(K.tube([(s * .98, .06, zz - .16), (s * (w + .01), .08, zz - .75), (s * (w + .02), .06, zz - 1.7)], .022, g, 4))
    out.append(K.tube([(-.13, .06, zz), (0, .10, zz + .03), (.13, .06, zz)], .020, g)); out.append(K.tube([(-.22, .22, zz), (0, .24, zz + .02), (.22, .22, zz)], .016, g)); return out
def eyepatch(h):
    m = K.fabric('patch', '#0c0c0e', '#141416', .4, .3); s = 1; z = loc(h, .5, 0, .25) + .05; V = [(.5, .02, z + .13)]; n = 40
    for r in (.55, 1):
        for i in range(n): a = 2 * math.pi * i / n; x, y = .5 + .44 * r * math.cos(a), .02 + .40 * r * math.sin(a) * (1.1 if math.sin(a) < 0 else .85); V.append((x, y, z + .13 * (1 - r ** 2) - .16 * max(0, x - .5) ** 2 * 2))
    F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + i, 1 + n + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n) for i in range(n)]; o = K.mesh('patch', V, F, m, True); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .04; P = h.P[abs(h.P[:, 1] - .45) < .35]; x0, x1, z0, z1 = P[:, 0].min(), P[:, 0].max(), P[:, 2].min(), P[:, 2].max(); cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    return [o, K.tube([(cx + (x1 - x0) / 2 * 1.02 * math.cos(a), .42 - .34 * math.cos(a) * (1 if math.sin(a) > 0 else .3), cz + (z1 - z0) / 2 * 1.02 * math.sin(a)) for a in [2 * math.pi * i / 28 for i in range(28)]], .026, m, 3, closed=True)]
def ciggie(h):
    y = -1.18; z = loc(h, .30, y, .12) + .01; a = Vector((.30, y, z - .05)); d = Vector((.30, -.12, 1)).normalized(); w = K.plain('paper', '#f1ede4', .85, bump=.1); f = K.plain('filter', '#c5863c', .8, bump=.3); e = K.emis('ember', (1, .28, .06), 5); ash = K.plain('ash', '#8c8a86', .95, bump=.6, bscale=80); p = lambda t: a + d * t
    return [K.cyl(p(0), p(.24), .062, f, 24), K.cyl(p(.24), p(.86), .060, w, 24), K.cyl(p(.86), p(.89), .061, e, 24), K.cyl(p(.89), p(.96), .056, ash, 16, .04)]
HAIR = dict(hayden=('#4a3524', '#5e4630', '#38281a'), tmatt=('#8a4620', '#a55a2c', '#6b3418'), taroha=('#2b1d15', '#3a281c', '#1d140e'), tgraham=('#bdbbb5', '#d6d4ce', '#a19f99'), ttane=('#2b2724', '#3b3632', '#1c1917'), tpriya=('#17130f', '#241d18', '#0e0b09'), tdavid=('#3a2a1e', '#4c382a', '#291d14'), tlee=('#3a2a1e', '#4c382a', '#291d14'), tgene=('#4a3524', '#5e4630', '#38281a'))
def mullet(h):
    rg = random.Random(3); P = h.P[(h.P[:, 1] > -1.0) & (h.P[:, 1] < .2)]; z0 = P[:, 2].min(); xw = max(abs(P[P[:, 2] < z0 + 1.0][:, 0])); m = [K.plain('hair%d' % i, c, .42, sheen=.3, spec=.5) for i, c in enumerate(HAIR.get(KEY, HAIR['hayden']))]; out = []
    for i in range(420):
        t = rg.uniform(-1, 1); a = t * 1.75; x = xw * math.sin(a) * rg.uniform(.80, 1.05); z = z0 + .95 - 1.05 * math.cos(a) * rg.uniform(.85, 1.05); y = rg.uniform(-.75, .10); L = rg.uniform(1.1, 1.9); s = 1 if x > 0 else -1; out.append(K.tube([(x, y, z), (x * 1.05, y - L * .35, z - .10), (x * 1.10 + s * rg.uniform(.0, .10), y - L * .72, z - .06), (x * 1.16 + s * rg.uniform(.02, .22), y - L, z + rg.uniform(-.05, .14))], rg.uniform(.020, .038), m[i % 3], 3, [1, 1.1, .8, .12]))
    return out
def towel(F):
    s = C.wpos(F, 'LeftArm'); n = C.wpos(F, 'Neck'); c = n.lerp(s, .66); B = measure(F).B; near = B[(abs(B[:, 0] - c.x) < .06)]; top = near[:, 2].max(); ft = lambda z: float(near[abs(near[:, 2] - z) < .03][:, 1].min()) if (abs(near[:, 2] - z) < .03).any() else c.y - .1; bk = lambda z: float(near[abs(near[:, 2] - z) < .03][:, 1].max()) if (abs(near[:, 2] - z) < .03).any() else c.y + .1
    path = [(ft(top - .30) - .022, top - .30), (ft(top - .22) - .020, top - .22), (ft(top - .14) - .018, top - .14), (ft(top - .07) - .015, top - .06), (c.y - .02, top + .012), (c.y + .05, top + .010), (bk(top - .06) + .015, top - .07), (bk(top - .18) + .02, top - .20)]; w = .062; nx = 14; V, uv = [], []; dense = []
    for i in range(len(path) - 1):
        for k in range(8): t = k / 8; dense.append((path[i][0] * (1 - t) + path[i + 1][0] * t, path[i][1] * (1 - t) + path[i + 1][1] * t))
    dense.append(path[-1])
    for j, (y, z) in enumerate(dense):
        for i in range(nx + 1): u = i / nx * 2 - 1; V.append((c.x + u * w, y - .006 * math.sin(u * 5 + j * .15) - .004 * math.sin(u * 11), z - .010 * u * u)); uv.append((i / nx, j / (len(dense) - 1)))
    a = np.ones((800, 160, 3), np.float32) * np.array([.90, .87, .80]); 
    for y in list(range(40, 90, 16)) + list(range(700, 760, 16)): a[y:y + 7] = (.62, .12, .14)
    a[:, 10:16] = (.62, .12, .14); a[:, 144:150] = (.62, .12, .14); m = K.picture('towel', K.np_image('towel', a), .95, bump=.2); o = K.mesh('towel', V, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(len(dense) - 1) for i in range(nx)], m, True, uv); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .005; return [o]
FIT = dict(flatcap=flatcap, aviators=aviators, eyepatch=eyepatch, ciggie=ciggie, mullet=mullet)

def save(a, name, q=86):
    C.OUT = OUT; C.save(a, name, q)
if ARGS.get('thumbs'):
    for it in ITEMS:
        F = C.load('hayden'); C.studio(F); C.pose(F, 'hero'); h = measure(F); o = towel(F) if it == 'towel' else [place(h, x) for x in FIT[it](h)]; C.up()
        for m in F.meshes + F.darts: m.hide_render = True
        pts = np.concatenate([np.array([x.matrix_world @ Vector(b) for b in x.bound_box]) for x in o]); lo, hi = pts.min(0), pts.max(0); c = Vector((lo + hi) / 2); r = max(hi[0] - lo[0], (hi[2] - lo[2]) * 240 / 210, (hi[1] - lo[1]) * .6) * 1.12; cam = F.cam; cam.location = c + Vector((-.45, -1.6, .55)); cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.type = 'ORTHO'; cam.data.ortho_scale = r; C.up(); save(C.shoot('it_' + it, 480, 420, SPP).reshape(210, 2, 240, 2, 4).mean((1, 3)), 'it_' + it)
else:
    for k in ARGS['keys'].split(','):
        for it in ITEMS:
            KEY = k; F = C.load(k); C.studio(F); C.pose(F, 'hero'); C.frame(F, 'hero'); h = measure(F); o = towel(F) if it == 'towel' else [place(h, x) for x in FIT[it](h)]; C.up()
            if ARGS.get('see'): save(C.shoot(k + it, W, H, SPP), 'see_%s_%s' % (k, it)); continue
            for m in F.meshes + F.darts: m.is_holdout = True
            save(C.shoot('on_' + k + it, W, H, SPP), 'on_%s_%s' % (k, it))
print('REST WEAR DONE', flush=True)
