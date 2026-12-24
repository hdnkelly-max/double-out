"""Bigger and odder props: food, fish, boats, animals, furniture, machines, clothes on the floor."""
from props import *
import props as Q_

# ------------------------------------------------------------------ food
def plate(W, x, y, z, r=.15, col='#ece8de'): n = 'pl_' + col[1:]; simple(n, col, .12, coat=.7, bump=.05); W.lathe(n, [(0, .004), (r * .6, .004), (r * .66, .008), (r * .96, .022), (r, .024), (r * .99, .027), (r * .94, .026), (r * .64, .012), (r * .58, .009), (0, .009)], (x, y, z), seg=72)
def food(name, a, b, rough=.55, sc=40., bump=1., coat=0., sss=.15, dist=.004):
    """a mottled edible surface"""
    if name in MATS: return name
    m = Mat(name); P = m.pos(); n = m.noise(P, sc, 6., .65); n2 = m.noise(P, sc * 6, 4., .6); c = m.mix(m.rng(n, .35, .65), lin(a), lin(b)); c = m.mix(m.math('MULTIPLY', m.rng(n2, .55, .7), .5), c, lin(a, .45)); m.pbr(Base_Color=c, Roughness=rough, Coat_Weight=coat, Coat_Roughness=.15, Subsurface_Weight=sss, Subsurface_Scale=.006, Subsurface_Radius=(1., .5, .25), Normal=m.bump(m.math('ADD', m.math('MULTIPLY', n, 1.), m.math('MULTIPLY', n2, .5)), dist, bump)); MATS[name] = m.m; return name
