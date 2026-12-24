"""The Kauri Arms. x = 0 is the board wall, the walk runs down -x at y = YB, the bar runs along +y."""
from venues_a import *
import venues_a as K
X1, Y0, Y1, ZC = 12.4, -4.4, 3.6, 2.72
PY = math.radians(17); YB = -.5; OCHE = 2.37; BAR0, BAR1, BARY = 1.62, 9.0, 1.75
TEX = lambda n: os.path.join(HERE, 'tex_a', n)

def art():
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    F = lambda f, s: ImageFont.truetype(FONT(f), s); r = random.Random(4); A = {}
    def chalk(size, fn, name, fade=.9):
        im = Image.new('L', size, 0); fn(ImageDraw.Draw(im), F); im = im.filter(ImageFilter.GaussianBlur(.7)); a = np.asarray(im).astype(float)/255; g = np.random.default_rng(3); n = g.random(a.shape); n = np.asarray(Image.fromarray((n*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8))).astype(float)/255; a *= np.clip((n-.36)*5, .25, 1)*fade
        sm = np.asarray(Image.fromarray((g.random((size[1]//40+2, size[0]//40+2))*255).astype('uint8')).resize(size, 3)).astype(float)/255; sm2 = np.asarray(Image.fromarray((g.random((size[1]//8+2, size[0]//90+2))*255).astype('uint8')).resize(size, 3)).astype(float)/255; base = 20+26*np.clip(sm*.6+sm2*.6-.35, 0, 1)
        out = np.stack([base*(1-a)+a*c for c in (238, 233, 218)], 2); p = os.path.join(TMP, name+'.png'); Image.fromarray(out.clip(0, 255).astype('uint8')).save(p); A[name] = p
    def c(d, F, t, y, s, W, f='CaveatBrush-Regular.ttf', v=255, x=None): d.text((W/2 if x is None else x, y), t, font=F(f, s), fill=v, anchor='mm')
    def raffle(d, F):
        c(d, F, 'MEAT TRAY', 95, 128, 600); c(d, F, 'RAFFLE', 200, 120, 600); d.line([(70, 268), (530, 262)], fill=230, width=6); c(d, F, 'FRI 6PM', 335, 104, 600); c(d, F, '$2 a ticket', 440, 84, 600); c(d, F, '3 for $5', 520, 84, 600)
        d.arc([210, 590, 390, 720], 0, 360, fill=230, width=7); d.arc([330, 625, 372, 665], 0, 360, fill=230, width=6); d.line([(225, 690), (160, 740)], fill=230, width=16); d.ellipse([140, 725, 172, 757], outline=230, width=7)
    chalk((600, 800), raffle, 'raffle')
    def score(d, F):
        c(d, F, 'HOME', 60, 70, 500, x=125); c(d, F, 'AWAY', 60, 70, 500, x=375); d.line([(250, 20), (252, 780)], fill=235, width=5); d.line([(20, 105), (480, 102)], fill=235, width=5); a = b = 501
        for i, (p, q) in enumerate([(60, 45), (85, 100), (41, 26), (100, 81), (45, 60), (95, 59)]): a -= p; b -= q; c(d, F, str(a), 165+i*98, 78, 500, x=125+r.randint(-8, 8)); c(d, F, str(b), 168+i*98, 78, 500, x=375+r.randint(-8, 8)); d.line([(80, 172+i*98), (178, 160+i*98)], fill=190, width=5) if i < 5 else None; d.line([(330, 172+i*98), (424, 162+i*98)], fill=190, width=5) if i < 5 else None
    chalk((500, 800), score, 'score')
    def club(d, F): c(d, F, 'CLUB NIGHT', 90, 88, 500); c(d, F, 'WED 7.30', 180, 88, 500); d.line([(60, 235), (440, 230)], fill=220, width=5); c(d, F, 'Singles', 310, 70, 500); c(d, F, '501 straight', 385, 70, 500); c(d, F, '$5 in the tin', 460, 70, 500); c(d, F, '180s', 590, 90, 500); [d.line([(150+j*28, 650), (146+j*28, 730)], fill=235, width=7) for j in range(4)]; d.line([(130, 720), (260, 660)], fill=235, width=7); [d.line([(300+j*28, 650), (296+j*28, 730)], fill=235, width=7) for j in range(3)]
    chalk((500, 800), club, 'clubn')
    def menu(d, F):
        c(d, F, 'KITCHEN', 80, 110, 900); d.line([(120, 150), (780, 146)], fill=230, width=6)
        for i, (a, b) in enumerate([('Fish & chips', '24'), ('Lamb shank', '29'), ('Steak & cheese pie', '9'), ('Bowl of chips', '10'), ('Sunday roast', '26'), ('Pavlova', '12')]): d.text((90, 190+i*82), a, font=F('CaveatBrush-Regular.ttf', 74), fill=245); d.text((740, 190+i*82), b, font=F('CaveatBrush-Regular.ttf', 74), fill=245)
    chalk((900, 720), menu, 'menu')
    # wet blue dusk outside: sky, hills, a few lit windows and a street lamp, thrown out of focus
    for k in range(2):
        im = Image.new('RGB', (700, 620)); d = ImageDraw.Draw(im); 
        for y in range(620): t = y/620; d.line([(0, y), (700, y)], fill=(int(16+44*t), int(34+70*t), int(84+92*t)))
        q = [(0, 620)]+[(x, 400+36*math.sin(x/90+k*2)+16*math.sin(x/31)) for x in range(0, 701, 10)]+[(700, 620)]; d.polygon(q, fill=(10, 20, 38)); q = [(0, 620)]+[(x, 470+14*math.sin(x/50+k)) for x in range(0, 701, 10)]+[(700, 620)]; d.polygon(q, fill=(6, 12, 22))
        for hx in (120, 330, 520): hx += k*50; d.rectangle([hx, 415, hx+95, 480], fill=(9, 14, 24)); d.polygon([(hx-10, 418), (hx+48, 380), (hx+105, 418)], fill=(7, 10, 18)); d.rectangle([hx+18, 435, hx+36, 455], fill=(255, 186, 90)); d.rectangle([hx+56, 435, hx+74, 455], fill=(255, 170, 70))
        for x, y, s, cc in ((230+k*180, 300, 15, (255, 190, 110)), (600-k*330, 330, 12, (255, 200, 130)), (470, 500, 9, (255, 60, 40)), (440, 500, 9, (255, 60, 40))): d.ellipse([x-s, y-s, x+s, y+s], fill=cc)
        im = im.filter(ImageFilter.GaussianBlur(7)); p = os.path.join(TMP, 'dusk%d.png' % k); im.save(p); A['dusk%d' % k] = p
    def telly(im, d):
        for y in range(360): d.line([(0, y), (640, y)], fill=(34+y//9, 92+y//6, 40+y//12))
        d.rectangle([0, 0, 640, 90], fill=(60, 74, 96)); [d.rectangle([x, 40+r.randint(-14, 14), x+7, 92], fill=(r.randint(60, 220), r.randint(60, 200), r.randint(60, 220))) for x in range(0, 640, 9)]
        d.polygon([(250, 360), (390, 360), (350, 120), (290, 120)], fill=(190, 172, 120)); [d.ellipse([x-7, y-34, x+7, y+4], fill=c) for x, y, c in ((300, 250, (240, 240, 235)), (345, 170, (20, 20, 24)), (150, 200, (20, 20, 24)), (500, 220, (20, 20, 24)), (326, 140, (240, 240, 235)))]
        d.rectangle([0, 318, 640, 346], fill=(12, 14, 20)); d.rectangle([0, 318, 120, 346], fill=(226, 35, 42)); d.text((190, 332), 'NZ 214-3  (38.2)', font=F('BarlowCondensed-SemiBold.ttf', 26), fill=(240, 240, 240), anchor='lm')
    A['telly'] = crate_img((640, 360), telly, 'telly')
    def towel(im, d): d.rectangle([0, 0, 900, 260], fill=(18, 62, 38)); d.rectangle([0, 14, 900, 26], fill=(196, 160, 84)); d.rectangle([0, 234, 900, 246], fill=(196, 160, 84)); d.text((450, 130), 'THE KAURI ARMS', font=F('BebasNeue-Regular.ttf', 118), fill=(214, 186, 118), anchor='mm')
    A['towel'] = crate_img((900, 260), towel, 'towel')
    return A

def mats():
    simple('shell', '#6d5b45', .8, bump=.6); labels()
    wood('wd_dado', '#1b110a', '#4a3019', '#80592f', rough=(.2, .42), coat=.5, wear=.55, dirt=.6); wood('wd_bar', '#2d1b0c', '#754b22', '#b58446', rough=(.14, .34), coat=.8, wear=.7, dirt=.35, tone=.2); wood('wd_top', '#33200e', '#86592a', '#c08c4a', rough=(.1, .3), coat=1., wear=.6, dirt=.25, tone=.12); wood('wd_dark', '#130c07', '#372213', '#654526', rough=(.24, .45), coat=.4, wear=.9)
    wood('wd_beam', '#0f0a07', '#2b1d12', '#503820', rough=(.5, .75), coat=0., wear=.8, dirt=.6, rings=18, raw='#7a5a38'); wood('fr_dark', '#170e08', '#40281a', '#6b492b', rough=(.2, .4), coat=.6, wear=.5); wood('wd_table', '#26180c', '#664423', '#a1743f', rough=(.14, .38), coat=.7, wear=.9, dirt=.45, tone=.25); wood('wd_ceil', '#5d5440', '#8a7e60', '#a89c78', rough=(.5, .7), coat=0., wear=.3, dirt=.55, tone=.12)
    floor('fl_pub', '#140d08', '#3d2817', '#6d4c2c', (YB, 1.2), 1.1); paint('wl_green', '#2c5340', .42, .25, .5, .8, low=1.0); paint('wl_cream', '#b79f70', .6, .2, .6, .7)
    metal('brass', '#b8863b', .2); vinyl('vin_ox', '#4a0d0e'); vinyl('vin_green', '#10301f'); simple('blk_paint', '#0d0c0b', .45, bump=.5); simple('void', '#020202', 1., spec=0., bump=0.); metal('chrome', '#d8dadc', .08, '#5a5a5c', .2)

def wall(W, m, L, zt, holes=(), z0=0., th=.12):
    """wall in the x-z plane facing -y, x from 0 to L, with window holes (cx, cz, w, h)"""
    xs = sorted({0., L}|{c-w/2 for c, z, w, h in holes}|{c+w/2 for c, z, w, h in holes})
    for a, b in zip(xs, xs[1:]):
        hs = [q for q in holes if q[0]-q[2]/2 < (a+b)/2 < q[0]+q[2]/2]
        segs = [(z0, zt)] if not hs else [(z0, hs[0][1]-hs[0][3]/2), (hs[0][1]+hs[0][3]/2, zt)]
        for p, q in segs: W._put(m, [(a, 0, p), (b, 0, p), (b, 0, q), (a, 0, q)], [(0, -1, 0)]*4, [[0, 1, 2, 3]]); W.box('shell', (b-a, th, q-p), ((a+b)/2, .004+th/2, (p+q)/2), r=.001)      # a real thickness: the room can be lifted out as a model

def table(W, x, y, rz=0., r=.40, h=.75):
    with W.at(x, y, 0, rz):
        n = 5; w = 2*r/n
        W.lathe('wd_table', [(0, h-.034), (r-.012, h-.034), (r-.002, h-.028), (r, h-.018), (r-.002, h-.006), (r-.010, h), (0, h)], seg=56, grain=True); W.lathe('wd_dark', [(.0, h-.06), (.13, h-.06), (.15, h-.035)], seg=32)
        W.lathe('blk_paint', [(.045, .06), (.034, .09), (.030, .16), (.042, .20), (.030, .24), (.028, h-.16), (.045, h-.11), (.06, h-.06)], seg=28)
        for k in range(4): a = k*pi/2+.78; W.tube('blk_paint', [(.03*math.cos(a), .03*math.sin(a), .16), (.12*math.cos(a), .12*math.sin(a), .13), (.22*math.cos(a), .22*math.sin(a), .06), (.29*math.cos(a), .29*math.sin(a), .018)], [.022, .022, .018, .02], 10)

def candle(W, x, y, z):
    glass('gl_red', '#c8261a', .05, 1.45); emit('flame', kelvin(1900), 20., 60.); simple('wax', '#f2dfb8', .5, sss=.4)
    W.lathe('gl_red', [(0, 0), (.032, 0), (.036, .01), (.038, .06), (.034, .075), (.031, .075), (.034, .06), (.032, .012), (0, .010)], (x, y, z), seg=24); W.lathe('wax', [(.029, .012), (.029, .034), (0, .034)], (x, y, z), seg=16); W.lathe('flame', [(0, .036), (.005, .044), (.0045, .054), (0, .070)], (x, y, z), seg=10)
    light('POINT', W.M @ Vector((x, y, z+.075)), .55, kelvin(1950), .012, name='candle')

def build(view):
    MGRP.update(bulb='a', fest='a', shaft_warm='a', win_dusk0_png='b', telly='b')
    MGRP.update({'win_dusk0.png': 'b', 'win_dusk1.png': 'b'})
    W = World(11); mats(); A = art(); r = W.rs
    boards_floor(W, 'fl_pub', 0, X1, Y0, Y1, .128)
    W.box('shell', (X1+.24, Y1-Y0+.24, .26), (X1/2, (Y0+Y1)/2, -.175), r=.006)
    # ---- ceiling: cream boards between low hewn beams
    n = int((Y1-Y0)/.14); 
    for i in range(n): w = (Y1-Y0)/n; W.box('wd_ceil', (X1, w-.002, .02), (X1/2, Y0+(i+.5)*w, ZC+.01), r=.004)
    for i, x in enumerate((.55, 2.15, 3.75, 5.35, 6.95, 8.55, 10.15, 11.75)): W.beam('wd_beam', (Y1-Y0, .17, .22), (x, (Y0+Y1)/2, ZC-.10+W.jit(.008)), (0, 0, pi/2), .007)
    enamel('beam_gr', '#17352a', .4, '#8a6a42', 1.3, coat=.15); W.box('beam_gr', (X1, .24, .26), (X1/2, BARY+.12, ZC-.25), r=.034, seg=5); W.text('brass_pol' if metal('brass_pol', '#d09a45', .1, amt=.25) else '', 'KAURI ARMS HOTEL   EST 1893', .10, (3.05, BARY-.003, ZC-.25), font='Cinzel.ttf', ex=.003); W.beam('wd_beam', (X1, .18, .2), (X1/2, -3.1, ZC-.27), (0, 0, 0), .007)
    for x in (BAR0+.02, 5.35, 9.0): W.beam('wd_beam', (2.4, .16, .16), (x, BARY+.12, 1.2), (0, -pi/2, 0), .006, .016)
    for x, sg in ((BAR0+.02, 1), (5.35, 1), (5.35, -1), (9.0, -1)): W.beam('wd_beam', (.72, .09, .11), (x+sg*.25, BARY+.12, 2.13), (0, -sg*pi/4, 0), .004, .012)
    # ---- walls
    D = 1.08; win_b, win_s, win_e = (1.0, 1.56, .78, .92), (5.0, 1.65, 1.5, 1.05), (2.6, 1.6, 1.5, 1.1)
    with W.at(0, Y1, 0): wall(W, 'wl_green', X1, ZC, [win_b])
    with W.at(X1, Y0, 0, pi): wall(W, 'wl_green', X1, ZC, [(X1-4.9, win_s[1], win_s[2], win_s[3]), (X1-8.6, win_s[1], win_s[2], win_s[3])])
    with W.at(0, Y0, 0, pi/2): wall(W, 'wl_green', Y1-Y0, ZC); panel_run(W, 0, Y1-Y0, 0, D, y=-.012); W.box('wd_dado', (Y1-Y0, .03, .07), ((Y1-Y0)/2, -.014, 2.02), r=.01, seg=3); W.box('wd_dado', (Y1-Y0, .05, .02), ((Y1-Y0)/2, -.024, 2.062), r=.006, seg=3)
    with W.at(X1, Y1, 0, -pi/2): wall(W, 'wl_green', Y1-Y0, ZC, [(Y1-.35, 1.62, 1.5, 1.1)]); panel_run(W, 0, Y1-Y0, 0, D, y=-.012)
    with W.at(0, Y1, 0): panel_run(W, 0, 1.9, 0, D, y=-.012); panel_run(W, 9.2, X1, 0, D, y=-.012)
    with W.at(X1, Y0, 0, pi): panel_run(W, 0, X1, 0, D, y=-.012)
    with W.at(win_b[0], Y1, win_b[1]): window(W, win_b[2], win_b[3], 3, 2, 'wd_dado', A['dusk0'])
    for i, x in enumerate((4.9, 8.6)):
        with W.at(x, Y0, win_s[1], pi): window(W, win_s[2], win_s[3], 3, 2, 'wd_dado', A['dusk%d' % (i % 2)])
    with W.at(X1, .35, 1.62, -pi/2): window(W, 1.5, 1.1, 3, 2, 'wd_dado', A['dusk1'])
    blue = (.30, .52, 1.); light('AREA', (win_b[0], Y1-.05, win_b[1]), 9, blue, .8, (win_b[0], 0, .6), size_y=.9, name='winb', grp='b')
    for x in (4.9, 8.6): light('AREA', (x, Y0+.05, 1.65), 16, blue, 1.4, (x, 0, .3), size_y=1., name='wins', grp='b')
    light('AREA', (X1-.05, .35, 1.62), 26, blue, 1.4, (4, -.5, .8), size_y=1., name='wine', grp='b')
    # ---- the board: scuffed cabinet, doors folded back on the wall, brass picture lamp
    simple('cab_in', '#15110e', .7, bump=.6, var=.5); wood('wd_cab', '#28130a', '#6a3a19', '#9c6230', rough=(.22, .5), coat=.4, wear=1.1, dirt=.5)
    with W.at(.012, YB, 1.73, pi/2):
        cw, ch, cd = .60, .66, .095
        W.box('cab_in', (cw, .012, ch), (0, -.012, 0), r=.002)
        for sx in (-1, 1): W.box('wd_cab', (.024, cd, ch+.048), (sx*(cw/2+.012), -cd/2, 0), r=.004, seg=3)
        for sz in (-1, 1): W.box('wd_cab', (cw, cd, .024), (0, -cd/2, sz*(ch/2+.012)), r=.004, seg=3)
        with W.at(0, -.062, 0): dartboard(W, .4)
        for sx in (-1, 1):
            with W.at(sx*(cw/2+.030), -.050, 0, sx*W.rs.uniform(.03, .07)):
                dx = sx*.158
                for a, b, c, d in ((.316, .022, .05, ch/2-.0), (.316, .022, .05, -ch/2+.0)): W.box('wd_cab', (.316, .022, .05), (dx, -.011, d), r=.004, seg=3)
                for ex in (-1, 1): W.box('wd_cab', (.045, .022, ch), (dx+ex*.136, -.0115, 0), r=.004, seg=3)
                W.pic(image('im_score' if sx > 0 else 'im_clubn', A['score' if sx > 0 else 'clubn'], .85), .232, ch-.05, (dx, -.008, 0))
                for z in (-.22, .22): W.box('brass', (.018, .006, .06), (-sx*.012, -.018, z), r=.002)
        W.box('wd_cab', (.5, .05, .016), (.52, -.075, -ch/2-.075), r=.004); W.box('foam_chalk' if False else 'mount_w', (.03, .012, .012), (.45, -.078, -ch/2-.060), (0, 0, .3), r=.004) if simple('mount_w', '#e9e6dc', .9) else 0
        with W.at(0, -.012, ch/2+.10): pic_lamp(W, .44, 26)
        dart(W, (.03, -.066, .11), (.10, 1, -.12)); dart(W, (-.012, -.066, .098), (-.05, 1, -.09)); dart(W, (.012, -.066, -.166), (.02, 1, -.1))
    # small brass sconce-lit frames along the board wall and corner
    PH = lambda n: TEX(n) if os.path.exists(TEX(n)) else A['menu']
    def hang(m, w, h, x, z, **k):
        with W.at(x, -.0, z): frame_pic(W, image('ph_'+m, PH(m+'.jpg'), .55), w, h, **k)
    with W.at(.012, 0, 0, pi/2): hang('team', .56, .38, 1.76, 1.70, fw=.045); hang('fish', .24, .30, 1.05, 1.62); hang('scrum', .26, .18, 2.32, 1.62); hang('boat', .30, .22, -2.05, 1.72, tilt=.01); hang('lake', .4, .28, -2.9, 1.7)
    # telly on a bracket: the cricket, the one cold light in the corner
    m = image('telly', A['telly'], 0., 5.5)
    for tx, ty, rz in ((.24, 2.92, pi/2-.18), (X1-.42, 2.95, -pi/4-.2)):
        with W.at(tx, ty, 2.44 if tx < 1 else 2.14, rz, .12, 0, .78): W.box('blk_paint', (.74, .05, .44), (0, .03, 0), r=.008, seg=3); W.pic(m, .70, .395, (0, .003, .006)); W.tube('blk_paint', [(0, .05, 0), (0, .30, .06)], .022, 10); light('AREA', W.M @ Vector((0, -.02, 0)), 7, (.55, .85, 1.), .68, W.M @ Vector((0, -2, 0)), size_y=.38, name='tv', grp='b')
    # corner: high round table, stools, pint, fern above
    with W.at(.62, 1.30, 0, .3): W.lathe('wd_table', [(0, 1.0), (.27, 1.0), (.285, 1.01), (.285, 1.026), (.275, 1.036), (0, 1.036)], seg=48, grain=True); W.lathe('blk_paint', [(.21, 0), (.215, .012), (.16, .03), (.04, .05), (.032, .1), (.030, .9), (.05, .97), (.14, 1.0)], seg=40)
    bar_stool(W, .84, .60, .4); bar_stool(W, 1.12, 1.62, 1.1)
    coaster(W, .56, 1.20, 1.036); pint(W, .56, 1.20, 1.039, .55, 'beer_ale'); coaster(W, .75, 1.42, 1.036); pint(W, .75, 1.42, 1.039, .82, 'beer_lager'); candle(W, .50, 1.40, 1.036)
    simple('jug', '#d8d2c2', .22, coat=.6); simple('poh', '#b3121a', .7, bump=0.); leaf('gleaf', '#1f3d22', '#48603a'); W.lathe('jug', [(0, 0), (.036, 0), (.05, .03), (.048, .07), (.034, .11), (.04, .135), (.037, .135), (.031, .11), (0, .10)], (.72, 1.18, 1.036), seg=28)   # pohutukawa in a milk jug: it is December
    for i in range(11):
        a, b = r.uniform(0, 6.28), r.uniform(.25, 1.1); e = Vector((.72+math.cos(a)*.11*b, 1.18+math.sin(a)*.11*b, 1.036+.17+.10*(1-b*.6))); W.tube('gleaf', [(.72, 1.18, 1.14), (.72+math.cos(a)*.04*b, 1.18+math.sin(a)*.04*b, 1.19), e[:]], .0018, 5)
        for k in range(5): q = r.uniform(0, 6.28); d = Vector((math.cos(q), math.sin(q), r.uniform(-.5, .1)))*.045; c0 = e-Vector((0, 0, .015)); t = d.cross(Vector((0, 0, 1))).normalized()*.012; W._put('gleaf', [c0[:], (c0+d*.5+t)[:], (c0+d)[:], (c0+d*.5-t)[:]], [(0, 0, 1)]*4, [[0, 1, 2, 3]], rnd=r.random())
        for k in range(46): d = Vector((r.gauss(0, 1), r.gauss(0, 1), abs(r.gauss(0, 1))+.35)).normalized()*r.uniform(.024, .036); W.tube('poh', [e[:], (e+d)[:]], [.0009, .0006], 3, cap=False)
    W.tube('brass', [(.36, 1.78, 2.36), (.36, 1.78, 2.05)], .003, 6); fern(W, .36, 1.78, 1.80, 34, .46, droop=1.25)
    for a in range(3): W.tube('brass', [(.36, 1.78, 2.10), (.36+.085*math.cos(a*2.1), 1.78+.085*math.sin(a*2.1), 1.94)], .0018, 5)
    # ---- the bar
    BL = BAR1-BAR0; cx = (BAR0+BAR1)/2; H = 1.06
    with W.at(BAR0, BARY+.02, 0):
        n = 8; pw = BL/n; W.box('wd_dark', (BL, .03, H-.05), (BL/2, .03, (H-.05)/2), r=.003); W.box('wd_dark', (BL+.03, .06, .15), (BL/2, -.01, .075), r=.01, seg=3); W.box('wd_bar', (BL, .036, .09), (BL/2, 0, H-.09), r=.008, seg=3)
        for i in range(n+1): W.box('wd_bar', (.10, .04, H-.2), (min(max(i*pw, .05), BL-.05), -.002, H/2+.02), r=.008, seg=3)
        for i in range(n):
            q0, q1 = i*pw+.055, (i+1)*pw-.055; nb = 6; bw = (q1-q0)/nb
            for j in range(nb): W.box('wd_bar', (bw-.0015, .014, H-.24), (q0+(j+.5)*bw, .014, H/2+.02), r=.004, grain='z')
            W.box('wd_bar', (q1-q0, .02, .016), ((q0+q1)/2, .002, .165), r=.007); W.box('wd_bar', (q1-q0, .02, .016), ((q0+q1)/2, .002, H-.142), r=.007)
        # top: three long planks with a round nose and a brass rail
        for j, (yy, ww) in enumerate(((-.12, .22), (.095, .205), (.30, .205))): W.box('wd_top', (BL+.12, ww, .045), (BL/2, yy, H-.022), r=.018 if j == 0 else .003, seg=4)
        W.tube('brass', [(0+.05, -.16, .20), (BL-.05, -.16, .20)], .022, 14)
        for i in range(n+1): x = min(max(i*pw, .1), BL-.1); W.tube('brass', [(x, -.02, .20), (x, -.16, .20)], .012, 10); W.lathe('brass', [(.034, 0), (.034, .008), (.02, .014), (0, .016)], (x, -.022, .20), (pi/2, 0, 0), 20); W.lathe('brass', [(.028, -.016), (.03, 0), (.028, .016)], (x, -.16, .20), (0, pi/2, 0), 18)
        with W.at(0, .3, 0, -pi/2): panel_run(W, -.32, .32, 0, H-.05, 'wd_bar', cap=False)
        W.box('wd_dark', (.03, .7, H-.05), (-.0, .3, (H-.05)/2), r=.004)
    top = H+.001
    # taps on a brass bridge, towels, glasses, jars
    for bx in (3.15, 6.35):
        W.box('brass', (.62, .10, .006), (bx, BARY+.10, top+.003), r=.002); 
        for i, (t, b) in enumerate((('KA', '#0d3b22'), ('T', '#8f1a18'), ('RS', '#14233f'), ('KA', '#c08a2a'))): beer_tap(W, bx-.24+i*.16, BARY+.14, top+.005, b, W.jit(.03), t)
        W.box('chrome', (.62, .13, .014), (bx, BARY-.02, top+.008), r=.005)
        for k in range(15): W.box('blk_paint', (.026, .11, .003), (bx-.28+k*.04, BARY-.02, top+.0155), r=.001)
        pint(W, bx-.10, BARY-.03, top+.017, .9, 'beer_lager'); pint(W, bx+.10, BARY-.02, top+.017, .92, 'beer_stout')
    im = image('im_towel', A['towel'], .95, bump=.3)
    for x in (2.25, 4.55, 7.6): W.grid(im, lambda u, v: (x-.29+.58*u, BARY-.10+.17*v, top+.003+.0015*math.sin(u*31+x)), 24, 6, uv=True)
    for i in range(12): x = 4.95+(i % 4)*.082; y = BARY+.17+(i//4)*.08; pint(W, x, y, top, 0, foam=False)
    for x, f, b in ((2.72, .5, 'beer_ale'), (4.18, .35, 'beer_lager'), (5.75, .75, 'beer_ale'), (7.15, .6, 'beer_stout'), (8.1, .4, 'beer_ale')): coaster(W, x, BARY-.10, top); pint(W, x, BARY-.10, top+.002, f, b)
    glass('gl_jar', '#eaf5ee', .02, 1.47); W.lathe('gl_jar', [(0, 0), (.07, 0), (.075, .01), (.075, .19), (.055, .22), (.055, .24), (.052, .24), (.052, .22), (.071, .19), (.071, .012), (0, .010)], (1.88, BARY+.26, top), seg=32); W.lathe('brass', [(.058, .235), (.058, .262), (0, .266)], (1.88, BARY+.26, top), seg=32); simple('coin', '#b98d3c', .3, .9)
    for i in range(60): W.lathe('coin', [(0, .0), (.012, 0), (.012, .002), (0, .002)], (1.88+W.jit(.045), BARY+.26+W.jit(.045), top+.013+r.random()*.07), (W.jit(1), W.jit(1), 0), 10)
    W.box('blk_paint', (.34, .30, .16), (5.62, 2.36, top+.08), r=.015, seg=3); emit('till', (.35, .7, 1.), 1.2); W.pic('till', .20, .11, (5.62, 2.205, top+.24), (-.3, 0, 0)); W.box('blk_paint', (.23, .02, .14), (5.62, 2.217, top+.24), (-.3, 0, 0), r=.006)
    # back bar: base, uprights, shelves, backlit frosted panel
    by = Y1-.30; bx0, bx1 = 1.95, 8.9; nb = 6; bw = (bx1-bx0)/nb
    if 'backlit' not in MATS:
        m = Mat('backlit'); z = m.xyz(m.pos(), 2); x = m.xyz(m.pos(), 0); f = m.math('FRACT', m.math('DIVIDE', m.math('SUBTRACT', z, .985), .31)); k = m.rng(m.math('POWER', f, 2.6), 0., 1., .07, 1.7); k = m.math('MULTIPLY', k, m.rng(m.noise(m.pos(), 1.1, 3.), .3, .7, .6, 1.2))
        e = m.t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (1., .43, .10, 1); m._set(e.inputs[1], m.math('MULTIPLY', k, .62)); m.surf(e.outputs[0]); MATS['backlit'] = m.m
    W.box('wd_dark', (bx1-bx0+.1, .46, .92), ((bx0+bx1)/2, Y1-.23, .46), r=.01); W.box('wd_bar', (bx1-bx0+.16, .5, .035), ((bx0+bx1)/2, Y1-.25, .938), r=.012, seg=3); W.pic('backlit', bx1-bx0, 1.26, ((bx0+bx1)/2, Y1-.03, 1.60))
    for i in range(nb+1): W.box('wd_bar', (.05, .27, 1.34), (bx0+i*bw, Y1-.145, 1.62), r=.007, seg=3)
    W.box('wd_bar', (bx1-bx0+.2, .33, .12), ((bx0+bx1)/2, Y1-.165, 2.33), r=.012, seg=3); W.box('wd_bar', (bx1-bx0+.3, .38, .035), ((bx0+bx1)/2, Y1-.19, 2.405), r=.014, seg=3)
    W.text('brass_pol' if metal('brass_pol', '#d09a45', .1, amt=.25) else '', 'THE  KAURI  ARMS', .088, ((bx0+bx1)/2, Y1-.334, 2.33), font='Cinzel.ttf', ex=.004)
    for z in (1.27, 1.58, 1.89):
        for i in range(nb): W.box('wd_bar', (bw-.05, .22, .022), (bx0+(i+.5)*bw, Y1-.135, z), r=.005)
    for lv, z in enumerate((.957, 1.282, 1.592, 1.902)):
        for i in range(nb):
            x = bx0+i*bw+.085; run = 0
            while x < bx0+(i+1)*bw-.08:
                if run <= 0: k = r.choice(list(BOT)); mm = r.choice(['bt_amber', 'bt_amber', 'bt_amber', 'bt_green', 'bt_clear', 'bt_clear', 'bt_brown', 'bt_blue']); lb = r.choice(['lab_%d' % q for q in range(8)]*2+['lb_cream', 'lb_black', 'lb_green']); run = r.choice([1, 1, 2, 2, 3])
                gap = (lv, i) in ((1, 1), (2, 4), (3, 2)) and .35 < (x-bx0-i*bw)/bw < .75
                if not gap and r.random() > .05: bottle(W, x, Y1-.15+W.jit(.03), z, k, mm, lb, min(.93, r.uniform(.78, 1.02)*(1. if k not in ('tall', 'wine') else .84)))
                x += .108 if k == 'squat' else .086; x += abs(W.jit(.012)); run -= 1
    with W.at(0, 2.94, 0, pi/2):       # the shelves wrap round the corner on to the board wall
        cw = 1.16; W.box('wd_dark', (cw, .40, .92), (0, -.20, .46), r=.01); W.box('wd_bar', (cw+.04, .44, .035), (0, -.22, .938), r=.012, seg=3); W.pic('backlit', cw, 1.16, (0, -.03, 1.55)); W.box('wd_bar', (cw+.08, .32, .09), (0, -.16, 2.17), r=.012, seg=3)
        for sx in (-1, 0, 1): W.box('wd_bar', (.045, .26, 1.24), (sx*(cw/2-.022), -.145, 1.57), r=.007, seg=3)
        for z in (1.27, 1.58, 1.89): W.box('wd_bar', (cw-.05, .21, .022), (0, -.135, z), r=.005)
        for z in (.957, 1.282, 1.592, 1.902):
            x = -cw/2+.09
            while x < cw/2-.07:
                if abs(x) > .06 and r.random() > .08: bottle(W, x, -.15+W.jit(.03), z, r.choice(['whisky', 'gin', 'wine', 'squat', 'flask']), r.choice(['bt_amber', 'bt_green', 'bt_clear', 'bt_brown', 'bt_blue']), 'lab_%d' % r.randrange(8), r.uniform(.74, .9))
                x += r.uniform(.082, .115)
    # things that are not bottles, in the gaps: a cup, a stack of tumblers, a little framed print; a painted mirror sign
    from room_club import cup
    metal('silver', '#e4e2dc', .10, '#6b5f4c', .4); cup(W, bx0+1.55*bw, Y1-.15, 1.282, .62); [W.lathe('gl_clear', [(0, 0), (.032, 0), (.036, .085), (.034, .085), (.030, .006), (0, .006)], (bx0+(4.45+.09*q)*bw, Y1-.15, 1.592+.03*t), seg=24) for q in range(3) for t in range(3)]
    with W.at(bx0+2.55*bw, Y1-.10, 2.02, 0, -.12): frame_pic(W, image('ph_boat', PH('boat.jpg'), .55), .17, .125, fw=.016, mount=.012, tilt=0)
    till(W, 2.15, Y1-.30, .957, .12); till_ = 0
    # ---- craft clues: a maker's plate on the kickboard, a beer mat someone dropped
    with W.at(BAR0+.62, BARY-.022, .078): plate(W, 'THE KAURI ARMS', 'SCALE 1:12', .25, .078)
    coaster(W, 1.72, YB-.92, .0012)
    # pendants over the bar and the tables
    hz = view in ('walk', 'oche', 'card')
    for x in (2.55, 4.15, 5.95, 7.75): pendant(W, x, BARY-.02, ZC-.36, 1.86, 95, .15, haze=hz, drop=.8)
    da = .34 if view == 'walk' else 0.      # table one sits at the aisle for the walk
    TB = [(4.55, -2.30+da, .2), (6.85, -2.45, 1.0), (9.0, -2.4, .5)]
    for i, (x, y, a) in enumerate(TB): pendant(W, x, y, ZC-.02, 1.80, 105, .17, 'enamel_green', haze=hz, drop=1.02)
    pendant(W, 3.1, YB+.35, ZC-.02, 2.16, 130, .17, haze=hz, drop=1.4)          # over the oche
    # festoon bulbs swagged between the beams on the table side
    simple('flex', '#1a1512', .8); emit('fest', kelvin(2700), 30., 26.)
    for y0, a, b, m in ((-3.1, 1.2, 12.0, 27), (.72, 6.2, 12.0, 14)):
        P = [(a+(b-a)*i/m, y0, 2.30-.10*abs(math.sin(i*pi/4.5))) for i in range(m+1)]; W.tube('flex', P, .004, 6)
        for p in P: W.lathe('flex', [(.010, .0), (.012, -.03), (.0, -.03)][::-1], p, seg=10); W.lathe('fest', [(0, -.078), (.014, -.072), (.020, -.056), (.012, -.034), (.008, -.028)], p, seg=14)
    # ---- tables, chairs, pints, coasters
    for i, (x, y, a) in enumerate(TB):
        table(W, x, y, a); candle(W, x+.02, y+.03, .75)
        for k in range(3+i % 2): t = a+k*2.1+.4; q = (x+.25*math.cos(t), y+.25*math.sin(t)); coaster(W, q[0], q[1], .75); pint(W, q[0]+W.jit(.006), q[1], .753, r.uniform(.3, .8), r.choice(['beer_ale', 'beer_lager', 'beer_stout']))
        coaster(W, x-.1, y-.08, .752)
    chairs = [(3.86, -2.36, pi/2+.1), (5.22, -2.22, -pi/2+.1), (4.62, -3.02, pi-.1), (6.15, -2.5, pi/2), (7.55, -2.38, -pi/2), (6.9, -3.18, pi+.1), (8.3, -2.35, pi/2+.25), (9.75, -2.5, -pi/2-.3), (6.98, -1.70, .2)]
    for x, y, a in chairs: pub_chair(W, x, y+(da if x < 5.6 else 0), a)
    cloth('hivis', '#c4420b', '#8e2f06', sc=900., sheen=.2); simple('tape', '#c9ccd0', .3, .6, bump=.2); cloth('denim', '#1c2a42', '#101a2c'); cloth('wool', '#4a4538', '#26241e')
    drape(W, 'hivis', 8.03, -2.28, .915, .46, .40, .46, pi/2+.25, tape='tape'); drape(W, 'denim', 7.04, -1.43, .915, .46, .34, .5, .2); drape(W, 'wool', 8.05, BARY-.47, .775, .30, .22, .30, .5)
    # stools at the bar
    for x, a in ((2.02, .3), (2.72, 0), (3.62, .5), (4.42, 0), (5.35, .1), (6.0, .4), (7.1, 0), (8.05, .7)): bar_stool(W, x, BARY-.46+W.jit(.05), a)
    # wall bench under the side windows
    for i in range(6): x = 3.3+i*1.06; W.grid('vin_ox', lambda u, v: (x+1.05*(u-.5), Y0+.06+.42*v, .47-.02*abs(2*u-1)**6*1.6-.035*(abs(2*v-1)**6)-.012*math.exp(-((u-.5)**2+(v-.5)**2)*60)), 24, 14); W.grid('vin_ox', lambda u, v: (x+1.05*(u-.5), Y0+.11+.05*(1-abs(2*u-1)**6)-.03*v, .47+.42*v-.02*abs(2*v-1)**8), 24, 14, True)
    W.box('wd_dado', (6.4, .42, .40), (5.95, Y0+.25, .21), r=.01)
    # pool table corner with its own low lamp
    pool_table(W, 11.05, -2.75, 0.); enamel('enamel_green', '#0d2b1c')
    for d in (-.5, .5): pendant(W, 11.05+d, -2.75, ZC-.02, 1.62, 90, .19, haze=hz, drop=.78)
    for i in range(4): W.tube('wd_cue' , [(X1-.06, 1.75+i*.09, .5), (X1-.05, 1.75+i*.09, 1.9)], [.014, .006], 10)
    W.box('wd_dado', (.05, .5, .06), (X1-.05, 1.89, 1.5), r=.01); W.box('wd_dado', (.07, .5, .05), (X1-.05, 1.89, .5), r=.01)
    # chalkboards and pictures
    def cb(k, w, h):
        W.pic(image('im_'+k, A[k], .85), w, h, (0, -.012, 0))
        for sx in (-1, 1): W.box('wd_dark', (.035, .024, h+.07), (sx*(w/2+.017), -.012, 0), r=.005, seg=3)
        for sz in (-1, 1): W.box('wd_dark', (w, .024, .035), (0, -.012, sz*(h/2+.017)), r=.005, seg=3)
    with W.at(BAR0+.05, BARY+.03, 1.60, 0, 0, .025): cb('raffle', .39, .52)
    with W.at(X1-.012, -1.55, 1.62, -pi/2): cb('menu', .95, .76)
    with W.at(0, Y0+.012, 0, pi): hang('team', .52, .36, -3.45, 1.72); hang('boat', .34, .25, -6.75, 1.86); hang('fish', .26, .33, -6.75, 1.42); hang('scrum', .44, .30, -10.2, 1.72); hang('lake', .34, .24, -2.35, 1.72)
    with W.at(X1-.012, 0, 0, -pi/2): hang('team', .7, .48, 2.35, 1.66); hang('scrum', .4, .28, 3.2, 1.75)
    # oche: worn red line
    q = Mat('oche'); n = q.noise(q.pos(), 55., 6., .7); n2 = q.noise(q.scale(q.pos(), (3., 40., 1.)), 1., 5., .7); k = q.rng(q.math('ADD', q.math('MULTIPLY', n, .55), q.math('MULTIPLY', n2, .5)), .42, .50); p = q.pbr(Base_Color=q.mix(n, lin('#c3161c'), lin('#7c0d10')), Roughness=.42, Normal=q.bump(n, .0008, .5)); t = q.t.nodes.new('ShaderNodeBsdfTransparent'); mx = q.t.nodes.new('ShaderNodeMixShader'); q._set(mx.inputs[0], q.math('SUBTRACT', 1., q.math('MULTIPLY', q.math('SUBTRACT', 1., k), 1.))); q.t.links.new(t.outputs[0], mx.inputs[2]); q.t.links.new(p.outputs[0], mx.inputs[1]); q._set(mx.inputs[0], q.math('SUBTRACT', 1., q.rng(q.math('ADD', q.math('MULTIPLY', n, .55), q.math('MULTIPLY', n2, .5)), .40, .47))); q.surf(mx.outputs[0]); MATS['oche'] = q.m
    W._put('oche', [(OCHE, YB-.62, .0022), (OCHE+.05, YB-.62, .0022), (OCHE+.05, YB+.62, .0022), (OCHE, YB+.62, .0022)], [(0, 0, 1)]*4, [[0, 1, 2, 3]])
    W.build()
    # ---- people
    people(view)
    # ---- light for the figure at the oche: warm key high from the bar side, blue rim from the far window side, all soft
    fx = Vector((OCHE+.18, YB, 1.35)); keyp = Vector((1.15, YB+1.25, 2.38)); rimp = Vector((4.1, YB-1.35, 2.25)); rim2 = Vector((3.9, YB+1.3, 2.2)); fillp = Vector((.35, YB-1.3, 1.4))
    if view in ('pane', 'fig', 'env', 'white'):
        light('AREA', keyp, 30, kelvin(2900), .45, fx, name='key'); light('AREA', rimp, 58, (.42, .62, 1.), .5, fx, name='rim'); light('AREA', rim2, 30, kelvin(2300), .4, fx, name='rim2'); light('AREA', fillp, 3.5, kelvin(3300), 1.2, fx, name='fill')
    light('AREA', (6, -.6, 2.5), 38, kelvin(3300), 5., (6, -.6, 0), size_y=3., name='room', glossy=False, grp='a')   # lamp light bounced off the cream ceiling
    pc = Vector((OCHE+.18-3.5*math.cos(PY), YB-3.5*math.sin(PY), 1.27)); fw = (Vector((fx.x, fx.y, 1.27))-pc).normalized(); rt = fw.cross(Vector((0, 0, 1)))
    ps = lambda p: [round(float(v), 3) for v in (lambda d: (d.dot(rt), d.z, -d.dot(fw)))((p-fx).normalized())]
    # light linking: the board and the bottles get their own light without lifting the room
    link_to(light('AREA', (1.1, YB-.5, 2.35), 26, kelvin(3600), .25, (0, YB, 1.70), name='boardkey', grp='a'), ('sis_', 'bd_', 'dt_', 'fl_r', 'fl_b'), 'lk_board'); link_to(light('AREA', (5.4, 2.35, 2.3), 60, kelvin(3300), 6., (5.4, Y1-.1, 1.5), size_y=.12, name='bottles', grp='rest'), ('bt_', 'lb_', 'cap_', 'sp_'), 'lk_bottles')
    J = dict(envGain=1.15, key=dict(dir=ps(keyp), color='#ffc98a', intensity=2.6), rim=dict(dir=ps(rimp), color='#8fb6ff', intensity=1.9), rim2=dict(dir=ps(rim2), color='#ffab5c', intensity=1.1), fill=dict(dir=ps(fillp), color='#ffdcb4', intensity=.35), shadow=dict(color='#0a0503', opacity=.62), exposure=1.0, haze=dict(color='#3a2614', amount=.10))
    cams = dict(walk=dict(loc=(9.3, YB-1.2, 1.16), look=(0, YB+1.87, 0), vfov=65.5, pitch=3., shift=(0, -.065), focus=5.6, fstop=2., clip=.25),
        oche=dict(loc=(2.0, YB-5.2, 1.44), look=(1.08, 3.6, 0), vfov=54, shift=(0, -.07), focus=5.4, fstop=4., clip=1.45),
        pane=dict(loc=tuple(pc), look=tuple(fx), vfov=20.9, focus=3.5, fstop=1.7, clip=1.2),
        card=dict(loc=(9.75, -3.95, 1.66), look=(.4, .75, 0), vfov=40, shift=(0, -.02), focus=5., fstop=4.), env=dict(loc=(OCHE+.18, YB, 1.42), look=tuple(fx+fw*5)))
    J['camera'] = {k: dict(height=v['loc'][2], vfov=v.get('vfov'), lensEq=round(12/math.tan(math.radians(v['vfov'])/2)) if v.get('vfov') else None, shiftY=v.get('shift', (0, 0))[1], pitch=v.get('pitch', 0)) for k, v in cams.items()}
    J['floor'] = dict(y=0., player=[round(OCHE+.18, 3), YB], toPane=3.5); J['palette'] = 'walnut, bottle green, amber'
    return dict(cams=cams, json=J, exposure=.75, veil=(.007, .0052, .0038), glow=.10, fig=dict(loc=(OCHE+.18, YB, 0), yaw=-pi/2), world=(.012, .014, .022))

def people(view):
    """yaw 0 looks at -y (away from the bar); + turns towards +x. In the walk picture the lens is at x 9.3 looking to -x."""
    S = lambda k, x, y, yaw, **q: figure(k, (x, y, 0), yaw, **q); H = pi/2
    pn = view in ('pane', 'fig', 'env', 'white'); elbow = dict(A=dict(R=(.25, .75, -.55)), F=dict(R=(-.35, .55, .75))); barL = dict(A=dict(L=(.75, .1, -.45), R=(.25, .55, -.7)), F=dict(L=(.5, .55, .35), R=(-.3, .9, .3))); barR = dict(A=dict(R=(.75, .1, -.45), L=(.25, .55, -.7)), F=dict(R=(.5, .55, .35), L=(-.3, .9, .3)))
    cheer = dict(A=dict(R=(.35, .45, .55), L=(.3, .3, -.8)), F=dict(R=(.05, .35, .95), L=(-.3, .8, .3))); stand = dict(A=dict(R=(.25, .45, -.75), L=(.28, .1, -.95)), F=dict(R=(-.35, .85, .45), L=(.05, .3, -.9))); w = W2 = World(77); hold = []
    def cup(f, k='R', m='beer_ale'):      # a glass in the hand
        p = f[2][k]; pint(W2, p.x, p.y, p.z-.075, .6, m)
    S('taroha', 3.55, 2.70, -.35, height=1.64, look=-.35, arms=dict(F=dict(R=(-.3, .9, .25), L=(-.2, .9, .1)))); S('tgraham', 5.75, 2.72, .1, look=-.4, arms=dict(F=dict(R=(-.3, .9, .25), L=(-.2, .9, .1))))
    if not pn:
        # two mates turned to each other at the bar, one at the high table watching the board, two standing behind them
        cup(S('tgaz', 2.45, BARY-.52, 1.05, pose='stool', seat=.74, look=-.25, arms=dict(A=barL['A'], F=dict(L=(.5, .55, .35), R=(-.35, .55, .75))))); S('tpita', 3.42, BARY-.55, -.95, pose='stool', seat=.74, look=.25, arms=barR); cup(S('tmatt', .84, .60, -.62, pose='stool', seat=.74, look=.1, arms=elbow), 'R', 'beer_lager')
        cup(S('tfallon', 1.18, 1.72, -.35, pose='stool', seat=.74, look=.35, height=1.62, arms=elbow), 'R', 'beer_lager')
    if view != 'oche':
        if not pn: S('tbigmal', 7.05, BARY-.45, 1.2, pose='stool', seat=.74, look=-.3, arms=barL)
        S('trangi', 7.95, BARY-.50, -1.2, pose='stool', seat=.74, look=.2, height=1.68, arms=barR)
        da = .34 if view == 'walk' else 0.; S('tshazza', 3.90, -2.36+da, H+.1, pose='sit', look=-.3, height=1.62); S('ttane', 5.18, -2.22+da, -H+.1, pose='sit', look=.2, arms=elbow)
        S('tscott', 6.2, -2.5, H, pose='sit', look=.3); S('tpriya', 7.5, -2.38, -H, pose='sit', height=1.6, look=-.2); S('tcody', 6.9, -3.12, pi, pose='sit', look=.25)
        if pn: S('tmaree', 9.9, .55, H+.9, height=1.64, look=.3); S('tfallon', 10.35, 1.05, -.6, look=.2, height=1.64)
    if view in ('walk', 'card'):
        S('tmaree', 4.42, BARY-.42, pi-.5, pose='stool', seat=.74, look=-.5, height=1.66); cup(S('tblair', 5.35, BARY-.75, -.35, look=-.4, arms=stand)) if view == 'card' else 0; S('thone', 4.62, -3.0+(.34 if view == 'walk' else 0), pi, pose='sit', look=-.3, arms=elbow); cup(S('ttama', 2.35, -2.75, .75+H*.2, look=.3, arms=stand), 'R', 'beer_lager'); S('tdave', 1.55, -2.45, H+.5, look=-.2, arms=stand)
    if view == 'walk':      # the aisle: people turn to the player coming in; one pair of shoulders close to the lens each side
        S('tkane', 7.02, YB-1.42, .5, look=-.6, arms=cheer); S('tjonny', 6.55, YB+1.02, pi-.7, look=.6, arms=stand); S('tjosh', 3.35, -1.95, .9, look=-.4, arms=cheer); S('tkayden', 2.75, -1.62, 1.25, look=.2, arms=stand)
    W2.build()

def foreground(W, view):
    """Close to the lens, out of focus. Local frame: x right, y into the room, origin under the camera"""
    sg = 1 if view == 'walk' else -1; x, y = sg*.52, 1.05
    W.lathe('wd_table', [(0, .95), (.33, .95), (.345, .962), (.345, .985), (.333, 1.0), (0, 1.0)], (x, y, 0), seg=64, grain=True); coaster(W, x-sg*.10, y-.02, 1.0); pint(W, x-sg*.10, y-.02, 1.002, .55, 'beer_ale'); candle(W, x+sg*.10, y+.09, 1.0); pint(W, x+sg*.04, y-.17, 1.0, .12, 'beer_lager')
