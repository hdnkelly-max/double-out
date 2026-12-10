import numpy as np,sys,math
from PIL import Image
import colorsys
def load(f,crop=None):
    im=Image.open(f).convert('RGB')
    if crop:im=im.crop(crop)
    return np.asarray(im).astype(float)
def sat(a):
    mx=a.max(2);mn=a.min(2);return (mx-mn)/(mx+1e-6)
def audit(name,a):
    h,w,_=a.shape
    r,g,b=a[...,0],a[...,1],a[...,2]
    # bull: strong red near centre
    red=(r>140)&(g<90)&(b<90)
    ys,xs=np.nonzero(red[int(h*.3):int(h*.7),int(w*.3):int(w*.7)])
    if len(xs)<20:return name,'no bull found'
    cx=xs.mean()+w*.3;cy=ys.mean()+h*.3
    # radial profile of saturation, max over angles of ring colour
    maxr=min(cx,cy,w-cx,h-cy)
    S=sat(a)*(a.max(2)>60)
    prof=[]
    for rr in range(2,int(maxr)):
        th=np.linspace(0,2*math.pi,180,endpoint=False)
        xs_=(cx+rr*np.cos(th)).astype(int).clip(0,w-1);ys_=(cy+rr*np.sin(th)).astype(int).clip(0,h-1)
        prof.append(S[ys_,xs_].mean())
    prof=np.array(prof)
    # double ring outer = last radius with prof > 0.55*max of outer half
    pk=prof[int(len(prof)*.5):].max()
    idx=[i for i,v in enumerate(prof) if v>0.6*pk and i>len(prof)*.4]
    Rout=idx[-1]+2 if idx else maxr
    # treble ring centre: peak sat in 0.5..0.7 R
    lo,hi=int(Rout*.5),int(Rout*.72)
    tr=lo+int(np.argmax(prof[lo-2:hi-2]))+0
    dr_lo,dr_hi=int(Rout*.88),int(Rout*.99)
    dr=dr_lo+int(np.argmax(prof[dr_lo-2:dr_hi-2]))
    # wedge colour check at 0.79R and 0.34R
    res=[]
    for k in range(20):
        ang=math.radians(-90+18*k)
        v=[]
        for f in (.79,):
            x=int(cx+Rout*f*math.cos(ang));y=int(cy+Rout*f*math.sin(ang))
            p=a[y-2:y+3,x-2:x+3].reshape(-1,3).mean(0);v.append(p.mean())
        res.append(v[0])
    med=np.median(res);pat=''.join('D' if x<med else 'L' for x in res)
    # treble/double colour: sample on ring
    def ringcol(f,k):
        ang=math.radians(-90+18*k);x=int(cx+Rout*f*math.cos(ang));y=int(cy+Rout*f*math.sin(ang));p=a[y-1:y+2,x-1:x+2].reshape(-1,3).mean(0)
        return 'R' if p[0]>p[1]+25 else ('G' if p[1]>p[0]+10 else '?')
    tcol=''.join(ringcol(tr/Rout,k) for k in range(20))
    dcol=''.join(ringcol(dr/Rout,k) for k in range(20))
    exp='DLDLDLDLDLDLDLDLDLDL'
    return name,dict(centre=(round(cx),round(cy)),Rout=Rout,treble_ratio=round(tr/Rout,3),double_ratio=round(dr/Rout,3),pattern=pat,top_wedge='dark' if pat[0]=='D' else 'LIGHT',alt_ok=pat==exp or pat==exp[1:]+'D' and False,treble=tcol,double=dcol)
if __name__=='__main__':
    L='s3/town/art/home/slots/lib/';P='s3/town/art/home/packs/'
    for n,f,c in [('championship',L+'board_championship.webp',None),('club_bristle',L+'board_club_bristle.webp',None),('old_faithful',L+'board_old_faithful.webp',None),('pro_blade',L+'board_pro_blade.webp',None),('shed',P+'pw_board_shed.webp',None),('lodge',P+'pw_board_lodge.webp',None)]:
        print(audit(n,load(f,c)))
