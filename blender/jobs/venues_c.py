# usage: jobs/venues_c.py <key> <view> <group,group|full> <samples> <scale> [lite]     key: palace tt tc
import sys, os, subprocess
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
try: import OpenEXR, cv2
except ImportError: subprocess.check_call([sys.executable, '-m', 'pip', 'install', '-q', 'OpenEXR', 'opencv-python-headless'])
key, view, groups, spp, scale = sys.argv[1:6]
import venues_c as K, importlib, time
t = time.time(); m = importlib.import_module('venues_c_' + key); m.build(view, 'lite' not in sys.argv); print('BUILD', round(time.time() - t), 's', flush=True)
import bpy
for g in groups.split(','):
    s = float(scale) * (1 if g in ('base', 'full', 'f') else .5 if float(scale) >= .99 else 1); K.render(f'{key}_{view}', int(spp), 6., g, s)
bpy.ops.wm.quit_blender() if False else None
