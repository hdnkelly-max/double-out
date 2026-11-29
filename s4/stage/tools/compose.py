# compose.py: crowd density ladder mock (what the camera panel shows behind the player) + hero mocks
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
import json,random,glob,os
J=json.load(open('pack/crowd_art.json'))
AT={k:Image.open('pack/'+v['file']).convert('RGBA') for k,v in J['atlases'].items()}
def spr(n):
  v=J['sprites'][n];x,y,w,h=v['px'];return AT[v['atlas']].crop((x,y,x+w,y+h))
def tint(im,f,col=(0,0,0)):
  r=Image.new('RGBA',im.size,col+(255,));o=Image.blend(r,im,f);o.putalpha(im.getchannel('A'));return o
BG={'pub':((58,32,18),(20,10,6),(255,180,90)),'club':((52,34,22),(18,12,8),(255,200,120)),'regional':((30,36,52),(10,12,20),(200,220,255)),
    'tasman':((24,24,24),(8,10,8),(255,230,140)),'tour':((18,22,48),(6,8,20),(120,170,255)),'palace':((70,14,12),(12,4,4),(255,190,80))}
def bg(lv,W,H):
  a,b,g=BG[lv];im=Image.new('RGB',(W,H));d=ImageDraw.Draw(im)
  for yy in range(H):
    t=yy/H;d.line([(0,yy),(W,yy)],fill=tuple(int(a[i]*(1-t)+b[i]*t) for i in range(3)))
  gl=Image.new('L',(W,H),0);ImageDraw.Draw(gl).ellipse((W*.15,-H*.6,W*.85,H*.5),fill=90);gl=gl.filter(ImageFilter.GaussianBlur(W/8))
  im=Image.composite(Image.new('RGB',(W,H),g),im,gl)
  if lv=='tasman':
    ov=Image.new('RGB',(W//2,H),(0,90,45));m=Image.new('L',(W//2,H),60);im.paste(ov,(W//2,0),m)
  if lv=='tour':
    d=ImageDraw.Draw(im);d.rectangle((W*.1,H*.04,W*.9,H*.2),fill=(30,60,140));d.rectangle((W*.1,H*.04,W*.9,H*.2),outline=(90,140,255),width=2)
  return im.convert('RGBA')
CALM=('sit','clap','flag','sign','boo','sway')
def crowd(lv,W,H,seed=5,bgim=None,only_front=False,state='routine'):
  L=next(l for l in J['levels'] if l['id']==lv);random.seed(seed)
  names=[n for n,v in J['sprites'].items() if v['atlas'] in L['atlases'] and 'row' not in n]
  own=[n for n in names if J['sprites'][n]['atlas']==L['atlases'][0]]
  calm=lambda n:any('_'+c in n for c in CALM)
  im=(bgim.copy() if bgim else bg(lv,W,H));n=L['visible'][0]
  R={1:[('front',1,1.04,.50)],2:[('mid',.45,.80,.36),('front',.55,1.04,.50)],
     3:[('back',.40,.60,.25),('mid',.33,.80,.35),('front',.27,1.04,.48)],
     4:[('back',.34,.46,.20),('back',.27,.62,.25),('mid',.22,.81,.34),('front',.17,1.04,.48)]}[L['rows']]
  if only_front: R=[R[-1]]
  if lv=='palace' and not only_front:
    # distant tiers: thousands implied by a dense, tiny, ambient-tinted band
    for yb,hf,k in ((.26,.10,34),(.34,.13,28)):
      for i in range(k):
        s=spr(random.choice(names));h=H*hf*random.uniform(.94,1.06);s=s.resize((max(1,int(s.width*h/s.height)),int(h)),Image.LANCZOS)
        s=tint(s,.32,(90,20,14)).filter(ImageFilter.GaussianBlur(1.2))
        im.alpha_composite(s,(int((i+random.uniform(-.3,.3))*W/k),int(H*yb-h)))
  last=[]
  for ly,share,yb,hf in R:
    P=J['layers'][ly];k=max(1,round(n*share))
    if lv=='pub':xs=[W*f for f in (.07,.27,.50,.74,.93)][:k]
    else: xs=[(i+.5+random.uniform(-.22,.22))*W/k for i in range(k)]
    for x in xs:
      if lv=='tasman': pool=[p for p in names if (p.startswith('nz') if x<W/2 else p.startswith('au'))]
      else: pool=own if ly=='front' else names
      want_calm=(state=='routine' and random.random()<.75)
      cand=[p for p in pool if (calm(p)==want_calm)] or pool
      cand=[p for p in cand if p not in last[-3:]] or cand
      nm=random.choice(cand);last.append(nm)
      sh=H*hf*random.uniform(.94,1.06)
      s=spr(nm);s=s.resize((int(s.width*sh/s.height),int(sh)),Image.LANCZOS)
      if random.random()<.45:s=s.transpose(Image.FLIP_LEFT_RIGHT)
      if P['tint']<1:s=tint(s,P['tint'],BG[lv][1])
      if P.get('blur'):s=s.filter(ImageFilter.GaussianBlur(P['blur']))
      im.alpha_composite(s,(int(x-s.width/2),int(H*yb-s.height+random.uniform(-.025,.025)*H)))
  return im
W,H=780,420
os.makedirs('mock',exist_ok=True)
for l in J['levels']:
  crowd(l['id'],W,H).convert('RGB').save(f"mock/crowd_{l['id']}.jpg",quality=88)
crowd('palace',W,H,state='big').convert('RGB').save('mock/crowd_palace_big.jpg',quality=88)
print('ok')
