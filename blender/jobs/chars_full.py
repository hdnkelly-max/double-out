# Whole figures: the pictures (chars_build.py), then the modelled hands (hands_fit.py). usage: chars_full.py <key,key,...>   (env OUT, SITE as for chars_build.py)
# leaves OUT/chars/<key>.glb, OUT/chars/m/<key>.glb, OUT/hands/<key>.json, OUT/pv_<key>.jpg
import os, sys, subprocess, shutil
H = os.path.dirname(os.path.abspath(__file__)); O = os.environ['OUT']; T = '/tmp/chars_full'; os.makedirs(T, exist_ok=True); bad = []
for k in sys.argv[1].split(','):
    E = dict(os.environ, CACHE=T + '/cache', OUT=T + '/pic'); a = subprocess.run([sys.executable, H + '/chars_build.py', k], env=E); b = subprocess.run([sys.executable, H + '/hands_fit.py', k], env=dict(os.environ, CACHE=T + '/cache', OUT=O), capture_output=True, text=True); print(b.stdout[-900:], b.stderr[-600:], flush=True)
    if f'{k} ok ' not in b.stdout: bad.append(k)
    if os.path.exists(f'{T}/pic/pv_{k}.jpg'): shutil.copy(f'{T}/pic/pv_{k}.jpg', O)
    shutil.rmtree(T, ignore_errors=True)
print('FAILED ' + ','.join(bad) if bad else 'ALL OK'); sys.exit(1 if bad else 0)
