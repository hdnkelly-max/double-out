"""Big Moments (9, 10, 14, 37-45), Darts Disasters (11-13, 46-51, 66), The Kit (15, 17, 52-57), Doubles and Outs (109-120), Nine-Dart Club (100), Exhibition ticket (101)."""
from common import *
def velvet(W, col='#0d2a1f', w=1.6, y=.55, z=0., back=1.2):
    """a photographer's velvet sweep"""
    from mathutils import noise as N
    cloth('velv', col, None, 900., sheen=.28, rough=.8); W.grid('velv', lambda u, v: (lambda x, t: (x, -.7 + 1.25 * min(1, t / .55) if t < .55 else y + .06 * (t - .55), z + (0 if t < .45 else back * max(0, (t - .45) / .55) ** 1.7) + .055 * N.noise(V3((x * 3.2 + t * 2.2, t * 2.4, 1.))) + .060 * abs(N.noise(V3((x * 5 + t * 5, t * 2.4, 5.))))))((u - .5) * 2 * w, v), 130, 130)
def bigboard(W, rot=(0, 0, 0), loc=(0, 0, 0), s=1., wear=.25):
    M = W.L(loc, rot) @ Matrix.Scale(s, 4); W.st.append(W.st[-1] @ M); board(W, True, wear); W.st.pop(); return M
def onboard(W, M, num, ring, d=(.05, 1, .12), k=1., fl='#d1161f', off=(0, 0), barrel='tung', roll=.4, shape='std', depth=.006):
    a, b = at_board(num, ring, off); p = M @ V3((a, depth, b)); q = (M.to_3x3() @ V3(d)).normalized(); hdart(W, p, q, fl, barrel, k * M.to_scale().x, roll, shape=shape); return p
def macro(W, look, size, rg='moody', az=-28, el=10, f=5.6, k=1., foc=None, roll=0, kaz=-58, kel=40, lens=100, deep=True, flip=False, scale=.30):
    """board close-ups: warm raking key well up on the rest, so the sisal shows its colour, pub panelling behind"""
    if deep: [W.box('wd_dado', (.118, .02, 3.), (-1.8 + i * .12, .055, 0), r=.005, seg=2, grain='z') for i in range(31)]; light('AREA', (V3(look) + V3((.45, -.75, .55)))[:], 9 * k, kelvin(3000), .5, look, name='wall')
    light('AREA', (V3(look) + V3((-.35, -1.0, .25)))[:], 6 * k * (size / .3), kelvin(4200), .8, look, name='boardfill'); still(W, look, size, rg, az, el, lens, f, 1.35 * k, scale, kaz, kel, foc, roll, flip)
def gcrown(W, x, y, z, r=.05, h=.05, m='goldm'):
    """a small gold crown on its own; z is its foot"""
    metal('goldm', '#e2ae48', .13, '#7c5214', .35); simple('ruby', '#a00f1c', .08, coat=1., bump=0.); hh = lambda u: h * (.45 + .55 * abs(math.cos(pi * 5 * u)) ** 1.6)
    for q, inv in ((1, False), (.975, True)): W.grid(m, lambda u, v: (x + r * q * (1 + .16 * v) * math.cos(2 * pi * u), y + r * q * (1 + .16 * v) * math.sin(2 * pi * u), z + hh(u) * v), 121, 8, inv)
    for i in range(5): a = 2 * pi * i / 5; ball(W, m, (x + r * 1.16 * math.cos(a), y + r * 1.16 * math.sin(a), z + h * 1.06), h * .10, 14)
    for i in range(10): a = 2 * pi * (i + .5) / 10; ball(W, 'ruby', (x + r * 1.03 * math.cos(a), y + r * 1.03 * math.sin(a), z + h * .18), h * .085, 14)
    for q in (.02, .36): W.tube(m, [(x + r * 1.02 * math.cos(a), y + r * 1.02 * math.sin(a), z + h * q) for a in np.linspace(0, 2 * pi, 61)[:-1]], h * .035, 8, True)
def shelf(W, z=-.225, d=.34):
    """the ledge under a board: a bit of bar to stand the joke on"""
    W.box('wd_table', (1.8, d, .03), (0, -d / 2 + .02, z - .015), r=.006, seg=3)
def text3(W, t, h, p, m, depth=.012, font='BebasNeue-Regular.ttf', bevel=.0012):
    """solid letters, foot at p, facing the camera"""
    c = bpy.data.curves.new('t3', 'FONT'); c.body = t; c.font = bpy.data.fonts.load(FONT(font), check_existing=True); c.size = h * 1.40; c.extrude = depth / 2; c.bevel_depth = bevel; c.bevel_resolution = 2; c.align_x = 'CENTER'; o = bpy.data.objects.new('t3', c); bpy.context.scene.collection.objects.link(o); o.matrix_world = W.st[-1] @ Matrix.Translation(p) @ Matrix.Rotation(pi / 2, 4, 'X'); c.materials.append(MATS[m]); return o
def candle(W, x, y, z, ch, h=.075, col='#e2232a'):
    """a number candle: solid digit, wick and flame"""
    n = 'cnd' + col[1:]; simple(n, col, .35, sss=.4, coat=.3, bump=0.); text3(W, ch, h, (x, y, z), n, .016); W.tube('blk_paint', [(x, y, z + h * .98), (x + .001, y, z + h + .012)], .0011, 6); flame(W, x, y - .012, z + h + .004, .020, .052, 3 + ord(ch), 9.); light('POINT', (x, y - .03, z + h + .05), .25, kelvin(1900), .01)
def horn(W, m, g, x, z, y=-.02, s=1.):
    """a steer's horn on a wall mount: out, forward and up"""
    P_ = [(0, 0, 0), (.07, -.004, -.004), (.14, -.014, .002), (.20, -.030, .030), (.235, -.052, .075), (.245, -.076, .125)]; Q = smooth([(x + g * a * s, y + b * s, z + c * s) for a, b, c in P_], 8); n = len(Q); W.tube(m, Q, [(.027 * (1 - i / (n - 1)) ** .75 + .0012) * s for i in range(n)], 20)
def turned(W, x, y, z, turn, col='#7c1217', r=.31):
    """a board on its surround, turned toward us; returns its frame for onboard()"""
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(turn, 4, 'Z'); W.st.append(M); surround(W, r=r, col=col); board(W, True); W.st.pop(); return M
def soft(W, p, k=1.):
    """a big quiet softbox and a dark card for polished metal to reflect"""
    light('AREA', (p[0] - .55, p[1] - 1.1, p[2] + .35), 7 * k, (1., .95, .88), .7, p, name='soft', size_y=1.3); light('AREA', (p[0] + .75, p[1] - .8, p[2] + .1), 4 * k, (.8, .9, 1.), .25, p, name='soft2', size_y=1.2)
def flatflight(W, x, y, z, c, s=1.1):
    """a loose flight tucked in a pocket"""
    hdart(W, (9, 9, 9), (0, 0, 1), c); O = [(-.0215, .034), (-.0215, .021), (-.0195, .013), (0, 0), (.0195, .013), (.0215, .021), (.0215, .034), (.0185, .044), (-.0185, .044)]; W._put('flt_' + c[1:], [(x + a * s, y, z + b * s) for a, b in O], [(0, -1, 0)] * 9, [list(range(9))])
# ------------------------------------------------ Big Moments
@card
def the170():
    W = new(); F = Fig('tjosh', -.06, 0, 8, shirt='#141418', outfit=dict(kind='panel', c2='#e2232a', c3='#e8b84a')); F.stance(.06); F.lean(5); up2(F, 'LR', .30, .40, .06); F.look(-6, 10, -5); F.settle(); pub(W, 1.9, brd=None, lamps=((-.85, 1.2, 2.12),)); board_wall(W, .66, 1.86, 1.70); [dartin(W, n, r, 1.80, .66, 1.70, k=1.5, d=d) for n, r, d in ((20, 'T', (.1, 1, .1)), (20, 'T', (-.1, 1, .16)), (20, 'B', (0, 1, .05)))]; confetti(W, (-.8, .8, -.3, 1.4, .9, 2.2), 80); slate(W, score('s170', [501, 321, 170], [501, 441, 402]), .52, .66, (-.62, 1.83, 1.74), frame='wd_bar'); go(W, F, 'gold', 1.42)
@card
def nine():
    W = new(); velvet(W, '#0c2c20'); 
    for i in range(9): a = (i - 4) * .20; d = V3((math.sin(a) * -1, -.10 + .012 * abs(i - 4), -math.cos(a))); p = V3((math.sin(a) * -.02, .02 + .010 * i, .085)); hdart(W, p, d, '#c8962e' if i != 4 else '#e8b84a', 'gold_b', 1.9, .4 + i * .3, '#17130a')
    smoke(W, [(-.3, .4, .5, .8), (.35, .45, .55, .8)], .10, 4, .28); still(W, (0, .02, .205), .52, 'gold', el=8, scale=.42, f=6., k=.85, kel=52)
