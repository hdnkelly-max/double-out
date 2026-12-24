# python jobs/venues_b.py <opens|dpnz> <walk|oche|pane|card|env> [scale 0..1] [samples] [fig|white] [groups] [seed=n]
#  groups: renders rest, a and b on their own and keeps the scene-linear layers (npz) for lib/venues_b_grade.py; without it one full picture is graded to a jpg
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
import time, importlib, json, math
from venues_b import *
from venues_b_grade import finish
key, shot = sys.argv[1:3]; k = float(sys.argv[3]) if len(sys.argv) > 3 else 1; spp = int(sys.argv[4]) if len(sys.argv) > 4 else 320; T = time.time(); X = sys.argv[5:]
fig = 'white' if 'white' in X else shot if 'fig' in X else False; seed = next((int(x[5:]) for x in X if x.startswith('seed=')), 0); grp = next((x[2:] for x in X if x.startswith('g=')), None)
V = importlib.import_module('venues_b_' + key); info = V.build(fig=fig, near=7000 if k == 1 else 2600); sc = bpy.context.scene; print('built', round(time.time() - T), 's', len(bpy.data.objects), 'objects', flush=True)
os.makedirs(OUT, exist_ok=True); s = dict(V.SHOTS['pane'] if shot == 'env' else V.SHOTS[shot]); w, h = [int(round(x * k)) for x in s['size']]; cam = camera(**s['cam']); bpy.context.view_layer.update()
def light(n):   # figure light in pane-camera space, unit direction from the figure to the light
    o = bpy.data.objects[n]; v = (cam.matrix_world.to_3x3().inverted() @ (o.location - info['P0'] - Vector((0, 0, 1.4)))).normalized(); c = o.data.color; m = max(c); return dict(dir=[round(x, 3) for x in v], color=[round(x / m, 3) for x in c], power=o.data.energy, dist=round((o.location - info['P0'] - Vector((0, 0, 1.4))).length, 2))
if shot == 'env':
    J = {n: light(n) for n in ('key', 'rim', 'fill')}; json.dump(J, open(f'{OUT}/{key}_lights.json', 'w')); print(J)
    e = camera(info['P0'] + Vector((0, 0, 1.42)), rot=(math.pi / 2, 0, V.ENVROT), lens_v=50); e.data.type = 'PANO'; e.data.panorama_type = 'EQUIRECTANGULAR'; w, h = (1024, 512) if k == 1 else (512, 256)
for n in s.get('hide', []) if shot != 'env' else []:
    for o in sc.objects:
        if o.name.startswith(n): o.visible_camera = False
for n in s.get('remove', []) if shot != 'env' else []:
    for o in sc.objects:
        if o.name.startswith(n): o.hide_render = True
if s.get('clear') and shot != 'env': tidy(cam, info['P0'])
unveil(cam)
setup(w, h, spp); sc.cycles.seed = seed; tag = f'{key}_{shot}' + ('_' + (fig if fig == 'white' else 'fig') if fig else ''); L = {}
if 'groups' in X or grp:
    for g in (grp or 'rab').replace('r', 'R'):
        only(['rest'] if g == 'R' else [g]); L['rest' if g == 'R' else g] = shoot(TMP + '/p.exr'); print('group', g, round(time.time() - T), 's', flush=True)
else: only(['rest', 'a', 'b']); L['rest'] = shoot(TMP + '/p.exr'); print('rendered', round(time.time() - T), 's', flush=True)
if shot != 'env' and (not grp or 'r' in grp): L['depth'] = depth_pass(TMP + '/d.exr')
if 'groups' in X or grp: np.savez_compressed(f'{OUT}/{tag}{"_" + grp if grp else ""}_s{seed}.npz', **{a: b.astype('f2') for a, b in L.items()})
if not grp: finish(V, key, shot, L, OUT, tag, final=k == 1)
print('done', round(time.time() - T), 's', flush=True)
