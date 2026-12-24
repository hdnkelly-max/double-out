"""python3 blender/diorama/pack.py <render dir> <key> [out=s4/look/diorama]   collects one venue's renders from every job into the game folder and writes <key>.json (cameras, plate, pose, lights)"""
import sys, os, glob, json, shutil
src, key = sys.argv[1:3]; out = sys.argv[3] if len(sys.argv) > 3 else 's4/look/diorama'; os.makedirs(out, exist_ok=True)
from PIL import Image
G = lambda p: sorted(glob.glob(os.path.join(src, '**', p), recursive=True)); J = json.load(open(G(key+'.set.json')[-1])); J.pop('W', 0); J.pop('D', 0); J.pop('bench', 0); X = json.load(open(G(key+'.x.json')[-1])) if G(key+'.x.json') else {}
def run(letter, name):
    C = {}; [C.update(json.load(open(f))) for f in G('%s.%s[0-9]*.json' % (key, letter))]; F = {int(os.path.basename(f)[len(key)+2:-5]): f for f in G('%s_%s[0-9][0-9][0-9].webp' % (key, letter))}
    n = len(F); assert n and set(F) == set(range(n)) and all(str(i) in C for i in range(n)), (name, n, sorted(F)[:3], sorted(F)[-3:], len(C))
    w, h = Image.open(F[0]).size; [shutil.copy(F[i], os.path.join(out, '%s_%s%03d.webp' % (key, letter, i))) for i in range(n)]; return dict(n=n, w=w, h=h, cam=[C[str(i)] for i in range(n)])
J['reveal'] = dict(run('r', 'reveal'), fps=24)
if G(key+'_t000.webp'): J['turn'] = run('t', 'turn'); [shutil.copy(f, out) for f in G(key+'_o[0-9][0-9][0-9].webp')]
for n in ('share', 'cut', 'cut_off', 'thumb', 'still'): [shutil.copy(f, out) for f in G('%s_%s.webp' % (key, n))]
[shutil.copy(f, out) for f in G('bench.webp')]; J.update({k: X[k] for k in ('share', 'cut') if k in X})
r = lambda o: round(o, 5) if isinstance(o, float) else {k: r(v) for k, v in o.items()} if isinstance(o, dict) else [r(v) for v in o] if isinstance(o, list) else o
json.dump(r(J), open(os.path.join(out, key+'.json'), 'w'), separators=(',', ':')); print(key, 'files', len(glob.glob(os.path.join(out, key+'*'))), 'KB', sum(os.path.getsize(f) for f in glob.glob(os.path.join(out, key+'*')))//1024)
