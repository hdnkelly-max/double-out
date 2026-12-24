# TOPS look: 3D venue kit for Palace, Trans-Tasman and the Pro Tour floor (agent venues-c, 24 Dec 2026).
# Units are metres, z up. Board helpers face -y (viewer stands at -y, sees +x on the right).
import bpy, bmesh, math, os, random, json, sys
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.environ.get('SITE', '/tmp/venc/site')
OUT = os.environ.get('OUT', '/tmp/venc/out')
TMP = os.environ.get('VTMP', '/tmp/venc/tmp'); os.makedirs(TMP, exist_ok=True); os.makedirs(OUT, exist_ok=True)
BEBAS = os.path.join(HERE, 'fonts', 'bebas.ttf')
V = Vector
RNG = random.Random(180)

# ---------- scene ----------
def reset():
    POST.update(beams=[], glints=[], glow=[])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    w = bpy.data.worlds.new('w'); sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
    RNG.seed(180); _M.clear()
    return sc

def link(o, coll=None):
    (coll or bpy.context.scene.collection).objects.link(o); return o

# ---------- light groups ----------
# weight of each kind of light in (base, a, b, c): a = beams and wash, b = phones, LED wall, pyro, c = LED walkway spill
GW = dict(base=(1, 0, 0, 0), beam=(.25, .75, 0, 0), wash=(.4, .6, 0, 0), phone=(.3, 0, .7, 0), led=(.62, 0, .38, 0), pyro=(0, 0, 1, 0), walk=(0, 0, 0, 1))
GI = dict(base=0, a=1, b=2, c=3)
def set_group(g):
    """Scale every light and emissive material to its share of group g ('full' = base + a + b)."""
    w = lambda k: sum(GW[k][:3]) if g == 'full' else GW[k][GI[g]]
    for l in bpy.data.lights:
        if 'e0' not in l: l['e0'] = l.energy
        l.energy = l['e0'] * w(l.get('g', 'base'))
    for o in bpy.data.objects:
        if o.type == 'LIGHT': o.hide_render = o.data.energy <= 0
    for m in bpy.data.materials:
        if 'g' not in m: continue
        nt = m.node_tree; b = nt.nodes.get('Gain')
        if b: b.inputs[1].default_value = m['s0'] * w(m['g']); continue
        for n in nt.nodes:
            i = n.inputs.get('Emission Strength') if n.type == 'BSDF_PRINCIPLED' else n.inputs.get('Strength') if n.type == 'EMISSION' else None
            if i is not None:
                if 's0' not in m: m['s0'] = i.default_value
                i.default_value = m['s0'] * w(m['g'])

