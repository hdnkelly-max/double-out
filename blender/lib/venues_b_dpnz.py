# `dpnz`: the first real stage. A regional events centre at night: black drape, truss, moving heads in haze, LED set. Stage at +y.
from venues_b_props import *
YS, SH, SW, YW = 8.0, .9, 12.4, 12.5         # stage front, height, width, board wall
OCHE = YW - .06 - 2.37; COOL = (.72, .86, 1.0); RED = (1, .02, .025); WHITE = (.86, .93, 1)

def shards(w, h, seed, dark=.0, mark=None):
    """DPNZ stage graphics: hard diagonal blades in red, white and black with a halftone edge"""
    r = random.Random(seed); S = 2; W, H = w * S, h * S; im = Image.new('RGB', (W, H), '#08080a'); d = ImageDraw.Draw(im); sl = .42
    x = -H * sl
    pal = ['#c9141c', '#e2232a', '#7a0b10', '#15161a', '#0a0a0c', '#0a0a0c', '#f3f1ec', '#e2232a', '#2a0608']
    while x < W + H * sl:
        bw = r.choice((.03, .05, .09, .16, .22)) * (W + H * .3); c = r.choice(pal)
        if c == '#f3f1ec': bw = min(bw, .035 * (W + H * .3))
        d.polygon([(x, H), (x + bw, H), (x + bw + H * sl, 0), (x + H * sl, 0)], fill=c); x += bw + r.choice((0, 0, .02 * W))
    ht = Image.new('L', (W, H), 0); hd = ImageDraw.Draw(ht); st = 22 * S
    for j in range(0, H // st + 1):
        for i in range(0, W // st + 1):
            q = (j * st / H); rr = max(0, (q - .45)) * st * .85
            if rr > 1: cx, cy = i * st + (j % 2) * st / 2, j * st; hd.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=235)
    im.paste(Image.new('RGB', (W, H), '#060607'), (0, 0), ht); g = Image.linear_gradient('L').resize((W, H)); im = Image.composite(Image.new('RGB', (W, H), '#050506'), im, g.point(lambda v: int(v * .55)))
    if mark: paste_c(im, mark.resize((mark.width * S, mark.height * S)), (W / 2, H / 2))
    return im.resize((w, h), Image.LANCZOS)

def dpnz_mark(h, sub=True):
    f = font('k', h); d0 = ImageDraw.Draw(Image.new('L', (8, 8))); w = int(d0.textlength('DPNZ', font=f)); H = int(h * (1.52 if sub else 1.1)); im = Image.new('RGBA', (w + h // 2, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.text((h * .12, h * .52), 'DPNZ', font=f, fill='#ffffff', anchor='lm')
    if sub: d.rectangle([h * .14, h * 1.03, w * .985, h * 1.38], fill='#e2232a'); text(d, (w * .53, h * 1.215), 'TOUR', font('b', int(h * .36)), '#ffffff', track=h * .34)
    return slant(im, .16)

def header(w=2600, h=300):
    im = shards(w, h, 8); d = ImageDraw.Draw(im); d.polygon([(w * .27, 0), (w * .77, 0), (w * .73, h), (w * .23, h)], fill='#0a0a0c'); m = dpnz_mark(int(h * .62), False); t = font('b', int(h * .8)); L = m.width + 30 + d.textlength('TOUR', font=t); paste_c(im, m, (w / 2 - L / 2 + m.width / 2, h * .52)); d.text((w / 2 - L / 2 + m.width + 30, h * .53), 'TOUR', font=t, fill='#ff3138', anchor='lm')
    for x in (.115, .885): paste_c(im, logo(int(h * .62)), (w * x, h * .5))
    return im
def ribbon(w=3600, h=150):
    im = Image.new('RGB', (w, h), '#0a0a0c'); d = ImageDraw.Draw(im); x = 40; i = 0
    while x < w:
        if i % 2 == 0: m = dpnz_mark(int(h * .5), False); im.paste(m, (int(x), int(h * .24)), m); x += m.width + 40
        else: l = logo(int(h * .7)); im.paste(l, (int(x), int(h * .15)), l); x += l.width + 60
        d.polygon([(x, h), (x + 26, h), (x + 26 + h * .4, 0), (x + h * .4, 0)], fill='#e2232a'); x += 26 + h * .4 + 50; i += 1
    return im

def build(fig=False, near=2600):
    sc = reset(); world((.2, .3, .5), .01); rr = random.Random(4); k = BLKPL(); st = BLKST(); al = ALU()
    # house floor: sealed concrete under black carpet tiles; the walk is black gloss vinyl with light in its edges
    def conc(g, p):
        w = g.world(); a = g.noise(w, .5, 6, .65); b = g.noise(w, 5, 5, .7); return {'Base Color': g.mix(g.rng(b, .3, .7, 0, 1), (.014, .014, .016), (.034, .034, .037)), 'Roughness': g.rng(a, .3, .7, .28, .6), 'Normal': g.bump(b, .08, .004)}
    MB().box((0, -.5, -.15), (34, 35, .3), mat('conc', conc), bev=.01).obj('floor')
    def vinyl(g, p):
        w = g.world(); a = g.noise(w, 1.1, 6, .7); s = g.noise(g.scale(w, (3.2, 1.6, 1)), 2.6, 6, .72, 1.5); sc_ = g.rng(s, .55, .78, 0, 1); foot = g.rng(g.noise(w, 7, 3), .6, .75, 0, 1)
        return {'Base Color': g.mix(g.m('MULTIPLY', sc_, .2), (.009, .009, .0105), (.03, .03, .033)), 'Roughness': g.m('ADD', g.rng(a, .3, .7, .15, .30), g.m('ADD', g.m('MULTIPLY', sc_, .09), g.m('MULTIPLY', foot, .05))), 'Normal': g.bump(g.noise(w, 1.7, 3), .035, .01)}
    vy = mat('vinyl', vinyl); f = MB(); f.box((0, -2, .012), (2.4, 20, .024), vy, bev=.004); e = emit('edge', RED, 2.6, 'a')
    for s in (-1, 1): f.box((s * 1.23, -2, .03), (.05, 20, .06), al, bev=.008); f.box((s * 1.198, -2, .034), (.012, 19.9, .022), e, bev=.002)
    gf = worn('gaffer', (.03, .03, .033), .55, bump=.5, bsc=260); wt = worn('wtape', (.6, .6, .58), .6)
    for y in (-9.5, -1.5, 3.0): f.box((0, y, .026), (2.38, .055, .003), gf, bev=.001)
    f.obj('walk')
    # stage: deck, fascia LED ribbon, steps, oche
    s_ = MB(); s_.box((0, (YS + 14.6) / 2, SH - .04), (SW, 14.6 - YS, .08), vy, bev=.006); s_.box((0, YS + .03, .16), (SW, .04, .3), k); s_.box((0, YS + .05, SH - .02), (SW + .02, .08, .05), al, bev=.012); rb = pic('ribbon', ribbon(), em=1.3, grid=(48, 2), g='b')
    s_.quad([(-SW / 2, YS - .005, .33), (-1.35, YS - .005, .33), (-1.35, YS - .005, SH - .05), (-SW / 2, YS - .005, SH - .05)], rb, uv=((0, 0), (.42, 0), (.42, 1), (0, 1))); s_.quad([(1.35, YS - .005, .33), (SW / 2, YS - .005, .33), (SW / 2, YS - .005, SH - .05), (1.35, YS - .005, SH - .05)], rb, uv=((.5, 0), (.92, 0), (.92, 1), (.5, 1)))
    nos = emit('nosing', (1, .95, .9), 4, 'a')
    for i in range(4): z = SH - (i + 1) * SH / 5; s_.box((0, YS - .15 - .3 * i, z / 2), (2.6, .3, z), vy, bev=.008); s_.box((0, YS - .305 - .3 * i, z - .018), (2.5, .008, .012), nos, bev=.001)
    for s in (-1, 1): s_.tube(arc([(s * 1.36, YS - 1.2, .0), (s * 1.36, YS - 1.2, .95), (s * 1.36, YS + .1, SH + .95), (s * 1.36, YS + .1, SH)], .1), .02, al, 10)
    om = worn('ochem', (.7, .02, .03), .4, bump=.1, edge=(.3, .3, .3), edgew=.004); s_.box((0, OCHE, SH + .019), (.62, .06, .038), om, bev=.006); s_.box((0, (OCHE + YW) / 2 - .5, SH + .004), (.92, 3.4, .008), worn('smat', (.02, .02, .022), .85, bump=.5, bsc=380), bev=.003)
    ln = Image.new('RGB', (620, 70), '#c8141c'); text(ImageDraw.Draw(ln), (310, 38), 'DPNZ TOUR', font('b', 62), '#fff', track=8); s_.quad([(-.3, OCHE - .0305, SH + .004), (.3, OCHE - .0305, SH + .004), (.3, OCHE - .0305, SH + .034), (-.3, OCHE - .0305, SH + .034)], pic('ochep', ln, .4)); s_.obj('stage')
    # the set: board tower with ring light, LED walls stepping back either side, red light blades, header
    t = MB(); bk = worn('setblk', (.012, .012, .014), .3, bump=.05, coat=.3); H0 = SH; bz = SH + 1.73
    t.box((0, YW + .15, H0 + 2.0), (2.5, .3, 4.0), bk, bev=.02); tw = shards(700, 1120, 3); d = ImageDraw.Draw(tw); d.rectangle([60, 0, 640, 1120], fill='#0b0b0d'); d.rectangle([48, 0, 58, 1120], fill='#e2232a'); d.rectangle([642, 0, 652, 1120], fill='#e2232a'); paste_c(tw, logo(170), (350, 170)); im2 = brand('WINMAU', 460, 96); tw.paste(im2, (120, 980))
    t.quad([(-1.23, YW - .004, H0 + .02), (1.23, YW - .004, H0 + .02), (1.23, YW - .004, H0 + 3.96), (-1.23, YW - .004, H0 + 3.96)], pic('tower', tw, .32, dirt=.04)); g_ = 'b'
    rg = emit('ringled', (.92, .96, 1), 9, 'a'); T = Matrix.Translation((0, YW - .01, bz)) @ Matrix.Rotation(math.pi / 2, 4, 'X'); t.lathe([(.47, 0), (.47, .10), (.49, .115), (.53, .115), (.55, .10), (.55, 0)], bk, 80, T); t.lathe([(.468, .03), (.468, .092)], rg, 80, T); t.lathe([(.36, .002), (.47, .002)], worn('ringback', (.03, .03, .033), .5), 80, T)
    for s, seed in ((-1, 5), (1, 6)):
        for q, (x, y, a, w_, h_) in enumerate(((2.35, .1, .10, 1.75, 3.7), (4.25, -.25, .24, 1.75, 3.35))):
            M = TR((s * x, YW + y, H0), -s * a); t.box((0, .06, .1 + h_ / 2), (w_ + .08, .12, h_ + .08), bk, M=M, bev=.012); m_ = dpnz_mark(120) if q == 0 else None
            t.quad([(-w_ / 2, -.004, .1), (w_ / 2, -.004, .1), (w_ / 2, -.004, .1 + h_), (-w_ / 2, -.004, .1 + h_)], pic(f'led{s}{q}', shards(560, 1120, seed + q * 10, mark=m_), em=1.25, grid=(4, 8), g=g_), M)
            t.box((-s * (w_ / 2 + .13), -.02, .1 + h_ / 2), (.05, .05, h_ + .1), emit('blade', RED, 4.5, 'a'), M=M, bev=.01)
        sc_im = score_png('121' if s < 0 else '301', '501' if s < 0 else '40', 'TIPENE', 'LELEI', True)   # score screens on stands either side of the board
        t2_ = MB(); M = TR((s * 1.58, YW - .75, SH), -s * .5); t2_.cyl((0, 0, 0), (0, 0, 1.5), .025, st, 10, M=M); t2_.lathe([(0, 0), (.2, 0), (.2, .02), (.03, .035)], st, 24, M); t2_.box((0, -.02, 1.62), (.74, .06, .5), k, M=M, bev=.012); t2_.quad([(-.35, -.052, 1.39), (.35, -.052, 1.39), (.35, -.052, 1.85), (-.35, -.052, 1.85)], pic(f'dsc{s}', sc_im, em=1.8), M); t2_.obj('score' + ('L' if s < 0 else 'R'))
    t.box((0, YW + .2, H0 + 4.62), (8.6, .2, 1.02), bk, bev=.015); t.quad([(-4.25, YW + .095, H0 + 4.14), (4.25, YW + .095, H0 + 4.14), (4.25, YW + .095, H0 + 5.1), (-4.25, YW + .095, H0 + 5.1)], pic('header', header(), em=1.5, grid=(17, 2), g=g_)); t.obj('set')
    bo = inst(board_mesh(), (0, YW - .035, bz)); bo.name = 'board'
    # truss: stage goal, front-of-house span, upstage span, legs with bases, chain hoists, cable looms
    tr = MB(); ZT = 8.25; cab = worn('cable', (.012, .012, .013), .5)
    for s in (-1, 1): truss(tr, (s * 6.7, YS + .55, .05), (s * 6.7, YS + .55, ZT + .3), al, .34, .025); tr.box((s * 6.7, YS + .55, .02), (.8, .8, .03), st, bev=.006); tr.tube([(s * 6.5, YS + .4, z * .5) if z % 2 else (s * 6.52, YS + .38, z * .5) for z in range(1, 14)], .014, cab, 6)
    spans = {'goal': (YS + .55, ZT, 7.4), 'foh': (1.6, 7.3, 8.0), 'up': (13.7, 6.75, 7.0), 'rear': (-6.5, 7.6, 8.0)}
    for n, (y, z, hw) in spans.items():
        truss(tr, (-hw, y, z), (hw, y, z), al, .34, .025); 
        for x in (-hw * .7, hw * .7): tr.cyl((x, y, z + .2), (x, y, 10), .009, st, 6); tr.box((x, y, z + .55), (.16, .16, .32), worn('hoist', (.5, .3, .02), .5, bump=.1), bev=.02)
        P = [(-hw + i * hw / 14, y + .2, z - .19 - .035 * abs(math.sin(i * 1.7))) for i in range(29)]; tr.tube(P, .017, cab, 6); [tr.box((p_[0], y + .19, z - .17), (.03, .06, .09), gf, bev=.004) for p_ in P[::3]]
    tr.obj('truss'); 
    # moving heads with beams (group a). (x, span, target, colour, watts, beam strength)
    hd = head_mesh('mhead', None, 0); bw, br_ = barrel_mesh('mbw', WHITE, 60, 'a'), barrel_mesh('mbr', (1, .03, .03), 60, 'a')
    def mover(x, n, tgt, c, w=700, bs=.07, L=13, ang=7):
        y, z, _ = spans[n]; o = inst(hd, (x, y, z - .19)); red = c == RED; p_ = Vector((x, y, z - .55)); b = inst(bw if not red else br_, p_); aim(b, tgt); d_ = (Vector(tgt) - p_).normalized(); o.rotation_euler = (0, 0, math.atan2(d_.y, d_.x) + math.pi / 2)
        col = (1, .04, .04) if red else WHITE; lg(spot(p_ + d_ * .2, tgt, w, col, ang, .25, .06, 'mover'), 'a'); q = beam(p_ + d_ * .16, tgt, L, .085, .085 + L * math.tan(math.radians(ang / 2)), col, bs * (1.5 if red else 1), 'beam'); lg(q, 'a')
    for i, (x, tx, ty_, tz) in enumerate(((-5.4, -8.5, -4, 1.0), (-3.8, -3.4, -2, .5), (-2.2, .6, YW, SH), (2.2, -.6, YW, SH), (3.8, 3.4, -2, .5), (5.4, 8.5, -4, 1.0))): mover(x, 'goal', (tx, ty_, tz), RED if i in (1, 4) else WHITE)
    for i, (x, tx, tz) in enumerate(((-6, -12, 9.5), (-3.6, -6.5, 10), (3.6, 6.5, 10), (6, 12, 9.5))): mover(x, 'up', (tx, 2, tz), RED if i in (0, 3) else WHITE, 300, .06, 11, 6)
    for x, tx in ((-5, -4.2), (-1.7, -1.5), (1.7, 1.5), (5, 4.2)): mover(x, 'up', (tx, -4, 11.5), WHITE if abs(x) > 3 else RED, 260, .05, 14, 6)
    for i, (x, tx, ty_) in enumerate(((-6.5, -2.6, YW - 1), (-4.6, -4.4, YW), (4.6, 4.4, YW), (6.5, 2.6, YW - 1))): mover(x, 'foh', (tx, ty_, SH), WHITE if i in (0, 3) else RED, 900, .05, 13, 7)
    for i, (x, tx, ty_) in enumerate(((-7.2, -13, 3), (-5.2, -8, 6), (-3.4, -4.5, 5), (-1.5, -9, 1), (1.5, 9, 1), (3.4, 4.5, 5), (5.2, 8, 6), (7.2, 13, 3))): mover(x, 'rear', (tx, ty_, .3), WHITE if i in (0, 2, 5, 7) else RED, 420, .055, 12, 6)
    # fixed stage light: cool profiles on the board and the oche; pars as blinders on the goal
    pw = par('spar', (.85, .92, 1), 30)
    for x, tx, tz, w, a_ in ((-1.9, 0, bz, 950, 9), (1.9, 0, bz, 950, 9), (-3.2, 0, SH + 1, 800, 20), (3.2, 0, SH + 1, 800, 20)): o = inst(pw, (x, 1.45, 6.95)); tg_ = (tx, YW if a_ < 10 else OCHE, tz); aim(o, tg_); o.scale = (1.4,) * 3; spot((x, 1.6, 6.9), tg_, w, COOL, a_, .5, .06, 'profile').visible_glossy = False
    for s in (-1, 1): lg(spot((s * 3.4, YW - 1.2, SH + .15), (s * 3.2, YW + .5, SH + 5), 160, RED, 80, 1, .08, 'uplight'), 'a'); spot((s * 5.2, 1.9, 7.0), (s * 1.5, YW, 2.6), 1000, COOL, 34, 1, .3, 'setfill').visible_glossy = False
    # the one thing you remember: a giant dart hung over the walk, a second from hitting the board
    tip, tail = Vector((3.35, 11.5, 6.85)), Vector((-3.35, 10.2, 8.0)); bd = inst(big_dart((tail - tip).length), tip, name='bigdart'); bd.scale = (1.4, 1.4, 1); bd.rotation_euler = (tail - tip).to_track_quat('Z', 'X').to_euler(); wr = MB(); dn = (tail - tip).normalized()
    for q in (1.45, 3.4): c = tip + dn * q; [wr.cyl(c + Vector((0, s * .1, .28)), (c.x, c.y + s * .7, 10.3), .008, st, 5) for s in (-1, 1)]
    wr.obj('dartwires')
    for s in (-1, 1): spot((s * 4.8, 4.2, 7.6), (s * 1.2, 10.8, 7.4), 700, WHITE if s > 0 else (1, .93, .88), 30, .7, .15, 'dartlight')
    area((0, 13.3, 8.6), (0, 10.8, 7.4), 160, (1, .12, .1), 5, .5, 'dartrim')
    # the house: steel roof, side walls, drape on pipe, exit signs
    h = MB(); wall = worn('hwall', (.05, .052, .058), .8, bump=.2, bsc=20); h.box((0, 17, 5), (34, .2, 10), wall); h.box((0, -18, 5), (34, .2, 10), wall); [h.box((s * 17, 0, 5), (.2, 36, 10), wall) for s in (-1, 1)]; h.box((0, 0, 11), (34, 36, .1), worn('hroof', (.04, .042, .046), .8)); rs = worn('rsteel', (.09, .092, .1), .55, .4)
    for y in range(-16, 17, 4):
        h.box((0, y, 9.0), (34, .12, .16), rs, bev=.01); h.box((0, y, 10.4), (34, .12, .16), rs, bev=.01); [h.cyl((x, y, 9.0), (x + (1.4 if i % 2 else -1.4) * .5, y, 10.4), .045, rs, 6) for i, x in enumerate(np.arange(-16, 17, 1.4))]
    for x in range(-15, 16, 3): h.box((x, 0, 10.7), (.08, 36, .14), rs)
    for x in (-10.5, -3.5, 3.5, 10.5): [h.cyl((x + .0, y, 9.7), (x, y + 3.2, 9.7), .16, worn('duct', (.3, .31, .32), .4, .8), 14) for y in (-14, -9, -4, 1, 6)]
    h.obj('house'); blk = (.012, .012, .014)
    for i, x in enumerate((-13, -9.6, 9.6, 13)): inst(curtain(f'dr{i}', 3.6, 7.4, blk, 16, .1, i + 1), (x, 14.6, 0))
    inst(curtain('drc', 16, 7.6, blk, 60, .1, 7), (0, 14.7, 0))
    for s in (-1, 1): [inst(curtain(f'ds{s}{i}', 6, 6.2, blk, 24, .1, 20 + i), (s * 16.2, -12 + i * 6.1, 0), (0, 0, math.pi / 2)) for i in range(5)]
    ex = Image.new('RGB', (420, 150), '#0c8a4a'); text(ImageDraw.Draw(ex), (210, 80), 'EXIT', font('k', 100), '#f4fff6'); xm = pic('exit', ex, em=3); hx = MB()
    for x in (-8.5, 8.5): hx.quad([(x + .3, -17.85, 2.6), (x - .3, -17.85, 2.6), (x - .3, -17.85, 2.82), (x + .3, -17.85, 2.82)], xm)
    hx.obj('exit')
    # barriers with sponsor panels along the walk, pit barrier in front of the stage
    bs = ['WINMAU', 'TARGET', 'RED DRAGON', 'UNICORN', 'HARROWS', 'SHOT']; tb = Image.new('RGB', (1000, 420), '#0b0b0d'); 
    def bpanel(b):
        im = Image.new('RGB', (1000, 420), BR[b][0]); im.paste(brand(b, 1000, 300), (0, 60)); return im
    dp = shards(1000, 420, 31, mark=dpnz_mark(150)); BA = [barrier('bar_' + b.replace(' ', ''), bpanel(b)) for b in bs] + [barrier('bar_dpnz', dp)]; seq = [6, 0, 6, 1, 2, 6, 3, 4, 6, 5]
    for s in (-1, 1):
        for i in range(9): inst(BA[seq[(i + (3 if s > 0 else 0)) % 10]], (s * 1.52 + rr.uniform(-.015, .015), -11 + i * 2.03, 0), (0, 0, -s * math.pi / 2 + rr.uniform(-.012, .012)))
        for i in range(4): inst(BA[seq[i * 2 % 10] if i % 2 else 6], (s * (2.6 + i * 2.03), 6.35, 0), (0, 0, math.pi * 0 + rr.uniform(-.012, .012)))
    # seats and people: floor blocks, raked side stands, a raked back stand
    C = Clips(); P = [Person(k_, near, 256 if near < 4000 else 512) for k_ in CAST[:(12 if near < 4000 else 20)]]
    ups = [None, ('clap', 6), ('clap', 14), ('cheer', 30), ('cheer', 45), ('sittalk', 300), ('sittalk', 640), ('look', 60), ('look', 110), ('happy', 20), ('pump', 40), ('drink', 90)]
    sit = [p.bake(C, ('sit', 15 + 9 * q), ups[(i * 3 + q * 5) % len(ups)]) for i, p in enumerate(P) for q in range(3)]; stc = [(('cheer', 30), None), (('happy', 20), None), (('pump', 40), None), (('idle', 20), ('clap', 8)), (('victory', 90), None), (('idle', 60), ('cheer', 50)), (('talk', 80), None)]; std = [p.bake(C, *stc[(i + 3 * q) % len(stc)]) for i, p in enumerate(P) for q in range(2)]
    seat = chair((.02, .02, .023), 'black', st); n = 0; ph = MB(); phm = emit('phone', (.75, .86, 1), 24, 'b', light=False); sg = MB(); sgm = [pic(f'sign{i}', im, .7, dirt=.03) for i, im in enumerate(signs())]
    def person(x, y, z, a, stand=.12, tint=None):
        nonlocal n; n += 1; up_ = rr.random() < stand; hgt = rr.uniform(1.58, 1.76)
        if not up_ or rr.random() < .7: inst(seat, (x, y, z), (0, 0, a), 1.1)
        o = inst(rr.choice(std if up_ else sit), (x, y, z), (0, 0, a + rr.uniform(-.3, .3)), hgt); q = rr.random(); F = Vector((math.sin(a), -math.cos(a), 0)); top = z + (1.62 if up_ else 1.28)
        if q < .16: c = Vector((x, y, top - .1)) + F * .34 + Vector((rr.uniform(-.1, .1), 0, rr.uniform(-.1, .22))); M = Matrix.Translation(c) @ Matrix.Rotation(a, 4, 'Z'); ph.box((0, 0, 0), (.075, .01, .15), k, M=M, bev=.004); ph.lathe([(0, 0), (.015, .001)], phm, 10, M @ Matrix.Translation((.02, -.007, .05)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
        elif q < .215: c = Vector((x, y, top + .42)) + F * .12; M = Matrix.Translation(c) @ Matrix.Rotation(a + rr.uniform(-.2, .2), 4, 'Z') @ Matrix.Rotation(rr.uniform(-.12, .12), 4, 'Y'); m_ = rr.choice(sgm); sg.quad([(-.3, -.006, -.2), (.3, -.006, -.2), (.3, -.006, .2), (-.3, -.006, .2)], m_, M); sg.quad([(.3, .006, -.2), (-.3, .006, -.2), (-.3, .006, .2), (.3, .006, .2)], m_, M)
    PI = math.pi
    for s in (-1, 1):
        for j in range(13):
            y = 5.0 - j * .98
            for i in range(8):
                x = s * (2.22 + i * .72 + (.36 if j % 2 else 0)); 
                if rr.random() < .94: person(x + rr.uniform(-.05, .05), y + rr.uniform(-.05, .05), .22 + .13 * i, PI + s * .12 * (x * s) / 4, (.55, .28, .14)[min(i, 2)])
        dk = MB(); [dk.box((s * (2.42 + i * .72), -.88, (.22 + .13 * i) / 2), (.72, 12.9, .22 + .13 * i), worn('riser', (.03, .03, .033), .7), bev=.01) for i in range(8)]; dk.obj('decks')
        rk = MB()    # side stands face the walk
        for j in range(5): rk.box((s * (9.9 + j * .95), 2.4, .2 + j * .21), (.95, 21.6, .4 + j * .42), worn('riser', (.03, .03, .033), .7), bev=.01); rk.box((s * (9.43 + j * .95), 2.4, .38 + j * .42), (.03, 21.6, .03), emit('riserled', RED, 1.2, 'b'), bev=.004)
        rk.obj('rake')
        for j in range(5):
            for i in range(26):
                if rr.random() < .9: person(s * (9.95 + j * .95), -7.6 + i * .8, .4 + j * .42, -s * PI / 2, .18)
    rk = MB()
    for j in range(7): rk.box((0, -12.2 - j * .9, .25 + j * .24), (16, .9, .5 + j * .48), worn('riser', (.03, .03, .033), .7), bev=.01)
    rk.obj('rakeback')
    for j in range(7):
        for i in range(19):
            x = -7.2 + i * .8
            if abs(x) > .7 or j > 2: 
                if rr.random() < .92: person(x, -12.2 - j * .9, .5 + j * .48, PI, .22)
    ph.obj('phones'); sg.obj('signs'); print('people', n)
    # television: camera on a tripod and its operator, a second one by the stage, stage manager's gaffer, cable ramps
    tc = tv_camera(); op = P[4].bake(C, ('idle', 10), ('talk', 80)); M0 = (2.25, 5.6, 0); inst(tc, M0, (0, 0, PI - .1), 1.06); inst(op, (2.3, 4.95, 0), (0, 0, PI), 1.72); inst(tc, (-5.2, YS + 1.1, SH), (0, 0, PI * .62)); inst(P[7].bake(C, ('idle', 40), ('talk', 120)), (-5.75, YS + .75, SH), (0, 0, PI * .62), 1.7)
    rp = MB(); 
    for i in range(3): rp.box((0, 5.9 + 0 * i, .035), (2.4, .32, .035), worn('ramp', (.02, .02, .021), .7, bump=.5, bsc=60), bev=.012); rp.box((-.9 + i * .9, 5.9, .056), (.5, .1, .012), worn('rampy', (.6, .42, .02), .6), bev=.004)
    for s in (-1, 1): rp.box((s * 5.5, YS + .7, SH + .16), (.7, .42, .3), k, rot=(.5, 0, 0), bev=.03); rp.box((s * 5.5, YS + .49, SH + .19), (.62, .01, .24), worn('grille', (.03, .03, .032), .6, .5, bump=1, bsc=300), rot=(.5, 0, 0), bev=.002); [rp.box((s * 8.3, 6.6, 1.0 + q * 1.0), (.75, .7, .96), k, bev=.03) for q in range(4)]
    for i in range(5): rp.box((-4 + i * 1.9 + rr.random(), YS + 2 + rr.random(), SH + .001), (.05, .5 + rr.random(), .003), rr.choice((gf, wt)), rot=(0, 0, rr.uniform(-1.5, 1.5)), bev=.0005)
    c1 = cup('cup1', .55); rp.box((3.35, YW - 1.35, SH + .5), (.5, .5, 1.0), bk, bev=.02); rp.obj('kit'); inst(c1, (3.35, YW - 1.35, SH + 1.0)); spot((3.1, YW - 5, 6.6), (3.35, YW - 1.35, SH + 1.2), 120, (1, .93, .8), 7, .6, .04, 'trophy')
    # the caller with his microphone beside the board, and the players' table: water, glasses, towel
    cl = P[3 if len(P) < 13 else 17].bake(C, ('idle', 30), ('talk', 60), name='caller'); inst(cl, (2.2, YW - 1.2, SH), (0, 0, -.9), 1.72); mc = MB(); mc.cyl((0, 0, 0), (0, 0, .12), .014, k, 10, .02); mc.lathe([(0, .12), (.026, .13), (.03, .155), (.022, .18), (0, .185)], worn('micmesh', (.25, .25, .27), .4, .9, bump=.8, bsc=700), 16); inst(mc.mesh('mic'), (2.0, YW - 1.42, SH + .98), (.5, 0, .4))
    pt = MB(); pt.lathe([(0, .735), (.3, .735), (.305, .75), (.3, .765), (0, .765)], bk, 36); pt.cyl((0, 0, .02), (0, 0, .74), .03, st, 14); pt.lathe([(0, 0), (.22, 0), (.22, .014), (.03, .03), (0, .03)], st, 30); pt.lathe([(.302, .742), (.309, .75), (.302, .758)], emit('tablering', RED, 2, 'a'), 36); wm = mat('water2', **{'Base Color': (.55, .68, .75), 'Roughness': .04, 'Coat Weight': 1}); pt.lathe([(0, .782), (.052, .784), (.054, .92), (0, .92)], wm, 20, TR((-.1, .05, 0))); ptm = pt.mesh('playertable'); jw = jug(0, 'jw'); gl_ = pint(.85, 'water', mat('water', **{'Base Color': (.6, .72, .78), 'Roughness': .03, 'Coat Weight': 1})); tw = MB(); tw.box((.12, -.1, .775), (.2, .14, .018), worn('towelred', (.45, .01, .015), .95, bump=.8, bsc=260), rot=(0, 0, .4), bev=.008); tm_ = tw.mesh('towelred')
    for x, y in ((1.55, OCHE - .75), (-1.75, OCHE - .8)): inst(ptm, (x, y, SH)); inst(jw, (x - .1, y + .05, SH + .765)); inst(gl_, (x + .06, y + .12, SH + .765)); inst(gl_, (x - .02, y - .14, SH + .765)); inst(tm_, (x, y, SH))
    # room tone, so black still has shape: faint cool top light on the crowd, LED spill for the big moments
    area((0, -7.5, 8.4), (0, 1, 0), 240, (.62, .77, 1), 16, 1.2, 'tone').visible_glossy = False
    for s in (-1, 1): area((s * 6.4, 9.5, 7.2), (s * 5, -1, 1), 330, (.72, .85, 1), 3.5, .6, 'crowdrim').visible_glossy = False; lg(area((0, 4, 6), (0, -4, 0), 130, (.9, .95, 1), 10, 1, 'crowdlight'), 'b').visible_glossy = False
    for s in (-1, 1): (area((s * 4.5, 7, 3.4), (s * 5, -2, 1), 70, (1, .32, .28), 5, 1.5, 'spill'), area((s * 7.2, 12.6, 6.2), (s * 11.5, 6.5, 1.5), 150, (.8, .88, 1), 1.6, 1.6, 'standkey'), area((s * 15, 4, 6.5), (s * 11, 7, 1.5), 90, (1, .12, .1), 5, .8, 'standrim'))
    P0 = Vector((0, OCHE - .05, SH))
    if fig == 'walk': rig(Vector((0, -2.6, .024)), Vector((0, 1, 0)), -40, kelvin(3900), (1, .05, .05), (.72, .86, 1), E=16, el=12, bounce=(1, .06, .06))
    else: rig(P0, Vector((0, -1, 0)), -45, kelvin(4800), (1, .05, .05), (.72, .86, 1), bounce=(1, .06, .06))
    if fig: hero(C, P0 if fig != 'walk' else Vector((0, -2.6, .024)), PZ if fig != 'walk' else 0, white=fig == 'white')
    return dict(P0=P0, P={p.key: p for p in P}, C=C)

def signs():
    o = []
    for t, bg, fg in (('180', '#f4f1e8', '#d01820'), ('180', '#f6d21c', '#111'), ('GO THE WEKA', '#f4f1e8', '#1b2f80'), ('ONE HUNDRED AND EIGHTY', '#f4f1e8', '#111'), ('MUM SAYS HI', '#f7c9d8', '#5a1030'), ('KIA KAHA', '#111', '#f4f1e8')):
        im = Image.new('RGB', (600, 400), bg); d = ImageDraw.Draw(im); w = t.split(' '); ls = [t] if len(t) < 6 else ([' '.join(w[:len(w) // 2]), ' '.join(w[len(w) // 2:])]); s = 330 if len(ls) == 1 else 190
        while max(d.textlength(l, font=font('b', s)) for l in ls) > 550: s -= 8
        for i, l in enumerate(ls): text(d, (300, 208 + (i - (len(ls) - 1) / 2) * s * .95), l, font('b', s), fg)
        o.append(im)
    return o

PZ = math.pi + .45 - .45
_P = Vector((0, OCHE - .05, SH))
SHOTS = {
    'walk': dict(size=(1290, 2293), cam=dict(loc=(-.35, -6.6, .98), rot=(math.pi / 2 + math.radians(4), 0, math.radians(-1.5)), lens_v=58.7, shift=(0, 0), focus=14, fstop=2.0), kb=420, haze=.005),
    'oche': dict(size=(1290, 2293), cam=dict(loc=(-3.6, YW - 1.6, SH + 1.6), rot=(math.pi / 2, 0, math.radians(-90 + 5)), lens_v=74, shift=(0, -.08), focus=3.9, fstop=2.0), kb=420, haze=.005, remove=['scoreL'], lift=[(.36, .94, .20, .16, .42)]),
    'pane': dict(size=(1290, 1130), cam=dict(loc=_P + Vector((.3, 2.9, 1.08)), tgt=_P + Vector((-.02, 0, 1.38)), lens_v=28, focus=2.9, fstop=1.05), kb=420, dim=dict(tone=.55, crowdrim=.5, standkey=.6, crowdlight=.8), hide=['set', 'board', 'score', 'ringled'], haze=.003, dark=(.5, .42, .2, .34, .3)),
    'card': dict(size=(1290, 726), cam=dict(loc=(-5.4, -2.6, 3.25), tgt=(.45, 10.8, 3.55), lens_v=46, focus=13, fstop=2.8), kb=160, haze=.005)}
ENVROT = math.pi
META = dict(exposure=1.0, haze_col=(0, 0, 0), black=(.0035, .003, .003), sat=1.05)
JSON = dict(groups=dict(a=dict(name='lamps', rate=.55), b=dict(name='crowd', rate=1.7)), haze=.03, shadow=dict(color=[.008,.008,.012], opacity=.6))

def fg(put):
    """the blurred thing right in front of the lens: the stage camera on the player, tally light on"""
    put(tv_camera('fgcam'), .335, -1.30, .95, .74, math.pi + .5)

def fgwalk(put, P, C):
    put(P['tpita'].bake(C, ('idle', 60), ('clap', 6), name='fgw1'), .50, -1.42, .95, 1.72, math.pi + .35); put(P['tshazza' if 'tshazza' in P else 'taroha'].bake(C, ('idle', 20), ('clap', 6), name='fgw2'), -.66, -1.52, 1.3, 1.66, math.pi - .35)
