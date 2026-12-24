"""Props for the cards. Every builder takes the World mesh builder first; fronts face -y, metres. Pictures (chalk, print, neon, flames, smoke) are drawn in numpy / PIL, nothing downloaded."""
import bpy, math, os, random
import numpy as np
from mathutils import Vector, Matrix, Quaternion, Euler
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import base as K
from base import *
from base import _boxt
pi = math.pi; V3 = Vector

def F_(f, s): return ImageFont.truetype(FONT(f), s)
BB, BC, CH_, CZ, AN = 'BebasNeue-Regular.ttf', 'BarlowCondensed-SemiBold.ttf', 'CaveatBrush-Regular.ttf', 'Cinzel.ttf', 'Anton.ttf'
def png(name, im): p = os.path.join(TMP, name + '.png'); im.save(p); return p
def pic_mat(name, im, rough=.6, **k): return image(name, png(name, im), rough, **k)
def alpha_mat(name, im, emitk=0., rough=.6, shadow=True, two=True):
    """picture with its own alpha; emitk > 0: glows"""
    if name in MATS: return name
    m = Mat(name); t = m.t.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(png(name, im)); t.extension = 'CLIP'; m.t.links.new(m.attr('uvw', 'Vector'), t.inputs[0])
    if emitk: e = m.t.nodes.new('ShaderNodeEmission'); m.t.links.new(t.outputs[0], e.inputs[0]); e.inputs[1].default_value = emitk; s = e.outputs[0]
    else: s = m.pbr(Base_Color=t.outputs[0], Roughness=rough).outputs[0]
    tr = m.t.nodes.new('ShaderNodeBsdfTransparent'); mx = m.t.nodes.new('ShaderNodeMixShader'); m.t.links.new(t.outputs[1], mx.inputs[0]); m.t.links.new(tr.outputs[0], mx.inputs[1]); m.t.links.new(s, mx.inputs[2]); m.surf(mx.outputs[0]); MATS[name] = m.m; return name
def add_mat(name, im, k):
    """additive light sprite (flames, glare, beams): black adds nothing"""
    if name in MATS: return name
    m = Mat(name); t = m.t.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(png(name, im)); t.extension = 'CLIP'; m.t.links.new(m.attr('uvw', 'Vector'), t.inputs[0]); lp = m.t.nodes.new('ShaderNodeLightPath'); e = m.t.nodes.new('ShaderNodeEmission'); m.t.links.new(t.outputs[0], e.inputs[0]); m._set(e.inputs[1], m.math('MULTIPLY', m.math('ADD', lp.outputs['Is Camera Ray'], m.math('MULTIPLY', lp.outputs['Is Glossy Ray'], .7), clamp=True), k)); tr = m.t.nodes.new('ShaderNodeBsdfTransparent'); a = m.t.nodes.new('ShaderNodeAddShader'); m.t.links.new(e.outputs[0], a.inputs[0]); m.t.links.new(tr.outputs[0], a.inputs[1]); m.surf(a.outputs[0]); MATS[name] = m.m; NOSHADOW.add(name); return name
def fbm(h, w, base=4, oct_=6, seed=1, stretch=1.):
    g = np.random.default_rng(seed); out = np.zeros((h, w)); amp = 1.; tot = 0
    for o in range(oct_):
        a, b = max(2, int(base * 2 ** o * stretch * h / w) + 2), base * 2 ** o + 2; q = Image.fromarray((g.random((a, b)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC); out += np.asarray(q) / 255 * amp; tot += amp; amp *= .55
    return out / tot

# ------------------------------------------------------------------ shapes
def ball(W, m, c, r, seg=24, sc=(1, 1, 1), rot=(0, 0, 0)):
    with W.at(*c, rot[2], rot[0], rot[1]): W.grid(m, lambda u, v: (r * sc[0] * math.sin(pi * v) * math.cos(2 * pi * u), r * sc[1] * math.sin(pi * v) * math.sin(2 * pi * u), -r * sc[2] * math.cos(pi * v)), seg + 1, seg // 2 + 1)
def rod(W, m, a, b, r=.01, r2=None, seg=12): W.tube(m, [a, b], [r, r2 if r2 is not None else r], seg)
def sheet_(W, m, pts, uv=True):
    """a curved sheet from a function of u, v seen from both sides"""
    W.grid(m, pts, 40, 28)
def blob(mat, els, res=.012, name='blob', thr=.6, smooth=True):
    """liquid or dough from metaballs: els [(x, y, z, r)]"""
    mb = bpy.data.metaballs.new(name); mb.resolution = res; mb.render_resolution = res; mb.threshold = thr
    for x, y, z, r in els: e = mb.elements.new(); e.co = (x, y, z); e.radius = r; e.stiffness = 2.
    o = bpy.data.objects.new(name, mb); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); bpy.data.metaballs.remove(mb); me.materials.clear(); me.materials.append(MATS[mat]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); q = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(q); return q
def fur(name, col, roots, normals, L=.03, n=6, droop=.4, r=.0006, jit=.5, comb=(0, 0, 0), col2=None, rough=.45, seed=2):
    """hair curves on points: roots, normals (N x 3)"""
    g = np.random.default_rng(seed); N = len(roots); roots = np.asarray(roots, float); nn = np.asarray(normals, float) + g.normal(0, jit * .35, (N, 3)) + np.asarray(comb, float); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9; Ls = L * g.uniform(.6, 1.25, N); t = np.linspace(0, 1, n); P = roots[:, None] + nn[:, None] * (Ls[:, None] * t)[..., None]; P[:, :, 2] -= (droop * Ls[:, None] * t ** 2); P += g.normal(0, L * .03, P.shape) * t[None, :, None]
    c = bpy.data.hair_curves.new(name); c.add_curves([n] * N); c.attributes['position'].data.foreach_set('vector', P.astype('f').ravel()); a = c.attributes.get('radius') or c.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.tile(r * (1 - .85 * t), N).astype('f')); a = c.attributes.new('tone', 'FLOAT', 'CURVE'); a.data.foreach_set('value', g.random(N).astype('f'))
    if 'fur_' + name not in MATS:
        m = Mat('fur_' + name); b = m.t.nodes.new('ShaderNodeBsdfPrincipled'); q = m.mix(m.attr('tone'), lin(col), lin(col2 or col, 1. if col2 else .55)); m._set(b.inputs['Base Color'], q); b.inputs['Roughness'].default_value = rough; b.inputs['Sheen Weight'].default_value = .2; m.surf(b.outputs[0]); MATS['fur_' + name] = m.m
    c.materials.append(MATS['fur_' + name]); o = bpy.data.objects.new(name, c); bpy.context.scene.collection.objects.link(o); return o
def surf_points(ob, N, seed=3, keep=None):
    """random points and normals on a mesh object"""
    me = ob.data; me.calc_loop_triangles(); T = np.array([t.vertices[:] for t in me.loop_triangles]); P = np.array([v.co[:] for v in me.vertices]); A, B, C = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; nr = np.cross(B - A, C - A); ar = np.linalg.norm(nr, axis=1); g = np.random.default_rng(seed); i = g.choice(len(T), N, p=ar / ar.sum()); u, v = g.random(N), g.random(N); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]; Q = A[i] + (B - A)[i] * u[:, None] + (C - A)[i] * v[:, None]; n = nr[i] / ar[i][:, None]
    if keep is not None: k = keep(Q); Q, n = Q[k], n[k]
    return Q, n

