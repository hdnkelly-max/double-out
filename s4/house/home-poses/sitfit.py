import sys, numpy as np
sys.argv=['x']; import roomfit as R
from PIL import Image, ImageDraw
def headw(im):
    a=np.asarray(im)[...,3]>40; ys=np.nonzero(a.any(1))[0]; y=ys[0]+int(.16*(ys[-1]-ys[0])); xs=np.nonzero(a[y])[0]; return xs[-1]-xs[0]
stand=Image.open('out/h_beer.png').convert('RGBA'); stand=stand.crop(stand.getbbox())
sit=Image.open('out/h_sit.png').convert('RGBA'); sit=sit.crop(sit.getbbox())
k=headw(sit)/headw(stand)   # sit bbox in standing-head units
def place_sit(room, L, seat_x, seat_y, stand_h, glossy=False):
    W,H=room.size; hw_target=headw(stand)*(stand_h*H/stand.height)
    sc=hw_target/headw(sit); f=sit.resize((int(sit.width*sc),int(sit.height*sc)),Image.LANCZOS); f=R.grade(f,L)
    x=int(seat_x*W-f.width/2); y=int(seat_y*H-f.height*.60)   # hips sit ~60% down the seated figure
    from PIL import ImageFilter
    a=np.asarray(f)[...,3]>60; ys=np.nonzero(a.any(1))[0]; fy=y+ys[-1]; fw=f.width*.55
    sh=Image.new('L',(W,H),0); ImageDraw.Draw(sh).ellipse([seat_x*W-fw/2,fy-fw*.06,seat_x*W+fw/2,fy+fw*.06],fill=150); sh=sh.filter(ImageFilter.GaussianBlur(4))
    room=Image.composite(Image.new('RGBA',(W,H),(12,7,4,255)),room,sh)
    if glossy:
        a2=np.asarray(f)[...,3]>60; yb=np.nonzero(a2.any(1))[0][-1]; R.C.reflect(room, f.crop((0,0,f.width,yb+1)), x, y+yb, .14, .2)
    room.alpha_composite(f,(x,y)); return room
if __name__=='__main__':
    tiles=[]
    for si in [0,3,5,6]:
        st=R.slots['stages'][si]; pick=dict(st['default']); pick.update(feature='ft_couch',cards='frame_dark_walnut'); R.lib['ft_couch'].update(x=.365,w_max=.41)
        room=R.C.compose(si,pick,R.slots,R.lib); L=R.room_light(room)
        im=place_sit(room.copy(),L,.45,st['feature']['y']+.09-.088,.47,glossy=(si==6)).convert('RGB').resize((640,427)); ImageDraw.Draw(im).text((6,4),f'{si+1} sit on the couch',fill=(255,255,0)); tiles.append(im)
    S=Image.new('RGB',(1288,862),(16,16,20))
    for i,t in enumerate(tiles): S.paste(t,((i%2)*648,(i//2)*435))
    S.save('sitfit.jpg')
