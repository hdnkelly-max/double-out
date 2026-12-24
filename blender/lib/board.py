# THE dartboard, for every Blender scene (venues, home, title, props). One board everywhere: the same art, bed order and radii the game scores with.
#   import sys; sys.path.insert(0, '<repo>/blender/lib'); from board import add_board, add_dart
#   b = add_board(location=(0, 2, 1.73), rotation=(math.pi / 2, 0, 0), surround='pu')      # metres; this rotation hangs it on a wall and faces it toward -Y
#   add_dart(b, 0, 103, flight=(.7, .02, .03))                                             # dart stuck at x, y in mm from the bull (y up): this one is in treble 20
# surround: 'pub' (old timber cabinet back, 770 mm square), 'pu' (black moulded ring, 722 mm), None (bare board). led=2.0 lights the ring channel of the 'pu' surround (Palace).
# wear 0..1 adds the pinholes and the pale furry halo (pub 1, RSA .66, hall .4, stages .2 or less). lod=1 leaves out the fibre map and numeral roundness for boards far from the lens.
# Local frame: face in XY, +Y up, +Z out toward the thrower, origin at the bull. bpy is only needed for add_*; the shape functions are plain numpy (mm).
import os, re, json, math
import numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); ART = os.path.join(ROOT, 's4', 'look', 'board')
_eng = open(os.path.join(ROOT, 'engine.js')).read()
ORDER = json.loads(re.search(r'const ORDER=(\[[^\]]+\])', _eng).group(1))
R = {k: float(v) for k, v in re.findall(r'(\w+):([\d.]+)', re.search(r'const R=\{([^}]+)\}', _eng).group(1))}
NUM = json.loads(re.search(r'/\*NUM\*/(.*?)/\*END\*/', open(os.path.join(ROOT, 'tc', 'look', '20board.js')).read(), re.S).group(1))
FACE = 451.0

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

def steel_mesh(lod=0):
    V, F, b, W = [], [], 0, NUM['wire']
    def put(v, f):
        nonlocal b; V.append(v); F.append(f + b); b += len(v)
    for k in ('bull', 'obull', 'tIn', 'tOut', 'dIn', 'dOut'): put(*ring_blade(R[k], W['w'], W['h'], 360 if not lod else 120))
    for i in range(20): put(*spoke_blade(math.radians(90 - i * 18 - 9), R['obull'], R['dOut'], W['w'], W['h']))
    for p in numeral_paths(): put(*tube(p, NUM['t'], NUM['t'] + .6, 10 if not lod else 5))
    a = np.linspace(0, 2 * np.pi, 241); put(*tube(np.stack([NUM['hoop'] * np.cos(a), NUM['hoop'] * np.sin(a)], 1), NUM['t'], NUM['t'] + .6, 10 if not lod else 5)); return np.concatenate(V), np.concatenate(F)

# ---------------------------------------------------------------- Blender side
def _obj(name, V, F, mat, parent, col, smooth=True, uv=None):
    import bpy
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(map(int, f)) for f in F]); me.update()
    if uv is not None:
        l = me.uv_layers.new(name='UVMap')
        for lp in me.loops: l.data[lp.index].uv = uv[lp.vertex_index]
    for p in me.polygons: p.use_smooth = smooth
    me.materials.append(mat); o = bpy.data.objects.new(name, me); col.objects.link(o); o.parent = parent; return o

def _nodes(name):
    import bpy
    m = bpy.data.materials.new(name)
    if not m.node_tree: m.use_nodes = True
    t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); p = t.nodes.new('ShaderNodeBsdfPrincipled'); t.links.new(p.outputs[0], o.inputs[0]); return m, t, p

def _img(t, n, data=False, uvs=None):
    import bpy
    i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(os.path.join(ART, n + '.webp'), check_existing=True); i.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; i.interpolation = 'Cubic'
    if uvs is not None: t.links.new(uvs, i.inputs[0])
    return i

def _n(t, ty, a=None, b=None, c=None, **pr):
    n = t.nodes.new('ShaderNode' + ty)
    for k, v in pr.items(): setattr(n, k, v)
    for i, v in enumerate((a, b, c)):
        if v is None: continue
        if hasattr(v, 'links'): t.links.new(v, n.inputs[i])
        else: n.inputs[i].default_value = v
    return n

