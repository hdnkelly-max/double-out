"""Ally Pally Legends (18-20, 58-64) and the pros of the Big Stage set (200, 201, 203).
Real people are never given someone else's face: each is shot from behind on the big stage, name on the shirt, with the one thing you would know them by."""
from common import *

def rose(W, x, y, z, r, col=(.55, .72, 1.)):
    """the Great Hall's rose window, high at the back"""
    simple('stonek', '#1c1a1c', .8); emit('rosew', col, .4, 1.5); emit('rosew2', (1., .72, .42), .4, 1.3); W.box('stonek', (r * 9, .2, r * 7), (x, y + .3, z - r * 1.5)); W.lathe('rosew', [(0, 0), (r, 0)], (x, y, z), (pi / 2, 0, 0), 64); W.lathe('rosew2', [(0, -.01), (r * .30, -.01)], (x, y, z), (pi / 2, 0, 0), 48)
    for i in range(16): a = i * pi / 8; W.tube('stonek', [(x + r * .3 * math.cos(a), y - .03, z + r * .3 * math.sin(a)), (x + r * math.cos(a), y - .03, z + r * math.sin(a))], r * .035, 6); W.tube('stonek', [(x + r * .80 * math.cos(a) + r * .15 * math.cos(b), y - .03, z + r * .80 * math.sin(a) + r * .15 * math.sin(b)) for b in np.linspace(0, 2 * pi, 17)[:-1]], r * .022, 6, True)
    [W.tube('stonek', [(x + q * math.cos(a), y - .03, z + q * math.sin(a)) for a in np.linspace(0, 2 * pi, 65)[:-1]], r * .045, 8, True) for q in (r * .3, r * .62, r)]
def housefront(W, cols, warm=(1., .70, .40), rows=7, haze=1., seed=4, phones=.35, kinds=('cheer', 'one', 'cheer', 'clap'), y0=2.0, near=True, rosez=3.3, fans=None):
    """what the player sees: the crowd on the long tables, the hall behind, beams coming over their heads"""
    r = random.Random(seed); simple('gloss', '#07070a', .12, coat=.8, bump=.05); W.box('gloss', (7, 2.8, .1), (0, .2, -.05)); W.box('blk_paint', (7, .1, .5), (0, 1.62, -.22)); n = emit('stlip', cols[0], 5., 12.); W.box(n, (7, .03, .03), (0, 1.56, .012))
    audience(W, y0, rows, 3.6, .11, .62, seed, 0, kinds, -.86, .52, 13, phones); rose(W, .0, 13., rosez, 1.35); [W.box('stonek', (.5, .5, 7), (g * x, 11.5, 2.), r=.05) for g in (-1, 1) for x in (2.4, 5.2)]
    for i, (x, tx) in enumerate(((-3.2, -.7), (-1.7, 1.6), (1.7, -1.6), (3.2, .7))): c = cols[i % len(cols)]; mover(W, (x, 9.5, 5.2), (tx * .6, 1.0, 1.0), c, 70, .55 * haze, 10., .8)
    truss(W, (-6, 9.6, 5.5), (6, 9.6, 5.5)); light('AREA', (0, .9, 4.4), 210, warm, 4.5, (0, 4., .4), size_y=1.4, name='wash'); smoke(W, [(-1.4, 5., 1.9, 2.6), (1.5, 6., 2., 2.8), (0, 7.5, 2.4, 3.)], .06, 6, .20)
def back(name, nick, col=(244, 240, 232), nc=None, w=.165, z=.585):
    a = lbl(name, col, AN, px=190); b = lbl(nick, nc or col, BC, px=110); wa = min(w, .052 * a[1]); wb = min(w * .92, .021 * b[1]); return [dict(img=a, w=wa, at=(0, z), back=True), dict(img=b, w=wb, at=(0, z - wa / a[1] * .5 - wb / b[1] * .62), back=True)]