# ------------------------------------------------------------------ chalk, print, signs
def chalk(name, size, fn, fade=.92, base=24, col=(238, 233, 218)):
    im = Image.new('L', size, 0); fn(ImageDraw.Draw(im)); im = im.filter(ImageFilter.GaussianBlur(.8)); a = np.asarray(im).astype(float) / 255; g = np.random.default_rng(3); n = np.asarray(Image.fromarray((g.random(a.shape) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.9))).astype(float) / 255; a = a * np.clip((n - .37) * 6, .22, 1) * fade; sm = fbm(size[1], size[0], 3, 5, 4); b = base + 34 * np.clip(sm - .42, 0, 1) * 2.4
    out = np.stack([b * (1 - a) * k + a * c for c, k in zip(col, (1., 1.02, .98))], 2); return image(name, png(name, Image.fromarray(out.clip(0, 255).astype('uint8'))), .9)
def ct(d, W, y, t, s, f=CH_, v=255, x=None, an='mm'): d.text((W / 2 if x is None else x, y), t, font=F_(f, s), fill=v, anchor=an)
def score(name, L, R, heads=('HOME', 'AWAY'), size=(700, 900), s=92, foot=None, ring=None):
    """a chalked scoreboard: two columns of numbers, everything but the last struck out"""
    def fn(d):
        w, h = size; r = random.Random(5); ct(d, w, 62, heads[0], 78, x=w * .26); ct(d, w, 62, heads[1], 78, x=w * .74); d.line([(w / 2, 20), (w / 2 + 3, h - 20)], fill=230, width=6); d.line([(20, 112), (w - 20, 108)], fill=230, width=6); st = min(s * 1.12, (h - (260 if foot else 150)) / max(len(L), len(R)))
        for c, x in ((L, .26), (R, .74)):
            for i, q in enumerate(c):
                y = 165 + i * st; ct(d, w, y, str(q), int(s), x=w * x + r.uniform(-8, 8))
                if i < len(c) - 1: d.line([(w * x - s * .8, y + 6), (w * x + s * .8, y - 6)], fill=190, width=6)
        if foot: ct(d, w, h - 70, foot, 104)
        if ring: x, i = ring; y = 165 + i * st; d.ellipse([w * x - s * 1.1, y - s * .62, w * x + s * 1.1, y + s * .62], outline=255, width=7)
    return chalk(name, size, fn)
def slate(W, m, w, h, loc=(0, 0, 0), rot=(0, 0, 0), frame='wd_dark', fw=.045, ledge=True):
    """framed blackboard; origin at the centre"""
    simple('chalk', '#ece9df', .95, bump=.5, bs=300.)
    with W.m4(W.L(loc, rot)):
        W.pic(m, w, h, (0, -.012, 0)); W.box('blk_paint', (w, .012, h), (0, -.004, 0), r=.001)
        for sx in (-1, 1): W.box(frame, (fw, .034, h + 2 * fw), (sx * (w + fw) / 2, -.010, 0), r=.008, seg=3)
        for sz in (-1, 1): W.box(frame, (w, .034, fw), (0, -.010, sz * (h + fw) / 2), r=.008, seg=3)
        if ledge: W.box(frame, (w + 2 * fw, .07, .016), (0, -.045, -h / 2 - fw), r=.005, seg=3); W.lathe('chalk', [(.0, 0), (.0055, .001), (.0055, .05), (0, .052)], (w * .2, -.052, -h / 2 - fw + .014), (0, pi / 2, .2), 12)
def easel(W, x, y, rz, m, w, h, top=1.55, wood='wd_bar'):
    with W.at(x, y, 0, rz):
        for sx in (-1, 1): W.box(wood, (.045, .026, top), (sx * (w / 2 + .02), .02, top / 2), (-.10, 0, 0), r=.006, seg=3)
        W.box(wood, (.04, .026, top), (0, .30, top / 2 - .02), (.16, 0, 0), r=.006); slate(W, m, w, h, (0, -.012, top - h / 2 - .02), (-.10, 0, 0), wood)
def paper_img(size, fn, col=(228, 218, 190), aged=.5, seed=3):
    w, h = size; n = fbm(h, w, 3, 6, seed); e = np.minimum(np.minimum(np.arange(w), np.arange(w)[::-1])[None] / w, np.minimum(np.arange(h), np.arange(h)[::-1])[:, None] / h); k = 1 - aged * (.35 * (n - .35) + .22 * np.exp(-e * 22)); a = np.array(col)[None, None] * k[..., None] * np.array([1, .985, .95 + .05 * (1 - aged)]); im = Image.fromarray(a.clip(0, 255).astype('uint8')); fn(ImageDraw.Draw(im)); return im
def paper(W, m, w, h, loc, rot=(0, 0, 0), curl=.012, seed=1):
    r = random.Random(seed); a, b, c = r.uniform(0, 6), r.uniform(0, 6), r.uniform(.6, 1.2)
    with W.m4(W.L(loc, rot)): W.grid(m, lambda u, v: ((u - .5) * w, -.004 - curl * (abs(2 * u - 1) ** 3 * abs(2 * v - 1) * c + .3 * math.sin(u * 5 + a) * math.sin(v * 4 + b)), (v - .5) * h), 24, 24, flip=False)
def pin(W, x, y, z, m='pinr'): simple('pinr', '#c01c22', .3, coat=.6, bump=0.); ball(W, m, (x, y - .008, z), .006, 14)
def neon(W, txt, size, loc, rot=(0, 0, 0), col=(1., .12, .45), st=16., font=CH_, back=True):
    n = 'neon_%s' % ''.join('%02x' % int(v * 255) for v in col); emit(n, col, st * .5, st); W.text(n, txt, size, loc, rot, font, ex=.004, bevel=size * .012)
def neon_line(W, pts, col=(1., .12, .45), r=.007, st=16., closed=False): n = 'neon_%s' % ''.join('%02x' % int(v * 255) for v in col); emit(n, col, st * .5, st); W.tube(n, pts, r, 10, closed)
def sign(W, txt, w, h, loc, rot=(0, 0, 0), bg='#0f2c1d', fg='#e0bf72', font=CZ, sub=None, lamps=True, frame='wd_dark'):
    s = 1400 / w; W_, H_ = 1400, int(h * s)
    def fn(d): d.rounded_rectangle([22, 22, W_ - 22, H_ - 22], 26, outline=fg, width=9); q = H_ * (.46 if sub else .5); z = int(H_ * (.44 if sub else .55)); f = F_(font, z); k = min(1, (W_ * .86) / f.getlength(txt)); d.text((W_ / 2, q), txt, font=F_(font, int(z * k)), fill=fg, anchor='mm'); d.text((W_ / 2, H_ * .78), sub or '', font=F_(BC, int(H_ * .15)), fill=fg, anchor='mm')
    im = Image.new('RGB', (W_, H_), bg); fn(ImageDraw.Draw(im)); m = pic_mat('sg_' + ''.join(c for c in txt if c.isalnum()), im, .45, coat=.3)
    with W.m4(W.L(loc, rot)):
        W.pic(m, w, h, (0, -.03, 0)); W.box(frame, (w + .08, .05, h + .08), (0, 0, 0), r=.012, seg=3)
        if lamps:
            for sx in (-.3, .3): metal('brass', '#b8863b', .2); W.tube('blk_paint', [(sx * w, 0, h / 2 + .06), (sx * w, -.12, h / 2 + .22), (sx * w, -.26, h / 2 + .20)], .009, 8); W.lathe('enamel_green', [(.075, 0), (.07, .02), (.03, .06), (.015, .07)], (sx * w, -.26, h / 2 + .13), seg=28); p = W.M @ V3((sx * w, -.26, h / 2 + .12)); light('SPOT', p, 26, kelvin(3000), .03, W.M @ V3((sx * w * .8, 0, -h * .1)), 100, .8)