def face_material(wear=0.0, lod=0):
    m, t, p = _nodes('board sisal'); L = t.links; p.inputs['Roughness'].default_value = .88
    for k, v in (('Specular IOR Level', .25), ('Sheen Weight', .25), ('Sheen Roughness', .6)):
        if k in p.inputs: p.inputs[k].default_value = v
    col = _img(t, 'face').outputs[0]; nrm = _img(t, 'normal', True).outputs[0]
    if not lod:
        uv = _n(t, 'TexCoord').outputs['UV']; s = _n(t, 'SeparateColor', _img(t, 'sisal', True, _n(t, 'VectorMath', uv, (FACE / 60,) * 3, operation='MULTIPLY').outputs[0]).outputs[0])
        g = _n(t, 'Math', s.outputs[1], 2.0, operation='MULTIPLY').outputs[0]; g = _n(t, 'MapRange', g, 0.0, 2.0).outputs[0].node; g.inputs[3].default_value = .4; g.inputs[4].default_value = 1.6
        col = _n(t, 'VectorMath', col, g.outputs[0], operation='MULTIPLY').outputs[0]
        fx = _n(t, 'CombineXYZ', s.outputs[0], s.outputs[2], .5).outputs[0]; nrm = _n(t, 'VectorMath', _n(t, 'VectorMath', nrm, fx, operation='ADD').outputs[0], (.5, .5, .5), operation='SUBTRACT').outputs[0]
    if wear > 0:
        h = _n(t, 'SeparateColor', _img(t, 'holes', True).outputs[0]).outputs[1]; heat = _n(t, 'MapRange', h, .02, .26).outputs[0]
        pale = _n(t, 'Mix', data_type='RGBA'); L.new(_n(t, 'Math', heat, .36 * wear, operation='MULTIPLY').outputs[0], pale.inputs[0]); L.new(col, pale.inputs[6]); pale.inputs[7].default_value = (.33, .25, .155, 1)
        hole = _n(t, 'MapRange', h, 1.02 - wear * .72, 1.10 - wear * .72).outputs[0]; dk = _n(t, 'Mix', data_type='RGBA'); L.new(hole, dk.inputs[0]); L.new(pale.outputs[2], dk.inputs[6]); dk.inputs[7].default_value = (.01, .008, .006, 1); col = dk.outputs[2]
    L.new(col, p.inputs['Base Color']); nm = t.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = .9; L.new(nrm, nm.inputs['Color']); L.new(nm.outputs[0], p.inputs['Normal']); return m

def plain(name, col, rough=.5, metal=0.0, emit=None):
    m, t, p = _nodes(name); p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if emit: p.inputs['Emission Color'].default_value = (*col, 1); p.inputs['Emission Strength'].default_value = emit
    return m

def _lathe(prof, n=48):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); V = np.concatenate([np.stack([r * np.cos(a), r * np.sin(a), np.full(n, z)], 1) for r, z in prof]); i = np.arange(n); j = (i + 1) % n
    return V, np.concatenate([np.stack([k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i], 1) for k in range(len(prof) - 1)])

