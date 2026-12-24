"""The Run: one object per card effect, shot like a product on a dark bar. usage: run_cards.py [ids|all] [prev]   -> $OUT/run/<id>.webp (288 x 312)  +  $OUT/run_sheet.jpg"""
import bpy, sys, os, math, random
from mathutils import Vector, Matrix
from math import pi, sin, cos, radians
OUT = os.environ.get('OUT', '/tmp/online/run'); PREV = 'prev' in sys.argv; A = [a for a in sys.argv[1:] if a != 'prev' and not a.startswith('-')]
W, H, SP = (288, 312, 24) if PREV else (576, 624, 512)
ORD = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = SP; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.cycles.adaptive_threshold = .01; s.render.resolution_x = W; s.render.resolution_y = H; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .1; s.cycles.max_bounces = 10; s.cycles.sample_clamp_indirect = 8
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.011, .008, .006, 1); random.seed(4); return s
def mat(n, col=(.5, .5, .5), rough=.4, metal=0, bump=0, scale=60, coat=0, emit=None, es=0, trans=0, ior=1.45, sheen=0, var=0, aniso=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12; b.inputs['Transmission Weight'].default_value = trans; b.inputs['IOR'].default_value = ior; b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Anisotropic'].default_value = aniso
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = es
    tc = t.nodes.new('ShaderNodeTexCoord'); n1 = t.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = scale; n1.inputs['Detail'].default_value = 8; t.links.new(tc.outputs['Object'], n1.inputs['Vector'])
    if bump: bp = t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .02; t.links.new(n1.outputs['Fac'], bp.inputs['Height']); t.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    n2 = t.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = scale * .18; n2.inputs['Detail'].default_value = 6; t.links.new(tc.outputs['Object'], n2.inputs['Vector']); r = t.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = max(.03, rough * .7); r.inputs['To Max'].default_value = min(1, rough * 1.35); t.links.new(n2.outputs['Fac'], r.inputs['Value']); t.links.new(r.outputs['Result'], b.inputs['Roughness'])
    if var: mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (*[c * (1 - var) for c in col], 1); mx.inputs[7].default_value = (*[min(1, c * (1 + var)) for c in col], 1); t.links.new(n1.outputs['Fac'], mx.inputs[0]); t.links.new(mx.outputs[2], b.inputs['Base Color'])
    return m
def add(o, m, bev=0, smooth=True, seg=3):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'ANGLE'
    if smooth: bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_auto_smooth(angle=radians(40)); o.select_set(False)
    return o
def mesh(n, v, f, m=None, **k): me = bpy.data.meshes.new(n); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o); return add(o, m, **k)
def lathe(n, prof, m, seg=96, **k):
    v = []; f = []; L = len(prof)
    for i in range(seg): a = 2 * pi * i / seg; v += [(r * cos(a), r * sin(a), z) for r, z in prof]
    for i in range(seg):
        j = (i + 1) % seg; f += [(i * L + q, j * L + q, j * L + q + 1, i * L + q + 1) for q in range(L - 1)]
    return mesh(n, v, f, m, **k)
def prim(kind, m, loc=(0, 0, 0), rot=(0, 0, 0), sc=(1, 1, 1), bev=0, **k): getattr(bpy.ops.mesh, 'primitive_%s_add' % kind)(location=loc, rotation=rot, **k); o = bpy.context.object; o.scale = sc; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return add(o, m, bev)
def light(loc, aim, size, power, col=(1, 1, 1), sy=None): d = bpy.data.lights.new('l', 'AREA'); d.shape = 'RECTANGLE'; d.size = size; d.size_y = sy or size; d.energy = power; d.color = col; o = bpy.data.objects.new('l', d); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def cam(loc, aim, lens=70, f=5.6): c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); c.lens = lens; c.sensor_width = 36; o.location = loc; o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); c.dof.use_dof = True; c.dof.aperture_fstop = f; c.dof.focus_distance = (Vector(aim) - Vector(loc)).length; c.dof.aperture_blades = 9; bpy.context.scene.camera = o; return o
WARM, COOL = (1, .74, .48), (.62, .78, 1)
def bar(): # the bar top: dark varnished timber with a long grain
    m = mat('wood', (.05, .024, .012), .34, coat=.35, bump=.12, scale=8, var=.55); t = m.node_tree; [setattr(n.inputs['Scale'], 'default_value', 5) for n in t.nodes if n.type == 'TEX_NOISE']; mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.35, 7, 1); tc = next(n for n in t.nodes if n.type == 'TEX_COORD'); [t.links.new(mp.outputs[0], n.inputs['Vector']) for n in t.nodes if n.type == 'TEX_NOISE']; t.links.new(tc.outputs['Object'], mp.inputs[0]); o = prim('plane', m, size=40)
    for i in range(12): e = bpy.data.materials.new('bk'); e.use_nodes = True; nt = e.node_tree; em = nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (*random.choice([(1, .5, .2), (1, .62, .3), (.9, .3, .15), (.5, .7, 1)]), 1); em.inputs[1].default_value = random.uniform(.5, 2.2); nt.links.new(em.outputs[0], nt.nodes['Material Output'].inputs[0]); prim('uv_sphere', e, (random.uniform(-6, 6), random.uniform(13, 20), random.uniform(.6, 5.5)), sc=(random.uniform(.22, .42),) * 3)
