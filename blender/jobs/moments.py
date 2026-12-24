"""Reward objects for the payoff screens (tc/look/60moments): real 3D things, transparent, one studio light rig.
usage: python moments.py <object> [size] [samples]     objects: shirt darts pack cards cash bee title point cel box
Tintable things (shirt, darts) come out in layers so the page can colour them exactly (one picture for all 40 colours):
  <x>_base  neutral, shaded, alpha    <x>_gloss  highlights only on black (screen)    darts_mask  the flights only"""
import bpy, bmesh, math, os, sys, random
from mathutils import Vector, Matrix, noise
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import numpy as np
A = sys.argv[1:]; WHAT = A[0]; SIZE = int(A[1]) if len(A) > 1 else 480; SPP = int(A[2]) if len(A) > 2 else 24
OUT = os.environ.get('OUT', '/tmp/art/mo'); os.makedirs(OUT, exist_ok=True)
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); BR = ROOT + '/brand/tops-logo-v2/prod/'
TMP = os.path.join(OUT, '_t'); os.makedirs(TMP, exist_ok=True)
random.seed(4); np.random.seed(4)
S = bpy.context.scene

def font(px):
    t = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'bebas.ttf')
    return ImageFont.truetype(t, px)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global S; S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True
    try: S.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    S.cycles.max_bounces = 6; S.render.film_transparent = True; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
    S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'; S.view_settings.exposure = -.45   # sRGB as is: reds stay red (AgX turned them pink), lights kept under clipping
def obj(name, me): o = bpy.data.objects.new(name, me); S.collection.objects.link(o); return o
def area(loc, tgt, size, power, col=(1, 1, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.size = size; l.color = col; o = bpy.data.objects.new('a', l); S.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def rig(k=1.0, warm=(1, .86, .70), cool=(.62, .78, 1), amb=.12):
    area((-2.2, -2.6, 2.8), (0, 0, 0), 1.6, 150 * k, warm); area((2.6, 1.6, 1.8), (0, 0, .1), 1.0, 190 * k, cool); area((1.6, -3.2, .2), (0, 0, 0), 2.4, 28 * k, (1, 1, 1)); area((-.4, 1.4, 3.2), (0, 0, 0), 1.0, 70 * k)
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.55, .6, .7, 1); bg.inputs[1].default_value = amb
    area((0, -3.0, -2.4), (0, 0, -.1), 2.4, 60 * k)
def cam(loc, tgt, lens=80, w=None, h=None, ortho=None):
    c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    S.camera = o; S.render.resolution_x = w or SIZE; S.render.resolution_y = h or SIZE; return o
def mat(name, col=(.8, .8, .8), rough=.5, metal=0, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m
def P(m): return m.node_tree.nodes['Principled BSDF']
def tex(m, path, to='Base Color', uv=None, non=False, bump=None):
    n = m.node_tree; t = n.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); t.extension = 'EXTEND'
    if non: t.image.colorspace_settings.name = 'Non-Color'
    if uv: u = n.nodes.new('ShaderNodeUVMap'); u.uv_map = uv; n.links.new(u.outputs[0], t.inputs[0])
    if bump is not None: b = n.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .01; n.links.new(t.outputs[0], b.inputs['Height']); n.links.new(b.outputs[0], P(m).inputs['Normal'])
    else: n.links.new(t.outputs[0], P(m).inputs[to])
    return t
def nbump(m, scale, strength, detail=4, dist=.01, kind='ShaderNodeTexNoise'):
    n = m.node_tree; t = n.nodes.new(kind); t.inputs['Scale'].default_value = scale
    if 'Detail' in t.inputs: t.inputs['Detail'].default_value = detail
    c = n.nodes.new('ShaderNodeTexCoord'); n.links.new(c.outputs['Object'], t.inputs['Vector']); b = n.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = dist
    n.links.new(t.outputs[0], b.inputs['Height']); n.links.new(b.outputs[0], P(m).inputs['Normal']); return t
def smooth(o, ang=40):
    for p in o.data.polygons: p.use_smooth = True
    try:
        o.data.set_sharp_from_angle(angle=math.radians(ang))
    except Exception: pass
def bevel(o, w, seg=3): m = o.modifiers.new('b', 'BEVEL'); m.width = w; m.segments = seg; m.limit_method = 'ANGLE'; m.harden_normals = False; return m
def box(name, dims, loc, m, bv=.01, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); me = bpy.data.meshes.new(name); bm.to_mesh(me); o = obj(name, me); o.scale = dims; o.location = loc; o.rotation_euler = rot
    bpy.context.view_layer.update(); me.transform(Matrix.Diagonal((*dims, 1))); o.scale = (1, 1, 1); me.materials.append(m)
    if bv: bevel(o, bv)
    smooth(o); return o
def lathe(name, prof, m, seg=48):
    """prof = [(r, z)] ; optional third item = material index"""
    bm = bmesh.new(); rows = []
    for p in prof: rows.append([bm.verts.new((p[0] * math.cos(2 * math.pi * i / seg), p[0] * math.sin(2 * math.pi * i / seg), p[1])) for i in range(seg)])
    for j in range(len(rows) - 1):
        for i in range(seg):
            f = bm.faces.new((rows[j][i], rows[j][(i + 1) % seg], rows[j + 1][(i + 1) % seg], rows[j + 1][i])); f.material_index = prof[j][2] if len(prof[j]) > 2 else 0
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); o = obj(name, me)
    for x in (m if isinstance(m, list) else [m]): me.materials.append(x)
    smooth(o, 32); return o
