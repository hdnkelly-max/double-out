# Players Championship floor, Wigan: bright cool sports hall, two facing rows of numbered boards, no crowd. Aisle along y, x=0.
import venues_c_palace as P
from venues_c_palace import *
HX = 12.; HZ = 6.4; Y0 = -40.; Y1 = 34.; WX = 5.3; BAY = 3.05
cool = (.86, .93, 1)
P.TH.update(burst=[(10, 60, 130), (4, 14, 34), (14, 82, 168), (3, 10, 26)], ring=(180, 215, 255, 110), acc=(140, 200, 255), title='PLAYERS CHAMPIONSHIP', sub='ROBIN PARK  WIGAN', fin=(.7, .87, 1), ring_led=(.95, .97, 1))
SP = [('WINMAU', (190, 16, 24), (250, 250, 248)), ('TARGET', (14, 16, 20), (240, 240, 242)), ('RED DRAGON', (150, 10, 16), (250, 240, 230)), ('UNICORN', (10, 40, 100), (250, 250, 250)), ('HARROWS', (240, 240, 238), (16, 40, 90)), ('SHOT', (18, 18, 20), (70, 200, 190)), ('TOPS', (226, 35, 42), (250, 246, 238)), ('PDC', (12, 14, 18), (250, 250, 250))]

def g_sponsor(i, w=1200, h=240):
    t, bg, fg = SP[i % len(SP)]; im = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(im); d.polygon([(0, 0), (h * .5, 0), (h * .2, h), (0, h)], fill=tuple(int(a * .6) for a in bg)); ctext(d, (w / 2, h * .54), t, h * .82, fg, 10); return im
def g_score(n, rng, w=560, h=420):
    im = Image.new('RGB', (w, h), (10, 13, 18)); d = ImageDraw.Draw(im); d.rectangle([0, 0, w, 74], fill=(16, 74, 150)); ctext(d, (w / 2, 40), 'BOARD %d' % n, 58, (250, 250, 250), 3); N = rng.sample(['HUMPHRIES', 'LITTLER', 'VAN GERWEN', 'PRICE', 'SMITH', 'WRIGHT', 'BUNTING', 'CLAYTON', 'ASPINALL', 'CHISNALL', 'ROCK', 'DOBEY', 'SEARLE', 'CLEMENS', 'NOPPERT', 'WADE'], 2)
    for k, nm in enumerate(N): y = 96 + k * 158; d.rectangle([14, y, w - 14, y + 144], fill=(22, 27, 35)); d.text((30, y + 10), nm, font=font(46), fill=(210, 216, 224)); d.text((30, y + 74), 'LEGS %d' % rng.randint(0, 5), font=font(46), fill=(120, 180, 240)); d.text((w - 32, y + 12), str(rng.choice([501, 341, 280, 170, 121, 86, 40, 32, 201, 361])), font=font(136), fill=(255, 255, 255), anchor='ra')
    return im
def g_num(n, col=(226, 35, 42)):
    im = Image.new('RGB', (300, 240), col); d = ImageDraw.Draw(im); d.rectangle([10, 10, 290, 230], outline=(255, 255, 255), width=6); ctext(d, (150, 128), str(n), 200, (255, 255, 255)); return im
def g_end(w=2000, h=900):
    im = sunburst(w, h, (w / 2, h * .42), [(12, 66, 140), (4, 18, 44), (16, 88, 178), (3, 12, 30)], 20, 1.3, soft=.9); d = ImageDraw.Draw(im); ctext(d, (w / 2, h * .30), 'PDC', h * .30, (255, 255, 255), 12); ctext(d, (w / 2, h * .57), 'PLAYERS CHAMPIONSHIP', h * .19, (255, 255, 255), 8); ctext(d, (w / 2, h * .76), 'WIGAN  FLOOR EVENT', h * .10, (140, 200, 255), 8); return im
def spm(i): return printed('spm%d' % i, bpy.data.images.get('sp%d' % i) or bimg('sp%d' % i, g_sponsor(i)), .35)

