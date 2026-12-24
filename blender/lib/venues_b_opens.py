# `opens`: a New Zealand community hall set up for a regional darts open, dusk. Stage at +y, side walls at x = +-5.5.
from venues_b_props import *
HW, Y0, YS, YB = 5.5, -13.0, 9.0, 7.6      # half width, back wall, stage front, board line
OCHE = YB - .04 - 2.37; BAY = 3.2; EAVE = 4.7; RIDGE = 6.7
BX = [-3.9, -2.34, -.78, .78, 2.34, 3.9]

def floor_mat():
    def fn(g, p):
        s = g.sep(g.world()); w = .083; x = g.m('DIVIDE', s[0], w); row = g.m('FLOOR', x); off = g.m('MULTIPLY', g.white(g.com(row, 3, 0)), 1.7); y = g.m('DIVIDE', g.m('ADD', s[1], off), 1.7); pl = g.m('FLOOR', y); rnd = g.white(g.com(row, pl, 1))
        grain = g.noise(g.com(g.m('ADD', g.m('MULTIPLY', s[0], 38), g.m('MULTIPLY', rnd, 40)), g.m('MULTIPLY', s[1], 1.6), rnd), 1, 6, .62, 1.2); fine = g.noise(g.com(g.m('MULTIPLY', s[0], 260), g.m('MULTIPLY', s[1], 6), 0), 1, 3)
        c = g.ramp(rnd, [(0, (.33, .165, .062)), (.35, (.42, .225, .088)), (.7, (.5, .285, .12)), (1, (.36, .175, .07))]); c = g.mix(g.rng(grain, .35, .7, 0, .62), c, (.2, .085, .03)); c = g.mix(g.rng(fine, .5, .8, 0, .2), c, (.2, .09, .035))
        fx = g.m('FRACT', x); ex = g.m('MINIMUM', fx, g.m('SUBTRACT', 1, fx)); fy = g.m('FRACT', y); ey = g.m('MULTIPLY', g.m('MINIMUM', fy, g.m('SUBTRACT', 1, fy)), 20); gap = g.rng(g.m('MINIMUM', ex, ey), 0, .03, 1, 0)
        big = g.noise(g.world(), .7, 5, .65); sc = g.noise(g.scale(g.world(), (7, 1.2, 1)), 1.3, 6, .7); worn_ = g.rng(big, .4, .72, 0, 1); c = g.mix(g.m('MULTIPLY', worn_, .22), c, (.45, .3, .17)); c = g.mix(gap, c, (.035, .016, .007))
        scuff = g.m('MULTIPLY', g.rng(sc, .56, .7, 0, 1), .16)
        return {'Base Color': c, 'Roughness': g.m('ADD', g.rng(big, .3, .7, .2, .36), scuff), 'Coat Weight': .35, 'Coat Roughness': g.m('ADD', .09, scuff), 'Normal': g.bump(g.m('SUBTRACT', g.m('MULTIPLY', g.noise(g.world(), 2.2, 2), .6), gap), .09, .004)}
    return mat('hallfloor', fn)

def line_mat(name, col):
    def fn(g, p):
        n = g.noise(g.world(), 9, 6, .7); m2 = g.noise(g.scale(g.world(), (3, .6, 1)), 2.2, 5, .7); a = g.m('MULTIPLY', g.rng(n, .3, .5, .15, .8), g.rng(m2, .3, .55, .35, 1), clamp=True); return {'Base Color': col, 'Roughness': .3, 'Alpha': a, 'Coat Weight': .3}
    return mat(name, fn)

def tg(name, col, w=.1, ax=0, rough=.42, coat=.25, var=.35):
    """tongue and groove boards; ax = world axis across the boards"""
    def fn(g, p):
        s = g.sep(g.world()); o = {0: 2, 1: 2, 2: 1}[ax]; x = g.m('DIVIDE', s[ax], w); row = g.m('FLOOR', x); rnd = g.white(g.com(row, 7, ax)); v = [None, None, None]
        gr = g.noise(g.com(g.m('ADD', g.m('MULTIPLY', s[ax], 30), g.m('MULTIPLY', rnd, 50)), g.m('MULTIPLY', s[o], 1.3), rnd), 1, 6, .6, 1.5); c = g.mix(g.rng(rnd, 0, 1, 0, 1), tuple(k * (1 - var) for k in col), tuple(k * (1 + var) for k in col)); c = g.mix(g.rng(gr, .38, .72, 0, .65), c, tuple(k * .35 for k in col))
        f = g.m('FRACT', x); e = g.m('MINIMUM', f, g.m('SUBTRACT', 1, f)); gap = g.rng(e, 0, .07, 1, 0); c = g.mix(gap, c, tuple(k * .08 for k in col))
        return {'Base Color': c, 'Roughness': g.rng(g.noise(g.world(), 3, 4), .3, .7, rough - .1, rough + .12), 'Coat Weight': coat, 'Coat Roughness': .2, 'Normal': g.bump(g.m('SUBTRACT', 1, gap), .5, .006)}
    return mat(name, fn)

def timber(name, col, ax=1, rough=.5):
    def fn(g, p):
        s = g.sep(g.obj()); k = [28, 28, 28]; k[ax] = 1.4; gr = g.noise(g.vadd(g.scale(g.obj(), tuple(k)), g.com(g.m('MULTIPLY', g.orand(), 40), 0, 0)), 1, 6, .62, 1.4)
        bv = g.n('ShaderNodeBevel', samples=3); bv.inputs[0].default_value = .012
        return {'Base Color': g.mix(g.rng(gr, .35, .72, 0, 1), tuple(c * 1.25 for c in col), tuple(c * .4 for c in col)), 'Roughness': g.rng(gr, .3, .7, rough - .1, rough + .1), 'Normal': g.bump(gr, .15, .003, bv.outputs[0]), 'Coat Weight': .15}
    return mat(name, fn)

def dusk():
    W, H = 512, 256; im = Image.new('RGB', (W, H)); px = im.load()
    for y in range(H):
        t = y / H; a = (18, 34, 78); b = (62, 96, 150); c = (226, 142, 96); k = t / .62 if t < .62 else 1; q = max(0, (t - .55) / .45)
        for x in range(W): px[x, y] = tuple(int((a[i] * (1 - k) + b[i] * k) * (1 - q) + c[i] * q) for i in range(3))
    d = ImageDraw.Draw(im); r = random.Random(5); x = -10
    while x < W: w = r.randint(18, 60); h = r.randint(20, 90); d.ellipse([x, H - h, x + w, H + 60], fill=(8, 13, 16)); x += w * .6
    d.rectangle([0, H - 16, W, H], fill=(8, 13, 16)); return im.filter(ImageFilter.GaussianBlur(1.2))