def rig(k=420, rim=260, fill=30): light((-4.2, -2.6, 6), (0, 0, .6), 1.8, k, WARM); light((4.5, 4.6, 3.6), (0, 0, .8), 1.4, rim, COOL); light((3, -6, 2), (0, 0, .6), 4, fill, (1, .9, .8))
def dart(loc, tip, c=(.62, .02, .03), s=1.0): # lies along its axis; tip = direction the point faces
    st = mat('st', (.62, .63, .66), .22, 1, aniso=.6); tg = mat('tg', (.2, .2, .22), .34, 1); al = mat('al', (.025, .025, .028), .35, .2); fl = mat('fl', c, .38, coat=.5); P = []
    P.append(lathe('pt', [(0, 0), (.012, .05), (.02, .16), (.022, .62), (0, .62)], st, 24)); pr = [(.024, .6)]; z = .6
    pr += [(.05, .68), (.062, .74)]
    for i in range(16): z = .76 + i * .055; pr += [(.066, z), (.066, z + .034), (.056, z + .038), (.056, z + .05)]
    pr += [(.064, 1.66), (.05, 1.78), (.03, 1.8)]; P.append(lathe('ba', pr, tg, 40)); P.append(lathe('sh', [(.03, 1.78), (.034, 1.86), (.026, 1.95), (.026, 2.4), (.034, 2.46), (.034, 2.75), (0, 2.78)], al, 24))
    q = [(.02, 2.36), (.34, 2.62), (.42, 2.74), (.42, 2.98), (.34, 3.1), (.02, 3.08)]
    for a in range(4): R = Matrix.Rotation(a * pi / 2 + .4, 4, 'Z'); P.append(mesh('f', [R @ Vector((x, .004, z)) for x, z in q] + [R @ Vector((x, -.004, z)) for x, z in q], [tuple(range(6)), tuple(range(11, 5, -1))] + [(i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6) for i in range(6)], fl, smooth=False))
    d = -Vector(tip).normalized(); M = Matrix.Translation(loc) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Scale(s, 4)
    for o in P: o.matrix_world = M @ o.matrix_world
    return P
def board(hot=None, R=3.4): # faces -Y, centre at origin; hot = (inner, outer) band on the 20 that is lit a touch
    si = lambda n, c: mat(n, c, .92, bump=.9, scale=150, var=.35, sheen=.2); blk, cr, rd, gn = si('k', (.018, .017, .016)), si('c', (.62, .52, .36)), si('r', (.44, .02, .025)), si('g', (.012, .19, .07)); k = R / 1.7
    def seg(r0, r1, a0, a1, m, y=0): n = 10; v = [(sin(a0 + (a1 - a0) * i / n) * r, y, cos(a0 + (a1 - a0) * i / n) * r) for r in (r0, r1) for i in range(n + 1)]; mesh('s', v, [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)], m, smooth=False)
    A1 = pi / 10; pts = [(.159, .99), (.99, 1.07), (1.07, 1.62), (1.62, 1.7)]
    for i in range(20):
        a, b = (i - .5) * A1, (i + .5) * A1; e = i % 2 == 0
        for j, (r0, r1) in enumerate(pts): seg(r0 * k, r1 * k, a, b, (rd if e else gn) if j % 2 else (blk if e else cr))
    seg(1.7 * k, 2.25 * k, 0, 2 * pi, si('n', (.012, .012, .013)), .01) if 0 else [seg(1.7 * k, 2.25 * k, i * A1, (i + 1) * A1, blk, .004) for i in range(20)]; [seg(.0635 * k, .159 * k, i * A1, (i + 1) * A1, gn) for i in range(20)]; [seg(0, .0635 * k, i * A1, (i + 1) * A1, rd) for i in range(20)]
    w = mat('w', (.7, .71, .74), .25, 1)
    for r in (.0635, .159, .99, 1.07, 1.62, 1.7): bpy.ops.mesh.primitive_torus_add(major_radius=r * k, minor_radius=.0065 * k, major_segments=160, minor_segments=8, rotation=(pi / 2, 0, 0), location=(0, -.012, 0)); add(bpy.context.object, w)
    for i in range(20): a = (i + .5) * A1; prim('cylinder', w, (sin(a) * .93 * k, -.014, cos(a) * .93 * k), (0, a, 0), radius=.0055 * k, depth=1.54 * k)
    return k
