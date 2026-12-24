"""Room building kit for the Kauri Arms (pub) and the RSA (club). Metres, z up. Props face -y in their own space.
Geometry goes into one mesh per material (World); every vertex carries gp (grain-space position, x along the grain), rnd (per piece) and faces carry edge (1 on bevels) so the procedural materials get per-plank grain and edge wear."""
import bpy, math, os, random, tempfile
import numpy as np
from mathutils import Matrix, Vector, Euler, Quaternion

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = lambda n: os.path.join(HERE, 'fonts', n)
TMP = tempfile.mkdtemp(prefix='va_')
pi = math.pi

def lin(h, k=1.0):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(k*(v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4) for v in c) + (1.0,)

def kelvin(t):
    t /= 100; r = 255 if t <= 66 else 329.7*((t-60)**-.1332); g = 99.47*math.log(t)-161.12 if t <= 66 else 288.12*((t-60)**-.0755)
    b = 255 if t >= 66 else (0 if t <= 19 else 138.52*math.log(t-10)-305.04)
    f = lambda v: (max(0, min(255, v))/255)**2.2
    m = max(f(r), f(g), f(b)); q = .62   # part-way white balance, as a camera set for the room would see it
    return ((f(r)/m)**q, (f(g)/m)**q, (f(b)/m)**q)

# ------------------------------------------------------------------ materials
class Mat:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear()
        s.out = s.t.nodes.new('ShaderNodeOutputMaterial'); s.b = None
    def _set(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, sock)
        elif sock.type == 'RGBA' and isinstance(v, (int, float)): sock.default_value = (v, v, v, 1)
        elif sock.type == 'VECTOR' and isinstance(v, (int, float)): sock.default_value = (v, v, v)
        else: sock.default_value = v
    def n(s, typ, out=0, props=None, **inp):
        nd = s.t.nodes.new('ShaderNode'+typ)
        for k, v in (props or {}).items(): setattr(nd, k, v)
        for k, v in inp.items():
            k = k.replace('_', ' ')
            s._set(nd.inputs[int(k[1:]) if k[0] == 'i' and k[1:].isdigit() else k], v)
        return nd.outputs[out]
    def attr(s, name, out='Fac'): return s.n('Attribute', out, {'attribute_name': name})
    def gp(s): return s.attr('gp', 'Vector')
    def pos(s): return s.n('NewGeometry', 'Position')
    def math(s, op, a, b=0.0, c=None, clamp=False):
        nd = s.t.nodes.new('ShaderNodeMath'); nd.operation = op; nd.use_clamp = clamp
        s._set(nd.inputs[0], a); s._set(nd.inputs[1], b)
        if c is not None: s._set(nd.inputs[2], c)
        return nd.outputs[0]
    def scale(s, v, k): return s.n('VectorMath', 0, {'operation': 'MULTIPLY'}, i0=v, i1=k if hasattr(k, '__len__') else (k, k, k))
    def add(s, v, k): return s.n('VectorMath', 0, {'operation': 'ADD'}, i0=v, i1=k)
    def xyz(s, v, i): return s.n('SeparateXYZ', i, None, Vector=v)
    def comb(s, x, y, z): return s.n('CombineXYZ', 0, None, X=x, Y=y, Z=z)
    def noise(s, v, sc=5., det=4., ro=.55, dist=0.): return s.n('TexNoise', 0, None, Vector=v, Scale=sc, Detail=det, Roughness=ro, Distortion=dist)
    def voro(s, v, sc=5., feat='F1', out=0, rand=1.): return s.n('TexVoronoi', out, {'feature': feat}, Vector=v, Scale=sc, Randomness=rand)
    def ramp(s, f, *st, interp='LINEAR'):
        nd = s.t.nodes.new('ShaderNodeValToRGB'); s._set(nd.inputs[0], f); cr = nd.color_ramp; cr.interpolation = interp
        while len(cr.elements) < len(st): cr.elements.new(.5)
        for e, (p, c) in zip(cr.elements, sorted(st, key=lambda q: q[0])):
            e.position = p; e.color = c if hasattr(c, '__len__') else (c, c, c, 1)
        return nd.outputs[0]
    def rng(s, f, a, b, c=0., d=1., smooth=False):
        return s.n('MapRange', 0, {'interpolation_type': 'SMOOTHSTEP' if smooth else 'LINEAR'}, Value=f, From_Min=a, From_Max=b, To_Min=c, To_Max=d)
    def mix(s, f, a, b, mode='MIX'):
        nd = s.t.nodes.new('ShaderNodeMix'); nd.data_type = 'RGBA'; nd.blend_type = mode; nd.clamp_factor = True
        s._set(nd.inputs[0], f); s._set(nd.inputs[6], a); s._set(nd.inputs[7], b); return nd.outputs[2]
    def bump(s, h, dist=.001, st=1., normal=None):
        nd = s.t.nodes.new('ShaderNodeBump'); s._set(nd.inputs['Height'], h); nd.inputs['Distance'].default_value = dist; s._set(nd.inputs['Strength'], st)
        if normal is not None: s.t.links.new(normal, nd.inputs['Normal'])
        return nd.outputs[0]
    def pbr(s, **k):
        nd = s.t.nodes.new('ShaderNodeBsdfPrincipled'); s.b = nd
        for kk, v in k.items(): s._set(nd.inputs[kk.replace('_', ' ')], v)
        s.t.links.new(nd.outputs[0], s.out.inputs[0]); return nd
    def surf(s, sock): s.t.links.new(sock, s.out.inputs[0])

MATS = {}
def reg(f):
    def g(name, *a, **k):
        if name not in MATS: m = Mat(name); f(m, *a, **k); MATS[name] = m.m
        return name
    return g

@reg
def wood(m, dark='#2a1509', mid='#5a3216', light='#8c5a2c', rough=(.22, .5), coat=.35, wear=.7, rings=26., raw='#b08652', dirt=.5, tone=.35, spread=.012):
    P = m.gp(); r = m.attr('rnd')
    # growth rings cut lengthwise: distance from a pith that wanders, plus long fibres and pores
    W = m.noise(m.scale(P, (1.1, 5., 5.)), 1., 3., .5); W2 = m.noise(m.scale(P, (.5, 14., 14.)), 1., 2., .5)
    y = m.math('ADD', m.xyz(P, 1), m.math('MULTIPLY', m.math('SUBTRACT', W, .5), spread*6)); z = m.math('ADD', m.xyz(P, 2), m.math('MULTIPLY', m.math('SUBTRACT', W2, .5), spread*4))
    d = m.math('SQRT', m.math('ADD', m.math('MULTIPLY', y, y), m.math('MULTIPLY', z, z)))
    ring = m.math('FRACT', m.math('MULTIPLY', d, rings*2)); ring = m.rng(m.math('PINGPONG', ring, .72), 0., .5)
    fib = m.noise(m.scale(P, (5., 420., 420.)), 1., 3., .7); stk = m.noise(m.scale(P, (1.3, 46., 46.)), 1., 5., .62); blot = m.noise(m.scale(P, (2.2, 7., 7.)), 1., 4., .6)
    f = m.math('ADD', m.math('MULTIPLY', ring, .17), m.math('ADD', m.math('MULTIPLY', stk, .62), m.math('MULTIPLY', blot, .38)))
    c = m.ramp(f, (.30, lin(dark)), (.56, lin(mid)), (.86, lin(light)))
    c = m.mix(m.rng(fib, .36, .6), m.mix(.55, c, lin(dark)), c)
    v = m.rng(r, 0., 1., 1.-tone, 1.+tone); c = m.mix(1., c, m.comb(v, v, v), 'MULTIPLY')
    wn = m.noise(P, 38., 4., .65); e = m.attr('edge'); ew = m.math('MULTIPLY', e, m.rng(wn, .56-.2*wear, .66), clamp=True)
    c = m.mix(m.math('MULTIPLY', ew, .8*wear), c, lin(raw))
    gr = m.rng(m.noise(m.pos(), 3.2, 5., .62), .42, .72); c = m.mix(m.math('MULTIPLY', gr, dirt), c, m.mix(.8, c, (.008, .005, .003, 1)))
    sm = m.noise(m.pos(), 9., 5., .65); ro = m.math('ADD', m.rng(sm, .3, .7, rough[0], rough[1]), m.math('MULTIPLY', m.math('SUBTRACT', 1., fib), .12)); ro = m.math('ADD', ro, m.math('MULTIPLY', ew, .2), clamp=True)
    scr = m.rng(m.noise(m.scale(m.pos(), (7., 7., 160.)), 1., 2., .5, .4), .67, .7)
    h = m.math('ADD', m.math('MULTIPLY', fib, .35), m.math('ADD', m.math('MULTIPLY', stk, .5), m.math('MULTIPLY', scr, -.25)))
    nm = m.bump(h, .0009, .55)
    m.pbr(Base_Color=c, Roughness=ro, Normal=nm, Coat_Weight=m.math('MULTIPLY', m.math('SUBTRACT', 1., ew), coat), Coat_Roughness=m.rng(sm, .3, .7, .08, .3), Coat_Normal=m.bump(m.noise(m.pos(), 26., 2., .5), .0008, .25))

@reg
def floor(m, dark, mid, light, path=None, gloss=1.):
    """Boards: old varnish still on near the walls, worn grey-brown and matt down the walk, dark in the grain, old spill rings that shine."""
    P = m.gp(); W = m.pos(); r = m.attr('rnd')
    n1 = m.noise(m.scale(P, (1.0, 5., 5.)), 1., 3., .5); y = m.math('ADD', m.xyz(P, 1), m.math('MULTIPLY', m.math('SUBTRACT', n1, .5), .09)); z = m.xyz(P, 2)
    d = m.math('SQRT', m.math('ADD', m.math('MULTIPLY', y, y), m.math('MULTIPLY', z, z))); ring = m.rng(m.math('PINGPONG', m.math('FRACT', m.math('MULTIPLY', d, 58.)), .72), 0., .5)
    fib = m.noise(m.scale(P, (6., 380., 380.)), 1., 3., .7); stk = m.noise(m.scale(P, (1.1, 40., 40.)), 1., 5., .62); blot = m.noise(m.scale(P, (1.8, 6., 6.)), 1., 4., .6)
    f = m.math('ADD', m.math('MULTIPLY', ring, .15), m.math('ADD', m.math('MULTIPLY', stk, .62), m.math('MULTIPLY', blot, .40)))
    c = m.ramp(f, (.30, lin(dark)), (.56, lin(mid)), (.86, lin(light)))
    c = m.mix(m.rng(fib, .34, .6), m.mix(.6, c, lin(dark)), c); v = m.rng(r, 0., 1., .6, 1.35); c = m.mix(1., c, m.comb(v, v, v), 'MULTIPLY')
    big = m.noise(W, .9, 5., .6); med = m.noise(m.scale(W, (2.6, 9., 9.)), 1., 5., .65)
    if path is not None:   # (y centre, half width)
        dy = m.math('ABSOLUTE', m.math('SUBTRACT', m.xyz(W, 1), path[0])); tr = m.rng(dy, path[1]*.3, path[1]*1.6, 1., 0., True)
    else: tr = .5
    wr = m.rng(m.math('ADD', m.math('MULTIPLY', tr, .34), m.math('ADD', m.math('MULTIPLY', big, .5), m.math('MULTIPLY', med, .46))), .56, .86, 0., 1., True)
    worn = m.mix(.45, c, lin('#6f5a44')); c = m.mix(m.math('MULTIPLY', wr, .55), c, worn); gm = m.rng(m.noise(W, 2.4, 6., .68), .46, .74); c = m.mix(m.math('MULTIPLY', gm, .55), c, m.mix(.82, c, (.006, .004, .003, 1)))
    sp = m.voro(m.add(W, m.comb(m.math('MULTIPLY', med, .16), m.math('MULTIPLY', big, .2), 0.)), 1.15); spill = m.rng(sp, .16, .3, 1., 0., True); rim = m.math('MULTIPLY', m.rng(sp, .2, .29), m.rng(sp, .29, .33, 1., 0.))
    c = m.mix(m.math('ADD', m.math('MULTIPLY', spill, .22), m.math('MULTIPLY', rim, .3)), c, (.012, .007, .004, 1))
    e = m.attr('edge'); c = m.mix(m.math('MULTIPLY', e, .75), c, (.006, .004, .003, 1))
    sc = m.rng(m.noise(m.scale(W, (4., 130., 1.)), 1., 3., .6, .8), .66, .72); sc2 = m.rng(m.noise(m.scale(W, (90., 5., 1.)), 1., 3., .6, 1.2), .7, .74); sc = m.math('MAXIMUM', sc, sc2)
    c = m.mix(m.math('MULTIPLY', sc, .28), c, lin('#a78a66'))
    ro = m.math('ADD', m.rng(med, .3, .7, .34/gloss, .52), m.math('MULTIPLY', wr, .20)); ro = m.math('ADD', ro, m.math('MULTIPLY', sc, .15)); ro = m.math('SUBTRACT', ro, m.math('MULTIPLY', spill, .16)); ro = m.math('ADD', ro, m.math('MULTIPLY', m.math('SUBTRACT', 1., fib), .1), clamp=True)
    h = m.math('ADD', m.math('MULTIPLY', fib, .4), m.math('SUBTRACT', m.math('MULTIPLY', stk, .6), m.math('MULTIPLY', sc, .4)))
    nm = m.bump(h, .0010, .6, m.bump(m.noise(W, 2.2, 2., .5), .012, .22))
    m.pbr(Base_Color=c, Roughness=ro, Normal=nm, Coat_Weight=m.math('MULTIPLY', m.math('SUBTRACT', 1., wr), .12*gloss), Coat_Roughness=.3, Specular_IOR_Level=.45)

