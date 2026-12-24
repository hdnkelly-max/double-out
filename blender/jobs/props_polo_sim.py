"""Cut, sew and drape one polo on a mannequin with Blender's cloth solver. Writes polo.npz (vertices, faces, panel uv, side flag, neck loops); props_shirts.py renders it in every colour."""
import sys, os; os.system(sys.executable + ' -m pip install -q matplotlib scipy') if os.environ.get('GITHUB_ACTIONS') else 0; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'props'))
from proplib import *
from mathutils.geometry import delaunay_2d_cdt
sc = reset(480, 480, 8); STEP = float(os.environ.get('STEP', '1.0'))
def line(a, b): n = max(1, round(math.dist(a, b) / STEP)); return [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
def curve(P): Q = catmull(P, 40); s = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; n = max(2, round(s[-1] / STEP)); t = np.linspace(0, s[-1], n + 1)[:-1]; return [(np.interp(x, s, Q[:, 0]), np.interp(x, s, Q[:, 1])) for x in t]
# right half of the outline, neck point round to centre hem (cm, z down is negative)
NK, SH_, CUFT, CUFB, ARM, WST, HEM = (8.2, 0), (20.5, -5.2), (41, -23.5), (30.5, -36.5), (26.2, -27.5), (25.6, -50), (26.6, -73)
def panel(drop):
    up = line(NK, SH_) + curve([SH_, (31, -13.6), CUFT]) + line(CUFT, CUFB) + curve([CUFB, (28.6, -31.8), ARM]) + curve([ARM, WST, HEM]); hem = line(HEM, (0, -73)); right = up + hem; left = [(-x, z) for x, z in right[::-1]]; left = [(0, -73)] + left[:0] + left
    neck = curve([(-8.2, 0), (-7.0, -drop * .62), (0, -drop), (7.0, -drop * .62), (8.2, 0)])[1:]; o = right + [(0., -73.)] + [(-x, z) for x, z in right[::-1]] + neck; nr = len(up); L = len(right); tag = []
    for i in range(len(o)):
        if i < nr: tag.append('seam')
        elif i <= L + (L - nr): tag.append('hem')
        elif i <= 2 * L: tag.append('seam')
        else: tag.append('neck')
    lo, hi = len(line(NK, SH_)) + len(curve([SH_, (31, -13.6), CUFT])), 0; hi = lo + len(line(CUFT, CUFB))
    for i in range(lo + 1, hi): tag[i] = 'cuff'; tag[2 * L - i] = 'cuff'
    return o, tag, L
def mesh(o):
    B = np.array(o); xs = np.arange(-44, 44, STEP); pts = [(x + (.5 * STEP if k % 2 else 0), z) for k, z in enumerate(np.arange(-73 + .8 * STEP, 0, STEP * .866)) for x in xs]; poly = [Vector(p) for p in o]
    from matplotlib.path import Path  # noqa
    ok = Path(B).contains_points(pts); P = np.array(pts)[ok]; d = np.min(np.hypot(P[:, None, 0] - B[None, :, 0], P[:, None, 1] - B[None, :, 1]), 1); P = P[d > STEP * .55]; V = poly + [Vector(p) for p in P]; n = len(o); r = delaunay_2d_cdt(V, [(i, (i + 1) % n) for i in range(n)], [list(range(n))], 1, 1e-5); assert len(r[0]) == len(V), (len(r[0]), len(V)); return np.array([tuple(v) for v in r[0]]), [tuple(f) for f in r[2]]
try: import matplotlib
except ImportError: os.system(sys.executable + ' -m pip install -q matplotlib')
of, tf, L = panel(8.6); ob_, tb, _ = panel(2.4); Vf, Ff = mesh(of); Vb, Fb = mesh(ob_); nf = len(Vf); ns = 2 * L + 1
depth = lambda x: 13.5 - 5.0 * np.clip((np.abs(x) - 18) / 24, 0, 1)
P = np.r_[np.c_[Vf[:, 0], -depth(Vf[:, 0]), Vf[:, 1]], np.c_[Vb[:, 0], depth(Vb[:, 0]), Vb[:, 1]]]
F = [tuple(f) if ((Vf[f[1]] - Vf[f[0]])[0] * (Vf[f[2]] - Vf[f[0]])[1] - (Vf[f[1]] - Vf[f[0]])[1] * (Vf[f[2]] - Vf[f[0]])[0]) > 0 else tuple(f[::-1]) for f in Ff] + [tuple(i + nf for i in (f[::-1] if ((Vb[f[1]] - Vb[f[0]])[0] * (Vb[f[2]] - Vb[f[0]])[1] - (Vb[f[1]] - Vb[f[0]])[1] * (Vb[f[2]] - Vb[f[0]])[0]) > 0 else f)) for f in Fb]
seam = [i for i in range(ns) if tf[i] == 'seam']; me = bpy.data.meshes.new('polo'); me.from_pydata([tuple(p) for p in P], [(i, i + nf) for i in seam], F); me.update(); polo = link(bpy.data.objects.new('polo', me)); print('panels', nf, len(Vb), 'seams', len(seam), flush=True)
# mannequin
O = []
def ell(p, s): bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=1, location=p); o = bpy.context.object; o.scale = s; O.append(o)
def cap(a, b, r0, r1, n=14):
    for t in np.linspace(0, 1, n): ell(tuple(np.array(a) * (1 - t) + np.array(b) * t), (r0 + (r1 - r0) * t,) * 3)
