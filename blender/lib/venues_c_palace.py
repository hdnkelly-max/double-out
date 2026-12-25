# Alexandra Palace GREAT HALL, World Championship (moved there December 2026): vast vaulted hall, stained rose window and organ wall,
# party tables, tiers, LED walkway. Stage front edge at y=0, backstage +y, hall runs to -y. Stage top at SZ.
from venues_c import *
SZ = 1.6; HW = 20.; WALL = 12.; APEX = 22.; BACK = -78.; END = 17.; WZ = .16; WW = 1.12; WY0 = -2.1; WY1 = -64.
wht, red, gld = (1, .97, .92), (1, .05, .035), (1, .60, .20)

TH = dict(burst=[(214, 8, 14), (58, 1, 4), (166, 5, 9), (24, 1, 3)], ring=(255, 190, 90, 90), acc=(232, 184, 74), title='WORLD DARTS CHAMPIONSHIP', split=('WORLD DARTS', 'CHAMPIONSHIP'), sub='ALEXANDRA PALACE  LONDON', wl=('PDC', 'WORLD'), wr=('TOPS', 'DARTS'), hd=[(110, 5, 10), (36, 2, 5)],
          strip=['PDC', 'WORLD DARTS CHAMPIONSHIP', 'TOPS', 'ALEXANDRA PALACE'], sbg=(12, 4, 6), shi=(214, 28, 36), bhi=(140, 12, 17), c1=red, c2=gld, spill=(1, .60, .46), glow1=(1, .34, .22), glow2=(1, .28, .18), fin=(1, .70, .32), edge=(1, .80, .52), wk=((74, 5, 9), (226, 24, 30), (255, 226, 160), ('TOPS', 'WORLDS')), ring_led=(1, .93, .82), pyro=(1, .70, .34),
          bar=['WINMAU', 'PDC', 'TARGET', 'TOPS', 'RED DRAGON', 'WORLD CHAMPIONSHIP', 'UNICORN', 'TOPS'], relay=('180', 'MAXIMUM'))
def g_burst(w, h, c, dimr=1.35):
    im = sunburst(w, h, c, TH['burst'], 20, dimr, soft=.9)
    return rings(im, c, [h * a for a in (.36, .52, .70)], TH['ring'], [3, 2, 2])

def g_centre(w=1550, h=1350, bz=.4):
    c = (w / 2, h * bz); im = g_burst(w, h, c); d = ImageDraw.Draw(im, 'RGBA')
    t = .895 if w > h else .855; d.rectangle([0, h * t, w, h], fill=(7, 5, 7, 245)); d.rectangle([0, h * t, w, h * t + 6], fill=(*TH['acc'], 255))
    if w > h: ctext(d, (w / 2, h * .953), TH['title'], h * .082, (255, 252, 246), 6, fit=w * .92)
    else: a, b = TH['title'].rsplit(' ', 1); ctext(d, (w * .56, h * .888), a, h * .042, TH['acc'], 7); ctext(d, (w * .56, h * .945), b, h * .066, (255, 252, 246), 6, fit=w * .72)
    return im

def g_wing(side, w=1100, h=1000):
    c = (w * (1.25 if side < 0 else -.25), h * .42); im = g_burst(w, h, c); d = ImageDraw.Draw(im, 'RGBA')
    d.polygon([(0, h * .74), (0, h * .50), (w, h * .46), (w, h * .70)] if side < 0 else [(0, h * .70), (0, h * .46), (w, h * .50), (w, h * .74)], fill=(6, 5, 7, 230))
    ctext(d, (w * (.60 if side < 0 else .40), h * .29), (TH['wl'] if side < 0 else TH['wr'])[0], h * (.46 if side < 0 else .40), (255, 252, 246), 10); ctext(d, (w * (.60 if side < 0 else .40), h * .60), (TH['wl'] if side < 0 else TH['wr'])[1], h * .15, TH['acc'], 8, fit=w * .70); return im

def g_header(w=2600, h=330):
    im = sunburst(w, h, (w / 2, h * 2.6), TH['hd'], 60, 1.1); d = ImageDraw.Draw(im, 'RGBA'); d.rectangle([0, 0, w, 7], fill=(*TH['acc'], 255)); d.rectangle([0, h - 7, w, h], fill=(*TH['acc'], 255))
    a, b = TH['split']; ctext(d, (w * .175, h * .53), a, h * .72, (255, 252, 246), 10, fit=w * .30); ctext(d, (w * .825, h * .53), b, h * .72, (255, 252, 246), 10, fit=w * .30); cc = (w / 2, h / 2)
    for k in range(20): d.pieslice([cc[0] - h * .40, cc[1] - h * .40, cc[0] + h * .40, cc[1] + h * .40], k * 18 - 9, k * 18 + 9, fill=TH['acc'] if k % 2 else (30, 6, 8))
    for r, c in ((.15, (20, 4, 6)), (.10, TH['acc']), (.045, (214, 20, 26))): d.ellipse([cc[0] - h * r, cc[1] - h * r, cc[0] + h * r, cc[1] + h * r], fill=c)
    return im

def g_strip(txts, w=3000, h=150, bg=(12, 4, 6), fg=(250, 244, 232), hi=(214, 28, 36)):
    im = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(im); n = len(txts); cw = w / n
    for i, t in enumerate(txts):
        if i % 2 == 0: d.polygon([(i * cw + 26, 0), ((i + 1) * cw, 0), ((i + 1) * cw - 26, h), (i * cw, h)], fill=hi)
        f = min(h * .66, h * .66 * cw * .86 / max(1, font(h * .66).getlength(t) + 4 * len(t))); ctext(d, ((i + .5) * cw, h * .54), t, f, fg, 4)
    return im

