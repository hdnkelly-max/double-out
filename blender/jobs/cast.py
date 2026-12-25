"""TOPS cast stills (look-cast, 24 Dec 2026): every player photographed in ONE studio, Cycles, transparent film.
  python jobs/cast.py keys=hayden,tdavid [kinds=bust,hero,win,face] [samples=192] [w=0] [chars=<dir>] [shirts=auto|0|1] [exr=0]
  chars= a folder with <key>.glb files that win over $SITE/assets/chars (relative to the repo root: chars=s4/look/chars re-runs the range on the improved models)
  w=    longest side in px for a preview (0 = the shipped size)
Out: $OUT/<key>_<kind>.webp, <key>_<kind>_shadow.webp (contact shadow, same frame, half size), <key>_<kind>_shirt.webp (player models: linear grey shirt + mask in alpha).
The render is scene-linear; the grade (one filmic curve, CURVE below) is applied here in numpy so tc/look/10cast.js can recolour a shirt through the same curve."""
import bpy, os, sys, math, time, json, subprocess
import numpy as np
from mathutils import Vector, Quaternion, Matrix, Euler
from PIL import Image

A = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a)
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, os.path.join(REPO, 'blender/lib')); import castshirt
OUT = os.environ.get('OUT', '/tmp/cast/out'); SITE = os.environ.get('SITE', '/tmp/cast/site'); os.makedirs(OUT, exist_ok=True)
SAMPLES = int(A.get('samples', 512)); PREV = int(A.get('w', 0)); KINDS = A.get('kinds', 'bust,hero,win,face').split(',')
CH = A.get('chars', ''); CH = os.path.join(REPO, CH) if CH and not os.path.isabs(CH) else CH

ALL = ['hayden', 'tdavid', 'tlee', 'tgene', 'tmatt', 'taroha', 'tgraham', 'ttane', 'tpriya', 'tshazza', 'tdave', 'tgaz', 'ttama', 'tbigmal', 'tpete', 'tbenrobb', 'thaupai', 'tkayden',
       'tjonny', 'thone', 'tblair', 'tpita', 'tscott', 'trangi', 'tjosh', 'tcody', 'tkane', 'tfallon', 'tmaree']
KEYS = ALL if A.get('keys', 'all') == 'all' else A['keys'].split(',')
PLAYERS = {'hayden', 'tmatt', 'taroha', 'tgraham', 'ttane', 'tpriya', 'tdavid', 'tlee', 'tgene'}   # models a person can be: these get a shirt pass
MATES = {'hayden', 'tdavid', 'tlee', 'tgene'}      # the rebuilt figures: only these wear a plain shirt that takes a colour; the others' shirts are designed and stay as in the match
SIZE = dict(bust=(1080, 1080), hero=(1080, 1620), win=(1080, 1620), roar=(1080, 1620), gut=(1080, 1620), face=(384, 384)); QUAL = dict(bust=90, hero=90, win=90, roar=90, gut=90, face=90); FULL = ('hero', 'win', 'roar', 'gut'); MOOD = dict(win='grin', roar='roar', gut='gut')
HGT = dict(tbenrobb=1.8156, thaupai=1.7622, tjonny=1.7444, thone=1.8512, tblair=1.7088, tpita=1.7266, trangi=1.6554, tjosh=1.8868, tcody=1.7978, tkane=1.7088, tfallon=1.6910, tmaree=1.6376)   # TRH in game4.js
HANDK = dict(tdavid=.92, tlee=.91, tgene=.93, tmatt=.91, taroha=.97, tgraham=.91, ttane=.91, tpriya=.96, tshazza=.91, tdave=.91, tgaz=.91, ttama=.91, tbigmal=.92, tpete=.91, tbenrobb=.92, thaupai=.91,
             tkayden=.91, tjonny=.91, thone=.91, tpita=.91, tscott=.93, tjosh=.91, tcody=.91, tkane=.91, tblair=.99, trangi=.91, tfallon=.91, tmaree=.92)   # tc/s4charcons.js
HEADK = dict(tdavid=.94)   # tc/s4davidfix.js
# shirt colour multipliers on the generated grey polo (sRGB, as castgTint): CASTG in game4.js with tc/s4charcons.js merged over it
SHIRT = dict(tmatt=(.36, .44, .62), taroha=(.28, .52, .52), tgraham=(.62, .3, .34), ttane=(.85, .42, .2), tpriya=(.4, .34, .62), tshazza=(1, .62, .8), tbigmal=(.35, .35, .4), tpete=(.7, 1, .95),
             tbenrobb=(.3, .38, .6), thaupai=(.38, .78, .78), tkayden=(.28, .28, .3), tjonny=(1, .84, .36), thone=(.86, .66, .46), tpita=(1, .4, .4), tscott=(.4, .46, .55), tjosh=(.36, .56, 1),
             tcody=(.72, .74, .42), tkane=(.42, .55, .7), tblair=(1, .55, .5), trangi=(.9, .45, .75), tfallon=(.62, .8, 1), tmaree=(.55, .85, .6))
# designed darts shirts for the rivals (the six player models and the mates keep a clean shirt with tonal panels, because the player recolours it): body, second, trim, pattern, chest name
KIT = dict(tshazza=('#c9486f', '#17171b', '#f4f0e8', 'sides', 'RED DRAGON'), tdave=('#2b2d33', '#d4622a', '#f4f0e8', 'hoops', 'SHANK & SONS'), tgaz=('#1d5a33', '#f2c14e', '#f4f0e8', 'yoke', 'GOLDEN FRY'),
           ttama=('#6a1324', '#141416', '#d9a441', 'chevron', 'BULL\u2019S'), tbigmal=('#1b1c20', '#8a3a14', '#f2c14e', 'chevron', 'GOLDEN FRY'), tpete=('#3f8f86', '#1b3436', '#e6ebe8', 'sides', 'POSSUM PANEL & PAINT'),
           tbenrobb=('#1c2f66', '#3f7fd0', '#f4f0e8', 'diag', 'WINMAU'), thaupai=('#1e6f72', '#101417', '#8fe0d2', 'chevron', 'SHOT'), tkayden=('#17171b', '#5b2a86', '#f5d11c', 'diag', 'TARGET'),
           tjonny=('#c98f1e', '#17171b', '#f4f0e8', 'yoke', 'TARGET'), thone=('#6d4527', '#e2c48c', '#1b1512', 'hoops', 'UNICORN'), tblair=('#b83a34', '#f0ebe2', '#1b1b1f', 'split', 'RED DRAGON'),
           tpita=('#a8232c', '#141416', '#f4f0e8', 'sides', 'SHOT'), tscott=('#38465c', '#a9c4dc', '#f4f0e8', 'yoke', 'HARROWS'), tjosh=('#2350b8', '#0e1a3a', '#f4f0e8', 'chevron', 'WINMAU'),
           tcody=('#5c6130', '#17181a', '#e7dfb8', 'diag', 'HARROWS'), tkane=('#3b6187', '#eef0f2', '#14264a', 'hoops', 'UNICORN'), trangi=('#8e2c67', '#1a1520', '#f0b8d8', 'split', 'LOOSE SCREW DARTS'),
           tfallon=('#3f77c4', '#f4f0e8', '#12244a', 'sides', 'UNICORN'), tmaree=('#2c6b48', '#f1e6cf', '#c89b3c', 'yoke', 'HOKEY POKEY HOT TUBS'))
HEROPOSE = dict(tlee='hip', tbigmal='hip', tshazza='hip', tpita='hip', tfallon='hip', tkayden='show', tjonny='show', tcody='show', tdave='show', tblair='hip', tmatt='show', tjosh='show', tgaz='hip', tmaree='hip', tdavid='show')
# pupils in the front ortho plate (960 px, camera centre .80 H, width .42 H): measured by eye, 24 Dec
EYES = dict(hayden=(378, 452, 588, 452), taroha=(342, 358, 513, 358), tbenrobb=(382, 405, 580, 403), tbigmal=(378, 352, 592, 350), tblair=(383, 446, 575, 448), tcody=(388, 412, 583, 410), tdave=(378, 412, 580, 412),
            tdavid=(362, 455, 592, 437), tfallon=(385, 368, 577, 367), tgaz=(370, 328, 595, 328), tgene=(375, 435, 580, 428), tgraham=(390, 317, 580, 317), thaupai=(387, 373, 583, 373), thone=(380, 402, 590, 402),
            tjonny=(385, 367, 580, 367), tjosh=(390, 387, 575, 385), tkane=(397, 345, 583, 340), tkayden=(398, 395, 578, 393), tlee=(315, 481, 518, 484), tmaree=(390, 360, 575, 355), tmatt=(374, 421, 575, 421),
            tpete=(382, 358, 585, 357), tpita=(382, 337, 578, 335), tpriya=(382, 360, 577, 359), trangi=(387, 353, 578, 353), tscott=(380, 352, 590, 351), tshazza=(370, 432, 575, 430), ttama=(375, 410, 590, 412), ttane=(372, 388, 582, 388))
# skin correction: (target sRGB mid tone, how far the chroma moves to it, gain). Only for exports whose skin came out blown or orange; everyone else is left as made
SKIN = dict(tmatt=((222, 166, 138), .85, .80), taroha=((196, 134, 98), .7, .80), tgraham=((218, 160, 132), .75, .80), tpriya=((198, 140, 106), .7, .84), tdave=((190, 122, 88), .75, 1.12), ttama=((128, 80, 58), .7, 1.10),
            tgaz=((222, 150, 118), .35, .95), hayden=((214, 160, 132), .35, 1.04), tdavid=((212, 160, 134), .25, 1.10), tgene=((214, 164, 142), .7, 1.05))
WINPOSE = dict(tdavid='both', tgene='pump', tlee='pump', hayden='pump', tgaz='both', tbigmal='both', tshazza='pump', tmatt='both', taroha='both', tpita='both', tpete='both', tkayden='pump', thone='pump', tfallon='both', tmaree='both', tgraham='pump')


HAIR = dict(tdavid=1.7)      # silver hair that the studio light turned dark


