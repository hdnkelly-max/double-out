"""Ally Pally Legends (18-20, 58-64) and the pros of the Big Stage set (200, 201, 203): a figure from the range in each player's own colours and walk-on world. No attempt at a likeness."""
from common import *
def pro(key, sch, shirt, out, name, pose_, yaw=0, hair=None, skin=None, wear=None, rg='stage', back=None, size=1.30, az=0, el=0, col=(244, 240, 232), beams=6, **k):
    W = new(); sp = lbl(name, col); F = Fig(key, 0, 0, yaw, shirt=shirt, outfit=out, hair=hair, skin=skin, chest=[dict(img=sp, w=min(.15, .055 * sp[1]), at=(0, .52))], **k); F.stance(.02); pose_(W, F) if pose_.__code__.co_argcount == 2 else pose_(F); F.settle()
    for q in getattr(F, 'after', []): q()
    wear and wear(W, F); stage(W, sch, 4.4, bs=1.55, beams=beams); back and back(W); go(W, F, rg, size, az=az, el=el); return F
def fist1(F): F.arm('R', .27, .34, .16, elbow=(1, -.1, .2), fwd=(-.1, 1, .1), axis=(-1, 0, .3), curl=FIST); F.arm('L', .24, -.16, .16, elbow=(1, -.4, -.4), fwd=(-.4, .3, .8), axis=(-.2, 1, 0), curl=FIST); F.look(-4, 3, -4)
@card
def taylor():
    def p(W, F): F.arm('R', .30, .42, .08, elbow=(1, .1, .1), fwd=(-.05, 1, .05), axis=(-1, 0, .3), curl=FIST); F.arm('L', .22, .02, .26, elbow=(1, -.6, -.1), fwd=(-.2, .5, .8), axis=(-.2, 1, 0), curl=FIST); F.look(-5, 4, -4); F.after = [lambda: fistdarts(W, F, 'L')]
    pro('tgraham', 'gold', '#101013', dict(kind='panel', c2='#c01f26', c3='#e8b84a', pat='bolt'), 'THE POWER', p, 8, hair=('#2a1d16', .85, .9), rg='gold', beams=7)
@card
def littler():
    def p(W, F): F.arm('L', .30, .06, .30, elbow=(1, -.5, 0), fwd=(.25, .1, 1), axis=(-.3, 1, 0), curl=POINT); F.arm('R', .30, .40, .08, elbow=(1, .1, .1), fwd=(-.05, 1, 0), axis=(-1, 0, .3), curl=FIST); F.look(5, 3, 4)
    pro('tpete', 'purple', '#4a1d86', dict(kind='panel', c2='#f0b81c', c3='#f4f0e8', pat='chev'), 'THE NUKE', p, -8, hair=('#5a3018', .85, 1.1), rg='gold', beams=7)
@card
def mvg():
    def p(W, F): F.lean(-6); [F.arm(s, .25, .12, .22, elbow=(1, -.7, .1), fwd=(-.4, .9, .2), axis=(-.7, .1, .7), curl=FIST) for s in 'LR']; F.look(0, 4, 3)
    pro('ttane', 'green', '#1d8a3c', dict(kind='panel', c2='#0c4a22', c3='#f4f0e8', pat='flame'), 'MIGHTY MIKE', p, 6, hair=('#d8a888', .96, 1.7), skin=((224, 170, 144), .92, 1.55), rg='green')
@card
def price():
    def p(W, F): F.lean(5); [F.arm(s, .33, .10, .06, elbow=(1, -.4, -.1), fwd=(.1, .9, .3), axis=(-1, .1, .3), curl=FIST) for s in 'LR']; F.look(0, 8, 0)
    def ice(W): emit('ice', (.55, .82, 1.), 0., 5.); smoke(W, [(-.9, 1.2, .5, 1.6), (.9, 1.3, .5, 1.7), (0, 1.8, .4, 2.)], .30, 5, .5)
    pro('thaupai', 'blue', '#0f2a52', dict(kind='panel', c2='#d8ecf8', c3='#e2232a', pat='chev'), 'THE ICEMAN', p, 0, skin=((222, 168, 140), .85, 1.18), back=ice)
@card
def wright():
    def mo_(W, F):
        g = lambda rng: (lambda t, s: ((s * .010, .045 - .150 * t + .02 * 0, F.top() - .012 - .30 * (t - .45) ** 2 * .55), (s * .10, -.10 + .5 * (t - .4) * -1 * .3, 1.)))(rng.random(), rng.normal())
        [hairstrands('moh%d' % i, c, F, (lambda a, b: (lambda rng: (lambda t: ((rng.normal() * .009, .085 - .185 * t, F.top() - .012 - .20 * (t - .5) ** 2), (rng.normal() * .10, .25 - .5 * t, 1.)))(a + (b - a) * rng.random())))(i / 5, (i + 1) / 5), .095, 1500, (0, 0, .02), .05, .0013, c2, 4 + i) for i, (c, c2) in enumerate((('#e2232a', '#ff6a5a'), ('#f08a1c', '#ffc04a'), ('#f2d21c', '#fff07a'), ('#2fae4a', '#8cf07a'), ('#1f6fd8', '#7ac0ff')))]
        simple('snk', '#e8b84a', .4, bump=0.); W_ = W
        with W.m4(F.head()): c = F.ring(F.eyez() + .07, 0, 97); W.tube('snk', [(c[0] + c[2] * 1.0 * math.cos(a), c[1] + c[3] * 1.01 * math.sin(a), F.eyez() + .055 + .012 * math.sin(a * 5)) for a in np.linspace(-pi / 2 + .7, pi / 2 + 1.4, 40)], .0045, 8)
    pro('ttane', 'purple', '#d8421c', dict(kind='panel', c2='#2fae4a', c3='#f2d21c', pat='bolt'), 'SNAKEBITE', lambda F: (F.arm('L', .30, .40, .08, elbow=(1, .1, .1), fwd=(0, 1, .1), axis=(-1, 0, .3), curl=VICT), F.arm('R', .24, -.14, .20, elbow=(1, -.4, -.3), fwd=(-.3, .4, .8), axis=(-.2, 1, 0), curl=FIST), F.look(4, 2, 5)), -8, hair=('#d8a888', .96, 1.7), skin=((222, 168, 142), .92, 1.5), wear=mo_, size=1.36, rg='gold')
