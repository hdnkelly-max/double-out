"""Trans-Tasman: green and gold arcs, both flags, the arena stage."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import venue_palace as Q
from venue_palace import *
import venues_c_tt as TT
def window(S):
    y = Y1-.03; b = C.MB(); b.box((0, y, ZT/2), (2*XW, .06, ZT), .01); b.obj('dwall', C.mat('dcurtain', (.010, .014, .011), .9)); gol, grn = TT.gol, TT.grn
    for k, (r, col, st) in enumerate(((3.05, gol, 11.), (3.28, grn, 8.), (3.5, gol, 5.))):
        t = C.MB(); f = C.MB(); c = V3((0, y-.55+k*.14, 4.9)); p = lambda a: c+V3((r*math.cos(a), 0, r*math.sin(a))); A = np.linspace(0, pi, 49)
        for a, e in zip(A[:-1], A[1:]): t.tube(p(a), p(e), .03, 8, cap=False); f.tube(p(a)+V3((0, .06, 0)), p(e)+V3((0, .06, 0)), .07, 8, cap=False)
        for sx in (-1, 1): t.tube(c+V3((sx*r, 0, 0)), c+V3((sx*r, 0, -3.4)), .03, 8); f.tube(c+V3((sx*r, .06, 0)), c+V3((sx*r, .06, -3.4)), .07, 8)
        t.obj('darc', C.emit('arc%d' % k, col, st, True, 'led')); f.obj('darcf', C.mat('blackmetal', (.02, .02, .022), .4, .6))
    for sx, nz in ((-1, 0), (1, 1)):      # printed cloth flags on brass pins
        fm = C.printed('dflag%d' % nz, C.bimg('dflag%d' % nz, TT.g_flag(nz)), .7, 0.); b = C.MB(); n = 24; W, H = 1.7, .85
        for i in range(n): a, e = i/n, (i+1)/n; u, v = [V3((sx*1.12+(t-.5)*W, y-.18+.03*math.sin(t*11+nz), 7.05)) for t in (a, e)]; b.quad(u, v, v+V3((0, 0, H)), u+V3((0, 0, H)), ((a, 0), (e, 0), (e, 1), (a, 1)))
        b.obj('dflag', fm)
    C.spot('dflagl', (0, y-2.2, 6.3), (0, y, 7.5), (1, .97, .9), 230, 80, 1.); [C.spot('dwash', (sx*2.6, y-2.4, 1.6), (sx*2.7, y, 5.5), col, 300, 70, 1.) for sx, col in ((-1, grn), (1, gol))]
Q.TT_ = TT
def build(show=False): return Q.build(show, window, 'tasman', .16, (.2, 1., .3))
EV = .1; START = Q.START
