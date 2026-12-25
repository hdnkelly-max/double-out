"""The six wearable rewards as shop pieces, for the reward line under a card: on a walnut hat block, or on the bar. Square crop, s4/look/cards/r/<cosmetic>.webp. Flights and barrels come from look-props."""
from common import *
class Block:
    """a milliner's head block with the few answers the wearables ask a figure for (rest units: figure height 1)"""
    S = 1.; H = 1.78; C, R = (0., 0., .80), (.104, .116, .142)
    def __init__(s, x=0, y=0, z=1.0, yaw=0): s.M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(yaw), 4, 'Z') @ Matrix.Scale(1.78, 4) @ Matrix.Translation((0, 0, -.62)); g = np.random.default_rng(2); q = g.normal(size=(6000, 3)); q /= np.linalg.norm(q, axis=1, keepdims=True); s.head_rest = q * s.R + s.C; s.tucked = s.eyez() + .055
    def head(s): return s.M
    def eyez(s): return .80
    def eyex(s): return (-.046, .046)
    def face(s, x, z): return -s.R[1] * math.sqrt(max(.02, 1 - (x / s.R[0]) ** 2 - ((z - s.C[2]) / s.R[2]) ** 2))
    def ring(s, z, pad=0., q=97): k = math.sqrt(max(.05, 1 - ((z - s.C[2]) / s.R[2]) ** 2)); return 0., 0., s.R[0] * k + pad, s.R[1] * k + pad
    def top(s): return s.C[2] + s.R[2]
    def build(s, W, m='blockw'):
        wood(m, '#4a2712', '#7a4824', '#a8703c', rough=(.30, .45), coat=.4, wear=.2)
        with W.m4(s.M): W.lathe(m, [(max(0., .110 * math.sqrt(max(0, 1 - t * t))), .80 + .142 * t) for t in np.linspace(-.86, 1, 40)], seg=72); W.lathe(m, [(0, .62), (.085, .62), (.088, .632), (.060, .645), (.050, .672), (.058, .690)], seg=60); W.lathe('brass', [(.0505, .652), (.054, .655), (.0505, .660)], seg=60)
def scene(W, size, z, az=-24, el=8, k=1., f=4.):
    bartop(W, .1, 1.0, -1.4, 1.4, .8, False); backbar(W, 2.1, -1.5, 1.5, rows=4); still(W, (0, 0, z), size, 'pub', az=az, el=el, scale=.62, f=f, k=k)
def on(wear, size=.80, z=1.32, **k):
    W = new(); metal('brass', '#b8863b', .2); F = Block(); F.build(W); wear(W, F); scene(W, size, z, **k)
@card
def wear_aviators(): on(lambda W, F: shades(W, F, 'aviator', '#d8a840', lens='#8a4a1c'), .74)
@card
def wear_flatcap(): on(lambda W, F: flatcap(W, F, '#6b5a44'), .80, 1.36)
@card
def wear_eyepatch():
    def w(W, F):
        vinyl('patch', '#101012', .42); ex, ez = F.eyex()[0], F.eyez()
        with W.m4(F.head()):
            def g(u, v): a, r = 2 * pi * u, v; x = ex + .036 * r * math.cos(a); z = ez + (.034 if math.sin(a) > 0 else .040) * r * math.sin(a); return (x, F.face(x, z) - .003 - .007 * (1 - r ** 2), z)
            W.grid('patch', g, 61, 14); W.tube('patch', [(lambda p: (p[0], p[1], p[2]))(g(u, 1)) for u in np.linspace(0, 1, 49)[:-1]], .0022, 6, True); n = F.R; pts = []
            for t in np.linspace(0, 2 * pi, 97)[:-1]: x = (F.R[0] + .003) * math.sin(t); z = ez + .012 + .050 * math.sin(t); k = math.sqrt(max(.05, 1 - ((z - .80) / F.R[2]) ** 2)); pts.append((x * k, -(F.R[1] + .003) * math.cos(t) * k, z))
            W.tube('patch', pts, .0030, 8, True)
    on(w, .74, az=20)
