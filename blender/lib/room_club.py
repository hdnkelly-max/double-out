"""The RSA (returned services club). x = 0 is the board wall with three boards, the walk runs down -x at y = YB, the bar hatch and honours boards are on +y, windows and flags on -y."""
from venues_a import *
import venues_a as K
from room_pub import wall, TEX
X1, Y0, Y1, ZC = 14.4, -4.8, 4.2, 2.80
PY = math.radians(-12); YB = -.5; OCHE = 2.37; BY = (YB, YB+1.62, YB+3.24)
FM = lambda n: lambda s: __import__('PIL.ImageFont', fromlist=['x']).truetype(FONT(n), s)

@reg
def carpet(m, path, size=.47, path_y=None):
    """Axminster: pattern from a tile, tufts from noise, trodden flat and greyer down the walk"""
    W = m.pos(); t = m.t.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path, check_existing=True); t.extension = 'REPEAT'; wob = m.math('MULTIPLY', m.math('SUBTRACT', m.noise(W, 90., 2.), .5), .006)
    m.t.links.new(m.scale(m.add(W, m.comb(wob, wob, 0.)), (1/size, 1/size, 1.)), t.inputs[0]); c = t.outputs[0]
    tuft = m.voro(W, 330.); n = m.noise(W, 700., 2., .6); big = m.noise(W, .8, 5., .62); med = m.noise(W, 5., 5., .65)
    c = m.mix(m.rng(tuft, .25, .8), c, m.mix(.75, c, (.004, .003, .003, 1))); c = m.mix(m.math('MULTIPLY', m.rng(n, .4, .7), .25), c, m.mix(.5, c, lin('#c9b9a0')))
    tr = m.rng(m.math('ABSOLUTE', m.math('SUBTRACT', m.xyz(W, 1), YB)), .3, 1.6, 1., 0., True); wr = m.rng(m.math('ADD', m.math('MULTIPLY', tr, .4), m.math('ADD', m.math('MULTIPLY', big, .5), m.math('MULTIPLY', med, .3))), .55, .95, 0., 1., True)
    c = m.mix(m.math('MULTIPLY', wr, .30), c, lin('#4b4039')); st = m.rng(m.voro(m.add(W, m.comb(big, med, 0.)), .9), .05, .12, 1., 0., True); c = m.mix(m.math('MULTIPLY', st, .4), c, (.012, .009, .008, 1))
    h = m.math('ADD', m.math('MULTIPLY', m.math('SUBTRACT', 1., tuft), .8), m.math('MULTIPLY', n, .4)); m.pbr(Base_Color=c, Roughness=.96, Specular_IOR_Level=.15, Sheen_Weight=.35, Sheen_Roughness=.45, Sheen_Tint=(.9, .8, .7, 1), Normal=m.bump(h, .004, .7, m.bump(big, .03, .3)))

@reg
def actile(m):
    """Mineral fibre ceiling tile: pin holes, fissures, tea-coloured water marks"""
    W = m.pos(); r = m.attr('rnd'); h1 = m.rng(m.voro(W, 85.), .10, .2, 1., 0.); fs = m.rng(m.noise(m.scale(W, (1., 1.6, 1.)), 60., 3., .6, 1.5), .64, .7); hole = m.math('MAXIMUM', h1, fs)
    c = m.mix(r, lin('#cfc8b6'), lin('#b9b19c')); c = m.mix(m.math('MULTIPLY', hole, .8), c, lin('#3a352c')); s = m.noise(W, .55, 3., .5); stn = m.rng(s, .66, .70, 0., 1., True); ring = m.math('MULTIPLY', stn, m.rng(s, .70, .76, 1., .35)); c = m.mix(m.math('MULTIPLY', ring, .5), c, lin('#7a5a30'))
    m.pbr(Base_Color=c, Roughness=.95, Specular_IOR_Level=.2, Normal=m.bump(m.math('SUBTRACT', 1., hole), .003, .8))

@reg
def goldleaf(m, path, dark, mid, light):
    """Varnished timber panel with gold leaf lettering from a mask"""
    P = m.gp(); stk = m.noise(m.scale(P, (1.3, 46., 46.)), 1., 5., .62); fib = m.noise(m.scale(P, (5., 420., 420.)), 1., 3., .7); f = m.math('ADD', m.math('MULTIPLY', stk, .7), m.math('MULTIPLY', m.noise(m.scale(P, (2.2, 9., 9.)), 1., 4., .6), .35)); c = m.ramp(f, (.34, lin(dark)), (.56, lin(mid)), (.8, lin(light))); c = m.mix(m.rng(fib, .36, .6), m.mix(.5, c, lin(dark)), c)
    t = m.t.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path, check_existing=True); t.image.colorspace_settings.name = 'Non-Color'; t.interpolation = 'Cubic'; m.t.links.new(m.attr('uvw', 'Vector'), t.inputs[0]); k = m.xyz(t.outputs[0], 0); k = m.math('MULTIPLY', k, m.rng(m.noise(m.pos(), 300., 3., .7), .30, .42, .35, 1.))
    c = m.mix(k, c, m.mix(m.noise(m.pos(), 60., 3.), lin('#f0bd52'), lin('#c08a30'))); ro = m.math('ADD', m.math('MULTIPLY', m.math('SUBTRACT', 1., k), .20), .24)
    m.pbr(Base_Color=c, Metallic=m.math('MULTIPLY', k, .3), Roughness=ro, Coat_Weight=.5, Coat_Roughness=.12, Normal=m.bump(m.math('ADD', m.math('MULTIPLY', k, 1.), m.math('MULTIPLY', fib, .2)), .0010, .6))

