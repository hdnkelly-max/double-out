"""Shorthand shared by the shot files."""
from sets import *
import people as P
from people import Fig, FIST, SOFT, GRIP, MUG, FLAT, POINT, PINCH, OPEN, CLAW, VICT, rz
SHOTS = {}
def card(fn): SHOTS[fn.__name__] = fn; return fn
def face(F, d=.0): c = F.head() @ Vector(((F.eyex()[0] + F.eyex()[1]) / 2, F.face((F.eyex()[0] + F.eyex()[1]) / 2, F.eyez() - .02), F.eyez() - .02)); return c
def go(W, F, rg='pub', size=1.28, z=None, dx=0., az=0, el=3, lens=85, f=2., k=1., kaz=-42, flip=False, focus=None, roll=0, rim=1., keyk=1., y=None):
    """build, light the hero, frame him: head near the top, the bottom fifth left for the name plate"""
    W.build(); c = face(F) if F else Vector((0, 0, 1.4)); zz = z if z is not None else c.z - size * .185; rig(rg, (c.x, c.y, c.z - .08), k, az=kaz, rim_k=rim, key_k=keyk, flip=flip); shot((c.x + dx, F.xy[1] if y is None else y, zz), size, az, el, lens, f, roll, focus if focus is not None else c)
def still(W, look, size, rg='moody', az=0, el=18, lens=85, f=2.8, k=1., scale=.45, kaz=-50, kel=42, focus=None, roll=0, flip=False, rim=1., keyk=1.):
    """object cards"""
    W.build(); rig(rg, look, k, az=kaz, el=kel, scale=scale, flip=flip, rim_k=rim, key_k=keyk); shot(look, size, az, el, lens, f, roll, focus)
UPV = Vector((0, 0, 1))
def pinthand(W, F, s='R', m='beer_lager', fill=.85, sc=1.4, x=.14, z=.02, f=.27, elbow=(.7, -.7, -.35), drop=.075):
    F.arm(s, x, z, f, elbow=elbow, fwd=(-.35, .12, .92), axis=(0, 1, 0), curl=MUG); return lambda: pint_in(W, F.grip(s, UPV), fill, m, sc, drop)
def up2(F, s='LR', x=.30, z=.40, f=.05, curl=FIST, elbow=(1, .0, .15), j=.0):
    for q in s: F.arm(q, x, z, f, elbow=elbow, fwd=(-.10, 1, 0), axis=(-1, 0, .25), curl=curl)
def facepalm(F, s='LR'):
    for q in s: F.arm(q, .16, .36, .19, elbow=(1, .1, .5), fwd=(-.45, .85, -.15), axis=(-.8, .1, .5), curl=dict(Index=(14, 22, 12), Middle=(12, 20, 12), Ring=(14, 22, 12), Pinky=(18, 24, 14)))
def headhold(F, s='LR', z=.47):
    for q in s: F.arm(q, .20, z, .07, elbow=(1, .15, .35), fwd=(-.55, .80, -.05), axis=(-.2, .1, 1), curl=dict(Index=(20, 30, 18), Middle=(20, 30, 18), Ring=(22, 32, 18), Pinky=(24, 34, 20)))
def darthand(W, F, s='R', n=1, fl='#d1161f', d=None, sc=1.25, barrel='tung', roll=.3):
    """dart(s) between finger and thumb, tip toward d"""
    p = (F.tip(s, 'Index') + F.tip(s, 'Thumb')) / 2; d = d or F.d(0, .05, 1)
    for i in range(n): q = Vector(d) + Vector((.10 * (i - (n - 1) / 2), 0, .08 * i)); hdart(W, p + q.normalized() * .062 * sc, q, fl, barrel, sc, roll + i)
def fistdarts(W, F, s='R', n=3, fl='#d1161f', sc=1.3, barrel='tung'):
    M = F.grip(s); z = M.to_3x3() @ Vector((0, 0, 1)); y = M.to_3x3() @ Vector((0, 1, 0)); c = M.translation
    for i in range(n): d = -(z + y * .22 * (i - (n - 1) / 2)).normalized(); hdart(W, c + d * .055 * sc + y * .008 * (i - 1), d, fl, barrel, sc, .4 + i)
def mic(W, M, s=1.3):
    metal('mesh_', '#8c8f94', .35, '#3a3a3c', .3); simple('blk_paint', '#0d0c0b', .45)
    with W.m4(M @ Matrix.Scale(s, 4)): W.lathe('blk_paint', [(0, -.11), (.011, -.108), (.013, -.02), (.017, .04), (.019, .055)], seg=24); W.lathe('mesh_', [(.019, .055), (.024, .066), (.0255, .082), (.022, .100), (.012, .110), (0, .112)], seg=28); W.lathe('chrome', [(.0245, .062), (.026, .066), (.0245, .070)], seg=28)
def cig(W, F, s=None, smoke_=True, x=.022):
    """in the corner of the mouth"""
    simple('cigp', '#efeae0', .8); simple('cigf', '#c8843c', .8); emit('ember', (1., .28, .04), 2., 14.); z = F.eyez() - .098; ex = (F.eyex()[0] + F.eyex()[1]) / 2 + x; y = F.face(ex, z)
    with W.m4(F.head()): a, d = V3((ex, y + .006, z)), V3((.35, -1, -.10)).normalized(); W.tube('cigf', [a, a + d * .018], .0048, 10); W.tube('cigp', [a + d * .018, a + d * .052], .0048, 10); W.tube('ember', [a + d * .052, a + d * .056], .0046, 10)
    p = F.head() @ (a + d * .058); smoke_ and smoke(W, [(p.x + .012 * math.sin(i * 1.3), p.y, p.z + .05 + i * .062, .07 + .028 * i) for i in range(6)], .55, 3, .34); return p
def board_wall(W, x, y, z=1.73, s=1., hero=True): 
    with W.at(x, y, z, 0, 0, 0, s): cabinet(W, True, hero)
def dartin(W, num, ring, y, bx=0, bz=1.73, s=1., d=None, fl='#d1161f', off=(0, 0), k=1.25, barrel='tung', roll=.4):
    a, b = at_board(num, ring, off); hdart(W, (bx + a * s, y + .004, bz + b * s), d or (.05, 1, .10), fl, barrel, k, roll)
LIGHT = (222, 166, 140); TAN = (206, 146, 112); BROWN = (176, 116, 84)
def lbl(*a, **k): return P.label(*a, **k)