def render(name): S.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)
def finish(names, w, q=88, pad=.03, alpha_from=None, square=None):
    """crop every layer to the first one's alpha box, resize, webp"""
    ims = [Image.open(os.path.join(OUT, n + '.png')).convert('RGBA') for n in names]; bb = ims[0].getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); W, H = ims[0].size; p = int(max(bb[2] - bb[0], bb[3] - bb[1]) * pad)
    bb = [max(0, bb[0] - p), max(0, bb[1] - p), min(W, bb[2] + p), min(H, bb[3] + p)]
    for n, i in zip(names, ims):
        i = i.crop(bb); h = round(i.height * w / i.width); i = i.resize((w, h), Image.LANCZOS)
        if n.endswith('_gloss'): i = Image.alpha_composite(Image.new('RGBA', i.size, (0, 0, 0, 255)), i).convert('RGB'); i = i.point([max(0, round((v - 16) * 255 / 239)) for v in range(256)] * 3); i.save(os.path.join(OUT, n + '.webp'), quality=78, method=6)
        else: i.save(os.path.join(OUT, n + '.webp'), quality=q, method=6, alpha_quality=90)
        print(n, i.size, os.path.getsize(os.path.join(OUT, n + '.webp')) // 1024, 'KB')

def folds(m):
    """hanging folds (long soft noise, stretched down the cloth) plus the knit, as one bump stack"""
    n = m.node_tree; c = n.nodes.new('ShaderNodeTexCoord'); prev = None
    for sc, st, di, sk in (((5.5, 5.5, 1.15), .75, .045, 1.6), ((15, 15, 4.5), .30, .012, 1.0), ((420, 420, 420), .12, .002, 0)):
        mp = n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = sc; mp.inputs['Rotation'].default_value = (0, .16 if sc[0] < 20 else 0, 0); t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1; t.inputs['Detail'].default_value = 2; t.inputs['Distortion'].default_value = sk
        b = n.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = st; b.inputs['Distance'].default_value = di; n.links.new(c.outputs['Object'], mp.inputs[0]); n.links.new(mp.outputs[0], t.inputs['Vector']); n.links.new(t.outputs[0], b.inputs['Height']); prev and n.links.new(prev.outputs[0], b.inputs['Normal']); prev = b
    n.links.new(prev.outputs[0], P(m).inputs['Normal'])

# ------------------------------------------------------------------ shirt: a real garment, cut flat, sewn and inflated by the cloth solver
def shirt():
    reset(); from mathutils import geometry
    R = [(.115, .60), (.20, .585), (.285, .55), (.36, .455), (.44, .335), (.505, .215), (.44, .16), (.355, .125), (.30, .235), (.262, .30), (.258, .15), (.262, -.05), (.268, -.22), (.272, -.36), (.18, -.372), (.08, -.378)]
    def outline(neck): L = [(-x, z) for x, z in reversed(R)]; return R + [(0, -.38)] + L + [(-.09, neck + .035 if neck < .59 else .604), (-.05, neck + .008), (0, neck), (.05, neck + .008), (.09, neck + .035 if neck < .59 else .604)]
    def dens(pts, d=.018):
        o = []
        for i, a in enumerate(pts):
            b = pts[(i + 1) % len(pts)]; n = max(1, round(math.dist(a, b) / d)); o += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(n)]
        return o
    def inside(p, poly):
        c = False; j = len(poly) - 1
        for i in range(len(poly)):
            if (poly[i][1] > p[1]) != (poly[j][1] > p[1]) and p[0] < (poly[j][0] - poly[i][0]) * (p[1] - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]: c = not c
            j = i
        return c
    bm = bmesh.new(); st = .016; uvl = bm.loops.layers.uv.new('pat'); rings = []
    for side, neck in ((-1, .505), (1, .585)):
        b = dens(outline(neck)); n = len(b); pts = [Vector(p) for p in b]
        z = -.39
        r = 0
        while z < .62:
            x = -.52 + (st / 2 if r % 2 else 0)
            while x < .52:
                if inside((x, z), b) and min(math.dist((x, z), q) for q in b) > st * .62: pts.append(Vector((x, z)))
                x += st
            z += st * .87; r += 1
        v, e, f, *_ = geometry.delaunay_2d_cdt(pts, [], [list(range(n))], 1, 1e-6)
        vs = [bm.verts.new((p.x, side * (.012 + .05 * max(0, 1 - (abs(p.x) / .27) ** 2) * (1 if p.y < .56 else .4)), p.y)) for p in v]
        for t in f:
            fc = bm.faces.new([vs[i] for i in (t if side < 0 else reversed(t))])
            for lp in fc.loops: lp[uvl].uv = ((lp.vert.co.x + .55) / 1.1, (lp.vert.co.z + .42) / 1.1)
            fc.material_index = 0 if side < 0 else 1
        rings.append((vs[:n], v))
    bm.verts.ensure_lookup_table()
    # sew: weld the two panels along every edge but the neck, the hem and the cuffs
    fr = [x for x in bm.verts if x.co.y < 0 and x.is_boundary]; bk = [x for x in bm.verts if x.co.y > 0 and x.is_boundary]
    def openv(c): return (c.z > .49 and abs(c.x) < .11) or c.z < -.35 or (abs(c.x) > .36 and (c.z - .125) < (abs(c.x) - .355) * .6 + .012)
    tm = {}
    for a in fr:
        if openv(a.co): continue
        q = min(bk, key=lambda d: (d.co.x - a.co.x) ** 2 + (d.co.z - a.co.z) ** 2)
        if math.dist((q.co.x, q.co.z), (a.co.x, a.co.z)) < .014: tm[a] = q; q.co.y = 0
    bmesh.ops.weld_verts(bm, targetmap=tm); me = bpy.data.meshes.new('shirt'); bm.to_mesh(me); o = obj('shirt', me)
    # a soft torso and arms inside it, so it hangs like it is worn
    bd = bmesh.new()
    def ell(c, r, rot=(0, 0, 0)):
        t = bmesh.ops.create_uvsphere(bd, u_segments=28, v_segments=18, radius=1)['verts']; M = Matrix.Translation(c) @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Diagonal((*r, 1)); bmesh.ops.transform(bd, matrix=M, verts=t)
    ell((0, 0, .27), (.235, .115, .25)); ell((0, 0, -.02), (.215, .108, .40)); ell((0, .0, .46), (.20, .075, .11))
    for s in (-1, 1): ell((s * .35, 0, .33), (.075, .062, .25), (0, s * -.62 + math.pi * (0), 0)); ell((s * .24, 0, .45), (.10, .078, .09))
    bme = bpy.data.meshes.new('body'); bd.to_mesh(bme); body = obj('body', bme); rm = body.modifiers.new('r', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = .018; sm = body.modifiers.new('s', 'SMOOTH'); sm.iterations = 6
    cm = body.modifiers.new('c', 'COLLISION'); body.collision.thickness_outer = .006; body.collision.cloth_friction = 12
    c = o.modifiers.new('cloth', 'CLOTH'); s = c.settings; s.quality = 8; s.mass = .25; s.tension_stiffness = 22; s.compression_stiffness = 22; s.shear_stiffness = 9; s.bending_stiffness = .35; s.air_damping = 3
    c.collision_settings.collision_quality = 4; c.collision_settings.distance_min = .004; c.collision_settings.use_self_collision = False
    c.point_cache.frame_start = 1; c.point_cache.frame_end = 46
    for f in range(1, 47): S.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); m2 = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = m2; body.hide_render = True
    sm2 = o.modifiers.new('smo', 'SMOOTH'); sm2.factor = .5; sm2.iterations = 5
    ss = o.modifiers.new('sub', 'SUBSURF'); ss.levels = ss.render_levels = 2; so = o.modifiers.new('sol', 'SOLIDIFY'); so.thickness = .006; so.offset = -1; smooth(o, 180)
    # the print, drawn on the pattern: dark yoke and side panels, a fine piping line, sleeve bands, the badge
    N = 2048; px = lambda x, z: ((x + .55) / 1.1 * N, (1 - (z + .42) / 1.1) * N); base = Image.new('RGB', (N, N), (226, 226, 226)); d = ImageDraw.Draw(base); dark = (34, 35, 38); pipe = (250, 250, 250)
    for sg in (-1, 1):
        d.polygon([px(sg * a, b) for a, b in [(.10, .70), (.60, .70), (.60, .36), (.285, .40), (.20, .455)]], fill=dark); d.line([px(sg * a, b) for a, b in [(.095, .72), (.20, .447), (.285, .392), (.62, .35)]], fill=pipe, width=13)
        d.polygon([px(sg * a, b) for a, b in [(.222, .34), (.34, .34), (.34, -.5), (.208, -.5), (.232, -.1)]], fill=dark); d.line([px(sg * a, b) for a, b in [(.212, .36), (.222, -.1), (.198, -.5)]], fill=pipe, width=9)
        d.polygon([px(sg * a, b) for a, b in [(.335, .10), (.52, .19), (.51, .245), (.325, .155)]], fill=(24, 24, 27)); d.line([px(sg * a, b) for a, b in [(.52, .255), (.32, .165)]], fill=pipe, width=8)
    if len(A) > 3 and A[3] == 'flat': base = Image.new('RGB', (N, N), (226, 226, 226))
    x0, y0 = px(-.022, .52); x1, y1 = px(.022, .33); d.rectangle([x0, y0, x1, y1], fill=(28, 28, 31))
    base.save(TMP + '/shirt.png')
    bdg = Image.new('RGB', (N, N), (0, 0, 0)); wm = Image.open(BR + 'tops_wordmark_on_dark@3x.png').convert('RGBA'); w = 250; wm = wm.resize((w, round(w * wm.height / wm.width)), Image.LANCZOS); q = px(.128, .315); bdg.paste(wm.convert('RGB'), (round(q[0] - w / 2), round(q[1] - wm.height / 2)), wm.getchannel('A'))
    dd = ImageDraw.Draw(bdg); q = px(0, .0); f = font(150)
    for zz in (.475, .405): q = px(0, zz); dd.ellipse([q[0] - 9, q[1] - 9, q[0] + 9, q[1] + 9], fill=(235, 235, 235))
    bdg.save(TMP + '/badge.png')
    def fab(t, rough=.72): m = mat('fab', (.8, .8, .8), rough, 0, Sheen_Weight=.25, Sheen_Roughness=.5); tex(m, t, uv='pat'); return m
    front = fab(TMP + '/shirt.png'); back = mat('in', (.07, .07, .08), .9); folds(front)
    o.data.materials.clear(); o.data.materials.append(front); o.data.materials.append(back)
    # the collar: a stand and a fall, open at the front
    bmc = bmesh.new(); n = 60; rows = []
    zn = lambda a: .515 + .075 * (1 - math.cos(a)) / 2 + .0   # a = 0 front, pi back
    for k, (dr, dz, dy) in enumerate([(-.004, -.012, 0), (-.006, .030, 0), (.002, .040, 0), (.018, .028, 0), (.040, -.014, 0)]):
        row = []
        for i in range(n + 1):
            a = math.radians(9) + (2 * math.pi - math.radians(18)) * i / n; fr_ = max(0, math.cos(a)); pt = fr_ ** 6
            rx, ry = .100 + dr, .070 + dr; ex = (.030 if k == 4 else .012 if k == 3 else 0) * pt
            row.append(bmc.verts.new(((rx + ex) * math.sin(a), -(ry + ex * .7) * math.cos(a) - .012, zn(a) + dz - (ex * 1.35 if k >= 3 else 0))))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for i in range(n): bmc.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    mc = bpy.data.meshes.new('collar'); bmc.to_mesh(mc); col = obj('collar', mc); col.modifiers.new('s', 'SUBSURF').render_levels = 2; t = col.modifiers.new('t', 'SOLIDIFY'); t.thickness = .007; smooth(col, 180)
    cmat = mat('collar', (.016, .016, .019), .75, 0, Sheen_Weight=.2); nbump(cmat, 500, .1, 2, .002); mc.materials.append(cmat)
    area((-2.6, -1.5, 2.2), (0, 0, .1), .9, 235, (1, .97, .93)); area((2.7, 1.4, 1.2), (0, 0, .1), 1.0, 150, (.93, .97, 1)); area((1.8, -3.2, -.2), (0, 0, 0), 2.6, 34); w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.6, .62, .66, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .22; cam((-.42, -3.1, .36), (0, 0, .105), 92)
    render('shirt_base')
    # gloss: the same light on black cloth, plus the badge in its real colours
    P(front).inputs['Sheen Weight'].default_value = .10; P(cmat).inputs['Sheen Weight'].default_value = .06; P(front).inputs['Roughness'].default_value = .55
    for l in list(front.node_tree.links):
        if l.to_socket == P(front).inputs['Base Color']: front.node_tree.links.remove(l)
    tex(front, TMP + '/badge.png', uv='pat'); P(cmat).inputs['Base Color'].default_value = (0, 0, 0, 1); render('shirt_gloss')
    finish(['shirt_base', 'shirt_gloss'], min(SIZE, 440))

