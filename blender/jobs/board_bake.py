# Dartboard bake (look board). usage: python jobs/board_bake.py <face|tile|sur_pub|sur_pu> [size] [samples]
# Every radius, the segment order and the numeral wire shapes are READ from engine.js and tc/look/20board.js, never typed here, so the picture cannot drift from the scoring.
# Outputs PNG masters in $OUT (tools/look/boardpack.py packs them into s4/look/board/*.webp).
#   face    ortho, 451 mm square = the board mesh's own UV square: albedo, normal, occlusion (blades and number wire cast it), pinhole order map
#   tile    60 mm of real sisal fibre ends (about 50,000 separate cut fibres, plus loose hairs), seamless: normal, albedo variation x cavity
#   sur_*   770 mm square of what the board hangs in: the pub's timber cabinet, the black PU ring
import bpy, sys, os, re, json, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.environ.get('OUT', '/tmp/bk'); os.makedirs(OUT, exist_ok=True)
what = sys.argv[1]; SIZE = int(sys.argv[2]) if len(sys.argv) > 2 else 2048; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 64
eng = open(os.path.join(ROOT, 'engine.js')).read()
ORDER = json.loads(re.search(r'const ORDER=(\[[^\]]+\])', eng).group(1))
R = {k: float(v) for k, v in re.findall(r'(\w+):([\d.]+)', re.search(r'const R=\{([^}]+)\}', eng).group(1))}
NUM = json.loads(re.search(r'/\*NUM\*/(.*?)/\*END\*/', open(os.path.join(ROOT, 'tc', 'look', '20board.js')).read(), re.S).group(1))
print('ORDER', ORDER, 'R', R)
MM = .01  # 1 Blender unit = 100 mm
FACE = 451.0
rng = np.random.default_rng(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; vl = sc.view_layers[0]
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = False
sc.render.resolution_x = sc.render.resolution_y = SIZE; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'Raw' if 'Raw' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
sc.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'; sc.cycles.filter_width = 1.2
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
BG = [n for n in world.node_tree.nodes if n.type == 'BACKGROUND'][0]; BG.inputs[0].default_value = (1, 1, 1, 1); BG.inputs[1].default_value = 1

def cam(size_mm):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); c.type = 'ORTHO'; c.ortho_scale = size_mm * MM; c.clip_end = 100
    o.location = (0, 0, 20); sc.camera = o; return o

def mesh(name, V, F, smooth=False, cols=None, mat=None):
    me = bpy.data.meshes.new(name); V = np.asarray(V, dtype=np.float32) * MM
    F = [np.asarray(f, dtype=np.int32) for f in F] if isinstance(F, list) and isinstance(F[0], np.ndarray) else [np.asarray(F, dtype=np.int32)]
    n = sum(f.shape[0] for f in F); loops = np.concatenate([f.reshape(-1) for f in F]); tot = np.concatenate([np.full(f.shape[0], f.shape[1], np.int32) for f in F])
    start = np.concatenate([[0], np.cumsum(tot)[:-1]]).astype(np.int32)
    me.vertices.add(len(V)); me.vertices.foreach_set('co', V.reshape(-1)); me.loops.add(len(loops)); me.loops.foreach_set('vertex_index', loops)
    me.polygons.add(n); me.polygons.foreach_set('loop_start', start); me.polygons.foreach_set('loop_total', tot); me.update(calc_edges=True); me.validate()
    me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), smooth))
    if cols is not None:
        a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); c = np.ones((len(V), 4), np.float32); c[:, :3] = cols; a.data.foreach_set('color', c.reshape(-1))
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    if mat: me.materials.append(mat)
    return o

def srgb(h): h = h.lstrip('#'); c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]); return np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