def lin(c): c = np.asarray(c, float) / 255.; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


# ---------- grade: one filmic curve per channel on scene-linear (Hable-type shoulder, near-black toe); tc/look/10cast.js carries the same numbers
LMAX = 1.6      # the grey shirt light is stored as (light / LMAX) ^ 1/2.2
CURVE = dict(ex=1.0, A=.22, B=.30, C=.10, D=.20, E=.012, F=.30, W=5.0)


def curve(x):
    c = CURVE; f = lambda v: ((v * (c['A'] * v + c['C'] * c['B']) + c['D'] * c['E']) / (v * (c['A'] * v + c['B']) + c['D'] * c['F'])) - c['E'] / c['F']
    y = np.clip(f(np.maximum(x, 0) * c['ex'] * 2.0) / f(c['W'] * 2.0), 0, 1)
    return np.where(y <= .0031308, y * 12.92, 1.055 * y ** (1 / 2.4) - .055)


# ---------- figure ----------
class Fig: pass


def upscale(img):
    """basecolour at twice the size with a light unsharp: the 512 px cast holds up at bust size"""
    w, h = img.size
    a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a); a = (np.clip(a.reshape(h, w, 4)[:, :, :3], 0, 1) * 255).astype(np.uint8)
    from PIL import ImageFilter
    p = Image.fromarray(a)
    if w <= 1024: p = p.resize((w * 2, h * 2), Image.LANCZOS)
    r = 2.2 if w <= 512 else 1.8
    p = p.filter(ImageFilter.UnsharpMask(radius=r, percent=85 if w <= 512 else 60, threshold=1))
    b = np.asarray(p).astype(np.float32) / 255.; H, W = b.shape[:2]; out = np.ones((H, W, 4), np.float32); out[:, :, :3] = b
    n = bpy.data.images.new(img.name + '_x2', W, H, alpha=False); n.colorspace_settings.name = 'sRGB'; n.pixels.foreach_set(out.ravel()); n.update(); n.pack(); return n


def extras(f):
    """the rebuilt figures (s4/look/chars) carry their own roughness/eye picture and skin mask; the importer drops the ones no socket uses, so read them from the file"""
    import json, struct, tempfile
    d = open(f, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); B = 28 + n; o = {}
    for i in J.get('images', []):
        if i.get('name') in ('orm', 'mask') and 'bufferView' in i:
            v = J['bufferViews'][i['bufferView']]; a = v.get('byteOffset', 0); t = os.path.join(tempfile.mkdtemp(), i['name'] + ('.webp' if 'webp' in i['mimeType'] else '.jpg')); open(t, 'wb').write(d[B + a:B + a + v['byteLength']])
            im = bpy.data.images.load(t); im.colorspace_settings.name = 'Non-Color'; im.pack(); o[i['name']] = im
    return o if len(o) == 2 else None


def load(key, fresh=True, file=None):
    """fresh=False adds the figure to the open scene (sets with several people: import cast; F = cast.load(k, False); cast.pose(F, 'hero'))"""
    import bmesh
    if fresh: bpy.ops.wm.read_factory_settings(use_empty=True)
    had = set(bpy.data.objects)
    f = file or next(p for p in ([os.path.join(CH, key + '.glb')] if CH else []) + [os.path.join(SITE, 'assets/chars', key + '.glb')] if os.path.exists(p))
    bpy.ops.import_scene.gltf(filepath=f, bone_heuristic='BLENDER'); print('CAST', key, f, flush=True)
    for o in list(bpy.data.objects):
        if o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
    F = Fig(); F.key = key; new_ = [o for o in bpy.data.objects if o not in had]; F.arm = [o for o in new_ if o.type == 'ARMATURE'][0]; F.meshes = [o for o in new_ if o.type == 'MESH']
    for o in F.meshes:      # a set face (blender/lib/castface.py): the eyelid shells are not used
        ix = [i for i, m in enumerate(o.data.materials) if m and m.name.split('.')[0].endswith('_lids')]
        if ix: b_ = bmesh.new(); b_.from_mesh(o.data); bmesh.ops.delete(b_, geom=[q for q in b_.faces if q.material_index in ix], context='FACES'); b_.to_mesh(o.data); b_.free()
    F.arm.animation_data_clear(); F.final = extras(f); print('MODEL', key, 'rebuilt, worn as made' if F.final else 'first export, dressed here', flush=True)
    for pb in F.arm.pose.bones: pb.rotation_mode = 'QUATERNION'; pb.matrix_basis = Matrix()
    F.B = {b.name.split(':')[-1]: b for b in F.arm.pose.bones}
    bpy.context.view_layer.update()
    for o in F.meshes:      # the export splits vertices along UV seams: weld them (UVs live on the corners) so smoothing leaves no pinholes
        b = bmesh.new(); b.from_mesh(o.data); hh = max(o.dimensions); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4 * hh / max(o.matrix_world.to_scale()))
        co = {}; cracks = 0      # proof: no two open edges may lie on top of each other (that is what a crack is before it opens)
        for e in b.edges:
            if e.is_boundary: k = tuple(sorted(tuple(round(x / (2e-4 * hh)) for x in v.co) for v in e.verts)); cracks += k in co; co[k] = 1
        print('WELD open edges', len(co), 'coincident', cracks, flush=True); F.crack = cracks; b.to_mesh(o.data); b.free()
        if o.data.has_custom_normals: o.data.attributes.remove(o.data.attributes['custom_normal']) if 'custom_normal' in o.data.attributes else None
        # one level of smoothing on the rest mesh itself, so rest coordinates (shirt lines, names) sit exactly on the smooth surface
        if not cracks:
            for m in list(o.modifiers): m.show_viewport = False
            sd = o.modifiers.new('round', 'SUBSURF'); sd.levels = 1; sd.boundary_smooth = 'PRESERVE_CORNERS'; o.modifiers.move(len(o.modifiers) - 1, 0); dg0 = bpy.context.evaluated_depsgraph_get(); dg0.update()
            nm_ = bpy.data.meshes.new_from_object(o.evaluated_get(dg0), preserve_all_data_layers=True, depsgraph=dg0); o.modifiers.remove(sd); o.data = nm_
            for m in o.modifiers: m.show_viewport = True
    bpy.context.view_layer.update()
    P = [(o.matrix_world @ v.co) for o in F.meshes for v in o.data.vertices]; z0 = min(p.z for p in P); H = max(p.z for p in P) - z0; cx = (min(p.x for p in P) + max(p.x for p in P)) / 2
    F.H = H; F.z0 = z0; F.cx = cx
    F.S = 1.78 / H * (1 + (HGT.get(key, 1.78) / 1.78 - 1) * .5)      # the casting heights, halved: one range on one shelf
    root = bpy.data.objects.new('root', None); bpy.context.scene.collection.objects.link(root)
    tops = [o for o in new_ if o.parent is None and o is not root]
    for o in tops: o.parent = root
    root.scale = (F.S,) * 3; F.root = root
    # per-vertex data for the shader
    for o in F.meshes:
        me = o.data; n = len(me.vertices); rest = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', rest); M = np.array(o.matrix_world)   # still the rest matrix (before root scale updates)
        r = rest.reshape(n, 3) @ M[:3, :3].T + M[:3, 3]; r = (r - np.array([cx, 0, z0])) / H
        at = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', r.astype(np.float32).ravel())
        names = {g.index: g.name.split(':')[-1] for g in o.vertex_groups}; wh = np.zeros(n, np.float32); ws = np.zeros(n, np.float32); wa = np.zeros(n, np.float32)
        for i, v in enumerate(me.vertices):
            for g in v.groups:
                nm = names.get(g.group, '')
                if nm.startswith('Head'): wh[i] += g.weight
                elif nm.startswith(('Spine', 'LeftShoulder', 'RightShoulder', 'Hips', 'Neck')) or nm in ('LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftUpLeg', 'RightUpLeg'): ws[i] += g.weight
                if 'Arm' in nm or 'Hand' in nm: wa[i] += g.weight
        tq = r[(wa < .25) & (wh < .2) & (r[:, 2] > .50) & (r[:, 2] < .60)]; F.W = float(np.percentile(np.abs(tq[:, 0]), 97)) if len(tq) else .11; F.neck = float((F.arm.matrix_world @ F.B['Neck'].head).z / F.S if 0 else ((F.arm.matrix_world @ F.B['Neck'].head).z - z0) / H)
        for nm, w in (('whead', wh), ('wshirt', ws), ('warm', wa)): a = me.attributes.new(nm, 'FLOAT', 'POINT'); a.data.foreach_set('value', w)
        for p in me.polygons: p.use_smooth = True
    # eyes: the front plate pixel back to a surface point (rest), kept as polygon + barycentric so it follows the pose
    F.eyes = []; dg = bpy.context.evaluated_depsgraph_get(); bpy.context.view_layer.update(); dg.update()
    e = EYES.get(key)
    if e:
        for px, py in ((e[0], e[1]), (e[2], e[3])):
            x, z = (cx + (px - 480) / 960 * .42 * H) * F.S, (z0 + H * (.80 - (py - 480) / 960 * .42)) * F.S
            for o in F.meshes:
                Mi = o.matrix_world.inverted(); hit, loc, nor, fi = o.ray_cast(Mi @ Vector((x, -5, z)), (Mi.to_3x3() @ Vector((0, 1, 0))).normalized(), depsgraph=dg)
                if hit: F.eyes.append((o, fi, loc.copy())); break
    F.badge = []      # left chest badge: top left, top right, bottom left (as seen from the front), followed through the pose like the eyes
    if key in PLAYERS:
        hem = castshirt.hem(key); s_ = .44 * F.W; zc = hem + (F.neck - hem) * .70; x0_ = .28 * F.W
        for X_, Z_ in ((x0_, zc + s_ / 2), (x0_ + s_, zc + s_ / 2), (x0_, zc - s_ / 2)):
            for o in F.meshes:
                Mi = o.matrix_world.inverted(); hit, loc, nor, fi = o.ray_cast(Mi @ Vector((cx * F.S + X_ * H * F.S, -5, (z0 + Z_ * H) * F.S)), (Mi.to_3x3() @ Vector((0, 1, 0))).normalized(), depsgraph=dg)
                if hit: F.badge.append((o, fi, loc.copy())); break
    F.rest_eval = {o.name: [v.co.copy() for v in o.evaluated_get(dg).data.vertices] for o in F.meshes}
    F.headrest = (F.arm.matrix_world @ F.B['Head'].matrix).to_quaternion()
    F.restrot = {n: (F.arm.matrix_world @ F.B[n].matrix).to_quaternion() for n in ('LeftFoot', 'RightFoot')}
    hj = os.path.join(REPO, 's4/look/hands', key + '.json'); F.hands = json.load(open(hj))['hands'] if F.final and os.path.exists(hj) else None      # the modelled hands: finger shapes and dart seats (blender/lib/handpose.py)
    F.forerest = {s: (F.arm.matrix_world @ F.B[s + 'ForeArm'].matrix).to_quaternion() for s in ('Left', 'Right')}
    F.handrest = {s: (F.arm.matrix_world @ F.B[s + 'Hand'].matrix).to_quaternion() for s in ('Left', 'Right')}
    for s in ('LeftHand', 'RightHand'): F.B[s].scale = (1 if F.hands else HANDK.get(key, 1) * 1.10,) * 3
    F.B['Head'].scale = (HEADK.get(key, 1),) * 3
    e = EYES.get(key); F.eyez = .80 - ((e[1] + e[3]) / 2 - 480) / 960 * .42 if e else .82; material(F); return F