def g_walkway(w=512, h=10240):
    """Default runway content, v=0 at the hall end (image bottom), 1 at the steps. The game swaps this for the player's own."""
    q = w / 256.; y, x = np.mgrid[0:h, 0:w].astype(np.float32); X = np.abs(x / w - .5) * 2; per = 330. * q; ph = ((h - y) + X * 120 * q) % per / per
    bg, ch, ed, words = TH['wk']; bg_, ch_, ed_ = [np.array(a, np.float32) for a in (bg, ch, ed)]; flow = (.55 + .45 * np.sin(2 * math.pi * ph))[..., None]; base = bg_ * (.7 + .9 * flow)
    a = np.arctan2(np.abs(x - w / 2), ((h - y) % (660 * q)) + 60 * q); ray = np.clip(np.cos(a * 26) * 14 + .5, 0, 1); pr = ((h - y) % (660 * q)) / (660 * q); win = np.clip(pr * 5, 0, 1) * np.clip((1 - pr) * 2.2, 0, 1); base = base * (1 + (.6 * ray - .25) * win)[..., None]          # dartboard wedges fanning toward the stage
    chev = np.clip(1 - np.abs(ph - .5) * 7, 0, 1); base += (np.clip(chev * 3, 0, 1) ** 1.2)[..., None] * ch_ * .85; line = np.clip(1.4 - np.abs(ph - .28) * 70, 0, 1) + np.clip(1.4 - np.abs(ph - .72) * 70, 0, 1); base += line[..., None] * ed_ * .55
    edge = np.clip((X - .93) / .02, 0, 1)[..., None]; base = base * (1 - edge) + edge * np.array(ed, np.float32); im = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    for k in range(8): cy = h - (572 + k * 660) * q; d.rectangle([46 * q, cy - 36 * q, w - 46 * q, cy + 36 * q], fill=tuple(int(a * .5) for a in bg)); ctext(d, (w / 2, cy + 4 * q), words[k % 2], 74 * q, (208, 200, 186), 3 * q, fit=w * .46)
    return im

def arch_pts(cx, z0, w, h, n=20):
    r = w / 2; zs = z0 + h - r; return [(cx - r, z0), (cx + r, z0)] + [(cx + r * math.cos(t), zs + r * math.sin(t)) for t in np.linspace(0, math.pi, n)]

def wall_with_arches(name, L, H, openings, m, M, thick=.6):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = thick / 2; c.bevel_depth = .03; c.bevel_resolution = 1
    for pts in [[(0, 0), (L, 0), (L, H), (0, H)]] + openings:
        s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
        for p, q in zip(s.points, pts): p.co = (q[0], q[1], 0, 1)
    c.materials.append(m); o = link(bpy.data.objects.new(name, c)); o.matrix_world = M; return o

def stained(name, s, scale=2.2):
    """Leaded stained glass, dim night light behind: cells of ruby, blue, amber and green."""
    if name in _M_(): return _M_()[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (.01, .01, .012, 1); b.inputs['Roughness'].default_value = .2
    g = N.new('ShaderNodeNewGeometry'); v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = scale; L.new(g.outputs['Position'], v.inputs['Vector']); e = N.new('ShaderNodeTexVoronoi'); e.feature = 'DISTANCE_TO_EDGE'; e.inputs['Scale'].default_value = scale; L.new(g.outputs['Position'], e.inputs['Vector'])
    sp = N.new('ShaderNodeSeparateColor'); L.new(v.outputs['Color'], sp.inputs[0]); cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.interpolation = 'CONSTANT'; E = cr.color_ramp.elements; P = [(.05, .08, .22), (.10, .14, .30), (.30, .21, .09), (.04, .06, .17), (.16, .20, .33), (.24, .16, .07), (.07, .10, .25), (.34, .28, .17)]
    while len(E) < len(P): E.new(1)
    for i, c in enumerate(P): E[i].position = i / len(P); E[i].color = (*c, 1)
    L.new(sp.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], b.inputs['Emission Color']); st = N.new('ShaderNodeMapRange'); st.inputs['From Min'].default_value = .02; st.inputs['From Max'].default_value = .05; st.inputs['To Max'].default_value = s; L.new(e.outputs['Distance'], st.inputs[0]); L.new(st.outputs[0], b.inputs['Emission Strength'])
    m.cycles.emission_sampling = 'NONE'; m['s0'] = s; m['g'] = 'base'; st.name = 'Gain0'; _M_()[name] = m; return m
def _M_(): import venues_c; return venues_c._M

def window(b, gl, tr, M, cx, z0, w, h):
    P = lambda x, y, z=0.: M @ V((x, y, z)); r = w / 2; zs = z0 + h - r
    for i in range(1, 4): x = cx - r + w * i / 4; b.tube(P(x, z0), P(x, zs), .045, 6)
    n = int((zs - z0) / 1.1)
    for i in range(n + 1): y = z0 + (zs - z0) * i / n; b.tube(P(cx - r, y), P(cx + r, y), .055 if i == n else .026, 6)
    for k in (.45, .98):
        T = np.linspace(0, math.pi, 17); [b.tube(P(cx + r * k * math.cos(a), zs + r * k * math.sin(a)), P(cx + r * k * math.cos(c), zs + r * k * math.sin(c)), .04, 6, cap=False) for a, c in zip(T[:-1], T[1:])]
    for a in np.linspace(0, math.pi, 7)[1:-1]: b.tube(P(cx + r * .45 * math.cos(a), zs + r * .45 * math.sin(a)), P(cx + r * math.cos(a), zs + r * math.sin(a)), .032, 6)
    pts = arch_pts(cx, z0, w, h); gl._add([P(x, y, -.08) for x, y in pts], [tuple(range(len(pts)))])
    q = [(cx - r - .16, z0)] + [(cx + (r + .16) * math.cos(t), zs + (r + .16) * math.sin(t)) for t in np.linspace(math.pi, 0, 21)] + [(cx + r + .16, z0)]
    for a, c in zip(q[:-1], q[1:]): tr.tube(P(*a, .34), P(*c, .34), .10, 8, cap=False)

def organ(y, x0, pipe, wood, z0, tall, W=2.2):
    p = MB(); w = MB(); n = int(2 * W / .30); xs = np.linspace(-W + .2, W - .2, n)
    for x in xs:
        t = abs(x) / W; h = tall * (.72 + .28 * t ** 1.3) if x0 else tall * (1 - .30 * t); X = x0 + x; r = .125
        p.tube((X, y, z0 + .55), (X, y, z0 + .55 + h), r, 16); p.tube((X, y, z0 + .05), (X, y, z0 + .55), .035, 10, r); p.box((X, y - .115, z0 + .95), (.14, .035, .10), .012)
    w.box((x0, y + .15, z0 - .1), (2 * W + .5, 1.1, .5), .06); w.box((x0, y + .15, z0 - .6), (2 * W + .7, 1.25, .22), .05); w.box((x0, y + .5, z0 - 2.8), (2 * W + .3, .8, 4.4), .05)
    for i in range(5): w.box((x0 - W + .45 + i * (2 * W - .9) / 4, y + .06, z0 - 2.6), (.7, .1, 3.2), .05)
    for sx in (-1, 1):
        w.box((x0 + sx * (W + .13), y + .1, z0 + tall * .56), (.28, .6, tall * 1.18), .05); w.box((x0 + sx * (W + .13), y + .1, z0 + tall * 1.15), (.46, .8, .3), .06); w.lathe([(.0, 1.0), (.06, .8), (.19, .5), (.12, .25), (.2, 0)], (x0 + sx * (W + .13), y + .1, z0 + tall * 1.15 + .15), 14)
    p.obj('pipes', pipe); w.obj('case', wood)

