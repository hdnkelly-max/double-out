import os; ART = os.environ.get('HOME_NEW_ART', '.')   # folder with shed.png penthouse.png lodge.png (writes anchors_raw.json and overlays there)
import sys, json, cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from edges import gradmaps, snap
# eyeballed ROIs read off 0.025 grid overlays; every box is then snapped to the strongest edge within +-.005 (Sobel) = the pixel measurement
EYE = {   # open-shelf plates (5 Dec night)
 'penthouse': {
   'frames_cols': [[.4936,.5326],[.5391,.5768],[.5833,.6211]], 'frames_rows': [[.336,.41],[.42,.498]],
   'shelves': [[.656,.3287,.8604,.3394],[.656,.4404,.8604,.4511]],
   'cabinet': [.655,.2147,.8624,.708], 'door': [.065,.303,.206,.703], 'phone': [.225,.40,.26,.45],
   'rug': [.154,.758,.715,.897], 'join': .703, 'window': [.875,0.0,1.0,.75],
   'board': {'c':[.4113,.4328],'d':.12}, 'oche':[.388,.908,.492,.914]},
 'shed': {
   'frames_cols': [[.5195,.5664],[.5755,.6224],[.6315,.678]], 'frames_rows': [[.137,.217],[.232,.318]],
   'shelves': [[.7223,.3405,.9196,.3512],[.7223,.4345,.9196,.4452]],
   'cabinet': [.7023,.2396,.9427,.7124], 'door': [.057,.26,.161,.719], 'phone': [.254,.463,.293,.502],
   'rug': [.17,.805,.86,.949], 'join': .707, 'window': [.0,.2,.045,.42],
   'board': {'c':[.4186,.286],'d':.107}, 'oche':[.32,.724,.54,.729]},
 'lodge': {
   'frames_cols': [[.509,.5495],[.5534,.5924],[.5964,.634]], 'frames_rows': [[.309,.389],[.40,.482]],
   'shelves': [[.6586,.3287,.859,.3447],[.6586,.4463,.859,.4623]],
   'cabinet': [.6575,.2306,.8626,.69], 'door': [.055,.344,.165,.697], 'phone': [.185,.445,.23,.475],
   'rug': [.12,.742,.682,.898], 'join': .697, 'window': [.9,.1,1.0,.75],
   'board': {'c':[.423,.398],'d':.094}, 'oche':[.342,.909,.474,.914]},
}
out = {}
for n, e in EYE.items():
    gx, gy = gradmaps(n); H, W = gx.shape
    r = {}
    fr = []
    for ri in e['frames_rows']:
        for ci in e['frames_cols']:
            fr.append(snap(gx, gy, [ci[0], ri[0], ci[1], ri[1]], tol=.005))
    r['frames'] = fr
    r['shelves'] = [snap(gx, gy, b, tol=.005) for b in e['shelves']]
    r['cabinet'] = snap(gx, gy, e['cabinet'], tol=.005)
    r['door'] = snap(gx, gy, e['door'], tol=.005)
    r['phone'] = e['phone']; r['rug'] = e['rug']; r['join'] = e['join']; r['window'] = e['window']; r['oche'] = e['oche']
    r['board'] = e['board']
    out[n] = r
    print(n, json.dumps(r))
json.dump(out, open(ART+'/anchors_raw.json','w'), indent=1)
# overlay
for n, r in out.items():
    im = cv2.imread(f'{ART}/{n}.png'); H, W = im.shape[:2]
    def R(b, col): cv2.rectangle(im, (int(b[0]*W), int(b[1]*H)), (int(b[2]*W), int(b[3]*H)), col, 2)
    for b in r['frames']: R(b, (0,255,0))
    for b in r['shelves']: R(b, (255,255,0))
    R(r['cabinet'], (0,200,255)); R(r['door'], (255,0,255)); R(r['rug'], (0,0,255)); R(r['oche'], (255,255,255))
    if r['phone']: R(r['phone'], (255,128,0))
    cv2.circle(im, (int(r['board']['c'][0]*W), int(r['board']['c'][1]*H)), int(r['board']['d']*W/2), (0,255,0), 2)
    cv2.line(im, (0, int(r['join']*H)), (W, int(r['join']*H)), (0,255,255), 2)
    cv2.imwrite(f'{ART}/{n}_anch.jpg', cv2.resize(im, (1024, 683)))