def legend(key, name, nick, shirt, out, act, cols, size=1.32, yaw=180, rims=((-1, None), (1, None)), hair=None, skin=None, wear=None, txt=(244, 240, 232), nc=(232, 184, 74), board_=False, sch='red', after=None, az=0, el=1, dx=0., k=1., z=None, **kw):
    W = new(); F = Fig(key, 0, 0, yaw, shirt=shirt, outfit=out, hair=hair, skin=skin, chest=back(name, nick, txt, nc)); F.stance(.03); act(W, F); F.settle(); [q() for q in getattr(F, 'after', [])]; wear and wear(W, F)
    stage(W, sch, 3.4, bs=1.35, bz=1.72, beams=6, haze=.9) if board_ else housefront(W, cols, **kw); after and after(W, F); W.build(); h = F.pos('Head') + V3((0, 0, .22)); cA = cols[0]; cB = cols[-1]
    light('AREA', h + V3((-1.35, -1.55, .75)), 34 * k, kelvin(4500), .8, h - V3((0, 0, .25)), name='key'); light('AREA', h + V3((1.5, -1.7, .1)), 9 * k, (.8, .88, 1.), 1.5, h - V3((0, 0, .3)), name='fill')
    for g, c in ((-1, cA), (1, cB)): light('AREA', h + V3((g * 1.05, 1.10, .85)), 95 * k, tuple(.35 + .65 * v for v in c), .6, h - V3((0, 0, .1)), name='rim', size_y=1.2)
    light('AREA', h + V3((0, 1.0, 1.35)), 46 * k, (1., .93, .84), .8, h, name='top'); shot((dx, 0, z if z is not None else h.z - size * .245), size, az, el, 78, 3.2, 0, h + V3((0, -.12, -.1))); return F
GOLD, RED, BLUE, WHITE, GREEN, ORANGE, PINK, ICE, PURP = (1., .62, .22), (1., .12, .09), (.22, .42, 1.), (1., .95, .88), (.14, 1., .32), (1., .42, .08), (1., .18, .58), (.55, .82, 1.), (.55, .20, 1.)
hold = lambda F, *a: setattr(F, 'after', list(a))

@card
def taylor():      # sixteen of them, arms up, the room is his
    legend('tgraham', 'TAYLOR', 'THE POWER', '#0f1013', dict(kind='panel', c2='#b01a22'), lambda W, F: (up2(F, 'LR', .30, .42, .04), F.look(0, 6)), (GOLD, RED, GOLD), hair=('#3a2a20', .9, 1.), wear=lambda W, F: None)
@card
def littler():     # the throw everyone films
    def a(W, F): F.arm('R', .16, .40, .22, elbow=(.8, -.1, .5), fwd=(-.1, .9, .3), axis=(-.4, .3, -1), curl=PINCH); F.arm('L', .28, .26, .10, elbow=(1, -.2, .1), fwd=(0, 1, .1), axis=(-1, 0, .3), curl=GRIP); F.look(0, 3); hold(F, lambda: darthand(W, F, 'R', 1, '#f0c22c', sc=1.7, d=F.d(-.25, .35, .9)), lambda: fistdarts(W, F, 'L', 2, '#f0c22c', 1.5))
    legend('tpete', 'LITTLER', 'THE NUKE', '#4a1d8c', dict(kind='panel', c2='#f0b81c'), a, (PURP, GOLD, PURP), nc=(255, 206, 60), kinds=('cheer', 'cheer', 'one'), phones=.7, seed=6)
@card
def mvg():         # shaved head, green everything, knees bent, roaring
    legend('tscott', 'VAN GERWEN', 'MIGHTY MIKE', '#1c8a3a', dict(kind='panel', c2='#0a3c1c'), lambda W, F: (F.lean(9), [F.arm(s, .33, .12, .10, elbow=(1, -.4, -.1), fwd=(-.05, .95, .2), axis=(-1, .1, .3), curl=FIST) for s in 'LR'], F.look(0, 14)), (GREEN, WHITE, GREEN), nc=(214, 255, 160), seed=8)
@card
def price():       # the ice comes up
    def ice(W, F): simple('icek', '#cfe8f6', .08, coat=1., sss=.4, bump=.2); [W.lathe('icek', [(r_, 0), (r_ * .8, h * .5), (0, h)], (x, y, 0), (W.jit(.25), W.jit(.25), 0), 6) for x, y, r_, h in [(g * (.42 + .16 * i), .55 - .12 * i, .10 - .012 * i, .95 - .14 * i) for g in (-1, 1) for i in range(5)]]; smoke(W, [(-.7, .9, .55, 1.3), (.75, 1., .5, 1.3), (0, 1.2, .5, 1.5)], .35, 5, .5)
    legend('thaupai', 'PRICE', 'THE ICEMAN', '#0c2348', dict(kind='panel', c2='#cfe4f2'), lambda W, F: (up2(F, 'LR', .36, .30, .06, FIST, (1, -.2, .1)), F.look(0, 10)), (ICE, BLUE, ICE), hair=('#1c1612', .8, .8), skin=((222, 170, 144), .85, 1.15), after=ice, nc=(170, 220, 255))
