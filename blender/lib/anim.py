"""TOPS motion in Blender. The solver is tc/look/20anim1_core.js (the same file the game runs), called through node; this module puts the result on the real figures and films it.

    import anim
    fig  = anim.figure('hayden')                      # imports assets/chars/hayden.glb, 1.78 m, feet on z = 0, facing -Y, at the origin
    anim.perform(fig, 'walk_confident', start=1, fps=30, loops=2, travel=True)   # keys every bone
    anim.place(fig, x=.4, y=0, yaw=15)
    anim.playblast('/tmp/x.mp4', figs=['hayden','tbigmal'], clip='idle_a')       # quick film in Workbench, or Cycles if there is no GPU / display
    anim.strip('idle_a', ['hayden','tbigmal'], '/tmp/x.jpg')                     # seconds, no Blender: tools/anim/view.py
    anim.qa('idle_a')                                                            # the measured gate, all figures

Fast loop: write blender/perf/<yours>.js, `node tools/anim/qa.js <clip>`, `python3 tools/anim/view.py strip|mp4 <clip> <figs> out`. Use Blender for finals, props and sets. Format: docs/look/ANIM.md"""
import os, sys, json, subprocess, tempfile, numpy as np
R0 = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path[:0] = [R0 + '/blender/lib', R0 + '/tools/anim']
CHARS = os.environ.get('CHARS') or (os.environ['SITE'] + '/assets/chars' if os.environ.get('SITE') else '/tmp/anim/site/assets/chars')
def node(*a):
    r = subprocess.run(['node', *a], capture_output=True, text=True, cwd=R0)
    if r.returncode: raise RuntimeError(r.stderr[-3000:] + r.stdout[-500:])
    return r.stdout
def clips(): return json.loads(node('-e', 'const L=require("./tools/anim/lib.js"),o={};for(const k in L.M.LIB){const c=L.clip(k);o[k]={dur:c.dur,loop:c.loop,stride:c.stride,mark:c.mark,ev:c.ev}}console.log(JSON.stringify(o))'))
def solve(jobs, fps=30, times=None):
    """jobs: [{fig, clip, t0?, dur?}] -> (info, frames x jobs x bones x 7): turn from rest (x y z w) and position, y up, facing +z"""
    f = tempfile.mktemp('.bin'); m = json.loads(node('tools/anim/bake.js', json.dumps(jobs), str(fps), f, *([json.dumps(times)] if times is not None else [])).strip().split('\n')[-1]); d = np.fromfile(f, 'f4').reshape(m['frames'], len(jobs), len(m['names']), 7); os.remove(f); return m, d
def qa(clip='all', figs='all'): print(node('tools/anim/qa.js', clip, figs))
def strip(clip, figs, out, **kw): subprocess.check_call([sys.executable, R0 + '/tools/anim/view.py', 'strip', clip, ','.join(figs), out, json.dumps(kw)], env=dict(os.environ, CHARS=CHARS))
def mp4(clip, figs, out, **kw): subprocess.check_call([sys.executable, R0 + '/tools/anim/view.py', 'mp4', clip, ','.join(figs), out, json.dumps(kw)], env=dict(os.environ, CHARS=CHARS))
# ---------- Blender ----------
def _C(): from mathutils import Matrix; return Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
def figure(key):
    import bpy, rigs; from mathutils import Matrix
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{CHARS}/{key}.glb'); new = [o for o in bpy.data.objects if o not in old]; arm = next(o for o in new if o.type == 'ARMATURE'); arm.animation_data_clear(); bpy.context.view_layer.update()
    for b in arm.pose.bones: b.matrix_basis = Matrix()
    f = rigs.load(f'{CHARS}/{key}.glb'); C = _C(); S = Matrix([[*r] for r in (np.diag([f['k']] * 3 + [1]) @ f['R']).tolist()]); y0 = None
    root = bpy.data.objects.new('TOPS_' + key, None); bpy.context.scene.collection.objects.link(root); tops = [o for o in new if o.parent is None]
    for o in tops: o.matrix_world = C @ S @ C.inverted() @ o.matrix_world
    bpy.context.view_layer.update(); hb = next(b for b in arm.data.bones if b.name.split(':')[-1] == 'Hips'); z = (arm.matrix_world @ hb.matrix_local).translation.z; dz = json.load(open(R0 + '/blender/data/anim_rest.json'))[key]['Hips'][1] - z
    for o in tops: o.matrix_world = Matrix.Translation((0, 0, dz)) @ o.matrix_world; mw = o.matrix_world.copy(); o.parent = root; o.matrix_world = mw
    bpy.context.view_layer.update(); arm['tops_key'] = key; fig = dict(key=key, arm=arm, root=root, mesh=[o for o in new if o.type == 'MESH'], rest={b.name.split(':')[-1]: (arm.matrix_world @ b.matrix_local).copy() for b in arm.data.bones}, aw=arm.matrix_world.copy()); return fig
