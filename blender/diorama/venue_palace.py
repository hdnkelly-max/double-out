"""The Great Hall as a set: board wall and gold fins, LED walkway up to the steps, rose window and organ pipes over it all, fancy dress on both sides, sparks."""
from core import *
sys.path.insert(0, os.path.join(HERE, 'kit', 'c')); import venues_c as C, venues_c_palace as P
XW, Y0, Y1, ZT = 3.25, -3.25, 5.55, 9.65; SZ = P.SZ
def small_panels():
    p0 = P.panel
    def panel(name, w, h, m, loc, rotz=0., tilt=0., depth=.12, frame=None, coll=None):
        if name == 'header': w, h, loc = 6.2, .80, (0, 4.45, SZ+5.42)
        if name == 'wing': return None
        if name == 'fascialed': w, loc = XW-1.85, (math.copysign((XW+1.85)/2, loc[0]), loc[1], loc[2])
        return p0(name, w, h, m, loc, rotz, tilt, depth, frame, coll)
    P.panel = panel
def crowd(pal, seed=4, hats=.45):
    lib = C.Crowd(pal, tris=6000, near=0, tex=512, keys=C.CROWD[:12], hats=hats); r = random.Random(seed) if 'random' in globals() else __import__('random').Random(seed)
    for sx in (-1, 1):
        for j, y in enumerate((-2.95, -2.2, -1.5, -.8)):
            for i, x in enumerate((1.76, 2.36, 2.94)):
                if j == 3 and i == 0: continue
                z = .16*i; lib.put((sx*(x+r.uniform(-.05, .05)), y+r.uniform(-.06, .06)+.1*i, z), math.pi-math.atan2(-sx*x, 3.2-y)+r.uniform(-.2, .2), r.choice(['up', 'up', 'wave', 'phone', 'pint', 'sign', 'chest']), lod='far', scale=r.uniform(1.55, 1.72), torch=0)
    return lib
def window(S):
    """the back wall carries the hall: brick, the rose window, organ pipes either side"""
    m = C.mat; b = C.MB(); y = Y1-.03; brick = m('stock', (.34, .25, .165), .82, 0, .1, 2.2, bump=.35, bscale=16, colvar=.4); stone = m('stone', (.42, .37, .30), .7, 0, .12, 3., bump=.2, bscale=26, colvar=.25)
    b.box((0, y, ZT/2), (2*XW, .06, ZT), .01); b.obj('dbrick', brick); rs = C.MB(); g = C.MB(); c = V3((0, y-.05, 8.42)); r = .92
    ring = lambda cc, rr, th, k=48: [rs.tube(cc+V3((rr*math.cos(a), 0, rr*math.sin(a))), cc+V3((rr*math.cos(a+2*pi/k), 0, rr*math.sin(a+2*pi/k))), th, 8, cap=False) for a in np.linspace(0, 2*pi, k, endpoint=False)]
    g._add([c+V3((r*math.cos(a), .012, r*math.sin(a))) for a in np.linspace(0, 2*pi, 64, endpoint=False)], [tuple(range(64))[::-1]]); ring(c, r, .07); ring(c, r+.13, .035); ring(c, r*.6, .03); ring(c, r*.24, .03)
    for k in range(16): a = 2*pi*k/16; u = V3((math.cos(a), 0, math.sin(a))); rs.tube(c+u*r*.24, c+u*r, .022, 6); ring(c+V3((math.cos(a+pi/16), 0, math.sin(a+pi/16)))*r*.81, .13, .016, 12)
    rs.obj('drose', stone); g.obj('droseglass', P.stained('rosewin', 3.2, 9.)); pipe = m('pipe', (.80, .60, .27), .30, 1., .1, 4.); p = C.MB()
    for sx in (-1, 1):
        for i in range(8): x = sx*(1.28+i*.235); h = 1.15+1.05*abs(i-3.5)/3.5; p.tube((x, y-.14, 7.45), (x, y-.14, 7.45+h*.85), .105, 16); p.tube((x, y-.14, 7.2), (x, y-.14, 7.45), .03, 10, .105)
    p.obj('dpipes', pipe); w = C.MB(); [w.box((sx*2.1, y-.14, 7.14), (2.0, .34, .16), .03) for sx in (-1, 1)]; w.obj('dcase', m('oak', (.13, .058, .022), .42, 0, .1, 4., coat=.3))
    for sx in (-1, 1): C.spot('dorg', (sx*2.1, y-1.6, 7.4), (sx*2.1, y, 8.5), (1, .58, .26), 300, 70, 1.)
    C.spot('drose', (0, y-1.8, 7.5), (0, y, 8.5), (1, .7, .45), 90, 60, 1.)
def sparks(xs, y=-.35, z=SZ, h=2.2, col=(1, .70, .34)):
    """gerbs: a burst of thin glowing threads, thrown from little pots at the stage edge"""
    r = __import__('random').Random(3); b = C.MB(); pot = C.MB()
    for x in xs:
        pot.tube((x, y, z), (x, y, z+.12), .07, 16)
        for i in range(150):
            a, sp, t0 = r.uniform(0, 2*pi), r.uniform(0, 1)**1.4*.34, r.uniform(0, .8); v = r.uniform(.7, 1.)*h; f = lambda t: V3((x+math.cos(a)*sp*t*1.6, y+math.sin(a)*sp*t*1.0, z+.12+v*(1.9*t-1.0*t*t))); b.tube(f(t0), f(t0+r.uniform(.04, .16)), r.uniform(.004, .009), 4, cap=False)
    b.obj('dspark', C.emit('dspark', col, 26., False, 'pyro')); pot.obj('dpot', C.mat('blackmetal', (.02, .02, .022), .4, .6)); [C.area('pyrol', (x, y, z+1.3), (x, y-3, 0), col, 60, .5, 1.4, 'pyro') for x in xs]
