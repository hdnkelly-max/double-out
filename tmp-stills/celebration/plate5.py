from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, glob
def grade(im):
    a=np.asarray(im).astype(float); r,g,b=a[...,0],a[...,1],a[...,2]
    # cool skin ~ pull red, lift blue a touch, desaturate 8%
    a[...,0]=r*0.94; a[...,1]=g*0.95; a[...,2]=b*1.08
    l=a[...,:3].mean(-1,keepdims=True); a[...,:3]=l+(a[...,:3]-l)*0.92
    return Image.fromarray(np.clip(a,0,255).astype('uint8'),'RGBA')
for n in ['pump5_A_full','pump5_B_waist_fade','pump5_C_bust_fade']:
    im=Image.open(n+'.png').convert('RGBA'); al=im.split()[3]
    g=grade(im); g.putalpha(al); g.save(n.replace('pump5','pump5g')+'.png')
fp=glob.glob('/home/claude/**/BebasNeue*.ttf',recursive=True)+glob.glob('/home/claude/brands/node_modules/@fontsource/bebas-neue/files/*latin-400-normal.woff*')
print(fp[:3])
BEB='/home/claude/bebas-neue.ttf'; BAR='/home/claude/barlow-condensed.ttf'
def plate(figfile,out,W=390,H=200,fig_h=None,lvl='12',scale=2):
    W*=scale;H*=scale
    p=Image.new('RGBA',(W,H),(0x1C,0x1D,0x21,255)); d=ImageDraw.Draw(p)
    # red edge + subtle glow
    d.rectangle([0,0,6*scale,H],fill=(0xE2,0x23,0x2A,255))
    # figure slot: right 38%, bottom anchored, bleeds off bottom/right edge
    f=Image.open(figfile).convert('RGBA'); bb=f.getbbox(); f=f.crop(bb)
    slot_w=int(W*0.40); s=slot_w/f.width*0.84
    f=f.resize((int(f.width*s),int(f.height*s)),Image.LANCZOS)
    # fade bottom into plate
    a=np.asarray(f.split()[3]).astype(float); h=a.shape[0]
    ramp=np.clip((h-np.arange(h))/ (h*0.14),0,1)[:,None]; a*=ramp
    f.putalpha(Image.fromarray(a.astype('uint8')))
    y=H-f.height if f.height<H else 0
    if f.height>H: f=f.crop((0,0,f.width,H)); y=0
    p.alpha_composite(f,(W-f.width+int(W*0.02),y))
    d=ImageDraw.Draw(p)
    d.text((24*scale,18*scale),'LEVEL UP',font=ImageFont.truetype(BAR,18*scale),fill=(0xF1,0xEC,0xE2,255))
    d.text((24*scale,34*scale),lvl,font=ImageFont.truetype(BEB,112*scale),fill=(0xF1,0xEC,0xE2,255))
    d.text((24*scale,H-34*scale),'New venue unlocked',font=ImageFont.truetype(BAR,16*scale),fill=(0xF1,0xEC,0xE2,200))
    p.convert('RGB').save(out)
plate('pump5g_C_bust_fade.png','plate5_levelup_bust.png')
plate('pump5g_B_waist_fade.png','plate5_levelup_waist.png')
