# pack_crowd.py: one RGBA webp atlas per crowd sheet (sprites at 50%, 168 px tall) + crowd_art.json level ladder
from PIL import Image
import json,os,glob
os.makedirs('pack',exist_ok=True)
SETS=['pub','club','regional','tasman','tour','palace']
H=168;S=1024;J={'atlases':{},'sprites':{}}
for st in SETS:
  fs=sorted(glob.glob(f'out/{st}/*.png'))
  at=Image.new('RGBA',(S,S),(0,0,0,0));x=y=0;rowh=0
  for f in fs:
    n=os.path.basename(f)[:-4];im=Image.open(f)
    sc=H/im.height if 'row' not in n else (H/im.height)
    im=im.resize((round(im.width*sc),round(im.height*sc)),Image.LANCZOS)
    if x+im.width>S:x=0;y+=rowh+4;rowh=0
    at.paste(im,(x,y));J['sprites'][n]={'atlas':st,'px':[x,y,im.width,im.height],'uv':[round(x/S,5),round(1-(y+im.height)/S,5),round(im.width/S,5),round(im.height/S,5)],
      'pose':n.split('_')[1] if st!='tasman' else n.split('_')[1],'team':('nz' if n.startswith('nz') else 'aus' if n.startswith('au') else None),
      'width_people':4 if 'row' in n else 1};x+=im.width+4;rowh=max(rowh,im.height)
  hh=y+rowh;p2=1<<(hh-1).bit_length();at=at.crop((0,0,S,p2))
  for n,v in J['sprites'].items():
    if v['atlas']==st:v['uv'][1]=round(1-(v['px'][1]+v['px'][3])/p2,5);v['uv'][3]=round(v['px'][3]/p2,5)
  at.save(f'pack/crowd_{st}.webp',quality=82,method=6);J['atlases'][st]={'file':f'crowd_{st}.webp','size':[S,p2]}
# level ladder: which atlases, how many visible figures, layout and behaviour
J['levels']=[
 {'id':'pub','venue':'Kauri Arms','atlases':['pub'],'visible':[5,8],'rows':1,'layout':'tables','react':'sparse claps, one cheer on a 100+'},
 {'id':'club','venue':'RSA club','atlases':['club','pub'],'visible':[12,18],'rows':2,'layout':'chairs','react':'claps on a leg, signs up on a 180'},
 {'id':'regional','venue':'Town hall (Regionals / DPNZ)','atlases':['regional','club'],'visible':[24,36],'rows':3,'layout':'stands','react':'flags wave on your leg'},
 {'id':'tasman','venue':'Trans-Tasman test','atlases':['tasman'],'visible':[30,44],'rows':3,'layout':'stands split','react':'NZ half cheers you, AUS half boos your misses and cheers theirs'},
 {'id':'tour','venue':'Tour arena','atlases':['tour','regional'],'visible':[36,54],'rows':4,'layout':'stands + LED','react':'cards up on 180s, glow sticks at night sessions'},
 {'id':'palace','venue':'The Palace (Worlds)','atlases':['palace','tour'],'visible':[44,64],'rows':4,'layout':'stands, fancy dress','react':'cards up, sway row sings between legs, roar on 180s and checkouts'}]
J['layers']={'front':{'scale':1.0,'tint':1.0,'blur':0},'mid':{'scale':.72,'tint':.78,'blur':0},'back':{'scale':.52,'tint':.55,'blur':.6,'note':'back rows can be silhouettes: tint toward the venue ambient colour'}}
json.dump(J,open('pack/crowd_art.json','w'),indent=1)
for f in sorted(os.listdir('pack')):print(f,os.path.getsize('pack/'+f)//1024,'KB',Image.open('pack/'+f).size if f.endswith('webp') else '')