def blight(p, k=300): x, y, z = p; light((x - 3.2, -3.4, z + 3.4), p, .9, k, (1, .86, .7)); light((x + 3.6, -2.2, z - .6), p, 1.2, k * .28, COOL)
def text(t, m, loc, rot, size, font=None, ext=.01, bev=.003): c = bpy.data.curves.new('t', 'FONT'); c.body = t; c.size = size; c.extrude = ext; c.bevel_depth = bev; c.align_x = 'CENTER'; c.align_y = 'CENTER'; o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; c.materials.append(m); return o
def stick(k, r, a, c=(.62, .02, .03), up=.12, side=.05): p = Vector((sin(a) * r * k, 0, cos(a) * r * k)); dart(p + Vector((0, .05, 0)), Vector((side, 1, -up)), c, .95); return p
def heart(m, loc=(0, 0, 1.1), s=1.0):
    v = []; f = []; N = 72; K = 14
    for j in range(K + 1):
        t = pi * j / K; w, y = sin(t), cos(t)
        for i in range(N): a = 2 * pi * i / N; x = 16 * sin(a) ** 3; z = 13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a); v.append((x / 16 * (w ** .72), y * .46, (z / 16) * (w ** .72)))
    for j in range(K):
        for i in range(N): f.append((j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i))
    o = mesh('h', v, f, m); o.location = loc; o.scale = (s,) * 3; return o
def pcard(loc, rot, face=None, back=(.36, .012, .02)):
    p = mat('pap', (.84, .8, .72), .5, coat=.15); b = mat('bk', back, .45, coat=.2); w, h = .63, .88; o = prim('cube', p, loc, rot, (w, h, .006), bev=.004, size=2)
    M = o.matrix_world.copy(); q = mesh('b', [(-w * .88, -h * .91, .0075), (w * .88, -h * .91, .0075), (w * .88, h * .91, .0075), (-w * .88, h * .91, .0075)], [(0, 1, 2, 3)], b if not face else mat('f', (.84, .8, .72), .5), smooth=False); bpy.context.view_layer.update(); q.matrix_world = Matrix.Translation(loc) @ __import__('mathutils').Euler(rot).to_matrix().to_4x4()
    if not face:
        g = mat('ln', (.8, .74, .62), .5)
        for a, b, c, d in ((-.78, -.78, .78, -.755), (-.78, .755, .78, .78), (-.78, -.78, -.75, .78), (.75, -.78, .78, .78)): mesh('l', [(a * w, c0 * h, .0085) for a, c0 in ()] or [(a * w, b * h, .0085), (c * w, b * h, .0085), (c * w, d * h, .0085), (a * w, d * h, .0085)], [(0, 1, 2, 3)], g, smooth=False).matrix_world = q.matrix_world
        bpy.ops.mesh.primitive_torus_add(major_radius=.24, minor_radius=.012); t = add(bpy.context.object, g); t.scale = (1, 1, .1); t.matrix_world = q.matrix_world @ Matrix.Translation((0, 0, .0085)) @ Matrix.Diagonal((1, 1, .1, 1))
    return q
