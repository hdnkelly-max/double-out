"""TOPS product studio: shared mesh, material, light, camera and export helpers (bpy 5.3, Cycles CPU).
Units: 1 blender unit = 1 cm. ENV: OUT output dir, PREV=1 quick preview (480 px max, 24 samples)."""
import bpy, numpy as np, math, os, tempfile
from mathutils import Vector, Matrix
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from bpy_extras.object_utils import world_to_camera_view
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('OUT', '/tmp/pp/out'); PREV = os.environ.get('PREV') == '1'
TMP = tempfile.mkdtemp(prefix='props'); _n = [0]
def font(n, s): return ImageFont.truetype(f'{HERE}/fonts/{n}.ttf', s)
def hexc(h):
    """sRGB hex -> linear rgb tuple"""
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def rgb8(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def sstep(a, b, x): t = np.clip((x - a) / (b - a + 1e-9), 0, 1); return t * t * (3 - 2 * t)

def reset(w, h, spp=256, view='AgX', look='AgX - Medium High Contrast', exposure=0.0, ss=1.5):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'
    if PREV: k = min(1, (640 if os.environ.get('GITHUB_ACTIONS') else 480) / max(w, h)); w, h, spp, ss = int(w * k), int(h * k), 48 if os.environ.get('GITHUB_ACTIONS') else 24, 1
    c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .01; c.use_denoising = True
    try: c.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    c.max_bounces = 12; c.glossy_bounces = 6; c.transmission_bounces = 12; c.caustics_reflective = False; c.caustics_refractive = False; c.blur_glossy = .4
    c.sample_clamp_indirect = 8; c.film_transparent_glass = True; c.film_transparent_roughness = .2
    sc.render.film_transparent = True; sc.render.resolution_x = int(w * ss); sc.render.resolution_y = int(h * ss); sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '8'
    sc.view_settings.view_transform = view; sc.view_settings.look = look; sc.view_settings.exposure = exposure
    sc.render.threads_mode = 'AUTO'; sc['fw'] = w; sc['fh'] = h
    return sc

def world(top=(.05, .055, .065), bot=(.01, .01, .012), k=1.0):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; N = nt.nodes; N.clear()
    o = N.new('ShaderNodeOutputWorld'); b = N.new('ShaderNodeBackground'); r = N.new('ShaderNodeValToRGB'); s = N.new('ShaderNodeSeparateXYZ'); g = N.new('ShaderNodeTexCoord'); m = N.new('ShaderNodeMapRange')
    m.inputs[1].default_value = -1; nt.links.new(g.outputs['Generated'], s.inputs[0]); nt.links.new(s.outputs[2], m.inputs[0]); nt.links.new(m.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs[0]); nt.links.new(b.outputs[0], o.inputs[0])
    r.color_ramp.elements[0].color = (*bot, 1); r.color_ramp.elements[1].color = (*top, 1); b.inputs[1].default_value = k

def link(ob): bpy.context.scene.collection.objects.link(ob); return ob
def grid_mesh(name, P, wrap_u=False, uv=None, planar_uv=False, attrs=None, smooth=True, cap=False):
    """P: (nv, nu, 3). faces between rows/cols; wrap_u closes columns."""
    nv, nu = P.shape[:2]; idx = np.arange(nv * nu).reshape(nv, nu)
    j = np.arange(nu if wrap_u else nu - 1); j2 = (j + 1) % nu
    a = idx[:-1][:, j]; b = idx[:-1][:, j2]; c = idx[1:][:, j2]; d = idx[1:][:, j]
    F = np.stack([a, b, c, d], -1).reshape(-1, 4)
    me = bpy.data.meshes.new(name); me.vertices.add(nv * nu); me.vertices.foreach_set('co', P.astype(np.float32).ravel())
    me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel().astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32))
    if uv is not None:
        L = me.uv_layers.new(name='UV'); U = uv.reshape(-1, 2)[F.ravel()].astype(np.float32)
        if wrap_u and not planar_uv: U = U.reshape(-1, 4, 2); w = U[:, 1, 0] < U[:, 0, 0]; U[w, 1, 0] += 1; U[w, 2, 0] += 1; U = U.reshape(-1, 2)
        L.uv.foreach_set('vector', U.ravel())
    for k, v in (attrs or {}).items():
        A = me.color_attributes.new(name=k, type='FLOAT_COLOR', domain='POINT'); A.data.foreach_set('color', v.reshape(-1, 4).astype(np.float32).ravel())
    me.update(calc_edges=True); me.validate(clean_customdata=False)
    if smooth: me.polygons.foreach_set('use_smooth', np.ones(len(F), dtype=bool))
    return link(bpy.data.objects.new(name, me))