@reg
def paint(m, col, rough=.45, var=.25, orange=.6, grime=.5, scale=1., low=None, brush=1.):
    W = m.pos(); a = m.noise(W, 1.3*scale, 6., .62); b = m.noise(W, 14*scale, 5., .6)
    c = m.mix(m.rng(a, .3, .75), lin(col, 1+var), lin(col, 1-var)); c = m.mix(m.math('MULTIPLY', m.rng(b, .55, .8), .25), c, lin(col, .5))
    dr = m.noise(m.scale(W, (22., 22., 1.1)), 1., 4., .6); c = m.mix(m.math('MULTIPLY', m.rng(dr, .55, .8), .3*grime), c, lin(col, .35))
    if low is not None:   # scuffing and dirt that gathers near a height
        z = m.xyz(W, 2); c = m.mix(m.math('MULTIPLY', m.rng(z, low, low+.35, 1., 0., True), .4*grime), c, lin(col, .3))
    e = m.attr('edge'); c = m.mix(m.math('MULTIPLY', e, m.rng(m.noise(W, 40., 3., .6), .5, .6)), c, lin('#8a7558', .7))
    br = m.noise(m.scale(m.add(W, m.comb(m.math('MULTIPLY', a, .05), m.math('MULTIPLY', a, .05), 0.)), (150., 150., 5.)), 1., 3., .55); lap = m.noise(m.scale(W, (7., 7., 1.6)), 1., 2., .5)   # hand brushed: bristle lines and lap marks
    h = m.math('ADD', m.math('MULTIPLY', br, 1.1*brush), m.math('ADD', m.math('MULTIPLY', m.noise(W, 210., 2., .5), .4*orange), m.math('MULTIPLY', m.noise(W, 9., 4., .55), 1.4))); c = m.mix(m.math('MULTIPLY', m.rng(lap, .45, .6), .16), c, lin(col, 1.5))
    m.pbr(Base_Color=c, Roughness=m.math('ADD', m.rng(b, .3, .7, rough-.1, rough+.12), m.math('MULTIPLY', m.math('SUBTRACT', br, .5), .25*brush)), Normal=m.bump(h, .0018, .7))

@reg
def metal(m, col='#c08a3a', rough=.22, tarnish='#3b2410', amt=.55, brushed=0.):
    W = m.pos(); a = m.noise(W, 7., 6., .68); b = m.noise(W, 60., 4., .6); t = m.math('MULTIPLY', m.rng(a, .42, .68), amt); e = m.attr('edge')
    c = m.mix(m.math('MULTIPLY', t, m.math('SUBTRACT', 1., m.math('MULTIPLY', e, .8))), lin(col), lin(tarnish))
    ro = m.math('ADD', m.rng(b, .3, .75, rough*.6, rough*1.6), m.math('MULTIPLY', t, .25), clamp=True)
    m.pbr(Base_Color=c, Metallic=1., Roughness=ro, Normal=m.bump(m.noise(m.scale(W, (30., 30., 900.) if brushed else (1., 1., 1.)), 1. if brushed else 120., 3., .6), .0002, .35))

@reg
def enamel(m, col, rough=.16, chip='#1a1512', amt=.5, coat=.6):
    W = m.pos(); e = m.attr('edge'); ch = m.math('MAXIMUM', m.math('MULTIPLY', e, m.rng(m.noise(W, 45., 4., .7), .52, .58)), m.math('MULTIPLY', m.rng(m.noise(W, 16., 6., .75), .70, .72), amt))
    c = m.mix(m.rng(m.noise(W, 5., 5., .6), .35, .75), lin(col), lin(col, .62)); c = m.mix(ch, c, lin(chip))
    m.pbr(Base_Color=c, Roughness=m.rng(m.noise(W, 24., 4., .6), .3, .7, rough, rough+.2), Coat_Weight=coat, Coat_Roughness=.08, Normal=m.bump(m.math('SUBTRACT', m.math('MULTIPLY', m.noise(W, 60., 2.), .3), ch), .0006, .5))

@reg
def vinyl(m, col, rough=.34, crease=1.):
    W = m.pos(); g = m.voro(W, 520.); cr = m.noise(W, 15., 6., .7, 1.2); a = m.noise(W, 5., 4., .6)
    c = m.mix(m.rng(a, .3, .75), lin(col, 1.15), lin(col, .6)); c = m.mix(m.math('MULTIPLY', m.attr('edge'), m.rng(m.noise(W, 40., 3.), .5, .7)), c, lin(col, 2.2))
    c = m.mix(m.math('MULTIPLY', m.rng(cr, .62, .7), .35), c, lin(col, .25))
    h = m.math('ADD', m.math('MULTIPLY', g, .4), m.math('MULTIPLY', cr, 2.2*crease))
    m.pbr(Base_Color=c, Roughness=m.rng(a, .3, .7, rough-.08, rough+.14), Normal=m.bump(h, .0012, .5), Specular_IOR_Level=.5, Sheen_Weight=.05)

@reg
def cloth(m, col, col2=None, sc=1400., rough=.9, sheen=.4):
    W = m.pos(); a = m.noise(W, 6., 5., .6); w = m.noise(W, sc, 1., .5); c = m.mix(m.rng(a, .3, .75), lin(col), lin(col2 or col, 1 if col2 else .55)); c = m.mix(m.math('MULTIPLY', m.rng(w, .35, .65), .35), c, lin(col, .4))
    m.pbr(Base_Color=c, Roughness=rough, Sheen_Weight=sheen, Sheen_Roughness=.5, Normal=m.bump(w, .0007, .6))

@reg
def glass(m, col='#ffffff', rough=.02, ior=1.47, dens=1., smudge=.5):
    W = m.pos(); ro = m.math('ADD', rough, m.math('MULTIPLY', m.rng(m.noise(W, 25., 5., .65), .5, .75), .12*smudge))
    p = m.pbr(Base_Color=lin(col), Roughness=ro, IOR=ior, Transmission_Weight=1.)
    lp = m.t.nodes.new('ShaderNodeLightPath'); tr = m.n('BsdfTransparent', 0, None, Color=tuple(.35+.65*v for v in lin(col)[:3])+(1,))
    mx = m.t.nodes.new('ShaderNodeMixShader'); m.t.links.new(lp.outputs['Is Shadow Ray'], mx.inputs[0]); m.t.links.new(p.outputs[0], mx.inputs[1]); m.t.links.new(tr, mx.inputs[2]); m.surf(mx.outputs[0])

@reg
def beer(m, col='#b5610a', emit=.0):
    z = m.xyz(m.gp(), 0); p = m.pbr(Base_Color=lin(col), Roughness=.05, IOR=1.33, Transmission_Weight=.82, Emission_Color=lin(col), Emission_Strength=emit)

@reg
def simple(m, col, rough=.5, metallic=0., spec=.5, var=.3, bump=.3, bs=80., coat=0., sss=0.):
    W = m.pos(); a = m.noise(W, 8., 5., .6); b = m.noise(W, bs, 4., .6)
    m.pbr(Base_Color=m.mix(m.rng(a, .3, .75), lin(col, 1+var*.4), lin(col, 1-var)), Roughness=m.rng(b, .3, .7, max(.02, rough-.1), min(1, rough+.1)), Metallic=metallic, Specular_IOR_Level=spec, Coat_Weight=coat, Normal=m.bump(b, .0008, bump), Subsurface_Weight=sss, Subsurface_Scale=.01)

@reg
def emit(m, col=(1, 1, 1), st=1., cam=None):
    """cam: strength the camera sees, st: strength the room gets"""
    e = m.t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = tuple(col[:3])+(1,); e.inputs[1].default_value = st
    if cam is not None:
        lp = m.t.nodes.new('ShaderNodeLightPath'); m._set(e.inputs[1], m.math('ADD', m.math('MULTIPLY', lp.outputs['Is Camera Ray'], cam-st), st))
    m.surf(e.outputs[0])

@reg
def image(m, path, rough=.5, emitk=0., coat=0., bump=0., spec=.5, tint=None, metallic=0., ext='EXTEND', interp='Cubic'):
    t = m.t.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path, check_existing=True); t.interpolation = interp; t.extension = ext
    m.t.links.new(m.attr('uvw', 'Vector'), t.inputs[0]); c = t.outputs[0]
    if tint: c = m.mix(1., c, lin(tint), 'MULTIPLY')
    if emitk and not rough:
        e = m.t.nodes.new('ShaderNodeEmission'); m._set(e.inputs[0], c); e.inputs[1].default_value = emitk; m.surf(e.outputs[0]); return
    k = dict(Base_Color=c, Roughness=m.rng(m.noise(m.pos(), 20., 4.), .3, .7, max(.03, rough-.08), rough+.1), Coat_Weight=coat, Coat_Roughness=.05, Specular_IOR_Level=spec, Metallic=metallic)
    if emitk: k.update(Emission_Color=c, Emission_Strength=emitk)
    if bump: k['Normal'] = m.bump(c, .001, bump)
    m.pbr(**k)

@reg
def sisal(m, col, wear=.35):
    P = m.gp(); f = m.voro(P, 900.); g = m.noise(P, 60., 6., .7); b = m.noise(P, 420., 3., .7)
    c = m.mix(m.rng(f, .15, .7), lin(col, 1.15), lin(col, .55)); c = m.mix(m.math('MULTIPLY', m.rng(g, .45, .75), wear), c, lin('#6b5a44'))
    holes = m.rng(m.voro(P, 260.), .1, .2, 1., 0.); holes = m.math('MULTIPLY', holes, m.rng(m.noise(P, 14., 2.), .5, .62)); c = m.mix(m.math('MULTIPLY', holes, .7), c, (.01, .008, .006, 1))
    m.pbr(Base_Color=c, Roughness=.93, Specular_IOR_Level=.2, Normal=m.bump(m.math('SUBTRACT', m.math('MULTIPLY', b, .8), holes), .0008, .8))