def lamps():
    a = C.MB(); Z = 7.15; ty = 2.45; C.truss(a, (-XW+.02, ty, Z), (XW-.02, ty, Z), .30, .02, .34); [C.truss(a, (sx*(XW-.17), ty, SZ), (sx*(XW-.17), ty, Z+.15), .30, .02, .34) for sx in (-1, 1)]; a.obj('dtruss', C.ALU())
    for i in range(7): x = -2.55+.85*i; C.mover((x, ty-.05, Z-.42), (x*.45, .6, SZ+.2), (1, .97, .92) if i % 2 == 0 else P.TH['c1'], 1., 210, 1., 9, 34, .85, deg=22)
def base(S0):
    P.stage(True)
def build(show=False, hall=window, pal='fans', hats=.45, rimc=(1, .16, .08), extra=None):
    C.reset(); small_panels(); f = C.MB(); f.box((0, 0, -.06), (12, 16, .12), .01); f.obj('floor', C.mat('hallfloor', (.016, .015, .016), .38, 0, .16, 1.2, bump=.05, bscale=60, colvar=.4)); P.stage(True); lamps()
    for sx in (-1, 1):
        rz = C.MB(); [rz.box((sx*(1.76+.6*i), -1.85, .08*i), (.6, 2.9, .16*i+.002), .01) for i in range(1, 3)]; rz.obj('driser', C.mat('blackmetal', (.02, .02, .022), .4, .6)); br = C.MB(); br.box((sx*1.36, -2.72, .47), (.07, 1.2, .9), .012); br.obj('dbar', C.mat('blackmetal', (.02, .02, .022), .4, .6)); t = P.TH['bar'][0 if sx < 0 else 2]; im = C.bimg('dbar%d' % sx, P.g_strip([t], 640, 400, (12, 11, 13), hi=P.TH['bhi'])); C.panel('dbarp', 1.15, .72, C.printed('dbarp%d' % sx, im, .34, .25), (sx*1.40, -2.72, .47), rotz=sx*pi/2, depth=.02)
    # the runway: the kit's own picture of it, on real tiles
    im = P.g_walkway(512, 5120).crop((0, 5120-1500, 512, 5120)); q = C.MB(); y0, y1 = Y0-.2, -2.1; q.quad((-1.2, y0, .16), (1.2, y0, .16), (1.2, y1, .16), (-1.2, y1, .16)); q.obj('dwalk', C.led('dwalk', C.bimg('dwalk', im), 1.8, (6, 5))); fr = C.MB(); fr.box((0, (y0+y1)/2, .07), (2.56, y1-y0, .14), .01); ln = C.MB(); [ln.box((sx*1.24, (y0+y1)/2, .165), (.03, y1-y0, .02), .004) for sx in (-1, 1)]; fr.obj('dwf', C.mat('blackmetal', (.02, .02, .022), .4, .6)); ln.obj('dwl', C.emit('walkedge', P.TH['edge'], 6.))
    for m in bpy.data.materials:      # the wall behind him is a wall, not a lamp: his face has to win
        k = .30 if m.name.startswith(('centre', 'finled')) else .30 if m.name.startswith('halo') else .5 if m.name.startswith('stepled') else 1.
        for n in (m.node_tree.nodes if m.use_nodes and k < 1 else ()):
            i = n.inputs.get('Emission Strength') if n.type == 'BSDF_PRINCIPLED' else n.inputs.get('Strength') if n.type == 'EMISSION' else (n.inputs[1] if n.name == 'Gain' else None)
            if i is not None and not i.is_linked: i.default_value *= k
    S = Set((-XW, Y0, XW, Y1), 0., '-y'); hall(S); C.drapes = None; crowd(pal, hats=hats); sparks((-2.15, 2.15), col=P.TH['pyro']); extra and extra(); C.set_group('full')
    cut((-XW, Y0, -.12), (XW, Y1, ZT+.05), raw=wood_raw(), nocap=('dtruss', 'truss', 'drape'), slack=.16); tag_house(); W = shell(S, [dict(side='back', a=-S.W/2, b=S.W/2, z1=ZT)], zt=ZT); plinth(S, W); W.build()
    X = (-.12, .75, SZ); hero_light(X, -pi/2, 190, 4500, 170, rimc, side=1); K.light('AREA', (0, -1.6, 9.2), 420, kelvin(4800), 2.5, (0, 1.5, 1), name='room', grp='house', glossy=False); K.light('AREA', (0, 2.2, 5.6), 170, (1, .8, .6), 5, (0, -3.2, .8), size_y=.6, name='crowdback', grp='house', glossy=False); tag_new()
    S.figob = stand_in(S, X, .10, show=show); occ_box(S, (-XW, 0, 0), (XW, Y1, SZ-.01)); occ_box(S, (-2.95, 4.9, SZ), (2.95, Y1, SZ+5)); return S
EV = .25
START = dict(d=3.3, vfov=36., el=1.5, az=8.)
LAMPZ = 13.2
END = dict(tgt=[0., .1, 4.4], d=33.5)
TURN = (3.2, 29.); SHARE = (3.3, 25.)