@card
def smith(): pro('tbenrobb', 'blue', '#14307a', dict(kind='panel', c2='#e2232a', c3='#f4f0e8', pat='diag'), 'BULLY BOY', fist1, 8)
@card
def barneveld():
    def p(F): up2(F, 'LR', .36, .34, .06, OPEN, (1, -.1, .1)); F.look(0, 5, -3)
    pro('tscott', 'gold', '#ee6a12', dict(kind='panel', c2='#17181c', c3='#f4f0e8'), 'BARNEY', p, 4, rg='gold', back=lambda W: audience(W, 2.0, 4, 3.2, .15, .5, 6, 0, ('cheer', 'one', 'clap'), -.75, .5, 8))
@card
def sherlock(): pro('tfallon', 'purple', '#b81d72', dict(kind='panel', c2='#1a1420', c3='#ffd0e6', pat='chev'), 'QUEEN OF THE PALACE', lambda F: (F.arm('R', .27, .38, .10, elbow=(1, 0, .1), fwd=(-.05, 1, .05), axis=(-1, 0, .3), curl=FIST), F.arm('L', .26, -.24, .02, elbow=(1, -.1, -.6), fwd=(-.8, -.3, .3), curl=FIST), F.look(-6, 3, -4)), 10, wear=lambda W, F: crown(W, F, F.top() - .04, s=.66), rg='gold')
@card
def humphries(): pro('tmatt', 'red', '#e9e6e0', dict(kind='panel', c2='#b81a22', c3='#141418', pat='diag'), 'COOL HAND', lambda F: (F.fold(), F.look(-6, 1, -3)), 8, hair=('#4a2e1c', .92, .85), skin=(LIGHT, .8, .86), col=(20, 20, 24), rg='red')
@card
def anderson():
    def bk(W): im = Image.new('RGB', (1200, 800), (12, 52, 140)); d = ImageDraw.Draw(im); [d.line(p, fill=(240, 244, 250), width=130) for p in ([(0, 0), (1200, 800)], [(1200, 0), (0, 800)])]; W.pic(led('salt', im, 1.5), 3.2, 2.1, (0, 4.2, 2.5))
    W = new(); F = Fig('tcody', 0, 0, -10, shirt='#10285e', outfit=dict(kind='panel', c2='#e9e6e0', c3='#e8b84a', pat='diag'), hair=('#b4b0a8', .92, 1.5), chest=[dict(img=lbl('FLYING SCOTSMAN'), w=.15, at=(0, .52))]); F.stance(.02); F.arm('R', .10, .20, .28, elbow=(.8, -.5, .2), fwd=(-.05, .9, .35), axis=(-.2, .3, -1), curl=PINCH); F.arm('L', .15, -.16, .20, elbow=(1, -.5, -.4), fwd=(-.3, .3, .8), axis=(0, 1, 0), curl=FIST); F.look(6, 1, 3); F.settle(); darthand(W, F, 'R', 1, '#e9e6e0', sc=1.5); fistdarts(W, F, 'L', 2, '#e9e6e0'); stage(W, 'blue', 4.4, brd=False); bk(W); go(W, F, 'stage', 1.30)
@card
def bs_clayton(): pro('tbenrobb', 'green', '#121814', dict(kind='panel', c2='#1f8a3c', c3='#f4f0e8', pat='flame'), 'THE FERRET', lambda F: (F.arm('R', .30, .40, .08, elbow=(1, .1, .1), fwd=(0, 1, .05), axis=(-1, 0, .3), curl=FIST), F.arm('L', .22, .02, .24, elbow=(1, -.6, -.1), fwd=(-.2, .5, .8), axis=(-.2, 1, 0), curl=FIST), F.look(-4, 4, -5)), 6, hair=('#1c1410', .92, .7), rg='green')
@card
def bs_aspinall(): pro('tkayden', 'red', '#c01f26', dict(kind='panel', c2='#141418', c3='#f4f0e8', pat='half'), 'THE ASP', lambda F: (up2(F, 'LR', .38, .20, .08, OPEN, (1, -.3, .1)), F.look(0, 6, 4)), -4, rg='red')
@card
def bs_heta():
    F = pro('tbigmal', 'gold', '#0c4a2a', dict(kind='panel', c2='#f0b81c', c3='#e8501c', pat='flame'), 'THE HEAT', lambda F: (up2(F, 'LR', .36, .34, .06, FIST, (1, -.1, .1)), F.look(0, 5, -3)), 0, skin=(LIGHT, .8, 1.35), hair=('#3a2418', .5, 1.2), rg='gold', back=lambda W: [flame(W, g * a, 3.0, 0, 1., 2.7, 3 + i, 8.) for i, (g, a) in enumerate(((-1, 1.25), (1, 1.25), (-1, 2.2), (1, 2.2)))], size=1.34)
