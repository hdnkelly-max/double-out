# split a two-panel card sheet at its black gutter, trim black, crop to 2:3, save 700x1050 webp
import sys, io, numpy as np
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB'); names = sys.argv[2].split(',')
a = np.asarray(im).astype(int); lum = a.mean(2)
cols = lum.mean(0); mid = len(cols) // 2
win = range(mid - 150, mid + 150)
dark = [x for x in win if cols[x] < 18]
g0, g1 = (min(dark), max(dark)) if dark else (mid - 6, mid + 6)
for nm, (x0, x1) in zip(names, [(0, g0), (g1 + 1, im.width)]):
    p = im.crop((x0, 0, x1, im.height)); q = np.asarray(p).mean(2)
    rows = np.where(q.mean(1) > 18)[0]; cs = np.where(q.mean(0) > 18)[0]
    p = p.crop((cs[0], rows[0], cs[-1] + 1, rows[-1] + 1))
    w, h = p.size; tw = min(w, round(h * 2 / 3)); th = round(tw * 3 / 2)
    p = p.crop(((w - tw) // 2, (h - th) // 2, (w - tw) // 2 + tw, (h - th) // 2 + th)).resize((700, 1050), Image.LANCZOS)
    for qv in (88, 84, 80):
        b = io.BytesIO(); p.save(b, 'WEBP', quality=qv, method=6)
        if len(b.getvalue()) < 160 * 1024: break
    open('cards/%s.webp' % nm, 'wb').write(b.getvalue()); p.save('cards/%s.jpg' % nm, quality=85)
    print(nm, 'src', (w, h), len(b.getvalue()) // 1024, 'KB')