def S_wedge(): k = board(); p = (0, 0, 1.34 * k); blight(p, 230); cam((.5, -5.6, 1.34 * k - .7), p, 70, 4)
def S_treble(): k = board(); p = stick(k, 1.03, 0); blight(p); cam((2.6, -5.0, p.z + .9), (p.x + .02, -1.15, p.z + .06), 62, 5)
def S_ring(): k = board(); p = stick(k, 1.66, 0, (.02, .1, .32)); blight(p); cam((-2.6, -5, p.z + .7), (p.x, -1.1, p.z), 62, 5)
def S_bull(): k = board(); p = stick(k, 0, 0, (.75, .62, .1), .1, .02); blight(p); cam((2.6, -4.8, 1), (0, -1.1, .06), 60, 5)
def S_three(): k = board(); [stick(k, 1.03, a, c, u, s) for a, c, u, s in ((-.045, (.62, .02, .03), .1, .06), (.03, (.62, .02, .03), .16, -.02), (0, (.62, .02, .03), .05, .02))]; p = (0, 0, 1.03 * k); blight(p); cam((2.5, -5.2, p[2] + 1), (.02, -1.1, p[2] + .05), 62, 6)
def S_one(): bar(); rig(700, 520); dart((-1.35, -.4, .1), (-1, -.45, -.02), s=.98); cam((-.4, -6.2, 2.5), (.05, .2, .22), 78, 5)
def S_dart(): bar(); rig(900, 900); light((-1, -4, 2.6), (-.5, 0, .8), .5, 120, (1, .95, .9), 2.5); dart((-2.3, -.5, .45), (-1, -.3, -.12), s=1.5); cam((-.7, -4.6, 1.5), (-.55, .1, .78), 85, 5)
def S_flame():
    bar(); light((-4, -2, 5), (0, 0, .6), 1.6, 120, WARM); light((4, 4, 3), (0, 0, .8), 1.2, 160, COOL); dart((-1.35, -.4, .1), (-1, -.45, -.02), s=.98); m = mat('hot', (.3, .03, .01), .4, emit=(1, .16, .02), es=16); o = lathe('hp', [(0, 0), (.014, .05), (.0225, .16), (.0245, .6), (0, .61)], m, 24); d = Vector((1, .45, .02)).normalized(); o.matrix_world = Matrix.Translation((-1.35, -.4, .1)) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Scale(.98, 4); light((-1.1, -.5, .6), (-1.1, -.3, 0), .3, 6, (1, .3, .06)); cam((-1.9, -4.8, 1.7), (-.5, 0, .25), 78, 4)
def S_stack():
    bar(); rig()
    for i in range(26): a = random.uniform(-.05, .05); pcard((random.uniform(-.02, .02), random.uniform(-.02, .02), .012 + i * .0165), (0, 0, .5 + a))
    pcard((.75, -.55, .02), (0, 0, .95)); cam((1.2, -5.6, 3.1), (.16, -.1, .3), 74, 6)
def S_cards(): bar(); rig(); pcard((-.36, .1, .95), (1.36, .1, .22)); pcard((.42, .28, .95), (1.36, -.12, -.3), back=(.02, .05, .2)); cam((.2, -6, 1.7), (.02, 0, .9), 74, 5.6)
def S_chalk():
    s = mat('sl', (.022, .026, .025), .8, bump=.25, scale=40, var=.5); o = prim('cube', s, (0, .1, 1.35), (.12, 0, 0), (2.3, .05, 1.7), bev=.02); fr = mat('fr', (.2, .1, .045), .5, bump=.3, scale=10, var=.5); bar(); rig(380, 200)
    for x, z, a, b in ((0, 3.02, 2.44, .14), (-2.38, 1.35, .14, 1.8), (2.38, 1.35, .14, 1.8)): prim('cube', fr, (x, .1 + (z - 1.35) * -.12, z), (.12, 0, 0), (a, .1, b), bev=.02)
    ch = mat('ch', (.78, .77, .72), .95, bump=.9, scale=120, var=.3); [text(c, ch, (x, .0, 1.62), (pi / 2 - .12, 0, .03 * k), 1.55, ext=.004, bev=.012) for k, (c, x) in enumerate((('1', -.95), ('7', -.1), ('O', .95)))]; prim('cylinder', ch, (.7, -.8, .1), (pi / 2, .2, 1.1), radius=.09, depth=.95, bev=.02); prim('cylinder', ch, (-.4, -.95, .1), (pi / 2, .1, 1.9), radius=.09, depth=.42, bev=.02); cam((.5, -7, 2), (0, 0, 1.18), 70, 5.6)