class M:  # tiny node helper
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.o = s.t.nodes.new('ShaderNodeOutputMaterial')
    def n(s, ty, props=None, **inp):
        nd = s.t.nodes.new('ShaderNode' + ty)
        for k, v in (props or {}).items(): setattr(nd, k, v)
        for k, v in inp.items():
            i = nd.inputs[int(k[1:])] if re.match(r'^i\d+$', k) else nd.inputs[k.replace('_', ' ')]
            if hasattr(v, 'is_output') or isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, i)
            else: i.default_value = v
        return nd
    def noise(s, scale, detail=3, vec=None, rough=.55):
        vec = vec or s.n('TexCoord').outputs['Object']; return s.n('TexNoise', None, Vector=vec, Scale=scale, Detail=detail, Roughness=rough).outputs[0]
    def rng(s, v, a, b, c, d): return s.n('MapRange', None, i0=v, i1=a, i2=b, i3=c, i4=d).outputs[0]
    def mul(s, a, b): return s.n('Math', {'operation': 'MULTIPLY'}, i0=a, i1=b).outputs[0]
    def add(s, a, b): return s.n('Math', {'operation': 'ADD'}, i0=a, i1=b).outputs[0]
    def scale(s, col, f): return s.n('VectorMath', {'operation': 'SCALE'}, i0=col, Scale=f).outputs[0]
    def mix(s, f, a, b): nd = s.n('Mix', {'data_type': 'RGBA'}); s.t.links.new(f, nd.inputs[0]) if not isinstance(f, (int, float)) else setattr(nd.inputs[0], 'default_value', f); [(s.t.links.new(v, nd.inputs[i]) if hasattr(v, 'links') else setattr(nd.inputs[i], 'default_value', v)) for v, i in ((a, 6), (b, 7))]; return nd.outputs[2]
    def bsdf(s, col, rough=.9, metal=0, bump=None, dist=.01, bstr=1):
        kw = {'Base_Color': col, 'Roughness': rough, 'Metallic': metal}; nd = s.n('BsdfPrincipled', None, **kw)
        if bump is not None: b = s.n('Bump', None, Strength=bstr, Distance=dist, Height=bump); s.t.links.new(b.outputs[0], nd.inputs['Normal'])
        s.t.links.new(nd.outputs[0], s.o.inputs[0]); return s.m

def emission_pass(objs):  # albedo as pure emission: exact colour, no light in it
    pass

def render(path, bw=False, depth='16'):
    s = sc.render.image_settings; s.file_format = 'PNG'; s.color_mode = 'BW' if bw else 'RGB'; s.color_depth = depth; sc.render.filepath = path; bpy.ops.render.render(write_still=True); print('wrote', path, flush=True)

def white(rough=1):
    m = M('white'); nd = m.n('BsdfDiffuse', None, Color=(.8, .8, .8, 1)); m.t.links.new(nd.outputs[0], m.o.inputs[0]); return m.m

def normal_mat():
    m = M('nrm'); g = m.n('NewGeometry'); v = m.n('VectorMath', {'operation': 'MULTIPLY_ADD'}, i0=g.outputs['Normal'], i1=(.5, .5, .5), i2=(.5, .5, .5)); e = m.n('Emission', None, Color=v.outputs[0]); m.t.links.new(e.outputs[0], m.o.inputs[0]); return m.m

def emit_from(m, col): e = m.n('Emission', None, Color=col); m.t.links.new(e.outputs[0], m.o.inputs[0]); return m.m

def passes(tag, objs, albedo_mats, ao_spp):
    """three clean renders with one geometry: colour (emission), normal (emission), sky occlusion (white diffuse under a white dome)"""
    sc.cycles.samples = 16; sc.cycles.use_adaptive_sampling = False
    for o, m in zip(objs, albedo_mats): o.data.materials.clear(); o.data.materials.append(m)
    render(f'{OUT}/{tag}_albedo.png')
    nm = normal_mat()
    for o in objs: o.data.materials.clear(); o.data.materials.append(nm)
    render(f'{OUT}/{tag}_normal.png')
    w = white(); sc.cycles.samples = ao_spp; sc.cycles.use_denoising = True
    for o in objs: o.data.materials.clear(); o.data.materials.append(w)
    render(f'{OUT}/{tag}_ao.png', bw=True)

