"""python jobs/venues_a.py <pub|club> <walk|oche|pane|card|env|fig|lights> [scale=1] [samples=256]
Renders one view of a room. fig = the pane view with hayden standing at the oche (proof only)."""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
import bpy, numpy as np
import venues_a as K
from venues_a import *

key, view = sys.argv[1], sys.argv[2]; scale = float(sys.argv[3]) if len(sys.argv) > 3 else 1.; samples = int(sys.argv[4]) if len(sys.argv) > 4 else 256
OUT = os.environ.get('OUT', '/tmp/va/out'); os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
room = __import__('room_'+key)
R = room.build(view)          # {cams, json, exposure, haze, ...}
if view == 'fig' or os.environ.get('FIG'):
    f = R['fig']; figure(os.environ.get('WHO', 'hayden'), f['loc'], f['yaw'], 'stand', 1.72, arms=f.get('arms'))
if view == 'white':     # a white polo's worth of cloth where the player stands: the figure is matched to its brightness
    simple('white80', '#e7e7e7', .8, var=0., bump=0.); W = World(1); x, y, _ = R['fig']['loc']; W.lathe('white80', [(0, .70), (.12, .70), (.17, .78), (.18, 1.0), (.17, 1.25), (.11, 1.38), (0, 1.41)], (x, y, 0), seg=48); W.build(); scale = .25
nm = 'pane' if view in ('fig', 'white') else view
SZ = dict(walk=(1290, 2293), oche=(1290, 2293), pane=(1290, 1130), card=(1200, 675), env=(1024, 512))[nm]; CAP = dict(walk=420, oche=420, pane=420, card=160, env=40)[nm]
w, h = int(SZ[0]*scale), int(SZ[1]*scale); c = R['cams'][nm]
setup(samples, R.get('exposure', 0.), 'AgX - Medium High Contrast', R.get('world', (.01, .012, .02)), R.get('wk', 1.))
cam = camera(c['loc'], c['look'], c.get('vfov', 60), w, h, c.get('shift', (0, 0)), True, c.get('focus'), c.get('fstop')); cam.data.clip_start = c.get('clip', .03)
if nm == 'env':
    cam.data.type = 'PANO'
    try: cam.data.panorama_type = 'EQUIRECTANGULAR'
    except Exception: cam.data.cycles.panorama_type = 'EQUIRECTANGULAR'
s = bpy.context.scene; ex = os.path.join(TMP, 'exr'); os.makedirs(ex, exist_ok=True); passes(ex); s.render.filepath = os.path.join(TMP, 'dummy.png')
if os.environ.get('SAVE'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['SAVE'])
bpy.ops.render.render(write_still=True)
import glob, json
F = {}
for g in GROUPS+('depth',):
    f = sorted(glob.glob(os.path.join(ex, '*%s*.exr' % g))); print(g, f); F[g] = load_exr(f[0])
np.savez_compressed(os.path.join(OUT, '%s_%s.npz' % (key, view)), depth=F['depth'][..., 0].astype('float16'), **{g: np.minimum(F[g], 6e4).astype('float16') for g in GROUPS})
json.dump(R['json'], open(os.path.join(OUT, key+'.raw.json'), 'w'), indent=1); json.dump(dict(exposure=R['exposure'], glow=R.get('glow', .1), veil=R.get('veil', [0, 0, 0]), vig=R.get('vig', .18)), open(os.path.join(OUT, '%s_%s.grade.json' % (key, view)), 'w'))
import grade_a
if view == 'white': grade_a.white(key, OUT)
else: grade_a.run(key, view, OUT, OUT)