@reg
def leaf(m, col='#3f6b22', col2='#7d9a3a'):
    P = m.gp(); r = m.attr('rnd'); c = m.mix(r, lin(col), lin(col2)); c = m.mix(m.rng(m.noise(P, 30., 4.), .5, .8), c, lin('#5a4a18'))
    p = m.pbr(Base_Color=c, Roughness=.45, Specular_IOR_Level=.4); tr = m.n('BsdfTranslucent', 0, None, Color=c); mx = m.t.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .35
    m.t.links.new(p.outputs[0], mx.inputs[1]); m.t.links.new(tr, mx.inputs[2]); m.surf(mx.outputs[0])

@reg
def shaft(m, col, st):
    """Lit haze under a lamp: additive, strongest at the lamp and in the middle of the cone (gp.x = 0 top .. 1 bottom)."""
    x = m.xyz(m.gp(), 0); lw = m.t.nodes.new('ShaderNodeLayerWeight'); fac = m.math('POWER', m.math('SUBTRACT', 1., lw.outputs['Facing']), 2.6)
    k = m.math('MULTIPLY', m.math('POWER', m.math('SUBTRACT', 1., x, clamp=True), 1.7), fac); k = m.math('MULTIPLY', k, m.rng(m.noise(m.pos(), 1.7, 4., .6), .25, .8, .5, 1.2))
    lp = m.t.nodes.new('ShaderNodeLightPath'); k = m.math('MULTIPLY', k, lp.outputs['Is Camera Ray'])
    e = m.t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = tuple(col[:3])+(1,); m._set(e.inputs[1], m.math('MULTIPLY', k, st)); t = m.t.nodes.new('ShaderNodeBsdfTransparent')
    a = m.t.nodes.new('ShaderNodeAddShader'); m.t.links.new(e.outputs[0], a.inputs[0]); m.t.links.new(t.outputs[0], a.inputs[1]); m.surf(a.outputs[0])

# ------------------------------------------------------------------ geometry
_BOX = {}
def _boxt(seg):
    if seg not in _BOX:
        import bmesh
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2.); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.5, segments=seg, profile=.5, affect='EDGES', clamp_overlap=False)
        bm.verts.ensure_lookup_table(); v = np.array([x.co[:] for x in bm.verts]); fs = [[q.index for q in f.verts] for f in bm.faces]; eg = [f.calc_area() < .9 for f in bm.faces]; bm.free()
        c = np.sign(v)*.5; d = (v-c)*2; d[np.abs(d) < 1e-5] = 0; d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); _BOX[seg] = (np.sign(v), d, fs, eg)
    return _BOX[seg]

class Geo:
    def __init__(s): s.V, s.N, s.G, s.R, s.U, s.F, s.E, s.n = [], [], [], [], [], [], [], 0
    def add(s, v, n, f, gp=None, rnd=0., uv=None, edge=None):
        k = len(v); s.V.append(np.asarray(v, float)); s.N.append(np.asarray(n, float)); s.G.append(np.asarray(gp if gp is not None else v, float)); s.R.append(np.full(k, rnd))
        s.U.append(np.asarray(uv, float) if uv is not None else np.zeros((k, 2))); s.F += [[i+s.n for i in q] for q in f]; s.E += list(edge) if edge is not None else [0.]*len(f); s.n += k
    def build(s, name, mat, coll=None):
        me = bpy.data.meshes.new(name); V = np.concatenate(s.V); N = np.concatenate(s.N)
        T = np.array([(f[0], f[1], f[2], f[-1]) for f in s.F]); gn = np.cross(V[T[:, 2]]-V[T[:, 0]], V[T[:, 3]]-V[T[:, 1]]); vn = N[T].sum(1); fl = (gn*vn).sum(1) < 0; s.F = [f[::-1] if x else f for f, x in zip(s.F, fl)]   # winding always follows the normals given
        me.from_pydata(V.tolist(), [], s.F)
        A = me.attributes.new('gp', 'FLOAT_VECTOR', 'POINT'); A.data.foreach_set('vector', np.concatenate(s.G).astype('f').ravel())
        A = me.attributes.new('rnd', 'FLOAT', 'POINT'); A.data.foreach_set('value', np.concatenate(s.R).astype('f'))
        U = np.concatenate(s.U); A = me.attributes.new('uvw', 'FLOAT_VECTOR', 'POINT'); A.data.foreach_set('vector', np.c_[U, np.zeros(len(U))].astype('f').ravel())
        A = me.attributes.new('edge', 'FLOAT', 'FACE'); A.data.foreach_set('value', np.array(s.E, 'f'))
        me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.materials.append(mat); me.normals_split_custom_set_from_vertices(N.tolist())
        o = bpy.data.objects.new(name, me); (coll or bpy.context.scene.collection).objects.link(o); return o

NOSHADOW = {'bulb', 'fest', 'flame', 'till', 'tube'}; MGRP = {}   # material -> light group
class World:
    def __init__(s, seed=1): s.g = {}; s.st = [Matrix()]; s.rs = random.Random(seed); s.noshadow = set()
    # transform stack
    def at(s, x=0, y=0, z=0, rz=0., rx=0., ry=0., sc=1.):
        w = s
        class C:
            def __enter__(c): w.st.append(w.st[-1] @ Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz)).to_matrix().to_4x4() @ Matrix.Scale(sc, 4)); return w
            def __exit__(c, *a): w.st.pop()
        return C()
    @property
    def M(s): return s.st[-1]
    def jit(s, a): return s.rs.uniform(-a, a)
    def _put(s, m, v, n, f, gp=None, uv=None, edge=None, L=None, rnd=None):
        M = s.M @ L if L is not None else s.M; A = np.array(M); v = np.asarray(v, float); n = np.asarray(n, float)
        R = A[:3, :3]; k = np.linalg.norm(R[:, 0]); s.g.setdefault(m, Geo()).add(v @ R.T + A[:3, 3], n @ R.T / k, f, gp if gp is not None else v+np.array([s.rs.uniform(-9, 9) for _ in range(3)]), s.rs.random() if rnd is None else rnd, uv, edge)
    def L(s, loc, rot): return Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4()
    def box(s, m, size, loc, rot=(0, 0, 0), r=.004, seg=2, grain=None, pith=.16):
        h = np.array(size, float)/2; r = min(r, h.min()*.98); sg, d, f, eg = _boxt(seg); v = sg*(h-r)+d*r
        ax = int(np.argmax(h)) if grain is None else 'xyz'.index(grain); o = [ax, (ax+1) % 3, (ax+2) % 3]; gp = v[:, o]+np.array([s.rs.uniform(-20, 20), s.rs.uniform(-pith, pith), s.rs.uniform(.03, pith)])
        s._put(m, v, d, f, gp, None, eg, s.L(loc, rot))
    def beam(s, m, size, loc, rot=(0, 0, 0), wob=.008, r=.014):
        """Long hewn timber along x: rounded rectangle section swept with wobble and adze hollows."""
        L, w, h = size; nu = max(8, int(L/.09)); q = []; 
        for cx, cy, a0 in ((1, 1, 0), (-1, 1, pi/2), (-1, -1, pi), (1, -1, 1.5*pi)):
            for i in range(4): a = a0+i*pi/6; q.append((cx*(w/2-r)+r*math.cos(a), cy*(h/2-r)+r*math.sin(a), math.cos(a), math.sin(a)))
        ext = []
        for i in range(len(q)):   # extra points on the flats so they can dent
            a, b = q[i], q[(i+1) % len(q)]; ext.append(a+(1 if i % 4 not in (3,) else 0,))
            if i % 4 == 3:
                for t in (.2, .4, .6, .8): ext.append((a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2], a[3], 0))
        q = np.array(ext); k = len(q); ph = [s.rs.uniform(0, 9) for _ in range(6)]; V = []; 
        for i in range(nu+1):
            x = -L/2+L*i/nu; ny = wob*(math.sin(x*2.1+ph[0])+.6*math.sin(x*5.3+ph[1])); nz = wob*(math.sin(x*1.7+ph[2])+.6*math.sin(x*6.1+ph[3]))
            for j, p in enumerate(q):
                de = wob*.55*(math.sin(x*17+j*1.3+ph[4])*math.sin(x*7.7+j*2.1+ph[5])); V.append((x, p[0]+ny+p[2]*de, p[1]+nz+p[3]*de))
        V = np.array(V); F = []; E = []
        for i in range(nu):
            for j in range(k): a = i*k+j; b = i*k+(j+1) % k; F.append([a, a+k, b+k, b]); E.append(float(q[j][4]) )
        g = V.reshape(nu+1, k, 3); du = np.gradient(g, axis=0); dv = (np.roll(g, -1, 1)-np.roll(g, 1, 1)); N = np.cross(dv, du).reshape(-1, 3); rad = np.c_[np.zeros(len(V)), np.tile(q[:, 2:4], (nu+1, 1))]; N *= np.sign((N*rad).sum(1, keepdims=True)); N /= np.linalg.norm(N, axis=1, keepdims=True)
        F.append(list(range(k))); F.append([nu*k+j for j in range(k)][::-1]); E += [0, 0]
        s._put(m, V, N, F, V+np.array([s.rs.uniform(-20, 20), s.rs.uniform(-.05, .05), s.rs.uniform(-.05, .05)]), None, E, s.L(loc, rot))
    def lathe(s, m, prof, loc=(0, 0, 0), rot=(0, 0, 0), seg=28, grain=False, sharp=38, sx=1.):
        p = [np.array(q, float) for q in prof]; T = [p[i+1]-p[i] for i in range(len(p)-1)]; T = [t/max(1e-9, np.linalg.norm(t)) for t in T]; NN = [np.array([t[1], -t[0]]) for t in T]
        V, N, F, G, U = [], [], [], [], []; an = np.linspace(0, 2*pi, seg+1); C, S = np.cos(an), np.sin(an)
        for i in range(len(T)):
            na = nb = NN[i]
            if i and np.dot(T[i-1], T[i]) > math.cos(math.radians(sharp)): na = NN[i]+NN[i-1]; na = na/np.linalg.norm(na)
            if i < len(T)-1 and np.dot(T[i+1], T[i]) > math.cos(math.radians(sharp)): nb = NN[i]+NN[i+1]; nb = nb/np.linalg.norm(nb)
            b0 = len(V)*(seg+1)
            for q, nn in ((p[i], na), (p[i+1], nb)):
                V.append(np.c_[q[0]*C*sx, q[0]*S, np.full(seg+1, q[1])]); N.append(np.c_[nn[0]*C, nn[0]*S, np.full(seg+1, nn[1])]); U.append(np.c_[an/(2*pi), np.full(seg+1, q[1])])
            for j in range(seg): F.append([b0+j, b0+j+1, b0+seg+2+j, b0+seg+1+j])
        V = np.concatenate(V); G = (V[:, [2, 0, 1]] if grain else V)+np.array([s.rs.uniform(-9, 9), s.rs.uniform(-.05, .05), s.rs.uniform(-.05, .05)])
        s._put(m, V, np.concatenate(N), F, G, np.concatenate(U), None, s.L(loc, rot))
    def tube(s, m, pts, rad=.01, seg=10, closed=False, grain=True, cap=True):
        P = [Vector(p) for p in pts]; n = len(P); R = rad if hasattr(rad, '__len__') else [rad]*n; T = []
        for i in range(n): a = P[(i-1) % n if closed else max(0, i-1)]; b = P[(i+1) % n if closed else min(n-1, i+1)]; T.append((b-a).normalized())
        u = T[0].orthogonal().normalized(); V, N, G, F = [], [], [], []; L = 0.
        for i in range(n):
            if i: u = (T[i-1].rotation_difference(T[i]) @ u); u = (u-T[i]*u.dot(T[i])).normalized(); L += (P[i]-P[i-1]).length
            w = T[i].cross(u)
            for j in range(seg): a = 2*pi*j/seg; d = u*math.cos(a)+w*math.sin(a); V.append(P[i]+d*R[i]); N.append(d); G.append((L, R[i]*math.cos(a), R[i]*math.sin(a)))
        for i in range(n if closed else n-1):
            for j in range(seg): a = i*seg+j; b = i*seg+(j+1) % seg; c = (i+1) % n*seg; F.append([a, b, c+(j+1) % seg, c+j])
        if cap and not closed: F.append(list(range(seg))[::-1]); F.append([(n-1)*seg+j for j in range(seg)])
        s._put(m, V, N, F, np.array(G)+np.array([s.rs.uniform(-9, 9), .02, .03]))
    def grid(s, m, fn, nu, nv, flip=False, uv=False, wrap=False):
        g = np.array([[fn(i/(nu-1), j/(nv-1)) for j in range(nv)] for i in range(nu)], float); du = np.gradient(g, axis=0); dv = np.gradient(g, axis=1); N = np.cross(du, dv).reshape(-1, 3); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
        F = [[i*nv+j, (i+1)*nv+j, (i+1)*nv+j+1, i*nv+j+1] for i in range(nu-1) for j in range(nv-1)]
        if flip: F = [f[::-1] for f in F]; N = -N
        U = np.array([(i/(nu-1), j/(nv-1)) for i in range(nu) for j in range(nv)]); s._put(m, g.reshape(-1, 3), N, F, None, U)
    def pic(s, m, w, h, loc=(0, 0, 0), rot=(0, 0, 0)):
        """image quad, faces -y, u right, v up"""
        s._put(m, [(-w/2, 0, -h/2), (w/2, 0, -h/2), (w/2, 0, h/2), (-w/2, 0, h/2)], [(0, -1, 0)]*4, [[0, 1, 2, 3]], None, [(0, 0), (1, 0), (1, 1), (0, 1)], None, s.L(loc, rot))
    def text(s, m, txt, size, loc, rot=(0, 0, 0), font=None, ex=.002, align='CENTER', bevel=0., wide=1.):
        """letters stand up facing -y"""
        c = bpy.data.curves.new('t', 'FONT'); c.body = txt; c.size = size; c.extrude = ex; c.bevel_depth = bevel; c.align_x = align; c.align_y = 'CENTER'; c.resolution_u = 4
        if font: c.font = bpy.data.fonts.load(FONT(font), check_existing=True)
        o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        X = Euler((pi/2, 0, 0)).to_matrix(); V, N, F = [], [], []
        for p in me.polygons:
            b = len(V); nn = X @ p.normal
            for i in p.vertices: q = me.vertices[i].co.copy(); q.x *= wide; V.append((X @ q)[:]); N.append(nn[:])
            F.append(list(range(b, len(V))))
        bpy.data.objects.remove(o); bpy.data.curves.remove(c); bpy.data.meshes.remove(me)
        if V: s._put(m, V, N, F, None, None, None, s.L(loc, rot))
    def build(s):
        out = {}
        for k, g in s.g.items():
            o = out[k] = g.build('V_'+k, MATS[k])
            if k in NOSHADOW: o.visible_shadow = False
            o.lightgroup = MGRP.get(k, 'rest')
        return out

