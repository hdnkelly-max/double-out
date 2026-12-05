import os; ART = os.environ.get('HOME_NEW_ART', '.')   # folder with shed.png penthouse.png lodge.png (writes anchors_raw.json and overlays there)
import sys, json, cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from edges import gradmaps, snap
# eyeballed ROIs read off 0.025 grid overlays; every box is then snapped to the strongest edge within +-.005 (Sobel) = the pixel measurement
EYE = {
 'penthouse': {
   'frames_cols': [[.495,.533],[.540,.5768],[.584,.6211]], 'frames_rows': [[.3379,.4111],[.4219,.498]],
   'shelves': [[.6556,.3838,.7487,.3975],[.6556,.4707,.7487,.4844]],
   'cabinet': [.7505,.3078,.8625,.7139], 'door': [.065,.3076,.208,.707], 'phone': None,
   'rug': [.1523,.7583,.7142,.8989], 'join': .707, 'window': [.875,0.0,1.0,.80],
   'board': {'c':[.4119,.4329],'d':.1159}, 'oche':[.37,.908,.492,.918]},
 'shed': {
   'frames_cols': [[.5137,.5605],[.5697,.6165],[.6225,.6725]], 'frames_rows': [[.2412,.3301],[.3447,.4346]],
   'shelves': [[.6992,.3281,.8294,.3799],[.7005,.4229,.8294,.4668]],
   'cabinet': [.8138,.2725,.9674,.7627], 'door': [.0547,.2861,.1504,.7607], 'phone': [.243,.502,.29,.545],
   'rug': [.15,.7994,.764,.9227], 'join': .748, 'window': [.0,.215,.045,.445],
   'board': {'c':[.4125,.352],'d':.1007}, 'oche':[.368,.928,.496,.935]},
 'lodge': {
   'frames_cols': [[.525,.565],[.5775,.6215],[.6335,.675]], 'frames_rows': [[.300,.3715],[.385,.462]],
   'shelves': [[.7065,.186,.815,.211],[.7065,.241,.815,.261]],
   'cabinet': [.726,.2785,.825,.670], 'door': [.027,.340,.15,.678], 'phone': [.145,.592,.204,.643],
   'rug': [.163,.678,.618,.84], 'join': .672, 'window': [.85,.10,1.0,.72],
   'board': {'c':[.4114,.3844],'d':.083}, 'oche':[.349,.855,.462,.862]},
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
