"""TOPS, YOUR PLACE: the dollhouse cutaway of the player's darts clubhouse. Nine rooms, three levels each, on one shared camera.
usage: python jobs/home_house.py <build> <style> [width=1200] [samples=96]           a whole picture (for the eye)
       python jobs/home_house.py plates <style> [width=1400] [samples=160] rooms=a,b,..   the shipped plates: one transparent module per room and level, on one camera
       python jobs/home_house.py base|scaffold shed [width] [samples]                     the empty base; the scaffolds that hold up a room with nothing under it
       python jobs/home_house.py people shed [px=230] [samples] keys=a,b                  a strip of poses per figure
  build = start | third | twothirds | done | or a list  oche:2,bar:1 ...      style = shed | lodge | penthouse
rooms (docs/look/HOME-DATA.md): oche bar cards trophy workshop stage lounge up yard"""
import sys, os, math, random, json
A_ = list(sys.argv); BUILD, STYLE = A_[1], A_[2]; WIDTH = int(A_[3]) if len(A_) > 3 else 1200; SAMP = int(A_[4]) if len(A_) > 4 else 96; KV = dict(a.split('=', 1) for a in A_ if '=' in a); STYLE = {'shed': 'rough', 'penthouse': 'pent'}.get(STYLE, STYLE); ONLY = None
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, '..', 'lib'), HERE]
sys.argv = [A_[0], 'shed', '5', '900', '32']
from homekit import *
import homekit as K
import home_rooms as HR
from home_rooms import bottle, pint, tumbler, notes, boots, carton, mug, plant, schist, bulb
OUT = os.environ.get('OUT', '.'); SITE = os.environ.get('SITE', '/tmp/art'); R = random.Random(5)
ROOMS = ['up', 'yard', 'cards', 'trophy', 'lounge', 'oche', 'bar', 'workshop', 'stage']
PRE = {'start': dict(oche=1), 'third': dict({r: 1 for r in ROOMS}, oche=2), 'twothirds': {r: 2 for r in ROOMS}, 'done': {r: 3 for r in ROOMS}}
LV = PRE.get(BUILD) or {a.split(':')[0]: int(a.split(':')[1]) for a in BUILD.split(',') if ':' in a}
DP, WTH, SLAB = 2.4, .12, .16
CELL = dict(oche=(-4.7, -1.5, 0, 2.18), bar=(-1.5, 2.1, 0, 2.34), workshop=(2.1, 4.7, 0, 2.34), cards=(-4.7, -1.5, 2.5, 4.84), trophy=(-1.5, 2.1, 2.5, 4.84), lounge=(2.1, 4.7, 2.5, 4.84), up=(-1.5, 4.7, 5.0, 7.0), stage=(-4.7, 4.7, -2.35, -.22), yard=(-4.7, -1.62, 5.0, 7.0))
M = {}
def mats():
    M.clear()   # reset() frees every material: a wall colour kept from the last room is a dead pointer
    M.update(ply=K.ply('ply', '#b08450', '#cfa06a', stain=.6), old=K.wood('old', '#4a392a', '#735b42', '#94795a', 'x', rough=.75, coat=0, vary=.25, grain=.42, bump=.15), oldz=K.wood('oldz', '#4a392a', '#735b42', '#94795a', 'z', rough=.75, coat=0, vary=.25, grain=.42, bump=.15), pine=K.wood('pine', '#8a6036', '#b5864f', '#d3a86c', 'x', rough=.55, coat=.05, vary=.18, grain=.42, bump=.15, knots=.5), pinez=K.wood('pinez', '#8a6036', '#b5864f', '#d3a86c', 'z', rough=.55, coat=.05, vary=.18, grain=.42, bump=.15, knots=.5),
        oak=K.wood('oak', '#4a2f18', '#7a5230', '#a37748', 'x', rough=.4, coat=.2, vary=.2, grain=.42, bump=.15, knots=.3), oakz=K.wood('oakz', '#4a2f18', '#7a5230', '#a37748', 'z', rough=.42, coat=.15, vary=.2, grain=.42, bump=.15, knots=.3), oaky=K.wood('oaky', '#4a2f18', '#7a5230', '#a37748', 'y', rough=.36, coat=.25, vary=.2, grain=.42, bump=.15, knots=.2), dark=K.wood('dark', '#1d110a', '#3a2412', '#56371c', 'x', rough=.35, coat=.3, vary=.15, grain=.42, bump=.15), darkz=K.wood('darkz', '#1d110a', '#3a2412', '#56371c', 'z', rough=.35, coat=.3, vary=.15, grain=.42, bump=.15),
        wal=K.wood('wal', '#22130b', '#3f2615', '#5f3e22', 'x', rough=.3, coat=.4, vary=.1, grain=.42, bump=.15), walz=K.wood('walz', '#22130b', '#3f2615', '#5f3e22', 'z', rough=.3, coat=.4, vary=.1, grain=.42, bump=.15), brass=K.metal('brass', '#b8893c', .26), steel=K.metal('steel', '#9a9d9f', .4), blk=K.plain('blk', '#121214', .4), blkm=K.metal('blkm', '#1a1a1c', .4), iron=K.painted('iron', '#77827f', '#6b3a20', .34, .45),
        conc=K.concrete('conc', '#4c4a46', '#77736b', .7), marb=K.marble('marb', '#1c1a1b', '#b08c58', .18, .9, .007, '#4a413a'), marw=K.marble('marw', '#d8d3c9', '#9a8a72', .2, .9, .008, '#c4bdb0'), white=K.plain('white', '#d6d1c7', .6), red=K.fabric('red', '#8a1a20', '#a3232a', 1, .5), green=K.fabric('green', '#16382c', '#1d4a3a', 1, .4), leather=K.plain('leather', '#5a2c15', .4, coat=.15, bump=.2, bscale=70), cream=K.fabric('cream', '#c9bfa9', '#d8cfbb', 1, .3), grey=K.fabric('grey', '#4a4a4c', '#5a5a5c', 1, .3), navy=K.fabric('navy', '#1a2740', '#22324f', 1, .4),
        paint=K.painted('paint2', '#c9c2ae', '#a5794a', .22, .55), dado=K.painted('dado', '#1d566f', '#a5794a', .3, .45), soil=K.concrete('soil', '#2a1c12', '#4a3423', .95), grass=grass(), st=[K.stone('sa'), K.stone('sb', ('#3c3a38', '#5d5a55', '#7f7a70', '#8d7f66')), K.stone('sc', ('#51453a', '#79664e', '#9a8667', '#6a6660'))])
def grass():
    m, nt, b = K._mat('grass'); v = K._map(nt, (1, 1, 1), False); n = K._noise(nt, v, 3.2, 8, .65); c = K._ramp(nt, n, [(.3, '#2c3514'), (.55, '#4f5a20'), (.75, '#7a7a34')]); nt.links.new(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .95; b.inputs['Sheen Weight'].default_value = .4; K._bump(nt, b, K._noise(nt, v, 120, 4), 1., .02); return m
W1, W2 = (1, .70, .42), (1, .60, .30)
ROOMC = dict(oche='#1d6479', bar='#a8521c', cards='#1f5c3c', trophy='#6d1a26', workshop='#d2b24a', stage='#7a1018', lounge='#27407e', up='#b98a80', yard='#c98a3a')
ROOML = dict(oche=(1, .76, .50), bar=(1, .56, .22), cards=(1, .80, .50), trophy=(1, .72, .34), workshop=(.92, .95, 1), stage=(1, .30, .22), lounge=(.86, .80, 1), up=(1, .68, .50), yard=(1, .64, .32))
def rwall(room, L, st):
    """the room's own colour: brushed on rough in the shed, panelled in the lodge, lacquered in the penthouse"""
    c = ROOMC[room]; k = 'w_' + room
    if k not in M: M[k] = K.painted(k, c, '#a5794a', {1: .42, 2: .12, 3: .0}[L] if st == 'rough' else 0, .55 if st != 'pent' else .22)
    if st == 'pent': M[k].node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = .4
    return M[k]
CUR = ['bar', 1]
FILLED = BUILD not in ('plates', 'base', 'scaffold')   # shipped plates carry NO cups and NO cards: the game draws the ones you really own into SLOTS
SLOTS = {}
def slot(k, x, y, z, h, w=None): SLOTS.setdefault(k, []).append((x, y, z, h, w or h * .62))
def shell(r, wall, floor, side, edge, lid=None, L=1, wallfn=None):
    """a room you can lift out: back wall in the room's colour, side walls, a floor with a thick front edge, a lid. The front edges are what the street sees: logs and stone, or steel and marble"""
    st = STYLE; x0, x1, z0, z1 = CELL[r]; CUR[:] = [r, L]; box(x0, x1, 0, DP + WTH, z0 - SLAB, z0, edge, .012)
    if floor is not None:
        n = int((x1 - x0 - .1) / .16); wd = (x1 - x0 - .1) / n
        if floor in (M['conc'], M['marb'], M['marw']): box(x0 + .05, x1 - .05, .02, DP, z0, z0 + .012, floor, .002)
        else: [box(x0 + .05 + k * wd + .001, x0 + .05 + (k + 1) * wd - .001, .02, DP, z0, z0 + .012, floor, .002) for k in range(n)]
    if wallfn: wallfn()
    else:
        w = rwall(r, L, st) if (L > 1 or st != 'rough') else M['ply']; n = {'rough': 3, 'lodge': int((x1 - x0) / .30), 'pent': 3}[st]; [box(x0 + (x1 - x0) * k / n + .003, x0 + (x1 - x0) * (k + 1) / n - .003, DP, DP + WTH, z0, z1, w, .006) for k in range(n)]
        if L > 1 or st != 'rough': d = {'rough': M['pine'], 'lodge': M['dark'], 'pent': M['brass']}[st]; box(x0 + WTH, x1 - WTH, DP - .03, DP, z0, z0 + .10, d, .004); box(x0 + WTH, x1 - WTH, DP - .03, DP, z1 - .12, z1 - .06, d, .004)
    box(x0, x0 + WTH, .0, DP, z0, z1, side, .008); box(x1 - WTH, x1, .0, DP, z0, z1, side, .008)
    if lid: box(x0 - .02, x1 + .02, -.02, DP + WTH, z1, z1 + .14, lid, .01)
    if st == 'lodge' and r != 'oche':
        schist(x0 - .01, x0 + .17, z0, z1, .02, M['st'], (.07, .15), (.09, .20), .07, 7 + int(x0 * 3)); schist(x1 - .17, x1 + .01, z0, z1, .02, M['st'], (.07, .15), (.09, .20), .07, 9 + int(x0 * 3)); cyl((x0 - .06, -.03, z0 - .08), (x1 + .06, -.03, z0 - .08), .095, M['oak'], 20); [cyl((x, -.16, z0 - .08), (x, .10, z0 - .08), .075, M['oaky'], 18) for x in (x0 + .09, x1 - .09)]
    if st == 'pent' and r != 'oche': box(x0, x1, -.05, .0, z0 - SLAB - .02, z0 + .02, M['marw'], .006); box(x0, x1, -.056, -.05, z0 - .04, z0 - .015, emis('edge', (1, .78, .50), 5), 0)
    return x0, x1, z0, z1, (x0 + x1) / 2
def corr(x0, x1, y0, y1, z0, z1, mat, name='cor'):
    """corrugated iron sheet, ribs down the slope (y)"""
    n = int((x1 - x0) / .024); v = []
    for k in range(n + 1): x = x0 + (x1 - x0) * k / n; d = .014 * math.sin(2 * math.pi * k / 4); v += [(x, y0, z0 + d), (x, y1, z1 + d)]
    o = mesh(name, v, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(n)], mat, True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .01; return o
def corrw(x, y0, y1, z0, z1, mat):
    n = int((y1 - y0) / .024); v = []
    for k in range(n + 1): y = y0 + (y1 - y0) * k / n; d = .012 * math.sin(2 * math.pi * k / 4); v += [(x + d, y, z0), (x + d, y, z1)]
    return mesh('corw', v, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(n)], mat, True)
def board(x, z, y, r=.30, ring=None, halo=None):
    """dartboard on a wall whose face is at y (looking down -y)"""
    m = bpy.data.materials.get('hb') or K.picture('hb', np_image('hb', dartboard_img(700)), .85); f = r * .74; lathe([(0, 0), (r, 0), (r, .045), (f, .055), (0, .05)], (x, y, z), M['blk'], 48, 'y'); n = 48; v = [(x, y - .058, z)] + [(x + f * math.cos(2 * math.pi * k / n), y - .058, z + f * math.sin(2 * math.pi * k / n)) for k in range(n)]
    mesh('bf', v, [(0, k + 1, (k + 1) % n + 1) for k in range(n)], m, uvs=[(.5, .5)] + [(.5 + .5 * math.cos(2 * math.pi * k / n), .5 + .5 * math.sin(2 * math.pi * k / n)) for k in range(n)]).data.flip_normals()
    if halo: lathe([(r * 1.04, .0), (r * 1.10, .0), (r * 1.10, .03), (r * 1.04, .03), (r * 1.04, 0)], (x, y, z), emis('halo', halo, 12), 64, 'y')