# ------------------------------------------------------------------ three darts, flights tinted by the page
def darts():
    reset(); tung = mat('t', (.42, .41, .40), .28, 1); blk = mat('k', (.02, .02, .022), .35, .6); brass = mat('b', (.75, .5, .2), .25, 1); steel = mat('s', (.75, .76, .78), .16, 1); stem = mat('st', (.03, .03, .035), .3, .1, Coat_Weight=.6)
    def fl(c): m = mat('fl', c, .33, 0, Coat_Weight=.5, Coat_Roughness=.15); return m
    grey = fl((.80, .80, .80)); objs = []
    logo = Image.new('RGB', (512, 512), (205, 205, 205)); wm = Image.open(BR + 'tops_wordmark_on_dark@3x.png').convert('RGBA').resize((250, 114)); al = wm.getchannel('A').rotate(90, expand=True); logo.paste((40, 40, 44), (210, 130), al); logo.save(TMP + '/fl.png')
    tex(grey, TMP + '/fl.png', uv='uv')
    def dart(M):
        e = bpy.data.objects.new('d', None); S.collection.objects.link(e); e.matrix_world = M; L = []
        L.append(lathe('pt', [(0, -.62), (.010, -.56), (.012, -.32)], steel, 24))
        pr = [(.012, -.33, 0), (.034, -.32, 0), (.040, -.30, 0)]; z = -.29
        for k in range(11): pr += [(.043, z, 0), (.043, z + .011, 0), (.037, z + .013, 1), (.037, z + .019, 1)]; z += .021
        pr += [(.043, z, 2), (.043, z + .02, 0), (.030, z + .05, 0), (.024, z + .06, 0)]; L.append(lathe('ba', pr, [tung, blk, brass])); z += .06
        L.append(lathe('sm', [(.020, z), (.022, z + .03), (.015, z + .05), (.014, z + .20), (.017, z + .23), (.010, z + .30), (0, z + .30)], stem, 32)); z += .13
        pts = [(.0, 0), (.02, .0), (.150, .11), (.165, .16), (.165, .30), (.125, .375), (.0, .375)]
        bm = bmesh.new(); uv = bm.loops.layers.uv.new('uv')
        for q in range(4):
            a = q * math.pi / 2 + .5; vs = [bm.verts.new((p[0] * math.cos(a), p[0] * math.sin(a), z + p[1])) for p in pts]; f = bm.faces.new(vs)
            for lp, p in zip(f.loops, pts): lp[uv].uv = (p[0] / .375 + .02, p[1] / .375)
        me = bpy.data.meshes.new('fl'); bm.to_mesh(me); o = obj('fl', me); me.materials.append(grey); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .004; L.append(o)
        for o in L: o.parent = e
        return L[-1], L[:-1]
    F, B = [], []
    for ang, x, y in ((-24, -.17, .05), (24, .17, .10), (0, 0, -.06)):
        M = Matrix.Translation((x, y, -.02)) @ Matrix.Rotation(math.radians(ang), 4, 'Y') @ Matrix.Rotation(math.radians(8), 4, 'X') @ Matrix.Rotation(math.radians(ang * 1.4 + 12), 4, 'Z'); f, b = dart(M); F.append(f); B += b
    rig(1.0); cam((-.35, -3.4, .55), (0, 0, .02), 82)
    render('darts_base')
    e = mat('white', (1, 1, 1)); P(e).inputs['Emission Color'].default_value = (1, 1, 1, 1); P(e).inputs['Emission Strength'].default_value = 1
    ho = bpy.data.materials.new('hold'); ho.use_nodes = True; nt = ho.node_tree; nt.nodes.clear(); h = nt.nodes.new('ShaderNodeHoldout'); u = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(h.outputs[0], u.inputs[0])
    for f in F: f.data.materials[0] = e
    for b in B:
        for i in range(len(b.data.materials)): b.data.materials[i] = ho
    S.cycles.samples = 16; render('darts_mask'); finish(['darts_base', 'darts_mask'], min(SIZE, 440))