@card
def robin():
    W = new(); M = bigboard(W); p = onboard(W, M, 20, 'T', (.24, 1, .06), 1.1, '#8f1a20', roll=.2); d = V3((.24, 1, .06)).normalized(); tail = p - d * .152; d2 = V3((.10, 1, -.04)).normalized(); hdart(W, tail + d * .004, d2, '#e8b84a', 'tung', 1.1, .8); e = tail - d2 * .135
    cloth('felt_g', '#2a7a3a', '#1a5228', 900., sheen=.5); simple('feath', '#d1161f', .6, sss=.2)      # his hat, hung on the back dart
    with W.at(e.x + .004, e.y + .020, e.z + .012, .35, .10, -.28, 1.0):
        W.grid('felt_g', lambda u, v: ((.052 * (1 - v ** 2.2) + .002) * math.cos(2 * pi * u) * 1.35, (.052 * (1 - v ** 2.2) + .002) * math.sin(2 * pi * u), .072 * v + .012 * math.sin(pi * v) * math.cos(2 * pi * u)), 60, 20); W.grid('felt_g', lambda u, v: ((.050 + .034 * v) * math.cos(2 * pi * u) * (1.35 + .30 * v * (math.cos(2 * pi * u) < 0)), (.050 + .024 * v) * math.sin(2 * pi * u), .004 + .022 * v ** 1.4 * (1 - 1.5 * max(0, -math.cos(2 * pi * u)) ** 3)), 72, 8)
        W.tube('blk_paint', [(.053 * 1.35 * math.cos(a), .053 * math.sin(a), .010) for a in np.linspace(0, 2 * pi, 49)[:-1]], .0042, 8, True); W.grid('feath', lambda u, v: (.030 + .085 * v + .010 * v * v, -.052 - .006 * math.sin(v * 3), .012 + .075 * v ** .8 + (u - .5) * .026 * math.sin(pi * min(1, v * 1.06 + .02)) ** .6), 9, 24)
    macro(W, (.0, -.09, .118), .38, 'pub', az=-32, el=8, f=7, k=1.0, foc=(.0, -.10, .12))
@card
def bullfinish():
    W = new(); M = bigboard(W); onboard(W, M, 20, 'B', (-.14, 1, .12), 1.5, '#e2232a', roll=.5); food('hornm', '#d9c8a2', '#4a3420', .28, 22., .3, coat=.6, sss=.1); metal('goldm', '#e2ae48', .13, '#7c5214', .35)
    W.lathe('wd_bar', [(0, .0), (.245, .0), (.255, -.012), (.250, -.030), (.232, -.034)], (0, .035, 0), (pi / 2, 0, 0), 96)
    for g in (-1, 1): horn(W, 'hornm', g, g * .165, .185, -.012, .72); W.lathe('goldm', [(.029, -.006), (.033, -.002), (.033, .012), (.029, .016)], (g * .172, -.012, .185), (0, g * pi / 2, 0), 32)
    W.tube('goldm', [(.050 * math.sin(a), -.014 - .012 * (1 + math.cos(a)), -.078 - .050 * math.cos(a)) for a in np.linspace(-2.7, 2.7, 41)], .0062, 14); macro(W, (0, -.05, .055), .78, 'pub', az=-8, el=3, f=6, k=.95, foc=(0, -.02, 0), scale=.60, lens=85)
@card
def ton40():
    W = new(); M = bigboard(W); [onboard(W, M, 20, 'T', d, 1.2, '#d1161f', o, roll=.3 + i) for i, (d, o) in enumerate((((.16, 1, .06), (-.009, .0)), ((-.08, 1, .16), (.008, .001))))]
    def dr(d): d.rectangle([0, 0, 600, 116], fill=(196, 26, 34)); d.text((300, 62), 'SPEEDING', font=F_(AN, 84), fill=(250, 246, 236), anchor='mm'); d.text((300, 270), '140', font=F_(AN, 250), fill=(24, 24, 28), anchor='mm'); d.text((300, 420), 'in a 100 zone', font=F_(BB, 84), fill=(24, 24, 28), anchor='mm'); [d.line([(60, y), (540, y)], fill=(150, 146, 134), width=4) for y in (500, 640, 700)]; d.text((60, 560), 'Driver:  Kev', font=F_(CH_, 74), fill=(28, 34, 110), anchor='lm')
    tk = pic_mat('spd', paper_img((600, 740), dr, (238, 232, 214), .25, 4), .8, bump=.05); a, b = at_board(20, 'S'); paper(W, tk, .128, .158, (a + .010, -.014, b - .055), (0, -.10, 0), .010); hdart(W, (a + .004, -.006, b + .008), (-.10, 1, .04), '#d1161f', 'tung', 1.2, 1.1); macro(W, (.004, -.05, .066), .335, 'pub', az=-22, el=6, f=9, k=.95, foc=(0, -.02, .05), roll=2)
@card
def shanghai():
    W = new(); M = bigboard(W); [onboard(W, M, 20, r, d, 1.2, c, roll=.3 + i) for i, (r, d, c) in enumerate((('T', (.06, 1, .10), '#e2232a'), ('D', (-.04, 1, .16), '#e8b84a'), ('S', (.10, 1, .02), '#e2232a')))]
    simple('goldp', '#d8a23c', .35, coat=.4); simple('lantr', '#b8161c', .7); emit('lantg', (1., .06, .02), .8, 1.1); NOSHADOW.add('lantg')
    for x, y, z, r in ((-.150, -.20, .205, .056), (.150, -.12, .035, .048), (.13, .02, .30, .036)):      # paper lanterns: ribbed, lit from inside, a gold cap, a tassel
        W.grid('lantg', lambda u, v: (x + r * (.36 + .64 * math.sin(pi * v) ** .55) * (1 - .035 * abs(math.sin(2 * pi * 8 * u))) * math.cos(2 * pi * u), y + r * (.36 + .64 * math.sin(pi * v) ** .55) * (1 - .035 * abs(math.sin(2 * pi * 8 * u))) * math.sin(2 * pi * u), z + r * .92 * (2 * v - 1)), 129, 24)
        for g in (-1, 1): W.lathe('goldp', [(0, -.004), (r * .40, -.004), (r * .42, .0), (r * .40, .006), (0, .006)], (x, y, z + g * r * .93), seg=32)
        for q in np.linspace(.2, .8, 5): rr = r * (.36 + .64 * math.sin(pi * q) ** .55) * 1.002; W.tube('lantr', [(x + rr * math.cos(t), y + rr * math.sin(t), z + r * .92 * (2 * q - 1)) for t in np.linspace(0, 2 * pi, 49)[:-1]], .0009, 6, True)
        W.tube('goldp', [(x, y, z + r * .95), (x, y, z + .8)], .0012, 6); W.tube('lantr', [(x, y, z - r * .95), (x, y, z - r * 1.25)], .0016, 8); W.lathe('lantr', [(0, 0), (r * .10, -.004), (r * .13, -r * .75), (0, -r * .75)], (x, y, z - r * 1.2), seg=16); light('POINT', (x, y - .02, z), .9, (1., .30, .12), .03)
    macro(W, (.0, -.05, .125), .40, 'gold', az=-14, el=4, f=8, k=.85, foc=(0, -.02, .12))
@card
def bigfish():
    W = new(); bucket_ = None; tabletop(W, .15, 0, -1.4, 1.4, 1.1); M = bigboard(W, (-pi / 2 + .20, 0, .0), (0, .02, .075), 1.); beer('bw', '#cfe6ea', .0); Mt = Matrix.Translation((.03, .03, .40)) @ Matrix.Rotation(.12, 4, 'Z') @ Matrix.Rotation(-1.02, 4, 'Y') @ Matrix.Rotation(.18, 4, 'X'); fish(W, Mt, 'snapper', .50); splash((0, .04, .06), 170, .34, 4, 1.05, .60); [onboard(W, M, 20, r, d, 1.1, '#e8b84a', o, roll=i) for i, (r, d, o) in enumerate((('T', (.1, 1, .1), (.0, .0)), ('T', (-.12, 1, .12), (.010, .0))))]; r = random.Random(3); [W.box('wl_green', (5, .05, 3), (0, 2.6, .8))]; bokeh(W, [(r.uniform(-1.1, 1.1), 2.4, r.uniform(.3, 1.5), .03, 2700) for _ in range(11)], 26.); still(W, (.02, 0, .345), .86, 'gold', el=14, scale=.6, f=5., k=1.1, kaz=-46)
@card
def back2back():
    W = new(); A = Fig('tjosh', -.19, .0, 58, shirt='#141418', outfit=dict(kind='panel', c2='#e2232a', c3='#e8b84a')); B_ = Fig('tpita', .20, .03, -56, shirt='#e8e2d2', outfit=dict(kind='panel', c2='#141418', c3='#e2232a')); [(F.stance(.04), F.lean(6), F.fold(), F.look(-22 * g, 3, 3 * g), F.settle()) for F, g in ((A, 1), (B_, -1))]      # two 180s on the trot
    [flame(W, x, .62 + .05 * (i % 2), .70, w, h, 3 + i, 1.5) for i, (x, w, h) in enumerate(((-.56, .42, 1.15), (-.24, .40, 1.5), (.06, .42, 1.65), (.36, .40, 1.45), (.62, .42, 1.1)))]; light('AREA', (0, .75, 1.35), 60, (1., .42, .10), .9, (0, 0, 1.45))
    m = chalk('b2b', (900, 420), lambda d: ct(d, 900, 210, '180 180', 300)); slate(W, m, .92, .42, (0, 1.6, 2.02), frame='wd_bar'); pub(W, 1.7, brd=None, lamps=(), pics=[]); go(W, A, 'gold', 1.46, dx=.19, z=1.36, y=0, focus=face(A), f=3.2)