def material(F):
    key = F.key; F.mats = []
    cache = {}
    for o in F.meshes:
        for m in o.data.materials:
            if m in F.mats: continue
            if m.name.split('.')[0].endswith('_lids'): continue
            if m.name.split('.')[0].endswith('_mouth'): mouth(m, o.data); m['cast'] = 1; F.mats.append(m); continue
            nt = m.node_tree; pr = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
            src = pr.inputs['Base Color'].links[0].from_node
            while src.type != 'TEX_IMAGE': src = src.inputs[0].links[0].from_node if src.inputs[0].links else src.inputs[1].links[0].from_node
            im = src.image; nim = None
            for n in nt.nodes:
                if n.type == 'NORMAL_MAP' and n.inputs['Color'].links: nim = n.inputs['Color'].links[0].from_node.image
            if im.name not in cache: cache[im.name] = im if F.final else upscale(im)
            build(nt, cache[im.name], nim, key, F); m['cast'] = 1; F.mats.append(m)


def mouth(m, me):
    """teeth and the inside of the mouth: painted colours, wet; it answers the studio's switches like every other material and is never shirt"""
    m.use_nodes = True; nt = m.node_tree; N, K = nt.nodes, nt.links; N.clear(); a = N.new('ShaderNodeVertexColor'); a.layer_name = me.color_attributes[0].name; p = N.new('ShaderNodeBsdfPrincipled'); K.new(a.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .30; lu = N.new('ShaderNodeRGBToBW'); K.new(a.outputs[0], lu.inputs[0]); mr = N.new('ShaderNodeMapRange'); K.new(lu.outputs[0], mr.inputs[0]); mr.inputs[1].default_value = .05; mr.inputs[2].default_value = .35; mr.inputs[4].default_value = .35; K.new(mr.outputs[0], p.inputs['Specular IOR Level'])      # teeth and lips are wet, the throat is not
    p.subsurface_method = 'RANDOM_WALK'; p.inputs['Subsurface Weight'].default_value = .25; p.inputs['Subsurface Radius'].default_value = (1., .8, .6); p.inputs['Subsurface Scale'].default_value = .003
    for n in ('GREY', 'MASK'): v = N.new('ShaderNodeValue'); v.name = n; v.outputs[0].default_value = 0.
    e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (0, 0, 0, 1); mx = N.new('ShaderNodeMixShader'); K.new(N['MASK'].outputs[0], mx.inputs[0]); K.new(p.outputs[0], mx.inputs[1]); K.new(e.outputs[0], mx.inputs[2]); o = N.new('ShaderNodeOutputMaterial'); K.new(mx.outputs[0], o.inputs[0])
    for i in (0, 1):
        for n in ('EYE%d' % i, 'CAT%d' % i): N.new('ShaderNodeCombineXYZ').name = n


def build(nt, img, nimg, key, F):
    N, K = nt.nodes, nt.links; N.clear()
    def new(t, **kw):
        n = N.new('ShaderNode' + t)
        for k, v in kw.items(): setattr(n, k, v)
        return n
    def sock(n, i): return n.inputs[i]
    def put(s, v):
        if hasattr(v, 'is_output'): K.new(v, s)
        else: s.default_value = v
    def M(op, a, b=0., c=None, clamp=False):
        n = new('Math', operation=op, use_clamp=clamp); put(n.inputs[0], a); put(n.inputs[1], b)
        if c is not None: put(n.inputs[2], c)
        return n.outputs[0]
    def ramp(v, a, b):   # smooth step a..b (a > b inverts)
        n = new('MapRange', interpolation_type='SMOOTHSTEP'); put(n.inputs['Value'], v); lo, hi = (a, b) if a < b else (b, a); n.inputs['From Min'].default_value = lo; n.inputs['From Max'].default_value = hi
        n.inputs['To Min'].default_value = 0. if a < b else 1.; n.inputs['To Max'].default_value = 1. if a < b else 0.; return n.outputs['Result']
    def mix(f, a, b, bt='MIX'):
        n = new('Mix', data_type='RGBA', blend_type=bt, clamp_factor=True); cs = [s for s in n.inputs if s.type == 'RGBA']; put(n.inputs[0], f); put(cs[0], a); put(cs[1], b); return next(s for s in n.outputs if s.type == 'RGBA')
    def attr(n_): a = new('Attribute', attribute_name=n_); return a
    tex = new('TexImage', image=img, interpolation='Cubic'); col = tex.outputs['Color']
    g = new('Gamma'); put(g.inputs[0], col); g.inputs[1].default_value = 1 / 2.2; hsv = new('SeparateColor', mode='HSV'); K.new(g.outputs[0], hsv.inputs[0]); hu, sa, va = hsv.outputs[0], hsv.outputs[1], hsv.outputs[2]
    rest = attr('rest'); sx = new('SeparateXYZ'); K.new(rest.outputs['Vector'], sx.inputs[0]); rz = sx.outputs['Z']; wh = attr('whead').outputs['Fac']; ws = attr('wshirt').outputs['Fac']
    # masks
    warm = M('MULTIPLY', ramp(M('ABSOLUTE', M('SUBTRACT', M('FRACT', M('ADD', hu, .5)), .56)), .085, .05), 1.)    # hue around .06
    skin = M('MULTIPLY', M('MULTIPLY', warm, ramp(sa, .16, .27)), ramp(va, .20, .36), clamp=True)
    asis = F.final is not None      # the match figure itself: same skin, hair and shirt as on the oche, only the light is the studio's
    if asis:
        sm, so = new('SeparateColor'), new('SeparateColor'); K.new(new('TexImage', image=F.final['mask']).outputs[0], sm.inputs[0]); K.new(new('TexImage', image=F.final['orm']).outputs[0], so.inputs[0]); skin = sm.outputs[0]
    hem = castshirt.hem(key); shirt = castshirt.mask(nt, col, key, skin, 1. if asis else None)      # one mask for every team: blender/lib/castshirt.py
    # colour
    c = col
    if key in SKIN and not asis:   # move the chroma toward the target at the pixel's own brightness, so blown patches and orange film go but wrinkles stay
        (t, k, gain) = SKIN[key]; T = lin(t); lum = new('RGBToBW'); K.new(col, lum.inputs[0]); Tl = float(T @ np.array([.2126, .7152, .0722])); rel = M('DIVIDE', lum.outputs[0], Tl)
        rel = M('MULTIPLY', M('POWER', rel, .86), gain); sc = new('VectorMath', operation='SCALE'); sc.inputs[0].default_value = tuple(T); put(sc.inputs['Scale'], rel)
        own = new('VectorMath', operation='SCALE'); K.new(col, own.inputs[0]); own.inputs['Scale'].default_value = gain
        c = mix(M('MULTIPLY', skin, k), c, mix(skin, col, sc.outputs[0])); c = mix(M('MULTIPLY', skin, 1 - k), c, own.outputs[0])
    X, wa = sx.outputs['X'], attr('warm').outputs['Fac']; uu = M('DIVIDE', M('ABSOLUTE', X), F.W); ua = M('DIVIDE', M('ABSOLUTE', M('ARCTAN2', X, M('MULTIPLY', sx.outputs['Y'], -1.))), math.pi / 2); us = M('DIVIDE', X, F.W); nz = F.neck; e = .0009
    zz = lambda f: hem + (nz - hem) * f      # 0 hem .. 1 neck
    band = lambda v, a, b, w=e: M('MULTIPLY', ramp(v, a - w, a + w), ramp(v, b + w, b - w))
    lum2 = new('RGBToBW'); K.new(col, lum2.inputs[0])
    if key in KIT and not asis:      # body colour with the sewn-in shading of the made shirt, a second colour panel, trim lines and the sponsor's name
        b, s2, t3, pat, name = KIT[key]; C3 = [(*lin([int(h[i:i + 2], 16) for i in (1, 3, 5)]), 1) for h in (b, s2, t3)]
        det = M('MINIMUM', M('MAXIMUM', M('POWER', M('DIVIDE', lum2.outputs[0], .17 if key not in ('tgaz', 'ttama', 'tdave') else .05), .35), .62), 1.25)
        sl = ramp(wa, .48, .52); ns = M('SUBTRACT', 1., sl)
        if pat == 'sides':   v = M('SUBTRACT', ua, M('MULTIPLY', M('ABSOLUTE', M('SUBTRACT', rz, zz(.62))), .9)); P2 = M('MAXIMUM', ramp(v, .555, .565), sl); T3 = M('MULTIPLY', band(v, .520, .560, .004), ns)
        elif pat == 'yoke':  v = M('SUBTRACT', rz, M('MULTIPLY', uu, .016)); P2 = M('MAXIMUM', ramp(v, zz(.80) - e, zz(.80) + e), sl); T3 = M('MULTIPLY', band(v, zz(.80) - .0075, zz(.80)), ns)
        elif pat == 'chevron': v = M('SUBTRACT', rz, M('MULTIPLY', uu, .052)); P2 = M('MULTIPLY', band(v, zz(.14), zz(.31)), ns); T3 = M('MULTIPLY', M('ADD', band(v, zz(.10), zz(.13)), band(v, zz(.32), zz(.35))), ns); P2 = M('MAXIMUM', P2, sl)
        elif pat == 'hoops':  P2 = M('MULTIPLY', M('ADD', band(rz, zz(.30), zz(.42)), band(rz, zz(.10), zz(.22))), ns); T3 = M('MULTIPLY', M('ADD', band(rz, zz(.435), zz(.455)), band(rz, zz(.235), zz(.255))), ns); P2 = M('MAXIMUM', P2, sl)
        elif pat == 'diag':  v = M('ADD', rz, M('MULTIPLY', us, .085)); P2 = ramp(v, zz(.86) + e, zz(.86) - e); T3 = M('ADD', band(v, zz(.88), zz(.91)), band(v, zz(.94), zz(.955)))
        else:                P2 = M('MULTIPLY', ramp(X, -e, e), ns); P2 = M('MAXIMUM', P2, M('MULTIPLY', sl, ramp(X, e, -e))); T3 = M('MULTIPLY', M('MULTIPLY', band(M('ABSOLUTE', X), -1., .0028), ns), M('SUBTRACT', 1., band(rz, zz(.65), zz(.82))))
        k = mix(P2, C3[0], C3[1]); k = mix(T3, k, C3[2])
        # chest name, projected from the front, on whichever of trim / dark / light reads against what is under it
        im2, ar = wordmark(name); wdt = min(1.30 * F.W, (.046 if len(name) < 13 else .078) * ar); hgt = wdt / ar; cz = zz(dict(yoke=.60, chevron=.66, diag=.50).get(pat, .735)); mp = new('CombineXYZ'); K.new(M('DIVIDE', M('ADD', X, wdt / 2), wdt), mp.inputs[0]); K.new(M('DIVIDE', M('SUBTRACT', rz, cz - hgt / 2), hgt), mp.inputs[1])
        ti = new('TexImage', image=im2, extension='CLIP', interpolation='Cubic'); K.new(mp.outputs[0], ti.inputs[0]); front = ramp(sx.outputs['Y'], .0, -.01); la = M('MULTIPLY', M('MULTIPLY', ti.outputs['Alpha'], front), ns)
        rl = lambda q: .2126 * q[0] + .7152 * q[1] + .0722 * q[2]
        under = dict(diag=C3[1:2], split=C3[:2]).get(pat, C3[:1]); ink = max((C3[2], (.86, .83, .77, 1), (.008, .008, .009, 1)), key=lambda q: min((max(rl(q), rl(z)) + .05) / (min(rl(q), rl(z)) + .05) for z in under) * (1.25 if q is C3[2] else 1)); k = mix(la, k, ink)
        dk = new('VectorMath', operation='SCALE'); K.new(k, dk.inputs[0]); put(dk.inputs['Scale'], det); c = mix(shirt, c, dk.outputs[0])
    elif key in SHIRT and not asis:
        t = [x ** 2.2 for x in SHIRT[key]]; tn = mix(1., c, (*t, 1), 'MULTIPLY'); c = mix(shirt, c, tn)
    tonal = None
    if key in PLAYERS and not asis:   # clean shirt: darker side panels with a fine light pipe, in the light of the shirt itself, so a recolour keeps them
        v = M('SUBTRACT', ua, M('MULTIPLY', M('ABSOLUTE', M('SUBTRACT', rz, zz(.62))), .9)); sl = ramp(wa, .48, .52); ns = M('SUBTRACT', 1., sl); pn = M('MULTIPLY', ramp(v, .575, .583), ns); pp = M('MULTIPLY', band(v, .566, .577, .003), ns);
        im3, ar3 = wordmark('TOPS'); w3 = .36 * F.W; h3 = w3 / ar3; cx3, cz3 = -.50 * F.W, zz(.70); mp3 = new('CombineXYZ'); K.new(M('DIVIDE', M('SUBTRACT', X, cx3 - w3 / 2), w3), mp3.inputs[0]); K.new(M('DIVIDE', M('SUBTRACT', rz, cz3 - h3 / 2), h3), mp3.inputs[1]); t3_ = new('TexImage', image=im3, extension='CLIP', interpolation='Cubic'); K.new(mp3.outputs[0], t3_.inputs[0]); tops = M('MULTIPLY', M('MULTIPLY', t3_.outputs['Alpha'], ramp(sx.outputs['Y'], .0, -.01)), ns)
        tonal = M('ADD', M('ADD', M('SUBTRACT', 1., M('MULTIPLY', pn, .42)), M('MULTIPLY', pp, 1.3)), M('MULTIPLY', tops, 9. if key in ('hayden', 'tdavid', 'tlee', 'tgene') else 1.6))
        td = new('VectorMath', operation='SCALE'); K.new(c, td.inputs[0]); K.new(tonal, td.inputs['Scale']); c = mix(shirt, c, td.outputs[0])
    # warmth in cheeks, nose and chin: no one has skin of a single colour
    ey = None if asis else EYES.get(key)
    if ey:
        q = lambda px, py: ((px - 480) / 960 * .42, .80 - (py - 480) / 960 * .42); (x1, z1), (x2, z2) = q(ey[0], ey[1]), q(ey[2], ey[3]); d = x2 - x1; mx, mz = (x1 + x2) / 2, (z1 + z2) / 2; rd = None
        for (ax, az, ra, kk) in ((x1 - .12 * d, mz - .52 * d, .46 * d, .8), (x2 + .12 * d, mz - .52 * d, .46 * d, .8), (mx, mz - .52 * d, .24 * d, 1.)):
            dd = M('SQRT', M('ADD', M('POWER', M('SUBTRACT', X, ax), 2.), M('POWER', M('SUBTRACT', rz, az), 2.))); r_ = M('MULTIPLY', ramp(dd, ra, ra * .15), kk); rd = r_ if rd is None else M('MAXIMUM', rd, r_)
        rd = M('MULTIPLY', M('MULTIPLY', rd, skin), wh); c = mix(rd, c, mix(1., c, (1.04, .80, .76, 1), 'MULTIPLY'))
    mo = new('TexNoise'); mo.inputs['Scale'].default_value = 46; mo.inputs['Detail'].default_value = 5; mo.inputs['Roughness'].default_value = .62; K.new(rest.outputs['Vector'], mo.inputs['Vector']); mf = ramp(mo.outputs[0], .36, .64)
    if not asis: c = mix(skin, c, mix(1., c, mix(mf, (1.07, .93, .90, 1), (.95, 1.02, 1.03, 1)), 'MULTIPLY'))
    if key in HAIR and not asis: c = mix(M('MULTIPLY', M('MULTIPLY', wh, M('SUBTRACT', 1., skin, clamp=True)), ramp(rz, F.eyez + .01, F.eyez + .03)), c, mix(1., c, (HAIR[key],) * 3 + (1,), 'MULTIPLY'))
    # neutral shirt pass: switched on by the value node 'GREY'
    gv = new('Value'); gv.name = 'GREY'; gv.outputs[0].default_value = 0.
    gcol = (.40, .40, .40, 1)
    if tonal is not None: gs = new('VectorMath', operation='SCALE'); gs.inputs[0].default_value = (.40, .40, .40); K.new(tonal, gs.inputs['Scale']); gcol = gs.outputs[0]
    c = mix(M('MULTIPLY', shirt, gv.outputs[0]), c, gcol)
    # eyes: brighter whites and a wet look (centres written after posing)
    geo = new('NewGeometry'); em = None; eyem = None
    for i in (0, 1):
        for nm, rad, soft in (('EYE%d' % i, .034, .5), ('CAT%d' % i, .0036, .5)):
            v = new('CombineXYZ'); v.name = nm; v.inputs[2].default_value = -9; d = new('VectorMath', operation='DISTANCE'); K.new(geo.outputs['Position'], d.inputs[0]); K.new(v.outputs[0], d.inputs[1])
            s = ramp(d.outputs['Value'], rad, rad * soft)
            if nm[0] == 'E': eyem = s if eyem is None else M('MAXIMUM', eyem, s)
            else: em = s if em is None else M('MAXIMUM', em, s)
    notskin = ramp(sa, .52, .30); eyeball = so.outputs[2] if asis else M('MULTIPLY', eyem, notskin)
    if not asis: c = mix(eyeball, c, mix(1., c, (1.18, 1.18, 1.20, 1), 'MULTIPLY'))
    # surface
    p = new('BsdfPrincipled'); K.new(c, p.inputs['Base Color'])
    hair = M('MULTIPLY', wh, M('SUBTRACT', 1., skin, clamp=True), clamp=True)
    beard = M('MULTIPLY', hair, ramp(rz, F.eyez - .012, F.eyez - .03))      # facial hair: softer relief, less gloss
    rough = M('ADD', M('MULTIPLY', skin, .50), M('MULTIPLY', M('SUBTRACT', 1., skin, clamp=True), .74)); rough = M('SUBTRACT', rough, M('MULTIPLY', hair, .22)); rough = M('SUBTRACT', rough, M('MULTIPLY', eyeball, .35), clamp=True)
    if asis: rough = so.outputs[1]
    RGH = p.inputs['Roughness']; put(p.inputs['Specular IOR Level'], M('SUBTRACT', M('ADD', M('MULTIPLY', skin, .10), .34), M('MULTIPLY', beard, .16)))
    p.subsurface_method = 'RANDOM_WALK'; put(p.inputs['Subsurface Weight'], M('MULTIPLY', skin, .55)); p.inputs['Subsurface Radius'].default_value = (1., .36, .2); p.inputs['Subsurface Scale'].default_value = .011
    cloth = M('MULTIPLY', M('SUBTRACT', 1., skin, clamp=True), M('SUBTRACT', 1., wh, clamp=True), clamp=True)
    put(p.inputs['Sheen Weight'], M('MULTIPLY', cloth, .07)); p.inputs['Sheen Roughness'].default_value = .42; p.inputs['Sheen Tint'].default_value = (.92, .95, 1, 1)
    put(p.inputs['Coat Weight'], M('MULTIPLY', eyeball, .35)); p.inputs['Coat Roughness'].default_value = .16
    # relief: the baked normal map, then a pique knit on the shirt and pores on skin
    nrm = None
    if nimg:
        ti = new('TexImage', image=nimg); nimg.colorspace_settings.name = 'Non-Color'; nm = new('NormalMap'); put(nm.inputs['Strength'], 1. if asis else M('SUBTRACT', 1.12, M('MULTIPLY', beard, .55))); K.new(ti.outputs['Color'], nm.inputs['Color']); nrm = nm.outputs[0]
    def wave(ax, f): s = sx.outputs[ax]; return M('SINE', M('MULTIPLY', s, f))
    knit = M('MULTIPLY', M('ADD', wave('X', 1500.), wave('Y', 1500.)), wave('Z', 1500.)); h1 = M('MULTIPLY', M('MULTIPLY', knit, shirt), .5)
    no = new('TexNoise'); no.inputs['Scale'].default_value = 420; no.inputs['Detail'].default_value = 3; K.new(rest.outputs['Vector'], no.inputs['Vector'])
    vo = new('TexVoronoi'); vo.inputs['Scale'].default_value = 620; K.new(rest.outputs['Vector'], vo.inputs['Vector']); pore = ramp(vo.outputs['Distance'], .34, .06)      # pores: small pits, about 2.5 mm apart on a 1.78 m figure
    h2 = M('MULTIPLY', M('SUBTRACT', M('MULTIPLY', M('SUBTRACT', no.outputs[0], .5), 1.8), M('MULTIPLY', pore, .85)), M('MULTIPLY', skin, wh)); rough = M('ADD', rough, M('MULTIPLY', M('MULTIPLY', M('SUBTRACT', no.outputs[0], .5), skin), .30), clamp=True)
    put(RGH, so.outputs[1] if asis else rough); bp = new('Bump'); bp.inputs['Strength'].default_value = 0. if asis else .30; bp.inputs['Distance'].default_value = .0016; put(bp.inputs['Height'], M('ADD', h1, h2))
    if nrm is not None: K.new(nrm, bp.inputs['Normal'])
    K.new(bp.outputs[0], p.inputs['Normal'])
    # catchlight, on the dark of the eye only
    put(p.inputs['Emission Color'], (1, .97, .92, 1)); put(p.inputs['Emission Strength'], M('MULTIPLY', em, .95 if key in ('hayden', 'tdavid', 'tlee', 'tgene') else .45))
    # shirt mask output: switched on by 'MASK'
    ms = new('Emission'); put(ms.inputs[0], (1, 1, 1, 1)); put(ms.inputs[1], shirt); mv = new('Value'); mv.name = 'MASK'; mv.outputs[0].default_value = 0.
    mx = new('MixShader'); K.new(mv.outputs[0], mx.inputs[0]); K.new(p.outputs[0], mx.inputs[1]); K.new(ms.outputs[0], mx.inputs[2]); o = new('OutputMaterial'); K.new(mx.outputs[0], o.inputs[0])


def wordmark(text):
    from PIL import ImageFont, ImageDraw
    f = ImageFont.truetype(os.path.join(REPO, 's3/fonts/bebas-neue-latin-400-normal.woff2'), 200); w = text.split(); L = [text] if len(text) < 13 else [' '.join(w[:len(w) // 2]), ' '.join(w[len(w) // 2:])]
    bx = [f.getbbox(l) for l in L]; W = max(b[2] - b[0] for b in bx) + 40; H = 170 * len(L) + 30; im = Image.new('RGBA', (W, H), (255, 255, 255, 0)); d = ImageDraw.Draw(im)
    for i, (l, b) in enumerate(zip(L, bx)): d.text(((W - (b[2] - b[0])) / 2 - b[0], 15 + 170 * i + 70 - (b[1] + b[3]) / 2 + 5), l, font=f, fill=(255, 255, 255, 255))
    a = np.asarray(im)[::-1].astype(np.float32) / 255.; n = bpy.data.images.new('wm_' + text, W, H, alpha=True); n.colorspace_settings.name = 'sRGB'; n.alpha_mode = 'CHANNEL_PACKED'; n.pixels.foreach_set(a.ravel()); n.update(); n.pack(); return n, W / H


def val(F, name, v):
    for m in F.mats: m.node_tree.nodes[name].outputs[0].default_value = v


# ---------- posing ----------
def up(): bpy.context.view_layer.update()
def wpos(F, b, tail=False): return F.arm.matrix_world @ (F.B[b].tail if tail else F.B[b].head)
def D(l, u, f): return Vector((l, -f, u)).normalized()      # l = the figure's left, u up, f forward (the figure faces -Y)


def turn(F, b, q):
    """rotate bone b by the world quaternion q about its head"""
    pb = F.B[b]; W = F.arm.matrix_world; h = W @ pb.head; m = Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ (W @ pb.matrix); s = pb.scale.copy(); pb.matrix = W.inverted() @ m; pb.scale = s; pb.location = (0, 0, 0) if b != 'Hips' else pb.location; up()


def aim(F, b, child, d): turn(F, b, (wpos(F, child) - wpos(F, b)).rotation_difference(d))


def twist(q): s = -1 if q.w < 0 else 1; return 2 * math.atan2(s * q.x, s * q.w)


def curl(F, side, deg, thumb=(0, 0, 0), spread=1.):
    """fingers to an absolute curl about the bone's own X (the rule in tc/s4tripopose.js), so every hand closes the same way"""
    for f, ds in deg.items():
        for i, a in enumerate(ds):
            pb = F.B.get('%sHand%s%d' % (side, f, i + 1))
            if not pb: continue
            r = (pb.parent.bone.matrix_local.inverted() @ pb.bone.matrix_local).to_quaternion(); pb.rotation_quaternion = Quaternion((1, 0, 0), math.radians(a if side == 'Right' else -a) - twist(r))      # the left hand's X axis is mirrored: it closes on -X
    for i, e in enumerate(thumb if isinstance(thumb[0], tuple) else [thumb]):
        pb = F.B.get('%sHandThumb%d' % (side, i + 1))
        if pb: pb.rotation_quaternion = Euler([math.radians(x) for x in e]).to_quaternion()
    up()


def roll_hand(F, side, target, share=.5):
    """turn the hand about the forearm line until index -> little finger lies along -target; part of it in the forearm so the wrist does not wring"""
    for b, k in ((side + 'ForeArm', share), (side + 'Hand', 1.)):
        ax = (wpos(F, side + 'HandMiddle1') - wpos(F, side + 'Hand')).normalized() if k == 1. else (wpos(F, side + 'Hand') - wpos(F, side + 'ForeArm')).normalized()
        v = wpos(F, side + 'HandIndex1') - wpos(F, side + 'HandPinky1'); v = (v - ax * v.dot(ax)).normalized(); t = (target - ax * target.dot(ax)).normalized()
        a = math.atan2(ax.dot(v.cross(t)), v.dot(t)); turn(F, b, Quaternion(ax, a * k))


def thumb_over(F, side, k=1.):
    """lay the thumb across the outside of the curled index and middle fingers"""
    b = side + 'Hand'; mid = lambda f: (wpos(F, b + f + '2') + wpos(F, b + f + '3')) / 2; I, M2 = mid('Index'), mid('Middle'); wid = (wpos(F, b + 'Index1') - wpos(F, b + 'Middle1')).length
    fo = (wpos(F, b + 'Index3') - wpos(F, b + 'Index2')).cross(I - M2).normalized(); pc = (wpos(F, b) + wpos(F, b + 'Middle1')) / 2; fo = fo if fo.dot(I - pc) > 0 else -fo; r = wid * 1.05 * k
    t1, t2 = I + fo * r, M2 + fo * r
    d0 = (wpos(F, b + 'Thumb2') - wpos(F, b + 'Thumb1')); q = d0.rotation_difference(t1 - wpos(F, b + 'Thumb1')); turn(F, b + 'Thumb1', Quaternion().slerp(q, .55))
    aim(F, b + 'Thumb2', b + 'Thumb3', t1 - wpos(F, b + 'Thumb2')); aim_tail(F, b + 'Thumb3', t2 - wpos(F, b + 'Thumb3'))


def aim_tail(F, b, d):
    ch = b[:-1] + '4'
    if ch in F.B: aim(F, b, ch, d); return
    y = (F.arm.matrix_world @ F.B[b].matrix).to_quaternion() @ Vector((0, 1, 0)); turn(F, b, y.rotation_difference(d))


def hand(F, side, d): aim(F, side + 'Hand', side + 'HandMiddle1', d)


def shape(F, side, name):
    for n, q in F.hands[side]['shapes'][name].items():
        pb = F.B[side + 'Hand' + n]; r = (pb.parent.bone.matrix_local.inverted() @ pb.bone.matrix_local).to_quaternion(); pb.rotation_quaternion = r.inverted() @ Quaternion((q[3], q[0], q[1], q[2]))
    up()


def bl(v): return Vector((v[0], -v[2], v[1]))      # canonical (y up, facing +z) -> here
def handrot(F, side): return (F.arm.matrix_world @ F.B[side + 'Hand'].matrix).to_quaternion() @ F.handrest[side].inverted()


def hold(F, side, name, x, thumb=None, dart=None):
    """the modelled hand: fingers along x; the thumb side toward `thumb`, or rolled until the held dart points along `dart`. The turn about the forearm goes into the twist bone, so the wrist does not wring"""
    h = F.hands[side]; x = x.normalized(); x0, y0 = bl(h['restX']), bl(h['restY']); m = lambda a, b: Matrix((a, b, a.cross(b))).transposed(); sg = 1 if side == 'Right' else -1
    def R(y): y = (y - x * y.dot(x)).normalized(); return m(x, y) @ m(x0, y0).transposed()
    if dart is not None:
        ax = h['hold']['grip']['axis']; loc = x0 * ax[0] + y0 * ax[1] + x0.cross(y0) * sg * ax[2]; u = x.orthogonal().normalized(); v = x.cross(u); y = max((u * math.cos(t) + v * math.sin(t) for t in (math.radians(i * 3) for i in range(120))), key=lambda y: (R(y) @ loc).dot(dart.normalized()))
    else: z = (thumb - x * thumb.dot(x)).normalized(); y = z.cross(x) * sg
    q = R(y).to_quaternion(); fa = (wpos(F, side + 'Hand') - wpos(F, side + 'ForeArm')).normalized(); turn(F, side + 'Hand', q @ handrot(F, side).inverted())
    if side + 'ForeArmTwist' in F.B:      # the hand hangs on the forearm, not on the twist bone: give the twist bone the hand's own turn about the line of the arm
        f0 = (F.arm.matrix_world @ F.B[side + 'ForeArm'].matrix).to_quaternion() @ F.forerest[side].inverted(); d = handrot(F, side) @ f0.inverted(); v = Vector((d.x, d.y, d.z)).dot(fa); a = 2 * math.atan2(v, d.w); a = (a + math.pi) % (2 * math.pi) - math.pi; turn(F, side + 'ForeArmTwist', Quaternion(fa, a)); print('TWIST', side, name, round(math.degrees(a)), 'bend', round(math.degrees(fa.angle(x))), flush=True)
    shape(F, side, name)


def seat(F, side, k=1.53):
    """the darts in the hand's own seats: one in the pen grip, or the spares lying in the fist"""
    h = F.hands[side]; R = handrot(F, side); x, y = R @ bl(h['restX']), R @ bl(h['restY']); z = x.cross(y) * (1 if side == 'Right' else -1); at = lambda v: x * v[0] + y * v[1] + z * v[2]
    for i, q in enumerate([h['hold']['grip']] if side == 'Right' else h['hold']['spares']):
        o = bpy.data.objects.new('dart_%s%d' % (side, i), dart_mesh()); bpy.context.scene.collection.objects.link(o); d = -at(q['axis']).normalized(); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d) @ Quaternion((0, 0, 1), .5 * i + .3); o.scale = (k,) * 3; o.location = wpos(F, side + 'Hand') + at(q['seat']) * (F.S * F.H / 1.78) - d * (.055 * k); F.darts.append(o)
    up()


FIST = dict(Index=(82, 98, 62), Middle=(84, 100, 64), Ring=(86, 100, 64), Pinky=(88, 98, 62))
SOFT = dict(Index=(38, 58, 34), Middle=(48, 64, 38), Ring=(54, 66, 40), Pinky=(58, 66, 42))
GRIP = dict(Index=(62, 88, 50), Middle=(68, 92, 54), Ring=(72, 94, 56), Pinky=(76, 94, 56))


def legs(F, r, l, ro=9, lo=-13):
    aim(F, 'RightUpLeg', 'RightLeg', D(*r[0])); aim(F, 'RightLeg', 'RightFoot', D(*r[1])); aim(F, 'LeftUpLeg', 'LeftLeg', D(*l[0])); aim(F, 'LeftLeg', 'LeftFoot', D(*l[1]))
    for s, a in (('RightFoot', -ro), ('LeftFoot', -lo)):
        q = (F.arm.matrix_world @ F.B[s].matrix).to_quaternion(); turn(F, s, Quaternion((0, 0, 1), math.radians(a)) @ F.restrot[s] @ q.inverted())


def rz(d): return Quaternion((0, 0, 1), math.radians(d))
def rx(d): return Quaternion((1, 0, 0), math.radians(-d))     # + = lean back / look up
def ry(d): return Quaternion((0, 1, 0), math.radians(d))


def arm(F, s, u, f): aim(F, s + 'Arm', s + 'ForeArm', D(*u)); aim(F, s + 'ForeArm', s + 'Hand', D(*f))


def pose_new(F, kind, wide):
    """the same stances with the modelled hands"""
    if kind in ('bust', 'face'):
        for s, k in (('Right', -1), ('Left', 1)): arm(F, s, (k * (.34 + wide * 2), -.95, .02), (k * .10, -.95, .28)); hold(F, s, 'relax', D(-k * .05, -.95, .3), D(-k * .45, .1, 1.))
        turn(F, 'Spine1', rx(1.5)); turn(F, 'Neck', rz(11 if kind == 'bust' else 3)); turn(F, 'Head', rx(1.0) @ ry(-2.2 if kind == 'bust' else 0)); F.root.rotation_euler = (0, 0, math.radians(-23 if kind == 'bust' else -7)); up()
    elif kind == 'hero':      # one dart in his throwing grip; the other two in the left hand, or the left fist on the hip
        legs(F, ((-.10, -1, .03), (-.03, -1, -.04)), ((.17, -1, .08), (.09, -1, -.05))); turn(F, 'Spine', ry(1.5)); turn(F, 'Spine2', rx(2.5) @ rz(-5)); hp = HEROPOSE.get(F.key, 'chest')
        if hp == 'show': arm(F, 'Right', (-.62 - wide * 3, -.76, .34), (-.16, .74, .70)); hold(F, 'Right', 'grip', D(-.02, .95, .30), dart=D(.78, .16, .60))
        else: arm(F, 'Right', (-.46 - wide * 3, -.86, .22), (.06, .60, .84)); hold(F, 'Right', 'grip', D(.06, .92, .40), dart=D(.80, .12, .58))
        if hp == 'hip': arm(F, 'Left', (.95, -.92, -.30), (-.78 + wide * 7, -.62, .42) if wide else (-.60, -.68, .46)); hold(F, 'Left', 'fist', D(-.62 + wide * 6, -.50, .55), D(-.1, .9, .6))
        else: arm(F, 'Left', (.40 + wide * 3, -.92, .06), (-.30 + wide, .06, .95)); hold(F, 'Left', 'spares', D(-.42, .10, .90), D(-.22, 1., -.10)); seat(F, 'Left')
        seat(F, 'Right'); turn(F, 'Neck', rz(8)); turn(F, 'Head', rz(8) @ rx(1.5) @ ry(-2)); th = math.radians(-17); F.root.rotation_euler = (0, 0, th); up()
        for d in F.darts: d.location = Quaternion((0, 0, 1), th) @ d.location; d.rotation_quaternion = Quaternion((0, 0, 1), th) @ d.rotation_quaternion
    elif kind in ('win', 'roar'):
        both = kind == 'roar' or WINPOSE.get(F.key, 'pump' if (sum(map(ord, F.key)) % 2) else 'both') == 'both'
        legs(F, ((-.19, -1, .08), (-.09, -1, -.08)), ((.20, -1, .05), (.10, -1, -.07)), 13, -15); turn(F, 'Spine', rx(3)); turn(F, 'Spine2', rx(8 if kind == 'roar' else 4))
        if both:
            for s, k in (('Right', -1), ('Left', 1)): arm(F, s, (k * 1., .34, .16), (k * .34, 1., .20)); hold(F, s, 'fist', D(k * .22, 1., .16), D(-k * 1., .2, .25))
        else:
            arm(F, 'Right', (-1., .26, .30), (-.06, 1., .30)); hold(F, 'Right', 'fist', D(-.02, 1., .22), D(1., .1, -.1)); arm(F, 'Left', (.60 + wide, -.80, -.12), (-.16, .26, 1.)); hold(F, 'Left', 'fist', D(-.2, .3, 1.), D(-.5, 1., 0))
        turn(F, 'Neck', rx(2)); turn(F, 'Head', rx(7 if kind == 'roar' else 3) @ rz(5) @ ry(-3)); F.root.rotation_euler = (0, 0, math.radians(-13)); up()
    elif kind == 'gut':      # weight on one leg, shoulders dropped and rolled in, arms dead, the head hanging to one side; the face still turns to the lens
        legs(F, ((-.09, -1, .02), (-.02, -1, -.06)), ((.15, -1, .10), (.05, -1, -.05))); turn(F, 'Spine', rx(-5)); turn(F, 'Spine1', rx(-6)); turn(F, 'Spine2', rx(-7) @ ry(2))
        for s, k in (('Right', -1), ('Left', 1)):
            if s + 'Shoulder' in F.B: turn(F, s + 'Shoulder', ry(k * 7))
            arm(F, s, (k * (.22 + wide * 2.5), -.97, .16), (k * .04, -.97, .24)); hold(F, s, 'loose', D(-k * .05, -.97, .20), D(-k * .30, .1, 1.))
        turn(F, 'Neck', rx(-1) @ rz(6)); turn(F, 'Head', rx(0) @ ry(6) @ rz(6)); F.root.rotation_euler = (0, 0, math.radians(-15)); up()


def pose(F, kind):
    for pb in F.arm.pose.bones: s = pb.scale.copy(); pb.matrix_basis = Matrix(); pb.scale = s
    F.root.rotation_euler = (0, 0, 0); F.root.location = (0, 0, 0); up(); F.darts = []
    wide = .06 if F.key in ('tbigmal', 'tpita', 'tpete', 'tgaz', 'taroha', 'thaupai') else 0.
    if F.hands: pose_new(F, kind, wide)
    elif kind in ('bust', 'face'):
        for s, k in (('Right', -1), ('Left', 1)):
            aim(F, s + 'Arm', s + 'ForeArm', D(k * (.34 + wide * 2), -.95, .02)); aim(F, s + 'ForeArm', s + 'Hand', D(k * .10, -.95, .28)); hand(F, s, D(-k * .05, -.95, .3)); curl(F, s, SOFT)
        turn(F, 'Spine1', rx(1.5)); yaw = -23 if kind == 'bust' else -7
        turn(F, 'Neck', rz(11 if kind == 'bust' else 3)); turn(F, 'Head', rx(1.0) @ ry(-2.2 if kind == 'bust' else 0))
        F.root.rotation_euler = (0, 0, math.radians(yaw)); up()
    elif kind == 'hero':
        legs(F, ((-.10, -1, .03), (-.03, -1, -.04)), ((.17, -1, .08), (.09, -1, -.05)))
        turn(F, 'Hips', ry(0)); turn(F, 'Spine', ry(1.5)); turn(F, 'Spine2', rx(2.5) @ rz(-5))
        # throwing hand: three darts in a closed fist, held up at the chest, flights at the top
        hp = HEROPOSE.get(F.key, 'chest')
        aim(F, 'RightArm', 'RightForeArm', D(-.42 - wide * 3, -.88, .22)); aim(F, 'RightForeArm', 'RightHand', D(.16, .52, .84)); hand(F, 'Right', D(.30, .42, .84)); roll_hand(F, 'Right', D(.22, 1., -.30)); curl(F, 'Right', GRIP); thumb_over(F, 'Right', 1.25)
        aim(F, 'LeftArm', 'LeftForeArm', D(.36 + wide * 3, -.94, -.04)); aim(F, 'LeftForeArm', 'LeftHand', D(.06, -.95, .30)); hand(F, 'Left', D(-.06, -.95, .30)); roll_hand(F, 'Left', D(-.20, .2, 1.), .4); curl(F, 'Left', SOFT)
        if hp == 'hip':      # left fist on the hip
            aim(F, 'LeftArm', 'LeftForeArm', D(.95, -.92, -.30)); aim(F, 'LeftForeArm', 'LeftHand', D(-.78 + wide * 7, -.62, .42)); hand(F, 'Left', D(-.60 + wide * 6, -.45, .60)); roll_hand(F, 'Left', D(-.1, .9, .6), .4); curl(F, 'Left', FIST); thumb_over(F, 'Left')
        elif hp == 'show':   # darts held out toward the camera
            aim(F, 'RightArm', 'RightForeArm', D(-.60 - wide * 3, -.75, .40)); aim(F, 'RightForeArm', 'RightHand', D(-.10, .80, .72)); hand(F, 'Right', D(.05, .70, .72)); roll_hand(F, 'Right', D(.45, 1., -.35)); curl(F, 'Right', GRIP); thumb_over(F, 'Right', 1.25)
        turn(F, 'Neck', rz(8)); turn(F, 'Head', rz(8) @ rx(1.5) @ ry(-2)); F.root.rotation_euler = (0, 0, math.radians(-17)); up(); darts(F, 'Right')
    elif kind == 'win':
        both = WINPOSE.get(F.key, 'pump' if (sum(map(ord, F.key)) % 2) else 'both') == 'both'
        legs(F, ((-.19, -1, .08), (-.09, -1, -.08)), ((.20, -1, .05), (.10, -1, -.07)), 13, -15); turn(F, 'Spine', rx(3)); turn(F, 'Spine2', rx(4))
        if both:
            for s, k in (('Right', -1), ('Left', 1)):
                aim(F, s + 'Arm', s + 'ForeArm', D(k * 1., .34, .16)); aim(F, s + 'ForeArm', s + 'Hand', D(k * .34, 1., .20)); hand(F, s, D(k * .22, 1., .16)); roll_hand(F, s, D(-k * 1., .2, .25)); curl(F, s, FIST); thumb_over(F, s)
        else:
            aim(F, 'RightArm', 'RightForeArm', D(-1., .26, .30)); aim(F, 'RightForeArm', 'RightHand', D(-.06, 1., .30)); hand(F, 'Right', D(-.02, 1., .22)); roll_hand(F, 'Right', D(1., .1, -.1)); curl(F, 'Right', FIST); thumb_over(F, 'Right')
            aim(F, 'LeftArm', 'LeftForeArm', D(.60 + wide, -.80, -.12)); aim(F, 'LeftForeArm', 'LeftHand', D(-.16, .26, 1.)); hand(F, 'Left', D(-.2, .3, 1.)); roll_hand(F, 'Left', D(-.5, 1., 0)); curl(F, 'Left', FIST); thumb_over(F, 'Left')
        turn(F, 'Neck', rx(2)); turn(F, 'Head', rx(3) @ rz(5) @ ry(-3)); F.root.rotation_euler = (0, 0, math.radians(-13)); up()
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    z = min((o.matrix_world @ v.co).z for o in F.meshes for v in o.evaluated_get(dg).data.vertices); F.root.location.z -= z; up()
    for d in F.darts: d.location.z -= z
    up(); dg.update(); eyes(F, dg)


def eyes(F, dg):
    q = (F.arm.matrix_world @ F.B['Head'].matrix).to_quaternion() @ F.headrest.inverted(); fwd = q @ Vector((0, -1, 0)); u = q @ Vector((0, 0, 1)); l = q @ Vector((1, 0, 0)); F.eyew = []; print('HEAD yaw', round(math.degrees(math.atan2(fwd.x, -fwd.y)), 1), 'pitch', round(math.degrees(math.asin(fwd.z)), 1), flush=True)
    def follow(o, fi, loc):
        ev = o.evaluated_get(dg).data; vs = list(ev.polygons[fi].vertices)[:3]; a, b, c = (F.rest_eval[o.name][v] for v in vs); n = (b - a).cross(c - a); A2 = n.length_squared or 1
        w = [(b - loc).cross(c - loc).dot(n) / A2, (c - loc).cross(a - loc).dot(n) / A2]; w.append(1 - sum(w)); return o.matrix_world @ sum((ev.vertices[v].co * k for v, k in zip(vs, w)), Vector())
    F.badgew = [follow(*b) for b in F.badge]
    for i, (o, fi, loc) in enumerate(F.eyes):
        p = follow(o, fi, loc)
        F.eyew.append(p); ct = p + u * .0055 - Vector((1, 0, 0)) * .0055      # the key light sits up and to camera left
        for m in F.mats:
            for nm, pt in (('EYE%d' % i, p), ('CAT%d' % i, ct)):
                nd = m.node_tree.nodes[nm]
                for j in range(3): nd.inputs[j].default_value = pt[j]


# ---------- darts ----------
def mat(name, col, rough, metal=0., **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); p.inputs['Base Color'].default_value = (*lin(col), 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    for k, v in kw.items(): p.inputs[k].default_value = v
    return m


def dart_mesh():
    if 'dartM' in bpy.data.meshes: return bpy.data.meshes['dartM']
    prof = [(0, .0001, 0), (.006, .0008, 0), (.030, .0011, 0), (.031, .0022, 1)]; z = .031      # z, r, material: 0 steel, 1 tungsten, 2 shaft
    for i in range(16): prof += [(z + .0008, .0034, 1), (z + .0022, .0034, 1), (z + .0025, .0029, 1), (z + .0030, .0029, 1)]; z += .0030
    prof += [(z, .0026, 1), (z + .001, .0026, 2), (z + .012, .0023, 2), (z + .014, .0029, 2), (z + .016, .0029, 2), (z + .034, .0020, 2), (z + .050, .0016, 2), (z + .0505, .0001, 2)]
    n = 20; V, Fc, Mi = [], [], []
    for (zz, r, m) in prof: V += [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), zz) for k in range(n)]
    for i in range(len(prof) - 1):
        for k in range(n): a, b = i * n + k, i * n + (k + 1) % n; Fc.append((a, b, b + n, a + n)); Mi.append(prof[i + 1][2])
    f0 = z + .012; out = [(0, 0), (.0195, .012), (.0215, .020), (.0215, .034), (.0185, .042), (0, .042)]
    for q in range(4):
        c, s = math.cos(math.pi / 2 * q + .4), math.sin(math.pi / 2 * q + .4); b = len(V)
        for t in (-.00022, .00022): V += [(x * c - t * s, x * s + t * c, f0 + y) for x, y in out]
        m = len(out); Fc += [tuple(b + i for i in range(m)), tuple(b + m + i for i in reversed(range(m)))]; Mi += [3, 3]
        for i in range(m): j = (i + 1) % m; Fc.append((b + i, b + m + i, b + m + j, b + j)); Mi.append(4)
    me = bpy.data.meshes.new('dartM'); me.from_pydata(V, [], Fc)
    for m in (mat('steel', (200, 202, 205), .22, 1.), mat('tungsten', (150, 150, 154), .30, 1.), mat('shaft', (16, 16, 18), .35), mat('flight', (214, 28, 34), .42, 0., **{'Coat Weight': .4}), mat('edge', (244, 240, 232), .5)): me.materials.append(m)
    for p, i in zip(me.polygons, Mi): p.material_index = i; p.use_smooth = i < 3
    return me


def darts(F, side, k=1.95):
    """three darts through the closed fist, flights on the thumb side, fanned"""
    I, P, M2, W = (wpos(F, side + 'Hand' + n) for n in ('Index1', 'Pinky1', 'Middle2', '')) ; ax = (I - P).normalized(); along = (wpos(F, side + 'HandMiddle1') - W).normalized()
    K = [wpos(F, side + 'Hand' + f + j) for f in ('Index', 'Middle', 'Ring', 'Pinky') for j in ('1', '2', '3')]; c = sum(K, Vector()) / len(K); F.gripc = c
    nrm = ax.cross(along).normalized()
    for i in (-1, 0, 1):
        o = bpy.data.objects.new('dart%d' % i, dart_mesh()); bpy.context.scene.collection.objects.link(o); d = (ax + along * (.17 * i) + nrm * (.05 * abs(i))).normalized()
        q = Vector((0, 0, 1)).rotation_difference(d); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q @ Quaternion((0, 0, 1), .5 * i); o.scale = (k,) * 3; o.location = c - d * (.054 * k) + along * (.0055 * i * k); F.darts.append(o)


# ---------- studio ----------
def area(name, loc, target, size, power, col, sizey=None, spread=180):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = power; d.color = col; d.size = size; d.spread = math.radians(spread)
    if sizey: d.shape = 'RECTANGLE'; d.size_y = sizey
    o = bpy.data.objects.new(name, d); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o


def studio(F):
    sc = bpy.context.scene; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.62, .68, .80, 1); bg.inputs[1].default_value = .10
    area('key', (-1.75, -2.35, 2.75), (0, 0, 1.25), 1.5, 150, (1., .87, .73))
    area('fill', (.5, -3.4, .7), (0, 0, 1.0), 2.4, 16, (.90, .94, 1.))
    for nm, x, y0, y1 in (('cardR', .95, -1.5, .35),):      # negative fill: a black card just out of frame on the shadow side gives the face its shape
        m = bpy.data.meshes.new(nm); m.from_pydata([(x, y0, .3), (x + .25, y1, .3), (x + .25, y1, 2.6), (x, y0, 2.6)], [], [(0, 1, 2, 3)]); m.materials.append(mat('card', (4, 4, 4), 1.)); c = bpy.data.objects.new(nm, m); sc.collection.objects.link(c); c.visible_camera = False; c.visible_shadow = False
    area('rimL', (-1.9, 1.55, 2.1), (0, 0, 1.15), .5, 80, (.66, .80, 1.), 1.9); area('rimR', (1.7, 1.75, 2.2), (0, 0, 1.2), .5, 62, (.70, .83, 1.), 1.9)
    area('hair', (.2, .9, 3.2), (0, 0, 1.5), .9, 30, (1., .95, .88))
    cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam; cd.lens = 85; cd.sensor_width = 36; F.cam = cam
    fl = bpy.data.meshes.new('floor'); fl.from_pydata([(-6, -6, 0), (6, -6, 0), (6, 6, 0), (-6, 6, 0)], [], [(0, 1, 2, 3)]); F.floor = bpy.data.objects.new('floor', fl); sc.collection.objects.link(F.floor)
    fl.materials.append(mat('floor', (92, 90, 88), .6)); F.floor.is_shadow_catcher = True; F.floor.hide_render = True
    r = sc.render; r.engine = 'CYCLES'; r.film_transparent = True; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '16'; r.resolution_percentage = 100
    c = sc.cycles; c.device = 'CPU'; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'ACCURATE'; c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 2; c.sample_clamp_indirect = 8; c.use_adaptive_sampling = True; c.adaptive_threshold = .01


def frame(F, kind, zoom=None):
    """camera from the posed figure: the head (skull + hair, not hands) sets bust and face, the whole body and a margin set hero and win"""
    dg = bpy.context.evaluated_depsgraph_get(); P, W = [], []
    for o in F.meshes:
        ev = o.evaluated_get(dg).data; n = len(ev.vertices); a = np.empty(n * 3, np.float32); ev.vertices.foreach_get('co', a); M = np.array(o.matrix_world); P.append(a.reshape(n, 3) @ M[:3, :3].T + M[:3, 3])
        w = np.empty(n, np.float32); o.data.attributes['whead'].data.foreach_get('value', w); W.append(w)
    P = np.concatenate(P); W = np.concatenate(W); hd = P[W > .6]; hlo, hhi = hd.min(0), hd.max(0); lo, hi = P.min(0), P.max(0); cam = F.cam; el = 0.
    if kind == 'bust':  h = 1.02; cz = hhi[2] + .055 * h - h / 2; cx = (hlo[0] + hhi[0]) / 2 * .55 + (lo[0] + hi[0]) / 2 * .45
    elif kind == 'face': hh = hhi[2] - hlo[2]; h = min(max(hh * 1.26, (hhi[0] - hlo[0]) * 1.22), .92); cz = hhi[2] + .05 * h - h / 2; cx = (hlo[0] + hhi[0]) / 2
    elif kind in ('hero', 'gut'): h = 2.02; cz = -.075 + h / 2; cx = (lo[0] + hi[0]) / 2 * .5 + (hlo[0] + hhi[0]) / 2 * .5
    else:
        h = max(2.10, (hi[2] + .10) * 1.04, (hi[0] - lo[0]) * 1.5 * 1.06); cz = -.08 + h / 2; cx = (lo[0] + hi[0]) / 2
    aspect = SIZE[kind][0] / SIZE[kind][1]; dist = h * 85 / 36; tilt = {'bust': .02, 'face': .0, 'hero': .16, 'win': -.10, 'roar': -.10, 'gut': .16}[kind]
    cam.location = (cx, -dist, cz + tilt); cam.rotation_euler = (Vector((cx, 0, cz)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.sensor_fit = 'AUTO'
    F.frame = dict(h=h, cx=cx, cz=cz); up()
    if zoom:      # preview only: look closely at one hand (zoom=Right,Left)
        c = wpos(F, zoom + 'HandMiddle1') if zoom in ('Right', 'Left') else Vector(((hlo[0] + hhi[0]) / 2, 0, hlo[2] + (hhi[2] - hlo[2]) * (.9 if zoom == 'Brow' else .30))); cam.location = c + Vector((0, -dist, .1)); cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 85 * h / .40


def shoot(name, w, h, samples, denoise=True):
    if A.get('dry'): print('DRY', name, w, h, flush=True); return np.ones((h, w, 4), np.float32)
    sc = bpy.context.scene; sc.render.resolution_x = w; sc.render.resolution_y = h; sc.cycles.samples = samples; sc.cycles.use_denoising = denoise; f = os.path.join(OUT, '_' + name + '.exr'); sc.render.filepath = f; t = time.time(); bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f); im.colorspace_settings.name = 'Non-Color'; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); a = a.reshape(h, w, 4)[::-1].copy(); print('SHOT', name, w, h, samples, round(time.time() - t), 's', flush=True)
    if A.get('exr') != '1': os.remove(f)
    return a


def srgb8(x): return (np.clip(x, 0, 1) * 255 + .5).astype(np.uint8)


def save(a, name, q):
    """EXR premultiplied linear -> graded straight-alpha webp"""
    al = np.clip(a[:, :, 3:4], 0, 1); c = a[:, :, :3] / np.maximum(al, 1e-4); c = np.where(al > .002, c, 0); out = np.concatenate([curve(c), al], 2); Image.fromarray(srgb8(out), 'RGBA').save(os.path.join(OUT, name + '.webp'), quality=q, method=6, alpha_quality=92)
    print('OUT', name, os.path.getsize(os.path.join(OUT, name + '.webp')) // 1024, 'KB', flush=True)


def run(key):
    from bpy_extras.object_utils import world_to_camera_view as w2c
    F = None; was = None; meta = {}; figs = lambda v: [setattr(o, 'visible_camera', v) for o in F.meshes + F.darts]
    for kind in KINDS:
        md = MOOD.get(kind) if CH and os.path.exists(os.path.join(REPO, 's4/look/hands', key + '.json')) else None      # the rebuilt figures can change their face
        if F is None or md != was:
            fl = None
            if md: fl = '/tmp/castface_%s_%s.glb' % (key, md); subprocess.run([sys.executable, os.path.join(REPO, 'blender/lib/castface.py'), key, md, fl, os.path.join(CH, key + '.glb')], check=True)
            F = load(key, file=fl); studio(F); was = md
        for o in [o for o in bpy.data.objects if o.name.startswith('dart')]: bpy.data.objects.remove(o)
        pose(F, kind); frame(F, kind); w, h = SIZE[kind]; sc = bpy.context.scene; sc.render.resolution_x, sc.render.resolution_y = w, h; up()
        if len(F.badgew) == 3: meta[key + '_' + kind] = [round(v, 4) for p in F.badgew for v in (lambda q: (q.x, 1 - q.y))(w2c(sc, F.cam, p))]
        ss = 2 if kind == 'face' else 1; w, h = w * ss, h * ss
        if PREV: k = PREV / max(w, h); w, h = round(w * k), round(h * k); ss = 1
        a = shoot(key + '_' + kind, w, h, SAMPLES)
        if ss == 2: a = a.reshape(h // 2, 2, w // 2, 2, 4).mean((1, 3))
        save(a, key + '_' + kind, QUAL[kind])
        for z in [z for z in A.get('zoom', '').split(',') if z] if kind in FULL else []:
            ln = F.cam.data.lens; frame(F, kind, z); save(shoot(key + '_' + kind + '_z' + z, 320, 320, SAMPLES), key + '_' + kind + '_z' + z, 85); F.cam.data.lens = ln; frame(F, kind)
        if kind in FULL:      # contact shadow: the figure only casts
            F.floor.hide_render = False; figs(False); s = shoot(key + '_' + kind + '_sh', w // 2, h // 2, max(24, SAMPLES // 3)); figs(True); F.floor.hide_render = True
            al = np.clip(s[:, :, 3] * 1.15, 0, 1); z = np.zeros((*al.shape, 4), np.uint8); z[:, :, 3] = srgb8(al); Image.fromarray(z, 'RGBA').save(os.path.join(OUT, key + '_' + kind + '_shadow.webp'), quality=60, method=6, alpha_quality=70)
        sh = A.get('shirts', 'auto')
        if (sh == '1' or (sh == 'auto' and key in (MATES if F.final else PLAYERS))):
            val(F, 'GREY', 1.); g = shoot(key + '_' + kind + '_g', w, h, max(24, SAMPLES // 2)); val(F, 'GREY', 0.)
            for o in F.darts: o.is_holdout = True
            val(F, 'MASK', 1.); b = bpy.context.scene.view_settings; m = shoot(key + '_' + kind + '_m', w, h, 24, False); val(F, 'MASK', 0.)
            for o in F.darts: o.is_holdout = False
            mk = np.clip(m[:, :, 0], 0, 1); c = np.where(mk[:, :, None] > .004, g[:, :, :3] / np.maximum(g[:, :, 3:4], 1e-4), 0).mean(2); c = np.clip(c / LMAX, 0, 1) ** (1 / 2.2)      # stored: (light on a 40% grey shirt / 1.6) ^ 1/2.2
            Image.fromarray(np.dstack([srgb8(c)] * 3 + [srgb8(mk)]), 'RGBA').save(os.path.join(OUT, key + '_' + kind + '_shirt.webp'), quality=80, method=6, alpha_quality=80)
    json.dump(meta, open(os.path.join(OUT, key + '.json'), 'w'))


if __name__ == '__main__':
    for k in KEYS: run(k)
    print('CAST DONE', flush=True)
