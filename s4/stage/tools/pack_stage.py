# pack_stage.py: walk-on plates (webp), MC atlas + json, copy crowd pack, bug html, sheets, sources into s4a/s4/stage
from PIL import Image
import json,os,shutil,glob
D='../s4a/s4/stage'
for s in ['art','bug','sheets','src','tools']:os.makedirs(f'{D}/{s}',exist_ok=True)
P={}
for k,f in [('walkon_pub','raw/walkon_pub.png'),('walkway_palace','raw/walkway_palace.png'),('stage_palace','raw/stage_palace.png')]:
  im=Image.open(f).convert('RGB').resize((1280,853),Image.LANCZOS);im.save(f'{D}/art/{k}.webp',quality=80,method=6)
  P[k]={'file':f'{k}.webp','size':[1280,853]}
# where to composite live elements, in plate fractions [x,y] (y = ground line)
P['walkon_pub'].update({'player_path':[[.5,.98],[.5,.62]],'regulars':[[.16,.72],[.69,.68],[.80,.76],[.06,1.0],[.92,1.0]],'board':[.46,.29]})
P['walkway_palace'].update({'player_path':[[.62,.60],[.5,1.0]],'stands_left':[[0,.42],[.34,.58]],'stands_right':[[.66,.42],[1,.58]],'barrier_top':.55,'tunnel':[.62,.52]})
P['stage_palace'].update({'mc_spot':[.64,.69],'oche':[.47,.66],'board':[.35,.41],'front_rows_y':1.0})
# MC atlas
names=['mc_announce','mc_introduce','mc_card','mc_celebrate'];H=360
at=Image.new('RGBA',(2048,512),(0,0,0,0));x=0;M={}
for n in names:
  s=Image.open(f'out/mc/{n}.png');s=s.resize((int(s.width*H/s.height),H),Image.LANCZOS);at.paste(s,(x,0))
  M[n]={'px':[x,0,s.width,H],'uv':[round(x/2048,5),round(1-H/512,5),round(s.width/2048,5),round(H/512,5)],'feet':[.5,1.0]};x+=s.width+6
at=at.crop((0,0,1024 if x<=1024 else 2048,512));at.save(f'{D}/art/mc.webp',quality=84,method=6)
J={'plates':P,'mc':{'atlas':'mc.webp','size':list(at.size),'poses':M,
  'use':{'mc_announce':'opening line, "Ladies and gentlemen"','mc_introduce':'player name call as the walk-on starts','mc_card':'reads the match format','mc_celebrate':'winner announcement'},
  'levels':['regional','tasman','tour','palace'],'note':'Pub and club have no MC: the barman or club secretary line is text only'}}
json.dump(J,open(f'{D}/art/stage_art.json','w'),indent=1)
for f in glob.glob('pack/*'):shutil.copy(f,f'{D}/art/')
shutil.copy('bug_pub.html',f'{D}/bug/score-bug.html')
for f in ['bg_cam.jpg','bg_phone.jpg']:shutil.copy(f,f'{D}/bug/')
for f in glob.glob('shots/bug_l*.png')+glob.glob('shots/phone_*.png'):
  Image.open(f).convert('RGB').save(f'{D}/bug/'+os.path.basename(f)[:-4]+'.jpg',quality=88)
for f in glob.glob('raw/*.png'):Image.open(f).convert('RGB').save(f'{D}/src/'+os.path.basename(f)[:-4]+'.jpg',quality=90)
for f in ['split_notes']:pass
for f in ['pack_crowd.py','compose.py','heroes.py','sheets.py','mkbug.py','shotbug.js','st3.py','pack_stage.py']:shutil.copy(f,f'{D}/tools/')
for f in glob.glob('mock/*.jpg'):shutil.copy(f,f'{D}/sheets/')
for f in glob.glob('../rv/img/stage2-*.jpg'):shutil.copy(f,f'{D}/sheets/')
tot=0
for f in sorted(glob.glob(f'{D}/art/*')):s=os.path.getsize(f);tot+=s;print(os.path.basename(f),s//1024,'KB')
print('art total',tot//1024,'KB')