LIB = {}
def bay(M, n, rng):
    """One board bay: black wall, board, lamp bar, number, sponsor header, scorer screen, mat and oche."""
    O = set(bpy.data.objects); w = 2.55; h = 2.55; b = MB(); b.box((0, .06, h / 2), (w, .10, h), .012); b.box((0, .10, h + .20), (w + .1, .16, .42), .015); b.obj('bwall', mat('bwall', (.018, .020, .024), .55, 0, .1, 4., bump=.08, bscale=200))
    t = MB(); [t.box((sx * (w / 2 + .03), .02, (h + .4) / 2), (.06, .24, h + .4), .012) for sx in (-1, 1)]; t.obj('post', ALU()); panel('hdr', w, .40, spm(n % len(SP)), (0, .015, h + .20), depth=.02)
    panel('num', .34, .27, printed('num%d' % n, bimg('num%d' % n, g_num(n)), .3), (-.92, -.005, 2.2), depth=.015); panel('score', .62, .465, led('score%d' % n, bimg('score%d' % n, g_score(n, rng)), 1.15, light=False), (.86, -.03, 1.62), depth=.05)
    l = MB(); f = MB()
    for sx in (-1, 1): f.tube((sx * .32, 0, 2.42), (sx * .32, -.62, 2.52), .012, 8)
    f.box((0, -.64, 2.53), (.86, .07, .05), .012); l.box((0, -.64, 2.500), (.80, .045, .012), .003); f.obj('lampf', mat('blackmetal', (.02, .02, .022), .4, .6)); l.obj('lampl', emit('lampl', cool, 26., True, 'wash'))
    m = MB(); m.box((0, -1.62, .008), (.95, 3.2, .016), .006); m.obj('mat', mat('dartmat', (.02, .021, .024), .75, 0, .08, bump=.2, bscale=300)); e = MB(); e.box((0, -2.39, .03), (.95, .05, .045), .008); e.obj('ocheline', mat('ochew', (.85, .84, .8), .45))
    bpy.context.view_layer.update(); new = [o for o in bpy.data.objects if o not in O]
    for o in new: o.matrix_world = M @ o.matrix_world
    B = M @ Matrix.Translation((0, -.005, 1.73))
    if not LIB: LIB['b'] = [(o.data, B.inverted() @ o.matrix_world) for o in dartboard(B, .37, None, scol=(.02, .03, .07))]
    else:
        for d, mw in LIB['b']: o = link(bpy.data.objects.new('board', d)); o.matrix_world = B @ mw

def hall():
    LIB.clear(); wall = mat('hwall', (.50, .53, .56), .6, 0, .1, 1.5, bump=.05, bscale=30); wht_ = mat('steelw', (.62, .64, .66), .45, .1, .1); f = MB(); f.quad((-HX, Y0, 0), (HX, Y0, 0), (HX, Y1, 0), (-HX, Y1, 0))
    f.obj('floor', mat('sportfloor', (.075, .115, .155), .16, 0, .07, .9, bump=.012, bscale=5, colvar=.12, coat=.35)); w = MB()
    for sx in (-1, 1): w.box((sx * (HX + .1), (Y0 + Y1) / 2, HZ / 2 + .5), (.2, Y1 - Y0, HZ + 1), .02); [w.box((sx * (HX - .06), y, HZ / 2), (.18, .3, HZ), .02) for y in np.arange(Y0, Y1, 6.1)]
    w.box((0, Y1 + .1, HZ / 2 + .5), (2 * HX, .2, HZ + 1), .02); w.box((0, Y0 - .1, HZ / 2 + .5), (2 * HX, .2, HZ + 1), .02); w.obj('hwalls', wall); lo = MB(); [lo.box((sx * (HX - .02), (Y0 + Y1) / 2, .9), (.05, Y1 - Y0, 1.8), .01) for sx in (-1, 1)]; lo.obj('dado', mat('dado', (.04, .10, .19), .5))
    r = MB(); r.quad((-HX, Y1, HZ + .9), (HX, Y1, HZ + .9), (HX, Y0, HZ + .9), (-HX, Y0, HZ + .9)); [r.box((x, (Y0 + Y1) / 2, HZ + .85), (.09, Y1 - Y0, .09), .02) for x in np.arange(-HX, HX, .36)]; r.obj('roof', mat('roofdeck', (.42, .44, .46), .6)); t = MB()
    for y in np.arange(Y0 + 1, Y1, 6.1): truss(t, (-HX, y, HZ + .35), (HX, y, HZ + .35), .6, .035, .7)
    t.obj('portal', wht_); du = MB()
    for sx in (-1, 1):
        for y in np.arange(Y0, Y1, 1.2): du.tube((sx * 8.6, y, HZ - .35), (sx * 8.6, y + 1.17, HZ - .35), .36, 24, cap=False); du.tube((sx * 8.6, y + 1.15, HZ - .35), (sx * 8.6, y + 1.2, HZ - .35), .38, 24)
    du.obj('duct', mat('duct', (.66, .68, .70), .3, 1., .1, 3.)); lb = MB(); lh = MB()
    for x in (-6.6, -3.0, 0, 3.0, 6.6):
        for y in np.arange(Y0 + 1, Y1 - 1, 2.1 if x == 0 else 4.2): L = 1.9 if x == 0 else 2.4; lh.box((x, y + 1, HZ - .32), (.16, L + .04, .09), .012); lb.box((x, y + 1, HZ - .375), (.12, L, .03), .008); lh.tube((x, y + .4, HZ - .3), (x, y + .4, HZ + .4), .006, 5); lh.tube((x, y + 1.6, HZ - .3), (x, y + 1.6, HZ + .4), .006, 5)
    lh.obj('batt', wht_); lb.obj('batl', emit('batl', cool, 13.)); es = led('endscreen', bimg('gend', g_end()), 1.7, (18, 8)); panel('endscreen', 9.2, 4.1, es, (0, Y1 - .6, 3.5), depth=.2); panel('endscreen2', 9.2, 4.1, es, (0, Y0 + .6, 3.5), rotz=math.pi, depth=.2); rng = random.Random(7); n = 1
    for y in np.arange(-30.6, 26, BAY):
        for sx in (-1, 1): bay(Matrix.Translation((sx * WX, y, 0)) @ Matrix.Rotation(-sx * math.pi / 2, 4, 'Z'), n, rng); n += 1
    for k, y in enumerate(np.arange(-32, 30, 6.1)):
        for sx in (-1, 1): panel('wallsp', 4.2, .84, spm((k * 2 + (sx > 0)) % len(SP)), (sx * (HX - .2), y, 4.6), rotz=-sx * math.pi / 2, depth=.04)
    glow((0, 12, 5), cool, .25); glow((0, Y1 - 2, 3.5), (.4, .7, 1), .5, 'led')

