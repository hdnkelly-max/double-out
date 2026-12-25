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
m = importlib.import_module('venues_c_' + key); bad = 0; opt = dict(a.split('=') for a in sys.argv[6:] if '=' in a); full_res = float(scale) >= .99
PX = dict(walk=2.96, title=2.96, oche=2.96, pane=1.46, wide=2.07, card=.81, env=.13, white=.2, heads=.5); FLAT = ('card', 'wide'); SMALL = ('env', 'white', 'heads')
def plan(v):      # (group, scale) list for a view; in a final ('auto') every view gets the groups the packer needs
    if groups != 'auto': return [(g, float(scale) * (.5 if full_res and g in 'abc' else 1)) for g in groups.split(',')]
    if v.endswith('!'): return [('full', .6)] + ([] if key == 'tc' else [('c', .3)])      # proof picture with a figure in the set
    if v == 'heads': return [('f', .5)]
    if v in FLAT: return [('full', 1.)] + ([] if key == 'tc' else [('c', .5)])
    s = .4 if v == 'white' else 1.; return [('base', s), ('a', s if v in SMALL else .5), ('b', s if v in SMALL else .5)] + ([] if key == 'tc' else [('c', s if v in SMALL else .5)])
cost = {(v, g): max(.12, PX.get(v.strip('!'), 2.96) * s * s) for v in views.split('+') for g, s in plan(v)}; per = float(opt.get('budget', 0)) * 60 / sum(cost.values())
for view in views.split('+'):
    try:
        t = time.time(); v0, view = view, view.strip('!'); H_ = 'hero' in sys.argv or v0.endswith('!'); m.build(view, 'lite' not in sys.argv, H_); print('BUILD', view, round(time.time() - t), 's', flush=True); done = []
        for g, s in plan(v0): K.render(f'{key}_{view}' + ('_hero' if H_ else ''), int(spp), 6., g, s, per * cost[(v0, g)]); done.append(g)
        try:
            import venues_c_pack as PK, numpy as np; tag = f'{key}_{view}' + ('_hero' if H_ else ''); T = np.array(m.g_walkway()) if hasattr(m, 'g_walkway') and key != 'tc' else None; PK.quick(key, tag, os.environ['OUT'], T, done)
        except Exception: traceback.print_exc()
        try: push(f'{key}_{view}' + ('_hero' if H_ else ''))
        except Exception: traceback.print_exc()
    except Exception: traceback.print_exc(); bad = 1
sys.exit(bad)
