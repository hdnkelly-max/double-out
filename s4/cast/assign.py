# assign.py: gives every cast member a face shape, resting expression and kit (doc 89). Run after mkcast.py + extras.py.
import json
cast=json.load(open('cast.json'))
EXPR={'steady':'friendly','nervy':'friendly','finisher':'unflappable','power':'determined','grinder':'determined','showman':'cheeky','streaky':'cheeky'}
SHAPES=['round','narrow','square','full','base']
ACC=[0x2f9be0,0xf2c230,0xe2572c,0x5fae3a,0xc04ad0,0x18b8a8,0xf07c9a,0x9aa3ad,0xe0a21c,0x3f6fe0]
def word(sp,name):
  bad={w.strip('"').lower() for w in name.replace('"',' ').split()}|{'&','and','the','nz','ltd','co','co.'}
  ws=[w.strip("'’").replace("'s",'').replace('’s','') for w in sp.split()]
  ws=[w for w in ws if w.lower() not in bad and len(w)>2]
  return (ws[0] if ws else sp.split()[0]).upper()[:12]
k={}
for i,p in enumerate(cast):
  lv=p['level'];n=k.get(lv,0);k[lv]=n+1
  p['expression']=EXPR.get(p['style'],'friendly')
  p['faceShape']=SHAPES[(n*2+len(lv))%5]   # spread within each tier, independent of style
  a=ACC[(n*3+len(lv))%len(ACC)]
  if lv=='pub': p['kit']=None
  elif lv=='club': p['kit']={'chest':{'text':word(p['sponsor'],p['name']),'fg':0xffffff,'bg':0x111111,'px':18,'u':.43,'v':.80,'w':.17,'h':.07}}
  elif lv=='opens': p['kit']={'accent':a,'panel':a,'panelV':.88}
  else: p['kit']={'accent':a,'panel':a,'panelV':.86,'chest':{'text':word(p['sponsor'],p['name']),'fg':0xffffff,'px':22,'u':.43,'v':.80,'italic':True}}
json.dump(cast,open('cast.json','w'),indent=1,ensure_ascii=False)
from collections import Counter
print(Counter(p['faceShape'] for p in cast),Counter(p['expression'] for p in cast))