def S_eye(): # specs folded on the bar
    bar(); rig(); fr = mat('fr', (.05, .018, .008), .18, coat=.7, var=.5); gl = mat('gl', (.98, 1, 1), .02, trans=1, ior=1.3)
    for x in (-.72, .72): bpy.ops.mesh.primitive_torus_add(major_radius=.56, minor_radius=.075, major_segments=96, minor_segments=18, location=(x, 0, .62), rotation=(pi / 2 - .1, 0, 0)); add(bpy.context.object, fr); prim('cylinder', gl, (x, 0, .62), (pi / 2 - .1, 0, 0), radius=.55, depth=.03, vertices=96); prim('cube', fr, (x * 1.86, 1.1, .72), (.1, 0, 0), (.035, 1.15, .06), bev=.02)
    bpy.ops.mesh.primitive_torus_add(major_radius=.2, minor_radius=.055, location=(0, .01, .72), rotation=(pi / 2 - .1, 0, 0)); add(bpy.context.object, fr); cam((1.3, -5.6, 2.1), (0, .1, .58), 74, 5.6)
def S_wave(): # stopwatch
    bar(); rig(460, 320); ch = mat('ch', (.72, .72, .74), .16, 1); wh = mat('fa', (.8, .77, .7), .45); bk = mat('bk', (.02, .02, .022), .4); rd = mat('rd', (.6, .02, .03), .35); T = Matrix.Translation((0, .1, 1.02)) @ Matrix.Rotation(pi / 2 - .18, 4, 'X') @ Matrix.Rotation(-.15, 4, 'Y'); L = [lathe('b', [(0, -.18), (.8, -.18), (.95, -.1), (.98, 0), (.95, .1), (.88, .15), (.86, .1), (0, .1)], ch), lathe('d', [(0, .105), (.86, .105)], wh)]
    for i in range(60): a = i * pi / 30; o = prim('cube', bk, (sin(a) * (.76 if i % 5 else .73), cos(a) * (.76 if i % 5 else .73), .11), (0, 0, -a), (.006 if i % 5 else .014, .03 if i % 5 else .06, .003)); L.append(o)
    L += [prim('cube', rd, (sin(.7) * .3, cos(.7) * .3, .125), (0, 0, -.7), (.012, .36, .004)), prim('cylinder', bk, (0, 0, .125), radius=.05, depth=.03), prim('cylinder', ch, (0, 1.12, 0), (pi / 2, 0, 0), radius=.1, depth=.3, bev=.015), prim('cylinder', ch, (0, 1.32, 0), (pi / 2, 0, 0), radius=.17, depth=.18, bev=.02), prim('cylinder', ch, (.76, .8, 0), (pi / 2, 0, -.76), radius=.08, depth=.26, bev=.015)]; bpy.context.view_layer.update()
    for o in L: o.matrix_world = T @ o.matrix_world
    cam((.8, -6, 1.9), (0, 0, 1.04), 76, 5.6)
def pint(loc=(0, 0, 0)):
    gl = mat('gl', (1, 1, 1), .02, trans=1, ior=1.47); be = mat('be', (.75, .3, .035), .05, trans=.92, ior=1.34); fo = mat('fo', (.86, .78, .62), .85, bump=.5, scale=60); G = [lathe('g', [(0, 0), (.42, 0), (.44, .03), (.46, .3), (.55, 1.3), (.6, 1.5), (.58, 1.95), (.56, 1.95), (.575, 1.5), (.525, 1.3), (.435, .3), (.41, .12), (0, .1)], gl), lathe('e', [(0, .105), (.405, .125), (.43, .3), (.52, 1.3), (.565, 1.5), (.56, 1.66), (0, 1.66)], be), lathe('o', [(0, 1.655), (.555, 1.655), (.55, 1.84), (.5, 1.875), (.2, 1.9), (0, 1.89)], fo)]
    for o in G: o.location = loc
