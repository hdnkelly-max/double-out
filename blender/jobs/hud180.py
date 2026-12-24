# 180 as real metal: solid brass numerals, lit in passes, so the page can move the light across them (s4/look/hud/m180_*.webp).
#   python jobs/hud180.py [final|preview]      env OUT
# Passes share one camera and one alpha: base (the room, dim, plus a soft front), k0..k4 (one tall strip light at five places from left to right, on black),
# rim (a hard light from behind and above, white: the page tints it with the venue's colour), sh (contact shadow on the ledge).
import bpy, sys, os, math
from mathutils import Vector
FINAL = 'final' in sys.argv; OUT = os.environ.get('OUT', '/tmp/art/m180'); os.makedirs(OUT, exist_ok=True); HERE = os.path.dirname(os.path.abspath(__file__))
W, H = (1080, 520) if FINAL else (432, 208)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = 256 if FINAL else 20; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.cycles.max_bounces = 6; sc.cycles.caustics_reflective = False
sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.film_transparent = True; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
font = bpy.data.fonts.load(os.path.join(HERE, '..', 'assets', 'bebas.ttf'))

def metal():
    m = bpy.data.materials.new('brass'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']
    b.inputs['Metallic'].default_value = 1; b.inputs['Base Color'].default_value = (.90, .64, .30, 1); b.inputs['Anisotropic'].default_value = .55
    co = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (3, 3, 160); L.new(co.outputs['Object'], mp.inputs['Vector'])   # brushed along its width
    n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 6; n1.inputs['Detail'].default_value = 5; L.new(mp.outputs['Vector'], n1.inputs['Vector'])
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 5; n2.inputs['Detail'].default_value = 8; L.new(co.outputs['Object'], n2.inputs['Vector'])   # handling: slightly duller and darker patches
    rr = N.new('ShaderNodeMapRange'); rr.inputs['From Min'].default_value = .3; rr.inputs['From Max'].default_value = .7; rr.inputs['To Min'].default_value = .2; rr.inputs['To Max'].default_value = .38; L.new(n1.outputs['Fac'], rr.inputs['Value'])
    ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .09; L.new(n2.outputs['Fac'], ad.inputs[0]); L.new(rr.outputs['Result'], ad.inputs[2]); sb = N.new('ShaderNodeMath'); sb.operation = 'SUBTRACT'; sb.inputs[1].default_value = .045; L.new(ad.outputs[0], sb.inputs[0]); L.new(sb.outputs[0], b.inputs['Roughness'])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .06; bp.inputs['Distance'].default_value = .01; L.new(n1.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal']); return m
M = metal()
def digit(ch, x):
    c = bpy.data.curves.new('t' + ch, 'FONT'); c.body = ch; c.font = font; c.size = 1.42; c.extrude = .26; c.bevel_depth = .034; c.bevel_resolution = 5 if FINAL else 3; c.align_x = 'CENTER'; c.resolution_u = 24; c.offset = -.018
    o = bpy.data.objects.new('t' + ch, c); sc.collection.objects.link(o); o.rotation_euler = (math.radians(90), 0, 0); o.location = (x, 0, 0); o.data.materials.append(M); return o
# separate pieces, each stood by hand: a degree or two off true, a few mm off the line
for ch, x, rz, y in (('1', -.555, 9, .06), ('8', -.02, -2, -.03), ('0', .555, -9, .06)):
    o = digit(ch, x); o.rotation_euler[2] = math.radians(rz); o.location[1] = y
bpy.context.view_layer.update()
zs = [ (o.matrix_world @ Vector(c)).z for o in sc.objects if o.type == 'FONT' for c in o.bound_box ]; z0, z1 = min(zs), max(zs)
for o in sc.objects:
    if o.type == 'FONT': o.location.z -= z0
h = z1 - z0
ledge = None
bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 0, 0)); ledge = bpy.context.object; ledge.name = 'ledge'; lm = bpy.data.materials.new('l'); lm.use_nodes = True; lb = lm.node_tree.nodes['Principled BSDF']; lb.inputs['Base Color'].default_value = (.03, .028, .026, 1); lb.inputs['Roughness'].default_value = .35; ledge.data.materials.append(lm); ledge.visible_camera = False
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.lens = 30; cam.sensor_width = 36
co.location = (.12, -2.02, -.06); tgt = Vector((0.0, 0, h * .56)); co.rotation_euler = (tgt - co.location).to_track_quat('-Z', 'Y').to_euler()   # low, looking up a little: it stands over you
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
wt = w.node_tree; g = wt.nodes.new('ShaderNodeTexGradient'); tc = wt.nodes.new('ShaderNodeTexCoord'); mpw = wt.nodes.new('ShaderNodeMapping'); mpw.inputs['Rotation'].default_value = (0, math.radians(90), 0); cr = wt.nodes.new('ShaderNodeValToRGB'); wt.links.new(tc.outputs['Generated'], mpw.inputs['Vector']); wt.links.new(mpw.outputs['Vector'], g.inputs['Vector']); wt.links.new(g.outputs['Color'], cr.inputs['Fac']); wt.links.new(cr.outputs['Color'], bg.inputs['Color'])
cr.color_ramp.elements[0].color = (.42, .34, .27, 1); cr.color_ramp.elements[1].color = (.012, .012, .014, 1)
def area(n, loc, size, sy, col, power):
    l = bpy.data.lights.new(n, 'AREA'); l.shape = 'RECTANGLE'; l.size = size; l.size_y = sy; l.color = col; l.energy = power; o = bpy.data.objects.new(n, l); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector((0, 0, h * .5)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.hide_render = True; return o
front = area('front', (-1.2, -4.4, 2.6), 2.6, 1.6, (1, .80, .58), 48)
under = area('under', (0, -2.6, -.4), 4, .5, (1, .55, .3), 14)
strips = [area(f'k{i}', (x, -2.7, 1.1), .32, 3.2, (1, .95, .86) , 70) for i, x in enumerate((-3.1, -1.7, .35, 1.7, 3.1))]
rim = area('rim', (0, 2.2, 2.6), 5, .8, (1, 1, 1), 260)
def shot(name, on, world):
    for o in sc.objects:
        if o.type == 'LIGHT': o.hide_render = o not in on
    bg.inputs['Strength'].default_value = world; sc.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)