def hall():
    glow((0, END - 3, 12), (1, .8, .6), .12); [glow((x, y, 5), (1, .7, .5), .10) for y in (-10, -26, -42) for x in (-17, 17)]
    brick = mat('stock', (.15, .135, .115), .82, 0, .1, 2.2, bump=.35, bscale=16, colvar=.4); stone = mat('stone', (.40, .37, .32), .7, 0, .12, 3., bump=.2, bscale=26, colvar=.25); iron = mat('iron', (.055, .06, .065), .42, .5)
    L = END - BACK; bays = 15; bw = L / bays; trim = MB(); bars = MB(); gl = MB(); P = MB()
    for sx in (-1, 1):
        M = Matrix(((0, 0, 1, -(HW + .3)), (1, 0, 0, BACK), (0, 1, 0, 0), (0, 0, 0, 1))) if sx < 0 else Matrix(((0, 0, -1, HW + .3), (-1, 0, 0, END), (0, 1, 0, 0), (0, 0, 0, 1)))
        wall_with_arches('wall', L, WALL + .4, [arch_pts((i + .5) * bw, 3.6, 3.7, 7.4) for i in range(bays)], brick, M)
        for i in range(bays): window(bars, gl, trim, M, (i + .5) * bw, 3.6, 3.7, 7.4)
        for i in range(bays + 1):
            y = BACK + i * bw; X = sx * (HW - .14)
            P.box((X, y, WALL / 2), (.5, .95, WALL), .05); P.box((X, y, .6), (.7, 1.2, 1.2), .06); P.box((X, y, WALL - .9), (.74, 1.25, .2), .05); P.box((X, y, WALL - .5), (.9, 1.45, .42), .07)
        for z, a, hh in ((WALL, .8, .34), (WALL + .36, 1.1, .26), (3.05, .34, .2)): P.box((sx * (HW - a / 2 + .1), (BACK + END) / 2, z), (a, L, hh), .06)
    P.obj('pilasters', stone); trim.obj('archivolt', stone); bars.obj('mullions', iron); gl.obj('glass', stained('sidewin', .30, 1.6))
    # vault: paired lattice ribs, purlins and coffered boards
    rb = MB(); T = np.linspace(0, math.pi, 33); R = lambda t, o=0.: (math.cos(t) * (HW + o), WALL + .4 + math.sin(t) * (APEX - WALL + o))
    for i in range(bays + 1):
        for dy in (-.35, .35):
            y = min(max(BACK + i * bw + dy, BACK), END)
            for a, c in zip(T[:-1], T[1:]):
                A, B_, C_, D = [V((R(t, o)[0], y, R(t, o)[1])) for t, o in ((a, 0), (c, 0), (a, -.95), (c, -.95))]
                rb.tube(A, B_, .08, 6, cap=False); rb.tube(C_, D, .07, 6, cap=False); rb.tube(A, D, .035, 5, cap=False); rb.tube(C_, B_, .035, 5, cap=False)
    for t in T[2:-2:2]: rb.tube((R(t)[0], BACK, R(t)[1]), (R(t)[0], END, R(t)[1]), .09, 6, cap=False)
    rb.obj('ribs', iron); vault = MB(); n = len(T); cof = MB()
    vs = [V((R(t, .15)[0], y, R(t, .15)[1])) for y in (BACK, END) for t in T]; vault._add(vs, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], True); vault.obj('vault', mat('vault', (.15, .14, .125), .8, 0, .08, 1.4, colvar=.35))
    for t0, t1 in zip(T[2:-2:2], T[4::2]):
        tm = (t0 + t1) / 2; q = Matrix.Rotation(-(tm - math.pi / 2), 3, 'Y'); wd = (t1 - t0) * 13.5
        for i in range(bays * 2): y = BACK + (i + .5) * bw / 2; x, z = R(tm, .02); [cof.box(V((x, y, z)) + q @ V((dx, dyy, 0)), sz, .02, q) for dx, dyy, sz in ((-wd * .40, 0, (.10, bw * .43, .14)), (wd * .40, 0, (.10, bw * .43, .14)), (0, -bw * .21, (wd * .8, .10, .14)), (0, bw * .21, (wd * .8, .10, .14)))]
    cof.obj('coffers', stone)
    for y in (END, BACK):
        e = MB(); pts = [V((x, y, z)) for x, z in [(-HW, 0), (HW, 0)] + [R(t, .2) for t in T]]; e._add(pts, [tuple(range(len(pts)))]); e.obj('end', brick)
    # stage end: rose window over the organ
    yy = END - .3; rs = MB(); rg = MB(); c = V((0, yy, 16.2)); r = 3.5; ring_ = lambda cc, rr, th, k=64: [rs.tube(cc + V((rr * math.cos(a), 0, rr * math.sin(a))), cc + V((rr * math.cos(a + 2 * math.pi / k), 0, rr * math.sin(a + 2 * math.pi / k))), th, 8, cap=False) for a in np.linspace(0, 2 * math.pi, k, endpoint=False)]
    rg._add([c + V((r * math.cos(a), .14, r * math.sin(a))) for a in np.linspace(0, 2 * math.pi, 64, endpoint=False)], [tuple(range(64))]); ring_(c, r, .22); ring_(c, r + .32, .10); ring_(c, r * .60, .09); ring_(c, r * .24, .09)
    for k in range(16):
        a = 2 * math.pi * k / 16; u = V((math.cos(a), 0, math.sin(a))); rs.tube(c + u * r * .24, c + u * r, .065, 6); ring_(c + V((math.cos(a + math.pi / 16), 0, math.sin(a + math.pi / 16))) * r * .81, .47, .05, 14)
    rs.obj('rose', stone); rg.obj('roseglass', stained('rosewin', 1.0, 2.6))
    pipe = mat('pipe', (.72, .56, .30), .26, 1., .1, 4.); wood = mat('oak', (.035, .022, .014), .42, 0, .1, 4., coat=.3, aniso=(6, 6, .6))
    organ(END - 1.5, 0, pipe, wood, 8.4, 3.5, 2.6)
    for sx in (-1, 1): organ(END - 1.5, sx * 5.9, pipe, wood, 8.4, 7.2, 2.3); organ(END - 1.3, sx * 11.2, pipe, wood, 7.6, 5.4, 2.2)
    for x in (-12.5, -10, -7.2, -4.6, -1.5, 1.5, 4.6, 7.2, 10, 12.5): spot('org', (x, END - 4.4, 7.2), (x * .98, END - 1.2, 13), (1, .74, .44), 1700, 62, .9, grp='base')
    spot('rosew', (0, END - 6, 9), (0, END, 17), (1, .84, .66), 420, 50, 1.)
    f = MB(); f.quad((-HW, BACK, 0), (HW, BACK, 0), (HW, END, 0), (-HW, END, 0)); f.obj('floor', mat('hallfloor', (.016, .015, .016), .38, 0, .16, 1.2, bump=.05, bscale=60, colvar=.4))
    for sx in (-1, 1):
        for i in range(bays + 1):
            y = BACK + i * bw; spot('up', (sx * (HW - 1.5), y, .5), (sx * (HW - .1), y, 12), (1, .74, .44), 620, 62, 1.)
            spot('vaultup', (sx * (HW - 1.2), y, WALL - .5), (sx * 4, y, APEX), (1, .84, .64), 1500, 70, 1.)

