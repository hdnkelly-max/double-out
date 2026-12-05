import os; ART = os.environ.get('HOME_NEW_ART', '.')   # folder with shed.png penthouse.png lodge.png; writes cabinet_raw.json next to this script
import sys, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from edges import gradmaps
# Cabinet INNER glass panes, the shelf lines inside them and the wall shelves, read off 0.02 grid overlays then snapped to the strongest Sobel edge (+-.006).
# panes = [[x0, x1], ...] (the glass, divider left out); shelves = approximate y of each shelf's top edge, glass top = first row's ceiling, floor = last row's base
EYE = {
 'shed':      {'panes': [[.8454, .8887], [.909, .952]], 'top': .2964, 'shelves': [.3767, .4755, .5640, .6470], 'floor': .717, 'thick': .004,
               'wall': {'x': [.703, .826], 'shelves': [.3325, .4275], 'above': [.26, .34]}},
 'penthouse': {'panes': [[.7701, .8061], [.8166, .8524]], 'top': .3248, 'shelves': [.3926, .4642, .5415, .6158], 'floor': .6853, 'thick': .003,
               'wall': {'x': [.6600, .7440], 'shelves': [.3838, .4707], 'above': [.31, .39]}},
 'lodge':     {'panes': [[.7377, .7693], [.7807, .8125]], 'top': .3105, 'shelves': [.368, .4259, .4872, .5507], 'floor': .6354, 'thick': .003,
               'wall': {'x': [.7100, .8100], 'shelves': [.1905, .2430], 'above': [.15, .213]}},
}
out = {}
for n, e in EYE.items():
    gx, gy = gradmaps(n); H, W = gx.shape
    def peak_y(y, xa, xb, tol=.006):
        a, b = int((y - tol) * H), int((y + tol) * H); s = gy[a:b, int(xa * W):int(xb * W)].mean(axis=1); return round((a + int(np.argmax(s))) / H, 4)
    def peak_x(x, ya, yb, tol=.004):
        a, b = int((x - tol) * W), int((x + tol) * W); s = gx[int(ya * H):int(yb * H), a:b].mean(axis=0); return round((a + int(np.argmax(s))) / W, 4)
    ya, yb = e['top'] + .05, e['floor'] - .05
    panes = [[peak_x(p[0], ya, yb), peak_x(p[1], ya, yb)] for p in e['panes']]
    mid = (panes[0][1] + panes[1][0]) / 2; xa, xb = panes[0][0] + .006, panes[0][1] - .006
    shelves = [peak_y(y, xa, xb) for y in e['shelves']]
    top = peak_y(e['top'], xa, xb); floor = peak_y(e['floor'], xa, xb)
    w = e['wall']; wx0, wx1 = w['x']
    wall = [peak_y(y, wx0 + .01, wx1 - .01) for y in w['shelves']]
    out[n] = {'panes': panes, 'glass_top': top, 'shelf_lines': shelves, 'floor_line': floor, 'shelf_thick': e['thick'],
              'wall_x': [wx0, wx1], 'wall_shelf_lines': wall, 'wall_above': w['above']}
    print(n, json.dumps(out[n]))
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cabinet_raw.json'), 'w'), indent=1)