# ------------------------------------------------------------------ lights
def light(kind, loc, power, col=(1, 1, 1), size=.1, look=None, spot=None, blend=1., cam=False, size_y=None, name='L', spread=None, glossy=True, grp='rest'):
    l = bpy.data.lights.new(name, kind); l.energy = power; l.color = col[:3]
    if kind == 'AREA':
        l.size = size
        if size_y: l.shape = 'RECTANGLE'; l.size_y = size_y
        if spread: l.spread = math.radians(spread)
    else: l.shadow_soft_size = size
    if kind == 'SPOT': l.spot_size = math.radians(spot or 60); l.spot_blend = blend
    o = bpy.data.objects.new(name, l); o.location = loc; bpy.context.scene.collection.objects.link(o)
    if look is not None: o.rotation_euler = (Vector(look)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = cam; o.visible_glossy = glossy; o.lightgroup = grp
    return o

# ------------------------------------------------------------------ figures
CH = {}
SHIRT = {   # the shipped figures all wear the same grey polo; a room full of them looks like a staff do
 'tpita': ('hoop', '#7a1420', '#d8cdb0'), 'tmatt': ('check', '#2c4a78', '#c9c2ae'), 'trangi': ('plain', '#6d2f3a', '#6d2f3a'), 'tmaree': ('plain', '#35606a', '#35606a'), 'tgaz': ('check', '#7c2418', '#1c1a1a'), 'tgraham': ('plain', '#e2dccb', '#e2dccb'), 'ttane': ('hoop', '#14223f', '#b8a14e'),
 'tbigmal': ('check', '#1f2a24', '#7a1c1c'), 'taroha': ('plain', '#a8742a', '#a8742a'), 'tshazza': ('plain', '#8c3f5c', '#8c3f5c'), 'tpriya': ('check', '#2f5a45', '#d2c9a8'), 'tdave': ('plain', '#38485c', '#38485c'), 'tscott': ('check', '#5a4a34', '#b0a07c'), 'ttama': ('hoop', '#1c4a34', '#d6cfb8'), 'tfallon': ('plain', '#93613a', '#93613a'),
 'tkane': ('plain', '#e06a1a', '#e06a1a'), 'thone': ('plain', '#2a2c36', '#2a2c36'), 'tblair': ('check', '#6a7c8c', '#26303c'), 'tjosh': ('hoop', '#a88a2c', '#1c1c20'), 'tpete': ('check', '#3a4a30', '#a8a084'), 'tcody': ('plain', '#4a6a7c', '#4a6a7c'), 'tjonny': ('plain', '#5c5a3a', '#5c5a3a'), 'tkayden': ('hoop', '#7a1c22', '#1d2230'), 'thaupai': ('check', '#24506a', '#c8c0a8')}
SKIN = {'tgaz': .62, 'tmatt': .8, 'hayden': 1.}
def skin(objs, sat):
    """no wet patches (a low-roughness fleck under the eye reads as a tear in lamp light) and no sunburn"""
    done = set()
    for o in objs:
        for mm in o.data.materials:
            if mm.name in done: continue
            done.add(mm.name); m = Mat.__new__(Mat); m.m = mm; m.t = mm.node_tree; b = [n for n in m.t.nodes if n.type == 'BSDF_PRINCIPLED'][0]; r = b.inputs['Roughness']
            if r.is_linked: m._set(r, m.math('MAXIMUM', r.links[0].from_socket, .38))
            c = b.inputs['Base Color']
            if c.is_linked and sat < 1: h = m.t.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; m.t.links.new(c.links[0].from_socket, h.inputs['Color']); m.t.links.new(h.outputs[0], c)
def dress(objs, pat, c1, c2):
    for o in objs:
        me = o.data; A = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); v = np.empty(len(me.vertices)*3, 'f'); me.vertices.foreach_get('co', v); A.data.foreach_set('vector', v)
        for i, mm in enumerate(me.materials):
            mm = mm.copy(); me.materials[i] = mm; m = Mat.__new__(Mat); m.m = mm; m.t = mm.node_tree; b = [n for n in m.t.nodes if n.type == 'BSDF_PRINCIPLED'][0]; sk = b.inputs['Base Color']
            if not sk.is_linked: continue
            src = sk.links[0].from_socket; hsv = m.t.nodes.new('ShaderNodeSeparateColor'); hsv.mode = 'HSV'; m.t.links.new(src, hsv.inputs[0]); R = m.attr('rest', 'Vector'); z = m.xyz(R, 2)
            k = m.math('MULTIPLY', m.rng(hsv.outputs[1], .12, .24, 1., 0., True), m.rng(hsv.outputs[2], .05, .12, 0., 1., True)); k = m.math('MULTIPLY', k, m.math('MULTIPLY', m.rng(z, .355, .365), m.rng(z, .652, .660, 1., 0.)))
            if pat == 'hoop': col = m.mix(m.rng(m.math('PINGPONG', m.math('MULTIPLY', z, 11.), 1.), .47, .53), lin(c1), lin(c2))
            elif pat == 'check': st = lambda q: m.rng(m.math('PINGPONG', m.math('MULTIPLY', q, 34.), 1.), .55, .65); col = m.mix(m.math('MULTIPLY', st(z), .5), lin(c1), lin(c2)); col = m.mix(m.math('MULTIPLY', st(m.math('ADD', m.xyz(R, 0), m.xyz(R, 1))), .5), col, lin(c2))
            else: col = lin(c1)
            sh = m.math('MULTIPLY', hsv.outputs[2], 3.6); dy = m.mix(1., col, m.comb(sh, sh, sh), 'MULTIPLY'); nd = dy.node; nd.clamp_result = False; m._set(sk, m.mix(k, src, dy))
def link_to(light_ob, prefixes, name):
    """light only the named material meshes (light linking)"""
    c = bpy.data.collections.new(name); [c.objects.link(o) for o in bpy.data.objects if o.name.startswith(tuple('V_'+q for q in prefixes))]; light_ob.light_linking.receiver_collection = c; return light_ob
def _aim(arm, bone, d):
    pb = arm.pose.bones.get('mixamorig:'+bone)
    if pb is None: return
    bpy.context.view_layer.update(); W = arm.matrix_world @ pb.matrix; cur = (W.to_3x3() @ Vector((0, 1, 0))).normalized(); q = cur.rotation_difference(Vector(d).normalized())
    R = q.to_matrix() @ W.to_3x3(); M = Matrix.Translation(W.translation) @ R.to_4x4(); pb.matrix = arm.matrix_world.inverted() @ M; bpy.context.view_layer.update()
def _turn(arm, bone, axis, ang):
    pb = arm.pose.bones.get('mixamorig:'+bone)
    if pb is None: return
    bpy.context.view_layer.update(); W = arm.matrix_world @ pb.matrix; R = Quaternion(axis, ang).to_matrix() @ W.to_3x3(); pb.matrix = arm.matrix_world.inverted() @ (Matrix.Translation(W.translation) @ R.to_4x4()); bpy.context.view_layer.update()