@card
def wright():      # you only need the mohawk
    def mo_(W, F):
        [hairstrands('moh%d' % i, c, F, (lambda a, b: (lambda rng: (lambda y: ((rng.normal() * .012, y, F.crownz(round(y, 2)) - .008 if y < .11 else F.eyez() + .16 - (y - .11) * 2.2), (rng.normal() * .16, (y + .01) * 5., 1. if y < .11 else .35)))(-.09 + .235 * (a + (b - a) * rng.random()))))(i / 6, (i + 1) / 6), .125, 2200, (0, 0, .02), .03, .0016, c2, 4 + i) for i, (c, c2) in enumerate((('#8a2ad8', '#c88aff'), ('#e2232a', '#ff6a5a'), ('#f08a1c', '#ffc04a'), ('#f2d21c', '#fff07a'), ('#2fae4a', '#8cf07a'), ('#1f6fd8', '#7ac0ff')))]
    legend('tmatt', 'WRIGHT', 'SNAKEBITE', '#d8421c', dict(kind='panel', c2='#1f9a4a'), lambda W, F: (F.arm('R', .24, .44, .06, elbow=(1, .0, .1), fwd=(0, 1, .05), axis=(-1, 0, .3), curl=VICT), F.arm('L', .30, -.24, .02, elbow=(1, -.1, -.6), fwd=(-.8, -.3, .3), curl=FIST), F.look(0, 3)), (BLUE, PURP, BLUE), size=1.40, hair=('#c08a70', .95, 1.2), wear=mo_, nc=(255, 226, 60), z=None)
@card
def smith():       # the greatest leg: the board as he left it
    def pins(W, F): [dartin(W, n, q, 3.27, 0, 1.72, s=1.35, k=1.7, fl='#e8b84a', d=d_, off=o) for n, q, d_, o in ((20, 'T', (.1, 1, .1), (-.008, 0)), (19, 'T', (-.1, 1, .1), (0, 0)), (12, 'D', (0, 1, .1), (0, 0)))]
    legend('tbenrobb', 'SMITH', 'BULLY BOY', '#142c72', dict(kind='panel', c2='#c01f26'), lambda W, F: (headhold(F), F.look(0, 6)), (BLUE, WHITE, RED), board_=True, sch='blue', after=pins, size=1.42)
@card
def barneveld():   # carried by the orange
    legend('tcody', 'VAN BARNEVELD', 'BARNEY', '#ee6a12', dict(kind='panel', c2='#15161a'), lambda W, F: (up2(F, 'LR', .38, .30, .06, OPEN, (1, -.2, .1)), F.look(0, 6)), (ORANGE, WHITE, ORANGE), hair=('#a89c8c', .9, 1.3), nc=(255, 240, 220), warm=(1., .52, .18), seed=9, kinds=('cheer', 'cheer', 'cheer', 'clap'), phones=.15)
@card
def sherlock():    # the night she beat the men
    legend('tfallon', 'SHERLOCK', 'QUEEN OF THE PALACE', '#c01f78', dict(kind='panel', c2='#1a1420'), lambda W, F: (F.arm('R', .25, .44, .06, elbow=(1, 0, .1), fwd=(-.02, 1, .05), axis=(-1, 0, .3), curl=FIST), F.arm('L', .30, -.24, .02, elbow=(1, -.1, -.6), fwd=(-.8, -.3, .3), curl=FIST), F.look(0, 5)), (PINK, GOLD, PINK), wear=lambda W, F: crown(W, F, F.top() - .055, s=1.), size=1.38, nc=(255, 214, 236), seed=10)
@card
def humphries():   # everyone else is going off; he is not
    def a(W, F): F.arm('R', .22, -.16, .12, elbow=(1, -.3, -.3), fwd=(.2, .3, .9), axis=(.2, 1, 0), curl=PINCH); F.arm('L', .24, -.36, .02, elbow=(.8, -.2, -.6), curl=FIST); F.look(16, 1); hold(F, lambda: darthand(W, F, 'R', 1, '#c01f26', sc=1.7, d=V3((-.6, .2, .7))))
    legend('tkayden', 'HUMPHRIES', 'COOL HAND LUKE', '#eae6de', dict(kind='panel', c2='#b81a22'), a, (RED, WHITE, RED), hair=('#4a2e1c', .95, .75), txt=(24, 24, 28), nc=(184, 26, 34), seed=11)
