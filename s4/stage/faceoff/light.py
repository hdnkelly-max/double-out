import sys, numpy as np, cv2
from PIL import Image, ImageOps
def lit(src, key, rim, mirror=False, rim_side=1):
    im=Image.open(src).convert('RGBA'); im=im.crop(im.getbbox())
    if mirror: im=ImageOps.mirror(im)
    a=np.asarray(im).astype(np.float32); rgb=a[...,:3]; al=a[...,3]/255
    k=np.array(key,np.float32)/255; rgb=rgb*(0.55+0.45*k)          # key tint, a bit darker overall
    # rim: alpha edge on the outer side
    A=(al*255).astype(np.uint8); er=cv2.erode(A,np.ones((7,7),np.uint8)).astype(np.float32)/255
    edge=np.clip(al-er,0,1); edge=cv2.GaussianBlur(edge,(0,0),2)
    w=rgb.shape[1]; side=np.linspace(0,1,w)[None,:]
    side=side if rim_side>0 else 1-side
    rimw=cv2.GaussianBlur(edge,(0,0),3)*(0.2+0.8*side)*0.9
    rgb=rgb*(1-rimw[...,None]*0.6)+np.array(rim,np.float32)[None,None,:]*rimw[...,None]
    out=np.dstack([np.clip(rgb,0,255),al*255]).astype(np.uint8)
    return Image.fromarray(out)
L={'pub':([255,206,150],[255,160,80]),'opens':([230,240,245],[64,214,204]),'palace':([255,214,170],[255,184,60])}
for lv,(key,rim) in L.items():
    lit('full_dazza.png',key,rim,False,-1).save(f'me_{lv}.png')
    lit('full_tama.png',key,rim,False,1).save(f'op_{lv}.png')
print('ok')