# ------------------------------------------------------------------ darts and boards (hero versions)
def hdart(W, p, d=(0, 1, -.08), fl='#d1161f', barrel='tung', k=1., roll=.4, shaft='#101012', shape='std', art=None, bk=None):
    """a dart you can put a lens on: tip at p, flying along d"""
    metal('tung', '#a9a6a4', .24, '#4a4744', .35); metal('gold_b', '#d9a441', .16, '#7a5216', .3); metal('steel', '#c6c9cd', .16, '#5a5a5c', .2); metal('blackpvd', '#1c1d20', .25, '#0a0a0a', .2); sn = 'sh_' + shaft[1:]; simple(sn, shaft, .3, coat=.5, bump=0.); fn = 'flt_' + fl[1:]
    if fn not in MATS:
        m = Mat(fn); q = m.pbr(Base_Color=m.mix(m.rng(m.noise(m.pos(), 40., 3.), .3, .7), lin(fl), lin(fl, .8)), Roughness=.33, Coat_Weight=.6, Coat_Roughness=.08, Transmission_Weight=0.); t = m.n('BsdfTranslucent', 0, None, Color=lin(fl)); x = m.t.nodes.new('ShaderNodeMixShader'); x.inputs[0].default_value = .22; m.t.links.new(q.outputs[0], x.inputs[1]); m.t.links.new(t, x.inputs[2]); m.surf(x.outputs[0]); MATS[fn] = m.m
    D = V3(d).normalized(); q = V3((0, 0, 1)).rotation_difference(-D); M = Matrix.Translation(V3(p)) @ (q @ Quaternion((0, 0, 1), roll)).to_matrix().to_4x4() @ Matrix.Scale(k, 4)
    with W.m4(M):
        W.lathe('steel', [(0, 0), (.0007, .004), (.0011, .028), (.0011, .033)], seg=14); z = .032; pr = [(.0012, z), (.0028, z + .004)]; z += .004; nr = 17
        for i in range(nr):
            bul = .0034 + .0004 * math.sin(pi * i / nr); gr = 0 if i in (0, 6, 7, 8, 16) else .0005; pr += [(bul, z + .0002), (bul, z + .0018), (bul - gr, z + .0021), (bul - gr, z + .0027)]; z += .0029
        pr += [(.0030, z), (.0024, z + .002)]; W.lathe(barrel, pr, seg=28, sharp=25); z += .002; W.lathe(sn, [(.0024, z), (.0026, z + .002), (.0021, z + .012), (.0027, z + .014), (.0027, z + .016), (.0020, z + .030), (.0017, z + .048), (0, z + .049)], seg=18)
        z0 = z + .010; O = dict(std=[(.0008, 0), (.0195, .013), (.0215, .021), (.0215, .036), (.0185, .044), (.0008, .044)], kite=[(.0008, 0), (.0185, .020), (.0190, .024), (.0008, .044)], slim=[(.0008, 0), (.0125, .012), (.0135, .020), (.0135, .040), (.0008, .044)])[shape]
        for q_ in range(4):
            a = q_ * pi / 2; c, s = math.cos(a), math.sin(a); mt = fn
            for t, sg in ((.00018, 1), (-.00018, -1)):
                v = [(x * c - t * s, x * s + t * c, z0 + y) for x, y in O]; uv = [(x / .0215, y / .044) for x, y in O]; W._put(art if art else mt, v, [(-s * sg, c * sg, 0)] * len(v), [list(range(len(v)))], None, uv)
            e = [(x * c, x * s, z0 + y) for x, y in O]; simple('fl_edge', '#f2eee4', .5, bump=0.); W.tube(mt, e, .00035, 5)
    return M
def at_board(num, ring='T', off=(0, 0)):
    """x, z of a bed on the standard board: ring T D S s B b"""
    i = ORDER.index(num) if num in ORDER else 0; a = i * pi / 10; r = dict(T=.103, D=.166, S=.134, s=.058, B=0., b=.011)[ring]; return r * math.sin(a) + off[0], r * math.cos(a) + off[1]
def sisal_hero(name, col, wear=.3):
    if name in MATS: return
    m = Mat(name); Pp = m.gp(); f = m.voro(Pp, 1500.); f2 = m.voro(Pp, 1500., 'F1', 1); g = m.noise(Pp, 70., 6., .7); b = m.noise(Pp, 700., 3., .7); lum = m.n('RGBToBW', 0, None, Color=f2); c = m.mix(lum, lin(col, .62), lin(col, 1.28)); c = m.mix(m.math('MULTIPLY', m.rng(f, .5, .95), .75), c, lin(col, .22)); c = m.mix(m.math('MULTIPLY', m.rng(g, .48, .78), wear), c, lin('#5f5040'))
    ho = m.rng(m.voro(Pp, 210.), .10, .19, 1., 0.); ho = m.math('MULTIPLY', ho, m.rng(m.noise(Pp, 13., 2.), .52, .62)); c = m.mix(m.math('MULTIPLY', ho, .75), c, (.008, .006, .005, 1)); h = m.math('SUBTRACT', m.math('ADD', m.math('MULTIPLY', m.math('SUBTRACT', 1., f), .9), m.math('MULTIPLY', b, .5)), m.math('MULTIPLY', ho, 1.6)); m.pbr(Base_Color=c, Roughness=.9, Specular_IOR_Level=.22, Sheen_Weight=.12, Sheen_Roughness=.5, Normal=m.bump(h, .0011, .85)); MATS[name] = m.m
def board(W, hero=False, wear=.3, ring=True):
    """tournament board, bull at the origin, face at y 0"""
    if hero:
        for n, c in (('sis_blk', '#1b1814'), ('sis_cream', '#d5c294'), ('sis_red', '#a81d20'), ('sis_grn', '#0e6238')): sisal_hero(n, c, wear)
    metal('bd_wire', '#c3c6ca', .2, '#55565a', .25); dartboard(W, wear)
    if hero:   # real blade wires that stand off the face and throw a line of shadow
        w = pi / 20
        for i in range(20): a = i * pi / 10 + w; W.box('bd_wire', (.0011, .0030, .156), (.0935 * math.sin(a), -.0010, .0935 * math.cos(a)), (0, a, 0), r=.0004)
        for r in (.00635, .0159, .099, .107, .162, .170): W.lathe('bd_wire', [(r - .0005, 0), (r - .0003, .0026), (r + .0003, .0026), (r + .0005, 0)], (0, 0, 0), (pi / 2, 0, 0), 120)
def light_ring(W, r=.36, col=(1., .93, .82), st=9., m='blk_paint'): emit('lring', col, st, st); W.lathe('lring', [(r - .006, -.02), (r + .006, -.02), (r + .006, .0), (r - .006, .0), (r - .006, -.02)], (0, -.09, 0), (pi / 2, 0, 0), 96); W.lathe(m, [(r + .006, -.03), (r + .03, -.02), (r + .03, .012), (r + .006, .01)], (0, -.09, 0), (pi / 2, 0, 0), 96)
def surround(W, m='surr', r=.36, col='#7c1217'): simple(m, col, .9, bump=.8, bs=900.); W.lathe(m, [(.229, -.03), (.229, .036), (r - .02, .042), (r, .03), (r, -.03)], (0, 0, 0), (pi / 2, 0, 0), 96)

