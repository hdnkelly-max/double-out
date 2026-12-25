"""Scene reset, camera, light rigs and the develop step (one film curve, lens glow, vignette, grain) for the cards. All cards go through this, so they read as one shoot."""
import bpy, math, os, random, time
import numpy as np
from mathutils import Vector
import base as K, people as P
from base import light, kelvin, lin
OUT = os.environ.get('OUT', '/tmp/cards/out'); AR = 1050 / 750
CAM = {}

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); K.MATS.clear(); K.MGRP.clear(); P.IMG.clear(); CAM.clear(); CAM.update(ev=0., glow=.12, vig=.30, box=None, temp=0., sat=.94, lift=1., grain=.010, contrast=1.0, dmax=None)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; world((.012, .014, .02), 1.); return s
def world(col, k=1.): bg = next(n for n in bpy.context.scene.world.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (*col[:3], 1); bg.inputs[1].default_value = k
def sky(stops, k=1., sun=None, clouds=0., cam=1.):
    """vertical gradient sky: stops [(elevation 0..1, '#hex')], soft clouds; sun = (dir, power, colour, size)"""
    nt = bpy.context.scene.world.node_tree; nt.nodes.clear(); n = P.NB(nt); tc = n.new('TexCoord'); sp = n.new('SeparateXYZ'); n.put(sp.inputs[0], tc.outputs['Generated']); z = sp.outputs[2]; cr = n.new('ValToRGB'); n.put(cr.inputs[0], n.m('ADD', z, 0.)); e = cr.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for i, q in enumerate(stops): e[i].position = q[0]; e[i].color = (*P.hx(q[1]), 1)
    c = cr.outputs[0]
    if clouds:
        v = n.new('VectorMath', operation='DIVIDE'); n.put(v.inputs[0], tc.outputs['Generated']); cb = n.new('CombineXYZ'); q = n.m('ADD', z, .12); [n.put(cb.inputs[i], q) for i in range(3)]; n.put(v.inputs[1], cb.outputs[0]); no = n.noise(n.scale(v.outputs[0], (1.1, 1.1, 0)), 1.6, 9, .62); m = n.mul(n.ramp(no, .48, .72), n.ramp(z, .0, .10), clouds); cc = stops[0][1] if len(stops[0]) < 3 else stops[0][2]; c = n.mix(m, c, n.mix(.55, P.hx(cc), (1., .93, .88)))
    bg = n.new('Background'); n.put(bg.inputs[0], c); bg.inputs[1].default_value = k; o = n.new('OutputWorld'); nt.links.new(bg.outputs[0], o.inputs[0])
    if sun: d, p, col, sz = sun; l = bpy.data.lights.new('sun', 'SUN'); l.energy = p; l.color = col; l.angle = math.radians(sz); o = bpy.data.objects.new('sun', l); bpy.context.scene.collection.objects.link(o); o.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler()

def shot(look, size, az=0, el=4, lens=75, f=2., roll=0, focus=None, up=0.):
    """look = point at the middle of the picture, size = picture height in metres there, az + = camera moves to screen right, el = looks down by; up shifts the subject up the frame (fraction)"""
    h = 34.; vf = 2 * math.atan(h / 2 / lens); D = size / 2 / math.tan(vf / 2); a, e = math.radians(az), math.radians(el); L = Vector(look); loc = L + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * D
    c = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', c); bpy.context.scene.collection.objects.link(o); o.location = loc; q = (L - loc).to_track_quat('-Z', 'Y'); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q @ __import__('mathutils').Quaternion((0, 0, 1), math.radians(roll)); c.sensor_fit = 'VERTICAL'; c.sensor_height = h; c.lens = lens; c.clip_start = .005; c.clip_end = 2000; c.shift_y = -up
    fd = (Vector(focus) - loc).dot((L - loc).normalized()) if focus is not None else D
    if f: c.dof.use_dof = True; c.dof.focus_distance = fd; c.dof.aperture_fstop = f; c.dof.aperture_blades = 9; c.dof.aperture_rotation = .3
    bpy.context.scene.camera = o; CAM['fd'] = fd; CAM['size'] = size; return o

def boxfront(kind):
    """the living-miniature front for epic and legendary cards: a real moulding with depth, seen in the camera's own frame, and an engraved-label plate at the base (the game writes the name on it)"""
    from mathutils import Matrix
    bpy.context.view_layer.update(); cam = bpy.context.scene.camera; Z = CAM['size']; vf = 17. / cam.data.lens; d = CAM['fd'] - .34 * Z; hh = d * vf; hw = hh * 750 / 1050; W = K.World(9); L = kind == 'legendary'
    K.wood('wd_box', '#1c0d06', '#4a2712', '#7a4824', rough=(.12, .28), coat=1., wear=.35, dirt=.3, tone=.1); K.simple('lac_box', '#0b0c0f', .16, coat=1., bump=.05, var=.1); K.metal('gold_box', '#dba843', .15, '#6e4a14', .3); K.metal('br_box', '#c99a45', .20, '#5a3a12', .4)
    s = hh / .64      # moulding sizes were drawn for a bust card (half height .64 m)
    x0, x1, y0, y1, R = -hw * .925, hw * .925, -hh * .585, hh * .945, hw * .09; per = []
    for cx, cy, a0 in ((x1 - R, y1 - R, 0), (x0 + R, y1 - R, 90), (x0 + R, y0 + R, 180), (x1 - R, y0 + R, 270)):
        for i in range(9): a = math.radians(a0 + i * 90 / 8); per.append((cx + R * math.cos(a), cy + R * math.sin(a), math.cos(a), math.sin(a)))
    per.append(per[0]); t = .20 * Z; body = 'wd_box' if L else 'lac_box'; bead = 'gold_box' if L else 'br_box'
    def ring(m, prof):
        n = len(per); V = np.array([[(px + nx * o, py + ny * o, c) for o, c in prof] for px, py, nx, ny in per]); T = np.gradient(np.array(prof, float), axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.array([[(-T[j][1] * nx, -T[j][1] * ny, T[j][0]) for j in range(len(prof))] for px, py, nx, ny in per]); k = len(prof)
        W._put(m, V.reshape(-1, 3), N.reshape(-1, 3), [[i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1] for i in range(n - 1) for j in range(k - 1)])
    W.st.append(cam.matrix_world @ Matrix.Translation((0, 0, -d)))
    ring(body, [(0, -t), (0, -t * .5), (0, -.012 * s), (.002 * s, -.004 * s), (.007 * s, 0)]); ring(bead, [(.007 * s, 0), (.008 * s, .003 * s), (.011 * s, .0055 * s), (.014 * s, .003 * s), (.015 * s, 0)]); ring(body, [(.015 * s, 0), (.022 * s, .0015 * s), (.6 * s, .0015 * s)]); ring(bead, [(.0262 * s, .0015 * s), (.0268 * s, .0028 * s), (.0282 * s, .0028 * s), (.0288 * s, .0015 * s)])
    W.box(body, (hw * 2.8, hh * .9, .01 * s), (0, -hh * 1.12, -.0035 * s), r=.001)
    pw, ph, py = hw * 1.66, hh * .262, -hh * .795; W.box(bead, (pw, ph, .010 * s), (0, py, .005 * s), r=.004 * s, seg=4)
    for a, b in ((-1, -1), (1, -1), (-1, 1), (1, 1)): p = (a * (pw / 2 - .020 * s), py + b * (ph / 2 - .018 * s), .0098 * s); W.lathe(bead, [(0, .0026 * s), (.004 * s, .0022 * s), (.0058 * s, 0)], p, seg=16); W.box('void' if 'void' in K.MATS else (K.simple('void', '#020202', 1., spec=0., bump=0.) or 'void'), (.0085 * s, .0010 * s, .0006 * s), (p[0], p[1], p[2] + .0025 * s), (0, 0, .5 + a), r=.0001)
    W.st.pop(); ob = list(W.build().values()); col = bpy.data.collections.new('boxfront'); bpy.context.scene.collection.children.link(col)
    for o in ob: o.visible_shadow = False; o.visible_diffuse = False; col.objects.link(o)
    m = cam.matrix_world; q = lambda x, y, z: m @ Vector((x, y, z)); c = q(0, 0, -d)
    for p, w, cl, sz in (((-hw * 1.5, hh * 1.9, -d + 1.1 * Z), 26, (1., .90, .78), .7), ((hw * 2.2, -hh * .4, -d + .7 * Z), 9, (.72, .84, 1.), .5), ((0, hh * .5, -d + 1.9 * Z), 7, (1., .95, .9), 1.6)):
        o = light('AREA', q(*p), w * Z * Z, cl, sz * Z, c, name='boxl')
        try: o.light_linking.receiver_collection = col
        except Exception as e: print('light linking', e); o.data.energy *= .25

def rel(look, az, el, d): a, e = math.radians(az), math.radians(el); return Vector(look) + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * d
def key(look, az=-42, el=38, d=1.7, p=70, col=(1., .82, .62), size=.7, **k): return light('AREA', rel(look, az, el, d), p, col, size, look, name='key', **k)
RIGS = dict(   # key colour K, key W, fill W + colour, rims [(az, el, W, colour, size)]
    pub=dict(k=4100, key=74, fill=(12, (1., .84, .68)), rims=[(142, 28, 60, (.50, .68, 1.), .7), (-150, 40, 40, kelvin(2700), .5)]),
    pubcool=dict(k=4600, key=72, fill=(12, (.8, .88, 1.)), rims=[(140, 30, 75, (.45, .65, 1.), .7), (-145, 35, 45, kelvin(2600), .5)]),
    moody=dict(k=3700, key=66, fill=(5, (.7, .8, 1.)), rims=[(138, 30, 85, (.38, .58, 1.), .6), (-140, 36, 30, kelvin(2300), .4)]),
    red=dict(k=4600, key=62, fill=(11, (1., .8, .76)), rims=[(138, 24, 150, (1., .10, .08), .8), (-140, 34, 90, (.45, .66, 1.), .7)]),
    stage=dict(k=5200, key=66, fill=(12, (.84, .88, 1.)), rims=[(140, 26, 130, (.36, .55, 1.), .8), (-142, 30, 110, (1., .62, .25), .7)]),
    gold=dict(k=4300, key=66, fill=(11, (1., .88, .76)), rims=[(140, 28, 140, (1., .60, .20), .8), (-140, 28, 120, (1., .72, .34), .7)]),
    green=dict(k=4800, key=62, fill=(11, (.86, 1., .9)), rims=[(138, 24, 130, (.10, 1., .28), .8), (-140, 32, 90, (1., .80, .22), .7)]),
    neon=dict(k=4300, key=52, fill=(10, (.66, .66, 1.)), rims=[(130, 16, 150, (1., .08, .55), .8), (-135, 20, 130, (.05, .75, 1.), .8)]),
    hall=dict(k=4600, key=64, fill=(9, (.9, .95, 1.)), rims=[(140, 34, 70, (.75, .86, 1.), .9), (-140, 40, 45, (1., .9, .78), .7)]),
    day=dict(k=5600, key=30, fill=(6, (.75, .86, 1.)), rims=[(140, 30, 60, (1., .88, .70), .9)]),
    sunset=dict(k=4300, key=34, fill=(5, (.62, .70, 1.)), rims=[(136, 14, 150, (1., .48, .18), .7), (-150, 24, 60, (1., .55, .42), .7)]),
    night=dict(k=3800, key=58, fill=(9, (.6, .7, 1.)), rims=[(138, 26, 90, (.32, .50, 1.), .7), (-140, 26, 40, kelvin(2300), .5)]))
def rig(name, look, k=1., az=-42, el=38, key_k=1., rim_k=1., scale=1., flip=False):
    """three to four soft lamps on the subject. scale: distances for bigger or smaller subjects; watts follow"""
    R = RIGS[name]; g = -1 if flip else 1; s2 = scale * scale * k
    key(look, az * g, el, 1.75 * scale, R['key'] * s2 * key_k, kelvin(R['k']), .75 * scale); w, c = R['fill']; light('AREA', rel(look, 26 * g, 6, 2.2 * scale), w * s2, c, 1.6 * scale, look, name='fill')
    for a, e, p, c, z in R['rims']: light('AREA', rel(look, a * g, e, 1.7 * scale), p * s2 * rim_k, c, z * scale, look, name='rim', size_y=z * scale * 1.8)

def setup(samples):
    s = bpy.context.scene; c = s.cycles; c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .012 if samples > 100 else .05; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'ACCURATE' if samples > 60 else 'FAST'
    c.max_bounces = 8; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.transmission_bounces = 8; c.transparent_max_bounces = 24; c.sample_clamp_indirect = 5.; c.sample_clamp_direct = 0.; c.caustics_reflective = False; c.caustics_refractive = False; c.blur_glossy = .8; c.use_light_tree = True
    s.render.use_persistent_data = False; s.render.film_transparent = False; s.view_settings.view_transform = 'Raw'

def passes(d):
    s = bpy.context.scene; vl = bpy.context.view_layer; vl.use_pass_z = True; t = bpy.data.node_groups.new('comp', 'CompositorNodeTree'); s.compositing_node_group = t; s.render.use_compositing = True; t.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    rl = t.nodes.new('CompositorNodeRLayers'); go = t.nodes.new('NodeGroupOutput'); t.links.new(rl.outputs['Image'], go.inputs[0]); fo = t.nodes.new('CompositorNodeOutputFile'); fo.directory = d; fo.file_name = ''; fo.format.media_type = 'IMAGE'; fo.format.file_format = 'OPEN_EXR'; fo.format.color_mode = 'RGB'; fo.format.color_depth = '32'; fo.format.exr_codec = 'ZIP'
    for n, o in (('rgb', 'Image'), ('z', 'Depth')): fo.file_output_items.new('RGBA', n); t.links.new(rl.outputs[o], fo.inputs[n])

def render(cid, w, samples, conf):
    """-> scene-linear picture and depth"""
    CAM.update({k: v for k, v in conf.items() if k in CAM or k in ('focus',)}); s = bpy.context.scene; setup(samples); s.render.resolution_x = w; s.render.resolution_y = round(w * AR); s.render.resolution_percentage = 100; d = os.path.join(K.TMP, 'r_' + cid); os.makedirs(d, exist_ok=True); passes(d); s.render.filepath = os.path.join(d, 'x.png'); s.render.image_settings.file_format = 'PNG'
    bpy.ops.render.render(write_still=False); f = {n: next(os.path.join(d, q) for q in sorted(os.listdir(d)) if q.startswith(n) and q.endswith('.exr')) for n in ('rgb', 'z')}; a, z = K.load_exr(f['rgb']), K.load_exr(f['z'])[:, :, 0]
    for q in f.values(): os.remove(q)
    return a, z

def develop(a, cid):
    """linear -> display, 0..1: exposure, warm or cool shift, lens glow, film curve, a neutral near-black floor, vignette, grain"""
    h, w = a.shape[:2]; s = w / 750; a = np.maximum(a, 0) * 2 ** CAM['ev']; t = CAM['temp']; a = a * np.array([1 + .16 * t, 1 + .02 * t, 1 - .16 * t]); a = np.minimum(a, 60.)
    g = CAM['glow']; hi = np.maximum(a - .9, 0); hi = np.minimum(hi, 14); a = a + g * (.55 * K.blur(hi, 5 * s) + .55 * K.blur(hi, 20 * s) + .5 * K.blur(hi, 70 * s))
    yy, xx = np.mgrid[0:h, 0:w]; r = np.hypot((xx - w / 2) / (w * .62), (yy - h * .44) / (h * .62)); a = a * (1 - CAM['vig'] * np.clip(r - .45, 0, 1) ** 1.6)[..., None]
    d = K.film(a, False); L = (d @ np.array([.2126, .7152, .0722]))[..., None]; d = L + (d - L) * CAM['sat']
    if CAM['contrast'] != 1: d = np.clip((d - .4) * CAM['contrast'] + .4, 0, 1)
    fl = np.array([.030, .030, .034]) * CAM['lift']; d = fl + (1 - fl) * d; rg = np.random.default_rng(sum(map(ord, cid))); gr = rg.normal(0, CAM['grain'], (h, w, 1)); return np.clip(d + gr * (1 - np.abs(L - .35)), 0, 1)

def depth8(z):
    """near white, far black, focus plane at about .62: drives the parallax and keeps foil off the subject"""
    fd = CAM['fd']; z = np.where(z > 1e6, 1e6, z); k = CAM['size']; n = 1 / (1 + np.exp(np.clip((z - fd - .30 * k) / (.17 * k), -30, 30))); near = np.clip((fd - .22 * k - z) / (.5 * k), 0, 1); return np.clip(.86 * n + .14 * near, 0, 1)
