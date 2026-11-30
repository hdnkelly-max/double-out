# At-home pose reference composites: the real rig render placed in each room, graded to the room's light.
import sys, json, copy, numpy as np
from PIL import Image, ImageDraw, ImageFilter
SL='/tmp/claude-0/-home-claude/924920b0-6b0e-5913-a1e8-572af524c0a1/scratchpad/s4a/s4/house/slots/'
sys.path.insert(0,SL+'tools'); import compose as C; C.HERE=SL.rstrip('/')
slots=json.load(open(SL+'slots.json')); lib=json.load(open(SL+'library.json'))
PL=dict(x=.635, feet=.945, h=.50)
def room_light(plate):
    a=np.asarray(plate.convert('RGB')).astype(float); H,W=a.shape[:2]
    wall=a[int(.42*H):int(.66*H), int(.50*W):int(.76*W)].reshape(-1,3); fl=a[int(.80*H):int(.95*H), int(.45*W):int(.80*W)].reshape(-1,3)
    m=np.median(np.vstack([wall,fl]),0); lum=m.mean()
    tint=(m/lum)**.45; tint/=tint.mean()               # room colour cast, gently
    gain=np.clip((lum/150)**.35,.82,1.08)               # darker rooms darken him a little
    win=a[int(.2*H):int(.6*H), int(.05*W):int(.35*W)].reshape(-1,3); key=np.percentile(win,90,0); key=key/key.mean()
    flc=np.median(fl,0); bounce=flc/flc.mean()
    return dict(tint=[round(float(v),3) for v in tint], gain=round(float(gain),3), key=[round(float(v),3) for v in key], ks=.16, bounce=[round(float(v),3) for v in bounce])
def grade(fig, L):
    a=np.asarray(fig).astype(float); al=a[...,3:]; rgb=a[...,:3]
    h,w=rgb.shape[:2]; xs=np.linspace(1,0,w)[None,:,None]   # window on the left: warm key falls off to the right
    k=np.array(L['key'])[None,None,:]
    rgb=rgb*np.array(L['tint'])[None,None,:]*L['gain']; rgb=rgb*(1+L['ks']*xs*(k-1)+.10*(xs-.5))
    ys=np.clip((np.linspace(0,1,h)[:,None,None]-.7)/.3,0,1); rgb=rgb*(1+.12*ys*(np.array(L['bounce'])[None,None,:]-1))   # warm floor bounce on the legs
    return Image.fromarray(np.dstack([rgb.clip(0,255),al]).astype('uint8'),'RGBA')
def place(room, fig, L, glossy=False):
    W,H=room.size; f=fig.crop(fig.getbbox()); h=int(PL['h']*H); w=int(f.width*h/f.height); f=grade(f.resize((w,h),Image.LANCZOS),L)
    x=int(PL['x']*W-w/2); y=int(PL['feet']*H-h)
    sh=Image.new('L',(W,H),0); d=ImageDraw.Draw(sh); ew=.84*w
    d.ellipse([PL['x']*W-ew/2,PL['feet']*H-h*.025,PL['x']*W+ew/2,PL['feet']*H+h*.025],fill=int(255*.65)); d.ellipse([PL['x']*W-ew*.32,PL['feet']*H-h*.012,PL['x']*W+ew*.32,PL['feet']*H+h*.012],fill=int(255*.8))
    sh=sh.filter(ImageFilter.GaussianBlur(5)); room=Image.composite(Image.new('RGBA',(W,H),(12,7,4,255)),room,sh)
    if glossy:   # faint floor reflection: flipped, 12% alpha, fading over 20% of his height
        r=f.transpose(Image.FLIP_TOP_BOTTOM); fade=np.clip(1-np.arange(r.height)/(.2*r.height),0,1)[:,None]*.12
        ra=np.asarray(r).astype(float); ra[...,3]*=fade; room.alpha_composite(Image.fromarray(ra.astype('uint8'),'RGBA'),(x,int(PL['feet']*H)))
    room.alpha_composite(f,(x,y)); return room
if __name__=='__main__':
    poses=sys.argv[1].split(','); out=sys.argv[2]
    figs={p:Image.open('out/'+p).convert('RGBA') for p in poses}
    LT={}; tiles=[]
    for si in range(7):
        st=slots['stages'][si]; pick=dict(st['default']); pick['cards']='frame_dark_walnut'
        room=C.compose(si,pick,slots,lib); L=room_light(room)
        if si==5: L['ks']=.28; L['gain']=round(L['gain']*1.04,3)   # beach: brighter window key (QA r2)
        LT[si+1]=L
        im=place(room.copy(),figs[poses[si%len(poses)]],L,glossy=(si==6))
        ImageDraw.Draw(im).text((8,6),f'{si+1} {st["name"] if "name" in st else ""} {poses[si%len(poses)][:-4]}',fill=(255,255,0)); tiles.append(im.convert('RGB').resize((640,427),Image.LANCZOS))
    S=Image.new('RGB',(1288,4*431),(16,16,20))
    for i,t in enumerate(tiles): S.paste(t,((i%2)*648,(i//2)*431))
    S.save(out,quality=88); json.dump(LT,open('room_light.json','w'),indent=1); print(out)
