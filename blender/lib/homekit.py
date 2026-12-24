"""TOPS home sets: the shared camera, the hero-wall grid and the procedural PBR kit (no downloaded textures).
Plate space: x 0..1 across, y 0..1 down a 3:2 frame (the hub's .s4hh-stage box). The rendered picture runs past that box: y from T to B.
One camera for all homes: vanishing point (VX, VH), floor joint FJ (the same floor plane the rug / oche sprites were drawn for)."""
import bpy, math, random, os
import numpy as np
from mathutils import Vector, noise as mnoise
W, D, AR = 5.0, 4.6, 853 / 1280
VX, VH, FJ = .4531, .442, .703
PH = W * AR; H = (FJ - VH) * PH
T, B = -.35, 1.20
BOARD = (.4531, .30, .075)                       # centre, surround radius (x units)
CARD_X0, CARD_W, CARD_GX = .545, .042, .006
CARD_Y0, CARD_H, CARD_GY = .185, .0945, .014
CAB = (.705, .892)                               # trophy unit, outer
SHELF_Z = [1.36, .98, .60, .22]                  # shelf tops, metres (row 0 is the top one)
SHELF_D = .11                                    # a trophy stands this far off the wall

def px2x(px, d=0): return (px - VX) * W * (D - d) / D
def py2z(py, d=0): return H - (py - VH) * PH * (D - d) / D
def P3(px, py, d=0): return Vector((px2x(px, d), -d, py2z(py, d)))
def proj(v):
    k = D / (D + v[1]); return (VX + v[0] / W * k, VH + (H - v[2]) / PH * k)

# ------------------------------------------------------------------ scene
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; return sc
def camera(sc, width, t=T, b=B, x0=0., x1=1.):
    c = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', c); sc.collection.objects.link(o); sc.camera = o
    o.location = (0, -D, H); o.rotation_euler = (math.pi / 2, 0, 0)
    c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; c.lens = 36 * D / (W * (x1 - x0)); c.clip_start = .02; c.clip_end = 400
    c.shift_x = ((x0 + x1) / 2 - VX) / (x1 - x0); c.shift_y = -((t + b) / 2 - VH) * AR / (x1 - x0)
    c.dof.use_dof = True; c.dof.focus_distance = D - .35; c.dof.aperture_fstop = 5.6
    sc.render.resolution_x = width; sc.render.resolution_y = round(width * AR * (b - t) / (x1 - x0)); sc.render.resolution_percentage = 100
    return o
def finish(sc, samples):
    c = sc.cycles; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .01; c.use_denoising = True
    try: c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'ACCURATE'
    except Exception as e: print('denoise', e)
    c.max_bounces = 10; c.diffuse_bounces = 5; c.glossy_bounces = 5; c.transmission_bounces = 6; c.transparent_max_bounces = 16; c.sample_clamp_indirect = 8; c.sample_clamp_direct = 0; c.caustics_reflective = False; c.caustics_refractive = False; c.blur_glossy = .5
    try: c.sampling_pattern = 'TABULATED_SOBOL'; c.use_light_tree = True
    except Exception as e: print('pattern', e)
    sc.view_settings.view_transform = 'Standard'; f = sc.render.image_settings; f.file_format = 'OPEN_EXR'; f.color_depth = '32'; f.exr_codec = 'ZIP'; f.color_mode = 'RGBA'; sc.render.threads_mode = 'AUTO'
def shoot(sc, path):
    """render, and hand back the picture as linear light, row 0 at the top"""
    sc.render.filepath = path; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(path); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); os.remove(path); return a.reshape(h, w, 4)[::-1].copy()
P_ = .5
def curve(x): return np.power(1 - np.exp(-np.maximum(x, 0)), P_)          # the contract's one tone curve
def uncurve(v): return -np.log(np.maximum(1 - np.power(np.clip(v, 0, .9985), 1 / P_), 1e-6))
def to8(v, dither=True):
    n = (np.random.default_rng(1).random(v.shape[:2] + (1,)) - .5) if dither else 0
    return np.clip(v * 255 + n + .5, 0, 255).astype(np.uint8)
def save_webp(v, path, cap, q=88):
    from PIL import Image
    im = Image.fromarray(to8(v) if v.dtype != np.uint8 else v)
    while True:
        im.save(path, quality=q, method=6)
        if os.path.getsize(path) <= cap or q < 34: return im, q
        q -= 3
