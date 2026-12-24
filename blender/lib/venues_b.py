# Helpers for the `opens` and `dpnz` rooms (look-venues-b): mesh builder, procedural materials, props, posed crowd, render + grade.
# World: metres, z up. Rooms run along +y (stage at the far end), figures imported from the shipped GLBs face -y.
import bpy, bmesh, math, os, random, re, json, tempfile
import numpy as np
from mathutils import Vector, Matrix, Quaternion, Euler
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.environ.get('SITE', '/tmp/vb/site')
OUT = os.environ.get('OUT', '/tmp/vb/out')
TMP = tempfile.mkdtemp(prefix='vb_')
R = random.Random(7)

# ---------- scene ----------
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    return sc

def world(color, strength):
    bg = bpy.context.scene.world.node_tree.nodes.get('Background')
    bg.inputs[0].default_value = (*color, 1); bg.inputs[1].default_value = strength

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

def kelvin(k):
    t = k / 100
    r = 255 if t <= 66 else 329.698727446 * (t - 60) ** -.1332047592
    g = 99.4708025861 * math.log(t) - 161.1195681661 if t <= 66 else 288.1221695283 * (t - 60) ** -.0755148492
    b = 255 if t >= 66 else (0 if t <= 19 else 138.5177312231 * math.log(t - 10) - 305.0447927307)
    c = [max(0, min(255, x)) / 255 for x in (r, g, b)]
    return tuple(x ** 2.2 for x in c)

