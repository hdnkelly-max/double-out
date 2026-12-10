from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
import sys
base=Image.open('hub1.png').convert('RGB')
def make(crowd,tint,out,box=(120,318,252,600)):
    im=base.copy()
    x0,y0,x1,y1=box;w,h=x1-x0,y1-y0
    c=Image.open(f'/home/claude/tops/tmp-stills/venues/plates/{crowd}.webp').convert('RGB')
    ch=int(c.width*h/w*0.55);c=c.crop((int(c.width*0.18),int(c.height*0.05),int(c.width*0.18)+int(c.width*0.64),int(c.height*0.05)+int(c.width*0.64*h/w*0.62))).resize((w,h),Image.LANCZOS)
    c=ImageEnhance.Brightness(c).enhance(1.05);c=ImageEnhance.Color(c).enhance(0.82)
    c=c.filter(ImageFilter.GaussianBlur(0.6))
    # tint
    ov=Image.new('RGB',(w,h),tint);c=Image.blend(c,ov,0.06)
    # vignette inner shadow
    m=Image.new('L',(w,h),0);d=ImageDraw.Draw(m);d.rectangle((0,0,w-1,h-1),fill=255);m=m.filter(ImageFilter.GaussianBlur(10))
    dark=Image.new('RGB',(w,h),(8,6,4));vig=Image.eval(m,lambda v:255-v)
    c=Image.composite(dark,c,vig.point(lambda v:min(255,int(v*1.1))))
    # glass reflection
    g=Image.new('RGBA',(w,h),(0,0,0,0));gd=ImageDraw.Draw(g);gd.polygon([(0,0),(int(w*.55),0),(0,int(h*.4))],fill=(255,245,225,48));gd.polygon([(int(w*.62),0),(int(w*.78),0),(0,int(h*.62)),(0,int(h*.5))],fill=(255,245,225,22))
    c=Image.alpha_composite(c.convert('RGBA'),g).convert('RGB')
    # v3: haze, lower contrast, per-pane variation, dust and edge softness
    import random;random.seed(7)
    c=ImageEnhance.Contrast(c).enhance(0.88)
    hz=Image.new('RGB',(w,h),(150,130,110));c=Image.blend(c,hz,0.10)
    pv=Image.new('RGBA',(w,h),(0,0,0,0));pd=ImageDraw.Draw(pv)
    for (px0,py0,px1,py1,a) in [(0,0,w//2,int(h*.58),10),(w//2,0,w,int(h*.58),0),(0,int(h*.58),w//2,h,-8),(w//2,int(h*.58),w,h,16)]:
        pd.rectangle((px0,py0,px1,py1),fill=(255,240,220,a) if a>0 else (0,0,0,-a*2))
    c=Image.alpha_composite(c.convert('RGBA'),pv).convert('RGB')
    dd=ImageDraw.Draw(c)
    for _ in range(45):
        x=random.randint(2,w-3);y=random.randint(2,h-3);r=random.choice([0,0,1]);dd.ellipse((x-r,y-r,x+r,y+r),fill=(235,225,205))
    for _ in range(3):
        y=random.randint(10,h-10);sm=Image.new('RGBA',(w,h),(0,0,0,0));ImageDraw.Draw(sm).line((random.randint(0,w//3),y,random.randint(w//2,w),y+random.randint(-14,14)),fill=(255,250,235,26),width=2);c=Image.alpha_composite(c.convert('RGBA'),sm.filter(ImageFilter.GaussianBlur(1.5))).convert('RGB')
    # drop shadow + frame
    sh=Image.new('RGBA',im.size,(0,0,0,0));sd=ImageDraw.Draw(sh);sd.rectangle((x0-6,y0-4,x1+10,y1+12),fill=(0,0,0,120));sh=sh.filter(ImageFilter.GaussianBlur(9))
    im=Image.alpha_composite(im.convert('RGBA'),sh).convert('RGB')
    d=ImageDraw.Draw(im)
    f=10
    d.rectangle((x0-f,y0-f,x1+f,y1+f),fill=(86,52,26))        # timber frame
    d.rectangle((x0-f,y0-f,x1+f,y0-f+2),fill=(150,98,52))     # top highlight
    d.rectangle((x0-f,y1+f-3,x1+f,y1+f),fill=(46,26,12))      # bottom dark
    d.rectangle((x0-3,y0-3,x1+3,y1+3),fill=(22,14,8))
    glow=Image.new('RGBA',im.size,(0,0,0,0));gg=ImageDraw.Draw(glow);gg.rectangle((x0-14,y0-14,x1+14,y1+14),fill=tuple(list(tint)+[70]));glow=glow.filter(ImageFilter.GaussianBlur(22))
    im=Image.alpha_composite(im.convert('RGBA'),glow).convert('RGB');d=ImageDraw.Draw(im)
    d.rectangle((x0-f,y0-f,x1+f,y1+f),fill=(86,52,26));d.rectangle((x0-f,y0-f,x1+f,y0-f+2),fill=(150,98,52));d.rectangle((x0-f,y1+f-3,x1+f,y1+f),fill=(46,26,12))
    d.rectangle((x0-3,y0-3,x1+3,y1+3),fill=(22,14,8))
    # recessed reveal (inner depth)
    rv=Image.new('RGBA',(w,h),(0,0,0,0));rd=ImageDraw.Draw(rv)
    rd.rectangle((0,0,w,14),fill=(0,0,0,150));rd.rectangle((0,0,12,h),fill=(0,0,0,110));rd.rectangle((w-6,0,w,h),fill=(255,220,170,28));rd.rectangle((0,h-5,w,h),fill=(255,220,170,36))
    rv=rv.filter(ImageFilter.GaussianBlur(4))
    c=Image.alpha_composite(c.convert('RGBA'),rv).convert('RGB')
    im.paste(c,(x0,y0))
    # mullion
    d.rectangle((x0+w//2-3,y0,x0+w//2+3,y1),fill=(70,42,20))
    d.rectangle((x0,y0+int(h*.58)-3,x1,y0+int(h*.58)+3),fill=(70,42,20))
    # sill
    d.rectangle((x0-f-8,y1+f,x1+f+8,y1+f+8),fill=(120,76,40));d.rectangle((x0-f-8,y1+f+8,x1+f+8,y1+f+11),fill=(40,22,10))
    im.save(out)
    return im
a=make('tier1_rsa',(255,170,80),'strip_pub.png')
b=make('tier3_dpnz',(120,160,255),'strip_tour.png')
c=make('tier6_palace',(255,120,200),'strip_palace.png')
s=Image.new('RGB',(a.width*3,a.height));s.paste(a,(0,0));s.paste(b,(a.width,0));s.paste(c,(a.width*2,0));s.save('strip_triptych.png')
# 390 css crop: upper area of hub at 1x
for n,i in [('pub',a)]:
    i.crop((0,128,780,1360)).resize((390,616),Image.LANCZOS).save('crop390_pub.png')
