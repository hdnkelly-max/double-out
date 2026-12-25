# the eyes close up, one row a head: open, aim, blink half, blink, wince, wink-free squint:  python3 tools/act/eye_strip.py <key,..> <out.jpg>
import sys, os, numpy as np; R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path.insert(0, R + '/blender/lib'); import faceshape as F; from PIL import Image, ImageDraw
rows = []
for k in sys.argv[1].split(','):
    s = F.Face(k).build(); at = [s.L[1][0], (s.L[F.REU][:, 1].mean() + s.L[F.LEU][:, 1].mean()) / 2, .1]; B = lambda a: dict(blinkL=a, blinkR=a); lab = lambda i, t: (ImageDraw.Draw(i).text((8, 6), k + '  ' + t, fill=(20, 20, 20)), np.asarray(i))[1]; W, H = 420, 210
    for y, nm in ((0, ''), (40, ' 3/4'), (78, ' side')): rows.append(np.hstack([lab(Image.fromarray(s.shot(B(a), W, H, at=at, fov=3.9 * s.q, yaw=y)), f'{int(a * 100)}%{nm}') for a in (0, .25, .5, .75, 1)]))
    last = [lab(Image.fromarray(s.shot(F.EXPR[e], W, H, at=at, fov=3.9 * s.q)), n) for e, n in (('focus', 'aim'), ('wince', 'wince'))]; ph = Image.new('RGB', (W * 3, H), (11, 12, 14))
    for i, m in enumerate(({}, B(1), F.EXPR['wince'], F.EXPR['focus'])): ph.paste(Image.fromarray(s.shot(m, 480, 560)).resize((150, 175), Image.LANCZOS), (30 + i * 200, 18))
    rows.append(np.hstack(last + [np.asarray(ph)]))
Image.fromarray(np.vstack(rows)).save(sys.argv[2] + '.part.jpg', quality=90); os.replace(sys.argv[2] + '.part.jpg', sys.argv[2])