# ---------------------------------------------------------------- steel shapes shared with the game mesh
def ring_blade(rad, w, h, n=720):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); prof = [(-w / 2, 0), (-w * .12, h), (w * .12, h), (w / 2, 0)]
    V = np.concatenate([np.stack([(rad + p) * np.cos(a), (rad + p) * np.sin(a), np.full(n, z)], 1) for p, z in prof]); i = np.arange(n); j = (i + 1) % n
    return V, np.concatenate([np.stack([k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i], 1) for k in range(3)])
def spoke_blade(ang, r0, r1, w, h):
    d = np.array([math.cos(ang), math.sin(ang)]); q = np.array([-d[1], d[0]]); V = []
    for r in (r0, r1):
        for p, z in [(-w / 2, 0), (-w * .12, h), (w * .12, h), (w / 2, 0)]: v = d * r + q * p; V.append((v[0], v[1], z))
    return np.array(V), np.array([[k, k + 1, k + 5, k + 4] for k in range(3)])
def catmull(P, n):
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(Q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): p0, p1, p2, p3 = Q[i - 1:i + 3]; out.append(.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(P[-1]); return np.array(out)
def numeral_paths():
    H, G, RN = NUM['h'], NUM['gap'], NUM['r']; res = []
    for i, n in enumerate(ORDER):
        ds = [NUM['d'][c] for c in str(n)]; W = sum(d['w'] for d in ds) * H + G * (len(ds) - 1); a = math.radians(90 - i * 18); cx, cy = RN * math.cos(a), RN * math.sin(a); x = -W / 2
        for d in ds:
            for s in d['s']:
                P = np.array(s[1:]).reshape(-1, 2) * H; P[:, 0] += x + cx; P[:, 1] += cy - H / 2; res.append(catmull(P, 8) if s[0] else P)
            x += d['w'] * H + G
    return res
def tube(P, rad, z, sides=8):
    P = np.asarray(P, float); V = []; F = []; n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; Q = np.stack([-T[:, 1], T[:, 0]], 1)
    for k in range(n):
        for s in range(sides): a = 2 * np.pi * s / sides; V.append((P[k, 0] + Q[k, 0] * rad * math.cos(a), P[k, 1] + Q[k, 1] * rad * math.cos(a), z + rad * math.sin(a)))
    for k in range(n - 1):
        for s in range(sides): F.append((k * sides + s, k * sides + (s + 1) % sides, (k + 1) * sides + (s + 1) % sides, (k + 1) * sides + s))
    return np.array(V), np.array(F)
def steel(vis):
    V, F, b = [], [], 0; W = NUM['wire']
    def put(v, f):
        nonlocal b; V.append(v); F.append(f + b); b += len(v)
    for k in ('bull', 'obull', 'tIn', 'tOut', 'dIn', 'dOut'): put(*ring_blade(R[k], W['w'], W['h']))
    for i in range(20): put(*spoke_blade(math.radians(90 - i * 18 - 9), R['obull'], R['dOut'], W['w'], W['h']))
    for p in numeral_paths(): put(*tube(p, NUM['t'], NUM['t'] + .6))
    a = np.linspace(0, 2 * np.pi, 361); put(*tube(np.stack([NUM['hoop'] * np.cos(a), NUM['hoop'] * np.sin(a)], 1), NUM['t'], NUM['t'] + .6))
    o = mesh('steel', np.concatenate(V), np.concatenate(F), mat=white()); o.visible_camera = vis; return o

# ---------------------------------------------------------------- face
if what == 'face':
    cam(FACE)
    # one displaced sheet per bed: compressed sisal swells a little between the blades and dips at them
    CR, BK, RD, GN = srgb('#e3d6b8'), srgb('#1d1b1a'), srgb('#b32024'), srgb('#15693f')
    V, F, C, b = [], [], [], 0
    def bed(r0, r1, a0, a1, col, nr, na, puff):
        global b
        u, v = np.meshgrid(np.linspace(0, 1, nr), np.linspace(0, 1, na), indexing='ij'); r = r0 + (r1 - r0) * u; a = a0 + (a1 - a0) * v
        full = abs(a1 - a0) > 6; dr = np.minimum(u, 1 - u) * (r1 - r0) if r0 > 0 else (1 - u) * r1; da = np.minimum(v, 1 - v) * (a1 - a0) * r if not full else dr; d = np.minimum(np.abs(dr), np.abs(da)); z = puff * (1 - np.exp(-d / 1.6))
        V.append(np.stack([r * np.cos(a), r * np.sin(a), z], -1).reshape(-1, 3)); tint = 1 + rng.normal(0, .035); C.append(np.tile(col * tint, (nr * na, 1)))
        i = np.arange(nr * na).reshape(nr, na); F.append(np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4) + b); b += nr * na
    for i in range(20):
        c = math.radians(90 - i * 18); h = math.radians(9); dk = i % 2 == 0
        bed(R['obull'], R['tIn'], c - h, c + h, BK if dk else CR, 100, 60, .55); bed(R['tIn'], R['tOut'], c - h, c + h, RD if dk else GN, 22, 60, .5)
        bed(R['tOut'], R['dIn'], c - h, c + h, BK if dk else CR, 80, 80, .55); bed(R['dIn'], R['dOut'], c - h, c + h, RD if dk else GN, 22, 80, .5)
    bed(R['bull'], R['obull'], 0, 2 * math.pi, GN, 24, 160, .5); bed(0, R['bull'], 0, 2 * math.pi, RD, 24, 120, .6); bed(R['dOut'], FACE / 2 + 1, 0, 2 * math.pi, BK, 60, 720, .4)
    face = mesh('face', np.concatenate(V), np.concatenate(F), True, np.concatenate(C)); st = steel(False)
    m = M('dye'); co = m.n('TexCoord').outputs['Object']; col = m.n('VertexColor', {'layer_name': 'col'}).outputs[0]
    # dyed sisal is never flat: bundles about 1.5 mm across take the dye differently, broad 15-40 mm drift, a few undyed straw flecks and dark flecks
    bund = m.rng(m.noise(62, 2, co, .6), .3, .7, .80, 1.17); fine = m.rng(m.noise(170, 2, co, .7), .28, .72, .82, 1.16); drift = m.rng(m.noise(4.2, 3, co), .3, .7, .90, 1.08)
    f = m.mul(m.mul(bund, fine), drift); c2 = m.scale(col, f)
    fl = m.rng(m.noise(120, 1, m.n('VectorMath', {'operation': 'ADD'}, i0=co, i1=(7, 3, 1)).outputs[0]), .70, .76, 0, .30); c3 = m.mix(fl, c2, (.36, .27, .15, 1))
    fd = m.rng(m.noise(105, 1, m.n('VectorMath', {'operation': 'ADD'}, i0=co, i1=(1, 9, 4)).outputs[0]), .70, .77, 0, .34); c4 = m.mix(fd, c3, (.035, .025, .018, 1))
    warm = m.rng(m.noise(9, 2, m.n('VectorMath', {'operation': 'ADD'}, i0=co, i1=(3, 3, 8)).outputs[0]), .35, .7, 0, .16); c5 = m.mix(warm, c4, m.n('VectorMath', {'operation': 'MULTIPLY'}, i0=c4, i1=(1.06, .93, .72)).outputs[0])
    passes('face', [face], [emit_from(m, c5)], SPP)
    # pinholes: every hole a real board collects, each with a rank. The game shows the holes above its wear line, so one map serves all 7 venues.
    import numpy as np
    N = SIZE; px = N / FACE; hol = np.zeros((N, N), np.float32); heat = np.zeros((N, N), np.float32)
    yy, xx = np.mgrid[0:N, 0:N]; X = (xx + .5) / px - FACE / 2; Y = FACE / 2 - (yy + .5) / px; rr = np.hypot(X, Y); aa = np.arctan2(Y, X)
    ctr = lambda n: math.radians(90 - ORDER.index(n) * 18)
    def blob(n, r, sa, sr, k):
        d = np.angle(np.exp(1j * (aa - ctr(n)))) * rr; return k * np.exp(-(d / sa) ** 2 - ((rr - r) / sr) ** 2)
    TM, DM = (R['tIn'] + R['tOut']) / 2, (R['dIn'] + R['dOut']) / 2
    heat = blob(20, TM, 15, 9, 1) + blob(20, TM, 32, 22, .45) + blob(19, TM, 14, 9, .7) + blob(19, TM, 28, 20, .28) + blob(18, TM, 13, 10, .3) + .75 * np.exp(-(rr / 13) ** 2) + blob(20, DM, 14, 8, .32) + blob(16, DM, 13, 7, .32) + blob(8, DM, 12, 7, .2) + blob(17, TM, 12, 9, .22) + blob(5, TM, 18, 14, .2) + blob(1, TM, 18, 14, .2) + .035 * (rr < R['dOut'])
    P = heat.reshape(-1) / heat.sum(); nh = 5200; pick = rng.choice(N * N, nh, p=P); ph = heat.reshape(-1)[pick]
    rank = np.clip(rng.random(nh) * .8 + .25 * ph / heat.max(), 0, 1)
    for p, q in sorted(zip(pick, rank), key=lambda t: t[1]):
        y, x = divmod(int(p), N); y += rng.random() - .5; x += rng.random() - .5; rad = rng.uniform(.26, .46) * px; k = int(rad + 3); y0, x0 = max(0, int(y) - k), max(0, int(x) - k); s = np.s_[y0:y0 + 2 * k + 1, x0:x0 + 2 * k + 1]
        gy, gx = np.mgrid[s]; a = np.clip(rad + .5 - np.hypot(gy - y, gx - x), 0, 1); hol[s] = np.maximum(hol[s], a * (.36 + .64 * q))
    out = np.where(hol > .30, hol, np.clip(heat / heat.max(), 0, 1) ** .6 * .26)
    from PIL import Image
    Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/face_holes.png')