@card
def whitewash():
    W = new(); F = Fig('tpita', .02, 0, -6, shirt='#141418', outfit=dict(kind='panel', c2='#1f3a78')); F.stance(.06); up2(F, 'LR', .42, .12, .10, OPEN, (1, -.2, -.1)); F.look(4, 8, 4); F.settle(); m = score('sww', [1, 2, 3, 4, 5], [0, 0, 0, 0, 0], heads=('YOU', 'HIM'), s=100); pub(W, 1.9, brd=None); slate(W, m, .52, .68, (-.62, 1.82, 1.66), frame='wd_bar'); B_ = person('tmatt', .74, .95, -20, 'stand', shirt='#6a6a6e'); simple('wwp', '#f2f0ea', .5, coat=.3, bump=.2); [blob('wwp', [(F.pos(b).x + dx, F.pos(b).y - dy, F.pos(b).z + dz, r_) for b, dx, dy, dz, r_ in (('LeftArm', .02, .02, .055, .055), ('LeftArm', .06, .03, .03, .04), ('RightArm', -.02, .02, .055, .055), ('RightArm', .03, .05, .05, .04))], .010, 'paint')]; bucket_d(W, .40, -.25, .0); go(W, F, 'pub', 1.42)
def bucket_d(W, x, y, z): bucket_(W, x, y, z, water=False)
@card
def comeback():
    W = new(); F = Fig('thaupai', 0, 0, -8, shirt='#8f1a20', outfit=dict(kind='panel', c2='#141418', c3='#e8b84a')); F.stance(.06); F.lean(8); [F.arm(s, .30, .06, .16, elbow=(1, -.5, -.1), fwd=(-.15, .9, .4), axis=(-1, .1, .3), curl=FIST) for s in 'LR']; F.look(2, 14, 4); F.settle(); pub(W, 2.0, brd=None); slate(W, score('scb', [301, 137, 40, 0], [301, 170, 32, 32], ring=(.26, 3)), .52, .70, (.62, 1.92, 1.70), frame='wd_bar'); crowdrow(W, 1.25, 4, 1.0, ('cheer', 'cheer', 'one'), 8); confetti(W, (-.8, .8, -.3, 1.2, .9, 2.1), 60); go(W, F, 'gold', 1.34, el=0)
@card
def matchdart():
    W = new(); F = Fig('ttama', -.16, .05, 34, shirt='#141418', outfit=dict(kind='panel', c2='#c01f26')); F.stance(.0, .12); F.lean(-9); F.aimthrow(); F.arm('L', .16, -.22, .20, curl=SOFT); F.look(-10, 2); F.settle(); darthand(W, F, 'R', 1, sc=1.6, d=F.d(0, .02, 1)); pub(W, 2.3, brd=None, lamps=((.5, .9, 2.02),)); crowdrow(W, 1.7, 5, 1.2, ('stand',), 4); go(W, F, 'pub', 1.18, dx=.12, f=2.4)
@card
def tonavg():
    W = new(); im = Image.new('RGB', (1000, 1000), (6, 7, 9)); d = ImageDraw.Draw(im); [d.rectangle([90 + i * 168, 760 - h, 210 + i * 168, 760], fill=(232, 184, 74)) for i, h in enumerate((150, 230, 320, 430, 560))]; d.line([(80, 640), (260, 540), (430, 450), (600, 330), (780, 190), (930, 110)], fill=(63, 191, 127), width=20); d.polygon([(960, 80), (890, 90), (935, 160)], fill=(63, 191, 127)); d.text((500, 880), 'AVERAGE  100.2', font=F_(BB, 150), fill=(244, 240, 232), anchor='mm'); simple('blk_paint', '#0d0c0b', .4); bartop(W, 0, 1., -1.4, 1.4, .7)
    with W.at(0, .05, 1.22, .10, -.12): W.box('blk_paint', (.33, .018, .345), (0, .010, 0), r=.014, seg=4); W.pic(led('avg', im, 2.2), .305, .305, (0, -.001, .008)); light('AREA', W.M @ V3((0, -.02, 0)), 1.6, (1., .8, .4), .3, W.M @ V3((0, -1, -.4)))
    [hdart(W, (x, y, 1.003), (-.12 + i * .1, .25, -1), '#e8b84a', 'gold_b', 1.2, i) for i, (x, y) in enumerate(((.205, -.05), (.235, -.02), (.262, -.065)))]; pint(W, -.26, .02, 1., .8, 'beer_lager'); backbar(W, 2.0, -1.5, 1.5, rows=4); still(W, (0, 0, 1.20), .54, 'gold', az=-8, el=6, scale=.5, f=3.2, k=.9)

# ------------------------------------------------ Darts Disasters
@card
def madhouse():
    W = new(); F = Fig('tkane', 0, 0, 6, shirt='#24323e', outfit=dict(kind='panel', c2='#c01f26')); F.stance(.03); headhold(F); F.look(-4, -5, 4); F.settle(); pub(W, 1.9, brd=None, lamps=((-.75, 1.1, 2.1),)); board_wall(W, .60, 1.86, 1.66); [dartin(W, n, r, 1.80, .60, 1.66, k=1.4, d=d, off=o) for n, r, d, o in ((1, 'D', (0, 1, .1), (.022, 0)), (20, 'D', (.1, 1, .12), (.02, .005)), (18, 'S', (-.1, 1, .1), (0, 0)))]; slate(W, score('smad', [501, 321, 140, 40, 2], [501, 401, 321, 261, 200], ring=(.26, 4)), .44, .58, (-.62, 1.86, 1.66), frame='wd_bar'); bartop(W, -.36, .80, -1.4, 1.4, .46); [pint(W, -.42 + .14 * i + W.jit(.02), -.36 + W.jit(.08), .80, .05 if i % 3 else .2, 'beer_ale') for i in range(7)]; go(W, F, 'pub', 1.36, z=1.27, el=5)
@card
def fly():
    W = new(); M = bigboard(W); a, b = at_board(20, 'T'); c = V3((a, -.012, b - .004)); metal('flyb', '#1f6a5a', .20, '#12203a', .5); metal('flyb2', '#0e2a28', .3); simple('flye', '#b01e14', .12, coat=1., bs=4000.); simple('flyleg', '#0c0b0c', .4); s = 8.2      # as big as he feels when you are on 32
    with W.at(c.x, c.y, c.z, 0, 0, .42, s):
        ball(W, 'flyb', (0, -.0022, -.0052), .0036, 32, (.85, .72, 1.5)); ball(W, 'flyb', (0, -.0026, .0012), .0030, 32, (1, .9, 1.1)); ball(W, 'flyleg', (0, -.0026, .0056), .0021, 28); [ball(W, 'flye', (g * .0014, -.0032, .0060), .00155, 28, (.9, .9, 1.2)) for g in (-1, 1)]
        [W.tube('flyb2', [(.0036 * .87 * math.sqrt(max(0, 1 - q * q)) * math.cos(t), -.0022 + .0036 * .74 * math.sqrt(max(0, 1 - q * q)) * math.sin(t), -.0052 + .0036 * 1.5 * q) for t in np.linspace(0, 2 * pi, 40)[:-1]], .00016, 6, True) for q in (-.7, -.42, -.12, .2)]; glass('wing', '#dfe8ea', .04, 1.15, smudge=.1)
        for g in (-1, 1):
            wg = lambda u, v, g=g: (g * (.0012 + .0074 * v ** .8 + (u - .5) * .0056 * math.sin(pi * v) ** .6), -.0058 - .0012 * math.sin(pi * v), .0012 - .0150 * v); W.grid('wing', wg, 14, 20); [W.tube('flyleg', [wg(.5 + (q - .5) * min(1, v * 2.2), v) for v in np.linspace(.02, .96, 12)], .00007, 5) for q in (.0, .28, .52, .76, 1.)]
        [W.tube('flyleg', [(g * .001, -.0016, z0), (g * .0046, -.0052, z0 + dz * .45), (g * .0074, -.0012, z0 + dz * .9), (g * .0092, .0010, z0 + dz * 1.15)], [.00042, .00034, .00022, .00014], 8) for g in (-1, 1) for z0, dz in ((.0032, .0050), (.0008, .0002), (-.0016, -.0060))]; [W.tube('flyleg', [(g * .0004, -.0042, .0070), (g * .0012, -.0056, .0086)], [.00022, .0001], 6) for g in (-1, 1)]
    onboard(W, M, 1, 'S', (.30, 1, .12), 1.2, '#e2232a', (.004, .0)); macro(W, (.012, -.03, .100), .285, 'pub', az=22, el=10, f=9, k=.95, foc=(c.x, c.y - .015, c.z))
@card
def loan():
    W = new(); M = bigboard(W); dr = lambda d: (d.text((300, 110), 'I.O.U.', font=F_(CH_, 150), fill=(28, 34, 84), anchor='mm'), d.text((300, 270), '$200', font=F_(CH_, 170), fill=(170, 26, 34), anchor='mm'), d.line([(150, 345), (450, 338)], fill=(170, 26, 34), width=8), d.text((300, 420), 'back Friday,', font=F_(CH_, 84), fill=(28, 34, 84), anchor='mm'), d.text((300, 500), 'honest', font=F_(CH_, 84), fill=(28, 34, 84), anchor='mm'), d.text((400, 640), 'Kev', font=F_(CH_, 130), fill=(28, 34, 84), anchor='mm')); pm = pic_mat('iou', paper_img((600, 740), dr, (236, 226, 196), .6), .85, bump=.1); paper(W, pm, .150, .185, (.018, -.006, .030), (0, .10, 0), .010, 2); hdart(W, (.060, .003, .118), (-.30, 1, .10), '#1f8a4c', 'tung', 1.05, .5); simple('coin', '#b98d3c', .3, .9); macro(W, (.012, -.02, .032), .285, az=16, el=8, f=9, k=1.15, foc=(.015, -.01, .04), roll=3)
