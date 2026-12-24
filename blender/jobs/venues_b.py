# python jobs/venues_b.py <opens|dpnz> <walk|oche|pane|card|env> [scale 0..1] [samples] [fig|white] [groups] [seed=n]
#  groups: renders rest, a and b on their own and keeps the scene-linear layers (npz) for lib/venues_b_grade.py; without it one full picture is graded to a jpg
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
import time, importlib, json, math
from venues_b import *
from venues_b_grade import finish
key, shot = sys.argv[1:3]; k = float(sys.argv[3]) if len(sys.argv) > 3 else 1; spp = int(sys.argv[4]) if len(sys.argv) > 4 else 320; T = time.time(); X = sys.argv[5:]
fig = 'white' if 'white' in X else shot if 'fig' in X else False; seed = next((int(x[5:]) for x in X if x.startswith('seed=')), 0); grp = next((x[2:] for x in X if x.startswith('g=')), None)
V = importlib.import_module('venues_b_' + key); info = V.build(fig=fig, near=(13000 if key == 'opens' else 5000) if k == 1 else 2600); sc = bpy.context.scene; print('built', round(time.time() - T), 's', len(bpy.data.objects), 'objects', flush=True)
os.makedirs(OUT, exist_ok=True); s = dict(V.SHOTS['pane'] if shot in ('env', 'f') else V.SHOTS['walk'] if shot == 'fw' else V.SHOTS[shot]); w, h = [int(round(x * k)) for x in s['size']]; cam = camera(**s['cam']); bpy.context.view_layer.update()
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
if shot in ('f', 'fw'):      # foreground card: only what is right in front of the lens, straight alpha
    for o in sc.objects: o.visible_camera = False
    M = cam.matrix_world; hd = math.atan2(-M[0][2], M[1][2]) + math.pi if False else math.atan2(M[1][0], M[0][0])
    def put(me, r, u, f, sc_, rz): p = M @ Vector((r, u, -f)); o = inst(me, p, (0, 0, hd + rz), sc_); return o
    V.fg(put) if shot == 'f' else V.fgwalk(put, info['P'], info['C']); cam.data.dof.aperture_fstop *= .22 if shot == 'fw' else 1; only(['rest', 'a', 'b']); setup(w, h, spp); sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = TMP + '/f.exr'; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(TMP + '/f.exr'); a = np.empty(w * h * 4, 'f'); im.pixels.foreach_get(a); a = a.reshape(h, w, 4); al = np.clip(a[..., 3:], 0, 1); rgb = a[..., :3] / np.maximum(al, 1e-3) * 2. ** s.get('exposure', V.META['exposure'])
    d = curve(rgb[::-1]); q = Image.fromarray((np.clip(np.concatenate([d, al[::-1]], 2), 0, 1) * 255 + .5).astype('uint8'), 'RGBA').resize((w // 2, h // 2) if k == 1 else (w, h), Image.LANCZOS); webp(q, f'{OUT}/{key}_{'pane' if shot == 'f' else 'walk'}_f.webp', 60) if k == 1 else q.save(f'{OUT}/{key}_{'pane' if shot == 'f' else 'walk'}_f.png'); print('done', round(time.time() - T), 's'); sys.exit()
for o in sc.objects:
    q = next((v for n, v in s.get('dim', {}).items() if o.type == 'LIGHT' and o.name.startswith(n)), None) if shot not in ('env', 'f') else None
    if q: o.data.energy *= q
setup(w, h, spp); sc.cycles.seed = seed; tag = f'{key}_{shot}' + ('_' + (fig if fig == 'white' else 'fig') if fig else ''); L = {}
pt = next((x[6:] for x in X if x.startswith('patch=')), None)
if pt:   # patch=x0,y0,x1,y1,name: only that part of the picture (fractions from the top left), 'rest' light only, without the named lamp; pasted over the big render by lib/venues_b_grade.py
    x0, y0, x1, y1 = map(float, pt.split(',')[:4]); nm = pt.split(',')[4]; only(['rest'])
    for o in sc.objects:
        if o.name.startswith(nm): o.hide_render = True
    sc.render.use_border = True; sc.render.use_crop_to_border = False; sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = x0, x1, 1 - y1, 1 - y0
    px = shoot(TMP + '/p.exr'); np.savez_compressed(f'{OUT}/{key}_{shot}_patch.npz', px=px.astype('f2'), box=np.array([x0, y0, x1, y1])); print('patch done', round(time.time() - T), 's'); sys.exit()
if 'groups' in X or grp:
    for g in (grp or 'rab').replace('r', 'R'):
        only(['rest'] if g == 'R' else [g]); sc.cycles.samples = spp if g == 'R' else max(12, int(spp * .6)); L['rest' if g == 'R' else g] = shoot(TMP + '/p.exr'); print('group', g, round(time.time() - T), 's', flush=True)
else: only(['rest', 'a', 'b']); L['rest'] = shoot(TMP + '/p.exr'); print('rendered', round(time.time() - T), 's', flush=True)
if shot != 'env' and (not grp or 'r' in grp): L['depth'] = depth_pass(TMP + '/d.exr')
if 'groups' in X or grp: np.savez_compressed(f'{OUT}/{tag}{"_" + grp if grp else ""}_s{seed}.npz', **{a: (b.astype('f2').view('u2') & 0xFFF8).view('f2') for a, b in L.items()})
if not grp: finish(V, key, shot, L, OUT, tag, final=k == 1)
print('done', round(time.time() - T), 's', flush=True)
