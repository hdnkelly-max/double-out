"""Pro Tour floor: bright sports hall on a weekday. Two boards at the back, one on the return, sponsors, scorers, court lines on a blue floor."""
from core import *
sys.path.insert(0, os.path.join(HERE, 'kit', 'c')); import venues_c as C, venues_c_palace as P, venues_c_tc as D
def build(show=False):
    C.reset(); D.LIB.clear(); r = __import__('random').Random(7); X0, X1, Y0, Y1, ZT = -2.95, 2.95, -4.75, .62, 4.35
    fl = C.MB(); fl.box((0, (Y0+Y1)/2, -.06), (X1-X0+1, Y1-Y0+1, .12), .01); fl.obj('floor', C.mat('sportfloor', (.085, .15, .21), .13, 0, .04, 2.4, bump=.006, bscale=9, colvar=.08, coat=.3)); wall = C.mat('hwall', (.74, .76, .78), .6, 0, .1, 1.5, bump=.05, bscale=30); w = C.MB(); w.box((0, Y1-.03, ZT/2), (X1-X0, .06, ZT), .01); w.box((X1-.03, (Y0+Y1)/2, ZT/2), (.06, Y1-Y0, ZT), .01); w.obj('hw', wall)
    da = C.MB(); da.box((0, Y1-.07, .9), (X1-X0-.02, .03, 1.8), .008); da.box((X1-.07, (Y0+Y1)/2, .9), (.03, Y1-Y0-.02, 1.8), .008); da.obj('dado', C.mat('dado', (.04, .10, .19), .5))
    for n, (x, y, a) in enumerate(((-1.42, .32, 0.), (1.28, .32, 0.), (2.62, -2.95, -pi/2))): D.bay(Matrix.Translation((x, y, 0)) @ Matrix.Rotation(a, 4, 'Z'), n+1, r)
    ln = C.MB()
    for i, (a, b) in enumerate((((-2.9, -4.1), (2.9, -4.1)), ((-2.2, -4.7), (-2.2, .5)), ((0.06, -4.7), (.06, -4.1)))): w_ = .03; ln.quad((min(a[0], b[0])-w_, min(a[1], b[1])-w_, .0025+i*.0004), (max(a[0], b[0])+w_, min(a[1], b[1])-w_, .0025+i*.0004), (max(a[0], b[0])+w_, max(a[1], b[1])+w_, .0025+i*.0004), (min(a[0], b[0])-w_, max(a[1], b[1])+w_, .0025+i*.0004))
    ln.obj('dlines', C.mat('lw', (.62, .62, .60), .16, 0, .05, coat=.3)); C.panel('dend', 3.6, .98, C.led('dend', C.bimg('dend', D.g_end(2000, 545)), 1.7, (18, 5)), (-.6, Y1-.12, 3.68), depth=.08)
    t = C.MB(); lb = C.MB(); lh = C.MB(); wh = C.mat('steelw', (.78, .79, .80), .45, .1, .1)
    for y in (-.35,): C.truss(t, (X0, y, ZT+.15), (X1, y, ZT+.15), .34, .025, .4)
    for x in (-1.75, 0., 1.75): lh.box((x, -.75, ZT-.12), (.16, 2.1, .09), .012); lb.box((x, -.75, ZT-.175), (.12, 2.06, .03), .008); [lh.tube((x, y, ZT-.1), (x, y, ZT+.12), .008, 6) for y in (-.2, -.5)]
    t.obj('dtruss', wh); lh.obj('batt', wh); lb.obj('batl', C.emit('batl', D.cool, 34.)); C.set_group('full'); raw = wood_raw()
    cut((X0, Y0, -.12), (X1, Y1, ZT+.5), raw=raw, nocap=('dtruss',)); tag_house(); S = Set((X0, Y0, X1, Y1), 0., '-y'); W = shell(S, [dict(side='back', a=-S.W/2, b=S.W/2+.15, z1=ZT), dict(side='right', a=-S.D/2, b=S.D/2, z1=ZT)], zt=ZT); plinth(S, W); W.build()
    f = lambda k, x, y, yaw, z=0., **q: K.figure(k, (x, y, z), yaw, **q); f('tpete', -2.45, -.9, .5, arms=ONE); f('tfallon', .15, -.75, -.2, height=1.64, arms=UP); f('tjonny', 1.9, -1.5, -.75, arms=ONE); f('tkayden', 1.75, -3.6, -1.3, arms=UP, height=1.7); tag_new()
    K.light('AREA', (-.3, -2.2, 5.6), 330, kelvin(5600), 4.5, (0, -1.6, 0), size_y=3., name='room', grp='house', glossy=False); X = (-1.42, -2.62, .016); hero_light(X, -pi/2, 60, 5200, 45, (.72, .86, 1.), side=1)
    S.figob = stand_in(S, X, .22, show=show); occ_box(S, (-2.7, .2, 0), (2.6, .62, 2.95)); return S
EV = .05
START = dict(d=3.2, vfov=36., el=2., az=12.)