@card
def bounceout():
    W = new(); F = Fig('tjosh', -.17, .16, 12, shirt='#141418', outfit=dict(kind='panel', c2='#1f8a4c', c3='#e8b84a')); F.stance(.04); F.lean(9); [F.arm(s, .30, .16, .18, elbow=(1, -.4, 0), fwd=(.1, .95, .25), axis=(-.4, .3, .9), curl=OPEN) for s in 'LR']; F.look(6, 0, -8); F.settle()
    M = turned(W, .44, .30, 1.55, -.95); a, b = at_board(20, 'T'); w = M @ V3((a, -.01, b)); emit('emb', (1., .72, .32), 1., 34.); r = random.Random(3); n = (M.to_3x3() @ V3((0, -1, 0))).normalized()      # straight off the wire and back at him
    for _ in range(26): t, q = r.uniform(0, 2 * pi), r.uniform(.03, .11); s_ = M.to_3x3() @ V3((math.cos(t) * q, -q * .9, math.sin(t) * q)); W.tube('emb', [(w + s_ * .3)[:], (w + s_)[:]], [.0022, .0006], 5)
    glare(W, w.x - .02, w.y - .05, w.z, .30, 6.); p = V3((.12, -.34, 1.60)); d = V3((.62, .40, .10)).normalized(); hdart(W, p + d * .10, d, '#e2232a', 'tung', 1.9, .5); pub(W, 1.9, brd=None, lamps=((-.6, 1.1, 2.1),)); person('tpete', -.78, 1.2, 22, 'shock', shirt='#7a5a2a'); go(W, F, 'pub', 1.34, dx=.15, z=1.36, f=2.8, az=2)
@card
def bagofnails():
    W = new(); F = Fig('tcody', -.22, .24, 6, shirt='#3a2a4a', outfit=dict(kind='panel', c2='#e8b84a')); F.stance(.02); F.arm('R', .17, .47, .08, elbow=(1, .1, .3), fwd=(-.6, .7, -.1), axis=(-.2, .1, 1), curl=FLAT); F.arm('L', .24, -.36, .10, curl=SOFT); F.look(8, -8, 7); F.settle(); M = turned(W, .24, -.10, 1.24, -.20, r=.30); metal('nailm', '#a9adb2', .30, '#5a4a3a', .5)
    def nail(x, z, dx, dz, k=2.3):
        d = V3((dx, 1, dz)).normalized(); W.st.append(M @ Matrix.Translation((x, .015, z)) @ V3((0, 0, 1)).rotation_difference(-d).to_matrix().to_4x4()); W.lathe('nailm', [(.0034 * k, 0), (.0034 * k, .088 * k), (.0040 * k, .092 * k), (.0092 * k, .094 * k), (.0094 * k, .0975 * k), (0, .0985 * k)], seg=20); W.st.pop()
    for q in ((-.10, .12, .30, .10), (-.02, .155, -.25, .30), (.075, .10, .25, -.20), (.140, .045, -.35, .05), (.03, .03, .35, .25), (-.145, .01, .1, -.3), (-.07, -.065, -.3, .15), (.09, -.055, .25, .30), (.01, -.14, -.2, .1)): nail(*q)
    onboard(W, M, 1, 'S', (.35, 1, .20), 1.4, '#e2232a', (.0, .11)); pub(W, 2.0, brd=None, lamps=((-.6, 1.2, 2.1),)); B_ = person('tpete', -.74, .95, 28, 'stand', shirt='#1f4a33'); go(W, F, 'pub', 1.30, dx=.15, z=1.36, f=3.2, focus=(M @ V3((0, -.06, .05)))[:])
@card
def bust():
    W = new(); F = Fig('tgraham', .36, .16, -20, shirt='#3a4a3a'); F.stance(.02); headhold(F); F.look(8, -3, 4); F.settle()
    def dr(d):
        w = 700; ct(d, w, 80, 'HOME', 84, x=180); ct(d, w, 80, 'AWAY', 84, x=520); d.line([(350, 20), (353, 880)], fill=230, width=6); d.line([(20, 130), (680, 126)], fill=230, width=6); [ct(d, w, 200 + i * 98, str(q), 92, x=180) for i, q in enumerate((501, 321, 141, 32))]; [ct(d, w, 200 + i * 98, str(q), 92, x=520) for i, q in enumerate((501, 401, 260, 120))]; [d.line(p, fill=255, width=24) for p in ([(70, 440), (300, 560)], [(300, 440), (70, 560)])]; ct(d, w, 720, 'BUST', 230)
    easel(W, -.20, .0, .14, chalk('sbust', (700, 900), dr), .56, .72, 1.62); pub(W, 2.2, brd=None, lamps=((.3, 1.2, 2.1),)); go(W, F, 'pub', 1.46, dx=-.31, z=1.24)
@card
def wobble():
    W = new(); bartop(W, 0, 1.0, -1.4, 1.4, .6); r = .02
    with W.at(-.03, -.03, 1.0, .2, 0, .40): pint(W, 0, 0, .004, .80, 'beer_lager')
    beer('beer_lager', '#d99a1c', .10); blob('beer_lager', [(.045 + .012 * i, -.03 + W.jit(.012), 1.150 - .0065 * i * i, .017 - .0008 * i) for i in range(6)] + [(.11 + W.jit(.03), -.035 + W.jit(.03), 1.03 + W.rs.random() * .10, W.rs.uniform(.004, .009)) for _ in range(16)], .005); blob('beer_lager', [(.12 + W.jit(.07), -.04 + W.jit(.05), .998, W.rs.uniform(.015, .035)) for _ in range(16)], .006); F = person('tpete', .30, .75, -14, 'shock', shirt='#7a5a1f', z=-.10); person('tshazza', -.32, .85, 14, 'clap', shirt='#c4527c', z=-.12); hdart(W, (.03, -.20, 1.004), (.96, -.2, -.05), '#d1161f', k=1.1); coaster(W, -.17, -.10, 1.); backbar(W, 2.4, -1.6, 1.6, rows=4); light('AREA', (0, .3, 2.3), 40, kelvin(3200), 1.2, (0, .9, 1.2)); still(W, (0, 0, 1.24), .78, 'pub', el=3, scale=.6, f=2.6, k=1., focus=(-.01, -.05, 1.10))
@card
def robbed():
    W = new(); F = Fig('tjonny', .05, 0, 4, shirt='#17335e', outfit=dict(kind='panel', c2='#c8d2dc')); F.stance(.08); headhold(F, z=.40); F.lean(-10); F.look(0, 14, 3); F.settle(); pub(W, 1.9, brd=None, lamps=((.7, 1.1, 2.12),)); board_wall(W, -.62, 1.86, 1.70); hdart(W, (-.52, 1.55, 1.90), (-.6, -.3, -.4), '#d1161f', k=1.6); slate(W, score('srob', [501, 260, 32], [501, 180, 0], heads=('YOU', 'HIM'), ring=(.74, 2)), .44, .58, (.64, 1.86, 1.62), frame='wd_bar'); person('tcody', .84, 1.2, -30, 'cheer', shirt='#5a1a1f'); go(W, F, 'pub', 1.36)
@card
def wrongdouble():
    W = new(); F = Fig('tcody', -.20, .10, 20, shirt='#1d4a30', outfit=dict(kind='panel', c2='#141418')); F.stance(.02); facepalm(F, 'R'); F.arm('L', .30, -.02, .22, elbow=(1, -.6, 0), fwd=(.4, .1, .9), axis=(.2, .5, .6), curl=OPEN); F.look(-6, -4, -5); F.settle(); bx, by, bz = .40, -.42, 1.40; M = Matrix.Translation((bx, by, bz)) @ Matrix.Rotation(-.95, 4, 'Z') @ Matrix.Scale(.92, 4); W.st.append(M); surround(W, r=.30, col='#141418'); board(W, True); W.st.pop(); onboard(W, M, 11, 'D', (.1, 1, .1), 1.25, '#d1161f'); pub(W, 2.2, brd=None); go(W, F, 'pub', 1.32, dx=.12, f=4.)
