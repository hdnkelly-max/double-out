"""People for the cards: the shipped bobblehead models, dressed and posed. Loader, skin shader, hand rules and darts follow blender/jobs/cast.py (look-cast);
new here: two-bone arm and leg IK to a point, outfits painted in rest space, hats that fit any head (hair is tucked in), closed eyes and winks, crowds.
Frame: metres, z up. yaw 0 faces the camera (-y). In figure space x = the figure's left (screen right when it faces us), z = up, f = forward."""
import bpy, math, os, random
import numpy as np
from mathutils import Vector, Quaternion, Matrix, Euler
import base as K
from base import lin, MATS, FONT, TMP
SITE = os.environ.get('SITE', '/tmp/cards/site'); CHD = os.path.join(SITE, 'assets/chars'); CHN = os.environ.get('CHARS', '')      # CHARS: the rebuilt figures from look-chars (s4/look/chars), with skin and eye masks
HGT = dict(tbenrobb=1.8156, thaupai=1.7622, tjonny=1.7444, thone=1.8512, tblair=1.7088, tpita=1.7266, trangi=1.6554, tjosh=1.8868, tcody=1.7978, tkane=1.7088, tfallon=1.6910, tmaree=1.6376)
HANDK = dict(tdavid=.92, tlee=.91, tgene=.93, tmatt=.91, taroha=.97, tgraham=.91, ttane=.91, tpriya=.96, tshazza=.91, tdave=.91, tgaz=.91, ttama=.91, tbigmal=.92, tpete=.91, tbenrobb=.92, thaupai=.91, tkayden=.91, tjonny=.91, thone=.91, tpita=.91, tscott=.93, tjosh=.91, tcody=.91, tkane=.91, tblair=.99, trangi=.91, tfallon=.91, tmaree=.92)
HEM = dict(hayden=.362, tdavid=.352, tgene=.385, tlee=.312, taroha=.345, tgraham=.345, tpriya=.345, tmatt=.345, ttane=.345)
EYES = dict(hayden=(378, 452, 588, 452), taroha=(342, 358, 513, 358), tbenrobb=(382, 405, 580, 403), tbigmal=(378, 352, 592, 350), tblair=(383, 446, 575, 448), tcody=(388, 412, 583, 410), tdave=(378, 412, 580, 412),
            tdavid=(362, 455, 592, 437), tfallon=(385, 368, 577, 367), tgaz=(370, 328, 595, 328), tgene=(375, 435, 580, 428), tgraham=(390, 317, 580, 317), thaupai=(387, 373, 583, 373), thone=(380, 402, 590, 402),
            tjonny=(385, 367, 580, 367), tjosh=(390, 387, 575, 385), tkane=(397, 345, 583, 340), tkayden=(398, 395, 578, 393), tlee=(315, 481, 518, 484), tmaree=(390, 360, 575, 355), tmatt=(374, 421, 575, 421),
            tpete=(382, 358, 585, 357), tpita=(382, 337, 578, 335), tpriya=(382, 360, 577, 359), trangi=(387, 353, 578, 353), tscott=(380, 352, 590, 351), tshazza=(370, 432, 575, 430), ttama=(375, 410, 590, 412), ttane=(372, 388, 582, 388))
SKIN = dict(tmatt=((222, 166, 138), .85, .80), taroha=((196, 134, 98), .7, .80), tgraham=((218, 160, 132), .75, .80), tpriya=((198, 140, 106), .7, .84), tdave=((190, 122, 88), .75, 1.12), ttama=((128, 80, 58), .7, 1.10), tgaz=((222, 150, 118), .35, .95), hayden=((214, 160, 132), .35, 1.04))
SHIRT0 = dict(tgaz=None, ttama=None)
FIST = dict(Index=(82, 98, 62), Middle=(84, 100, 64), Ring=(86, 100, 64), Pinky=(88, 98, 62)); SOFT = dict(Index=(20, 30, 18), Middle=(28, 36, 22), Ring=(34, 40, 24), Pinky=(38, 42, 26))
GRIP = dict(Index=(62, 88, 50), Middle=(68, 92, 54), Ring=(72, 94, 56), Pinky=(76, 94, 56)); MUG = dict(Index=(48, 62, 34), Middle=(50, 64, 36), Ring=(52, 66, 36), Pinky=(54, 66, 38)); FLAT = dict(Index=(4, 6, 4), Middle=(4, 6, 4), Ring=(5, 8, 5), Pinky=(8, 10, 6))
POINT = dict(Index=(4, 6, 4), Middle=(84, 100, 64), Ring=(86, 100, 64), Pinky=(88, 98, 62)); PINCH = dict(Index=(48, 52, 30), Middle=(56, 56, 34), Ring=(66, 70, 40), Pinky=(74, 78, 44)); OPEN = dict(Index=(2, 4, 2), Middle=(0, 2, 2), Ring=(2, 4, 2), Pinky=(4, 6, 2)); CLAW = dict(Index=(22, 46, 30), Middle=(24, 48, 30), Ring=(26, 50, 30), Pinky=(30, 50, 30))
VICT = dict(Index=(0, 2, 2), Middle=(0, 2, 2), Ring=(86, 100, 64), Pinky=(88, 98, 62)); THUMB = FIST
UP = Vector((0, 0, 1)); SIDES = dict(L='Left', R='Right')
IMG = {}
CARD = dict(id='', set='')      # the card being shot: the regulars keep their own face on their own cards, everybody else gets the leftovers
FAIR = {'tcody', 'tgraham', 'tkayden', 'tpete', 'tmatt', 'tbenrobb', 'tdave', 'tscott', 'tshazza', 'tfallon', 'tblair'}; HAIRC = ('#1d1510', '#3a2416', '#5a3820', '#8a5a2c', '#7a7873', '#6a2f16', '#b08a52')
KEEP = {'raffle', 'loan', 'rd_hotel', 'kw_jug', 'kw_tab', 'rd_sponsor', 'pr_heckle', 'db_shotgun', 'back', 'bs_clayton', 'bs_aspinall', 'bs_heta'}

def l3(c): c = np.asarray(c, float) / 255.; return tuple(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4))
def hx(c): return lin(c)[:3] if isinstance(c, str) else tuple(c)[:3]
def up(): bpy.context.view_layer.update()
def rz(d): return Quaternion((0, 0, 1), math.radians(d))

class NB:
    """tiny node builder"""
    def __init__(s, nt): s.t = nt
    def new(s, t, **k):
        n = s.t.nodes.new('ShaderNode' + t)
        for a, v in k.items(): setattr(n, a, v)
        return n
    def put(s, sk, v):
        if hasattr(v, 'is_output'): s.t.links.new(v, sk)
        elif sk.type == 'RGBA' and len(v) == 3: sk.default_value = (*v, 1)
        else: sk.default_value = v
    def m(s, op, a, b=0., c=None, clamp=False):
        n = s.new('Math', operation=op, use_clamp=clamp); s.put(n.inputs[0], a); s.put(n.inputs[1], b)
        if c is not None: s.put(n.inputs[2], c)
        return n.outputs[0]
    def mul(s, *a):
        r = a[0]
        for b in a[1:]: r = s.m('MULTIPLY', r, b)
        return r
    def inv(s, a): return s.m('SUBTRACT', 1., a, clamp=True)
    def ramp(s, v, a, b):
        n = s.new('MapRange', interpolation_type='SMOOTHSTEP'); s.put(n.inputs['Value'], v); lo, hi = (a, b) if a < b else (b, a); n.inputs['From Min'].default_value = lo; n.inputs['From Max'].default_value = hi
        n.inputs['To Min'].default_value = 0. if a < b else 1.; n.inputs['To Max'].default_value = 1. if a < b else 0.; return n.outputs['Result']
    def band(s, v, a, b, e=.002): return s.mul(s.ramp(v, a - e, a + e), s.ramp(v, b + e, b - e))
    def mix(s, f, a, b, bt='MIX'):
        n = s.new('Mix', data_type='RGBA', blend_type=bt, clamp_factor=True); cs = [q for q in n.inputs if q.type == 'RGBA']; s.put(n.inputs[0], f); s.put(cs[0], a); s.put(cs[1], b); return next(q for q in n.outputs if q.type == 'RGBA')
    def attr(s, a, o='Fac'): return s.new('Attribute', attribute_name=a).outputs[o]
    def noise(s, v, sc, det=3, ro=.5):
        n = s.new('TexNoise'); s.put(n.inputs['Vector'], v); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = ro; return n.outputs[0]
    def scale(s, v, k): n = s.new('VectorMath', operation='MULTIPLY'); s.put(n.inputs[0], v); n.inputs[1].default_value = k if hasattr(k, '__len__') else (k,) * 3; return n.outputs[0]

