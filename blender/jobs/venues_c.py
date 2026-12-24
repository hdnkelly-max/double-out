# usage: jobs/venues_c.py <key> <view+view> <group,group|full> <samples> <scale> [lite] [hero]     key: palace tt tc
import sys, os, subprocess
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
try: import OpenEXR, cv2
except ImportError: subprocess.check_call([sys.executable, '-m', 'pip', 'install', '-q', 'OpenEXR', 'opencv-python-headless'])
key, views, groups, spp, scale = sys.argv[1:6]
import venues_c as K, importlib, time, traceback
m = importlib.import_module('venues_c_' + key); bad = 0
for view in views.split('+'):
    try:
        t = time.time(); m.build(view, 'lite' not in sys.argv, 'hero' in sys.argv); print('BUILD', view, round(time.time() - t), 's', flush=True)
        for g in groups.split(','):
            s = float(scale) * (1 if g in ('base', 'full', 'f') else .5 if float(scale) >= .99 else 1); K.render(f'{key}_{view}' + ('_hero' if 'hero' in sys.argv else ''), int(spp), 6., g, s)
    except Exception: traceback.print_exc(); bad = 1
sys.exit(bad)