@card
def water():
    W = new(); F = Fig('taroha', .20, .10, -14, shirt='#7a1822', outfit=dict(kind='panel', c2='#141418'), blush=.9, hair=None, eyes='closed'); F.stance(.02); F.arm('L', .24, .30, .14, elbow=(1, -.2, .3), fwd=(-.5, .8, .1), axis=(-.4, .2, .8), curl=FLAT); F.arm('R', .22, -.36, .08); F.look(6, 8, 5); F.settle(); R = Fig('tscott', -.42, .28, 40, shirt='#101013', outfit=dict(kind='waistcoat', c3='#e4e0d8'), sleeves='#e4e0d8'); R.stance(.0); R.settle(); m = F.head() @ V3((-.02, F.face(-.02, F.eyez() - .10) - .035, F.eyez() - .10)); R.arm('L', m.x - .115, m.y - .055, m.z - .035, elbow=(.6, -1, .0), fwd=(-.55, .15, .85), axis=(0, 1, 0), curl=MUG, abs_=True); R.look(10, -1, 0); M = R.grip('L', V3((.42, 0, 1))); water_g(W, M); [cloth('towelw', '#e6e2d6', None, 420.)]; bow(W, R); c = F.chest(); W.grid('towelw', lambda u, v: (c.x + .06 + .09 * u, c.y - .10 - (.08 * math.cos((v - .5) * 5) if abs(v - .5) < .3 else 0) + .01 * math.sin(v * 20), c.z + .12 - max(0, abs(v - .40) - .1) * .55), 14, 40); pub(W, 2.3, brd=None); go(W, F, 'pub', 1.28, dx=-.14)
def water_g(W, M, s=1.35):
    if 'wat_c' not in MATS: m = Mat('wat_c'); m.pbr(Base_Color=(.92, .97, 1, 1), Roughness=.0, IOR=1.12, Transmission_Weight=1., Emission_Color=(.7, .85, 1, 1), Emission_Strength=.06); MATS['wat_c'] = m.m
    with W.m4(M @ Matrix.Scale(s, 4)): pint(W, 0, 0, -.075, .70, 'wat_c', foam=False)

# ------------------------------------------------ The Kit
@card
def barrel():
    W = new(); velvet(W, '#10201c', back=1.4); hdart(W, (-.075, .03, .035), (-.62, .10, -.80), '#1f8a4c', 'tung', 2.45, .5); hdart(W, (-.02, .10, .045), (-.35, .10, -.94), '#1f8a4c', 'tung', 2.05, 1.1) if False else None; still(W, (.075, .02, .225), .44, 'moody', el=4, scale=.36, f=8., k=1.5, kaz=-62, kel=30)
@card
def trophy():
    W = new(); bartop(W, 0, 1., -1.4, 1.4, .7, False); cup(W, 0, 0, 1.0, .46, 'silver', gold='goldm', engraved='CLUB CHAMPS|1987'); pub(W, .85, brd=None, lamps=((-.38, .3, 1.86),), pics=[(-.55, 1.62, 1.1), (.52, 1.55, 1.3), (.50, 1.24, .8)], doors=False); hdart(W, (.24, -.22, 1.004), (-.9, .3, -.05), '#1f8a4c', k=1.1); pint(W, -.30, -.12, 1., .4, 'beer_ale'); coaster(W, .20, -.05, 1.); soft(W, (0, 0, 1.25)); still(W, (0, 0, 1.23), .72, 'gold', el=4, az=-6, scale=.55, f=3.2, k=.95)
@card
def flights():
    W = new(); velvet(W, '#11142a'); C = ('#e2232a', '#f4f0e8', '#1f8a4c', '#e8b84a', '#2d6cc0'); im = Image.new('RGB', (300, 600), '#0b0b0d'); d = ImageDraw.Draw(im); [d.line([(150, 580 - i * 44), (280, 520 - i * 44)], fill='#f4f0e8', width=11) for i in range(11)]; d.line([(20, 20), (20, 580)], fill='#f4f0e8', width=16); fern_ = pic_mat('ffern', im, .4, coat=.5)
    for i in range(5): a = (i - 2) * .30; d_ = V3((-math.sin(a), -.10, -math.cos(a))); hdart(W, (-math.sin(a) * .01, .02 + .012 * i, .05), d_, C[i], 'tung', 1.95, .55, '#101012', ('std', 'kite', 'std', 'slim', 'std')[i], art=fern_ if i == 1 else None)
    still(W, (0, .02, .215), .47, 'moody', el=8, scale=.42, f=7., k=1.35, kel=46)
@card
def chalkrag():
    W = new(); W.box('blk_paint', (1.6, .03, 1.2), (0, .10, 1.55)); m = chalk('smear', (900, 700), lambda d: [d.line([(100 + i * 70, 600), (200 + i * 66, 120 + (i % 3) * 60)], fill=60, width=50) for i in range(9)], .30, 26); W.pic(m, 1.5, 1.1, (0, .083, 1.58)); W.box('wd_dark', (1.7, .06, .07), (0, .07, 1.0), r=.012, seg=3); bartop(W, .02, .97, -1.4, 1.4, .34, False); from mathutils import noise as N; cloth('rag', '#c9bf9e', '#9a8e6c', 520., sheen=.6); im = Image.new('RGB', (300, 300), '#cdc3a4'); d = ImageDraw.Draw(im); [d.rectangle([0, y, 300, y + 12], fill='#a8242a') for y in (34, 60, 250)]; rm = pic_mat('ragm', im, .95, bump=.2)
    drape(W, rm, -.11, -.155, .985, .22, .20, .10, .0, .012); simple('chalk', '#ece9df', .95, bump=.6, bs=300.); W.lathe('chalk', [(0, 0), (.008, .001), (.008, .075), (0, .077)], (.09, -.08, .979), (0, pi / 2, .5), 18); W.lathe('chalk', [(0, 0), (.008, .001), (.007, .032), (0, .034)], (.20, -.05, .979), (0, pi / 2, -.6), 18); r = W.rs; [W.box('chalk', (r.uniform(.001, .004),) * 3, (.12 + r.gauss(0, .06), -.07 + r.gauss(0, .035), .9735), (r.random(), r.random(), r.random()), r=.0003) for _ in range(120)]; W.box('chalk', (.095, .045, .03), (.0, -.02, .993), (0, 0, -.3), r=.006); W.box('wd_bar', (.10, .05, .022), (.0, -.02, 1.018), (0, 0, -.3), r=.006); still(W, (.0, -.05, 1.045), .46, 'moody', az=-14, el=16, scale=.42, f=4.5, k=1.35)
@card
def case():
    W = new(); bartop(W, 0, 1., -1.4, 1.4, .8, False); vinyl('lea', '#3a1c0e', .38); cloth('felt', '#101113', None, 900.); metal('brass', '#b8863b', .2)
    with W.at(0, 0, 1.0, .10):
        W.box('lea', (.30, .20, .028), (0, -.03, .014), r=.014, seg=4); W.box('felt', (.27, .17, .012), (0, -.03, .027), r=.005); [hdart(W, (-.115, -.075 + i * .040, .042), (-1, 0, 0), c, 'tung', 1.15, .78, '#101012') for i, c in enumerate(('#e2232a', '#e2232a', '#e2232a'))]; [W.box('lea', (.020, .16, .010), (x, -.035, .055), r=.004) for x in (-.02,)]
        with W.at(0, .075, .03, 0, .22):
            W.box('lea', (.30, .028, .20), (0, .010, .10), r=.014, seg=4); W.box('felt', (.27, .012, .17), (0, -.004, .10), r=.005); W.box('lea', (.25, .008, .07), (0, -.013, .055), r=.004); [flatflight(W, x, -.013, .098, c) for x, c in ((-.09, '#e8b84a'), (-.03, '#1f8a4c'), (.03, '#2d6cc0'), (.09, '#f4f0e8'))]
        W.tube('brass', [(.150 * a, .070 - .19 * 0 + b, .030) for a, b in ((-1, .0), (-1.0, -.19), (0, -.202), (1.0, -.19), (1, 0))], .0022, 6)
    pint(W, -.24, .14, 1., .7, 'beer_ale'); coaster(W, .24, -.12, 1.); backbar(W, 2.0, -1.5, 1.5, rows=4); still(W, (0, .0, 1.075), .46, 'pub', az=-10, el=24, scale=.42, f=3.6, k=1.05)
@card
def oche():
    W = new(); simple('carp', '#5a1218', .95, bump=1., bs=500.); im = Image.new('RGB', (512, 512), (70, 16, 22)); d = ImageDraw.Draw(im); [(d.regular_polygon((x, y, 40), 4, fill=(24, 34, 28)), d.regular_polygon((x, y, 24), 4, fill=(176, 132, 58)), d.regular_polygon((x, y, 12), 4, fill=(70, 16, 22))) for x in range(64, 512, 128) for y in range(64, 512, 128)]; cm = image('carpet', png('carpet', im), .95, ext='REPEAT', bump=.3); W._put(cm, [(-2, -2, 0), (2, -2, 0), (2, 3, 0), (-2, 3, 0)], [(0, 0, 1)] * 4, [[0, 1, 2, 3]], None, [(0, 0), (8, 0), (8, 10), (0, 10)]); W.box('wd_dado', (2.4, .05, .038), (0, .115, .019), r=.006, seg=3); W.box('wb_white' if 0 else 'ocl' if simple('ocl', '#e9e4d4', .6, bump=.6, bs=200.) or 1 else '', (2.4, .05, .003), (0, .06, .0015), r=.001)
    F = Fig('tkayden', .0, .26, 4, shoes='#26282e'); F.stance(.01, .05); F.settle(); pubdeep(W, 3.2, bar=True); light('AREA', (0, .9, 1.4), 20, kelvin(3000), 1.2, (0, .3, 0)); W.build(); rig('pub', (0, .1, .14), 1.1, az=-55, el=36, scale=.6); shot((.0, .06, .235), .66, -14, 9, 60, 2.4, 0, (0, .05, .06))