def figure(key, loc, yaw=0., pose='stand', height=1.72, seat=.46, look=0., nod=0., lean=0., hold=None, W=None, arms=None, shirt=None):
    """yaw 0 = faces -y (like every prop). Returns (root, armature, hand positions)."""
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(os.environ['SITE'], 'assets/chars', key+'.glb')); new = [o for o in bpy.data.objects if o not in old]
    for o in list(new):
        if o.type == 'MESH' and o.name.startswith('Icosphere'): new.remove(o); bpy.data.objects.remove(o)
    arm = [o for o in new if o.type == 'ARMATURE'][0]; root = bpy.data.objects.new('fig_'+key, None); bpy.context.scene.collection.objects.link(root)
    if arm.animation_data: arm.animation_data_clear()
    for pb in arm.pose.bones: pb.custom_shape = None
    for o in new:
        if o.parent is None: o.parent = root
    bpy.context.view_layer.update(); hd = lambda b: arm.matrix_world @ arm.pose.bones['mixamorig:'+b].head
    v = (hd('LeftToeBase')-hd('LeftFoot'))+(hd('RightToeBase')-hd('RightFoot')); face = math.atan2(v.y, v.x)
    root.rotation_euler = (0, 0, yaw-pi/2-face); root.scale = (height,)*3; root.location = loc; bpy.context.view_layer.update()
    f = Vector((math.sin(yaw), -math.cos(yaw), 0)); l = Vector((math.cos(yaw), math.sin(yaw), 0)); up = Vector((0, 0, 1))   # f forward, l = figure's left
    A = dict(L=(.35, .10, -.95), R=(.35, .10, -.95)); FA = dict(L=(.22, .25, -.9), R=(.22, .25, -.9))
    d3 = lambda t, sg: l*(t[0]*sg)+f*t[1]+up*t[2]
    if pose == 'sit' or pose == 'stool':
        for sd, sg in (('Left', 1), ('Right', -1)): _aim(arm, sd+'UpLeg', f*.95+l*sg*.22-up*.16); _aim(arm, sd+'Leg', f*(.05 if pose == 'sit' else -.30)-up*.96); _aim(arm, sd+'Foot', f*.95-up*(.35 if pose == 'sit' else .12))
        A = dict(L=(.30, .42, -.75), R=(.30, .42, -.75)); FA = dict(L=(-.25, .95, .12), R=(-.25, .95, .12))
        hz = hd('Hips').z; root.location.z += seat+.055*height-(hz-loc[2]); bpy.context.view_layer.update()
    if arms: A.update(arms.get('A', {})); FA.update(arms.get('F', {}))
    if lean: _turn(arm, 'Spine', l, lean)
    for sd, sg in (('Left', 1), ('Right', -1)):
        k = sd[0]; _aim(arm, sd+'Arm', d3(A[k], sg)); _aim(arm, sd+'ForeArm', d3(FA[k], sg)); _aim(arm, sd+'Hand', d3(FA[k], sg))
    if look: _turn(arm, 'Neck', up, look*.4); _turn(arm, 'Head', up, look*.6)
    if nod: _turn(arm, 'Head', l, nod)
    skin([o for o in new if o.type == 'MESH'], SKIN.get(key, .92))
    if shirt is None: shirt = SHIRT.get(key)
    if shirt: dress([o for o in new if o.type == 'MESH'], *shirt)
    return root, arm, {k: arm.matrix_world @ arm.pose.bones['mixamorig:%sHandMiddle1' % ('Left' if k == 'L' else 'Right')].head for k in 'LR'}

# ------------------------------------------------------------------ props (front faces -y)
ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
def dartboard(W, wear=.35):
    """Origin = bull, board face at y=0, body goes back to +y .038"""
    sisal('sis_blk', '#17140f', wear); sisal('sis_cream', '#cdb98a', wear); sisal('sis_red', '#a3201b', wear*.7); sisal('sis_grn', '#0f5c33', wear*.7); simple('bd_rim', '#0b0b0c', .55); metal('bd_wire', '#b9bcc0', .28, '#4b4a48', .3); simple('bd_num', '#d9d9d4', .35, .8)
    def seg(m, r0, r1, a0, a1, y=0.):
        n = max(3, int((a1-a0)/.05)+1); V = []; 
        for i in range(n+1):
            a = a0+(a1-a0)*i/n
            for r in (r0, r1): V.append((r*math.sin(a), y, r*math.cos(a)))
        V = np.array(V)/1000*np.array([1, 1000, 1]); W._put(m, V, [(0, -1, 0)]*len(V), [[2*i, 2*i+2, 2*i+3, 2*i+1][::-1] for i in range(n)], V.copy())
    w = pi/20
    for i, num in enumerate(ORDER):
        a = i*pi/10; dk = i % 2 == 0; s1, s2 = ('sis_blk', 'sis_red') if dk else ('sis_cream', 'sis_grn')
        seg(s1, 15.9, 99, a-w, a+w); seg(s2, 99, 107, a-w, a+w); seg(s1, 107, 162, a-w, a+w); seg(s2, 162, 170, a-w, a+w)
        W.tube('bd_wire', [(.0159*math.sin(a+w), -.0006, .0159*math.cos(a+w)), (.172*math.sin(a+w), -.0006, .172*math.cos(a+w))], .00075, 5)
        W.text('bd_num', str(num), .036, (.1945*math.sin(a), -.0012, .1945*math.cos(a)), (0, a if True else 0, 0), 'BarlowCondensed-SemiBold.ttf', .0008)
    seg('sis_grn', 6.35, 15.9, 0, 2*pi); seg('sis_red', 0, 6.35, 0, 2*pi); seg('sis_blk', 170, 225.5, 0, 2*pi)
    for r in (6.35, 15.9, 99, 107, 162, 170): W.tube('bd_wire', [(r/1000*math.sin(t), -.0008, r/1000*math.cos(t)) for t in np.linspace(0, 2*pi, 73)[:-1]], .0008, 5, True)
    W.tube('bd_wire', [(.216*math.sin(t), -.0012, .216*math.cos(t)) for t in np.linspace(0, 2*pi, 73)[:-1]], .0013, 6, True)
    W.lathe('bd_rim', [(.2255, .0), (.2275, .002), (.2275, .036), (.224, .038), (0, .038)], (0, 0, 0), (-pi/2, 0, 0), 64)

def dart(W, loc, d=(0, 1, -.08), col='fl_red'):
    metal('dt_br', '#9a9186', .3); simple('fl_red', '#b3131c', .35, bump=0); simple('fl_blk', '#111111', .4); D = Vector(d).normalized(); p = Vector(loc)
    W.tube('dt_br', [p, p-D*.028], [.0008, .0012], 6); W.tube('dt_br', [p-D*.028, p-D*.032, p-D*.075, p-D*.079], [.0015, .0034, .0032, .002], 10); W.tube('fl_blk', [p-D*.079, p-D*.115], .002, 6)
    a = D.orthogonal().normalized(); b = D.cross(a)
    for k in range(4):
        n = a*math.cos(k*pi/2+.5)+b*math.sin(k*pi/2+.5); q = [p-D*.108, p-D*.120+n*.017, p-D*.142+n*.018, p-D*.146]; nn = n.cross(D); W._put(col, [v[:] for v in q], [nn[:]]*4, [[0, 1, 2, 3]])

def pic_lamp(W, w=.34, power=9, wall=0.):
    """Brass gallery lamp: origin on the wall above the thing it lights, reaches out -y. Light is real."""
    metal('brass', '#b8863b', .2); emit('bulb', kelvin(3100), 14., 40.)
    W.lathe('brass', [(0, 0), (.034, 0), (.034, .006), (.028, .012), (0, .014)], (0, 0, 0), (pi/2, 0, 0)); a = [(0, -.012, 0)]+[(0, -.02-.24*math.sin(t), .11*math.sin(t*2)+.0) for t in np.linspace(.1, 1.45, 14)]; W.tube('brass', a, .0065)
    e = a[-1]
    # half-round shade, open below
    fn = lambda u, v: ((u-.5)*w, e[1]+.042*math.cos(pi*(.02+.96*v)), e[2]-.012+.042*math.sin(pi*(.02+.96*v)))
    W.grid('brass', fn, 2, 18); W.grid('brass', lambda u, v: ((u-.5)*w*.995, e[1]+.040*math.cos(pi*(.02+.96*v)), e[2]-.012+.040*math.sin(pi*(.02+.96*v))), 2, 18, True)
    for sx in (-1, 1): W.lathe('brass', [(0, 0), (.042, 0), (.042, .003), (0, .004)], (sx*w/2, e[1], e[2]-.012), (0, sx*pi/2, 0), 24)
    W.tube('bulb', [(-w*.4, e[1], e[2]-.004), (w*.4, e[1], e[2]-.004)], .010, 10)
    p = W.M @ Vector((0, e[1], e[2]-.02)); t = W.M @ Vector((0, .0, e[2]-.5)); R = W.M.to_3x3()
    o = light('AREA', p, power, kelvin(3300), w*.85, t, size_y=.05, name='piclamp', spread=150, grp='a'); z = (p-t).normalized(); x = (R @ Vector((1, 0, 0))).normalized(); y = z.cross(x); o.rotation_euler = Matrix((x, y, z)).transposed().to_euler(); return o

def pendant(W, x, y, ztop, zlamp, power=42, r=.17, shade='enamel_green', k=3250, haze=.0, drop=1.1, inner='shade_white', cage=False):
    """Enamel industrial pendant. zlamp = rim height. The bulb is a real light inside a real shade, so the pool has a true cut-off."""
    enamel('enamel_green', '#0d2b1c'); enamel('shade_white', '#e9e2d2', .3, amt=.2); metal('brass', '#b8863b', .2); simple('flex', '#1a1512', .8); emit('bulb', kelvin(3100), 14., 40.)
    with W.at(x, y, zlamp, W.rs.uniform(0, 6), W.jit(.02), W.jit(.02)):
        o = [(r, 0), (r*1.0, .006), (r*.93, r*.30), (r*.72, r*.62), (r*.34, r*.86), (r*.27, r*.95), (r*.27, r*1.28), (.02, r*1.36)]; W.lathe(shade, o, seg=48)
        W.lathe(inner, [(q[0]-.004, q[1]+.001) for q in o[:5]][::-1]+[(r, 0)], seg=48); W.lathe('brass', [(r*.275, r*.96), (r*.285, r*.98), (r*.285, r*1.02), (r*.275, r*1.04)], seg=32); W.lathe('brass', [(.02, r*1.34), (.022, r*1.5), (.008, r*1.6)], seg=20)
        W.lathe('bulb', [(0, r*.12), (.012, r*.13), (.026, r*.24), (.030, r*.36), (.024, r*.52), (.014, r*.68), (.013, r*.8)], seg=20)
    n = 7; W.tube('flex', [(x+W.jit(.002), y, zlamp+r*1.55+(ztop-zlamp-r*1.55)*i/n) for i in range(n+1)], .0035, 6); W.lathe('brass', [(0, 0), (.045, -.0), (.042, -.018), (.012, -.03)][::-1], (x, y, ztop))
    P = W.M @ Vector((x, y, zlamp+r*.30)); light('POINT', P, power, kelvin(k), .028, name='pend', grp='a')
    if haze:
        shaft('shaft_warm', kelvin(k), .16); R2 = r+drop*.62; V = lambda u, v: ((r*.96+(R2-r)*u)*math.cos(2*pi*v)+x, (r*.96+(R2-r)*u)*math.sin(2*pi*v)+y, zlamp-drop*u); g = [[V(i/11, j/48) for j in range(49)] for i in range(12)]
        N = []; F = []; pts = []; gp = []
        for i in range(12):
            for j in range(49): pts.append(g[i][j]); N.append((math.cos(2*pi*j/48), math.sin(2*pi*j/48), .6)); gp.append((i/11, 0, 0))
        N = np.array(N); N /= np.linalg.norm(N, axis=1, keepdims=True); F = [[i*49+j, i*49+j+1, (i+1)*49+j+1, (i+1)*49+j] for i in range(11) for j in range(48)]; W._put('shaft_warm', pts, N, F, gp)

def frame_pic(W, m, w, h, fw=.035, wood_m='fr_dark', mount=.04, tilt=.02, glazed=True):
    """Framed picture; origin = centre on the wall plane, front -y"""
    simple('mount', '#cfc4a6', .9, bump=.2); glass('pane', '#f4f6f2', .01, 1.45, smudge=.6)
    with W.at(0, 0, 0, 0, tilt, W.jit(.012)):
        W.pic(m, w, h, (0, -.012, 0))
        if mount:
            for sx in (-1, 1): W.box('mount', (mount, .003, h+2*mount), (sx*(w+mount)/2, -.013, 0), r=.001)
            for sz in (-1, 1): W.box('mount', (w, .003, mount), (0, -.013, sz*(h+mount)/2), r=.001)
        ow, oh = w+2*mount, h+2*mount
        for sx in (-1, 1): W.box(wood_m, (fw, .026, oh+2*fw), (sx*(ow+fw)/2, -.013, 0), r=.006, seg=3); W.box('brass', (.004, .006, oh), (sx*(ow/2-.001), -.024, 0), r=.001)
        for sz in (-1, 1): W.box(wood_m, (ow, .026, fw), (0, -.013, sz*(oh+fw)/2), r=.006, seg=3); W.box('brass', (ow, .006, .004), (0, -.024, sz*(oh/2-.001)), r=.001)

