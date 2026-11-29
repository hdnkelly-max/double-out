# split.py sheet.png outdir name1,name2,... : key purple backdrop, cut each prop (reading order) to its own RGBA png
import sys,os,numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage
im=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)
names=sys.argv[3].split(','); od=sys.argv[2]; os.makedirs(od,exist_ok=True)
H,W,_=im.shape
bg=np.median(im[:12].reshape(-1,3),axis=0)
d=np.sqrt(((im-bg)**2).sum(-1))
cand=d<int(os.environ.get('TH','36'))
lab,n=ndimage.label(cand)
edge=set(np.unique(np.concatenate([lab[0],lab[:,0],lab[:,-1],lab[-1]])))-{0}
bgm=np.isin(lab,list(edge))|(d<int(os.environ.get('POCK','22')))
a=np.where(bgm,0.0,1.0)
a=np.asarray(Image.fromarray((a*255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.0))).astype(np.float32)/255
k=np.clip(a,0.05,1)[...,None]
rgb=np.clip((im-(1-k)*bg)/k,0,255)
rgb=np.where(a[...,None]>0.98,im,rgb)
# components: dilate so a lamp and its cord etc stay together
fg=ndimage.binary_dilation(a>0.5,iterations=int(os.environ.get('DIL','10')))
cl,m=ndimage.label(fg)
objs=ndimage.find_objects(cl)
items=[]
for i,s in enumerate(objs):
  area=(cl[s]==i+1).sum()
  if area<1500: continue
  items.append((s,i+1))
# reading order: row by vertical centre bands
items.sort(key=lambda t:((t[0][0].start+t[0][0].stop)//2//int(os.environ.get('ROWH','300')),t[0][1].start))
print(len(items),'items for',len(names),'names')
for (s,idx),nm in zip(items,names):
  msk=(cl[s]==idx)
  al=a[s]*msk
  o=np.dstack([rgb[s],al*255]).astype(np.uint8)
  im2=Image.fromarray(o,'RGBA'); bb=im2.getbbox(); im2=im2.crop(bb)
  im2.save(f'{od}/{nm}.png'); print(nm,im2.size,'at',s[1].start,s[0].start)
