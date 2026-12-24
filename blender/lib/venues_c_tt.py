# Trans-Tasman Championship: black arena bowl, green and gold, hanging flags, centre screens, LED ribbons. Shares the Palace stage kit.
import venues_c_palace as P
from venues_c_palace import *
grn, gol = (.02, .85, .25), (1, .66, .10)
P.TH.update(burst=[(0, 112, 46), (1, 28, 12), (226, 140, 4), (1, 18, 8)], ring=(255, 215, 90, 120), acc=(255, 196, 40), title='TRANS-TASMAN CHAMPIONSHIP', split=('TRANS-TASMAN', 'CHAMPIONSHIP'), sub='AUSTRALIA  V  NEW ZEALAND', wl=('AUS', 'GREEN AND GOLD'), wr=('NZ', 'BLACK AND SILVER'), hd=[(0, 74, 34), (1, 24, 12)],
            strip=['TOPS', 'TRANS-TASMAN CHAMPIONSHIP', 'WINMAU', 'AUSTRALIA V NEW ZEALAND'], sbg=(3, 12, 7), shi=(0, 112, 52), bhi=(0, 92, 44), c1=grn, c2=gol, spill=(1, .82, .42), glow1=(.45, 1, .40), glow2=(1, .75, .22), fin=(1, .74, .20), edge=(1, .80, .40), wk=((3, 46, 20), (0, 158, 66), (255, 224, 130), ('TOPS', 'TASMAN')), ring_led=(1, .94, .80), pyro=(1, .78, .32),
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
    for sx in (-1, 1): c.box((sx * 23.3, -34, 9.9), (.9, 70, 1.5), .04); panel('ribL', 66, 1.0, m, (sx * 22.8, -34, 10.0), rotz=-sx * math.pi / 2, depth=.06)
    c.box((0, -76.6, 8.6), (47, .9, 1.5), .04); panel('ribE', 44, .95, m, (0, -76.1, 8.7), rotz=math.pi, depth=.06); c.obj('fascia2', conc)
    for x, nz, y in ((-6.6, 0, .5), (6.6, 1, .5), (-9.5, 0, -20), (9.5, 1, -20), (-9.5, 1, -44), (9.5, 0, -44)):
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
        for i in range(8): x = sx * (15.2 + i * .9); z = 5.0 + .5 * i; b.box((x, -33, z / 2), (.9, 62, z), .02); row(x, -3, x, -63, z)
        for i in range(8): x = sx * (23.8 + i * .85); z = 10.6 + .62 * i; b.box((x, -33, z - .4), (.85, 66, .9), .02); row(x, -2, x, -66, z)
    for i in range(14): y = -64 - i * .9; z = .5 * (i + 1); b.box((0, y, z / 2), (44, .9, z), .02); row(-21, y, 21, y, z)
    for i in range(8): y = -77 - i * .85; z = 9.3 + .62 * i; b.box((0, y, z - .4), (48, .85, .9), .02); row(-23, y, 23, y, z)
    b.obj('stands', mat('conc'))

def ring_led(name, c, r, z, h, col, st, n=128, a0=0., a1=2 * math.pi, grp='base'):
    b = MB(); A = np.linspace(a0, a1, n + 1); b.lathe([(r, z), (r, z + h)], c, n) if a1 - a0 > 6.2 else [b.quad(*[V((c[0] + r * math.cos(t), c[1] + r * math.sin(t), zz)) for t, zz in ((a, z), (e, z), (e, z + h), (a, z + h))]) for a, e in zip(A[:-1], A[1:])]; return b.obj(name, emit(name, col, st, True, grp))

CY = 5.2; RR = 6.6
def stage_round(board=True):
    """Arena in the round: circular stage of two lit tiers, a slim curved board wall, a halo screen above, the crowd wrapping behind."""
    blk = mat('stagefloor', (.010, .010, .0105), .13, 0, .035, 5., bump=.006, bscale=14, colvar=.2); d = MB(); c = (0, CY, 0)
    d.lathe([(0, SZ), (RR - .04, SZ), (RR, SZ - .03), (RR, SZ / 2 + .02), (RR + 1.1, SZ / 2), (RR + 1.14, SZ / 2 - .03), (RR + 1.14, 0)], c, 160); d.obj('disc', blk)
    ring_led('r1', c, RR + .012, SZ - .11, .05, gol, 8.); ring_led('r2', c, RR + 1.152, SZ / 2 - .10, .05, grn, 7.); fl = MB(); fl.lathe([(RR + .02, SZ / 2 + .10), (RR + .02, SZ - .16)], c, 160)
    # steps up the front to meet the runway
    st = MB(); tl = MB(); n = 8
    for i in range(n): z = SZ * (i + 1) / n; y = -2.3 + i * .16; st.box((0, (y + 1.6) / 2, z - .03), (3.0, 1.6 - y, .06), .012); st.box((0, y + .02, z - .11), (2.96, .02, .17), .004); tl.box((0, y - .004, z - .035), (2.9, .012, .02), .003)
    st.obj('steps', blk); tl.obj('stepled', emit('stepled', (1, .78, .42), 8.))
    if not board: return
    BY = CY + 1.4; M = Matrix.Translation((0, BY, SZ)); boardwall(M, 3.6, 4.4, 10., 3.4)
    for sx in (-1, 1): panel('fin', 1.5, 3.7, led('fin%d' % sx, bimg('fin%d' % sx, g_fin(sx)), 3.0, (3, 7)), (sx * 2.95, BY - .55, SZ + 2.1), rotz=-sx * .55, depth=.18)
    halo_screen(BY)

def g_fin(sx, w=420, h=1040):
    im = Image.new('RGB', (w, h), (3, 14, 8)); d = ImageDraw.Draw(im)
    for k in range(9): y = h - k * 150; d.polygon([(0, y), (w / 2, y - 120), (w, y), (w, y - 62), (w / 2, y - 182), (0, y - 62)], fill=((0, 118, 50) if k % 2 == 0 else (222, 142, 8)))
    d.rectangle([0, h * .38, w, h * .62], fill=(3, 12, 7)); ctext(d, (w / 2, h * .505), 'AUS' if sx < 0 else 'NZ', 210, (255, 252, 244), 6, fit=w * .8); return im
def g_halo(w=6000, h=300):
    im = Image.new('RGB', (w, h), (3, 16, 9)); d = ImageDraw.Draw(im); n = 4; cw = w / n
    for i in range(n): x = i * cw; [d.polygon([(x + k * 60, 0), (x + 34 + k * 60, 0), (x + k * 60 - 60, h), (x - 34 + k * 60 - 60, h)], fill=(222, 142, 8) if k % 2 else (0, 122, 52)) for k in range(4)]; ctext(d, (x + cw / 2 + 80, h * .54), 'TRANS-TASMAN CHAMPIONSHIP', h * .74, (255, 252, 244), 10, fit=cw * .72)
    return im
def halo_screen(BY, r=4.7, z=6.7, h=1.25):
    b = MB(); n = 96; m = led('halo_s', bimg('halo_s', g_halo()), 4.2, None); c = V((0, BY - 1.2, 0)); P = lambda t, zz, q=r: c + V((q * math.sin(t), -q * math.cos(t), zz))
    for i in range(n): a, e = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; u = lambda t: (t / (2 * math.pi) * 4 + .5) / 4 % 1.0001; ua, ue = u(a), u(e); ue = ue if ue > ua else 1.; b.quad(P(a, z), P(e, z), P(e, z + h), P(a, z + h), ((ua, 0), (ue, 0), (ue, 1), (ua, 1)))
    b.obj('halo_s', m); ring_led('h1', c, r + .03, z - .10, .06, gol, 9., grp='led'); ring_led('h2', c, r + .03, z + h + .04, .06, grn, 7., grp='led'); f = MB(); f.lathe([(r - .02, z - .05), (r - .5, z - .05), (r - .5, z + h + .05), (r - .02, z + h + .05)], c, 96); f.obj('halo_f', mat('blackmetal')); k = MB()
    for i in range(6): a = i * math.pi / 3 + .5; k.tube(P(a, z + h, r - .25), P(a, 20, r - .25), .015, 5)
    k.obj('hchain', mat('chain', (.1, .1, .1), .4, .8))
    for i in range(6): a = 2 * math.pi * i / 6 + .3; p = P(a, z - .5, r - .2); mover(p, (p.x * 2.2, p.y - 6 if p.y < BY else p.y + 5, 0), gol if i % 2 else (1, .98, .94), .8, 260, .8, 14, 26, .8, deg=8)

def portals(ys=(-7., -18.5)):
    """Lit arches over the runway: the walk-on goes through them."""
    for k, y in enumerate(ys):
        b = MB(); f = MB(); n = 40; r = 3.4; p = lambda a, rr, dy=0.: V((rr * math.cos(a), y + dy, 1.7 + rr * math.sin(a))); A = np.linspace(0, math.pi, n + 1)
        for a, e in zip(A[:-1], A[1:]): b.tube(p(a, r), p(e, r), .035, 8, cap=False); [f.tube(p(a, r + .16, dy), p(e, r + .16, dy), .05, 8, cap=False) for dy in (-.12, .12)]; f.tube(p(a, r + .16, -.12), p(e, r + .16, .12), .02, 5, cap=False)
        for sx in (-1, 1): b.tube((sx * r, y, .9), (sx * r, y, 1.7), .035, 8); [f.tube((sx * (r + .16), y + dy, 0), (sx * (r + .16), y + dy, 1.7), .05, 8) for dy in (-.12, .12)]
        b.obj('portal', emit('portal%d' % k, gol if k % 2 == 0 else grn, 8., True, 'led')); f.obj('portalf', ALU())

def backbowl(C):
    """Rows wrapping behind the stage, so the board has people behind it."""
    b = MB(); rng = random.Random(9); W = dict(up=3, wave=2, vee=1.6, fistup=1.4, clap=1.2, phone=3, film=1.5, scarf=1, stand=1)
    for i in range(12):
        r = 10.6 + i * .92; z = 1.0 + .56 * i; n = 60; A = np.linspace(-.18, math.pi + .18, n + 1)
        for a, e in zip(A[:-1], A[1:]): q = [V((rr * math.cos(t), CY + rr * math.sin(t), zz)) for rr, t, zz in ((r - .46, a, z), (r + .46, a, z), (r + .46, e, z), (r - .46, e, z))]; b.quad(q[0], q[1], q[2], q[3]); b.quad(q[0] - V((0, 0, .6)), q[0], q[3], q[3] - V((0, 0, .6)))
        t = -.15
        while t < math.pi + .15:
            if abs((t * 4) % 1.55 - .1) > .1: x, y = r * math.cos(t), CY + r * math.sin(t); C.put((x, y, z), math.atan2(-x, y - CY + 3.) + rng.gauss(0, .2), None, W)
            t += rng.uniform(.56, .78) / r
    b.obj('bowl', mat('conc')); [area('bowll', (x, CY + 2, 10.5), (x * 2.4, CY + 13, 3), c, 900, 5, 2, 'wash') for x, c in ((-5, (.45, 1, .55)), (5, (1, .82, .42)), (0, (1, .95, .85)))]

def build(view, full=True, hero=False):
    if view == 'heads': return P.heads_only('tasman', .5, ['sombrero', 'afrogreen', 'hard', 'crown'])
    P.HALL[0] = hall; P.tiers = tiers; reset(); hall(); rig(); walkway(); crowdlight(); set_ = P.FULLSET(view)
    stage_round() if set_ else stage(False)
    if set_: portals((-7.,) if view == 'card' else (-7., -18.5))
    C = P.crowdlib(full, 'tasman', .20, ['sombrero', 'afrogreen', 'hard', 'crown', 'afrogold', 'tophat', 'party', 'viking', 'sombrero', 'ears'])
    if set_: backbowl(C); P.pyro_xs = (((-5.2, 1.2)), ((5.2, 1.2)))
    getattr(P, 'shot_' + view)(C, full); print('PEOPLE', C.n, flush=True)
    if hero and view in P.HERO: P.put_hero(*P.HERO[view], F=P.WFIG if view == 'walk' else None)
    return C
P.FIG.update(rim=dict(dir=(.70, .42, -.58), color=(1, .66, .16), intensity=.65), rim2=dict(dir=(-.68, .50, -.54), color=(.20, 1, .42), intensity=.5))
