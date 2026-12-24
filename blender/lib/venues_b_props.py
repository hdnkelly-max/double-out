# Props for the `opens` and `dpnz` rooms. Every prop is a mesh (origin on the floor, front to -y) to instance.
from venues_b import *

STEEL = lambda: worn('steel', (.55, .56, .58), .3, 1, var=.1, bump=.02)
CHROME = lambda: worn('chrome', (.7, .71, .73), .16, 1, var=.05, bump=.01, rv=.07)
BLKST = lambda: worn('blacksteel', (.02, .021, .023), .42, .2, edge=(.35, .35, .36, 1), edgew=.003)
ALU = lambda: worn('alu', (.62, .63, .65), .34, 1, var=.12, bump=.04, bsc=200)
BLKPL = lambda: worn('blackplastic', (.018, .018, .02), .5, bump=.08, bsc=250)

def chair(col, name, legs=None):
    """stacking shell chair on bent tube legs"""
    if 'c_' + name in MATS and name in bpy.data.meshes: return bpy.data.meshes[name]
    sh = worn('c_' + name, col, .42, var=.12, bump=.12, bsc=350); lg = legs or CHROME(); b = MB(); pf = [Vector((0, y, z)) for y, z in ((-.225, .425), (-.21, .447), (-.12, .447), (.02, .437), (.13, .44), (.19, .47), (.215, .54), (.235, .66), (.255, .78), (.262, .825))]
    def fn(off):
        def f(u, v):
            x = (u - .5) * 2; k = v * (len(pf) - 1); i = min(int(k), len(pf) - 2); t = k - i; p = pf[i].lerp(pf[i + 1], t); back = max(0, (v - .5) * 2)
            w = .215 - .035 * back - .03 * max(0, (v - .88) / .12) - .02 * max(0, (.08 - v) / .08); cu = x * x
            return (x * w, p.y - cu * .045 * back - off * back, p.z + cu * .03 * (1 - back) - off * (1 - back))
        return f
    b.grid(fn(0), 10, 27, sh); b.grid(fn(.007), 10, 27, sh, flip=True)
    for s in (-1, 1): b.tube(arc([(s * .235, -.235, 0), (s * .185, -.175, .425), (s * .185, .15, .425), (s * .235, .235, 0)], .05), .011, lg, 8); b.cyl((s * .235, -.235, 0), (s * .235, -.235, .02), .015, BLKPL(), 8); b.cyl((s * .235, .235, 0), (s * .235, .235, .02), .015, BLKPL(), 8)
    for y in (-.12, .12): b.cyl((-.185, y, .422), (.185, y, .422), .009, lg, 6)
    return b.mesh(name)

def paper(): 
    def fn(g, p):
        ob = g.vadd(g.obj(), g.com(g.m('MULTIPLY', g.orand(), 13), 0, 0)); n = g.noise(ob, 1.6, 5); st = g.rng(g.noise(ob, 2.8, 2), .63, .7, 0, .35)
        return {'Base Color': g.mix(st, (.72, .71, .67), (.5, .4, .28)), 'Roughness': .72, 'Normal': g.bump(g.m('ADD', g.noise(ob, 3, 2, dist=1.2), g.m('MULTIPLY', n, .5)), .35, .03)}
    return mat('paper', fn)