def folk(C, clear=None, seed=11):
    """Players at the oche, opponents behind them, a marker by the screen."""
    rng = random.Random(seed)
    for y in np.arange(-30.6, 26, BAY):
        for sx in (-1, 1):
            if clear and clear(sx, y): continue
            fx = sx * (WX - 2.62); f = math.pi / 2 if sx > 0 else -math.pi / 2     # yaw 0 looks to -y, +90 deg looks to +x
            if rng.random() < .86: C.put((fx, y + rng.uniform(-.08, .08), .016), f + rng.uniform(-.12, .12), rng.choice(['throw', 'throw', 'point', 'stand']), torch=0)
            if rng.random() < .8: C.put((fx - sx * .85, y + rng.choice((-.75, .75)), 0), f + rng.uniform(-.3, .3), rng.choice(['fold', 'stand', 'fold']), torch=0)
            if rng.random() < .8: C.put((sx * (WX - .55), y - sx * 1.12, 0), f + math.pi + sx * rng.uniform(.3, .6), rng.choice(['fold', 'chest', 'stand']), torch=0)

def build(view, full=True, hero=False):
    reset(); hall(); C = Crowd('pros', poses=('throw', 'point', 'stand', 'fold', 'chest'), tris=3200 if full else 1600, near=16000 if full else 0, tex=512 if full else 256, keys=CROWD[::1 if full else 3]); globals()['shot_' + view](C, full); print('PEOPLE', C.n, flush=True)
    if hero and view in HERO: put_hero(*HERO[view])
    return C

HERO = dict(walk=((0, -20.4, 0), 0, 'stand'), oche=((-2.68, -6.2, .016), -math.pi / 2, 'throw'), pane=((2.35, -.1, .016), math.pi / 2, 'throw'))
def shot_walk(C, full):
    POST['floor'] = 0.; folk(C, lambda sx, y: y < -21.5); camera((0, -24.6, 1.62), (0, 5, 2), 46, 1290, 2294, horizon=.42, fstop=5.6, focus=8.)
def shot_card(C, full):
    POST['floor'] = 0.; folk(C); camera((-1.9, -24.2, 2.7), (1.1, 0, 1.5), 40, 1200, 675, fstop=8, focus=9)
def shot_oche(C, full):
    # in the lane of a left-hand bay (wall at x=-WX facing +x), looking down the hall
    POST['floor'] = 0.; yb = -30.6 + 8 * BAY; folk(C, lambda sx, y: (sx < 0 and abs(y - yb) < .3) or y < yb - .5); cam = V((-WX + 2.05, yb - 3.55, 1.52))
    camera(cam, cam + V((-.36, 4, 0)), 62, 1290, 2294, horizon=.40, fstop=4., focus=3.9); area('pool', (-WX + 2.4, yb + .2, 4.8), (-WX + 2.4, yb + .2, 0), cool, 60, .6, .6)
PANEP = V((2.35, -.1, 1.5))
def shot_pane(C, full):
    POST['floor'] = 0.; folk(C, lambda sx, y: sx > 0 and abs(y + .1) < 1.2); camera((4.95, .75, 1.42), PANEP, 27, 1290, 1130, horizon=.5, fstop=1.0, focus=2.7)
def shot_env(C, full): shot_pane(C, full); pano(PANEP, bpy.context.scene.camera)