def stage(board=True):
    blk = mat('stagefloor', (.010, .010, .0105), .13, 0, .035, 5., bump=.006, bscale=14, colvar=.2); bm_ = mat('blackmetal', (.02, .02, .022), .4, .6)
    b = MB(); W = 9.4; D = 8.; b.box((0, D / 2, SZ / 2 - .02), (2 * W, D, SZ - .04), .03); b.obj('stagebox', mat('fascia', (.012, .012, .013), .5)); t = MB(); t.box((0, D / 2, SZ - .02), (2 * W + .06, D + .06, .04), .012); t.obj('stagetop', blk)
    strip = bimg('strip', g_strip(TH['strip'], 3000, 330, TH['sbg'], hi=TH['shi'])); tr = MB(); tl = MB(); st = MB(); n = 7
    for sx in (-1, 1): panel('fascialed', W - 1.85, .86, led('fled', strip, 2.6, (12, 1)), (sx * (W + 1.85) / 2, -.12, SZ / 2 + .07), depth=.08); tl.box((sx * (W + 1.85) / 2, -.05, SZ), (W - 1.85, .03, .022), .004)
    for i in range(n): z = SZ * (i + 1) / n; y = -(n - i) * .30; st.box((0, y / 2, z - .03), (3.3, -y, .06), .012); st.box((0, y + .02, z - .11), (3.26, .02, .16), .004); tl.box((0, y - .004, z - .035), (3.2, .012, .02), .003)
    st.obj('steps', blk); tl.obj('stepled', emit('stepled', (1, .78, .48), 8.))
    for sx in (-1, 1): tr.box((sx * 1.7, -1.0, SZ / 2 - .1), (.08, 2.1, SZ + .1), .01)
    tr.obj('stringer', bm_); BY = 5.0; bz = SZ + 1.73; h = 4.7; w = 5.4; cz = SZ + .25 + h / 2
    if not board: drapes([(-HW + .3, -9.6, 7.8, 7.2), (9.6, HW - .3, 7.8, 7.2)]); return
    boardwall(Matrix.Translation((0, BY, SZ)), rings_=12.)
    for sx in (-1, 1): panel('wing', 5.0, 4.55, led('wing%d' % sx, bimg('gw%d' % sx, g_wing(sx)), 4.2, (10, 9)), (sx * 5.55, BY - .8, SZ + .55 + 2.27), rotz=-sx * .30, depth=.25)
    panel('header', 15.2, 1.6, led('header', bimg('gh', g_header()), 4.6, (26, 3)), (0, BY - .5, SZ + 6.5), tilt=.06, depth=.25)
    if board:
        for sx in (-1, 1): spot('bl', (sx * 1.2, 2.4, SZ + 4.6), (0, BY, bz), (1, .96, .90), 3200, 12, .5, .05)
        oy = BY - .11 - 2.37; m = MB(); m.box((0, (oy + BY) / 2 - .1, SZ + .006), (.72, 2.9, .012), .004); m.obj('mat', mat('dartmat', (.02, .02, .022), .7, 0, .08)); l = MB(); l.box((0, oy, SZ + .02), (.76, .045, .04), .006); l.obj('ocheline', mat('ochew', (.85, .84, .8), .45))
    drapes([(-HW + .3, -8.2, 3.5, 6.8), (8.2, HW - .3, 3.5, 6.8), (-8.6, 8.6, 6.9, SZ + 5.6)])

def boardwall(M, w=5.4, h=4.7, rings_=12., gain=3.6, halo=True):
    """Set wall with the board at 1.73 m above the stage; M = foot centre of the wall, local -y faces the thrower."""
    O = set(bpy.data.objects); cz = .25 + h / 2
    panel('centre', w, h, led('centre', bimg('gc', g_centre(int(1350 * w / h), 1350, bz=1 - (1.73 - .25) / h)), gain, (round(w / .5), 9)), (0, 0, cz), depth=.3); c = MB(); q = MB(); f = MB(); f.box((0, .1, .12), (w + .3, .7, .24), .02); f.obj('plinth', mat('blackmetal', (.02, .02, .022), .4, .6))
    for sx in (-1, 1): x = sx * (w / 2 + .25); c.box((x, -.05, 2.7), (.16, .2, 5.4), .02); q.box((x, -.16, 2.7), (.03, .02, 5.2), .003)
    c.obj('goldfin', mat('goldfin', (.85, .58, .22), .24, 1., .06)); q.obj('finled', emit('finled', TH['fin'], 8.))
    k = MB(); k.lathe([(0, -.05), (.78, -.05), (.80, -.03), (.80, .02)], n=96, M=Matrix.Translation((0, -.02, 1.73)) @ Matrix.Rotation(math.pi / 2, 4, 'X')); k.obj('bdisc', mat('bdisc', (.012, .012, .013), .3, 0, .06, coat=.5))
    bpy.context.view_layer.update(); new = [o for o in bpy.data.objects if o not in O]
    for o in new: o.matrix_world = M @ o.matrix_world
    for r, st, wd in ((.93, 9., .016), (.985, 5., .008)) if halo else ():      # halo rings: the board has to be the brightest thing in the hall
        b = MB(); X = Matrix.Translation((0, -.05, 1.73)) @ Matrix.Rotation(math.pi / 2, 4, 'X'); b.lathe([(r - wd, 0), (r - wd, .02), (r + wd, .02), (r + wd, 0)], n=128, M=M @ X); b.obj('halo', emit('halo%.2f' % r, TH['fin'], st, True))
    dartboard(M @ Matrix.Translation((0, -.07, 1.73)), .34, (.40, .435), rings=rings_, ringcol=TH['ring_led'])