def bar_stool(W, x, y, rz=0., h=.74, top='vin_ox', leg='wd_dark'):
    metal('brass', '#b8863b', .2)
    with W.at(x, y, 0, rz):
        W.lathe('brass', [(.168, h-.075), (.172, h-.07), (.172, h-.05), (.168, h-.045)], seg=36); W.lathe(leg, [(0, h-.07), (.165, h-.07), (.168, h-.045), (.16, h-.04)], seg=36, grain=True)
        n = .175; W.lathe(top, [(.166, h-.05), (.176, h-.035), (.176, h-.018), (.160, h+.002), (.11, h+.012), (.02, h+.008), (0, h+.004)], seg=40)
        for k in range(16): a = k*pi/8; W.lathe('brass', [(.0045, 0), (.003, .003), (0, .0038)], (.176*math.cos(a), .176*math.sin(a), h-.035), (0, pi/2, a), 8)
        for sx in (-1, 1):
            for sy in (-1, 1):
                t = Vector((sx*.10, sy*.10, h-.07)); b = Vector((sx*.17, sy*.17, 0)); P = [t+(b-t)*u for u in (0, .1, .16, .2, .5, .72, .78, .84, .97, 1)]; W.tube(leg, P, [.016, .018, .022, .017, .021, .018, .022, .017, .014, .013], 12)
        for z, k in ((.24, .152), (.42, .133)):
            for a in range(4): c, d = [(1, 1), (-1, 1), (-1, -1), (1, -1)][a], [(-1, 1), (-1, -1), (1, -1), (1, 1)][a]; zz = z+(.03 if a % 2 else 0); W.tube('brass' if z < .3 else leg, [(c[0]*k, c[1]*k, zz), (d[0]*k, d[1]*k, zz)], .010, 10)

def pub_chair(W, x, y, rz=0., leg='wd_dark'):
    """Spindle back chair, sitter faces -y"""
    with W.at(x, y, 0, rz):
        s = .44; W.grid(leg, lambda u, v: ((u-.5)*.42*(1-.08*v), (v-.5)*.41, s-.018*math.exp(-((u-.5)**2+(v-.45)**2)*14)), 14, 14); W.box(leg, (.42, .41, .028), (0, 0, s-.021), r=.012, seg=3, grain='y')
        for sx in (-1, 1):
            for sy in (-1, 1): t = Vector((sx*.15, sy*.15, s-.03)); b = Vector((sx*.20, sy*.20, 0)); W.tube(leg, [t+(b-t)*u for u in (0, .12, .2, .55, .8, .86, 1)], [.013, .018, .015, .020, .015, .018, .012], 10)
            W.tube(leg, [(sx*.178, -.172, .2), (sx*.178, .172, .2)], .010, 8)
        W.tube(leg, [(-.17, 0, .2), (.17, 0, .2)], .010, 8)
        top = [(math.sin(t)*.215, .17+.10+.05*(1-math.cos(t))*-1, s+.40+.02*math.cos(t)) for t in np.linspace(-1.35, 1.35, 11)]
        for i in range(7): u = (i-3)/3; W.tube(leg, [(u*.165, .165, s-.01), (u*.178, .205, s+.18), (u*.20, .262-.03*u*u, s+.39)], [.008, .011, .007], 8)
        W.grid(leg, lambda u, v: ((u-.5)*.46, .262-.035*(2*u-1)**2+(.012 if v < .5 else -.0), s+.36+.09*v+.015*math.cos((u-.5)*3)), 14, 6); W.grid(leg, lambda u, v: ((u-.5)*.46, .280-.035*(2*u-1)**2, s+.36+.09*v+.015*math.cos((u-.5)*3)), 14, 6, True)
        W.tube(leg, [((u-.5)*.46, .271-.035*(2*u-1)**2, s+.452+.015*math.cos((u-.5)*3)) for u in np.linspace(0, 1, 12)], .011, 8)

def pint(W, x, y, z, fill=.6, beer_m='beer_ale', foam=True, jug=False):
    glass('gl_clear', '#f5fbf8', .0, 1.47, smudge=.35); beer('beer_ale', '#a8520a', .05); beer('beer_stout', '#1b0a04', .0); beer('beer_lager', '#d99a1c', .10); simple('foam', '#efe4c8', .75, sss=.3, bs=300., bump=.6)
    with W.at(x, y, z, W.rs.uniform(0, 6)):
        H = .148; R = lambda t: .0305+.0135*t**.8; W.lathe('gl_clear', [(0, 0), (.029, 0), (.0305, .002)]+[(R(t), H*t) for t in np.linspace(.05, 1, 9)]+[(R(1)-.001, H+.0012), (R(1)-.0024, H)]+[(R(t)-.0022, H*t) for t in np.linspace(.95, .1, 9)]+[(.0265, .011), (0, .010)], seg=32)
        if fill > .05:
            rr = [(0, .0105), (.026, .0112)]+[(R(t)-.0026, H*t) for t in np.linspace(.1, fill, 8)]+[(0, H*fill)]; W.lathe(beer_m, rr, seg=32)
            if foam: d = .013 if fill > .7 else .004; W.lathe('foam', [(0, H*fill-.0005), (R(fill)-.003, H*fill), (R(fill+.05)-.0032, H*fill+d*.8), (R(fill)-.008, H*fill+d), (0, H*fill+d*1.05)], seg=28)
        if fill < .8 and foam: W.lathe('foam', [(R(t)-.0027, H*t) for t in (fill+.06, fill+.075)], seg=28)

def coaster(W, x, y, z, m='coaster'):
    simple('coaster', '#9c7a4a', .9); W.lathe(m, [(0, 0), (.047, 0), (.047, .002), (0, .0022)], (x, y, z), (0, 0, W.rs.uniform(0, 6)), 28)

LABELS = [('KAURI GOLD', 'SINGLE BARREL', '#e6d6a8', '#2a1a10', '#a8792c'), ('OLD TREBLE', 'DARK RUM', '#15110e', '#e0b45a', '#b01c1c'), ('SOUTHERLY', 'DRY GIN', '#eef0ea', '#1d3f66', '#1d3f66'), ('MADHOUSE', 'WHISKEY', '#8a1a18', '#f0e2c0', '#e0b45a'), ('TWO TOPS', 'BLENDED', '#1f4a30', '#ecd9a0', '#ecd9a0'), ('BIG FISH', 'VODKA', '#dfe6ea', '#b01c1c', '#20242a'), ('SHANGHAI', 'SPICED', '#d98a2a', '#1b1410', '#1b1410'), ('ROBIN HOOD', 'BRANDY', '#efe3c4', '#4a1c14', '#3b5a30')]
def labels():
    from PIL import Image, ImageDraw, ImageFont
    r = random.Random(2)
    for i, (a, b, bg, fg, ac) in enumerate(LABELS):
        def d_(im, d):
            W_, H_ = im.size; F = lambda f, z: ImageFont.truetype(FONT(f), z); d.rectangle([0, 0, W_, H_], fill=bg); d.rectangle([8, 8, W_-8, H_-8], outline=ac, width=5); d.rectangle([18, 18, W_-18, H_-18], outline=fg, width=2); fs = 74
            f1 = ['Cinzel.ttf', 'BebasNeue-Regular.ttf', 'OldStandard-Bold.ttf'][i % 3]
            while d.textlength(a, font=F(f1, fs)) > W_-60: fs -= 3
            d.text((W_/2, H_*.46), a, font=F(f1, fs), fill=fg, anchor='mm'); d.text((W_/2, H_*.70), b, font=F('BarlowCondensed-SemiBold.ttf', 30), fill=ac if ac != bg else fg, anchor='mm'); d.text((W_/2, H_*.86), '40%  700ml', font=F('BarlowCondensed-SemiBold.ttf', 20), fill=fg, anchor='mm')
            cx, cy = W_/2, H_*.20; [d.polygon([(cx, cy), (cx+26*math.cos(t-.15), cy+26*math.sin(t-.15)), (cx+26*math.cos(t+.15), cy+26*math.sin(t+.15))], fill=ac) for t in np.linspace(0, 2*pi, 11)[:-1]]
        image('lab_%d' % i, crate_img((420, 300), d_, 'lab%d' % i), .55, bump=.15)

BOT = {   # body r, body h, neck r, total h
 'whisky': [(0, 0), (.036, 0), (.039, .004), (.039, .165), (.036, .185), (.020, .205), (.0145, .222), (.0145, .275), (.0165, .277), (.0165, .290), (.013, .291)],
 'gin': [(0, 0), (.034, 0), (.036, .003), (.037, .19), (.034, .205), (.016, .225), (.014, .24), (.014, .27), (.017, .272), (.017, .285), (.012, .286)],
 'wine': [(0, .01), (.034, 0), (.0375, .004), (.0375, .18), (.034, .205), (.020, .232), (.0145, .25), (.0140, .30), (.0155, .302), (.0155, .318), (.012, .319)],
 'tall': [(0, 0), (.030, 0), (.032, .003), (.032, .235), (.028, .25), (.014, .272), (.0135, .335), (.016, .337), (.016, .35), (.012, .351)],
 'flask': [(0, 0), (.040, 0), (.043, .005), (.045, .10), (.040, .13), (.018, .148), (.0135, .16), (.0135, .185), (.016, .187), (.016, .198), (.012, .199)],
 'squat': [(0, 0), (.046, 0), (.050, .006), (.052, .09), (.046, .125), (.022, .155), (.017, .17), (.017, .205), (.020, .207), (.020, .218), (.014, .219)]}
def bottle(W, x, y, z, kind=None, m=None, lab=None, sc=1.):
    for n, c in (('bt_amber', '#7a3206'), ('bt_green', '#12401c'), ('bt_clear', '#dfeee6'), ('bt_brown', '#3a1605'), ('bt_blue', '#123a6b')): glass(n, c, .01, 1.5, smudge=.3)
    simple('cap_gold', '#a8792c', .3, .9); simple('cap_red', '#7c1216', .4); simple('cap_blk', '#101010', .4); r = W.rs; kind = kind or r.choice(list(BOT)); m = m or r.choice(['bt_amber', 'bt_amber', 'bt_green', 'bt_clear', 'bt_clear', 'bt_brown', 'bt_blue']); p = [(a*sc, b*sc) for a, b in BOT[kind]]
    for k, c in (('lb_cream', '#d8c9a0'), ('lb_black', '#14110e'), ('lb_red', '#8f1a18'), ('lb_green', '#1d4a2b'), ('lb_white', '#e8e4da')): simple(k, c, .6, bump=.1)
    beer('sp_amber', '#a14a08', .12)
    with W.at(x, y, z, r.uniform(-.6, .6)):
        W.lathe(m, p, seg=20); H = p[-1][1]; nr = p[-2][0]; W.lathe(r.choice(['cap_gold', 'cap_red', 'cap_blk', 'cap_blk']), [(nr+.0008, H-.022*sc), (nr+.0012, H), (nr, H+.004), (0, H+.0045)], seg=16)
        if m in ('bt_clear', 'bt_amber'): f = r.uniform(.25, .8); q = [(max(0, a-.003), max(.004, b)) for a, b in p if b < H*.62*f+.02]; W.lathe('sp_amber', q+[(q[-1][0], H*.62*f+.02), (0, H*.62*f+.02)], seg=16) if len(q) > 2 else None
        rb = max(a for a, b in p)+.0006; lm = lab or r.choice(['lb_cream', 'lb_black', 'lb_red', 'lb_green', 'lb_white']); z0, z1 = H*.16, H*r.uniform(.36, .46); a = r.uniform(1.0, 1.7)
        if lab and lab.startswith('lab_'): a = .95; z1 = z0+rb*2*a*.72; W.grid(lab, lambda u, v: (rb*math.sin((u-.5)*2*a), -rb*math.cos((u-.5)*2*a), z0+(z1-z0)*v), 14, 2); return
        W.grid(lm, lambda u, v: (rb*math.sin((u-.5)*2*a), -rb*math.cos((u-.5)*2*a), z0+(z1-z0)*v), 14, 2); l2 = 'cap_gold' if lm != 'lb_cream' else 'lb_red'
        for t in (.16, .5, .84): W.grid(l2, lambda u, v: ((rb+.0004)*math.sin((u-.5)*1.4*a), -(rb+.0004)*math.cos((u-.5)*1.4*a), z0+(z1-z0)*(t+(.03 if t != .5 else .10)*(v-.5))), 10, 2)