# ------------------------------------------------------------------ drink
def jug(W, x, y, z, fill=.7, beer_m='beer_lager', rz=0., tilt=0.):
    glass('gl_clear', '#f5fbf8', .0, 1.47, smudge=.35); beer('beer_lager', '#d99a1c', .10); beer('beer_ale', '#a8520a', .05); simple('foam', '#efe4c8', .75, sss=.3, bs=300., bump=.6)
    with W.at(x, y, z, rz, 0, tilt):
        H = .235; R = lambda t: .062 + .018 * math.sin(pi * (t * .8 + .1)) + .006 * t; W.lathe('gl_clear', [(0, 0), (.060, 0)] + [(R(t), H * t) for t in np.linspace(.02, 1, 14)] + [(R(1) + .003, H + .004), (R(1) - .003, H + .004)] + [(R(t) - .0045, H * t) for t in np.linspace(.98, .05, 12)] + [(0, .012)], seg=48); f = fill; W.lathe(beer_m, [(0, .0125), (.055, .0128)] + [(R(t) - .005, H * t) for t in np.linspace(.07, f, 9)] + [(0, H * f)], seg=48); W.lathe('foam', [(0, H * f - .0005), (R(f) - .0055, H * f), (R(f + .1) - .0055, H * f + .02), (R(f) - .015, H * f + .026), (0, H * f + .028)], seg=36); W.tube('gl_clear', [(R(.85), 0, H * .87), (R(.85) + .05, 0, H * .86), (R(.5) + .066, 0, H * .55), (R(.2) + .04, 0, H * .24), (R(.2) - .001, 0, H * .2)], .0085, 14)
def pint_in(W, M, fill=.8, m='beer_lager', s=1.45, drop=.075):
    """a pint held in a fist: M from Fig.grip with up as its axis"""
    with W.m4(M @ Matrix.Scale(s, 4)): pint(W, 0, 0, -drop, fill, m)
def can(W, x, y, z, m='can_g', s=1., rot=(0, 0, 0), cols=('#1f6b3a', '#e9e4d6'), txt='TOPS', crush=0.):
    metal('alu', '#c9ccd0', .22, '#77787a', .2); n = m
    if n not in MATS:
        im = Image.new('RGB', (900, 520), cols[0]); d = ImageDraw.Draw(im); d.rectangle([0, 0, 900, 30], fill=cols[1]); d.rectangle([0, 490, 900, 520], fill=cols[1])
        for o in (0, 450): d.ellipse([o + 75, 110, o + 375, 410], fill=cols[1]); d.text((o + 225, 262), txt, font=F_(AN, 118), fill=cols[0], anchor='mm')
        pic_mat(n, im, .24, metallic=.55, coat=.5)
    with W.m4(W.L((x, y, z), rot) @ Matrix.Scale(s, 4)):
        R = .033; H = .118; tw = lambda u, v: (R * (1 - crush * .5 * math.sin(v * pi) * (1 + .5 * math.cos(6 * pi * u + v * 5)))); W.grid(n, lambda u, v: (tw(u, v) * math.sin(-2 * pi * u), tw(u, v) * math.cos(-2 * pi * u) * -1, .008 + (H - .016) * v * (1 - crush * .35)), 49, 24 if crush else 4); h = .008 + (H - .016) * (1 - crush * .35); W.lathe('alu', [(R, h), (R - .004, h + .008), (R - .0045, h + .010), (R - .007, h + .0095), (R - .008, h + .006), (0, h + .006)], seg=40); W.lathe('alu', [(R, .008), (R - .006, .001), (R - .009, 0), (R - .011, .003), (0, .006)], seg=40); W.box('alu', (.011, .022, .001), (0, -.004, h + .0075), r=.0004)
def flute(W, x, y, z, s=1.): glass('gl_clear', '#f5fbf8', .0, 1.47); beer('fizz', '#e8c96a', .08); W.lathe('gl_clear', [(0, 0), (.030, 0), (.030, .002), (.004, .006), (.0035, .075), (.010, .085), (.022, .12), (.0245, .16), (.021, .215), (.0195, .215), (.0230, .16), (.0205, .12), (.008, .088), (0, .085)], (x, y, z), seg=32); W.lathe('fizz', [(0, .0855), (.008, .0885), (.0202, .12), (.0225, .155), (.0215, .185), (0, .185)], (x, y, z), seg=32)
def spill(mat_, p, n=46, spread=.16, up=.2, seed=1, dirn=(1, 0, .4), r0=.02, res=.006):
    """a slug of liquid breaking into drops"""
    r = random.Random(seed); D = V3(dirn).normalized(); E = []; s1 = D.orthogonal().normalized(); s2 = D.cross(s1)
    for i in range(n):
        t = (i / n) ** 1.2; a = r.uniform(0, 2 * pi); sp = spread * t * r.uniform(.15, .9); q = V3(p) + D * up * t * r.uniform(.7, 1.25) + (s1 * math.cos(a) + s2 * math.sin(a)) * sp * .5 - V3((0, 0, .25 * up * t * t)); E.append((*q, r0 * (1 - .78 * t) * r.uniform(.55, 1.2)))
    return blob(mat_, E, res)

# ------------------------------------------------------------------ metalware
def cup(W, x, y, z, H=.42, m='silver', base='blk_lac', handles=True, s2=None, gold=None, engraved=None, plinth=True, w=1.):
    """two-handled trophy cup on a stepped plinth; H = overall height"""
    metal('silver', '#d6d8dc', .10, '#6b6458', .35); metal('goldm', '#e2ae48', .13, '#7c5214', .35); simple('blk_lac', '#0b0a0b', .16, coat=1., bump=0.); wood('wd_plinth', '#2a0f07', '#5a2412', '#8a4322', rough=(.1, .25), coat=1., wear=.2)
    with W.at(x, y, z, 0, 0, 0, H):
        pz = .22 if plinth else 0.
        if plinth: W.lathe(base, [(0, 0), (.24, 0), (.245, .02), (.24, .06), (.205, .07), (.20, .10), (.19, .17), (.175, .19), (.17, .22), (0, .22)], seg=64); W.lathe(gold or m, [(.1965, .11), (.2, .112), (.1955, .158), (.192, .16)], seg=64)
        t = 1 - pz; pr = [(0, 0), (.150, 0), (.155, .012), (.13, .03), (.06, .055), (.035, .09), (.030, .15), (.055, .17), (.058, .19), (.038, .205), (.040, .235), (.10, .27), (.17, .34), (.205, .44), (.212, .56), (.200, .70), (.196, .84), (.215, .93), (.235, .965), (.238, .985), (.228, .99), (.218, .965), (.190, .86), (.19, .7), (.2, .56), (.19, .45), (.15, .36), (0, .30)]
        W.lathe(m, [(a * w, pz + b * t) for a, b in pr], seg=96)
        if gold: W.lathe(gold, [(.2125 * w, pz + .545 * t), (.219 * w, pz + .56 * t), (.2120 * w, pz + .575 * t)], seg=96); W.lathe(gold, [(.232 * w, pz + .955 * t), (.244 * w, pz + .975 * t), (.232 * w, pz + .995 * t)], seg=96)
        if handles:
            for g in (-1, 1): Q = [(.198, .88), (.27, .97), (.36, .95), (.40, .82), (.37, .66), (.30, .52), (.24, .44), (.205, .43)]; W.tube(gold or m, [(g * a * w, 0, pz + b * t) for a, b in smooth(Q, 6)], [.017 + .010 * math.sin(pi * i / 42) for i in range(43)], 14); ball(W, gold or m, (g * .405 * w, 0, pz + .84 * t), .022, 16)
        if engraved: n = 'eng_' + ''.join(c for c in engraved if c.isalnum()); im = Image.new('RGB', (900, 420), '#caa24a'); d = ImageDraw.Draw(im); d.rectangle([18, 18, 882, 402], outline='#3a2708', width=8); L = engraved.split('|'); [d.text((450, 210 + (i - (len(L) - 1) / 2) * 130), t_, font=F_(CZ, 108 if len(L) > 1 else 150), fill='#2b1c06', anchor='mm') for i, t_ in enumerate(L)]; pic_mat(n, im, .3, metallic=.8); W.grid(n, lambda u, v: (.205 * math.sin((u - .5) * 1.1), -.205 * math.cos((u - .5) * 1.1), .10 + .068 * v), 16, 2)