def table(name='table', cloth=None, L=1.8, W=.76):
    """trestle table with a paper cover hanging over the edges"""
    b = MB(); hx, hy, z = L / 2, W / 2, .745; cl = cloth or paper(); rr = random.Random(len(bpy.data.meshes))
    ph = [rr.random() * 6 for _ in range(4)]
    def f(u, v):
        s = (u - .5) * (L + .36); t = (v - .5) * (W + .44); ex = max(0, abs(s) - hx); ey = max(0, abs(t) - hy); wob = .5 + .5 * math.sin(s * 9 + ph[0]) ; wob2 = .5 + .5 * math.sin(t * 11 + ph[1])
        x = math.copysign(min(abs(s), hx) + (.012 + .03 * wob2 * ex / .18 if ex else 0), s); y = math.copysign(min(abs(t), hy) + (.012 + .045 * wob * ey / .2 if ey else 0), t)
        return (x, y, z + .004 + .002 * math.sin(s * 7) * math.sin(t * 9 + ph[2]) - max(ex, 0) * .98 - max(ey, 0) * .98 * (1 - .06 * math.sin(s * 5 + ph[3])))
    b.grid(f, 60, 34, cl); b.box((0, 0, z - .016), (L, W, .03), worn('ply', (.45, .3, .17), .6), bev=.004)
    for s in (-1, 1):
        x = s * (hx - .28); b.tube(arc([(x, -hy + .07, 0), (x, -hy + .07, z - .04), (x, hy - .07, z - .04), (x, hy - .07, 0)], .04), .013, STEEL(), 8); b.cyl((x, -hy + .07, .18), (x, hy - .07, .18), .01, STEEL(), 6); b.cyl((x, 0, .18), (x - s * .35, 0, z - .04), .008, STEEL(), 6)
    return b.mesh(name)

def GLASS():
    """thin glass: clear with a fresnel shine, no refraction to go black at small sizes"""
    if 'glass' in MATS: return MATS['glass']
    m = bpy.data.materials.new('glass'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); g = G(nt); f = g.n('ShaderNodeLayerWeight'); f.inputs[0].default_value = .22; t = g.n('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (.93, .95, .94, 1); b = g.n('ShaderNodeBsdfGlossy'); b.inputs['Roughness'].default_value = .04; x = g.n('ShaderNodeMixShader')
    g.put(x.inputs[0], g.m('ADD', g.m('MULTIPLY', f.outputs['Facing'], .5), .03)); nt.links.new(t.outputs[0], x.inputs[1]); nt.links.new(b.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], g.n('ShaderNodeOutputMaterial').inputs[0]); MATS['glass'] = m; return m
def BEER(): return mat('beer', **{'Base Color': (.62, .24, .025), 'Roughness': .12, 'Coat Weight': .6, 'Emission Color': (.8, .3, .03), 'Emission Strength': .16})
def FOAM(): return worn('foam', (.85, .8, .68), .9, bump=.3, bsc=90)
def jug(fill=.6, name='jug'):
    b = MB(); g = GLASS(); r = .058; h = .215
    b.lathe([(0, .004), (r * .92, .004), (r, .02), (r * 1.02, h * .8), (r * 1.1, h), (r * 1.04, h), (r * .95, h * .8), (r * .93, .02), (0, .014)], g, 24)
    b.tube([(r, 0, h * .84), (r + .045, 0, h * .8), (r + .052, 0, h * .5), (r + .03, 0, h * .28), (r, 0, h * .24)], .008, g, 8)
    if fill: b.lathe([(0, .016), (r * .9, .018), (r * .925, h * fill), (0, h * fill)], BEER(), 20); b.lathe([(r * .925, h * fill), (r * .92, h * fill + .014), (0, h * fill + .017)], FOAM(), 20)
    return b.mesh(name)
def pint(fill=.7, name='pint', drink=None):
    b = MB(); g = GLASS(); h = .125; b.lathe([(0, .003), (.03, .003), (.038, h), (.036, h), (.028, .008), (0, .008)], g, 18)
    if fill: b.lathe([(0, .01), (.0275, .011), (.0275 + .0075 * fill, h * fill), (0, h * fill)], drink or BEER(), 16); b.lathe([(.0275 + .0075 * fill, h * fill), (.0275 + .0075 * fill, h * fill + .01), (0, h * fill + .012)], FOAM(), 16)
    return b.mesh(name)
def clutter(rr, n=9, L=1.7, W=.6):
    """loose things on one table top, merged (origin table centre, z = top)"""
    b = MB(); pcs = [jug(.62, 'j1'), jug(.3, 'j2'), pint(.75, 'p1'), pint(.4, 'p2'), pint(.12, 'p3')]
    return pcs