@card
def practiceboard():
    W = new(); rust('shedw', '#7f8a8c', '#7a3a1a', .45); corrugated(W, 'shedw', 4.4, 3.2, (0, .9, 1.5)); W.box('ply' if wood('ply', '#8a6238', '#b98d58', '#d8b27c', rough=(.5, .7), coat=0., wear=.4) else '', (.98, .025, .98), (0, .80, 1.62), r=.003); [W.box('wd_grey', (.09, .05, 3.2), (x, .84, 1.5), r=.005) for x in (-1.15, 1.15)]
    with W.at(0, .74, 1.62): board(W, True, .75)
    r = random.Random(3); simple('hole', '#0a0705', 1.); [W.lathe('hole', [(0, 0), (.0028, 0)], (r.gauss(0, .30), .786, 1.62 + r.gauss(0, .32)), (pi / 2, 0, 0), 8) for _ in range(160)]; [dartin(W, n, q, .74, 0, 1.62, k=1.15, fl='#7a7a7e', d=dd) for n, q, dd in ((20, 'S', (.1, 1, .15)), (5, 's', (-.1, 1, .2)))]; simple('fridge', '#d8d2be', .3, coat=.6, var=.4); W.box('fridge', (.62, .6, 1.36), (-.86, .42, .68), r=.06, seg=5); W.box('chrome', (.03, .05, .30), (-.62, .09, .95), r=.01); [can(W, -.98 + i * .085, .25, 1.36, 'can_g', 1.) for i in range(3)]; W.box('wd_grey', (1.2, .45, .05), (.55, .5, .86), r=.006); [W.box('wd_grey', (.07, .07, .86), (x, .35, .43)) for x in (.05, 1.05)]; [hdart(W, (.42 + i * .05, .36, .886), (.6, .2, -.03), '#7a7a7e', k=1.1, roll=i) for i in range(2)]; pint(W, .75, .42, .885, .3, 'beer_ale'); emit('bulb', kelvin(2700), 14., 34.); W.tube('flex' if simple('flex', '#1a1512', .8) or 1 else '', [(.16, .15, 2.9), (.16, .15, 2.24)], .004, 6); W.lathe('bulb', [(0, -.10), (.018, -.094), (.030, -.066), (.022, -.034), (.013, -.01)], (.16, .15, 2.22), seg=24); light('POINT', (.16, .10, 2.12), 60, kelvin(2700), .03); light('AREA', (1.9, -1., 2.2), 26, (.42, .58, 1.), 1., (0, .8, 1.2)); W.build(); shot((-.10, .6, 1.54), 1.42, 6, 2, 60, 2.8, 0, (0, .74, 1.62))
@card
def shafts():
    W = new(); bartop(W, 0, 1., -1.4, 1.4, .7, False); C = [('gold_b', .0), ('gold_b', .012), ('#101012', 0), ('#101012', .012), ('#c8202a', .004), ('#c8202a', .016), ('#2d6cc0', .008), ('#8a8e94', .018)]; hdart(W, (9, 9, 9), (0, 0, 1))
    for i, (c, h) in enumerate(C):
        m = c if c[0] != '#' else 'sf' + c[1:]; c[0] == '#' and metal(m, c, .22, amt=.1); x = -.115 + i * .033; W.lathe(m, [(0, 0), (.0046, 0), (.0050, .003), (.0042, .012)] + [q for k in range(5) for q in ((.0052, .014 + k * .006), (.0052, .017 + k * .006), (.0042, .018 + k * .006))] + [(.0042, .05), (.0032, .060 + h), (.0042, .064 + h), (.0042, .070 + h), (.0032, .074 + h), (.0028, .092 + h), (0, .093 + h)], (x, W.jit(.004), 1.0), seg=32)
    hdart(W, (-.13, -.085, 1.006), (-.95, .28, -.0), '#1f8a4c', k=1.); pile(W, 'rag2' if cloth('rag2', '#b9b09a', '#8f866e', 700.) else '', .17, -.05, 1., .16, .14, .05, 4); pint(W, -.20, .16, 1., .7, 'beer_ale'); W.box('wl_green', (5, .05, 3), (0, 1.7, 1.4)); r = random.Random(7); bokeh(W, [(r.uniform(-.7, .7), 1.5, r.uniform(1.05, 1.7), .022, 2700) for _ in range(12)], 26.); 
    with W.at(.34, .9, 1.22, .2): board(W)
    still(W, (-.01, 0, 1.050), .25, 'pub', az=-10, el=8, scale=.30, f=5.5, k=1.05, lens=100)

# ------------------------------------------------ Doubles and Outs
@card
def db_top():
    W = new(); M = bigboard(W); onboard(W, M, 20, 'D', (.16, 1, .06), 1.35, '#e2232a'); gcrown(W, 0, -.040, .218, .062, .066); macro(W, (0, -.045, .160), .345, 'gold', az=-18, el=2, f=8, k=.95, foc=(0, -.02, .17))
def aimer(W, key, num, bx=.52, by=.62, yaw=62, x=-.30, turn_=-.55, fl='#d1161f', **k):
    """side-on at the line, the board turned to us so we can see which double the dart is on its way to"""
    F = Fig(key, x, .05, yaw, **k); F.stance(.0, .10); F.lean(-8); F.aimthrow(); F.arm('L', .16, -.20, .22, elbow=(.8, -.5, -.6), axis=(0, 1, .2), curl=GRIP); F.look(-8, 1); F.settle(); M = Matrix.Translation((bx, by, 1.52)) @ Matrix.Rotation(turn_, 4, 'Z'); W.st.append(M); surround(W, r=.31, col='#7c1217'); board(W, True); W.st.pop(); onboard(W, M, num, 'D', (-.1, 1, .1), 1.45, fl); return F
@card
def db_16():
    W = new(); M = bigboard(W, (0, .0, 0), (0, 0, .02)); onboard(W, M, 16, 'D', (-.10, 1, .20), 1.5, '#2d6cc0'); shelf(W, -.235, .46); simple('ice_p', '#e8899c', .30, sss=.4, coat=.5, bump=.1); simple('ice_w', '#f2e6d0', .4, sss=.4, coat=.3, bump=.1); simple('jamr', '#c01c2a', .2, coat=.8); plate(W, .03, -.24, -.235, .125)      # sixteen today
    with W.at(.03, -.24, -.212): W.lathe('ice_w', [(0, 0), (.088, 0), (.092, .006), (.092, .058), (.086, .066), (0, .068)], seg=80); [ball(W, 'ice_p', (.080 * math.cos(a), .080 * math.sin(a), .070), .0125, 18, (1, 1, .85)) for a in np.linspace(0, 2 * pi, 21)[:-1]]; [ball(W, 'ice_p', (.093 * math.cos(a), .093 * math.sin(a), .006), .0095, 16) for a in np.linspace(0, 2 * pi, 33)[:-1]]; W.tube('jamr', [(.0935 * math.cos(a), .0935 * math.sin(a), .036 + .006 * math.sin(9 * a)) for a in np.linspace(0, 2 * pi, 181)[:-1]], .0036, 8, True)
    candle(W, -.002, -.262, -.146, '1', .090, '#e2232a'); candle(W, .056, -.262, -.146, '6', .090, '#e2232a'); macro(W, (-.02, -.12, -.065), .40, 'pub', az=8, el=9, f=6, k=.80, foc=(.03, -.26, -.10), scale=.42)
@card
def db_8():
    W = new(); M = bigboard(W); onboard(W, M, 8, 'D', (.18, 1, .14), 1.5, '#e8b84a'); cloth('baize', '#17804a', '#0e5a30', 1200., sheen=.4); W.box('baize', (1.8, .6, .03), (0, -.26, -.245), r=.004); W.box('wd_bar', (1.8, .05, .05), (0, .02, -.225), r=.012, seg=3); simple('cueb', '#f2ead6', .08, coat=1., bump=0.)      # two eight balls on the pub pool table
    im = Image.new('RGB', (1024, 512), (9, 9, 11)); d = ImageDraw.Draw(im); [(d.ellipse([x - 82, 256 - 118, x + 82, 256 + 118], fill=(244, 240, 228)), d.text((x, 262), '8', font=F_(AN, 176), fill=(10, 10, 12), anchor='mm')) for x in (256, 768)]; m8 = pic_mat('eight', im, .06, coat=1.)
    for x, y, rz_, r in ((-.105, -.17, .10, .058), (.028, -.235, -.12, .058)):
        with W.at(x, y, -.230 + r, rz_, -.22, .12): W.grid(m8, lambda u, v: (r * math.sin(pi * v) * math.cos(2 * pi * u + pi), r * math.sin(pi * v) * math.sin(2 * pi * u + pi), -r * math.cos(pi * v)), 97, 49)
    ball(W, 'cueb', (.145, -.12, -.230 + .058), .058, 48); macro(W, (-.01, -.12, -.075), .42, 'pub', az=-6, el=9, f=7, k=.95, foc=(.0, -.24, -.17), scale=.42)