def lampy(x, y, z, top, p=14, col=W1, shade=None, r=.03): bulb(x, y, z, top, p, col, shade, None, r, 22)
def fill(x0, x1, z1, p, col=None, d=.7): col = ROOML[CUR[0]]; p = p * 1.35; a = area(((x0 + x1) / 2, d, z1 - .10), ((x0 + x1) / 2, 1.5, z1 - 2), (x1 - x0) * .7, p * 3.2, col, .7, 165); b = area(((x0 + x1) / 2, -.6, z1 - .5), ((x0 + x1) / 2, 2.2, z1 - 1.4), (x1 - x0) * .7, p * 1.3, col, .5, 120); return a
def festoon(x0, x1, y, z, n, sag=.12, p=.8):
    pts = []; k = n * 4
    for i in range(k + 1): u = i / k; f = (u * max(1, n // 4)) % 1; pts.append((x0 + (x1 - x0) * u, y, z - sag * 4 * f * (1 - f)))
    tube(pts, .006, M['blk'], 2)
    for i in range(2, k, 4): q = pts[i]; sphere((q[0], q[1], q[2] - .04), .026, emis('fs', (1, .60, .25), 16), 12); (point((q[0], q[1], q[2] - .05), p, W2, .03) if i % 8 == 2 else None)
def stool(x, y, z, seat, leg, h=.52): lathe([(0, h), (.12, h), (.125, h + .03), (.10, h + .05), (0, h + .05)], (x, y, z), seat, 24); [cyl((x + .10 * math.cos(a), y + .10 * math.sin(a), z), (x + .05 * math.cos(a), y + .05 * math.sin(a), z + h), .011, leg, 8) for a in (.8, 2.4, 3.9, 5.5)]
def frame(x, z, w, h, y, fm, img=None, col='#2a3a33'):
    box(x - w / 2, x + w / 2, y - .025, y, z - h / 2, z + h / 2, fm, .004); m = K.picture('fr%d' % R.randrange(10 ** 6), img, .4, coat=.3) if img is not None else K.plain('fc' + col, col, .5); q = .018; quad([(x - w / 2 + q, y - .027, z + h / 2 - q), (x + w / 2 - q, y - .027, z + h / 2 - q), (x + w / 2 - q, y - .027, z - h / 2 + q), (x - w / 2 + q, y - .027, z - h / 2 + q)], m)
def sign(x, z, w, h, y, lines, bg, fg, border=None, rot=0, glow=0):
    im = np_image('sg' + lines[0][0], text_img(lines, 900, int(900 * h / w), bg, fg, .12, border)); m = K.picture('sg' + lines[0][0], im, .4, emit=glow); o = quad([(-w / 2, 0, h / 2), (w / 2, 0, h / 2), (w / 2, 0, -h / 2), (-w / 2, 0, -h / 2)], m); o.location = (x, y - .021, z); o.rotation_euler = (0, rot, 0); b = box(x - w / 2 - .01, x + w / 2 + .01, y - .018, y, z - h / 2 - .01, z + h / 2 + .01, M['blk'], .003); b.rotation_euler = (0, rot, 0)
def trophy(x, y, z, h, m, kind=0):
    s = h / .40; b = M['blk']; lathe([(0, 0), (.075, 0), (.075, .05), (.06, .055), (.06, .09), (0, .09)], (x, y, z), b, 24).scale = (s, s, s)
    if kind == 0: lathe([(0, .09), (.045, .09), (.015, .13), (.014, .18), (.05, .21), (.085, .28), (.095, .38), (.088, .38), (.075, .29), (0, .22)], (x, y, z), m, 32).scale = (s, s, s); [tube([(x + e * .09 * s, y, z + .35 * s), (x + e * .15 * s, y, z + .33 * s), (x + e * .13 * s, y, z + .25 * s), (x + e * .07 * s, y, z + .25 * s)], .008 * s, m) for e in (-1, 1)]
    elif kind == 1: lathe([(0, .09), (.03, .09), (.012, .14), (.012, .24), (0, .24)], (x, y, z), m, 20).scale = (s, s, s); sphere((x, y, z + .30 * s), .065 * s, m, 20)
    else: cyl((x, y + .01, z + .25 * s), (x, y - .01, z + .25 * s), .13 * s, m, 32); cyl((x, y - .010, z + .25 * s), (x, y - .013, z + .25 * s), .10 * s, M['blk'], 32)
def cards_wall(x0, x1, z0, z1, y, nx, nz, fm, seed=1, key=None):
    rr = random.Random(seed); cw, ch = (x1 - x0) / nx, (z1 - z0) / nz; pal = ('#7a1f26', '#1f4a66', '#c08a2c', '#24563e', '#4a2f6a', '#b9b2a2', '#a8461f')
    for j in range(nz - 1, -1, -1):
        for i in range(nx):
            cx, cz = x0 + (i + .5) * cw, z0 + (j + .5) * ch; w = min(cw * .84, ch * .86 / 1.42); h = w * 1.42; c = rr.choice(pal); im = np_image('cd%d' % rr.randrange(10 ** 7), card_img(rr.randrange(4), c)) if FILLED else None
            if key: slot(key, cx, y - .028, cz - h / 2 + (.018 if fm else 0), h - (.036 if fm else 0), w - (.036 if fm else 0))
            if fm: frame(cx, cz, w, h, y, fm, im, '#1b211e')
            elif im: q = quad([(-w / 2, 0, h / 2), (w / 2, 0, h / 2), (w / 2, 0, -h / 2), (-w / 2, 0, -h / 2)], K.picture('cp%d' % rr.randrange(10 ** 7), im, .4)); q.location = (cx, y - .012, cz); q.rotation_euler = (0, rr.uniform(-.06, .06), 0)
            else: sphere((cx, y - .015, cz + h / 2 - .02), .016, M['red'], 10)
def card_img(k, c):
    from PIL import Image, ImageDraw, ImageFilter
    rgb = tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)); im = Image.new('RGB', (150, 214), (226, 196, 120)); d = ImageDraw.Draw(im); d.rectangle([8, 8, 142, 206], fill=rgb); d.polygon([(8, 150), (142, 60), (142, 206), (8, 206)], fill=tuple(int(q * .6) for q in rgb)); sk = (214, 160, 128); d.ellipse([46, 44, 104, 116], fill=sk); d.pieslice([44, 38, 106, 96], 180, 360, fill=(50, 32, 22)); d.rounded_rectangle([34, 112, 116, 176], 18, fill=(24, 24, 28)); d.rectangle([8, 176, 142, 206], fill=(18, 18, 20)); return np.asarray(im.filter(ImageFilter.GaussianBlur(.6)), np.float32) / 255
def sofa(x, y, z, m, w=1.5, rot=0, s=1.):
    p = bpy.data.objects.new('sofa', None); link(p); 
    for q in ((-w / 2, w / 2, -.30, .30, .06, .22, .03), (-w / 2, w / 2, .16, .32, .20, .56, .05), (-w / 2, -w / 2 + .14, -.30, .32, .16, .42, .045), (w / 2 - .14, w / 2, -.30, .32, .16, .42, .045), (-w / 2 + .14, 0, -.30, .18, .22, .33, .04), (0, w / 2 - .14, -.30, .18, .22, .33, .04)): o = bevel(box(q[0], q[1], q[2], q[3], q[4], q[5], m, 0), q[6], 4); o.parent = p
    p.location = (x, y, z); p.rotation_euler = (0, 0, rot); p.scale = (s, s, s)
def table(x, y, z, w, d, h, top, leg): box(x - w / 2, x + w / 2, y - d / 2, y + d / 2, z + h - .03, z + h, top, .006); [box(x + a * (w / 2 - .04) - .016, x + a * (w / 2 - .04) + .016, y + b * (d / 2 - .04) - .016, y + b * (d / 2 - .04) + .016, z, z + h - .03, leg, .003) for a in (-1, 1) for b in (-1, 1)]
def rugm(kind, x0, x1, y0, y1, z): HR.rug(kind, x0, x1, y1, y0, z + .014)