def depth_pass(sc, path, near=1.15, far=16.):
    """near white, far black, in disparity; the wall plane's own value goes in the json so the room can pivot on it"""
    m = bpy.data.materials.new('depth')
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); cd = nt.nodes.new('ShaderNodeCameraData'); nt.links.new(cd.outputs['View Z Depth'], e.inputs[1]); e.inputs[0].default_value = (1, 1, 1, 1); nt.links.new(e.outputs[0], o.inputs[0])
    vl = sc.view_layers[0]; vl.material_override = m; sc.camera.data.dof.use_dof = False; c = sc.cycles; k = (c.samples, c.use_denoising, c.max_bounces); c.samples = 8; c.use_denoising = False; c.max_bounces = 0
    hid = [q for q in bpy.data.objects if q.get('see')]; 
    for q in hid: q.hide_render = True
    z = shoot(sc, path)[..., 0]; vl.material_override = None; c.samples, c.use_denoising, c.max_bounces = k
    for q in hid: q.hide_render = False
    f = lambda zz: (1 / np.clip(zz, near, far) - 1 / far) / (1 / near - 1 / far); z[z <= 0] = far; return f(z), float(f(np.array(D)))
def world(sc, col, s):
    w = bpy.data.worlds.new('w'); sc.world = w
    try: w.use_nodes = True
    except Exception: pass
    bg = next((n for n in w.node_tree.nodes if n.type == 'BACKGROUND'), None) or w.node_tree.nodes.new('ShaderNodeBackground')
    bg.inputs[0].default_value = (*col, 1); bg.inputs[1].default_value = s
def link(o):
    bpy.context.scene.collection.objects.link(o); return o

# ------------------------------------------------------------------ lights
G = ['r']                       # the light group new lights and glowing materials join: r (rest), a, b
def grp(g): G[0] = g
def only(g):
    """leave only one group burning (light is additive: rest + a + b = the whole room, in linear light)"""
    for o in bpy.data.objects:
        if o.type == 'LIGHT': o.hide_render = g is not None and o.get('grp', 'r') != g
    for m in bpy.data.materials:
        if m.get('emn') is None: continue
        n = m.node_tree.nodes[m['emn']]; n.inputs[m['emi']].default_value = m['ems'] if g is None or m.get('grp', 'r') == g else 0
    w = bpy.context.scene.world
    if w:
        bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
        if 's0' not in w: w['s0'] = bg.inputs[1].default_value
        bg.inputs[1].default_value = w['s0'] if g in (None, 'r') else 0
def _tag(m, node, sock, s): m['grp'] = G[0]; m['emn'] = node.name; m['emi'] = sock; m['ems'] = s; return m
def area(loc, to, size, power, col, sy=None, spread=180, vis=False):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE' if sy else 'SQUARE'; l.size = size
    if sy: l.size_y = sy
    l.energy = power; l.color = col; l.spread = math.radians(spread)
    o = link(bpy.data.objects.new('a', l)); o['grp'] = G[0]; o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = vis; return o
def spot(loc, to, power, col, ang=45, blend=.6, r=.02):
    l = bpy.data.lights.new('s', 'SPOT'); l.energy = power; l.color = col; l.spot_size = math.radians(ang); l.spot_blend = blend; l.shadow_soft_size = r
    o = link(bpy.data.objects.new('s', l)); o['grp'] = G[0]; o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def point(loc, power, col, r=.03):
    l = bpy.data.lights.new('p', 'POINT'); l.energy = power; l.color = col; l.shadow_soft_size = r
    o = link(bpy.data.objects.new('p', l)); o['grp'] = G[0]; o.location = loc; return o
WARM, AMBER, NEUT, COOL, BLUE = (1, .70, .42), (1, .52, .20), (1, .90, .78), (.70, .84, 1), (.42, .60, 1)

# ------------------------------------------------------------------ materials
def _mat(name):
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(b.outputs[0], o.inputs[0]); return m, nt, b
def lin(h):
    if isinstance(h, str) and len(h) == 4: h = '#' + ''.join(c * 2 for c in h[1:])
    if isinstance(h, str): h = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in h)
    return tuple(h)
