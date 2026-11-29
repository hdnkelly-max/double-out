import json,os
from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',16);F2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
OUT='../s4a/s4/screens';os.makedirs(OUT+'/events',exist_ok=True);os.makedirs(OUT+'/heroes',exist_ok=True);os.makedirs(OUT+'/moments',exist_ok=True);os.makedirs(OUT+'/sheets',exist_ok=True)
EV=[('pub_night','Kauri Arms league night',1),('kauri_cup','Kauri Cup',1),('club_night','Club night',2),('interclub','Interclub',2),('assoc_open','Waitākere Open',3),
('northland','Northland Open',3),('waikato','Waikato Open',3),('bop','Bay of Plenty Open',3),('manawatu','Manawatū Open',3),('hb',"Hawke's Bay Open",3),('akl_open','Auckland Open',3),
('dpnz_wlg','DPNZ Wellington',4),('dpnz_ham','DPNZ Hamilton',4),('dpnz_akl','DPNZ Auckland',4),('dpnz_rot','DPNZ Rotorua',4),('dpnz_chc','DPNZ Christchurch',4),('dpnz_dun','DPNZ Dunedin',4),
('tt_bne','Trans-Tasman, Brisbane',5),('qschool','Q-School',6),('pc','Players Championship',6),('premier_league','Premier League',7),('world_cup','World Cup',7),('grand_slam','Grand Slam',7),('worlds','World Championship',7)]
HE=[('h_pub','Pub',1),('h_club','Club',2),('h_opens','Opens',3),('h_dpnz','DPNZ',4),('h_tt','Trans-Tasman',5),('h_card','Tour Card',6),('h_palace','Palace',7)]
MO=[('m_win','Result: win'),('m_loss','Result: loss'),('m_levelup','Level up'),('m_promo','Promotion')]
# focal x (fraction) where the hero subject sits; default centre
FX={'kauri_cup':0.5,'hb':0.48,'manawatu':0.56,'northland':0.44,'grand_slam':0.58,'dpnz_rot':0.58,'dpnz_wlg':0.62,'dpnz_akl':0.62,'pub_night':0.62,'dpnz_chc':0.55,'dpnz_dun':0.58,'qschool':0.6,'interclub':0.5,'waikato':0.58,'club_night':0.5}
def crops(W,H,fx,fy):
  c={}
  for name,(w,h) in {'16x9':(W,round(W*9/16)),'2x1':(W,W//2),'3x4':(round(H*3/4),H)}.items():
    x=min(max(0,round(fx*W-w/2)),W-w);y=min(max(0,round(fy*H-h/2)),H-h);c[name]=[x,y,w,h]
  return c
J={'version':'s4-screens r1 (doc 96)','events':{},'heroes':{},'moments':{}}
tot=0
def save(src,dst):
  global tot
  im=Image.open(src).convert('RGB');im.save(dst,'WEBP',quality=80,method=6);s=os.path.getsize(dst);tot+=s;return im,s
for k,n,lv in EV:
  im,s=save(f'raw/{k}.png',f'{OUT}/events/{k}.webp');fx=FX.get(k,0.5)
  J['events'][k]={'file':f'events/{k}.webp','name':n,'level':lv,'size':[1536,1024],'kb':round(s/1024),'focal':[fx,0.55],'crops':crops(1536,1024,fx,0.55),'title_safe':[0,0,0.4,0.3]}
for k,n,lv in HE:
  im,s=save(f'raw/{k}.png',f'{OUT}/heroes/{k}.webp')
  J['heroes'][k]={'file':f'heroes/{k}.webp','level':n,'tier':lv,'size':[1536,1024],'kb':round(s/1024),'focal':[0.5,0.6],'crops':crops(1536,1024,0.5,0.6),'title_safe':[0,0,0.4,0.3]}
for k,n in MO:
  im,s=save(f'raw/{k}.png',f'{OUT}/moments/{k}.webp')
  J['moments'][k]={'file':f'moments/{k}.webp','use':n,'size':[1024,1536],'kb':round(s/1024),'text_safe':[0.08,0.33,0.92,0.66]}
json.dump(J,open(f'{OUT}/screens_art.json','w'),indent=1,ensure_ascii=False)
print('total KB',round(tot/1024))
# sheets
def grid(items,folder,cols,tw,th,title,out):
  rows=(len(items)+cols-1)//cols;o=Image.new('RGB',(24+cols*(tw+10),60+rows*(th+30)),(24,24,30));d=ImageDraw.Draw(o);d.text((24,16),title,font=F2,fill=(240,240,240))
  for i,it in enumerate(items):
    x=24+(i%cols)*(tw+10);y=60+(i//cols)*(th+30);t=Image.open(f'raw/{it[0]}.png').convert('RGB').resize((tw,th),Image.LANCZOS);o.paste(t,(x,y));d.text((x+2,y+th+5),it[1],font=F,fill=(225,225,225))
  o.save(out,quality=88)
grid(EV[:12],'events',4,372,248,'Event key art 1/2 (1536x1024 masters, no text)',f'{OUT}/sheets/events-1.jpg')
grid(EV[12:],'events',4,372,248,'Event key art 2/2',f'{OUT}/sheets/events-2.jpg')
grid(HE,'heroes',4,372,248,'Hub hero per level',f'{OUT}/sheets/heroes.jpg')
grid(MO,'moments',4,300,450,'Moments (1024x1536 portrait, calm middle third)',f'{OUT}/sheets/moments.jpg')
# crop demo
o=Image.new('RGB',(24+3*(520),60+2*380),(24,24,30));d=ImageDraw.Draw(o);d.text((24,16),'One master, three crops: 16:9 card (yellow), 2:1 strip (cyan), 3:4 poster (pink); title-safe top-left (white)',font=F,fill=(240,240,240))
for i,k in enumerate(['kauri_cup','dpnz_wlg','qschool','hb','worlds','pub_night']):
  t=Image.open(f'raw/{k}.png').convert('RGB');sc=500/1536;t=t.resize((500,round(1024*sc)));dd=ImageDraw.Draw(t);c=J['events'][k]['crops']
  for nm,col in [('16x9',(255,220,0)),('2x1',(0,220,255)),('3x4',(255,80,170))]:
    x,y,w,h=[v*sc for v in c[nm]];dd.rectangle((x,y,x+w-1,y+h-1),outline=col,width=3)
  dd.rectangle((0,0,0.4*500,0.3*t.height),outline=(255,255,255),width=2)
  o.paste(t,(24+(i%3)*520,60+(i//3)*380));d.text((24+(i%3)*520,60+(i//3)*380+338),k,font=F,fill=(220,220,220))
o.save(f'{OUT}/sheets/crops.jpg',quality=88)
# P1 (ChatGPT): title legibility. Measure the title-safe zone (top-left 40% x 30%) of every crop; flag a scrim where it is bright or busy.
import numpy as np
def zone_stats(im,rect,ts):
  x,y,w,h=rect;z=im.crop((x,y,x+round(w*ts[2]),y+round(h*ts[3]))).convert('L');a=np.asarray(z,dtype=float)/255
  return float(a.mean()),float(np.abs(np.diff(a,axis=1)).mean()+np.abs(np.diff(a,axis=0)).mean())
flag=[]
for grp in ('events','heroes'):
  for k,v in J[grp].items():
    im=Image.open('raw/'+k+'.png').convert('RGB');v['title_scrim']={}
    for c,r in v['crops'].items():
      lum,busy=zone_stats(im,r,v['title_safe']);need=lum>0.42 or busy>0.035
      v['title_scrim'][c]={'lum':round(lum,2),'busy':round(busy,3),'scrim':need}
      if need:flag.append(f'{k}:{c}')
for k,v in J['moments'].items():
  im=Image.open('raw/'+k+'.png').convert('L');a=np.asarray(im,dtype=float)/255;t=v['text_safe'];z=a[round(t[1]*1536):round(t[3]*1536),round(t[0]*1024):round(t[2]*1024)]
  v['text_zone']={'lum':round(float(z.mean()),2),'busy':round(float(np.abs(np.diff(z,axis=1)).mean()+np.abs(np.diff(z,axis=0)).mean()),3)}
  v['text_colour']='dark (#1a0c0e) with light glow' if z.mean()>0.55 else 'white with soft shadow'
J['title_rule']='Titles sit top-left in the title_safe rect. Where title_scrim.scrim is true, put a gradient behind the title: rgba(10,6,8,.62) at the corner fading to 0 by 55% across and 45% down. Where false, a 1px text shadow is enough.'
json.dump(J,open(f'{OUT}/screens_art.json','w'),indent=1,ensure_ascii=False)
print(len(flag),'crops need a scrim:',flag)
print({k:(v['text_zone'],v['text_colour']) for k,v in J['moments'].items()})
