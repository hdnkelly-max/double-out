# composite aligned edit into the original only where props were removed; output bare plate full + 1280 webp + mask preview
import sys,cv2,io,numpy as np
from scipy import ndimage
from PIL import Image
orig=cv2.imread(sys.argv[1]); al=cv2.imread(sys.argv[2]); name=sys.argv[3]; thr=float(sys.argv[4]) if len(sys.argv)>4 else 38
d=cv2.absdiff(cv2.GaussianBlur(orig,(11,11),0),cv2.GaussianBlur(al,(11,11),0)).max(2).astype(np.float32)
m=d>thr
m=ndimage.binary_closing(m,iterations=6); m=ndimage.binary_fill_holes(m)
lab,n=ndimage.label(m); sz=ndimage.sum(m,lab,range(1,n+1))
keep=np.isin(lab,[i+1 for i,s in enumerate(sz) if s>1500]); m=ndimage.binary_dilation(keep,iterations=26)
hard=m.copy()
m=cv2.GaussianBlur(m.astype(np.float32),(0,0),10)[...,None]
# local gain match: low-frequency ratio orig/edit measured outside the removed props, spread into them
W=(~ndimage.binary_dilation(hard,iterations=4)).astype(np.float32)
o=orig.astype(np.float32); e=al.astype(np.float32); sig=45
num=cv2.GaussianBlur(o*W[...,None],(0,0),sig); den=cv2.GaussianBlur(e*W[...,None],(0,0),sig); wb=cv2.GaussianBlur(W,(0,0),sig)[...,None]+1e-4
for _ in range(3):  # fill deep holes by widening
  big=cv2.GaussianBlur(W,(0,0),sig*3)[...,None]+1e-4
  num2=cv2.GaussianBlur(o*W[...,None],(0,0),sig*3); den2=cv2.GaussianBlur(e*W[...,None],(0,0),sig*3)
  break
lo=np.where(wb>0.15,num/wb,num2/big); le=np.where(wb>0.15,den/wb,den2/big)
gain=np.clip((lo+1)/(le+1),0.7,1.4)
al=np.clip(e*gain,0,255).astype(np.uint8)
out=(orig*(1-m)+al*m).astype(np.uint8)
import os
if os.environ.get('FULL','1')=='1': out=cv2.imread(sys.argv[2])  # whole aligned edit: no seams
cv2.imwrite('bare_%s_full.png'%name,out)
im=Image.fromarray(cv2.cvtColor(out,cv2.COLOR_BGR2RGB)).resize((1280,853),Image.LANCZOS)
for q in (88,85,82,78,74,70):
  bb=io.BytesIO();im.save(bb,'WEBP',quality=q,method=6)
  if len(bb.getvalue())<=205*1024: open('home_bare_%s.webp'%name,'wb').write(bb.getvalue());print(name,q,len(bb.getvalue())//1024,'KB');break
pv=orig.copy();pv[...,2]=np.clip(pv[...,2]+m[...,0]*120,0,255);cv2.imwrite('mask_%s.jpg'%name,cv2.resize(pv,(784,522)))
cv2.imwrite('bare_%s_pv.jpg'%name,cv2.resize(out,(784,522)))