def drapes(L):
    dr = MB()
    for x0, x1, y, top in L:
        n = int(abs(x1 - x0) / .11); xs = np.linspace(x0, x1, n); pr = [(x, y + .11 * math.sin(i * 1.9) + .05 * math.sin(i * .7)) for i, x in enumerate(xs)]; vs = [V((x, yy, z)) for z in (0, top) for x, yy in pr]; dr._add(vs, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], True)
    dr.obj('drape', mat('drape', (.007, .007, .008), .95, 0, .03))

def rig():
    a = MB(); TZ = SZ + 8.7; H2 = 11.6
    truss(a, (-10, -.9, TZ), (10, -.9, TZ), .45)
    for sx in (-1, 1): truss(a, (sx * 10, -.9, 0), (sx * 10, -.9, TZ + .3), .45); truss(a, (sx * 13.5, -62, H2 - .5), (sx * 13.5, 1, H2 - .5), .4)
    ys = (-11., -23., -35., -47., -59.)
    for y in ys: truss(a, (-15, y, H2), (15, y, H2), .45)
    a.obj('truss', ALU()); ch = MB()
    for y in (-.9,) + ys:
        for x in (-9, -3, 3, 9): ch.tube((x, y, (H2 if y < -5 else TZ) + .2), (x, y, 19), .014, 5)
    ch.obj('chains', mat('chain', (.1, .1, .1), .4, .8)); n = 8
    for i in range(n):
        x = -9 + 18 * i / (n - 1); u = i - (n - 1) / 2; mover((x, -1.0, TZ - .58), (x * 1.6 + u * .6, -15 - 2.4 * abs(u), 1.2), wht if i % 2 == 0 else TH['c1'], 1.15, 560, .95, 30, 30, 1.2, deg=7.5)
    for i in range(4): x = -7.5 + 5 * i; mover((x, 6.2, SZ + 6.4), (x * 2.9, -7, 24), wht if i in (1, 2) else TH['c2'], 1.0, 0, .8, 30, 30, 1.1, hang=False)
    for j, y in enumerate(ys):
        for i in range(6):
            x = -13 + 26 * i / 5; f = i % 2 if i < 3 else 1 - i % 2
            mover((x, y, H2 - .58), (x * .25 + (1.6 if f else -1.6), 1.2, SZ + 1) if f else (x * 1.02, y + 7, 0), wht if f else (TH['c1'] if (i // 2 + j) % 2 else TH['c2']), .62 if f else .75, 130 if f else 520, .85, 26 if f else 12.5, 24, 1.05, deg=6)
    sp = MB(); gr = MB()
    for sx in (-1, 1):
        for i in range(11): t = -.03 - .042 * i; c = V((sx * 8.5, -1.5 - .007 * i * i, TZ - .8 - .33 * i)); q = Matrix.Rotation(t, 3, 'X'); sp.box(c, (1.05, .55, .31), .02, q); gr.box(c + q @ V((0, -.28, 0)), (.98, .02, .26), .006, q)
    sp.obj('pa', mat('pa', (.015, .015, .016), .6)); gr.obj('grille', mat('grille', (.03, .03, .032), .45, .6, bump=.5, bscale=260))

def walkway(barrier=True):
    """LED runway: dark glossy tiles in base/a/b, plain white light in group c (the game adds content and tint)."""
    POST['walk'] = [[-WW, WY1, WZ], [WW, WY1, WZ], [WW, WY0, WZ], [-WW, WY0, WZ]]; POST['floor'] = WZ
    m, nt, b = __import__('venues_c')._nt('walkled'); N, L = nt.nodes, nt.links; b.inputs['Base Color'].default_value = (.020, .0195, .020, 1); b.inputs['Roughness'].default_value = .14; b.inputs['Emission Color'].default_value = (1, 1, 1, 1); b.inputs['Emission Strength'].default_value = 1.; m['g'] = 'walk'
    g = N.new('ShaderNodeNewGeometry'); br = N.new('ShaderNodeTexBrick'); br.offset = 0; br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = WW / 3; br.inputs['Row Height'].default_value = WW / 3; br.inputs['Mortar Size'].default_value = .004; br.inputs['Color1'].default_value = br.inputs['Color2'].default_value = (0, 0, 0, 1); br.inputs['Mortar'].default_value = (1, 1, 1, 1); L.new(g.outputs['Position'], br.inputs['Vector'])
    r = N.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = .13; r.inputs['To Max'].default_value = .6; L.new(br.outputs['Color'], r.inputs[0]); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.4; nz.inputs['Detail'].default_value = 7; L.new(g.outputs['Position'], nz.inputs[0]); ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .16; L.new(nz.outputs[0], ad.inputs[0]); L.new(r.outputs[0], ad.inputs[2]); L.new(ad.outputs[0], b.inputs['Roughness'])
    s = MB(); s.quad((-WW, WY1, WZ), (WW, WY1, WZ), (WW, WY0, WZ), (-WW, WY0, WZ)); s.obj('walkway', m); fr = MB(); l = MB(); L_ = WY0 - WY1; ym = (WY0 + WY1) / 2
    fr.box((0, ym, WZ / 2 - .01), (2 * WW + .16, L_, WZ - .02), .01)
    for sx in (-1, 1): fr.box((sx * (WW + .05), ym, WZ), (.09, L_, .03), .008); l.box((sx * (WW + .105), ym, WZ - .05), (.012, L_, .03), .003)
    l.obj('walkedge', emit('walkedge', TH['edge'], 6.)); bm_ = mat('blackmetal', (.02, .02, .022), .4, .6); x = WW + .24
    im = bimg('barrier', g_strip(TH['bar'], 4096, 230, (12, 11, 13), hi=TH['bhi'])); m = led('barrier', im, .75, None, .4, light=True, grp='base')
    LL = 14.; y = WY0 - .3
    while y > WY1 + 4 and barrier:
        for sx in (-1, 1): X = sx * x; q = [(X, y - LL, .1), (X, y, .1), (X, y, .78), (X, y - LL, .78)] if sx < 0 else [(X, y, .1), (X, y - LL, .1), (X, y - LL, .78), (X, y, .78)]; b2 = MB(); b2.quad(*[V(p) for p in q]); b2.obj('bar', m); fr.box((X + sx * .05, y - LL / 2, .45), (.09, LL, .82), .015); fr.box((X + sx * .04, y - LL / 2, .88), (.14, LL, .05), .02)
        y -= LL
    fr.obj('walkframe', bm_)

RAKE = .55
def people(C, cam=(0, -36), near_r=0., y0=-3.4, y1=-60., seed=3, clear=None, xs=None, terr=True):
    rng = random.Random(seed); top = MB(); leg = MB(); P = MB(); F = MB(); W = dict(up=3.4, wave=2.4, pint=2.2, phone=2.4, film=1.6, vee=2., fistup=2., clap=1.6, scarf=1., reach=.4, sign=.5, chest=1., point=1.2, stand=.7); xs = xs or ([5.6 + 2.3 * i for i in range(4)] if terr else [2.95 + 2.3 * i for i in range(5)]); rz = MB()
    if terr:     # steep standing terrace right along the runway: four rows shoulder to shoulder, a wall of people either side
        for sx in (-1, 1):
            for k in range(1, 5):
                X, Z = WW + .60 + .76 * k, .60 * k; rz.box((sx * (X + .02), (y0 + y1) / 2, Z / 2), (.75, y0 - y1 + 1, Z), .02); yy = y0 - .2
                while yy > y1:
                    yy -= rng.uniform(.46, .60)
                    if yy > cam[1] + 2.2 or yy < cam[1] - 6: C.put((sx * (X + rng.uniform(-.06, .06)), yy, Z), math.pi - math.atan2(-sx * X, 3 - yy) + rng.gauss(0, .28) + sx * .15, None, dict(up=3, wave=2.2, pint=2, phone=8, film=3, vee=2.2, fistup=2.2, clap=1.4, scarf=1.2, sign=.6, point=1), 'near' if math.hypot(sx * X - cam[0], yy - cam[1]) < near_r else 'far')
    zf = (lambda ax: 2.6 + .7 * int((ax - 4.4) / 2.3)) if terr else lambda ax: 0. if ax < 1.9 else RAKE * (int((ax - 1.8) / 2.3) + .5)
    for sx in (-1, 1):
        for xi in xs: z = zf(xi - .5); rz.box((sx * (xi + (.25 if terr else 0)), (y0 + y1) / 2, z / 2), (2.29, y0 - y1 + 1, z), .02)
    rz.obj('risers', mat('blackmetal', (.02, .02, .022), .4, .6))
    rail = [(sx, y0 - .3 - .52 * i) for sx in (-1, 1) for i in range(int((y0 - y1) / .52))]
    for sx, yy in rail:
        if rng.random() < .1 or abs(yy - cam[1] - .4) < 2.9 or (clear and clear(sx * 2, yy)): continue
        d = math.hypot(sx * 2 - cam[0], yy - cam[1]); C.put((sx * (WW + .56 + rng.uniform(0, .08)), yy + rng.uniform(-.1, .1), 0), math.pi - math.atan2(-sx * 2, 3 - yy) + sx * rng.uniform(0, 1.1), None, dict(up=1.6, wave=2.4, phone=4, film=3, reach=3.4, fistup=1.4, clap=2, point=1, pint=1, vee=1, sign=.4, scarf=.5), 'near' if d < near_r else 'far')
    for sx in (-1, 1):
        for xi in xs:
            y = y0
            while y > y1:
                L = 6.4; x = sx * xi; Z = zf(xi - .5); top.box((x, y - L / 2, Z + .77), (.76, L, .045), .012); [leg.box((x, yy, Z + .38), (.5, .05, .74), .01) for yy in (y - .5, y - L / 2, y - L + .5)]
                for _ in range(26): q = V((x + rng.uniform(-.32, .32), y - rng.uniform(  .1, L - .1), Z + .793)); P.lathe([(0, 0), (.031, 0), (.043, .13)], q, 8); F.lathe([(.043, .13), (.04, .15), (0, .152)], q, 8)
                for sd in (-1, 1):
                    yy = y - .3
                    while yy > y - L + .1:
                        px = x + sd * (.60 + rng.uniform(-.04, .08)); py = yy + rng.uniform(-.1, .1); yy -= rng.uniform(.5, .68)
                        if rng.random() < .05 or (clear and clear(px, py)): continue
                        wd = dict(W); d = math.hypot(px - cam[0], py - cam[1]); yaw = math.pi - math.atan2(-px, 3 - py) + rng.gauss(0, .35)
                        if abs(px) < 3.2: wd['phone'] = 4; wd['stand'] = .2; yaw += sx * rng.uniform(0, .5)
                        C.put((px, py, Z), yaw, None, wd, 'near' if d < near_r else 'far')
                y -= L + 1.1
    top.obj('tables', mat('table', (.03, .028, .028), .3, 0, .12, 5., coat=.3)); leg.obj('tablelegs', mat('blackmetal', (.02, .02, .022), .4, .6)); P.obj('beers', BEER()); F.obj('foams', FOAM())

def tiers(C):
    """Raked stands down both sides and across the back."""
    b = MB(); rng = random.Random(5); W = dict(up=3, wave=2, vee=1.4, fistup=1.2, clap=1.4, phone=2.4, film=1, stand=1.2, chest=1, pint=1, scarf=.7, sign=.35)
    for sx in (-1, 1):
        for i in range(6):
            x = sx * (14.4 + i * .85); z = 5.0 + .5 * (i + 1); b.box((x, -31, z / 2), (.86, 54, z), .02); y = -4.4
            while y > -57.5:
                if (y + 60) % 13 > 1.2: C.put((x, y, z), math.pi - math.atan2(-x, 4 - y) * .9 + rng.gauss(0, .2), None, W)
                y -= rng.uniform(.54, .74)
    for i in range(12):
        y = -62.5 - i * .9; z = .5 * (i + 1); b.box((0, y - .45, z / 2), (30, .9, z), .02); x = -14.6
        while x < 14.6:
            if abs(x) > 2.1 or i > 4: C.put((x, y - .4, z), math.pi - math.atan2(-x, 45) + rng.gauss(0, .2), None, W)
            x += rng.uniform(.54, .72)
    b.obj('stands', mat('blackmetal', (.02, .02, .022), .4, .6))

def pyro(xs, y=.6, z=None, h=3.4, seed=2):
    """Gerbs: hundreds of hair-thin sparks that rise, arc over and fall, about 2000 K."""
    rng = random.Random(seed); b = MB(); z = SZ if z is None else z
    for x in xs:
        yy = y
        if isinstance(x, tuple): x, yy = x
        for _ in range(520):
            a, c = rng.gauss(0, .10), rng.gauss(0, .10); v = rng.uniform(.25, 1.) ** .5; t0 = rng.random() ** .8 * 1.55; hh = h * v; f = lambda t: V((x + a * hh * t * 1.5, yy + c * hh * t * 1.5, max(z + .02, z + hh * (2 * t - t * t))))
            b.tube(f(t0), f(min(1.7, t0 + rng.uniform(.02, .07) * (1.3 - .5 * min(1, t0)))), .0030 * (1.25 - t0 * .5), 4, cap=False)
        glow((x, yy, z + .7), (1, .50, .16), 1.0, 'pyro'); glow((x, yy, z + 1.9), (1, .42, .12), .5, 'pyro'); d = bpy.data.lights.new('pyro', 'POINT'); d['g'] = 'pyro'; d.energy = 300; d.color = (1, .50, .18); d.shadow_soft_size = .4; o = link(bpy.data.objects.new('pyro', d)); o.location = (x, yy - .1, z + 1.4)
    b.obj('sparks', emit('sparks', (1, .46, .13), 14., False, 'pyro'))

def confetti(n, box, seed=4):
    rng = random.Random(seed); B = {}
    for i in range(n):
        k = rng.choice('rgw'); b = B.setdefault(k, MB()); p = V([rng.uniform(*r) for r in box]); q = Quaternion([rng.random() - .5 for _ in range(4)]).normalized(); w, h = .012, .026; b.quad(*[p + q @ V(v) for v in ((-w, -h, 0), (w, -h, 0), (w, h, 0), (-w, h, 0))])
    for k, c in (('r', (.6, .02, .03)), ('g', (.85, .58, .18)), ('w', (.8, .8, .78))):
        if k in B: B[k].obj('conf' + k, mat('conf' + k, c, .35, .5 if k == 'g' else 0))

def crowdlight():
    for y in range(-4, -62, -6):
        for sx in (-1, 1): area('row', (sx * .9, y + 1.5, 5.2), (sx * 2.3, y - 1.2, 1.3), (1, .93, .84), 170, 1.2, 5.6)
    area('spill', (0, 3.6, SZ + 5.2), (0, -14, 1), TH['spill'], 1500, 13, 3, 'led'); area('spillw', (0, -1.2, SZ + 7.6), (0, -16, 0), (1, .97, .93), 1500, 16, .6)
    for y in (-14, -28, -42, -56): area('rim', (0, y - 6, 11), (0, y + 8, .8), (1, .96, .90), 300, 26, .8, 'base'); area('back', (0, y + 7, 10.6), (0, y - 6, 1.2), (.93, .96, 1), 1500, 26, .7, 'wash')
    glow((0, 4, SZ + 2.8), TH['glow1'], .5, 'led'); [glow((x, 3.5, SZ + 2.6), TH['glow2'], .3, 'led') for x in (-5.5, 5.5)]; glow((0, 3.8, SZ + 6), TH['glow1'], .3, 'led')

def relay():
    """Delay screens over the crowd, facing the stage, plus the far rose window: what the player sees."""
    for sx in (-1, 1):
        im = Image.new('RGB', (900, 520)); im = g_burst(900, 520, (450, 230)); d = ImageDraw.Draw(im); ctext(d, (450, 215), TH['relay'][0], 300, (255, 248, 236)); ctext(d, (450, 430), TH['relay'][1], 92, TH['acc'], 8)
        panel('relay', 6.2, 3.55, led('relay', bimg('relay', im), 3.4, (12, 7)), (sx * 8.2, -36, 8.2), rotz=math.pi - sx * .16, tilt=.08, depth=.2)
    glow((8, -35, 8), TH['glow1'], .5, 'led'); glow((-8, -35, 8), TH['glow1'], .5, 'led')

def farend():
    stone = mat('stone'); rs = MB(); rg = MB(); c = V((0, BACK + .3, 15.5)); r = 4.2; ring_ = lambda cc, rr, th, k=64: [rs.tube(cc + V((rr * math.cos(a), 0, rr * math.sin(a))), cc + V((rr * math.cos(a + 2 * math.pi / k), 0, rr * math.sin(a + 2 * math.pi / k))), th, 8, cap=False) for a in np.linspace(0, 2 * math.pi, k, endpoint=False)]
    rg._add([c + V((r * math.cos(a), -.14, r * math.sin(a))) for a in np.linspace(0, 2 * math.pi, 64, endpoint=False)], [tuple(range(64))]); ring_(c, r, .26); ring_(c, r * .6, .1); ring_(c, r * .24, .1)
    for k in range(16): a = 2 * math.pi * k / 16; u = V((math.cos(a), 0, math.sin(a))); rs.tube(c + u * r * .24, c + u * r, .07, 6)
    rs.obj('rose2', stone); rg.obj('rose2g', stained('rosewin2', .7, 2.2)); [spot('endup', (x, BACK + 3, 7), (x, BACK, 16), gld if x else TH['c1'], 700, 60, 1.) for x in (-14, -7, 0, 7, 14)]

FULLSET = lambda v: v in ('walk', 'title', 'wide', 'card', 'heads')
HALL = [hall]          # other venues swap this
def crowdlib(full, pal='fans', hats=.3, cos=None): return Crowd(pal, cos=cos, tris=3200 if full else 1600, near=16000 if full else 0, tex=512 if full else 256, keys=CROWD[::1 if full else 3], hats=hats)
def build(view, full=True, hero=False, pal='fans', hats=.3):
    if view == 'heads': return heads_only(pal, hats)
    reset(); HALL[0](); rig(); walkway(); crowdlight(); stage(FULLSET(view)); C = crowdlib(full, pal, hats); globals()['shot_' + view](C, full); print('PEOPLE', C.n, flush=True)
    if hero and view in HERO: put_hero(*HERO[view], F=WFIG if view in ('walk', 'title', 'wide') else None)
    return C

def put_hero(loc, yaw, p, h=1.8, lights=True, key='hayden', white=False, F=None):
    """Preview only: a shipped figure standing in the set under the venue's own figure lights."""
    arm, me = load_char(key, None, 1024, None); pose(arm, p); ms = bake(arm, me); o = link(bpy.data.objects.new('hero', ms)); o.matrix_world = Matrix.Translation(V(loc)) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Scale(h, 4)
    for x in me + [arm]: bpy.data.objects.remove(x)
    if white:
        for i in range(len(ms.materials)): ms.materials[i] = mat('polo', (.8, .8, .8), .85, 0, .02, colvar=0, spec=.3)
    if lights: hero_lights(loc, h, F)
    return o

# figure lights in pane-camera space (x right, y up, z to camera), the same numbers go into the json
FIG = dict(key=dict(dir=(-.61, .50, .61), color=(1, .86, .70), intensity=1.), fill=dict(dir=(.55, .10, .83), color=(1, .90, .80), intensity=.35), rim=dict(dir=(.70, .42, -.58), color=(1, .14, .08), intensity=.65), rim2=dict(dir=(-.68, .50, -.54), color=(1, .96, .90), intensity=.5))
FIGW = 150.
WFIG = dict(key=dict(dir=(-.60, .42, .68), color=(1, .90, .78), intensity=1.8), fill=dict(dir=(.55, .05, .83), color=(1, .90, .80), intensity=.55), rim=dict(dir=(.72, .46, -.52), color=(1, .64, .22), intensity=3.6), rim2=dict(dir=(-.72, .46, -.52), color=(1, .64, .22), intensity=3.6))
def hero_lights(loc, h, F=None):
    R = bpy.context.scene.camera.matrix_world.to_3x3(); f = R @ V((0, 0, 1)); f.z = 0; f.normalize(); r = V((0, 0, 1)).cross(f); head = V(loc) + V((0, 0, h * .8))
    for k, l in (F or FIG).items(): d = r * l['dir'][0] + V((0, 0, l['dir'][1])) + f * l['dir'][2]; area('fig' + k, head + d.normalized() * 3.2, head, l['color'], l['intensity'] * FIGW, 1.1 if k != 'fill' else 2.5, 1.1 if k != 'fill' else 2.5)

pyro_xs = (-8.7, -2.25, 2.25, 8.7)
WALKCAM = (0, -27.5, 1.18)
HERO = dict(walk=((0, -24.6, WZ), 0, 'stand'), title=((0, -42.6, WZ), 0, 'stand'), wide=((0, -35.4, WZ), 0, 'stand'), oche=((-1.42, 4.6, SZ), .93, 'throw'), pane=((0, 2.6, SZ), 2.5, 'throw'))
def shot_walk(C, full, cam=WALKCAM, vf=57, hz=.455, size=(1290, 2294)):
    people(C, cam, 9 if full else 0); tiers(C); pyro(pyro_xs); pool((0, cam[1] + 2.9 if cam == WALKCAM else cam[1] + 3.6, WZ)); return camera(cam, (0, 5, 2), vf, *size, horizon=hz, fstop=5.6, focus=9.)
def pool(p, r=1.05, w=3600, col=(1, .93, .82)):
    """Soft circle of light where the figure stands, so dark trousers separate from the floor."""
    q = V((p[0], p[1] - 1.2, 9.5)); spot('pool', q, V(p), col, w, 2 * math.degrees(math.atan(r / 9.4)), 1., .25)

def shot_title(C, full): shot_walk(C, full, (0, -46, 1.05), 50, .60)
def shot_wide(C, full): shot_walk(C, full, (0, -40, 1.5), 44, .60, (1920, 1080))
def shot_card(C, full):
    people(C, (3, -30), 7 if full else 0); tiers(C); pyro(pyro_xs); camera((4.2, -27, 4.2), (-.4, 4, 4.6), 34, 1200, 675, fstop=8, focus=24); C.put((.2, 2.35, SZ), math.pi, 'point', scale=1.8, torch=0)

def shot_oche(C, full):
    """Side-on on the stage: freestanding set wall on the left, oche line, the hall beyond."""
    if HALL[0] is hall: farend()
    relay(); people(C, (-1, 6), 11 if full else 0, terr=False); tiers(C); cam = V((-1.0, 6.6, SZ + 1.46)); bd = V((cam.x + .80, cam.y - 2.85, 0)); n = V((-.80, .60, 0)); th = math.atan2(n.x, -n.y); u = V((math.cos(th), math.sin(th), 0)); W = 3.3
    # local x of the wall runs along u; the board sits off-centre so the wall ends about 1 m beyond it
    M = Matrix.Translation(V((bd.x, bd.y, SZ)) - n * .11) @ Matrix.Rotation(th, 4, 'Z'); boardwall(M, 2.1, 3.5, 9., 1.9, halo=False)
    b0 = V((bd.x, bd.y, SZ)); o0 = b0 + n * 1.62; l = MB(); q = Matrix.Rotation(th, 3, 'Z'); l.box(o0 + V((0, 0, .02)), (.9, .05, .04), .006, q); l.obj('ocheline', mat('ochew', (.85, .84, .8), .45)); m = MB(); m.box(b0 + n * 1.1 + V((0, 0, .005)), (.9, 2.2, .010), .004, q); m.obj('mat', mat('dartmat', (.02, .02, .022), .7, 0, .08))
    spot('bl', b0 + n * 1.7 + V((.8, .6, 3.4)), b0 + V((0, 0, 1.73)), (1, .95, .88), 420, 18, .5, .05); spot('br', b0 + n * 2.2 + V((-.6, -.8, 3.2)), b0 + V((0, 0, 1.73)), (1, .95, .88), 160, 18, .5, .05); area('pool', o0 + V((0, 0, 4.5)), o0, (1, .93, .84), 60, .5, .5)
    camera(cam, cam + V((.36, -4, 0)), 62, 1290, 2294, horizon=.40, fstop=4., focus=3.9)

PANEP = V((0, 2.6, SZ + 1.5))
def shot_pane(C, full, seecam=None):
    if HALL[0] is hall: farend()
    relay(); people(C, (0, 2), 10 if full else 0, terr=False); tiers(C); camera((.95, 5.0, SZ + 1.42), PANEP, 27, 1290, 1130, horizon=.52, fstop=1.9, focus=2.55)
def shot_env(C, full):
    shot_pane(C, full); pano(PANEP, bpy.context.scene.camera)
def shot_white(C, full):
    """White polo (albedo .8) at the player's spot under the room and figure lights: the exposure anchor for the runtime figure."""
    shot_pane(C, full); put_hero(*HERO['pane'], white=True)
def heads_only(pal='fans', hats=.3, cos=None):
    """Foreground card for the walk: a few raised hands and heads low in the corners, on transparent, lit from the stage behind them."""
    reset(); C = Crowd(pal, poses=('phone', 'up', 'fistup', 'pint'), keys=['tshazza', 'tgaz', 'tjosh', 'trangi'], tris=3200, near=16000, tex=512, hats=.5, cos=cos); crowdlight(); POST['walk'] = None
    camera(WALKCAM, (0, 5, 2), 57, 1290, 2294, horizon=.455); bpy.context.scene.render.film_transparent = True; POST['beams'].clear(); POST['glints'].clear(); POST['glow'].clear(); y0 = WALKCAM[1]
    area('stageback', (0, y0 + 9, 5), (0, y0, .8), (1, .80, .62), 900, 9, 2.5); area('front', (0, y0 - 1, 3), (0, y0 + 1.4, .8), (1, .9, .8), 6, 2, 1)
    for x, y, z, p, i, yaw in ((-.40, .98, -.78, 'phone', 0, .15), (-.74, 1.5, -.62, 'up', 1, .1), (.42, 1.05, -.80, 'fistup', 2, -.15), (.80, 1.6, -.60, 'pint', 3, -.1)): C.put((x, y0 + y, z), math.pi + yaw, p, None, 'near', 1.72, 0, i)
    print('PEOPLE', C.n, flush=True); return C
