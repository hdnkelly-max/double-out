import os; ART = os.environ.get('HOME_NEW_ART', '.')   # folder with shed.png penthouse.png lodge.png; writes cabinet_raw.json next to this script
import sys, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from edges import gradmaps
# Cabinet INNER glass panes, the shelf lines inside them and the wall shelves, read off 0.02 grid overlays then snapped to the strongest Sobel edge (+-.006).
# panes = [[x0, x1], ...] (the glass, divider left out); shelves = approximate y of each shelf's top edge, glass top = first row's ceiling, floor = last row's base
EYE = {   # open shelf units: ONE pane (the bay width); shelves = approx y of each board's top edge except the floor board; floor = top edge of the bottom board
 'shed':      {'panes': [[.7223, .9196]], 'top': .2661, 'shelves': [.3405, .4345, .5287, .6238], 'floor': .6820, 'thick': .011, 'wall': None},
 'penthouse': {'panes': [[.656, .8604]],  'top': .2147, 'shelves': [.3287, .4404, .552],  'floor': .672,  'thick': .011, 'wall': {'x': [.22, .385], 'shelves': [.577], 'above': [.50, .56]}},
 'lodge':     {'panes': [[.6586, .859]],  'top': .2364, 'shelves': [.3287, .4463, .5553], 'floor': .6662, 'thick': .012, 'wall': None},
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
    xa, xb = panes[0][0] + .02, panes[0][1] - .02
    shelves = [peak_y(y, xa, xb) for y in e['shelves']]
    top = peak_y(e['top'], xa, xb); floor = peak_y(e['floor'], xa, xb)
    w = e['wall'] or {'x': [0, 0], 'shelves': [], 'above': [0, 0]}; wx0, wx1 = w['x']
    wall = [peak_y(y, wx0 + .01, wx1 - .01) for y in w['shelves']]
    out[n] = {'panes': panes, 'glass_top': top, 'shelf_lines': shelves, 'floor_line': floor, 'shelf_thick': e['thick'],
              'wall_x': [wx0, wx1], 'wall_shelf_lines': wall, 'wall_above': w['above']}
    print(n, json.dumps(out[n]))
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cabinet_raw.json'), 'w'), indent=1)