# ---------------------------------------------------------------- tile of cut fibre ends
if what == 'tile':
    TL = 60.0; cam(TL)
    def pn(P, per, seed):  # tileable value noise, period in cells
        g = np.random.default_rng(seed).random((per, per)); u = (P[:, 0] / TL + .5) * per; v = (P[:, 1] / TL + .5) * per; i, j = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = u - i, v - j; fu, fv = fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv)
        return (g[i % per, j % per] * (1 - fu) + g[(i + 1) % per, j % per] * fu) * (1 - fv) + (g[i % per, (j + 1) % per] * (1 - fu) + g[(i + 1) % per, (j + 1) % per] * fu) * fv
    s = .29; nx = int(TL / s); ny = int(TL / (s * .866)); ny += ny % 2; ix, iy = np.meshgrid(np.arange(nx), np.arange(ny)); P = np.stack([(ix + .5 * (iy % 2)) * TL / nx, iy * TL / ny], -1).reshape(-1, 2) - TL / 2
    P += rng.normal(0, .07, P.shape); P = (P + TL / 2) % TL - TL / 2; n = len(P)
    big, mid, sml = pn(P, 11, 1), pn(P, 34, 2), pn(P, 70, 3)
    rad = np.clip(rng.normal(.168, .032, n), .09, .26); z = (mid - .5) * .55 + (sml - .5) * .55 + (big - .5) * .3 + rng.normal(0, .085, n)
    tilt = np.stack([pn(P, 40, 5) - .5, pn(P, 40, 6) - .5], 1) * .9 + rng.normal(0, .16, (n, 2))
    val = .74 + .22 * (sml - .5) + .20 * (mid - .5) + rng.normal(0, .085, n); fleck = rng.random(n); val = np.where(fleck < .035, val * .45, np.where(fleck > .955, val * 1.32, val)); val = np.clip(val, .12, 1)
    wrap = [];
    for dx in (-TL, 0, TL):
        for dy in (-TL, 0, TL): Q = P + [dx, dy]; k = np.all(np.abs(Q) < TL / 2 + 1.0, 1); wrap.append((Q[k], np.where(k)[0]))
    Q = np.concatenate([w[0] for w in wrap]); I = np.concatenate([w[1] for w in wrap]); m_ = len(Q); K = 7; a = np.arange(K) / K * 2 * np.pi
    rot = rng.random(n)[I] * 6.28; r = rad[I]; t = tilt[I]; ca = np.cos(a[None] + rot[:, None]); sa = np.sin(a[None] + rot[:, None])
    def loop(k, zz): x = Q[:, 0:1] + ca * (r * k)[:, None] + t[:, 0:1] * zz; y = Q[:, 1:2] + sa * (r * k)[:, None] + t[:, 1:2] * zz; h = z[I][:, None] + zz + (ca * t[:, 0:1] + sa * t[:, 1:2]) * -(r * k)[:, None] * .8; return np.stack([x, y, h], -1)
    L = [loop(1.05, -1.6), loop(1.0, -.12), loop(.72, .03)]; V = np.stack(L, 1).reshape(m_, 3 * K, 3); base = (np.arange(m_) * 3 * K)[:, None]; F4 = []
    for k in range(2):
        for j in range(K): F4.append(np.concatenate([base + k * K + j, base + k * K + (j + 1) % K, base + (k + 1) * K + (j + 1) % K, base + (k + 1) * K + j], 1))
    cap = base + 2 * K + np.arange(K)[None]; fib = mesh('fib', V.reshape(-1, 3), [np.concatenate(F4), cap], False, np.repeat(val[I], 3 * K)[:, None] * np.ones(3))
    # loose hairs lying over the cut face
    HV, HF, HC, b = [], [], [], 0
    for _ in range(300):
        p = rng.uniform(-TL / 2, TL / 2, 2); an = rng.random() * 6.28; ln = rng.uniform(1.2, 4.2); bend = rng.normal(0, .5); q = [p + ln * u * np.array([math.cos(an + bend * u), math.sin(an + bend * u)]) for u in np.linspace(0, 1, 7)]; c = rng.uniform(.75, 1.05)
        for dx in (-TL, 0, TL):
            for dy in (-TL, 0, TL):
                W = np.array(q) + [dx, dy]
                if np.any(np.all(np.abs(W) < TL / 2 + .5, 1)): v, f = tube(W, .05, .36, 5); HV.append(v); HF.append(f + b); HC.append(np.full((len(v), 3), c)); b += len(v)
    hair = mesh('hair', np.concatenate(HV), np.concatenate(HF), True, np.concatenate(HC)); fl = mesh('floor', [[-60, -60, -1.7], [60, -60, -1.7], [60, 60, -1.7], [-60, 60, -1.7]], [[0, 1, 2, 3]], cols=np.full((4, 3), .1))
    mm_ = M('v'); e = emit_from(mm_, mm_.n('VertexColor', {'layer_name': 'col'}).outputs[0]); passes('tile', [fib, hair, fl], [e, e, e], SPP)