def place(fig, x=0, y=0, yaw=0): r = fig['root']; r.location = (x, y, 0); r.rotation_euler = (0, 0, np.radians(yaw))
def perform(fig, clip, start=1, fps=30, loops=1, travel=False, t0=0, dur=None):
    """keys the clip on the figure from frame `start`; returns the frame after the last one"""
    import bpy; from mathutils import Matrix, Quaternion, Vector
    info = clips()[clip.rstrip('~')]; D = dur or info['dur'] * loops; m, d = solve([dict(fig=fig['key'], clip=clip, t0=t0, dur=D)], fps); C = _C(); Ci = C.inverted(); arm = fig['arm']; ai = fig['aw'].inverted(); rp = np.array(m['rest'][0]).reshape(-1, 3); ix = {n: i for i, n in enumerate(m['names'])}; order = [b for b in arm.pose.bones if b.name.split(':')[-1] in ix]; order.sort(key=lambda b: len(b.parent_recursive))
    legs = json.loads(node('-e', f'const L=require("./tools/anim/lib.js");console.log(L.rig("{fig["key"]}").leg)'))
    for f in range(len(d)):
        P = {}
        for b in order:
            n = b.name.split(':')[-1]; i = ix[n]; q = d[f, 0, i]; T = Matrix.Translation(Vector(q[4:7].tolist())) @ Quaternion((q[3], q[0], q[1], q[2])).to_matrix().to_4x4() @ Matrix.Translation(-Vector(rp[i].tolist())); P[b.name] = ai @ (C @ T @ Ci) @ fig['rest'][n]; b.rotation_mode = 'QUATERNION'
            par = b.parent; L = b.bone.matrix_local; b.matrix_basis = L.inverted() @ (par.bone.matrix_local @ P[par.name].inverted() if par and par.name in P else Matrix()) @ P[b.name]
            b.keyframe_insert('rotation_quaternion', frame=start + f)
            if n == 'Hips': b.keyframe_insert('location', frame=start + f)
        if travel and info['stride']: r = fig['root']; a = r.rotation_euler[2]; v = info['stride'] * legs / info['dur'] * f / fps; r.delta_location = (np.sin(a) * v, -np.cos(a) * v, 0); r.keyframe_insert('delta_location', frame=start + f)
    return start + len(d)
def playblast(out, figs, clip, fps=30, loops=1, size=(540, 720), engine='CYCLES', samples=12, yaw=25, gap=1.15):
    import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; end = 1
    for i, k in enumerate(figs): f = figure(k); place(f, (i - (len(figs) - 1) / 2) * gap); end = perform(f, clip, 1, fps, loops)
    sc.frame_start, sc.frame_end = 1, end - 1; sc.render.fps = fps; sc.render.resolution_x, sc.render.resolution_y = size; sc.render.engine = engine
    if engine == 'CYCLES': sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3
    from mathutils import Vector
    a = np.radians(yaw); cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 65; cam.location = (5.2 * np.sin(a), -5.2 * np.cos(a), 1.3); cam.rotation_euler = (Vector((0, 0, .92)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    for loc, e, s in (((-2, -2.6, 3.2), 260, 1.6), ((2.6, 2, 2.6), 220, 1.2), ((3, -2.5, 1.5), 60, 2)): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector((0, 0, .9)) - o.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    bpy.ops.mesh.primitive_plane_add(size=14); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.03, .032, .036, 1)
    t = tempfile.mkdtemp(); sc.render.filepath = t + '/f'; sc.render.image_settings.file_format = 'JPEG'; bpy.ops.render.render(animation=True)
    if out.endswith('.mp4'): subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(fps), '-start_number', '1', '-i', t + '/f%04d.jpg', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', out])
    return t
if __name__ == '__main__': a = sys.argv; playblast(a[3], a[2].split(','), a[1], **(json.loads(a[4]) if len(a) > 4 else {}))
