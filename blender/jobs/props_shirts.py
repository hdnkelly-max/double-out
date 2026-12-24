"""One draped polo (props/polo.npz, from props_polo_sim.py) in every colour the game gives. usage: props_shirts.py [n/m | id,id] [prev]. Writes shirts/<hex or name>.webp (700x800)."""
import sys, os
if 'prev' in sys.argv: os.environ['PREV'] = '1'; sys.argv.remove('prev')
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'props'))
from proplib import *
from mathutils.bvhtree import BVHTree
if 'resim' in sys.argv: sys.argv.remove('resim'); import subprocess; subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'props_polo_sim.py')], check=True); os.replace(f'{OUT}/polo.npz', f'{HERE}/polo.npz'); import shutil; shutil.copy(f'{HERE}/polo.npz', f'{OUT}/polo.npz')
Z = np.load(f'{HERE}/polo.npz'); X, F, UV, SIDE, SEAM, NF = Z['X'].astype(float), Z['F'], Z['uv'], Z['side'], Z['seam'], int(Z['nf'])
X0 = X
# (id, base, trim, design, chest text or None). Hex ids: SHIRTS (game4.js) and SH_X (career3.js); sp_: sponsor kits
GAME = ['1c1c1c', '274a7a', '7a2a2a', '133a66', '4a2a7a', '2f6b3a', 'b8641a', 'e0e0e0']
SHX = ['0b3d2e', '3a1f5c', 'c9a227', '5a5a5a', '0e6ba8', '8a1c1c', 'f4f1ea', 'ff6b00', '111a3a', 'd6336c', '2d6a4f', 'b08968', '6c757d', 'e63946', '1d3557', 'ffb703', '023047', '9d0208', '4a4e69', '000000']
SPON = [('goldenfry', '8a3a14', 'f2c14e', 'GOLDEN FRY'), ('shank', 'd9642a', '2b2b2e', 'SHANK & SONS'), ('possum', '2f6f73', 'cfd3d6', 'POSSUM'), ('hokey', 'e07b2a', 'f6e7c8', 'HOKEY POKEY'), ('shot', '0c0c0c', 'F26A1B', 'SHOT'), ('loosescrew', '15151a', 'D4AF37', 'LOOSE SCREW'), ('harrows', '14264a', 'E31B23', 'HARROWS'), ('reddragon', 'c8102e', '111111', 'RED DRAGON'), ('unicorn', '5b2a86', 'E8C75A', 'UNICORN'), ('bulls', '161616', 'F6C700', "BULL'S"), ('target', '0b0b0b', 'FF2A2A', 'TARGET'), ('winmau', '0b3d91', 'FFFFFF', 'WINMAU'), ('targetpro', '0b0b0b', 'D4AF37', 'SIGNATURE'), ('fatwallet', '0b0b0b', 'D4AF37', 'FAT WALLET')]
lum = lambda h: sum(c * w for c, w in zip(rgb8(h), (.3, .59, .11)))
def shade(h, k): return '%02x%02x%02x' % tuple(int(max(0, min(255, c * k if k <= 1 else c + (255 - c) * (k - 1)))) for c in rgb8(h))
S_ = {}
for i, h in enumerate(GAME + SHX): L = lum(h); S_[h] = (h, 'e2232a' if h in ('1c1c1c', '000000', 'e0e0e0') else shade(h, 1.55) if L < 150 else shade(h, .45), ['side', 'yoke', 'sash', 'hoop'][i % 4], None)
for n, b, t, x in SPON: S_['sp_' + n] = (b.lower(), t.lower(), ['side', 'sash', 'yoke', 'hoop'][len(n) % 4], x)
S_['shirt_sig'] = ('101114', 'e8b84a', 'sash', 'sig'); S_['wear_champ'] = ('f2efe8', 'c79a33', 'yoke', 'CHAMPION')
Q = 22                                               # px per cm of flat panel
EMB = []
def relief(back):
    """height map in cloth space: set-in sleeve and shoulder seams, twin needle stitches, raised embroidery with its thread direction"""
    W, H = 92 * Q, 78 * Q; im = Image.new('L', (W, H), 128); d = ImageDraw.Draw(im); X_ = lambda x: (x + 46) * Q; Y_ = lambda z: (2 - z) * Q
    def seam(P, off=.55):
        P = np.array(catmull(P, 40)); px = [(X_(x), Y_(z)) for x, z in P]; d.line(px, fill=70, width=int(.22 * Q), joint='curve'); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; Nn = np.stack([-T[:, 1], T[:, 0]], -1); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        for k in np.arange(0, s[-1] - .3, .48): a = [np.interp(k + e, s, (P + Nn * off)[:, i]) for e in (0, .30) for i in (0, 1)]; d.line([(X_(a[0]), Y_(a[1])), (X_(a[2]), Y_(a[3]))], fill=205, width=max(2, int(.13 * Q)))
    for s in (1, -1):
        seam([(s * 19.6, -4.8), (s * 20.6, -11), (s * 21.4, -18), (s * 25.6, -27.0)], .55 * s); seam([(s * 8.2, -.6), (s * 14, -3.0), (s * 19.6, -5.6)], -.5 * s)
    for z in (-70.4, -71.2): seam([(-27, z), (0, z), (27, z)], 0)
    im = im.filter(ImageFilter.GaussianBlur(1.6))
    if not back:
        for a, x0, y0 in EMB: th = Image.fromarray((((np.indices(a.size[::-1]).sum(0) // 3) % 2) * 60 + 170).astype(np.uint8)); im.paste(th, (x0, y0), a.filter(ImageFilter.GaussianBlur(1)))
    return im
def art(b, t, des, tx, back=False):
    W, H = 92 * Q, 78 * Q; im = Image.new('RGB', (W, H), rgb8(b)); d = ImageDraw.Draw(im); X_ = lambda x: (x + 46) * Q; Y_ = lambda z: (2 - z) * Q; tone = shade(b, .72) if lum(b) > 60 else shade(b, 1.10); tr = rgb8(t); P = lambda pts, c: d.polygon([(X_(x), Y_(z)) for x, z in pts], fill=c)
    ln = lambda pts, c, w: d.line([(X_(x), Y_(z)) for x, z in pts], fill=c, width=int(w * Q), joint='curve')
    if des == 'side':
        for s in (1, -1): P([(s * 40, -28), (s * 19.5, -28), (s * 21.5, -50), (s * 17.5, -74), (s * 40, -74)], rgb8(tone)); ln([(s * 19.5, -28), (s * 21.5, -50), (s * 17.5, -74)], tr, .45); ln([(s * 19.5, -28), (s * 27, -27)], tr, .45)
    elif des == 'yoke':
        P([(-46, 3), (46, 3), (46, -17), (20, -14.5), (0, -19), (-20, -14.5), (-46, -17)], rgb8(tone)); ln([(-46, -17), (-20, -14.5), (0, -19), (20, -14.5), (46, -17)], tr, .55)
    elif des == 'sash':
        for k in range(5): o = k * 3.2; c = tuple(int(a + (q - a) * (.9 - .19 * k)) for a, q in zip(rgb8(b), rgb8(tone if k else t))); P([(-30, -52 - o), (30, -20 - o), (30, -20 - o - (1.1 if k == 0 else 2.0)), (-30, -52 - o - (1.1 if k == 0 else 2.0))], c)
        for s in (1, -1): P([(s * 40, -28), (s * 22.6, -28), (s * 23.5, -74), (s * 40, -74)], rgb8(tone))
    elif des == 'hoop': P([(-46, -25.5), (46, -25.5), (46, -33.5), (-46, -33.5)], rgb8(tone)); [P([(-46, z), (46, z), (46, z - .5), (-46, z - .5)], tr) for z in (-24.6, -33.9)]
    # sleeve bands
    for s in (1, -1): a, c = np.array((s * 41, -23.5)), np.array((s * 30.5, -36.5)); inw = np.array((-s * .78, .63)); [ln([tuple(a + inw * o - (c - a) * .1), tuple(c + inw * o + (c - a) * .1)], tr, w) for o, w in ((3.3, .75), (4.6, .22))]
    if not back:
        if tx and tx != 'sig':
            s = 20; f = 'Anton'
            while d.textlength(tx, font=font(f, s + 2)) < 15.5 * Q and s < 4.6 * Q: s += 2
            tc = t if abs(lum(t) - lum(b)) > 70 else ('ffffff' if lum(b) < 140 else '111111'); d.text((X_(-0), Y_(-29.4)), tx, font=font(f, s), fill=rgb8(tc), anchor='mm', stroke_width=int(.5 * Q), stroke_fill=rgb8(b if des != 'hoop' else tone))
        else:
            m = Image.open(f'{HERE}/tops_word.png').convert('RGBA').crop((176, 30, 704, 382)); m = m.resize((int(8.2 * Q), int(8.2 * Q * 352 / 528)), Image.LANCZOS); A = np.asarray(m).copy(); redp = A[..., 0].astype(int) - A[..., 2] > 90
            if tx == 'sig': A[..., :3] = tr
            elif lum(b) > 150: A[~redp, :3] = (20, 20, 22)
            elif rgb8(b)[0] > 120 and rgb8(b)[1] < 90: A[redp, :3] = (20, 20, 22)
            m = Image.fromarray(A); x0, y0 = int(X_(10.2) - m.width / 2), int(Y_(-19.6) - m.height / 2); im.paste(m, (x0, y0), m); EMB.append((m.split()[3], x0, y0))
        if tx == 'sig': d.text((X_(0), Y_(-46)), 'Signature', font=font('Cinzel', int(3.0 * Q)), fill=tr, anchor='mm')
    # seams and stitches read in colour too: a darker line, thread a shade lighter
    r_ = np.asarray(relief(back)).astype(float) - 128; A = np.asarray(im).astype(float); r_ = r_ if not EMB or back else r_ * (np.abs(r_) < 90); k = (1 + np.clip(r_, -60, 0) / 60 * .45)[..., None]; A = A * k + np.clip(r_, 0, 77)[..., None] / 77 * (26 if lum(b) < 150 else -34) * (r_ < 80)[..., None]; im = Image.fromarray(np.clip(A, 0, 255).astype(np.uint8))
    return im
def cloth(name, base=None, tex_=None, rib=False, hgt=None):
    m = mat(name, base or (.5, .5, .5), 0, .85, sheen=.30, **{'Sheen Roughness': .45}); nt = m.node_tree; N = nt.nodes; lk = nt.links.new
    if tex_ is not None: t = tex(m, tex_, uv='UV'); hs = N.new('ShaderNodeHueSaturation'); hs.inputs['Value'].default_value = 1.0; lk(t.outputs[0], hs.inputs['Color']); lk(hs.outputs[0], bs(m).inputs['Base Color'])
    # pique knit: a tiny honeycomb, or ribs for the collar and cuffs, cut as bump in cloth space
    u = N.new('ShaderNodeUVMap'); u.uv_map = 'UV' if tex_ is not None else 'K'; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (92, 78, 1) if tex_ is not None else (1, 1, 1); lk(u.outputs[0], mp.inputs[0])
    if rib: w = N.new('ShaderNodeTexWave'); w.bands_direction = 'X'; w.inputs['Scale'].default_value = 2.2; h = w.outputs[1]
    else: w = N.new('ShaderNodeTexVoronoi'); w.feature = 'DISTANCE_TO_EDGE'; w.inputs['Scale'].default_value = 3.6; w.inputs['Randomness'].default_value = .10; h = w.outputs[0]
    lk(mp.outputs[0], w.inputs['Vector']); b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .5 if rib else .85; b.inputs['Distance'].default_value = .09; lk(h, b.inputs['Height'])
    if tex_ is not None:        # the holes of the pique are a touch darker, so the weave shows at phone size
        r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = 0; r.inputs[2].default_value = .22; r.inputs[3].default_value = .78; r.inputs[4].default_value = 1.06; lk(h, r.inputs[0]); lk(r.outputs[0], hs.inputs['Value'])
    if hgt is not None: b2 = N.new('ShaderNodeBump'); b2.inputs['Strength'].default_value = 1; b2.inputs['Distance'].default_value = .16; t2 = tex(m, hgt, None, True, uv='UV'); lk(t2.outputs[0], b2.inputs['Height']); lk(b.outputs[0], b2.inputs['Normal']); b = b2
    lk(b.outputs[0], bs(m).inputs['Normal']); return m
def build(b, t, des, tx):
    B = hexc(b); T_ = hexc(t); lift = lambda c: tuple(max(x, .006) for x in c)
    # drag lines from the armpits across the chest and at the waist, on top of the solved drape
    X = X0.copy(); fr_ = SIDE == 0; rs = np.random.RandomState(4)
    for s in (1, -1):
        dx, dz = X[:, 0] - s * 22, X[:, 2] + 25; r_ = np.hypot(dx, dz); an = np.arctan2(dz, -s * dx); f_ = np.zeros(len(X))
        for a0, w_, am in ((.70, .13, .34), (.28, .12, .30), (-.12, .13, .36), (-.55, .15, .34), (-.98, .14, .26)): f_ += am * np.exp(-((an - a0 - .012 * r_) / w_) ** 2) * sstep(1, 6, r_) * (1 - sstep(8 + 14 * am, 30, r_))
        X[:, 1] += np.where(fr_, -1, 1) * f_ * sstep(0, 7, -s * dx)
    for z0_, x0_, am in ((-52, 14, .5), (-57, -12, .55), (-62, 6, .4), (-47, -17, .4)): X[:, 1] += np.where(fr_, -1, 1) * am * np.exp(-((X[:, 2] - z0_ - .22 * (X[:, 0] - x0_)) / 1.5) ** 2) * np.exp(-((X[:, 0] - x0_) / 9) ** 2)
    TG = Z['tag']; UVs = Z['uv']; CUF = {}
    for s in (1, -1):
        L_ = []
        for sd in (0, 1): q_ = [i for i in range(len(TG)) if TG[i] == 'cuff' and SIDE[i] == sd and UVs[i][0] * s > 0]; q_ = sorted(q_, key=lambda i: -UVs[i][1]); L_ += q_ if sd == 0 else q_[::-1]
        C = catmull(X[L_], 4, True)
        for _ in range(30): C = C * .5 + (np.roll(C, 1, 0) + np.roll(C, -1, 0)) * .25
        c0 = C.mean(0); ax_ = c0 - np.array([s * 19, .3, -13]); ax_ /= np.linalg.norm(ax_); c0 = c0 - ax_ * 1.2; C = C - np.outer((C - c0) @ ax_, ax_); CUF[s] = (C, c0, ax_)
        al = (X - c0) @ ax_; m_ = (UVs[:, 0] * s > 27.5) & (UVs[:, 1] > -38) & (al > -.9); X[m_] = X[m_] - np.outer(al[m_] + .9, ax_) ; rv = X - c0 - np.outer((X - c0) @ ax_, ax_); X[m_] -= rv[m_] * .06
    # the shirt, seams welded
    rep = np.arange(len(X)); rep[SEAM + NF] = SEAM; keep = np.unique(rep); new = -np.ones(len(X), int); new[keep] = np.arange(len(keep)); faces = [tuple(dict.fromkeys(new[rep[f]])) for f in F]; ok = [i for i, f in enumerate(faces) if len(f) >= 3]
    me = bpy.data.meshes.new('polo'); me.from_pydata([tuple(p) for p in X[keep]], [], [faces[i] for i in ok]); L = me.uv_layers.new(name='UV'); fu = np.concatenate([(UV[F[i]][:len(faces[i])] + (46, 76)) / (92, 78) for i in ok]); L.uv.foreach_set('vector', fu.astype(np.float32).ravel()); fs = np.array([SIDE[F[i][0]] for i in ok]); EMB.clear(); A1 = art(b, t, des, tx); me.materials.append(cloth('front', tex_=A1, hgt=relief(False))); me.materials.append(cloth('back', tex_=art(b, t, des, tx, True), hgt=relief(True))); me.polygons.foreach_set('material_index', fs.astype(np.int32)); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.update()
    o = link(bpy.data.objects.new('polo', me)); s = o.modifiers.new('sm', 'SMOOTH'); s.factor = .5; s.iterations = 2; sb = o.modifiers.new('sub', 'SUBSURF'); sb.levels = sb.render_levels = 1 if PREV else 2; so = o.modifiers.new('so', 'SOLIDIFY'); so.thickness = .16; so.offset = 0
    dg = bpy.context.evaluated_depsgraph_get(); bpy.context.view_layer.update(); tmp = o.copy(); tmp.data = o.data; link(tmp); tmp.modifiers.remove(tmp.modifiers['so']); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); tree = BVHTree.FromObject(tmp, dg); bpy.data.objects.remove(tmp)
    # collar: follows the draped neckline from the front opening round the back; a stand, a roll, and a fall with two points
    nk = [int(Z['nk'][1]), *[int(i) for i in Z['neck_f'][::-1]], int(Z['nk'][0])]; fr = X[nk]; fr = fr[np.argsort(fr[:, 0])]; bk = X[[int(Z['nk'][0]), *[int(i) for i in Z['neck_b']], int(Z['nk'][1])]]; bk = bk[np.argsort(bk[:, 0])]
    mid = np.argmin(np.abs(fr[:, 0])); R = fr[mid + 1:]; Lf = fr[:mid]; loop = np.vstack([R, bk[::-1][1:-1], Lf]); loop = catmull(loop, 6); q = np.r_[0, np.cumsum(np.linalg.norm(np.diff(loop, axis=0), axis=1))]; n = 180; tt = np.linspace(0, q[-1], n); loop = np.stack([np.interp(tt, q, loop[:, k]) for k in range(3)], -1)
    for _ in range(14): loop[1:-1] = loop[1:-1] * .5 + (loop[:-2] + loop[2:]) * .25
    c = loop.mean(0); u = np.linspace(0, 1, n); frn = np.abs(u - .5) * 2; out = loop - np.array([0, c[1] + .5, 0]); out[:, 2] = 0; out /= np.linalg.norm(out, axis=1)[:, None]; up = np.array([0, 0, 1.]); stand = 2.9 - .7 * frn ** 3; fall = 4.6 + 3.2 * sstep(.62, 1, frn) ; side = np.zeros((n, 3)); side[:, 0] = np.sign(loop[:, 0]) * sstep(.80, 1., frn) * 2.9
    rows = [loop - up * .7 + out * .10, loop + up * stand[:, None] * .5 - out * .25, loop + up * stand[:, None] * .92 - out * .30, loop + up * stand[:, None] * 1.05 + out * .05, loop + up * stand[:, None] * .98 + out * .55]
    top = rows[-1]; dn = np.stack([out[:, 0] * .42, out[:, 1] * .42, -np.ones(n) * .92], -1); dn /= np.linalg.norm(dn, axis=1)[:, None]
    for k in np.linspace(.12, 1, 9): rows.append(top + dn * (fall * k)[:, None] + out * (.55 * math.sin(k * 3.0)) + side * k)
    V = np.stack(rows)
    for i in range(6, V.shape[0]):
        for j in range(n):
            p = Vector(V[i, j]); o_ = Vector(out[j]); h = tree.ray_cast(p + o_ * 9, -o_, 12)
            if h[0] is not None:
                gap = (p - h[0]).dot(o_)
                if gap < .42: V[i, j] = h[0] + o_ * .42
    for _ in range(3):                               # relax the fall along the neck so it lies in one clean curve, never through the cloth
        for i in range(6, V.shape[0]):
            for _q in range(6): V[i, 1:-1] = V[i, 1:-1] * .5 + (V[i, :-2] + V[i, 2:]) * .25
            for j in range(0, n):
                p = Vector(V[i, j]); o_ = Vector(out[j]); h = tree.ray_cast(p + o_ * 9, -o_, 12)
                if h[0] is not None and (p - h[0]).dot(o_) < .34: V[i, j] = h[0] + o_ * .34
    K = np.stack([np.repeat((tt)[None], len(V), 0), np.repeat(np.linspace(0, 8, len(V))[:, None], n, 1)], -1); cb = shade(b, .82) if lum(b) > 90 else b; col = grid_mesh('collar', V, uv=K); col.data.uv_layers[0].name = 'K'; cm = cloth('collar', lift(hexc(cb)), rib=True); setm(col, cm); x = col.modifiers.new('s', 'SMOOTH'); x.factor = .4; x.iterations = 2; x = col.modifiers.new('sub', 'SUBSURF'); x.levels = x.render_levels = 1 if PREV else 2; solid(col, .22, 0)
    tip = V[-1]; e = V[-2] * .35 + V[-1] * .65; tp = sweep('tip', np.stack([tip[i] * .86 + V[-2, i] * .14 + out[i] * .14 for i in range(n)]), .11, 8, .5); setm(tp, cloth('tip', lift(T_), rib=False)); tp.data.uv_layers.new(name='K')
    # ribbed cuffs: a clean band round each sleeve, cut square to the arm
    for s in (1, -1):
        C, c0, ax_ = CUF[s]; rad_ = C - c0; m_ = len(C); arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
        rows_ = [c0 + rad_ * f + ax_ * z for f, z in ((1.00, -1.7), (1.035, -1.6), (1.04, -.6), (1.03, .7), (1.00, .95), (.93, .8), (.90, -.4))]; cf = grid_mesh('cuff', np.stack(rows_), True, uv=np.stack([np.repeat(arc[None], 7, 0), np.repeat(np.arange(7)[:, None], m_, 1)], -1), planar_uv=True); cf.data.uv_layers[0].name = 'K'; x5 = cf.modifiers.new('sub', 'SUBSURF'); x5.levels = x5.render_levels = 1; setm(cf, cloth('cf', lift(hexc(cb)), rib=True)); st = sweep('cs', c0 + (C - c0) * 1.045 + ax_ * .15, .13, 8, .5); setm(st, cloth('cst', lift(T_))); st.data.uv_layers.new(name='K')
    # placket and buttons, laid on the draped front
    z0 = fr[mid, 2] + .5; ax = fr[mid, 0]
    def onfront(x_, z_, off): h = tree.ray_cast(Vector((x_, -40, z_)), Vector((0, 1, 0))); return np.array([x_, h[0].y - off if h[0] else -12, z_])
    def strip(w, x_, z1, off, m, name): zs = np.linspace(z0, z1, 40); xs = np.linspace(-w / 2, w / 2, 9); P = np.array([[onfront(x_ + a, z_, off) for a in xs] for z_ in zs]); P[:, :, 1] = P[:, :, 1] * .5 + P[:, :, 1].mean(1, keepdims=True) * .5; o2 = grid_mesh(name, P, uv=np.stack(np.meshgrid(xs, zs), -1)); o2.data.uv_layers[0].name = 'K'; x3 = o2.modifiers.new('sub', 'SUBSURF'); x3.levels = x3.render_levels = 1; solid(o2, .18, 0); setm(o2, m); return P
    strip(3.7, ax, z0 - 15.2, .12, cloth('pl0', lift(hexc(shade(b, .80) if lum(b) > 60 else shade(b, 1.06)))), 'pl0'); strip(3.1, ax + .15, z0 - 14.6, .34, cloth('pl', lift(hexc(cb))), 'pl')
    bc = mat('btn', lift(hexc(t)) if lum(t) > 60 else (.7, .7, .68), 0, .22, coat=.6)
    for z_ in (z0 - 2.4, z0 - 7.2, z0 - 12.0):
        p = onfront(ax + .15, z_, .50); bt = lathe_z('btn', rounded([(.001, .16), (.34, .14), (.40, .20), (.52, .18), (.56, .08), (.52, 0), (.001, 0)], .04, 3), 40); bt.rotation_euler = (math.radians(90), 0, 0); bt.location = p; setm(bt, bc)
        for a in (-1, 1):
            for c_ in (-1, 1): h = lathe_z('hole', [(.001, .175), (.05, .175)], 12); h.rotation_euler = (math.radians(90), 0, 0); h.location = p + (a * .12, 0, c_ * .12); setm(h, mat('hole', (.02, .02, .02), 0, .8))
    # woven neck label inside the back
    y = bk[len(bk) // 2]; lb = grid_mesh('label', np.array([[[a, y[1] - .55, y[2] - 1.0 - z_] for a in (-1.35, 1.35)] for z_ in (0, 2.6)]), uv=np.array([[[0, 1], [1, 1]], [[0, 0], [1, 0]]])); li = Image.new('RGB', (270, 260), (18, 19, 22)); mk = Image.open(f'{HERE}/tops_mark.png').convert('RGBA').resize((190, 190), Image.LANCZOS); li.paste(mk, (40, 40), mk); lm = mat('label', (0, 0, 0), 0, .6); tex(lm, li); setm(lb, lm)
def studio():
    """soft window from the left for the folds, cool rim right, almost no fill"""
    c = (0, 0, -34); softbox((-80, -62, 34), c, 46, 84, 9.0, (1, .95, .88), edge=.6); softbox((88, 26, 6), c, 34, 110, 9.0, (.66, .80, 1), edge=.6); softbox((-74, 52, 10), c, 30, 100, 5.0, (1, .86, .70), edge=.6); softbox((40, -110, -20), c, 90, 90, .55, (.86, .92, 1), edge=.8); softbox((0, -20, 90), c, 80, 50, 2.0, (1, .97, .93), edge=.7); world((.05, .053, .06), (.02, .02, .022))
if __name__ == '__main__':
    a = sys.argv[1] if len(sys.argv) > 1 else ''; ids = list(S_)
    if '/' in a: n, m = map(int, a.split('/')); ids = ids[n::m]
    elif a: ids = a.split(',')
    for i in ids:
        L = lum(S_[i][0]); reset(700, 800, 256, ss=1.4, exposure=.95 if L < 45 else .6 if L < 110 else .1 if L > 200 else .35); build(*(('dfb04a',) + S_[i][1:] if i == 'c9a227' else S_[i])); studio(); P = [o for o in bpy.context.scene.objects if o.type == 'MESH' and not o.name.startswith('sb')]; camera((-34, -250, -14), (0, 0, -34), 85); fit(P, (.95, .95)); render(f'{OUT}/shirts/{i}.webp', 67)