# ---------------------------------------------------------------- what the board hangs in (lit neutral, top softbox, so the game only grades it)
if what.startswith('sur_'):
    SF = 770.0; cam(SF); sc.cycles.use_denoising = True; sc.cycles.samples = SPP; sc.view_settings.view_transform = 'Standard'
    BG.inputs[1].default_value = .22
    ld = bpy.data.lights.new('k', 'AREA'); ld.shape = 'RECTANGLE'; ld.size = 4.5; ld.size_y = 2; ld.energy = 430; lo = bpy.data.objects.new('k', ld); sc.collection.objects.link(lo); lo.location = (0, 6.2, 5.6); lo.rotation_euler = (math.radians(-46), 0, 0)
    def lathe(name, prof, mat, n=360):
        a = np.linspace(0, 2 * np.pi, n, endpoint=False); V = np.concatenate([np.stack([p * np.cos(a), p * np.sin(a), np.full(n, z)], 1) for p, z in prof]); i = np.arange(n); j = (i + 1) % n
        return mesh(name, V, np.concatenate([np.stack([k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i], 1) for k in range(len(prof) - 1)]), True, mat=mat)
    blk = M('blk').bsdf((.012, .012, .013, 1), .8); lathe('board', [(0, 9), (224, 9), (225.5, 7.5), (225.5, -29)], blk)   # the board itself, for its shadow
    if what == 'sur_pub':
        # old timber cabinet back: 95 mm boards, dark stain, worn varnish, dart holes, chalk
        m = M('wood'); co = m.n('TexCoord').outputs['Object']; oi = m.n('ObjectInfo').outputs['Random']
        st = m.n('Combine' + 'XYZ', None, X=m.mul(m.n('SeparateXYZ', None, Vector=co).outputs[0], 9.), Y=m.mul(m.n('SeparateXYZ', None, Vector=co).outputs[1], .55), Z=m.mul(oi, 40.)).outputs[0]
        gr = m.noise(3.2, 8, st, .62); pore = m.noise(24, 3, st, .7); wear = m.noise(1.6, 5, co, .6); scr = m.noise(5, 6, m.n('CombineXYZ', None, X=m.mul(m.n('SeparateXYZ', None, Vector=co).outputs[0], 1.), Y=m.mul(m.n('SeparateXYZ', None, Vector=co).outputs[1], 14.), Z=3.).outputs[0], .7)
        c = m.mix(m.rng(gr, .32, .7, 0, 1), (.030, .013, .006, 1), (.135, .062, .026, 1)); c = m.scale(c, m.rng(oi, 0, 1, .72, 1.25)); c = m.mix(m.rng(pore, .58, .68, 0, .55), c, (.012, .006, .003, 1)); c = m.mix(m.rng(wear, .56, .74, 0, .5), c, (.20, .115, .058, 1)); c = m.mix(m.rng(scr, .70, .74, 0, .35), c, (.28, .19, .11, 1))
        wood = m.bsdf(c, .46, 0, m.add(m.mul(gr, .5), m.mul(pore, -.5)), .012, .8)
        for k in range(-5, 5):
            x0, x1 = k * 95 + 47.5 + .9, (k + 1) * 95 + 47.5 - .9; b = 1.6; o = mesh(f'p{k}', [[x0, -480, -36], [x0 + b, -480, -29], [x1 - b, -480, -29], [x1, -480, -36], [x0, 480, -36], [x0 + b, 480, -29], [x1 - b, 480, -29], [x1, 480, -36]], [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6]], mat=wood)
        mesh('gapb', [[-500, -500, -38], [500, -500, -38], [500, 500, -38], [-500, 500, -38]], [[0, 1, 2, 3]], mat=blk)
        hole = M('hole').bsdf((.003, .002, .001, 1), 1); V, F, b = [], [], 0
        for _ in range(420):
            a = math.pi / 2 + rng.normal(0, .55 if rng.random() < .7 else 2.2); r = 232 + abs(rng.normal(0, 55)); x, y = r * math.cos(a), r * math.sin(a); s = rng.uniform(.6, 1.15); t = np.arange(8) / 8 * 6.283; V.append(np.stack([x + s * np.cos(t), y + s * 1.2 * np.sin(t), np.full(8, -28.8)], 1)); F.append(np.arange(8)[None] + b); b += 8
        mesh('holes', np.concatenate(V), np.concatenate(F), mat=hole)
    else:
        m = M('pu'); co = m.n('TexCoord').outputs['Object']; vor = m.n('TexVoronoi', None, Vector=co, Scale=62.).outputs[0]; n1 = m.noise(140, 3, co); w = m.noise(2.4, 5, co); sc2 = m.noise(17, 5, co, .7)
        c = m.mix(m.rng(w, .5, .72, 0, .5), (.030, .030, .032, 1), (.060, .058, .056, 1)); c = m.mix(m.rng(sc2, .68, .74, 0, .4), c, (.13, .125, .12, 1)); pu = m.bsdf(c, .58, 0, m.add(m.mul(vor, .7), m.mul(n1, .3)), .014, .55)
        lathe('ring', [(226.6, -29), (226.6, -5), (228.2, -.6), (232, 1), (262, 1.6), (266, .6), (267.5, -1.4), (269, .6), (273, 1.8), (330, 1.2), (346, -1.5), (356, -8), (360, -18), (361, -29)], pu, 480)
        mesh('wall', [[-500, -500, -30], [500, -500, -30], [500, 500, -30], [-500, 500, -30]], [[0, 1, 2, 3]], mat=M('wl').bsdf((.02, .02, .022, 1), .9))
    render(f'{OUT}/{what}.png', depth='8')
