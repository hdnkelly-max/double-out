from lockup import *
W,H=1024,760
RED=[(0,(255,100,96)),(0.45,(226,35,42)),(1,(136,10,18))]
GOLD=[(0,(255,236,170)),(0.4,(242,193,78)),(0.75,(196,140,38)),(1,(120,78,18))]
def burst(W,H,cx,cy,col,n=22,L=900,alpha=40,seed=1):
    img=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(img);rnd=random.Random(seed)
    for i in range(n):
        a=2*math.pi*i/n+rnd.uniform(-.04,.04);w=rnd.uniform(.035,.07)
        d.polygon([(cx,cy),(cx+L*math.cos(a-w),cy+L*math.sin(a-w)),(cx+L*math.cos(a+w),cy+L*math.sin(a+w))],fill=col+(alpha,))
    return img.filter(ImageFilter.GaussianBlur(6))
def finish(txt_im,sparkcol,burstcol,name,fieldcol=None,burstalpha=40,nsp=60):
    bg=Image.new('RGBA',(W,H),(0,0,0,0))
    bg.alpha_composite(burst(W,H,W/2,H*0.43,burstcol,alpha=burstalpha))
    sp=Image.new('RGBA',(W,H),(0,0,0,0));sparks(sp,W/2,H*0.43,nsp,300,430,sparkcol,seed=7,wlist=(3,4,5));sp=sp.filter(ImageFilter.GaussianBlur(0.6))
    bg.alpha_composite(sp);bg.alpha_composite(txt_im);bg.save(f'/home/claude/payoff/{name}.png')
    prev=Image.new('RGB',(W,H),fieldcol or (16,17,20));prev.paste(bg,(0,0),bg);prev.save(f'/home/claude/payoff/prev_{name}.png');return bg
# 1. the 180 (Medium): red lead, cream outline, never gold
t=lockup('180',W,H,560,RED,(241,236,226),12,(226,35,42),tracking=8,sub='ONE HUNDRED AND EIGHTY',subsize=60)
finish(t,(255,226,205),(255,120,110),'moment_180')
# 2. Big Fish 170 (own beat): red and cream, gold glint on the number only
t=lockup('170',W,H,520,[(0,(255,112,104)),(0.45,(226,35,42)),(1,(128,8,16))],(241,236,226),12,(226,35,42),tracking=8,sub='THE BIG FISH',subsize=64)
# gold scale glint on the number only: diagonal gold sheen masked to the glyphs
m=text_mask('170',520,W,H,8);sw=Image.new('L',(W,H),0);dd=ImageDraw.Draw(sw);x0=W*0.52
[dd.polygon([(x+a,0),(x+a+w,0),(x+a+w-300,H),(x+a-300,H)],fill=f) for x,a,w,f in ((x0,-60,170,235),(x0,150,45,235))];sw=sw.filter(ImageFilter.GaussianBlur(7));sw=ImageChops.multiply(sw,m)
gl=Image.new('RGBA',(W,H),(246,196,84,0));gl.putalpha(sw);t.alpha_composite(gl)
finish(t,(255,232,180),(255,150,110),'moment_bigfish')
# 3. Game shot (Major, final-winning double): gold lockup, deep red field
t=lockup('GAME SHOT',W,H,232,GOLD,(255,247,222),10,(242,193,78),tracking=10,sub='THE WINNING DOUBLE',subsize=60,sub_col=(255,236,190))
finish(t,(255,236,170),(242,193,78),'moment_gameshot',fieldcol=(70,8,14),burstalpha=34,nsp=70)