def plain(name, col, rough=.5, metal=0, coat=0, sheen=0, trans=0, ior=1.45, emit=0, bump=0, bscale=60, spec=None):
    m, nt, b = _mat(name); i = b.inputs; i['Base Color'].default_value = (*lin(col), 1); i['Roughness'].default_value = rough; i['Metallic'].default_value = metal
    i['Coat Weight'].default_value = coat; i['Coat Roughness'].default_value = .12; i['Sheen Weight'].default_value = sheen; i['Transmission Weight'].default_value = trans; i['IOR'].default_value = ior
    if spec is not None: i['Specular IOR Level'].default_value = spec
    if emit: i['Emission Color'].default_value = (*lin(col), 1); i['Emission Strength'].default_value = emit
    if bump:
        tc = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bscale; n.inputs['Detail'].default_value = 6; nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .01; nt.links.new(n.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], i['Normal'])
    return m
def emis(name, col, s):
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*lin(col), 1); e.inputs[1].default_value = s; nt.links.new(e.outputs[0], o.inputs[0]); return _tag(m, e, 1, s)
def _ramp(nt, fac, stops):
    r = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(fac, r.inputs[0]); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for k, (p, c) in enumerate(stops): e[k].position = p; e[k].color = (*lin(c), 1)
    return r.outputs[0]
def _map(nt, scale, rnd=True, src='Object'):
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale; nt.links.new(tc.outputs[src], mp.inputs['Vector'])
    if rnd:
        oi = nt.nodes.new('ShaderNodeObjectInfo'); mu = nt.nodes.new('ShaderNodeVectorMath'); mu.operation = 'SCALE'; cx = nt.nodes.new('ShaderNodeCombineXYZ')
        for k in range(3): nt.links.new(oi.outputs['Random'], cx.inputs[k])
        nt.links.new(cx.outputs[0], mu.inputs[0]); mu.inputs['Scale'].default_value = 37.; nt.links.new(mu.outputs[0], mp.inputs['Location'])
    return mp.outputs[0]
def _noise(nt, vec, scale, detail=6, rough=.55, dist=0):
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = dist; nt.links.new(vec, n.inputs['Vector']); return n.outputs[0]
def _mix(nt, fac, a, b, mode='MIX'):
    m = nt.nodes.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = mode
    fi, ai, bi = m.inputs[0], [s for s in m.inputs if s.type == 'RGBA'][0], [s for s in m.inputs if s.type == 'RGBA'][1]
    for s, v in ((fi, fac), (ai, a), (bi, b)):
        if hasattr(v, 'is_output'): nt.links.new(v, s)
        else: s.default_value = v if s is fi else (*lin(v), 1)
    return [s for s in m.outputs if s.type == 'RGBA'][0]