def lumpy(W, m, c, r, seed=1, amp=.18, sc=(1, 1, 1), seg=48, rot=(0, 0, 0), fr=2.2):
    from mathutils import noise as N
    o = V3((seed * 7.3, seed * 3.1, seed * 1.7))
    def f(u, v): d = V3((math.sin(pi * v) * math.cos(2 * pi * u), math.sin(pi * v) * math.sin(2 * pi * u), -math.cos(pi * v))); k = r * (1 + amp * N.fractal(d * fr + o, 1., 2., 4)); return (d.x * k * sc[0], d.y * k * sc[1], d.z * k * sc[2])
    with W.at(*c, rot[2], rot[0], rot[1]): W.grid(m, f, seg + 1, seg // 2 + 1)
def chips(W, pts, m='chip', seed=2, L=.075):
    food(m, '#e8a83a', '#c9782a', .5, 60., .8, dist=.002); r = random.Random(seed)
    for x, y, z in pts: s = r.uniform(.7, 1.25); W.box(m, (L * s, .013, .013), (x, y, z), (r.uniform(-.4, .4), r.uniform(-.5, .5), r.uniform(0, 3.1)), r=.003, seg=3)
def pie(W, x, y, z, bite=True, r=.075):
    food('crust', '#d8943c', '#a35a1c', .42, 28., 1., coat=.25); food('mince', '#4a2010', '#2a1008', .3, 70., 1.4, coat=.5); metal('foil', '#cfd1d4', .25, '#8a8a8c', .1)
    with W.at(x, y, z):
        R = lambda a: 1. if not bite else 1. - .52 * math.exp(-((math.sin((a - 4.55) / 2)) ** 2) / .055) - .03 * math.sin(a * 17) * math.exp(-((math.sin((a - 4.55) / 2)) ** 2) / .06)
        W.grid('foil', lambda u, v: ((r * .80 + r * .22 * v) * math.cos(2 * pi * u) * (1 + .012 * math.sin(2 * pi * u * 36) * v), (r * .80 + r * .22 * v) * math.sin(2 * pi * u) * (1 + .012 * math.sin(2 * pi * u * 36) * v), .034 * v), 145, 6)
        top = lambda u, v: (lambda a, q: (r * 1.03 * q * R(a) * math.cos(a), r * 1.03 * q * R(a) * math.sin(a), .038 + .022 * (1 - (q * .99) ** 3) + .0016 * math.sin(a * 9 + q * 12) + (.003 * math.sin(a * 26) if q > .86 else 0)))(2 * pi * u, v); W.grid('crust', top, 121, 18); W.grid('crust', lambda u, v: (lambda a: (r * 1.03 * R(a) * (1 - .10 * v) * math.cos(a), r * 1.03 * R(a) * (1 - .10 * v) * math.sin(a), .040 * (1 - v) + .004 * v))(2 * pi * u), 121, 5)
        if bite: [lumpy(W, 'mince', (r * .55 * math.cos(a) * .9, -r * .55 + r * .1 * math.sin(a * 5), .022 + .008 * math.sin(a * 3)), .016, i, .35) for i, a in enumerate(np.linspace(0, pi, 9))]; [lumpy(W, 'mince', (W.jit(.07), -r * 1.15 + W.jit(.03), .004), .006, i + 20, .4) for i in range(5)]
def roast(W, x, y, z):
    plate(W, x, y, z, .16); food('beef', '#7a2418', '#48130c', .35, 45., .8, coat=.4); food('beefpink', '#b8483c', '#8a2a22', .4, 90., .6, coat=.4); food('kumara', '#d9782a', '#a4501a', .5, 50., .9, coat=.2); food('spud', '#d9a656', '#b87a30', .5, 50., .9, coat=.2); food('york', '#c98436', '#8e4c18', .6, 30., 1.2); simple('pea', '#4f8f2a', .35, coat=.4, sss=.2); beer('gravy_', '#2a1006'); simple('gravy', '#2a1207', .08, coat=1., bump=.1); r = random.Random(4)
    with W.at(x, y, z + .010):
        for i in range(5): W.lathe('beef', [(0, 0), (.044, 0), (.047, .004), (.047, .012), (.044, .016), (0, .016)], (-.055 + i * .019, -.018 - i * .004, .035 + i * .002), (1.0, .25 + i * .06, 0), 40, sx=1.25); W.lathe('beefpink', [(0, .0166), (.036, .0164)], (-.055 + i * .019, -.018 - i * .004, .035 + i * .002), (1.0, .25 + i * .06, 0), 40, sx=1.25)
        for i, (a, b, m) in enumerate(((.05, .05, 'kumara'), (.085, .03, 'spud'), (.02, .075, 'spud'), (-.03, .07, 'kumara'), (.10, -.005, 'kumara'), (.055, .015, 'spud'))): lumpy(W, m, (a, b, .022), .024, i, .22, (1.2, .9, .85), 32)
        for i in range(60): a, q = r.uniform(0, 6.28), .036 * r.random() ** .5; ball(W, 'pea', (.07 + math.cos(a) * q, -.065 + math.sin(a) * q, .008 + .010 * r.random()), .0058, 10)
        W.lathe('york', [(0, .012), (.022, .014), (.036, .034), (.044, .056), (.040, .060), (.030, .050), (.026, .030), (0, .026)], (-.085, .055, .005), seg=36); W.grid('gravy', lambda u, v: (-.01 + (.075 + .015 * math.sin(6 * pi * u)) * v * math.cos(2 * pi * u) * 1.2, -.05 + (.045 + .008 * math.sin(4 * pi * u + 1)) * v * math.sin(2 * pi * u), .0035 + .003 * (1 - v ** 6)), 61, 8)
def fishchips(W, x, y, z):
    food('batter', '#e2a23a', '#b86a1c', .45, 36., 1.3, coat=.2, dist=.006); simple('wrap', '#e6dfce', .8, bump=.6, bs=60.); simple('lemon', '#e9c42a', .35, coat=.4, bs=400.); simple('lemonin', '#f0dc7a', .25, coat=.6)
    with W.at(x, y, z):
        from mathutils import noise as N
        W.grid('wrap', lambda u, v: (lambda a, b: (a * .30, b * .24, .012 + .085 * max(abs(a), abs(b)) ** 3 + .018 * N.noise(V3((a * 5, b * 5, 2))) * (.4 + max(abs(a), abs(b)))))(2 * u - 1, 2 * v - 1), 90, 90)
        r = random.Random(3); chips(W, [(r.gauss(.0, .085), r.gauss(-.01, .055), .024 + .040 * r.random()) for _ in range(95)])
        for i, (a, b, rz) in enumerate(((-.03, .01, .35), (.05, .055, -.12))): lumpy(W, 'batter', (a, b, .078 + .018 * i), .060, i + 3, .30, (2.15, .72, .45), 72, (0, 0, rz), 2.6)
        with W.at(.145, -.085, .062, .5, .5): W.grid('lemon', lambda u, v: (.034 * math.cos(pi * u), .022 * math.sin(pi * v) * math.sin(pi * u) * 1.1, -.030 * math.cos(pi * v) * math.sin(pi * u) * .0 + .026 * (v - .5) * 2 * math.sin(pi * u)), 20, 12); W.lathe('lemonin', [(0, 0), (.032, 0)], (0, -.0, 0), (pi / 2, 0, 0), 30)
def kebab(W, M, s=1.):
    food('pita', '#e2c48c', '#c49a58', .7, 45., .6); simple('lett', '#6f9a3a', .4, sss=.3); simple('tom', '#b8231c', .2, coat=.6); food('meat', '#7a4420', '#4a2410', .5, 60., 1.); metal('foil', '#cfd1d4', .22, '#8a8a8c', .1)
    if 'foilc' not in MATS: m = Mat('foilc'); m.pbr(Base_Color=lin('#d4d6d9'), Metallic=1., Roughness=.24, Normal=m.bump(m.voro(m.pos(), 70.), .006, .9)); MATS['foilc'] = m.m
    with W.m4(M @ Matrix.Scale(s, 4)):
        W.lathe('foilc', [(0, -.10), (.034, -.095), (.040, -.04), (.043, .02), (.046, .028), (.040, .03)], seg=36); W.lathe('pita', [(.036, .0), (.039, .05), (.041, .10), (.037, .102), (.034, .06)], seg=36); r = random.Random(2)
        for i in range(34): a = r.uniform(0, 6.28); q = .032 * r.random() ** .5; m = r.choice(['lett', 'lett', 'tom', 'meat', 'meat']); W.grid(m, lambda u, v: (q * math.cos(a) + (u - .5) * .03, q * math.sin(a) + (v - .5) * .02, .098 + .012 * math.sin(u * 6 + i) + .012 * r.random() * 0 + .003 * (i % 5)), 6, 5)

# ------------------------------------------------------------------ fish
def fish(W, M, kind='snapper', L=.5):
    """nose to -x... built nose at +x, belly down, then placed by M"""
    if 'fs_' + kind not in MATS:
        m = Mat('fs_' + kind); P = m.gp(); z = m.xyz(P, 2); x = m.xyz(P, 0); sc = m.voro(m.scale(P, (84., 24., 104.)), 1.); n = m.noise(P, 16., 4.)
        if kind == 'snapper': c = m.ramp(m.math('ADD', m.math('MULTIPLY', z, 2.6), .5), (.10, lin('#f2e9e4')), (.40, lin('#ecc0b4')), (.64, lin('#dc8474')), (.92, lin('#b0483c'))); sp = m.rng(m.voro(m.scale(P, (1., .3, 1.)), 24.), .10, .15, 1., 0.); c = m.mix(m.math('MULTIPLY', sp, m.rng(z, .0, .06)), c, lin('#5a8cc8'))
        else: st = m.math('ABSOLUTE', m.math('SUBTRACT', z, .022)); c = m.ramp(m.math('ADD', m.math('MULTIPLY', z, 3.4), .5), (.15, lin('#eef0ec')), (.45, lin('#c9d4d4')), (.60, lin('#3f6f7c')), (.85, lin('#123c4a'))); c = m.mix(m.rng(st, .016, .008), c, lin('#d9a91c'))
        c = m.mix(m.rng(sc, .2, .6), c, m.mix(1., c, (.62, .62, .62, 1), 'MULTIPLY')); m.pbr(Base_Color=c, Roughness=m.rng(n, .3, .7, .10, .26), Metallic=.35, Coat_Weight=.9, Coat_Roughness=.06, Normal=m.bump(sc, .0025, .55)); MATS['fs_' + kind] = m.m
    fin = 'fin_' + kind; leaf(fin, '#c04a3c' if kind == 'snapper' else '#d6a81a', '#8e2a22' if kind == 'snapper' else '#b8860e'); simple('eyey', '#d9c24a', .1, coat=1.); simple('eyek', '#050505', .05, coat=1.)
    hb, ht, wd = ((.160, .205, .070) if kind == 'snapper' else (.115, .120, .085)); pk = .62 if kind == 'snapper' else .56
    prof = lambda t: (math.sin(pi * min(1, t ** .62 if kind == 'snapper' else t ** .72)) ** .78 * (1 - t) ** (.10) + .16 * t ** 5) * 1.0
    with W.m4(M @ Matrix.Scale(L, 4)):
        def b(u, v):
            t = v; x = .5 - .86 * t; k = max(.004, prof(t)); a = 2 * pi * u; zc = math.sin(a); return (x, wd * k * math.cos(a) * (abs(math.cos(a)) ** .12 if abs(math.cos(a)) > 1e-3 else 0), (ht if zc > 0 else hb) * k * zc * 1.0)
        W.grid('fs_' + kind, b, 49, 60, flip=True)
        def ray(P0, P1, H0, H1, dr, n=16):   # fin as a pleated sheet between a base line and an edge
            W.grid(fin, lambda u, v: tuple((V3(P0).lerp(V3(P1), u) + (V3(H0).lerp(V3(H1), u)) * v * (1 + (.10 * (int(u * n) % 2) if v > .9 else 0)) + V3((0, .006 * math.sin(u * n * pi) * (1 - v * .3), 0)))[:]), n * 4 + 1, 6)
        if kind == 'snapper': ray((.18, 0, .205), (-.24, 0, .085), (-.05, 0, .10), (-.06, 0, .045), 0, 12); ray((-.02, 0, -.145), (-.22, 0, -.072), (-.05, 0, -.075), (-.06, 0, -.03), 0, 8); W.grid(fin, lambda u, v: (-.34 - .20 * v * (.55 + .9 * abs(2 * u - 1)), .004 * math.sin(u * 60), (2 * u - 1) * (.03 + .165 * v)), 41, 6)
        else: ray((.10, 0, .108), (-.28, 0, .04), (-.05, 0, .055), (-.05, 0, .016), 0, 14); ray((-.05, 0, -.10), (-.28, 0, -.042), (-.05, 0, -.055), (-.05, 0, -.016), 0, 10); W.grid(fin, lambda u, v: (-.34 - .22 * v * (.35 + 1.2 * abs(2 * u - 1)), .003 * math.sin(u * 60), (2 * u - 1) * (.022 + .19 * v)), 41, 6)
        for g in (-1, 1):
            W.grid(fin, lambda u, v: (.20 - .16 * v, g * (wd * .92 + .05 * v), -.03 + (u - .55) * (.02 + .11 * v)), 21, 6); ex, ez = (.355, .045) if kind == 'snapper' else (.385, .018); yy = wd * prof((.5 - ex) / .86) * .92; ball(W, 'eyey', (ex, g * yy * .93, ez), .022 if kind == 'snapper' else .016, 20, (1, .5, 1)); ball(W, 'eyek', (ex + .001, g * (yy * .93 + .0068 * (1.6 if kind == 'snapper' else 1.1)), ez), .0125 if kind == 'snapper' else .009, 16, (1, .45, 1))
            W.tube('gillk' if simple('gillk', '#5c1a16' if kind == 'snapper' else '#3c5058', .4) or 1 else '', [(.235 - .035 * math.cos(t), g * wd * prof(.31) * (.97 - .10 * abs(math.sin(t))) * 1.02, .115 * math.sin(t) * (ht + hb) / .38) for t in np.linspace(-1.1, 1.1, 14)], .0025, 5)

def kayak(W, x, y, z, rz=0., col='#9ccf2a', L=3.0, roll=0., pitch=0., seat=True):
    n = 'ky_' + col[1:]; simple(n, col, .30, coat=.5, var=.25, bump=.25, bs=200.); simple('blk_paint', '#0d0c0b', .45, bump=.5)
    with W.at(x, y, z, rz, pitch, roll):
        hw = lambda t: .37 * max(0, 1 - abs(2 * t - 1) ** 2.6) ** .75; rk = lambda t: .16 * abs(2 * t - 1) ** 3.2      # x along the boat, bow at +x
        W.grid(n, lambda u, v: ((u - .5) * L, hw(u) * math.cos(pi * v), rk(u) - .17 * math.sin(pi * v) ** .7 * (1 - .5 * abs(2 * u - 1) ** 3)), 90, 24, flip=True)
        W.grid(n, lambda u, v: ((u - .5) * L, hw(u) * (2 * v - 1), rk(u) + .055 * (1 - (2 * v - 1) ** 2) * (1 if abs(u - .5) > .19 else 0 if abs(u - .5) < .15 else (abs(u - .5) - .15) / .04) - .10 * (1 - abs(2 * v - 1) ** 6) * max(0, 1 - (abs(u - .5) / .175) ** 6)), 120, 30)
        W.tube(n, [((u - .5) * L, hw(u), rk(u) + .004) for u in np.linspace(.004, .996, 60)] + [((u - .5) * L, -hw(u), rk(u) + .004) for u in np.linspace(.996, .004, 60)], .014, 10, True); 
        for s in (.36, -.36): W.lathe('blk_paint', [(0, .03), (.10, .03), (.112, .02), (.115, 0)], (s * L, 0, rk(.5 + s) + .035), seg=40)
        for g in (-1, 1): W.tube('blk_paint', [(.62 + .02, g * .16, .075), (.80, g * .10, .085), (.98, g * .16, .085), (1.05, -g * .02, .10)], .004, 5)
        if seat: W.grid('blk_paint', lambda u, v: (-.38 - .16 * v, (u - .5) * .44, -.04 + .34 * v), 12, 10); W.grid('blk_paint', lambda u, v: (-.38 - .03 - .16 * v, (u - .5) * .44, -.04 + .34 * v), 12, 10, True)
def paddle(W, a, b, col='#9ccf2a'):
    n = 'ky_' + col[1:]; simple(n, col, .30, coat=.5); A, B = V3(a), V3(b); d = (B - A).normalized(); W.tube('blk_paint', [A, B], .014, 12); s = d.cross(V3((0, 1, .2))).normalized(); m = d.cross(s)
    for e, g in ((A, -1), (B, 1)): W.grid(n, lambda u, v: tuple((e + d * g * (.44 * v - .02) + s * (u - .5) * .20 * math.sin(pi * min(1, v * .75 + .15)) ** .6 + m * .02 * (2 * u - 1) ** 2)[:]), 12, 20); W.grid(n, lambda u, v: tuple((e + d * g * (.44 * v - .02) + s * (u - .5) * .20 * math.sin(pi * min(1, v * .75 + .15)) ** .6 + m * (.02 * (2 * u - 1) ** 2 - .008))[:]), 12, 20, True)
def fishrod(W, a, d, L=1.9, bend=.5, to=None, reel=True):
    """rod from the grip a along d, tip pulled toward `to` with a line to it"""
    simple('rodb', '#101216', .2, coat=.8, bump=0.); simple('cork', '#b98a58', .8, bump=.6); emit('line', (.8, .85, .9), .0, .35); A, D = V3(a), V3(d).normalized(); g = (V3(to) - (A + D * L)).normalized() if to is not None else V3((0, 0, -1)); P = [A + D * L * t + g * bend * L * .5 * t ** 2.6 for t in np.linspace(0, 1, 24)]; W.tube('rodb', P, [.0085 * (1 - .8 * t) for t in np.linspace(0, 1, 24)], 8); W.tube('cork', [A - D * .22, A - D * .20, A + D * .16, A + D * .18], [.010, .015, .013, .009], 14)
    for i in (6, 10, 14, 17, 20, 23): W.tube('chrome', [(P[i] + g * .012 + V3((.008 * math.cos(t), 0, .008 * math.sin(t))))[:] for t in np.linspace(0, 2 * pi, 13)[:-1]], .0012, 4, True)
    if reel: q = A + D * .07 + g * .045; R = D.rotation_difference(V3((1, 0, 0))); W.m4; M = Matrix.Translation(q); W.st.append(W.st[-1] @ M); W.lathe('chrome', [(0, -.025), (.030, -.025), (.032, -.018), (.024, -.012), (.024, .012), (.032, .018), (.030, .025), (0, .025)], (0, 0, 0), (pi / 2, 0, 0), 32); W.tube('chrome', [(0, -.03, 0), (.045, -.035, 0), (.045, -.06, 0)], .005, 8); W.st.pop()
    if to is not None: W.tube('line', [P[-1][:], to], .0011, 4)
    return P

# ------------------------------------------------------------------ animals (hair curves on a metaball body)
def dog(x, y, z, rz=0., s=1., pose='sit', col='#c99a5a', col2='#f1e6cf', col3='#7a4a22', look=0., mouth=False, L=.030, n=52000, sleepy=False):
    """scruffy terrier, faces -y"""
    simple('dogskin', '#6a4a30', .8); simple('nose', '#0a0908', .2, coat=.8, bs=600.); simple('dogeye', '#140a04', .03, coat=1., bump=0.); simple('tongue', '#d8616a', .3, coat=.5, sss=.3); R = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Scale(s, 4)
    if pose == 'sit': E = [(0, .10, .13, .17), (0, .06, .22, .16), (0, 0, .30, .145), (0, -.03, .36, .11), (.08, .12, .07, .10), (-.08, .12, .07, .10), (.055, -.04, .20, .055), (-.055, -.04, .20, .055), (.058, -.06, .12, .045), (-.058, -.06, .12, .045), (.06, -.07, .04, .045), (-.06, -.07, .04, .045), (.06, -.095, .02, .045), (-.06, -.095, .02, .045), (.10, .0, .03, .05), (-.10, .0, .03, .05), (0, .24, .06, .04), (.02, .30, .08, .035), (.04, .34, .11, .03)]; hc = V3((0, -.05, .47))
    elif pose == 'stand': E = [(0, .0, .30, .13), (0, .10, .30, .14), (0, .20, .30, .13), (0, .28, .31, .11), (0, -.06, .35, .11)] + [(g * .07, yy, zz, .05) for g in (-1, 1) for yy in (-.01, .26) for zz in (.20, .13, .06, .02)] + [(0, .37, .38, .04), (0, .41, .44, .035), (0, .42, .50, .03)]; hc = V3((0, -.17, .46))
    else: E = [(0, .0, .09, .13), (0, .12, .09, .14), (0, .24, .08, .13), (0, .34, .06, .08), (.09, -.10, .03, .05), (-.09, -.10, .03, .05), (.09, -.18, .025, .045), (-.09, -.18, .025, .045), (.13, .2, .04, .07), (-.13, .2, .04, .07), (.06, .42, .03, .04)]; hc = V3((0, -.16, .20 if not sleepy else .09))
    lk = math.radians(look); hx_ = lambda a, b, c: tuple(hc + V3((a * math.cos(lk) - b * math.sin(lk), a * math.sin(lk) + b * math.cos(lk), c))); H = [(*hx_(0, 0, 0), .115), (*hx_(0, -.03, .02), .10), (*hx_(0, -.09, -.025), .070), (*hx_(0, -.13, -.03), .055), (*hx_(0, -.10, -.06), .045), (*hx_(0, .02, -.06), .09)]
    ob = blob('dogskin', E + H, .016, 'dog', .55); ob.matrix_world = R; hw = np.array(R.to_3x3()); T = np.array(R.translation); from mathutils import noise as N
    P, nn = surf_points(ob, n); pt = np.array([N.noise(V3((p[0] * 6 + 3, p[1] * 5, p[2] * 6))) for p in P]); face = np.linalg.norm(P - np.array(hx_(0, -.10, -.02)), axis=1) < .085; m1 = (pt > .08) & ~face; hd = np.linalg.norm(P - np.array(hc), axis=1) < .16; lk_ = lambda q: (q @ hw.T + T, nn[...] )
    for k, (sel, c, c2, ln) in enumerate(((m1, col3, col, L), (~m1 & ~face, col, col2, L), (face, col2, col, L * .95))):
        if sel.sum(): d = np.array(hw) / s; fur('dog%d' % k, c, P[sel] @ hw.T + T, nn[sel] @ d.T, ln * s, 6, .55, .00075 * s, .55, (0, .25, -.35), c2, .5, 3 + k)
    W = World(5); eyes = []
    with W.m4(R):
        for g in (-1, 1):
            if not sleepy: ball(W, 'dogeye', hx_(g * .043, -.088, .030), .0165, 18)
            ea = hx_(g * .085, .015, .075); et = hx_(g * .135, -.03, .035 if pose != 'stand' else .09); W.grid('dogskin', lambda u, v: tuple((V3(ea).lerp(V3(et), v) + V3((0, (u - .5) * .085 * (1 - v * .75), .02 * math.sin(pi * v))))[:]), 10, 10)
        ball(W, 'nose', hx_(0, -.182, -.012), .023, 20, (1.15, .8, .85))
        if mouth: W.grid('tongue', lambda u, v: hx_((u - .5) * .046 * (1 - .25 * v), -.135 - .045 * v, -.062 - .055 * v * v - .004 * math.cos(pi * (u - .5) * 2)), 10, 12); W.grid('tongue', lambda u, v: hx_((u - .5) * .046 * (1 - .25 * v), -.133 - .045 * v, -.066 - .055 * v * v), 10, 12, True)
    for o in W.build().values():
        if o.name.startswith('V_dogskin'):
            q, m_ = surf_points(o, 5000, 7); fur('ears', col3, q, m_, L * s * 1.1, 6, .8, .00075 * s, .4, (0, 0, -.7), col, .5, 9)
    return ob
def bird(x, y, z, rz=0., s=1., kind='tui', look=0.):
    """tui (white throat tuft, blue-green gloss) or magpie; faces -y, perched"""
    if 'bird_' + kind not in MATS:
        m = Mat('bird_' + kind); P = m.pos(); lw = m.t.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .45; f = m.math('ADD', lw.outputs['Facing'], m.math('MULTIPLY', m.math('SUBTRACT', m.noise(P, 18., 4.), .5), .7)); v = m.voro(m.scale(P, (1., 1., .5)), 70.)
        c = m.ramp(f, (.15, lin('#0a1216')), (.38, lin('#0f3f4a')), (.55, lin('#12305c')), (.75, lin('#2a1840')), (.95, lin('#3a2a1a'))) if kind == 'tui' else m.mix(m.rng(m.xyz(m.gp(), 2), .02, .03), lin('#0c0d10'), lin('#0c0d10')); m.pbr(Base_Color=c, Roughness=.28, Metallic=.45 if kind == 'tui' else 0., Coat_Weight=.4, Normal=m.bump(v, .004, .8), Sheen_Weight=.2); MATS['bird_' + kind] = m.m
    simple('beak', '#16161a' if kind == 'tui' else '#b8bcc2', .3, coat=.4); simple('white_f', '#f2f0ea', .8); simple('dogeye', '#140a04', .03, coat=1., bump=0.); simple('legs', '#3a3026', .5)
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Scale(s, 4); b = 'bird_' + kind; ob = blob(b, [(0, .0, .10, .075), (0, .03, .085, .078), (0, .07, .065, .065), (0, .11, .045, .05), (0, .15, .03, .038), (0, -.035, .145, .058), (0, -.05, .18, .055), (0, -.055, .19, .05)], .007, 'bird', .5); ob.matrix_world = M; W = World(4); l = math.radians(look)
    with W.m4(M):
        for i in range(7): a = (i - 3) * .055; W.grid(b, lambda u, v: ((u - .5) * .030 + math.sin(a) * .24 * v, .10 + .24 * v * math.cos(a), .045 - .085 * v + .004 * math.cos((u - .5) * 3) - abs(i - 3) * .002), 5, 12)
        for g in (-1, 1):
            for i in range(9): t = i / 8; W.grid(b if not (kind == 'magpie' and i < 3) else 'white_f', lambda u, v: (g * (.066 + .010 * math.sin(pi * v) - .022 * v * v), -.02 + .03 * t + v * (.11 + .09 * t), .135 - .055 * t - v * (.075 + .015 * t) + (u - .5) * .026), 6, 12)
            W.tube('legs', [(g * .026, .02, .03), (g * .028, .0, .0), (g * .028, -.03, .001)], .0035, 6); [W.tube('legs', [(g * .028, .0, .002), (g * .028 + e, -.035, .001)], .003, 5) for e in (-.014, .014)]
        with W.at(0, -.06, .19, l):
            W.tube('beak', [(0, -.035, .0), (0, -.06, .0), (0, -.085, -.006), (0, -.105, -.018)] if kind == 'tui' else [(0, -.035, 0), (0, -.07, -.002), (0, -.10, -.010)], [.010, .0075, .0045, .0012] if kind == 'tui' else [.012, .008, .0015], 10); [ball(W, 'dogeye', (g * .034, -.026, .010), .0075, 14) for g in (-1, 1)]
            if kind == 'magpie': W.grid('white_f', lambda u, v: ((u - .5) * .085, .045 + .02 * math.sin(pi * u), .0 - .07 * v), 10, 8)
    W.build()
    if kind == 'tui':
        g = np.random.default_rng(3)
        for q in ((.013, -.095, .148), (-.013, -.095, .148)): d = g.normal(size=(900, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); c = np.array(M @ V3(q)); fur('tuft', '#ffffff', c + d * .006 * s, d, .024 * s, 5, .2, .0008 * s, .4, col2='#e8e8ee')
        q, m_ = surf_points(ob, 2600, 5, lambda Q: (Q[:, 2] > .13) & (Q[:, 1] < .0)); R = np.array(M.to_3x3()); fur('lace', '#b8c4c8', q @ R.T + np.array(M.translation), m_ @ R.T / s, .014 * s, 4, .5, .0004 * s, .3, (0, .3, -.8), '#6a8088')

# ------------------------------------------------------------------ furniture and rooms
def crate(W, x, y, z, m='#a8201f', rz=0., bottles=True):
    n = 'cr_' + m[1:]; simple(n, m, .5, bump=.4); glass('bt_brown', '#3a1605', .01, 1.5)
    with W.at(x, y, z, rz):
        for sx in (-1, 1): W.box(n, (.012, .28, .20), (sx * .19, 0, .11), r=.004); [W.box(n, (.02, .29, .025), (sx * .19, 0, h), r=.005) for h in (.02, .20)]
        for sy in (-1, 1): W.box(n, (.38, .012, .12), (0, sy * .14, .07), r=.004); [W.box(n, (.39, .02, .025), (0, sy * .14, h), r=.005) for h in (.02, .13, .20)]
        W.box(n, (.38, .28, .012), (0, 0, .01), r=.003)
        if bottles: [bottle(W, -.13 + i * .085, -.085 + j * .085, .015, 'wine', 'bt_brown', 'lb_cream', .78) for i in range(4) for j in range(3)]
def esky(W, x, y, z, rz=0., col='#1f4f96', s=1.):
    n = 'es_' + col[1:]; simple(n, col, .4, bump=.2, coat=.2); simple('es_w', '#e8e6de', .45, bump=.2, coat=.2)
    with W.at(x, y, z, rz, 0, 0, s): W.box(n, (.50, .32, .28), (0, 0, .14), r=.03, seg=4); W.box('es_w', (.53, .35, .075), (0, 0, .315), r=.025, seg=4); W.tube('es_w', [(-.26, 0, .24), (-.29, -.0, .30), (-.29, 0, .40), (.29, 0, .40), (.29, 0, .30), (.26, 0, .24)], .012, 10); W.box('es_w', (.06, .02, .05), (0, -.17, .27), r=.006)
def couch(W, x, y, rz=0., w=1.7, col='#5a5a2e', leather=False):
    n = 'co_' + col[1:]; (vinyl if leather else cloth)(n, col)
    with W.at(x, y, 0, rz):
        k = max(1, round(w / .75)); sw = (w - .4) / k; puff = lambda sx, sy, sz, c, rot=(0, 0, 0): W.box(n, (sx, sy, sz), c, rot, r=min(sx, sy, sz) * .42, seg=5)
        W.box(n, (w, .85, .28), (0, 0, .20), r=.05, seg=4); [puff(sw - .01, .66, .19, ((i - (k - 1) / 2) * sw, -.08, .42)) for i in range(k)]; [puff(sw - .01, .24, .52, ((i - (k - 1) / 2) * sw, .28, .72), (-.16, 0, 0)) for i in range(k)]; [puff(.22, .86, .40, (g * (w / 2 - .10), 0, .45)) for g in (-1, 1)]; W.box(n, (w, .16, .62), (0, .40, .50), r=.06, seg=4)
def armchair(W, x, y, rz=0., col='#3a120c', s=1.):
    """buttoned leather wing chair"""
    n = 'ac_' + col[1:]; vinyl(n, col, .28); metal('brass', '#b8863b', .2); from math import cos, sin
    with W.at(x, y, 0, rz, 0, 0, s):
        def bk(u, v): a = (u - .5) * 2; d = .018 * max(0, cos(u * pi * 10)) * max(0, cos(v * pi * 7)); return (a * (.36 + .03 * v), .26 - .12 * abs(a) ** 4 + d, .42 + .78 * v)
        W.grid(n, bk, 60, 50); W.box(n, (.76, .10, .80), (0, .32, .82), r=.05, seg=4); W.box(n, (.62, .60, .20), (0, -.04, .40), r=.08, seg=5); W.box(n, (.78, .72, .22), (0, 0, .24), r=.04, seg=4)
        for g in (-1, 1): W.box(n, (.13, .72, .34), (g * .37, -.02, .46), r=.06, seg=5); W.tube(n, [(g * .37, -.38, .64), (g * .38, 0, .66), (g * .37, .30, .72)], [.075, .08, .07], 16); W.box(n, (.12, .26, .5), (g * .38, .22, .98), (0, 0, g * .2), r=.05, seg=4); [W.lathe('brass', [(.007, 0), (.004, .004), (0, .005)], (g * .37 + .05 * cos(t), -.386, .60 + .07 * sin(t)), (pi / 2, 0, 0), 8) for t in np.linspace(-3.4, .3, 9)]; W.lathe('wd_dark', [(.02, 0), (.035, .03), (.03, .13), (0, .13)], (g * .32, -.28, 0), seg=16)
def weatherboard(W, x0, x1, z0, z1, y=0., m='wb_white', bh=.15):
    for i in range(int((z1 - z0) / bh) + 1): z = z0 + (i + .5) * bh; W.box(m, (x1 - x0, .024, bh + .02), ((x0 + x1) / 2, y - .004, min(z, z1)), (.10, 0, 0), r=.003, seg=2)
def corrugated(W, m, w, h, loc, rot=(0, 0, 0), p=.076, a=.009, vert=True):
    n = int(w / p * 8)
    with W.m4(W.L(loc, rot)): W.grid(m, lambda u, v: ((u - .5) * w, a * math.sin(2 * pi * u * w / p), (v - .5) * h), n, 3)
def rust(name='rust', a='#8a8f90', b='#8a3d16', amt=.5):
    if name in MATS: return name
    m = Mat(name); P = m.pos(); n = m.noise(P, 2.2, 8., .68); n2 = m.noise(m.scale(P, (14., 14., 1.5)), 1., 5.); r = m.rng(m.math('ADD', m.math('MULTIPLY', n, .7), m.math('MULTIPLY', n2, .3)), .62 - .25 * amt, .72 - .25 * amt); c = m.mix(r, m.mix(m.noise(P, 30., 4.), lin(a), lin(a, .55)), m.mix(m.noise(P, 40., 5.), lin(b), lin(b, .3))); m.pbr(Base_Color=c, Metallic=m.math('MULTIPLY', m.math('SUBTRACT', 1., r), .8), Roughness=m.rng(r, 0, 1, .42, .92), Normal=m.bump(m.math('MULTIPLY', r, m.noise(P, 90., 4.)), .002, .7)); MATS[name] = m.m; return name
def bucket_(W, x, y, z, m='galv', s=1., water=True):
    rust('galv', '#a9adb0', '#7a4a26', .18)
    if 'water_' not in MATS: q = Mat('water_'); q.pbr(Base_Color=(.75, .85, .86, 1), Roughness=.02, IOR=1.33, Transmission_Weight=.9, Normal=q.bump(q.n('TexWave', 1, {'wave_type': 'RINGS', 'rings_direction': 'Z'}, Vector=q.gp(), Scale=9., Distortion=.4), .003, .4)); MATS['water_'] = q.m
    with W.at(x, y, z, 0, 0, 0, s): W.lathe(m, [(0, .0), (.105, .0), (.108, .012), (.135, .26), (.142, .262), (.143, .27), (.137, .273), (.133, .266), (.104, .014), (0, .012)], seg=72); [W.lathe(m, [(.108 + .027 * h / .26 + .0005, h * 1.), (.108 + .027 * h / .26 + .004, h + .004), (.108 + .027 * h / .26 + .0015, h + .008)], seg=72) for h in (.05, .20)]; W.tube('chrome', [(-.145, 0, .235), (-.17, -.10, .16), (-.10, -.175, .10), (0, -.195, .085), (.10, -.175, .10), (.17, -.10, .16), (.145, 0, .235)], .004, 8)
    if water:
        with W.at(x, y, z, 0, 0, 0, s): W.lathe('water_', [(0, .205), (.1275, .205)], seg=60)
def suitcase(W, x, y, z, rz=0., h=.56, col='#17191d', s=1., handle=True):
    n = 'su_' + col[1:]; simple(n, col, .35, coat=.3, bump=.4, bs=400.)
    with W.at(x, y, z, rz, 0, 0, s): W.box(n, (.38, .23, h), (0, 0, h / 2 + .05), r=.045, seg=5); [W.box(n, (.02, .236, h - .1), (a, 0, h / 2 + .05), r=.008, seg=3) for a in (-.12, -.06, 0, .06, .12)]; [W.lathe('blk_paint', [(0, -.012), (.028, -.012), (.028, .012), (0, .012)], (a, b, .028), (0, pi / 2, 0), 20) for a in (-.14, .14) for b in (-.07, .07)]; handle and [W.tube('chrome', [(g * .07, .07, h + .04), (g * .07, .07, h + .42)], .007, 8) for g in (-1, 1)] and W.tube('blk_paint', [(-.08, .07, h + .42), (.08, .07, h + .42)], .014, 10)
def flightcase(W, x, y, z, w=.7, d=.5, h=.5, rz=0.):
    simple('fc_blk', '#121316', .45, bump=.5, bs=500.); metal('alu', '#c9ccd0', .22, '#77787a', .2)
    with W.at(x, y, z, rz):
        W.box('fc_blk', (w - .02, d - .02, h - .02), (0, 0, h / 2), r=.004); t = .022
        for a in (-1, 1):
            for b in (-1, 1): W.box('alu', (w, t, t), (0, a * (d - t) / 2, h / 2 + b * (h - t) / 2), r=.003); W.box('alu', (t, d, t), (a * (w - t) / 2, 0, h / 2 + b * (h - t) / 2), r=.003); W.box('alu', (t, t, h), (a * (w - t) / 2, b * (d - t) / 2, h / 2), r=.003); [ball(W, 'chrome', (a * (w / 2 - .008), b * (d / 2 - .008), h / 2 + c * (h / 2 - .008)), .022, 14) for c in (-1, 1)]
        W.box('alu', (w, .02, .03), (0, -d / 2 + .004, h * .72), r=.003); [W.box('chrome', (.06, .015, .06), (a * w * .28, -d / 2 - .002, h * .72), r=.006) for a in (-1, 1)]
def garment_tee(W, m, x, y, z, rz=0., s=1., ragged=False, collar=None):
    """a shirt hanging flat, front -y; origin at the collar"""
    simple('tee_in', '#050506', .95)
    with W.at(x, y, z, rz, 0, 0, s):
        def half(sd):
            def f(u, v):
                a = 2 * u - 1; w = .27 - .02 * math.sin(pi * v) + (.02 * v); X = a * w; dz = -.74 * v - (.10 * (abs(a) ** 1.3) * (1 - v) if 1 else 0); nk = .075 * max(0, 1 - (a / .30) ** 2) * (1 - v) ** 8 if abs(a) < .3 and sd < 0 else 0; fold = .020 * math.sin(a * 11 + v * 2.2) * v ** .7 + .010 * math.sin(a * 23 + 1.) * v; rg = (.02 * math.sin(a * 31) + .015 * math.sin(a * 67)) * (v > .97) if ragged else 0; return (X, sd * (.055 * (1 - a * a) ** .5 * (1 - .25 * v)) + fold, dz - nk + rg)
            return f
        W.grid(m, half(-1), 70, 70); W.grid(m, half(1), 50, 50, True)
        for g in (-1, 1): W.grid(m, lambda u, v: (lambda t: (g * (.24 + .19 * v), .050 * math.cos(t) - .01, -.09 - .22 * v - .085 * math.sin(t) * (1 - .1 * v) - .0 + .008 * math.sin(v * 9 + u * 6)))(2 * pi * u), 40, 16)
        c = collar or m; W.tube(c, [(.085 * math.cos(t), -.052 + .045 * math.sin(t) * .0 - (.01 if math.sin(t) < 0 else -.055), .012 - .085 * max(0, -math.sin(t)) - .004) for t in np.linspace(0, 2 * pi, 40)[:-1]], .013, 8, True)
def hanger(W, x, y, z, s=1.): W.tube('wd_bar', [(x - .20 * s, y, z - .085 * s), (x - .10 * s, y, z - .03 * s), (x, y, z), (x + .10 * s, y, z - .03 * s), (x + .20 * s, y, z - .085 * s)], .010 * s, 10); W.tube('chrome', [(x, y, z), (x, y, z + .05 * s), (x + .03 * s, y, z + .08 * s), (x + .02 * s, y, z + .12 * s), (x - .015 * s, y, z + .12 * s)], .0028 * s, 8)
def pile(W, m, x, y, z, w=.4, d=.3, h=.10, seed=1, rz=0.):
    """clothing dropped on the floor: a crumpled sheet"""
    from mathutils import noise as N
    def f(u, v):
        a, b = 2 * u - 1, 2 * v - 1; r = math.hypot(a, b) / 1.0; e = max(0, 1 - max(abs(a), abs(b)) ** 4); n = N.noise(V3((a * 1.6 + seed * 5, b * 1.6, seed))); q = N.noise(V3((a * 1.3 + seed, b * 1.3, seed * 2.))) * 2.2; fold = .5 + .5 * math.sin((a * math.cos(seed) + b * math.sin(seed)) * 9 + q * 3.); fold2 = .5 + .5 * math.sin((a * math.sin(seed * 2.) - b * math.cos(seed * 2.)) * 14 + q * 5.); return (a * w / 2 * (1 + .16 * n), b * d / 2 * (1 + .16 * N.noise(V3((a * 2, b * 2, seed * 3.)))), .004 + h * e * max(0, .30 + .55 * n + .36 * fold + .16 * fold2))
    with W.at(x, y, z, rz): W.grid(m, f, 110, 90)
def hang_sheet(W, m, x0, x1, y, z1, drop, folds=7, depth=.05, seed=1):
    """curtain"""
    p = seed * 1.7; W.grid(m, lambda u, v: (x0 + (x1 - x0) * u, y + depth * math.sin(u * folds * 2 * pi + p + .4 * math.sin(v * 3)) + depth * .3 * math.sin(u * folds * 5.1 * pi), z1 - drop * v), max(60, folds * 14), 20)
def tv(W, x, y, z, w, img_, rz=0., k=3., rx=0.):
    n = image('tv_' + img_[0], img_[1], 0., k); simple('blk_paint', '#0d0c0b', .45); h = w * img_[2]
    with W.at(x, y, z, rz, rx): W.box('blk_paint', (w + .03, .05, h + .03), (0, .028, 0), r=.008, seg=3); W.pic(n, w, h, (0, 0, 0)); light('AREA', W.M @ V3((0, -.03, 0)), 5 * w * h * k, (.7, .85, 1.), w, W.M @ V3((0, -2, 0)), size_y=h, name='tv')
def bulb_string(W, a, b, n=12, sag=.14, col=2600, st=26., r=1.):
    simple('flex', '#1a1512', .8); emit('fest%d' % col, kelvin(col), st, st); NOSHADOW.add('fest%d' % col); A, B = V3(a), V3(b); P = [A.lerp(B, i / n) - V3((0, 0, sag * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)]; W.tube('flex', [p[:] for p in P], .004, 6); [W.lathe('fest%d' % col, [(0, -.078 * r), (.014 * r, -.072 * r), (.021 * r, -.054 * r), (.012 * r, -.032 * r), (.007 * r, -.02 * r)], p, seg=14) for p in P[1:-1]]
def bunting(W, a, b, n=11, sag=.12, cols=('#c01f26', '#ece6d6', '#1f4f96')):
    A, B = V3(a), V3(b); P = [A.lerp(B, i / n) - V3((0, 0, sag * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)]; simple('flex', '#1a1512', .8); W.tube('flex', [p[:] for p in P], .003, 5)
    for i in range(n): c = 'bt_' + cols[i % len(cols)][1:]; cloth(c, cols[i % len(cols)], None, 800.); p, q = P[i], P[i + 1]; W.grid(c, lambda u, v: tuple((p.lerp(q, .08 + .84 * (v * .5 + u * (1 - v))) - V3((0, .012 * math.sin(v * 3 + i), .17 * v)))[:]), 8, 8)
def picket(W, x0, x1, y, h=.9, m='wb_white'):
    n = int((x1 - x0) / .12)
    for i in range(n): x = x0 + (i + .5) * .12; W.box(m, (.075, .02, h), (x, y, h / 2), (0, W.jit(.01), 0), r=.004); W.box(m, (.053, .02, .053), (x, y, h), (0, pi / 4, 0), r=.003)
    [W.box(m, (x1 - x0, .035, .07), ((x0 + x1) / 2, y + .028, z), r=.005) for z in (h * .28, h * .74)]
def rose(W, x, y, z, s=.05, col='#d86a86', seed=1):
    n = 'rs_' + col[1:]; simple(n, col, .55, sss=.3, bump=.2); r = random.Random(seed)
    with W.at(x, y, z, r.uniform(0, 6), r.uniform(-.5, .2), r.uniform(-.4, .4), s):
        for k in range(17): a = k * 2.4; q = .10 + .052 * k; W.grid(n, lambda u, v: (lambda b, R: (R * math.cos(b), R * math.sin(b), .55 * v ** .7 - .20 * q * v * v))(a + (u - .5) * (1.5 + .3 * (k < 6)), q * (.55 + .55 * v ** 1.4)), 9, 7)
def bush(W, x, y, z, r=.4, n=420, m='gleaf', seed=1, leafs=.05, cols=('#24401f', '#4f6e34'), sc=(1, 1, .8)):
    leaf(m, *cols); g = random.Random(seed)
    for i in range(n):
        a, b = g.uniform(0, 2 * pi), math.acos(g.uniform(-.4, 1)); q = r * g.uniform(.72, 1.05); d = V3((math.sin(b) * math.cos(a), math.sin(b) * math.sin(a), math.cos(b))); c = V3((x + d.x * q * sc[0], y + d.y * q * sc[1], z + d.z * q * sc[2])); t = (d + V3((g.gauss(0, .5), g.gauss(0, .5), g.gauss(0, .5)))).normalized(); s = t.cross(V3((0, 0, 1))).normalized(); s = s if s.length > .1 else V3((1, 0, 0)); L = leafs * g.uniform(.6, 1.3); nn = s.cross(t).normalized(); W._put(m, [c[:], (c + t * L * .5 + s * L * .24 + nn * .003)[:], (c + t * L)[:], (c + t * L * .5 - s * L * .24 + nn * .003)[:]], [nn[:]] * 4, [[0, 1, 2, 3]], rnd=g.random())
def pohutukawa(W, x, y, z, w=1.6, n=60, seed=2, y_d=.5, fl=1.):
    """a branch across the top of the picture: dark leaves and red brushes"""
    leaf('gleaf', '#1f3d22', '#4a6338'); simple('poh', '#c4121c', .7, bump=0.); wood('bark', '#1a120c', '#3a2a1e', '#5a4632', rough=(.7, .9), coat=0.); r = random.Random(seed)
    for b in range(5):
        p = V3((x + r.uniform(-.1, .1) * w, y + r.uniform(-.2, .2) * y_d, z + r.uniform(0, .15))); d = V3((r.choice((-1, 1)) * r.uniform(.5, 1), r.uniform(-.3, .3), -r.uniform(.0, .30))).normalized(); P = [p]
        for k in range(7): d = (d + V3((r.gauss(0, .12), r.gauss(0, .12), r.gauss(-.02, .10)))).normalized(); P.append(P[-1] + d * w * .095)
        W.tube('bark', [q[:] for q in P], [.018 * (1 - k / 9) for k in range(8)], 7)
    for i in range(n):
        c = V3((x + r.gauss(0, .30) * w, y + r.gauss(0, .3) * y_d, z + r.gauss(-.02, .085) * (1 + .2 * w)))
        for k in range(9): a = r.uniform(0, 6.28); d = V3((math.cos(a), math.sin(a), r.uniform(-.7, .5))).normalized(); s = d.cross(V3((0, 0, 1))).normalized() * .016; q = c + d * .02; L = r.uniform(.045, .075); nn = s.cross(d).normalized(); W._put('gleaf', [q[:], (q + d * L * .5 + s)[:], (q + d * L)[:], (q + d * L * .5 - s)[:]], [nn[:]] * 4, [[0, 1, 2, 3]], rnd=r.random())
        if r.random() < .62 * fl:
            e = c + V3((r.uniform(-.03, .03), -.03, r.uniform(-.02, .04)))
            for k in range(60): d = V3((r.gauss(0, 1), r.gauss(0, 1) - .3, r.gauss(0, 1) + .3)).normalized() * r.uniform(.032, .050); W.tube('poh', [e[:], (e + d)[:]], [.0012, .0009], 3, cap=False)
def tent_flag(): pass
def ute(W, x, y, z=0., rz=0., col='#d8d6ce', mud=.6, s=1.):
    """a boxy farm ute, nose at -y; seen from the front three-quarter or the tray"""
    n = 'ut_' + col[1:]
    if n not in MATS: m = Mat(n); P = m.pos(); zc = m.xyz(m.gp(), 2); nn = m.noise(P, 4., 7., .7); k = m.math('MULTIPLY', m.rng(m.math('ADD', nn, m.math('MULTIPLY', m.xyz(P, 2), -.32)), .18, .36), mud); m.pbr(Base_Color=m.mix(k, lin(col), lin('#4a3622')), Roughness=m.rng(k, 0, 1, .22, .9), Coat_Weight=m.rng(k, 0, 1, .7, 0.), Normal=m.bump(m.math('MULTIPLY', k, m.noise(P, 60., 5.)), .004, .7)); MATS[n] = m.m
    simple('tyre', '#111111', .85, bump=.6); simple('blk_paint', '#0d0c0b', .45, bump=.5); glass('ln_glass', '#aebcc0', .02, 1.2); simple('dkglass', '#0a0d10', .05, coat=1.); metal('chrome', '#d8dadc', .08, '#5a5a5c', .2); emit('hl', (1., .93, .8), .5, 3.); simple('tail', '#a01216', .12, coat=1.)
    B = lambda *a, **k: W.box(n, *a, **{**dict(r=.04, seg=4), **k})
    with W.at(x, y, z, math.radians(rz), 0, 0, s):
        B((1.72, 1.35, .42), (0, -1.55, .78)); B((1.66, 1.20, .10), (0, -1.52, 1.02), (-.04, 0, 0)); B((1.72, 1.35, .46), (0, -.25, .78)); 
        cab = lambda u, v: None; B((1.52, 1.16, .56), (0, -.25, 1.30), r=.10, seg=5); W.box('dkglass', (1.34, .02, .42), (0, -.838, 1.30), (.0, 0, 0), r=.03, seg=3); W.box('dkglass', (1.34, .02, .36), (0, .338, 1.32), r=.03, seg=3); [W.box('dkglass', (.02, .86, .38), (g * .765, -.25, 1.32), r=.03, seg=3) for g in (-1, 1)]
        for g in (-1, 1): B((.06, 1.75, .42), (g * .83, 1.35, .86)); W.box('blk_paint', (.10, .16, .14), (g * .90, -.80, 1.16), r=.03, seg=3); W.box('hl', (.30, .02, .16), (g * .62, -2.232, .84), r=.02, seg=3); W.box('chrome', (.34, .02, .20), (g * .62, -2.226, .84), r=.02, seg=3); W.box('tail', (.09, .03, .30), (g * .80, 2.24, .86), r=.01)
        B((1.66, .05, .40), (0, 2.21, .86)); B((1.62, 1.72, .05), (0, 1.35, .66), r=.01); W.box('blk_paint', (.86, .03, .20), (0, -2.232, .84), r=.02); [W.box('chrome', (.84, .012, .012), (0, -2.25, .77 + .035 * i), r=.003) for i in range(5)]; W.box('chrome', (1.76, .12, .14), (0, -2.28, .60), r=.03, seg=3); W.box('chrome', (1.76, .10, .12), (0, 2.28, .58), r=.03, seg=3)
        [W.tube('chrome', [(g * .5, -2.38, .45), (g * .5, -2.42, .70), (g * .5, -2.38, 1.08)], .03, 10) for g in (-1, 1)]; W.tube('chrome', [(-.8, -2.36, 1.06), (-.5, -2.38, 1.08), (.5, -2.38, 1.08), (.8, -2.36, 1.06)], .03, 10)
        for g in (-1, 1):
            for yy in (-1.52, 1.35): W.lathe('tyre', [(.20, -.12), (.34, -.12), (.37, -.09), (.375, 0), (.37, .09), (.34, .12), (.20, .12)], (g * .80, yy, .375), (0, pi / 2, 0), 48); W.lathe('chrome', [(0, .06), (.10, .07), (.19, .05), (.21, .10), (.20, .12)], (g * .80, yy, .375), (0, g * pi / 2, 0), 32); [W.box('tyre', (.27, .05, .03), (g * .80, yy + .375 * math.cos(a), .375 + .375 * math.sin(a)), (a + pi / 2, 0, 0), r=.006) for a in np.linspace(0, 2 * pi, 30)[:-1]]
        W.box(n, (1.7, .03, .06), (0, .42, 1.16), r=.01); W.tube('blk_paint', [(-.78, .46, 1.05), (-.76, .46, 1.60), (.76, .46, 1.60), (.78, .46, 1.05)], .025, 10)