# ------------------------------------------------------------------ people: the same bobbleheads, posed by hand
CHARS = [os.path.join(HERE, '..', '..', 's4/look/chars'), os.path.join(SITE, 'assets/chars'), os.path.join(SITE, 'chars')]   # the rebuilt figures first: shirts, trim and pores are in their pictures
def glb(key): return next((q for q in (os.path.join(d, key + '.glb') for d in CHARS) if os.path.exists(q)), None)
def person(key, x, y, z, rot=0, pose='stand', h=1.55):
    """rot 0 looks at us, + looks to our right, whatever way the model was built"""
    p = glb(key)
    if not p: return None
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=p); new = [o for o in bpy.data.objects if o not in before]; arm = next(o for o in new if o.type == 'ARMATURE'); dead = [o for o in new if o.type == 'MESH' and 'cosphere' in o.name]; new = [o for o in new if o not in dead]; [bpy.data.objects.remove(o) for o in dead]
    for o in new:   # blue of the packed map is an eye mask in this set, not metal
        for m in (o.data.materials if o.type == 'MESH' else ()):
            b = next((q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'), None) if m else None
            if b: [m.node_tree.links.remove(q) for q in list(b.inputs['Metallic'].links)]; b.inputs['Metallic'].default_value = 0
    arm.animation_data_clear(); pb = arm.pose.bones; B_ = lambda n: pb.get('mixamorig:' + n)
    for q in pb: q.matrix_basis.identity()
    from mathutils import Matrix
    def turn(n, ax, deg): bpy.context.view_layer.update(); q = B_(n); hd = q.head.copy(); q.matrix = Matrix.Translation(hd) @ Matrix.Rotation(math.radians(deg), 4, AX[ax]) @ Matrix.Translation(-hd) @ q.matrix
    bpy.context.view_layer.update(); lat = (B_('LeftArm').head - B_('RightArm').head); lat.z = 0; lat.normalize(); fwd = lat.cross(Vector((0, 0, 1))); phi = math.atan2(fwd.y, fwd.x) + math.pi / 2; AX = {'X': lat, 'Y': -fwd, 'Z': Vector((0, 0, 1))}
    lift = 0
    def arms(which, up, bend, out=0):
        s = {'Left': 1, 'Right': -1}[which]; turn(which + 'Arm', 'Y', -s * out); turn(which + 'Arm', 'X', -up); turn(which + 'ForeArm', 'X', -bend)
    if pose == 'pint': arms('Right', 18, 95); arms('Left', 4, 14, 4); turn('Head', 'Z', 8)
    elif pose == 'cheer': arms('Right', 150, 25, 24); arms('Left', 148, 30, 24); turn('Head', 'X', 8)
    elif pose == 'fist': arms('Right', 60, 95, 10); arms('Left', 6, 20, 5)
    elif pose == 'throw': arms('Right', 78, 88); arms('Left', 6, 10, 4)
    elif pose == 'talk': arms('Right', 28, 70, 12); arms('Left', 14, 40, 8); turn('Head', 'Z', -12)
    elif pose == 'sit': [turn(s + 'UpLeg', 'X', -84) for s in ('Left', 'Right')]; [turn(s + 'Leg', 'X', 84) for s in ('Left', 'Right')]; arms('Right', 22, 60); arms('Left', 22, 50); lift = -.20
    elif pose == 'lie': pass
    else: arms('Right', 3, 14, 5); arms('Left', 3, 14, 5)
    e = bpy.data.objects.new('per', None); link(e); arm.parent = e; [setattr(o, 'parent', arm) for o in bpy.data.objects if o in new and o.type == 'MESH' and o.parent is None]; e.location = (x, y, z + lift * h); e.rotation_euler = (0, 0, rot - phi); e.scale = (h,) * 3; return e

# ------------------------------------------------------------------ the rooms
def oche(L):
    st = STYLE if L == 3 else 'rough'; x0, x1, z0, z1 = CELL['oche']; cx = (x0 + x1) / 2
    CUR[:] = ['oche', L]; wall = M['ply'] if L == 1 else rwall('oche', L, 'rough')
    def wf():
        if False: schist(x0 + .1, x1 - .1, z0, z1, DP, M['st'], (.06, .16), (.14, .42), .06, 4); box(x0, x1, DP, DP + WTH, z0, z1, M['conc'], 0)
        else: n = 3; [box(x0 + (x1 - x0) * k / n + .002, x0 + (x1 - x0) * (k + 1) / n - .002, DP, DP + WTH, z0, z1, wall, .003) for k in range(n)]
    shell('oche', wall, M['conc'] if L < 3 or st == 'pent' else M['oaky'], M['oldz'], M['old'], None, L, wf); corrw(x0 - .012, 0, DP + .1, 0, z1, M['iron'])   # the shed's own iron stays for good
    if 'cards' not in LV or True:   # the lean-to roof
        corr(x0 - .16, x1 + (.12 if 'bar' not in LV else -.02), -.22, DP + .2, z1 + .02, z1 + .26 if 'cards' not in LV else z1 + .10, M['iron']); [box(x0 - .1, x1, y - .03, y + .03, z1 - .10, z1 - .01, M['old'], .004) for y in (.05, 1.2, 2.3)]
    if L >= 2: box(x0 + .12, x1 - .12, DP - .014, DP, z0, .62, M['dado'], .002) if L == 2 else None; box(x0 + .12, x1 - .12, DP - .03, DP, .62, .66, M['pine'] if L == 2 else M['brass'], .003)
    bz = 1.10; bxx = cx + .25; board(bxx, bz, DP, .30 if L < 3 else .34, halo=(1, .74, .46) if L == 3 else None); bk = R
    lampy(bxx, 1.5, 1.92 if L < 3 else 2.0, z1, 16, W1, K.painted('shd', '#24493a', '#222', .1, .3) if L > 1 else None); spot((bxx, .6, 2.0), (bxx, DP, bz), 26, (1, .80, .58), 36, .8)
    box(bxx - .26, bxx + .26, .30, .33, z0, z0 + .03, M['brass'] if L == 3 else M['pine'], .003); 
    if L >= 2: rugm('worn' if L == 2 else ('club' if st == 'lodge' else 'black'), bxx - .28, bxx + .28, .36, 2.1, z0)
    if L == 1:   # everything he owns: a bench, a crate, a bucket for the drip
        table(x0 + .62, 2.05, z0, .8, .5, .60, M['old'], M['oldz']); mug(x0 + .45, 1.95, z0 + .60, '#b9b2a2'); pint(x0 + .75, 1.95, z0 + .60); lathe([(0, 0), (.08, 0), (.105, .19), (.112, .19), (.08, .01), (0, .01)], (x1 - .5, .8, z0), M['steel'], 28); carton(x1 - .55, x1 - .2, 1.7, 2.1, z0, z0 + .28, 'XMAS'); box(x0 + .25, x0 + .55, .5, .8, z0, z0 + .24, M['old'], .004)
    else:
        fr = K.painted('frg', '#2d6b7e' if L == 2 else ('#22382e' if st == 'lodge' else '#17181c'), '#333', 0, .25); bevel(box(x0 + .18, x0 + .66, 1.8, 2.34, z0 + .03, z0 + 1.10, fr, 0), .05, 4); cyl((x0 + .24, 1.78, z0 + .7), (x0 + .24, 1.78, z0 + .95), .01, M['steel'], 10); [bottle(x0 + .30 + k * .1, 2.05, z0 + 1.10, '#3a1f08') for k in range(3)]
        sign(x0 + .66, 1.62, .62, .50, DP, (('KAURI ARMS', .8), ('DARTS NIGHT', 1.1), ('THURSDAYS', .7)), '#e9dcbc', '#8a1a20', '#8a1a20'); frame(x1 - .52, 1.35, .42, .56, DP, M['old'], np_image('scb', text_img((('HOME  AWAY', .8), ('501   501', 1), ('441   381', 1), ('316   284', 1)), 420, 560, (24, 30, 28), (208, 210, 204), .08))); table(x1 - .45, 1.9, z0, .5, .5, .55, M['pine'] if L == 2 else M['dark'], M['blk']); HR.darts_case(x1 - .45, 1.8, z0 + .55)
        if L == 3: [(box(x0 + .30 + k * .34, x0 + .56 + k * .34, .75, 1.0, z0 + .25, z0 + .29, M['red'], .01), box(x0 + .30 + k * .34, x0 + .56 + k * .34, .98, 1.02, z0 + .29, z0 + .60, M['red'], .01), box(x0 + .41 + k * .34, x0 + .45 + k * .34, .85, .9, z0, z0 + .25, M['blkm'], .003)) for k in range(3)]
        if L == 3: sign(x0 + .62, 1.02 + 1.14, .9, .16, DP - .02, (('180',),) and (('ONE HUNDRED AND EIGHTY', 1),), '#0d0d0f', '#ffd9a0', None, 0, 2.2)
    fill(x0, x1, z1, 7 if L < 3 else 12)
def bar(L):
    st = STYLE; wall = {'rough': M['ply'], 'lodge': M['oakz'], 'pent': M['walz']}[st]; x0, x1, z0, z1, cx = shell('bar', wall, M['conc'] if L == 1 else M['oaky'] if st == 'lodge' else M['marb'], {'rough': M['oldz'], 'lodge': M['oakz'], 'pent': M['blkm']}[st], {'rough': M['old'], 'lodge': M['dark'], 'pent': M['marw']}[st], {'rough': M['old'], 'lodge': M['dark'], 'pent': M['white']}[st], L)
    bx0, bx1, by = x0 + .55, x1 - .55, 1.35; top = {'rough': M['old'], 'lodge': M['dark'], 'pent': M['marb']}[st]
    if L == 1:
        box(bx0, bx1, by - .2, by + .2, .68, .73, top, .008); [lathe([(0, 0), (.17, 0), (.20, .15), (.20, .5), (.17, .68), (0, .68)], (x, by, 0), M['steel'], 32) for x in (bx0 + .28, bx1 - .28)]; [box(x0 + .5, x1 - .5, DP - .22, DP, z, z + .03, M['old'], .004) for z in (1.15, 1.5)]
    else:
        box(bx0, bx1, by - .20, by + .16, .05, .70, {'rough': M['pinez'], 'lodge': M['oakz'], 'pent': M['walz']}[st], .006); [box(bx0 + (bx1 - bx0) * (k + .08) / 5, bx0 + (bx1 - bx0) * (k + .92) / 5, by - .215, by - .19, .14, .62, {'rough': M['dado'], 'lodge': M['dark'], 'pent': M['marb']}[st], .006) for k in range(5)]; box(bx0 - .06, bx1 + .06, by - .28, by + .20, .70, .76, top, .012); tube([(bx0, by - .30, .16), (cx, by - .30, .16), (bx1, by - .30, .16)], .014, M['brass'], 2); box(bx0, bx1, by - .235, by - .225, .665, .672, emis('bled', (1, .70, .40), 6), 0)
        bb0, bb1 = x0 + .3, x1 - .3; box(bb0, bb1, DP - .28, DP, 0, .66, {'rough': M['pine'], 'lodge': M['dark'], 'pent': M['wal']}[st], .006); [box(bb0, bb1, DP - .24, DP, z, z + .03, {'rough': M['pine'], 'lodge': M['dark'], 'pent': M['marb']}[st], .004) for z in (1.05, 1.42) + ((1.78,) if L == 3 else ())]; [(box(bb0 + .03, bb1 - .03, DP - .235, DP - .228, z - .006, z - .001, emis('sl', (1, .70, .40), 8), 0), area((cx, DP - .2, z - .01), (cx, DP - .02, z - .3), bb1 - bb0, 5, W1, .02)) for z in (1.05, 1.42) + ((1.78,) if L == 3 else ())]
        for k in range(3 if L == 2 else 5): tx = cx - .3 + k * .15; cyl((tx, by, .76), (tx, by, .96), .012, M['brass'], 12); cyl((tx, by, .94), (tx, by - .07, .93), .009, M['brass'], 10); box(tx - .014, tx + .014, by - .014, by + .014, .96, 1.07, (M['red'], M['green'], M['navy'], M['cream'], M['blk'])[k], .004)
    cols = ('#3a1f08', '#23480f', '#7a4a10', '#8a8f94', '#5a1210', '#c9a45a')
    for z in ((1.18, 1.53) if L == 1 else (1.08, 1.45) + ((1.81,) if L == 3 else ())):
        n = {1: 7, 2: 14, 3: 17}[L]; [bottle(x0 + .5 + (x1 - x0 - 1.) * k / (n - 1), DP - .11, z, R.choice(cols), s=R.uniform(.8, 1.1)) for k in range(n) if R.random() < .9]
    for k in range({1: 2, 2: 4, 3: 4}[L]): stool(bx0 + .30 + k * (bx1 - bx0 - .6) / max(1, {1: 1, 2: 3, 3: 3}[L]), by - .62, z0 + .012, M['leather'] if L > 1 else M['old'], M['brass'] if st == 'pent' else M['blk'])
    [pint(bx0 + .2 + k * .55, by - .08, .735 if L == 1 else .765, .75) for k in range(3 if L < 3 else 5) if bx0 + .2 + k * .55 < bx1 - .1]
    if L >= 2: tx = x1 - .52; box(tx - .34, tx + .34, DP - .34, DP - .29, 1.52, 1.92, M['blk'], .008); quad([(tx - .32, DP - .345, 1.90), (tx + .32, DP - .345, 1.90), (tx + .32, DP - .345, 1.54), (tx - .32, DP - .345, 1.54)], K.picture('tv', np_image('tv', HR.photo_img(1)), emit=2.2))
    if L == 1: box(x1 - .62, x1 - .18, 1.5, 1.95, 0, .36, K.plain('bin', '#2f6fb0', .4), .02); box(x1 - .63, x1 - .17, 1.49, 1.96, .36, .42, M['white'], .02)
    if L == 1: festoon(x0 + .15, x1 - .15, .35, z1 - .10, 12); sign(cx, 2.02, 1.0, .22, DP, (('THE BAR (NO TAB)', 1),), '#3a2a1a', '#e9dcc0', None, .03); lampy(cx, 1.2, 1.86, z1, 13)
    else:
        for k in range(2 if L == 2 else 3): lampy(bx0 + (bx1 - bx0) * (k + .5) / (2 if L == 2 else 3), by - .05, 1.62, z1, 13, W1, M['brass'] if st == 'pent' else K.painted('shb', '#24493a', '#222', .05, .25))
        if L == 3: sign(cx, 2.10, 1.5, .26, DP - .02, (('THE KAURI BAR', 1),), '#120d0a', '#ffcf8a', None, 0, 2.4)
    fill(x0, x1, z1, {1: 6, 2: 13, 3: 18}[L])
def shop(L):
    st = STYLE; x0, x1, z0, z1, cx = shell('workshop', {'rough': M['conc'], 'lodge': M['oakz'], 'pent': M['white']}[st], M['conc'] if st != 'lodge' else M['oaky'], {'rough': M['oldz'], 'lodge': M['oakz'], 'pent': M['blkm']}[st], {'rough': M['old'], 'lodge': M['dark'], 'pent': M['marw']}[st], {'rough': M['old'], 'lodge': M['dark'], 'pent': M['white']}[st], L)
    top = {'rough': M['old'], 'lodge': M['oak'], 'pent': M['blk']}[st]; table(cx, 1.95, z0, x1 - x0 - .5, .62, .68, top, M['oldz'] if L == 1 else M['blkm'])
    pb = K.plain('peg', '#8a6a44' if st != 'pent' else '#24262b', .7); box(x0 + .35, x1 - .35, DP - .03, DP, 1.0, 1.95, pb, .003); fl = ('#c12a2a', '#1d6a8a', '#d7b13c', '#e9e6df', '#2d7a4a', '#7a3aa0', '#e07a1f')
    nx = {1: 5, 2: 9, 3: 12}[L]; nz = {1: 2, 2: 4, 3: 5}[L]
    for i in range(nx):
        for j in range(nz): x = x0 + .47 + (x1 - x0 - .94) * i / (nx - 1); z = 1.12 + .72 * j / max(1, nz - 1); c = R.choice(fl); o = box(x - .032, x + .032, DP - .045, DP - .040, z - .04, z + .04, K.plain('fw' + c, c, .35, coat=.4), .006); o.rotation_euler = (0, .785 if L > 1 else R.uniform(0, 1.5), 0)
    tz = z0 + .68; [cyl((x0 + .6 + k * .11, 1.8, tz + .012), (x0 + .6 + k * .11, 1.95, tz + .012), .009, M['steel'], 10) for k in range(5)]; box(x1 - .85, x1 - .45, 1.8, 2.1, tz, tz + .12, M['steel'], .01); cyl((x1 - .65, 1.75, tz + .16), (x1 - .65, 2.05, tz + .16), .035, M['steel'], 18); HR.darts_case(cx - .05, 1.8, tz)
    tube([(cx + .22, 2.1, tz), (cx + .2, 2.08, tz + .28), (cx + .06, 1.95, tz + .40)], .009, M['blk']); lathe([(.02, .05), (.07, 0), (.066, 0), (.018, .045)], (cx + .04, 1.93, tz + .35), M['red'] if L == 1 else M['brass'], 24); point((cx + .04, 1.93, tz + .34), 7, W1, .03); stool(cx - .1, 1.35, z0 + .012, M['leather'], M['blk'], .42)
    if L >= 2: [box(x0 + .3, x0 + .75, 1.72, 2.2, z0 + .06 + k * .15, z0 + .19 + k * .15, M['blkm'] if st == 'pent' else M['oak'], .006) for k in range(4)]
    if L >= 2: px_ = cx - .75; box(px_ - .16, px_ + .16, 1.75, 2.1, tz, tz + .06, M['blk'], .008); cyl((px_, 1.95, tz), (px_, 1.95, tz + .42), .022, M['steel'], 14); box(px_ - .15, px_ + .15, 1.78, 2.05, tz + .22, tz + .27, M['red'], .01); tube([(px_, 1.9, tz + .40), (px_ + .10, 1.8, tz + .46), (px_ + .24, 1.7, tz + .44)], .012, M['steel'])
    if L == 3:
        gx = x1 - .62; box(gx - .30, gx + .30, .45, .85, z0, z0 + .62, M['walz'] if st == 'pent' else M['dark'], .006); g = K.glass('dg', '#f4f7f7', .02); [quad(q, g) for q in ([(gx - .29, .46, z0 + .95), (gx + .29, .46, z0 + .95), (gx + .29, .46, z0 + .62), (gx - .29, .46, z0 + .62)],)]; [cyl((gx - .2 + k * .1, .62, z0 + .66), (gx - .2 + k * .1, .62, z0 + .84), .012, M['brass'] if k % 2 else M['steel'], 14) for k in range(5)]; area((gx, .6, z0 + .94), (gx, .65, z0 + .6), .5, 4, (1, .9, .8), .1); sign(cx, 2.14, 1.2, .18, DP, (('FLIGHT STUDIO', 1),), '#0d0d0f', '#9fd8ff', None, 0, 2.4)
    lampy(cx - .5, 1.3, 1.85, z1, 12, W1 if st != 'pent' else (1, .86, .70), M['steel'] if L > 1 else None); fill(x0, x1, z1, {1: 6, 2: 12, 3: 17}[L])
def troph(L):
    st = STYLE
    def wf():
        x0, x1, z0, z1 = CELL['trophy']; n = 6; w = rwall('trophy', L, st) if (L > 1 or st != 'rough') else M['ply']; [box(x0 + (x1 - x0) * k / n + .003, x0 + (x1 - x0) * (k + 1) / n - .003, DP, DP + WTH, z0, z1, w, .006) for k in range(n)]
    x0, x1, z0, z1, cx = shell('trophy', None, {'rough': M['pine'], 'lodge': M['oaky'], 'pent': M['marb']}[st], {'rough': M['oldz'], 'lodge': M['oakz'], 'pent': M['blkm']}[st], {'rough': M['pine'], 'lodge': M['dark'], 'pent': M['marw']}[st], {'rough': M['old'], 'lodge': M['dark'], 'pent': M['white']}[st], L, wf)
    gold, silv, brz = K.metal('gold', '#d9a743', .18, .1), K.metal('silv', '#c9ccd0', .16, .1), K.metal('brz', '#a86a38', .25, .1); ms = (gold, silv, brz)
    if L == 1:
        box(cx - 1.0, cx + 1.0, DP - .24, DP, z0 + 1.2, z0 + 1.24, M['pine'], .005); [(slot('trophy_1', cx + (k - 1) * .5, DP - .12, z0 + 1.24, .40), trophy(cx - .5 + k * .5, DP - .12, z0 + 1.24, .30, ms[(k + 1) % 3], k % 3) if FILLED else None) for k in (1, 0, 2)]; carton(x0 + .4, x0 + .85, 1.5, 1.95, z0, z0 + .36, 'TROPHIES'); carton(x0 + .5, x0 + .82, 1.55, 1.9, z0 + .36, z0 + .58, 'MORE'); lampy(cx, 1.4, z0 + 1.85, z1, 13); sign(x1 - .75, z0 + 1.6, .6, .3, DP, (('LEAVE', 1), ('ROOM', 1)), '#e9dfc4', '#8a1a20', None, -.05)
    else:
        cab = {'rough': M['pine'], 'lodge': M['dark'], 'pent': M['wal']}[st]; cols_ = 3 if L == 3 else 2; seg = (x1 - x0 - .5) / 3
        for c in ((0, 2) if L == 2 else (0, 1, 2)):
            a = x0 + .25 + c * seg + .04; b_ = a + seg - .08; box(a, b_, DP - .30, DP, z0, z0 + .30, cab, .006); box(a, b_, DP - .02, DP, z0 + .3, z0 + 2.05, cab, 0); [box(q, q + .03, DP - .28, DP, z0 + .3, z0 + 2.05, cab, .003) for q in (a, b_ - .03)]; box(a - .02, b_ + .02, DP - .32, DP, z0 + 2.05, z0 + 2.10, cab if L == 2 else M['brass'], .005)
            for r_ in range(4): z = z0 + .30 + r_ * .44; box(a, b_, DP - .27, DP, z, z + .02, cab, .002); box(a + .04, b_ - .04, DP - .27, DP - .262, z + .425, z + .432, emis('tl', (1, .76, .48), 9), 0); area(((a + b_) / 2, DP - .22, z + .42), ((a + b_) / 2, DP - .1, z), b_ - a - .1, 3.6, W1, .02); [(slot('trophy_%d' % L, a + (b_ - a) * (k + .5) / 3, DP - .14, z + .02, .37), trophy(a + (b_ - a) * (k + .5) / 3, DP - .14, z + .02, R.uniform(.26, .36), R.choice(ms), R.randrange(3)) if FILLED and (L == 3 or R.random() < .7) else None) for k in (1, 0, 2)]
        px = cx; box(px - .24, px + .24, .78, 1.26, z0, z0 + .55, cab if st != 'pent' else M['marb'], .008); box(px - .26, px + .26, .76, 1.28, z0 + .53, z0 + .56, M['brass'], .003); slot('plinth_%d' % L, px, 1.02, z0 + .56, .62 if L == 3 else .46, .60); (trophy(px, 1.02, z0 + .56, .62 if L == 3 else .42, gold if L == 3 else silv, 0) if FILLED else None); spot((px, .3, z1 - .1), (px, 1.05, z0 + .8), 46, (1, .84, .60), 30, .5)
        if L == 3: rugm('club' if st == 'lodge' else 'silk', cx - .9, cx + .9, .25, 1.7, z0); [cyl((cx + e, .55, z0), (cx + e, .55, z0 + .5), .012, M['brass'], 12) for e in (-.45, .45)]; tube([(cx - .45, .55, z0 + .47), (cx, .55, z0 + .34), (cx + .45, .55, z0 + .47)], .014, M['red'])
    fill(x0, x1, z1, {1: 5, 2: 9, 3: 14}[L])
def cardr(L):
    st = STYLE; x0, x1, z0, z1, cx = shell('cards', {'rough': M['ply'], 'lodge': M['green'], 'pent': M['white']}[st], {'rough': M['pine'], 'lodge': M['oaky'], 'pent': M['oaky']}[st], {'rough': M['oldz'], 'lodge': M['oakz'], 'pent': M['blkm']}[st], {'rough': M['pine'], 'lodge': M['dark'], 'pent': M['marw']}[st], {'rough': M['old'], 'lodge': M['dark'], 'pent': M['white']}[st], L)
    if L == 1: ck = K.fabric('cork', '#8a6038', '#a87a4a', 1, 0); box(cx - .75, cx + .75, DP - .02, DP, z0 + .85, z0 + 1.85, ck, .004); cards_wall(cx - .68, cx + .68, z0 + .92, z0 + 1.78, DP - .02, 3, 1, None, 5, 'cards_1'); table(cx - .3, 1.2, z0, .9, .6, .45, M['pine'], M['pinez']); lampy(cx, 1.3, z0 + 1.85, z1, 12)
    else:
        nx, nz = (4, 2) if L == 2 else (5, 3); cards_wall(x0 + (.45 if L == 2 else .32), x1 - (.45 if L == 2 else .62), z0 + (.62 if L == 2 else .30), z0 + 2.0, DP, nx, nz, M['brass'] if st == 'pent' or L == 3 else M['oak'], 6, 'cards_%d' % L); table(cx, 1.15, z0, 1.2, .7, .5, M['green'] if L == 3 else M['oak'], M['dark']); [spot((x0 + .5 + k * .75, .9, z1 - .1), (x0 + .5 + k * .75, DP, z0 + 1.2), 12, (1, .84, .62), 50, .8) for k in range(4)]; lampy(cx, 1.15, z0 + 1.42, z1, 14, W1, K.painted('shg', '#1d5a43', '#222', 0, .2) if st == 'lodge' else M['brass']); rugm('persian' if st == 'lodge' else 'wool', cx - .8, cx + .8, .35, 1.9, z0)
        if L == 3: tube([(x1 - .5, 2.0, z0), (x1 - .42, 2.3, z0 + 1.9)], .016, M['brass'], 2); tube([(x1 - .82, 2.0, z0), (x1 - .74, 2.3, z0 + 1.9)], .016, M['brass'], 2); [box(x1 - .8, x1 - .44, 2.0 + k * .047, 2.03 + k * .047, z0 + .25 + k * .28, z0 + .27 + k * .28, M['oak'], .002) for k in range(6)]
    [box(cx - .42 + k * .16, cx - .32 + k * .16, 1.05, 1.19, z0 + (.45 if L == 1 else .5), z0 + (.455 if L == 1 else .505), K.plain('cdt%d' % k, ('#7a1f26', '#1f4a66', '#c08a2c', '#24563e')[k % 4], .3), 0) for k in range(4)]; box(cx + .28, cx + .46, 1.0, 1.25, z0 + (.45 if L == 1 else .5), z0 + (.49 if L == 1 else .54), M['red'], .006)
    for e in (-1, 1): stool(cx + e * (.68 if L == 1 else .85), 1.15, z0 + .012, M['leather'], M['blk'] if L < 3 else M['brass'], .34)
    fill(x0, x1, z1, {1: 5, 2: 9, 3: 13}[L])
def lounge(L):
    st = STYLE; x0, x1, z0, z1, cx = shell('lounge', {'rough': M['ply'], 'lodge': M['oakz'], 'pent': M['walz']}[st], {'rough': M['pine'], 'lodge': M['oaky'], 'pent': M['marw']}[st], {'rough': M['oldz'], 'lodge': M['oakz'], 'pent': M['blkm']}[st], {'rough': M['pine'], 'lodge': M['dark'], 'pent': M['marw']}[st], {'rough': M['old'], 'lodge': M['dark'], 'pent': M['white']}[st], L)
    brands = (('SHANK & SONS', '#c9602a'), ('GOLDEN FRY', '#d9a522'), ('WINMAU', '#b3202a'), ('TARGET', '#1f2a5a'), ('UNICORN', '#1a4a8a'), ('HARROWS', '#20242a'))
    if L == 1:
        sign(cx, z0 + 1.45, 1.2, .62, DP, (('SPONSORS', 1.1), ('1. ASK DAZ', .8), ('2. ???', .8)), '#e9e9e4', '#2a4a8a', '#8a8d90'); [(box(cx + e * .5 - .2, cx + e * .5 + .2, 1.0, 1.35, z0 + .30, z0 + .33, M['navy'], .006), box(cx + e * .5 - .2, cx + e * .5 + .2, 1.33, 1.36, z0 + .33, z0 + .72, M['navy'], .006), [cyl((cx + e * .5 + a * .19, 1.02 + b * .3, z0), (cx + e * .5 - a * .19, 1.02 + b * .3, z0 + .32), .009, M['steel'], 8) for a in (-1, 1) for b in (0, 1)]) for e in (-1, 1)]; box(cx - .16, cx + .16, .8, 1.1, z0, z0 + .28, M['old'], .004); pint(cx, .95, z0 + .28); lampy(cx, 1.4, z0 + 1.85, z1, 12)
    else:
        n = 2 if L == 2 else 6
        if L == 3:   # the big window over the town
            wx0, wx1 = x0 + .3, x1 - .3; quad([(wx0, DP - .012, z0 + 1.98), (wx1, DP - .012, z0 + 1.98), (wx1, DP - .012, z0 + .55), (wx0, DP - .012, z0 + .55)], K.picture('lv', town_img(), emit=1.6)); [box(wx0 + (wx1 - wx0) * k / 3 - .02, wx0 + (wx1 - wx0) * k / 3 + .02, DP - .05, DP, z0 + .52, z0 + 2.0, M['blkm'] if st == 'pent' else M['dark'], .004) for k in range(4)]; [box(wx0 - .02, wx1 + .02, DP - .05, DP, z, z + .04, M['blkm'] if st == 'pent' else M['dark'], .004) for z in (z0 + .51, z0 + 1.98)]
            sign(cx, z0 + .33, 1.7, .22, DP, (('SHANK & SONS   GOLDEN FRY   WINMAU', 1),), '#0d0d0f', '#ffd28a', None, 0, 1.8)
        else: [sign(x0 + .55 + (k % 2) * 1.15, z0 + 1.62 - (k // 2) * .42, .95, .32, DP, ((brands[k][0], 1),), brands[k][1], '#f4efe4') for k in range(4)]
        sofa(cx - .1, 1.62, z0 + .012, M['leather'] if st == 'lodge' else M['cream'], 1.6); table(cx - .1, 1.0, z0, .7, .4, .28, M['dark'] if st == 'lodge' else M['marb'], M['brass'] if st == 'pent' else M['blk']); tumbler(cx - .25, 1.0, z0 + .28); tumbler(cx + .05, .95, z0 + .28); rugm('wool' if st == 'lodge' else 'silk', cx - .95, cx + .75, .5, 1.95, z0); plant(x1 - .35, 1.9, M['blk'], .85, 14, 4)
        if L == 3: lathe([(0, 0), (.08, 0), (.10, .16), (.092, .16), (.07, .01), (0, .01)], (cx + .22, 1.05, z0 + .28), M['steel'], 28); bottle(cx + .22, 1.05, z0 + .33, '#16341a', '#d9a743')
        lampy(cx - .1, 1.2, z0 + 1.72, z1, 14, W1, M['brass'] if st == 'pent' else M['cream'])
        if st == 'pent': box(x1, x1 + .55, .0, DP, z0 - SLAB, z0, M['marw'], .012); box(x1, x1 + .56, -.056, -.05, z0 - .04, z0 - .015, emis('edge', (1, .78, .50), 5), 0); [quad(q, K.glass('gc', '#e4eef4', 0)) for q in ([(x1 + .02, .02, z0 + .5), (x1 + .53, .02, z0 + .5), (x1 + .53, .02, z0), (x1 + .02, .02, z0)],)]; rg = random.Random(8); box(x1 + .12, x1 + .46, .35, 2.1, z0, z0 + .22, M['blkm'], .008); [tree(x1 + .29, .55 + k * .45, z0 + .22, rg.uniform(.6, .9), rg) for k in range(4)]
    fill(x0, x1, z1, {1: 5, 2: 11, 3: 14}[L])
_TOWN = []; CITYIMG = []
VIEW = {}
def town_img():
    """what you see from up there: the Alps from the Lodge, the city from the Penthouse, the town from the shed"""
    if not _TOWN and STYLE in VIEW: _TOWN.append(lin_image('town', VIEW[STYLE]))
    if not _TOWN:
        h, w = 360, 640; rng = np.random.default_rng(4); a = np.zeros((h, w, 3)); y = np.linspace(0, 1, h)[:, None, None]; a[:] = np.array([.02, .05, .17]) * (1 - y) + np.array([.55, .22, .16]) * y ** 3; hz = int(h * .62); a[hz:] = (.012, .016, .03)
        for _ in range(60): x, bw, bh = int(rng.uniform(0, w)), int(rng.uniform(14, 44)), int(rng.uniform(10, 130) * (1 if rng.random() < .4 else .5)); a[hz - bh:hz + 10, x:x + bw] = (.014, .018, .04); [a.__setitem__((slice(q, q + 2), slice(p, p + 2)), np.array((1, .62, .28)) * rng.uniform(.3, 1.4)) for q in range(hz - bh + 3, hz, 5) for p in range(x + 2, min(w - 3, x + bw - 2), 5) if rng.random() < .3]
        for _ in range(260): x, q = int(rng.uniform(0, w - 2)), int(rng.uniform(hz, h - 2)); a[q:q + 2, x:x + 2] = np.array((1, .6, .26)) * rng.uniform(.4, 2.)
        _TOWN.append(lin_image('town', disc_blur(a, 2.2).astype(np.float32)))
    return _TOWN[0]
def tree(x, y, z, h, rg):
    """a clipped olive in a planter: a real crown of leaves, not a ball"""
    cyl((x, y, z), (x, y, z + h * .5), .014, M['oldz'], 8); lf = bpy.data.materials.get('olive') or K.plain('olive', '#4d6436', .55, sheen=.2); v, f = [], []; R_ = h * .30
    for _ in range(420):
        d = Vector((rg.gauss(0, 1), rg.gauss(0, 1), rg.gauss(0, 1))).normalized() * R_ * rg.uniform(.55, 1.05); c = Vector((x, y, z + h * .68)) + d; a = Vector((rg.gauss(0, 1), rg.gauss(0, 1), rg.gauss(0, 1))).normalized() * .030; b = a.cross(Vector((rg.random(), rg.random(), 1))).normalized() * .012; n = len(v); v += [c - a, c + b, c + a, c - b]; f.append((n, n + 1, n + 2, n + 3))
    mesh('crown', v, f, lf)
def cat(x, y, z, col='#c87a2e', rot=0):
    c = K.fabric('cat' + col, col, col, 1, .3); p = bpy.data.objects.new('cat', None); link(p); o = [sphere((0, 0, .07), .10, c, 14, (1.35, .85, .7)), sphere((.14, 0, .13), .062, c, 14)] + [cyl((.14, e * .034, .17), (.14, e * .040, .215), .020, c, 6, .002) for e in (-1, 1)] + [tube([(-.12, 0, .06), (-.20, .05, .05), (-.16, .13, .05)], .018, c, 6)]
    for q in o: q.parent = p
    p.location = (x, y, z); p.rotation_euler = (0, 0, rot)
def bed(L):
    st = STYLE; x0, x1, z0, z1 = CELL['up']; cx = (x0 + x1) / 2; edge = {'rough': M['pine'], 'lodge': M['dark'], 'pent': M['marw']}[st]; box(x0, x1, 0, DP + WTH, z0 - SLAB, z0, edge, .012); fm = M['pine'] if st == 'rough' else M['oaky']; n = 28; [box(x0 + .05 + (x1 - x0 - .1) * k / n + .001, x0 + .05 + (x1 - x0 - .1) * (k + 1) / n - .001, .02, DP, z0, z0 + .012, fm, .002) for k in range(n)]
    if st == 'lodge': cyl((x0 - .06, -.03, z0 - .08), (x1 + .06, -.03, z0 - .08), .095, M['oak'], 20)
    if st == 'pent': box(x0, x1, -.056, -.05, z0 - .04, z0 - .015, emis('edge', (1, .78, .50), 5), 0)
    if st == 'pent':   # a glass box on the roof
        box(x0, x1, DP, DP + .06, z0, z1, M['walz'], .003); g = K.glass('bg', '#e9f0f6', 0); [box(x - .02, x + .02, y - .02, y + .02, z0, z1, M['blkm'], .004) for x in (x0 + .02, x1 - .02) for y in (.03, DP)]; box(x0 - .25, x1 + .35, -.30, DP + .2, z1, z1 + .12, M['white'], .01); box(x0 - .24, x1 + .34, -.31, -.29, z1 + .03, z1 + .06, emis('rf', (1, .76, .48), 6), 0); mesh('gl', [(x0, 0, z0), (x0, DP, z0), (x0, DP, z1), (x0, 0, z1)], [(0, 1, 2, 3)], g); mesh('gl', [(x1, 0, z0), (x1, DP, z0), (x1, DP, z1), (x1, 0, z1)], [(0, 1, 2, 3)], g); wallz = z1
        gz = z1 + .12; [box(x0 - .10 + k * 1.52, x0 + 1.0 + k * 1.52, .25, .75, gz, gz + .22, M['blkm'], .01) for k in range(4) if L >= 2]; rg = random.Random(4)
        if L >= 2:
            for k in range(4): [tree(x0 + .15 + k * 1.52 + q * .34, .5, gz + .22, rg.uniform(.45, .85), rg) for q in range(3)]
        if L == 3: box(x0 + .3, x1 - .4, 1.15, 2.25, gz, gz + .16, M['marw'], .01); w_ = K.plain('pool', '#0f6f86', .05, spec=.8, coat=1); w_.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (.04, .55, .70, 1); w_.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .9; box(x0 + .40, x1 - .5, 1.25, 2.15, gz + .10, gz + .165, w_, 0); [cyl((x1 - .3, y, gz), (x1 - .3, y, gz + .5), .012, M['brass'], 8) for y in (1.5, 1.7)]
    else:   # under the gable
        pk = z0 + 2.75; ev = z0 + .85; CUR[:] = ['up', L]; wm = M['ply'] if L == 1 and st == 'rough' else rwall('up', L, st); v = [(x0, DP, z0), (x1, DP, z0), (x1, DP, ev), (cx, DP, pk), (x0, DP, ev)]; o = mesh('gb', v, [(0, 1, 2, 3, 4)], wm); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .1; [box(x, x + WTH, 0, DP, z0, ev, M['oldz'] if L == 1 else M['oakz'], .006) for x in (x0, x1 - WTH)]
        rf = M['iron'] if st == 'rough' else M['dark']; an = math.atan2(pk - ev, cx - x0); Ls = math.hypot(pk - ev, cx - x0) + .32
        for sg in (-1, 1):
            nb = 9
            for k in range(nb): a = (k + .5) * Ls / nb; o = box(-Ls / nb / 2 - .012, Ls / nb / 2 + .012, -.22, DP + .2, -.018, .018, rf, .006); o.location = (cx + sg * a * math.cos(an), (DP - .02) / 2, pk + .07 - a * math.sin(an) + .012 * (k % 2)); o.rotation_euler = (0, sg * an, 0)
            for y in (.03, 1.25): o = box(-Ls / 2, Ls / 2, y - .03, y + .03, -.05, .03, M['pine'] if L == 1 else M['dark'], .005); o.location = (cx + sg * Ls / 2 * math.cos(an), y, pk - Ls / 2 * math.sin(an) - .01); o.rotation_euler = (0, sg * an, 0)
        if st == 'lodge':
            chx = x1 - .85; cy_ = DP - .30; box(chx - .27, chx + .27, cy_, DP + .05, z0, pk + .30, M['conc'], .01); schist(chx - .29, chx + .29, z0, pk + .32, cy_, M['st'], (.08, .17), (.12, .30), .06, 31); box(chx - .33, chx + .33, cy_ - .09, DP + .08, pk + .30, pk + .40, M['conc'], .012); box(chx - .17, chx + .17, cy_ - .075, cy_ - .06, z0 + .06, z0 + .40, M['blk'], 0); quad([(chx - .15, cy_ - .078, z0 + .38), (chx + .15, cy_ - .078, z0 + .38), (chx + .15, cy_ - .078, z0 + .08), (chx - .15, cy_ - .078, z0 + .08)], K.picture('hf', lin_image('hf', HR.fire_img(200)), emit=3.)); point((chx, cy_ - .3, z0 + .3), 9, (1, .42, .12), .08); box(chx - .36, chx + .36, cy_ - .14, cy_, z0 + .52, z0 + .58, M['dark'], .006); cyl((chx, DP - .1, pk + .38), (chx, DP - .1, pk + .60), .08, M['blkm'], 18)
        for sg in (-1, 1): [sphere((cx + sg * (k + .5) * Ls / 12 * math.cos(an), -.25, pk + .02 - (k + .5) * Ls / 12 * math.sin(an)), .032, emis('barge', (1, .62, .26), 14), 10) for k in range(12)] if L >= 2 else None
        wallz = z0 + 1.7
        if L >= 2: quad([(cx - .5, DP - .06, z0 + 2.15), (cx + .5, DP - .06, z0 + 2.15), (cx + .5, DP - .06, z0 + 1.45), (cx - .5, DP - .06, z0 + 1.45)], K.picture('bw', town_img(), emit=1.5)); [box(cx + e - .02, cx + e + .02, DP - .09, DP - .05, z0 + 1.42, z0 + 2.18, M['dark'], .003) for e in (-.5, 0, .5)]
    bx = cx - .75; 
    if L == 1: box(bx - .35, bx + .35, .9, 2.2, z0 + .24, z0 + .32, M['navy'], .03); [cyl((bx + a, y, z0), (bx - a, y, z0 + .25), .012, M['steel'], 8) for a in (-.3, .3) for y in (1.0, 2.1)]; bevel(box(bx - .24, bx + .24, 1.85, 2.12, z0 + .31, z0 + .40, M['cream'], 0), .035, 4); bevel(box(bx - .36, bx + .36, .88, 1.6, z0 + .31, z0 + .36, M['red'], 0), .02, 3)
    else: w = .62 if L == 2 else .85; hb = {'rough': M['pine'], 'lodge': M['dark'], 'pent': M['leather']}[st]; box(bx - w - .04, bx + w + .04, 2.26, 2.36, z0, z0 + (.95 if L == 3 else .75), hb, .02); box(bx - w, bx + w, .75, 2.28, z0 + .06, z0 + .24, hb, .02); bevel(box(bx - w + .02, bx + w - .02, .78, 2.26, z0 + .23, z0 + .42, M['cream'], 0), .05, 5); bevel(box(bx - w - .01, bx + w + .01, .74, 1.65, z0 + .26, z0 + .455, M['navy'] if st == 'pent' else M['red'], 0), .05, 5); [bevel(box(bx + e * w * .5 - .24, bx + e * w * .5 + .24, 1.92, 2.22, z0 + .40, z0 + .56, M['white'], 0), .06, 5) for e in (-1, 1)]; rugm('wool', bx - w - .5, bx + w + .5, .35, 1.6, z0)
    sx = cx + 1.05; nz_ = z0 + 1.28; cyl((sx - .65, 2.1, nz_), (sx + .65, 2.1, nz_), .012, M['steel'] if L == 1 else M['brass'], 12); [cyl((sx + e, 2.1, z0), (sx + e, 2.1, nz_), .012, M['steel'] if L == 1 else M['brass'], 12) for e in (-.65, .65)]
    kit = (('#16382c', '#e2b23f'), ('#8a1a20', '#f0ebe2'), ('#15171c', '#c9a052'), ('#1a2f5a', '#e9e6df'), ('#4a2f6a', '#e9c46a'), ('#d8d3c9', '#8a1a20'))
    for k in range({1: 2, 2: 4, 3: 6}[L]): HR.shirt(sx - .5 + k * (1.0 / max(1, {1: 1, 2: 3, 3: 5}[L])), 2.08 - .01 * k, nz_ - .06, kit[k][0], kit[k][1], 'TOPS', .36, .46).rotation_euler = (0, 0, 0)
    if L >= 2: cat(bx + .15, 1.25, z0 + .455, '#c87a2e', 2.4)
    if L == 3: bw = K.plain('bath', '#e9e6df', .12, coat=.8); o = lathe([(.30, .02), (.36, .10), (.41, .34), (.43, .38), (.40, .38), (.34, .12), (0, .10)], (x0 + .85, 1.15, z0), bw, 48); o.scale = (1.5, .85, 1); o = lathe([(0, .33), (.38, .33)], (x0 + .85, 1.15, z0), K.plain('suds', '#eef3f5', .5, bump=.8, bscale=40), 40); o.scale = (1.5, .85, 1); cyl((x0 + .30, 1.15, z0 + .30), (x0 + .30, 1.15, z0 + .62), .014, M['brass'], 12); cyl((x0 + .30, 1.15, z0 + .60), (x0 + .44, 1.15, z0 + .56), .012, M['brass'], 12)
    if L == 3: tube([(x1 - .55, .8, z0), (x1 - .5, .8, z0 + .7)], .012, M['brass'], 2); cyl((x1 - .72, .8, z0 + .62), (x1 - .32, .8, z0 + .92), .045, M['brass'], 20, .06); sofa(cx + .95, .95, z0 + .012, M['leather'] if st == 'lodge' else M['grey'], .95, .5, .9)
    lampy(cx - 1.75 if st != 'pent' else cx - 1.9, 1.9, z0 + .80, z0 + .82, 8, W2); point((cx, 1.2, z0 + 1.75), {1: 10, 2: 20, 3: 26}[L], W1, .10); sphere((cx, 1.2, z0 + 1.75), .05, emis('bb', (1, .72, .42), 12), 16) if st != 'pent' else HR.ring_light(cx, 1.2, z0 + 1.62, .34, z1, 14, M['brass'], .1)
def beam(p, q, r1, col, s_):
    """a shaft of light in the haze: a cone that only adds light, brightest at the lamp"""
    p, q = Vector(p), Vector(q); d = q - p; m = bpy.data.materials.new('beam'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; o = N('ShaderNodeOutputMaterial'); a = N('ShaderNodeAddShader'); t = N('ShaderNodeBsdfTransparent'); e = N('ShaderNodeEmission'); mx = N('ShaderNodeMixShader'); t2 = N('ShaderNodeBsdfTransparent'); tc = N('ShaderNodeTexCoord'); sp = N('ShaderNodeSeparateXYZ'); lw = N('ShaderNodeLayerWeight'); mu = N('ShaderNodeMath'); mu.operation = 'MULTIPLY'; iv = N('ShaderNodeMath'); iv.operation = 'SUBTRACT'; iv.inputs[0].default_value = 1; pw = N('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 1.6
    e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = s_; lw.inputs[0].default_value = .5; L_ = nt.links.new; L_(tc.outputs['Generated'], sp.inputs[0]); L_(sp.outputs[2], iv.inputs[1]); L_(iv.outputs[0], pw.inputs[0]); i2 = N('ShaderNodeMath'); i2.operation = 'SUBTRACT'; i2.inputs[0].default_value = 1; L_(lw.outputs['Facing'], i2.inputs[1]); L_(pw.outputs[0], mu.inputs[0]); L_(i2.outputs[0], mu.inputs[1]); L_(t.outputs[0], a.inputs[0]); L_(e.outputs[0], a.inputs[1]); L_(mu.outputs[0], mx.inputs[0]); L_(t2.outputs[0], mx.inputs[1]); L_(a.outputs[0], mx.inputs[2]); L_(mx.outputs[0], o.inputs[0]); K._tag(m, e, 1, s_)
    c = lathe([(.03, 0), (r1, d.length)], (0, 0, 0), m, 40); c.location = p; c.rotation_mode = 'QUATERNION'; c.rotation_quaternion = d.to_track_quat('Z', 'Y'); c.visible_shadow = False; return c
def stage(L):
    st = STYLE; x0, x1, z0, z1 = CELL['stage']; Y0, Y1 = -1.35, 1.25; cx = (x0 + x1) / 2; box(x0, x1, Y0, Y1, z0 - .16, z0, M['conc'], .01); wall = {'rough': M['conc'], 'lodge': None, 'pent': M['blk']}[st]
    if st == 'lodge': schist(x0, x1, z0, z1, Y1, M['st'], (.07, .18), (.16, .5), .06, 12)
    else: box(x0, x1, Y1 - .05, Y1, z0, z1, wall or M['conc'], .003)
    [box(x, x + .14, Y0, Y1, z0, z1, M['conc'] if L == 1 else M['dark'] if st == 'lodge' else M['blkm'], .008) for x in (x0, x1 - .14)]
    sx0, sx1 = cx - 1.7, cx + 1.7; sh = {1: .16, 2: .18, 3: .28}[L]; sw = {1: -.62, 2: -.72, 3: .30}[L]
    if L >= 2 and st == 'rough': box(x0, x1, Y1 - .07, Y1 - .05, z0, z1, M['blk'], .002)
    if L == 1: [box(sx0 + .85 * k + .01, sx0 + .85 * (k + 1) - .01, sw + j * .28, sw + .24 + j * .28, z0 + .02, z0 + sh, M['old'], .004) for k in range(4) for j in range(6)]
    else: box(sx0, sx1, sw, Y1 - .05, z0, z0 + sh, M['blk'], .008); box(sx0, sx1, sw - .006, sw, z0 + sh - .03, z0 + sh - .012, emis('sled', (.95, .16, .12) if st == 'lodge' else (.9, .7, .4), 9), 0)
    cm = M['cream'] if L == 1 else M['red']; v = []; n = 150; a, b_ = sx0 - .1, sx1 + .1
    for k in range(n + 1): x = a + (b_ - a) * k / n; y = Y1 - .16 + .05 * math.sin(k * .95) + .02 * math.sin(k * .37); v += [(x, y, z0 + sh), (x, y, z1 - .12)]
    mesh('cur', v, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(n)], cm, True)
    if L >= 2: v2 = []; [v2.extend([(a + (b_ - a) * k / 80, Y1 - .26 + .03 * math.sin(k), z1 - .12), (a + (b_ - a) * k / 80, Y1 - .26 + .03 * math.sin(k), z1 - .38 + .06 * abs(math.sin(k * math.pi / 10)))]) for k in range(81)]; mesh('pel', v2, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(80)], M['red'], True)
    if L == 3:   # the walkway: a lit runway toward us, steps, truss, beams
        box(cx - .42, cx + .42, Y0 + .05, sw, z0, z0 + .10, M['blk'], .006); quad([(cx - .38, sw, z0 + .102), (cx + .38, sw, z0 + .102), (cx + .38, Y0 + .08, z0 + .102), (cx - .38, Y0 + .08, z0 + .102)], K.picture('rw', np_image('rw', text_img((('180', 1), ('180', 1), ('180', 1)), 420, 900, (120, 14, 20), (255, 214, 120), .06, (255, 214, 120))), emit=1.6)); [cyl((sx0, sw + .1, z), (sx1, sw + .1, z), .014, M['steel'], 8) for z in (z1 - .20, z1 - .32)]; [box(e - .22, e + .22, sw + .2, sw + .62, z0 + sh, z0 + sh + .85, M['blk'], .01) for e in (sx0 + .25, sx1 - .25)]
        sign(cx, z0 + .84, 1.7, .52, Y1 - .30, (('GAME ON', 1),), '#4a0a0e', '#ffd27a', '#ffd27a', 0, 3.2)
        [box(x, x + .05, Y1 - .12, Y1 - .07, z0 + .02, z1 - .15, emis('ledv%d' % k, ((1, .16, .12), (1, .62, .22))[k % 2], 7), 0) for k, x in enumerate([sx0 - .55 - q * .42 for q in range(5)] + [sx1 + .50 + q * .42 for q in range(5)])]
        [(box(cx + e * .46 - .02, cx + e * .46 + .02, Y0 + .05, sw, z0 + .08, z0 + .11, emis('rl%d' % e, (1, .74, .36), 11), 0)) for e in (-1, 1)]; [beam((cx + e * 1.45, .55, z1 - .02), (cx + e * .15, -.55, z0 + .10), .34, c_, .30) for e, c_ in ((-1, (1, .42, .28)), (1, (.45, .62, 1)))]
    if L == 2: [sphere((sx0 + .17 + k * .34, sw - .04, z0 + sh + .01), .028, emis('foot', (1, .72, .36), 16), 12) for k in range(11)]; [beam((cx + e * 1.25, .35, z1 - .02), (cx + e * .1, -.48, z0 + sh), .30, c_, .20) for e, c_ in ((-1, (1, .5, .32)), (1, (1, .72, .44)))]
    if L == 1: beam((cx + 1.1, .2, z1 - .02), (cx + .3, -.42, z0 + sh), .26, (1, .86, .62), .22)
    k_ = {1: 1, 2: 4, 3: 7}[L]; cl = ((1, .80, .55), (1, .25, .18), (1, .80, .55), (.35, .55, 1), (1, .25, .18), (1, .8, .55), (.35, .55, 1))
    for k in range(k_): x = cx + (k - (k_ - 1) / 2) * .55; lathe([(.03, .12), (.06, 0), (.055, 0), (.025, .11)], (x, sw - .05, z1 - .30), M['blk'], 20); sphere((x, sw - .05, z1 - .29), .035, emis('sp%d' % (k % 7), cl[k], 22), 12); spot((x, sw - .05, z1 - .28), (cx + (x - cx) * .4, Y1 - .45, z0 + sh), {1: 90, 2: 150, 3: 260}[L], cl[k], 34, .7)
    area((cx, Y0 + .4, z1 - .05), (cx, .2, z0), 6.5, {1: 95, 2: 150, 3: 200}[L], (1, .72, .50), .6); spot((cx, Y0 - .2, z1 - .04), (cx + (.3 if L == 1 else 0), -.5, z0 + .9), {1: 70, 2: 120, 3: 190}[L], (1, .90, .76), 40, .8)
    if L >= 2: [(area((cx + e * 3.1, Y1 - .55, z0 + .05), (cx + e * 3.1, Y1 + .2, z1), 1.6, 46 if L == 2 else 80, c_, .12)) for e, c_ in ((-1, (1, .20, .14)), (1, (1, .20, .14) if L == 2 else (.30, .45, 1)))]
    if L >= 2: [(sofa(cx + e * 3.5, .55, z0, M['leather'], 1.1, e * -.6), table(cx + e * 2.75, -.35, z0, .5, .5, .42, M['dark'], M['blk']), pint(cx + e * 2.7, -.35, z0 + .42, .7)) for e in (-1, 1)]
    else: [box(x0 + .6 + k * .7, x0 + .97 + k * .7, .2, .6, z0, z0 + .34, M['old'], .004) for k in range(2)]; [lathe([(0, 0), (.14, 0), (.17, .12), (.17, .4), (.14, .52), (0, .52)], (x1 - .6 - k * .45, .6, z0), M['steel'], 28) for k in range(2)]
def dog(x, y, z):
    c = K.fabric('dog', '#1c1814', '#2a231c', 1, .3); t = K.fabric('dogt', '#a8662e', '#b5743a', 1, .3); sphere((x, y + .10, z + .16), .13, c, 16, (.85, 1.0, 1.15)); sphere((x, y - .02, z + .20), .09, t, 14, (.8, .7, 1.2)); sphere((x, y - .05, z + .40), .085, c, 16); sphere((x, y - .13, z + .385), .042, t, 12, (1, 1.2, .8)); sphere((x, y - .175, z + .395), .014, c, 8); [sphere((x + e * .065, y - .02, z + .47), .035, c, 10, (.7, .4, 1.3)) for e in (-1, 1)]; [cyl((x + e * .05, y - .05, z), (x + e * .045, y - .03, z + .18), .022, t, 10) for e in (-1, 1)]; [sphere((x + e * .033, y - .118, z + .425), .011, K.plain('eye', '#0a0a0a', .1), 8) for e in (-1, 1)]
def yard(L):
    """the roof terrace over the card room: a barbecue on pallets, then a proper deck, then the exhibition marquee"""
    st = STYLE; x0, x1, z0, _ = CELL['yard']; cx = (x0 + x1) / 2; dk = {'rough': M['old'], 'lodge': M['oak'], 'pent': K.wood('dk', '#5a5550', '#7a746c', '#9a948a', 'x', .6, 0, .15)}[st]; box(x0, x1, 0, DP + WTH, z0 - SLAB, z0, {'rough': M['pine'], 'lodge': M['dark'], 'pent': M['marw']}[st], .012); [box(x0 + .04, x1 - .04, .02 + k * .16, .02 + (k + 1) * .16 - .006, z0, z0 + .03, dk, .003) for k in range(15)]
    f = z0 + .03
    def bbq(x, y): lathe([(0, .42), (.16, .44), (.24, .54), (.25, .60), (0, .60)], (x, y, f), M['blk'], 28); [cyl((x + .15 * math.cos(a), y + .15 * math.sin(a), f + .45), (x + .24 * math.cos(a), y + .24 * math.sin(a), f), .012, M['steel'], 8) for a in (.5, 2.6, 4.7)]; cyl((x, y, f + .60), (x, y, f + .615), .22, emis('coal', (1, .25, .05), 5), 24); point((x, y, f + .78), 9, (1, .42, .14), .08)
    def rail(m, n, cap):
        for k in range(n + 1): x = x0 + .04 + (x1 - x0 - .08) * k / n; box(x - .018, x + .018, .02, .055, f, f + .42, m, .003)
        box(x0, x1, .0, .075, f + .42, f + .46, cap, .004); [box(x0 + .02, x0 + .055, .1 + k * .38, .135 + k * .38, f, f + .42, m, .003) for k in range(7)]; box(x0, x0 + .075, 0, DP, f + .42, f + .46, cap, .004)
    if L == 1:
        rail(M['oldz'], 9, M['old']); bbq(x0 + .6, 1.3); dog(x1 - .55, .62, f); [cyl((x, 2.0, f), (x, 2.0, f + 1.45), .028, M['oldz'], 10) for x in (x0 + .25, x1 - .2)]; tube([(x0 + .25, 2.0, f + 1.40), (cx, 2.0, f + 1.30), (x1 - .2, 2.0, f + 1.40)], .006, M['blk'], 4); [HR.shirt(cx - .15 + k * .62, 2.0, f + 1.32, *c, 'TOPS', .42, .54) for k, c in enumerate((('#8a1a20', '#f0ebe2'), ('#1a2f5a', '#e9e6df')))]; [stool(cx + .1 + k * .7, .95, f, M['old'], M['oldz'], .36) for k in range(2)]; festoon(x0 + .2, x1 - .2, .35, f + 1.5, 10, .2, 1.6); [cyl((x, .35, f), (x, .35, f + 1.52), .022, M['oldz'], 8) for x in (x0 + .2, x1 - .2)]
    elif L == 2:
        rail(M['oakz'] if st == 'lodge' else M['blkm'], 12, M['oak'] if st == 'lodge' else M['blkm']); bbq(x0 + .5, .75); table(cx + .25, 1.0, f, 1.2, .62, .46, M['oak'], M['dark']); [box(cx - .35, cx + .85, .42 + e * 1.0, .60 + e * 1.0, f + .28, f + .32, M['oak'], .004) for e in (0, 1)]; [pint(cx - .1 + k * .3, .95, f + .46, .7) for k in range(3)]; box(cx - .1, cx + .9, 2.28, 2.36, f, f + 1.75, M['oakz'] if st == 'lodge' else M['walz'], .006); board(cx + .4, f + 1.18, 2.28, .27); spot((cx + .4, 1.0, f + 1.9), (cx + .4, 2.28, f + 1.15), 34, W1, 40, .7); [cyl((x, y, f), (x, y, f + 1.8), .022, M['blkm'], 10) for x in (x0 + .1, x1 - .08) for y in (.12, 2.3)]; [festoon(x0 + .1, x1 - .08, y, f + 1.78, 14, .16, 2.2) for y in (.12, 2.3)]; plant(x1 - .3, .45, M['blk'], .6, 12, 9)
    else:
        rail(M['brass'] if st == 'pent' else M['oakz'], 12, M['brass'] if st == 'pent' else M['dark']); E = f + 1.55; ax, bx_, ay, by = x0 + .05, x1 - .05, .08, DP; mx = cx; c1, c2 = (M['red'], M['cream']) if st == 'lodge' else (M['navy'], M['cream']); n = 10; pk = E + .95
        for k in range(n): a, b_ = ax + (bx_ - ax) * k / n, ax + (bx_ - ax) * (k + 1) / n; m = c1 if k % 2 else c2; q = lambda x: mx + (x - mx) * .16; [mesh('mq', [(a, y0_, E), (b_, y0_, E), (q(b_), (ay + by) / 2 + sg * .35, pk), (q(a), (ay + by) / 2 + sg * .35, pk)], [(0, 1, 2, 3)], m) for y0_, sg in ((ay, -1), (by, 1))]; mesh('scal', [(a, ay - .01, E), (b_, ay - .01, E), (b_, ay - .01, E - .09), ((a + b_) / 2, ay - .01, E - .16), (a, ay - .01, E - .09)], [(0, 4, 3, 2, 1)], c2 if k % 2 else c1)
        for x, sg in ((ax, -1), (bx_, 1)): mesh('mqs', [(x, ay, E), (x, by, E), (mx + (x - mx) * .16, (ay + by) / 2 + .35, pk), (mx + (x - mx) * .16, (ay + by) / 2 - .35, pk)], [(0, 1, 2, 3)], c2)
        [cyl((x, y, f), (x, y, E), .026, M['brass'], 12) for x in (ax, bx_) for y in (ay, by)]; box(cx - .75, cx + .75, 2.30, 2.38, f, E, M['blk'], .006); board(cx, f + .98, 2.30, .33, halo=(1, .74, .46)); [spot((cx + e, .8, E - .05), (cx, 2.3, f + 1.0), 40, W1, 46, .7) for e in (-.5, .5)]; festoon(ax, bx_, ay, E - .04, 14, .08, 2.4); area((cx, 1.2, E + .1), (cx, 1.2, f), 1.8, 60, W1); sphere((mx, (ay + by) / 2, pk + .08), .05, M['brass'], 12); bbq(x0 + .42, .55); table(x1 - .5, .75, f, .5, .5, .5, M['dark'], M['blk']); pint(x1 - .55, .75, f + .5, .7)

# ------------------------------------------------------------------ the base, the backdrop, the light
def ground():
    x0, x1, y0, y1 = -5.12, 5.12, -1.4, 5.4; sx0, sx1 = CELL['stage'][0], CELL['stage'][1]; dug = 'stage' in LV
    box(x0, x1, y0, y1, -.06, 0, M['grass'], .03)
    if dug: box(x0, sx0, y0, y1, -2.52, -.06, M['soil'], .02); box(sx1, x1, y0, y1, -2.52, -.06, M['soil'], .02); box(sx0, sx1, 1.26, y1, -2.52, -.06, M['soil'], 0); box(sx0, sx1, y0, 1.26, -.20, -.06, M['soil'], .01)
    else: box(x0, x1, y0, y1, -2.52, -.06, M['soil'], .02)
    rr = random.Random(9); [bevel(sphere((rr.uniform(x0, x1), y0 - .01, rr.uniform(-2.3, -.4)), rr.uniform(.05, .16), M['st'][k % 3], 12, (1, .35, .7)), .001) for k in range(0 if dug else 40)]
    for z, c in ((-.55, '#3a2718'), (-1.35, '#4c3826')): pass
    box(x0 - .16, x1 + .16, y0 - .16, y1 + .1, -2.92, -2.52, M['wal'], .04); box(-.75, .75, y0 - .172, y0 - .158, -2.82, -2.62, M['brass'], .004); q = np_image('nm', text_img(((KV.get('name', 'HAYDEN') + '\u2019S PLACE', 1),), 900, 120, (190, 146, 70), (52, 34, 12), .12, (120, 88, 36))); quad([(-.74, y0 - .1735, -2.63), (.74, y0 - .1735, -2.63), (.74, y0 - .1735, -2.81), (-.74, y0 - .1735, -2.81)], K.picture('nmp', q, .35)) if KV.get('name') != '-' else None
    # grass tufts, a fence, the back of the Tui Tavern
    tv, tf = [], []
    for k in range(9000):
        x, y = rr.uniform(x0 + .05, x1 - .05), rr.uniform(y0 + .03, y1 - .1)
        if -4.8 < x < 4.8 and -.05 < y < 2.6: continue
        h = rr.uniform(.05, .14); a = rr.uniform(0, 6.28); n0 = len(tv); tv += [(x - .008 * math.cos(a), y - .008 * math.sin(a), 0), (x + .008 * math.cos(a), y + .008 * math.sin(a), 0), (x + rr.uniform(-.03, .03), y + rr.uniform(-.03, .03), h)]; tf.append((n0, n0 + 1, n0 + 2))
    [box(-3.0 + .12 * math.sin(k * 2), -2.5 + .12 * math.sin(k * 2), -.38 - k * .33, -.10 - k * .33, .002, .03, M['conc'], .02) for k in range(3)]; [(lathe([(0, 0), (.018, 0), (.018, .30), (0, .30)], (x, -1.12, 0), M['blk'], 10), sphere((x, -1.12, .33), .045, emis('gl', (1, .72, .42), 12), 12), point((x, -1.12, .40), 3, W1, .05)) for x in ((-4.4, -1.2) if len(LV) < 3 else (-4.4, -1.2, 1.4, 4.4))]
    if len(LV) < 4: [cyl((x, 1.0, 0), (x, 1.0, 1.5), .03, M['oldz'], 10) for x in (-.6, 1.5)]; tube([(-.6, 1.0, 1.45), (.45, 1.0, 1.34), (1.5, 1.0, 1.45)], .006, M['blk'], 4); [HR.shirt(k * .62 - .1, 1.0, 1.37, *c, 'TOPS', .42, .54) for k, c in enumerate((('#8a1a20', '#f0ebe2'), ('#1a2f5a', '#e9e6df')))]
    mesh('tuft', tv, tf, M['grass']); n = int((x1 - x0) / .17); [box(x0 + .08 + k * .17, x0 + .08 + k * .17 + .14, 3.4, 3.43, 0, .95 + rr.uniform(-.04, .04), M['oldz'], .004) for k in range(n)]
    br = K.painted('brick', '#5a2f22', '#3a1f18', .4, .85); box(-5.1, 1.4, 4.0, 5.2, 0, 3.9, br, .02); box(-5.3, 1.6, 3.8, 5.3, 3.9, 4.05, M['dark'], .02); [quad([(x - .34, 3.985, z + .45), (x + .34, 3.985, z + .45), (x + .34, 3.985, z - .45), (x - .34, 3.985, z - .45)], emis('tw', (1, .56, .24), 1.1)) for x in (-4.2, -2.9, -1.6, -.3, .9) for z in ((1.5, 3.0) if x > -5 else ())]; [box(x - .02, x + .02, 3.96, 3.985, z - .45, z + .45, M['dark'], 0) for x in (-4.2, -2.9, -1.6, -.3, .9) for z in (1.5, 3.0)]; sign(-2.0, 4.42, 2.6, .5, 4.0, (('TUI TAVERN', 1),), '#12384a', '#f0c65a', '#f0c65a', 0, .9)
    # two cabbage trees, a letterbox, and what the ground is hiding
    lf = K.plain('ti', '#3f5226', .5, sheen=.2); lf2 = K.plain('tid', '#7a6a3a', .7)
    def ti(x, y, h, heads):
        cyl((x, y, 0), (x + .05, y, h * .62), .10, M['oldz'], 14, .075)
        for hx, hy, hz in heads:
            tube([(x + .05, y, h * .60), (x + hx * .5, y + hy * .5, h * .60 + (hz - h * .6) * .6), (x + hx, y + hy, hz)], .045, M['oldz'], 4)
            for k in range(64):
                t = rr.uniform(0, 6.283); el = rr.uniform(-.75, 1.4); L = rr.uniform(.55, .85); d = Vector((math.cos(t) * math.cos(el), math.sin(t) * math.cos(el), math.sin(el))); sd = Vector((-math.sin(t), math.cos(t), 0)) * .028; b_ = Vector((x + hx, y + hy, hz)); v = []
                for q in range(6): u = q / 5; c = b_ + d * L * u + Vector((0, 0, -.38 * u * u * L)); w = max(.08, 1 - u ** 1.6); v += [c - sd * w, c + sd * w]
                mesh('tl', v, [(2 * q, 2 * q + 1, 2 * q + 3, 2 * q + 2) for q in range(5)], lf2 if el < -.45 else lf, True)
    ti(3.1, 4.6, 3.7, ((-.5, .1, 3.3), (.35, -.1, 3.9), (.75, .2, 3.1))); ti(4.35, 4.2, 2.7, ((-.25, 0, 2.6), (.35, .1, 2.35)))
    if not dug:
        bone = K.plain('bone', '#cfc3a4', .7); [cyl((-3.6 + k * .13, y0 - .02, -1.75 + .05 * math.sin(k * .7)), (-3.6 + k * .13, y0 - .02, -1.45 + .05 * math.sin(k * .7)), .020, bone, 8) for k in range(7)]; tube([(-3.75, y0 - .02, -1.6), (-3.2, y0 - .02, -1.56), (-2.6, y0 - .02, -1.64), (-2.25, y0 - .02, -1.42), (-2.0, y0 - .02, -1.30)], .030, bone, 6); sphere((-1.92, y0 - .02, -1.26), .085, bone, 14, (1.5, .6, .8))
        HR.dart3d((2.6, y0 - .03, -1.0), 1.35, -.5, '#c3202a'); box(3.2, 3.75, y0 - .05, y0 + .02, -1.95, -1.62, M['old'], .01); box(3.18, 3.77, y0 - .06, y0 + .02, -1.62, -1.52, M['brass'], .01)
    box(-5.0, -4.72, -1.22, -1.02, .46, .68, M['red'], .02); cyl((-4.86, -1.12, 0), (-4.86, -1.12, .48), .026, M['oldz'], 10)
CAST = dict(oche={2: [('tpete', -2.02, .55, -.45, 'pint')], 3: [('tpete', -2.02, .50, -.4, 'pint'), ('tgraham', -4.22, .40, .4, 'cheer'), ('tpriya', -3.70, .85, .5, 'pint')]},
    bar={1: [('tbigmal', .55, 1.86, -.1, 'talk'), ('tshazza', -.42, .46, .55, 'pint')], 2: [('tbigmal', .55, 1.86, -.1, 'talk'), ('tshazza', -.85, .40, .5, 'pint'), ('ttama', .15, .48, -.3, 'talk'), ('tmatt', 1.45, .42, -.5, 'pint')], 3: [('tbigmal', .75, 1.86, -.1, 'talk'), ('tblair', -.55, 1.88, .2, 'pint'), ('tshazza', -1.08, .55, .6, 'pint'), ('ttama', -.40, .92, .3, 'talk'), ('tmatt', .20, .26, 0, 'cheer'), ('taroha', .82, .30, -.4, 'pint'), ('tscott', 1.42, .95, -.4, 'pint'), ('thaupai', 1.52, .26, -.4, 'pint')]},
    cards={2: [('tcody', -2.35, .95, -.4, 'talk')], 3: [('tcody', -2.30, .80, -.4, 'talk'), ('ttane', -3.95, .85, .45, 'pint')]}, trophy={2: [('tkane', 1.35, .55, -.5, 'pint')], 3: [('tkane', 1.40, .55, -.5, 'pint'), ('tfallon', -.75, .60, .25, 'cheer')]},
    workshop={2: [('tgaz', 3.95, .95, -.5, 'talk')], 3: [('tgaz', 2.72, .95, .5, 'talk')]}, stage={1: [('tkayden', .3, -.42, -.1, 'fist')], 2: [('tkayden', 0, -.48, 0, 'fist'), ('tjosh', -2.35, -.35, .7, 'cheer'), ('tmaree', 2.4, -.35, -.7, 'pint')], 3: [('tkayden', 0, -.62, 0, 'cheer'), ('tjosh', -1.45, -.55, .6, 'cheer'), ('tmaree', 1.5, -.55, -.6, 'cheer'), ('trangi', -2.35, -.30, .7, 'cheer'), ('tjonny', 2.45, -.30, -.7, 'pint'), ('thaupai', -3.35, -.55, .8, 'pint'), ('tbenrobb', 3.4, -.55, -.8, 'cheer')]},
    lounge={2: [('tscott', 4.05, .75, -.5, 'talk')], 3: [('tpita', 4.15, .62, -.5, 'pint'), ('thone', 2.68, .60, .5, 'talk')]}, up={}, yard={1: [('tdave', -3.55, .85, .45, 'pint')], 2: [('tdave', -3.55, .55, .4, 'pint'), ('ttane', -1.95, .55, -.4, 'talk')], 3: [('tdave', -3.72, .42, .4, 'talk'), ('tbenrobb', -2.72, 1.25, .1, 'cheer'), ('tjonny', -2.05, .60, -.45, 'pint')]})
ZF = dict(stage={1: .16, 2: .18, 3: .10})
SPARE = ['taroha', 'tbigmal', 'tmatt', 'tshazza']
def crowd(r, L):
    if not FILLED and r in ('trophy', 'cards'): return
    """the people who belong to a room, lit by it"""
    z0 = CELL[r][2] + (.045 if r == 'yard' else .015)
    for k, (key, x, y, rot, pose) in enumerate(CAST.get(r, {}).get(L, [])):
        z = CELL['stage'][2] + (ZF['stage'][L] if k == 0 else 0) if r == 'stage' else z0; key = key if glb(key) else SPARE[(k + L + len(r)) % 4]; person(key, x, y, z, rot, pose)
def mess(r, L):
    rr = random.Random(len(r) * 7 + L); x0, x1, z0, z1 = CELL[r]; z = z0 + (.045 if r == 'yard' else .015)
    if r in ('bar', 'yard', 'stage') and L >= 2: [pint(rr.uniform(x0 + .4, x1 - .4), (rr.uniform(.12, .35) if r != 'stage' else -1.05), z, .3) for _ in range(2)]
    if r == 'cards' and L >= 2: [box(-3.4 + k * .11, -3.33 + k * .11, .3 + .05 * (k % 2), .40 + .05 * (k % 2), z, z + .004, K.plain('fc%d' % k, ('#7a1f26', '#1f4a66', '#c08a2c')[k % 3], .3), 0) for k in range(4)]
    if r == 'workshop': [box(rr.uniform(x0 + .4, x1 - .5), 0, 0, 0, 0, 0, M['pine'], 0) for _ in range(0)]; [bevel(box(q, q + .06, .35, .41, z, z + .01, K.plain('of%d' % k, ('#c12a2a', '#d7b13c', '#1d6a8a')[k % 3], .5), 0), .002) for k, q in enumerate((2.7, 2.95, 3.3, 3.42, 3.7))]
    if r == 'lounge' and L == 3: cat(2.75, 1.45, z + .33, '#2a2622', .4)
def people():
    person('hayden', -3.12, .55, .015, math.pi - .45, 'throw')
    for r, L in LV.items(): crowd(r, L); mess(r, L)
    if LV.get('lounge', 0) > 1: person('tgene', 3.35, .55, 2.515, -.25, 'pint')
    if LV.get('bar', 0) > 2: person('tlee', -1.0, .30, .015, .4, 'pint') if False else None
    if LV.get('trophy', 0) > 2: person('tdavid', .55, .42, 2.515, .1, 'cheer')
def light(sc, table_=True):
    world(sc, (.16, .24, .5), .14); area((-10, -8, 13), (0, 0, 2), 6, 1500, (.50, .66, 1)); area((9, 8, 10), (1, 2, 4), 4, 1500, (.38, .55, 1)); area((4, -14, 4), (0, 0, 1), 6, 420, (1, .82, .64)); area((-7, -11, 7), (0, 0, 2), 3, 420, (.62, .74, 1))
    if not table_: return
    v = []; prof = [(-40, -2.93), (6, -2.93)] + [(6 + 9 * math.sin(a), -2.93 + 9 * (1 - math.cos(a))) for a in np.linspace(.08, math.pi / 2, 14)] + [(15, 40)]
    for y, z in prof: v += [(-70, y, z), (70, y, z)]
    mesh('sweep', v, [(2 * q, 2 * q + 1, 2 * q + 3, 2 * q + 2) for q in range(len(prof) - 1)], K.plain('paper', '#20283a', .75), True); area((0, 7, 11), (0, 14.5, 4), 9, 420, (.24, .36, .78), 4)
def cam(sc, width, box_=(0, 0, 1, 1)):
    """THE camera. The stage box is 1 x 1.2; box_ renders a window of it (or more than it, for the base)"""
    c = bpy.data.cameras.new('c'); co = link(bpy.data.objects.new('c', c)); sc.camera = co; tgt = Vector((0, 0, 2.62)); co.location = (0, -19.5, 7.6); co.rotation_euler = (tgt - co.location).to_track_quat('-Z', 'Y').to_euler(); x0, y0, x1, y1 = box_; w = x1 - x0; c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; c.lens = 60.5 / w; c.shift_x = ((x0 + x1) / 2 - .5) / w; c.shift_y = -((y0 + y1) / 2 - .5) * 1.2 / w; c.dof.use_dof = True; c.dof.focus_distance = 19.8; c.dof.aperture_fstop = .85; c.clip_end = 200
    sc.render.resolution_x = round(width * w); sc.render.resolution_y = round(width * 1.2 * (y1 - y0)); sc.render.resolution_percentage = 100; return co
def prj(v):
    """world to stage box 0..1"""
    c = Vector((0, -19.5, 7.6)); f = (Vector((0, 0, 2.62)) - c).normalized(); rt = Vector((1, 0, 0)); up = rt.cross(f); d = Vector(v) - c; z = d.dot(f); k = 60.5 / 36; return (round(.5 + d.dot(rt) / z * k, 4), round(.5 - d.dot(up) / z * k / 1.2, 4))
FN = lambda: dict(oche=oche, bar=bar, workshop=shop, trophy=troph, cards=cardr, lounge=lounge, up=bed, stage=stage, yard=yard)
EXPO = 1.9
def bounds(r):
    x0, x1, z0, z1 = CELL[r]; y0, y1 = (-1.45, 1.3) if r == 'stage' else (-.32, DP + .3); zt = {'up': 7.95, 'yard': 7.75, 'oche': 2.5}.get(r, z1 + .2); P = [prj((x, y, z)) for x in (x0 - .42, x1 + .42) for y in (y0, y1) for z in (z0 - .2, zt)]; return (max(-.05, min(p[0] for p in P)), max(-.05, min(p[1] for p in P)), min(1.05, max(p[0] for p in P)), min(1.05, max(p[1] for p in P)))
def rgba_webp(L4, path, cap, q=88):
    """premultiplied linear + alpha -> the contract curve, straight alpha"""
    from PIL import Image
    a = np.clip(L4[..., 3:], 0, 1); c = curve(L4[..., :3] / np.maximum(a, 1e-3) * EXPO); im = Image.fromarray(np.concatenate([to8(c), (a * 255 + .5).astype(np.uint8)], -1), 'RGBA')
    while True:
        im.save(path, quality=q, method=6, alpha_quality=90)
        if os.path.getsize(path) <= cap or q < 40: return im, q
        q -= 4
def lawn_holdout():
    o = box(-6, 6, -1.40, 6, -.20, .0, M['grass'], 0); o.is_holdout = True; return o
def views(q):
    if STYLE == 'lodge': VIEW['lodge'] = HR.vista_lodge(1400, 670, 32 if q else 96)
    if STYLE == 'pent': VIEW['pent'] = HR.vista_city(1400, 642, 32 if q else 96)
def modules():
    from PIL import Image
    meta = {}; (views(WIDTH < 900) if WIDTH else None)
    for r in KV['rooms'].split(','):
        for L in [int(x) for x in KV.get('levels', '1,2,3').split(',')]:
          try:
            sc = reset(); mats(); _TOWN.clear(); K.grp('a'); FN()[r](L); crowd(r, L); mess(r, L); K.grp('r'); light(sc, False); (lawn_holdout() if r == 'stage' else None); b = bounds(r); cam(sc, WIDTH, b); finish(sc, SAMP); sc.cycles.max_bounces = 6; sc.render.film_transparent = True
            if WIDTH == 0: print('built', r, L); continue
            sd = os.path.join(OUT, A_[2]); os.makedirs(sd, exist_ok=True); os.makedirs(os.path.join(OUT, 'in'), exist_ok=True); pre = os.path.join(sd, '%s_%d' % (r, L)); full = shoot(sc, pre + '.exr'); K.only('r'); sc.render.resolution_percentage = 35; sc.cycles.samples = max(32, SAMP // 2); off = shoot(sc, pre + '.exr'); K.only(None)
            im, q0 = rgba_webp(full, os.path.join(OUT, 'in', '%s_%s_%d.webp' % (A_[2], r, L)), 180000, 86); k = min(1., 1300 / WIDTH); f2 = np.stack([np.asarray(Image.fromarray(full[..., c]).resize((round(full.shape[1] * k), round(full.shape[0] * k)), Image.LANCZOS)) for c in range(4)], -1); im2, q = rgba_webp(np.maximum(f2, 0), pre + '.webp', 90000); _, q2 = rgba_webp(off, pre + '_off.webp', 24000, 80); bg = Image.new('RGB', im2.size, (22, 24, 32)); bg.paste(im2, (0, 0), im2); bg.save(pre + '_look.jpg', quality=86); print(r, L, im.size, im2.size, q0, q, q2, os.path.getsize(pre + '.webp'), os.path.getsize(pre + '_off.webp'), flush=True)
          except Exception as e: import traceback; print('FAILED', r, L, e, flush=True); traceback.print_exc()
    json.dump(meta, open(os.path.join(OUT, 'boxes_%s_%s.json' % (A_[2], KV['rooms'].replace(',', '-'))), 'w'))
def scaffold(r):
    """nothing built here yet, but something stands on top: raw posts, a brace, a tarp, a ladder"""
    x0, x1, z0, z1 = CELL[r]; zt = z1 + (.0 if z0 else .02); [box(x - .05, x + .05, y - .05, y + .05, z0, zt, M['oldz'], .006) for x in (x0 + .08, (x0 + x1) / 2, x1 - .08) for y in (.08, DP - .05)]; [box(x0, x1, y - .035, y + .035, zt - .12, zt, M['old'], .006) for y in (.08, DP - .05)]
    for a, b in ((x0 + .1, (x0 + x1) / 2), (x1 - .1, (x0 + x1) / 2)): cyl((a, DP - .05, z0 + .1), (b, DP - .05, zt - .15), .03, M['old'], 10)
    [cyl((x1 - .75 + e, .30, z0), (x1 - .60 + e, .75, zt - .1), .022, M['pine'], 10) for e in (0, .34)]; [cyl((x1 - .75 + .15 * k / 7, .30 + .45 * k / 7, z0 + (zt - z0) * k / 7), (x1 - .41 + .15 * k / 7, .30 + .45 * k / 7, z0 + (zt - z0) * k / 7), .014, M['pine'], 8) for k in range(1, 7)]
    tp = K.fabric('tarp', '#1c4f86', '#2561a0', 1, .2); v = []; nx, nz = 24, 14; a, b = x0 + .15, x0 + (x1 - x0) * .46
    for j in range(nz + 1):
        for i in range(nx + 1): u, w = i / nx, j / nz; v.append((a + (b - a) * u, DP - .12 - .10 * math.sin(u * 9 + w * 2) * w - .04, zt - .15 - (zt - z0) * .72 * w - .12 * math.sin(u * math.pi) * w))
    mesh('tarp', v, [(j * (nx + 1) + i, (j + 1) * (nx + 1) + i, (j + 1) * (nx + 1) + i + 1, j * (nx + 1) + i + 1) for j in range(nz) for i in range(nx)], tp, True); [box(x0 + .5 + .02 * k, x0 + 1.4 - .03 * k, .5, .9, z0 + .05 * k, z0 + .045 + .05 * k, M['pine'], .003) for k in range(4)]
def scaffolds():
    os.makedirs(os.path.join(OUT, 'shed'), exist_ok=True)
    for r in ('bar', 'workshop', 'cards', 'trophy', 'lounge'):
        sc = reset(); mats(); scaffold(r); light(sc, False); b = bounds(r); cam(sc, min(WIDTH, 1300), b); finish(sc, SAMP); sc.render.film_transparent = True; pre = os.path.join(OUT, 'shed', r + '_0'); im, q = rgba_webp(shoot(sc, pre + '.exr'), pre + '.webp', 60000); print('scaffold', r, im.size, q, os.path.getsize(pre + '.webp'), flush=True)
BASE = (-.85, -.22, 1.85, 1.20)
def rel(r, q):
    """a slot as a box inside its room's plate: left, top, width, height"""
    x, y, z, h, w = q; b = bounds(r); a, t = prj((x - w / 2, y, z + h)), prj((x + w / 2, y, z)); return [round((a[0] - b[0]) / (b[2] - b[0]), 4), round((a[1] - b[1]) / (b[3] - b[1]), 4), round((t[0] - a[0]) / (b[2] - b[0]), 4), round((t[1] - a[1]) / (b[3] - b[1]), 4)]
def base():
    from PIL import Image
    global LV
    SLOTS.clear(); reset(); mats(); [(troph(l), cardr(l)) for l in (1, 2, 3)]; mids = {}
    for k, v in SLOTS.items(): r_ = 'cards' if k[0] == 'c' else 'trophy'; v = v if k[0] != 't' else sorted(v, key=lambda q: (-round(q[2], 1), abs(q[0] - .3))); mids[k] = [rel(r_, q) for q in v]
    # the model stands on a table in the Kauri Arms: warm lamp light, a cool window behind, nothing painted behind it (the page puts the blurred pub there)
    KV['name'] = '-'; LV = {'oche': 1}; sc = reset(); mats(); ground(); world(sc, (.30, .24, .22), .22)
    area((-6, -10, 12), (0, 0, 0), 6, 2600, (1, .76, .50)); area((7, -7, 11), (1, 1, 0), 3, 1300, (1, .70, .42)); area((9, 9, 9), (1, 2, 2), 4, 380, (.55, .66, 1)); area((-10, 8, 9), (0, 2, 2), 4, 900, (1, .62, .34))
    tb = K.wood('tb', '#24130a', '#4a2a16', '#6d4224', 'x', rough=.28, coat=.5, vary=.12, grain=.5, bump=.12, knots=.2); [box(-34, 34, -15 + k * 1.5 + .006, -13.5 + k * 1.5 - .006, -3.02, -2.925, tb, .012) for k in range(15)]
    cam(sc, min(WIDTH, 900), BASE); finish(sc, max(SAMP, 128)); sc.render.film_transparent = True; im, q = rgba_webp(shoot(sc, os.path.join(OUT, 'b.exr')), os.path.join(OUT, 'base.webp'), 300000); print('base', im.size, q)
    cells = {r: {'f': [prj((x, -1.35 if r == 'stage' else 0, z)) for x, z in ((c[0], c[3] if r != 'yard' else c[2] + 1.6), (c[1], c[3] if r != 'yard' else c[2] + 1.6), (c[1], c[2]), (c[0], c[2]))], 'b': [prj((x, 1.25 if r == 'stage' else DP, z)) for x, z in ((c[0], c[3] if r != 'yard' else c[2] + 1.6), (c[1], c[3] if r != 'yard' else c[2] + 1.6), (c[1], c[2]), (c[0], c[2]))]} for r, c in CELL.items()}
    SP = dict(oche=[(-3.12, .55), (-2.55, .30)], bar=[(-.66, .06), (.52, .05), (1.22, .04)], cards=[(-3.05, .30), (-2.62, .25)], trophy=[(.12, .28), (.62, .22)], workshop=[(3.30, .38), (2.95, .30)], stage=[(.95, -.95), (-.95, -.95)], lounge=[(3.35, .36), (2.95, .28)], up=[(1.75, .40), (.95, .35)], yard=[(-2.85, .50), (-2.30, .40)])
    spots = {r: [[*prj((x, y, CELL[r][2] + (.045 if r == 'yard' else .015))), round((prj((x, y, CELL[r][2]))[1] - prj((x, y, CELL[r][2] + 1.50))[1]), 4)] for x, y in L] for r, L in SP.items()}; yb = -1.4 - .1735; plate = [*prj((-.74, yb, -2.63)), *prj((.74, yb, -2.81))]
    json.dump({'base': BASE, 'cells': cells, 'spots': spots, 'slots': mids, 'plate': plate, 'boxes': {r: [round(v, 4) for v in bounds(r)] for r in CELL}, 'curve': {'type': 'exp', 'p': .5}}, open(os.path.join(OUT, 'house.json'), 'w'), separators=(',', ':'))
def whole(b, w, smp):
    """the finished house in one picture, for the style choice"""
    global LV
    from PIL import Image
    _TOWN.clear(); LV = dict(PRE[b]); KV['name'] = '-'; sc = reset(); mats(); ground()
    for r in ROOMS: FN()[r](LV[r])
    [(crowd(r, L), mess(r, L)) for r, L in LV.items()]; light(sc); cam(sc, w); finish(sc, smp); sc.cycles.max_bounces = 6; a = shoot(sc, os.path.join(OUT, 'w.exr'))[..., :3] * EXPO; im, q = save_webp(curve(a), os.path.join(OUT, 'look_' + A_[2] + '.webp'), 80000); print('whole', im.size, q)
def main():
    if BUILD == 'plates':
        modules()
        for q, f in (('base', lambda: (base(), scaffolds())), ('look', lambda: whole('done', 760, 96))):
            if KV.get('extra') == q: f()
        return
    if BUILD == 'scaffold': return scaffolds()
    if BUILD == 'base': return (base(), scaffolds()) if KV.get('extra') == 'scaffold' else base()
    sc = reset(); mats(); ground()
    for r in ROOMS:
        if r in LV: FN()[r](LV[r])
    people(); light(sc); cam(sc, WIDTH); finish(sc, SAMP); sc.cycles.max_bounces = 6
    if WIDTH == 0: print('built', len(bpy.data.objects)); return
    a = shoot(sc, os.path.join(OUT, 'h.exr'))[..., :3] * EXPO; from PIL import Image
    nm = 'house_%s_%s' % (BUILD.replace(':', '').replace(',', '_'), A_[2]); Image.fromarray(to8(curve(a))).save(os.path.join(OUT, nm + '.jpg'), quality=92); print(nm, a.shape, 'mean', float(curve(a).mean()))
if __name__ == '__main__': main()
