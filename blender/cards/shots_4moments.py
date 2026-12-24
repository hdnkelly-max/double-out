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
def macro(W, look, size, rg='moody', az=-28, el=10, f=5.6, k=1., foc=None, roll=0, kaz=-58, kel=40, lens=100, deep=True, flip=False):
    """board close-ups: warm raking key, pub lights far behind"""
    if deep: [W.box('wd_dado', (.118, .02, 3.), (-1.8 + i * .12, .055, 0), r=.005, seg=2, grain='z') for i in range(31)]; light('AREA', (V3(look) + V3((.45, -.75, .55)))[:], 7 * k, kelvin(3000), .5, look, name='wall')
    still(W, look, size, rg, az, el, lens, f, k, .30, kaz, kel, foc, roll, flip)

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
    W = new(); M = bigboard(W); p = onboard(W, M, 20, 'T', (.20, 1, .10), 1.05, '#8f1a20', roll=.2); d = (M.to_3x3() @ V3((.20, 1, .10))).normalized(); tail = p - d * .148; hdart(W, tail + d * .004, V3((.05, 1, -.03)), '#e8b84a', 'tung', 1.05, .8); [ball(W, 'emb' if emit('emb', (1., .7, .3), 1., 22.) or 1 else '', (tail + V3((W.jit(.03), W.jit(.03), W.jit(.03))))[:], .0009, 6) for _ in range(26)]; macro(W, (tail + V3((.0, .03, .0)))[:], .30, az=-46, el=8, f=9, k=1.15, foc=tail)
@card
def bullfinish():
    W = new(); M = bigboard(W); p = onboard(W, M, 20, 'B', (-.22, 1, .20), 1.05, '#1f8a4c'); macro(W, (.018, -.05, .018), .235, az=34, el=14, f=7, k=1.1, foc=(0, 0, .005), roll=-6)
@card
def ton40():
    W = new(); M = bigboard(W); [onboard(W, M, 20, 'T' if i < 2 else 'S', d, 1.05, '#d1161f', o, roll=.3 + i) for i, (d, o) in enumerate((((.10, 1, .06), (-.008, .0)), ((-.05, 1, .14), (.007, .001)), ((.02, 1, .0), (.0, -.004))))]; macro(W, (.005, -.05, .118), .30, az=-30, el=6, f=7, k=1.1, foc=(0, -.01, .11), roll=4)
@card
def shanghai():
    W = new(); M = bigboard(W); [onboard(W, M, 20, r, d, 1.05, '#c9554a', roll=.3 + i) for i, (r, d) in enumerate((('T', (.06, 1, .10)), ('D', (-.04, 1, .16)), ('S', (.10, 1, .02))))]; simple('lant', '#b8161c', .6, sss=.4)
    for x, z in ((-.62, .42), (.50, .60), (.86, .15)): W.lathe('lantg' if emit('lantg', (1., .22, .06), 3., 7.) or 1 else '', [(.03, -.10), (.09, -.06), (.105, 0), (.09, .06), (.03, .10)], (x, 1.6, z), seg=24); NOSHADOW.add('lantg')
    macro(W, (.0, -.05, .135), .30, az=-36, el=4, f=8, k=1.1, foc=(0, -.02, .135))
@card
def bigfish():
    W = new(); bucket_ = None; tabletop(W, .15, 0, -1.4, 1.4, 1.1); M = bigboard(W, (-pi / 2 + .20, 0, .0), (0, .02, .075), 1.); beer('bw', '#cfe6ea', .0); Mt = Matrix.Translation((.03, .03, .40)) @ Matrix.Rotation(.12, 4, 'Z') @ Matrix.Rotation(-1.02, 4, 'Y') @ Matrix.Rotation(.18, 4, 'X'); fish(W, Mt, 'snapper', .50); splash((0, .04, .06), 170, .34, 4, 1.05, .60); [onboard(W, M, 20, r, d, 1.1, '#e8b84a', o, roll=i) for i, (r, d, o) in enumerate((('T', (.1, 1, .1), (.0, .0)), ('T', (-.12, 1, .12), (.010, .0))))]; r = random.Random(3); [W.box('wl_green', (5, .05, 3), (0, 2.6, .8))]; bokeh(W, [(r.uniform(-1.1, 1.1), 2.4, r.uniform(.3, 1.5), .03, 2700) for _ in range(11)], 26.); still(W, (.02, 0, .345), .86, 'gold', el=14, scale=.6, f=5., k=1.1, kaz=-46)
