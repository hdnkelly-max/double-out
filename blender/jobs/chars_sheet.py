# Neutral studio turntable: front, 3/4 and side of each figure. usage: chars_sheet.py <before|after> <px> <samples> <key,key,...> [head]
import bpy, os, sys, math
from mathutils import Vector
mode, px, spp, keys = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4].split(','); head = len(sys.argv) > 5 and sys.argv[5] == 'head'
SITE = os.environ.get('SITE', ''); OUT = os.environ['OUT']; HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.environ.get('CHARS') or (os.path.join(SITE, 'assets/chars') if mode == 'before' else os.path.join(HERE, '../../s4/look/chars'))
def studio():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.render.resolution_x = px; sc.render.resolution_y = px if head else int(px * 1.7); sc.view_settings.view_transform = 'AgX'
    try: sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception: pass
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.32, .33, .35, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    def area(loc, size, e, col):
        l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('a', l); o.location = loc; sc.collection.objects.link(o)
        o.rotation_euler = (Vector((0, 0, 1.1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    area((-1.7, -2.4, 2.7), 1.1, 95, (1, .95, .88)); area((2.4, -1.6, 1.4), 1.6, 22, (.85, .92, 1)); area((1.4, 2.0, 2.5), .7, 90, (.9, .95, 1))
    m = bpy.data.meshes.new('f'); m.from_pydata([(-6, -6, 0), (6, -6, 0), (6, 6, 0), (-6, 6, 0)], [], [(0, 1, 2, 3)]); f = bpy.data.objects.new('f', m); sc.collection.objects.link(f)
    mt = bpy.data.materials.new('f'); mt.use_nodes = True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.12, .12, .125, 1); mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .7; m.materials.append(mt)
    c = bpy.data.cameras.new('c'); c.lens = 85; co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); sc.camera = co; return sc, co
for k in keys:
    sc, cam = studio(); p = os.path.join(SRC, k + '.glb')
    if not os.path.exists(p): print('missing', p); continue
    bpy.ops.import_scene.gltf(filepath=p); ms = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.find_armature()]
    for o in bpy.data.objects:
        if o.type == 'MESH' and o not in ms and o.name != 'f': o.hide_render = True
    arm = ms[0].find_armature()
    for a in bpy.data.actions: bpy.data.actions.remove(a)
    root = bpy.data.objects.new('root', None); sc.collection.objects.link(root); top = arm
    while top.parent: top = top.parent
    dg = bpy.context.evaluated_depsgraph_get()
    def box():
        dg.update(); P = [];
        for o in ms:
            e = o.evaluated_get(dg); P += [e.matrix_world @ v.co for v in e.to_mesh().vertices]
        return P
    P = box(); z0 = min(v.z for v in P); z1 = max(v.z for v in P); s = 1.78 / (z1 - z0)
    B = arm.data.bones; pw = lambda n: arm.matrix_world @ next(b for b in B if b.name.split(':')[-1] == n).head_local
    side = pw('LeftUpLeg') - pw('RightUpLeg'); ang = math.atan2(side.y, side.x)     # his left on +x: he faces -y, the camera
    top.parent = root; root.scale = (s,) * 3; root.rotation_euler = (0, 0, -ang); bpy.context.view_layer.update(); P = box(); z0 = min(v.z for v in P); cx = (min(v.x for v in P) + max(v.x for v in P)) / 2
    H = arm.matrix_world @ next(b for b in B if b.name.split(':')[-1] == 'Head').head_local
    root.location = (-H.x, -H.y, -z0); bpy.context.view_layer.update()
    if mode == 'before':     # as the game draws them today: no roughness or metal maps, flat .86
        for o in ms:
            for sl in o.material_slots:
                nt = sl.material.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
                for i in ('Roughness', 'Metallic'):
                    for l in list(b.inputs[i].links): nt.links.remove(l)
                b.inputs['Roughness'].default_value = .86; b.inputs['Metallic'].default_value = 0
    zt = 1.78; zh = H.z - z0
    for i, a in enumerate((0, 40, 90)):
        r = math.radians(a); d = 3.1 if head else 7.2; z = (zh + zt) / 2 + .01 if head else .89
        cam.location = (-math.sin(r) * d, -math.cos(r) * d, z + (.05 if head else .15)); cam.rotation_euler = (Vector((0, 0, z)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.sensor_width = 36
        cam.data.lens = 36 * d / (.92 if head else 1.22); cam.data.sensor_fit = 'HORIZONTAL'
        sc.render.filepath = os.path.join(OUT, f'{mode}_{"h_" if head else ""}{k}_{i}.png'); bpy.ops.render.render(write_still=True)
print('done')