def smooth(P, n=8):
    P = [V3(p if len(p) == 3 else (*p, 0)) for p in P]; out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(n): t = k / n; q = .5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); out.append(q[:2] if P[0].z == 0 and all(p.z == 0 for p in P) else q[:])
    out.append(P[-1][:2] if all(p.z == 0 for p in P) else P[-1][:]); return out
def bell(W, x, y, z, s=1., swing=.0, rope=True):
    metal('brass_pol', '#d09a45', .1, amt=.25); cloth('rope', '#c9b487', '#8a744a', 600.)
    with W.at(x, y, z, 0, 0, swing, s):
        W.lathe('brass_pol', [(0, .16), (.02, .158), (.045, .145), (.058, .12), (.064, .08), (.075, .04), (.095, .012), (.104, 0), (.102, -.006), (.092, -.004), (.072, .03), (.060, .08), (.05, .12), (0, .14)], seg=64); W.lathe('brass_pol', [(.0665, .062), (.069, .066), (.0655, .07)], seg=64); W.tube('brass_pol', [(0, 0, .155), (0, 0, .19)], .011, 12); ball(W, 'brass_pol', (.012, 0, -.012), .019)
        if rope:
            for k in range(2): W.tube('rope', [(.012 + .004 * math.cos(t * 9 + k * pi), .004 * math.sin(t * 9 + k * pi), -.03 - .03 * t) for t in np.linspace(0, 6, 60)], .0055, 8)
            ball(W, 'rope', (.012, 0, -.215), .014, sc=(1, 1, 1.4))
def medal(W, M, col='goldm'): pass

# ------------------------------------------------------------------ light and weather sprites
def flame_img(seed=1, w=256, h=640):
    n = fbm(h, w, 3, 6, seed, 1.); y = np.linspace(1, 0, h)[:, None]; x = np.linspace(-1, 1, w)[None]; sway = .16 * np.sin(y * 7. + seed * 1.7) * y + .08 * np.sin(y * 15. + seed) * y; hw = .16 + .55 * np.sin(np.clip(y * 1.05 + .06, 0, 1) * pi) ** .8 * (1 - y * .35); d = 1 - np.abs(x - sway) / hw; v = np.clip(d * 1.25 + (n - .52) * 2.4 * (.35 + y) - y * .55, 0, 1); v = v * np.clip(y * 12, 0, 1)
    r = np.clip(v * 2.6, 0, 1); g = np.clip(v * 1.9 - .28, 0, 1) ** 1.2; b = np.clip(v * 2.1 - 1.15, 0, 1); return Image.fromarray((np.stack([r, g, b], 2) * 255).astype('uint8'))
def flame(W, x, y, z, w, h, seed=1, k=9., az=0.):
    for i in range(2): n = 'flame%d' % (seed * 2 + i); add_mat(n, flame_img(seed * 2 + i), k * (.8 if i else 1.)); W.pic(n, w, h, (x + .02 * i, y + .06 * i, z + h / 2), (0, 0, az))
def sparks(W, x, y, z, h=1.6, n=90, spread=.3, seed=1, col=(1., .62, .22), st=60., r=.0035):
    m = 'spk_%d%d' % (int(col[1] * 99), int(col[2] * 99)); emit(m, col, 0., st); NOSHADOW.add(m); g = random.Random(seed)
    for i in range(n):
        a = g.uniform(0, 2 * pi); sp = spread * g.random() ** .7; v = h * g.uniform(.45, 1.); t = g.uniform(.25, 1.05); P = []
        for k in range(4): q = t + k * .035; P.append((x + math.cos(a) * sp * q * 1.3, y + math.sin(a) * sp * q * 1.3, z + v * 1.9 * q - v * 1.0 * q * q))
        W.tube(m, P, [r * .4, r, r, r * .3], 4, cap=False)
def smoke_img(seed=1, s=512, dens=1.):
    n = fbm(s, s, 3, 7, seed); y, x = np.mgrid[-1:1:s * 1j, -1:1:s * 1j]; r = np.hypot(x, y); a = np.clip((n - .27) * 3.4 * np.clip(1.15 - r * 1.25, 0, 1) ** .8, 0, 1) * dens; q = 150 + 105 * np.clip((fbm(s, s, 5, 6, seed + 9) - .3) * 1.6 + .25 * (-y), 0, 1); return Image.fromarray(np.dstack([q, q, q, np.clip(a, 0, 1) * 255]).astype('uint8'), 'RGBA')
def smoke(W, pts, k=.0, seed=1, dens=.6, tint=None):
    """soft puffs: pts [(x, y, z, size)], facing the camera; k > 0 lets them glow a little"""
    for i, (x, y, z, s) in enumerate(pts): n = alpha_mat('smk%d_%d' % (seed, i % 5), smoke_img(seed * 7 + i % 5, dens=dens), k, .95); NOSHADOW.add(n); W.pic(n, s, s, (x, y, z), (0, W.rs.uniform(-3, 3), 0))
def glow_img(s=256, p=2.2): y, x = np.mgrid[-1:1:s * 1j, -1:1:s * 1j]; v = np.clip(1 - np.hypot(x, y), 0, 1) ** p; return Image.fromarray((np.dstack([v] * 3) * 255).astype('uint8'))
def star_img(s=768, rays=14, seed=2):
    y, x = np.mgrid[-1:1:s * 1j, -1:1:s * 1j]; r = np.hypot(x, y) + 1e-4; a = np.arctan2(y, x); g = np.random.default_rng(seed); v = np.clip(1 - r, 0, 1) ** 3 * .5 + np.exp(-r * r * 90)
    for i in range(rays): b = g.uniform(-pi, pi); d = np.abs(np.angle(np.exp(1j * (a - b)))); L = g.uniform(.45, 1.); v += np.exp(-(d * r * g.uniform(55, 120)) ** 2) * np.clip(1 - r / L, 0, 1) ** 1.6 * .8
    return Image.fromarray((np.clip(np.dstack([v, v * .97, v * .9]), 0, 1) * 255).astype('uint8'))
