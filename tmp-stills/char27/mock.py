from PIL import Image,ImageFilter,ImageDraw,ImageEnhance,ImageChops
import numpy as np,random
S=2;W,Hh=390,440
plate=Image.open('/home/claude/inv/s4/home/stages/home_int_shed_s4.webp').convert('RGB')
sc=Hh/plate.height;pw=int(plate.width*sc);P=plate.resize((pw,Hh),Image.LANCZOS)
OFF=109;base=P.crop((OFF,0,OFF+W,Hh)).resize((W*S,Hh*S),Image.LANCZOS)
A=Image.open('A_full.png').convert('RGBA');B=Image.open('B_waist.png').convert('RGBA');C=Image.open('C_bust.png').convert('RGBA')
def tint(im,amt=0.14,col=(186,105,49)):
    r,g,b,a=im.split();rgb=Image.merge('RGB',(r,g,b));ov=Image.new('RGB',rgb.size,col)
    mul=ImageChops.multiply(rgb,ov.point(lambda v:int(v*0.0+ (v/255.0)*255)))  # multiply by plate tint
    out=Image.blend(rgb,ImageChops.multiply(rgb,Image.new('RGB',rgb.size,tuple(int(255*(0.55+0.45*c/255)) for c in col))),amt*3)
    out=Image.merge('RGBA',(*out.split(),a));return out
def soft(im,r=0.7):
    r_,g,b,a=im.split();rgb=Image.merge('RGB',(r_,g,b)).filter(ImageFilter.GaussianBlur(r));a=a.filter(ImageFilter.GaussianBlur(r*0.8));return Image.merge('RGBA',(*rgb.split(),a))
def shadow(canvas,fx,fy,w,op=.55):
    sh=Image.new('L',canvas.size,0);d=ImageDraw.Draw(sh)
    d.ellipse((fx-w*0.62-12,fy-w*0.11,fx+w*0.62-12,fy+w*0.11),fill=int(255*op))      # cast, offset away from the bulb
    d.ellipse((fx-w*0.34,fy-w*0.045,fx+w*0.34,fy+w*0.05),fill=int(255*0.85))          # tight contact
    sh=sh.filter(ImageFilter.GaussianBlur(9*S))
    dark=Image.new('RGB',canvas.size,(18,8,4));canvas.paste(dark,(0,0),sh)
def put(canvas,im,cx,bottom,h):
    r=h/im.height;im=im.resize((int(im.width*r),int(h)),Image.LANCZOS);canvas.paste(im,(int(cx-im.width/2),int(bottom-h)),im);return im
def grain(c,a=5):
    n=np.random.default_rng(3).normal(0,a,(c.height,c.width,1));arr=np.clip(np.array(c).astype(float)+n,0,255).astype('uint8');return Image.fromarray(arr)
out=[]
# BEFORE
bef=Image.open('/home/claude/inv/inv/shots/C08_hub_home.png').convert('RGB').crop((0,64,390,504)).resize((W*S,Hh*S),Image.LANCZOS);out.append(('BEFORE live',bef))
# A: full body at room scale, in the keep-clear box, floor line y .93
a=base.copy();fx,fy=int(.56*pw*S-OFF*S),int(.935*Hh*S)
fig=soft(tint(A),0.8*S/2);h=.47*Hh*S
shadow(a,fx,fy,h*0.42);put(a,fig,fx,fy+4,h);out.append(('A full body, h 47% of plate, feet x .56 y .935',a))
# B: waist-up large foreground left, bottom bleeds under the panel, plate pushed back (dim + soft)
b=base.filter(ImageFilter.GaussianBlur(1.1*S));b=ImageEnhance.Brightness(b).enhance(0.86)
bw=soft(tint(B),0.9*S/2);hB=.60*Hh*S;put(b,bw,int(.30*W*S),Hh*S+int(hB*0.03),hB)
# bottom vignette where the panel sits
v=Image.new('L',b.size,0);dv=ImageDraw.Draw(v);
for i in range(60*S):dv.line((0,Hh*S-i,W*S,Hh*S-i),fill=int(150*(1-i/(60*S))**1.6))
b.paste(Image.new('RGB',b.size,(10,6,4)),(0,0),v);out.append(('B waist-up, head 30% of plate, plate softened 1.1 px and -14%',b))
# C: bust in a wall frame, placed on the wall right of the board
c=base.copy();d=ImageDraw.Draw(c);fw,fh=int(86*S),int(104*S);x0,y0=int(256*S),int(96*S)
d.rectangle((x0-8*S,y0-8*S,x0+fw+8*S,y0+fh+8*S),fill=(70,42,22));d.rectangle((x0-4*S,y0-4*S,x0+fw+4*S,y0+fh+4*S),fill=(120,78,40));d.rectangle((x0,y0,x0+fw,y0+fh),fill=(28,29,33))
bc=soft(tint(C),0.8*S/2);r=fh*1.0/bc.height;bc=bc.resize((int(bc.width*r),int(fh)),Image.LANCZOS)
fr=Image.new('RGBA',(fw,fh),(0,0,0,0));fr.paste(bc,((fw-bc.width)//2,0),bc);c.paste(fr,(x0,y0),fr)

out.append(('C bust in a wall frame',c))
sheet=Image.new('RGB',(4*(W*S+16)+16,Hh*S+80),(14,20,19));dr=ImageDraw.Draw(sheet)
for i,(t,im) in enumerate(out):
    x=16+i*(W*S+16);sheet.paste(grain(im),(x,56));dr.text((x,20),t,fill=(244,230,200))
dr.text((16,3),'MOCK, unverified: PIL composite of a Blender render (idle pose) on the Tui Shed plate. Engine to verify in game.',fill=(224,42,42))
sheet=sheet.resize((sheet.width//2*1,sheet.height//2*1),Image.LANCZOS) if False else sheet
sheet.save('hub_ABC_mock.png');print(sheet.size)