# ------------------------------------------------------------------ the foil pack: body and tear strip are separate pictures on one canvas
def pack():
    reset(); W, H = 900, 1500; im = Image.new('RGB', (W, H), (150, 14, 18)); d = ImageDraw.Draw(im)
    g = Image.new('L', (W, H), 0); gd = ImageDraw.Draw(g)
    for r in range(900, 0, -12): gd.ellipse([W / 2 - r, 560 - r, W / 2 + r, 560 + r], fill=int(255 * (1 - r / 900) ** 1.4))
    im.paste((226, 40, 40), (0, 0), g)
    # a dartboard's wedges, printed as a big sunburst behind the mark, cut by the oche line
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); o = ImageDraw.Draw(ov)
    for k in range(20):
        if k % 2: o.pieslice([W / 2 - 1100, 560 - 1100, W / 2 + 1100, 560 + 1100], k * 18 - 9, k * 18 + 9, fill=(0, 0, 0, 58))
    im.paste(ov.convert('RGB'), (0, 0), ov.getchannel('A')); d = ImageDraw.Draw(im)
    d.polygon([(0, 1010), (W, 860), (W, H), (0, H)], fill=(14, 15, 18)); d.line([(0, 1004), (W, 854)], fill=(244, 230, 200), width=10); d.line([(0, 1032), (W, 882)], fill=(226, 42, 42), width=5)
    wm = Image.open(BR + 'tops_wordmark_on_dark@3x.png').convert('RGBA'); w = 760; h = round(w * wm.height / wm.width); wm = wm.resize((w, h), Image.LANCZOS)
    arr = np.array(wm); red = (arr[..., 0] > 150) & (arr[..., 1] < 110); arr[red, :3] = (14, 15, 18); wm = Image.fromarray(arr); sh = Image.new('RGBA', wm.size, (0, 0, 0, 150)); sh.putalpha(wm.getchannel('A').point(lambda v: v * .55)); im.paste(sh.convert('RGB'), (W // 2 - w // 2 + 8, 420 + 12), sh.getchannel('A')); im.paste(wm.convert('RGB'), (W // 2 - w // 2, 420), wm.getchannel('A'))
    d = ImageDraw.Draw(im); d.text((W / 2, 1120), 'PLAYER CARDS', font=font(118), fill=(244, 230, 200), anchor='mm'); d.text((W / 2, 1215), 'PICK 1 OF 3', font=font(62), fill=(166, 168, 174), anchor='mm')
    im.save(TMP + '/pack.png')
    foil = Image.new('L', (W, H), 90); fd = ImageDraw.Draw(foil); m = wm.getchannel('A'); foil.paste(215, (W // 2 - w // 2, 420), m); fd.line([(0, 1004), (W, 854)], fill=230, width=10); foil.save(TMP + '/foil.png')
    nx, nz = 120, 200; pw, ph = 1.0, 1.667
    def hgt(u, v):
        e = max(0, min(1, min(u, 1 - u) / .10)); b = .085 * math.sin(math.pi * min(1, max(0, u))) ** .55 * min(1, max(0, (min(v, 1 - v) - .055) / .16)) ** .6
        p = Vector((u * 3.2, v * 5.0, 1.7)); cr = 0
        for k, (s, a) in enumerate(((.55, .020), (1.3, .007), (3.0, .0018))): cr += a * (abs(noise.noise(p * s + Vector((k * 9, 0, 0)))) * 2 - .35)
        sd = .012 * math.exp(-min(u, 1 - u) * 26) * math.sin(v * 95 + 3 * noise.noise(Vector((v * 6, 1, 0))))
        crimp = .006 * math.sin(u * nx * 1.55) if (v > .945 or v < .055) else 0
        return b + cr * (1 if .06 < v < .94 else .15) + sd * (0 if crimp else 1) + crimp
    def sheet(name, v0, v1, jag=False):
        bm = bmesh.new(); uv = bm.loops.layers.uv.new('uv'); G = []; r0 = int(v0 * nz); r1 = int(v1 * nz)
        for j in range(r0, r1 + 1):
            row = []
            for i in range(nx + 1):
                u, v = i / nx, j / nz
                if jag and ((name == 'top' and j == r0) or (name == 'body' and j == r1)): v += .006 * noise.noise(Vector((u * 14, 3, 0))) + .003 * math.sin(u * 60)
                zz = 0
                if v > .999 or v < .001: zz = .006 * (1 if i % 4 < 2 else 0) * (1 if v > .5 else -1)   # pinked edge
                q = bm.verts.new(((u - .5) * pw, -hgt(u, v), (v - .5) * ph + zz)); row.append((q, u, v))
            G.append(row)
        for a, b in zip(G, G[1:]):
            for i in range(nx):
                q = (a[i], a[i + 1], b[i + 1], b[i]); f = bm.faces.new([x[0] for x in q])
                for lp, x in zip(f.loops, q): lp[uv].uv = (x[1], x[2])
        me = bpy.data.meshes.new(name); bm.to_mesh(me); o = obj(name, me); smooth(o, 180); return o
    m = mat('foil', (.8, .1, .1), .27, .75, Coat_Weight=.35, Coat_Roughness=.12); tex(m, TMP + '/pack.png', uv='uv'); t = tex(m, TMP + '/foil.png', 'Metallic', 'uv', True); nbump(m, 22, .05, 5, .01)
    body = sheet('body', 0, .885, True); top = sheet('top', .885, 1, True); ins = mat('silver', (.75, .76, .78), .3, 1)
    for o in (body, top): o.data.materials.append(m)
    # the silver inside, seen above the tear once the strip is gone
    bi = sheet('in', .0, .905, True); bi.location.y = .10; bi.data.materials.append(ins)
    for o in (body, top, bi): o.modifiers.new('s', 'SUBSURF').render_levels = 1
    area((-2.0, -3.2, 2.4), (0, 0, .2), 1.1, 230, (1, .95, .9)); area((2.6, -2.2, .6), (0, 0, 0), .9, 120, (.8, .9, 1)); area((0, -3.4, -2.2), (0, 0, -.4), 1.8, 50, (1, .8, .75)); area((-1.4, -1.0, 2.6), (0, 0, .5), .5, 110)
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .55, .65, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35
    cam((0, -6, 0), (0, 0, 0), 80, round(SIZE * .62), SIZE, ortho=1.78)
    top.hide_render = True; render('pack_body'); top.hide_render = False; body.hide_render = bi.hide_render = True; render('pack_top')
    for n in ('pack_body', 'pack_top'):
        i = Image.open(os.path.join(OUT, n + '.png')); w2 = min(480, round(SIZE * .62)); i = i.resize((w2, round(w2 * i.height / i.width)), Image.LANCZOS); i.save(os.path.join(OUT, n + '.webp'), quality=88, method=6); print(n, i.size, os.path.getsize(os.path.join(OUT, n + '.webp')) // 1024, 'KB')

def back():
    """the card back: the oche board as fine embossed lines on charcoal, the double 20 bed in red, the T of the mark"""
    K = 2; W, H = 840 * K, 1200 * K; im = Image.new('RGB', (W, H), (22, 23, 27)); d = ImageDraw.Draw(im); cx, cy = W / 2, H / 2
    for k in range(20):
        if k % 2: d.pieslice([cx - 1100 * K, cy - 1100 * K, cx + 1100 * K, cy + 1100 * K], k * 18 - 9 - 90, k * 18 + 9 - 90, fill=(27, 28, 33))
    for r, w, c in ((560, 3, (52, 54, 61)), (520, 3, (52, 54, 61)), (330, 3, (52, 54, 61)), (300, 3, (52, 54, 61))): d.ellipse([cx - r * K, cy - r * K, cx + r * K, cy + r * K], outline=c, width=w * K)
    for k in range(20): a = math.radians(k * 18 + 9); d.line([cx + math.cos(a) * 200 * K, cy + math.sin(a) * 200 * K, cx + math.cos(a) * 560 * K, cy + math.sin(a) * 560 * K], fill=(44, 46, 52), width=2 * K)
    d.arc([cx - 560 * K, cy - 560 * K, cx + 560 * K, cy + 560 * K], -99, -81, fill=(214, 34, 40), width=40 * K); d.arc([cx - 330 * K, cy - 330 * K, cx + 330 * K, cy + 330 * K], -99, -81, fill=(214, 34, 40), width=30 * K)
    d.ellipse([cx - 196 * K, cy - 196 * K, cx + 196 * K, cy + 196 * K], fill=(16, 17, 20), outline=(244, 230, 200), width=5 * K)
    mk = Image.open(BR + 'tops_mark_512.png').convert('RGBA').resize((268 * K, 268 * K), Image.LANCZOS); im.paste(mk.convert('RGB'), (int(cx - 134 * K), int(cy - 138 * K)), mk.getchannel('A'))
    d.rounded_rectangle([26 * K, 26 * K, W - 26 * K, H - 26 * K], 34 * K, outline=(244, 230, 200), width=4 * K); d.rounded_rectangle([42 * K, 42 * K, W - 42 * K, H - 42 * K], 24 * K, outline=(70, 72, 80), width=2 * K)
    return im.resize((840, 1200), Image.LANCZOS)
def cards():
    reset(); bk = back(); bk.save(TMP + '/back.png'); b2 = bk.resize((420, 600), Image.LANCZOS); b2.save(OUT + '/back.webp', quality=86, method=6); print('back', os.path.getsize(OUT + '/back.webp') // 1024, 'KB')
    m = mat('c', (.8, .8, .8), .38, .15, Coat_Weight=.7, Coat_Roughness=.12); tex(m, TMP + '/back.png', uv='uv'); ed = mat('e', (.85, .83, .78), .6)
    for k, (a, x, y) in enumerate(((13, -.20, .10), (-13, .20, .06), (0, 0, 0))):
        o = box('cd', (.70, .014, 1.0), (x, y, -abs(a) * .0045), ed, .004, (math.radians(-6), math.radians(-a), 0)); o.data.materials.append(m); u = o.data.uv_layers.new(name='uv')
        for p in o.data.polygons:
            if p.normal.y < -.9:
                p.material_index = 1
                for li in p.loop_indices: v = o.data.vertices[o.data.loops[li].vertex_index].co; u.data[li].uv = (v.x / .70 + .5, v.z + .5)
    rig(1.3); cam((-.5, -3.4, .5), (0, 0, -.01), 82); render('cards'); finish(['cards'], min(SIZE, 400))

def cash():
    reset(); W, H = 1000, 480; im = Image.new('RGB', (W, H), (176, 205, 176)); d = ImageDraw.Draw(im)
    for r in range(0, 520, 7): d.ellipse([W / 2 - r * 1.35, H / 2 - r, W / 2 + r * 1.35, H / 2 + r], outline=(120, 164, 126), width=2)
    d.rectangle([14, 14, W - 15, H - 15], outline=(40, 98, 62), width=12); d.rectangle([40, 40, W - 41, H - 41], outline=(70, 128, 88), width=4); d.ellipse([W / 2 - 150, H / 2 - 150, W / 2 + 150, H / 2 + 150], fill=(222, 233, 214), outline=(40, 98, 62), width=10)
    mk = Image.open(BR + 'tops_mark_512.png').convert('RGBA').resize((210, 210)); im.paste((36, 88, 56), (W // 2 - 105, H // 2 - 105), mk.getchannel('A'))
    for x, y in ((130, 105), (W - 130, H - 105), (W - 130, 105), (130, H - 105)): d.text((x, y), '100', font=font(120), fill=(36, 88, 56), anchor='mm')
    im.save(TMP + '/note.png'); face = mat('n', (.8, .8, .8), .62); tex(face, TMP + '/note.png', uv='uv'); side = mat('sd', (.60, .72, .60), .8); band = mat('bd', (.52, .012, .018), .5)
    n = side.node_tree; w = n.nodes.new('ShaderNodeTexWave'); w.bands_direction = 'Z'; w.inputs['Scale'].default_value = 60; w.inputs['Distortion'].default_value = 2; c = n.nodes.new('ShaderNodeTexCoord'); n.links.new(c.outputs['Object'], w.inputs['Vector']); r = n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (.25, .38, .27, 1); r.color_ramp.elements[1].color = (.74, .84, .72, 1); n.links.new(w.outputs['Color'], r.inputs[0]); n.links.new(r.outputs[0], P(side).inputs['Base Color'])
    def bundle(x, y, z, a):
        o = box('b', (1.0, .48, .13), (x, y, z), side, .012, (0, 0, math.radians(a))); o.data.materials.append(face); u = o.data.uv_layers.new(name='uv')
        for p in o.data.polygons:
            if p.normal.z > .9:
                p.material_index = 1
                for li in p.loop_indices: v = o.data.vertices[o.data.loops[li].vertex_index].co; u.data[li].uv = (v.x + .5, v.y / .48 + .5)
        box('bn', (.16, .488, .138), (x, y, z), band, .012, (0, 0, math.radians(a)))
    bundle(-.02, .08, 0, 4); bundle(.03, .05, .135, -5); bundle(-.03, .07, .27, 9); bundle(.0, .06, .405, -3)
    gold = mat('g', (.86, .60, .22), .24, 1); silv = mat('s', (.76, .77, .78), .22, 1)
    def coin(loc, rot, m, r=.13):
        o = lathe('co', [(0, -.012), (r * .98, -.012), (r, -.008), (r, .008), (r * .98, .012), (r * .86, .012), (r * .84, .006), (0, .006)], m, 64); o.location = loc; o.rotation_euler = [math.radians(q) for q in rot]
        t = bpy.data.curves.new('t', 'FONT'); t.body = '20'; t.size = r * 1.15; t.align_x = 'CENTER'; t.align_y = 'CENTER'; t.extrude = .004; t.font = bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'bebas.ttf')); q = obj('t', t); t.materials.append(m); q.parent = o; q.location = (0, 0, .008)
    font(10)
    for i in range(5): coin((-.60 + .008 * (i % 2), -.30, -.05 + i * .026), (0, 0, i * 40), gold)
    coin((-.28, -.42, -.05), (0, 0, 20), silv); coin((.52, -.34, .0), (62, 0, 28), gold, .14); coin((.30, -.44, -.05), (0, 0, -14), gold)
    rig(1.3); cam((-1.1, -3.3, 2.0), (0, -.04, .16), 74); render('cash'); finish(['cash'], min(SIZE, 420))

def bee():
    reset(); red = mat('r', (.62, .03, .03), .32, .3, Coat_Weight=.6); nbump(red, 60, .04, 3, .004); blk = mat('k', (.025, .025, .028), .5); st = mat('s', (.7, .71, .73), .22, 1); wood = mat('w', (.42, .22, .09), .45, 0, Coat_Weight=.3); yel = mat('y', (.86, .58, .03), .4)
    box('bx', (1.15, .5, .46), (0, .05, -.18), red, .03); box('ld', (1.17, .52, .10), (0, .05, .09), red, .03); box('sm', (1.18, .53, .018), (0, .05, .035), blk, .004)
    for x in (-.34, .34): box('lt', (.12, .03, .17), (x, -.21, .03), st, .012)
    wm = Image.open(BR + 'tops_wordmark_on_dark@2x.png').convert('RGBA'); c = Image.new('RGB', (600, 300), (24, 25, 28)); wm = wm.resize((440, 200)); c.paste(wm.convert('RGB'), (80, 50), wm.getchannel('A')); c.save(TMP + '/pl.png'); pm = mat('pl', (.8, .8, .8), .4); tex(pm, TMP + '/pl.png', uv='uv'); p = box('p', (.40, .012, .20), (0, -.205, -.20), blk, 0); p.data.materials.append(pm); u = p.data.uv_layers.new(name='uv')
    for q in p.data.polygons:
        if q.normal.y < -.9:
            q.material_index = 1
            for li in q.loop_indices: v = p.data.vertices[p.data.loops[li].vertex_index].co; u.data[li].uv = (v.x / .40 + .5, v.z / .20 + .5)
    # handle
    cu = bpy.data.curves.new('h', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .024; cu.bevel_resolution = 6; sp = cu.splines.new('BEZIER'); pts = [(-.28, .05, .12), (-.24, .05, .27), (.24, .05, .27), (.28, .05, .12)]; sp.bezier_points.add(3)
    for b, q in zip(sp.bezier_points, pts): b.co = q; b.handle_left_type = b.handle_right_type = 'AUTO'
    cu.materials.append(blk); obj('h', cu)
    # claw hammer leaning on it, a tape measure in front
    e = bpy.data.objects.new('hm', None); S.collection.objects.link(e); h = lathe('hd', [(0, -.50), (.040, -.50), (.046, -.40), (.036, -.12), (.028, .18), (.028, .36), (0, .36)], wood, 32); g = lathe('gr', [(.047, -.51), (.050, -.42), (.041, -.18), (.036, -.17)], blk, 32); hs = box('hb', (.17, .085, .10), (0, 0, .33), st, .02); nk = lathe('nk', [(0, 0), (.045, 0), (.045, .07), (.058, .08), (.060, .13), (.052, .14), (0, .14)], st, 40); nk.rotation_euler = (0, math.radians(90), 0); nk.location = (.07, 0, .33)
    bm = bmesh.new()
    for s in (-1, 1):
        prev = None
        for i in range(9): t = i / 8; x = -.07 - .20 * t; z = .345 - .10 * t * t; w_ = .034 * (1 - .75 * t); y = s * (.024 + .012 * t); th = .030 * (1 - .8 * t); r = [bm.verts.new((x, y - w_ / 2, z - th)), bm.verts.new((x, y + w_ / 2, z - th)), bm.verts.new((x, y + w_ / 2, z + th)), bm.verts.new((x, y - w_ / 2, z + th))]; prev and [bm.faces.new((prev[k], prev[(k + 1) % 4], r[(k + 1) % 4], r[k])) for k in range(4)]; prev = r
        bm.faces.new(prev)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('cl'); bm.to_mesh(me); cl = obj('cl', me); me.materials.append(st); bevel(cl, .006)
    for o in (h, g, hs, nk, cl): o.parent = e
    e.location = (.50, -.30, .10); e.rotation_euler = (math.radians(-13), math.radians(17), math.radians(24))
    tp = box('tp', (.26, .13, .24), (-.52, -.34, -.29), yel, .06); box('tb', (.10, .135, .10), (-.52, -.342, -.27), blk, .03)
    rig(1.25); cam((-1.0, -3.6, 1.0), (0, 0, .0), 74); render('bee'); finish(['bee'], min(SIZE, 420))

def title():
    reset(); wood = mat('w', (.16, .065, .025), .32, 0, Coat_Weight=.6, Coat_Roughness=.1); t = nbump(wood, 7, .05, 8); br = mat('b', (.83, .60, .25), .30, 1); br2 = mat('b2', (.80, .55, .20), .16, 1)
    n = wood.node_tree; w = n.nodes.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 1.6; w.inputs['Distortion'].default_value = 9; w.inputs['Detail'].default_value = 4; c = n.nodes.new('ShaderNodeTexCoord'); mp = n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.5, 3, 5); n.links.new(c.outputs['Object'], mp.inputs[0]); n.links.new(mp.outputs[0], w.inputs['Vector']); r = n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (.05, .016, .007, 1); r.color_ramp.elements[1].color = (.23, .085, .032, 1); n.links.new(w.outputs['Color'], r.inputs[0]); n.links.new(r.outputs[0], P(wood).inputs['Base Color'])
    b = br.node_tree; q = b.nodes.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = 3; q.inputs['Detail'].default_value = 8; c = b.nodes.new('ShaderNodeTexCoord'); mp = b.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.5, 60, 60); b.links.new(c.outputs['Object'], mp.inputs[0]); b.links.new(mp.outputs[0], q.inputs['Vector']); r = b.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = .20; r.inputs['To Max'].default_value = .46; b.links.new(q.outputs[0], r.inputs[0]); b.links.new(r.outputs[0], P(br).inputs['Roughness'])
    box('bd', (1.72, .10, .80), (0, 0, 0), wood, .035); box('fr', (1.52, .02, .60), (0, -.055, 0), br2, .008); box('pl', (1.46, .02, .54), (0, -.062, 0), br, .006)
    for x in (-.66, .66):
        for z in (-.20, .20): o = lathe('sc', [(0, 0), (.024, 0), (.022, .012), (0, .018)], br2, 24); o.rotation_euler = (math.radians(90), 0, 0); o.location = (x, -.071, z)
    rig(1.2); area((0, -3, 2.6), (0, 0, 0), 3, 60); cam((0, -4, .16), (0, 0, 0), 76, SIZE, round(SIZE * .56)); render('title'); finish(['title'], min(SIZE, 460), 88, .015)

def point():
    reset(); sis = mat('si', (.030, .028, .025), .95); cre = mat('cr', (.62, .52, .34), .95); red = mat('r', (.52, .02, .02), .9); grn = mat('g', (.01, .20, .06), .9); wire = mat('wr', (.7, .71, .73), .25, 1)
    for m in (sis, cre, red, grn): nbump(m, 260, .5, 2, .004)
    def ring(r0, r1, ms, y=0):
        bm = bmesh.new()
        for k in range(20):
            a0 = (k - .5) * math.pi / 10; V = [[bm.verts.new((r * math.sin(a0 + j * math.pi / 60), y, r * math.cos(a0 + j * math.pi / 60))) for j in range(7)] for r in (r0, r1)]
            for j in range(6): f = bm.faces.new((V[0][j], V[1][j], V[1][j + 1], V[0][j + 1])); f.material_index = k % 2
        me = bpy.data.meshes.new('r'); bm.to_mesh(me); o = obj('r', me); [me.materials.append(m) for m in ms]
    ring(.16, .52, (sis, cre)); ring(.52, .60, (red, grn)); ring(.60, .90, (sis, cre))
    def disc(r, m, y): o = lathe('d', [(0, 0), (r, 0), (r, .01)], m, 72); o.rotation_euler = (math.radians(90), 0, 0); o.location = (0, y, 0)
    disc(.16, grn, -.001); disc(.07, red, -.003)
    def tor(r): o = lathe('t', [(r + .006 * math.cos(a), .006 * math.sin(a)) for a in [i * math.pi / 4 for i in range(9)]], wire, 96); o.rotation_euler = (math.radians(90), 0, 0); o.location = (0, -.004, 0)
    for r in (.07, .16, .52, .60, .90): tor(r)
    for k in range(20): a = (k + .5) * math.pi / 10; o = box('w', (.007, .010, .74), (math.sin(a) * .53, -.004, math.cos(a) * .53), wire, 0, (0, a, 0))
    rim = lathe('rim', [(.90, -.02), (.96, -.03), (.97, .06), (.90, .07)], mat('rm', (.03, .03, .033), .4), 96); rim.rotation_euler = (math.radians(90), 0, 0)
    # one dart in the bull
    e = bpy.data.objects.new('d', None); S.collection.objects.link(e); tung = mat('tu', (.42, .41, .40), .26, 1); k = mat('kk', (.02, .02, .022), .35, .5); fm = mat('fm', (.72, .03, .035), .3, 0, Coat_Weight=.5); L = [lathe('p', [(.006, 0), (.013, .06), (.014, .24)], wire, 24)]
    pr = [(.014, .23, 0), (.044, .25, 0)]; z = .27
    for i in range(10): pr += [(.050, z, 0), (.050, z + .013, 0), (.043, z + .016, 1), (.043, z + .022, 1)]; z += .025
    pr += [(.050, z, 0), (.028, z + .05, 0)]; L.append(lathe('b', pr, [tung, k])); L.append(lathe('s', [(.022, z + .05), (.017, z + .10), (.017, z + .26)], k, 24)); z += .16
    bm = bmesh.new()
    for q in range(4): a = q * math.pi / 2 + .6; bm.faces.new([bm.verts.new((p[0] * math.cos(a), p[0] * math.sin(a), z + p[1])) for p in [(0, 0), (.02, 0), (.17, .12), (.19, .18), (.19, .33), (.14, .41), (0, .41)]])
    me = bpy.data.meshes.new('f'); bm.to_mesh(me); f = obj('f', me); me.materials.append(fm); f.modifiers.new('s', 'SOLIDIFY').thickness = .005; L.append(f)
    for o in L: o.parent = e
    e.rotation_euler = (math.radians(74), 0, math.radians(26)); e.location = (0, -.0, 0)
    rig(1.2); cam((-1.7, -3.3, .7), (0, -.05, .0), 60); render('point'); finish(['point'], min(SIZE, 400))

def cel():
    reset(); red = mat('r', (.62, .02, .025), .3, .2, Coat_Weight=.6); gold = mat('g', (.86, .60, .22), .22, 1); blk = mat('k', (.02, .02, .022), .5); cols = [red, gold, mat('w', (.85, .84, .8), .5), mat('gn', (.02, .35, .13), .4)]
    e = bpy.data.objects.new('e', None); S.collection.objects.link(e)
    c = lathe('c', [(0, -.62, 0), (.06, -.62, 1), (.075, -.58, 0), (.30, .12, 1), (.33, .13, 1), (.335, .18, 1), (.31, .19, 0), (.28, .12, 2), (.05, -.45, 2)], [red, gold, blk], 64); c.parent = e
    for j in range(3):
        z0 = -.36 + j * .17; r0 = .075 + (z0 + .58) * .3215; L = lathe('b', [(r0 + .003, z0), (r0 + .003 + .045 * .3215, z0 + .045)], gold, 64); L.parent = e
    for i in range(150):
        a = random.random() * 6.28; sp = random.random() ** .55 * .46; h = .10 + random.random() ** .8 * .62; x, y = math.cos(a) * sp * (.45 + h), math.sin(a) * sp * (.45 + h); s = .022 + random.random() * .03
        bm = bmesh.new(); G = [[bm.verts.new((s * (u - .5) * 1.5, s * (v - 1.5) * .9, .012 * math.sin(v * 1.7 + i))) for u in range(2)] for v in range(4)]
        for v in range(3): bm.faces.new((G[v][0], G[v][1], G[v + 1][1], G[v + 1][0]))
        me = bpy.data.meshes.new('q'); bm.to_mesh(me); o = obj('q', me); me.materials.append(cols[i % 4]); o.location = (x, y, h); o.rotation_euler = (random.random() * 6, random.random() * 6, random.random() * 6); o.parent = e
    for i in range(9):   # streamers
        cu = bpy.data.curves.new('s', 'CURVE'); cu.dimensions = '3D'; cu.extrude = .011; sp = cu.splines.new('POLY'); n = 60; sp.points.add(n); a = i * .7 + .2; tilt = .15 + (i % 3) * .16
        for k in range(n + 1): t = k / n; r = .035 + .02 * t; sp.points[k].co = (math.cos(a) * tilt * t * 1.2 + r * math.cos(t * 26 + i), math.sin(a) * tilt * t + r * math.sin(t * 26 + i), .06 + t * (.55 + .12 * (i % 3)), 1)
        cu.materials.append(cols[i % 3]); q = obj('s', cu); q.parent = e
    e.rotation_euler = (math.radians(6), math.radians(20), 0); rig(1.25); cam((-.6, -3.5, .7), (.06, 0, .10), 68); render('cel'); finish(['cel'], min(SIZE, 400))

def boxx():
    """the closed presentation case a reward arrives in"""
    reset(); m = mat('k', (.018, .018, .021), .42, 0, Coat_Weight=.25, Coat_Roughness=.35); nbump(m, 190, .16, 3, .003); rb = mat('r', (.46, .008, .012), .42, 0, Coat_Weight=.15); gd = mat('g', (.80, .78, .74), .22, 1)
    box('b', (1.20, .86, .40), (0, 0, -.17), m, .02); box('l', (1.25, .91, .20), (0, 0, .13), m, .022)
    box('r1', (.20, .918, .206), (-.28, 0, .13), rb, .004); box('r2', (.20, .868, .41), (-.28, 0, -.17), rb, .004)
    im = Image.new('L', (900, 420), 0); wm = Image.open(BR + 'tops_wordmark_on_dark@3x.png').convert('RGBA').resize((840, 382)); im.paste(255, (30, 19), wm.getchannel('A')); im.save(TMP + '/em.png')
    e = mat('em', (.92, .88, .80), .42, .25); n = e.node_tree; t = n.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(TMP + '/em.png'); u = n.nodes.new('ShaderNodeUVMap'); u.uv_map = 'uv'; n.links.new(u.outputs[0], t.inputs[0]); n.links.new(t.outputs[0], P(e).inputs['Alpha'])
    def dec(dims, loc, rot):
        bm = bmesh.new(); q = bm.loops.layers.uv.new('uv'); f = bm.faces.new([bm.verts.new((x * dims[0], y * dims[1], 0)) for x, y in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5))])
        for lp, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): lp[q].uv = c
        me = bpy.data.meshes.new('dc'); bm.to_mesh(me); o = obj('dc', me); me.materials.append(e); o.location = loc; o.rotation_euler = rot
    dec((.56, .26), (.23, .0, .2315), (0, 0, 0)); dec((.40, .186), (.21, -.4315, -.20), (math.radians(90), 0, 0))
    rig(1.25); area((.6, -1.6, 2.6), (0, 0, .2), 1.6, 60); cam((-1.5, -3.2, 2.3), (0, 0, -.03), 78); render('box'); finish(['box'], min(SIZE, 400))

def metal(name, brass=False):
    """milled plate: brushed face (stretched noise drives roughness and a hair of bump), bright bevel"""
    m = mat(name, (.90, .66, .27) if brass else (.80, .79, .77), .3, 1); n = m.node_tree; c = n.nodes.new('ShaderNodeTexCoord'); mp = n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (140, 140, 2.2); t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1; t.inputs['Detail'].default_value = 6
    n.links.new(c.outputs['Object'], mp.inputs[0]); n.links.new(mp.outputs[0], t.inputs['Vector']); r = n.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = .20; r.inputs['To Max'].default_value = .44; n.links.new(t.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], P(m).inputs['Roughness'])
    b = n.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .10; b.inputs['Distance'].default_value = .004; n.links.new(t.outputs[0], b.inputs['Height']); b2 = n.nodes.new('ShaderNodeBump'); b2.inputs['Strength'].default_value = .10; b2.inputs['Distance'].default_value = .05; w = n.nodes.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 1.7; n.links.new(c.outputs['Object'], w.inputs['Vector']); n.links.new(w.outputs[0], b2.inputs['Height']); n.links.new(b.outputs[0], b2.inputs['Normal']); n.links.new(b2.outputs[0], P(m).inputs['Normal']); return m
def digits():
    """0 to 9 in milled steel and in brass: score, level, 180 and checkout numbers. One camera, one light, so any two sit together"""
    for brass in (False, True):
        reset(); face = metal('f', brass); edge = mat('e', (1.0, .80, .42) if brass else (.92, .91, .89), .13, 1); side = mat('s', (.34, .17, .04) if brass else (.13, .13, .14), .34, 1)
        S.view_settings.exposure = -.1
        area((-1.9, -2.4, 2.6), (0, 0, .1), 1.5, 210, (1, .95, .88)); area((0, -1.6, 3.4), (0, 0, 0), 2.2, 120); area((2.6, -.6, .4), (0, 0, 0), .8, 130, (.86, .92, 1)); area((-2.6, .2, -.6), (0, 0, 0), .7, 90, (1, .42, .34)); area((.3, -4.4, -1.6), (0, 0, 0), 2.0, 34)
        w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.30, .32, .36, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .30
        cam((-.30, -6, -.42), (0, 0, 0), 80, round(SIZE * .56), round(SIZE * .92)); S.camera.data.type = 'PERSP'; S.camera.data.lens = 152
        f = bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'bebas.ttf')); prev = None
        for d in '0123456789':
            if prev: bpy.data.objects.remove(prev)
            cu = bpy.data.curves.new('d', 'FONT'); cu.body = d; cu.font = f; cu.size = 1.62; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = .11; cu.bevel_depth = .016; cu.bevel_resolution = 3; cu.offset = -.012; o = obj('d', cu); prev = o
            bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); me = o.data; me.materials.clear(); [me.materials.append(m) for m in (face, edge, side)]
            for p_ in me.polygons: z = abs(p_.normal.z); p_.material_index = 0 if p_.normal.z > .995 else 2 if z < .06 else 1
            zs = [v.co.y for v in me.vertices]; xs = [v.co.x for v in me.vertices]; o.location = (-(min(xs) + max(xs)) / 2, 0, -(min(zs) + max(zs)) / 2); o.rotation_euler = (math.radians(90), 0, 0); o.select_set(False)
            nm_ = ('b' if brass else 's') + d; render('dg_' + nm_); i = Image.open(os.path.join(OUT, 'dg_' + nm_ + '.png')).convert('RGBA'); i = i.resize((224, round(224 * i.height / i.width)), Image.LANCZOS); i.save(os.path.join(OUT, 'dg_' + nm_ + '.webp'), quality=86, method=6); print(nm_, i.size, i.getchannel('A').getbbox(), os.path.getsize(os.path.join(OUT, 'dg_' + nm_ + '.webp')) // 1024, 'KB')
def plinth():
    """the walnut base with its brass plate, blank: the page engraves it (player, event, score, date)"""
    reset(); wood = mat('w', (.16, .065, .025), .34, 0, Coat_Weight=.35, Coat_Roughness=.22); n = wood.node_tree; w = n.nodes.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 1.1; w.inputs['Distortion'].default_value = 11; w.inputs['Detail'].default_value = 6; c = n.nodes.new('ShaderNodeTexCoord'); mp = n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.35, 3, 6); n.links.new(c.outputs['Object'], mp.inputs[0]); n.links.new(mp.outputs[0], w.inputs['Vector']); r = n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (.030, .011, .005, 1); r.color_ramp.elements[1].color = (.155, .060, .024, 1); n.links.new(w.outputs['Color'], r.inputs[0]); n.links.new(r.outputs[0], P(wood).inputs['Base Color']); br = metal('b', True); felt = mat('ft', (.012, .012, .014), .95)
    mp2 = br.node_tree.nodes['Mapping']; mp2.inputs['Scale'].default_value = (2.2, 140, 140)
    box('t', (3.0, 1.5, .10), (0, 0, .25), wood, .03); box('m', (2.86, 1.40, .40), (0, 0, 0), wood, .02); box('f', (3.0, 1.5, .10), (0, 0, -.24), wood, .035); box('top', (2.8, 1.32, .02), (0, 0, .30), felt, .004)
    box('pf', (1.86, .02, .30), (0, -.706, 0), mat('pe', (1.0, .80, .42), .14, 1), .006); box('pl', (1.82, .02, .265), (0, -.712, 0), br, .004)
    for x in (-.86, .86): o = lathe('sc', [(0, 0), (.022, 0), (.020, .010), (0, .016)], mat('sc', (1.0, .80, .42), .18, 1), 24); o.rotation_euler = (math.radians(90), 0, 0); o.location = (x, -.722, 0)
    rig(1.15); area((0, -3.4, 2.4), (0, 0, 0), 3, 60); cam((0, -7.5, 1.75), (0, 0, .02), 78, SIZE, round(SIZE * .36)); render("plinth"); finish(['plinth'], min(SIZE, 780), 86, .008)

OBJ = {'digits': digits, 'plinth': plinth, 'shirt': shirt, 'darts': darts, 'pack': pack, 'cards': cards, 'cash': cash, 'bee': bee, 'title': title, 'point': point, 'cel': cel, 'box': boxx}
import traceback
for _o in (OBJ if WHAT == 'all' else WHAT.split(',')):
    try: OBJ[_o]()
    except Exception: print('FAILED', _o); traceback.print_exc()
