import os; ART = os.environ.get('HOME_NEW_ART', '.')   # folder with shed.png penthouse.png lodge.png (writes anchors_raw.json and overlays there)
import cv2, json
Z = {
 'penthouse': {'wall_above_arch':[.02,.02,.15,.25],'floor_left_of_rug':[.05,.70,.25,.95],'wall_right_of_shelves':[.70,.10,.80,.60],'ceiling':[.55,0,.90,.12],'glass_view':[.88,.05,1,.80],'ledge_under_cards':[.55,.5,.70,.52]},
 'lodge': {'floor_left_of_rug':[.02,.70,.11,.97],'ceiling_left':[0,0,.13,.10],'ceiling_right':[.62,0,.78,.07],'view':[.86,.12,1,.70],'floor_below_rug':[.02,.86,.34,.97]},
}
for n, zs in Z.items():
    im = cv2.imread(f'{ART}/{n}.png'); H, W = im.shape[:2]
    for k, b in zs.items():
        cv2.rectangle(im, (int(b[0]*W), int(b[1]*H)), (int(b[2]*W), int(b[3]*H)), (0,255,0), 3); cv2.putText(im, k, (int(b[0]*W)+6, int(b[1]*H)+28), cv2.FONT_HERSHEY_SIMPLEX, .8, (0,255,0), 2)
    cv2.imwrite(f'{ART}/{n}_zones.jpg', cv2.resize(im, (1024, 683)))
