# Trans-Tasman Championship: black arena bowl, green and gold, hanging flags, centre screens, LED ribbons. Shares the Palace stage kit.
import venues_c_palace as P
from venues_c_palace import *
grn, gol = (.02, .85, .25), (1, .66, .10)
P.TH.update(burst=[(0, 112, 46), (1, 28, 12), (226, 140, 4), (1, 18, 8)], ring=(255, 215, 90, 120), acc=(255, 196, 40), title='TRANS-TASMAN CHAMPIONSHIP', sub='AUSTRALIA  V  NEW ZEALAND', wl=('AUS', 'GREEN AND GOLD'), wr=('NZ', 'BLACK AND SILVER'), hd=[(0, 74, 34), (1, 24, 12)],
            strip=['TOPS', 'TRANS-TASMAN CHAMPIONSHIP', 'WINMAU', 'AUSTRALIA V NEW ZEALAND'], sbg=(3, 12, 7), shi=(0, 112, 52), bhi=(0, 92, 44), c1=grn, c2=gol, spill=(1, .82, .42), glow1=(.45, 1, .40), glow2=(1, .75, .22), fin=(1, .74, .20), edge=(1, .80, .40), wk=((3, 20, 10), (0, 150, 66), (255, 196, 60), ('TOPS', 'TASMAN')), ring_led=(1, .94, .80), pyro=(1, .78, .32),
            bar=['WINMAU', 'TOPS', 'TARGET', 'SHOT', 'UNICORN', 'TRANS-TASMAN', 'HARROWS', 'TOPS'], relay=('180', 'MAXIMUM'))