# ---------- materials ----------
_M = {}
def _nt(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; return m, nt, nt.nodes['Principled BSDF']

def mat(name, col=(.5, .5, .5), rough=.5, metal=0., var=.12, scale=6., bump=0., bscale=40., coat=0., colvar=.15, spec=.5, aniso=None):
    """Principled with roughness and colour break-up in object space, plus optional fine bump."""
    if name in _M: return _M[name]
    m, nt, b = _nt(name); N, L = nt.nodes, nt.links
    tc = N.new('ShaderNodeNewGeometry')
    n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = scale; n1.inputs['Detail'].default_value = 6; n1.inputs['Roughness'].default_value = .65
    mp = N.new('ShaderNodeMapping'); L.new(tc.outputs['Position'], mp.inputs['Vector'])
    if aniso: mp.inputs['Scale'].default_value = aniso
    L.new(mp.outputs[0], n1.inputs['Vector'])
    r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .3; r.inputs['From Max'].default_value = .7
    r.inputs['To Min'].default_value = max(.02, rough - var); r.inputs['To Max'].default_value = min(1, rough + var)
    L.new(n1.outputs[0], r.inputs['Value']); L.new(r.outputs[0], b.inputs['Roughness'])
    cr = N.new('ShaderNodeMapRange'); cr.inputs['From Min'].default_value = .3; cr.inputs['From Max'].default_value = .7
    cr.inputs['To Min'].default_value = 1 - colvar; cr.inputs['To Max'].default_value = 1 + colvar
    L.new(n1.outputs[0], cr.inputs['Value'])
    vm = N.new('ShaderNodeVectorMath'); vm.operation = 'SCALE'; vm.inputs[0].default_value = col[:3]; L.new(cr.outputs[0], vm.inputs['Scale'])
    L.new(vm.outputs[0], b.inputs['Base Color'])
    b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .06
    if bump:
        n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = bscale; n2.inputs['Detail'].default_value = 4; L.new(mp.outputs[0], n2.inputs['Vector'])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .01
        L.new(n2.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    _M[name] = m; return m

def emit(name, col=(1, 1, 1), s=1., light=True, grp='base'):
    if name in _M: return _M[name]
    m, nt, b = _nt(name); N, L = nt.nodes, nt.links; N.remove(b)
    e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (*col[:3], 1); e.inputs[1].default_value = s
    L.new(e.outputs[0], N['Material Output'].inputs[0])
    m.cycles.emission_sampling = 'AUTO' if light else 'NONE'; m['g'] = grp
    _M[name] = m; return m

def led(name, img, s=2., seams=None, gloss=.25, light=True, grp='led'):
    """LED wall: image as emission on a black glossy panel, with module seams (nx, ny)."""
    if name in _M: return _M[name]
    m, nt, b = _nt(name); N, L = nt.nodes, nt.links
    b.inputs['Base Color'].default_value = (.008, .008, .009, 1); b.inputs['Roughness'].default_value = gloss
    t = N.new('ShaderNodeTexImage'); t.image = img; t.extension = 'EXTEND'
    L.new(t.outputs[0], b.inputs['Emission Color'])
    if seams:
        uv = N.new('ShaderNodeTexCoord'); br = N.new('ShaderNodeTexBrick'); br.offset = 0
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (seams[0], seams[1], 1); L.new(uv.outputs['UV'], mp.inputs[0]); L.new(mp.outputs[0], br.inputs['Vector'])
        br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = 1; br.inputs['Row Height'].default_value = 1; br.inputs['Mortar Size'].default_value = .006
        br.inputs['Color1'].default_value = br.inputs['Color2'].default_value = (1, 1, 1, 1); br.inputs['Mortar'].default_value = (.35, .35, .35, 1)
        ml = N.new('ShaderNodeMath'); ml.name = 'Gain'; m['s0'] = s; ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = s; L.new(br.outputs['Color'], ml.inputs[0]); L.new(ml.outputs[0], b.inputs['Emission Strength'])
    else: b.inputs['Emission Strength'].default_value = s
    m.cycles.emission_sampling = 'AUTO' if light else 'NONE'; m['g'] = grp
    _M[name] = m; return m

def printed(name, img, rough=.35, coat=.3):
    if name in _M: return _M[name]
    m, nt, b = _nt(name); N, L = nt.nodes, nt.links
    t = N.new('ShaderNodeTexImage'); t.image = img; L.new(t.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .15
    _M[name] = m; return m

def bimg(name, pil):
    p = os.path.join(TMP, name + '.png'); pil.convert('RGB').save(p)
    i = bpy.data.images.load(p); i.name = name; return i

# ---------- mesh building ----------
class MB:
    """Collects chamfered boxes, tubes and quads into one mesh."""
    def __init__(s): s.v = []; s.f = []; s.uv = {}; s.sm = []
    def _add(s, vs, fs, smooth=False, uvs=None):
        k = len(s.v); s.v += [tuple(v) for v in vs]
        for i, f in enumerate(fs):
            s.f.append(tuple(k + a for a in f)); s.sm.append(smooth)
            if uvs: s.uv[len(s.f) - 1] = uvs[i]
    def box(s, c, size, ch=.01, rot=None):
        hx, hy, hz = [a / 2 for a in size]; ch = min(ch, hx * .49, hy * .49, hz * .49); vs = []; idx = {}
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    for ax in range(3):
                        p = [sx * hx, sy * hy, sz * hz]
                        for a in range(3):
                            if a != ax: p[a] -= [sx, sy, sz][a] * ch
                        idx[(sx, sy, sz, ax)] = len(vs); vs.append(V(p))
        fs = []
        def face(pts, n):
            a, b, c_ = [vs[i] for i in pts[:3]]
            fs.append(tuple(pts if (b - a).cross(c_ - a).dot(n) > 0 else pts[::-1]))
        for ax in range(3):
            o = [a for a in range(3) if a != ax]
            for sg in (-1, 1):
                q = []
                for u, w in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    k = [0, 0, 0]; k[ax] = sg; k[o[0]] = u; k[o[1]] = w; q.append(idx[(*k, ax)])
                n = V((0, 0, 0)); n[ax] = sg; face(q, n)
            for u in (-1, 1):
                for w in (-1, 1):
                    q = []
                    for sg, a in ((-1, o[0]), (1, o[0]), (1, o[1]), (-1, o[1])):
                        k = [0, 0, 0]; k[ax] = sg; k[o[0]] = u; k[o[1]] = w; q.append(idx[(*k, a)])
                    n = V((0, 0, 0)); n[o[0]] = u; n[o[1]] = w; face(q, n)
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1): face([idx[(sx, sy, sz, a)] for a in range(3)], V((sx, sy, sz)))
        M = Matrix.Translation(V(c)) @ (rot.to_4x4() if rot is not None else Matrix())
        s._add([M @ v for v in vs], fs)
    def tube(s, a, b, r, n=8, r2=None, cap=True):
        a, b = V(a), V(b); d = b - a
        if d.length < 1e-6: return
        q = d.to_track_quat('Z', 'Y'); r2 = r if r2 is None else r2; vs = []
        for p, rr in ((a, r), (b, r2)):
            for i in range(n):
                t = 2 * math.pi * i / n; vs.append(p + q @ V((rr * math.cos(t), rr * math.sin(t), 0)))
        s._add(vs, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], True)
        if cap: s._add(vs[:n], [tuple(range(n))[::-1]]); s._add(vs[n:], [tuple(range(n))])
    def lathe(s, prof, c=(0, 0, 0), n=24, M=None):
        vs = []; m = len(prof); M = M or Matrix.Translation(V(c))
        for i in range(n):
            t = 2 * math.pi * i / n
            for r, z in prof: vs.append(M @ V((r * math.cos(t), r * math.sin(t), z)))
        s._add(vs, [(i * m + j, ((i + 1) % n) * m + j, ((i + 1) % n) * m + j + 1, i * m + j + 1) for i in range(n) for j in range(m - 1)], True)
    def quad(s, a, b, c, d, uv=((0, 0), (1, 0), (1, 1), (0, 1))): s._add([a, b, c, d], [(0, 1, 2, 3)], uvs=[uv])
    def obj(s, name, m, coll=None, loc=None, rot=None):
        me = bpy.data.meshes.new(name); me.from_pydata(s.v, [], s.f)
        me.polygons.foreach_set('use_smooth', s.sm)
        if s.uv:
            u = me.uv_layers.new(name='UVMap').data
            for fi, uv in s.uv.items():
                p = me.polygons[fi]
                for k, li in enumerate(p.loop_indices): u[li].uv = uv[k]
        me.materials.append(m); me.update()
        o = bpy.data.objects.new(name, me); link(o, coll)
        if loc is not None: o.location = loc
        if rot is not None: o.rotation_euler = rot
        return o

def panel(name, w, h, m, loc, rotz=0., tilt=0., depth=.12, frame=None, coll=None):
    """Flat panel facing -y (before rotz) with image UVs, plus a dark carcass behind."""
    M = Matrix.Translation(V(loc)) @ Matrix.Rotation(rotz, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X')
    b = MB(); b.quad(*[M @ V(p) for p in ((-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2))]); o = b.obj(name, m, coll)
    c = MB(); q = M.to_3x3(); c.box(M @ V((0, depth / 2 + .004, 0)), (w + .06, depth, h + .06), .012, q)
    c.obj(name + '_c', frame or mat('blackmetal', (.02, .02, .022), .4, .6), coll); return o

def truss(b, p0, p1, s=.36, r=.024, step=.42):
    """Aluminium box truss into builder b."""
    p0, p1 = V(p0), V(p1); d = (p1 - p0); L = d.length; d.normalize()
    up = V((0, 0, 1)) if abs(d.z) < .9 else V((0, 1, 0)); x = d.cross(up).normalized() * s / 2; y = d.cross(x).normalized() * s / 2
    C = [x + y, x - y, -x - y, -x + y]
    for c in C: b.tube(p0 + c, p1 + c, r, 8)
    n = max(2, int(L / step))
    for i in range(n):
        a = p0 + d * (L * i / n); e = p0 + d * (L * (i + 1) / n)
        for k in range(4):
            u, w = C[k], C[(k + 1) % 4]
            b.tube(a + (u if i % 2 else w), e + (w if i % 2 else u), r * .5, 5, cap=False)
        if i % 5 == 0:
            for k in range(4): b.tube(a + C[k], a + C[(k + 1) % 4], r * .6, 5, cap=False)

ALU = lambda: mat('alu', (.62, .63, .65), .34, 1., .12, 9.)
FIXT = lambda: mat('fixture', (.018, .018, .02), .42, .2, .1)

# ---------- light list for the post pass (haze, beams, glints) ----------
POST = dict(beams=[], glints=[], glow=[])
def beam(p, tgt, col=(1, 1, 1), s=1., ang=1.6, r0=.09, L=40., grp='beam'): POST['beams'].append([list(p), list((V(tgt) - V(p)).normalized()), list(col), s, math.tan(math.radians(ang)), r0, L, GW[grp]])
def glint(p, col=(1, 1, 1), s=1., r=.02, grp='beam'): POST['glints'].append([list(p), list(col), s, r, GW[grp]])
def glow(p, col, s, grp='base'): POST['glow'].append([list(p), list(col), s, GW[grp]])

def spot(name, p, tgt, col, watts, deg=30, blend=.6, r=.12, grp='base'):
    d = bpy.data.lights.new(name, 'SPOT'); d['g'] = grp; d.energy = watts; d.color = col[:3]; d.spot_size = math.radians(deg); d.spot_blend = blend; d.shadow_soft_size = r
    o = link(bpy.data.objects.new(name, d)); o.location = p; o.rotation_euler = (V(tgt) - V(p)).to_track_quat('-Z', 'Y').to_euler(); return o
def area(name, p, tgt, col, watts, sx=1., sy=1., grp='base', gloss=False):
    d = bpy.data.lights.new(name, 'AREA'); d['g'] = grp; d.energy = watts; d.color = col[:3]; d.shape = 'RECTANGLE'; d.size = sx; d.size_y = sy
    o = link(bpy.data.objects.new(name, d)); o.location = p; o.rotation_euler = (V(tgt) - V(p)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_glossy = gloss; return o

def mover(p, tgt, col=(1, 1, 1), s=1., watts=0, ang=1.7, L=40., lens=30., size=1., hang=True, deg=None):
    """Moving-head fixture at p aimed at tgt: base, yoke, head, lens; registers beam and glint."""
    p, tgt = V(p), V(tgt); d = (tgt - p).normalized(); k = size; up = 1 if hang else -1
    b = MB(); b.box(p + V((0, 0, .34 * k * up)), (.34 * k, .26 * k, .16 * k), .015)
    yaw = math.atan2(d.y, d.x) - math.pi / 2; q = Matrix.Rotation(yaw, 3, 'Z')
    for sx in (-1, 1): b.box(p + q @ V((sx * .17 * k, 0, .12 * k * up)), (.05 * k, .1 * k, .34 * k), .012, q)
    b.tube(p - d * .2 * k, p + d * .16 * k, .115 * k, 16, .13 * k); b.tube(p - d * .28 * k, p - d * .2 * k, .07 * k, 16, .115 * k)
    b.tube(p + d * .16 * k, p + d * .2 * k, .14 * k, 16, .14 * k)
    b.obj('mover', FIXT())
    c = '%.2f_%.2f_%.2f_%.0f' % (*col, lens); l = MB(); l.tube(p + d * .2 * k, p + d * .203 * k, .118 * k, 20)
    l.obj('lens', emit('lens' + c, col, lens, False, 'beam'))
    e = p + d * .22 * k; beam(e, tgt, col, s, ang, .1 * k, L); glint(e, col, 1.0 * s, .1 * k)
    if watts: spot('mv', e, tgt, col, watts, deg or ang * 5, .5, .1, 'wash')

# ---------- dartboard ----------
ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
def sisal(name, col):
    if name in _M: return _M[name]
    m, nt, b = _nt(name); N, L = nt.nodes, nt.links
    tc = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 900; n.inputs['Detail'].default_value = 3; L.new(tc.outputs['Object'], n.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .7; mr.inputs['To Max'].default_value = 1.25; L.new(n.outputs[0], mr.inputs[0])
    vm = N.new('ShaderNodeVectorMath'); vm.operation = 'SCALE'; vm.inputs[0].default_value = col; L.new(mr.outputs[0], vm.inputs['Scale']); L.new(vm.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .88; b.inputs['Specular IOR Level'].default_value = .2
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .35; bp.inputs['Distance'].default_value = .001; L.new(n.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    _M[name] = m; return m

def dartboard(M, surround=.36, ring=None, ringcol=(1, .93, .82), rings=14., scol=(.02, .02, .022), wear=.1, lod=0):
    """The game's one board (blender/lib/board.py, look-board) at matrix M (local -y faces the thrower) with this venue's ring light. Falls back to the local model below."""
    try: from board import add_board
    except Exception as e: print('shared board missing, local model used:', e); return dartboard_local(M, surround, ring, ringcol, rings, scol)
    root = add_board(surround='pu', wear=wear, lod=lod); root.matrix_world = M @ Matrix.Translation((0, -.040, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'X'); bpy.context.view_layer.update(); objs = [o for o in root.children_recursive if o.type == 'MESH']
    if scol != (.02, .02, .022):
        for o in objs:
            if 'surround' in o.name: o.data.materials[0] = mat('foamc', scol, .7, 0, .08, bump=.2, bscale=400)
    if ring:
        R = Matrix.Rotation(math.pi / 2, 4, 'X'); r0, r1 = ring; h = MB(); h.lathe([(r0 - .02, 0), (r0 - .02, .06), (r0 - .012, .068), (r0, .068), (r0, .05), (r1, .05), (r1, .068), (r1 + .012, .068), (r1 + .02, .06), (r1 + .02, 0)], n=128, M=M @ R); objs.append(h.obj('ringh', mat('ringh', (.03, .03, .032), .25, .8)))
        l = MB(); l.lathe([(r0, .055), (r1, .055)], n=128, M=M @ R); objs.append(l.obj('ringl', emit('ringl%s' % (rings,), ringcol, rings)))
    return objs

def dartboard_local(M, surround=.36, ring=None, ringcol=(1, .93, .82), rings=14., scol=(.02, .02, .022)):
    """Regulation board centred at matrix M (local -y faces the thrower). Radii in mm from the rules."""
    objs = []; pol = lambda r, a, y=0.: V((r * math.sin(a), y, r * math.cos(a)))
    blk, wht, red, grn = (.016, .015, .014), (.74, .66, .48), (.52, .012, .014), (.008, .2, .055)
    B = {k: MB() for k in 'kwrg'}; seg = math.pi / 10
    def sector(b, r0, r1, a0, a1, y, n=6):
        for i in range(n):
            t0 = a0 + (a1 - a0) * i / n; t1 = a0 + (a1 - a0) * (i + 1) / n
            b._add([pol(r0, t0, y), pol(r0, t1, y), pol(r1, t1, y), pol(r1, t0, y)], [(0, 1, 2, 3)])
    y = -.038
    for i in range(20):
        a0 = (i - .5) * seg; a1 = a0 + seg; e = i % 2 == 0
        sector(B['k' if e else 'w'], .0159, .099, a0, a1, y); sector(B['k' if e else 'w'], .107, .162, a0, a1, y)
        for r0, r1 in ((.099, .107), (.162, .170)): sector(B['r' if e else 'g'], r0, r1, a0, a1, y)
    sector(B['k'], .170, .2255, 0, 2 * math.pi, y, 96); sector(B['g'], .00635, .0159, 0, 2 * math.pi, y, 40); sector(B['r'], .0, .00635, 0, 2 * math.pi, y - .001, 24)
    for k, c in (('k', blk), ('w', wht), ('r', red), ('g', grn)): objs.append(B[k].obj('sis_' + k, sisal('sis_' + k, c)))
    w = MB(); wr = .0007
    for i in range(20): a = (i + .5) * seg; w.tube(pol(.0159, a, y - .0008), pol(.1715, a, y - .0008), wr, 6)
    for r in (.00635, .0159, .099, .107, .162, .170):
        n = 80
        for i in range(n): w.tube(pol(r, 2 * math.pi * i / n, y - .0008), pol(r, 2 * math.pi * (i + 1) / n, y - .0008), wr, 6, cap=False)
    for r in (.186, .2175):
        for i in range(96): w.tube(pol(r, 2 * math.pi * i / 96, y - .004), pol(r, 2 * math.pi * (i + 1) / 96, y - .004), .0009, 6, cap=False)
    objs.append(w.obj('wire', mat('wire', (.75, .76, .78), .25, 1., .05)))
    fnt = bpy.data.fonts.load(BEBAS, check_existing=True)
    for i, n in enumerate(ORDER):
        c = bpy.data.curves.new('num', 'FONT'); c.body = str(n); c.font = fnt; c.size = .036; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = .0012; c.bevel_depth = .0003
        o = link(bpy.data.objects.new('num', c)); p = pol(.2015, i * seg, y - .004); o.location = p; o.rotation_euler = (math.pi / 2, 0, 0); c.materials.append(mat('numw', (.8, .8, .78), .35, .3)); objs.append(o)
    rim = MB(); R = Matrix.Rotation(math.pi / 2, 4, 'X')
    rim.lathe([(.2255, .0385), (.2275, .037), (.2275, 0), (.2, 0)], n=96, M=R); objs.append(rim.obj('rim', mat('rim', (.02, .02, .02), .4)))
    if surround:
        s = MB(); s.lathe([(.229, .0), (.229, .046), (.234, .05), (surround - .012, .05), (surround, .042), (surround, 0)], n=96, M=R); objs.append(s.obj('surround', mat('foam', scol, .8, 0, .08, bump=.25, bscale=400)))
    if ring:
        r0, r1 = ring; h = MB(); h.lathe([(r0 - .02, 0), (r0 - .02, .06), (r0 - .012, .068), (r0, .068), (r0, .05), (r1, .05), (r1, .068), (r1 + .012, .068), (r1 + .02, .06), (r1 + .02, 0)], n=128, M=R); objs.append(h.obj('ringh', mat('ringh', (.03, .03, .032), .25, .8)))
        l = MB(); l.lathe([(r0, .055), (r1, .055)], n=128, M=R); objs.append(l.obj('ringl', emit('ringl%s' % (rings,), ringcol, rings)))
    for o in objs: o.matrix_world = M @ o.matrix_basis
    return objs

# ---------- graphics for screens and boards ----------
def font(px): return ImageFont.truetype(BEBAS, int(px))
def ctext(d, xy, t, px, fill, track=0, anchor='mm', fit=0):
    if fit: px = min(px, px * fit / (font(px).getlength(t) + track * len(t)))
    f = font(px)
    if not track: d.text(xy, t, font=f, fill=fill, anchor=anchor); return
    w = sum(f.getlength(c) + track for c in t) - track; x = xy[0] - (w / 2 if anchor[0] == 'm' else 0)
    for c in t: d.text((x, xy[1]), c, font=f, fill=fill, anchor='l' + anchor[1]); x += f.getlength(c) + track

def sunburst(w, h, c, cols, n=20, fade=1.2, inner=0, rot=0., bg=(0, 0, 0), soft=1.):
    """Dartboard-ray burst in numpy with radial fall-off: cols alternate per wedge."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); dx = x - c[0]; dy = y - c[1]; r = np.hypot(dx, dy); a = np.arctan2(dx, -dy) + math.pi / n + rot
    k = np.floor(a / (2 * math.pi / n)).astype(int) % len(cols); C = np.array(cols, np.float32)[k]
    R = math.hypot(w, h) / 2; f = np.clip(1 - (r / R / fade) ** soft, 0, 1)[..., None]
    out = C * f + np.array(bg, np.float32) * (1 - f)
    if inner: out *= np.clip((r - inner) / 6, 0, 1)[..., None]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))

def rings(img, c, rs, col, wd):
    d = ImageDraw.Draw(img, 'RGBA')
    for r, k in zip(rs, wd): d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], outline=col, width=k)
    return img

# ---------- crowd ----------
CROWD = ['taroha', 'tbenrobb', 'tbigmal', 'tblair', 'tcody', 'tdave', 'tfallon', 'tgaz', 'tgraham', 'thaupai', 'thone', 'tjonny', 'tjosh', 'tkane', 'tkayden', 'tmaree', 'tmatt', 'tpete', 'tpita', 'tpriya', 'trangi', 'tscott', 'tshazza', 'ttama', 'ttane']
BN = lambda arm, n: arm.pose.bones.get('mixamorig:' + n) or arm.pose.bones.get(n)
def aim(arm, bone, d):
    pb = BN(arm, bone)
    if pb is None: return
    M = pb.matrix.copy(); cur = (pb.tail - pb.head).normalized(); q = cur.rotation_difference(V(d).normalized()); h = pb.head.copy()
    pb.matrix = Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ M; bpy.context.view_layer.update()
def turn(arm, bone, ax, deg):
    pb = BN(arm, bone)
    if pb is None: return
    h = pb.head.copy(); M = pb.matrix.copy(); pb.matrix = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg), 4, ax) @ Matrix.Translation(-h) @ M; bpy.context.view_layer.update()
def curl(arm, side, deg):
    for f in ('Index', 'Middle', 'Ring', 'Pinky'):
        for k in '123':
            pb = BN(arm, side + 'Hand' + f + k)
            if pb: pb.rotation_mode = 'XYZ'; pb.rotation_euler = (math.radians(deg), 0, 0)

# arm directions are in the figure's space: x to its left (+), -y forward, z up
POSES = {
 'up':    dict(L=[(.95, -.15, .75), (.35, -.1, 1)], R=[(-.95, -.1, .7), (-.3, -.2, 1)], fist=1, lean=-4),
 'wave':  dict(L=[(1, -.1, .45), (.5, -.25, 1)], R=[(-1, .0, .55), (-.75, -.2, 1)], fist=0, lean=-3),
 'pint':  dict(L=[(.35, .1, -1), (.25, -.55, -.6)], R=[(-.85, -.45, .5), (-.35, -.3, 1)], fist=1, prop='pint', lean=-2),
 'phone': dict(L=[(.3, .1, -1), (.2, -.5, -.6)], R=[(-.55, -.25, 1), (-.25, -.2, 1)], fist=1, prop='phone', lean=0),
 'sign':  dict(L=[(.8, -.5, .7), (.1, -.15, 1)], R=[(-.8, -.5, .7), (-.1, -.15, 1)], fist=1, prop='sign', lean=0),
 'chest': dict(L=[(.4, .05, -1), (.05, -.8, .15)], R=[(-.35, -.1, -1), (-.05, -.85, .35)], fist=1, prop='pint', lean=2),
 'film':  dict(L=[(.55, -.5, .85), (-.28, -.3, 1)], R=[(-.55, -.5, .85), (.22, -.3, 1)], fist=1, prop='phone', lean=-2),
 'vee':   dict(L=[(1, -.1, .55), (.8, -.1, .9)], R=[(-1, -.1, .55), (-.8, -.1, .9)], fist=0, lean=-6),
 'fistup': dict(L=[(.4, .1, -1), (.3, -.5, -.5)], R=[(-.75, -.05, .9), (-.25, -.05, 1)], fist=1, lean=-4),
 'reach': dict(L=[(.45, -.8, -.1), (.2, -1, .15)], R=[(-.5, -.85, .2), (-.25, -1, .45)], fist=0, lean=10),
 'clap':  dict(L=[(.6, -.45, -.65), (-.65, -.8, .35)], R=[(-.6, -.45, -.65), (.65, -.8, .35)], fist=0, lean=1),
 'scarf': dict(L=[(.95, -.1, .7), (.45, -.05, 1)], R=[(-.95, -.1, .7), (-.45, -.05, 1)], fist=1, prop='scarf', lean=-2),
 'point': dict(L=[(.3, .1, -1), (.3, -.4, -.8)], R=[(-.3, -.75, .55), (-.05, -.6, .8)], fist=1, lean=-2),
 'stand': dict(L=[(.3, .05, -1), (.05, -.45, -.9)], R=[(-.3, .05, -1), (-.05, -.45, -.9)], fist=1, lean=0),
 'fold':  dict(L=[(.35, -.2, -1), (-.85, -.5, .1)], R=[(-.35, -.2, -1), (.85, -.6, .15)], fist=1, lean=2),
 'throw': dict(L=[(.3, .1, -1), (.1, -.5, -.6)], R=[(-.25, -.85, .25), (.1, .1, 1)], fist=1, lean=3),
}
PAL = {
 'fans': [(.32, .015, .015), (.015, .025, .11), (.50, .48, .44), (.42, .09, .008), (.018, .018, .02), (.42, .25, .02), (.015, .09, .035), (.08, .08, .085), (.03, .09, .20), (.34, .33, .31), (.18, .015, .035), (.02, .02, .024)],
 'tasman': [(.005, .10, .04), (.60, .34, .015), (.015, .015, .018), (.62, .36, .02), (.02, .02, .02), (.005, .12, .05), (.45, .45, .44), (.02, .02, .022), (.008, .08, .035), (.60, .36, .025)],
 'pros': [(.02, .02, .025), (.02, .04, .22), (.42, .015, .02), (.02, .02, .022), (.55, .56, .57), (.01, .17, .24), (.50, .16, .01), (.02, .02, .02), (.02, .20, .06), (.24, .02, .22), (.55, .40, .03), (.10, .11, .12)],
}
SIGNS = ['180', 'TOPS', 'HI MUM', '170', 'OCHE!', 'D16', '9 DARTS', 'LOVE\nDARTS']
def sign_mat():
    if 'signs' in _M: return _M['signs']
    W, H = 300, 210; im = Image.new('RGB', (W * len(SIGNS), H), (240, 238, 232)); d = ImageDraw.Draw(im)
    for i, t in enumerate(SIGNS):
        bg, fg = [((240, 238, 232), (190, 20, 24)), ((190, 20, 24), (245, 240, 230)), ((240, 238, 232), (20, 20, 24)), ((230, 180, 50), (20, 20, 24))][i % 4]
        d.rectangle([i * W, 0, (i + 1) * W, H], fill=bg); d.rectangle([i * W + 10, 10, (i + 1) * W - 10, H - 10], outline=fg, width=5)
        if '\n' in t:
            for j, l in enumerate(t.split('\n')): ctext(d, (i * W + W / 2, H * (.32 + .37 * j)), l, 88, fg)
        else: ctext(d, (i * W + W / 2, H * .53), t, 150 if len(t) < 5 else 92, fg)
    m, nt, b = _nt('signs'); N, L = nt.nodes, nt.links; t = N.new('ShaderNodeTexImage'); t.image = bimg('signs', im)
    uv = N.new('ShaderNodeTexCoord'); oi = N.new('ShaderNodeObjectInfo'); f = N.new('ShaderNodeMath'); f.operation = 'MULTIPLY'; f.inputs[1].default_value = len(SIGNS); L.new(oi.outputs['Random'], f.inputs[0])
    fl = N.new('ShaderNodeMath'); fl.operation = 'FLOOR'; L.new(f.outputs[0], fl.inputs[0]); sx = N.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs['UV'], sx.inputs[0])
    a = N.new('ShaderNodeMath'); L.new(fl.outputs[0], a.inputs[0]); L.new(sx.outputs[0], a.inputs[1]); dv = N.new('ShaderNodeMath'); dv.operation = 'DIVIDE'; dv.inputs[1].default_value = len(SIGNS); L.new(a.outputs[0], dv.inputs[0])
    cx = N.new('ShaderNodeCombineXYZ'); L.new(dv.outputs[0], cx.inputs[0]); L.new(sx.outputs[1], cx.inputs[1]); L.new(cx.outputs[0], t.inputs[0]); L.new(t.outputs[0], b.inputs['Base Color'])
    # thin card glows a little when lit from the far side
    b.inputs['Roughness'].default_value = .7; _M['signs'] = m; return m

def pint_parts():
    g = MB(); g.lathe([(0, 0), (.031, 0), (.033, .004), (.043, .135), (.0435, .14)], n=18); f = MB(); f.lathe([(.0435, .14), (.045, .155), (.04, .163), (0, .165)], n=18)
    return g, f
BEER = lambda: mat('beer', (.62, .25, .025), .08, 0, .02, coat=1.)
FOAM = lambda: mat('beerfoam', (.85, .8, .68), .7)

def tint_char(m, pal, tex=512, bright=1.):
    """Room-lit copy of a figure's material: no emissive, shirt recoloured per instance."""
    nt = m.node_tree; N, L = nt.nodes, nt.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Emission Strength'].default_value = 0
    for l in list(b.inputs['Emission Color'].links): L.remove(l)
    for n in N:
        if n.type == 'TEX_IMAGE' and n.image and max(n.image.size) > tex: n.image.scale(tex, tex)
    if not b.inputs['Base Color'].links or pal is None: return
    src = b.inputs['Base Color'].links[0].from_socket
    hs = N.new('ShaderNodeSeparateColor'); hs.mode = 'HSV'; L.new(src, hs.inputs[0])
    at = N.new('ShaderNodeAttribute'); at.attribute_name = 'shirt'
    s = N.new('ShaderNodeMapRange'); s.inputs['From Min'].default_value = .30; s.inputs['From Max'].default_value = .20; L.new(hs.outputs[1], s.inputs[0])
    k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; L.new(s.outputs[0], k.inputs[0]); L.new(at.outputs['Fac'], k.inputs[1])
    oi = N.new('ShaderNodeObjectInfo'); cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.interpolation = 'CONSTANT'; e = cr.color_ramp.elements
    P = PAL[pal]
    while len(e) < len(P): e.new(1)
    for i, c in enumerate(P): e[i].position = i / len(P); e[i].color = (*c, 1)
    L.new(oi.outputs['Random'], cr.inputs[0])
    v = N.new('ShaderNodeVectorMath'); v.operation = 'SCALE'; L.new(cr.outputs[0], v.inputs[0])
    g = N.new('ShaderNodeMath'); g.operation = 'MULTIPLY'; g.inputs[1].default_value = 2.4; L.new(hs.outputs[2], g.inputs[0]); L.new(g.outputs[0], v.inputs['Scale'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(k.outputs[0], mx.inputs['Factor']); L.new(src, mx.inputs[6]); L.new(v.outputs[0], mx.inputs[7]); L.new(mx.outputs[2], b.inputs['Base Color'])

def load_char(key, tris=None, tex=512, pal=None):
    """Import a shipped figure; returns (armature, mesh object) with an optional decimate baked in and a 'shirt' mask."""
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{SITE}/assets/chars/{key}.glb', bone_heuristic='BLENDER')
    new = [o for o in bpy.data.objects if o not in before]; arm = next(o for o in new if o.type == 'ARMATURE'); me = [o for o in new if o.type == 'MESH' and not o.name.startswith('Icosphere')]
    for o in new:
        if o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
    if arm.animation_data: arm.animation_data_clear()
    for pb in arm.pose.bones: pb.matrix_basis = Matrix()
    bpy.context.view_layer.update()
    for o in me:
        for m in o.data.materials:
            if not m.get('tinted'): m['tinted'] = 1; tint_char(m, pal, tex)
        n = len(o.data.vertices); co = np.empty(n * 3, np.float32); o.data.vertices.foreach_get('co', co); W = np.array(o.matrix_world); co = co.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]
        H = co[:, 2].max(); at = o.data.attributes.new('shirt', 'FLOAT', 'POINT'); z = co[:, 2] / H; at.data.foreach_set('value', ((z > .36) & (z < .70)).astype(np.float32))
        if tris and len(o.data.polygons) > tris:
            d = o.modifiers.new('dec', 'DECIMATE'); d.ratio = tris / len(o.data.polygons)
            while o.modifiers[0].name != 'dec': o.modifiers.move(o.modifiers.find('dec'), 0)
    return arm, me

def pose(arm, name, jit=0., rng=RNG):
    P = POSES[name]; j = lambda d: tuple(a + rng.uniform(-jit, jit) for a in d)
    for pb in arm.pose.bones: pb.matrix_basis = Matrix()
    bpy.context.view_layer.update()
    if P.get('lean'): turn(arm, 'Spine', 'X', P['lean'])
    if jit: turn(arm, 'Head', 'Z', rng.uniform(-22, 22)); turn(arm, 'Head', 'X', rng.uniform(-8, 6)); turn(arm, 'Spine1', 'Y', rng.uniform(-6, 6))
    for s, k in (('Left', 'L'), ('Right', 'R')):
        u, f = P[k]; aim(arm, s + 'Arm', j(u)); aim(arm, s + 'ForeArm', j(f)); aim(arm, s + 'Hand', f)
        if P.get('fist'): curl(arm, s, 62)
    bpy.context.view_layer.update()

def hat_parts(c, r):
    """Santa hat: felt cone flopped to one side, fur band, bobble. c = head top centre, r = head half width."""
    f = MB(); w = MB(); n = 20; pts = []
    for i in range(7):
        t = i / 6; p = V((r * (.15 * t + .75 * t * t), r * .1 * t, r * (1.5 * t - .95 * t * t * t))); rr = r * 1.0 * (1 - t) ** .8 + .004; pts.append((p, rr))
    vs = []
    for p, rr in pts:
        for i in range(n): a = 2 * math.pi * i / n; vs.append(V(c) + p + V((rr * math.cos(a), rr * math.sin(a), 0)))
    f._add(vs, [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(6) for i in range(n)], True)
    w.lathe([(r * .98, -.02), (r * 1.13, 0), (r * 1.17, .022), (r * 1.1, .045), (r * .95, .05)], c, 20)
    e = V(c) + pts[-1][0]; w.lathe([(.001, -.032), (.024, -.022), (.033, 0), (.024, .022), (.001, .032)], e, 12)
    return f, w

def costume(kind, c, r):
    """Fancy-dress headgear fitted to a head: c = centre of the hat line, r = half width. Returns [(MB, material)]."""
    c = V(c); A = MB(); B = MB(); T = Matrix.Translation(c)
    if kind == 'santa': f, w = hat_parts(c, r * .98); return [(f, mat('felt', (.42, .008, .012), .85, bump=.4, bscale=300)), (w, mat('fur', (.70, .68, .64), .95, bump=.8, bscale=200))]
    if kind == 'sombrero':
        A.lathe([(r * 2.3, .075), (r * 2.25, .05), (r * 1.7, .0), (r * 1.02, .0), (r * .95, .06), (r * .55, .24), (r * .2, .27), (0, .27)], c, 24); B.lathe([(r * 1.04, .005), (r * 1.02, .05), (r * .97, .055)], c, 24); return [(A, mat('straw', (.50, .33, .12), .8, bump=.5, bscale=220)), (B, mat('band', (.05, .22, .30), .7))]
    if kind == 'crown':
        A.lathe([(r * 1.04, .0), (r * 1.08, .01), (r * 1.08, .05), (r * 1.04, .055)], c, 24)
        for k in range(8): a = k * math.pi / 4; p = c + V((r * 1.06 * math.cos(a), r * 1.06 * math.sin(a), .05)); A.tube(p, p + V((.01 * math.cos(a), .01 * math.sin(a), .085)), .026, 6, .004); B.lathe([(0, -.012), (.013, 0), (0, .012)], p + V((.01 * math.cos(a), .01 * math.sin(a), .095)), 8)
        return [(A, mat('goldhat', (.80, .52, .16), .3, 1., .1)), (B, mat('ruby', (.45, .01, .03), .15))]
    if kind == 'cone':
        A.tube(c, c + V((0, 0, .34)), r * .92, 20, .02); A.box(c, (r * 2.4, r * 2.4, .02), .008); B.tube(c + V((0, 0, .12)), c + V((0, 0, .20)), r * .92 * .66 + .004, 20, r * .92 * .44 + .004); return [(A, mat('conehat', (.75, .13, .01), .5)), (B, mat('conew', (.75, .75, .72), .4))]
    if kind == 'chef': A.lathe([(r * .98, 0), (r * 1.0, .10), (r * 1.25, .14), (r * 1.38, .20), (r * 1.2, .27), (r * .6, .30), (0, .30)], c, 20); return [(A, mat('linen', (.40, .39, .37), .85, bump=.4, bscale=120))]
    if kind == 'viking':
        A.lathe([(r * 1.05, 0), (r * 1.04, .06), (r * .85, .13), (r * .45, .18), (0, .19)], c, 20)
        for sx in (-1, 1):
            q = [c + V((sx * (r + d), 0, z)) for d, z in ((-.01, .05), (.07, .07), (.12, .13), (.135, .21))]
            for (a, b), (r0, r1) in zip(zip(q[:-1], q[1:]), ((.036, .03), (.03, .018), (.018, .004))): B.tube(a, b, r0, 10, r1)
        return [(A, mat('helm', (.30, .30, .32), .35, 1.)), (B, mat('horn', (.60, .52, .38), .5))]
    if kind == 'ears':
        for sx in (-1, 1): p = c + V((sx * r * .5, 0, .06)); A.tube(p, p + V((sx * .02, 0, .13)), .026, 10, .04); A.tube(p + V((sx * .02, 0, .13)), p + V((sx * .04, .01, .25)), .04, 10, .006)
        A.lathe([(r * 1.0, .03), (r * 1.03, .04), (r * 1.0, .05)], c, 20); return [(A, mat('plushpink', (.62, .22, .30), .95, bump=.6, bscale=180))]
    if kind == 'tophat': A.lathe([(r * 1.6, .012), (r * 1.58, 0), (r * .98, .0), (r * .95, .06), (r * 1.02, .26), (r * .98, .27), (0, .27)], c, 24); B.lathe([(r * 1.0, .01), (r * 1.0, .055), (r * .97, .06)], c, 24); return [(A, mat('silk', (.012, .012, .014), .35)), (B, mat('hatred', (.45, .01, .015), .5))]
    if kind.startswith('afro'):
        rng = random.Random(3)
        for _ in range(46): a = rng.uniform(0, 6.28); e = rng.uniform(-.15, 1.4); p = c + V((math.cos(a) * math.cos(e) * r * 1.25, math.sin(a) * math.cos(e) * r * 1.2 + .02, math.sin(e) * r * 1.25 + .0)); q = .055; A.lathe([(0, -q), (q * .7, -q * .7), (q, 0), (q * .7, q * .7), (0, q)], p, 7)
        return [(A, mat(kind, dict(afro=(.42, .02, .16), afro2=(.02, .12, .40), afrogreen=(.01, .22, .06), afrogold=(.60, .36, .02))[kind], .95, bump=.9, bscale=90))]
    if kind == 'party': A.tube(c + V((0, 0, .03)), c + V((.01, 0, .30)), r * .62, 18, .004); B.lathe([(0, -.03), (.03, 0), (0, .03)], c + V((.01, 0, .31)), 8); return [(A, mat('partyhat', (.05, .20, .50), .4)), (B, mat('goldhat', (.80, .52, .16), .3, 1., .1))]
    if kind == 'hard': A.lathe([(r * 1.35, .01), (r * 1.32, 0), (r * 1.06, .015), (r * 1.0, .09), (r * .7, .165), (0, .19)], c, 22); return [(A, mat('hardhat', (.80, .45, .01), .25, coat=.5))]
    if kind == 'boardhat':     # a dartboard worn as a halo
        X = Matrix.Translation(c + V((0, .05, .10))) @ Matrix.Rotation(math.pi / 2, 4, 'X')
        for b, r0, r1, z in ((A, 0, .30, 0), (B, .13, .16, .004), (B, .24, .27, .004)): b.lathe([(r0, z + .012), (r1, z + .012), (r1, -.01), (r0, -.01)], n=20, M=X)
        return [(A, mat('bh1', (.03, .03, .03), .7)), (B, mat('bh2', (.45, .02, .03), .7))]
    return []
COSTUMES = ['santa', 'santa', 'sombrero', 'crown', 'cone', 'chef', 'viking', 'ears', 'tophat', 'afro', 'afro2', 'party', 'hard']

def bake(arm, meshes, extra=()):
    """Posed copy as a single mesh; extra = [(MB, material)]."""
    dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new(); mats = []
    for o in meshes:
        ev = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg); me.transform(o.matrix_world); k = len(mats); mats += list(me.materials); s = len(bm.faces)
        bm.from_mesh(me); bm.faces.ensure_lookup_table()
        for f in bm.faces[s:]: f.material_index += k; f.smooth = True
        bpy.data.meshes.remove(me)
    for b, m in extra:
        me = bpy.data.meshes.new('x'); me.from_pydata(b.v, [], b.f)
        if b.uv:
            un = (bm.loops.layers.uv.keys() or ['UVMap'])[0]; u = me.uv_layers.new(name=un).data
            for fi, uv in b.uv.items():
                for q, li in enumerate(me.polygons[fi].loop_indices): u[li].uv = uv[q]
        s = len(bm.faces); bm.from_mesh(me); bm.faces.ensure_lookup_table(); k = len(mats); mats.append(m)
        for i, f in enumerate(bm.faces[s:]): f.material_index = k; f.smooth = b.sm[i]
        bpy.data.meshes.remove(me)
    out = bpy.data.meshes.new('person'); bm.to_mesh(out); bm.free()
    for m in mats: out.materials.append(m)
    return out

class Crowd:
    """Library of posed people as shared meshes: lib[lod][pose] = [(mesh, phone_local or None)]."""
    def __init__(s, pal='fans', poses=('up', 'wave', 'pint', 'phone', 'sign', 'chest', 'point', 'stand', 'film', 'vee', 'fistup', 'reach', 'clap', 'scarf'), keys=None, tris=3200, hats=.0, tex=512, near=0, cos=None):
        cos = cos or COSTUMES; s.lib = {}; keys = keys or CROWD; s.coll = bpy.data.collections.new('crowd'); bpy.context.scene.collection.children.link(s.coll); s.n = 0; s.k = 0
        for lod, t in (('far', tris), ('near', near)):
            if not t: continue
            s.lib[lod] = {p: [] for p in poses}
            for ki, key in enumerate(keys):
                arm, me = load_char(key, t, tex, pal)
                for p in poses:
                    if p in ('sign', 'scarf', 'vee', 'stand', 'chest', 'film') and (ki + len(p)) % 3: continue
                    pose(arm, p, .16); ex = []; ph = None; A = arm.matrix_world
                    hb = BN(arm, 'RightHand'); hand = A @ (hb.head.lerp(hb.tail, .9)) if hb else V((0, 0, 0)); prop = POSES[p].get('prop')
                    if prop == 'pint':
                        g, f = pint_parts(); T = Matrix.Translation(hand + V((0, -.02, -.035))) @ Matrix.Scale(.62, 4)
                        for b, m in ((g, BEER()), (f, FOAM())): b.v = [tuple(T @ V(v)) for v in b.v]; ex.append((b, m))
                    if prop == 'phone':
                        b = MB(); b.box(hand + V((0, -.02, .03)), (.045, .006, .09), .003); ex.append((b, mat('phoneb', (.02, .02, .022), .2)))
                        q = MB(); c = hand + V((0, -.02, .03)); q.quad(*[c + V(v) for v in ((.020, .0035, -.041), (-.020, .0035, -.041), (-.020, .0035, .041), (.020, .0035, .041))]); ex.append((q, emit('phones', (.75, .85, 1), 1.6, False, 'phone'))); ph = c + V((-.012, -.006, .035))
                    if prop == 'scarf':     # held tight between the fists, colour follows the shirt tint
                        lh = A @ BN(arm, 'LeftHand').tail; b = MB(); n = 8
                        for i in range(n): f = lambda t: lh.lerp(hand, t) + V((0, -.02, -.05 * math.sin(math.pi * t))); a_, c_ = f(i / n), f((i + 1) / n); b.quad(a_ + V((0, 0, -.045)), c_ + V((0, 0, -.045)), c_ + V((0, 0, .045)), a_ + V((0, 0, .045)))
                        ex.append((b, mat('scarf%d' % (ki % 3), [(.42, .01, .015), (.50, .48, .44), (.42, .25, .02)][ki % 3], .9, bump=.5, bscale=260)))
                    if prop == 'sign':
                        lh = BN(arm, 'LeftHand'); c = (A @ lh.head + hand) / 2 + V((0, -.03, .09)); q = MB(); w, h = .21, .145
                        q.quad(*[c + V(v) for v in ((-w, -.003, -h), (w, -.003, -h), (w, -.003, h), (-w, -.003, h))]); q.quad(*[c + V(v) for v in ((w, .003, -h), (-w, .003, -h), (-w, .003, h), (w, .003, h))]); ex.append((q, sign_mat()))
                    if hats and RNG.random() < hats:
                        dg = bpy.context.evaluated_depsgraph_get(); hd = A @ BN(arm, 'Head').head; P = []
                        for o in me: ev = o.evaluated_get(dg); P += [o.matrix_world @ v.co for v in ev.data.vertices]
                        P = np.array([v[:] for v in P]); hz = P[:, 2]; near_ = (np.abs(P[:, 0] - hd.x) < .16) & (np.abs(P[:, 1] - hd.y) < .16) & (hz > hd.z)
                        Q = P[near_]; zt = Q[:, 2].max(); band = Q[Q[:, 2] > zt - .09]; cx, cy = (band[:, 0].min() + band[:, 0].max()) / 2, (band[:, 1].min() + band[:, 1].max()) / 2; r = max(np.ptp(band[:, 0]), np.ptp(band[:, 1])) / 2
                        kind = cos[s.k % len(cos)]; s.k += 1; ex += costume(kind, (cx, cy, zt - .07), r * .98)
                    s.lib[lod][p].append((bake(arm, me, ex), ph))
                for o in me: bpy.data.objects.remove(o)
                bpy.data.objects.remove(arm)
    def put(s, loc, face, pose_=None, w=None, lod='far', scale=None, torch=1., idx=None):
        """face = yaw in radians the person looks along (0 = -y)."""
        L = s.lib.get(lod) or s.lib['far']
        if pose_ is None:
            if 'phone' in w:   # phones come in clusters: about 1 person in 6 overall, in patches
                q = math.sin(loc[0] * .9 + 2.1 * math.sin(loc[1] * .31)) * math.sin(loc[1] * .47 + 1.3 * math.sin(loc[0] * .4)); w = dict(w); w['phone'] *= 5. if q > .38 else 1.1 if q > .1 else .12
            pose_ = RNG.choices(list(w), list(w.values()))[0]
        me, ph = RNG.choice(L[pose_]) if idx is None else L[pose_][idx % len(L[pose_])]; o = bpy.data.objects.new('p', me); s.coll.objects.link(o); k = scale or RNG.uniform(1.62, 1.86)
        o.matrix_world = Matrix.Translation(V(loc)) @ Matrix.Rotation(face, 4, 'Z') @ Matrix.Scale(k, 4); s.n += 1
        if ph is not None and torch: glint(o.matrix_world @ ph, (1, .95, .86) if RNG.random() < .6 else (.78, .88, 1), RNG.uniform(.6, 1.5) * torch, .01, 'phone'); glint(o.matrix_world @ (ph + V((.012, .012, -.03))), (.75, .86, 1), RNG.uniform(.25, .5) * torch, .016, 'phone')
        return o

# ---------- camera and render ----------
def camera(loc, tgt, vfov, w, h, horizon=None, fstop=None, focus=None):
    """If horizon is set (0 top .. 1 bottom) the camera stays level and uses lens shift, so verticals stay vertical."""
    sc = bpy.context.scene; cd = bpy.data.cameras.new('cam'); o = link(bpy.data.objects.new('cam', cd)); sc.camera = o; loc, tgt = V(loc), V(tgt); cd.clip_end = 500; cd.clip_start = .03
    cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 24; cd.lens = 12 / math.tan(math.radians(vfov) / 2); d = tgt - loc
    if horizon is not None:
        d.z = 0; cd.shift_y = (horizon - .5) if h >= w else (horizon - .5) * 1.0
        if cd.sensor_fit == 'VERTICAL': cd.shift_y = horizon - .5
    o.location = loc; o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.resolution_percentage = 100
    if fstop: cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop; cd.dof.focus_distance = focus or (tgt - loc).length; cd.dof.aperture_blades = 9; cd.dof.aperture_rotation = .3
    bpy.context.view_layer.update(); return o

def pano(loc, cam):
    sc = bpy.context.scene; cd = bpy.data.cameras.new('pano'); o = link(bpy.data.objects.new('pano', cd)); cd.type = 'PANO'; cd.panorama_type = 'EQUIRECTANGULAR'; cd.clip_start = .05; cd.clip_end = 500
    f = cam.matrix_world.to_3x3() @ V((0, 0, -1)); f.z = 0; o.location = loc; o.rotation_euler = f.to_track_quat('-Z', 'Y').to_euler(); sc.camera = o; sc.render.resolution_x = 512; sc.render.resolution_y = 256; bpy.context.view_layer.update(); return o

def render(name, samples=24, clampi=6., grp='full', scale=1.):
    """Cycles to EXR, then a compact npz (rgb half, depth) and a meta json for the post pass."""
    import OpenEXR, time
    sc = bpy.context.scene; set_group(grp); fw, fh = sc.render.resolution_x, sc.render.resolution_y; sc.render.resolution_x = round(fw * scale); sc.render.resolution_y = round(fh * scale); name = f'{name}_{grp}'
    sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .01 if samples > 100 else .05
    c.time_limit = (4000 if grp in ('base', 'full') else 1100) if samples > 200 else 0; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.max_bounces = 6; c.diffuse_bounces = 2; c.glossy_bounces = 4; c.transmission_bounces = 4; c.transparent_max_bounces = 12
    c.sample_clamp_indirect = clampi; c.sample_clamp_direct = 0; c.caustics_reflective = False; c.caustics_refractive = False; c.use_light_tree = True; sc.render.use_persistent_data = False
    vl = sc.view_layers[0]; vl.use_pass_position = True
    s = sc.render.image_settings; s.media_type = 'MULTI_LAYER_IMAGE'; s.file_format = 'OPEN_EXR_MULTILAYER'; s.color_depth = '32'
    p = os.path.join(TMP, name + '.exr'); sc.render.filepath = p; cam = sc.camera; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); o = cam.matrix_world.translation.copy()
    # visible glints only (ray cast to each)
    G = []; inv = cam.matrix_world.inverted()
    for g in POST['glints']:
        q = V(g[0]); d = q - o; L = d.length
        if cam.data.type != 'PANO' and (inv @ q).z > -.1: continue
        hit = sc.ray_cast(dg, o, d.normalized(), distance=max(.01, L - .06))
        if not hit[0]: G.append(g)
    t = time.time(); bpy.ops.render.render(write_still=True); print('RENDER', name, sc.render.resolution_x, sc.render.resolution_y, samples, round(time.time() - t), 's', flush=True)
    ch = {}
    for pt in OpenEXR.File(p).parts:
        for k, v in pt.channels.items(): ch[k.split('.', 1)[-1]] = v.pixels
    rgb = ch['Combined'][..., :3] if 'Combined' in ch else np.stack([ch['Combined.' + a] for a in 'RGB'], -1)
    pos = np.stack([ch['Position.' + a] for a in 'XYZ'], -1) if 'Position.X' in ch else ch['Position'][..., :3]
    dep = np.linalg.norm(pos - np.array(o), axis=-1); dep[np.abs(pos).sum(-1) == 0] = 300
    cd = cam.data; meta = dict(name=name, w=sc.render.resolution_x, h=sc.render.resolution_y, cam=[list(r) for r in cam.matrix_world], pano=cd.type == 'PANO', lens=cd.lens, sensor=24., shift=cd.shift_y, fstop=cd.dof.aperture_fstop if cd.dof.use_dof else 0, focus=cd.dof.focus_distance, beams=POST['beams'], glints=G, glow=POST['glow'], floor=POST.get('floor', 0), grp=grp, walk=POST.get('walk'), lights=POST.get('lights'))
    np.savez_compressed(os.path.join(OUT, name + '.npz'), rgb=np.clip(rgb, 0, 6e4).astype(np.float16), a=(ch['Combined'][..., 3] if 'Combined' in ch else ch['Combined.A']).astype(np.float16), dep=np.minimum(dep, 6e4).astype(np.float16), z=pos[..., 2].astype(np.float16)); json.dump(meta, open(os.path.join(OUT, name + '.meta.json'), 'w')); os.remove(p); sc.render.resolution_x, sc.render.resolution_y = fw, fh; return meta