def honours_png(title, seed):
    r = random.Random(seed); im = Image.new('RGB', (640, 860), '#2a140a'); d = ImageDraw.Draw(im); g = '#d9ae55'; d.rectangle([14, 14, 626, 846], outline=g, width=3); text(d, (320, 62), title, font('b', 58), g); d.line([80, 100, 560, 100], fill=g, width=2)
    sn = ['HOLT', 'TIPENE', 'WARD', 'PARATA', 'FOSTER', 'NGATA', 'PRICE', 'SIONE', 'BEECH', 'RIKI', 'TAMA', 'BLACK', 'MOANA', 'GREY']
    for i in range(22): x = 60 if i < 11 else 340; y = 142 + (i % 11) * 62; text(d, (x, y), str(1978 + i * 2), font('b', 34), g, 'lm'); text(d, (x + 84, y), r.choice('ABCDGHJKLMPRSTW') + '. ' + r.choice(sn), font('b', 34), '#e6c983', 'lm')
    return im
def flag():
    im = Image.new('RGB', (1000, 500), '#00247d'); d = ImageDraw.Draw(im)
    def dg(a, b, w, c): d.line([a, b], fill=c, width=w)
    dg((0, 0), (500, 250), 56, '#fff'); dg((500, 0), (0, 250), 56, '#fff'); dg((0, 0), (500, 250), 22, '#cc142b'); dg((500, 0), (0, 250), 22, '#cc142b'); d.rectangle([208, 0, 292, 250], fill='#fff'); d.rectangle([0, 83, 500, 167], fill='#fff'); d.rectangle([225, 0, 275, 250], fill='#cc142b'); d.rectangle([0, 100, 500, 150], fill='#cc142b')
    d.rectangle([500, 0, 1000, 500], fill='#00247d'); d.rectangle([0, 250, 500, 500], fill='#00247d')
    for x, y, r in ((750, 100, 30), (750, 410, 34), (650, 215, 30), (840, 190, 26)):
        for rr, c in ((r + 9, '#fff'), (r, '#cc142b')): d.polygon([(x + rr * (1 if i % 2 == 0 else .4) * math.sin(i * math.pi / 5), y - rr * (1 if i % 2 == 0 else .4) * math.cos(i * math.pi / 5)) for i in range(10)], fill=c)
    return im