def S_pulse(): bar(); rig(400, 520); L = light((0, 3.4, 1.4), (0, 0, 1), 1.6, 180, WARM); L.visible_transmission = False; L.visible_glossy = False; pint(); cam((.7, -7, 2.2), (0, 0, .98), 78, 5.6)
def S_rings(): # a candle
    bar(); light((-4, -2.5, 5), (0, 0, .8), 1.8, 90, WARM); light((4, 4, 3), (0, 0, 1), 1.2, 170, COOL); wx = mat('wx', (.82, .7, .5), .5); wx.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = .6; wx.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value = (.5, .22, .08); lathe('c', [(0, 0), (.42, 0), (.43, .05), (.42, 1.1), (.38, 1.16), (.33, 1.1), (.1, 1.02), (0, 1.02)], wx); br = mat('br', (.6, .38, .12), .28, 1); lathe('s', [(0, -.001), (.85, 0), (.95, .1), (.9, .12), (.8, .05), (.5, .045), (0, .04)], br); prim('cylinder', mat('wk', (.02, .02, .02), .9), (0, 0, 1.12), radius=.018, depth=.22); fl = mat('fl', (1, .5, .1), .5, emit=(1, .5, .14), es=30); o = lathe('f', [(0, 1.15), (.06, 1.22), (.085, 1.33), (.06, 1.48), (.025, 1.6), (0, 1.68)], fl, 32); light((0, -.1, 1.45), (0, -.1, 0), .16, 14, (1, .55, .2)); light((0, .1, 1.45), (0, .5, 3), .16, 8, (1, .55, .2)); cam((.7, -6.4, 2), (0, 0, .82), 76, 5.6)
def S_shield():
    bar(); rig(420, 380); br = mat('br', (.66, .44, .15), .26, 1, bump=.08, scale=30); wd = mat('wd', (.09, .035, .014), .3, coat=.5, var=.5, bump=.1, scale=10)
    def sh(m, s, d, y): o = [(-1, .85), (0, 1.08), (1, .85), (1, .1), (.82, -.45), (.45, -.85), (0, -1.15), (-.45, -.85), (-.82, -.45), (-1, .1)]; n = len(o); q = mesh('s', [(x * s, 0, z * s) for x, z in o] + [(x * s, d, z * s) for x, z in o], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], m, bev=.05, seg=4); q.location = (0, y, 1.22); q.rotation_euler = (-.14, 0, -.2); return q
    sh(wd, 1.06, .14, .05); sh(br, .82, .07, -.02); k = mat('st', (.42, .26, .07), .32, 1); o = lathe('m', [(0, -.1), (.3, -.08), (.36, 0), (0, 0)], k, 48); o.rotation_euler = (pi / 2 - .14, 0, -.2); o.location = (0, -.06, 1.27); cam((.6, -6.4, 2), (0, 0, 1.18), 74, 5.6)
def S_crown():
    bar(); rig(460, 420); g = mat('g', (.86, .56, .14), .2, 1, bump=.06, scale=40); n = 180; v = []; f = []
    for i in range(n): a = 2 * pi * i / n; p = abs(((i / n * 6) % 1) - .5) * 2; h = .5 + .95 * p ** 1.5; R0, R1 = .88, .88 + .22 * h; v += [(R0 * cos(a), R0 * sin(a), 0), (R1 * cos(a), R1 * sin(a), h), ((R1 - .05) * cos(a), (R1 - .05) * sin(a), h), ((R0 - .05) * cos(a), (R0 - .05) * sin(a), 0)]
    for i in range(n): j = (i + 1) % n; f += [(i * 4 + q, j * 4 + q, j * 4 + (q + 1) % 4, i * 4 + (q + 1) % 4) for q in range(4)]
    mesh('c', v, f, g); [add_t(r, z, g) for r, z in ((.9, .06), (.96, .32))]; rb = mat('rb', (.55, .01, .03), .04, coat=1, trans=.5, ior=1.7)
    for i in range(6): a = 2 * pi * (i + 0) / 6; prim('uv_sphere', g, (1.2 * cos(a), 1.2 * sin(a), 1.5), sc=(.085,) * 3); b = 2 * pi * (i + .5) / 6; prim('ico_sphere', rb, (.95 * cos(b), .95 * sin(b), .19), sc=(.09,) * 3, subdivisions=2)
    cam((.7, -6.4, 2.5), (0, 0, .62), 74, 7)
