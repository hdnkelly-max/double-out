from PIL import Image
import numpy as np
g=Image.open('ground.png').convert('RGB')
def seam(im,ov=160):
  a=np.asarray(im).astype(np.float32);W=a.shape[1];w=W-ov
  out=a[:,:w].copy();t=np.linspace(0,1,ov)[None,:,None]
  out[:,:ov]=a[:,w:]*(1-t)+a[:,:ov]*t
  return Image.fromarray(out.clip(0,255).astype(np.uint8))
B={'path':(0,212),'kerb':(212,296),'road':(296,698),'zebra':(702,1024)}
for k,(y0,y1) in B.items():
  im=seam(g.crop((0,y0,1536,y1)))
  H={'path':256,'kerb':64,'road':256,'zebra':256}[k]
  im=im.resize((1024,H),Image.LANCZOS); im.save(f'out/g_{k}.png'); print(k,im.size)
# preview: tile twice
o=Image.new('RGB',(2048,256+64+256+256))
y=0
for k in B:
  im=Image.open(f'out/g_{k}.png');o.paste(im,(0,y));o.paste(im,(1024,y));y+=im.height
o.resize((1024,416)).save('t.jpg')