@card
def anderson():    # smoothest arm in the game, saltire up in the lights
    def fl(W, F): im = Image.new('RGB', (900, 560), (10, 58, 150)); d = ImageDraw.Draw(im); [d.line(p, fill=(244, 246, 250), width=100) for p in ([(0, 0), (900, 560)], [(900, 0), (0, 560)])]; m = pic_mat('salt', im, .85); [W.grid(m, lambda u, v: (x + 1.15 * u, y + .07 * math.sin(u * 7 + x) * u, z + .70 * v - .10 * u * u), 40, 12) for x, y, z in ((-1.15, 3.1, 1.35), (.52, 4.2, 1.60))]; [W.tube('chrome', [(x, y, z - .9), (x, y, z + .75)], .014, 8) for x, y, z in ((-1.15, 3.1, 1.35), (.52, 4.2, 1.60))]
    def a(W, F): F.arm('R', .10, .30, .40, elbow=(.6, -.2, .6), fwd=(-.05, .5, 1), axis=(-.2, .3, -1), curl=OPEN); F.arm('L', .22, -.12, .16, elbow=(1, -.4, -.4), fwd=(-.3, .3, .8), axis=(0, 1, 0), curl=GRIP); F.look(0, 3); hold(F, lambda: fistdarts(W, F, 'L', 2, '#f4f0e8', 1.5))
    legend('tbenrobb', 'ANDERSON', 'THE FLYING SCOTSMAN', '#0e2552', dict(kind='panel', c2='#e9e6e0'), a, (BLUE, WHITE, BLUE), hair=('#b4b0a8', .95, 1.6), after=fl, yaw=164, seed=12)
@card
def bs_clayton():  # the Ferret, and a ferret
    legend('tmatt', 'CLAYTON', 'THE FERRET', '#121614', dict(kind='panel', c2='#1c8a3a'), lambda W, F: (F.arm('R', .28, .42, .05, elbow=(1, .1, .1), fwd=(0, 1, .05), axis=(-1, 0, .3), curl=FIST), F.arm('L', .30, -.24, .02, elbow=(1, -.1, -.6), fwd=(-.8, -.3, .3), curl=FIST), F.look(-24, -4)), (GREEN, WHITE, RED), hair=('#1c1410', .95, .7), after=lambda W, F: shoulder_ferret(W, F), nc=(150, 240, 150), seed=13)
def shoulder_ferret(W, F):
    p = F.pos('RightArm').lerp(F.pos('Neck'), .35) + V3((-.02, -.02, .085)); simple('dogskin', '#6a4a30', .8); simple('nose', '#0a0908', .2, coat=.8); simple('dogeye', '#140a04', .03, coat=1.); E = [(0, .10, -.02, .045), (0, .05, .015, .05), (0, 0, .03, .052), (.0, -.05, .045, .046), (.0, -.085, .085, .040), (0, -.095, .125, .038), (.0, -.12, .125, .026), (0, -.14, .120, .018), (0, .15, -.06, .035), (0, .19, -.10, .025), (0, .22, -.14, .020)]; ob = blob('dogskin', E, .008, 'ferret', .5); M = Matrix.Translation(p) @ Matrix.Rotation(1.35, 4, 'Z') @ Matrix.Scale(1.25, 4); ob.matrix_world = M; P_, N_ = surf_points(ob, 26000); R = np.array(M.to_3x3()); T = np.array(M.translation); f = P_[:, 2] > .108; mk = f & (P_[:, 1] < -.10) & (P_[:, 2] > .122)
    for i, (sel, c, c2) in enumerate(((~f, '#7a5a3a', '#3a2616'), (f & ~mk, '#efe4cc', '#d8c49c'), (mk, '#3a2616', '#1a100a'))): sel.sum() and fur('fer%d' % i, c, P_[sel] @ R.T + T, N_[sel] @ R.T / 1.25, .016, 5, .4, .0006, .4, (0, 0, -.2), c2, .5, 3 + i)
    with W.m4(M): ball(W, 'nose', (0, -.158, .121), .0075, 14); [ball(W, 'dogeye', (g * .020, -.128, .137), .006, 14) for g in (-1, 1)]; [ball(W, 'dogskin', (g * .028, -.085, .155), .013, 14, (1, .5, 1)) for g in (-1, 1)]
@card
def bs_aspinall():  # half red, half black, arms out, drinks it in
    legend('tjonny' if 0 else 'tkayden', 'ASPINALL', 'THE ASP', '#c01f26', dict(kind='panel', c2='#121317', pat='half'), lambda W, F: (up2(F, 'LR', .42, .14, .08, OPEN, (1, -.3, .05)), F.look(0, 12)), (RED, WHITE, RED), hair=('#6a4a30', .8, 1.), seed=14)
@card
def bs_heta():     # green, gold and on fire
    legend('tbigmal', 'HETA', 'THE HEAT', '#0c4a2a', dict(kind='panel', c2='#f0b81c'), lambda W, F: (up2(F, 'LR', .36, .34, .06, FIST, (1, -.1, .1)), F.look(0, 8)), (GOLD, GREEN, ORANGE), skin=((222, 168, 142), .8, 1.25), hair=('#c08a70', .93, 1.15), after=lambda W, F: [flame(W, g * a, 1.35, 0, .75, 2.1, 3 + i, 6.) for i, (g, a) in enumerate(((-1, .80), (1, .80), (-1, 1.35), (1, 1.35)))], nc=(255, 206, 60), size=1.38, seed=15)