def art():
    from PIL import Image, ImageDraw, ImageFilter, ImageChops
    r = random.Random(9); A = {}; S = 1024
    # ---- carpet tile: burgundy ground, navy lattice, gold and cream motifs, drawn wrapped so it repeats
    im = Image.new('RGB', (S, S), (52, 12, 20)); d = ImageDraw.Draw(im)
    def wrap(f):
        for ox in (-S, 0, S):
            for oy in (-S, 0, S): f(ox, oy)
    NV, GD, CR, RD, GN = (22, 26, 48), (150, 108, 46), (182, 160, 118), (112, 22, 32), (34, 48, 44)
    def motif(cx, cy, s, a, b, c2):
        def f(ox, oy):
            x, y = cx+ox, cy+oy; q = lambda R, n, ph, k: [(x+R*(1+k*math.cos(n*t))*math.cos(t+ph), y+R*(1+k*math.cos(n*t))*math.sin(t+ph)) for t in np.linspace(0, 2*pi, 160)[:-1]]
            d.polygon(q(s*1.0, 8, 0, .16), fill=NV); d.polygon(q(s*.82, 8, 0, .20), fill=a); d.polygon(q(s*.70, 8, 0, .22), fill=NV); d.polygon(q(s*.52, 4, pi/4, .38), fill=b); d.polygon(q(s*.36, 4, pi/4, .40), fill=c2); d.polygon(q(s*.20, 8, 0, .25), fill=a); d.ellipse([x-s*.07, y-s*.07, x+s*.07, y+s*.07], fill=NV)
            for k in range(8): t = k*pi/4+pi/8; X, Y = x+s*1.18*math.cos(t), y+s*1.18*math.sin(t); d.polygon([(X+s*.13*math.cos(t+u)*(1.5 if j % 2 == 0 else .6), Y+s*.13*math.sin(t+u)*(1.5 if j % 2 == 0 else .6)) for j, u in enumerate(np.linspace(0, 2*pi, 9)[:-1])], fill=a)
        wrap(f)
    for x, y in ((0, 0), (S/2, S/2)):
        motif(x, y, 205, GD, RD, CR)
    for x, y in ((S/2, 0), (0, S/2)): motif(x, y, 118, CR, GN, GD)
    for x, y in ((S/4, S/4), (3*S/4, S/4), (S/4, 3*S/4), (3*S/4, 3*S/4)):
        wrap(lambda ox, oy: [d.polygon([(x+ox+R*math.cos(t)*(1.45 if j % 2 == 0 else .5), y+oy+R*math.sin(t)*(1.45 if j % 2 == 0 else .5)) for j, t in enumerate(np.linspace(0, 2*pi, 9)[:-1])], fill=c) for R, c in ((58, NV), (44, GD), (28, RD), (12, CR))])
        for k in range(4):
            t0 = k*pi/2+pi/4
            for j in range(9): u = j/8; a = t0+math.sin(u*3)*.55; R = 66+110*u; wrap(lambda ox, oy: d.ellipse([x+ox+R*math.cos(a)-9*(1-u*.6), y+oy+R*math.sin(a)-9*(1-u*.6), x+ox+R*math.cos(a)+9*(1-u*.6), y+oy+R*math.sin(a)+9*(1-u*.6)], fill=GD if j % 2 else GN))
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(1.2))).astype(float); g = np.random.default_rng(2); a *= .9+.2*np.asarray(Image.fromarray((g.random((S//4, S//4))*255).astype('uint8')).resize((S, S), 0)).astype(float)[..., None]/255; p = os.path.join(TMP, 'carpet.png'); Image.fromarray(a.clip(0, 255).astype('uint8')).save(p); A['carpet'] = p
    # ---- honours boards: mask of the lettering
    SN = ['HARRIS', 'PAKI', 'THOMPSON', 'WALKER', 'McLEOD', 'BENNETT', 'HOHEPA', 'FRASER', 'MORGAN', 'COOPER', 'TAMIHANA', 'REID', 'SINCLAIR', 'WIKITERA', 'DUNN', 'CAMERON', 'KEREAMA', 'BOYLE', 'MATTHEWS', 'RAPANA', 'ELLIS', 'PORTER', 'HEKE', 'GRANT', 'LAWSON', 'TIPENE']
    def honours(title, sub, y0, cols, rows, size, name):
        im = Image.new('L', size, 0); d = ImageDraw.Draw(im); W_, H_ = size; T = FM('Cinzel.ttf'); B = FM('OldStandard-Bold.ttf'); d.text((W_/2, 92), title, font=T(82), fill=255, anchor='mm'); d.text((W_/2, 170), sub, font=T(46), fill=235, anchor='mm'); d.line([(W_*.12, 214), (W_*.88, 214)], fill=255, width=4); d.line([(W_*.2, 224), (W_*.8, 224)], fill=255, width=2); cw = (W_-120)/cols; rh = (H_-290)/rows; y = y0; last = r.choice(SN)
        for c in range(cols):
            for i in range(rows):
                if y > 2026: break
                if r.random() > .3: last = r.choice('ABCDEGHJKLMPRSTW')+'. '+(r.choice('ABCDEGHJKLMPRSTW')+'. ' if r.random() < .4 else '')+r.choice(SN)
                yy = 262+rh*(i+.5); xx = 60+cw*c; d.text((xx+10, yy), str(y), font=B(int(rh*.66)), fill=250, anchor='lm'); d.text((xx+cw*.27, yy), last, font=B(int(rh*.66)), fill=250, anchor='lm'); y += 1
        d.rectangle([18, 18, W_-18, H_-18], outline=210, width=4); p = os.path.join(TMP, name+'.png'); im.save(p); A[name] = p
    honours('PRESIDENTS', 'RETURNED SERVICES CLUB', 1946, 3, 22, (1300, 1180), 'hon1'); honours('DARTS SECTION', 'CLUB SINGLES CHAMPION', 1968, 2, 26, (960, 1240), 'hon2'); honours('LIFE MEMBERS', 'FOR SERVICE TO THE CLUB', 1951, 2, 24, (960, 1240), 'hon3'); honours('PAIRS', 'CLUB CHAMPIONS', 1971, 2, 24, (900, 1240), 'hon4')
    def six(im, d):
        d.rectangle([0, 0, 512, 512], fill=(236, 231, 216)); T = FM('OldStandard-Bold.ttf')
        for k in range(60): a = k*pi/30; q = 236; l = 24 if k % 5 == 0 else 10; d.line([(256+q*math.sin(a), 256-q*math.cos(a)), (256+(q-l)*math.sin(a), 256-(q-l)*math.cos(a))], fill=(20, 18, 16), width=6 if k % 5 == 0 else 3)
        for k in range(1, 13): a = k*pi/6; d.text((256+182*math.sin(a), 256-182*math.cos(a)), str(k), font=T(62), fill=(20, 18, 16), anchor='mm')
        d.line([(256, 256), (256, 72)], fill=(15, 14, 13), width=12); d.line([(256, 256), (256, 376)], fill=(15, 14, 13), width=17); d.ellipse([242, 242, 270, 270], fill=(15, 14, 13))
    A['clock'] = crate_img((512, 512), six, 'clock')
    def lest(im, d): d.rectangle([0, 0, 900, 220], fill=(28, 24, 18)); T = FM('Cinzel.ttf'); d.text((450, 112), 'LEST WE FORGET', font=T(92), fill=(222, 178, 84), anchor='mm'); d.rectangle([12, 12, 888, 208], outline=(196, 150, 66), width=5)
    A['lest'] = crate_img((900, 220), lest, 'lest')
    def flag(im, d):      # New Zealand flag, drawn to spec
        d.rectangle([0, 0, 1200, 600], fill=(0, 26, 92)); W_, RD_ = (240, 240, 240), (196, 18, 42); u = Image.new('RGB', (600, 300), (0, 26, 92)); q = ImageDraw.Draw(u)
        for w_, c in ((60, W_),): q.line([(0, 0), (600, 300)], fill=c, width=w_); q.line([(0, 300), (600, 0)], fill=c, width=w_)
        q.line([(0, 10), (300, 160)], fill=RD_, width=20); q.line([(600, 290), (300, 140)], fill=RD_, width=20); q.line([(0, 290), (300, 140)], fill=RD_, width=20); q.line([(600, 10), (300, 160)], fill=RD_, width=20); q.rectangle([250, 0, 350, 300], fill=W_); q.rectangle([0, 100, 600, 200], fill=W_); q.rectangle([270, 0, 330, 300], fill=RD_); q.rectangle([0, 120, 600, 180], fill=RD_); im.paste(u, (0, 0))
        for x, y, R in ((900, 122, 42), (1024, 235, 38), (900, 480, 46), (774, 268, 42)):
            for rr, c in ((R*1.32, W_), (R, RD_)): d.polygon([(x+rr*(1 if j % 2 == 0 else .40)*math.sin(j*pi/5), y-rr*(1 if j % 2 == 0 else .40)*math.cos(j*pi/5)) for j in range(10)], fill=c)
    A['flag'] = crate_img((1200, 600), flag, 'flag')
    def telly(im, d):
        for y in range(360): d.line([(0, y), (640, y)], fill=(26+y//12, 70+y//5, 30+y//14))
        d.rectangle([0, 0, 640, 120], fill=(92, 120, 150)); d.line([(0, 122), (640, 122)], fill=(240, 240, 240), width=6)
        for i in range(8): x = 60+i*74; c = [(200, 30, 40), (240, 200, 40), (30, 60, 160), (240, 240, 240), (20, 120, 60), (230, 120, 20), (120, 40, 140), (20, 20, 20)][i]; y = 190+(i*37) % 60; d.ellipse([x-34, y-16, x+30, y+20], fill=(70, 42, 24)); d.ellipse([x-12, y-44, x+16, y-10], fill=c)
        d.rectangle([0, 316, 640, 346], fill=(12, 14, 20)); d.text((20, 331), 'RACE 7  1600m   1 4 8 2', font=FM('BarlowCondensed-SemiBold.ttf')(26), fill=(240, 240, 240), anchor='lm')
    A['telly'] = crate_img((640, 360), telly, 'telly2')
    def notice(im, d):
        d.rectangle([0, 0, 800, 560], fill=(120, 84, 48)); c = [(240, 236, 222), (250, 238, 160), (190, 220, 236), (244, 200, 200), (236, 236, 236)]
        for i in range(17): x, y, w, h = r.randint(10, 660), r.randint(10, 420), r.randint(90, 170), r.randint(80, 190); d.rectangle([x+3, y+4, x+w+3, y+h+4], fill=(70, 46, 26)); d.rectangle([x, y, x+w, y+h], fill=r.choice(c)); [d.line([(x+10, y+30+k*13), (x+r.randint(40, w-10), y+30+k*13)], fill=(80, 80, 90), width=3) for k in range((h-40)//13)]; d.rectangle([x+10, y+10, x+w-10, y+22], fill=r.choice([(20, 40, 90), (150, 20, 30), (20, 20, 20)])); d.ellipse([x+w//2-5, y-2, x+w//2+5, y+8], fill=(200, 30, 30))
    A['notice'] = crate_img((800, 560), notice, 'notice')
    def score(size, name):
        im = Image.new('RGB', size, (236, 238, 236)); d = ImageDraw.Draw(im); F = FM('CaveatBrush-Regular.ttf'); W_, H_ = size; d.line([(W_//2, 20), (W_//2, H_-20)], fill=(30, 40, 90), width=5); d.line([(20, 110), (W_-20, 110)], fill=(30, 40, 90), width=5); d.text((W_*.25, 62), 'RSA', font=F(74), fill=(20, 30, 90), anchor='mm'); d.text((W_*.75, 62), 'VISITORS', font=F(62), fill=(170, 20, 30), anchor='mm'); a = b = 501
        for i, (p_, q_) in enumerate([(60, 41), (81, 100), (45, 60), (140, 26), (57, 95), (36, 80)]): a -= p_; b -= q_; d.text((W_*.25+r.randint(-9, 9), 170+i*92), str(a), font=F(82), fill=(30, 40, 110), anchor='mm'); d.text((W_*.75+r.randint(-9, 9), 170+i*92), str(b), font=F(82), fill=(30, 40, 110), anchor='mm')
        p = os.path.join(TMP, name+'.png'); im.save(p); A[name] = p
    score((520, 780), 'white0'); score((520, 780), 'white1'); score((520, 780), 'white2')
    from room_pub import art as pa
    r2 = pa(); A['dusk0'], A['dusk1'] = r2['dusk0'], r2['dusk1']
    return A

def mats(A):
    simple('shell', '#6d5b45', .8, bump=.6); labels()
    wood('ven', '#3a2413', '#6b4726', '#94683a', rough=(.28, .5), coat=.35, wear=.4, dirt=.35, rings=9., tone=.13, spread=.05); wood('ven_d', '#1a100a', '#3b2616', '#5f4129', rough=(.25, .45), coat=.4, wear=.6, dirt=.4); wood('hon', '#1d0f08', '#45260f', '#6d421e', rough=(.2, .4), coat=.7, wear=.5, tone=.1); wood('fr_dark', '#170e08', '#40281a', '#6b492b', rough=(.2, .4), coat=.6, wear=.5)
    carpet('crp', A['carpet']); actile('act'); simple('tbar', '#d6d2c6', .4, bump=.2); paint('wl_cream', '#c9c0a6', .55, .16, .5, .7, low=.3); paint('wl_blue', '#24364e', .5, .2, .5, .6, low=.3); metal('chrome', '#d8dadc', .12, '#5a5a5c', .35); metal('brass', '#b8863b', .2); metal('silver', '#e4e2dc', .10, '#6b5f4c', .4); metal('alu', '#b4b6b8', .35, '#6a6a6a', .3, brushed=1.)
    vinyl('v_blue', '#1c3350'); vinyl('v_burg', '#4c1420'); simple('lam', '#b9a27c', .28, var=.12, bump=.1, coat=.3); simple('lam_edge', '#1b1512', .4); simple('blk_paint', '#0d0c0b', .45, bump=.5); simple('void', '#020202', 1., spec=0., bump=0.); simple('rubber', '#141414', .8, bump=.6); simple('whitepl', '#d9d7cf', .35, coat=.3, bump=0.); cloth('baize', '#17402c', '#0f2f20'); cloth('baize_d', '#0d2a22', '#081c17'); simple('mount_w', '#e9e6dc', .9); glass('cab_gl', '#f4f8f6', .0, 1.45, smudge=.0)

def stack_chair(W, x, y, rz=0., v='v_blue', fr='chrome'):
    """Stackable function chair, sitter faces -y"""
    with W.at(x, y, 0, rz, 0, 0):
        s = .455
        for sx in (-1, 1): W.tube(fr, [(sx*.215, -.215, 0), (sx*.20, -.195, s-.05), (sx*.195, -.17, s-.022), (sx*.195, .15, s-.022), (sx*.20, .185, s+.02), (sx*.195, .235, .86), (sx*.17, .240, .885)], .0125, 10); W.tube(fr, [(sx*.20, .165, s-.02), (sx*.222, .27, 0)], .0125, 10); [W.lathe('rubber', [(.016, 0), (.017, .02), (.013, .024)], (sx*a, b, 0), seg=12) for a, b in ((.215, -.215), (.222, .27))]
        W.tube(fr, [(-.17, .240, .885), (.17, .240, .885)], .0125, 10); W.tube(fr, [(-.195, -.12, s-.03), (.195, -.12, s-.03)], .010, 8)
        e = lambda t, p=5: (1-abs(2*t-1)**p)
        W.grid(v, lambda a, b: ((a-.5)*.42, (b-.5)*.41-.01, s-.012+.052*(e(a)*e(b))**.45-.012*math.exp(-((a-.5)**2+(b-.5)**2)*9)), 22, 22); W.box(v, (.415, .405, .024), (0, -.01, s-.012), r=.010, seg=3)
        for sg in (-1, 1): W.grid(v, lambda a, b: ((a-.5)*.40, .222+.055*(b-.5)*-.4+.018*(2*a-1)**2*-1+sg*.024*(e(a)*e(b))**.45, .60+.29*b), 20, 14, sg < 0)
        W.tube(fr, [(-.19, .215, .60), (0, .235, .60), (.19, .215, .60)], .003, 6)

def trestle(W, x, y, rz=0., L=1.8, B=.76, h=.735):
    with W.at(x, y, 0, rz):
        W.box('lam', (L, B, .022), (0, 0, h-.011), r=.003); 
        for sy in (-1, 1): W.box('lam_edge', (L+.008, .006, .026), (0, sy*(B/2+.001), h-.012), r=.003)
        for sx in (-1, 1): W.box('lam_edge', (.006, B+.008, .026), (sx*(L/2+.001), 0, h-.012), r=.003)
        for sx in (-1, 1):
            X = sx*(L/2-.22)
            for sy in (-1, 1): W.tube('blk_paint', [(X, sy*(B/2-.09), h-.03), (X+sx*.05, sy*(B/2-.06), 0)], .0135, 10); W.lathe('rubber', [(.017, 0), (.018, .025), (.014, .028)], (X+sx*.05, sy*(B/2-.06), 0), seg=12)
            W.tube('blk_paint', [(X, -(B/2-.09), h-.045), (X, B/2-.09, h-.045)], .0135, 10); W.tube('blk_paint', [(X+sx*.034, -(B/2-.066), .24), (X+sx*.034, B/2-.066, .24)], .010, 8); W.tube('blk_paint', [(X+sx*.02, 0, .24), (X-sx*.28, 0, h-.03)], .009, 8)
            W.box('blk_paint', (.03, B-.08, .02), (X, 0, h-.032), r=.003)

def jug(W, x, y, z, f=.6, m='beer_lager'):
    glass('gl_clear', '#f5fbf8', .0, 1.47, smudge=.35); beer('beer_lager', '#d99a1c', .10); beer('beer_ale', '#a8520a', .05); simple('foam', '#efe4c8', .75, sss=.3, bs=300., bump=.6)
    with W.at(x, y, z, W.rs.uniform(0, 6)):
        H = .20; R = lambda t: .052+.012*t; W.lathe('gl_clear', [(0, 0), (.05, 0), (.053, .004)]+[(R(t), H*t) for t in np.linspace(.05, 1, 7)]+[(R(1)-.004, H)]+[(R(t)-.004, H*t) for t in np.linspace(.95, .08, 7)]+[(0, .012)], seg=32); W.lathe(m, [(0, .013), (.047, .014)]+[(R(t)-.0045, H*t) for t in np.linspace(.1, f, 6)]+[(0, H*f)], seg=32); W.lathe('foam', [(0, H*f), (R(f)-.005, H*f), (R(f)-.005, H*f+.010), (0, H*f+.013)], seg=28)
        W.tube('gl_clear', [(R(.9), 0, H*.9), (R(.9)+.045, 0, H*.88), (R(.6)+.055, 0, H*.55), (R(.25)+.03, 0, H*.25), (R(.2), 0, H*.2)], .007, 10)

def cup(W, x, y, z, s=1., m='silver', hd=True, lid=False):
    simple('plinth', '#120d0a', .2, coat=.8)
    with W.at(x, y, z, W.rs.uniform(-.5, .5), sc=s):
        W.lathe('plinth', [(0, 0), (.062, 0), (.062, .035), (.052, .038), (.052, .062), (0, .064)], seg=36); W.lathe(m, [(.045, .062), (.047, .070), (.030, .085), (.012, .105), (.010, .135), (.018, .142), (.010, .150), (.016, .165), (.052, .20), (.066, .25), (.070, .30), (.076, .335), (.072, .335), (.064, .30), (.05, .21), (0, .18)], seg=40)
        if hd:
            for sg in (-1, 1): W.tube(m, [(sg*.055, 0, .21), (sg*.095, 0, .215), (sg*.115, 0, .26), (sg*.105, 0, .305), (sg*.085, 0, .315), (sg*.070, 0, .305)], [.004, .006, .006, .006, .005, .004], 10)
        if lid: W.lathe(m, [(.076, .336), (.06, .352), (.03, .37), (.008, .378), (.008, .392), (.014, .402), (.008, .414), (0, .418)], seg=36)

def shield(W, x, z, y=0., w=.2):
    n = 26; pts = []
    for i in range(n): t = i/(n-1)*2-1; pts.append((t*w/2, -.55*w*(1-abs(t)**2.4)**.7-.06*w))
    top = [(-w/2, .5*w), (-.2*w, .56*w), (0, .5*w), (.2*w, .56*w), (w/2, .5*w)]; V = [(a, 0, b) for a, b in pts+top[::-1]]
    for dy, m in ((-.018, 'hon'),): W._put(m, [(a, y+dy, b+z) if False else (a+x, y+dy, b+z) for a, _, b in V], [(0, -1, 0)]*len(V), [list(range(len(V)))])
    W.tube('hon', [(a+x, y-.009, b+z) for a, _, b in V], .010, 8, True); W.lathe('silver', [(.055*w/.2, 0), (.05*w/.2, .006), (0, .010)], (x, y-.018, z+.02), (pi/2, 0, 0), 32)
    for k in range(9): a = k*2*pi/9; W.lathe('silver', [(.014, 0), (.011, .004), (0, .005)], (x+math.sin(a)*w*.40*.92, y-.018, z+.0+math.cos(a)*w*.40), (pi/2, 0, 0), 14)

def troffer(W, x, y, on=1., k=4000, w=1.2, h=.6, pw=46):
    """1200x600 prismatic panel. on = brightness; a dead one shows its yellowed lens"""
    nm = 'tube%d' % round(on*10)
    if nm not in MATS:
        m = Mat(nm); W_ = m.pos(); pr = m.voro(m.scale(W_, (1., 1., 0.)), 70., rand=0.); sp = m.attr('uvw', 'Vector'); v = m.xyz(sp, 1); bars = m.math('ADD', m.math('EXPONENT', m.math('MULTIPLY', m.math('POWER', m.math('SUBTRACT', v, .3), 2.), -60.)), m.math('EXPONENT', m.math('MULTIPLY', m.math('POWER', m.math('SUBTRACT', v, .7), 2.), -60.)))
        if on > .02: e = m.t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = kelvin(k)+(1,); lp = m.t.nodes.new('ShaderNodeLightPath'); m._set(e.inputs[1], m.math('MULTIPLY', m.math('MULTIPLY', m.math('ADD', .42, m.math('MULTIPLY', bars, .75)), m.rng(pr, 0., .7, 1.15, .75)), 3.4*on)); m.surf(e.outputs[0])
        else: m.pbr(Base_Color=m.mix(m.rng(pr, .1, .7), lin('#a59a7c'), lin('#7b7158')), Roughness=.3, Normal=m.bump(pr, .003, .6))
        MATS[nm] = m.m
    MGRP[nm] = 'a'; NOSHADOW.add(nm); W._put(nm, [(x-w/2, y-h/2, ZC-.008), (x+w/2, y-h/2, ZC-.008), (x+w/2, y+h/2, ZC-.008), (x-w/2, y+h/2, ZC-.008)], [(0, 0, -1)]*4, [[0, 1, 2, 3]], None, [(0, 0), (1, 0), (1, 1), (0, 1)])
    for sx in (-1, 1): W.box('whitepl', (.03, h, .012), (x+sx*(w/2-.012), y, ZC-.010), r=.003)
    for sy in (-1, 1): W.box('whitepl', (w, .03, .012), (x, y+sy*(h/2-.012), ZC-.010), r=.003)
    if on > .02: light('AREA', (x, y, ZC-.05), pw*on, kelvin(k), w*.95, (x, y, 0), size_y=h*.9, name='troffer', grp='a', spread=140)

def gooseneck(W, y, z, power=20):
    """black enamel swan neck over a board, wall mount, local frame of the board wall"""
    metal('enamel_blk', '#b98d42', .22, amt=.5); enamel('shade_white', '#e9e2d2', .3, amt=.2); emit('bulb', kelvin(3100), 14., 40.)
    with W.at(0, 0, z, 0):
        W.lathe('enamel_blk', [(0, 0), (.05, 0), (.05, .012), (.02, .02)], (0, 0, 0), (pi/2, 0, 0), 28); P = [(0, -.01, 0), (0, -.05, .03), (0, -.12, .16), (0, -.25, .24), (0, -.40, .20), (0, -.47, .10)]; q = []; [q.extend([tuple(Vector(P[i]).lerp(Vector(P[i+1]), t)) for t in (0, .5)]) for i in range(5)]; q.append(P[-1]); W.tube('enamel_blk', q, .009, 12)
        with W.at(0, -.49, .02, 0, -.42):
            o = [(.13, 0), (.13, .005), (.115, .045), (.07, .085), (.035, .105), (.03, .14), (0, .15)]; W.lathe('enamel_blk', o, seg=40); W.lathe('shade_white', [(a-.004, b+.001) for a, b in o[:5]][::-1]+[(.13, 0)], seg=40); W.lathe('bulb', [(0, .012), (.022, .02), (.030, .045), (.02, .08)], seg=18); p = W.M @ Vector((0, 0, .03))
        t = W.M @ Vector((0, -.03, -.68)); light('SPOT', p, power, kelvin(3500), .03, t, spot=105, blend=.8, name='boardspot', grp='rest')

def poppy_wreath(W, R=.19):
    leaf('wr_leaf', '#24401f', '#3f5a2c'); simple('poppy', '#b01018', .6, bump=.3); simple('popc', '#0a0a0a', .5); r = W.rs
    for i in range(170):
        a = r.uniform(0, 2*pi); q = r.gauss(0, .028); c = Vector(((R+q)*math.sin(a), -.02-r.uniform(0, .035), (R+q)*math.cos(a))); d = Vector((r.uniform(-1, 1), -.6, r.uniform(-1, 1))).normalized()*.05; s = d.cross(Vector((0, 1, 0))).normalized()*.013; W._put('wr_leaf', [c[:], (c+d*.5+s)[:], (c+d)[:], (c+d*.5-s)[:]], [(0, -1, 0)]*4, [[0, 1, 2, 3]], rnd=r.random())
    for i in range(15):
        a = i*2*pi/15; c = (R*math.sin(a), -.065, R*math.cos(a))
        for k in range(4): b = k*pi/2+r.uniform(0, .5); W.grid('poppy', lambda u, v: (c[0]+.034*v*math.cos(b+(u-.5)*1.9), c[1]-.012*v*v-.004*math.sin(u*9), c[2]+.034*v*math.sin(b+(u-.5)*1.9)), 8, 5)
        W.lathe('popc', [(.009, 0), (.007, .006), (0, .008)], (c[0], c[1]-.004, c[2]), (pi/2, 0, 0), 12)

def hung_flag(W, m, x, y, z, w=1.5, h=.85, rz=0., gather=.42):
    """Flag on an angled pole, falling in folds"""
    with W.at(x, y, z, rz):
        W.tube('hon', [(0, .02, -.12), (0, -.95, .75)], .013, 12); W.lathe('brass', [(0, -.02), (.02, 0), (.012, .025), (.02, .04), (0, .075)], (0, -.96, .76), (.86, 0, 0), 16); W.lathe('brass', [(.035, 0), (.035, .01), (.02, .03)], (0, 0, -.10), (pi/2, 0, 0), 20)
        def f(u, v):        # u along the hoist (pole), v out along the fly which now hangs down
            p = Vector((0, -.95, .75)).lerp(Vector((0, -.95+h*.72, .75-h*.66)), u); drop = v*w; fold = .055*math.sin(u*16+v*2)*min(1, v*2)+.03*math.sin(u*31+v*5)*v; sq = 1-gather*min(1, v*1.6); return (fold, p.y*sq-.40*(1-sq), p.z*(1-min(1, v*2.2)*.75)+min(1, v*2.2)*.75*.42-drop*.92)
        W.grid(m, f, 70, 60)

def stand_flag(W, m, x, y, rz=0., H=2.35):
    """Flag on a parade pole in a floor stand, hanging in folds"""
    with W.at(x, y, 0, rz):
        W.lathe('brass', [(0, 0), (.16, 0), (.165, .012), (.13, .03), (.05, .05), (.03, .10), (.022, .16), (0, .16)], seg=36); W.tube('hon', [(0, 0, .05), (0, 0, H)], .015, 14); W.lathe('brass', [(.018, 0), (.022, .02), (.012, .035), (.030, .075), (.018, .11), (0, .18)], (0, 0, H-.01), seg=20)
        h = .92; f = lambda u, v: ((.02+.34*v**.75*(1-.25*u)+.02*math.sin(u*7))*1., -.03+.085*math.sin(v*15+u*2.2)*min(1, v*3)*(1-.35*u)+.02*math.sin(v*34+u*5), H-.05-h*u-1.02*v**1.15*(1-.10*u)*.95+.02*math.sin(v*15+1))
        W.grid(m, lambda a, b: f(1-b, a), 90, 60)
        for sg in (-1, 1): W.tube('cord', [(0, -.02, H-.05), (sg*.03, -.05, H-.35), (sg*.02, -.055, H-.62)], .004, 6) if simple('cord', '#c79a3a', .5) else 0

def build(view):
    A = art(); W = World(23); mats(A); r = W.rs; MGRP.clear(); MGRP.update({'win_dusk0.png': 'b', 'win_dusk1.png': 'b', 'telly': 'b', 'exit': 'b', 'fridge': 'b', 'bulb': 'rest'})
    W._put('crp', [(0, Y0, 0), (X1, Y0, 0), (X1, Y1, 0), (0, Y1, 0)], [(0, 0, 1)]*4, [[0, 1, 2, 3]])
    W.box('shell', (X1+.24, Y1-Y0+.24, .26), (X1/2, (Y0+Y1)/2, -.15), r=.006)
    # ---- suspended ceiling: real grid, tiles a hair out of level, one missing, one sagging
    nx, ny = int(X1/.6), int((Y1-Y0)/.6); on = {(2, 6): .0, (2, 11): .9, (7, 6): 1., (7, 11): 0., (7, 2): .85, (12, 6): 0., (12, 10): .8, (12, 2): 0., (17, 6): .55, (17, 11): 0., (17, 2): .8, (21, 6): 0.}
    skip = {(i+k, j) for i, j in on for k in (0, 1)}
    for i in range(nx+1): W.box('tbar', (.024, Y1-Y0, .03), (i*.6, (Y0+Y1)/2, ZC-.006), r=.002)
    for j in range(ny+1): W.box('tbar', (X1, .024, .03), (X1/2, Y0+j*.6, ZC-.0062), r=.002)
    for i in range(nx):
        for j in range(ny):
            if (i, j) in skip or (i, j) == (15, 9): continue
            W.box('act', (.585, .585, .015), (i*.6+.3, Y0+j*.6+.3, ZC+.010), (W.jit(.006), W.jit(.006), 0) if (i, j) != (9, 8) else (.05, .02, 0), r=.003)
    W.box('void', (X1, Y1-Y0, .02), (X1/2, (Y0+Y1)/2, ZC+.35), r=.001)
    for (i, j), k in on.items(): troffer(W, (i+1)*.6, Y0+j*.6+.3, k)
    fl = image('flag_m', A['flag'], .8, bump=.05)
    # ---- walls: tall veneer panels with shadow gaps on the board wall, cream above veneer elsewhere
    win = [(3.6, 1.65, 1.7, 1.15), (6.9, 1.65, 1.7, 1.15), (10.2, 1.65, 1.7, 1.15)]
    hat = (5.0, 1.62, 2.6, 1.10)
    def veneer(L, z0, z1, pw=1.2):
        n = max(1, round(L/pw)); w = L/n; W.box('void', (L, .01, z1-z0), (L/2, -.004, (z0+z1)/2), r=.001)
        for i in range(n):
            W.box('ven', (w-.012, .014, z1-z0-.01), ((i+.5)*w, -.014, (z0+z1)/2), r=.002, grain='z', pith=.3)
            for k in (.25, .5, .75): W.box('void', (.004, .002, z1-z0-.012), ((i+k)*w, -.0215, (z0+z1)/2), r=.0008)
        W.box('ven_d', (L, .02, .10), (L/2, -.022, z0+.05), r=.004)
    with W.at(0, Y0, 0, pi/2): wall(W, 'wl_cream', Y1-Y0, ZC); veneer(Y1-Y0, 0, 2.42); W.box('ven_d', (Y1-Y0, .05, .05), ((Y1-Y0)/2, -.025, 2.44), r=.006, seg=3)
    with W.at(0, Y1, 0): wall(W, 'wl_cream', X1, ZC, [hat]); 
    with W.at(X1, Y0, 0, pi): wall(W, 'wl_cream', X1, ZC, [(X1-a, b, c, d) for a, b, c, d in win]); veneer(X1, 0, .98); W.box('ven_d', (X1, .035, .05), (X1/2, -.022, 1.0), r=.008, seg=3)
    with W.at(X1, Y1, 0, -pi/2): wall(W, 'wl_cream', Y1-Y0, ZC); veneer(Y1-Y0, 0, .98); W.box('ven_d', (Y1-Y0, .035, .05), ((Y1-Y0)/2, -.022, 1.0), r=.008, seg=3)
    with W.at(0, Y1, 0): veneer(3.5, 0, .98); W.box('ven_d', (3.6, .035, .05), (1.8, -.022, 1.0), r=.008, seg=3)
    with W.at(6.4, Y1, 0): veneer(X1-6.4, 0, .98); W.box('ven_d', (X1-6.4, .035, .05), ((X1-6.4)/2, -.022, 1.0), r=.008, seg=3)
    # ---- three boards, each on a baize panel with rubber surround, whiteboard and swan neck lamp
    for i, y in enumerate(BY):
        with W.at(.024, y, 1.73, pi/2):
            W.box('ven_d', (.92, .02, 1.12), (0, -.010, -.02), r=.004, seg=3); W.box('baize', (.86, .008, 1.06), (0, -.024, -.02), r=.003); W.lathe('rubber', [(.2285, .0), (.2285, .042), (.30, .044), (.312, .036), (.315, 0)], (0, -.026, 0), (pi/2, 0, 0), 72)
            with W.at(0, -.066, 0): dartboard(W, .25-.05*i)
            gooseneck(W, 0, .58, 26 if i == 0 else 20)
            with W.at(.69, 0, -.02):
                W.pic(image('white%d' % i, A['white%d' % i], .25, coat=.5), .38, .60, (0, -.014, 0))
                for sx in (-1, 1): W.box('alu', (.016, .020, .632), (sx*.198, -.010, 0), r=.003)
                for sz in (-1, 1): W.box('alu', (.41, .020, .016), (0, -.010, sz*.308), r=.003)
                W.box('alu', (.36, .05, .008), (0, -.03, -.318), r=.003)
                for k, c in enumerate(('pen_b', 'pen_r')): simple(c, ('#1a2c80', '#a01520')[k], .3); W.tube(c, [(-.1+k*.16, -.035, -.306), (.02+k*.16, -.035, -.306)], .007, 10)
            W.text('brass', str(i+1), .10, (-.60, -.0, .34) if False else (0, -.024, .455), font='BebasNeue-Regular.ttf', ex=.003)
            if i == 0: dart(W, (.028, -.066, .105), (.08, 1, -.1), 'fl_red'); dart(W, (.004, -.066, .096), (-.04, 1, -.12), 'fl_red'); dart(W, (-.018, -.066, .11), (.02, 1, -.08), 'fl_red')
        W.box('rubber', (2.9, .62, .006), (1.47, y, .003), r=.003); W.box('oche_w', (.05, .62, .002), (OCHE+.025, y, .0072), r=.0005) if paint('oche_w', '#d8d4c8', .5, .3, .4, 1.) else 0
    # the player's oche: a proper raised timber on board one, painted red, scuffed by thousands of toes
    enamel('oche_r', '#a5161b', .35, '#7d5a36', 1.2, coat=.2); W.box('oche_r', (.045, .72, .036), (OCHE+.022, YB, .024), r=.006, seg=3)
    # ---- back wall: hatch with roller door half up, honours boards, trophy cabinet, clock
    P = lambda n, f='notice': TEX(n+'.jpg') if os.path.exists(TEX(n+'.jpg')) else A[f]
    with W.at(hat[0], Y1, 0):
        w2 = hat[2]/2; W.box('ven_d', (.10, .16, 1.22), (-w2-.05, -.02, hat[1]), r=.008, seg=3); W.box('ven_d', (.10, .16, 1.22), (w2+.05, -.02, hat[1]), r=.008, seg=3); W.box('ven_d', (hat[2]+.2, .18, .10), (0, -.03, hat[1]+.60), r=.008, seg=3); W.box('hon', (hat[2]+.36, .52, .05), (0, -.10, 1.045), r=.016, seg=4); W.box('ven', (hat[2]+.1, .04, 1.0), (0, -.012, .5), r=.006)
        for i in range(8): W.box('void', (.004, .002, .96), (-w2+(i+.5)*hat[2]/8, -.033, .5), r=.0008)
        for i in range(6): W.box('alu', (hat[2], .022, .046), (0, .03, 2.145-.048*i), r=.010, seg=3)
        W.box('alu', (hat[2], .035, .05), (0, .03, 1.86), r=.008, seg=3)
        # servery behind
        paint('wl_serv', '#c9c2ac', .5); W.pic('wl_serv', 3.4, 1.8, (0, 1.9, 1.7)); [W.pic('wl_serv', 2.0, 1.8, (sx*1.6, .95, 1.7), (0, 0, -sx*pi/2)) for sx in (-1, 1)]; W.box('wl_serv', (3.4, 2., .02), (0, .95, 2.45)); W.box('ven', (3.2, .4, .04), (0, 1.68, 1.12), r=.006); W.box('ven', (3.2, .3, .03), (0, 1.74, 1.62), r=.006)
        for z, n in ((1.14, 24), (1.637, 26)):
            x = -1.3
            while x < 1.3: bottle(W, x, 1.72, z, sc=.9); x += r.uniform(.085, .13)
        emit('fridge', (.75, .9, 1.), 2.6); W.box('blk_paint', (.72, .05, .95), (.95, 1.42, 1.35), r=.01); W.pic('fridge', .62, .84, (.95, 1.39, 1.35))
        for zz in (1.02, 1.28, 1.54):
            for k in range(8): W.lathe(r.choice(['can_a', 'can_b', 'can_c']) if simple('can_a', '#1c5a34', .3, .6) and simple('can_b', '#b8b9bd', .25, .9) and simple('can_c', '#8f1a18', .3, .6) else '', [(0, 0), (.030, .002), (.033, .01), (.033, .11), (.027, .122), (0, .122)], (.69+k*.074, 1.35, zz), seg=18)
        glass('fr_gl', '#e8f2f6', .02); light('AREA', W.M @ Vector((0, .9, 2.40)), 34, kelvin(3700), 2.4, W.M @ Vector((0, .9, 0)), size_y=.5, name='servery')
        for bx in (-.55,):
            W.box('brass', (.46, .10, .006), (bx, -.10, 1.075), r=.002)
            for i, (t, b) in enumerate((('RS', '#14233f'), ('T', '#8f1a18'), ('L', '#c08a2a'))): beer_tap(W, bx-.16+i*.16, -.04, 1.077, b, W.jit(.03), t)
        for x, f, b in ((.25, .8, 'beer_lager'), (.42, .85, 'beer_lager'), (.60, .8, 'beer_ale')): pint(W, x, -.22, 1.072, f, b)
        jug(W, .95, -.16, 1.072, .8); W.pic(image('lest0', A['lest'], .4), .01, .01, (0, 5, 0))
    def honb(name, x, z, w, h):
        with W.at(x, Y1-.004, z):
            goldleaf('g_'+name, A[name], '#1d0f08', '#45260f', '#6d421e'); W.pic('g_'+name, w, h, (0, -.030, 0)); W.box('hon', (w, .024, h), (0, -.014, 0), r=.002)
            for sx in (-1, 1): W.box('hon', (.055, .05, h+.02), (sx*(w/2+.02), -.022, 0), r=.012, seg=4)
            for sz in (-1, 1): W.box('hon', (w+.13, .055, .055), (0, -.024, sz*(h/2+.02)), r=.012, seg=4)
            W.box('hon', (w+.22, .085, .035), (0, -.035, h/2+.065), r=.012, seg=4); W.box('brass', (.012, .01, .012), (-w/2+.01, -.034, -h/2+.01), r=.003)
            with W.at(0, -.02, h/2+.10): pic_lamp(W, min(.6, w*.55), 15)
    stand_flag(W, 'flag_m', 2.30, Y1-.32, .25); honb('hon2', 2.98, 1.66, .74, .95); honb('hon1', 7.75, 1.68, 1.10, 1.0); honb('hon3', 9.35, 1.66, .74, .95); honb('hon4', 10.6, 1.66, .70, .95)
    # trophy cabinet in the corner by the boards
    with W.at(1.18, Y1-.24, 0):
        w, d, H = 1.7, .42, 2.05; W.box('hon', (w, d, .72), (0, 0, .36), r=.008, seg=3); W.box('hon', (w+.06, d+.04, .05), (0, -.01, .74), r=.012, seg=4); W.box('hon', (w+.08, d+.06, .09), (0, -.01, H), r=.014, seg=4); W.box('baize_d', (w, .02, H-.75), (0, d/2-.01, (H+.75)/2), r=.002)
        for sx in (-1, 0, 1): W.box('hon', (.05, .045, H-.76), (sx*(w/2-.025), -d/2+.022, (H+.76)/2), r=.007, seg=3)
        for sx in (-1, 1): W.box('hon', (.045, d, H-.76), (sx*(w/2-.022), 0, (H+.76)/2), r=.007, seg=3); W.box('hon', (w/2-.09, .03, .60), (sx*w/4, -d/2-.006, .37), r=.012, seg=3); W.lathe('brass', [(.008, 0), (.012, .012), (0, .02)], (sx*.07, -d/2-.022, .5), (pi/2, 0, 0), 14); W.box('cab_gl', (w/2-.06, .004, H-.85), (sx*w/4, -d/2+.018, (H+.74)/2), r=.001)
        for z in (1.12, 1.52): W.box('cab_gl', (w-.08, d-.09, .008), (0, .01, z), r=.002)
        light('AREA', W.M @ Vector((0, -.12, H-.07)), 30, kelvin(3600), w-.2, W.M @ Vector((0, .05, .8)), size_y=.05, name='cabinet'); light('AREA', W.M @ Vector((0, -.15, 1.50)), 14, kelvin(3600), w-.2, W.M @ Vector((0, .05, .8)), size_y=.03, name='cabinet2')
        for z, S in ((.768, 1.), (1.126, .92), (1.526, .95)):
            x = -w/2+.15
            while x < w/2-.12:
                if abs(x) > .07: cup(W, x, W.jit(.05)+.02, z, S*r.uniform(.55, 1.0), r.choice(['silver', 'silver', 'silver', 'brass']), r.random() > .25, r.random() > .7)
                x += r.uniform(.15, .22)
        cup(W, -.60, 0, H+.045, 1.25, 'silver', True, True); cup(W, .62, .02, H+.045, .95, 'brass'); W.pic(image('lest', A['lest'], .35, coat=.5), .44, .108, (0, -.02, H+.105)); W.box('hon', (.48, .03, .15), (0, 0, H+.105), r=.006, seg=3)
    with W.at(1.18, Y1-.02, 2.46): poppy_wreath(W, .15)
    with W.at(1.18, Y1-.24, 0): w, d, H = 1.7, .42, 2.05
    with W.at(7.02, Y1-.004, 2.44): W.lathe('hon', [(.175, 0), (.178, .02), (.165, .04), (.150, .045), (.150, .03)], (0, 0, 0), (pi/2, 0, 0), 48); W.pic(image('clockf', A['clock'], .4), .212, .212, (0, -.03, 0)); W.lathe('cab_gl', [(.150, .042), (.08, .048), (0, .05)], (0, 0, 0), (pi/2, 0, 0), 40)
    with W.at(3.75, Y1-.062, .16) if False else W.at(5.0, Y1-.060, .16): plate(W, 'RETURNED SERVICES CLUB', 'SCALE 1:12', .30, .085)
    # telly over the hatch, exit sign
    m = image('telly', A['telly'], 0., 4.6)
    with W.at(6.72, Y1-.25, 2.32, -.5, .14): W.box('blk_paint', (.80, .05, .47), (0, .03, 0), r=.008, seg=3); W.pic(m, .76, .43, (0, .003, .004)); W.tube('blk_paint', [(0, .05, 0), (0, .28, .04)], .022, 10); light('AREA', W.M @ Vector((0, -.02, 0)), 9, (.6, .85, 1.), .74, W.M @ Vector((0, -2, 0)), size_y=.41, name='tv', grp='b')
    emit('exit', (.12, .9, .45), 2.2)
    with W.at(X1-.03, 2.9, 2.42, -pi/2): W.box('whitepl', (.42, .05, .17), (0, 0, 0), r=.01, seg=3); W.pic('exit', .38, .14, (0, -.027, 0)); W.text('whitepl', 'EXIT', .12, (0, -.030, 0), font='BarlowCondensed-SemiBold.ttf', ex=.001); light('AREA', W.M @ Vector((0, -.05, 0)), 3, (.2, 1., .5), .35, W.M @ Vector((0, -2, -.5)), size_y=.12, name='exitl', grp='b')
    # ---- side wall: windows with venetians, flags, wreath, portraits
    simple('slat', '#cfc8b4', .4, bump=.1); 
    for i, (x, z, w, h) in enumerate(win):
        with W.at(x, Y0, z, pi):
            window(W, w, h, 2, 1, 'alu' if False else 'whitepl', A['dusk%d' % (i % 2)], 1.5); a = .55
            for k in range(int(h/.042)): W.box('slat', (w-.03, .046, .0016), (0, .012, h/2-.03-k*.042), (a+W.jit(.05), W.jit(.004), 0), r=.0007)
            for sx in (-1, 1): W.tube('slat', [(sx*w*.33, .012, h/2), (sx*w*.33, .012, -h/2)], .0012, 4)
        light('AREA', (x, Y0+.08, z), 15, (.34, .55, 1.), w, (x, 0, .4), size_y=h, name='winl', grp='b')
    for x in (5.25, 8.55): hung_flag(W, fl, x, Y0+.03, 2.05, 1.5, .85, pi)
    with W.at(2.05, Y0+.004, 0, pi):
        with W.at(0, 0, 1.92): poppy_wreath(W)
        W.pic(image('lest', A['lest'], .35, coat=.5), .56, .137, (0, -.016, 1.50)); W.box('hon', (.61, .014, .185), (0, -.008, 1.50), r=.005, seg=3)
        with W.at(0, -.0, 2.24): pic_lamp(W, .34, 9)
    def hang(m, w, h, x, z, **k):
        with W.at(x, 0, z): frame_pic(W, image('ph_'+m, P(m), .5), w, h, **k)
    with W.at(X1-.012, 0, 0, -pi/2): hang('team', .62, .42, .9, 1.68); hang('bowls', .5, .34, .05, 1.70); hang('parade', .34, .44, -1.0, 1.68); hang('darts', .46, .33, 1.9, 1.66); [shield(W, -2.0-.33*k, 1.72, 0., .24) for k in range(5)]
    with W.at(11.75, Y1-.004, 0): hang('parade', .34, .44, 0, 1.7); hang('bowls', .5, .34, 1.0, 1.72)
    with W.at(.024, 0, 0, pi/2): hang('darts', .40, .29, -1.55, 1.78); hang('team', .5, .34, -2.35, 1.72); hang('parade', .26, .34, -3.1, 1.74); hang('bowls', .4, .28, -3.8, 1.72)
    # ---- tables and chairs
    dy = .42 if view == 'walk' else 0.
    TB = [(4.9, 1.75-dy, 0.02), (7.3, 1.80-dy*.5, -.03), (9.9, 1.72, .02), (5.4, -2.75+dy*.55, -.02), (7.8, -2.7, .03), (10.3, -2.75, 0.)]
    for i, (x, y, a) in enumerate(TB):
        trestle(W, x, y, a)
        for sx in (-.45, .45):
            for sg in (-1, 1): stack_chair(W, x+sx+W.jit(.07), y+sg*(.60+abs(W.jit(.09))), (0 if sg > 0 else pi)+W.jit(.16), 'v_burg' if (i % 2) else 'v_blue')
        jug(W, x+W.jit(.4), y+W.jit(.08), .735, r.uniform(.3, .8), r.choice(['beer_lager', 'beer_ale']))
        for k in range(5): px, py = x+r.uniform(-.75, .75), y+r.choice([-1, 1])*r.uniform(.14, .28); coaster(W, px, py, .735); pint(W, px, py, .737, r.uniform(.15, .8), r.choice(['beer_lager', 'beer_ale', 'beer_stout']))
        for c, h_ in (('tk_p', '#e6a5b4'), ('tk_y', '#e8d26a'), ('tk_b', '#9fc4e0')):
            simple(c, h_, .9, bump=0.); q0 = Vector((x+r.uniform(-.7, .7), y+W.jit(.25), .7365)); a0 = r.uniform(0, 3); [W.box(c, (.055, .028, .0008), (q0.x+.057*math.cos(a0)*k+.004*W.jit(1), q0.y+.057*math.sin(a0)*k, .7366+.0002*k), (0, W.jit(.05), a0+W.jit(.05)), r=.0003) for k in range(r.choice([2, 3, 5]))]
    # a stack of spare chairs against the far wall
    for k in range(6):
        with W.at(0, 0, .078*k): stack_chair(W, 12.9+.012*k, 3.2-.0*k, .3, 'v_blue' if k % 3 else 'v_burg')
    cloth('blazer', '#141c33', '#0c1122'); drape(W, 'blazer', 5.02, -2.02, .895, .44, .42, .5, W.jit(.1)); cloth('cardi', '#6a4a3a', '#4a3226'); drape(W, 'cardi', 7.7, 2.62, .895, .42, .38, .46, .1)
    W.build(); people(view)
    link_to(light('AREA', (X1/2, (Y0+Y1)/2, 1.2), 95, (1., .93, .82), 13., (X1/2, (Y0+Y1)/2, 4.), size_y=8., name='ceilfill', grp='a'), ('act', 'tbar', 'whitepl', 'wl_cream'), 'lk_ceil')
    link_to(light('AREA', (1.2, 1.1, 2.4), 60, kelvin(3800), 3.6, (0, 1.1, 1.7), size_y=.2, name='boardkey', grp='rest'), ('sis_', 'bd_', 'dt_', 'fl_r'), 'lk_board')
    fx = Vector((OCHE+.18, YB, 1.35)); keyp = Vector((1.30, YB-1.15, 2.55)); rimp = Vector((4.0, YB-1.5, 2.2)); rim2 = Vector((3.9, YB+1.25, 2.3)); fillp = Vector((.4, YB+1.4, 1.5))
    if view in ('pane', 'fig', 'env', 'white'):
        light('AREA', keyp, 22, kelvin(4000), .6, fx, name='key'); light('AREA', rimp, 44, (.45, .64, 1.), .5, fx, name='rim'); light('AREA', rim2, 22, kelvin(2900), .4, fx, name='rim2'); light('AREA', fillp, 6, kelvin(3600), 1.2, fx, name='fill')
    pc = Vector((OCHE+.18-3.5*math.cos(PY), YB-3.5*math.sin(PY), 1.27)); fw = (Vector((fx.x, fx.y, 1.27))-pc).normalized(); rt = fw.cross(Vector((0, 0, 1)))
    ps = lambda p: [round(float(v), 3) for v in (lambda d: (d.dot(rt), d.z, -d.dot(fw)))((p-fx).normalized())]
    J = dict(envGain=1.1, key=dict(dir=ps(keyp), color='#ffe6c8', intensity=2.6, kelvin=4000), rim=dict(dir=ps(rimp), color='#9dbcff', intensity=1.6), rim2=dict(dir=ps(rim2), color='#ffc98e', intensity=1.2), fill=dict(dir=ps(fillp), color='#ffe9d0', intensity=.5), shadow=dict(color='#07060a', opacity=.55), exposure=1.0, haze=dict(color='#2b2a2a', amount=.05))
    cams = dict(walk=dict(loc=(9.4, YB-1.2, 1.16), look=(0, YB+1.95, 0), vfov=65.5, pitch=1.5, shift=(0, -.075), focus=6.2, fstop=2., clip=.25),
        oche=dict(loc=(2.0, YB-5.1, 1.46), look=(1.08, 4.2, 0), vfov=54, shift=(0, -.07), focus=5.4, fstop=4., clip=.95),
        pane=dict(loc=tuple(pc), look=tuple(fx), vfov=20.9, focus=3.5, fstop=1.7, clip=1.2),
        card=dict(loc=(11.4, -3.9, 1.55), look=(.4, 1.6, 0), vfov=38, shift=(0, .02), focus=7., fstop=5.6), env=dict(loc=(OCHE+.18, YB, 1.42), look=tuple(fx+fw*5)))
    J['camera'] = {k: dict(height=v['loc'][2], vfov=v.get('vfov'), lensEq=round(12/math.tan(math.radians(v['vfov'])/2)) if v.get('vfov') else None, shiftY=v.get('shift', (0, 0))[1], pitch=v.get('pitch', 0)) for k, v in cams.items()}; J['groupNames'] = dict(a='tubes', b='windows and telly')
    J['floor'] = dict(y=0., player=[round(OCHE+.18, 3), YB], toPane=3.5); J['palette'] = 'burgundy, aged brass, warm white'
    return dict(cams=cams, json=J, exposure=.7, veil=(.0035, .0036, .0042), glow=.08, fig=dict(loc=(OCHE+.18, YB, 0), yaw=-pi/2), world=(.012, .013, .016))

def people(view):
    """walk picture: the lens is at x 9.6 looking to -x and a little to +y"""
    S = lambda k, x, y, yaw, **q: figure(k, (x, y, 0), yaw, **q); H = pi/2; elbow = dict(A=dict(R=(.25, .75, -.55)), F=dict(R=(-.35, .55, .75)))
    stand = dict(A=dict(R=(.25, .45, -.75), L=(.28, .1, -.95)), F=dict(R=(-.35, .85, .45), L=(.05, .3, -.9))); clap = dict(A=dict(L=(.4, .7, -.3), R=(.4, .7, -.3)), F=dict(L=(-.5, .7, .5), R=(-.5, .7, .5))); cheer = dict(A=dict(R=(.35, .45, .55), L=(.3, .3, -.8)), F=dict(R=(.05, .35, .95), L=(-.3, .8, .3)))
    pn = view in ('pane', 'fig', 'env', 'white'); W2 = World(78)
    def cup_(f, k='R', m='beer_lager'): p = f[2][k]; pint(W2, p.x, p.y, p.z-.075, .6, m)
    def jug_(f): p = f[2]['R']; jug(W2, p.x, p.y, p.z-.10, .75)
    S('tdave', 3.98, 3.50, pi-.75, look=-.7, arms=elbow); S('tfallon', 4.66, 3.62, pi+.75, height=1.62, look=.6)
    S('tjonny', 4.95, 5.35, .1, look=-.2, arms=dict(F=dict(R=(-.3, .9, .25), L=(-.2, .9, .1))))
    if not pn:      # a match on boards two and three: one throwing, one waiting with a glass, one pulling darts, one chalking
        thr = dict(A=dict(R=(.10, .92, .10), L=(.3, .1, -.95)), F=dict(R=(-.05, .30, .95), L=(-.1, .75, -.4))); S('tkayden', 2.62, BY[2], -H, look=.05, arms=thr); cup_(S('tpita', 3.16, BY[2]-.55, -1.0, look=.2, arms=stand)); S('tgaz', .86, BY[1]+.02, -H+.1, arms=dict(A=dict(R=(.1, .7, .55)), F=dict(R=(-.1, .75, .65)))); S('tpriya', 1.02, BY[2]+.62, -H-.5, look=.3, height=1.62, arms=dict(A=dict(R=(.1, .7, .3)), F=dict(R=(-.1, .75, .6))))
    if view != 'oche':
        if not pn: dy = .42 if view == 'walk' else 0.; cup_(S('tscott', 4.45, 2.42-dy, .05, pose='sit', seat=.47, look=-.3, arms=elbow), "R", 'beer_ale'); cup_(S('taroha', 5.36, 1.12-dy, pi-.1, pose='sit', seat=.47, look=.4, height=1.62, arms=elbow), "R", 'beer_lager'); cup_(S('tmatt', 5.40, 2.44-dy, 0., pose='sit', seat=.47, look=.35, arms=elbow), "R", 'beer_stout')
        cup_(S('tcody', 6.85, 2.45, 0, pose='sit', seat=.47, look=.3, arms=elbow), "R", 'beer_ale'); cup_(S('ttama', 7.75, 1.16, pi+.1, pose='sit', seat=.47, arms=elbow), "R", 'beer_ale'); cup_(S('trangi', 7.0, 1.12, pi-.1, pose='sit', seat=.47, look=-.3, height=1.66, arms=elbow), "R", 'beer_lager')
        if not pn: cup_(S('tkane', 4.95, -2.10+dy*.55, 0, pose='sit', seat=.47, look=-.5, arms=elbow), "R", 'beer_lager'); cup_(S('tshazza', 5.85, -3.42+dy*.55, pi, pose='sit', seat=.47, height=1.62, look=-.3, arms=elbow), "R", 'beer_stout'); cup_(S('tbigmal', 4.95, -3.40+dy*.55, pi, pose='sit', seat=.47, look=.3, arms=elbow), "R", 'beer_ale'); cup_(S('ttane', 5.85, -2.06+dy*.55, 0., pose='sit', seat=.47, look=.4, arms=elbow), "R", 'beer_lager')
        cup_(S('tblair', 8.25, -2.05, 0., pose='sit', seat=.47, look=.3, arms=elbow), "R", 'beer_stout'); cup_(S('tmaree', 7.35, -3.38, pi, pose='sit', seat=.47, height=1.62, arms=elbow), "R", 'beer_stout'); cup_(S('thone', 9.45, 2.40, 0, pose='sit', seat=.47, look=-.5, arms=elbow), "R", 'beer_stout')
        cup_(S('tjosh', 10.0, -2.05, .1, pose='sit', seat=.47, look=.2, arms=elbow), "R", 'beer_lager')
        if pn: S('tpete', 11.6, -.9, H+.7, look=.3); S('tgaz', 12.1, -1.5, -.5)
    if view == 'walk': S('tgraham', 7.1, YB-1.42, .5, look=-.6, arms=clap); jug_(S('thaupai', 6.7, YB+1.05, pi-.7, look=.6, arms=stand)); S('tpete', 3.4, YB-.95, .9, look=-.3, arms=clap)
    W2.build()

def foreground(W, view):
    sg = -1 if view == 'walk' else 1; x, y = sg*.62, 1.35; W.st[-1] = W.st[-1] @ Matrix.Translation((0, 0, .16)); trestle(W, x+sg*.35, y, .06); jug(W, x-sg*.22, y+.05, .735, .55); coaster(W, x-sg*.38, y-.16, .735); pint(W, x-sg*.38, y-.16, .737, .5, 'beer_lager'); pint(W, x-sg*.05, y-.20, .737, .3, 'beer_ale')