shot('base', [front, under], .55)
for i, k in enumerate(strips): shot(f'k{i}', [k], 0)
shot('rim', [rim], 0)
# pack: base keeps its alpha; the light passes are plain pictures on black, screened over it and cut by its shape in the page (107 KB for all seven); rim keeps brightness as alpha, the page tints it
from PIL import Image, ImageChops
import numpy as np
A = np.asarray(Image.open(os.path.join(OUT, 'base.png')).convert('RGBA')).astype(np.float32) / 255
ys, xs = np.where(A[..., 3] > .02); PAD = W // 120; BOX = (max(0, xs.min() - PAD), max(0, ys.min() - PAD), min(W, xs.max() + PAD), min(H, ys.max() + PAD)); print('crop', BOX)
SZ = (620, round(620 * (BOX[3] - BOX[1]) / (BOX[2] - BOX[0]))); full = lambda n: Image.open(os.path.join(OUT, n + '.png')).convert('RGBA').crop(BOX).resize(SZ, Image.LANCZOS); f = lambda n: os.path.join(OUT, f'm180_{n}.webp')
full('base').save(f('base'), quality=82, alpha_quality=85, method=6)
for n in ['k0', 'k1', 'k2', 'k3', 'k4', 'rim']:
    i = full(n); lit = Image.composite(i.convert('RGB'), Image.new('RGB', SZ), i.getchannel('A'))
    if n == 'rim': r, g, b = lit.split(); a = ImageChops.lighter(ImageChops.lighter(r, g), b); w = Image.new('RGB', SZ, 'white'); w.putalpha(a); w.save(f(n), quality=20, alpha_quality=75, method=6)
    else: lit.save(f(n), quality=74, method=6)
# contact sheet over a mid ground
W, H = SZ; sheet = Image.new('RGB', (W * 2, H * 4), (58, 48, 40)); base = Image.open(f('base')).convert('RGBA')
for i, n in enumerate(['', 'k0', 'k1', 'k2', 'k3', 'k4', 'rim']):
    t = base.convert('RGB')
    if n == 'rim': t.paste(Image.open(f(n)).convert('RGB'), (0, 0), Image.open(f(n)).getchannel('A'))
    elif n: t = ImageChops.screen(t, Image.open(f(n)).convert('RGB'))
    sheet.paste(t, (W * (i % 2), H * (i // 2)), base.getchannel('A'))
sheet.save(os.path.join(OUT, 'sheet.jpg'), quality=88)