@card
def back2back():
    W = new(); M = bigboard(W); [onboard(W, M, 20, 'T', d, 1.0, c, o, roll=i * .7) for i, (d, o, c) in enumerate((((.12, 1, .04), (-.010, -.002), '#e8b84a'), ((-.02, 1, .14), (-.003, .002), '#e8b84a'), ((.05, 1, -.06), (.004, -.002), '#e8b84a')))]; [flame(W, x, .020 - .004 * i, .165, .20, .30, 3 + i, 2.4) for i, x in enumerate((-.13, .12, -.01))]; macro(W, (.0, -.05, .135), .36, 'gold', az=-22, el=2, f=8, k=1., foc=(0, -.03, .11))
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
    W = new(); M = bigboard(W); a, b = at_board(20, 'T'); c = V3((a + .002, -.0050, b + .008)); metal('flyb', '#1f5a4a', .22, '#12203a', .5); simple('flye', '#a01c14', .15, coat=1., bs=4000.); s = 2.9
    with W.at(c.x, c.y, c.z, 0, 0, .5, s):
        ball(W, 'flyb', (0, -.0022, -.0052), .0036, 20, (.85, .72, 1.5)); ball(W, 'flyb', (0, -.0026, .0012), .0030, 20, (1, .9, 1.1)); ball(W, 'flyb', (0, -.0026, .0056), .0022, 18); [ball(W, 'flye', (g * .0014, -.0032, .0060), .00155, 16, (.9, .9, 1.2)) for g in (-1, 1)]
        glass('wing', '#dfe8ea', .02, 1.1, smudge=.1); [W.grid('wing', lambda u, v: (g * (.0010 + .0062 * v ** .8 + (u - .5) * .0042 * math.sin(pi * v) ** .6), -.0062 - .0010 * math.sin(pi * v), .0010 - .0125 * v), 10, 14) for g in (-1, 1)]; [W.tube('flyb', [(g * .001, -.002, z0), (g * (.0052 + q), -.0050, z0 + dz * .5), (g * (.0078 + q), 0., z0 + dz)], [.0004, .0003, .0002], 5) for g in (-1, 1) for z0, dz, q in ((.002, .006, 0), (.0, .0, .001), (-.002, -.007, 0))]
    hdart(W, (c.x + .034, c.y - .060, c.z + .024), (-.30, 1, -.20), '#e2232a', 'tung', 1.05, .5); macro(W, (.012, -.03, .120), .125, az=24, el=14, f=11, k=1.15, foc=(c.x, c.y, c.z))
@card
def loan():
    W = new(); M = bigboard(W); dr = lambda d: (d.text((300, 110), 'I.O.U.', font=F_(CH_, 150), fill=(28, 34, 84), anchor='mm'), d.text((300, 270), '$200', font=F_(CH_, 170), fill=(170, 26, 34), anchor='mm'), d.line([(150, 345), (450, 338)], fill=(170, 26, 34), width=8), d.text((300, 420), 'back Friday,', font=F_(CH_, 84), fill=(28, 34, 84), anchor='mm'), d.text((300, 500), 'honest', font=F_(CH_, 84), fill=(28, 34, 84), anchor='mm'), d.text((400, 640), 'Kev', font=F_(CH_, 130), fill=(28, 34, 84), anchor='mm')); pm = pic_mat('iou', paper_img((600, 740), dr, (236, 226, 196), .6), .85, bump=.1); paper(W, pm, .150, .185, (.018, -.006, .030), (0, .10, 0), .010, 2); hdart(W, (.060, .003, .118), (-.30, 1, .10), '#1f8a4c', 'tung', 1.05, .5); simple('coin', '#b98d3c', .3, .9); macro(W, (.012, -.02, .032), .285, az=16, el=8, f=9, k=1.15, foc=(.015, -.01, .04), roll=3)
@card
def bounceout():
    W = new(); M = bigboard(W, (0, 0, .0)); p = V3((-.052, -.105, .128)); hdart(W, p, (.35, .75, .42), '#d1161f', 'tung', 1.05, .4); a, b = at_board(5, 'T', (.012, .002)); emit('emb', (1., .72, .32), 1., 34.); r = random.Random(3); [W.tube('emb', [(a + math.cos(t) * q * .3, -.004 - q * .35, b + math.sin(t) * q * .3), (a + math.cos(t) * q, -.006 - q, b + math.sin(t) * q)], [.0007, .0002], 5) for t, q in [(r.uniform(0, 6.28), r.uniform(.012, .038)) for _ in range(34)]]; glare(W, a, -.008, b, .055, 9.); macro(W, (-.03, -.06, .125), .30, az=-34, el=8, f=8, k=1.15, foc=(-.052, -.10, .128))