def star(d, c, r, n, fill, rot=-math.pi / 2, k=.45): d.polygon([(c[0] + (r if i % 2 == 0 else r * k) * math.cos(rot + math.pi * i / n), c[1] + (r if i % 2 == 0 else r * k) * math.sin(rot + math.pi * i / n)) for i in range(2 * n)], fill=fill)
def g_flag(nz, w=1200, h=600):
    im = Image.new('RGB', (w, h), (0, 14, 84) if nz else (0, 8, 78)); u = Image.new('RGB', (w // 2, h // 2), (0, 14, 84)); d = ImageDraw.Draw(u); W, H = u.size
    for a, b in (((0, 0), (W, H)), ((0, H), (W, 0))): d.line([a, b], fill=(236, 236, 236), width=int(H * .2)); d.line([a, b], fill=(196, 12, 30), width=int(H * .07))
    d.rectangle([W * .5 - H * .17, 0, W * .5 + H * .17, H], fill=(236, 236, 236)); d.rectangle([0, H * .33, W, H * .67], fill=(236, 236, 236)); d.rectangle([W * .5 - H * .1, 0, W * .5 + H * .1, H], fill=(196, 12, 30)); d.rectangle([0, H * .4, W, H * .6], fill=(196, 12, 30)); im.paste(u, (0, 0)); d = ImageDraw.Draw(im)
    for x, y, r in [(.75, .20, .055), (.875, .43, .055), (.625, .47, .055), (.75, .82, .062)]:
        if nz: star(d, (x * w, y * h), r * h * 1.5, 5, (240, 240, 240)); star(d, (x * w, y * h), r * h * 1.15, 5, (200, 14, 32))
        else: star(d, (x * w, y * h), r * h * 1.5, 7, (240, 240, 240))
    if not nz: star(d, (w * .25, h * .76), h * .15, 7, (240, 240, 240)); star(d, (w * .81, h * .56), h * .045, 5, (240, 240, 240))
    return im

def hall():
    """Arena: dark roof grid, two-tier bowl with LED ribbons, hanging flags."""
    conc = mat('conc', (.045, .046, .05), .7, 0, .12, 2., bump=.15, bscale=20); mat('blackmetal', (.02, .02, .022), .4, .6); f = MB(); f.quad((-40, -90, 0), (40, -90, 0), (40, 26, 0), (-40, 26, 0)); f.obj('floor', mat('hallfloor', (.015, .016, .016), .36, 0, .16, 1.2, bump=.05, bscale=60, colvar=.4))
    r = MB()
    for y in range(-84, 26, 9): truss(r, (-36, y, 20), (36, y, 20), 1.3, .055, 1.3)
    for x in range(-32, 33, 16): truss(r, (x, -88, 21.2), (x, 24, 21.2), .9, .05, 1.2)
    r.obj('roofsteel', mat('iron', (.07, .073, .08), .5, .4)); q = MB(); q.quad((-40, 26, 23), (40, 26, 23), (40, -90, 23), (-40, -90, 23)); [q.box((x, -32, 22.7), (.12, 116, .3), .02) for x in np.arange(-38, 39, 1.6)]; q.obj('deck', mat('deck', (.05, .052, .056), .7, 0, .1))
    m = led('ribbon', bimg('ribbon', g_strip(['TOPS', 'TRANS-TASMAN CHAMPIONSHIP', 'TARGET', 'AUSTRALIA V NEW ZEALAND', 'SHOT', 'WINMAU'] * 2, 6000, 130, (2, 12, 7), hi=(0, 104, 48))), 3.6); c = MB()
    for sx in (-1, 1): c.box((sx * 23.3, -34, 8.6), (.9, 70, 1.5), .04); panel('ribL', 66, 1.0, m, (sx * 22.8, -34, 8.7), rotz=-sx * math.pi / 2, depth=.06)
    c.box((0, -76.6, 8.6), (47, .9, 1.5), .04); panel('ribE', 44, .95, m, (0, -76.1, 8.7), rotz=math.pi, depth=.06); c.obj('fascia2', conc)
    for x, nz, y in ((-9.5, 0, -20), (9.5, 1, -20), (-9.5, 1, -44), (9.5, 0, -44)):
        fm = printed('flagm%d' % nz, bpy.data.images.get('flag%d' % nz) or bimg('flag%d' % nz, g_flag(nz)), .7, 0.); n = 24; W, H = 7., 3.5
        for s in (1, -1):
            b = MB(); px = lambda t: V((x + s * (t - .5) * W, y + (0 if s > 0 else .03) + .10 * math.sin(t * 9 + nz) * s, 0))
            for i in range(n): a, e = i / n, (i + 1) / n; u, v = px(a), px(e); b.quad(u + V((0, 0, 13.2)), v + V((0, 0, 13.2)), v + V((0, 0, 13.2 + H)), u + V((0, 0, 13.2 + H)), ((a, 0), (e, 0), (e, 1), (a, 1)))
            b.obj('flag', fm)
        spot('flagl', (x, y - 9, 11), (x, y, 15), (1, .97, .9), 900, 34, .9); spot('flagl', (x, y + 9, 11), (x, y, 15), (1, .97, .9), 900, 34, .9)
    for x, col in ((-24, grn), (24, gol)):
        for y in range(-66, 0, 12): spot('wash', (x * .8, y, 17.5), (x * 1.08, y - 2, 6), col, 900, 60, 1., grp='wash')
    glow((0, 2, 9), (.6, 1, .45), .5); glow((-17, -30, 9), (.2, 1, .4), .5); glow((17, -30, 9), (1, .75, .2), .5)

def tiers(C):
    b = MB(); rng = random.Random(5); W = dict(up=4, wave=3, phone=2.2, stand=2, chest=1, pint=1, sign=.35); look = lambda x, y: math.pi - math.atan2(-x, 4 - y) * .9
    def row(x0, y0, x1, y1, z):
        L = math.hypot(x1 - x0, y1 - y0); t = .3
        while t < L - .3:
            x, y = x0 + (x1 - x0) * t / L, y0 + (y1 - y0) * t / L
            if t % 11 > 1.1: C.put((x, y, z), look(x, y) + rng.gauss(0, .2), None, W)
            t += rng.uniform(.56, .8)
    for sx in (-1, 1):
        for i in range(8): x = sx * (15.2 + i * .9); z = 1.6 + .46 * i; b.box((x, -33, z / 2), (.9, 62, z), .02); row(x, -3, x, -63, z)
        for i in range(8): x = sx * (23.8 + i * .85); z = 9.3 + .62 * i; b.box((x, -33, z - .4), (.85, 66, .9), .02); row(x, -2, x, -66, z)
    for i in range(14): y = -64 - i * .9; z = .5 * (i + 1); b.box((0, y, z / 2), (44, .9, z), .02); row(-21, y, 21, y, z)
    for i in range(8): y = -77 - i * .85; z = 9.3 + .62 * i; b.box((0, y, z - .4), (48, .85, .9), .02); row(-23, y, 23, y, z)
    b.obj('stands', mat('conc'))

def arcs():
    """Three concentric LED arches round the stage: the shape people remember this event by."""
    for k, (r, col, s) in enumerate(((9.6, gol, 11.), (10.5, grn, 8.), (11.4, gol, 5.))):
        b = MB(); f = MB(); n = 60; y = 5.4 + k * .5; c = V((0, y, SZ - .6)); p = lambda a, rr: c + V((rr * math.cos(a), 0, rr * .92 * math.sin(a))); A = np.linspace(0, math.pi, n + 1)
        for a, e in zip(A[:-1], A[1:]): b.tube(p(a, r), p(e, r), .055, 8, cap=False); f.tube(p(a, r) + V((0, .12, 0)), p(e, r) + V((0, .12, 0)), .13, 8, cap=False)
        b.obj('arc', emit('arc%d' % k, col, s, True, 'led')); f.obj('arcf', mat('blackmetal'))

def build(view, full=True, hero=False):
    P.HALL[0] = hall; P.tiers = tiers; reset(); hall(); rig(); walkway(); crowdlight(); stage(P.FULLSET(view))
    if P.FULLSET(view): arcs()
    C = P.crowdlib(full, 'tasman', .16); getattr(P, 'shot_' + view)(C, full); print('PEOPLE', C.n, flush=True)
    if hero and view in P.HERO: P.put_hero(*P.HERO[view])
    return C