def glare(W, x, y, z, s, k=8., star=True, col=None): n = add_mat('glr%d' % star, star_img() if star else glow_img(), k); W.pic(n, s, s, (x, y, z))
def beam(W, a, b, r0=.05, r1=.5, col=(1, 1, 1), st=.5):
    """a lit cone in haze"""
    n = 'shaft_%s_%d' % (''.join('%02x' % int(v * 255) for v in col), int(st * 100)); shaft(n, col, st); A, B = V3(a), V3(b); D = (B - A).normalized(); u = D.orthogonal().normalized(); v = D.cross(u); L = (B - A).length; P, N, G, F = [], [], [], []
    for i in range(10):
        t = i / 9; r = r0 + (r1 - r0) * t
        for j in range(33): c = math.cos(2 * pi * j / 32); s = math.sin(2 * pi * j / 32); d = u * c + v * s; P.append((A + D * L * t + d * r)[:]); N.append(d[:]); G.append((t, 0, 0))
    F = [[i * 33 + j, i * 33 + j + 1, (i + 1) * 33 + j + 1, (i + 1) * 33 + j] for i in range(9) for j in range(32)]; NOSHADOW.add(n); W._put(n, P, N, F, G)
def confetti(W, box, n=160, seed=3, cols=('#e2232a', '#e8b84a', '#f4f0e8', '#2d6cc0'), s=.02):
    r = random.Random(seed); x0, x1, y0, y1, z0, z1 = box
    for c in cols: simple('cf' + c[1:], c, .35, coat=.4, bump=0.)
    for i in range(n):
        c = r.choice(cols); cu = r.uniform(-.6, .6)
        with W.at(r.uniform(x0, x1), r.uniform(y0, y1), r.uniform(z0, z1), r.uniform(0, 6), r.uniform(0, 6), r.uniform(0, 6)): a = s * r.uniform(.7, 1.3); W.grid('cf' + c[1:], lambda u, v: ((u - .5) * a, cu * a * (u - .5) ** 2 * 3, (v - .5) * a * .55), 5, 2)
def rain(W, box, n=260, seed=2, st=.8):
    emit('rain', (.62, .74, 1.), 0., st); NOSHADOW.add('rain'); r = random.Random(seed); x0, x1, y0, y1, z0, z1 = box
    for i in range(n): x, y, z = r.uniform(x0, x1), r.uniform(y0, y1), r.uniform(z0, z1); L = r.uniform(.05, .16); W.tube('rain', [(x, y, z), (x + .012, y, z - L)], .0008, 3, cap=False)

# ------------------------------------------------------------------ things to wear: rest space of a head (Fig.head()), 1 unit = the figure's height, facing -y
def _dome(W, m, c, rx, ry, z0, h, p=2.3, n=40, k=14, scale=1., flat=1.):
    W.grid(m, lambda u, v: (c[0] + rx * scale * (max(0, 1 - v ** p)) ** (1 / p) * math.cos(2 * pi * u), c[1] + ry * scale * (max(0, 1 - v ** p)) ** (1 / p) * math.sin(2 * pi * u), z0 + h * flat * v), n + 1, k)
def cap(W, F, col='#16181d', brim=None, back=False, z=None, logo=None, tilt=0., side=0.):
    """baseball cap; tuck the hair at the same z when the figure is made (tuck=z)"""
    z = z if z is not None else F.tucked; cx, cy, rx, ry = F.ring(z, .006, 90); n = 'cap_' + col[1:]; b = 'cap_' + (brim or col)[1:]; [cloth(q, c, None, 700., sheen=.2) for q, c in ((n, col), (b, brim or col))]; g = 1 if back else -1
    with W.m4(F.head()):
        with W.at(cx, cy, z, side, tilt):
            _dome(W, n, (0, 0), rx, ry, 0, rx * .74, 2.3); W.tube(n, [(rx * math.cos(a), ry * math.sin(a), .001) for a in np.linspace(0, 2 * pi, 49)[:-1]], .0032, 8, True); ball(W, n, (0, 0, rx * .75), .006, 12)
            f = lambda s: (lambda u, v: ((u - .5) * 2 * rx * .86 * (1 - .22 * v * v), g * (ry * math.sqrt(max(.05, 1 - ((u - .5) * 2 * .86) ** 2)) * (1 - v * .0) - .004 + v * .062 * math.sqrt(max(0, 1 - (2 * u - 1) ** 4))), -.002 - v * .024 - .020 * (2 * u - 1) ** 2 + s)); W.grid(b, f(.0018), 25, 9); W.grid(b, f(-.0018), 25, 9, True); W.tube(b, [f(0)(u, 1) for u in np.linspace(0, 1, 25)], .0022, 6)
            for k in range(6): a = k * pi / 3 + .52; W.tube(n, [(rx * 1.004 * (max(0, 1 - v ** 2.2)) ** (1 / 2.2) * math.cos(a), ry * 1.004 * (max(0, 1 - v ** 2.2)) ** (1 / 2.2) * math.sin(a), rx * .742 * v) for v in np.linspace(0, .99, 14)], .0009, 4)
            if logo and not back: W.text('lg_w' if simple('lg_w', '#f4f0e8', .8) or 1 else '', logo, .030, (0, -ry * .985, rx * .30), (-.35, 0, 0), BB, ex=.002)
def bucket(W, F, col='#20262b', trim='#3f7f4a', z=None, tilt=0.):
    z = z if z is not None else F.tucked; cx, cy, rx, ry = F.ring(z, .006, 90); n, t = 'bk_' + col[1:], 'bk_' + trim[1:]; cloth(n, col, None, 700., sheen=.2); cloth(t, trim, None, 700., sheen=.2)
    with W.m4(F.head()):
        with W.at(cx, cy, z, 0, tilt):
            R = lambda v: 1.0 - .13 * v; W.grid(n, lambda u, v: (rx * R(v) * math.cos(2 * pi * u), ry * R(v) * math.sin(2 * pi * u), rx * .72 * v), 49, 8); W.grid(n, lambda u, v: (rx * .87 * v * math.cos(2 * pi * u), ry * .87 * v * math.sin(2 * pi * u), rx * .72 + .006 * (1 - v ** 4)), 49, 6)
            for s, mm in ((0, n), (-.003, t)): W.grid(mm, lambda u, v: ((rx + .045 * v) * math.cos(2 * pi * u), (ry + .045 * v) * math.sin(2 * pi * u), .001 - .034 * v ** 1.2 + s + .004 * math.sin(6 * pi * u) * v), 61, 8)
            W.tube(t, [((rx + .045) * math.cos(a), (ry + .045) * math.sin(a), -.0345 + .004 * math.sin(3 * a)) for a in np.linspace(0, 2 * pi, 61)[:-1]], .0026, 6, True); W.tube(t, [(rx * 1.004 * math.cos(a), ry * 1.004 * math.sin(a), .010) for a in np.linspace(0, 2 * pi, 49)[:-1]], .0035, 6, True)