def add_board(location=(0, 0, 0), rotation=(math.pi / 2, 0, 0), scale=1.0, surround='pu', wear=0.1, led=0.0, lod=0, collection=None, name='dartboard'):
    import bpy
    col = collection or bpy.context.scene.collection; root = bpy.data.objects.new(name, None); col.objects.link(root); root.location = location; root.rotation_euler = rotation; root.scale = (scale,) * 3; mm = .001
    a = np.linspace(0, 2 * np.pi, 180, endpoint=False); V = np.concatenate([[[0, 0, 0]], np.stack([225.4 * np.cos(a), 225.4 * np.sin(a), 0 * a], 1)]); F = [(0, 1 + i, 1 + (i + 1) % 180) for i in range(180)]
    _obj(name + ' face', V * mm, F, face_material(wear, lod), root, col, False, [(v[0] / FACE + .5, v[1] / FACE + .5) for v in V])
    st = plain('board steel', (.82, .83, .84), .36, .85); v, f = steel_mesh(lod); _obj(name + ' steel', v * mm, f, st, root, col)
    v, f = _lathe([(225.4, 0), (226, -1), (226, -37), (0, -37)], 128); _obj(name + ' rim', v * mm, f, plain('board band', (.02, .02, .022), .5, .3), root, col)
    if surround == 'pu':
        pu = plain('surround pu', (.028, .028, .03), .55); v, f = _lathe([(226.6, -37), (226.6, -13), (228.2, -8.6), (232, -7), (262, -6.4), (266, -7.4), (267.5, -9.4), (269, -7.4), (273, -6.2), (330, -6.8), (346, -9.5), (356, -16), (360, -26), (361, -37)], 192); _obj(name + ' surround', v * mm, f, pu, root, col)
        if led: v, f = _lathe([(265.2, -7), (265.6, -5.6), (268.4, -5.6), (268.8, -7)], 192); _obj(name + ' led', v * mm, f, plain('board led', (.85, .93, 1), .5, 0, led * 6), root, col)
    elif surround == 'pub':
        m, t, p = _nodes('board cabinet'); s = _n(t, 'VectorMath', _img(t, 'sur_pub').outputs[0], (1.7, 1.7, 1.7), operation='MULTIPLY'); t.links.new(s.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .5
        q = 385; z = -36; _obj(name + ' cabinet', np.array([[-q, -q, z], [q, -q, z], [q, q, z], [-q, q, z]]) * mm, [(0, 1, 2, 3)], m, root, col, False, [(0, 0), (1, 0), (1, 1), (0, 1)])
        wd = plain('cabinet frame', (.055, .026, .012), .42)
        for x0, x1, y0, y1 in ((-q - 22, -q, -q - 22, q + 22), (q, q + 22, -q - 22, q + 22), (-q, q, q, q + 22), (-q, q, -q - 22, -q)):
            P = [(x, y, zz) for zz in (-44, 24) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]; o = _obj(name + ' frame', np.array(P) * mm, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], wd, root, col, False); bv = o.modifiers.new('b', 'BEVEL'); bv.width = .003; bv.segments = 3
    return root

def add_dart(board, x=0.0, y=103.0, flight=(.7, .02, .03), barrel=(.52, .53, .55), shaft=(.02, .02, .022), pitch=19.0, yaw=0.0, roll=45.0, collection=None):
    """a real 23 g steel-tip dart stuck in the board at x, y mm from the bull (y up), nose down by pitch degrees"""
    import bpy
    col = collection or bpy.context.scene.collection; root = bpy.data.objects.new('dart', None); col.objects.link(root); root.parent = board; root.location = (x / 1000, y / 1000, -.004); root.rotation_euler = (math.radians(-pitch), math.radians(yaw), 0); mm = .001
    def put(n, prof, m, seg=24): v, f = _lathe(prof, seg); return _obj('dart ' + n, v * mm, f, m, root, col)
    put('point', [(0, 0), (.3, 1), (.85, 8), (1.12, 15), (1.12, 33)], plain('point', (.7, .7, .72), .18, 1)); g = [(1.2, 32), (2.6, 33.2), (3.1, 35)]
    for k in range(9): z = 37 + k * 2.2; g += [(3.25, z), (3.25, z + 1.3), (2.95, z + 1.5), (2.95, z + 2.0)]
    g += [(3.3, 60), (3.3, 64)]
    for k in range(7): z = 66 + k * 2.2; g += [(3.2, z), (3.2, z + 1.3), (2.9, z + 1.5), (2.9, z + 2.0)]
    put('barrel', g + [(2.8, 83), (2.4, 84)], plain('tungsten', barrel, .24, 1), 32); put('shaft', [(2.6, 84), (2.8, 86), (2.1, 88), (2.1, 118), (2.6, 121), (2.5, 129), (0, 130)], plain('shaft', shaft, .35))
    fm = plain('flight', flight, .4)
    if 'Transmission Weight' in fm.node_tree.nodes['Principled BSDF'].inputs if 'Principled BSDF' in fm.node_tree.nodes else False: fm.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = .12
    o = [(0, 92), (8, 101), (16.5, 113), (18, 118), (18, 127), (15, 131.5), (0, 132.5)]
    for k in range(4):
        a = math.radians(roll + 90 * k); c, s = math.cos(a), math.sin(a); v = [(r * c - s * .0009 * r * r * 3, r * s + c * .0009 * r * r * 3, z) for r, z in o]; e = _obj('dart flight', np.array(v) * mm, [tuple(range(len(o)))], fm, root, col, False); sd = e.modifiers.new('t', 'SOLIDIFY'); sd.thickness = .00015
    return root