def beer_tap(W, x, y, z, badge='#0d3b22', rz=0., txt='KA'):
    """Brass T font with a round badge and a black handle"""
    metal('brass_pol', '#d09a45', .1, amt=.25); metal('chrome', '#d8dadc', .08, '#5a5a5c', .2); b = enamel('bdg_'+badge[1:], badge, .1, amt=0.); simple('hdl', '#0c0b0a', .25, coat=.6)
    with W.at(x, y, z, rz):
        W.lathe('brass_pol', [(0, 0), (.045, 0), (.045, .008), (.032, .016), (.022, .03), (.019, .06), (.019, .20), (.024, .215), (.024, .30), (.019, .315), (.012, .325), (0, .33)], seg=28)
        W.lathe('brass_pol', [(.011, 0), (.011, .055), (.014, .06), (.014, .075), (.010, .08)], (0, -.015, .25), (pi/2, 0, 0), 18); W.tube('chrome', [(0, -.09, .252), (0, -.105, .245), (0, -.108, .225), (0, -.108, .195)], [.009, .009, .008, .007], 14)
        W.tube('hdl', [(0, -.085, .262), (0, -.09, .30), (0, -.10, .345), (0, -.104, .37), (0, -.105, .378)], [.007, .010, .013, .012, .005], 14)
        W.lathe('brass_pol', [(.052, 0), (.054, .003), (.054, .010), (.049, .013), (.046, .010)], (0, -.028, .27), (pi/2, 0, 0), 36); W.lathe(b, [(.047, .009), (0, .0125)], (0, -.028, .27), (pi/2, 0, 0), 36); W.text('brass_pol', txt, .038, (0, -.0415, .27), font='Cinzel.ttf', ex=.0008)

def fern(W, x, y, z, n=26, L=.42, pot=True, hang=False, droop=1.):
    leaf('fern_lf'); simple('terracotta', '#8a4a2c', .8, var=.5, bump=.8); simple('soil', '#1a120b', .95); r = W.rs
    with W.at(x, y, z):
        if pot: W.lathe('terracotta', [(0, 0), (.055, 0), (.082, .11), (.09, .112), (.092, .14), (.083, .142), (.078, .12), (0, .12)], seg=32); W.lathe('soil', [(.08, .118), (0, .128)], seg=20)
        for i in range(n):
            a = r.uniform(0, 2*pi); ln = L*r.uniform(.55, 1.1); up = r.uniform(.25, 1.0); pts = []
            for k in range(15): t = k/14; rr = ln*(t*.85+.1*math.sin(t*2)); pts.append(Vector((math.cos(a)*rr, math.sin(a)*rr, .125+ln*(up*t*1.1-droop*1.15*t*t))))
            W.tube('fern_lf', pts, [.0022*(1-.8*k/14) for k in range(15)], 5)
            for k in range(2, 15):
                T = (pts[k]-pts[k-1]).normalized(); S = T.cross(Vector((0, 0, 1))).normalized(); U = S.cross(T); w = .062*math.sin(pi*min(1, (k/14)*.86+.1))*ln/.42
                for sg in (-1, 1):
                    for o in (0, .5):
                        b = pts[k-1].lerp(pts[k], o); tip = b+S*sg*w+T*w*.35-U*w*.12; q = [b, b.lerp(tip, .4)+T*w*.11+U*.002, tip, b.lerp(tip, .4)-T*w*.11+U*.002]; nn = (U+S*sg*.2).normalized(); W._put('fern_lf', [v[:] for v in q], [nn[:]]*4, [[0, 1, 2, 3]], rnd=r.random())

def panel_run(W, x0, x1, z0, z1, m='wd_dado', bw=.095, skirt=.14, cap=True, y=0.):
    """Tongue and groove dado along x, face at y=0 towards -y. V joints are real gaps with bevels."""
    n = max(1, round((x1-x0)/bw)); w = (x1-x0)/n; simple('void', '#020202', 1., spec=0., bump=0.); W.box('void', (x1-x0, .01, z1-z0), ((x0+x1)/2, y+.012, (z0+z1)/2), r=.001)
    for i in range(n): W.box(m, (w-.0015, .016, z1-z0), (x0+(i+.5)*w, y+W.jit(.0008), (z0+z1)/2), (0, W.jit(.0008), 0), r=.0045, seg=2, grain='z')
    if skirt: W.box(m, (x1-x0, .022, skirt), ((x0+x1)/2, y-.014, z0+skirt/2), r=.006, seg=3); W.box(m, (x1-x0, .03, .016), ((x0+x1)/2, y-.016, z0+skirt+.004), r=.007, seg=3)
    if cap: W.box(m, (x1-x0, .055, .022), ((x0+x1)/2, y-.020, z1+.008), r=.008, seg=3); W.box(m, (x1-x0, .024, .045), ((x0+x1)/2, y-.012, z1-.026), r=.008, seg=3)

def boards_floor(W, m, x0, x1, y0, y1, bw=.135, along='x'):
    """Floor boards with real gaps, butt joints and nail heads; along x"""
    simple('void', '#020202', 1., spec=0., bump=0.); W.box('void', (x1-x0, y1-y0, .01), ((x0+x1)/2, (y0+y1)/2, -.035), r=.001); y = y0; r = W.rs; metal('nail', '#4a4540', .5)
    while y < y1:
        x = x0-r.uniform(0, 2.)
        while x < x1:
            L = r.uniform(1.6, 3.9); a, b = max(x, x0), min(x+L, x1)
            if b-a > .02:
                W.box(m, (b-a-.0016, bw-.0026, .024), ((a+b)/2, y+bw/2, -.012+W.jit(.0007)), (W.jit(.0022), 0, 0), r=.0028, seg=2)
                for ex in (a+.03, b-.03):
                    for sy in (.25, .75): W.lathe('nail', [(.0032, 0), (.0028, .0004), (0, .0005)], (ex, y+bw*sy, .0002), seg=8)
            x += L
        y += bw

