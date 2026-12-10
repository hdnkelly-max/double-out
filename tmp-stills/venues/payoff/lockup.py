from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops
import numpy as np,math,random
F='/home/claude/boards/BebasNeue.ttf'
def grad(size,stops):
    w,h=size;a=np.zeros((h,w,3))
    ys=np.linspace(0,1,h)
    for i in range(len(stops)-1):
        p0,c0=stops[i];p1,c1=stops[i+1]
        m=(ys>=p0)&(ys<=p1);t=((ys[m]-p0)/(p1-p0))[:,None]
        a[m]=np.array(c0)*(1-t)+np.array(c1)*t
    return Image.fromarray(a.astype('uint8'))
def text_mask(txt,size,W,H,tracking=0):
    font=ImageFont.truetype(F,size);m=Image.new('L',(W,H),0);d=ImageDraw.Draw(m)
    # manual tracking
    widths=[d.textlength(ch,font=font) for ch in txt];tw=sum(widths)+tracking*(len(txt)-1)
    x=(W-tw)/2;bb=d.textbbox((0,0),txt,font=font);y=(H-(bb[3]-bb[1]))/2-bb[1]
    for ch,wd in zip(txt,widths):
        d.text((x,y),ch,font=font,fill=255);x+=wd+tracking
    return m
def lockup(txt,W,H,size,stops,stroke_col,stroke,glow_col,tracking=0,sweep=True,seed=3,sub=None,subsize=0,sub_col=(241,236,226)):
    S=1
    m=text_mask(txt,size,W,H,tracking)
    out=Image.new('RGBA',(W,H),(0,0,0,0))
    # glow
    gl=m.filter(ImageFilter.MaxFilter(2*stroke+9)).filter(ImageFilter.GaussianBlur(26))
    g=Image.new('RGBA',(W,H),glow_col+(0,));g.putalpha(gl.point(lambda v:int(v*0.55)))
    out=Image.alpha_composite(out,g)
    # drop shadow
    sh=m.filter(ImageFilter.MaxFilter(2*stroke+1)).filter(ImageFilter.GaussianBlur(8));sh=ImageChops.offset(sh,0,14)
    s=Image.new('RGBA',(W,H),(0,0,0,0));s.putalpha(sh.point(lambda v:int(v*0.7)));out=Image.alpha_composite(out,s)
    # stroke
    st=m.filter(ImageFilter.MaxFilter(2*stroke+1))
    sc=Image.new('RGBA',(W,H),stroke_col+(255,));sc.putalpha(st);out=Image.alpha_composite(out,sc)
    # dark inner border
    inner=m.filter(ImageFilter.MaxFilter(5))
    ib=Image.new('RGBA',(W,H),(30,6,8,255));ib.putalpha(inner);out=Image.alpha_composite(out,ib)
    # fill gradient
    bb=m.getbbox();gh=grad((W,H),[(max(0,(bb[1]-5)/H),stops[0][1]),*[(max(0,(bb[1]+(bb[3]-bb[1])*p)/H),c) for p,c in stops],((bb[3]+5)/H if (bb[3]+5)/H<1 else 1,stops[-1][1])][:0] or [(0,stops[0][1]),(1,stops[-1][1])]) if False else None
    full=Image.new('RGB',(W,H));top,bot=bb[1],bb[3]
    ga=np.zeros((H,W,3))
    for y in range(H):
        t=min(1,max(0,(y-top)/max(1,bot-top)))
        for i in range(len(stops)-1):
            p0,c0=stops[i];p1,c1=stops[i+1]
            if p0<=t<=p1:
                u=(t-p0)/(p1-p0);ga[y,:]=np.array(c0)*(1-u)+np.array(c1)*u;break
    fillim=Image.fromarray(ga.astype('uint8')).convert('RGBA');fillim.putalpha(m)
    out=Image.alpha_composite(out,fillim)
    # top-left bevel highlight
    hi=ImageChops.subtract(m,ImageChops.offset(m,5,7)).filter(ImageFilter.GaussianBlur(1.2))
    hl=Image.new('RGBA',(W,H),(255,255,255,0));hl.putalpha(hi.point(lambda v:int(v*0.65)));out=Image.alpha_composite(out,hl)
    lo=ImageChops.subtract(ImageChops.offset(m,-4,-6),m).filter(ImageFilter.GaussianBlur(1.2))
    ll=Image.new('RGBA',(W,H),(0,0,0,0));ll.putalpha(ImageChops.multiply(lo,m).point(lambda v:int(v*0.0)));
    if sweep:
        sw=Image.new('L',(W,H),0);d=ImageDraw.Draw(sw);x0=W*0.38
        d.polygon([(x0,0),(x0+W*0.11,0),(x0+W*0.11-H*0.45,H),(x0-H*0.45,H)],fill=150);sw=sw.filter(ImageFilter.GaussianBlur(10))
        sw=ImageChops.multiply(sw,m);sl=Image.new('RGBA',(W,H),(255,248,235,0));sl.putalpha(sw);out=Image.alpha_composite(out,sl)
    if sub:
        d=ImageDraw.Draw(out);f2=ImageFont.truetype(F,subsize);tw=d.textlength(sub,font=f2)+ (len(sub)-1)*subsize*0.18
        x=(W-tw)/2;y=bb[3]+H*0.045
        for ch in sub:
            d.text((x+2,y+3),ch,font=f2,fill=(0,0,0,160));d.text((x,y),ch,font=f2,fill=sub_col+(255,));x+=d.textlength(ch,font=f2)+subsize*0.18
    return out
def sparks(img,cx,cy,n,rmin,rmax,col,seed=5,wlist=(2,3,4)):
    rnd=random.Random(seed);d=ImageDraw.Draw(img)
    for _ in range(n):
        a=rnd.uniform(0,2*math.pi);r0=rnd.uniform(rmin,rmax);r1=r0+rnd.uniform(18,70)
        w=rnd.choice(wlist);al=rnd.randint(130,240)
        d.line((cx+r0*math.cos(a),cy+r0*math.sin(a),cx+r1*math.cos(a),cy+r1*math.sin(a)),fill=col+(al,),width=w)
if __name__=='__main__':
    W,H=1024,640
    RED=[(0,(255,96,92)),(0.45,(226,35,42)),(1,(140,12,20))]
    im=lockup('180',W,H,560,RED,(241,236,226),12,(226,35,42),tracking=8,sub='ONE HUNDRED AND EIGHTY',subsize=64)
    bg=Image.new('RGBA',(W,H),(0,0,0,0));sparks(bg,W/2,H*0.42,70,300,420,(255,214,190))
    bg.alpha_composite(im);bg.save('/home/claude/payoff/moment_180.png')
    prev=Image.new('RGB',(W,H),(16,17,20));prev.paste(bg,(0,0),bg);prev.save('/home/claude/payoff/prev_180.png')