def build(fig=False, near=2600):
    sc = reset(); world((.05, .09, .2), .12); rr = random.Random(11)
    cream = worn('plaster', (.25, .256, .258), .72, var=.08, sc=.8, bump=.4, bsc=9, stretch=(1, 1, .35)); rimu = tg('dado', (.018, .034, .085), .1, 1, .38, .3, .12); rimux = tg('dadox', (.018, .034, .085), .1, 0, .38, .3, .12); pw = dict(var=.1, sc=2.2, bump=.3, bsc=26, edge=(.16, .085, .04), edgew=.009); beamt = worn('beamt', (.25, .258, .268), .5, **pw); beamy = worn('beamy', (.2, .207, .215), .55, **pw); trim = worn('trimz', (.42, .43, .44), .42, **pw); lining = tg('lining', (.27, .165, .085), .11, 0, .55, .08, .18)
    # floor and faded court lines
    MB().box((0, (Y0 + YS + .2) / 2, -.12), (2 * HW + .4, YS + .2 - Y0, .24), floor_mat(), bev=.004).obj('floor')
    L = MB(); wl = line_mat('lw', (.5, .5, .47)); bl = line_mat('lb', (.05, .12, .32)); yl = line_mat('ly', (.75, .5, .05)); rl = line_mat('lr', (.5, .05, .04))
    def seg(a, b, w, m, z): a, b = Vector((*a, z)), Vector((*b, z)); n = (b - a).normalized().cross(Vector((0, 0, 1))) * w / 2; L.quad([a - n, b - n, b + n, a + n][::-1], m)
    for a, b in (((-4.4, Y0), (-4.4, YS)), ((4.4, Y0), (4.4, YS)), ((-4.4, -2), (4.4, -2))): seg(a, b, .05, wl, .0012)
    for a, b in (((-3.05, Y0), (-3.05, 5)), ((3.05, Y0), (3.05, 5)), ((-3.05, -4.0), (3.05, -4.0)), ((-3.05, 1.5), (3.05, 1.5)), ((0, 1.5), (0, 5))): seg(a, b, .04, yl, .0018)
    for a, b in (((-4.4, 3.2), (4.4, 3.2)), ((-4.4, -7.6), (4.4, -7.6))): seg(a, b, .05, bl, .0015)
    for rad, cy, m, z in ((1.8, -2, wl, .0013), (2.4, -7.6, bl, .0016)):
        P = [(rad * math.cos(t * math.pi / 32), cy + rad * math.sin(t * math.pi / 32)) for t in range(65)]
        for a, b in zip(P, P[1:]): seg(a, b, .05, m, z)
    L.obj('lines')
    # side walls with clerestory windows
    nb = 7; ys = [Y0 + .4 + BAY * i for i in range(nb)]; sky = pic('dusk', dusk(), em=1.25); wf = worn('winframe', (.5, .47, .4), .5, bump=.1, edge=(.2, .12, .07), edgew=.006); gl = mat('pane', **{'Base Color': (.8, .85, .9), 'Roughness': .04, 'Transmission Weight': 1, 'IOR': 1.05})
    for s in (-1, 1):
        w = MB(); x = s * (HW + .1); z0, z1 = 3.0, 4.15; hatch = s > 0
        def wall(ya, yb, za, zb): w.box((x, (ya + yb) / 2, (za + zb) / 2), (.2, yb - ya, zb - za), cream, bev=.004)
        if hatch: wall(Y0, 2.9, 1.3, z0); wall(5.1, YS + 5, 1.3, z0); wall(2.9, 5.1, 2.2, z0); wall(2.9, 5.1, 0, .95)
        else: wall(Y0, YS + 5, 1.3, z0)
        wall(Y0, YS + 5, z1, EAVE + .3)
        for i in range(nb):
            y0 = ys[i]; a, b = y0 + .35, y0 + BAY - .35; wall(y0 - .35, a, z0, z1)
            for zz in (z0 + .03, z1 - .03): w.box((x - s * .02, (a + b) / 2, zz), (.12, b - a, .06), wf)
            for k in range(5): yy = a + .02 + (b - a - .04) * k / 4; w.box((x - s * .02, yy, (z0 + z1) / 2), (.1, .045 if 0 < k < 4 else .06, z1 - z0), wf)
            w.box((x - s * .02, (a + b) / 2, z0 + .72), (.08, b - a, .035), wf); w.box((x - s * .14, (a + b) / 2, z0 - .02), (.14, b - a + .1, .04), wf)
            w.quad([(x + s * .3, a - .8, z0 - .9), (x + s * .3, b + .8, z0 - .9), (x + s * .3, b + .8, z1 + .9), (x + s * .3, a - .8, z1 + .9)], sky)
        wall(ys[-1] + BAY - .35, YS + 5, z0, z1)
        for (ya, yb) in (((Y0, 2.9), (5.1, YS)) if hatch else ((Y0, YS),)): w.box((x - s * .115, (ya + yb) / 2, .66), (.03, yb - ya, 1.3), rimu, bev=.002); w.box((x - s * .14, (ya + yb) / 2, 1.33), (.09, yb - ya, .05), trim); w.box((x - s * .14, (ya + yb) / 2, .08), (.05, yb - ya, .16), trim)
        for i in range(nb + 1):
            y0 = Y0 + .4 + BAY * i
            if y0 > YS + .1: continue
            w.box((x - s * .2, y0, EAVE / 2), (.24, .26, EAVE), beamt if False else trim, bev=.015)
        o = w.obj('wall' + ('R' if hatch else 'L'))
    # back wall: double doors, exit sign, clock, hoop
    b = MB(); b.box((0, Y0 - .1, 3.4), (2 * HW, .2, 6.8), cream, bev=.004)
    for a, c in ((-HW, -1.1), (1.1, HW)): b.box(((a + c) / 2, Y0 + .015, .66), (c - a, .03, 1.3), rimux, bev=.002); b.box(((a + c) / 2, Y0 + .04, 1.33), (c - a, .09, .05), trim)
    door = timber('door', (.12, .05, .024), 2, .35)
    for s in (-1, 1): b.box((s * .48, Y0 + .03, 1.05), (.92, .05, 2.08), door); b.box((s * .48, Y0 + .058, 1.5), (.3, .01, .7), emit('foyer', kelvin(2900), 1.6), bev=.002); b.box((s * .1, Y0 + .08, 1.05), (.03, .04, .5), CHROME())
    b.box((0, Y0 + .04, 2.16), (2.1, .1, .12), trim); [b.box((s * 1.0, Y0 + .04, 1.08), (.1, .1, 2.16), trim) for s in (-1, 1)]
    ex = Image.new('RGB', (420, 150), '#0c8a4a'); text(ImageDraw.Draw(ex), (210, 80), 'EXIT', font('k', 100), '#f4fff6'); b.quad([(.3, Y0 + .09, 2.3), (-.3, Y0 + .09, 2.3), (-.3, Y0 + .09, 2.52), (.3, Y0 + .09, 2.52)], pic('exit', ex, em=5)); b.box((0, Y0 + .05, 2.41), (.64, .06, .26), BLKPL())
    b.quad([(1.15, Y0 + .35, 2.95), (-1.15, Y0 + .35, 2.95), (-1.15, Y0 + .35, 4.1), (1.15, Y0 + .35, 4.1)], worn('hoopb', (.62, .62, .6), .4)); b.tube([(.23 * math.cos(t * math.pi / 12), Y0 + .62 + .23 * math.sin(t * math.pi / 12), 3.05) for t in range(24)], .01, worn('hoop', (.7, .16, .03), .5), 8, closed=True)
    [b.cyl((s * .6, Y0 + .33, 3.5), (s * .3, Y0, 3.9), .02, BLKST(), 8) for s in (-1, 1)]
    for i, (t, x) in enumerate((('CLUB CHAMPIONS', -3.1), ('LIFE MEMBERS', 3.1))): b.quad([(x + .55, Y0 + .06, 1.6), (x - .55, Y0 + .06, 1.6), (x - .55, Y0 + .06, 3.08), (x + .55, Y0 + .06, 3.08)], pic(f'hon{i}', honours_png(t, i), .35, coat=.4)); b.box((x, Y0 + .03, 2.34), (1.2, .05, 1.58), trim, bev=.012)
    b.obj('back')
    # roof: lining, purlins, trusses, battens
    r = MB(); 
    for s in (-1, 1): 
        q = [(s * (HW + .2), Y0, EAVE + .1), (0, Y0, RIDGE + .1), (0, YS + .4, RIDGE + .1), (s * (HW + .2), YS + .4, EAVE + .1)]; r.quad(q if s < 0 else q[::-1], lining); r.box((s * HW / 2, (Y0 + YS + .4) / 2, (EAVE + RIDGE) / 2 + .24), (math.hypot(HW + .3, RIDGE - EAVE), YS + .8 - Y0, .1), worn('iron', (.12, .15, .17), .45, .7), rot=(0, s * math.atan2(RIDGE - EAVE, HW), 0), bev=.01)
        for k in range(1, 6): t = k / 6; r.box((s * HW * (1 - t), (Y0 + YS) / 2, EAVE + (RIDGE - EAVE) * t + .02), (.07, YS - Y0, .12), beamy, rot=(0, s * math.atan2(RIDGE - EAVE, HW), 0))
    r.obj('roof')
    t = MB(); sl = math.atan2(RIDGE - EAVE, HW); Lr = math.hypot(RIDGE - EAVE, HW); plate = worn('gusset', (.03, .032, .035), .5, .6, bump=.1)
    t.box((0, 0, EAVE - .02), (2 * HW + .1, .13, .24), beamt, bev=.012); t.box((0, 0, (EAVE + RIDGE) / 2), (.16, .13, RIDGE - EAVE - .1), trim, bev=.012)
    for s in (-1, 1):
        t.box((s * HW / 2, 0, (EAVE + RIDGE) / 2 + .0), (Lr, .13, .2), beamt, rot=(0, s * sl, 0), bev=.012); a, c = Vector((s * .1, 0, EAVE + .15)), Vector((s * HW * .5, 0, EAVE + (RIDGE - EAVE) * .5 - .1)); d = c - a; t.box((a + c) / 2, (d.length, .11, .15), beamt, rot=(0, -math.atan2(d.z, d.x), 0), bev=.01); t.box((s * HW * .5, 0, EAVE + .45), (.12, .11, .8), trim, bev=.01)
        for y in (-.075, .075):
            t.box((s * (HW - .35), y, EAVE + .06), (.6, .012, .34), plate, bev=.003); [t.cyl((s * (HW - .35) + u, y * 1.02, EAVE + .06 + v), (s * (HW - .35) + u, y * 1.4, EAVE + .06 + v), .016, STEEL(), 6) for u in (-.2, 0, .2) for v in (-.09, .09)]
    for y in (-.075, .075): t.box((0, y, EAVE + .06), (.7, .012, .4), plate, bev=.003); [t.cyl((u, y * 1.02, EAVE + v), (u, y * 1.4, EAVE + v), .016, STEEL(), 6) for u in (-.25, 0, .25) for v in (-.05, .15)]
    me = t.mesh('truss'); [inst(me, (0, Y0 + .4 + BAY * i, 0)) for i in range(8) if Y0 + .4 + BAY * i < YS + .3]
    bt = MB(); bt.box((0, 0, .03), (.2, 1.5, .07), worn('batten', (.6, .6, .58), .4), bev=.015); bt.box((0, 0, -.018), (.13, 1.44, .03), emit('tube', kelvin(3700), 5), bev=.01); [bt.cyl((0, y, .06), (0, y, .95), .004, BLKST(), 5) for y in (-.55, .55)]; bme = bt.mesh('batten'); boff = bme.copy(); boff.materials[list(bme.materials).index(MATS['tube'])] = worn('tubeoff', (.55, .56, .56), .3)
    for i in range(6):
        y = Y0 + .4 + BAY * (i + .5)
        for s in (-1, 1):
            if y > -1 or i % 2 == (s > 0): on = False
            else: on = True
            inst(bme if on else boff, (s * 2.55, y, 4.05 + rr.uniform(-.02, .02)), (0, 0, rr.uniform(-.02, .02))); area((s * 2.55, y, 4.0), (s * 2.55, y, 0), 28, kelvin(4300), .16, 1.4, 'house') if on else None
    # radiant heaters and wall clutter
    h = MB()
    for s, y in ((-1, -4.4), (1, -1.2), (-1, 2.0)): x = s * (HW - .28); h.box((x, y, 2.72), (.12, 1.3, .16), worn('heater', (.55, .55, .53), .35, .5), rot=(0, s * .6, 0), bev=.01); h.box((x - s * .062, y, 2.685), (.012, 1.2, .07), emit('element', (1, .16, .02), 7), rot=(0, s * .6, 0), bev=.003)
    fr = worn('frame', (.02, .015, .012), .35, coat=.3); r2 = random.Random(3)
    for s, y, w_, hh, im, nm in ((-1, -1.2, .95, 1.27, honours_png('OPEN WINNERS', 9), 'h9'), (-1, 5.2, 1.0, 1.3, honours_png('PRESIDENTS', 12), 'h12'), (1, -4.4, .95, 1.27, honours_png('PAIRS TITLES', 14), 'h14')):
        x = s * (HW - .035); q = [(x, y - w_ / 2, 1.55), (x, y + w_ / 2, 1.55), (x, y + w_ / 2, 1.55 + hh), (x, y - w_ / 2, 1.55 + hh)]; h.quad(q[::-1] if False else ([q[1], q[0], q[3], q[2]] if s > 0 else q), pic(nm, im, .35, coat=.4)); h.box((x + s * .02, y, 1.55 + hh / 2), (.03, w_ + .1, hh + .1), trim, bev=.01)
    # notice board with draw sheets (left wall, near the oche end) and an easel by the aisle
    x = -(HW - .04); h.box((x, 1.9, 2.0), (.04, 2.5, 1.35), trim, bev=.01); cork = worn('cork', (.33, .18, .08), .9, bump=.5, bsc=120); h.quad([(x + .025, .7, 1.38), (x + .025, 3.1, 1.38), (x + .025, 3.1, 2.62), (x + .025, .7, 2.62)], cork); tape = mat('tape', **{'Base Color': (.55, .5, .35), 'Roughness': .3})
    for i, (ti, yy) in enumerate((('MENS OPEN SINGLES', 1.1), ('WOMENS SINGLES', 1.75), ('MIXED PAIRS', 2.38), ('ORDER OF PLAY', 2.85))): 
        k = .4 if i < 3 else .3; a = r2.uniform(-.03, .03); M = Matrix.Translation((x + .034 + i * .001, yy, 2.02 + r2.uniform(-.06, .06))) @ Matrix.Rotation(a, 4, 'X'); h.quad([(0, -k * .7, -k), (0, k * .7, -k), (0, k * .7, k), (0, -k * .7, k)], pic(f'draw{i}', sheet_png(ti, i + 3), .7, dirt=.06), M); [h.box((.002, sy * k * .66, k * .97), (.002, .07, .025), tape, rot=(sy * .7, 0, 0), M=M, bev=.0005) for sy in (-1, 1)]
    # flag on the right wall by the stage
    h.obj('wallclutter'); fl = MB(); fx = HW - .06; fl.grid(lambda u, v: (fx - .02 - .018 * math.sin(u * 16) * (1.15 - v), 8.3 - u * 1.9, 2.0 + v * .95 - .012 * math.sin(u * 9)), 40, 12, pic('flag', flag(), .75, dirt=.05), uv=True, flip=True); fl.obj('flag')
    # kitchen hatch on the right wall: counter, urn, cups, warm room behind
    k = MB(); kw = worn('kwall', (.6, .56, .45), .6); X = HW + 1.4; st = worn('stainless', (.62, .62, .62), .24, 1, var=.08, bump=.02, rv=.08); y0, y1 = 2.9, 5.1
    k.box((X + .05, 4, 1.4), (.1, 3.4, 2.8), kw); k.box((HW + .8, 4, 2.8), (1.7, 3.4, .1), kw); [k.box((HW + .8, y, 1.4), (1.7, .1, 2.8), kw) for y in (2.3, 5.7)]; k.box((HW + .05, 4, .97), (.62, 2.4, .05), worn('formica', (.55, .5, .38), .3, edge=(.25, .15, .08)), bev=.012)
    for y in (y0 + .04, y1 - .04): k.box((HW + .07, y, 1.6), (.3, .1, 1.3), trim)
    k.box((HW + .07, 4, 2.23), (.32, 2.4, .1), trim)
    for i in range(9): k.box((HW + .02, 4, 2.17 - i * .035), (.03, 2.1, .03), st, bev=.006)
    M = TR((HW + .1, 4.55, 1.0)); k.lathe([(0, 0), (.15, 0), (.16, .02), (.16, .42), (.15, .44), (.155, .45), (.13, .5), (.03, .53), (0, .53)], st, 28, M); k.lathe([(0, .53), (.025, .535), (.025, .56), (0, .565)], BLKPL(), 12, M); k.cyl((-.16, 0, .07), (-.22, 0, .07), .012, st, 8, M=M); k.box((-.215, 0, .1), (.02, .025, .05), BLKPL(), M=M); k.box((-.161, .0, .2), (.004, .12, .08), worn('urnl', (.5, .03, .03), .4), M=M, bev=.001)
    cupm = worn('china', (.7, .69, .64), .25, coat=.3)
    for i in range(14): cy = 3.15 + (i % 7) * .12 + rr.uniform(-.01, .01); cx = HW - .05 + (i // 7) * .13; [k.lathe([(0, z), (.025, z), (.038, z + .06), (.036, z + .06), (.023, z + .006)], cupm, 14, TR((cx, cy, 1.0))) for z in ((0, .035) if i % 3 else (0, .035, .07))]
    pr = Image.new('RGB', (420, 560), '#16181c'); d = ImageDraw.Draw(pr); text(d, (210, 56), 'KITCHEN', font('b', 84), '#ffd36a')
    for i, (a, c) in enumerate((('TEA / COFFEE', '$2'), ('PIE', '$5'), ('SAUSAGE ROLL', '$3'), ('TOASTIE', '$5'), ('CHIPS', '$2'), ('RAFFLE', '$2'))): text(d, (30, 140 + i * 68), a, font('b', 48), '#eee', 'lm'); text(d, (390, 140 + i * 68), c, font('b', 48), '#ffd36a', 'rm')
    k.quad([(HW - .02, 5.75, 1.5), (HW - .02, 5.3, 1.5), (HW - .02, 5.3, 2.1), (HW - .02, 5.75, 2.1)], pic('menu', pr, .6)); k.obj('hatch'); area((HW + .8, 4, 2.7), (HW + .8, 4, 0), 34, kelvin(3000), .8, 1.6, 'kitchen')
    # stage: front, lip, proscenium, pelmet, curtain, trophy table
    s_ = MB(); SH = 1.0; PW, PH = 3.65, 4.45; s_.box((0, YS + .02, SH / 2), (2 * HW, .06, SH), rimux, bev=.002); s_.box((0, YS + .02, SH - .02), (2 * HW, .16, .07), trim, bev=.015); s_.box((0, YS + 2.5, SH - .03), (2 * HW, 5, .06), tg('stagefl', (.24, .12, .055), .1, 0, .3, .4), bev=.002)
    yp = YS + .75; s_.box((-(HW + PW) / 2, yp, 3.9), (HW - PW, .25, 5.8), cream); s_.box(((HW + PW) / 2, yp, 3.9), (HW - PW, .25, 5.8), cream); s_.box((0, yp, (PH + 7) / 2), (2 * PW, .25, 7 - PH), cream)
    for sx in (-1, 1): s_.box((sx * (PW + .02), yp - .06, (SH + PH) / 2), (.26, .34, PH - SH), trim, bev=.03); s_.box((sx * (PW + .02), yp - .1, (SH + PH) / 2), (.12, .34, PH - SH), beamt, bev=.03)
    s_.box((0, yp - .06, PH + .04), (2 * PW + .3, .34, .28), trim, bev=.03); s_.box((0, yp - .12, PH + .14), (2 * PW + .5, .4, .07), trim, bev=.02); s_.box((0, YS + 4.6, 3), (2 * HW, .1, 5), worn('stgback', (.05, .02, .02), .8))
    for i in range(4): s_.box((0, YS - .16 - .28 * i, (SH - .25 * (i + 1)) / 2 + .125 - .0), (1.5, .3, SH - .25 * (i + 1) + .25 - .25 + .001 if False else max(.05, SH - .25 * (i + 1))), rimux, bev=.01) if i < 3 else None
    s_.obj('stage'); red = (.010, .022, .085)
    for sx in (-1, 1): inst(curtain('cur' + str(sx), 3.75, PH - SH + .05, red, 15, .1, 4 + sx), (sx * 1.86, yp + .38, SH + .015))
    inst(curtain('pelmet', 2 * PW, .62, red, 40, .05, 9, bottom=.03), (0, yp + .2, PH - .55)); g_ = worn('fringe', (.6, .61, .63), .4, .7, bump=.6, bsc=300); f_ = MB(); f_.box((0, yp + .16, PH - .56), (2 * PW, .02, .07), g_); f_.obj('fringe')
    bn = Image.new('RGB', (2400, 360), '#f2f3f4'); d = ImageDraw.Draw(bn); d.rectangle([0, 0, 2400, 22], fill='#14264f'); d.rectangle([0, 338, 2400, 360], fill='#14264f'); d.rectangle([0, 0, 800, 360], fill='#14264f'); d.polygon([(800, 0), (920, 0), (800, 360)], fill='#14264f'); lgo = logo(300); paste_c(bn, lgo, (430, 182)); text(d, (1610, 190), 'REGIONAL OPEN', font('a', 200), '#14264f'); 
    bb = MB(); bb.grid(lambda u, v: ((u - .5) * 4.8, yp - .36 + .02 * math.sin(u * 7) - .03 * (1 - v) * math.sin(u * 5 + 1), PH + .04 + v * .7 - .06 * (1 - (2 * u - 1) ** 2)), 40, 8, pic('banner', bn, .7, dirt=.08, bump=.3), uv=True); [bb.cyl((x, yp - .34, PH + .74), (x * 1.12, yp - .1, PH + 1.0), .004, STEEL(), 5) for x in (-2.4, 2.4)]; bb.obj('banner')
    # either side of the stage: the hand-lettered draw everyone crowds round, and a club banner
    dr = Image.new('RGB', (900, 900), '#14264f'); d = ImageDraw.Draw(dr); text(d, (450, 66), 'THE DRAW', font('b', 100), '#f2f3f4', track=10); r4 = random.Random(8); nm = ['TIPENE', 'WARD', 'RIKI', 'HOLT', 'SIONE', 'PRICE', 'TAMA', 'LELEI', 'BLACK', 'MOANA', 'FOSTER', 'GREY', 'NGATA', 'BEECH', 'PARATA', 'KING']
    for sx_ in (0, 1):
        ys_ = [170 + i * 88 for i in range(8)]
        for lv in range(4):
            w_ = 122; x0 = 24 + lv * 108 if not sx_ else 900 - 24 - lv * 108 - w_ + 14
            for i, y_ in enumerate(ys_): 
                if lv < 3 or i == 0: d.rounded_rectangle([x0, y_ - 21, x0 + w_ - 22, y_ + 21], 5, fill='#e9ebee' if lv < 2 or r4.random() < .5 else '#22386e', outline='#aab3c4'); text(d, (x0 + 50, y_ + 2), nm[(i * 2 ** lv + sx_ * 8) % 16], font('b', 30), '#14264f')
            ys_ = [(ys_[i] + ys_[i + 1]) / 2 for i in range(0, len(ys_) - 1, 2)] or ys_
    ds = MB(); ds.box((-4.62, yp - .15, 3.62), (1.62, .05, 1.62), trim, bev=.012); ds.quad([(-5.38, yp - .18, 2.86), (-3.86, yp - .18, 2.86), (-3.86, yp - .18, 4.38), (-5.38, yp - .18, 4.38)], pic('bigdraw', dr, .6, dirt=.06, bump=.1))
    vb = Image.new('RGB', (500, 900), '#eef0f2'); d = ImageDraw.Draw(vb); d.rectangle([0, 0, 500, 40], fill='#14264f'); d.rectangle([0, 0, 500, 620], fill='#14264f'); d.polygon([(0, 620), (500, 620), (500, 540), (0, 700)], fill='#14264f'); lgv = logo(190); lgv = lgv.resize((440, int(440 * lgv.height / lgv.width))); paste_c(vb, lgv, (250, 330)); text(d, (250, 790), 'WEST COAST', font('b', 92), '#14264f', track=6)
    ds.grid(lambda u, v: (4.12 + u * 1.0, yp - .17 - .02 * math.sin(u * 8 + 1) * (1.1 - v), 2.75 + v * 1.8), 20, 6, pic('vbanner', vb, .75, dirt=.05), uv=True); ds.cyl((4.05, yp - .17, 4.56), (5.19, yp - .17, 4.56), .014, STEEL(), 8); ds.obj('stagesigns')
    tt = table('ttable', mat('blackcloth', **{'Base Color': (.012, .012, .014), 'Roughness': .9, 'Sheen Weight': .3}), 1.5, .6); inst(tt, (-2.35, YS + .42, SH), (0, 0, 0)); c1 = cup('cup1', .52); c2 = cup('cup2', .36); inst(c1, (-2.35, YS + .4, SH + .75)); inst(c2, (-2.75, YS + .42, SH + .75)); inst(c2, (-1.95, YS + .42, SH + .75), (0, 0, .4), .92)
    # stage fresnels on a bar under the last truss
    pa = par('stagepar', kelvin(4300), 14, 'a'); fb = MB(); fb.cyl((-3.4, 5.6, EAVE - .3), (3.4, 5.6, EAVE - .3), .024, BLKST(), 8); fb.obj('bar')
    for x, tx, w in ((-2.9, -1.6, 260), (-1.0, 1.4, 260), (1.0, -1.4, 260), (2.9, 1.8, 260)): o = inst(pa, (x, 5.6, EAVE - .45)); aim(o, (tx, YS + 1, 2.6)); o.scale = (1.3,) * 3; lg(spot((x, 5.75, EAVE - .5), (tx, YS + 1.1, 2.9), w, kelvin(4300), 44, .8, .06), 'a')
    # six boards on frames, their lamps, the oche lines
    bm_ = board_mesh(); sp = ['WINMAU', 'TARGET', 'RED DRAGON', 'UNICORN', 'HARROWS', 'SHOT']; sc_ = [('218', '340'), ('501', '460'), ('32', '96'), ('170', '121'), ('381', '401'), ('60', '264')]; oc = MB(); ocw = worn('ocheline', (.75, .05, .05), .4, bump=.1, edge=(.4, .3, .2), edgew=.004); gf = worn('gaffer', (.02, .02, .022), .6, bump=.4, bsc=300)
    mt = worn('mat', (.028, .03, .034), .9, bump=.5, bsc=420)
    for i, x in enumerate(BX):
        dx, rz = rr.uniform(-.03, .03), rr.uniform(-.02, .02); st_ = board_stand(i + 1, sp[i], None, score_png(*sc_[i], *[('TIPENE', 'WARD'), ('RIKI', 'HOLT'), ('SIONE', 'PRICE'), ('TAMA', 'LELEI'), ('BLACK', 'MOANA'), ('FOSTER', 'GREY')][i])); inst(st_, (x + dx, YB, 0), (0, 0, rz)); o = inst(bm_, (x + dx, YB + .03, 1.73), (0, 0, rz)); 
        lg(area((x + dx, YB - .5, 2.55), (x + dx, YB, 1.66), 5.5, kelvin(4000), .68, .05, 'boardlamp'), 'a'); oc.box((x + dx, OCHE, .008), (.72, .055, .014), ocw, bev=.003); oc.box((x + dx, (YB + OCHE) / 2 - .35, .003), (.76, 3.1, .005), mt, bev=.002); oc.box((x + .5, YB + .35, .004), (.05, 1.6, .006), gf, rot=(0, 0, rr.uniform(-.1, .1)))
    oc.obj('oches')
    # tables, chairs, clutter, people
    cols = [('navy', (.02, .045, .13)), ('grey', (.12, .125, .13)), ('silver', (.3, .31, .33))]; ch = [chair(c, n) for n, c in cols]; tb = [table(f'table{i}') for i in range(3)]; j = [jug(.62, 'j1'), jug(.28, 'j2')]; pp = [pint(.8, 'p1'), pint(.45, 'p2'), pint(.1, 'p3')]; wl = [darts_wallet('w1', (.02, .02, .025)), darts_wallet('w2', (.3, .02, .02)), darts_wallet('w3', (.02, .05, .2))]; bo = bowl(); wj = pint(.85, 'water', mat('water', **{'Base Color': (.8, .9, .95), 'Transmission Weight': .9, 'Roughness': .02, 'IOR': 1.2}))
    C = Clips(); P = [Person(k_, near, 256 if near < 4000 else 1024) for k_ in CAST[:(12 if near < 4000 else 20)]]; sits = [(('sit', 20), None), (('sit', 40), ('clap', 6)), (('sit', 20), ('sittalk', 300)), (('sit', 55), ('sittalk', 640)), (('sit', 20), ('drink', 90)), (('sit', 30), ('look', 60)), (('sit', 60), ('look', 110))]
    sit = [p.bake(C, *sits[(i * 3 + q) % len(sits)]) for i, p in enumerate(P) for q in range(2)]; std = [p.bake(C, *c) for p, c in zip(P, [(('idle', 10), None), (('idle', 60), ('look', 60)), (('talk', 80), None), (('idle', 40), ('drink', 90)), (('idle', 90), ('clap', 10)), (('shift', 60), None)] * 4)]
    rr = random.Random(23); 
    for s in (-1, 1):
        for q, y in enumerate((-8.3, -5.7, -3.1, -.5, 2.0)):
            if s < 0 and q == 4: y = 1.8
            x = s * (2.32 if y > -4.5 else 3.3) + rr.uniform(-.06, .06); a = rr.uniform(-.05, .05) + math.pi / 2; inst(tb[(q + (s > 0)) % 3], (x, y, 0), (0, 0, a)); top = .752
            for n in range(9): it = rr.choice(pp + pp + [wj, wj]); inst(it, (x + rr.uniform(-.27, .27), y + rr.uniform(-.8, .8), top), (0, 0, rr.random() * 6))
            inst(rr.choice(j), (x + rr.uniform(-.1, .1), y + rr.uniform(-.5, .5), top), (0, 0, rr.random() * 6)); inst(bo, (x + rr.uniform(-.1, .1), y + rr.choice((-1, 1)) * rr.uniform(.55, .7), top)); [inst(rr.choice(wl), (x + rr.uniform(-.2, .2), y + rr.uniform(-.75, .75), top), (0, 0, rr.random() * 6)) for _ in range(2)]
            for sd in (-1, 1):
                for e in (-.62, 0, .62):
                    cx, cy = x + sd * rr.uniform(.66, .8), y + e + rr.uniform(-.05, .05); face = -sd * math.pi / 2 + rr.uniform(-.2, .2) + math.pi; turn = sd * rr.uniform(.0, .75)     # turned toward the stage
                    full = rr.random() < (.72 if q < 4 else .55); inst(rr.choice(ch), (cx, cy, 0), (0, 0, (math.pi / 2 if sd < 0 else -math.pi / 2) + (rr.uniform(-.35, .35) if not full else (turn if sd < 0 else turn))), 1.1)
                    if full: inst(rr.choice(sit), (cx, cy + .02, 0), (0, 0, (math.pi / 2 if sd < 0 else -math.pi / 2) + turn), rr.uniform(1.6, 1.76))
    for w_, (x, y, a) in zip((2, 9, 3, 7, 1, 8, 0, 4, 5, 11, 6), ((BX[0] + .1, OCHE - .3, math.pi), (BX[0] - .62, OCHE - .9, 2.4), (BX[1] - .1, OCHE - .35, math.pi - .1), (BX[4], OCHE - .3, math.pi), (BX[4] + .75, OCHE - 1.2, -2.5), (BX[5] + .05, OCHE - .35, math.pi + .1), (4.75, 3.9, -1.9), (4.8, 2.9, 1.2), (-4.75, -10.5, .4), (4.6, -10.2, -.6), (-4.8, 1.4, -1.3))): 
        o = inst(std[w_], (x, y, 0), (0, 0, a), rr.uniform(1.62, 1.78)); o['std'] = 1
    # a chalker at board 2, and the players' table between the lanes: water jug, glasses, towel
    o = inst(std[(3 if len(P) < 13 else 8)], (-1.52, 6.95, 0), (0, 0, -.85), 1.68)
    pt = MB(); pt.lathe([(0, .735), (.3, .735), (.305, .75), (.3, .765), (0, .765)], worn('ptop', (.3, .31, .33), .35, edge=(.5, .5, .5), edgew=.003), 36); pt.cyl((0, 0, .02), (0, 0, .74), .025, CHROME(), 14); pt.lathe([(0, 0), (.2, 0), (.2, .014), (.03, .03), (0, .03)], CHROME(), 30); ptm = pt.mesh('playertable'); wjg = MB(); wm = mat('water2', **{'Base Color': (.55, .68, .75), 'Roughness': .04, 'Coat Weight': 1}); wjg.lathe([(0, .016), (.052, .018), (.054, .15), (0, .15)], wm, 20); 
    def towel(nm_, col): t_ = MB(); t_.grid(lambda u, v: ((u - .5) * .34, .30 * math.copysign(min(1, abs(v - .38) * 9), v - .38) * 0 + (.306 if v > .4 else .306 - (.4 - v) * .5), .772 + .004 * math.sin(u * 20) - (max(0, v - .4) * .62) + .006 * math.sin(v * 25 + u * 3)), 24, 24, worn(nm_, col, .95, bump=.8, bsc=260)); return t_.mesh(nm_)
    tw = [towel('towelnavy', (.02, .04, .12)), towel('towelwhite', (.6, .6, .58))]
    for q, (x, y) in enumerate(((-1.56, 5.42), (1.56, 5.5), (3.12, 5.35))): inst(ptm, (x, y, 0)); inst(j[1] if q else jug(0, 'jw'), (x - .08, y + .06, .765), (0, 0, 2 + q)); inst(wjg.mesh('jww'), (x - .08, y + .06, .765)) if not q else None; inst(wj, (x + .1, y + .08, .765)); inst(wj, (x + .04, y - .12, .765)); inst(wl[q % 3], (x + .12, y - .06, .765), (0, 0, q)); inst(tw[q % 2], (x, y, 0), (0, 0, math.pi + q * .7))
    # stacked spare chairs by the back wall, easel with the draw by the aisle, raffle table
    for x, n in ((-4.7, 6), (-4.1, 5), (4.9, 7)): [inst(ch[1], (x + rr.uniform(-.01, .01), -12.2 + i * .012, i * .075), (0, 0, math.pi + rr.uniform(-.02, .02))) for i in range(n)]
    ea = MB(); tim = timber('easel', (.35, .2, .09), 2)
    for s in (-1, 1): ea.box((s * .3, 0, .85), (.035, .03, 1.75), tim, rot=(-.14, 0, s * .0), bev=.004)
    ea.box((0, .32, .75), (.035, .03, 1.6), tim, rot=(.24, 0, 0), bev=.004); ea.box((0, -.06, .72), (.78, .06, .03), tim); ea.box((0, .0, 1.2), (.74, .012, 1.0), worn('mdf', (.3, .2, .12), .7), rot=(-.14, 0, 0), bev=.002)
    M = TR((0, -.008, 1.2), 0, -.14); ea.quad([(-.35, -.004, -.48), (.35, -.004, -.48), (.35, -.004, .48), (-.35, -.004, .48)], pic('drawbig', sheet_png('REGIONAL OPEN DRAW', 21), .7, dirt=.05), M); inst(ea.mesh('easel'), (-5.0, 3.1, 0), (0, 0, math.pi / 2 - .3)).name = 'easel'
    rt = table('raffle', mat('redcloth', **{'Base Color': (.3, .012, .016), 'Roughness': .85}), 1.4, .7); inst(rt, (4.75, 6.6, 0), (0, 0, math.pi / 2)); inst(bo, (4.7, 6.9, .752)); inst(c2, (4.75, 6.4, .752)); mtm = worn('meat', (.45, .06, .05), .35, bump=.4, bsc=60); tr = MB(); tr.box((0, 0, .02), (.36, .5, .03), worn('tray', (.7, .7, .7), .3), bev=.01); [tr.box((-.1 + .1 * (i % 3), -.16 + .11 * (i // 3), .05), (.09, .1, .04), mtm, bev=.015) for i in range(12)]; inst(tr.mesh('meattray'), (4.72, 6.05, .752))
    # festoon lights: warm bulbs on sagging cable, zigzag from truss to truss
    fs = MB(); cab = BLKPL(); bulb = emit('bulb', (1, .66, .36), 11, 'a', light=False); cap = worn('bulbcap', (.02, .02, .02), .5); rr = random.Random(5)
    ty = [Y0 + .4 + BAY * i for i in range(7)]
    for sx, ph in ((-1, 0), (1, 1)):
        for a_, b_ in zip(range(6), range(1, 7)):
            p = Vector((sx * (4.7 if (a_ + ph) % 2 else 1.0), ty[a_], EAVE - .14)); q = Vector((sx * (4.7 if (b_ + ph) % 2 else 1.0), ty[b_], EAVE - .14)); n = 13; pts = [p.lerp(q, t / 26) + Vector((0, 0, -.42 * (1 - (t / 13 - 1) ** 2))) for t in range(27)]; fs.tube(pts, .006, cab, 5)
            for t in range(1, 26, 3): c = pts[t]; fs.cyl(c, c + Vector((0, 0, -.05)), .014, cap, 8); fs.lathe([(0, 0), (.013, -.004), (.022, -.03), (.026, -.05), (.02, -.07), (0, -.078)], bulb, 12, Matrix.Translation(c + Vector((0, 0, -.05))))
            for t in (4, 13, 22): c = pts[t] + Vector((0, 0, -.12)); lg(point(c, 7.5, kelvin(3300), .12), 'a')
    for pts0 in ([(-3.9, 9.45, 3.75), (-1.3, 9.35, 4.75), (1.3, 9.35, 4.75), (3.9, 9.45, 3.75)][2:], [(3.9, 9.45, 3.5), (5.3, 8.3, 3.42), (5.3, 5.2, 3.42), (5.3, 2.2, 3.42)]):   # a second run round the stage corner and along the hatch wall, where the player's camera looks
        for p, q in zip(map(Vector, pts0), map(Vector, pts0[1:])):
            n = max(8, int((q - p).length / .13)); pts = [p.lerp(q, t / n) + Vector((0, 0, -.3 * (1 - (2 * t / n - 1) ** 2))) for t in range(n + 1)]; fs.tube(pts, .006, cab, 5)
            for t in range(1, n, 3): c = pts[t]; fs.cyl(c, c + Vector((0, 0, -.05)), .014, cap, 8); fs.lathe([(0, 0), (.013, -.004), (.022, -.03), (.026, -.05), (.02, -.07), (0, -.078)], bulb, 12, Matrix.Translation(c + Vector((0, 0, -.05))))
            lg(point(pts[n // 2] + Vector((-.15, -.1, -.15)), 5, kelvin(3200), .12), 'a')
    fs.obj('festoon')
    # jackets on chairs, a cable run under gaffer, crowd light for the big moments
    def jacket(nm, col):
        b = MB(); m = worn('jk_' + nm, col, .8, bump=.35, bsc=70, var=.2); f = lambda u, v: ((u - .5) * (.5 + .05 * math.sin(v * 9)) , .27 + (.05 + .018 * math.sin(u * 14 + v * 4)) * math.copysign(1, v - .42) * min(1, abs(v - .42) * 9), .86 - abs(v - .42) * .82 + .02 * math.sin(u * 7) - .05 * (2 * u - 1) ** 2); b.grid(f, 26, 30, m); return b.mesh('jacket_' + nm)
    jk = [jacket('blk', (.02, .02, .024)), jacket('red', (.28, .02, .02)), jacket('grn', (.03, .07, .045))]
    chairs = [o for o in sc.objects if o.data and o.data.name in ('navy', 'grey', 'silver') and abs(o.location.y) < 9]; [inst(jk[i % 3], o.location, o.rotation_euler, 1.1) for i, o in enumerate(random.Random(3).sample(chairs, min(9, len(chairs))))]
    cb = MB(); cb.tube([(5.1 - .1 * math.sin(t * .7), 8.6 - t * .42, .012) for t in range(24)], .009, BLKPL(), 6); [cb.box((5.1 - .1 * math.sin(t * .7), 8.6 - t * .42, .014), (.24, .06, .012), gf, rot=(0, 0, .1 * t), bev=.003) for t in range(1, 24, 4)]; cb.obj('cable')
    for sx in (-1, 1): lg(area((sx * 2.2, -3, 4.3), (sx * 3.6, -2.6, 0), 22, (1, .86, .7), 1, 8, 'crowdlight'), 'b')
    lg(area((0, 4.6, 4.2), (0, 9.4, 1.6), 18, (1, .9, .78), 6, .3, 'stageflash'), 'b')
    # the light on the player at the oche (board 2), as the game repeats it: camera looks along the board row
    P0 = Vector((BX[1], OCHE - .05, 0))
    if fig == 'walk': rig(Vector((.35, -2.6, 0)), Vector((0, 1, 0)), -42, kelvin(4000), (.5, .68, 1), (.9, .95, 1), E=17, el=14, bounce=(1, .62, .34))
    else: rig(P0, _d, -45, kelvin(4600), (.5, .68, 1), (.9, .95, 1), bounce=(1, .62, .34))
    if fig: hero(C, P0 if fig != 'walk' else Vector((.35, -2.6, 0)), PZ if fig != 'walk' else 0, white=fig == 'white')
    return dict(P0=P0, P={p.key: p for p in P}, C=C)

PC = 18      # pane camera heading, degrees from +x toward the stage
_d = Vector((math.cos(math.radians(PC)), math.sin(math.radians(PC)), 0)); _P = Vector((BX[1], OCHE - .05, 0)); PZ = math.radians(PC) - math.pi / 2 - .45
SHOTS = {
    'walk': dict(size=(1290, 2293), cam=dict(loc=(.9, -6.4, 1.05), rot=(math.pi / 2 + math.radians(4), 0, math.radians(6)), lens_v=58.7, shift=(0, 0), focus=12, fstop=1.6), kb=420, haze=.014, lift=[(.578, .353, .25, .024, 2.3), (.115, .427, .08, .045, 1.5)]),
    'oche': dict(size=(1290, 2293), cam=dict(loc=(-6.45, 6.0, 1.62), rot=(math.pi / 2, 0, math.radians(-90 + 12)), lens_v=74, shift=(0, -.12), focus=3.4, fstop=2.0), kb=420, haze=.014, hide=['wallL']),
    'pane': dict(size=(1290, 1130), cam=dict(loc=_P - _d * 2.9 + Vector((0, 0, 1.36)), rot=(math.pi / 2, 0, math.radians(PC - 90)), lens_v=28, focus=2.9, fstop=1.7), kb=420, clear=True, heal=[(.068, .56, .86, .085, .15, .70, .78)], haze=.014, dark=(.5, .42, .2, .34, .35)),
    'card': dict(size=(1290, 726), cam=dict(loc=(-3.9, -3.6, 2.45), tgt=(.75, 8.0, 1.95), lens_v=44), kb=160, exposure=1.05, haze=.012)}
ENVROT = math.radians(PC - 90)
META = dict(exposure=.9, haze_col=(.0004, .0004, .0005), black=(.0095, .0070, .0052), gain=(.98, 1, 1.03), sat=1.08)
JSON = dict(groups=dict(a=dict(name='lamps', rate=.35), b=dict(name='crowd', rate=1.2)), haze=.02, shadow=dict(color=[.03,.018,.01], opacity=.55))

def fg(put):
    """the blurred things right in front of the lens: two half-finished pints on the scorer's table"""
    t = MB(); t.box((0, 0, -.012), (.42, .34, .024), paper(), bev=.004); put(t.mesh('fgtable'), -.27, -.232, .84, 1, .25); put(pint(.62, 'fgp1'), -.165, -.225, .80, 1.12, 0); put(pint(.3, 'fgp2'), -.24, -.225, .93, 1.12, 0)
    b = MB(); m = worn('dbar', (.5, .5, .52), .3, 1); b.cyl((-.05, 0, .008), (.04, .03, .008), .0035, m, 10); b.cyl((.04, .03, .008), (.09, .047, .008), .002, m, 8); put(b.mesh('fgd'), -.13, -.2, .72, 1.1, .5)

def fgwalk(put, P, C):
    put(P['tmatt'].bake(C, ('idle', 60), ('clap', 6), name='fgw1'), .47, -1.5, .98, 1.72, math.pi + .35)