def beanie(W, F, col='#7a2f22', z=None, pom=None):
    z = z if z is not None else F.tucked; cx, cy, rx, ry = F.ring(z, .008, 90); n = 'bn_' + col[1:]
    if n not in MATS: m = Mat(n); p = m.gp(); a = m.math('ARCTAN2', m.xyz(p, 1), m.xyz(p, 0)); r = m.math('SINE', m.math('MULTIPLY', a, 64.)); m.pbr(Base_Color=m.mix(m.rng(r, -1, 1), lin(col, .5), lin(col, 1.1)), Roughness=.95, Sheen_Weight=.5, Normal=m.bump(m.math('ADD', r, m.noise(m.pos(), 500., 2.)), .002, .9)); MATS[n] = m.m
    with W.m4(F.head()):
        with W.at(cx, cy, z): 
            g = lambda fn, nu, nv: W._put(n, *(lambda G: (G, np.array([(q[0], q[1], q[2] * .6 + .01) for q in G]) / np.linalg.norm([(q[0], q[1], q[2] * .6 + .01) for q in G], axis=1, keepdims=True), [[i * nv + j, (i + 1) * nv + j, (i + 1) * nv + j + 1, i * nv + j + 1] for i in range(nu - 1) for j in range(nv - 1)], np.array(G)))([fn(i / (nu - 1), j / (nv - 1)) for i in range(nu) for j in range(nv)]))
            g(lambda u, v: (rx * (max(0, 1 - v ** 2.1)) ** (1 / 2.1) * math.cos(2 * pi * u), ry * (max(0, 1 - v ** 2.1)) ** (1 / 2.1) * math.sin(2 * pi * u), rx * .95 * v + .002), 97, 14); g(lambda u, v: ((rx + .009 * math.sin(pi * v)) * math.cos(2 * pi * u) * 1.01, (ry + .009 * math.sin(pi * v)) * math.sin(2 * pi * u) * 1.01, -.012 + .048 * v), 97, 8)
            if pom: pass
    if pom: M = F.head() @ Matrix.Translation((cx, cy, z + rx * .98)); g = np.random.default_rng(1); d = g.normal(size=(1400, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); s = F.S * F.H; c = np.array(M.translation); fur('pom' + pom[1:], pom, c + d * .002, d, .030 * s, 4, .2, .0007, .3)
def flatcap(W, F, col='#6b5a44', z=None):
    z = z if z is not None else F.tucked; cx, cy, rx, ry = F.ring(z, .008, 90); n = 'fc_' + col[1:]
    if n not in MATS: m = Mat(n); p = m.gp(); h = m.math('ADD', m.math('SINE', m.math('MULTIPLY', m.math('ADD', m.xyz(p, 0), m.xyz(p, 1)), 700.)), m.math('SINE', m.math('MULTIPLY', m.math('SUBTRACT', m.xyz(p, 0), m.xyz(p, 1)), 700.))); c = m.mix(m.rng(h, -1.5, 1.5), lin(col, .45), lin(col, 1.5)); m.pbr(Base_Color=m.mix(m.rng(m.noise(p, 40., 3.), .4, .7), c, lin(col, .7)), Roughness=.95, Sheen_Weight=.4, Normal=m.bump(h, .0012, .6)); MATS[n] = m.m
    with W.m4(F.head()):
        with W.at(cx, cy, z): W.grid(n, lambda u, v: (rx * 1.10 * math.sin(pi * v / 2 if 0 else pi * (1 - v) / 2) ** .55 * math.cos(2 * pi * u), (ry * 1.02 * math.sin(pi * (1 - v) / 2) ** .55) * math.sin(2 * pi * u) - .016 * (1 - v), .004 + rx * (.42 * v ** .8) * (1 + .38 * math.sin(2 * pi * u) * (1 - v * .4)) + .010), 61, 14); f = lambda s: (lambda u, v: ((u - .5) * 2 * rx * .82, -(ry * math.sqrt(max(.05, 1 - ((u - .5) * 1.64) ** 2)) + v * .042 * math.sqrt(max(0, 1 - (2 * u - 1) ** 4))) - .004, .010 - v * .016 - .012 * (2 * u - 1) ** 2 + s)); W.grid(n, f(.002), 25, 7); W.grid(n, f(-.002), 25, 7, True); W.tube(n, [f(0)(u, 1) for u in np.linspace(0, 1, 25)], .0026, 6)
def hardhat(W, F, col='#e8e4da', z=None):
    z = z if z is not None else F.tucked; cx, cy, rx, ry = F.ring(z, .010, 90); n = 'hh_' + col[1:]; simple(n, col, .3, coat=.5, bump=.1)
    with W.m4(F.head()):
        with W.at(cx, cy, z): _dome(W, n, (0, 0), rx, ry, 0, rx * .9, 2.0); W.grid(n, lambda u, v: ((rx + .014 * v) * math.cos(2 * pi * u), (ry + (.014 + .034 * max(0, -math.sin(2 * pi * u)) ** 2) * v) * math.sin(2 * pi * u), -.006 * v), 61, 5); [W.tube(n, [(sx * .018, ry * math.cos(a) * 1.01, rx * .905 * math.sin(a)) for a in np.linspace(.35, 2.8, 20)], .006, 8) for sx in (-1, 0, 1)]
def helmet(W, F, col='#c8202a', z=None, stripe='#f4f0e8'):
    z = z if z is not None else F.tucked; cx, cy, rx, ry = F.ring(z, .016, 92); n = 'hm_' + col[1:]; simple(n, col, .15, coat=1., bump=0.); simple('hm_st', stripe, .2, coat=1., bump=0.)
    with W.m4(F.head()):
        with W.at(cx, cy, z - .02): _dome(W, n, (0, 0), rx, ry, 0, rx * 1.05, 2.0); W.tube('blk_paint', [(rx * math.cos(a), ry * math.sin(a), 0) for a in np.linspace(0, 2 * pi, 49)[:-1]], .006, 8, True); W.grid('hm_st', lambda u, v: ((u - .5) * .05, -ry * 1.012 * math.cos(pi * v), rx * 1.062 * math.sin(pi * v)), 5, 30)
        for sx in (-1, 1): W.tube('blk_paint', [(cx + sx * rx * .96, cy, z - .02), (cx + sx * rx * .86, cy - .02, z - .13), (cx + sx * .02, cy - ry * .72, F.eyez() - .155)], .0045, 6)
def tintlens(name, col, thru=.6):
    """see-through coloured lens with a real reflection"""
    if name in MATS: return
    m = Mat(name); t = m.n('BsdfTransparent', 0, None, Color=tuple(thru * v ** .5 for v in lin(col)[:3]) + (1,)); g = m.n('BsdfGlossy', 0, None, Color=(.9, .9, .9, 1), Roughness=.05); f = m.t.nodes.new('ShaderNodeFresnel'); f.inputs[0].default_value = 1.6; x = m.t.nodes.new('ShaderNodeMixShader'); m.t.links.new(f.outputs[0], x.inputs[0]); m.t.links.new(t, x.inputs[1]); m.t.links.new(g, x.inputs[2]); m.surf(x.outputs[0]); MATS[name] = m.m
def shades(W, F, kind='wrap', col='#0c0c0e', up_=0., lens=None):
    """glasses on the nose. kind: wrap, aviator, round, square, reader. up_: pushed up on the head (rest units)"""
    ez = F.eyez() + up_; ex = F.eyex(); lens = lens or ('#0b0c10' if kind in ('wrap', 'aviator', 'square') else None); fr = 'gf_' + col[1:]; (metal if kind in ('aviator', 'round') and col != '#0c0c0e' else simple)(fr, col, .2); yy = min(F.face(e, ez + dz) for e in ex for dz in (.012, 0., -.02)) - .006 if not up_ else F.face((ex[0] + ex[1]) / 2, ez) - .008
    if lens: tintlens('ln_' + lens[1:], lens, .62 if kind in ('aviator', 'round') else .06)
    else: glass('ln_clear', '#f6faf8', .0, 1.2, smudge=.1)
    ln = 'ln_' + lens[1:] if lens else 'ln_clear'; cx = (ex[0] + ex[1]) / 2; a, b = dict(wrap=(.041, .025), aviator=(.037, .033), round=(.031, .031), square=(.037, .028), reader=(.034, .023))[kind]; a = min(a, abs(ex[1] - ex[0]) * .50); e = dict(wrap=3., aviator=2.4, round=2., square=5., reader=3.)[kind]
    sq = lambda t, p: math.copysign(abs(math.cos(t)) ** (2 / p), math.cos(t)); sn = lambda t, p: math.copysign(abs(math.sin(t)) ** (2 / p), math.sin(t)); P = F.head_rest; Q = P[(np.abs(P[:, 2] - ez) < .02) & (P[:, 1] < (P[:, 1].min() + P[:, 1].max()) / 2 - .01)]; side = np.percentile(np.abs(Q[:, 0] - cx), 97)
    with W.m4(F.head()):
        for g in (-1, 1):
            c = cx + g * abs(ex[1] - ex[0]) / 2 * 1.02; wr = .30; q = lambda t, k=1.: (c + a * sq(t, e) * k, yy + wr * (abs(c - cx) + g * a * sq(t, e) * k) ** 2, ez + (b * sn(t, e) - (.010 if kind == 'aviator' and math.cos(t) * g > 0 and math.sin(t) < 0 else 0)) * k); W.tube(fr, [q(t) for t in np.linspace(0, 2 * pi, 41)[:-1]], .0030 if kind != 'round' else .0022, 8, True); W.grid(ln, lambda u, v: (lambda z: (z[0], z[1] - .002 * (1 - v * v), z[2]))(q(2 * pi * u, max(.001, v))), 41, 8, True)
            t0 = (c + g * a, yy + wr * (abs(c - cx) + a) ** 2, ez + b * .5); W.tube(fr, [t0, (cx + g * max(side + .003, abs(t0[0] - cx) - .004), yy + .055, ez + b * .5), (cx + g * (side + .005), yy + .13, ez + .006)], .0028, 8)
        W.tube(fr, [(cx - (abs(ex[1] - ex[0]) / 2 - a * .92), yy, ez + b * .35), (cx, yy - .003, ez + b * .5), (cx + (abs(ex[1] - ex[0]) / 2 - a * .92), yy, ez + b * .35)], .0026, 8)
def band(W, F, col='#c01f26', z=None, h=.016, knot=True):
    z = z if z is not None else F.eyez() + .085; cx, cy, rx, ry = F.ring(z, .005, 97); n = 'hb_' + col[1:]; cloth(n, col, None, 600.)
    with W.m4(F.head()): W.grid(n, lambda u, v: (cx + (rx + .003 * math.sin(pi * v)) * math.cos(2 * pi * u), cy + (ry + .003 * math.sin(pi * v)) * math.sin(2 * pi * u), z + (v - .5) * 2 * h), 61, 7)
def crown(W, F, z=None, m='goldm', s=1.):
    metal('goldm', '#e2ae48', .13, '#7c5214', .35); simple('ruby', '#a00f1c', .08, coat=1., bump=0.); z = z if z is not None else F.top() - .055; z = min(z, F.top() - .05); cx, cy, rx, ry = F.ring(z, .006, 97); rx, ry = max(rx, .06), max(ry, .06); rx, ry = rx * s, ry * s
    with W.m4(F.head()):
        with W.at(cx, cy, z):
            N = 5; hh = lambda u: .036 + .046 * abs(math.cos(pi * N * u)) ** 1.6; W.grid(m, lambda u, v: (rx * (1 + .12 * v) * math.cos(2 * pi * u), ry * (1 + .12 * v) * math.sin(2 * pi * u), hh(u) * v), 121, 8); W.grid(m, lambda u, v: (rx * .985 * (1 + .12 * v) * math.cos(2 * pi * u), ry * .985 * (1 + .12 * v) * math.sin(2 * pi * u), hh(u) * v), 121, 8, True)
            for k in range(N * 1): a = 2 * pi * k / N; ball(W, m, (rx * 1.12 * math.cos(a), ry * 1.12 * math.sin(a), .086), .0075, 12)
            for k in range(10): a = 2 * pi * (k + .5) / 10; ball(W, 'ruby', (rx * 1.02 * math.cos(a), ry * 1.02 * math.sin(a), .013), .006, 12)
            for q in (0, .026): W.tube(m, [(rx * 1.01 * math.cos(a), ry * 1.01 * math.sin(a), q) for a in np.linspace(0, 2 * pi, 61)[:-1]], .0028, 8, True)
def bow(W, F, col='#0b0b0d', z=.645, s=1., y=None):
    """bow tie at the collar, rest space of the upper chest"""
    n = 'bw_' + col[1:]; cloth(n, col, None, 900., sheen=.4); M = F.arm_.matrix_world @ F.B['Neck'].matrix @ (Matrix.Identity(4) if not hasattr(F, 'nk') else F.nk)
    c = F.pos('Neck'); q = (F.pos('LeftArm') - F.pos('RightArm')).normalized(); f = q.cross(V3((0, 0, 1))).normalized(); f = f if f.dot(F.d(0, 0, 1)) > 0 else -f; u = f.cross(q); u = u if u.z > 0 else -u; o = c + f * (y or .098) * F.k - u * .012 * F.k; R = Matrix((q, -f, u)).transposed().to_4x4()
    with W.m4(Matrix.Translation(o) @ R @ Matrix.Scale(F.k * s, 4)):
        for g in (-1, 1): W.grid(n, lambda a, b: (g * (.004 + .048 * a), -.004 - .012 * math.sin(pi * b) * (.4 + a) + .003 * math.sin(b * 12) * a, (b - .5) * (.018 + .036 * a)), 12, 12); W.grid(n, lambda a, b: (g * (.004 + .048 * a), .006, (b - .5) * (.018 + .036 * a)), 12, 6, True)
        ball(W, n, (0, -.010, 0), .011, 14, (1, .8, 1.15))
def tee_stripe(): pass
def lanyard(W, F, card='rd_card', col='#e2232a', w=.115, h=.16, m=None, drop=.30):
    n = 'ly_' + col[1:]; cloth(n, col, None, 900.); c = F.chest(); R = F.root.matrix_world.to_quaternion(); p = lambda x, z, f: c + (R @ V3((x, -f, z))) * F.k; W.tube(n, [p(-.085, .055, .02), p(-.075, -.02, .125), p(-.02, -drop + .09, .185), p(0, -drop + .07, .19)], .006, 6); W.tube(n, [p(.085, .055, .02), p(.075, -.02, .125), p(.02, -drop + .09, .185), p(0, -drop + .07, .19)], .006, 6)
    if m: q = R.to_matrix().to_4x4(); q.translation = p(0, -drop, .195); W.st.append(W.st[-1] @ q); W.pic(m, w, h, (0, -.004, 0)); W.box('blk_paint', (w + .008, .006, h + .008), (0, 0, 0), r=.003); W.st.pop()
def towel(W, M, col='#ece8dc', stripe='#a4242a', w=.2, L=.5):
    pass
def hairstrands(name, col, F, pts, L=.10, n=900, comb=(0, .6, -1.2), droop=.6, r=.0011, col2=None, seed=4):
    """extra hair in rest space: pts = function(rng) -> (root, normal); used for the mullet and the like"""
    g = np.random.default_rng(seed); Q = [pts(g) for _ in range(n)]; M = F.head(); R = np.array(M.to_3x3()); T = np.array(M.translation); s = F.S * F.H; P_ = np.array([q[0] for q in Q]) @ R.T + T; N_ = np.array([q[1] for q in Q]) @ R.T; N_ /= np.linalg.norm(N_, axis=1, keepdims=True); cb = R @ np.array(comb) / s; return fur(name, col, P_, N_, L * s, 9, droop, r, .35, cb, col2, .4)
