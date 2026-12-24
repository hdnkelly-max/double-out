# usage: jobs/venues_c.py <key> <view+view> <group,group|full> <samples> <scale> [lite] [hero]     key: palace tt tc
import sys, os, subprocess
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
try: import OpenEXR, cv2
except ImportError: subprocess.check_call([sys.executable, '-m', 'pip', 'install', '-q', 'OpenEXR', 'opencv-python-headless'])
key, views, groups, spp, scale = sys.argv[1:6]
import venues_c as K, importlib, time, traceback
def push(tag):
    """On Actions: put this view's files on out/<branch>-<tag> straight away, so a finished view is not stuck behind the publish job's queue."""
    if not os.environ.get('GITHUB_ACTIONS'): return
    import shutil, glob; ws = os.environ['GITHUB_WORKSPACE']; b = os.environ['GITHUB_REF_NAME']; d = '/tmp/pub'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    for f in glob.glob(os.path.join(os.environ['OUT'], tag + '_*')): shutil.copy(f, d)
    open(d + '/SOURCE.txt', 'w').write('source ' + os.environ['GITHUB_SHA'])
    env = dict(os.environ, GIT_INDEX_FILE='/tmp/pub.index', GIT_WORK_TREE=d, GIT_DIR=ws + '/.git'); g = lambda *a, **k: subprocess.check_output(['git', *a], env=env, cwd=d, text=True).strip()
    if os.path.exists('/tmp/pub.index'): os.remove('/tmp/pub.index')
    g('add', '-A', '-f', '.'); t = g('write-tree'); c = g('-c', 'user.name=look-rig', '-c', 'user.email=look@local', 'commit-tree', t, '-m', f'{tag} {groups}'); g('push', '-qf', 'origin', f'{c}:refs/heads/out/{b}-{tag}-' + groups.replace(',', '_')); print('PUSHED', tag, flush=True)
m = importlib.import_module('venues_c_' + key); bad = 0
for view in views.split('+'):
    try:
        t = time.time(); m.build(view, 'lite' not in sys.argv, 'hero' in sys.argv); print('BUILD', view, round(time.time() - t), 's', flush=True)
        for g in groups.split(','):
            s = float(scale) * (1 if g in ('base', 'full', 'f') else .5 if float(scale) >= .99 else 1); K.render(f'{key}_{view}' + ('_hero' if 'hero' in sys.argv else ''), int(spp), 6., g, s)
        try:
            import venues_c_pack as PK, numpy as np; tag = f'{key}_{view}' + ('_hero' if 'hero' in sys.argv else ''); T = np.array(m.g_walkway()) if hasattr(m, 'g_walkway') and key != 'tc' else None; PK.quick(key, tag, os.environ['OUT'], T, groups.split(','))
        except Exception: traceback.print_exc()
        try: push(f'{key}_{view}' + ('_hero' if 'hero' in sys.argv else ''))
        except Exception: traceback.print_exc()
    except Exception: traceback.print_exc(); bad = 1
sys.exit(bad)