def darts_wallet(name, col):
    b = MB(); m = worn('wal_' + name, col, .55, bump=.2, bsc=400); b.box((0, 0, .012), (.17, .085, .022), m, bev=.008); b.box((0, -.01, .024), (.17, .012, .004), CHROME(), bev=.001)
    for i in range(3): b.cyl((-.05 + i * .02, .075, .006), (-.02 + i * .03, .16, .006), .0032, STEEL(), 8); b.cyl((-.05 + i * .02 - .012, .04, .006), (-.05 + i * .02, .075, .006), .002, worn('shaft', (.6, .02, .03), .4), 6)
    return b.mesh(name)
def bowl(name='bowl'):
    b = MB(); m = worn('bowlm', (.5, .06, .05), .4); b.lathe([(0, .004), (.05, .004), (.1, .06), (.096, .06), (.05, .012), (0, .012)], m, 24); ch = worn('chip', (.85, .55, .15), .7); r = random.Random(4)
    for i in range(46): a = r.random() * 6.28; q = r.random() ** .5 * .075; b.box((q * math.cos(a), q * math.sin(a), .035 + r.random() * .035), (.04, .03, .002), ch, rot=(r.random() * 2, r.random() * 2, a), bev=.0005)
    return b.mesh(name)

def sheet_png(title, seed=1, W=700, H=1000):
    """a knockout draw sheet, filled in with a pen"""
    r = random.Random(seed); im = Image.new('RGB', (W, H), '#f3f0e6'); d = ImageDraw.Draw(im); text(d, (W / 2, 52), title, font('b', 62), '#15161a'); d.rectangle([40, 92, W - 40, 97], fill='#c8202a'); pen = '#1c2f7a'
    names = ['HOHEPA', 'M. TIPENE', 'B. RIKI', 'S. FALEAFA', 'J. WARD', 'T. NGATA', 'K. MOANA', 'D. PRICE', 'L. FOSTER', 'R. TAMA', 'P. LELEI', 'G. HOLT', 'C. BEECH', 'W. PARATA', 'A. SIONE', 'N. BLACK']; r.shuffle(names)
    n = 16; y0, y1 = 130, H - 50; col = (W - 100) / 5; ys = [y0 + (y1 - y0) * (i + .5) / n for i in range(n)]; k = 0
    while True:
        x = 40 + k * col
        for i, y in enumerate(ys):
            d.line([x, y, x + col - 12, y], fill='#33343a', width=2)
            if k < 3 or (k == 3 and i == 0): text(d, (x + 4, y - 14), names[(i * 2 ** k + (r.random() > .5 and k > 0)) % 16], font('b', 25), pen if k else '#22242a', 'lm')
        if len(ys) == 1: break
        for i in range(0, len(ys), 2): d.line([x + col - 12, ys[i], x + col - 12, ys[i + 1]], fill='#33343a', width=2)
        ys = [(ys[i] + ys[i + 1]) / 2 for i in range(0, len(ys), 2)]; k += 1
    return im

def score_png(a='501', b='501', n1='HOME', n2='AWAY', leds=False):
    im = Image.new('RGB', (640, 420), '#07080a'); d = ImageDraw.Draw(im); d.rectangle([0, 0, 640, 60], fill='#c81f28'); text(d, (320, 32), 'DPNZ TOUR' if leds else 'TOPS REGIONAL OPEN', font('b', 48), '#fff')
    for i, (n, v) in enumerate(((n1, a), (n2, b))): y = 80 + i * 165; d.rectangle([14, y, 626, y + 150], fill='#15171c'); text(d, (34, y + 76), n, font('b', 62), '#e9e6de', 'lm'); text(d, (606, y + 80), v, font('b', 150), '#fff' if i else '#ffd24a', 'rm')
    return im

