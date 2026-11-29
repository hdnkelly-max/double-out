# pack_home.py: home tier exteriors atlas, interiors, upgrade props atlas, home_art.json
from PIL import Image
import json,os
os.makedirs('pack',exist_ok=True)
TIERS=[('shack','Run-down shack'),('flat','Rented flat'),('villa','Do-up villa'),('bungalow','Renovated bungalow'),
       ('lifestyle','Lifestyle block'),('beach','Beach house'),('mansion','Mansion')]
# street width (m) per tier: the facade grows so each jump reads from the street
WIDTH={'shack':6.2,'flat':7,'villa':7.6,'bungalow':8.4,'lifestyle':9.6,'beach':9.8,'mansion':11.4}
# --- exteriors: one RGBA webp per tier at row height 490 (same texel density as town_facades); load only the current tier
RH=490;S=2048;EXT={}
for k,_ in TIERS:
  im=Image.open(f'out/{k}.png');w=round(im.width*RH/im.height)
  im.resize((w,RH),Image.LANCZOS).save(f'pack/home_ext_{k}.webp',quality=86,method=6)
  EXT[k]={'file':f'home_ext_{k}.webp','size':[w,RH],'aspect':round(im.width/im.height,4),'width_m':WIDTH[k]}
FOC={'shack':[.50,.84],'flat':[.495,.817],'villa':[.43,.80],'bungalow':[.495,.88],'lifestyle':[.457,.89],'beach':[.459,.81],'mansion':[.473,.89]}
TR={'shack':[(1150,255,280,100)],
    'flat':[(1135,215,240,90),(1255,330,120,80)],
    'villa':[(1135,305,165,68),(1135,385,165,68)],
    'bungalow':[(1235,150,240,103),(1235,258,240,102),(1235,365,240,103),(1235,473,240,103)],
    'lifestyle':[(1240,220,250,90),(1240,315,155,80),(1240,400,250,78)],
    'beach':[(1100,232,300,78),(1100,318,195,80),(1100,405,300,78),(1100,490,195,66)],
    'mansion':[(1225,60,295,88),(1225,153,295,85),(1225,245,295,85),(1225,340,70,170),(1430,340,90,170)]}
CH={'mansion':(1318,470,95,85)}
# --- interiors: one full-bleed webp per tier (home screen backdrop); load only the current tier
INT={}
for i,(k,_) in enumerate(TIERS):
  im=Image.open(f'int2/i{i+1}.png').convert('RGB')
  im.resize((1280,853),Image.LANCZOS).save(f'pack/home_int_{k}.webp',quality=80,method=6)
  INT[k]={'file':f'home_int_{k}.webp','size':[1280,853],
          # hero panel shows ~62% of the width: open on board+TV, pan right to the trophies
          'focus':{'board_tv':FOC[k][0],'trophies':FOC[k][1],'view_w':0.62},
          # empty painted shelves where the player's real trophies are drawn: [x,y,w,h] image fractions
          'trophy_rects':[[round(a/1536,3),round(b/1024,3),round(c/1536,3),round(d/1024,3)] for a,b,c,d in TR[k]],
          'champion_slot':[round(a/1536,3) if j%2==0 else round(a/1024,3) for j,a in enumerate(CH[k])] if k in CH else None}
# --- upgrade props: shelf pack, each scaled to fit 300px tall / 480 wide
PROPS={'board':['board_nail','board_cabinet','board_ring','board_stage'],
       'cabinet':['cab_plank','cab_shelf','cab_glass','cab_wall'],
       'light':['light_bulb','light_clamp','light_arm','light_truss'],
       'car':['car_ute','car_wagon','car_dualcab','car_4wd','car_ev','car_sports']}
src=lambda n:('props/out/' if n.startswith(('board','cab')) else 'props/outB/')+n+'.png'
pa=Image.new('RGBA',(S,1024),(0,0,0,0));x=y=0;rowh=0;PM={}
for grp,names in PROPS.items():
  for n in names:
    im=Image.open(src(n));sc=min(260/im.height,420/im.width,1);im=im.resize((round(im.width*sc),round(im.height*sc)),Image.LANCZOS)
    if x+im.width>S:x=0;y+=rowh+8;rowh=0
    pa.paste(im,(x,y));PM[n]={'group':grp,'px':[x,y,im.width,im.height],'aspect':round(im.width/im.height,4),
       'uv':[x/S,1-(y+im.height)/1024,im.width/S,im.height/1024]};x+=im.width+8;rowh=max(rowh,im.height)
assert y+rowh<=1024,(y+rowh)
pa.save('pack/home_props.webp',quality=86,method=6)
# --- tier ladder: which prop each tier shows by default (Career owns prices)
DEF={'shack':['board_nail','cab_plank','light_bulb','car_ute'],
     'flat':['board_nail','cab_shelf','light_clamp','car_wagon'],
     'villa':['board_cabinet','cab_shelf','light_clamp','car_wagon'],
     'bungalow':['board_ring','cab_glass','light_arm','car_dualcab'],
     'lifestyle':['board_ring','cab_glass','light_arm','car_4wd'],
     'beach':['board_ring','cab_wall','light_arm','car_ev'],
     'mansion':['board_stage','cab_wall','light_truss','car_sports']}
# drive slot on each exterior, in facade UV (u = car centre from left, v = car bottom from top, w = car width), all fractions of the facade
DRIVE={'shack':[.86,.86,.27],'flat':[.84,.985,.30],'villa':[.86,.88,.20],'bungalow':[.83,.86,.30],
       'lifestyle':[.62,.58,.19],'beach':[.86,.74,.26],'mansion':[.30,.60,.21]}
J={'tiers':[{'id':k,'name':nm,'tier':i+1,'ext':dict(EXT[k],drive=DRIVE[k]),'int':INT[k],'default_props':DEF[k]} for i,(k,nm) in enumerate(TIERS)],
   'props_atlas':{'file':'home_props.webp','size':[S,1024]},'props':PM}
json.dump(J,open('pack/home_art.json','w'),indent=1)
for f in sorted(os.listdir('pack')):print(f,os.path.getsize('pack/'+f)//1024,'KB')
