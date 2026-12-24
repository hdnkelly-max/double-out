# Packs the Blender masters (blender/jobs/board_bake.py) into the game's board set. usage: python3 tools/look/boardpack.py <dir with the PNGs>  -> s4/look/board/*.webp
# mask: R,B = sky occlusion, G = pinhole rank + wear heat. sisal: R,B = fibre normal x,y, G = fibre tone x cavity (G carries the most detail through webp).
import sys, os, glob
import numpy as np
from PIL import Image
src = sys.argv[1]; out = os.path.join(os.path.dirname(__file__), '..', '..', 's4', 'look', 'board'); os.makedirs(out, exist_ok=True); tot = 0
def find(n): return sorted(glob.glob(os.path.join(src, '**', n), recursive=True))[-1]
def rd(n, mode): im = Image.open(find(n)); a = np.asarray(im).astype(np.float32); a = a / (65535 if a.max() > 255 else 255); return a if mode == 'L' and a.ndim == 2 else (a[..., 0] if mode == 'L' else a[..., :3])
def save(n, a, size, q):
    global tot; im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im = im if im.size[0] == size else im.resize((size, size), Image.LANCZOS); f = os.path.join(out, n + '.webp'); im.save(f, 'WEBP', quality=q, method=6, use_sharp_yuv=True); k = os.path.getsize(f) / 1024; tot += k; print(f'{n:8s} {im.size[0]:5d} {k:7.0f} KB')
srgb = lambda x: np.where(x < .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - .055)
want = sys.argv[2:] or ['face', 'normal', 'mask', 'sisal', 'sur_pub', 'sur_pu']
if 'face' in want: save('face', srgb(rd('face_albedo.png', 'RGB')), 2048, 84)
if 'normal' in want: save('normal', rd('face_normal.png', 'RGB'), 1024, 90)
if 'mask' in want: ao = rd('face_ao.png', 'L'); ao = ao / np.percentile(ao, 90); h = rd('face_holes.png', 'L'); save('mask', np.stack([ao, h, ao], -1), 2048, 82)
if 'sisal' in want:
    n, ao, v = rd('tile_normal.png', 'RGB'), rd('tile_ao.png', 'L'), rd('tile_albedo.png', 'RGB')[..., 0]; ao = ao / np.percentile(ao, 97); t = v * np.clip(ao, 0, 1) ** 1.1; t = .5 * t / t.mean(); save('sisal', np.stack([n[..., 0], t, n[..., 1]], -1), 1024, 80)
for k in ('sur_pub', 'sur_pu'):
    if k in want: save(k, rd(k + '.png', 'RGB'), 1024, 80)
print(f'total {tot:.0f} KB')