def window(W, w, h, cols=3, rows=3, m='wd_dark', img=None, glowk=1.6, drops=True, depth=.11):
    """Sash window; origin = centre, front -y (inside)"""
    if 'rain_glass' not in MATS:
        q = Mat('rain_glass'); P = q.pos(); dv = q.voro(P, 95.); dr = q.rng(dv, .16, .32, 1., 0., True); keep = q.rng(q.noise(P, 14., 3.), .46, .56); run = q.rng(q.noise(q.scale(P, (55., 55., 2.2)), 1., 3., .5), .62, .7); hh = q.math('MAXIMUM', q.math('MULTIPLY', dr, keep), q.math('MULTIPLY', run, .7))
        q.pbr(Base_Color=(.92, .97, 1, 1), Roughness=q.rng(q.noise(P, 5., 4.), .4, .7, .02, .22), IOR=1.33, Transmission_Weight=1., Normal=q.bump(hh, .004, .9)); MATS['rain_glass'] = q.m
    if img: W.pic(image('win_'+os.path.basename(img), img, 0., glowk), w*1.9, h*1.75, (0, depth+.55, -.05))
    W.pic('rain_glass', w, h, (0, depth*.55, 0))
    for sx in (-1, 1): W.box(m, (.085, .03, h+.24), (sx*(w/2+.0425), -.012, 0), r=.007, seg=3); W.box(m, (.03, depth+.05, h), (sx*(w/2+.012), depth/2, 0), r=.004)
    W.box(m, (w+.26, .04, .1), (0, -.016, h/2+.05), r=.009, seg=3); W.box(m, (w+.3, .13, .035), (0, -.05, -h/2-.016), r=.01, seg=3); W.box(m, (w+.17, .022, .08), (0, -.008, -h/2-.075), r=.007, seg=3); W.box(m, (w, depth+.05, .03), (0, depth/2, h/2+.012))
    for i in range(cols+1): W.box(m, (.022 if 0 < i < cols else .045, .034, h), (-w/2+w*i/cols, depth*.5, 0), r=.005)
    for j in range(rows+1): t = .045 if j in (0, rows) or (rows % 2 == 0 and j == rows//2) else .022; W.box(m, (w, .034, t), (0, depth*.5-.001, -h/2+h*j/rows), r=.005)

def pool_table(W, x, y, rz=0., wd='wd_dark', felt='felt_green'):
    cloth('felt_green', '#0f5b34', '#0c4a2b', rough=.95); simple('ball_r', '#9c1014', .06, coat=1., bump=0.); simple('ball_y', '#d9a313', .06, coat=1., bump=0.); simple('ball_w', '#ece6d4', .06, coat=1., bump=0.); simple('ball_k', '#0a0a0a', .06, coat=1., bump=0.); simple('leather', '#1c100a', .5); wood('wd_cue', '#7a5023', '#b98a4c', '#dcb87c', coat=.8, wear=.1)
    with W.at(x, y, 0, rz):
        L, B, H = 2.0, 1.08, .82; W.box(felt, (L, B, .03), (0, 0, H-.045), r=.002)
        for sy in (-1, 1):
            for sx in (-1, 1): W.box(felt, (L/2-.10, .05, .034), (sx*L/4, sy*(B/2-.012), H-.018), r=.014, seg=3); W.box(wd, (L/2+.02, .12, .05), (sx*(L/4+.02), sy*(B/2+.07), H-.013), r=.018, seg=4)
        for sx in (-1, 1): W.box(felt, (.05, B-.18, .034), (sx*(L/2-.012), 0, H-.018), r=.014, seg=3); W.box(wd, (.12, B+.26, .05), (sx*(L/2+.07), 0, H-.013), r=.018, seg=4)
        W.box(wd, (L+.10, B+.10, .24), (0, 0, H-.19), r=.015, seg=3); W.box(wd, (L+.16, B+.16, .03), (0, 0, H-.30), r=.01, seg=3)
        for sx in (-1, 0, 1):
            for sy in (-1, 1): W.lathe('leather', [(.052, 0), (.058, .003), (.056, .012), (.044, .012), (.043, -.06), (0, -.07)], (sx*L/2*(1 if sx else 0), sy*(B/2+(.02 if sx == 0 else 0)), H+.002), seg=24)
        for sx in (-1, 1):
            for sy in (-1, 1): W.lathe(wd, [(.03, 0), (.05, .01), (.052, .05), (.036, .08), (.05, .2), (.066, .34), (.068, .42), (.046, .44), (.07, .47), (.07, .52)], (sx*.84, sy*.40, 0), seg=28, grain=True)
        rk = [(-.5, 0)]; r = W.rs; pos = [(.52, .03), (.41, -.22), (.3, .31), (-.12, -.3), (.72, .22), (-.62, .24), (.1, .12), (.62, -.32), (.02, -.05), (-.35, .36)]
        for i, (a, b) in enumerate(pos): W.lathe(['ball_r', 'ball_y', 'ball_r', 'ball_y', 'ball_k', 'ball_r', 'ball_y', 'ball_r', 'ball_w', 'ball_y'][i], [(.0254*math.sin(t), -.0254*math.cos(t)) for t in np.linspace(0, pi, 15)], (a, b, H-.030+.0254), seg=24)
        W.tube('wd_cue', [(-.85, -.42, H+.02), (.35, -.14, H-.002)], [.014, .006], 12)

def plate(W, txt, sub, w=.24, h=.075):
    """little engraved brass maker's plate, front -y"""
    metal('brass_pol', '#d09a45', .1, amt=.25); simple('engr', '#1a120a', .7); W.box('brass_pol', (w, .004, h), (0, -.002, 0), r=.0018, seg=3); W.text('engr', txt, h*.40, (0, -.0045, h*.13), font='Cinzel.ttf', ex=.0002); W.text('engr', sub, h*.24, (0, -.0045, -h*.22), font='BarlowCondensed-SemiBold.ttf', ex=.0002)
    for sx in (-1, 1): W.lathe('brass_pol', [(.0035, 0), (.003, .0015), (0, .002)], (sx*(w/2-.010), -.004, 0), (pi/2, 0, 0), 12)

def till(W, x, y, z, rz=0.):
    """Old brass cash register"""
    metal('brass_pol', '#d09a45', .1, amt=.25); simple('key_w', '#e8e0c8', .3, coat=.5, bump=0.); wood('till_w', '#1d0f08', '#4a2a14', '#7a4a24', coat=.7)
    with W.at(x, y, z, rz):
        W.box('till_w', (.46, .42, .13), (0, 0, .065), r=.01, seg=3); W.box('brass_pol', (.40, .006, .085), (0, -.212, .065), r=.003); W.lathe('brass_pol', [(.012, 0), (.014, .015), (0, .022)], (0, -.215, .065), (pi/2, 0, 0), 16)
        W.grid('brass_pol', lambda u, v: ((u-.5)*.40, -.19+.36*v, .13+.30*math.sin(min(1, v*1.25)*pi/2)**1.3), 24, 24); [W._put('brass_pol', [(sx*.2, -.19+.36*v, .13) for v in np.linspace(0, 1, 13)]+[(sx*.2, -.19+.36*v, .13+.30*math.sin(min(1, v*1.25)*pi/2)**1.3) for v in np.linspace(1, 0, 13)], [(sx, 0, 0)]*26, [list(range(26))]) for sx in (-1, 1)]
        for i in range(6):
            for j in range(4): v = .16+j*.13; W.lathe('key_w', [(.0115, 0), (.0115, .007), (0, .009)], ((i-2.5)*.055, -.19+.36*v-.012, .13+.30*math.sin(min(1, v*1.25)*pi/2)**1.3+.014), (.5, 0, 0), 16)
        W.box('brass_pol', (.34, .10, .15), (0, .10, .50), r=.012, seg=3); W.box('key_w', (.27, .004, .07), (0, .048, .51), r=.002); W.text('engr' if simple('engr', '#1a120a', .7) else '', '$ 6.50', .055, (0, .0445, .508), font='OldStandard-Bold.ttf', ex=.0004); W.tube('brass_pol', [(.21, 0, .2), (.26, -.02, .2), (.27, -.03, .28)], .008, 10); W.lathe('till_w', [(.014, 0), (.018, .02), (.012, .045), (0, .05)], (.27, -.03, .275), seg=16)

def crate_img(size, draw, name):
    from PIL import Image, ImageDraw
    im = Image.new('RGB', size); draw(im, ImageDraw.Draw(im)); p = os.path.join(TMP, name+'.png'); im.save(p); return p

# ------------------------------------------------------------------ camera and render
def camera(loc, look, vfov, w, h, shift=(0, 0), level=True, pitch=0., focus=None, fstop=None, blades=9):
    c = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', c); bpy.context.scene.collection.objects.link(o); L = Vector(look)
    if level: L.z = loc[2]+math.tan(math.radians(pitch))*(Vector((L.x, L.y))-Vector((loc[0], loc[1]))).length
    o.location = loc; o.rotation_euler = (L-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); c.sensor_fit = 'VERTICAL'; c.sensor_height = 24; c.lens = 12/math.tan(math.radians(vfov)/2); c.shift_x, c.shift_y = shift; c.clip_start = .03
    if fstop: c.dof.use_dof = True; c.dof.focus_distance = focus; c.dof.aperture_fstop = fstop; c.dof.aperture_blades = blades; c.dof.aperture_rotation = .3
    s = bpy.context.scene; s.camera = o; s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = 100; return o

GROUPS = ('rest', 'a', 'b')
def passes(outdir, denoise=True):
    """One denoised linear EXR per light group plus depth, written by the compositor"""
    s = bpy.context.scene; vl = bpy.context.view_layer; vl.use_pass_z = True; vl.use_pass_mist = False; vl.cycles.denoising_store_passes = True
    for g in GROUPS: vl.lightgroups.add(name=g)
    for o in bpy.data.objects:
        if o.type in ('MESH', 'LIGHT') and not o.lightgroup: o.lightgroup = 'rest'
    s.world.lightgroup = 'rest'; t = bpy.data.node_groups.new('comp', 'CompositorNodeTree'); s.compositing_node_group = t; s.render.use_compositing = True; t.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    rl = t.nodes.new('CompositorNodeRLayers'); go = t.nodes.new('NodeGroupOutput'); t.links.new(rl.outputs['Image'], go.inputs[0]); fo = t.nodes.new('CompositorNodeOutputFile'); fo.directory = outdir; fo.file_name = ''
    fo.format.media_type = 'IMAGE'; fo.format.file_format = 'OPEN_EXR'; fo.format.color_mode = 'RGB'; fo.format.color_depth = '32'; fo.format.exr_codec = 'ZIP'
    for g in GROUPS:
        src = rl.outputs['Combined_'+g]
        if denoise:
            d = t.nodes.new('CompositorNodeDenoise'); t.links.new(src, d.inputs['Image']); t.links.new(rl.outputs['Denoising Albedo'], d.inputs['Albedo']); t.links.new(rl.outputs['Denoising Normal'], d.inputs['Normal']); src = d.outputs[0]
        fo.file_output_items.new('RGBA', g); t.links.new(src, fo.inputs[g])
    fo.file_output_items.new('RGBA', 'depth'); t.links.new(rl.outputs['Depth'], fo.inputs['depth'])

def load_exr(p):
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w*h*4, 'f'); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)[::-1, :, :3].copy()

# ------------------------------------------------------------------ the film curve: closed form, close to AgX Medium High Contrast (rms 2.4%), and a shader can undo it
CURVE = dict(n=.89673, k=.1108, q=1.91895, inset=[[.7293, .1993, .0714], [.0872, .7971, .1157], [.0635, .1279, .8085]], outset=[[1.3308, -.2203, -.1106], [-.1037, 1.127, -.0233], [-.0987, -.1525, 1.2513]], lift=[.0275, .0275, .0314])
def film(x, lift=True):
    c = CURVE; z = np.maximum(x @ np.array(c['inset']).T, 0)**c['n']; y = ((z/(z+c['k']))**c['q']) @ np.array(c['outset']).T; y = np.clip(y, 0, 1); L = np.array(c['lift']) if lift else 0.; return L+(1-L)*y
def unfilm(d, lift=True):
    """back to scene linear, still in the inset space (sum layers there, then apply curve_from_inset)"""
    c = CURVE; L = np.array(c['lift']) if lift else 0.; y = np.clip(((d-L)/(1-L)) @ np.linalg.inv(np.array(c['outset'])).T, 0, .9985); s = y**(1/c['q']); return (c['k']*s/(1-s))**(1/c['n'])
def refilm(m):
    c = CURVE; z = np.maximum(m, 0)**c['n']; L = np.array(c['lift']); return L+(1-L)*np.clip(((z/(z+c['k']))**c['q']) @ np.array(c['outset']).T, 0, 1)

def blur(a, sig):
    """gaussian on a float image, done small when wide"""
    from PIL import Image
    k = max(1, int(sig/4)); h, w = a.shape[:2]; pad = int(sig*2.5)+k; b = np.pad(a, ((pad, pad), (pad, pad), (0, 0)), 'edge'); H, Wd = b.shape[:2]; hs, ws = max(1, H//k), max(1, Wd//k)
    r = lambda c, sz: np.asarray(Image.fromarray(c.astype('f'), 'F').resize(sz, Image.BOX if sz[0] < c.shape[1] else Image.BICUBIC)); s2 = sig/k; n = int(3*s2)+1; ker = np.exp(-.5*(np.arange(-n, n+1)/s2)**2); ker /= ker.sum(); out = []
    for c in range(b.shape[2]):
        q = r(b[..., c], (ws, hs)); q = np.apply_along_axis(lambda v: np.convolve(v, ker, 'same'), 0, q); q = np.apply_along_axis(lambda v: np.convolve(v, ker, 'same'), 1, q); out.append(r(q, (Wd, H))[pad:pad+h, pad:pad+w])
    return np.stack(out, 2)
def lens(a, amt=.10, s=1.):
    """Lens glow: linear and energy conserving, so light groups still add up"""
    if not amt: return a
    return a*(1-amt)+amt*(.5*blur(a, 5*s)+.3*blur(a, 22*s)+.2*blur(a, 90*s))

def webp(a, out, cap, q=93, size=None, floor=30):
    from PIL import Image
    im = Image.fromarray((np.clip(a, 0, 1)*255+.5).astype('uint8')) if not hasattr(a, 'save') else a
    if size: im = im.resize(size, Image.LANCZOS)
    while True:
        im.save(out, 'WEBP', quality=q, method=6)
        if os.path.getsize(out) <= cap*1024 or q <= floor: break
        q -= 2
    print('wrote', out, os.path.getsize(out)//1024, 'KB q', q)

def setup(samples=24, exposure=0., look='AgX - Medium High Contrast', world=(.01, .012, .02), wk=1., bounces=5):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .02 if samples > 60 else .04; c.adaptive_min_samples = 32; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'ACCURATE'
    c.max_bounces = bounces; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 5; c.transparent_max_bounces = 10; c.sample_clamp_indirect = 6.; c.sample_clamp_direct = 0.; c.caustics_reflective = False; c.caustics_refractive = False; c.blur_glossy = .6; c.use_light_tree = True
    s.view_settings.view_transform = 'AgX'
    try: s.view_settings.look = look
    except Exception as e: print(e)
    s.view_settings.exposure = exposure; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGB'; s.render.use_persistent_data = False
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes.get('Background'); bg.inputs[0].default_value = tuple(world)+(1,); bg.inputs[1].default_value = wk


def drape(W, m, x, y, z, w, front, back, rz=0., th=.03, tape=None):
    """Something thrown over a chair back or rail: hangs both sides with folds. Origin = the rail."""
    with W.at(x, y, z, rz):
        ph = [W.rs.uniform(0, 6) for _ in range(6)]; T = front+back
        def f(u, v):
            d = v*T-front; k = min(1., abs(d)/.18); a = max(-1, min(1, d/.03)); xx = (u-.5)*w*(1-.10*k*math.sin(abs(d)*5)); fold = k*(.012*math.sin(u*17+ph[0]+d*3)+.018*math.sin(u*8.5+ph[1]-d*2)+.006*math.sin(u*37+ph[2]))
            return (xx, a*th+fold+(.03*k if d > 0 else -.02*k), .012*(1-a*a)-max(0, abs(d)-.02)+.012*math.sin(u*9+ph[3])*k)
        W.grid(m, f, 60, 46)
        if tape:
            for t0 in (.12, .72, .88):
                W.grid(tape, lambda u, v: tuple(np.array(f(u, t0+.045*v))+np.array([0, (.003 if t0*T > front else -.003), 0])), 60, 4)