ell((0, 0, -68), (17.5, 11.5, 16)); ell((0, -.3, -50), (16.2, 11.4, 20)); ell((0, -.8, -27), (18.0, 11.8, 19)); ell((0, 1.2, -9), (14.5, 7.0, 7.0)); cap((0, .8, -8), (0, -.6, 9), 6.6, 6.0, 8)
for s in (1, -1): ell((s * 17.2, .3, -12.5), (6.6, 6.8, 7.2)); cap((s * 18.6, .3, -13), (s * 31.5, -1.5, -42), 5.7, 4.9)
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in O]; bpy.context.view_layer.objects.active = O[0]; bpy.ops.object.join(); man = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
r = man.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .9; s = man.modifiers.new('s', 'SMOOTH'); s.iterations = 12; s.factor = .7; bpy.ops.object.convert(target='MESH'); man = bpy.context.object
c = man.modifiers.new('c', 'COLLISION'); man.collision.thickness_outer = .28; man.collision.thickness_inner = .4; man.collision.cloth_friction = 6
# cloth
m = polo.modifiers.new('cloth', 'CLOTH'); q = m.settings; q.quality = 9; q.mass = .32; q.tension_stiffness = 22; q.compression_stiffness = 14; q.shear_stiffness = 9; q.bending_stiffness = 1.1; q.tension_damping = 8; q.compression_damping = 8; q.shear_damping = 6; q.bending_damping = .6; q.air_damping = 2.5; q.use_sewing_springs = True; q.sewing_force_max = 14
cs = m.collision_settings; cs.collision_quality = 4; cs.distance_min = .22; cs.use_self_collision = True; cs.self_distance_min = .28; cs.self_friction = 4; N = int(os.environ.get('FRAMES', '130')); m.point_cache.frame_end = N + 1; sc.frame_end = N; sc.gravity = (0, 0, -9.8)
q.effector_weights.gravity = 0; q.effector_weights.keyframe_insert('gravity', frame=1); q.effector_weights.keyframe_insert('gravity', frame=26); q.effector_weights.gravity = 1; q.effector_weights.keyframe_insert('gravity', frame=44)
import time; t0 = time.time()
for f in range(1, N + 1):
    sc.frame_set(f)
    if f % 10 == 0: print('frame', f, round(time.time() - t0), 's', flush=True)
dg = bpy.context.evaluated_depsgraph_get(); ev = polo.evaluated_get(dg).data; X = np.empty(len(ev.vertices) * 3, np.float32); ev.vertices.foreach_get('co', X); X = X.reshape(-1, 3)
gap = np.linalg.norm(X[seam] - X[np.array(seam) + nf], axis=1); print('seam gap mean/max', gap.mean(), gap.max())
# weld the seams
mid = (X[seam] + X[np.array(seam) + nf]) / 2; X[seam] = mid; X[np.array(seam) + nf] = mid; tagv = np.array(tf + [''] * (nf - len(tf)) + tb + [''] * (len(Vb) - len(tb)))
uv = np.r_[Vf[:, :2], Vb[:, :2]]; side = np.r_[np.zeros(nf), np.ones(len(Vb))]; nl_f = [i for i in range(len(tf)) if tf[i] == 'neck']; nl_b = [i + nf for i in range(len(tb)) if tb[i] == 'neck']; ne = [2 * L, 0]   # neck points (left, right)
os.makedirs(OUT, exist_ok=True); T = [f for f in F]; np.savez_compressed(f'{OUT}/polo.npz', X=X.astype(np.float32), F=np.array([(f + f[-1:])[:4] if len(f) == 3 else f for f in T], np.int32), uv=uv.astype(np.float32), side=side.astype(np.int8), tag=tagv, seam=np.array(seam), nf=nf, neck_f=np.array(nl_f), neck_b=np.array(nl_b), nk=np.array(ne))
Mv = np.empty(len(man.data.vertices) * 3, np.float32); man.data.vertices.foreach_get('co', Mv); print('done', X.min(0), X.max(0), flush=True)