def board_stand(i, sponsor, bmesh_, sc_im):
    """free-standing board frame with its own lamp, sponsor strip, number plate and score screen. origin on the floor under the bull line"""
    b = MB(); k = BLKST(); W = .44
    for s in (-1, 1):
        b.tube(arc([(s * W, .06, .03), (s * W, .06, 2.36), (s * W, -.02, 2.42)], .06), .019, k, 10); b.tube(arc([(s * W, -.42, .025), (s * W, .5, .025)], .02), .019, k, 10); b.cyl((s * W, .36, .04), (s * W, .07, .72), .012, k, 8)
        for y in (-.42, .5): b.cyl((s * W, y, 0), (s * W, y, .05), .028, BLKPL(), 12)
        b.box((s * W, .06, 1.02), (.05, .05, .05), k)
    b.cyl((-W, .06, .52), (W, .06, .52), .014, k, 8); b.cyl((-W, .06, 2.33), (W, .06, 2.33), .016, k, 8)
    b.box((0, .045, 1.72), (.86, .03, 1.22), worn('felt', (.013, .013, .015), .95, bump=.4, bsc=500), bev=.006)
    b.quad([(-.42, .028, .84), (.42, .028, .84), (.42, .028, 1.06), (-.42, .028, 1.06)], pic('spon_' + sponsor, brand(sponsor, 840, 220), .5, dirt=.1)); b.box((0, .042, .95), (.86, .024, .24), k, bev=.004)
    im = Image.new('RGB', (420, 110), '#7d1017'); text(ImageDraw.Draw(im), (210, 58), f'BOARD {i}', font('b', 96), '#fff'); b.quad([(-.21, .02, 2.36), (.21, .02, 2.36), (.21, .02, 2.47), (-.21, .02, 2.47)], pic(f'plate{i}', im, .4)); b.box((0, .034, 2.415), (.43, .022, .12), k, bev=.004)
    # lamp arm: goes forward from the top bar and carries an LED bar
    for s in (-1, 1): b.tube(arc([(s * .26, .06, 2.34), (s * .26, -.02, 2.56), (s * .26, -.44, 2.6)], .1), .009, k, 8)
    b.box((0, -.46, 2.6), (.72, .06, .045), k, rot=(-.5, 0, 0), bev=.01); b.box((0, -.452, 2.573), (.68, .036, .012), emit('ledbar', kelvin(4300), 26), rot=(-.5, 0, 0), bev=.002)
    # score screen on a clamp arm
    b.tube(arc([(W, .04, 1.62), (W + .12, -.02, 1.62), (W + .16, -.05, 1.62)], .04), .009, k, 8); b.box((W + .3, -.06, 1.62), (.34, .018, .235), BLKPL(), rot=(0, 0, -.18), bev=.008)
    M = TR((W + .3, -.06, 1.62), -.18); b.quad([(-.155, -.0095, -.102), (.155, -.0095, -.102), (.155, -.0095, .102), (-.155, -.0095, .102)], pic(f'score{i}', sc_im, em=.9), M)
    me = b.mesh(f'stand{i}'); return me

def barrier(im_name, im, L=2.0, H=1.05):
    """crowd barrier: aluminium frame, printed panel to the front (-y)"""
    b = MB(); a = ALU(); h = L / 2 - .02; b.tube(arc([(-h, 0, .06), (-h, 0, H), (h, 0, H), (h, 0, .06)], .1), .019, a, 10); b.cyl((-h, 0, .16), (h, 0, .16), .015, a, 8)
    for s in (-1, 1): b.tube(arc([(s * (h - .18), -.3, .012), (s * (h - .18), 0, .07), (s * (h - .18), .3, .012)], .08), .014, a, 8)
    for i in range(7): x = -h + .28 + i * (2 * h - .56) / 6; b.cyl((x, .012, .16), (x, .012, H), .007, a, 6)
    b.quad([(-h + .06, -.024, .2), (h - .06, -.024, .2), (h - .06, -.024, H - .06), (-h + .06, -.024, H - .06)], pic(im_name, im, .45, dirt=.18, bump=.12)); b.box((0, -.014, (.14 + H) / 2), (2 * h - .1, .008, H - .24), BLKPL(), bev=.002)
    return b.mesh(im_name)

def head_mesh(name, col, st):
    """moving head: base, yoke, barrel, lens. hangs from its base (z = 0 at the clamp, barrel points down)"""
    b = MB(); k = BLKPL(); b.box((0, 0, -.06), (.3, .24, .1), k, bev=.02); b.box((0, 0, -.005), (.1, .06, .05), ALU(), bev=.008)
    for s in (-1, 1): b.box((s * .16, 0, -.25), (.045, .12, .32), k, bev=.018)
    return b.mesh(name)
