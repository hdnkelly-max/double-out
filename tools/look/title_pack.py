#!/usr/bin/env python3
"""Pack the title renders (blender/jobs/title_palace.py, title_kauri.py, title_logo.py) into what the page downloads. usage: title_pack.py <renders dir> [q]
 <scene>_<frame>.webp      the picture; <scene>_<frame>_fx.webp four grey tiles: beams A | beams B over phones | depth
 hero_<who>.webp + _rim    the figure with alpha; its two stage rims as grey tiles, left | right"""
import sys, os, glob
from PIL import Image, ImageFilter
R=sys.argv[1]; Q=int(sys.argv[2]) if len(sys.argv)>2 else 82; ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..')); D=ROOT+'/s4/look/title/'; os.makedirs(D,exist_ok=True)
F={os.path.basename(p)[:-4]:p for p in glob.glob(R+'/**/*.png',recursive=True)}
def save(i,n,q=Q,**k): i.save(D+n,'WEBP',quality=q,method=6,**k); print(n,i.size,os.path.getsize(D+n)//1024,'KB')
for sc in('palace','kauri'):
    for f,w in(('tall',1080),('wide',2400)):
        n=f'{sc}_{f}'
        if n+'_bg' in F: i=Image.open(F[n+'_bg']).convert('RGB'); w=min(w,i.width); save(i.resize((w,round(i.height*w/i.width)),3),n+'.webp')
        tiles=[F.get(f'{n}_{k}') for k in('beama','beamb','phones','depth')]
        if any(tiles):
            i0=Image.open([t for t in tiles if t][0]); tw=360 if f=='tall' else 640; th=round(i0.height*tw/i0.width); A=Image.new('L',(tw*2,th*2),0)
            for k,t in enumerate(tiles):
                if t: A.paste(Image.open(t).convert('L').resize((tw,th),3),(tw*(k%2),th*(k//2)))
                elif k==3: A.paste(40,(tw,th,tw*2,th*2))
            save(A.convert('RGB'),n+'_fx.webp',72)
for n,p in F.items():
    if n.startswith('hero_') or n=='group':
        i=Image.open(p).convert('RGBA'); who=n if n!='group' else 'hero_group'; h=min(1500 if n!='group' else 1100,i.height); save(i.resize((round(i.width*h/i.height),h),3),who+'.webp',84,alpha_quality=92)
        r=F.get(n.replace('hero_','rim_') if n!='group' else 'grim')
        if r:
            j=Image.open(r).convert('RGBA'); b=Image.new('RGBA',j.size,(0,0,0,255)); j=Image.alpha_composite(b,j); h=min(640,j.height); w=round(j.width*h/j.height); j=j.resize((w,h),3); a,g,_,_=j.split(); A=Image.new('L',(w*2,h)); A.paste(a,(0,0)); A.paste(g,(w,0)); save(A.convert('RGB'),who+'_rim.webp',70)
if 'logo' in F: i=Image.open(F['logo']); w=1100; i=i.crop(i.getbbox()); i.resize((w,round(i.height*w/i.width)),3).save(ROOT+'/s4/look/brand/tops_logo.webp','WEBP',quality=88,method=6); print('logo',os.path.getsize(ROOT+'/s4/look/brand/tops_logo.webp')//1024,'KB')

# the loader's first frame: a blur of each picture small enough to live in the page (tc/s4boot.html, between the LQ marks)
import base64, io, re
B=ROOT+'/tc/s4boot.html'; h=open(B).read()
for f,k,w in(('palace_tall','LQT',28),('palace_wide','LQW',56),('kauri_tall','LKT',28),('kauri_wide','LKW',56)):
    p=D+f'{f}.webp'
    if os.path.exists(p):
        i=Image.open(p).convert('RGB'); i=i.filter(ImageFilter.GaussianBlur(i.width/w/1.6)).resize((w,round(i.height*w/i.width)),3); b=io.BytesIO(); i.save(b,'WEBP',quality=45,method=6); h=re.sub(r'/\*'+k+r'\*/.*?/\*'+k+r'E\*/',lambda m:f"/*{k}*/url(data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()})/*{k}E*/",h); print(k,len(b.getvalue()),'bytes')
open(B,'w').write(h)