def _bump(nt, b, h, strength, dist=.004):
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = strength; bp.inputs['Distance'].default_value = dist; nt.links.new(h, bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
def _vary(nt, col, amt):
    """each board its own tone"""
    oi = nt.nodes.new('ShaderNodeObjectInfo'); hs = nt.nodes.new('ShaderNodeHueSaturation'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value = 1 - amt; mr.inputs[4].default_value = 1 + amt
    nt.links.new(oi.outputs['Random'], mr.inputs[0]); nt.links.new(mr.outputs[0], hs.inputs['Value']); nt.links.new(col, hs.inputs['Color']); return hs.outputs[0]
def wood(name, dark, mid, light, axis='x', rough=.45, coat=0., vary=.18, grain=1., bump=.35, knots=0., wear=None):
    """solid timber: long fibres along `axis`, growth rings, pores, a tone per board"""
    m, nt, b = _mat(name); st = {'x': (1.1, 14, 14), 'y': (14, 1.1, 14), 'z': (14, 14, 1.1)}[axis]
    v = _map(nt, tuple(s * grain for s in st)); f1 = _noise(nt, v, 1.4, 7, .62, 1.1); v2 = _map(nt, tuple(s * grain * 6 for s in st)); f2 = _noise(nt, v2, 1.6, 5, .7)
    c = _ramp(nt, f1, [(.28, dark), (.48, mid), (.72, light)]); pore = _ramp(nt, f2, [(.36, '#5a5048'), (.52, '#ffffff')]); c = _mix(nt, .55, c, pore, 'MULTIPLY')
    if knots:
        vk = _map(nt, {'x': (.8, 2.6, 2.6), 'y': (2.6, .8, 2.6), 'z': (2.6, 2.6, .8)}[axis]); vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 1.7; nt.links.new(vk, vo.inputs['Vector']); k = _ramp(nt, vo.outputs['Distance'], [(.02, '#2a160a'), (.09, '#ffffff')]); c = _mix(nt, knots, c, k, 'MULTIPLY')
    c = _vary(nt, c, vary)
    if wear:
        vw = _map(nt, (1, 1, 1), False); w = _noise(nt, vw, 2.6, 8, .7); wm = _ramp(nt, w, [(.50, '#000000'), (.62, '#ffffff')]); c = _mix(nt, wm, c, wear)
    nt.links.new(c, b.inputs['Base Color']); rr = nt.nodes.new('ShaderNodeMapRange'); rr.inputs[3].default_value = rough - .1; rr.inputs[4].default_value = rough + .16; nt.links.new(f1, rr.inputs[0]); nt.links.new(rr.outputs[0], b.inputs['Roughness'])
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .16; _bump(nt, b, f2, bump); return m
def ply(name, a='#b98a55', b_='#d2a56c', rough=.62, stain=.5):
    m, nt, b = _mat(name); v = _map(nt, (1.2, 1.2, 5.5)); f = _noise(nt, v, 1.5, 6, .6, 2.6); c = _ramp(nt, f, [(.3, a), (.5, b_), (.56, a), (.7, b_)])
    v2 = _map(nt, (1, 1, 1)); st = _noise(nt, v2, 1.3, 9, .66); s = _ramp(nt, st, [(.34, '#6d5138'), (.58, '#ffffff')]); c = _mix(nt, stain, c, s, 'MULTIPLY'); c = _vary(nt, c, .12)
    fine = _noise(nt, _map(nt, (90, 90, 6)), 1, 3); nt.links.new(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; _bump(nt, b, fine, .25, .002); return m
def painted(name, col, under='#8b6a45', chip=.35, rough=.5):
    m, nt, b = _mat(name); v = _map(nt, (1, 1, 1), False); n = _noise(nt, v, 5.5, 10, .72); n2 = _noise(nt, v, 1.1, 4)
    c = _mix(nt, .35, col, _ramp(nt, n2, [(.3, '#8a8a8a'), (.7, '#ffffff')]), 'MULTIPLY')
    if chip: c = _mix(nt, _ramp(nt, n, [(.60 + (.35 - chip) * .25, '#000000'), (.62 + (.35 - chip) * .25, '#ffffff')]), c, under)
    nt.links.new(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; _bump(nt, b, n, .12, .003); return m
def concrete(name, a='#4b4a47', b_='#75726b', rough=.62, damp=.0, coat=0):
    m, nt, b = _mat(name); v = _map(nt, (1, 1, 1), False); n1 = _noise(nt, v, 1.4, 10, .68); n2 = _noise(nt, v, 22, 6, .7); c = _ramp(nt, n1, [(.3, a), (.68, b_)]); c = _mix(nt, .4, c, _ramp(nt, n2, [(.3, '#909090'), (.7, '#ffffff')]), 'MULTIPLY')
    vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = .9; dv = _map(nt, (1, 1, 1), False); nt.links.new(dv, vo.inputs['Vector']); c = _mix(nt, .55, c, _ramp(nt, vo.outputs[0], [(.0, '#2c2a28'), (.006, '#ffffff')]), 'MULTIPLY')
    nt.links.new(c, b.inputs['Base Color']); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = .35; r.inputs[2].default_value = .62; r.inputs[3].default_value = max(.06, rough - damp); r.inputs[4].default_value = rough; nt.links.new(n1, r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Roughness']); b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .1; _bump(nt, b, n2, .18, .003); return m
def stone(name, cols=('#4a4239', '#6d6254', '#8d8272', '#5b5a58'), rough=.8):
    m, nt, b = _mat(name); v = _map(nt, (1, 1, 1)); n = _noise(nt, v, 7, 10, .7); c = _ramp(nt, n, [(.2, cols[0]), (.42, cols[1]), (.62, cols[2]), (.8, cols[3])]); c = _vary(nt, c, .38); v3 = _map(nt, (1, 1, 1)); mo = _noise(nt, v3, 2.4, 8, .7)
    c = _mix(nt, _ramp(nt, mo, [(.62, '#000000'), (.76, '#8a8a8a')]), c, '#8a7a4e'); nt.links.new(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; _bump(nt, b, _noise(nt, v, 26, 9, .7), .7, .012); return m
def marble(name, base='#1b1a1c', vein='#b9a68c', rough=.12, scale=1., sharp=.018, second=None):
    m, nt, b = _mat(name); v = _map(nt, (scale,) * 3, False); d = _noise(nt, v, 1.1, 8, .6); w = nt.nodes.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = 'DIAGONAL'; w.inputs['Scale'].default_value = .55; w.inputs['Distortion'].default_value = 11; w.inputs['Detail'].default_value = 7; w.inputs['Detail Scale'].default_value = 1.1; w.inputs['Detail Roughness'].default_value = .62; nt.links.new(v, w.inputs['Vector'])
    ve = _ramp(nt, w.outputs[0], [(.5 - sharp * 3, '#000000'), (.5, '#ffffff'), (.5 + sharp, '#000000')]); c = _mix(nt, _ramp(nt, d, [(.35, '#000000'), (.75, '#5a5a5a')]), base, second or vein); c = _mix(nt, ve, c, vein)
    nt.links.new(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = .5; b.inputs['Coat Roughness'].default_value = .04; return m
def metal(name, col='#b98a3e', rough=.28, scratch=.25):
    m, nt, b = _mat(name); v = _map(nt, (1, 1, 1)); n = _noise(nt, v, 40, 6, .7); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[3].default_value = max(.03, rough - scratch * .4); r.inputs[4].default_value = rough + scratch * .6; nt.links.new(n, r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Roughness']); b.inputs['Base Color'].default_value = (*lin(col), 1); b.inputs['Metallic'].default_value = 1; return m
def fabric(name, col, col2=None, scale=1., sheen=.6):
    m, nt, b = _mat(name); v = _map(nt, (scale,) * 3); n = _noise(nt, v, 180, 3); n2 = _noise(nt, v, 5, 6); c = _mix(nt, _ramp(nt, n2, [(.3, '#000000'), (.7, '#ffffff')]), col, col2 or col); nt.links.new(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .92; b.inputs['Sheen Weight'].default_value = sheen; _bump(nt, b, n, .5, .003); return m
def picture(name, path_or_img, rough=.6, emit=0., bump=0., coat=0., alpha=False, uv='UV'):
    m, nt, b = _mat(name); img = bpy.data.images.load(path_or_img) if isinstance(path_or_img, str) else path_or_img; t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; t.extension = 'EXTEND'
    if emit: 
        e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(t.outputs[0], e.inputs[0]); e.inputs[1].default_value = emit; o = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); nt.links.new(e.outputs[0], o.inputs[0]); return _tag(m, e, 1, emit)
    nt.links.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .1
    if alpha: nt.links.new(t.outputs[1], b.inputs['Alpha'])
    if bump: _bump(nt, b, t.outputs[0], bump, .006)
    return m
def np_image(name, arr):
    """arr: h x w x 3|4 floats 0..1, sRGB, row 0 at the top"""
    h, w = arr.shape[:2]; a = np.ones((h, w, 4), np.float32); a[..., :arr.shape[2]] = arr; im = bpy.data.images.new(name, w, h, alpha=True); im.colorspace_settings.name = 'sRGB'; im.pixels.foreach_set(a[::-1].ravel()); im.update(); im.pack(); return im
def glass(name, tint='#ffffff', rough=.0):
    """thin architectural glass: mostly clear, a grazing reflection, no refraction noise"""
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); t = nt.nodes.new('ShaderNodeBsdfTransparent'); g = nt.nodes.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = rough + .02; t.inputs[0].default_value = (*lin(tint), 1); f = nt.nodes.new('ShaderNodeFresnel'); f.inputs[0].default_value = 1.45; mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(f.outputs[0], mx.inputs[0]); nt.links.new(t.outputs[0], mx.inputs[1]); nt.links.new(g.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0]); return m

# ------------------------------------------------------------------ geometry
def mesh(name, verts, faces, mat=None, smooth=False, uvs=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    if uvs is not None:
        ul = me.uv_layers.new(name='UVMap'); k = 0
        for f in me.polygons:
            for li in f.loop_indices: ul.data[li].uv = uvs[me.loops[li].vertex_index]
    if smooth: me.shade_smooth()
    o = link(bpy.data.objects.new(name, me))
    if mat: me.materials.append(mat)
    return o
def bevel(o, w, seg=2):
    m = o.modifiers.new('b', 'BEVEL'); m.width = w; m.segments = seg; m.limit_method = 'ANGLE'; m.harden_normals = False; return o
def box(x0, x1, y0, y1, z0, z1, mat, bv=.004, rot=None, name='box'):
    """an axis box; its origin is its centre so every box carries its own grain"""
    c = Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); a, b_, d = abs(x1 - x0) / 2, abs(y1 - y0) / 2, abs(z1 - z0) / 2
    v = [(sx * a, sy * b_, sz * d) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    o = mesh(name, v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat); o.location = c
    if rot: o.rotation_euler = rot
    if bv: bevel(o, min(bv, a * .45, b_ * .45, d * .45))
    return o
def cyl(p0, p1, r, mat, seg=24, r2=None, smooth=True, caps=True, name='cyl'):
    p0, p1 = Vector(p0), Vector(p1); ax = p1 - p0; L = ax.length; q = ax.to_track_quat('Z', 'Y'); r2 = r if r2 is None else r2; v = []; f = []
    for k in range(seg): t = 2 * math.pi * k / seg; v.append((math.cos(t) * r, math.sin(t) * r, 0)); v.append((math.cos(t) * r2, math.sin(t) * r2, L))
    for k in range(seg): a, b_ = 2 * k, 2 * ((k + 1) % seg); f.append((a, b_, b_ + 1, a + 1))
    if caps: f.append(tuple(2 * k for k in range(seg))[::-1]); f.append(tuple(2 * k + 1 for k in range(seg)))
    o = mesh(name, v, f, mat); 
    if smooth:
        for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    o.location = p0; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q; return o
def lathe(prof, loc, mat, seg=40, axis='z', name='lathe'):
    """prof: [(radius, height)]"""
    v = []; f = []; n = len(prof)
    for k in range(seg):
        t = 2 * math.pi * k / seg; c, s = math.cos(t), math.sin(t)
        for r, h in prof: v.append((r * c, r * s, h) if axis == 'z' else (r * c, -h, r * s))
    for k in range(seg):
        for j in range(n - 1): a = k * n + j; b_ = ((k + 1) % seg) * n + j; f.append((a, b_, b_ + 1, a + 1) if axis == 'z' else (a, a + 1, b_ + 1, b_))
    o = mesh(name, v, f, mat, True); o.location = loc
    try: o.data.set_sharp_from_angle(angle=math.radians(38))
    except Exception: pass
    return o
def tube(pts, r, mat, res=6, taper=None, closed=False, name='tube'):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; c.resolution_u = res; s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
    for k, p in enumerate(pts): bp = s.bezier_points[k]; bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'; bp.radius = taper[k] if taper else 1
    s.use_cyclic_u = closed; c.use_fill_caps = True; o = link(bpy.data.objects.new(name, c)); c.materials.append(mat); return o
def quad(p, mat, name='quad'):
    """p: four corners from top-left clockwise; uv upright"""
    return mesh(name, p, [(3, 2, 1, 0)], mat, uvs=[(0, 1), (1, 1), (1, 0), (0, 0)])
def sphere(loc, r, mat, seg=24, scale=(1, 1, 1)):
    n = seg // 2; prof = [(r * math.sin(math.pi * k / n), -r * math.cos(math.pi * k / n)) for k in range(n + 1)]; o = lathe(prof, loc, mat, seg); o.scale = scale; return o

# ------------------------------------------------------------------ painted-in-numpy pictures
def _font(sz, bebas=True):
    from PIL import ImageFont
    p = os.path.join(os.path.dirname(__file__), 'bebas.ttf')
    try: return ImageFont.truetype(p, sz)
    except Exception: return ImageFont.load_default(sz)
def dartboard_img(n=1400):
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (n, n), (12, 12, 12)); d = ImageDraw.Draw(im); c = n / 2; k = c / 226.; bk, cr, rd, gr = (17, 16, 15), (222, 205, 168), (168, 26, 30), (16, 96, 58)
    def ring(r, i, col): a = -99 + i * 18; d.pieslice([c - r * k, c - r * k, c + r * k, c + r * k], a, a + 18, fill=col)
    for r, A, B_ in ((170, rd, gr), (162, bk, cr), (107, rd, gr), (99, bk, cr)):
        for i in range(20): ring(r, i, A if i % 2 == 0 else B_)
    for r, col in ((16, gr), (6.4, rd)): d.ellipse([c - r * k, c - r * k, c + r * k, c + r * k], fill=col)
    ws = (205, 208, 210)
    for r in (170, 162, 107, 99, 16, 6.4): d.ellipse([c - r * k, c - r * k, c + r * k, c + r * k], outline=ws, width=max(2, n // 420))
    for i in range(20): a = math.radians(-99 + i * 18); d.line([c + 16 * k * math.cos(a), c + 16 * k * math.sin(a), c + 170 * k * math.cos(a), c + 170 * k * math.sin(a)], fill=ws, width=max(2, n // 420))
    f = _font(int(33 * k))
    for i, s in enumerate((20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5)): a = math.radians(-90 + i * 18); d.text((c + 194 * k * math.cos(a), c + 194 * k * math.sin(a)), str(s), fill=(232, 230, 222), font=f, anchor='mm')
    a = np.asarray(im, np.float32) / 255; rng = np.random.default_rng(3); g = rng.normal(0, .035, (n, n, 1)); return np.clip(a + g * (a.mean(2, keepdims=True) > .05), 0, 1)
def rug_img(kind='persian', w=840, h=1410, seed=5):
    """a woven rug, mirrored both ways; long side vertical"""
    rng = np.random.default_rng(seed); q = np.zeros((h // 2, w // 2, 3), np.float32); Y, X = np.mgrid[0:h // 2, 0:w // 2].astype(np.float32); ed = np.minimum(X, Y)
    P = {'persian': ('#4a1216', '#1b2238', '#b58a4e', '#7a2a22', '#d8c39a'), 'club': ('#12281f', '#0c1512', '#b08a45', '#1e4634', '#cdbb8c'), 'blue': ('#13233c', '#0b1320', '#b7a070', '#27456b', '#d9d2bf'), 'wool': ('#b8a88c', '#8d7a60', '#5e4a38', '#a08c70', '#d6c9b0'), 'silk': ('#8c8274', '#5b5349', '#c9b98e', '#a89c88', '#e4dac0'), 'black': ('#17171a', '#0d0d0f', '#b08a45', '#26262b', '#8a8478'), 'worn': ('#5a2a26', '#3b2f33', '#8f7450', '#6d3a30', '#a8977a')}[kind]
    C = [np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32) for s in P]; q[:] = C[0]
    if kind in ('wool',):
        dm = (np.abs((X / 52 + Y / 52) % 2 - 1) * np.abs((X / 52 - Y / 52) % 2 - 1)); q[dm < .045] = C[2]; q[ed < 26] = C[1]
    else:
        r = np.hypot((X - w / 2) / (w * .30), (Y - h / 2) / (h * .22)); th = np.arctan2(Y - h / 2, (X - w / 2) * 1.6); med = r + .10 * np.cos(th * 12)
        q[med < 1.05] = C[2]; q[med < 1.0] = C[1]; q[med < .78] = C[3]; q[med < .72] = C[1]; q[med < .5] = C[2]; q[med < .46] = C[0]; q[med < .22] = C[4]; q[med < .17] = C[1]
        fl = np.sin(X / 21) * np.sin(Y / 21) + .55 * np.sin((X + Y) / 12.5) * np.sin((X - Y) / 12.5); fld = med >= 1.05; q[fld & (fl > .78)] = C[2]; q[fld & (fl < -.86)] = C[3]; q[fld & (fl > 1.05)] = C[4]
        for a, b_, c in ((150, 144, 2), (144, 60, 1), (60, 54, 2), (54, 30, 3), (30, 24, 4), (24, 0, 1)): q[(ed < a) & (ed >= b_)] = C[c]
        bd = (ed < 140) & (ed > 64); s = np.where(X < Y, Y, X); p = np.hypot((s % 76) - 38, (ed - 102)); p2 = p + 7 * np.cos(6 * np.arctan2(ed - 102, (s % 76) - 38)); q[bd & (p2 < 28)] = C[3]; q[bd & (p2 < 22)] = C[4]; q[bd & (p2 < 14)] = C[0]; q[bd & (p2 < 6)] = C[2]
    a = np.concatenate([q, q[::-1]], 0); a = np.concatenate([a, a[:, ::-1]], 1); wv = 1 + .10 * np.sin(np.arange(a.shape[0]) * 1.9)[:, None, None] * np.sin(np.arange(a.shape[1]) * 1.9)[None, :, None]; ab = np.repeat(np.repeat(rng.normal(1, .07, (a.shape[0] // 6 + 1, 1, 1)), 6, 0)[:a.shape[0]], a.shape[1], 1); a = a * wv * ab
    if kind == 'worn': low = np.kron(rng.random((h // 94, w // 84)), np.ones((94, 84)))[:h, :w]; m = np.zeros((h, w)); m[:low.shape[0], :low.shape[1]] = low; a = a * .85 + .15 * a.mean(2, keepdims=True) + .02 * m[..., None]
    return np.clip(a, 0, 1).astype(np.float32)
def text_img(lines, w, h, bg, fg, pad=.1, border=None, wear=.0, seed=1):
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(im)
    if border: d.rounded_rectangle([w * .025, h * .04, w * .975, h * .96], radius=int(h * .08), outline=border, width=max(3, h // 45))
    tot = sum(s for _, s in lines); y = h * pad; av = h * (1 - 2 * pad)
    for t, s in lines:
        hh = av * s / tot; sz = int(hh * 1.02); f = _font(sz)
        while d.textlength(t, font=f) > w * (1 - 1.6 * pad) and sz > 8: sz -= 2; f = _font(sz)
        d.text((w / 2, y + hh / 2), t, font=f, fill=fg, anchor='mm'); y += hh
    a = np.asarray(im, np.float32) / 255
    if wear:
        rng = np.random.default_rng(seed); n = np.zeros((h, w))
        for o in range(4, 8): s = 2 ** o; g = rng.random((s + 1, s * 2 + 1)); yi = np.linspace(0, s - .01, h); xi = np.linspace(0, s * 2 - .01, w); y0 = yi.astype(int); x0 = xi.astype(int); fy = (yi - y0)[:, None]; fx = (xi - x0)[None]; n += (g[y0][:, x0] * (1 - fy) * (1 - fx) + g[y0 + 1][:, x0] * fy * (1 - fx) + g[y0][:, x0 + 1] * (1 - fy) * fx + g[y0 + 1][:, x0 + 1] * fy * fx) / 2 ** (o - 4)
        n = (n - n.min()) / (n.max() - n.min()); e = np.minimum(np.minimum(np.arange(w), np.arange(w)[::-1])[None] / (w * .06), np.minimum(np.arange(h), np.arange(h)[::-1])[:, None] / (h * .1)); m = np.clip((n - .62 - .22 * np.clip(e, 0, 1) + wear * .25) * 14, 0, 1)[..., None]; a = a * (1 - m) + m * np.array([.30, .17, .10])
    return a.astype(np.float32)

def fbm2(h, w, octs, seed, base=4, pers=.5, ridged=False):
    rng = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); a = 1.
    for o in range(octs):
        n = base * 2 ** o; g = rng.random((n + 2, n + 2)).astype(np.float32); y = np.linspace(0, n - .001, h); x = np.linspace(0, n - .001, w); y0, x0 = y.astype(int), x.astype(int); fy, fx = (y - y0)[:, None], (x - x0)[None]; fy, fx = fy ** 3 * (fy * (fy * 6 - 15) + 10), fx ** 3 * (fx * (fx * 6 - 15) + 10)
        v = g[y0][:, x0] * (1 - fy) * (1 - fx) + g[y0 + 1][:, x0] * fy * (1 - fx) + g[y0][:, x0 + 1] * (1 - fy) * fx + g[y0 + 1][:, x0 + 1] * fy * fx; out += a * ((1 - np.abs(2 * v - 1)) if ridged else v); a *= pers
    return out
def disc_blur(im, r):
    """lens blur in linear light: every bright point opens into a real disc"""
    h, w, _ = im.shape; Y, X = np.ogrid[:h, :w]; dy = np.minimum(Y, h - Y); dx = np.minimum(X, w - X); d = np.hypot(dy, dx); k = np.clip(r + .5 - d, 0, 1) * (1 + .25 * (d / r) ** 2); k /= k.sum(); K = np.fft.rfft2(k); out = np.empty_like(im)
    for c in range(3): out[..., c] = np.fft.irfft2(np.fft.rfft2(im[..., c]) * K, (h, w))
    return np.maximum(out, 0)
def lin_image(name, arr):
    h, w = arr.shape[:2]; a = np.ones((h, w, 4), np.float32); a[..., :3] = arr; im = bpy.data.images.new(name, w, h, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Linear Rec.709'; im.pixels.foreach_set(a[::-1].ravel()); im.update(); im.pack(); return im