# ---------- mesh builder ----------
class MB:
    def __init__(s): s.v = []; s.f = []; s.m = []; s.s = []; s.uv = []; s.mats = []; s.n = 0
    def mi(s, mat):
        if mat not in s.mats: s.mats.append(mat)
        return s.mats.index(mat)
    def raw(s, verts, faces, mat, smooth=False, M=None, uvs=None):
        verts = np.asarray(verts, float).reshape(-1, 3)
        if M is not None:
            A = np.array(M); verts = verts @ A[:3, :3].T + A[:3, 3]
        b = s.n; s.v.append(verts); s.n += len(verts); k = s.mi(mat)
        for i, f in enumerate(faces):
            s.f.append([b + j for j in f]); s.m.append(k); s.s.append(smooth)
            s.uv.append(uvs[i] if uvs is not None else None)
        return s
    def box(s, c, d, mat, rot=(0, 0, 0), bev=.008, M=None):
        x, y, z = [a / 2 for a in d]; b = min(bev, x * .45, y * .45, z * .45)
        vs = []; idx = {}
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    idx[sx, sy, sz] = len(vs)
                    vs += [(sx * x, sy * (y - b), sz * (z - b)), (sx * (x - b), sy * y, sz * (z - b)), (sx * (x - b), sy * (y - b), sz * z)]
        F = []
        for ax in range(3):
            o = [a for a in range(3) if a != ax]
            for sg in (-1, 1):
                q = []
                for (p, r) in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    k = [0, 0, 0]; k[ax] = sg; k[o[0]] = p; k[o[1]] = r; q.append(idx[tuple(k)] + ax)
                F.append(q)
            for p in (-1, 1):
                for r in (-1, 1):
                    k = [0, 0, 0]; k[o[0]] = p; k[o[1]] = r
                    k[ax] = -1; a = idx[tuple(k)]; k[ax] = 1; c2 = idx[tuple(k)]
                    F.append([a + o[0], c2 + o[0], c2 + o[1], a + o[1]])
        for k, i in idx.items(): F.append([i, i + 1, i + 2])
        V = np.array(vs); cen = np.zeros(3)
        FF = []
        for f in F:
            p = V[f]; nrm = np.cross(p[1] - p[0], p[2] - p[0])
            FF.append(f if np.dot(nrm, p.mean(0) - cen) > 0 else f[::-1])
        T = Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4()
        if M is not None: T = Matrix(M) @ T
        return s.raw(vs, FF, mat, False, T)
    def tube(s, pts, r, mat, seg=10, closed=False, M=None, caps=True, r2=None):
        P = [Vector(p) for p in pts]; n = len(P); vs = []; T0 = None; N = None
        for i, p in enumerate(P):
            a = P[(i - 1) % n] if (closed or i) else p; b = P[(i + 1) % n] if (closed or i < n - 1) else p
            t = (b - a).normalized()
            if N is None:
                N = t.orthogonal().normalized()
            else:
                N = (N - t * N.dot(t)); N = N.normalized() if N.length > 1e-6 else t.orthogonal().normalized()
            B = t.cross(N); rr = r if r2 is None else r + (r2 - r) * i / max(1, n - 1)
            k = 1.0
            if 0 < i < n - 1 or closed:
                c = (P[i] - a).normalized().dot((b - P[i]).normalized()) if (P[i]-a).length > 1e-9 and (b-P[i]).length > 1e-9 else 1
                k = 1 / max(.5, math.sqrt((1 + c) / 2))
            for j in range(seg):
                an = 2 * math.pi * j / seg; vs.append(p + (N * math.cos(an) + B * math.sin(an)) * rr * (1 + (k - 1) * .5))
        F = []
        for i in range(n if closed else n - 1):
            for j in range(seg):
                a = i * seg + j; b = i * seg + (j + 1) % seg; c = ((i + 1) % n) * seg + (j + 1) % seg; d = ((i + 1) % n) * seg + j
                F.append([a, b, c, d])
        s.raw([tuple(v) for v in vs], F, mat, True, M)
        if caps and not closed:
            s.raw([tuple(v) for v in vs[:seg]], [list(range(seg))[::-1]], mat, False, M); s.raw([tuple(v) for v in vs[-seg:]], [list(range(seg))], mat, False, M)
        return s
    def cyl(s, a, b, r, mat, seg=16, r2=None, M=None): return s.tube([a, b], r, mat, seg, M=M, r2=r2)
    def lathe(s, prof, mat, seg=28, M=None, smooth=True):
        vs = []; F = []; n = len(prof)
        for (r, z) in prof:
            for j in range(seg):
                a = 2 * math.pi * j / seg; vs.append((r * math.cos(a), r * math.sin(a), z))
        for i in range(n - 1):
            for j in range(seg):
                a = i * seg + j; b = i * seg + (j + 1) % seg; F.append([a, b, b + seg, a + seg])
        return s.raw(vs, F, mat, smooth, M)
    def quad(s, pts, mat, M=None, uv=((0, 0), (1, 0), (1, 1), (0, 1))): return s.raw(pts, [[0, 1, 2, 3]], mat, False, M, [uv])
    def grid(s, fn, nu, nv, mat, M=None, smooth=True, uv=False, flip=False):
        vs = [fn(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; F = []; U = []
        for j in range(nv):
            for i in range(nu):
                a = j * (nu + 1) + i; f = [a, a + 1, a + nu + 2, a + nu + 1]; u = [(i / nu, j / nv), ((i + 1) / nu, j / nv), ((i + 1) / nu, (j + 1) / nv), (i / nu, (j + 1) / nv)]
                F.append(f[::-1] if flip else f); U.append(u[::-1] if flip else u)
        return s.raw(vs, F, mat, smooth, M, U if uv else None)
    def merge(s, o, M):
        A = np.array(Matrix(M)); b = s.n; mm = [s.mi(m) for m in o.mats]
        for v in o.v: s.v.append(v @ A[:3, :3].T + A[:3, 3])
        s.n += o.n; s.f += [[b + j for j in f] for f in o.f]; s.m += [mm[k] for k in o.m]; s.s += o.s; s.uv += o.uv
        return s
    def mesh(s, name='m'):
        me = bpy.data.meshes.new(name); V = np.concatenate(s.v)
        me.from_pydata(V.tolist(), [], s.f)
        for m in s.mats: me.materials.append(m)
        me.polygons.foreach_set('material_index', s.m); me.polygons.foreach_set('use_smooth', s.s)
        if any(u is not None for u in s.uv):
            ul = me.uv_layers.new(name='UVMap'); k = 0; dat = []
            for f, u in zip(s.f, s.uv): dat += [c for p in (u or [(0, 0)] * len(f)) for c in p]
            ul.data.foreach_set('uv', dat)
        me.update(); return me
    def obj(s, name='o', loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
        return inst(s.mesh(name), loc, rot, scale, name)

def inst(me, loc=(0, 0, 0), rot=(0, 0, 0), scale=1, name=None):
    o = bpy.data.objects.new(name or me.name, me); o.location = loc; o.rotation_euler = rot; o.scale = (scale,) * 3 if not hasattr(scale, '__len__') else scale
    bpy.context.scene.collection.objects.link(o); return o

def TR(loc=(0, 0, 0), rz=0, rx=0, ry=0, s=1): return Matrix.Translation(loc) @ Euler((rx, ry, rz)).to_matrix().to_4x4() @ Matrix.Scale(s, 4)

def arc(pts, r, n=5):
    """polyline with rounded corners"""
    P = [Vector(p) for p in pts]; out = [P[0]]
    for i in range(1, len(P) - 1):
        a = P[i] + (P[i-1] - P[i]).normalized() * min(r, (P[i-1] - P[i]).length * .49); b = P[i] + (P[i+1] - P[i]).normalized() * min(r, (P[i+1] - P[i]).length * .49)
        for k in range(n + 1):
            t = k / n; out.append(a * (1-t)**2 + P[i] * 2 * t * (1-t) + b * t * t)
    out.append(P[-1]); return out

# ---------- node graph sugar ----------
class G:
    """tiny expression layer over a node tree"""
    def __init__(s, nt): s.nt = nt
    def n(s, t, **kw):
        x = s.nt.nodes.new(t)
        for k, v in kw.items(): setattr(x, k, v)
        return x
    def put(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket): s.nt.links.new(v, sock)
        elif v is not None:
            if hasattr(v, '__len__') and sock.type == 'RGBA' and len(v) == 3: v = (*v, 1)
            sock.default_value = v
    def m(s, op, a, b=None, c=None, clamp=False):
        x = s.n('ShaderNodeMath', operation=op, use_clamp=clamp); s.put(x.inputs[0], a)
        if b is not None: s.put(x.inputs[1], b)
        if c is not None: s.put(x.inputs[2], c)
        return x.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        x = s.n('ShaderNodeMix', data_type='RGBA', blend_type=mode, clamp_factor=True)
        s.put(x.inputs[0], f); s.put(x.inputs[6], a); s.put(x.inputs[7], b); return x.outputs[2]
    def obj(s): return s.n('ShaderNodeTexCoord').outputs['Object']
    def uv(s): return s.n('ShaderNodeTexCoord').outputs['UV']
    def world(s): return s.n('ShaderNodeNewGeometry').outputs['Position']
    def sep(s, v): x = s.n('ShaderNodeSeparateXYZ'); s.put(x.inputs[0], v); return x.outputs
    def com(s, x, y, z): c = s.n('ShaderNodeCombineXYZ'); [s.put(c.inputs[i], v) for i, v in enumerate((x, y, z))]; return c.outputs[0]
    def scale(s, v, k):
        x = s.n('ShaderNodeVectorMath', operation='MULTIPLY'); s.put(x.inputs[0], v); s.put(x.inputs[1], k if hasattr(k, '__len__') or isinstance(k, bpy.types.NodeSocket) else (k,) * 3); return x.outputs[0]
    def vadd(s, v, k): x = s.n('ShaderNodeVectorMath', operation='ADD'); s.put(x.inputs[0], v); s.put(x.inputs[1], k); return x.outputs[0]
    def noise(s, v, sc=5, det=4, rough=.55, dist=0):
        x = s.n('ShaderNodeTexNoise'); s.put(x.inputs['Vector'], v); s.put(x.inputs['Scale'], sc); x.inputs['Detail'].default_value = det; x.inputs['Roughness'].default_value = rough; x.inputs['Distortion'].default_value = dist
        return x.outputs[0]
    def white(s, v): x = s.n('ShaderNodeTexWhiteNoise', noise_dimensions='3D'); s.put(x.inputs[0], v); return x.outputs[0]
    def ramp(s, f, stops):
        x = s.n('ShaderNodeValToRGB'); s.put(x.inputs[0], f); e = x.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for el, (p, c) in zip(e, stops): el.position = p; el.color = (*c, 1) if hasattr(c, '__len__') else (c, c, c, 1)
        return x.outputs[0]
    def rng(s, f, a, b, c, d): 
        x = s.n('ShaderNodeMapRange'); [s.put(x.inputs[i], v) for i, v in enumerate((f, a, b, c, d))]; return x.outputs[0]
    def bump(s, h, st=.2, dist=.01, normal=None):
        x = s.n('ShaderNodeBump'); s.put(x.inputs['Strength'], st); s.put(x.inputs['Distance'], dist); s.put(x.inputs['Height'], h)
        if normal is not None: s.put(x.inputs['Normal'], normal)
        return x.outputs[0]
    def img(s, im, v=None, ext='EXTEND'):
        x = s.n('ShaderNodeTexImage', image=im, extension=ext)
        if v is not None: s.put(x.inputs[0], v)
        return x.outputs
    def orand(s): return s.n('ShaderNodeObjectInfo').outputs['Random']

MATS = {}
def mat(name, fn=None, **kw):
    """principled material; fn(g, p) may wire extra nodes and return a dict of socket overrides"""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; p = [x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'][0]; g = G(nt)
    for k, v in kw.items(): g.put(p.inputs[k], v)
    if fn:
        for k, v in (fn(g, p) or {}).items(): g.put(p.inputs[k], v)
    MATS[name] = m; return m

def worn(name, col, rough=.5, metal=0, var=.25, sc=3, bump=.05, bsc=60, edge=None, edgew=.004, stretch=(1, 1, 1), spec=None, coat=0, rv=.12, **kw):
    """general surface: mottled colour, uneven roughness, fine bump, optional worn edges (edge = colour of the worn edge)"""
    def fn(g, p):
        ob = g.vadd(g.scale(g.obj(), stretch), g.com(g.m('MULTIPLY', g.orand(), 17), g.m('MULTIPLY', g.orand(), 31), 0))
        n1 = g.noise(ob, sc, 5, .6); n2 = g.noise(ob, sc * 7, 4, .6); n = g.m('ADD', g.m('MULTIPLY', n1, .65), g.m('MULTIPLY', n2, .35))
        c = g.mix(g.rng(n, .3, .7, 0, 1), tuple(x * (1 - var) for x in col), tuple(min(1, x * (1 + var)) for x in col))
        r = g.rng(n2, .3, .7, max(.03, rough - rv), min(1, rough + rv)); mt = metal
        if edge:
            bv = g.n('ShaderNodeBevel', samples=4); bv.inputs[0].default_value = edgew
            dt = g.n('ShaderNodeVectorMath', operation='DOT_PRODUCT'); g.put(dt.inputs[0], bv.outputs[0]); g.put(dt.inputs[1], g.n('ShaderNodeNewGeometry').outputs['Normal'])
            e = g.m('MULTIPLY', g.rng(dt.outputs['Value'], .985, .8, 0, 1), g.rng(g.noise(ob, sc * 9, 3), .42, .62, 0, 1), clamp=True)
            c = g.mix(e, c, edge[:3]); 
            if len(edge) > 3: mt = g.rng(e, 0, 1, metal, edge[3])
        o = {'Base Color': c, 'Roughness': r, 'Metallic': mt, 'Normal': g.bump(g.noise(ob, bsc, 3), bump, .004)}
        if coat: o['Coat Weight'] = coat; o['Coat Roughness'] = .12
        return o
    return mat(name, fn, **kw)

GROUP = {}   # emissive material name -> light group ('a' or 'b'); anything else is 'rest'. Lights and beams carry o['lg'].
def lg(o, g): o['lg'] = g; return o
def only(gs):
    '''leave on only the light groups in gs'''
    for o in bpy.context.scene.objects:
        if o.type == 'LIGHT' or o.get('beam'): o.hide_render = o.get('lg', 'rest') not in gs or bool(o.get('veil'))
    for n, m in MATS.items():
        on = GROUP.get(n, 'rest') in gs
        for nd in m.node_tree.nodes:
            k = 'Strength' if nd.type == 'EMISSION' else 'Emission Strength' if nd.type == 'BSDF_PRINCIPLED' else None
            if not k or n.startswith('beam'): continue
            i = nd.inputs[k]
            if n + nd.name not in EM0: EM0[n + nd.name] = i.default_value
            i.default_value = EM0[n + nd.name] if on else 0
    bg = bpy.context.scene.world.node_tree.nodes.get('Background').inputs[1]; EM0.setdefault('world', bg.default_value); bg.default_value = EM0['world'] if 'rest' in gs else 0
EM0 = {}
def emit(name, col, st, g=None, light=True):
    if g: GROUP[name] = g
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = st; nt.links.new(e.outputs[0], o.inputs[0]); MATS[name] = m; m.cycles.emission_sampling = 'AUTO' if light else 'NONE'; return m

def image(name, pil, alpha=False):
    p = os.path.join(TMP, name + '.png'); pil.save(p); im = bpy.data.images.load(p); im.name = name; return im

def pic(name, pil, rough=.5, em=0, bump=0, spec=.5, sheen=0, coat=0, dirt=.12, grid=None, g=None):
    """picture surface with UVs: printed (em=0) or an LED / lightbox face"""
    if name in MATS: return MATS[name]
    if g: GROUP[name] = g
    im = image(name, pil)
    def fn(g, p):
        c = g.img(im)[0]; o = {}
        if em:
            if grid:
                s = g.sep(g.uv()); gx = g.m('FRACT', g.m('MULTIPLY', s[0], grid[0])); gy = g.m('FRACT', g.m('MULTIPLY', s[1], grid[1]))
                line = g.m('MINIMUM', g.m('MINIMUM', gx, g.m('SUBTRACT', 1, gx)), g.m('MINIMUM', gy, g.m('SUBTRACT', 1, gy)))
                tile = g.white(g.com(g.m('FLOOR', g.m('MULTIPLY', s[0], grid[0])), g.m('FLOOR', g.m('MULTIPLY', s[1], grid[1])), 0))
                k = g.m('MULTIPLY', g.rng(line, .004, .02, .45, 1), g.rng(tile, 0, 1, .93, 1.05)); c = g.mix(1, c, g.com(k, k, k), 'MULTIPLY')
            o['Emission Color'] = c; o['Emission Strength'] = em; o['Base Color'] = (.01, .01, .012); o['Roughness'] = .35
        else:
            n = g.noise(g.obj(), 2.2, 5); o['Base Color'] = g.mix(g.rng(n, .3, .7, dirt, 0), c, (.02, .018, .015)); o['Roughness'] = g.rng(n, .3, .7, rough - .1, rough + .1)
            if bump: o['Normal'] = g.bump(g.noise(g.obj(), 3, 3), bump, .02)
            if coat: o['Coat Weight'] = coat
        return o
    return mat(name, fn)

# ---------- graphics ----------
FD = os.path.join(HERE, 'venues_b_fonts')
def font(k, s): return ImageFont.truetype(os.path.join(FD, {'b': 'BebasNeue.ttf', 'a': 'Anton-Regular.ttf', 'k': 'ArchivoBlack-Regular.ttf'}[k]), s)
def text(d, xy, t, f, fill, anchor='mm', track=0):
    if not track: d.text(xy, t, font=f, fill=fill, anchor=anchor); return
    w = sum(d.textlength(c, font=f) + track for c in t) - track; x = xy[0] - w / 2 if anchor[0] == 'm' else xy[0]
    for c in t: d.text((x, xy[1]), c, font=f, fill=fill, anchor='l' + anchor[1]); x += d.textlength(c, font=f) + track
def slant(im, k=.18):
    w, h = im.size; return im.transform((int(w + h * k), h), Image.AFFINE, (1, k, -h * k, 0, 1, 0), Image.BICUBIC)
def logo(h):
    p = os.path.join(HERE, '../../s4/look/brand/tops_logo.webp'); im = Image.open(p if os.path.exists(p) else os.path.join(HERE, 'venues_b_tex/tops_logo.webp')).convert('RGBA'); return im.resize((int(im.width * h / im.height), h), Image.LANCZOS)
def paste_c(bg, im, xy): bg.paste(im, (int(xy[0] - im.width / 2), int(xy[1] - im.height / 2)), im)

BR = {'WINMAU': ('#0d0d0f', '#ffffff', '#e2232a'), 'TARGET': ('#0b0b0c', '#f4f4f4', '#e2232a'), 'RED DRAGON': ('#b3141b', '#ffffff', '#111111'),
      'UNICORN': ('#12295c', '#ffffff', '#f0b51f'), 'HARROWS': ('#f2f2f0', '#14141a', '#d3202a'), 'SHOT': ('#101312', '#ffffff', '#39b54a')}
def brand(b, w, h):
    """a plain sponsor board: wordmark on the brand's colours"""
    bg, fg, ac = BR[b]; S = 2; im = Image.new('RGB', (w * S, h * S), bg); d = ImageDraw.Draw(im); W, H = w * S, h * S
    fs = int(H * .62); f = font('k', fs)
    while d.textlength(b, font=f) > W * .74: fs = int(fs * .94); f = font('k', fs)
    L = d.textlength(b, font=f); t = Image.new('RGBA', (int(L + fs * .3), int(fs * 1.3)), (0, 0, 0, 0)); ImageDraw.Draw(t).text((fs * .1, fs * .65), b, font=f, fill=fg, anchor='lm')
    if b in ('WINMAU', 'RED DRAGON', 'HARROWS', 'SHOT'): t = slant(t, .2)
    if b == 'TARGET':
        r = fs * .42; x = W / 2 - L / 2 - r * .6; y = H / 2
        for k, c in ((1, ac), (.66, bg), (.36, ac)): d.ellipse([x - r * k, y - r * k, x + r * k, y + r * k], fill=c)
        paste_c(im, t, (W / 2 + r * .9, H / 2))
    elif b == 'WINMAU':
        d.polygon([(0, H), (W * .1, 0), (W * .13, 0), (W * .03, H)], fill=ac); d.polygon([(W * .97, H), (W * .87 + W * .1, 0), (W, 0), (W, H)], fill=ac); paste_c(im, t, (W / 2, H / 2))
    elif b == 'UNICORN':
        d.rectangle([0, H * .86, W, H], fill=ac); paste_c(im, t, (W / 2, H * .45))
    elif b == 'HARROWS':
        d.rectangle([0, 0, W, H * .1], fill=ac); d.rectangle([0, H * .9, W, H], fill=ac); paste_c(im, t, (W / 2, H / 2))
    elif b == 'SHOT':
        paste_c(im, t, (W / 2, H * .47)); d.polygon([(W * .3, H * .84), (W * .71, H * .84), (W * .7, H * .9), (W * .29, H * .9)], fill=ac)
    else:
        d.polygon([(0, 0), (W * .16, 0), (W * .06, H), (0, H)], fill=ac); d.polygon([(W, 0), (W * .94, 0), (W * .84, H), (W, H)], fill=ac); paste_c(im, t, (W / 2, H / 2))
    return im.resize((w, h), Image.LANCZOS)

ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
def board_png(N=1536, face=225.5):
    """sisal face, mm accurate, 20 at the top, clockwise as seen from the oche"""
    k = 2 * face / N; y, x = np.mgrid[0:N, 0:N]; X = (x + .5) * k - face; Y = face - (y + .5) * k; r = np.hypot(X, Y); a = np.degrees(np.arctan2(X, Y)) % 360
    s = (((a + 9) % 360) // 18).astype(int); dark = s % 2 == 0
    blk = np.array(lin('#17161a')); crm = np.array(lin('#e6d6ae')); red = np.array(lin('#c01f22')); grn = np.array(lin('#0f7a43'))
    C = np.where(dark[..., None], blk, crm); rg = np.where(dark[..., None], red, grn)
    ring = ((r >= 99) & (r <= 107)) | ((r >= 162) & (r <= 170)); C = np.where(ring[..., None], rg, C)
    C = np.where((r > 170)[..., None], blk * .8, C); C = np.where((r <= 15.9)[..., None], grn, C); C = np.where((r <= 6.35)[..., None], red, C)
    rs = np.random.RandomState(3); fib = rs.rand(N, N); n2 = np.asarray(Image.fromarray((rs.rand(N // 8, N // 8) * 255).astype('uint8')).resize((N, N), Image.BICUBIC)) / 255.
    wear = np.exp(-((r - 103) / 26) ** 2) * np.exp(-((((a + 180) % 360) - 180) / 24) ** 2)
    C = C * (.8 + .28 * fib + .16 * (n2 - .5))[..., None]; C = C * (1 - .14 * wear[..., None]) + .02 * wear[..., None]
    S = np.clip(np.where(C <= .0031308, C * 12.92, 1.055 * np.clip(C, 0, 9) ** (1 / 2.4) - .055), 0, 1)
    return Image.fromarray((S * 255).astype('uint8'))

def board_mesh(ringled=False):
    """dartboard, origin at the bull, faces -y. sisal, wires, number ring, rubber surround"""
    bd = os.path.join(HERE, '../../s4/look/board'); shared = os.path.exists(bd + '/face.webp')     # the one board of the game (look-board); its square is 451 mm, same as ours
    im = image('dartboard', Image.open(bd + '/face.webp').convert('RGB') if shared else board_png()); nm = image('dartboard_n', Image.open(bd + '/normal.webp').convert('RGB')) if shared else None
    if nm: nm.colorspace_settings.name = 'Non-Color'
    def fn(g, p):
        c = g.img(im)[0]; b_ = None
        if nm: q = g.n('ShaderNodeNormalMap'); q.inputs['Strength'].default_value = .8; g.put(q.inputs['Color'], g.img(nm)[0]); b_ = q.outputs[0]
        return {'Base Color': c, 'Roughness': .85, 'Sheen Weight': .1, 'Normal': g.bump(g.noise(g.obj(), 900, 2), .3, .001, b_)}
    face = mat('sisal', fn); wire = mat('bwire', **{'Base Color': (.62, .63, .65), 'Metallic': 1, 'Roughness': .28}); blk = worn('brub', (.012, .012, .013), .62, bump=.2, bsc=300)
    num = mat('bnum', **{'Base Color': (.72, .73, .75), 'Metallic': .9, 'Roughness': .3})
    b = MB(); S = .001; f = 225.5 * S; n = 72; T = Matrix.Rotation(math.pi / 2, 4, 'X')   # lathe z -> -y
    vs = [(0, -.038, 0)] + [(f * math.sin(2 * math.pi * i / n), -.038, f * math.cos(2 * math.pi * i / n)) for i in range(n)]
    uv = [(.5 + v[0] / f / 2, .5 + v[2] / f / 2) for v in vs]
    b.raw(vs, [[0, 1 + i, 1 + (i + 1) % n] for i in range(n)], face, False, None, [[uv[0], uv[1 + i], uv[1 + (i + 1) % n]] for i in range(n)])
    b.lathe([(f, .038), (f + .001, .036), (f + .001, 0)], blk, 72, T)
    for r in (6.35, 15.9, 99, 107, 162, 170):
        k = 24 if r < 20 else 80; b.tube([(r * S * math.cos(2 * math.pi * i / k), -.0385, r * S * math.sin(2 * math.pi * i / k)) for i in range(k)], .0007, wire, 5, closed=True)
    for i in range(20):
        a = math.radians(9 + 18 * i); b.tube([(15.9 * S * math.sin(a), -.0385, 15.9 * S * math.cos(a)), (.1715 * math.sin(a), -.0385, .1715 * math.cos(a))], .0006, wire, 5)
    b.tube([(.2135 * math.cos(2 * math.pi * i / 90), -.0395, .2135 * math.sin(2 * math.pi * i / 90)) for i in range(90)], .0011, num, 6, closed=True)
    b.tube([(.1795 * math.cos(2 * math.pi * i / 90), -.0395, .1795 * math.sin(2 * math.pi * i / 90)) for i in range(90)], .0008, num, 6, closed=True)
    prof = [(f + .002, 0), (f + .002, .04)] + [(f + .035 + .034 * math.cos(math.pi - math.pi * t / 6), .04 + .016 * math.sin(math.pi * t / 6)) for t in range(7)] + [(f + .125, .034), (f + .128, .0)]
    b.lathe(prof, blk, 80, T)
    me = b.mesh('board'); FN = bpy.data.fonts.load(os.path.join(FD, 'ArchivoBlack-Regular.ttf'))
    bm = bmesh.new(); bm.from_mesh(me)
    for i, v in enumerate(ORDER):
        cu = bpy.data.curves.new('n', 'FONT'); cu.body = str(v); cu.font = FN; cu.size = .031; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = .0012; cu.resolution_u = 4
        o = bpy.data.objects.new('n', cu); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update()
        m2 = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); a = math.radians(18 * i)
        M = Matrix.Rotation(a, 4, 'Y') @ Matrix.Translation((0, -.0405, .1965)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
        m2.transform(M); k = len(bm.faces); bm.from_mesh(m2); bm.faces.ensure_lookup_table()
        for fc in bm.faces[k:]: fc.material_index = b.mats.index(num)
        bpy.data.objects.remove(o)
    bm.to_mesh(me); bm.free(); return me

# ---------- people: the shipped figures, decimated, posed from the shipped clips, baked ----------
CAST = ['taroha', 'tbigmal', 'tblair', 'tcody', 'tdave', 'tgraham', 'thaupai', 'tjosh', 'tkayden', 'tmaree', 'tmatt', 'tpita', 'tpriya', 'tshazza', 'ttane', 'ttama', 'trangi', 'tscott', 'tgaz', 'tpete']   # the files without meshopt (this bpy build cannot read it)
NEXT = {'Hips': 'Spine', 'Spine': 'Spine1', 'Spine1': 'Spine2', 'Spine2': 'Neck', 'Neck': 'Head', 'Head': 'HeadTop_End'}
for _s in ('Left', 'Right'):
    for a, b in (('Shoulder', 'Arm'), ('Arm', 'ForeArm'), ('ForeArm', 'Hand'), ('Hand', 'HandMiddle1'), ('UpLeg', 'Leg'), ('Leg', 'Foot'), ('Foot', 'ToeBase')): NEXT[_s + a] = _s + b
class Clips:
    def __init__(s):
        src = open(os.path.join(HERE, '../../tc/walkfix.js')).read(); s.mix = {k: v for k, v in json.loads(re.search(r'const MIX = (\{.*?\});', src, re.S).group(1)).items()}
        have = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(SITE, 'assets/anims.glb')); new = [o for o in bpy.data.objects if o not in have]
        s.par = {}; s.loc = {}
        for o in new:
            n = o.name.split(':')[-1].split('.')[0]; s.par[n] = o.parent.name.split(':')[-1].split('.')[0] if o.parent and ':' in o.parent.name else None; s.loc[n] = (o.location.copy(), o.rotation_quaternion.copy())
        s.act = {a.name.split('.')[0]: a for a in bpy.data.actions}; s.new = new
        s.cache = {}
        for a in s.act.values(): a.use_fake_user = True
        for o in new: bpy.data.objects.remove(o)
    def rest(s, n):
        m = s.mix.get(n)
        if not m: return None, None
        q = Quaternion((m[3], m[0], -m[2], m[1])); d = Vector((m[4], -m[6], m[5])) if len(m) > 4 else None; return q, d
    def pose(s, clip, f):
        if (clip, f) in s.cache: return s.cache[clip, f]
        a = s.act[clip]; L = {}; hp = None
        sl = {x.handle: x.identifier.split(':')[-1].split('.')[0] for x in a.slots}
        for cb in a.layers[0].strips[0].channelbags:
            q = [None] * 4; p = [None] * 3
            for fc in cb.fcurves:
                if fc.data_path == 'rotation_quaternion': q[fc.array_index] = fc.evaluate(f)
                elif fc.data_path == 'location': p[fc.array_index] = fc.evaluate(f)
            n = sl[cb.slot_handle]
            if None not in q: L[n] = Quaternion(q)
            if n == 'Hips' and None not in p: hp = Vector(p)
        W = {}
        def w(n):
            if n in W: return W[n]
            q = L.get(n, s.loc.get(n, (0, Quaternion()))[1]); pr = s.par.get(n); W[n] = (w(pr) @ q) if pr else q; return W[n]
        for n in s.par: 
            if n in s.mix: w(n)
        s.cache[clip, f] = (W, hp); return W, hp

class Person:
    def __init__(s, key, faces=2600, tex=256):
        have = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(SITE, 'assets/chars', key + '.glb')); new = [o for o in bpy.data.objects if o not in have]
        bpy.context.view_layer.update()
        arm = [o for o in new if o.type == 'ARMATURE'][0]; body = max([o for o in new if o.type == 'MESH'], key=lambda o: len(o.data.polygons)); s.key = key
        im = None
        for sl in body.material_slots:
            for nd in sl.material.node_tree.nodes:
                if nd.type == 'BSDF_PRINCIPLED' and nd.inputs['Base Color'].is_linked:
                    x = nd.inputs['Base Color'].links[0].from_node
                    while x.type != 'TEX_IMAGE': x = [i for i in x.inputs if i.is_linked][0].links[0].from_node
                    im = x.image
        if tex: im.scale(tex, tex) if im.size[0] > tex else None
        s.im = im
        if faces:
            for md in list(body.modifiers): md.show_viewport = False
            d = body.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, faces / len(body.data.polygons)); me = bpy.data.meshes.new_from_object(body.evaluated_get(bpy.context.evaluated_depsgraph_get()), preserve_all_data_layers=True, depsgraph=bpy.context.evaluated_depsgraph_get())
        else: me = body.data.copy()
        s.me = me; vg = {g.index: g.name.split(':')[-1] for g in body.vertex_groups}
        Mb = body.matrix_world; s.V = np.array([Mb @ v.co for v in me.vertices]); s.bones = {}
        for b in arm.data.bones:
            M = arm.matrix_world @ b.matrix_local; s.bones[b.name.split(':')[-1]] = (M.to_translation(), M.to_quaternion(), b.parent.name.split(':')[-1] if b.parent else None)
        sd = s.bones['LeftUpLeg'][0] - s.bones['RightUpLeg'][0]; g = Quaternion((0, 0, 1), -math.atan2(sd.y, sd.x)); s.bones = {n: (g @ p, g @ q, pr) for n, (p, q, pr) in s.bones.items()}; s.V = s.V @ np.array(g.to_matrix()).T
        bn = list(s.bones); s.bi = {n: i for i, n in enumerate(bn)}; W = np.zeros((len(me.vertices), len(bn)))
        for v in me.vertices:
            for e in v.groups:
                if vg.get(e.group) in s.bi: W[v.index, s.bi[vg[e.group]]] = e.weight
        s.W = W / np.maximum(W.sum(1, keepdims=True), 1e-6); s.H = s.V[:, 2].max()
        s.mat = None
        for o in new: bpy.data.objects.remove(o)
        # clothes mask: below the chin and not skin coloured is tinted by the instance's random number
        nz = s.bones['Neck'][0].z; hz = s.bones['Hips'][0].z; at = me.attributes.new('cloth', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.clip((nz + .02 - s.V[:, 2]) / .03, 0, 1) * np.clip((s.V[:, 2] - hz + .02) / .02, 0, 1))
    def material(s):
        if s.mat: return s.mat
        def fn(g, p):
            c = g.img(s.im, g.uv())[0]; h = g.n('ShaderNodeSeparateColor', mode='HSV'); g.put(h.inputs[0], c); hu, sa, va = h.outputs[:3]
            skin = g.m('MULTIPLY', g.m('MULTIPLY', g.m('LESS_THAN', hu, .115), g.m('GREATER_THAN', sa, .22)), g.m('MULTIPLY', g.m('LESS_THAN', sa, .93), g.m('GREATER_THAN', va, .035)))
            cl = g.m('MULTIPLY', g.n('ShaderNodeAttribute', attribute_name='cloth').outputs['Fac'], g.m('SUBTRACT', 1, skin), clamp=True); r = g.orand()
            tint = g.ramp(g.m('FRACT', g.m('MULTIPLY', r, 7.13)), [(0, lin('#1b1d22')), (.14, lin('#2c3a55')), (.28, lin('#5a1f22')), (.42, lin('#8b8d90')), (.56, lin('#23402f')), (.7, lin('#b9b2a2')), (.84, lin('#243f5f')), (1, lin('#7a3d1c'))])
            tint.node.color_ramp.interpolation = 'CONSTANT'
            t2 = g.mix(1, g.com(g.m('ADD', .35, g.m('MULTIPLY', va, 1.6)), g.m('ADD', .35, g.m('MULTIPLY', va, 1.6)), g.m('ADD', .35, g.m('MULTIPLY', va, 1.6))), tint, 'MULTIPLY')
            return {'Base Color': g.mix(g.m('MULTIPLY', cl, g.m('GREATER_THAN', r, .22)), c, t2), 'Roughness': .62, 'Subsurface Weight': 0}
        s.mat = mat('p_' + s.key, fn); return s.mat
    def bake(s, clips, lower, upper=None, arms_out=.35, name=None):
        """lower=(clip, frame) drives hips and legs, upper=(clip, frame) the rest"""
        A, hp = clips.pose(*lower); B = clips.pose(*(upper or lower))[0]; Wq = {}; Wp = {}
        hipz = s.bones['Hips'][0].z
        legs = lambda n: n == 'Hips' or any(k in n for k in ('UpLeg', 'Leg', 'Foot', 'Toe'))
        for n, (p, q, pr) in s.bones.items():   # parents come first in Blender's list
            src = A if legs(n) or not upper else B; mq, d = clips.rest(n)
            if mq is None or n not in src: Wq[n] = Wq[pr] @ s.bones[pr][1].inverted() @ q
            else:
                nx = NEXT.get(n); S = Quaternion()
                if nx in s.bones and d is not None and n != 'Head': S = (s.bones[nx][0] - p).normalized().rotation_difference(d)
                w = src[n]
                if upper and not legs(n): w = A['Hips'].normalized() @ B['Hips'].normalized().inverted() @ w if lower[0].startswith('sit') is False else w
                Wq[n] = w @ mq.inverted() @ (S @ q)
            if pr is None: Wp[n] = p.copy()
            else: Wp[n] = Wp[pr] + Wq[pr] @ (s.bones[pr][1].inverted() @ (p - s.bones[pr][0]))
        out = np.zeros_like(s.V)
        for n, i in s.bi.items():
            w = s.W[:, i]; k = w > 0
            if not k.any(): continue
            M = np.array((Wq[n] @ s.bones[n][1].inverted()).to_matrix()); out[k] += w[k, None] * ((s.V[k] - np.array(s.bones[n][0])) @ M.T + np.array(Wp[n]))
        out[:, 2] -= out[:, 2].min(); out[:, :2] -= np.array(Wp['Hips'])[:2]
        me = s.me.copy(); me.name = name or f'{s.key}_{lower[0]}'; me.vertices.foreach_set('co', (out / s.H).ravel()); me.materials.clear(); me.materials.append(s.material())
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.update()
        me['hip'] = float((Wp['Hips'].z - 0) / s.H); return me

# ---------- lights ----------
def aim(o, tgt): o.rotation_euler = (Vector(tgt) - o.location).to_track_quat('-Z', 'Y').to_euler()
def spot(loc, tgt, w, col, ang=40, blend=.5, r=.05, name='spot'):
    l = bpy.data.lights.new(name, 'SPOT'); l.energy = w; l.color = col; l.spot_size = math.radians(ang); l.spot_blend = blend; l.shadow_soft_size = r
    o = bpy.data.objects.new(name, l); o.location = loc; bpy.context.scene.collection.objects.link(o); aim(o, tgt); return o
def area(loc, tgt, w, col, sx, sy=None, name='area', cam=False, spread=180):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = w; l.color = col; l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy or sx; l.spread = math.radians(spread)
    o = bpy.data.objects.new(name, l); o.location = loc; bpy.context.scene.collection.objects.link(o); aim(o, tgt); o.visible_camera = cam
    if not cam:   # never seen by the lens itself (object visibility alone is not enough for lamps in this build)
        l.use_nodes = True; nt = l.node_tree; e = [n for n in nt.nodes if n.type == 'EMISSION'][0]; lp = nt.nodes.new('ShaderNodeLightPath'); m = nt.nodes.new('ShaderNodeMath'); m.operation = 'SUBTRACT'; m.inputs[0].default_value = 1; nt.links.new(lp.outputs['Is Camera Ray'], m.inputs[1]); nt.links.new(m.outputs[0], e.inputs['Strength'])
    return o
def point(loc, w, col, r=.05):
    l = bpy.data.lights.new('pt', 'POINT'); l.energy = w; l.color = col; l.shadow_soft_size = r; o = bpy.data.objects.new('pt', l); o.location = loc; bpy.context.scene.collection.objects.link(o); return o

def beam(loc, tgt, length, r0, r1, col, st, name='beam'):
    """a soft light shaft as a glowing cone: bright along its axis, fading along its length and at its edges. Camera only."""
    key = f'{name}_{col}_{st:.3f}'
    if key not in MATS:
        m = bpy.data.materials.new(key); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); g = G(nt)
        z = g.sep(g.obj())[2]; t = g.m('MULTIPLY', z, -1.0); lw = g.n('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .5
        edge = g.m('POWER', g.m('SUBTRACT', 1, lw.outputs['Facing']), 2.2); fall = g.m('POWER', g.m('SUBTRACT', 1, t, clamp=True), 1.5); near = g.m('DIVIDE', 1, g.m('ADD', .25, g.m('MULTIPLY', t, 3)))
        dust = g.rng(g.noise(g.world(), .9, 4, .6), .25, .75, .55, 1.25)
        e = g.n('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); g.put(e.inputs[1], g.m('MULTIPLY', g.m('MULTIPLY', g.m('MULTIPLY', edge, fall), g.m('MULTIPLY', near, st)), dust))
        tr = g.n('ShaderNodeBsdfTransparent'); ad = g.n('ShaderNodeAddShader'); nt.links.new(e.outputs[0], ad.inputs[0]); nt.links.new(tr.outputs[0], ad.inputs[1])
        nt.links.new(ad.outputs[0], g.n('ShaderNodeOutputMaterial').inputs[0]); MATS[key] = m
    b = MB(); n = 40; vs = []; 
    for (r, z) in ((r0, 0), (r0 + (r1 - r0) * .33, -.33), (r0 + (r1 - r0) * .66, -.66), (r1, -1)): vs += [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for i in range(n)]
    b.raw(vs, [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(3) for i in range(n)], MATS[key], True)
    o = b.obj('beam', loc); aim(o, tgt); o.scale = (1, 1, length); o['beam'] = 1
    for a in ('visible_diffuse', 'visible_glossy', 'visible_shadow', 'visible_transmission', 'visible_volume_scatter'): setattr(o, a, False)
    return o

# ---------- truss ----------
def truss(b, p, q, mat_, w=.29, r=.024, bay=.5):
    """box truss from p to q merged into builder b"""
    p, q = Vector(p), Vector(q); d = q - p; L = d.length; M = Matrix.Translation(p) @ d.to_track_quat('X', 'Z').to_matrix().to_4x4(); h = w / 2; n = max(1, round(L / bay))
    for y in (-h, h):
        for z in (-h, h): b.cyl((0, y, z), (L, y, z), r, mat_, 8, M=M)
    for i in range(n):
        x0, x1 = L * i / n, L * (i + 1) / n
        if i % 2: x0, x1 = x1, x0
        for s in (-h, h): b.cyl((x0, s, -h), (x1, s, h), r * .45, mat_, 6, M=M); b.cyl((x0, -h, s), (x1, h, s), r * .45, mat_, 6, M=M)
    for x in (0, L):
        for a, c in (((x, -h, -h), (x, h, -h)), ((x, -h, h), (x, h, h)), ((x, -h, -h), (x, -h, h)), ((x, h, -h), (x, h, h))): b.cyl(a, c, r * .8, mat_, 6, M=M)

# ---------- render + grade ----------
def camera(loc, tgt=None, rot=None, lens_v=None, shift=(0, 0), focus=None, fstop=None, name='cam', blades=0):
    """lens_v = full vertical field in degrees"""
    c = bpy.data.cameras.new(name); o = bpy.data.objects.new(name, c); o.location = loc; bpy.context.scene.collection.objects.link(o)
    if tgt is not None: aim(o, tgt)
    if rot: o.rotation_euler = rot
    c.sensor_fit = 'VERTICAL'; c.sensor_height = 24; c.lens = 12 / math.tan(math.radians(lens_v) / 2); c.shift_x, c.shift_y = shift; c.clip_end = 300; c.clip_start = .02
    if fstop: c.dof.use_dof = True; c.dof.focus_distance = focus; c.dof.aperture_fstop = fstop; c.dof.aperture_blades = blades
    bpy.context.scene.camera = o; return o

def blur(a, s):
    """gaussian by three box passes, edges clamped"""
    r = max(1, int(round(s * .98)))
    for ax in (0, 1):
        for _ in range(3):
            p = np.concatenate([np.repeat(a.take([0], ax), r + 1, ax), a, np.repeat(a.take([-1], ax), r, ax)], ax); c = np.cumsum(p, ax, dtype=np.float64); n = a.shape[ax]
            a = ((c.take(range(2 * r + 1, 2 * r + 1 + n), ax) - c.take(range(0, n), ax)) / (2 * r + 1)).astype(np.float32)
    return a
def down(a, k): h, w = a.shape[0] // k * k, a.shape[1] // k * k; return a[:h, :w].reshape(h // k, k, w // k, k, -1).mean((1, 3))
def up(a, h, w):
    ys = np.clip((np.arange(h) + .5) * a.shape[0] / h - .5, 0, a.shape[0] - 1); xs = np.clip((np.arange(w) + .5) * a.shape[1] / w - .5, 0, a.shape[1] - 1)
    y0 = np.minimum(ys.astype(int), a.shape[0] - 2); x0 = np.minimum(xs.astype(int), a.shape[1] - 2); fy = (ys - y0)[:, None, None]; fx = (xs - x0)[None, :, None]
    return ((a[y0][:, x0] * (1 - fx) + a[y0][:, x0 + 1] * fx) * (1 - fy) + (a[y0 + 1][:, x0] * (1 - fx) + a[y0 + 1][:, x0 + 1] * fx) * fy).astype(np.float32)

def load_px(path):
    im = bpy.data.images.load(path); w, h = im.size; a = np.empty(w * h * im.channels, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, -1)[..., :3].copy(); bpy.data.images.remove(im); return a

def setup(w, h, spp, threads=0, bounces=6):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .012; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = bounces; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.transparent_max_bounces = 24; c.transmission_bounces = 6; c.sample_clamp_indirect = 6; c.sample_clamp_direct = 0; c.blur_glossy = .5; c.caustics_reflective = False; c.caustics_refractive = False
    sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.resolution_percentage = 100; sc.render.use_persistent_data = False
    sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGB'; sc.render.image_settings.color_depth = '16'
    return sc

def shoot(path):
    sc = bpy.context.scene; sc.render.filepath = path; bpy.ops.render.render(write_still=True); return load_px(path)

def depth_pass(path, far=60):
    """camera distance / far, same lens blur as the picture"""
    sc = bpy.context.scene; vl = bpy.context.view_layer; m = bpy.data.materials.new('depth'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); g = G(nt)
    cd = g.n('ShaderNodeCameraData').outputs['View Distance']; e = g.n('ShaderNodeEmission'); g.put(e.inputs[1], g.m('DIVIDE', cd, far)); nt.links.new(e.outputs[0], g.n('ShaderNodeOutputMaterial').inputs[0])
    hid = [o for o in sc.objects if o.get('beam') or o.type == 'LIGHT']; st = [o.hide_render for o in hid]
    for o in hid: o.hide_render = True
    s0 = sc.cycles.samples; sc.cycles.samples = 12; vl.material_override = m; a = shoot(path)[..., 0]; vl.material_override = None; sc.cycles.samples = s0
    for o, h in zip(hid, st): o.hide_render = h
    return a

def grade(px, depth=None, haze=0, haze_col=(1, 1, 1), haze_mix=.5, far=60, start=3, bloom=.06, thr=1.2, vig=.12, dark=None, gain=(1, 1, 1)):
    """linear light: haze by distance (coloured by the light around it), bloom, vignette"""
    H, W = px.shape[:2]; k = max(1, W // 270); sm = down(np.minimum(px, 8), k)
    if haze and depth is not None:
        d = np.clip(depth * far - start, 0, None); f = (1 - np.exp(-d * haze))[..., None]; amb = up(blur(sm, sm.shape[1] * .09), H, W); px = px * (1 - f * .55) + f * (amb * haze_mix + np.array(haze_col, np.float32))
    br = np.clip(sm - thr, 0, None); br = br / (1 + br.max(2, keepdims=True) * .12); gl = sum(blur(br, sm.shape[1] * s) * w for s, w in ((.008, .5), (.03, .3), (.09, .2))); px = px + up(gl, H, W) * bloom * 6
    y, x = np.mgrid[0:H, 0:W]; rr = ((x / W - .5) ** 2 + ((y / H - .5) * .8) ** 2) * 2.4; px = px * (1 - vig * np.clip(rr, 0, 1))[..., None]
    if dark:  # quieter patch behind the head: (cx, cy from the top, rx, ry, amount)
        cx, cy, rx, ry, am = dark; e = ((x / W - cx) / rx) ** 2 + ((1 - y / H - cy) / ry) ** 2; px = px * (1 - am * np.exp(-e * 1.4))[..., None]
    return (px * np.array(gain, np.float32)).astype(np.float32)

def curve(x): return np.sqrt(1 - np.exp(-np.maximum(x, 0)))          # the one tone curve of the game (CONTRACT.md): exp, p = .5
def uncurve(d): return -np.log(np.maximum(1 - d * d, 1 / 1024))
def pil(px, grain=0):
    d = curve(px[::-1]); 
    if grain: n = np.random.default_rng(7).normal(0, 1, d.shape[:2] + (1,)); d = d + n * grain * (1 - .6 * d.mean(2, keepdims=True))
    return Image.fromarray((np.clip(d, 0, 1) * 255 + .5).astype('uint8'))
def webp(p, path, kb):
    q = 93
    while True:
        p.save(path, quality=q, method=6, exact=True)
        if os.path.getsize(path) <= kb * 1024 or q < 40: break
        q -= 2
    print('saved', os.path.basename(path), p.size, 'q', q, os.path.getsize(path) // 1024, 'KB', flush=True)
def tidy(cam, P, rad=.85):
    '''hide standing people who are in front of the lens or between it and the player'''
    a = cam.matrix_world.translation.xy if cam.matrix_world.translation.length else cam.location.xy; b = P.xy
    for o in bpy.context.scene.objects:
        if not o.get('std'): continue
        p = o.location.xy; t = max(0, min(1.35, (p - a).dot(b - a) / (b - a).length_squared)); o.hide_render = (p - (a + (b - a) * t)).length < rad
def unveil(cam):
    '''a beam that the lens sits inside only greys the picture: leave it out of this view'''
    c = cam.matrix_world.translation
    for o in bpy.context.scene.objects:
        if not o.get('beam'): continue
        d = o.matrix_world.to_3x3() @ Vector((0, 0, -1)); L = d.length; d.normalize(); t = (c - o.matrix_world.translation).dot(d); q = (c - o.matrix_world.translation - d * t).length; rad = .085 + max(0, t) * max(v.co.x for v in o.data.vertices) / L
        o['veil'] = 1 if -.5 < t < L * 1.05 and q < rad * 1.9 + .25 else 0
def roll(px):
    '''very bright colours run toward white like film does, so a warm bulb never clips to yellow'''
    m = px.max(2, keepdims=True); return px + (m - px) * (m * m / (m * m + 30)) * .85
def satur(px, k): l = (px * np.array([.2126, .7152, .0722], np.float32)).sum(2, keepdims=True); return np.maximum(l + (px - l) * k, 0)