def barrel_mesh(name, col, st, g=None):
    b = MB(); k = BLKPL(); b.lathe([(0, .13), (.07, .13), (.1, .09), (.11, -.02), (.115, -.16), (.1, -.165), (.096, -.13)], k, 24); b.lathe([(.097, -.14), (0, -.146)], emit('lens_' + name, col, st, g, light=False), 24)
    for i in range(4): b.lathe([(.112, .06 - i * .025), (.119, .055 - i * .025), (.112, .05 - i * .025)], k, 24)
    return b.mesh(name)
def par(name, col, st, g=None):
    b = MB(); k = BLKPL(); b.lathe([(0, .1), (.05, .1), (.075, .06), (.085, -.08), (.079, -.08), (.07, -.05)], k, 20); b.lathe([(.075, -.055), (0, -.06)], emit('lens_' + name, col, st, g), 20); return b.mesh(name)

def tv_camera(name='tvcam'):
    """broadcast camera on a tripod, lens to -y"""
    b = MB(); k = BLKPL(); s2 = BLKST()
    for i in range(3): a = i * 2.094 + .5; t = Vector((.5 * math.cos(a), .5 * math.sin(a), .02)); b.cyl((.05 * math.cos(a), .05 * math.sin(a), 1.12), t, .02, s2, 8, .014); b.cyl(t, t + Vector((0, 0, .03)), .03, k, 8); b.cyl((0, 0, .5), (t + Vector((0, 0, .45))) * .72, .008, s2, 6)
    b.lathe([(0, 1.08), (.07, 1.1), (.07, 1.2), (.05, 1.26), (0, 1.26)], s2, 16); b.box((0, 0, 1.3), (.12, .2, .06), k); b.box((0, .06, 1.45), (.16, .42, .24), k, bev=.02); b.box((0, .02, 1.6), (.06, .3, .05), k, bev=.02)
    T = Matrix.Rotation(math.pi / 2, 4, 'X'); T.translation = (0, -.15, 1.45); b.lathe([(0, 0), (.055, 0), (.06, .12), (.075, .14), (.08, .34), (.09, .4), (.075, .4), (.07, .36)], k, 22, T); T2 = T.copy(); b.lathe([(.07, .36), (0, .375)], mat('camlens', **{'Base Color': (.01, .01, .03), 'Roughness': .04, 'Coat Weight': 1}), 22, T2)
    b.box((.16, .2, 1.52), (.14, .02, .1), k, rot=(0, 0, .2)); b.quad([(.1, .215, 1.48), (.22, .215, 1.48), (.22, .215, 1.56), (.1, .215, 1.56)][::-1], emit('vf', (.5, .6, .8), 2)); b.tube(arc([(.04, .2, 1.3), (.1, .45, 1.18), (.12, .62, 1.12)], .05), .012, k, 8); b.box((0, -.13, 1.6), (.03, .03, .02), emit('tally', (1, .02, .02), 12), bev=.004)
    return b.mesh(name)

def cup(name='cup', h=.5):
    g = mat('gold', **{'Base Color': (.85, .55, .16), 'Metallic': 1, 'Roughness': .16}); b = MB(); s = h / .5
    b.box((0, 0, .05 * s), (.2 * s, .2 * s, .1 * s), worn('plinth', (.03, .015, .01), .2, coat=.6), bev=.01); b.lathe([(r * s, z * s) for r, z in ((.07, .1), (.065, .12), (.02, .15), (.018, .2), (.05, .23), (.1, .3), (.115, .42), (.12, .46), (.11, .46), (.095, .32), (0, .26))], g, 32)
    for q in (-1, 1): b.tube([(q * x * s, 0, z * s) for x, z in ((.11, .42), (.16, .43), (.18, .37), (.15, .3), (.085, .28))], .009 * s, g, 8)
    return b.mesh(name)

