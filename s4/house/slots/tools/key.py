# Stitch two overlay tiles (1568 wide) and/or key a magenta-background sprite sheet into separate RGBA sprites.
# usage: python3 key.py stitch A B H out.png [CURA=x,y CURB=x,y env]
#        python3 key.py key sheet.png outprefix names(comma) [maxside]
import sys, os, io
import numpy as np
from PIL import Image
from scipy import ndimage

def patch(t, v):
    if not v: return
    x, y = map(int, v.split(',')); sx = x - 30 if x > 40 else x + 30
    t.paste(t.crop((sx, max(0, y - 6), sx + 22, y + 28)), (x - 2, max(0, y - 6)))

def stitch(a, b, H, out):
    A = Image.open(a).convert('RGB'); B = Image.open(b).convert('RGB')
    patch(A, os.environ.get('CURA')); patch(B, os.environ.get('CURB'))
    full = Image.new('RGB', (1568, H)); full.paste(B, (0, H - B.height)); full.paste(A, (0, 0))
    full.save(out); print(out, full.size)

def key(sheet, prefix, names, maxside=1024):
    im = np.asarray(Image.open(sheet).convert('RGB')).astype(np.float32)
    R, G, B = im[..., 0], im[..., 1], im[..., 2]
    k = np.minimum(R, B) - G                      # magenta-ness
    lo = float(os.environ.get('KLO', '70')); a = np.clip(1 - (k - lo) / 110, 0, 1)
    s = np.clip(np.minimum(R, B) - G, 0, None)
    edge = ndimage.binary_dilation(a < 0.99, iterations=int(os.environ.get('EDGE', '3')))
    f = np.where(edge, 1.0, np.where(s > 25, 0.5, 0.0))
    if os.environ.get('FULLDESPILL') == '1': f = np.ones_like(s)
    R2 = R - s * f; B2 = B - s * f
    rgb = np.stack([np.clip(R2, 0, 255), G, np.clip(B2, 0, 255)], -1)
    if os.environ.get('UNMIX') == '1':
        al = np.clip(1 - np.clip(k, 0, None) / 235.0, 0, 1)
        al = np.where(al < 0.18, 0, al)
        M = np.array([255, 0, 255], np.float32)
        fg = (im - (1 - al[..., None]) * M) / np.maximum(al[..., None], 1e-3)
        rgb = np.clip(fg, 0, 255); a = np.clip((al - 0.18) / 0.82, 0, 1)
    if os.environ.get('DEPINK') == '1':
        Y = 0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]
        Cb = (rgb[..., 2] - Y) * 0.564; Cr = (rgb[..., 0] - Y) * 0.713
        q = (Cr > 0) & (Cb > -float(os.environ.get('CBTOL','0')))
        m = np.array([0.62, 0.78]); d = Cb * m[0] + Cr * m[1]
        Cb = np.where(q, Cb - d * m[0], Cb); Cr = np.where(q, Cr - d * m[1], Cr)
        Rr = Y + 1.403 * Cr; Bb = Y + 1.773 * Cb; Gg = Y - 0.344 * Cb - 0.714 * Cr
        rgb = np.clip(np.stack([Rr, Gg, Bb], -1), 0, 255)
    ch = int(os.environ.get('CHOKE', '0'))
    if ch: a = np.minimum(a, ndimage.grey_erosion(a, size=(2 * ch + 1, 2 * ch + 1)) * 0.5 + a * 0.5)
    # components on a solid mask
    solid = a > 0.5
    if int(os.environ.get("OPEN","2")) > 0: solid = ndimage.binary_opening(solid, iterations=int(os.environ.get("OPEN","2")))
    lab, n = ndimage.label(ndimage.binary_dilation(solid, iterations=int(os.environ.get("DIL","6"))))
    objs = ndimage.find_objects(lab)
    areas = [(lab[o] == i + 1).sum() for i, o in enumerate(objs)]
    big = [i for i, ar in enumerate(areas) if ar > 0.004 * solid.size]
    big.sort(key=(lambda i: objs[i][1].start) if os.environ.get('SORT')=='x' else (lambda i: (objs[i][0].start // 200, objs[i][1].start)))   # rows, then left to right
    names = names.split(',')
    print('found', len(big), 'objects for', len(names), 'names')
    for j, i in enumerate(big):
        sl = objs[i]; y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
        pad = 6; y0 = max(0, y0 - pad); x0 = max(0, x0 - pad); y1 = min(im.shape[0], y1 + pad); x1 = min(im.shape[1], x1 + pad)
        m = (lab[y0:y1, x0:x1] == i + 1)
        al = (a[y0:y1, x0:x1] * m * 255).astype(np.uint8)
        rgba = np.dstack([rgb[y0:y1, x0:x1].astype(np.uint8), al])
        sp = Image.fromarray(rgba, 'RGBA')
        sc = min(1, maxside / max(sp.size));
        if sc < 1: sp = sp.resize((round(sp.width * sc), round(sp.height * sc)), Image.LANCZOS)
        nm = names[j] if j < len(names) else 'extra%d' % j
        sp.save(prefix + nm + '.png')
        bb = io.BytesIO(); sp.save(bb, 'WEBP', quality=88, method=6, exact=False)
        open(prefix + nm + '.webp', 'wb').write(bb.getvalue())
        print(nm, sp.size, len(bb.getvalue()) // 1024, 'KB', 'bbox', (x0, y0, x1, y1))

if __name__ == '__main__':
    if sys.argv[1] == 'stitch': stitch(sys.argv[2], sys.argv[3], int(sys.argv[4]), sys.argv[5])
    else: key(sys.argv[2], sys.argv[3], sys.argv[4], int(sys.argv[5]) if len(sys.argv) > 5 else 1024)