@card
def db_4():
    W = new(); M = bigboard(W); a, b = at_board(4, 'D'); simple('golf', '#f4f2ec', .28, coat=.6, sss=.1, bump=0.); simple('crk', '#0a0705', 1.); r = .032; ph = pi * (3 - math.sqrt(5)); n = 330; Dp = np.array([(math.sqrt(1 - (1 - 2 * (i + .5) / n) ** 2) * math.cos(ph * i), math.sqrt(1 - (1 - 2 * (i + .5) / n) ** 2) * math.sin(ph * i), 1 - 2 * (i + .5) / n) for i in range(n)])      # FORE!
    def g_(u, v): q = np.array((math.sin(pi * v) * math.cos(2 * pi * u), math.sin(pi * v) * math.sin(2 * pi * u), -math.cos(pi * v))); d = max(0, 1 - np.arccos(min(1, float((Dp @ q).max()))) / .088); return tuple(np.array((a * 1.0, -.013, b)) + q * r * (1 - .055 * d ** .7))
    W.grid('golf', g_, 241, 121); rr = random.Random(4)
    for i in range(11): t = 2 * pi * i / 11 + rr.uniform(-.2, .2); L = rr.uniform(.022, .060); W.tube('crk', [(a + math.cos(t + .25 * math.sin(k * 2.1 + i)) * (r * .85 + L * k / 5), -.0008, b + math.sin(t + .25 * math.sin(k * 2.1 + i)) * (r * .85 + L * k / 5)) for k in range(6)], [.0022 * (1 - k / 6.2) for k in range(6)], 6)
    def dr(d): d.text((300, 170), 'FORE!', font=F_(CH_, 230), fill=(170, 26, 34), anchor='mm'); d.text((300, 320), 'Sorry. Kev', font=F_(CH_, 104), fill=(28, 34, 84), anchor='mm')
    nt = pic_mat('fore', paper_img((600, 420), dr, (240, 232, 206), .3, 6), .85, bump=.05); paper(W, nt, .150, .105, (-.010, -.012, .070), (0, .08, 0), .009); hdart(W, (-.012, -.006, .106), (.12, 1, .10), '#1f8a4c', 'tung', 1.25, .4); macro(W, (.058, -.04, .060), .33, 'pub', az=14, el=6, f=9, k=.95, foc=(a, -.03, b), scale=.34)
@card
def db_bull():
    W = new(); M = bigboard(W); onboard(W, M, 20, 'B', (.02, 1, .02), 1.05, '#e2232a'); [W.tube('bmk' if emit('bmk', (1., .16, .10), .5, 3.) or 1 else '', [(r * math.sin(a), -.004, r * math.cos(a)) for a in np.linspace(0, 2 * pi, 97)[:-1]], .0007, 5, True) for r in (.026, .042)]; macro(W, (0, -.05, .0), .22, 'gold', az=-14, el=6, f=7, k=1.1, foc=(0, 0, 0))
@card
def db_bnb():
    W = new(); F = Fig('thone', -.16, 0, 12, shirt='#5a1f2a', sleeves='#5a1f2a', outfit=dict(kind='check', c2='#1f2a4a', c3='#d8c890'), eyes='closed', pants='#5a1f2a'); F.stance(.02); F.arm('R', .12, -.08, .28, elbow=(1, -.7, -.2), fwd=(-.4, .2, .8), axis=(0, 1, 0), curl=MUG); F.arm('L', .06, .31, .20, elbow=(1, -.4, .2), fwd=(-.6, .7, .2), axis=(-.5, .4, .5), curl=FLAT); F.look(-6, 7, -7); F.settle(); M = F.grip('R', UPV); simple('mugw', '#e9e4d8', .2, coat=.7, bump=.05)
    with W.m4(M @ Matrix.Scale(1.35, 4)): W.lathe('mugw', [(0, -.055), (.036, -.055), (.038, .035), (.035, .035), (.033, -.045), (0, -.045)], seg=36); W.lathe('tea' if simple('tea', '#7a3c14', .08, coat=1., bump=0.) or 1 else '', [(0, .022), (.0345, .022)], seg=30); W.tube('mugw', [(.036, 0, .02), (.062, 0, .012), (.062, 0, -.025), (.036, 0, -.036)], .005, 8)
    p = M.translation; smoke(W, [(p.x + .01 * i, p.y, p.z + .10 + .05 * i, .08 + .02 * i) for i in range(4)], .5, 5, .3); pub(W, 1.9, brd=None, wall='wl_cream', lamps=()); board_wall(W, .56, 1.86, 1.66); [dartin(W, n, r, 1.80, .56, 1.66, k=1.4, d=d) for n, r, d in ((20, 'S', (.1, 1, .1)), (5, 'S', (0, 1, .15)), (1, 'S', (-.1, 1, .1)))]; sign(W, 'B&B', .40, .22, (.44, 1.74, 1.22), bg='#e8e0c8', fg='#4a2a18', lamps=False); light('AREA', (-1.8, .4, 2.2), 80, (1., .86, .62), 1., (0, .8, 1.2)); go(W, F, 'hall', 1.36, dx=.12)
@card
def db_threebed():
    W = new(); bartop(W, 0, 1., -1.4, 1.4, .9, False); wood('bedw', '#5a3018', '#8a5630', '#b07a48', rough=(.25, .45), coat=.5); cloth('shee', '#f0ebde', None, 900.); cloth('blan', '#b3202a', '#8a141c', 700., sheen=.5); cloth('blan2', '#e8d8b4', None, 700.)      # three in a bed, tucked in
    with W.at(0, .02, 1., .30):
        w, L = .205, .275
        for y, h in ((L / 2 + .010, .150), (-L / 2 - .008, .072)): W.box('bedw', (w + .036, .014, h - .03), (0, y, .02 + (h - .03) / 2), r=.004, seg=3); W.box('bedw', (w + .05, .022, .014), (0, y, h), r=.005, seg=3); [(W.box('bedw', (.020, .020, h + .012), (g * (w / 2 + .012), y, (h + .012) / 2), r=.004), ball(W, 'bedw', (g * (w / 2 + .012), y, h + .024), .013, 20)) for g in (-1, 1)]
        [W.box('bedw', (.012, L, .026), (g * (w / 2 + .006), 0, .038), r=.003) for g in (-1, 1)]; W.box('shee', (w, L, .046), (0, 0, .050), r=.014, seg=5); X = (-.064, .0, .064)
        [W.grid('shee', lambda u, v, x=x: (x + .030 * (abs(2 * u - 1) ** .8) * (1 if u > .5 else -1), L / 2 - .038 + .028 * (2 * v - 1), .073 + .017 * (max(0, (1 - abs(2 * u - 1) ** 3)) * max(0, 1 - abs(2 * v - 1) ** 3)) ** .5), 24, 18) for x in X]
        for x, c, t in zip(X, ('#e2232a', '#e8b84a', '#2d6cc0'), (.06, -.05, .08)): hdart(W, (x + t * .20, -L / 2 + .030, .085), (t * .6, -1, -.03), c, 'tung', 1.42, .78)
        bump_ = lambda x: sum(.022 * math.exp(-((x - q) / .017) ** 2) for q in X)
        def bl(u, v): x = (u - .5) * (w + .046); e = max(0, abs(x) - w / 2) / .023; y = -L / 2 - .002 + .150 * v; return (x * (1 - .06 * e), y, .077 + bump_(x) * (.45 + .55 * min(1, v * 2.2)) * (1 - e) + .0022 * math.sin(38 * v + 17 * u) - .040 * e ** 1.4 + .004 * math.exp(-((v - 1) / .06) ** 2))
        W.grid('blan', bl, 90, 60); W.grid('blan2', lambda u, v: (lambda p: (p[0] * 1.004, p[1], p[2] + .0035 + .003 * math.sin(pi * v)))(bl(u, .84 + .19 * v)), 90, 14)
    turned(W, .10, .52, 1.36, 0., r=.30); pint(W, -.23, .20, 1., .55, 'beer_lager'); backbar(W, 2.2, -1.5, 1.5, rows=4); still(W, (.01, .0, 1.070), .42, 'pub', az=-16, el=26, scale=.42, f=4.5, k=.95)
@card
def db_167():
    W = new(); F = Fig('tbigmal', .0, .42, 4, shirt='#1c1e26'); F.stance(.02); F.look(-10, 0, 6); F.settle(); M = Matrix.Translation((.30, -.10, 1.44)) @ Matrix.Rotation(-.42, 4, 'Z') @ Matrix.Scale(1.0, 4); W.st.append(M); surround(W, r=.32, col='#141418'); board(W, True); W.st.pop(); [onboard(W, M, n, r, d, 1.15, '#e8b84a', roll=i) for i, (n, r, d) in enumerate(((20, 'T', (.05, 1, .1)), (19, 'T', (.1, 1, .05)), (20, 'B', (0, 1, .1))))]; pub(W, 2.3, brd=None); W.build(); rig('gold', (.05, .1, 1.45), 1.2, scale=1.1); shot((.08, .0, 1.40), 1.02, 0, 0, 80, 3.2, 0, (.2, -.05, 1.45))
@card
def db_164():
    W = new(); F = Fig('tshazza', -.24, 0, 28, shirt='#c4527c'); F.stance(.05); F.arm('L', .30, .40, .16, elbow=(1, 0, .2), fwd=(.35, .7, .6), axis=(-.5, .2, .6), curl=POINT); F.arm('R', .26, .10, .14, elbow=(1, -.5, 0), fwd=(-.2, .9, .3), axis=(-1, 0, .3), curl=FIST); F.look(4, 5, 5); F.settle(); pub(W, 1.9, brd=None, lamps=((-.8, 1.1, 2.1),)); board_wall(W, .46, 1.40, 1.70); [dartin(W, n, r, 1.34, .46, 1.70, k=1.5, d=d) for n, r, d in ((20, 'T', (.1, 1, .1)), (18, 'T', (-.1, 1, .14)), (20, 'B', (0, 1, .05)))]; confetti(W, (-.8, .8, -.2, 1., .9, 2.1), 40); go(W, F, 'pub', 1.36, dx=.18, f=2.8)
