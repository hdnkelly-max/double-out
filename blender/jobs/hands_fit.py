# New hands on finished figures. usage: SITE=<dir with assets/chars> CACHE=<pictures from chars_build.py> OUT=<dir> python3 hands_fit.py <key,key>
# writes OUT/chars/<key>.glb, OUT/chars/m/<key>.glb, OUT/hands/<key>.json (finger shapes, grip seat and line, twist joints)
import os, sys, json, time, traceback, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../lib'); import glb, handfit, charexport
from PIL import Image
O = os.environ['OUT']; [os.makedirs(O + d, exist_ok=True) for d in ('/chars/m', '/hands')]
for k in sys.argv[1].split(','):
    try:
        t = time.time(); geo = f"{os.environ['SITE']}/assets/chars/{k}.glb"; pics = {n: np.asarray(Image.open(f"{os.environ['CACHE']}/{k}_{n}.png")).astype('f4') / 255 for n in ('color', 'nrm', 'orm', 'mask')}; r = handfit.fit(geo, k, pics); tmp = f'{O}/raw_{k}.glb'; info, hv = handfit.assemble(r, k, pics, tmp); q = handfit.paint(r, k, pics, hv)
        charexport.pack(tmp, f'{O}/chars/{k}.glb', q['color'], q['nrm'], q['orm'], q['mask'], 2048, 2048, 1024, 1024, 88, 84); charexport.pack(tmp, f'{O}/chars/m/{k}.glb', q['color'], q['nrm'], q['orm'], q['mask'], 1536, 1024, 1024, 512, 84, 86); a, c = charexport.compare(tmp, f'{O}/chars/{k}.glb'), charexport.compare(tmp, f'{O}/chars/m/{k}.glb')
        # nothing above the arms may move: head points are the same numbers in the same places
        m0, m1 = glb.mesh(geo), glb.mesh(f'{O}/chars/{k}.glb'); p0 = m0['j']['meshes'][0]['primitives']; p1 = glb.read(f'{O}/chars/{k}.glb'); hd = 0.
        for x, y in zip(p0, p1[0]['meshes'][0]['primitives']): A = glb.acc(m0['j'], m0['b'], x['attributes']['POSITION']); B = glb.acc(p1[0], p1[1], y['attributes']['POSITION'])[:len(A)]; J = glb.acc(m0['j'], m0['b'], x['attributes']['JOINTS_0']); w = glb.acc(m0['j'], m0['b'], x['attributes']['WEIGHTS_0']); hi = [i for i, n in enumerate(m0['names']) if n in ('Head', 'Neck', 'HeadTop_End')]; e = (w * np.isin(J, hi)).sum(1) > .5; hd = max(hd, float(np.abs(A[e] - B[e]).max(initial=0)))
        json.dump(dict(version=1, key=k, units='metres at 1.78 m tall', frame='x along the straight fingers, y out of the palm, z toward the thumb (both hands)', quat='local to the parent bone, absolute (includes the rest)', hands=info), open(f'{O}/hands/{k}.json', 'w'), separators=(',', ':')); os.remove(tmp) if not os.environ.get('KEEP') else None
        print(k, 'ok' if a['ok'] and c['ok'] and hd == 0 else 'BAD', dict(head_moved=hd, trip=a['ok'], trip_m=c['ok'], pts=len(m1['P']) - len(m0['P']), desktop=os.path.getsize(f'{O}/chars/{k}.glb'), mobile=os.path.getsize(f'{O}/chars/m/{k}.glb'), tones=r['tones'], s=round(time.time() - t)), flush=True)
    except Exception: print(k, 'FAIL', traceback.format_exc()[-900:], flush=True)