# who pulls which face on which card (moves: faces.EXPR). A dict beats a name.
FACES = {}
def pil_image(name, im):
    p = os.path.join(TMP, name + '.png'); im.save(p); return p
def label(txt, col=(255, 255, 255), font='BebasNeue-Regular.ttf', px=150, pad=14, sub=None):
    """text on a clear ground, cropped tight; returns (path, w/h)"""
    from PIL import Image, ImageDraw, ImageFont
    f = ImageFont.truetype(FONT(font), px); L = [(txt, f)] + ([(sub, ImageFont.truetype(FONT(font), px // 2))] if sub else []); W = int(max(q.getlength(t) for t, q in L)) + 2 * pad; Hh = int(sum(q.size * .92 for t, q in L)) + 2 * pad
    im = Image.new('RGBA', (W, Hh), (*col, 0)); d = ImageDraw.Draw(im); y = pad
    for t, q in L: d.text((W / 2, y + q.size * .46), t, font=q, fill=(*col, 255), anchor='mm'); y += q.size * .92
    return pil_image('lb_%x' % (hash((txt, col, font, sub)) & 0xffffffff), im), W / Hh

def upscale(img):
    from PIL import Image, ImageFilter
    w, h = img.size; a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a); p = Image.fromarray((np.clip(a.reshape(h, w, 4)[:, :, :3], 0, 1) * 255).astype(np.uint8))
    if w <= 1024: p = p.resize((w * 2, h * 2), Image.LANCZOS)
    p = p.filter(ImageFilter.UnsharpMask(radius=2.2 if w <= 512 else 1.8, percent=85 if w <= 512 else 60, threshold=1)); b = np.asarray(p).astype(np.float32) / 255.; H, W = b.shape[:2]; o = np.ones((H, W, 4), np.float32); o[:, :, :3] = b
    n = bpy.data.images.new(img.name + '_x2', W, H, alpha=False); n.colorspace_settings.name = 'sRGB'; n.pixels.foreach_set(o.ravel()); n.update(); n.pack(); return n

def heal(o):
    """the exports have split seams and a few folded triangles; both open up as black cracks once the surface is subdivided. Weld the seams, relax the folds"""
    import bmesh
    me = o.data; bm = bmesh.new(); bm.from_mesh(me); H = max(v.co.length for v in bm.verts); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1.2e-4 * H)
    for _ in range(3):
        bm.normal_update(); bad = {v for e in bm.edges if len(e.link_faces) == 2 and e.link_faces[0].normal.dot(e.link_faces[1].normal) < -.15 for v in e.verts}
        if not bad: break
        bmesh.ops.smooth_vert(bm, verts=list(bad), factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=6); bm.to_mesh(me); bm.free(); q = me.attributes.get('custom_normal'); q and me.attributes.remove(q); me.update()

class Fig:
    """Fig('tdave', x, y, yaw, shirt='#...', outfit=dict(kind=..., ...), pants=, hair=(tint, amount), eyes='open|closed|wink', main=True)"""
    def __init__(F, key, x=0, y=0, yaw=0, z=0, h=None, shirt=None, outfit=None, pants=None, sleeves=None, shorts=False, hair=None, skin=None, eyes='open', main=True, shoes=None, tuck=None, hat=False, blush=0., chest=None, reach=1.12, var=None, face=None):
        face = FACES.get(CARD['id'], {}).get(key) or face
        F.var = var if var is not None else (0 if CARD['set'] in ('regulars', 'legends') or CARD['id'] in KEEP or not CARD['id'] else 1 + sum(ord(q) * (i + 3) for i, q in enumerate(CARD['id'] + key)) % 9973); F.key = key;
        if F.var and hair is None and key in FAIR and F.var % 3: hair = (HAIRC[F.var % len(HAIRC)], .72, 1.25)
        old = set(bpy.data.objects); src = None
        if face:
            try: import faces; src = faces.get(key, face)
            except Exception as e: print('FACE', key, face, repr(e)[:160], flush=True)
        if eyes in ('closed', 'wink') and src: eyes = 'open'
        bpy.ops.import_scene.gltf(filepath=src or next(q for q in (os.path.join(CHN, key + '.glb'), os.path.join(CHD, key + '.glb')) if os.path.exists(q)), bone_heuristic='BLENDER', merge_vertices=True); new = [o for o in bpy.data.objects if o not in old]
        for o in list(new):
            if o.name.startswith('Icosphere'): new.remove(o); bpy.data.objects.remove(o)
        F.arm_ = next(o for o in new if o.type == 'ARMATURE'); F.meshes = [o for o in new if o.type == 'MESH']; F.arm_.animation_data_clear()
        for pb in F.arm_.pose.bones: pb.rotation_mode = 'QUATERNION'; pb.matrix_basis = Matrix(); pb.custom_shape = None
        for o in F.meshes: heal(o)
        F.B = {b.name.split(':')[-1]: b for b in F.arm_.pose.bones}; up()
        R = []
        for o in F.meshes:
            me = o.data; n = len(me.vertices); a = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', a); M = np.array(o.matrix_world); R.append(a.reshape(n, 3) @ M[:3, :3].T + M[:3, 3])
        P = np.concatenate(R); z0 = P[:, 2].min(); H = P[:, 2].max() - z0; cx = (P[:, 0].min() + P[:, 0].max()) / 2; F.H, F.z0, F.cx = H, z0, cx
        F.S = (h or (1.78 * (1 + (HGT.get(key, 1.78) / 1.78 - 1) * .5))) / H; F.k = F.S * H / 1.78
        F.root = bpy.data.objects.new('root_' + key, None); bpy.context.scene.collection.objects.link(F.root); F.meta = []
        for o in new:
            if o.parent is None: o.parent = F.root
        F.weights = []
        for o, r in zip(F.meshes, R):
            me = o.data; n = len(me.vertices); r = (r - np.array([cx, 0, z0])) / H; names = {g.index: g.name.split(':')[-1] for g in o.vertex_groups}; w = {k: np.zeros(n, np.float32) for k in ('whead', 'wshirt', 'warm', 'wleg', 'whand')}
            for i, v in enumerate(me.vertices):
                for g in v.groups:
                    nm = names.get(g.group, '')
                    if nm.startswith('Head'): w['whead'][i] += g.weight
                    elif 'Hand' in nm: w['whand'][i] += g.weight
                    elif 'Arm' in nm: w['wshirt'][i] += g.weight; w['warm'][i] += g.weight
                    elif nm.startswith(('Spine', 'LeftShoulder', 'RightShoulder', 'Hips', 'Neck')): w['wshirt'][i] += g.weight
                    elif 'Leg' in nm or 'Foot' in nm or 'Toe' in nm: w['wleg'][i] += g.weight
            at = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', r.astype(np.float32).ravel()); F.weights.append((r, w['whead']))
            for nm, q in w.items(): at = me.attributes.new(nm, 'FLOAT', 'POINT'); at.data.foreach_set('value', q)
            me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
            if main: sd = o.modifiers.new('round', 'SUBSURF'); sd.levels = 0; sd.render_levels = 1; sd.show_viewport = False
        if F.var: F._warp()
        r = np.concatenate([a for a, b in F.weights]); wh = np.concatenate([b for a, b in F.weights]); F.head_rest = r[wh > .6]; F.headM = F.arm_.matrix_world @ F.B['Head'].matrix; F.rest_inv = F.headM.inverted()
        F.rr = {n: (F.arm_.matrix_world @ F.B[n].matrix).to_quaternion() for n in ('LeftFoot', 'RightFoot')}
        if hat: tuck = F.eyez() + (.068 if hat is True else hat)
        if tuck is not None: F.tuck(tuck)
        for s in SIDES.values():      # bobblehead arms are short: a little longer reach, hands keep their size
            for b in ('ForeArm', 'Hand'): F.arm_.data.bones[F.B[s + b].name].inherit_scale = 'NONE'
            F.B[s + 'Arm'].scale = (1, reach, 1); F.B[s + 'ForeArm'].scale = (1, reach, 1); F.B[s + 'Hand'].scale = (HANDK.get(key, 1) * 1.10,) * 3
        up()
        F.o = dict(shirt=shirt, outfit=outfit or {}, pants=pants, sleeves=sleeves, shorts=shorts, hair=hair, skin=skin, eyes=eyes, shoes=shoes, blush=blush, chest=chest)
        F._mat(); F.root.scale = (F.S,) * 3; F.place(x, y, yaw, z); F.feet = z
    def _warp(F):
        """another person from the same head: width, jaw, nose, brow, ears and cheeks move a little; the eyes stay where the lids and glasses expect them"""
        R = np.random.default_rng(F.var); u = lambda a, b: float(R.uniform(a, b)); ez = F.eyez(); sx, jaw, chin, nose, nw, chk, brow, top, dep = u(.94, 1.09), u(.86, 1.14), u(-.010, .012), u(-.007, .014), u(.85, 1.35), u(-.05, .07), u(-.004, .008), u(.96, 1.06), u(.95, 1.05); new = []
        g = lambda d, s: np.exp(-(d / s) ** 2)
        for o, (r, wh) in zip(F.meshes, F.weights):
            x, y, z = r.T.astype(float); w = np.clip((wh - .3) / .5, 0, 1); lo = np.clip((ez - .03 - z) / .09, 0, 1); up_ = np.clip((z - ez - .02) / .08, 0, 1); fr = np.clip(-y / .06, 0, 1); eye = np.maximum(g(np.hypot(x - F.eyex()[0], z - ez), .036), g(np.hypot(x - F.eyex()[1], z - ez), .036)) * fr
            kx = (1 + (sx - 1) * (1 - eye)) * (1 + (jaw - 1) * lo) * (1 + chk * g(z - (ez - .055), .035) * np.clip(np.abs(x) / .05, 0, 1)); nx = g(x, .024) * g(z - (ez - .050), .030) * fr; kx = kx * (1 + (nw - 1) * nx * .8); X = x * kx; Y = y * dep + (1 - dep) * y * eye - nose * nx - brow * g(z - (ez + .035), .016) * fr * g(x, .07); Z = z + (top - 1) * up_ * (z - ez) - chin * lo
            q = np.stack([x + (X - x) * w, y + (Y - y) * w, z + (Z - z) * w], 1).astype(np.float32); new.append((q, wh)); M = np.array(o.matrix_world); co = ((q * F.H + np.array([F.cx, 0, F.z0])) - M[:3, 3]) @ np.linalg.inv(M[:3, :3]).T; o.data.vertices.foreach_set('co', co.astype(np.float32).ravel()); o.data.update()
        F.weights = new
    # ---- where things are
    def place(F, x, y, yaw=0, z=0): F.root.location = (x, y, z - F.z0 * F.S); F.root.rotation_euler = (0, 0, math.radians(yaw)); F.yaw = yaw; F.xy = (x, y); up(); return F
    def w(F, x, z, f): return F.root.matrix_world.to_quaternion() @ Vector((x * F.k, -f * F.k, z * F.k)) + Vector((F.root.location.x, F.root.location.y, F.root.location.z + F.z0 * F.S))
    def d(F, x, z, f): return (F.root.matrix_world.to_quaternion() @ Vector((x, -f, z))).normalized()
    def pos(F, b): return F.arm_.matrix_world @ F.B[b].head
    def chest(F): return (F.pos('LeftArm') + F.pos('RightArm')) / 2
    def head(F):
        """matrix: rest-space (figure height = 1, feet at 0, facing -y) to the world, for things worn on the head"""
        return F.arm_.matrix_world @ F.B['Head'].matrix @ F.rest_inv @ Matrix.Translation((F.cx, 0, F.z0)) @ Matrix.Scale(F.H, 4)
    def bone(F, b, rest):
        return None
    def ring(F, z, pad=0., q=97):
        """head outline at rest height z: centre x, centre y, rx, ry (rest units)"""
        P = F.head_rest; P = P[np.abs(P[:, 2] - z) < .012]; x0, x1 = np.percentile(P[:, 0], [100 - q, q]); y0, y1 = np.percentile(P[:, 1], [100 - q, q]); return (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 + pad, (y1 - y0) / 2 + pad
    def top(F): return F.head_rest[:, 2].max()
    def eyez(F): e = EYES.get(F.key, (380, 390, 580, 390)); return .80 - ((e[1] + e[3]) / 2 - 480) / 960 * .42
    def eyex(F): e = EYES.get(F.key, (380, 390, 580, 390)); return ((e[0] - 480) / 960 * .42, (e[2] - 480) / 960 * .42)
    def face(F, x, z):
        """front surface y of the head at rest x, z"""
        P = F.head_rest; d = np.hypot(P[:, 0] - x, P[:, 2] - z); q = P[d < .014]; return q[:, 1].min() if len(q) else P[:, 1].min()
    def crownz(F, y):
        """top of the head at rest y, on the centre line"""
        P = F.head_rest; q = P[(np.abs(P[:, 1] - y) < .014) & (np.abs(P[:, 0]) < .03)]; return q[:, 2].max() if len(q) else F.top()
    def tuck(F, z, shrink=.84):
        """pull hair above rest height z inside a hat: everything outside the ring at z comes in"""
        cx, cy, rx, ry = F.ring(z, 0, 88); tz = F.top()
        for o, (r, wh) in zip(F.meshes, F.weights):
            me = o.data; Mi = np.array(o.matrix_world.inverted()); sel = (wh > .5) & (r[:, 2] > z - .012); q = r.copy(); d = np.maximum(np.hypot((q[:, 0] - cx) / rx, (q[:, 1] - cy) / ry), 1e-6); t = np.clip((q[:, 2] - z + .012) / .016, 0, 1); k = np.where(d > shrink, shrink / d, 1.); k = 1 + (k - 1) * t
            q[sel, 0] = cx + (q[sel, 0] - cx) * k[sel]; q[sel, 1] = cy + (q[sel, 1] - cy) * k[sel]; hz = z + .52 * rx; q[sel, 2] = np.minimum(q[sel, 2], hz); w = q * F.H + np.array([F.cx, 0, F.z0]); w = w @ Mi[:3, :3].T + Mi[:3, 3]; me.vertices.foreach_set('co', w.astype(np.float32).ravel()); me.update()
        F.tucked = z; return F
    # ---- posing
    def turn(F, b, q):
        pb = F.B[b]; W = F.arm_.matrix_world; h = W @ pb.head; m = Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ (W @ pb.matrix); s = pb.scale.copy(); lc = pb.location.copy(); pb.matrix = W.inverted() @ m; pb.scale = s; pb.location = lc; up(); return F
    def tl(F, b, yaw=0, pitch=0, roll=0):
        """turn a bone in figure space, degrees: yaw + = to the figure's left, pitch + = look up / lean back, roll + = tip to the figure's left"""
        R = F.root.matrix_world.to_quaternion(); q = Quaternion((0, 0, 1), math.radians(yaw)) @ Quaternion(R @ Vector((1, 0, 0)), math.radians(-pitch)) @ Quaternion(R @ Vector((0, 1, 0)), math.radians(roll)); return F.turn(b, q)
    def look(F, yaw=0, pitch=0, roll=0): F.tl('Neck', yaw * .4, pitch * .4, roll * .4); F.tl('Head', yaw * .6, pitch * .6, roll * .6); return F
    def lean(F, pitch=0, roll=0, yaw=0):
        for b, k in (('Spine', .4), ('Spine1', .3), ('Spine2', .3)): F.tl(b, yaw * k, pitch * k, roll * k)
        return F
    def aim(F, b, ch, d): F.turn(b, (F.pos(ch) - F.pos(b)).rotation_difference(d)); return F
    def ik(F, a, b, c, T, pole):
        A, L1, L2 = F.pos(a), (F.pos(b) - F.pos(a)).length, (F.pos(c) - F.pos(b)).length; D = T - A; r = min(D.length, (L1 + L2) * .999); r = max(r, abs(L1 - L2) * 1.02); u = D.normalized(); p = pole - u * pole.dot(u); p = p.normalized() if p.length > 1e-5 else u.orthogonal().normalized()
        x = (L1 * L1 - L2 * L2 + r * r) / (2 * r); y = math.sqrt(max(0, L1 * L1 - x * x)); E = A + u * x + p * y; F.aim(a, b, E - A); F.aim(b, c, A + u * r - F.pos(b)); return F
    def arm(F, s, x, z, f, elbow=(.6, -.8, -.2), fwd=None, axis=None, curl=None, thumb=None, abs_=False):
        """wrist to a point: x, z, f from the middle of the chest (metres, 1.78 m figure); x and elbow x + = outward on that arm's own side. fwd: where the hand points, axis: where the index-finger side points (x outward)"""
        S = SIDES[s]; g = 1 if s == 'L' else -1; o = F.chest(); R = F.root.matrix_world.to_quaternion(); V = lambda a, b, c: R @ Vector((a * g, -c, b)); T = o + V(x, z, f) * F.k if not abs_ else Vector((x, z, f))
        F.ik(S + 'Arm', S + 'ForeArm', S + 'Hand', T, V(*elbow))
        if fwd: F.aim(S + 'Hand', S + 'HandMiddle1', V(*fwd).normalized())
        else: F.aim(S + 'Hand', S + 'HandMiddle1', (F.pos(S + 'Hand') - F.pos(S + 'ForeArm')))
        if axis: F.roll(S, V(*axis).normalized())
        F.curl(S, curl or SOFT, thumb); return F
    def roll(F, S, t, share=.5):
        for b, k in ((S + 'ForeArm', share), (S + 'Hand', 1.)):
            ax = (F.pos(S + 'HandMiddle1') - F.pos(S + 'Hand')).normalized() if k == 1. else (F.pos(S + 'Hand') - F.pos(S + 'ForeArm')).normalized(); v = F.pos(S + 'HandIndex1') - F.pos(S + 'HandPinky1'); v = (v - ax * v.dot(ax)).normalized(); q = t - ax * t.dot(ax)
            if q.length < 1e-4: return
            q = q.normalized(); F.turn(b, Quaternion(ax, math.atan2(ax.dot(v.cross(q)), v.dot(q)) * k))
    def curl(F, S, deg, thumb=None):
        tw = lambda q: 2 * math.atan2((-1 if q.w < 0 else 1) * q.x, (-1 if q.w < 0 else 1) * q.w)
        for f, ds in deg.items():
            for i, a in enumerate(ds):
                pb = F.B.get('%sHand%s%d' % (S, f, i + 1))
                if pb: r = (pb.parent.bone.matrix_local.inverted() @ pb.bone.matrix_local).to_quaternion(); pb.rotation_quaternion = Quaternion((1, 0, 0), math.radians(a) - tw(r))
        up()
        if thumb == 'over' or (thumb is None and deg in (FIST, POINT, GRIP, VICT)): F.thumb_over(S)
        elif thumb == 'up':
            q = (F.pos(S + 'HandIndex1') - F.pos(S + 'HandPinky1')).normalized()
            for i in (1, 2): F.aim(S + 'HandThumb%d' % i, S + 'HandThumb%d' % (i + 1), q)
        return F
    def thumb_over(F, S, k=1.15):
        b = S + 'Hand'; mid = lambda f: (F.pos(b + f + '2') + F.pos(b + f + '3')) / 2; I, M2 = mid('Index'), mid('Middle'); wid = (F.pos(b + 'Index1') - F.pos(b + 'Middle1')).length; fo = (F.pos(b + 'Index3') - F.pos(b + 'Index2')).cross(I - M2).normalized(); pc = (F.pos(b) + F.pos(b + 'Middle1')) / 2; fo = fo if fo.dot(I - pc) > 0 else -fo; r = wid * 1.05 * k
        t1, t2 = I + fo * r, M2 + fo * r; q = (F.pos(b + 'Thumb2') - F.pos(b + 'Thumb1')).rotation_difference(t1 - F.pos(b + 'Thumb1')); F.turn(b + 'Thumb1', Quaternion().slerp(q, .55)); F.aim(b + 'Thumb2', b + 'Thumb3', t1 - F.pos(b + 'Thumb2'))
        c3 = b + 'Thumb4'
        if c3 in F.B: F.aim(b + 'Thumb3', c3, t2 - F.pos(b + 'Thumb3'))
    def grip(F, s, along=None):
        """matrix at the middle of the closed hand: z = index-finger side, y = out along the hand, scale 1. along: z override (world)"""
        S = SIDES[s]; b = S + 'Hand'; z = (F.pos(b + 'Index1') - F.pos(b + 'Pinky1')).normalized() if along is None else Vector(along).normalized(); y = (F.pos(b + 'Middle1') - F.pos(b)).normalized(); y = (y - z * y.dot(z)).normalized(); x = y.cross(z); K_ = [F.pos(b + f + j) for f in ('Index', 'Middle', 'Ring', 'Pinky') for j in ('1', '2', '3')]; c = sum(K_, Vector()) / 12
        return Matrix.Translation(c) @ Matrix((x, y, z)).transposed().to_4x4()
    def tip(F, s, f='Index'): S = SIDES[s]; n = S + 'Hand' + f; return F.pos(n + '4') if n + '4' in F.B else F.arm_.matrix_world @ F.B[n + '3'].tail
    def palm(F, s): b = SIDES[s] + 'Hand'; return (F.pos(b) + F.pos(b + 'Middle1')) / 2
    def leg(F, s, x, z, f, knee=(.15, .2, 1.), toe=None):
        """ankle to a point from the hips (x outward)"""
        S = SIDES[s]; g = 1 if s == 'L' else -1; R = F.root.matrix_world.to_quaternion(); V = lambda a, b, c: R @ Vector((a * g, -c, b)); o = (F.pos('LeftUpLeg') + F.pos('RightUpLeg')) / 2; F.ik(S + 'UpLeg', S + 'Leg', S + 'Foot', o + V(x, z, f) * F.k, V(*knee)); a = toe if toe is not None else (12, 0); q = (F.arm_.matrix_world @ F.B[S + 'Foot'].matrix).to_quaternion(); F.turn(S + 'Foot', R @ Quaternion((0, 0, 1), math.radians(a[0] * g)) @ Quaternion((1, 0, 0), math.radians(-a[1])) @ F.rr[S + 'Foot'] @ q.inverted()); return F
    def stance(F, wide=.0, step=0.):
        L = F.leglen(); F.leg('R', .115 + wide, -L * (1 - .02), step, toe=(14, 0)); F.leg('L', .115 + wide, -L * (1 - .02), -step, toe=(14, 0)); return F
    def leglen(F): return ((F.pos('LeftLeg') - F.pos('LeftUpLeg')).length + (F.pos('LeftFoot') - F.pos('LeftLeg')).length) / F.k * .99
    def sit(F, seat=.46, spread=.17, reach=.0):
        """thighs forward, feet down; then settle() puts the seat of the trousers at seat height"""
        t = (F.pos('LeftLeg') - F.pos('LeftUpLeg')).length / F.k; c = (F.pos('LeftFoot') - F.pos('LeftLeg')).length / F.k
        for s in 'RL': F.leg(s, spread, -c * .96 + .02, t * .92 + reach, knee=(.1, 1., .6), toe=(12, 0))
        F.seat = seat; F.root.location.z += seat + .085 * F.k - F.pos('Hips').z; up(); return F
    def settle(F, z=None):
        """lowest point of the figure onto z"""
        dg = bpy.context.evaluated_depsgraph_get(); dg.update(); lo = 9e9
        for o in F.meshes:
            ev = o.evaluated_get(dg).data; n = len(ev.vertices); a = np.empty(n * 3, np.float32); ev.vertices.foreach_get('co', a); M = np.array(o.matrix_world); lo = min(lo, (a.reshape(n, 3) @ M[2, :3] + M[2, 3]).min())
        F.root.location.z += (F.feet if z is None else z) - lo; up(); return F
    def tilt(F, pitch=0, roll=0, about=None):
        """tip the whole body (lying, falling, kayaking)"""
        R = F.root.matrix_world.to_quaternion(); q = Quaternion(R @ Vector((1, 0, 0)), math.radians(-pitch)) @ Quaternion(R @ Vector((0, 1, 0)), math.radians(roll)); F.root.rotation_mode = 'QUATERNION'; F.root.rotation_quaternion = q @ R; up(); return F
    def hide_below(F, z): pass
    # ---- surface
    def _mat(F):
        done = {}
        for o in F.meshes:
            for sl in o.material_slots:
                m = sl.material
                if m.name in done: continue
                if '_mouth' in m.name:      # teeth, tongue and the dark behind them: painted per point
                    nt = m.node_tree; nt.nodes.clear(); n = NB(nt); p = n.new('BsdfPrincipled'); n.put(p.inputs['Base Color'], n.new('VertexColor').outputs[0]); p.inputs['Roughness'].default_value = .32; p.inputs['Coat Weight'].default_value = .4; ot = n.new('OutputMaterial'); nt.links.new(p.outputs[0], ot.inputs[0]); done[m.name] = 1; continue
                nt = m.node_tree; im = {n.image.name.split('.')[0]: n.image for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image}
                if 'mask' in im and 'orm' in im: F._build(nt, im['color'], im.get('normal'), im['orm'], im['mask']); done[m.name] = 1; continue
                pr = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); s = pr.inputs['Base Color'].links[0].from_node
                while s.type != 'TEX_IMAGE': s = next(i for i in s.inputs if i.links).links[0].from_node
                nim = None
                for n in nt.nodes:
                    if n.type == 'NORMAL_MAP' and n.inputs['Color'].links: nim = n.inputs['Color'].links[0].from_node.image
                k = (F.key, s.image.name.split('.')[0])
                if k not in IMG or IMG[k].name not in bpy.data.images: IMG[k] = upscale(s.image)
                F._build(nt, IMG[k], nim); done[m.name] = 1
    def _build(F, nt, img, nimg, orm=None, msk=None):
        key, o = F.key, F.o; nt.nodes.clear(); n = NB(nt); tex = n.new('TexImage', image=img, interpolation='Cubic'); col = tex.outputs[0]
        g = n.new('Gamma'); n.put(g.inputs[0], col); g.inputs[1].default_value = 1 / 2.2; hs = n.new('SeparateColor', mode='HSV'); n.put(hs.inputs[0], g.outputs[0]); hu, sa, va = hs.outputs[0], hs.outputs[1], hs.outputs[2]
        rest = n.attr('rest', 'Vector'); sx = n.new('SeparateXYZ'); n.put(sx.inputs[0], rest); X, Y, Z = sx.outputs; wh, ws, wa, wl, whd = (n.attr(a) for a in ('whead', 'wshirt', 'warm', 'wleg', 'whand'))
        warm = n.ramp(n.m('ABSOLUTE', n.m('SUBTRACT', n.m('FRACT', n.m('ADD', hu, .5)), .56)), .085, .05); skin = n.m('MULTIPLY', n.mul(warm, n.ramp(sa, .16, .27)), n.ramp(va, .20, .36), clamp=True); hem = HEM.get(key, .355)
        lum = n.new('RGBToBW'); n.put(lum.inputs[0], col); LL = lum.outputs[0]; AO = None
        if orm:
            for q in (orm, msk): q.colorspace_settings.name = 'Non-Color'
            so = n.new('SeparateColor'); n.put(so.inputs[0], n.new('TexImage', image=orm).outputs[0]); sm = n.new('SeparateColor'); n.put(sm.inputs[0], n.new('TexImage', image=msk).outputs[0]); AO, RG, EYE = so.outputs[0], so.outputs[1], so.outputs[2]; skin = n.ramp(sm.outputs[0], .35, .65)
        nskin = n.inv(skin); grey = n.ramp(sa, .34, .22) if key not in SHIRT0 else nskin; body = n.mul(n.ramp(n.m('ADD', ws, n.mul(wl, n.ramp(Z, hem - .075, hem - .065))), .35, .55), n.ramp(wh, .55, .35), n.m('MAXIMUM', n.ramp(Z, hem - .002, hem + .002), n.mul(n.ramp(Z, hem - .062, hem - .055), n.ramp(n.new('RGBToBW') if False else LL, .045, .075)))); shirt = n.m('MULTIPLY', n.mul(body, grey), nskin, clamp=True)
        if orm: shirt = n.m('MULTIPLY', n.mul(n.ramp(n.m('ADD', ws, n.mul(wl, n.ramp(Z, hem - .075, hem - .065))), .35, .55), n.ramp(wh, .55, .35), n.m('MAXIMUM', n.ramp(Z, hem - .002, hem + .002), n.mul(n.ramp(Z, hem - .070, hem - .062), n.ramp(sa, .22, .32)))), nskin, clamp=True)
        lum = n.new('RGBToBW'); n.put(lum.inputs[0], col); L = lum.outputs[0]; c = col
        sk = o['skin'] or (None if orm else SKIN.get(key))
        if sk:
            t, k, gain = sk; T = np.array(l3(t)); Tl = float(T @ np.array([.2126, .7152, .0722])); rel = n.m('MULTIPLY', n.m('POWER', n.m('DIVIDE', L, Tl), .86), gain); q = n.new('VectorMath', operation='SCALE'); q.inputs[0].default_value = tuple(T); n.put(q.inputs['Scale'], rel); w_ = n.new('VectorMath', operation='SCALE'); n.put(w_.inputs[0], col); w_.inputs['Scale'].default_value = gain
            c = n.mix(n.m('MULTIPLY', skin, k), c, n.mix(skin, col, q.outputs[0])); c = n.mix(n.m('MULTIPLY', skin, 1 - k), c, w_.outputs[0])
        hair = n.m('MULTIPLY', n.ramp(wh, .4, .7), nskin, clamp=True)
        if o['hair']:   # (colour, amount, brightness): recolour the hair, keep its strands
            hc, k, br = o['hair']; q = n.new('VectorMath', operation='SCALE'); q.inputs[0].default_value = hx(hc); n.put(q.inputs['Scale'], n.m('MULTIPLY', n.m('POWER', n.m('ADD', L, .02), .6), br)); eyer = .03; ex = F.eyex(); ez = F.eyez(); far = None
            for e in ex:   # keep out of the eyes and teeth
                d = n.m('SQRT', n.m('ADD', n.m('POWER', n.m('ABSOLUTE', n.m('SUBTRACT', X, e)), 2.), n.m('POWER', n.m('ABSOLUTE', n.m('SUBTRACT', Z, ez)), 2.))); f = n.m('MAXIMUM', n.ramp(d, eyer, eyer + .008), n.ramp(Y, -.01, .01)); far = f if far is None else n.mul(far, f)
            tee = n.m('MAXIMUM', n.ramp(va, .75, .6), n.ramp(sa, .1, .2)) if br < 3 else 1.; c = n.mix(n.m('MULTIPLY', n.mul(hair, far), k), c, q.outputs[0])
        # clothes
        out, cloth_s = F._outfit(n, X, Y, Z, rest, L, shirt)
        rough_c, metal_c, em_c = .82, 0., 0.
        if out is not None:
            shade = n.m('ADD', .42, n.m('MULTIPLY', n.m('DIVIDE', L, .36), .62), clamp=False) if AO is None else n.m('ADD', .28, n.m('MULTIPLY', n.m('POWER', AO, 1.6), .80)); q = n.new('VectorMath', operation='SCALE'); n.put(q.inputs[0], out); n.put(q.inputs['Scale'], n.m('MINIMUM', shade, 1.25)); c = n.mix(shirt, c, q.outputs[0])
        arms = n.mul(n.ramp(wa, .25, .40), n.ramp(whd, .35, .15)); slv = 0.
        if o['sleeves']:
            slc = o['sleeves'] if isinstance(o['sleeves'], str) else None; base_ = hx(slc) if slc else out; wr = n.m('ADD', .72, n.m('MULTIPLY', n.noise(n.scale(rest, (30, 30, 90)), 1., 3), .5)); q = n.new('VectorMath', operation='SCALE'); n.put(q.inputs[0], base_ if base_ is not None else (.2, .2, .2)); n.put(q.inputs['Scale'], wr); c = n.mix(arms, c, q.outputs[0]); slv = arms
        legs = n.mul(n.ramp(wl, .3, .5), n.ramp(Z, hem + .02, hem), n.inv(shirt)); legs = n.m('MAXIMUM', legs, n.mul(n.ramp(ws, .3, .5), n.ramp(wa, .2, .1), n.ramp(Z, hem, hem - .004), n.inv(shirt)))
        if o['pants']: q = n.new('VectorMath', operation='SCALE'); q.inputs[0].default_value = hx(o['pants']); n.put(q.inputs['Scale'], n.m('ADD', .55, n.m('MULTIPLY', L, 6.), clamp=False) if AO is None else n.m('ADD', .30, n.m('MULTIPLY', AO, .9))); q2 = n.new('VectorMath', operation='MINIMUM'); n.put(q2.inputs[0], q.outputs[0]); q2.inputs[1].default_value = tuple(min(1, 1.5 * v) for v in hx(o['pants'])); c = n.mix(n.mul(legs, n.ramp(Z, .058, .064)), c, q2.outputs[0])
        bare = 0.
        if o['shorts']: bare = n.mul(legs, n.ramp(Z, .165, .160), n.ramp(Z, .062, .068)); t = sk[0] if sk else (206, 150, 120); c = n.mix(bare, c, l3([v * .92 for v in t]))
        if o['shoes']: c = n.mix(n.mul(n.ramp(wl, .3, .5), n.ramp(Z, .062, .058)), c, n.mix(n.ramp(Z, .013, .016), (.75, .74, .7), hx(o['shoes'])))
        # chest print, front projection in rest space
        for t in (o['chest'] if isinstance(o['chest'], list) else [o['chest']] if o['chest'] else []):
            p, asp = t['img']; w_ = t.get('w', .16); hgt = w_ / asp; cx, cz = t.get('at', (0, .53)); bk = t.get('back', False); uv = n.new('CombineXYZ'); u = n.m('ADD', n.m('DIVIDE', n.m('SUBTRACT', X, cx), -w_ if bk else w_), .5); v = n.m('ADD', n.m('DIVIDE', n.m('SUBTRACT', Z, cz), hgt), .5); n.put(uv.inputs[0], u); n.put(uv.inputs[1], v); ti = n.new('TexImage', image=bpy.data.images.load(p, check_existing=True), extension='CLIP'); n.put(ti.inputs[0], uv.outputs[0]); side = n.ramp(Y, -.01, .0) if bk else n.ramp(Y, .01, .0); c = n.mix(n.mul(ti.outputs[1], side, n.ramp(ws, .3, .5), n.ramp(wh, .5, .3), n.ramp(wa, .8, .6)), c, ti.outputs[0])
        # eyes
        geo = None; eb = None; lid = None; lash = None; ez = F.eyez()
        for i, e in enumerate(F.eyex()):
            dx, dz = n.m('SUBTRACT', X, e), n.m('SUBTRACT', Z, ez); front = n.ramp(Y, -.02, -.03); r = n.m('SQRT', n.m('ADD', n.m('POWER', n.m('ABSOLUTE', dx), 2.), n.m('POWER', n.m('ABSOLUTE', dz), 2.))); s_ = n.mul(n.ramp(r, .024, .014), front); eb = s_ if eb is None else n.m('MAXIMUM', eb, s_)
            shut = o['eyes'] == 'closed' or (o['eyes'] == 'wink' and i == 1) or (o['eyes'] == 'half')
            if shut:
                zo = .004 if o['eyes'] == 'half' else -.030; q = n.m('SQRT', n.m('ADD', n.m('POWER', n.m('ABSOLUTE', n.m('DIVIDE', dx, .034)), 2.), n.m('POWER', n.m('ABSOLUTE', n.m('DIVIDE', dz, .024)), 2.))); a = n.mul(n.ramp(q, 1.06, .92), front, n.ramp(dz, zo - .002, zo + .001)); lid = a if lid is None else n.m('MAXIMUM', lid, a)
                cv = n.m('ADD', dz, n.m('SUBTRACT', .009 if zo < 0 else -zo, n.m('MULTIPLY', n.m('MULTIPLY', dx, dx), 11. if zo < 0 else -4.))); b = n.mul(n.ramp(n.m('ABSOLUTE', cv), .0030, .0014), n.ramp(n.m('ABSOLUTE', dx), .029, .024), front); lash = b if lash is None else n.m('MAXIMUM', lash, b)
        eyeball = n.mul(eb, n.ramp(sa, .52, .30)) if not orm else n.ramp(EYE, .3, .6)
        if lid is not None:
            t = np.array(l3((sk[0] if sk else (205, 150, 122)))) * .86; c = n.mix(lid, c, tuple(t)); c = n.mix(lash, c, (.012, .006, .004)); eyeball = n.mul(eyeball, n.inv(lid)); skin = n.m('MAXIMUM', skin, lid)
        elif not orm: c = n.mix(eyeball, c, n.mix(1., c, (1.2, 1.2, 1.22), 'MULTIPLY'))
        if o['blush']: q = n.mul(skin, n.ramp(wh, .5, .8), n.ramp(Y, -.05, -.09), n.ramp(n.m('ABSOLUTE', n.m('SUBTRACT', Z, ez - .055)), .05, .01)); c = n.mix(n.m('MULTIPLY', q, o['blush']), c, n.mix(1., c, (1.25, .45, .42), 'MULTIPLY'))
        p = n.new('BsdfPrincipled'); n.put(p.inputs['Base Color'], c); skn = n.mul(skin, n.inv(slv)) if o['sleeves'] else skin
        ro = n.m('ADD', n.m('MULTIPLY', skn, .455), n.m('MULTIPLY', n.inv(skn), .76)); ro = n.m('SUBTRACT', ro, n.m('MULTIPLY', hair, .34)); ro = n.m('SUBTRACT', ro, n.m('MULTIPLY', eyeball, .35), clamp=True)
        if cloth_s.get('rough') is not None: ro = n.m('ADD', n.m('MULTIPLY', ro, n.inv(shirt)), n.m('MULTIPLY', shirt, cloth_s['rough']))
        n.put(p.inputs['Roughness'], ro); n.put(p.inputs['Specular IOR Level'], n.m('ADD', n.m('MULTIPLY', skn, .12), .34)); p.subsurface_method = 'RANDOM_WALK'; n.put(p.inputs['Subsurface Weight'], n.m('MULTIPLY', skn, .5)); p.inputs['Subsurface Radius'].default_value = (1., .36, .2); p.inputs['Subsurface Scale'].default_value = .011
        if cloth_s.get('metal') is not None: n.put(p.inputs['Metallic'], n.mul(shirt, cloth_s['metal']))
        cl = n.mul(n.inv(skn), n.inv(wh)); n.put(p.inputs['Sheen Weight'], n.m('MULTIPLY', cl, .13)); p.inputs['Sheen Roughness'].default_value = .42; n.put(p.inputs['Coat Weight'], n.m('MULTIPLY', eyeball, .9)); p.inputs['Coat Roughness'].default_value = .06
        nr = None
        if nimg: ti = n.new('TexImage', image=nimg); nimg.colorspace_settings.name = 'Non-Color'; nm = n.new('NormalMap'); nm.inputs['Strength'].default_value = 1.1; n.put(nm.inputs['Color'], ti.outputs[0]); nr = nm.outputs[0]
        kn = cloth_s.get('knit', 1500.); amp = cloth_s.get('amp', .5); wv = lambda s_, f: n.m('SINE', n.m('MULTIPLY', s_, f)); knit = n.mul(n.m('ADD', wv(X, kn), wv(Y, kn)), wv(Z, kn), n.m('MAXIMUM', shirt, slv) if o['sleeves'] else shirt, amp); pore = n.mul(n.m('SUBTRACT', n.noise(rest, 420., 3), .5), skn, 1.1)
        bp = n.new('Bump'); bp.inputs['Strength'].default_value = .24; bp.inputs['Distance'].default_value = cloth_s.get('dist', .0016); n.put(bp.inputs['Height'], n.m('ADD', knit, pore))
        if nr is not None: n.put(bp.inputs['Normal'], nr)
        n.put(p.inputs['Normal'], bp.outputs[0]); ot = n.new('OutputMaterial'); n.t.links.new(p.outputs[0], ot.inputs[0])
    def _outfit(F, n, X, Y, Z, rest, L, shirt):
        """colour of the upper body in rest space (figure height 1): returns (colour socket or None, surface hints)"""
        o = F.o; q = o['outfit']; k = q.get('kind'); a = hx(o['shirt']) if o['shirt'] else None; ax = n.m('ABSOLUTE', X); front = n.ramp(Y, .012, .0)
        if not k and a is None: return None, {}
        if not k: c = n.mix(0., a, a); return n.mix(n.ramp(n.noise(rest, 9., 3), .35, .7), c, tuple(v * .82 for v in a)), {}
        a = a or (.03, .03, .035); b = hx(q.get('c2', '#e2232a')); d = hx(q.get('c3', '#f4f0e8')); hem = HEM.get(F.key, .355)
        if k == 'panel':    # darts shirt: side panels, shoulder yoke, thin piping, a pattern low on the body
            c = n.mix(n.ramp(ax, .098, .101), a, b); yo = n.m('SUBTRACT', Z, n.m('MULTIPLY', ax, -.35)); c = n.mix(n.ramp(yo, .640, .643), c, b); c = n.mix(n.ramp(ax, .150, .153), c, b)
            pt = q.get('pat')
            if pt == 'chev': v = n.m('FRACT', n.m('MULTIPLY', n.m('ADD', Z, n.m('MULTIPLY', ax, .9)), 26.)); c = n.mix(n.mul(n.ramp(v, .5, .52), n.ramp(Z, .50, .40), n.ramp(ax, .098, .096), .85), c, b)
            if pt == 'flame': v = n.m('ADD', Z, n.m('MULTIPLY', n.noise(n.scale(rest, (26, 26, 7)), 1., 2), -.16)); c = n.mix(n.ramp(v, .372, .366), c, n.mix(n.ramp(v, .35, .32), b, d))
            if pt == 'bolt': v = n.m('ADD', Z, n.m('MULTIPLY', n.m('PINGPONG', n.m('ADD', X, 1.), .035), 1.6)); w = n.m('FRACT', n.m('MULTIPLY', v, 8.)); c = n.mix(n.mul(n.ramp(w, .66, .68), n.ramp(ax, .098, .096)), c, d); c = n.mix(n.mul(n.band(w, .56, .66, .01), n.ramp(ax, .098, .096)), c, b)
            if pt == 'diag': w = n.m('ADD', Z, n.m('MULTIPLY', X, .9)); c = n.mix(n.band(w, .41, .47, .001), c, b); c = n.mix(n.band(w, .48, .495, .001), c, d)
            if pt == 'half': c = n.mix(n.mul(n.ramp(X, -.001, .001), n.ramp(yo, .634, .632)), c, b)
            return c, {}
        if k == 'stripes': v = n.m('FRACT', n.m('MULTIPLY', Z, q.get('n', 17.))); return n.mix(n.ramp(v, .5, .52), a, b), {}
        if k == 'vstripes': v = n.m('FRACT', n.m('MULTIPLY', X, q.get('n', 30.))); return n.mix(n.ramp(v, .5, .53), a, b), {}
        if k == 'hivis':
            c = n.mix(n.ramp(n.noise(rest, 7., 4), .4, .75), a, tuple(v * .75 for v in a)); bd = n.m('MAXIMUM', n.band(Z, .425, .452, .001), n.band(n.m('ABSOLUTE', n.m('SUBTRACT', ax, .062)), 0, .013, .001)); c = n.mix(bd, c, (.62, .64, .66)); c = n.mix(n.mul(n.band(ax, 0, .003, .0005), front), c, (.05, .05, .05)); return c, dict(rough=n.m('SUBTRACT', .8, n.m('MULTIPLY', bd, .5)))
        if k == 'floral':
            vo = n.new('TexVoronoi', feature='F1'); n.put(vo.inputs['Vector'], rest); vo.inputs['Scale'].default_value = q.get('n', 13.); ps = n.new('VectorMath', operation='SUBTRACT'); sv = n.scale(rest, q.get('n', 13.)); n.put(ps.inputs[0], sv); po = n.scale(vo.outputs['Position'], q.get('n', 13.)); n.put(ps.inputs[1], po); se = n.new('SeparateXYZ'); n.put(se.inputs[0], ps.outputs[0]); an = n.m('ARCTAN2', se.outputs[2], se.outputs[0]); dist = vo.outputs['Distance']
            pet = n.m('ADD', dist, n.m('MULTIPLY', n.m('ABSOLUTE', n.m('SINE', n.m('MULTIPLY', an, 2.5))), .16)); vo2 = n.new('TexVoronoi', feature='DISTANCE_TO_EDGE'); n.put(vo2.inputs['Vector'], rest); vo2.inputs['Scale'].default_value = q.get('n', 13.) * 1.7; leaf = n.ramp(n.noise(n.scale(rest, (22, 22, 60)), 1., 2), .56, .58); c = n.mix(leaf, a, d); c = n.mix(n.ramp(pet, .50, .47), c, b); c = n.mix(n.ramp(pet, .30, .24), c, tuple(min(1, v * 1.7 + .05) for v in b)); c = n.mix(n.ramp(dist, .12, .10), c, (.9, .62, .08)); return c, {}
        if k == 'check': v = n.m('FRACT', n.m('MULTIPLY', X, 24.)); w = n.m('FRACT', n.m('MULTIPLY', Z, 24.)); c = n.mix(n.m('MULTIPLY', n.ramp(v, .5, .53), .62), a, b); c = n.mix(n.m('MULTIPLY', n.ramp(w, .5, .53), .62), c, b); c = n.mix(n.m('MULTIPLY', n.m('MAXIMUM', n.band(v, .22, .28, .01), n.band(w, .22, .28, .01)), .5), c, d); return c, dict(knit=900.)
        if k in ('waistcoat', 'suit', 'tux', 'blazer'):
            vv = n.m('SUBTRACT', Z, n.m('MULTIPLY', ax, {'waistcoat': 1.9, 'suit': 2.6, 'tux': 2.6, 'blazer': 2.6}[k])); v0 = {'waistcoat': .495, 'suit': .47, 'tux': .46, 'blazer': .45}[k]; op = n.mul(n.ramp(vv, v0, v0 + .003), front); c = n.mix(n.ramp(n.noise(rest, 12., 3), .4, .7), a, tuple(v * .8 for v in a))
            if k == 'waistcoat': c = n.mix(n.ramp(ax, .118, .121), c, d)
            else: lp = n.mul(n.band(vv, v0 - .035, v0, .001), front); c = n.mix(n.m('MULTIPLY', lp, .55), c, b if k == 'tux' else tuple(min(1, v * 1.9 + .01) for v in a))
            c = n.mix(op, c, d); 
            if q.get('tie'): ty = n.mul(n.ramp(ax, n.m('ADD', .007, n.m('MULTIPLY', n.m('SUBTRACT', .66, Z), .07)), .0) if False else n.ramp(ax, .0135, .012), op, n.ramp(Z, .655, .650)); c = n.mix(ty, c, hx(q['tie']))
            for bz in (.40, .43, .46): r = n.m('SQRT', n.m('ADD', n.m('POWER', ax, 2.), n.m('POWER', n.m('ABSOLUTE', n.m('SUBTRACT', Z, bz)), 2.))); c = n.mix(n.mul(n.ramp(r, .0045, .0038), front, n.inv(op)), c, hx(q.get('btn', '#b8863b')))
            return c, dict(rough=.62, amp=.2)
        if k == 'sequin':
            vo = n.new('TexVoronoi'); n.put(vo.inputs['Vector'], rest); vo.inputs['Scale'].default_value = q.get('n', 150.); hsv = n.new('SeparateColor'); n.put(hsv.inputs[0], vo.outputs['Color']); r = hsv.outputs[0]; c = n.mix(n.ramp(r, .2, .9), tuple(v * .45 for v in a), tuple(min(1, v * 1.8) for v in a))
            if q.get('zig'): v = n.m('ADD', Z, n.m('MULTIPLY', n.m('PINGPONG', n.m('ADD', X, 1.), .04), 1.4)); w = n.m('FRACT', n.m('MULTIPLY', v, 7.)); c = n.mix(n.ramp(w, .55, .57), c, n.mix(n.ramp(r, .2, .9), tuple(v * .5 for v in b), b))
            return c, dict(rough=n.m('ADD', .10, n.m('MULTIPLY', hsv.outputs[1], .45)), metal=.85, amp=0.)
        if k == 'knit':
            zz = n.m('ADD', Z, n.m('MULTIPLY', n.m('PINGPONG', n.m('ADD', X, 1.), .014), 1.)); w = n.m('FRACT', n.m('MULTIPLY', zz, 14.)); c = n.mix(n.ramp(w, .62, .66), a, b); w2 = n.m('FRACT', n.m('MULTIPLY', zz, 14.)); c = n.mix(n.band(w2, .28, .36, .02), c, d); return c, dict(knit=420., amp=1.4, dist=.004)
        if k == 'cable': return n.mix(n.ramp(n.noise(rest, 8., 3), .35, .7), a, tuple(v * .75 for v in a)), dict(knit=330., amp=1.6, dist=.005)
        if k == 'jacket':    # open jacket over a tee
            op = n.mul(n.ramp(ax, .040, .036), front, n.ramp(Z, .67, .66)); c = n.mix(n.ramp(n.noise(rest, 10., 4), .4, .7), a, tuple(v * .7 for v in a)); c = n.mix(n.mul(n.band(ax, .036, .042, .0008), front), c, d); return n.mix(op, c, b), dict(rough=q.get('rough', .6), amp=.3)
        if k == 'apron': f_ = n.mul(n.ramp(ax, .085, .083), front, n.ramp(Z, .60, .598)); st = n.ramp(n.m('FRACT', n.m('MULTIPLY', X, 34.)), .8, .84); return n.mix(f_, a, n.mix(n.m('MULTIPLY', st, q.get('st', 1.)), b, d)), {}
        if k == 'overalls': f_ = n.m('MAXIMUM', n.mul(n.ramp(ax, .066, .064), front, n.ramp(Z, .565, .563)), n.m('MAXIMUM', n.ramp(Z, .455, .452), n.mul(n.band(ax, .045, .062, .001), n.ramp(Z, .55, .56)))); return n.mix(f_, a, n.mix(n.ramp(n.noise(rest, 16., 5), .4, .7), b, tuple(v * .6 for v in b))), dict(knit=1100.)
        if k == 'life': f_ = n.mul(n.ramp(ax, .112, .110), n.ramp(Z, .635, .633)); st = n.m('MAXIMUM', n.band(Z, .43, .442, .001), n.band(Z, .52, .532, .001)); c = n.mix(st, b, (.02, .02, .02)); c = n.mix(n.mul(n.band(ax, 0, .004, .0006), front), c, (.02, .02, .02)); return n.mix(f_, a, c), dict(rough=.7)
        if k == 'mud': c = n.mix(n.ramp(n.m('FRACT', n.m('MULTIPLY', Z, q.get('n', 13.))), .5, .52), a, b); return n.mix(n.ramp(n.noise(rest, 14., 6, .7), .52, .60), c, (.09, .05, .025)), {}
        if k == 'cow': return n.mix(n.ramp(n.noise(rest, 9., 1), .52, .54), a, b), dict(knit=700.)
        if k == 'jersey': c = n.mix(n.band(Z, .47, .56, .001), a, b); return n.mix(n.m('MAXIMUM', n.band(Z, .458, .466, .0008), n.band(Z, .564, .572, .0008)), c, d), {}
        return n.mix(0., a, a), {}

CROWD = ['tmatt', 'taroha', 'tgraham', 'ttane', 'tpriya', 'tshazza', 'tdave', 'tgaz', 'ttama', 'tbigmal', 'tpete', 'tbenrobb', 'thaupai', 'tkayden', 'tjonny', 'thone', 'tblair', 'tpita', 'tscott', 'trangi', 'tjosh', 'tcody', 'tkane', 'tfallon', 'tmaree']
CC = ['#5a1a1f', '#1f3a5c', '#24482f', '#7a5a1f', '#3a3440', '#8c3b1f', '#1d4a52', '#6a6a6e', '#a8a294', '#26262c', '#4a2a50', '#2f5a3a']

MOODS = dict(cheer=('roar', 'laugh', 'grin'), one=('grin', 'laugh'), clap=('happy', 'grin'), shock=('surprise', 'cringe'), drink=('happy',), fold=('smirk',))
def crowd_pose(F, kind, r):
    j = lambda a: r.uniform(-a, a); F.stance(.02)
    if kind == 'cheer':
        for s in 'LR': F.arm(s, .26 + j(.06), .48 + j(.08), .10 + j(.08), elbow=(1, .1, .1), axis=(-1, 0, .2), curl=FIST if r.random() < .6 else OPEN)
    elif kind == 'one':
        F.arm('R', .22 + j(.05), .52 + j(.05), .12, elbow=(1, .1, .1), curl=FIST); F.arm('L', .16, -.18 + j(.05), .26, elbow=(.8, -.6, -.4), axis=(0, 1, 0), curl=MUG)
    elif kind == 'drink': F.arm('R', .15, -.10 + j(.06), .28, elbow=(.8, -.6, -.4), axis=(0, 1, 0), curl=MUG); F.arm('L', .22, -.42, .1)
    elif kind == 'clap':
        for s in 'LR': F.arm(s, .035, .0 + j(.05), .30, elbow=(1, -.5, 0), axis=(0, 1, .2), curl=FLAT)
    elif kind == 'fold': F.fold()
    elif kind == 'shock':
        for s in 'LR': F.arm(s, .20, .30, .02, elbow=(1, .3, .2), fwd=(-.4, .9, 0), curl=SOFT)
    else:
        for s in 'LR': F.arm(s, .24 + j(.03), -.46, .06 + j(.05), elbow=(.5, -.2, -1))
    F.look(j(16), j(6), j(6)); return F

def aimthrow(F, x=.20, z=.175, f=.45):
    """the throwing hand out in front of the eye line, never over the face"""
    return F.arm('R', x, z, f, elbow=(.35, -.95, .35), fwd=(-.05, .85, .5), axis=(-.2, .3, -1), curl=PINCH)
Fig.aimthrow = aimthrow
def fold(F):
    F.arm('L', -.05, -.20, .235, elbow=(1, -.75, .0), fwd=(-1, .25, -.25), axis=(.1, 1, .1), curl=GRIP); F.arm('R', -.07, -.125, .275, elbow=(1, -.75, .0), fwd=(-1, .30, -.45), axis=(.1, 1, .1), curl=SOFT); return F
Fig.fold = fold

def person(key, x, y, yaw=0, kind='stand', r=None, seat=None, z=0, **k):
    """quick background person"""
    r = r or random.Random(hash((key, round(x, 2), round(y, 2))) & 0xffff); k.setdefault('shirt', r.choice(CC)); k.setdefault('face', (r.choice(MOODS[kind]) if kind in MOODS and CARD.get('near', True) else None)); F = Fig(key, x, y, yaw, z=z, main=False, **k); crowd_pose(F, kind, r)
    if seat: F.sit(seat)
    else: F.settle()
    return F

def bake_mesh(F):
    """posed copy as one plain mesh (attributes kept, so the shader still works)"""
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); out = []
    for o in F.meshes: me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(Matrix.Translation((-F.root.location.x, -F.root.location.y, 0)) @ o.matrix_world); out.append(me)
    return out

def crowd(spots, kinds=('cheer', 'one', 'clap', 'stand'), variants=12, seed=5, keys=None, hats=None):
    """spots: [(x, y, z, yaw)]; a dozen posed, dressed variants instanced over them"""
    r = random.Random(seed); keys = keys or r.sample(CROWD, min(variants, len(CROWD))); V = []
    for i in range(variants):
        F = Fig(keys[i % len(keys)], 0, 0, 0, main=False, shirt=r.choice(CC)); crowd_pose(F, kinds[i % len(kinds)], r); F.settle(); V.append(bake_mesh(F))
        for o in F.meshes + [F.arm_, F.root]: bpy.data.objects.remove(o)
    last = -1
    for x, y, z, yaw in spots:
        i = r.randrange(variants); i = (i + 1) % variants if i == last else i; last = i; s = r.uniform(.94, 1.05)
        for me in V[i]: o = bpy.data.objects.new('c', me); bpy.context.scene.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = (0, 0, math.radians(yaw + r.uniform(-14, 14))); o.scale = (s,) * 3
