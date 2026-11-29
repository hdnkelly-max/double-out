# key.py in.png out.png : key flat purple backdrop (edge-connected) to alpha, trim, despill
import sys,os,numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage
im=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)
H,W,_=im.shape
# backdrop colour = median of top rows
bg=np.median(im[:12].reshape(-1,3),axis=0)
d=np.sqrt(((im-bg)**2).sum(-1))
# hue check: backdrop is purple (r>g, b>g)
cand=d<38
import os
TOP=int(os.environ.get('GLOWTOP','0'))
if TOP:
  r,g,b=im[...,0],im[...,1],im[...,2]
  lum=im.mean(-1); bl=bg.mean()
  beam=(lum>bl+4)&(d<175)&(b>g)
  beam[TOP:]=False
  cand=cand|beam
lab,n=ndimage.label(cand)
edge=set(np.unique(np.concatenate([lab[0],lab[:,0],lab[:,-1],lab[-1]])))-{0}
bgm=np.isin(lab,list(edge))
MY=int(os.environ.get('MAXY','0'))
if MY: bgm[MY:]=False
if os.environ.get('POCKETS'):
  pk=(d<26)
  PY=int(os.environ.get('POCKY','0'))
  if PY: pk[PY:]=False
  bgm=bgm|pk
# don't eat the bottom footpath: backdrop only counts above the lowest building row? keep as is
# soft alpha: distance-based ramp in a 2px band
a=np.where(bgm,0.0,1.0)
a=np.asarray(Image.fromarray((a*255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.0))).astype(np.float32)/255
# despill: in partially transparent pixels, remove backdrop contribution
k=np.clip(a,0.05,1)[...,None]
rgb=np.clip((im-(1-k)*bg)/k,0,255)
rgb=np.where(a[...,None]>0.98,im,rgb)
if TOP:
  ga=np.clip((lum-bl)/(255-bl)*1.6,0,1)*bgm*beam
  gk=np.clip(ga,0.02,1)[...,None]
  gc=np.clip((im-(1-gk)*bg)/gk,0,255)
  sel=(ga>a)
  rgb=np.where(sel[...,None],gc,rgb); a=np.where(sel,ga,a)
out=np.dstack([rgb,a*255]).astype(np.uint8)
o=Image.fromarray(out,'RGBA'); bb=o.getbbox(); o=o.crop(bb)
o.save(sys.argv[2]); print(sys.argv[2],o.size,'bg',bg.round(),'bbox',bb)
