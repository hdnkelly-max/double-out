# usage: jobs/studio_walk.py <level>_<view>[,...] <samples> <scale> [lite] [hero] [groups=base,a,b,c,s]     e.g. studio_walk.py palace_gate 160 1
import sys, os, subprocess, time, json
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'lib', 'studio'))
try: import OpenEXR, cv2
except ImportError: subprocess.check_call([sys.executable, '-m', 'pip', 'install', '-q', 'OpenEXR', 'opencv-python-headless'])
names, spp, scale = sys.argv[1].split(','), int(sys.argv[2]), float(sys.argv[3]); G = next((a[7:].split(',') for a in sys.argv if a.startswith('groups=')), ['base', 'a', 'b', 'c', 's'])
import sk, st_sets as S, bpy, st_pack
if any(n.split('_')[0] in ('pub', 'club', 'opens', 'dpnz') for n in names): import st_rooms
for n in names:
    t = time.time(); S.BUILD[n]('lite' not in sys.argv); print('BUILD', n, round(time.time() - t), 's', flush=True)
    if 'hero' in sys.argv: y = bpy.context.scene.camera.location.y; S.put_hero((0, y - 4.6, S.P.WZ), 3.14159) if n.endswith('gate') else S.put_hero((0, y + 4.8, S.P.WZ), 0)
    meta = dict(walk=sk.POST.get('walk'), wall=sk.POST.get('wall'), floor=sk.POST.get('floor', 0)); c = bpy.context.scene.camera; meta.update(cam=[list(r) for r in c.matrix_world], lens=c.data.lens, shift=c.data.shift_y); json.dump(meta, open(os.path.join(sk.OUT, n + '.set.json'), 'w'))
    for g in G: sk.render(n, spp if g in ('base', 'full') else max(16, spp * 5 // 8), 6., g, scale if g in ('base', 'full') else scale * .5 if scale > .6 else scale)
    if G != ['full']: st_pack.pack(n)