def add_t(r, z, m): bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=.045, major_segments=128, minor_segments=14, location=(0, 0, z)); add(bpy.context.object, m)
def S_heart(): bar(); rig(520, 460); heart(mat('h', (.62, .008, .02), .06, coat=1, trans=.25, ior=1.5)); cam((.7, -6.2, 1.8), (0, 0, 1.08), 76, 5.6)
def S_heart1(): bar(); light((-3, -2, 5), (0, 0, 1), .8, 260, WARM); light((4, 4, 3), (0, 0, 1), 1, 320, COOL); heart(mat('h', (.09, .09, .1), .3, 1, bump=.25, scale=14), s=1); heart(mat('c', (.6, .01, .02), .2, emit=(1, .05, .04), es=1.2), (0, -.4, 1.12), .34); cam((.7, -6.2, 1.8), (0, 0, 1.08), 76, 5.6)
def S_needle(): # a drawing pin, point up
    bar(); rig(460, 420); br = mat('br', (.8, .56, .2), .18, 1); lathe('p', [(0, 0), (.62, .0), (.72, .06), (.66, .16), (.3, .22), (.1, .28), (.06, .5), (.035, 1.5), (0, 1.9)], br); o = prim('cube', mat('t', (.6, .02, .03), .4), (0, 0, -.5), sc=(.01,) * 3); pp = mat('pp', (.84, .8, .7), .8); [mesh('sl', [(-.62, -.42, 0), (.62, -.42, .03), (.6, .44, .05), (-.6, .42, .02)], [(0, 1, 2, 3)], pp, smooth=False) for _ in range(5)]; [setattr(o, 'location', (random.uniform(-.1, .1), random.uniform(-.08, .08), .42 + i * .07)) or setattr(o, 'rotation_euler', (random.uniform(-.1, .1), random.uniform(-.1, .1), random.uniform(-.5, .5))) for i, o in enumerate([q for q in bpy.data.objects if q.name.startswith('sl')])]; cam((.9, -6, 2.1), (0, 0, .8), 74, 5)
def S_ice():
    bar(); rig(520, 700); light((0, 3, .7), (0, 0, .6), 2, 260, COOL); m = mat('i', (.93, .98, 1), .05, trans=1, ior=1.31, bump=.25, scale=5)
    for l, r, s in (((-.42, .1, .56), (.05, .02, .35), .56), ((.62, .35, .48), (.02, .1, -.4), .48), ((.18, -.5, .36), (.1, -.05, .9), .36)): o = prim('cube', m, l, r, (s, s, s * .94), bev=.1, size=2); o.modifiers['b'].segments = 6
    cam((.6, -6, 2), (.08, 0, .52), 74, 7)
def S_book():
    bar(); rig(); cv = mat('cv', (.05, .012, .012), .5, bump=.5, scale=60); pg = mat('pg', (.8, .74, .62), .75, bump=.2, scale=30)
    for s in (-1, 1): prim('cube', cv, (s * .98, 0, .03), (0, 0, 0), (1.0, 1.32, .025), bev=.015); n = 24; v = [(s * (i / n) * 1.9, y, .06 + .26 * sin(min(1, i / n * 1.15) * pi) ** .7 * (1 - i / n * .45)) for y in (-1.24, 1.24) for i in range(n + 1)]; mesh('p', v, [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)], pg)
    ink = mat('ink', (.03, .035, .06), .8)
    for s in (-1, 1):
        for i in range(8): w = random.uniform(.45, .68); prim('cube', ink, (s * 1.05, .85 - i * .22, .3), sc=(w, .012, .002), bev=0)
    pc = mat('pc', (.75, .4, .03), .35, coat=.4); o = prim('cylinder', pc, (.35, -.5, .43), (pi / 2, 0, 1.1), radius=.06, depth=1.7, vertices=6); cam((.3, -5.6, 3.9), (0, 0, .15), 66, 6)
SHOTS = {k[2:]: f for k, f in list(globals().items()) if k.startswith('S_')}
if __name__ == '__main__':
    from PIL import Image
    ids = list(SHOTS) if not A or A[0] == 'all' else A[0].split(','); os.makedirs(os.path.join(OUT, 'run'), exist_ok=True); done = []
    for i in ids:
        s = reset(); SHOTS[i](); p = os.path.join(OUT, i + '.png'); s.render.filepath = p; bpy.ops.render.render(write_still=True); im = Image.open(p).convert('RGB').resize((288, 312), Image.LANCZOS); im.save(os.path.join(OUT, 'run', i + '.webp'), quality=82, method=6); done.append(im); os.remove(p); print('RUN', i, os.path.getsize(os.path.join(OUT, 'run', i + '.webp')), flush=True)
    c = 7; sh = Image.new('RGB', (c * 294, -(-len(done) // c) * 318), (11, 12, 14)); [sh.paste(m, (n % c * 294, n // c * 318)) for n, m in enumerate(done)]; sh.save(os.path.join(OUT, 'run_sheet.jpg'), quality=88)