@card
def db_161():
    W = new(); F = Fig('tpete', -.24, 0, 22, shirt='#17335e'); F.stance(.02); F.arm('L', .20, .24, .32, elbow=(1, -.4, .1), fwd=(.1, .7, .7), axis=(-.4, .5, .5), curl=PINCH); F.arm('R', .27, .20, .14, elbow=(1, -.4, 0), fwd=(-.1, .95, .2), axis=(-1, 0, .3), curl=FIST); F.look(-8, 5, -5); F.settle()
    def dr(d): w = 700; ct(d, w, 90, '161', 190); d.line([(120, 190), (580, 186)], fill=230, width=8); [ct(d, w, 290 + i * 130, t, 128) for i, t in enumerate(('T20', 'T17', 'BULL'))]; ct(d, w, 720, 'OUT!', 150); d.ellipse([170, 640, 530, 800], outline=255, width=9)
    easel(W, .36, .02, -.22, chalk('s161', (700, 860), dr), .56, .70, 1.72); t = F.tip('L', 'Index'); W.tube('chalk' if simple('chalk', '#ece9df', .95) or 1 else '', [t + V3((-.01, 0, -.01)), t + V3((.045, .015, .03))], .007, 10); pub(W, 2.2, brd=None); go(W, F, 'pub', 1.34, dx=.24)
@card
def db_marker():
    W = new(); F = Fig('trangi', .06, 0, -10, shirt='#1d3a30', hair=('#8a8780', .55, 1.2)); F.stance(.01); F.arm('L', .02, -.06, .27, elbow=(1, -.7, -.1), fwd=(-.8, .3, .5), axis=(.2, 1, .3), curl=GRIP); F.arm('R', .10, .14, .27, elbow=(1, -.6, .1), fwd=(-.3, .9, .4), axis=(-.5, .1, .8), curl=PINCH); F.look(6, -3, 3); F.settle(); shades(W, F, 'reader', '#8f1a20'); c = F.palm('L'); pm = pic_mat('sheet501', paper_img((500, 680), lambda d: (d.text((250, 60), 'MATCH 4', font=F_(BB, 84), fill=(30, 30, 40), anchor='mm'), [d.text((130 + 240 * (i % 2), 160 + (i // 2) * 84), t, font=F_(CH_, 72), fill=(30, 40, 90), anchor='mm') for i, t in enumerate(('501', '501', '441', '401', '341', '301', '200', '121', '60', '40', '20', '40'))]), (238, 234, 222), .2), .85)
    with W.at(c.x - .01, c.y - .03, c.z + .10, .2, -.28, .06): W.box('wd_bar', (.23, .010, .32), (0, .008, 0), r=.004); paper(W, pm, .21, .29, (0, 0, -.005), curl=.003); W.box('chrome', (.08, .02, .03), (0, -.008, .150), r=.005)
    t = F.tip('R', 'Index'); W.tube('blk_paint', [t + V3((-.01, -.005, -.035)), t + V3((.015, 0, .07))], .0055, 10); pub(W, 2.0, brd=None); slate(W, score('mk', [501, 441, 341, 200, 60], [501, 401, 301, 121, 40]), .46, .60, (-.60, 1.92, 1.68), frame='wd_bar'); go(W, F, 'pub', 1.24)
@card
def db_shotgun():
    W = new(); B_ = Fig('tmatt', -.30, .28, 24, shirt='#6a6a6e'); B_.stance(.02); up2(B_, 'LR', .34, .02, .22, OPEN, (1, -.5, -.1)); B_.look(-2, 1, 6); B_.settle(); F = Fig('tgaz', .22, -.02, -10, shirt='#17335e', eyes='wink'); F.stance(.02); F.arm('L', .22, .08, .20, elbow=(1, -.6, 0), fwd=(-.6, .75, .1), axis=(-.4, .5, -.4), curl=POINT, thumb='up'); F.arm('R', .24, -.24, .06, elbow=(1, -.2, -.5), fwd=(-.8, -.3, .3), curl=FIST); F.look(4, 2, 5); F.settle(); pub(W, 2.1, brd=(-.78, 1.72, 1.)); dartin(W, 1, 'D', 2.0, -.78, 1.72, k=1.4); go(W, F, 'pub', 1.30, dx=-.12)

# ------------------------------------------------ never rolled
@card
def ninex():
    W = new(); M = bigboard(W, (.0, 0, 0)); a, b = at_board(12, 'D'); 
    for i in range(8): t = i / 7; q = V3((-.30 + .27 * t, -.62 + .54 * t, .30 - .175 * t + .10 * math.sin(pi * t))); hdart(W, q, (.40, 1, -.18 - .25 * t), '#e8b84a', 'gold_b', .78, .4 + i * .5, '#17130a')
    onboard(W, M, 20, 'T', (.12, 1, -.05), 1.05, '#e8b84a', barrel='gold_b'); glare(W, 0, -.012, .103, .10, 8.); macro(W, (-.07, -.20, .165), .44, 'gold', az=-34, el=6, f=9, k=1.25, foc=(-.04, -.10, .14))
@card
def ticket():
    W = new(); food('corkb', '#a87a4a', '#7a5430', .9, 90., 1.2, sss=0.); W.box('corkb', (1.2, .03, 1.4), (0, .02, 1.4)); W.box('wd_dark', (.06, .05, 1.4), (-.33, 0, 1.4), r=.01)
    def dr(d): d.rounded_rectangle([24, 24, 976, 476], 20, outline=(150, 32, 30), width=9); d.line([(760, 30), (760, 470)], fill=(150, 32, 30), width=6); d.text((390, 95), 'EXHIBITION NIGHT', font=F_(BB, 104), fill=(150, 32, 30), anchor='mm'); d.text((390, 215), 'THE POWER', font=F_(AN, 118), fill=(30, 26, 22), anchor='mm'); d.text((390, 325), 'v  ALL COMERS', font=F_(BB, 84), fill=(30, 26, 22), anchor='mm'); d.text((390, 415), 'KAURI ARMS  ·  DOORS 6PM', font=F_(BC, 48), fill=(90, 60, 40), anchor='mm'); d.text((865, 200), 'ADMIT', font=F_(BB, 82), fill=(150, 32, 30), anchor='mm'); d.text((865, 310), 'ONE', font=F_(AN, 130), fill=(150, 32, 30), anchor='mm')
    tm = pic_mat('tick', paper_img((1000, 500), dr, (232, 212, 164), .75, 5), .85, bump=.1); paper(W, tm, .34, .17, (.01, -.010, 1.44), (0, -.10, 0), .008); pin(W, .02, -.022, 1.505); im = Image.new('RGB', (420, 300)); d = ImageDraw.Draw(im); [d.line([(0, y), (420, y)], fill=(40, 10, 12)) for y in range(300)]; d.ellipse([140, 30, 280, 170], fill=(20, 18, 16), outline=(210, 40, 36), width=10); [d.pieslice([155, 45, 265, 155], i * 18, i * 18 + 18, fill=(214, 196, 152) if i % 2 else (20, 18, 16)) for i in range(20)]; [d.ellipse([x, 190 + (i % 3) * 22, x + 50, 250 + (i % 3) * 22], fill=(14, 10, 10)) for i, x in enumerate(range(-10, 420, 34))]; ph = pic_mat('snap', im, .25, coat=.5); W.box('wb_white', (.215, .003, .165), (-.05, -.004, 1.60), (0, .09, 0), r=.001)
    with W.at(-.05, -.007, 1.60, 0, 0, .09): W.pic(ph, .195, .14, (0, 0, .0))
    pin(W, -.05, -.018, 1.672, 'pinr'); mt = paper_img((400, 400), lambda d: (d.ellipse([10, 10, 390, 390], outline=(150, 32, 30), width=12), d.text((200, 150), 'To my mate', font=F_(CH_, 54), fill=(28, 34, 84), anchor='mm'), d.text((200, 230), 'The Power', font=F_(CH_, 78), fill=(28, 34, 84), anchor='mm')), (216, 196, 150), .6); cmn = pic_mat('mat_', mt, .9)
    with W.at(.105, -.008, 1.285): W.grid(cmn, lambda u, v: (.062 * v * math.cos(2 * pi * u), 0, .062 * v * math.sin(2 * pi * u)), 41, 3)
    W.box('corkb', (.001, .001, .001), (9, 9, 9)); g = W.g[cmn]; g.U = [np.c_[(np.array(q)[:, 0] - .105) / .124 + .5, (np.array(q)[:, 2] - 1.285) / .124 + .5] if len(q) == 41 * 3 else u for q, u in zip(g.V, g.U)]; pin(W, .105, -.020, 1.335); hdart(W, (.17, -.0, 1.58), (-.2, 1, -.12), '#e2232a', k=1.); bartop(W, -.20, 1.13, -1, 1, .3, False); pint(W, -.13, -.17, 1.13, .6, 'beer_ale'); still(W, (.0, -.03, 1.435), .56, 'moody', az=-8, el=2, scale=.5, f=5.5, k=1.35)
