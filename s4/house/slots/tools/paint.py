# paintable-wall alpha masks per stage from the bare plates: hue/sat match to seeded wall samples, inside the wall band, connected to the seeds
import cv2, numpy as np, json, sys
from scipy import ndimage
S = {  # wall band (y0,y1,x0,x1 fractions), seeds, hue/sat tolerance
 'shack':    dict(band=(.10,.67,0,1),   seeds=[(.45,.30),(.62,.25),(.40,.55),(.75,.38)], th=16, ts=70),
 'flat':     dict(band=(.13,.74,0,1),   seeds=[(.45,.30),(.62,.25),(.40,.55),(.80,.5),(.97,.4)], th=12, ts=60),
 'villa':    dict(band=(.14,.53,0,1),   seeds=[(.45,.30),(.62,.25),(.80,.4),(.05,.3)], th=14, ts=60),
 'bungalow': dict(band=(.14,.53,0,1),   seeds=[(.45,.30),(.62,.25),(.80,.4),(.05,.4)], th=14, ts=60),
 'lifestyle':dict(band=(.10,.535,0,1),  seeds=[(.45,.30),(.62,.25),(.80,.4),(.05,.3),(.5,.18)], th=10, ts=70),
 'beach':    dict(band=(.08,.735,.17,.90), seeds=[(.45,.30),(.62,.25),(.80,.5),(.5,.6),(.5,.15)], th=10, ts=70),
 'mansion':  dict(band=(.15,.75,0,1),   seeds=[(.45,.30),(.62,.25),(.80,.4),(.5,.6),(.05,.3)], th=10, ts=70),
}
EX_COMMON = []   # chair, floor lamp, side table+phone (x0,x1,y0,y1)
WIN = {'shack':(.125,.34,.155,.495),'flat':(.14,.345,.155,.53),'villa':(.14,.345,.155,.53),'bungalow':(.135,.35,.155,.54),
       'lifestyle':(.135,.335,.165,.54),'beach':(.17,.305,.20,.545),'mansion':(.115,.295,.13,.56)}
LAMP = (.062,.142,.30,.385)
EX = {'shack':[(0,.13,.42,1),(.195,.305,.53,.75)], 'flat':[LAMP], 'villa':[LAMP], 'bungalow':[LAMP], 'lifestyle':[LAMP,(.875,1,.49,.85)],
      'beach':[(.215,.30,.56,.80),(.86,1,.50,.85),(.06,.14,.36,.45)],
      'mansion':[(.205,.30,.555,.80),(.835,1,.50,.88),(.04,.135,.39,.52),(0,.14,.56,1)]}
for k_ in EX: EX[k_] = EX[k_] + [WIN[k_]]
out = {}
for k, c in S.items():
    im = cv2.imread('bare_%s_full.png' % k); H, W = im.shape[:2]
    hsv = cv2.cvtColor(cv2.GaussianBlur(im, (7, 7), 0), cv2.COLOR_BGR2HSV).astype(np.float32)
    h, s = hsv[..., 0], hsv[..., 1]
    y0, y1, x0, x1 = c['band']; band = np.zeros((H, W), bool); band[int(y0*H):int(y1*H), int(x0*W):int(x1*W)] = True
    sm = np.array([[h[int(y*H), int(x*W)], s[int(y*H), int(x*W)]] for x, y in c['seeds']])
    hc = np.median(sm[:, 0]); sc = np.median(sm[:, 1])
    dh = np.minimum(abs(h - hc), 180 - abs(h - hc))
    m = (dh < c['th']) & (abs(s - sc) < c['ts']) & band
    for x0_,x1_,y0_,y1_ in EX_COMMON + EX[k]: m[int(y0_*H):int(y1_*H), int(x0_*W):int(x1_*W)] = False
    m = ndimage.binary_opening(m, iterations=2)
    lab, n = ndimage.label(m)
    keep = {lab[int(y*H), int(x*W)] for x, y in c['seeds']} - {0}
    m = np.isin(lab, list(keep)); m = ndimage.binary_closing(m, iterations=4)
    holes = ndimage.binary_fill_holes(m) & ~m; hl, hn = ndimage.label(holes)
    if hn:
        hs = ndimage.sum(holes, hl, range(1, hn + 1)); small = [i + 1 for i, v in enumerate(hs) if v < 0.003 * H * W]
        m = m | np.isin(hl, small)
    for x0_,x1_,y0_,y1_ in EX_COMMON + EX[k]: m[int(y0_*H):int(y1_*H), int(x0_*W):int(x1_*W)] = False
    # never inside the window / furniture: erode a touch, feather 2px
    a = cv2.GaussianBlur((ndimage.binary_erosion(m, iterations=1)).astype(np.float32), (0, 0), 1.6)
    a8 = (a * 255).astype(np.uint8)
    cv2.imwrite('paint_%s.png' % k, cv2.resize(a8, (1280, 853), interpolation=cv2.INTER_AREA))
    L = (0.299 * im[..., 2] + 0.587 * im[..., 1] + 0.114 * im[..., 0])
    out[k] = round(float(np.median(L[m])), 1)
    print(k, 'cover %.0f%%' % (100 * m.mean()), 'wall_ref_luma', out[k])
json.dump(out, open('wall_ref.json', 'w'))
