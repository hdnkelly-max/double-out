"""The back of every card: the closed lid of the miniature box. Walnut, brass wire board let into the timber, the game's mark in the middle."""
from common import *
@card
def back():
    W = new(); wood('wd_lid', '#1c0d06', '#4a2712', '#7a4824', rough=(.14, .30), coat=1., wear=.4, dirt=.35, tone=.10); metal('inl', '#d2a044', .18, '#5a3a12', .35); simple('groove', '#0c0603', .7); simple('green', '#143a28', .35, coat=.6)
    [W.box('wd_lid', (.0995, .02, 1.6), (-.45 + i * .10, .01, 0), r=.0015, grain='z') for i in range(10)]; hw, hh = .36, .504
    ring = lambda m, r, t, d=.0015: W.lathe(m, [(r - t, 0), (r - t * .6, d), (r + t * .6, d), (r + t, 0)], (0, 0, .0), (pi / 2, 0, 0), 180); [ring('groove', r, .0050, .0004) for r in (.300, .285, .188, .174)]; [ring('inl', r, .0026) for r in (.300, .285, .188, .174)]; W.lathe('green', [(0, .0010), (.172, .0010)], (0, 0, 0), (pi / 2, 0, 0), 120)
    for i in range(20): a = i * pi / 10 + pi / 20; W.box('inl', (.0030, .0024, .097), (.2365 * math.sin(a), -.0006, .2365 * math.cos(a)), (0, a, 0), r=.0008)
    for i in range(20): a = i * pi / 10; i % 2 == 0 and W._put('green', [(q * math.sin(b), -.0009, q * math.cos(b)) for q, b in [(.191, a - pi / 20 + .012), (.191, a), (.191, a + pi / 20 - .012), (.282, a + pi / 20 - .012), (.282, a), (.282, a - pi / 20 + .012)]], [(0, -1, 0)] * 6, [[0, 1, 2, 3, 4, 5]])
    for k, t in ((1., .0032), (.945, .0016)):
        x, z = hw * .91 * k + (1 - k) * .1, hh * .93 * k + (1 - k) * .14; R_ = .035; P_ = [(cx + R_ * math.cos(a), -.0004, cz + R_ * math.sin(a)) for cx, cz, a0 in ((x - R_, z - R_, 0), (-x + R_, z - R_, pi / 2), (-x + R_, -z + R_, pi), (x - R_, -z + R_, 1.5 * pi)) for a in np.linspace(a0, a0 + pi / 2, 9)]; W.tube('inl', P_, t, 8, True)
    W.text('inl', 'TOPS', .118, (0, -.0012, -.012), font=BB, ex=.0016, bevel=.0008); W.tube('inl', [(.128 * math.sin(a), -.0012, -.075 + .128 * math.cos(a)) for a in np.linspace(-.78, .78, 40)], .0038, 8)
    for g in (-1, 1): hdart(W, (g * .055, -.010, g * 0 + .395 * 1), (0, 0, 1), '#143a28') if False else None; W.lathe('inl', [(0, .0022), (.010, .0018), (.012, 0)], (0, 0, g * .415), (pi / 2, 0, 0), 32)
    W.build(); light('AREA', (-.7, -.9, .75), 11, (1., .90, .76), .7, (0, 0, 0)); light('AREA', (.8, -.5, -.3), 3, (.72, .84, 1.), .5, (0, 0, 0)); light('AREA', (.1, -.55, .95), 5, (1., .92, .82), .9, (0, 0, .2), size_y=.2); shot((0, 0, 0), 2 * hh, 0, 0, 90, 0)