def poly_mesh(name, V, F, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); me.update(); ob = link(bpy.data.objects.new(name, me))
    if smooth: me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), dtype=bool))
    return ob
def lathe_x(name, prof, seg=96, **k):
    """prof [(x, r)] revolved about X"""
    p = np.array(prof, float); a = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    P = np.stack([np.repeat(p[:, :1], seg, 1), p[:, 1:] * np.cos(a), p[:, 1:] * np.sin(a)], -1); return grid_mesh(name, P, True, **k)
def lathe_z(name, prof, seg=160, **k):
    """prof [(r, z)] revolved about Z"""
    p = np.array(prof, float); a = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    P = np.stack([p[:, :1] * np.cos(a), p[:, :1] * np.sin(a), np.repeat(p[:, 1:], seg, 1)], -1); return grid_mesh(name, P, True, **k)
def catmull(pts, n=12, closed=False):
    p = np.array(pts, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]) if not closed else np.vstack([p[-1], p, p[0], p[1]]); out = []
    for i in range(1, len(q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = q[i - 1], q[i], q[i + 1], q[i + 2]; out.append(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    if not closed: out.append(p[-1])
    return np.array(out)
def rounded(prof, r=.03, n=4):
    """round every corner of an open 2D profile"""
    p = [np.array(x, float) for x in prof]; out = [p[0]]
    for i in range(1, len(p) - 1):
        a, b, c = p[i - 1], p[i], p[i + 1]; u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        if lu < 1e-6 or lv < 1e-6: continue
        k = min(r, lu * .45, lv * .45); s, e = b + u / lu * k, b + v / lv * k
        for t in np.linspace(0, 1, n + 1): out.append((1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e)
    out.append(p[-1]); return np.array(out)
def sweep(name, path, rad, seg=20, flat=1.0, closed=False, up=(0, 1, 0)):
    """tube along path (n,3); rad scalar or per-point; flat squashes the binormal axis"""
    P = np.array(path, float); n = len(P); rad = np.broadcast_to(np.array(rad, float), (n,)); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
    U = np.array(up, float); B = np.cross(T, U); B /= np.linalg.norm(B, axis=1)[:, None] + 1e-9; Nn = np.cross(B, T); a = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    R = P[:, None] + rad[:, None, None] * (np.cos(a)[None, :, None] * B[:, None] + flat * np.sin(a)[None, :, None] * Nn[:, None]); return grid_mesh(name, R, True)

def img(pil, name=None, noncolor=False):
    _n[0] += 1; f = f'{TMP}/{name or "t"}{_n[0]}.png'; pil.save(f); i = bpy.data.images.load(f)
    if noncolor: i.colorspace_settings.name = 'Non-Color'
    return i
def mat(name, base=(.8, .8, .8), metal=0., rough=.4, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*base[:3], 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    alias = dict(coat='Coat Weight', coatr='Coat Roughness', aniso='Anisotropic', trans='Transmission Weight', ior='IOR', sheen='Sheen Weight', sss='Subsurface Weight', spec='Specular IOR Level')
    for a, v in k.items(): b.inputs[alias.get(a, a)].default_value = v
    return m
def bs(m): return m.node_tree.nodes['Principled BSDF']
def bump(m, scale=(1, 1, 1), nscale=20, strength=.1, dist=.01, detail=3, coord='Object', kind='noise'):
    nt = m.node_tree; N = nt.nodes; tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale
    t = N.new('ShaderNodeTexNoise' if kind == 'noise' else 'ShaderNodeTexVoronoi'); t.inputs['Scale'].default_value = nscale
    if kind == 'noise': t.inputs['Detail'].default_value = detail
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = dist
    nt.links.new(tc.outputs[coord], mp.inputs[0]); nt.links.new(mp.outputs[0], t.inputs['Vector']); nt.links.new(t.outputs[0], bp.inputs['Height'])
    old = bs(m).inputs['Normal'].links; 
    if old: nt.links.new(old[0].from_socket, bp.inputs['Normal'])
    nt.links.new(bp.outputs[0], bs(m).inputs['Normal']); return t
def rough_noise(m, lo, hi, nscale=6, scale=(1, 1, 1), detail=6, coord='Object'):
    nt = m.node_tree; N = nt.nodes; tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale; t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = nscale; t.inputs['Detail'].default_value = detail
    r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = .3; r.inputs[2].default_value = .7; r.inputs[3].default_value = lo; r.inputs[4].default_value = hi
    nt.links.new(tc.outputs[coord], mp.inputs[0]); nt.links.new(mp.outputs[0], t.inputs['Vector']); nt.links.new(t.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], bs(m).inputs['Roughness'])
def tex(m, pil, into='Base Color', noncolor=False, interp='Cubic', ext='EXTEND', uv=None):
    nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = img(pil, noncolor=noncolor); t.interpolation = interp; t.extension = ext
    if uv: u = nt.nodes.new('ShaderNodeUVMap'); u.uv_map = uv; nt.links.new(u.outputs[0], t.inputs[0])
    if into: nt.links.new(t.outputs[0], bs(m).inputs[into])
    return t
def setm(ob, m): ob.data.materials.clear(); ob.data.materials.append(m); return ob
def solid(ob, th, off=0): x = ob.modifiers.new('s', 'SOLIDIFY'); x.thickness = th; x.offset = off; return ob
def bevel(ob, w=.02, seg=3, ang=35): x = ob.modifiers.new('b', 'BEVEL'); x.width = w; x.segments = seg; x.limit_method = 'ANGLE'; x.angle_limit = math.radians(ang); x.harden_normals = False; return ob
def box(name, sx, sy, sz, loc=(0, 0, 0), bev=.02):
    x, y, z = sx / 2, sy / 2, sz / 2; V = [(a * x, b * y, c * z) for c in (-1, 1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    ob = poly_mesh(name, V, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); ob.location = loc
    if bev: bevel(ob, bev)
    return ob

def softbox(center, target, w, h, power, color=(1, 1, 1), edge=.25, roll=0, along=None, name='sb', long_fade=0):
    """emissive card with soft fall off at its edges: this is what gives metal its long smooth reflections. along = direction of its width axis."""
    c = Vector(center); t = Vector(target); n = (t - c).normalized()
    x = Vector(along).normalized() if along is not None else (n.cross(Vector((0, 0, 1))) if abs(n.z) < .98 else Vector((1, 0, 0))).normalized()
    x = (x - n * x.dot(n)).normalized(); y = n.cross(x); 
    ob = poly_mesh(name, [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)])
    ob.matrix_world = Matrix.Translation(c) @ Matrix((x, y, n)).transposed().to_4x4() @ Matrix.Rotation(roll, 4, 'Z')
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; N.clear(); o = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (*color, 1)
    tc = N.new('ShaderNodeTexCoord'); s = N.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], s.inputs[0])
    def fade(sock, half, ed):
        a = N.new('ShaderNodeMath'); a.operation = 'ABSOLUTE'; nt.links.new(sock, a.inputs[0]); r = N.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; r.inputs[1].default_value = half; r.inputs[2].default_value = half * (1 - ed); r.inputs[3].default_value = 0; r.inputs[4].default_value = 1; nt.links.new(a.outputs[0], r.inputs[0]); return r.outputs[0]
    mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; nt.links.new(fade(s.outputs[0], w / 2, max(edge * .6, long_fade)), mu.inputs[0]); nt.links.new(fade(s.outputs[1], h / 2, edge), mu.inputs[1])
    m2 = N.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; m2.inputs[1].default_value = power; nt.links.new(mu.outputs[0], m2.inputs[0]); nt.links.new(m2.outputs[0], e.inputs[1])
    tr = N.new('ShaderNodeBsdfTransparent'); gm = N.new('ShaderNodeNewGeometry'); mx = N.new('ShaderNodeMixShader'); nt.links.new(gm.outputs['Backfacing'], mx.inputs[0]); nt.links.new(e.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0])
    setm(ob, m); ob.visible_camera = False; ob.visible_shadow = False; return ob

def only(lights, obs, name='grp'):
    """light linking: these softboxes light only these objects"""
    c = bpy.data.collections.new(name)
    for o in obs: c.objects.link(o)
    for l in lights: l.light_linking.receiver_collection = c
def camera(loc, look, lens=100, sensor=36, fstop=None, focus=None):
    c = bpy.data.cameras.new('cam'); o = link(bpy.data.objects.new('cam', c)); c.lens = lens; c.sensor_width = sensor; c.clip_start = .1; c.clip_end = 2000
    o.location = loc; d = Vector(look) - Vector(loc); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.camera = o
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = (Vector(focus if focus is not None else look) - Vector(loc)).length
    bpy.context.view_layer.update(); return o
def bounds2d(obs):
    sc = bpy.context.scene; cam = sc.camera; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); L = [9, 9, -9, -9]
    for ob in obs:
        ev = ob.evaluated_get(dg); me = ev.data; n = len(me.vertices)
        if not n: continue
        co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[::max(1, n // 6000)]
        M = np.array(cam.matrix_world.inverted() @ ob.matrix_world); q = co @ M[:3, :3].T + M[:3, 3]
        fr = cam.data.view_frame(scene=sc); w = max(abs(v.x) for v in fr); h = max(abs(v.y) for v in fr); d = -fr[0].z; cx = (fr[0].x + fr[2].x) / 2; cy = (fr[0].y + fr[2].y) / 2; w = abs(fr[0].x - fr[2].x) / 2; h = abs(fr[0].y - fr[2].y) / 2
        x = (q[:, 0] / -q[:, 2] * d - cx) / (2 * w) + .5; y = (q[:, 1] / -q[:, 2] * d - cy) / (2 * h) + .5
        L = [min(L[0], x.min()), min(L[1], y.min()), max(L[2], x.max()), max(L[3], y.max())]
    return L
def fit(obs, fill=(.95, .95), anchor=(.5, .5), scale=1.0):
    """zoom and shift the lens so the objects fill the frame. anchor (.5, 0): stands on the bottom edge."""
    cam = bpy.context.scene.camera; sc = bpy.context.scene; W, H = sc.render.resolution_x, sc.render.resolution_y; big = max(W, H)
    for _ in range(4):
        x0, y0, x1, y1 = bounds2d(obs); k = min(fill[0] / (x1 - x0), fill[1] / (y1 - y0)) * scale; cam.data.lens *= k
        x0, y0, x1, y1 = bounds2d(obs); mx, my = (1 - fill[0]) / 2, (1 - fill[1]) / 2
        tx = .5 if anchor[0] == .5 else 0; cx = (x0 + x1) / 2 - .5; cy = (y0 + y1) / 2 - .5 if anchor[1] == .5 else y0 - my
        cam.data.shift_x += cx * W / big; cam.data.shift_y += cy * H / big
def render(path, kb=60, sharp=.5, thumb=0):
    sc = bpy.context.scene; f = f'{TMP}/r.png'; sc.render.filepath = f; bpy.ops.render.render(write_still=True)
    im = Image.open(f).convert('RGBA'); w, h = sc['fw'], sc['fh']
    if im.size != (w, h):
        a = np.asarray(im).astype(np.float32) / 255; a[..., :3] *= a[..., 3:]; ch = [Image.fromarray(a[..., i]).resize((w, h), Image.LANCZOS) for i in range(4)]; a = np.stack([np.asarray(c) for c in ch], -1); al = np.clip(a[..., 3:], 0, 1); a[..., :3] = np.where(al > .003, a[..., :3] / np.maximum(al, .003), 0); a[..., 3:] = al; im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')
    if sharp: r, g, b, a = im.split(); im2 = Image.merge('RGB', (r, g, b)).filter(ImageFilter.UnsharpMask(.8, int(sharp * 100), 1)); im = Image.merge('RGBA', (*im2.split(), a))
    save_webp(im, path, kb)
    if thumb: t = im.copy(); t.thumbnail((thumb, 9999), Image.LANCZOS); save_webp(t, path[:-5] + '_t.webp', thumb / 24)
    if os.environ.get('KEEP'): im.save(path[:-5] + '.png')
def save_webp(im, path, kb):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    for q in (95, 92, 88, 84, 80, 76, 72, 66, 60, 52, 44):
        im.save(path, 'WEBP', quality=q, method=6, alpha_quality=90 if q > 60 else 80)
        if os.path.getsize(path) <= kb * 1024: break
    print('saved', path, im.size, os.path.getsize(path) // 1024, 'KB q', q, flush=True)
