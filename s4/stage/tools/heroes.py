from PIL import Image, ImageFilter, ImageDraw
import random
exec(open('compose.py').read().split("W,H=780,420")[0])
def put(im,n,cx,by,h,flip=False,t=1.0,col=(0,0,0),blur=0):
  s=spr(n) if isinstance(n,str) else n
  s=s.resize((int(s.width*h/s.height),int(h)),Image.LANCZOS)
  if flip:s=s.transpose(Image.FLIP_LEFT_RIGHT)
  if t<1:s=tint(s,t,col)
  if blur:s=s.filter(ImageFilter.GaussianBlur(blur))
  im.alpha_composite(s,(int(cx-s.width/2),int(by-s.height)))
def full(n):return Image.open(n).convert('RGBA')
random.seed(7)
# 1) Kauri Arms walk-on: a handful of regulars at the tables and the bar
P=full('raw/walkon_pub.png')
put(P,'pub_sit_3',255,735,250,t=.86,col=(120,60,20))        # behind left table
put(P,'pub_clap_4',1060,700,210,flip=True,t=.8,col=(120,60,20))   # at the bar stools
put(P,'pub_sit_4',1240,780,250,t=.86,col=(120,60,20))       # bar end
put(P,'pub_cheer_4',90,1024,330)                            # front left, stick raised
put(P,'pub_sit_2',1420,1024,330,flip=True)                  # front right with his pint
P.convert('RGB').save('mock/hero_pub_walkon.jpg',quality=90)
# 2) Palace walkway: stands filled, cards up, player walking down
W=full('raw/walkway_palace.png')
pal=[n for n in J['sprites'] if J['sprites'][n]['atlas'] in ('palace','tour') and 'row' not in n]
for side in (0,1):
  for r,(yb,h,t) in enumerate([(430,95,.55),(505,120,.66),(585,150,.78)]):
    xs=range(30,520,int(h*.8)) if side==0 else range(1530,1020,-int(h*.8))
    for x in xs:
      if side==0 and x>520-r*40: continue
      put(W,random.choice(pal),x+random.randint(-8,8),yb+random.randint(-6,6),h,flip=random.random()<.5,t=t,col=(60,10,8))
# barriers sit in front of the stands: re-paste the lower plate area (barriers and walkway) over the crowd
plate=full('raw/walkway_palace.png');m=Image.new('L',plate.size,0);d=ImageDraw.Draw(m)
d.polygon([(0,560),(440,545),(870,610),(1060,610),(1240,545),(1536,560),(1536,1024),(0,1024)],fill=255);m=m.filter(ImageFilter.GaussianBlur(3))
W.paste(plate,(0,0),m)
hero=full('../c81/h3a/hayden-hero.png').crop((54,38,375,600))
put(W,hero,768,1024,560)
W.convert('RGB').save('mock/hero_palace_walkway.jpg',quality=90)
# 3) Palace stage: MC on stage, front rows of fancy dress
S=full('raw/stage_palace.png')
sh=Image.new('RGBA',S.size,(0,0,0,0));ImageDraw.Draw(sh).ellipse((880,684,1110,716),fill=(40,6,4,170));S.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)))
put(S,full('out/mc/mc_introduce.png'),990,706,330)
fr=['palace_card_santa','palace_wild_kiwi','palace_card_banana','palace_wild_hotdog','palace_card_sheep','palace_wild_flamingo','palace_card_elf','palace_wild_astronaut']
for i,n in enumerate(fr):put(S,n,100+i*190+random.randint(-10,10),1024+random.randint(0,20),300+random.randint(-15,15),flip=i%3==0)
S.convert('RGB').save('mock/hero_palace_stage.jpg',quality=90)
print('ok')