@card
def bagofnails():
    W = new(); M = bigboard(W, (0, 0, 0)); [onboard(W, M, n, r, d, 1.0, c, o, roll=i) for i, (n, r, d, c, o) in enumerate(((5, 'S', (.35, 1, .2), '#d1161f', (0, 0)), (12, 's', (-.3, 1, -.1), '#1f8a4c', (0, 0)), (18, 'D', (-.25, 1, .35), '#2d6cc0', (.02, .03)), (3, 'S', (.2, 1, -.3), '#e8b84a', (0, 0))))]; hdart(W, (-.085, -.0, -.215), (.1, 1, .3), '#8a3aa0', k=1.); simple('nail_', '#8a8f94', .3, .9); macro(W, (0, -.02, .0), .56, az=-20, el=8, f=9, k=1.25, foc=(0, 0, .05), lens=90)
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
    W = new(); M = bigboard(W); onboard(W, M, 20, 'D', (.05, 1, .10), 1.05, '#e2232a'); macro(W, (0, -.045, .150), .235, 'gold', az=-28, el=0, f=8, k=1.05, foc=(0, -.01, .166))
def aimer(W, key, num, bx=.52, by=.62, yaw=62, x=-.30, turn_=-.55, fl='#d1161f', **k):
    """side-on at the line, the board turned to us so we can see which double the dart is on its way to"""
    F = Fig(key, x, .05, yaw, **k); F.stance(.0, .10); F.lean(-8); F.aimthrow(); F.arm('L', .16, -.20, .22, elbow=(.8, -.5, -.6), axis=(0, 1, .2), curl=GRIP); F.look(-8, 1); F.settle(); M = Matrix.Translation((bx, by, 1.52)) @ Matrix.Rotation(turn_, 4, 'Z'); W.st.append(M); surround(W, r=.31, col='#7c1217'); board(W, True); W.st.pop(); onboard(W, M, num, 'D', (-.1, 1, .1), 1.45, fl); return F
@card
def db_16():
    W = new(); F = aimer(W, 'tjosh', 16, shirt='#17335e', outfit=dict(kind='panel', c2='#c8d2dc')); darthand(W, F, 'R', 1, sc=1.6); fistdarts(W, F, 'L', 1); pub(W, 2.3, brd=None); go(W, F, 'pub', 1.30, dx=.27, f=3.)
@card
def db_8():
    W = new(); F = aimer(W, 'tblair', 8, shirt='#1d4a52', outfit=dict(kind='panel', c2='#e8b84a'), fl='#2d6cc0'); darthand(W, F, 'R', 1, '#2d6cc0', sc=1.6); fistdarts(W, F, 'L', 1, '#2d6cc0'); pub(W, 2.3, brd=None); crowdrow(W, 1.6, 3, .8, ('stand', 'clap', 'drink'), 6, x=-.4); go(W, F, 'pubcool', 1.30, dx=.27, f=3.)
@card
def db_4():
    W = new(); F = aimer(W, 'thone', 4, shirt='#5a4a34', outfit=dict(kind='check', c2='#2a2018'), hat=True, fl='#e8b84a'); flatcap(W, F, '#6a5a3a'); darthand(W, F, 'R', 1, '#e8b84a', sc=1.6); rtable(W, .06, -.42, .22, .92); pint(W, .06, -.42, .92, .6, 'beer_ale'); pub(W, 2.3, brd=None, lamps=((-.3, 1.0, 2.1),)); go(W, F, 'pub', 1.30, dx=.27, f=3.)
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
    W = new(); M = bigboard(W); [onboard(W, M, 20, 'T', d, 1.05, c, o, roll=.2 + i * .9) for i, (d, o, c) in enumerate((((.16, 1, .02), (-.011, -.001), '#e2232a'), ((-.02, 1, .16), (0, .0005), '#f4f0e8'), ((-.16, 1, -.02), (.011, -.001), '#2d6cc0')))]; macro(W, (0, -.055, .103), .235, 'pub', az=8, el=10, f=9, k=1.1, foc=(0, -.02, .103))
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
    onboard(W, M, 20, 'T', (.12, 1, -.05), 1.05, '#e8b84a', barrel='gold_b'); glare(W, 0, -.012, .103, .10, 8.); macro(W, (-.07, -.20, .165), .46, 'gold', az=-34, el=6, f=9, k=.9, foc=(-.04, -.10, .14))
