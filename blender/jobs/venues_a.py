"""python jobs/venues_a.py <pub|club> <walk|oche|pane|card|env|fig|lights> [scale=1] [samples=256] [part i/n]
walkf / ochef = the blurred foreground card with alpha. A part is one band of the frame (grade_a.py joins them).
Renders one view of a room. fig = the pane view with hayden standing at the oche (proof only)."""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
import bpy, numpy as np
import venues_a as K
from venues_a import *

if '+' in sys.argv[2]:
    import subprocess
    for v in sys.argv[2].split('+'): subprocess.run([sys.executable, os.path.abspath(__file__), sys.argv[1], v]+(['.5', '256'] if v in ('env', 'white') else sys.argv[3:]), check=True)
    sys.exit(0)
key, view = sys.argv[1], sys.argv[2]; fgv = view.endswith('f') and view[:-1] in ('walk', 'oche'); part = tuple(int(q) for q in sys.argv[5].split('/')) if len(sys.argv) > 5 else None; scale = float(sys.argv[3]) if len(sys.argv) > 3 else 1.; samples = int(sys.argv[4]) if len(sys.argv) > 4 else 256
OUT = os.environ.get('OUT', '/tmp/va/out'); os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
room = __import__('room_'+key)
R = room.build(view[:-1] if fgv else view)          # {cams, json, exposure, haze, ...}
if view == 'fig' or os.environ.get('FIG'):
    f = R['fig']; figure(os.environ.get('WHO', 'hayden'), f['loc'], f['yaw'], 'stand', 1.72, arms=f.get('arms'))
if view == 'white':     # a white polo's worth of cloth where the player stands: the figure is matched to its brightness
    simple('white80', '#e7e7e7', .8, var=0., bump=0.); W = World(1); x, y, _ = R['fig']['loc']; W.lathe('white80', [(0, .70), (.12, .70), (.17, .78), (.18, 1.0), (.17, 1.25), (.11, 1.38), (0, 1.41)], (x, y, 0), seg=48); W.build(); scale = .25; samples = 128
nm = 'pane' if view in ('fig', 'white') else view[:-1] if fgv else view
SZ = dict(walk=(1290, 2293), oche=(1290, 2293), pane=(1290, 1130), card=(1200, 675), env=(1024, 512))[nm]; CAP = dict(walk=420, oche=420, pane=420, card=160, env=40)[nm]
w, h = int(SZ[0]*scale), int(SZ[1]*scale); c = R['cams'][nm]
setup(samples, R.get('exposure', 0.), 'AgX - Medium High Contrast', R.get('world', (.01, .012, .02)), R.get('wk', 1.))
cam = camera(c['loc'], c['look'], c.get('vfov', 60), w, h, c.get('shift', (0, 0)), True, c.get('pitch', 0.), c.get('focus'), c.get('fstop')); cam.data.clip_start = c.get('clip', .03)
if nm == 'env':
    cam.data.type = 'PANO'
    try: cam.data.panorama_type = 'EQUIRECTANGULAR'
    except Exception: cam.data.cycles.panorama_type = 'EQUIRECTANGULAR'
s = bpy.context.scene
if fgv:         # only the foreground props are seen, but the whole room still lights them
    for o in bpy.data.objects:
        if o.type in ('MESH', 'LIGHT'): o.visible_camera = False
    bpy.context.view_layer.update(); W = World(5); C = cam.matrix_world; right, fwd = C.to_3x3() @ Vector((1, 0, 0)), C.to_3x3() @ Vector((0, 0, -1)); fwd.z = 0; fwd.normalize(); W.st[-1] = Matrix.Translation((C.translation.x, C.translation.y, 0)) @ Matrix((right, fwd, (0, 0, 1))).transposed().to_4x4()
    room.foreground(W, nm); old = set(bpy.data.objects); W.build(); cam.data.dof.aperture_fstop = 1.1; s.render.film_transparent = True; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = os.path.join(TMP, 'fg.exr'); bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(s.render.filepath); a = np.empty(w*h*4, 'f'); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1]; np.savez_compressed(os.path.join(OUT, '%s_%s.npz' % (key, view)), fg=a.astype('float16')); import grade_a; grade_a.fgcard(key, nm, a, 2.**R['exposure'], OUT); sys.exit(0)
if part:
    i, n = part; ov = 40/h; s.render.use_border = True; s.render.use_crop_to_border = True; s.render.border_min_x, s.render.border_max_x = 0., 1.; s.render.border_max_y = min(1., 1-(i-1)/n+(ov if i > 1 else 0)); s.render.border_min_y = max(0., 1-i/n-(ov if i < n else 0))
if os.environ.get('CROP'):      # x0,x1,y0,y1 (y up): one corner at final settings, to judge noise
    s.render.use_border = s.render.use_crop_to_border = True; s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = [float(q) for q in os.environ['CROP'].split(',')]
ex = os.path.join(TMP, 'exr'); os.makedirs(ex, exist_ok=True); passes(ex); s.render.filepath = os.path.join(TMP, 'dummy.png')
if os.environ.get('SAVE'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['SAVE'])
bpy.ops.render.render(write_still=True)
import glob, json
F = {}
for g in GROUPS+('depth',):
    f = sorted(glob.glob(os.path.join(ex, '*%s*.exr' % g))); print(g, f); F[g] = load_exr(f[0])
np.savez_compressed(os.path.join(OUT, '%s_%s%s.npz' % (key, view, '_p%dof%d' % part if part else '')), depth=F['depth'][..., 0].astype('float16'), **{g: np.minimum(F[g], 6e4).astype('float16') for g in GROUPS})
json.dump(R['json'], open(os.path.join(OUT, key+'.raw.json'), 'w'), indent=1); json.dump(dict(exposure=R['exposure'], glow=R.get('glow', .1), veil=R.get('veil', [0, 0, 0]), vig=R.get('vig', .18)), open(os.path.join(OUT, '%s_%s.grade.json' % (key, view)), 'w'))
import grade_a
if part: sys.exit(0)
if os.environ.get('CROP'):
    from PIL import Image
    a = film(sum(F[g] for g in GROUPS)*2.**R['exposure']); Image.fromarray(np.uint8(np.clip(a, 0, 1)*255)).save(os.path.join(OUT, 'crop_%s_%s.png' % (key, view))); sys.exit(0)
if view == 'white': grade_a.white(key, OUT)
else: grade_a.run(key, view, OUT, OUT)