def curtain(name, W, H, col, folds=22, depth=.09, seed=1, bottom=.02, swag=0):
    """heavy velvet, soft uneven pleats, width along x, hangs from z = H to 0"""
    r = random.Random(seed); ph = [r.random() * 6 for _ in range(6)]; b = MB()
    def vel(g, p):
        n = g.noise(g.scale(g.obj(), (1, 1, .25)), 3, 4); return {'Base Color': g.mix(g.rng(n, .3, .7, 0, 1), tuple(x * .72 for x in col), col), 'Roughness': .9, 'Sheen Weight': .55, 'Sheen Roughness': .35, 'Sheen Tint': (*[min(1, x * 2.2 + .05) for x in col], 1), 'Normal': g.bump(g.noise(g.obj(), 500, 2), .25, .002)}
    m = mat('vel_' + name, vel); nu = folds * 14
    def f(u, v):
        x = (u - .5) * W; z = v * H; a = u * folds * 2 * math.pi + 1.1 * math.sin(u * 9 + ph[0]) + .6 * math.sin(u * 23 + ph[1]) + .35 * math.sin(v * 3 + ph[3] + u * 11)
        k = .55 + .45 * (1 - v) + .2 * math.sin(u * 17 + ph[2]); y = -depth * k * (math.sin(a) + .28 * math.sin(2 * a + 1)) + .02 * math.sin(u * 5 + v * 4 + ph[4])
        return (x + .02 * math.cos(a) * k, y, z + (bottom * math.sin(a * .5) if v < .03 else 0))
    b.grid(f, nu, 26, m); return b.mesh(name)

_FC = None
def figcol():
    """collection the player's own key, rim and fill are linked to: they never touch the room"""
    global _FC
    if _FC is None: _FC = bpy.data.collections.new('figure')
    return _FC
def hero_mat(g, im):
    '''satin skin, matt woven cloth with a little sheen: no plastic polo'''
    c = g.img(im, g.uv())[0]; h = g.n('ShaderNodeSeparateColor', mode='HSV'); g.put(h.inputs[0], c); hu, sa, va = h.outputs[:3]
    skin = g.m('MULTIPLY', g.m('MULTIPLY', g.m('LESS_THAN', hu, .115), g.m('GREATER_THAN', sa, .22)), g.m('GREATER_THAN', va, .08)); cl = g.m('MULTIPLY', g.n('ShaderNodeAttribute', attribute_name='torso').outputs['Fac'], g.m('SUBTRACT', 1, skin), clamp=True)
    s_ = g.sep(g.scale(g.obj(), 900)); wv = g.m('MULTIPLY', g.m('SINE', g.m('ADD', s_[0], s_[1])), g.m('SINE', s_[2]))
    return {'Base Color': c, 'Roughness': g.rng(cl, 0, 1, .47, .92), 'Specular IOR Level': g.rng(cl, 0, 1, .45, .12), 'Sheen Weight': g.m('MULTIPLY', cl, .18), 'Sheen Roughness': .5, 'Subsurface Weight': g.m('MULTIPLY', skin, .08), 'Subsurface Radius': (.02, .008, .005), 'Normal': g.bump(wv, g.m('MULTIPLY', cl, .12), .0006)}
def hero(C, at, rz, key='hayden', white=False):
    p = Person(key, faces=0, tex=0); im = p.im; nz = p.bones['Neck'][0].z; tt = p.me.attributes.new('torso', 'FLOAT', 'POINT'); tt.data.foreach_set('value', np.clip((nz + .02 - p.V[:, 2]) / .03, 0, 1))
    p.mat = mat('hero', (lambda g, q: {'Base Color': (.8, .8, .8), 'Roughness': .9}) if white else (lambda g, q: hero_mat(g, im)))
    o = inst(p.bake(C, ('idle', 10)), at, (0, 0, rz), 1.74, 'hero'); figcol().objects.link(o); return o