@card
def wear_mullet():
    def w(W, F):
        def p(g): t = g.uniform(-pi, pi); c = g.uniform(.12, 1.) ; a = abs(t) / pi; z = .80 + .142 * c; k = math.sqrt(max(0, 1 - c * c)); return ((.106 * k * math.sin(t), -.118 * k * math.cos(t), z), (math.sin(t) * k, -math.cos(t) * k, c * .8 + .2))
        def back(g): t = g.uniform(1.6, 2 * pi - 1.6); c = g.uniform(-.35, .35); k = math.sqrt(1 - c * c); return ((.106 * k * math.sin(t), -.118 * k * math.cos(t), .80 + .142 * c), (math.sin(t) * k, -math.cos(t) * k, .1))
        W.build(); hairstrands('mul', '#a8702c', F, p, .055, 5200, (0, .9, -.25), .5, .0012, '#d8a24a', 4); hairstrands('mulb', '#a8702c', F, back, .20, 4200, (0, .55, -1.3), .7, .0012, '#d8a24a', 5)
    on(w, .92, 1.28, az=-52)
@card
def wear_ciggie():
    W = new(); bartop(W, .1, 1.0, -1.4, 1.4, .8, False); glass('ashg', '#e8c890', .02, 1.5); simple('cigp', '#efeae0', .8); simple('cigf', '#c8843c', .8); emit('ember', (1., .28, .04), 2., 14.); food('ash', '#8a8782', '#4a4845', .95, 200., 1.)
    W.lathe('ashg', [(0, .008), (.050, .008), (.058, .030), (.066, .034), (.076, .030), (.074, .004), (.066, 0), (0, 0)], (0, 0, 1.0), seg=72); W.lathe('ash', [(0, .012), (.03, .011), (.045, .0085)], (.0, .0, 1.0), seg=40)
    a = V3((.078, -.050, 1.044)); d = V3((-.82, .50, -.13)).normalized(); W.tube('cigf', [a[:], (a + d * .026)[:]], .0062, 20); W.tube('cigp', [(a + d * .026)[:], (a + d * .082)[:]], .0062, 20); W.tube('ash', [(a + d * .082)[:], (a + d * .096)[:]], [.0061, .0050], 16); W.tube('ember', [(a + d * .0815)[:], (a + d * .0845)[:]], .00635, 16); q = a + d * .095
    smoke(W, [(q.x + .012 * math.sin(i * 1.1), q.y, q.z + .02 + i * .026, .030 + .012 * i) for i in range(8)], .6, 3, .5); beer_ = pint(W, -.20, .16, 1., .6, 'beer_ale'); backbar(W, 2.0, -1.5, 1.5, rows=4); still(W, (0, 0, 1.055), .27, 'pub', az=-14, el=20, scale=.34, f=6., k=1.05)
@card
def wear_towel():
    W = new(); im = Image.new('RGB', (600, 600), '#e9e3d4'); d = ImageDraw.Draw(im); [d.rectangle([q, 0, q + 26, 600], fill='#b3202a') for q in (60, 120, 454, 514)]; m = pic_mat('teat2', im, .95, bump=.3); W.tube('brass' if metal('brass', '#b8863b', .2) or 1 else '', [(-.9, -.02, 1.50), (.9, -.02, 1.50)], .012, 16); [W.lathe('brass', [(0, -.02), (.022, -.02), (.022, .02), (0, .02)], (x, .02, 1.50), (pi / 2, 0, 0), 24) for x in (-.26, .26)]
    for g, L in ((-1, .34), (1, .26)): W.grid(m, lambda u, v: ((u - .5) * .34 * (1 - .05 * v), -.02 + g * (.015 + .012 * v) + .010 * math.sin(u * 13 + 2 * v) * v, 1.512 - L * v - .008 * math.sin(u * 9) * v), 50, 30)
    W.grid(m, lambda u, v: ((u - .5) * .34, -.02 - .015 * math.cos(pi * v), 1.512 + .010 * math.sin(pi * v)), 50, 8); W.box('wd_dark', (4, .06, 3), (0, .08, 1.5)); [W.box('void', (.006, .07, 3), (x, .055, 1.5)) for x in np.arange(-1.5, 1.6, .17)]; still(W, (0, -.02, 1.38), .54, 'pub', az=-14, el=2, scale=.5, f=6., k=1.05)
