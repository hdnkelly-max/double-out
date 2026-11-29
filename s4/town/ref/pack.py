from PIL import Image
import numpy as np, json
def seam(im,ov=200):
  a=np.asarray(im).astype(np.float32);W=a.shape[1];w=W-ov
  out=a[:,:w].copy();t=np.linspace(0,1,ov)[None,:,None];out[:,:ov]=a[:,w:]*(1-t)+a[:,:ov]*t
  return Image.fromarray(out.clip(0,255).astype(np.uint8))
# --- sky: 4 bands -> 1024x1024 (band i at rows i*256)
s=Image.open('sky.png').convert('RGB'); sky=Image.new('RGB',(1024,1024))
for i in range(4): sky.paste(seam(s.crop((0,i*256+2,1536,i*256+254))).resize((1024,256),Image.LANCZOS),(0,i*256))
sky.save('pack/town_sky.webp',quality=82)
# --- ground: 1024x832 sheet: path 256, kerb 64, road 256, zebra 256
g=Image.new('RGB',(1024,832));y=0;GM={}
for k in ['path','kerb','road','zebra']:
  im=Image.open(f'out/g_{k}.png');g.paste(im,(0,y));GM[k]=[0,y,1024,im.height];y+=im.height
g.save('pack/town_ground.webp',quality=80)
# --- facades: 2048x2048 shelf pack at row height 490
ids=['pub','rsa','tab','chip','dairy','flat','arena']; src={'pub':'kauri_arms'}
RH=490;x=y=0;FM={};at=Image.new('RGBA',(2048,2048),(0,0,0,0))
for k in ids:
  im=Image.open('out/'+src.get(k,k)+'.png'); w=round(im.width*RH/im.height)
  if x+w>2048: x=0;y+=RH+8
  at.paste(im.resize((w,RH),Image.LANCZOS),(x,y)); FM[k]={'px':[x,y,w,RH],'aspect':round(im.width/im.height,4),'uv':[x/2048,1-(y+RH)/2048,w/2048,RH/2048]}; x+=w+8
print('atlas rows used',y+RH)
at.save('pack/town_facades.webp',quality=86,method=6)
json.dump({'facades':FM,'ground':GM,'sky':{'bands':['morning','day','golden','night'],'bandH':256}},open('pack/town_art.json','w'),indent=1)