def rig(P0, fwd, key_az, key_col, rim_col, fill_col, E=11.5, bounce=None, el=30):
    """the player's own light, linked to the figure only. key 1, fill .35, rim .65 (DIRECTION.md). fwd = pane camera heading; az in degrees from straight at the camera, + = frame right"""
    Z = P0 + Vector((0, 0, 1.4)); rt = Vector((fwd.y, -fwd.x, 0)); sg = 1 if key_az > 0 else -1
    def at(n, az, el, d, e, col, sz):
        a, q = math.radians(az), math.radians(el); v = -fwd * math.cos(a) * math.cos(q) + rt * math.sin(a) * math.cos(q) + Vector((0, 0, math.sin(q))); area(Z + v * d, Z, e * E * d * d, col, sz, name=n); bpy.data.objects[n].light_linking.receiver_collection = figcol()
    at('key', key_az, el, 2.3, 1, key_col, .75); at('fill', -sg * 40, 4, 2.6, .35, fill_col, 1.6); at('rim', -sg * 140, 32, 2.5, .65, rim_col, .55)
    if bounce: at('bounceL', -60, -42, 1.7, .14, bounce, .8); at('bounceR', 60, -42, 1.7, .14, bounce, .8)

def big_dart(L=6.3, name='bigdart'):
    """the DPNZ stage piece: a dart the length of a van, tip at the origin, body running up +z. knurled steel barrel, gold rings, red shaft, four lit flights"""
    b = MB(); st = worn('dartsteel', (.62, .64, .68), .24, 1, var=.12, sc=1.5, bump=.03, rv=.1); dk = worn('dartblk', (.02, .02, .023), .35, .3, coat=.5); gd = mat('dartgold', **{'Base Color': (.85, .56, .18), 'Metallic': 1, 'Roughness': .22}); rd = worn('dartred', (.62, .01, .014), .28, coat=.8, var=.08)
    k = L / 6.3; b.lathe([(r * k, z * k) for r, z in ((.004, 0), (.03, .16), (.045, .5), (.05, 1.05), (.075, 1.12))], st, 32)
    pf = [(.075, 1.12), (.15, 1.26), (.2, 1.5)]; z = 1.56
    while z < 3.05: pf += [(.215, z), (.215, z + .045), (.185, z + .06), (.185, z + .085)]; z += .1
    b.lathe([(r * k, q * k) for r, q in pf + [(.2, 3.12), (.15, 3.3), (.1, 3.36)]], st, 48, smooth=False)
    for q in (1.42, 3.16): b.lathe([(r * k, (q + d) * k) for r, d in ((.19, -.03), (.226, -.02), (.226, .02), (.19, .03))], gd, 40)
    b.lathe([(r * k, q * k) for r, q in ((.1, 3.34), (.12, 3.4), (.085, 3.55), (.07, 4.2), (.085, 4.4), (.06, 4.5), (.05, 6.2), (0, 6.24))], rd, 28); b.lathe([(r * k, q * k) for r, q in ((.1, 4.36), (.115, 4.4), (.115, 4.46), (.09, 4.5))], dk, 28)
    fl = shards_flight(); e = emit('flightedge', (1, .03, .03), 3, 'a')
    P = [(.04, 4.42), (.30, 4.62), (.74, 5.1), (.78, 5.62), (.60, 6.05), (.04, 6.18)]
    for i in range(4):
        M = Matrix.Rotation(i * math.pi / 2 + .16, 4, 'Z')
        for sd in (-1, 1): V = [(x * k, sd * .012, y * k) for x, y in P]; uv = [[(x / .8, (y - 4.4) / 1.8) for x, y in P]]; f = [list(range(6))]; b.raw(V, f if sd < 0 else [f[0][::-1]], fl, False, M, uv if sd < 0 else [uv[0][::-1]])
        b.tube([(x * k, 0, y * k) for x, y in P], .018, e, 8, M=M)
    return b.mesh(name)
def shards_flight():
    im = Image.new('RGB', (512, 1024), '#c4121b'); d = ImageDraw.Draw(im); d.polygon([(0, 1024), (0, 700), (512, 180), (512, 420)], fill='#0b0b0d'); d.polygon([(0, 640), (0, 590), (512, 70), (512, 120)], fill='#f4f1ea'); im = im.transpose(Image.FLIP_LEFT_RIGHT); return pic('flightface', im, .3, dirt=.05, coat=.6)
