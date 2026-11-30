# stage plate states: region swaps between the run-down plate (A) and the finished plate (B)
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
W,H=1280,853
def band(y0,y1,f=6):
    yy=np.arange(H)[:,None].repeat(W,1).astype(float)
    a=np.clip((yy-y0*H)/f+.5,0,1)*np.clip((y1*H-yy)/f+.5,0,1); return a[...,None]
REG={0:dict(A='../c109/home_bare_shack_fixed.webp',B='../c109/home_fixed_shack.webp',leak='../c109/dmg/roofleak_shack.png',
            ceil=(0,.108),walls=(.108,.684),floor=(.684,1.01),primer=(223,205,168),mask='../s4a/s4/house/slots/paint/lining_shack.png'),   # r2 plain-lining plate (Hayden 30 Nov: keep the fixed shack modest)
     1:dict(A='../c109/home_bare_flat.webp',B='../c109/home_fixed_flat.webp',ceil=(0,.132),walls=(.132,.735))}
def wallmask(B,y0,y1):
    """paintable lining on the finished shack plate: the wall band minus window, socket, crate, couch, chilly bin, bulb"""
    m=Image.new('L',(W,H),0); d=ImageDraw.Draw(m)
    d.rectangle([.02*W,(y0+.006)*H,.986*W,(y1-.022)*H],fill=255)
    for (a,b,c,e) in [(.262,.497,.297,.538),(.938,.53,1,1)]: d.rectangle([a*W,b*H,c*W,e*H],fill=0)
    d.ellipse([.528*W,.09*H,.57*W,.14*H],fill=0)
    p=np.asarray(B).astype(float); mx=p.max(2); mn=p.min(2); sat=(mx-mn)/np.maximum(mx,1)
    r,g,b=p[...,0],p[...,1],p[...,2]
    wood=((sat>.56)|(g>=r)|(b>=r)|(mx<120)).astype('uint8')*255   # timber, window, couch, crate stay as they are
    wood=np.asarray(Image.fromarray(wood).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.MaxFilter(3)))
    wood=wood.copy(); wood[int((y0+.008)*H):int(.165*H),int(.03*W):int(.975*W)]=0   # top of the lining under the beam is always wall
    m=np.minimum(np.asarray(m),255-wood).copy()
    m[int(.2*H):int(.455*H),int(.158*W):int(.318*W)]=0   # window glass
    g=Image.new('L',(W,H),255); ImageDraw.Draw(g).ellipse([.528*W,.09*H,.57*W,.14*H],fill=0); m=np.minimum(m,np.asarray(g))
    return Image.fromarray(m).filter(ImageFilter.GaussianBlur(1.2))
STYLE={}
def plate(si,fixed,paint=None,paint_rgb=None):
    global _si
    _si=si
    R=REG[si]; A=np.asarray(Image.open(R['A']).convert('RGB').resize((W,H))).astype(float)
    if 'B' not in R: return Image.fromarray(A.astype('uint8'))
    B=np.asarray(Image.open(STYLE.get(si) or R['B']).convert('RGB').resize((W,H))).astype(float); out=B.copy() if STYLE.get(si) else A.copy()   # a style is the whole finished room (only offered once every job is done)
    def swap(reg):
        nonlocal out; m=band(*R[reg]); out=out*(1-m)+B*m
    if 'dm_roof' in fixed or 'dm_ceiling' in fixed: swap('ceil')
    if 'dm_line' in fixed: swap('walls')
    if 'dm_floor' in fixed and 'floor' in R: swap('floor')
    img=Image.fromarray(out.clip(0,255).astype('uint8'))
    if si==0 and 'dm_line' in fixed and 'dm_paint' not in fixed: img=unpainted(img,B,R)
    if 'dm_line' in fixed and 'dm_paint' in fixed and paint_rgb is not None and not STYLE.get(si):
        mf=R.get('mask'); m=(np.asarray(Image.open(mf).convert('L').resize((W,H))) if mf else np.asarray(wallmask(Image.fromarray(B.astype('uint8')),*R['walls']))).astype(float)[...,None]/255
        # observed = albedo x light. The lining is primed linen white, so light = observed / primer;
        # the new paint is shown under that same warm light (sun patches and cast kept)
        primer=np.array(R.get('primer',(236,228,214)),float)
        col=np.array(paint_rgb,float)[None,None]*(out/primer)
        img=Image.fromarray((out*(1-m)+np.clip(col,0,255)*m).astype('uint8'))
    if R.get('leak') and 'dm_roof' not in fixed:
        img=leak(img,R,'dm_line' in fixed)
    return img