@card
def ticket():
    W = new(); food('corkb', '#a87a4a', '#7a5430', .9, 90., 1.2, sss=0.); W.box('corkb', (1.2, .03, 1.4), (0, .02, 1.4)); W.box('wd_dark', (.06, .05, 1.4), (-.33, 0, 1.4), r=.01)
    def dr(d): d.rounded_rectangle([24, 24, 976, 476], 20, outline=(150, 32, 30), width=9); d.line([(760, 30), (760, 470)], fill=(150, 32, 30), width=6); d.text((390, 95), 'EXHIBITION NIGHT', font=F_(BB, 104), fill=(150, 32, 30), anchor='mm'); d.text((390, 215), 'THE POWER', font=F_(AN, 118), fill=(30, 26, 22), anchor='mm'); d.text((390, 325), 'v  ALL COMERS', font=F_(BB, 84), fill=(30, 26, 22), anchor='mm'); d.text((390, 415), 'KAURI ARMS  ·  DOORS 6PM', font=F_(BC, 48), fill=(90, 60, 40), anchor='mm'); d.text((865, 200), 'ADMIT', font=F_(BB, 82), fill=(150, 32, 30), anchor='mm'); d.text((865, 310), 'ONE', font=F_(AN, 130), fill=(150, 32, 30), anchor='mm')
    tm = pic_mat('tick', paper_img((1000, 500), dr, (232, 212, 164), .75, 5), .85, bump=.1); paper(W, tm, .34, .17, (.01, -.010, 1.44), (0, -.10, 0), .008); pin(W, .02, -.022, 1.505); im = Image.new('RGB', (420, 300)); d = ImageDraw.Draw(im); [d.line([(0, y), (420, y)], fill=(40, 10, 12)) for y in range(300)]; d.ellipse([140, 30, 280, 170], fill=(20, 18, 16), outline=(210, 40, 36), width=10); [d.pieslice([155, 45, 265, 155], i * 18, i * 18 + 18, fill=(214, 196, 152) if i % 2 else (20, 18, 16)) for i in range(20)]; [d.ellipse([x, 190 + (i % 3) * 22, x + 50, 250 + (i % 3) * 22], fill=(14, 10, 10)) for i, x in enumerate(range(-10, 420, 34))]; ph = pic_mat('snap', im, .25, coat=.5); W.box('wb_white', (.215, .003, .165), (-.05, -.004, 1.60), (0, .09, 0), r=.001)
    with W.at(-.05, -.007, 1.60, 0, 0, .09): W.pic(ph, .195, .14, (0, 0, .0))
    pin(W, -.05, -.018, 1.672, 'pinr'); mt = paper_img((400, 400), lambda d: (d.ellipse([10, 10, 390, 390], outline=(150, 32, 30), width=12), d.text((200, 150), 'To my mate', font=F_(CH_, 54), fill=(28, 34, 84), anchor='mm'), d.text((200, 230), 'The Power', font=F_(CH_, 78), fill=(28, 34, 84), anchor='mm')), (216, 196, 150), .6); cmn = pic_mat('mat_', mt, .9)
    with W.at(.105, -.008, 1.285): W.grid(cmn, lambda u, v: (.062 * v * math.cos(2 * pi * u), 0, .062 * v * math.sin(2 * pi * u)), 41, 3)
    W.box('corkb', (.001, .001, .001), (9, 9, 9)); g = W.g[cmn]; g.U = [np.c_[(np.array(q)[:, 0] - .105) / .124 + .5, (np.array(q)[:, 2] - 1.285) / .124 + .5] if len(q) == 41 * 3 else u for q, u in zip(g.V, g.U)]; pin(W, .105, -.020, 1.335); hdart(W, (.17, -.0, 1.58), (-.2, 1, -.12), '#e2232a', k=1.); bartop(W, -.20, 1.13, -1, 1, .3, False); pint(W, -.13, -.17, 1.13, .6, 'beer_ale'); still(W, (.0, -.03, 1.435), .56, 'moody', az=-8, el=2, scale=.5, f=5.5, k=1.35)
