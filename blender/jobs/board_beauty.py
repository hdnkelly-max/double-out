# Shows the shared board and dart from blender/lib/board.py in a real light. usage: python jobs/board_beauty.py [size] [samples] [pub|pu]
import bpy, sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib')); from board import add_board, add_dart
S = int(sys.argv[1]) if len(sys.argv) > 1 else 1080; N = int(sys.argv[2]) if len(sys.argv) > 2 else 256; K = sys.argv[3] if len(sys.argv) > 3 else 'pub'
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = N; sc.cycles.use_denoising = True; sc.render.resolution_x = S; sc.render.resolution_y = S
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background'] if 'Background' in w.node_tree.nodes else w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.5, .55, .65, 1); bg.inputs[1].default_value = .12
b = add_board((0, 0, 1.73), surround=K, wear=1 if K == 'pub' else .1, led=0 if K == 'pub' else 1.5)
for x, y, f in ((-9, 104, (.6, .02, .03)), (3, 101, (.6, .02, .03)), (12, 118, (.6, .02, .03))): add_dart(b, x, y, f, yaw=x * .15)
def area(p, t, e, c, s): l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.color = c; l.size = s; o = bpy.data.objects.new('a', l); sc.collection.objects.link(o); o.location = p; import mathutils; o.rotation_euler = (mathutils.Vector(t) - mathutils.Vector(p)).to_track_quat('-Z', 'Y').to_euler()
area((-.5, -.55, 2.35), (0, 0, 1.75), 9 if K == 'pub' else 8, (1, .76, .5) if K == 'pub' else (1, .96, .9), .14); area((1.2, -1.5, 1.6), (0, 0, 1.7), 3, (.7, .82, 1), .8)
c = bpy.data.cameras.new('c'); c.lens = 85; o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o
import mathutils; o.location = (.18, -1.35, 1.72); o.rotation_euler = (mathutils.Vector((0, 0, 1.80)) - o.location).to_track_quat('-Z', 'Y').to_euler(); c.dof.use_dof = True; c.dof.focus_distance = 1.36; c.dof.aperture_fstop = 5.6
sc.render.filepath = os.path.join(os.environ.get('OUT', '/tmp/bk'), f'beauty_{K}.png'); bpy.ops.render.render(write_still=True)