from PIL import ImageDraw
def leak(img,R,lined):
    """roof leak: ceiling stain (original pixels, ceiling band only) + a thin drip + the bucket"""
    img=img.convert('RGBA'); s=np.asarray(Image.open(R['leak']).convert('RGBA')).copy()
    s[int(.11*H):,:,3]=0; img.alpha_composite(Image.fromarray(s))
    x=int(.8945*W); lay=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(lay)
    d.line([(x,int(.09*H)),(x,int(.60*H))],fill=(210,225,235,120),width=2)
    for y in range(int(.13*H),int(.58*H),37): d.ellipse([x-2,y,x+2,y+6],fill=(225,235,245,170))
    img.alpha_composite(lay.filter(ImageFilter.GaussianBlur(.6)))
    if lined:  # damp streak under the drip on the new lining
        st=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(st); d.rectangle([x-9,int(.11*H),x+9,int(.62*H)],fill=(120,85,50,38)); img.alpha_composite(st.filter(ImageFilter.GaussianBlur(5)))
    b=Image.open('../c109/dmg/bucket.png').convert('RGBA'); w=int(.066*W); b=b.resize((w,int(w*b.height/b.width)),Image.LANCZOS)
    sh=Image.new('RGBA',(W,H),(0,0,0,0)); ImageDraw.Draw(sh).ellipse([x-w*.55,int(.698*H)-6,x+w*.55,int(.698*H)+8],fill=(15,8,4,110)); img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(4)))
    img.alpha_composite(b,(x-w//2,int(.70*H)-b.height))
    return img.convert('RGB')

def unpainted(img,B,R):
    """lined but not painted yet: flat grey-white primer, plaster stopping down the sheet joints, fixing dabs"""
    m=np.asarray(wallmask(Image.fromarray(B.astype('uint8')),*R['walls'])).astype(float)[...,None]/255
    p=np.asarray(img).astype(float); g=p.mean(2,keepdims=True); p2=(p*.8+g*.2)*.97
    lay=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(lay); rng=np.random.default_rng(11)
    y0,y1=int(.115*H),int(.665*H)
    for jx in (.065,.235,.412,.588,.79,.955):
        x=int(jx*W)
        for y in range(y0,y1,6): w=int(10+5*rng.random()); d.rectangle([x-w,y,x+w,y+6],fill=(255,255,255,int(150+80*rng.random())))
    for jx in (.15,.32,.5,.69,.87):
        for jy in np.linspace(.16,.62,6): x=int(jx*W+rng.normal(0,3)); y=int(jy*H); r=int(4+2*rng.random()); d.ellipse([x-r,y-r,x+r,y+r],fill=(255,255,255,200))
    lay=lay.filter(ImageFilter.GaussianBlur(2.2))
    st=np.asarray(lay).astype(float); a=st[...,3:4]/255*m
    mud=np.clip((p*.6+g*.4)*1.07+6,0,255)   # stopping compound: a touch brighter and chalkier than the primer, same light
    p2=p2*(1-a*.8)+mud*(a*.8)
    q=p*(1-m)+p2*m
    return Image.fromarray(q.clip(0,255).astype('uint8'))
